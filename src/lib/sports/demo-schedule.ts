/**
 * Deterministic DEMO fixture scheduler (§72). Same inputs ⇒ same fixtures,
 * so repeated syncs are stable and settlement stays coherent.
 */
import { poissonPmf } from "@/lib/engine/poisson";
import {
  DEMO_LEAGUES,
  findDemoTeam,
  rngFor,
  type DemoTeam,
} from "./mock-data";

export const DEMO_SEASON = "2526-DEMO";

const DAY_MS = 86400000;

export function dateKeyOf(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDaysKey(key: string, n: number): string {
  return dateKeyOf(new Date(new Date(`${key}T12:00:00Z`).getTime() + n * DAY_MS));
}

export function fixtureKey(
  leagueSlug: string,
  dateKey: string,
  homeKey: string,
  awayKey: string
): string {
  return `demo:${leagueSlug}:${dateKey}:${homeKey}-vs-${awayKey}`;
}

export function parseFixtureKey(
  key: string
): { leagueSlug: string; dateKey: string; homeKey: string; awayKey: string } | null {
  const parts = key.split(":");
  if (parts.length !== 4 || !parts[2]) return null;
  const pairing = parts[3] ?? "";
  const [homeKey, awayKey] = pairing.split("-vs-");
  if (!homeKey || !awayKey) return null;
  return { leagueSlug: parts[1] ?? "", dateKey: parts[2] ?? "", homeKey, awayKey };
}

/** Expected-goals heuristic from demo strengths (shared with odds gen). */
export function teamLambdas(h: DemoTeam, a: DemoTeam) {
  const diff = h.str - a.str;
  const lh = Math.min(3.6, Math.max(0.25, 1.38 + diff / 42));
  const la = Math.min(3.4, Math.max(0.2, 1.18 - diff / 48));
  return { lh, la };
}

function sampleGoals(lambda: number, seed: string): number {
  const r = rngFor(seed)();
  let cum = 0;
  for (let k = 0; k <= 7; k++) {
    cum += poissonPmf(k, lambda);
    if (r <= cum) return k;
  }
  return 2;
}

type Built = import("./types").ProviderFixture[];

const dayCache = new Map<string, Built>();

export function buildDay(dateKey: string): Built {
  const hit = dayCache.get(dateKey);
  if (hit) return hit;

  const now = new Date();
  const out: Built = [];
  const weekNo =
    Math.floor(
      (new Date(`${dateKey}T12:00:00Z`).getTime() / DAY_MS + 4) / 7
    ) % 38;

  DEMO_LEAGUES.forEach((lg, li) => {
    const r = rngFor(`sched:${dateKey}:${lg.slug}`);
    const half = Math.floor(lg.teams.length / 2);
    const count = Math.min(4, half);
    const offset = Math.floor(r() * lg.teams.length);

    for (let i = 0; i < count; i++) {
      const home = lg.teams[(offset + i) % lg.teams.length];
      const away =
        lg.teams[(offset + i + half) % lg.teams.length];
      const hour = 13 + ((i * 3 + li) % 9); // 13:00–21:00 EAT
      const kickoff = new Date(
        `${dateKey}T${String(hour).padStart(2, "0")}:00:00+03:00`
      );
      const fk = fixtureKey(lg.slug, dateKey, home.key, away.key);

      let status: import("./types").FixtureStatus = "SCHEDULED";
      let minute: number | undefined;
      let hs: number | undefined;
      let as: number | undefined;

      const { lh, la } = teamLambdas(home, away);
      const seedBase = `${fk}|${DEMO_SEASON}`;
      const endMs = kickoff.getTime() + 115 * 60000;

      if (endMs < now.getTime()) {
        status = "FINISHED";
        hs = sampleGoals(lh, `${seedBase}|h`);
        as = sampleGoals(la, `${seedBase}|a`);
      } else if (
        dateKey === dateKeyOf(now) &&
        kickoff.getTime() < now.getTime()
      ) {
        status = "LIVE";
        minute = Math.max(
          1,
          Math.min(
            90,
            Math.round(((now.getTime() - kickoff.getTime()) / 60000) % 95)
          )
        );
        hs = sampleGoals(lh, `${seedBase}|h`);
        as = sampleGoals(la, `${seedBase}|a`);
        // live matches may still be goalless early
        if (minute < 20) {
          if (hs === 1 && rngFor(`${fk}|liveh`)() < 0.55) hs = 0;
          if (as === 1 && rngFor(`${fk}|livea`)() < 0.55) as = 0;
        }
      }

      out.push({
        providerKey: fk,
        league: { key: lg.slug, slug: lg.slug, name: lg.name, country: lg.country },
        seasonKey: DEMO_SEASON,
        kickoffAt: kickoff.toISOString(),
        status,
        minute,
        homeScore: hs,
        awayScore: as,
        homeTeam: { key: home.key, name: home.name, shortName: home.short },
        awayTeam: { key: away.key, name: away.name, shortName: away.short },
        venue: `${home.short} Arena`,
        round: `MD ${Math.max(1, weekNo)}`,
      });
    }
  });

  dayCache.set(dateKey, out);
  return out;
}

/** Inclusive range, hard-capped to keep provider cheap. */
export function buildRange(fromISO: string, toISO: string): Built {
  const from = new Date(fromISO);
  const to = new Date(toISO);
  const out: Built = [];
  let cursor = dateKeyOf(from);
  const endKey = dateKeyOf(to);
  let guard = 0;
  while (cursor <= endKey && guard++ < 20) {
    out.push(...buildDay(cursor));
    cursor = addDaysKey(cursor, 1);
  }
  return out;
}

export function lookupFixture(key: string): import("./types").ProviderFixture | null {
  const p = parseFixtureKey(key);
  if (!p) return null;
  return buildDay(p.dateKey).find((f) => f.providerKey === key) ?? null;
}

export function demoTeamOf(key: string): DemoTeam | null {
  return findDemoTeam(key) ?? null;
}

export const schedRng = rngFor;
