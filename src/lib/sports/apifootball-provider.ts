/**
 * API-Football (api-sports.io v3) adapter — primary live provider.
 * Free tier: ~100 req/day, so every call is cached upstream by sports/cache.
 * NOTE: the SportsDataProvider contract exposes getTeamStats(teamKey,
 * seasonKey); API-Football's statistics endpoint additionally requires a
 * league id, so this adapter remembers each team's last-seen league from
 * fixture syncs (documented limitation, refreshed every pipeline run).
 */
import { env } from "@/lib/env";
import type {
  FixtureStatus,
  ProviderFixture,
  ProviderH2HMatch,
  ProviderInjury,
  ProviderLeagueRef,
  ProviderOddsLine,
  ProviderTeamStats,
  SportsDataProvider,
} from "./types";

const BASE = () => env().APIFOOTBALL_BASE_URL || "https://v3.football.api-sports.io";

function headers(): HeadersInit {
  return { "x-apisports-key": env().APIFOOTBALL_KEY ?? "" };
}

async function api<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE()}${path}`, {
      headers: headers(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn(`[apifootball] ${path} -> HTTP ${res.status}`);
      return null;
    }
    const j = (await res.json()) as { response?: T; errors?: unknown };
    if (j.errors && Object.keys(j.errors).length > 0 && !j.response?.toString()) {
      console.warn("[apifootball] api errors:", j.errors);
    }
    return (j.response ?? null) as T | null;
  } catch (e) {
    console.warn("[apifootball] request failed:", path, e);
    return null;
  }
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function mapStatus(short: string): FixtureStatus {
  switch (short) {
    case "1H": case "2H": case "HT": case "ET": case "BT": case "LIVE": case "P":
      return "LIVE";
    case "FT": case "AET": case "PEN":
      return "FINISHED";
    case "PST":
      return "POSTPONED";
    case "CANC": case "ABD": case "AWD": case "WO":
      return "CANCELLED";
    default:
      return "SCHEDULED";
  }
}

/** teamKey -> league context remembered from the most recent fixture sync */
const teamLeague = new Map<string, { leagueId: number; season: number }>();

interface AfTeamRef { id: number; name: string }
interface AfFixtureRow {
  fixture: { id: number; date: string; status?: { short?: string } };
  league: { id: number; name: string; country?: string; season: number };
  teams: { home: AfTeamRef; away: AfTeamRef };
  goals: { home: number | null; away: number | null };
  venue?: string;
}

function mapFixture(r: AfFixtureRow): ProviderFixture {
  const slug = `${slugify(r.league.name)}-af${r.league.id}`;
  teamLeague.set(`af-t-${r.teams.home.id}`, {
    leagueId: r.league.id,
    season: r.league.season,
  });
  teamLeague.set(`af-t-${r.teams.away.id}`, {
    leagueId: r.league.id,
    season: r.league.season,
  });
  return {
    providerKey: `af-${r.fixture.id}`,
    league: {
      key: `af-l-${r.league.id}`,
      slug,
      name: r.league.name,
      country: r.league.country,
    },
    seasonKey: String(r.league.season),
    kickoffAt: r.fixture.date,
    status: mapStatus(r.fixture.status?.short ?? "NS"),
    homeScore: r.goals.home ?? undefined,
    awayScore: r.goals.away ?? undefined,
    homeTeam: { key: `af-t-${r.teams.home.id}`, name: r.teams.home.name },
    awayTeam: { key: `af-t-${r.teams.away.id}`, name: r.teams.away.name },
    venue: typeof r.venue === "string" ? r.venue : undefined,
  };
}

interface AfStatsResponse {
  form?: string;
  fixtures?: {
    played?: { total?: number };
    wins?: { total?: number };
    draws?: { total?: number };
    loses?: { total?: number };
    clean_sheet?: { total?: number };
  };
  goals?: {
    for?: { average?: { total?: string } };
    against?: { average?: { total?: string } };
  };
}

function num(v?: string | number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export const apiFootballProvider: SportsDataProvider = {
  key: "apifootball",
  label: "API-Football",
  isDemo: false,

  async listLeagues(): Promise<ProviderLeagueRef[]> {
    // Leagues are learned from fixtures; keep this cheap on the free tier.
    return [];
  },

  async getFixtures(fromISO: string, toISO: string) {
    const out: ProviderFixture[] = [];
    const cursor = new Date(fromISO);
    const end = new Date(toISO);
    let guard = 0;
    while (cursor <= end && guard++ < 10) {
      const day = cursor.toISOString().slice(0, 10);
      const rows = await api<AfFixtureRow[]>(`/fixtures?date=${day}`);
      for (const r of rows ?? []) out.push(mapFixture(r));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return out;
  },

  async getFinished(fromISO: string, toISO: string) {
    const all = await this.getFixtures(fromISO, toISO);
    return all.filter((f) => f.status === "FINISHED");
  },

  async getTeamStats(
    teamKey: string,
    seasonKey: string
  ): Promise<ProviderTeamStats | null> {
    if (!teamKey.startsWith("af-t-")) return null;
    const teamId = teamKey.replace("af-t-", "");
    const ctx =
      teamLeague.get(teamKey) ??
      (seasonKey
        ? { leagueId: NaN, season: Number(seasonKey) }
        : null);
    if (!ctx || !Number.isFinite(ctx.leagueId)) return null;

    const rows = await api<AfStatsResponse[]>(
      `/teams/statistics?league=${ctx.leagueId}&season=${ctx.season}&team=${teamId}`
    );
    const s = rows?.[0];
    if (!s) return null;

    const played = num(s.fixtures?.played?.total);
    const won = num(s.fixtures?.wins?.total);
    const drawn = num(s.fixtures?.draws?.total);
    const lost = num(s.fixtures?.loses?.total);
    const avgScored = num(s.goals?.for?.average?.total);
    const avgConceded = num(s.goals?.against?.average?.total);

    return {
      teamKey,
      played,
      won,
      drawn,
      lost,
      goalsFor: Math.round(avgScored * played),
      goalsAgainst: Math.round(avgConceded * played),
      cleanSheets: num(s.fixtures?.clean_sheet?.total),
      formLast5: (s.form ?? "").slice(-5) || "-----",
      avgScored,
      avgConceded,
      bttsRate: 0, // not supplied by this endpoint — excluded per §21 honesty
      over25Rate: 0,
      sampleSize: played,
    };
  },

  async getHeadToHead(aKey: string, bKey: string): Promise<ProviderH2HMatch[]> {
    if (!aKey.startsWith("af-t-") || !bKey.startsWith("af-t-")) return [];
    const a = aKey.replace("af-t-", "");
    const b = bKey.replace("af-t-", "");
    interface Row extends AfFixtureRow {}
    const rows = await api<Row[]>(
      `/fixtures/headtohead?h2h=${a}-${b}&last=5`
    );
    return (rows ?? [])
      .filter((r) => r.goals.home != null && r.goals.away != null)
      .map((r) => ({
        date: r.fixture.date,
        homeName: r.teams.home.name,
        awayName: r.teams.away.name,
        homeGoals: r.goals.home as number,
        awayGoals: r.goals.away as number,
      }));
  },

  async getOdds(_fixtureKey: string): Promise<ProviderOddsLine[]> {
    // Odds are a paid add-on on API-Football's free plan.
    // BetIQ runs odds-free: value scores stay null instead of guessing (§25).
    return [];
  },

  async getInjuries(fixtureKey: string): Promise<ProviderInjury[]> {
    if (!fixtureKey.startsWith("af-")) return [];
    interface Row {
      player?: { name?: string };
      player_name?: string;
      type?: string;
      reason?: string;
    }
    const rows = await api<Row[]>(`/injuries?fixture=${fixtureKey.slice(3)}`);
    return (rows ?? []).slice(0, 6).map((r) => ({
      playerName: r.player?.name ?? r.player_name ?? "Unknown",
      status: /miss|out/i.test(r.type ?? "") ? "OUT" : "DOUBTFUL",
      reason: r.reason,
    }));
  },
};

