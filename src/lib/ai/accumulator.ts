/**
 * AI Accumulator Builder (§27). Combines top engine signals but ALWAYS
 * displays honest combined-probability reality and escalating risk warnings.
 */
import { prisma } from "@/lib/db";
import type { RiskBandName } from "@/lib/engine/score";
import { riskBand as riskBandOf } from "@/lib/engine/score";

export interface AccaSelection {
  fixtureId: string;
  match: string;
  league: string;
  kickoffAt: string;
  selection: string;
  label: string;
  probability: number;
  odds: number | null;
  riskScore: number;
}

export interface AccaResult {
  requested: number;
  selections: AccaSelection[];
  combinedOdds: number | null;
  estimatedProbability: number | null;
  riskBand: RiskBandName;
  averageRisk: number;
  warnings: string[];
  aiRecommendation: string;
}

const MAX_LEGS = 12;

function bandFromAvgRisk(avg: number, legs: number): RiskBandName {
  let r = avg;
  if (legs >= 6) r += 18;
  if (legs >= 10) r += 14;
  return riskBandOf(Math.min(99, Math.round(r)));
}

export async function buildAccumulator(
  requestedLegs: number,
  maxRiskScore = 62
): Promise<AccaResult> {
  const legs = Math.max(2, Math.min(MAX_LEGS, Math.floor(requestedLegs)));

  // Best primary signal per fixture: highest PENDING prediction confidence
  // with a risk ceiling, one per fixture.
  const preds = await prisma.prediction.findMany({
    where: {
      status: "PENDING",
      isPublished: true,
      verdict: { in: ["STRONG_SIGNAL", "MODERATE_SIGNAL"] },
      riskScore: { lte: maxRiskScore },
      fixture: {
        status: "SCHEDULED",
        kickoffAt: { gte: new Date(), lte: new Date(Date.now() + 36 * 3600_000) },
      },
    },
    orderBy: [{ confidenceScore: "desc" }, { riskScore: "asc" }],
    take: legs * 12,
    include: {
      fixture: {
        select: {
          id: true,
          kickoffAt: true,
          homeTeam: { select: { name: true } },
          awayTeam: { select: { name: true } },
          league: { select: { name: true } },
        },
      },
    },
  });

  const seenFixture = new Set<string>();
  const picks: AccaSelection[] = [];
  for (const p of preds) {
    if (seenFixture.has(p.fixtureId)) continue;
    seenFixture.add(p.fixtureId);
    picks.push({
      fixtureId: p.fixtureId,
      match: `${p.fixture.homeTeam.name} v ${p.fixture.awayTeam.name}`,
      league: p.fixture.league.name,
      kickoffAt: p.fixture.kickoffAt.toISOString(),
      selection: p.selection,
      label: p.marketType === "OVER_UNDER" ? p.selection.replace("_", " ") : p.selection,
      probability: p.modelProbability,
      odds: p.oddsUsed ?? null,
      riskScore: p.riskScore,
    });
    if (picks.length >= legs) break;
  }

  const n = picks.length;
  const combinedOdds =
    n > 0 && picks.every((s) => s.odds != null)
      ? +picks.reduce((acc, s) => acc * (s.odds as number), 1).toFixed(2)
      : null;
  const estimatedProbability =
    n > 0 ? +picks.reduce((acc, s) => acc * s.probability, 1).toFixed(4) : null;

  const avgRisk =
    n > 0 ? Math.round(picks.reduce((a, s) => a + s.riskScore, 0) / n) : 50;

  const warnings: string[] = [
    "Every leg multiplies risk: if ONE selection loses, the whole accumulator loses.",
    "Estimated probability of ALL selections landing is shown honestly — it is usually far lower than each single pick.",
    "Never stake money you cannot afford to lose. This tool is informational only.",
  ];
  if (n >= 6) {
    warnings.push(`${n} legs is HIGH variance. Large accumulators rarely land.`);
  }

  const riskBand = bandFromAvgRisk(avgRisk, n);
  const aiRecommendation =
    n >= 8
      ? "Consider reducing the number of selections — combined probability drops sharply with every added leg."
      : n >= 6
        ? "Consider trimming 1–2 weaker legs to materially improve your estimated probability."
        : "Selection mix looks balanced by model confidence and risk. Outcomes remain uncertain.";

  return {
    requested: requestedLegs,
    selections: picks,
    combinedOdds,
    estimatedProbability,
    riskBand,
    averageRisk: avgRisk,
    warnings,
    aiRecommendation,
  };
}
