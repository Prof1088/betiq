/**
 * DEMO SportsDataProvider (§72). Deterministic, clearly-labeled mock data so
 * the platform runs end-to-end without paid vendor keys. Production
 * deployments configure API-Football / football-data.org / Sportmonks.
 */
import { poissonPmf } from "@/lib/engine/poisson";
import type {
  ProviderFixture,
  ProviderH2HMatch,
  ProviderInjury,
  ProviderLeagueRef,
  ProviderTeamStats,
  SportsDataProvider,
} from "./types";
import { clamp01, rngFor } from "./mock-data";
import { DEMO_LEAGUES } from "./mock-data";
import { buildRange, demoTeamOf, lookupFixture, teamLambdas } from "./demo-schedule";
import { generateOdds } from "./demo-odds";

const INJURY_NAMES = [
  "O. Otieno", "K. Mutua", "D. Ochieng", "S. Njoroge", "A. Kimani",
  "J. Odhiambo", "M. Wanjala", "B. Achieng", "T. Mwangi", "L. Barasa",
];
const INJURY_REASONS = [
  "Hamstring injury", "Knock", "Suspension", "Illness", "Ankle sprain",
];

function sample(lambda: number, seed: string): number {
  const u = rngFor(seed)();
  let cum = 0;
  for (let k = 0; k <= 7; k++) {
    cum += poissonPmf(k, lambda);
    if (u <= cum) return k;
  }
  return 2;
}

function teamStats(
  teamKey: string,
  seasonKey: string
): ProviderTeamStats | null {
  const t = demoTeamOf(teamKey);
  if (!t) return null;
  const r = rngFor(`stats:${teamKey}:${seasonKey}`);
  const jit = () => r() - 0.5;

  const avgScored = Math.min(3.2, Math.max(0.4, 0.55 + (t.str / 100) * 1.75 + jit() * 0.3));
  const avgConceded = Math.min(2.9, Math.max(0.35, 2.2 - (t.str / 100) * 1.5 + jit() * 0.25));
  const played = 20 + Math.floor(r() * 6);
  const ppg = Math.min(2.45, Math.max(0.45, 0.55 + ((t.str - 30) / 60) * 2.1));

  let won = Math.min(played - 1, Math.round((ppg * played) / 3 * 0.92));
  let drawn = Math.max(1, Math.round(played * (0.4 - Math.abs(ppg - 1.4) * 0.1)));
  drawn = Math.min(drawn, played - won);
  let lost = played - won - drawn;
  if (lost < 0) { lost = 0; drawn = played - won; }

  let form = "";
  for (let i = 0; i < 5; i++) {
    const u = r();
    form += u < ppg / 2.7 ? "W" : u < ppg / 2.7 + 0.24 ? "D" : "L";
  }

  return {
    teamKey,
    played,
    won,
    drawn,
    lost,
    goalsFor: Math.round(avgScored * played),
    goalsAgainst: Math.round(avgConceded * played),
    cleanSheets: Math.max(0, Math.round(played * clamp01(0.52 - (avgConceded - 1.1) * 0.3))),
    formLast5: form,
    avgScored: +avgScored.toFixed(2),
    avgConceded: +avgConceded.toFixed(2),
    bttsRate: +clamp01(0.3 + avgScored * 0.1 + avgConceded * 0.09 - 0.12 + jit() * 0.06).toFixed(2),
    over25Rate: +clamp01(0.34 + (avgScored + avgConceded - 2.6) * 0.16 + jit() * 0.05).toFixed(2),
    homeAvgScored: +(avgScored * 1.26).toFixed(2),
    awayAvgScored: +(avgScored * 0.82).toFixed(2),
    sampleSize: played,
  };
}

function h2h(aKey: string, bKey: string): ProviderH2HMatch[] {
  const ta = demoTeamOf(aKey);
  const tb = demoTeamOf(bKey);
  if (!ta || !tb) return [];
  const pair = [aKey, bKey].sort().join("|");
  const out: ProviderH2HMatch[] = [];
  for (let i = 0; i < 5; i++) {
    const r = rngFor(`h2h:${pair}:${i}`);
    const homeIsA = r() < 0.5;
    const h = homeIsA ? ta : tb;
    const a = homeIsA ? tb : ta;
    const { lh, la } = teamLambdas(h, a);
    const d = new Date();
    d.setDate(d.getDate() - (95 + i * 120 + Math.floor(r() * 40)));
    out.push({
      date: d.toISOString(),
      homeName: h.name,
      awayName: a.name,
      homeGoals: sample(lh, `${pair}|${i}|hg`),
      awayGoals: sample(la, `${pair}|${i}|ag`),
    });
  }
  return out;
}

function injuriesFor(fixtureKey: string): ProviderInjury[] {
  const r = rngFor(`inj:${fixtureKey}`);
  if (r() > 0.35) return [];
  const n = 1 + Math.floor(r() * 2);
  const out: ProviderInjury[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      playerName: INJURY_NAMES[Math.floor(r() * INJURY_NAMES.length)],
      status: r() < 0.7 ? "OUT" : "DOUBTFUL",
      reason: INJURY_REASONS[Math.floor(r() * INJURY_REASONS.length)],
    });
  }
  return out;
}

export const demoProvider: SportsDataProvider = {
  key: "mock",
  label: "BetIQ Demo Data",
  isDemo: true,

  async listLeagues(): Promise<ProviderLeagueRef[]> {
    return DEMO_LEAGUES.map((l) => ({
      key: l.slug,
      slug: l.slug,
      name: l.name,
      country: l.country,
    }));
  },

  async getFixtures(fromISO: string, toISO: string): Promise<ProviderFixture[]> {
    return buildRange(fromISO, toISO).filter((f) => f.status !== "FINISHED");
  },

  async getFinished(fromISO: string, toISO: string): Promise<ProviderFixture[]> {
    return buildRange(fromISO, toISO).filter((f) => f.status === "FINISHED");
  },

  async getTeamStats(teamKey: string, seasonKey: string) {
    return teamStats(teamKey, seasonKey);
  },

  async getHeadToHead(aKey: string, bKey: string) {
    return h2h(aKey, bKey);
  },

  async getOdds(fixtureKey: string) {
    return generateOdds(fixtureKey);
  },

  async getInjuries(fixtureKey: string) {
    return injuriesFor(fixtureKey);
  },
};
