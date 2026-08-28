/** Persist one historical fixture's predictions through the real engine. */
import { prisma } from "@/lib/db";
import { predictFixture } from "@/lib/engine";
import { outcomeFor } from "@/lib/services/settlement-service";
import type {
  ProviderFixture,
  ProviderTeamStats,
  SportsDataProvider,
} from "@/lib/sports/types";
import type { PredictionDraft } from "@/lib/engine/types";

let modelIdCache: string | null = null;
async function ensureModel(): Promise<string> {
  if (modelIdCache) return modelIdCache;
  const m = await prisma.predictionModel.upsert({
    where: { version: "v1.4.0" },
    create: {
      version: "v1.4.0",
      name: "Poisson DC + Form Ensemble",
      featureVersion: "fv1",
      parameters: {} as never,
      isActive: true,
    },
    update: {},
  });
  modelIdCache = m.id;
  return m.id;
}

export async function persistHistoryFixture(
  provider: SportsDataProvider,
  f: ProviderFixture
): Promise<number> {
  if (f.homeScore == null || f.awayScore == null) return 0;

  const [hs, as]: (ProviderTeamStats | null)[] = await Promise.all([
    provider.getTeamStats(f.homeTeam.key, f.seasonKey),
    provider.getTeamStats(f.awayTeam.key, f.seasonKey),
  ]);
  const [h2h, odds] = await Promise.all([
    provider.getHeadToHead(f.homeTeam.key, f.awayTeam.key),
    provider.getOdds(f.providerKey),
  ]);

  const result = predictFixture({
    fixtureKey: f.providerKey,
    leagueSlug: f.league.slug,
    homeName: f.homeTeam.name,
    awayName: f.awayTeam.name,
    homeStats: hs,
    awayStats: as,
    h2h,
    odds,
  });
  if (!result.primary || result.skipped) return 0;

  const picks = [
    result.primary,
    result.drafts.find((x) => x !== result.primary && x.marketType === "OVER_UNDER"),
    result.drafts.find((x) => x !== result.primary && x.marketType === "BTTS"),
  ].filter((x): x is PredictionDraft => x != null);

  const kickoff = new Date(f.kickoffAt);
  const finalH = f.homeScore;
  const finalA = f.awayScore;

  /* ── reference rows ── */
  const sport = await prisma.sport.upsert({
    where: { key: "football" },
    create: { key: "football", name: "Football" },
    update: {},
  });
  const league = await prisma.league.upsert({
    where: { slug: f.league.slug },
    create: {
      slug: f.league.slug, name: f.league.name, country: f.league.country,
      sportId: sport.id, providerKey: f.league.slug,
    },
    update: {},
  });
  const home = await prisma.team.upsert({
    where: { providerKey: f.homeTeam.key },
    create: {
      providerKey: f.homeTeam.key, slug: f.homeTeam.key,
      name: f.homeTeam.name, shortName: f.homeTeam.shortName,
      primaryLeagueId: league.id,
    },
    update: {},
  });
  const away = await prisma.team.upsert({
    where: { providerKey: f.awayTeam.key },
    create: {
      providerKey: f.awayTeam.key, slug: f.awayTeam.key,
      name: f.awayTeam.name, shortName: f.awayTeam.shortName,
      primaryLeagueId: league.id,
    },
    update: {},
  });

  let fixtureRow = await prisma.fixture.findUnique({
    where: { providerKey: f.providerKey },
  });
  if (!fixtureRow) {
    fixtureRow = await prisma.fixture.create({
      data: {
        providerKey: f.providerKey,
        leagueId: league.id,
        homeTeamId: home.id,
        awayTeamId: away.id,
        kickoffAt: kickoff,
        status: "FINISHED",
        homeScore: finalH,
        awayScore: finalA,
      },
    });
  }

  let saved = 0;
  for (const draft of picks) {
    const status = outcomeFor(draft.selection, finalH, finalA);
    const roi =
      draft.oddsPrice != null
        ? status === "WON"
          ? +(draft.oddsPrice - 1).toFixed(3)
          : status === "LOST"
            ? -1
            : 0
        : null;

    const pred = await prisma.prediction.create({
      data: {
        fixtureId: fixtureRow.id,
        modelId: await ensureModel(),
        modelVersion: "v1.4.0",
        marketType: draft.marketType,
        selection: draft.selection,
        modelProbability: draft.modelProbability,
        oddsUsed: draft.oddsPrice ?? undefined,
        confidenceScore: draft.confidenceScore,
        confidenceBand: draft.confidenceBand,
        riskScore: draft.riskScore,
        riskBand: draft.riskBand,
        valueScore: draft.valueScore ?? undefined,
        dataQualityScore: draft.dataQualityScore,
        volatilityScore: draft.volatilityScore,
        ensembleDisagreement: draft.ensembleDisagreement,
        verdict: draft.verdict,
        explanation: draft.explanation,
        reasoning: draft.reasoning as never,
        createdAt: new Date(kickoff.getTime() - 3 * 3600_000),
        status,
        settledAt: new Date(kickoff.getTime() + 2 * 3600_000),
      },
    });
    await prisma.predictionResult.create({
      data: {
        predictionId: pred.id,
        fixtureId: fixtureRow.id,
        status,
        homeScore: finalH,
        awayScore: finalA,
        oddsUsed: draft.oddsPrice ?? undefined,
        roiImpact: roi ?? undefined,
        settledAt: new Date(kickoff.getTime() + 2 * 3600_000),
      },
    });
    saved++;
  }
  return saved;
}
