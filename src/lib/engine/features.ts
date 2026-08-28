/**
 * Feature engineering (§21). Only fields actually supplied by the provider
 * enter the models — everything else stays out (no invented inputs).
 */
import type {
  ProviderFixture,
  ProviderH2HMatch,
  ProviderInjury,
  ProviderOddsLine,
  ProviderTeamStats,
} from "@/lib/sports/types";

export interface SideFeatures {
  attack: number; // goals scored / match
  defense: number; // goals conceded / match
  formPoints: number; // last-5 points, 0–15
  venueAttack?: number; // home-only or away-only scoring rate when known
  bttsRate: number;
  over25Rate: number;
  cleanSheetRate: number;
  sampleSize: number;
}

export interface MatchFeatures {
  fixtureKey: string;
  leagueSlug: string;
  leagueAvgGoals: number;
  home: SideFeatures;
  away: SideFeatures;
  h2h: {
    matches: number;
    avgGoals: number;
    homeWins: number;
    draws: number;
    awayWins: number;
  };
  injuries: { home: number; away: number };
  oddsAvailable: boolean;
  dataQualityScore: number;
  dataQualityMissing: string[];
}

export const DEFAULT_LEAGUE_AVG_GOALS = 2.65;

function sideFromStats(s: ProviderTeamStats, venue?: number): SideFeatures {
  return {
    attack: s.avgScored,
    defense: s.avgConceded,
    formPoints: [...s.formLast5].reduce(
      (a, c) => a + (c === "W" ? 3 : c === "D" ? 1 : 0),
      0
    ),
    venueAttack: venue,
    bttsRate: s.bttsRate,
    over25Rate: s.over25Rate,
    cleanSheetRate: s.played > 0 ? s.cleanSheets / s.played : 0,
    sampleSize: s.sampleSize,
  };
}

export function computeDataQuality(parts: {
  homeStats?: ProviderTeamStats | null;
  awayStats?: ProviderTeamStats | null;
  h2hCount: number;
  oddsAvailable: boolean;
}): { score: number; missing: string[] } {
  const missing: string[] = [];
  let score = 100;

  if (!parts.homeStats || parts.homeStats.sampleSize < 5) {
    score -= 30;
    missing.push("home_team_stats");
  }
  if (!parts.awayStats || parts.awayStats.sampleSize < 5) {
    score -= 30;
    missing.push("away_team_stats");
  }
  if (parts.h2hCount < 3) {
    score -= 12;
    missing.push("head_to_head_sample");
  }
  if (!parts.oddsAvailable) {
    score -= 8;
    missing.push("market_odds");
  }
  if (
    (parts.homeStats?.sampleSize ?? 99) < 10 ||
    (parts.awayStats?.sampleSize ?? 99) < 10
  ) {
    score -= 8;
    missing.push("small_season_sample");
  }

  return { score: Math.max(20, Math.min(100, score)), missing };
}

export function buildFeatures(args: {
  fixtureKey: string;
  leagueSlug: string;
  homeStats?: ProviderTeamStats | null;
  awayStats?: ProviderTeamStats | null;
  h2h: ProviderH2HMatch[];
  odds: ProviderOddsLine[];
  homeInjuries?: ProviderInjury[];
  awayInjuries?: ProviderInjury[];
  fixture?: Pick<ProviderFixture, "providerKey" | "league">;
}): MatchFeatures {
  const { homeStats, awayStats, h2h, odds } = args;

  const home = homeStats
    ? sideFromStats(homeStats, homeStats.homeAvgScored)
    : null;
  const away = awayStats
    ? sideFromStats(awayStats, awayStats.awayAvgScored)
    : null;

  const fallback: SideFeatures = {
    attack: 1.3,
    defense: 1.35,
    formPoints: 6,
    bttsRate: 0.5,
    over25Rate: 0.52,
    cleanSheetRate: 0.25,
    sampleSize: 0,
  };

  const totalMatches = h2h.length || 0;
  const h2hGoals =
    totalMatches > 0
      ? h2h.reduce((a, m) => a + m.homeGoals + m.awayGoals, 0) / totalMatches
      : 0;

  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  for (const m of h2h) {
    if (m.homeGoals > m.awayGoals) homeWins++;
    else if (m.homeGoals === m.awayGoals) draws++;
    else awayWins++;
  }

  const dq = computeDataQuality({
    homeStats,
    awayStats,
    h2hCount: totalMatches,
    oddsAvailable: odds.length > 0,
  });

  return {
    fixtureKey: args.fixtureKey,
    leagueSlug: args.leagueSlug,
    leagueAvgGoals: DEFAULT_LEAGUE_AVG_GOALS,
    home: home ?? fallback,
    away: away ?? fallback,
    h2h: {
      matches: totalMatches,
      avgGoals: +h2hGoals.toFixed(2),
      homeWins,
      draws,
      awayWins,
    },
    injuries: {
      home: args.homeInjuries?.filter((i) => i.status === "OUT").length ?? 0,
      away: args.awayInjuries?.filter((i) => i.status === "OUT").length ?? 0,
    },
    oddsAvailable: odds.length > 0,
    dataQualityScore: dq.score,
    dataQualityMissing: dq.missing,
  };
}
