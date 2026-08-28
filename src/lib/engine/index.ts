/**
 * Prediction engine orchestrator (§20 pipeline).
 * Data → features → models → ensemble → scores → verdicts → facts.
 * Probabilities NEVER come from an LLM — the LLM only narrates later.
 */
import { selectionLabel, SEL, type Selection } from "@/lib/sports/types";
import { buildFeatures } from "./features";
import { runEnsemble } from "./ensemble";
import { MARKET_TYPE } from "./markets";
import * as S from "./score";
import {
  avoidExplanation,
  buildReasoning,
  insufficientExplanation,
} from "./explain";
import {
  MODEL_VERSION,
  type FixtureContext,
  type FixturePrediction,
  type PredictionDraft,
} from "./types";

/** provider market string per selection (odds lookup) */
const PROVIDER_MARKET: Record<string, string> = {
  HOME: "h2h", DRAW: "h2h", AWAY: "h2h",
  OVER_0_5: "over_under_0_5", UNDER_0_5: "over_under_0_5",
  OVER_1_5: "over_under_1_5", UNDER_1_5: "over_under_1_5",
  OVER_2_5: "over_under_2_5", UNDER_2_5: "over_under_2_5",
  OVER_3_5: "over_under_3_5", UNDER_3_5: "over_under_3_5",
  BTTS_YES: "btts", BTTS_NO: "btts",
};

const CANDIDATES: Selection[] = [
  SEL.HOME, SEL.DRAW, SEL.AWAY,
  SEL.DC_1X, SEL.DC_12, SEL.DC_X2,
  SEL.OVER_0_5, SEL.OVER_1_5, SEL.OVER_2_5, SEL.OVER_3_5,
  SEL.UNDER_1_5, SEL.UNDER_2_5, SEL.UNDER_3_5,
  SEL.BTTS_YES, SEL.BTTS_NO,
];

export function predictFixture(ctx: FixtureContext): FixturePrediction {
  const features = buildFeatures({
    fixtureKey: ctx.fixtureKey,
    leagueSlug: ctx.leagueSlug,
    homeStats: ctx.homeStats ?? null,
    awayStats: ctx.awayStats ?? null,
    h2h: ctx.h2h,
    odds: ctx.odds,
    homeInjuries: ctx.homeInjuries,
    awayInjuries: ctx.awayInjuries,
  });

  if (features.dataQualityScore < 60) {
    return {
      features,
      engines: ["poisson-dixon-coles", "form-weighted-empirical"],
      modelVersion: MODEL_VERSION,
      lambdaHome: 0,
      lambdaAway: 0,
      drafts: [],
      primary: null,
      intelligenceScore: null,
      skipped: "INSUFFICIENT_DATA",
      skipNote: insufficientExplanation(features.dataQualityMissing),
    };
  }

  const ens = runEnsemble(features);
  const sampleSize = Math.min(
    features.home.sampleSize,
    features.away.sampleSize
  );
  const totalInj = features.injuries.home + features.injuries.away;

  const vol = S.volatilityProxy({
    homeFormPoints: features.home.formPoints,
    awayFormPoints: features.away.formPoints,
    h2hAvgGoals: features.h2h.avgGoals || features.leagueAvgGoals,
    leagueAvgGoals: features.leagueAvgGoals,
    injuries: totalInj,
  });

  const oddsMap = new Map<string, number>();
  for (const o of ctx.odds) oddsMap.set(`${o.market}:${o.selection}`, o.price);

  const drafts: PredictionDraft[] = CANDIDATES.map((sel) => {
    const p = ens.probs[sel];
    if (p <= 0.001) return null;

    const price =
      oddsMap.get(`${PROVIDER_MARKET[sel] ?? ""}:${sel}`) ?? null;
    const base = {
      prob: p,
      odds: price,
      dataQualityScore: features.dataQualityScore,
      sampleSize,
      disagreement: ens.disagreement,
      volatility: vol,
      injuries: totalInj,
    };
    const conf = S.confidenceScore(base);
    const risk = S.riskScore(base);
    const value = S.valuePp(p, price);
    let verdict = S.verdictFor({
      confidence: conf,
      risk,
      dataQuality: features.dataQualityScore,
    });
    if (verdict === "INSUFFICIENT_DATA") verdict = "AVOID";

    const { facts, explanation } = buildReasoning({
      features,
      selection: sel,
      homeName: ctx.homeName,
      awayName: ctx.awayName,
      probability: p,
      confidence: conf,
      disagreement: ens.disagreement,
    });

    const draft: PredictionDraft = {
      marketType: MARKET_TYPE[sel],
      selection: sel,
      label: selectionLabel("x", sel),
      modelProbability: +p.toFixed(4),
      marketProbability: price ? +(100 / price).toFixed(1) : null,
      oddsPrice: price,
      valueScore: value,
      confidenceScore: conf,
      confidenceBand: S.confidenceBand(conf),
      riskScore: risk,
      riskBand: S.riskBand(risk),
      dataQualityScore: features.dataQualityScore,
      volatilityScore: Math.round(vol * 100),
      ensembleDisagreement: ens.disagreement,
      verdict,
      explanation: verdict === "AVOID" ? avoidExplanation(S.riskBand(risk)) : explanation,
      reasoning: facts,
    };
    return draft;
  }).filter((d): d is PredictionDraft => d !== null);

  drafts.sort(
    (x, y) =>
      y.confidenceScore -
      y.riskScore * 0.35 +
      (y.valueScore ?? 0) * 0.4 -
      (x.confidenceScore - x.riskScore * 0.35 + (x.valueScore ?? 0) * 0.4)
  );

  const primary = drafts[0] ?? null;
  const intel =
    primary && primary.verdict !== "AVOID"
      ? S.intelligenceScore({
          confidence: primary.confidenceScore,
          risk: primary.riskScore,
          value: primary.valueScore,
          dataQuality: features.dataQualityScore,
        })
      : null;

  return {
    features,
    engines: ens.engines,
    modelVersion: MODEL_VERSION,
    lambdaHome: +ens.a.lambdaHome.toFixed(3),
    lambdaAway: +ens.a.lambdaAway.toFixed(3),
    drafts,
    primary,
    intelligenceScore: intel,
  };
}
