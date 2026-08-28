/**
 * Statistical core — Model A: bivariate-independent Poisson goal model.
 * ALL probabilities originate here (math, never an LLM — spec §20).
 */

const MAX_GOALS = 8;

let factCache: number[] = [1, 1];
function fact(n: number): number {
  for (let i = factCache.length; i <= n; i++)
    factCache[i] = factCache[i - 1] * i;
  return factCache[n];
}

export function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / fact(k);
}

/**
 * Score matrix P(home=i, away=j) given expected goals for each side.
 * Applies Dixon-Coles-style low-score correction for realism (tau).
 */
export function scoreMatrix(
  lambdaHome: number,
  lambdaAway: number,
  rho = -0.06
): number[][] {
  const m: number[][] = [];
  let sum = 0;
  for (let i = 0; i <= MAX_GOALS; i++) {
    m[i] = [];
    for (let j = 0; j <= MAX_GOALS; j++) {
      let p = poissonPmf(i, lambdaHome) * poissonPmf(j, lambdaAway);
      // Dixon-Coles tau adjustment on (0,0),(1,0),(0,1),(1,1)
      if (i === 0 && j === 0) p *= 1 - lambdaHome * lambdaAway * rho;
      else if (i === 0 && j === 1) p *= 1 + lambdaHome * rho;
      else if (i === 1 && j === 0) p *= 1 + lambdaAway * rho;
      else if (i === 1 && j === 1) p *= 1 - rho;
      m[i][j] = Math.max(p, 0);
      sum += m[i][j];
    }
  }
  // renormalize truncation loss
  for (let i = 0; i <= MAX_GOALS; i++)
    for (let j = 0; j <= MAX_GOALS; j++) m[i][j] /= sum;
  return m;
}

export type OutcomeProbs = {
  home: number;
  draw: number;
  away: number;
  dc1x: number;
  dc12: number;
  dcx2: number;
  dnbHome: number;
  dnbAway: number;
  bttsYes: number;
  bttsNo: number;
  over: Record<string, number>; // "0.5"|"1.5"|"2.5"|"3.5"
  under: Record<string, number>;
};

const LINES = ["0.5", "1.5", "2.5", "3.5"] as const;

export function outcomesFromMatrix(m: number[][]): OutcomeProbs {
  const o: OutcomeProbs = {
    home: 0,
    draw: 0,
    away: 0,
    dc1x: 0,
    dc12: 0,
    dcx2: 0,
    dnbHome: 0,
    dnbAway: 0,
    bttsYes: 0,
    bttsNo: 0,
    over: {},
    under: {},
  };
  for (const l of LINES) {
    o.over[l] = 0;
    o.under[l] = 0;
  }
  for (let i = 0; i < m.length; i++) {
    for (let j = 0; j < m[i].length; j++) {
      const p = m[i][j];
      const total = i + j;
      if (i > j) o.home += p;
      else if (i === j) o.draw += p;
      else o.away += p;
      if (i > 0 && j > 0) o.bttsYes += p;
      for (const l of LINES) {
        const line = parseFloat(l);
        if (total > line) o.over[l] += p;
        else o.under[l] += p;
      }
    }
  }
  o.bttsNo = o.bttsYes === 0 ? 0 : 1 - o.bttsYes;
  o.dc1x = o.home + o.draw;
  o.dc12 = o.home + o.away;
  o.dcx2 = o.draw + o.away;
  const nd = o.home + o.away || 1;
  o.dnbHome = o.home / nd;
  o.dnbAway = o.away / nd;
  return o;
}

/** Expected-goals blend: attack×defence model with home advantage. */
export function expectedGoals(params: {
  homeAttack: number; // goals scored / match (league-normalized)
  homeDefense: number; // goals conceded / match
  awayAttack: number;
  awayDefense: number;
  leagueAvgGoals: number; // ~2.6 baseline
  homeAdvantage?: number; // multiplier, default 1.14
}): { lambdaHome: number; lambdaAway: number } {
  const ha = params.homeAdvantage ?? 1.14;
  const base = params.leagueAvgGoals / 2;
  const lambdaHome = clampLambda(
    base *
      ((params.homeAttack / params.leagueAvgGoals) * 0.75 +
        (params.awayDefense / params.leagueAvgGoals) * 0.75) *
      ha
  );
  const lambdaAway = clampLambda(
    base *
      ((params.awayAttack / params.leagueAvgGoals) * 0.75 +
        (params.homeDefense / params.leagueAvgGoals) * 0.75) *
      (2 - ha)
  );
  return { lambdaHome, lambdaAway };
}

function clampLambda(x: number): number {
  return Math.min(4.2, Math.max(0.15, x));
}
