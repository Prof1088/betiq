/** Slip line parsing & prediction matching helpers (used by slip-analyzer). */
import { prisma } from "@/lib/db";

const STOPWORDS = new Set([
  "win", "wins", "to", "vs", "v", "over", "under", "goals", "goal", "both",
  "teams", "team", "score", "draw", "no", "bet", "double", "chance", "yes",
  "or", "and", "fc", "the", "a", "match", "result",
]);

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokensOf(s: string): string[] {
  return norm(s)
    .split(" ")
    .filter((t) => t.length > 1 && !STOPWORDS.has(t) && !/^\d/.test(t));
}

export interface CandidatePred {
  id: string;
  selection: string;
  marketType: string;
  modelProbability: number;
  confidenceScore: number;
  riskScore: number;
  oddsUsed: number | null;
  fixtureId: string;
  homeName: string;
  awayName: string;
  league: string;
}

export async function candidatePool(): Promise<CandidatePred[]> {
  const rows = await prisma.prediction.findMany({
    where: {
      status: "PENDING",
      isPublished: true,
      fixture: {
        status: "SCHEDULED",
        kickoffAt: {
          gte: new Date(),
          lte: new Date(Date.now() + 48 * 3600_000),
        },
      },
    },
    orderBy: [{ confidenceScore: "desc" }],
    take: 900,
    select: {
      id: true,
      selection: true,
      marketType: true,
      modelProbability: true,
      confidenceScore: true,
      riskScore: true,
      oddsUsed: true,
      fixtureId: true,
      fixture: {
        select: {
          homeTeam: { select: { name: true } },
          awayTeam: { select: { name: true } },
          league: { select: { name: true } },
        },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    selection: r.selection,
    marketType: r.marketType,
    modelProbability: r.modelProbability,
    confidenceScore: r.confidenceScore,
    riskScore: r.riskScore,
    oddsUsed: r.oddsUsed,
    fixtureId: r.fixtureId,
    homeName: r.fixture.homeTeam.name,
    awayName: r.fixture.awayTeam.name,
    league: r.fixture.league.name,
  }));
}

export function detectMarket(lineNorm: string): string {
  const over = lineNorm.match(/over\s*(\d)\s*\.?\s*(\d)/);
  if (over) return `OVER_${over[1]}_${over[2]}`;
  const under = lineNorm.match(/under\s*(\d)\s*\.?\s*(\d)/);
  if (under) return `UNDER_${under[1]}_${under[2]}`;
  if (/btts|both teams/.test(lineNorm))
    return /\bno\b/.test(lineNorm) ? "BTTS_NO" : "BTTS_YES";
  if (/draw no bet|dnb/.test(lineNorm)) return "DNB";
  if (/double chance|\bor\b/.test(lineNorm)) return "DC";
  if (/\bdraw\b/.test(lineNorm)) return "DRAW";
  return "MR";
}
