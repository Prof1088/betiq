/**
 * Model B — form-weighted empirical model.
 * Independent second opinion: goal rates blended empirically, then the 1X2
 * distribution is nudged by last-5 momentum before derived markets rebuild.
 */
import { outcomesFromMatrix, scoreMatrix } from "./poisson";
import type { MatchFeatures } from "./features";
import { outcomeToProbs, type ModelOutput } from "./markets";

const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));

export const MODEL_B_ID = "form-weighted-empirical";

export function modelB(f: MatchFeatures): ModelOutput {
  const lh = clamp((f.home.attack * 1.24 + f.away.defense) / 2, 0.15, 4);
  const la = clamp((f.away.attack * 0.86 + f.home.defense) / 2, 0.12, 4);

  const base = outcomeToProbs(outcomesFromMatrix(scoreMatrix(lh, la)));

  // Momentum adjustment on 1X2 only (§62: models may legitimately disagree)
  const momentum = (f.home.formPoints - f.away.formPoints) / 15; // -1..1
  const k = 0.22;

  let h = base.HOME * (1 + k * momentum);
  let a = base.AWAY * (1 - k * momentum);
  let d = base.DRAW;
  const sum = h + d + a || 1;
  h /= sum;
  d /= sum;
  a /= sum;
  const nd = h + a || 1;

  const probs: typeof base = {
    ...base,
    HOME: h,
    DRAW: d,
    AWAY: a,
    DC_1X: h + d,
    DC_12: h + a,
    DC_X2: d + a,
    DNB_HOME: h / nd,
    DNB_AWAY: a / nd,
  };

  return {
    engine: MODEL_B_ID,
    version: "1.0.0",
    lambdaHome: lh,
    lambdaAway: la,
    probs,
  };
}

