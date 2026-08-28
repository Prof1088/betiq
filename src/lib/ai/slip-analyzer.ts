/**
 * AI Slip Analyzer (§28) — parses pasted selections, matches them to stored
 * engine predictions, scores legs, flags correlation and names the weakest.
 */
import {
  candidatePool,
  detectMarket,
  norm,
  tokensOf,
  type CandidatePred,
} from "./slip-match";
import { riskBand as bandOf, type RiskBandName } from "@/lib/engine/score";

export interface SlipLeg {
  text: string;
  matched: boolean;
  matchLabel?: string;
  league?: string;
  selection?: string;
  label?: string;
  probability?: number;
  odds?: number | null;
  riskScore?: number;
  strength: number | null;
  note?: string;
}

export interface SlipAnalysisResult {
  legs: SlipLeg[];
  matchedCount: number;
  totalLines: number;
  combinedProbability: number | null;
  combinedOdds: number | null;
  slipScore: number | null;
  riskBand: RiskBandName | null;
  weakestIndex: number | null;
  strongestIndex: number | null;
  correlationFlags: string[];
  comment: string;
}

function prettySelection(p: CandidatePred): string {
  const who =
    p.selection === "HOME" ? p.homeName
    : p.selection === "AWAY" ? p.awayName : null;
  if (who) return `${who} to win`;
  const m: Record<string, string> = {
    DRAW: "Draw",
    DC_1X: `${p.homeName} or Draw`,
    DC_X2: `Draw or ${p.awayName}`,
    DC_12: `${p.homeName} or ${p.awayName}`,
    DNB_HOME: `${p.homeName} (DNB)`,
    DNB_AWAY: `${p.awayName} (DNB)`,
    BTTS_YES: "Both teams to score — Yes",
    BTTS_NO: "Both teams to score — No",
    OVER_0_5: "Over 0.5 Goals",
    OVER_1_5: "Over 1.5 Goals",
    OVER_2_5: "Over 2.5 Goals",
    OVER_3_5: "Over 3.5 Goals",
    UNDER_1_5: "Under 1.5 Goals",
    UNDER_2_5: "Under 2.5 Goals",
    UNDER_3_5: "Under 3.5 Goals",
  };
  return m[p.selection] ?? p.selection.replace(/_/g, " ");
}

function matchLine(
  line: string,
  pool: CandidatePred[],
  usedPredIds: Set<string>
): SlipLeg {
  const ln = norm(line);
  const toks = tokensOf(line);

  const teamCandidates = pool.filter((p) => {
    const hits =
      tokensOf(p.homeName).filter((t) => toks.includes(t)).length +
      tokensOf(p.awayName).filter((t) => toks.includes(t)).length;
    return hits > 0;
  });
  if (teamCandidates.length === 0) {
    return {
      text: line,
      matched: false,
      strength: null,
      note: "No verified BetIQ intelligence found for this selection in the current window.",
    };
  }

  let filtered = teamCandidates;
  switch (detectMarket(ln)) {
    case "DRAW":
      filtered = filtered.filter((p) => p.selection === "DRAW");
      break;
    case "BTTS_NO":
    case "BTTS_YES":
      filtered = filtered.filter((p) => p.selection === detectMarket(ln));
      break;
    case "DNB": {
      const home = filtered.some((p) =>
        tokensOf(p.homeName).some((t) => toks.includes(t))
      );
      filtered = filtered.filter((p) =>
        home ? p.selection === "DNB_HOME" : p.selection === "DNB_AWAY"
      );
      break;
    }
    case "DC": {
      const home = filtered.some((p) =>
        tokensOf(p.homeName).some((t) => toks.includes(t))
      );
      filtered = filtered.filter((p) =>
        home
          ? p.selection === "DC_1X" || p.selection === "DC_12"
          : p.selection === "DC_X2"
      );
      break;
    }
    default:
      break; // exact selection codes (OVER_*, UNDER_*) pass through below
  }

  if (/^(OVER|UNDER)_\d_\d$/.test(detectMarket(ln))) {
    filtered = filtered.filter((p) => p.selection === detectMarket(ln));
  } else if (detectMarket(ln) === "MR") {
    filtered = filtered.filter(
      (p) =>
        p.marketType === "MATCH_RESULT" &&
        (tokensOf(p.homeName).some((t) => toks.includes(t))
          ? p.selection === "HOME"
          : p.selection === "AWAY")
    );
  }

  if (filtered.length === 0 && /OVER|UNDER|DC|DNB|BTTS/.test(detectMarket(ln))) {
    filtered = teamCandidates.slice(0, 1); // nearest signal fallback
  }

  const pick = filtered.sort(
    (a, b) =>
      b.confidenceScore - b.riskScore * 0.4 -
      (a.confidenceScore - a.riskScore * 0.4)
  )[0];

  if (!pick || usedPredIds.has(pick.id)) {
    return {
      text: line,
      matched: false,
      strength: null,
      note: "Could not map this line to a specific BetIQ prediction.",
    };
  }
  usedPredIds.add(pick.id);

  return {
    text: line,
    matched: true,
    matchLabel: `${pick.homeName} v ${pick.awayName}`,
    league: pick.league,
    selection: pick.selection,
    label: prettySelection(pick),
    probability: pick.modelProbability,
    odds: pick.oddsUsed,
    riskScore: pick.riskScore,
    strength: Math.round(pick.confidenceScore - pick.riskScore * 0.4),
  };
}

export async function analyzeSlip(
  rawText: string
): Promise<SlipAnalysisResult> {
  const lines = String(rawText || "")
    .split(/\n|,\s*(?=[A-Z])/g)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 20);

  const pool = await candidatePool();
  const usedPredIds = new Set<string>();
  const legs = lines.map((l) => matchLine(l, pool, usedPredIds));

  const matched = legs.filter((l) => l.matched);

  const combinedProbability =
    matched.length > 0
      ? +matched.reduce((a, l) => a * (l.probability ?? 0.0001), 1).toFixed(4)
      : null;
  const combinedOdds =
    matched.length > 0 && matched.every((l) => l.odds != null)
      ? +matched.reduce((a, l) => a * (l.odds as number), 1).toFixed(2)
      : null;

  // correlation: several legs riding on the same fixture
  const byFixture = new Map<string, number>();
  for (const l of matched) {
    const k = l.matchLabel ?? "";
    byFixture.set(k, (byFixture.get(k) ?? 0) + 1);
  }
  const correlationFlags: string[] = [];
  for (const [m, n] of byFixture) {
    if (m && n > 1) {
      correlationFlags.push(
        `${n} legs depend on the same match (${m}) — these outcomes are correlated, not independent.`
      );
    }
  }

  const avgRisk =
    matched.length > 0
      ? matched.reduce((a, l) => a + (l.riskScore ?? 50), 0) / matched.length
      : 50;
  let composite = avgRisk + correlationFlags.length * 10;
  if (matched.length >= 5) composite += 8;
  const riskBandValue =
    matched.length > 0 ? bandOf(Math.round(composite)) : null;

  const strengths = legs.map((l) => l.strength);
  const valid = strengths.filter((s): s is number => s != null);
  const weakestIndex =
    valid.length >= 2 ? strengths.indexOf(Math.min(...valid)) : null;
  const strongestIndex =
    valid.length >= 2 ? strengths.indexOf(Math.max(...valid)) : null;

  const matchRatio = lines.length ? matched.length / lines.length : 0;
  const slipScore =
    matched.length > 0
      ? Math.max(
          3,
          Math.min(
            97,
            Math.round(
              ((valid.reduce((a, b) => a + b, 0) / valid.length) * 0.75 +
                matchRatio * 25 -
                correlationFlags.length * 8)
            )
          )
        )
      : null;

  const weakest = weakestIndex != null ? legs[weakestIndex] : null;
  const comment =
    matched.length === 0
      ? "None of these selections could be matched to current BetIQ intelligence. Try matches from today's board."
      : `Slip risk is ${riskBandValue?.toLowerCase() ?? "unknown"} with an estimated all-legs probability of ${
          combinedProbability != null
            ? `${(combinedProbability * 100).toFixed(1)}%`
            : "n/a"
        }.` +
        (weakest?.matchLabel
          ? ` "${weakest.text}" (${weakest.matchLabel}) is the highest-risk selection in your slip based on available data.`
          : "") +
        (correlationFlags.length
          ? ` Correlation: ${correlationFlags[0]}`
          : "");

  return {
    legs,
    matchedCount: matched.length,
    totalLines: lines.length,
    combinedProbability,
    combinedOdds,
    slipScore,
    riskBand: riskBandValue,
    weakestIndex,
    strongestIndex,
    correlationFlags,
    comment,
  };
}
