/**
 * Sync service — provider → Postgres reference & fixture data (§34–36).
 */
import { prisma } from "@/lib/db";
import { sportsProvider } from "@/lib/sports";
import { cached } from "@/lib/sports/cache";

const DAY_MS = 86400000;

const refCache = new Map<string, string>();

export async function ensureSport(): Promise<string> {
  const hit = refCache.get("sport:football");
  if (hit) return hit;
  const s = await prisma.sport.upsert({
    where: { key: "football" },
    create: { key: "football", name: "Football" },
    update: {},
  });
  refCache.set("sport:football", s.id);
  return s.id;
}

export async function ensureLeague(
  slug: string,
  name: string,
  country?: string
): Promise<string> {
  const ck = `league:${slug}`;
  const hit = refCache.get(ck);
  if (hit) return hit;
  const sportId = await ensureSport();
  const l = await prisma.league.upsert({
    where: { slug },
    create: { slug, name, country, sportId, providerKey: slug },
    update: { name },
  });
  refCache.set(ck, l.id);
  return l.id;
}

export async function ensureTeam(
  key: string,
  name: string,
  shortName?: string,
  leagueId?: string
): Promise<string> {
  const ck = `team:${key}`;
  const hit = refCache.get(ck);
  if (hit) return hit;
  const t = await prisma.team.upsert({
    where: { providerKey: key },
    create: { providerKey: key, slug: key, name, shortName, primaryLeagueId: leagueId },
    update: { name, shortName },
  });
  refCache.set(ck, t.id);
  return t.id;
}

export async function ensureSeason(
  leagueId: string,
  seasonKey: string
): Promise<string> {
  const ck = `season:${leagueId}:${seasonKey}`;
  const hit = refCache.get(ck);
  if (hit) return hit;
  const s = await prisma.season.upsert({
    where: { leagueId_providerKey: { leagueId, providerKey: seasonKey } },
    create: { leagueId, providerKey: seasonKey, name: seasonKey, isCurrent: true },
    update: {},
  });
  refCache.set(ck, s.id);
  return s.id;
}

/** Sync upcoming fixtures into DB. Returns count. */
export async function syncFixtures(daysAhead = 4): Promise<number> {
  const p = await sportsProvider();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start.getTime() + daysAhead * DAY_MS);

  const list = await cached(
    `fx:${p.key}:${start.toISOString().slice(0, 10)}:${end.toISOString().slice(0, 10)}`,
    300,
    () => p.getFixtures(start.toISOString(), end.toISOString())
  );

  let synced = 0;
  for (const f of list) {
    try {
      const leagueId = await ensureLeague(f.league.slug, f.league.name, f.league.country);
      const homeId = await ensureTeam(f.homeTeam.key, f.homeTeam.name, f.homeTeam.shortName, leagueId);
      const awayId = await ensureTeam(f.awayTeam.key, f.awayTeam.name, f.awayTeam.shortName, leagueId);
      const seasonId = await ensureSeason(leagueId, f.seasonKey);

      await prisma.fixture.upsert({
        where: { providerKey: f.providerKey },
        create: {
          providerKey: f.providerKey,
          leagueId,
          seasonId,
          homeTeamId: homeId,
          awayTeamId: awayId,
          kickoffAt: new Date(f.kickoffAt),
          status: f.status,
          minute: f.minute,
          homeScore: f.homeScore ?? undefined,
          awayScore: f.awayScore ?? undefined,
          venue: f.venue,
          round: f.round,
        },
        update: {
          status: f.status,
          minute: f.minute,
          homeScore: f.homeScore ?? undefined,
          awayScore: f.awayScore ?? undefined,
        },
      });
      synced++;
    } catch (e) {
      console.error("[syncFixtures] failed:", f.providerKey, e);
    }
  }

  await prisma.dataSyncLog.create({
    data: { job: "FIXTURE", provider: p.key, status: "SUCCESS", itemsProcessed: synced },
  });
  return synced;
}

/** Refresh pre-match odds snapshots. */
export async function syncOdds(): Promise<number> {
  const p = await sportsProvider();
  const soon = new Date(Date.now() + 2 * DAY_MS);
  const fixtures = await prisma.fixture.findMany({
    where: { kickoffAt: { gte: new Date(), lte: soon }, status: "SCHEDULED" },
    select: { id: true, providerKey: true },
    take: 120,
  });

  let saved = 0;
  for (const fx of fixtures) {
    const lines = await cached(`odds:${p.key}:${fx.providerKey}`, 600, () =>
      p.getOdds(fx.providerKey)
    );
    for (const line of lines) {
      await prisma.odds.upsert({
        where: {
          fixtureId_market_selection: {
            fixtureId: fx.id,
            market: line.market,
            selection: line.selection,
          },
        },
        create: {
          fixtureId: fx.id,
          market: line.market,
          selection: line.selection,
          price: line.price,
          bookmaker: line.bookmaker ?? p.label,
        },
        update: { price: line.price },
      });
      saved++;
    }
  }

  await prisma.dataSyncLog.create({
    data: { job: "ODDS", provider: p.key, status: "SUCCESS", itemsProcessed: saved },
  });
  return saved;
}
