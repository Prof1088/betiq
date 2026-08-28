/** Model A — Poisson goal model with Dixon-Coles correction (math-only). */
import { expectedGoals, outcomesFromMatrix, scoreMatrix } from "./poisson";
import type { MatchFeatures } from "./features";
import { outcomeToProbs, type ModelOutput } from "./markets";

export const MODEL_A_ID = "poisson-dixon-coles";

export function modelA(f: MatchFeatures): ModelOutput {
  const { lambdaHome, lambdaAway } = expectedGoals({
    homeAttack: f.home.venueAttack ?? f.home.attack,
    homeDefense: f.home.defense,
    awayAttack: f.away.venueAttack ?? f.away.attack,
    awayDefense: f.away.defense,
    leagueAvgGoals: f.leagueAvgGoals,
    homeAdvantage: 1.14,
  });

  const matrix = scoreMatrix(lambdaHome, lambdaAway);
  const outcomes = outcomesFromMatrix(matrix);

  return {
    engine: MODEL_A_ID,
    version: "1.0.0",
    lambdaHome,
    lambdaAway,
    probs: outcomeToProbs(outcomes),
  };
}
