/** DEMO DATASET combiner (§72: clearly labeled mock data). */
import { EUROPE_LEAGUES_A, type RawLeague } from "./demo-europe-a";
import { EUROPE_LEAGUES_B } from "./demo-europe-b";
import { AFRICA_LEAGUES } from "./demo-africa";

export interface DemoTeam {
  key: string;
  name: string;
  short: string;
  /** base strength 0-100 used to synthesize plausible stats */
  str: number;
}

export interface DemoLeague {
  slug: string;
  name: string;
  country?: string;
  teams: DemoTeam[];
}

function mapLeague(r: RawLeague): DemoLeague {
  return {
    slug: r.slug,
    name: r.name,
    country: r.country,
    teams: r.teams.map(([key, name, short, str]) => ({
      key,
      name,
      short,
      str,
    })),
  };
}

export const DEMO_LEAGUES: DemoLeague[] = [
  ...EUROPE_LEAGUES_A,
  ...EUROPE_LEAGUES_B,
  ...AFRICA_LEAGUES,
].map(mapLeague);

export function findDemoTeam(key: string): DemoTeam | undefined {
  for (const l of DEMO_LEAGUES)
    for (const t of l.teams) if (t.key === key) return t;
  return undefined;
}

export function findDemoLeague(slug: string): DemoLeague | undefined {
  return DEMO_LEAGUES.find((l) => l.slug === slug);
}

/* ── Deterministic PRNG utilities ── */

export function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — small fast seeded PRNG */
export function rngFromSeed(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rngFor = (key: string): (() => number) =>
  rngFromSeed(hashString(key));

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
