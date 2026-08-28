/**
 * Prediction generation — engine output → auditable DB rows (§22/§33).
 */
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sportsProvider } from "@/lib/sports";
import { cached } from "@/lib/sports/cache";
import type {
  ProviderFixture,
  ProviderH2HMatch,
  ProviderOddsLine,
  ProviderTeamStats,
} from "@/lib/sports/types";
import { predictFixture } from "@/lib/engine";
import {
  FEATURE_VERSION,
  MODEL_VERSION,
  type FixtureContext,
} from "@/lib/engine/types";
import { logAudit } from "@/lib/audit";

export async function generateDailyPredictions(): Promise<{
  generated: number;
  skipped: number;
}> {
  const p = await sportsProvider();
  const horizon = new Date(Date.now() + 48 * 3600_000);

  const fixtures = await prisma.fixture.findMany({
    where: {
      kickoffAt: { gte: new Date(), lte: horizon },
      status: "SCHEDULED",
    },
    include: {
      homeTeam: { select: { providerKey: true, name: true } },
      awayTeam: { select: { providerKey: true, name: true } },
      league: { select: { slug: true, name: true } },
      season: { select: { providerKey: true } },
    },
    orderBy: { kickoffAt: "asc" },
    take: 150,
  });

  const model = await prisma.predictionModel.upsert({
    where: { version: MODEL_VERSION },
    create: {
      version: MODEL_VERSION,
      name: "Poisson DC + Form Ensemble",
      featureVersion: FEATURE_VERSION,
      parameters: { weightA: 0.55, weightB: 0.45 } as Prisma.InputJsonValue,
      isActive: true,
      notes: "Statistical ensemble. LLM narration only — never numbers.",
    },
    update: { isActive: true },
  });

  let generated = 0;
  let skipped = 0;

  for (const fx of fixtures) {
    const existing = await prisma.prediction.count({
      where: {
        fixtureId: fx.id,
        modelVersion: MODEL_VERSION,
        status: "PENDING",
      },
    });
    if (existing > 0) continue;

    const pf: ProviderFixture = {
      providerKey: fx.providerKey,
      league: { key: fx.league.slug, slug: fx.league.slug, name: fx.league.name },
      seasonKey: fx.season?.providerKey ?? "SEASON",
      kickoffAt: fx.kickoffAt.toISOString(),
      status: "SCHEDULED",
      homeTeam: { key: fx.homeTeam.providerKey, name: fx.homeTeam.name },
      awayTeam: { key: fx.awayTeam.providerKey, name: fx.awayTeam.name },
    };

    try {
      const ctx = await loadCtx(p, pf);
      const result = predictFixture(ctx);

      if (result.skipped || !result.primary) {
        skipped++;
        continue;
      }

      await persistPredictions(fx.id, model.id, result);
      generated += result.drafts.length;
    } catch (e) {
      console.error("[generate] failed:", fx.providerKey, e);
      skipped++;
    }
  }

  await prisma.dataSyncLog.create({
    data: {
      job: "PREDICTION_GENERATION",
      provider: p.key,
      status: "SUCCESS",
      itemsProcessed: generated,
    },
  });

  logAudit({
    action: "PREDICTIONS_GENERATED",
    entity: "system",
    meta: { generated, skipped, model: MODEL_VERSION },
  });

  return { generated, skipped };
}

async function loadCtx(
  p: Awaited<ReturnType<typeof sportsProvider>>,
  f: ProviderFixture
): Promise<FixtureContext> {
  const pairKey = `${f.homeTeam.key}|${f.awayTeam.key}`;

  const [homeStats, awayStats, h2h, odds, injuries] = await Promise.all([
    cached(`ts:${p.key}:${f.homeTeam.key}:${f.seasonKey}`, 21600, () =>
      p.getTeamStats(f.homeTeam.key, f.seasonKey)
    ) as Promise<ProviderTeamStats | null>,
    cached(`ts:${p.key}:${f.awayTeam.key}:${f.seasonKey}`, 21600, () =>
      p.getTeamStats(f.awayTeam.key, f.seasonKey)
    ) as Promise<ProviderTeamStats | null>,
    cached(`h2h:${p.key}:${pairKey}`, 3600, () =>
      p.getHeadToHead(f.homeTeam.key, f.awayTeam.key)
    ) as Promise<ProviderH2HMatch[]>,
    cached(`odds:${p.key}:${f.providerKey}`, 600, () =>
      p.getOdds(f.providerKey)
    ) as Promise<ProviderOddsLine[]>,
    cached(`inj:${p.key}:${f.providerKey}`, 1800, () =>
      p.getInjuries(f.providerKey)
    ),
  ]);

  const half = Math.ceil(injuries.length / 2);
  return {
    fixtureKey: f.providerKey,
    leagueSlug: f.league.slug,
    homeName: f.homeTeam.name,
    awayName: f.awayTeam.name,
    homeStats,
    awayStats,
    h2h,
    odds,
    homeInjuries: injuries.slice(0, half),
    awayInjuries: injuries.slice(half),
  };
}

type EngineResult = ReturnType<typeof predictFixture>;

async function persistPredictions(
  fixtureId: string,
  modelId: string,
  result: EngineResult
): Promise<void> {
  const jsonFeatures = {
    ...result.features,
    lambdaHome: result.lambdaHome,
    lambdaAway: result.lambdaAway,
    engines: result.engines,
  } as unknown as Prisma.InputJsonValue;

  await prisma.$transaction(async (tx) => {
    await tx.prediction.deleteMany({
      where: { fixtureId, modelVersion: MODEL_VERSION, status: "PENDING" },
    });

    for (const d of result.drafts) {
      const pred = await tx.prediction.create({
        data: {
          fixtureId,
          modelId,
          modelVersion: MODEL_VERSION,
          marketType: d.marketType,
          selection: d.selection,
          modelProbability: d.modelProbability,
          marketProbability: d.marketProbability ?? undefined,
          oddsUsed: d.oddsPrice ?? undefined,
          confidenceScore: d.confidenceScore,
          confidenceBand: d.confidenceBand,
          riskScore: d.riskScore,
          riskBand: d.riskBand,
          valueScore: d.valueScore ?? undefined,
          dataQualityScore: d.dataQualityScore,
          volatilityScore: d.volatilityScore,
          ensembleDisagreement: d.ensembleDisagreement,
          verdict: d.verdict,
          explanation: d.explanation,
          reasoning: d.reasoning as unknown as Prisma.InputJsonValue,
          status: "PENDING",
        },
      });
      await tx.predictionFeature.create({
        data: { predictionId: pred.id, features: jsonFeatures },
      });
    }
  });
}
