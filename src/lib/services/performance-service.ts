/**
 * Performance analytics (§30–32) — public transparency metrics.
 * Computed from settled PredictionResult rows joined to their predictions.
 */
import { prisma } from "@/lib/db";

export interface PerfBucket {
  predictions: number;
  won: number;
  lost: number;
  void: number;
  winRate: number | null; // decided only
  roi: number | null; // % on settled-with-odds stakes
  profitFactor: number | null;
  brier: number | null; // needs model probabilities
}

export interface JoinedRow {
  status: "WON" | "LOST" | "VOID";
  roiImpact: number | null;
  marketType: string;
  confidenceBand: string;
  riskBand: string;
  leagueSlug: string | null;
  modelVersion: string;
  modelProbability: number;
  settledAt: Date;
}

async function loadRows(filter?: {
  from?: Date;
  to?: Date;
}): Promise<JoinedRow[]> {
  const results = await prisma.predictionResult.findMany({
    where:
      filter?.from || filter?.to
        ? { settledAt: { gte: filter.from, lte: filter.to } }
        : {},
    select: {
      status: true,
      roiImpact: true,
      settledAt: true,
      prediction: {
        select: {
          marketType: true,
          confidenceBand: true,
          riskBand: true,
          modelVersion: true,
          modelProbability: true,
          fixture: { select: { league: { select: { slug: true } } } },
        },
      },
    },
    orderBy: { settledAt: "desc" },
    take: 12000,
  });

  return results
    .filter((r) => r.prediction)
    .map((r) => ({
      status: r.status as JoinedRow["status"],
      roiImpact: r.roiImpact,
      marketType: r.prediction!.marketType,
      confidenceBand: r.prediction!.confidenceBand,
      riskBand: r.prediction!.riskBand,
      leagueSlug: r.prediction!.fixture?.league?.slug ?? null,
      modelVersion: r.prediction!.modelVersion,
      modelProbability: r.prediction!.modelProbability,
      settledAt: r.settledAt,
    }));
}

function reduce(rows: JoinedRow[]): PerfBucket {
  let won = 0,
    lost = 0,
    voided = 0;
  let grossWin = 0,
    grossLoss = 0,
    stakeCount = 0,
    stakeSumRoi = 0;
  let brierSum = 0,
    brierN = 0;

  for (const r of rows) {
    if (r.status === "WON") won++;
    else if (r.status === "LOST") lost++;
    else voided++;

    if (r.roiImpact != null) {
      stakeCount++;
      stakeSumRoi += r.roiImpact;
      if (r.roiImpact > 0) grossWin += r.roiImpact;
      else grossLoss += Math.abs(r.roiImpact);
    }

    if (r.status !== "VOID") {
      const y = r.status === "WON" ? 1 : 0;
      brierSum += Math.pow(r.modelProbability - y, 2);
      brierN++;
    }
  }

  const decided = won + lost;
  return {
    predictions: rows.length,
    won,
    lost,
    void: voided,
    winRate: decided > 0 ? +(won / decided).toFixed(4) : null,
    roi:
      stakeCount > 0 ? +((stakeSumRoi / stakeCount) * 100).toFixed(2) : null,
    profitFactor:
      grossLoss > 0 ? +(grossWin / grossLoss).toFixed(3) : grossWin > 0 ? null : null,
    brier: brierN > 0 ? +(brierSum / brierN).toFixed(4) : null,
  };
}

export async function overallPerformance(filter?: {
  from?: Date;
  to?: Date;
}): Promise<PerfBucket> {
  return reduce(await loadRows(filter));
}

function groupBy(rows: JoinedRow[], keyFn: (r: JoinedRow) => string) {
  const map = new Map<string, JoinedRow[]>();
  for (const r of rows) {
    const k = keyFn(r);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(r);
  }
  return map;
}

export async function performanceByMarket(): Promise<
  Record<string, PerfBucket>
> {
  const rows = await loadRows();
  const out: Record<string, PerfBucket> = {};
  for (const [k, v] of groupBy(rows, (r) => r.marketType)) out[k] = reduce(v);
  return out;
}

export async function performanceByConfidence(): Promise<
  Record<string, PerfBucket>
> {
  const rows = await loadRows();
  const out: Record<string, PerfBucket> = {};
  for (const [k, v] of groupBy(rows, (r) => r.confidenceBand)) out[k] = reduce(v);
  return out;
}

export async function performanceByRisk(): Promise<
  Record<string, PerfBucket>
> {
  const rows = await loadRows();
  const out: Record<string, PerfBucket> = {};
  for (const [k, v] of groupBy(rows, (r) => r.riskBand)) out[k] = reduce(v);
  return out;
}

export async function performanceByLeague(): Promise<
  Record<string, PerfBucket>
> {
  const rows = await loadRows();
  const out: Record<string, PerfBucket> = {};
  for (const [k, v] of groupBy(rows, (r) => r.leagueSlug ?? "unknown"))
    out[k] = reduce(v);
  return out;
}

/** Recent settled predictions for the public results feed. */
export async function recentSettled(limit = 40) {
  return prisma.predictionResult.findMany({
    where: {},
    orderBy: { settledAt: "desc" },
    take: limit,
    select: {
      id: true,
      status: true,
      homeScore: true,
      awayScore: true,
      settledAt: true,
      roiImpact: true,
      prediction: {
        select: {
          id: true,
          selection: true,
          marketType: true,
          modelVersion: true,
          fixture: {
            select: {
              id: true,
              kickoffAt: true,
              homeTeam: { select: { name: true } },
              awayTeam: { select: { name: true } },
              league: { select: { name: true, slug: true } },
            },
          },
        },
      },
    },
  });
}
