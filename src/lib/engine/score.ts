/**
 * Scoring layer — confidence (§23), risk (§24), potential value (§25),
 * verdicts incl. the AVOID engine (§18). Pure math over model outputs.
 */
import { clamp } from "@/lib/utils";

export type ConfidenceBandName =
  | "VERY_LOW"
  | "LOW"
  | "MODERATE"
  | "HIGH"
  | "VERY_HIGH";

export type RiskBandName = "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH";

export function confidenceBand(score: number): ConfidenceBandName {
  if (score >= 85) return "VERY_HIGH";
  if (score >= 75) return "HIGH";
  if (score >= 65) return "MODERATE";
  if (score >= 50) return "LOW";
  return "VERY_LOW";
}

export function riskBand(score: number): RiskBandName {
  if (score >= 70) return "VERY_HIGH";
  if (score >= 50) return "HIGH";
  if (score >= 30) return "MODERATE";
  return "LOW";
}

export interface ScoreInput {
  prob: number;
  odds?: number | null;
  dataQualityScore: number;
  sampleSize: number;
  disagreement: number; // ensemble mean abs spread
  volatility: number; // 0..1
  injuries: number;
}

/** Confidence ≠ probability (§23): decisiveness + agreement + data quality. */
export function confidenceScore(i: ScoreInput): number {
  const decisiveness = clamp((i.prob - 0.33) / 0.47, 0, 1);
  const agreement = clamp(1 - i.disagreement / 0.18, 0, 1);
  const dq = i.dataQualityScore / 100;
  const sample = Math.min(i.sampleSize, 25) / 25;

  const c =
    34 +
    decisiveness * 26 +
    agreement * 20 +
    dq * 12 +
    sample * 8 -
    (i.injuries >= 3 ? 4 : i.injuries > 0 ? 2 : 0);

  return Math.round(clamp(c, 5, 97));
}

export function riskScore(i: ScoreInput): number {
  const dis = clamp(i.disagreement / 0.22, 0, 1);
  let r =
    14 +
    dis * 38 +
    i.volatility * 24 +
    ((100 - i.dataQualityScore) * 0.18);

  if (i.odds != null && i.odds > 0 && i.odds < 1.32) r += 5; // heavy-favourite fragility
  if (i.injuries >= 3) r += 8;
  else if (i.injuries >= 1) r += 4;

  return Math.round(clamp(r, 2, 98));
}

/** §25 Potential Value in percentage points — never "guaranteed profit". */
export function valuePp(prob: number, odds?: number | null): number | null {
  if (!odds || odds <= 1.01) return null;
  const implied = (1 / odds) * 100;
  return +(prob * 100 - implied).toFixed(1);
}

export type VerdictName =
  | "STRONG_SIGNAL"
  | "MODERATE_SIGNAL"
  | "WEAK_SIGNAL"
  | "AVOID"
  | "INSUFFICIENT_DATA";

/** §18 AVOID engine — refusing to select is a first-class outcome. */
export function verdictFor(args: {
  confidence: number;
  risk: number;
  dataQuality: number;
}): VerdictName {
  if (args.dataQuality < 60) return "INSUFFICIENT_DATA";
  if (args.confidence >= 72 && args.risk <= 45) return "STRONG_SIGNAL";
  if (args.confidence >= 60 && args.risk <= 62) return "MODERATE_SIGNAL";
  if (args.confidence >= 50 && args.risk <= 78) return "WEAK_SIGNAL";
  return "AVOID";
}

/** Volatility proxy from feature dispersion (no external odds history yet). */
export function volatilityProxy(inputs: {
  homeFormPoints: number;
  awayFormPoints: number;
  h2hAvgGoals: number;
  leagueAvgGoals: number;
  injuries: number;
}): number {
  const formSpread = Math.abs(
    inputs.homeFormPoints - inputs.awayFormPoints
  );
  const goalSurprise =
    Math.abs(inputs.h2hAvgGoals - inputs.leagueAvgGoals) / inputs.leagueAvgGoals;
  let v = 0.34 + (1 - formSpread / 15) * 0.16 + goalSurprise * 0.12;
  v += Math.min(inputs.injuries, 3) * 0.03;
  return +clamp(v, 0.2, 0.75).toFixed(2);
}

/** §15 BetIQ Intelligence Score (0-100) for the match page header. */
export function intelligenceScore(parts: {
  confidence: number;
  risk: number;
  value: number | null;
  dataQuality: number;
}): number {
  const v = parts.value == null ? 0 : clamp(parts.value, -10, 25) / 25;
  const s =
    parts.confidence * 0.42 +
    (100 - parts.risk) * 0.23 +
    parts.dataQuality * 0.2 +
    v * 15;
  return Math.round(clamp(s, 5, 99));
}
