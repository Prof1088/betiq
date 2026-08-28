/**
 * BetIQ sports data contracts (§34).
 * Every vendor adapter normalizes into these shapes — the rest of the
 * codebase never imports a vendor SDK directly.
 */

export type FixtureStatus = "SCHEDULED" | "LIVE" | "FINISHED" | "POSTPONED" | "CANCELLED";

export interface ProviderLeagueRef {
  key: string;
  slug: string;
  name: string;
  country?: string;
}

export interface ProviderTeamRef {
  key: string;
  name: string;
  shortName?: string;
  logoUrl?: string;
}

export interface ProviderFixture {
  providerKey: string;
  league: ProviderLeagueRef;
  seasonKey: string;
  kickoffAt: string; // ISO
  status: FixtureStatus;
  minute?: number;
  homeScore?: number;
  awayScore?: number;
  homeTeam: ProviderTeamRef;
  awayTeam: ProviderTeamRef;
  venue?: string;
  round?: string;
}

export interface ProviderTeamStats {
  teamKey: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  cleanSheets: number;
  formLast5: string; // "WWDLW"
  avgScored: number;
  avgConceded: number;
  bttsRate: number; // 0..1
  over25Rate: number; // 0..1
  homeAvgScored?: number;
  awayAvgScored?: number;
  sampleSize: number;
}

export interface ProviderOddsLine {
  market: string; // h2h | over_under_1_5 | over_under_2_5 | over_under_3_5 | btts
  selection: string;
  price: number; // decimal
  bookmaker?: string;
}

export interface ProviderH2HMatch {
  date: string; // ISO
  homeName: string;
  awayName: string;
  homeGoals: number;
  awayGoals: number;
}

export interface ProviderInjury {
  playerName: string;
  status: string; // OUT | DOUBTFUL | SUSPENDED
  reason?: string;
}

/** Vendor-agnostic contract (§34) */
export interface SportsDataProvider {
  readonly key: string;
  readonly label: string;
  /** true ⇒ data is generated demo data and must be labeled in UI (§72) */
  readonly isDemo: boolean;
  listLeagues(): Promise<ProviderLeagueRef[]>;
  getFixtures(fromISO: string, toISO: string): Promise<ProviderFixture[]>;
  /** finished fixtures for result-sync/settlement */
  getFinished(fromISO: string, toISO: string): Promise<ProviderFixture[]>;
  getTeamStats(
    teamKey: string,
    seasonKey: string
  ): Promise<ProviderTeamStats | null>;
  getHeadToHead(aKey: string, bKey: string): Promise<ProviderH2HMatch[]>;
  getOdds(fixtureKey: string): Promise<ProviderOddsLine[]>;
  getInjuries(fixtureKey: string): Promise<ProviderInjury[]>;
}

/* ── Selection codes (§19 markets) ── */

export const SEL = {
  HOME: "HOME",
  DRAW: "DRAW",
  AWAY: "AWAY",
  DC_1X: "DC_1X",
  DC_12: "DC_12",
  DC_X2: "DC_X2",
  OVER_0_5: "OVER_0_5",
  OVER_1_5: "OVER_1_5",
  OVER_2_5: "OVER_2_5",
  OVER_3_5: "OVER_3_5",
  UNDER_1_5: "UNDER_1_5",
  UNDER_2_5: "UNDER_2_5",
  UNDER_3_5: "UNDER_3_5",
  BTTS_YES: "BTTS_YES",
  BTTS_NO: "BTTS_NO",
  DNB_HOME: "DNB_HOME",
  DNB_AWAY: "DNB_AWAY",
} as const;

export type Selection = (typeof SEL)[keyof typeof SEL];

export function selectionLabel(market: string, sel: string): string {
  switch (sel) {
    case SEL.HOME:
      return "Home Win";
    case SEL.DRAW:
      return "Draw";
    case SEL.AWAY:
      return "Away Win";
    case SEL.DC_1X:
      return "Home or Draw";
    case SEL.DC_12:
      return "Home or Away";
    case SEL.DC_X2:
      return "Draw or Away";
    case SEL.OVER_0_5:
      return "Over 0.5 Goals";
    case SEL.OVER_1_5:
      return "Over 1.5 Goals";
    case SEL.OVER_2_5:
      return "Over 2.5 Goals";
    case SEL.OVER_3_5:
      return "Over 3.5 Goals";
    case SEL.UNDER_1_5:
      return "Under 1.5 Goals";
    case SEL.UNDER_2_5:
      return "Under 2.5 Goals";
    case SEL.UNDER_3_5:
      return "Under 3.5 Goals";
    case SEL.BTTS_YES:
      return "Both Teams To Score — Yes";
    case SEL.BTTS_NO:
      return "Both Teams To Score — No";
    case SEL.DNB_HOME:
      return "Draw No Bet — Home";
    case SEL.DNB_AWAY:
      return "Draw No Bet — Away";
    default:
      return sel;
  }
}
