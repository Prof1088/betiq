/**
 * Ensemble (§20): weighted blend of the two statistical models.
 * Disagreement is measured, NOT averaged away — it feeds the risk engine.
 */
import type { MatchFeatures } from "./features";
import type { ModelOutput, Probs } from "./markets";
import { modelA } from "./model-a";
import { modelB } from "./model-b";

const WEIGHT_A = 0.55;
const WEIGHT_B = 0.45;

export interface EnsembleResult {
  probs: Probs;
  /** mean |A−B| across every selection (0..~0.35) */
  disagreement: number;
  maxDisagreement: number;
  a: ModelOutput;
  b: ModelOutput;
  version: string;
  engines: [string, string];
}

export function runEnsemble(f: MatchFeatures): EnsembleResult {
  const a = modelA(f);
  const b = modelB(f);

  let sumAbs = 0;
  let maxAbs = 0;
  let n = 0;
  for (const k of Object.keys(a.probs) as (keyof Probs)[]) {
    const d = Math.abs(a.probs[k] - b.probs[k]);
    sumAbs += d;
    if (d > maxAbs) maxAbs = d;
    n++;
  }
  const disagreement = n > 0 ? sumAbs / n : 0;

  const probs = {} as Probs;
  for (const k of Object.keys(a.probs) as (keyof Probs)[]) {
    probs[k] = a.probs[k] * WEIGHT_A + b.probs[k] * WEIGHT_B;
  }

  return {
    probs,
    disagreement: +disagreement.toFixed(4),
    maxDisagreement: +maxAbs.toFixed(4),
    a,
    b,
    version: "1.0.0",
    engines: [a.engine, b.engine],
  };
}
