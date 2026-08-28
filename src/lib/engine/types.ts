/** Shared prediction-engine contracts. */
import type {
  ProviderH2HMatch,
  ProviderInjury,
  ProviderOddsLine,
  ProviderTeamStats,
  Selection,
} from "@/lib/sports/types";
import type { MatchFeatures } from "./features";
import type { MarketTypeName } from "./markets";
import type { ReasonFact } from "./explain";
import type * as S from "./score";

export const MODEL_VERSION = "v1.4.0";
export const FEATURE_VERSION = "fv1";

export interface FixtureContext {
  fixtureKey: string;
  leagueSlug: string;
  homeName: string;
  awayName: string;
  homeStats?: ProviderTeamStats | null;
  awayStats?: ProviderTeamStats | null;
  h2h: ProviderH2HMatch[];
  odds: ProviderOddsLine[];
  homeInjuries?: ProviderInjury[];
  awayInjuries?: ProviderInjury[];
}

export interface PredictionDraft {
  marketType: MarketTypeName;
  selection: Selection;
  label: string;
  modelProbability: number;
  marketProbability: number | null;
  oddsPrice: number | null;
  valueScore: number | null;
  confidenceScore: number;
  confidenceBand: S.ConfidenceBandName;
  riskScore: number;
  riskBand: S.RiskBandName;
  dataQualityScore: number;
  volatilityScore: number;
  ensembleDisagreement: number;
  verdict: S.VerdictName;
  explanation: string;
  reasoning: ReasonFact[];
}

export interface FixturePrediction {
  features: MatchFeatures;
  engines: [string, string];
  modelVersion: string;
  lambdaHome: number;
  lambdaAway: number;
  drafts: PredictionDraft[]; // best-first
  primary: PredictionDraft | null;
  intelligenceScore: number | null;
  skipped?: "INSUFFICIENT_DATA";
  skipNote?: string;
}
