/**
 * Explanation layer (§63): every statement traces back to a feature or model
 * output. The optional LLM may only rephrase these structured facts.
 */
import type { MatchFeatures } from "./features";
import { selectionLabel } from "@/lib/sports/types";

export interface ReasonFact {
  label: string;
  detail: string;
}

export function buildReasoning(args: {
  features: MatchFeatures;
  selection: string;
  homeName: string;
  awayName: string;
  probability: number;
  confidence: number;
  disagreement: number;
}): { facts: ReasonFact[]; explanation: string } {
  const f = args.features;
  const H = args.homeName;
  const A = args.awayName;
  const facts: ReasonFact[] = [];

  facts.push({
    label: "Recent form",
    detail: `${H} ${f.home.formPoints}/15 pts · ${A} ${f.away.formPoints}/15 pts across the last five matches`,
  });

  facts.push({
    label: "Goal production",
    detail: `${H} averages ${f.home.attack} scored and ${f.home.defense} conceded per game · ${A} averages ${f.away.attack} scored and ${f.away.defense} conceded`,
  });

  if (f.home.venueAttack != null || f.away.venueAttack != null) {
    facts.push({
      label: "Home/Away split",
      detail: `${H} score ${f.home.venueAttack ?? f.home.attack}/match at home · ${A} score ${f.away.venueAttack ?? f.away.attack}/match away`,
    });
  }

  const sel = args.selection;
  if (
    (sel.startsWith("OVER") || sel.startsWith("UNDER")) &&
    (f.home.over25Rate > 0 || f.away.over25Rate > 0)
  ) {
    facts.push({
      label: "Over/Under trend",
      detail: `Over 2.5 landed in ${(f.home.over25Rate * 100).toFixed(0)}% of ${H} fixtures and ${(f.away.over25Rate * 100).toFixed(0)}% of ${A} fixtures`,
    });
  }
  if (
    sel.startsWith("BTTS") &&
    (f.home.bttsRate > 0 || f.away.bttsRate > 0)
  ) {
    facts.push({
      label: "BTTS trend",
      detail: `Both teams scored in ${(f.home.bttsRate * 100).toFixed(0)}% of ${H} matches and ${(f.away.bttsRate * 100).toFixed(0)}% of ${A} matches`,
    });
  }

  if (f.h2h.matches > 0) {
    facts.push({
      label: "Head-to-head",
      detail: `${f.h2h.matches} recent meetings average ${f.h2h.avgGoals} goals · ${H} trail ${f.h2h.homeWins}W-${f.h2h.draws}D-${f.h2h.awayWins}L in this pairing`,
    });
  }

  const agreePct = Math.max(
    0,
    Math.round((1 - Math.min(args.disagreement / 0.25, 1)) * 100)
  );
  facts.push({
    label: "Model agreement",
    detail: `Poisson and form-weighted models agree at roughly ${agreePct}% on direction`,
  });

  const totalInj = f.injuries.home + f.injuries.away;
  if (totalInj > 0) {
    facts.push({
      label: "Squad news",
      detail: `${totalInj} verified absence(s) affect this fixture`,
    });
  }

  if (f.dataQualityScore < 85) {
    facts.push({
      label: "Data quality",
      detail: `${f.dataQualityScore}/100 — limited by ${f.dataQualityMissing.join(", ") || "sample depth"}`,
    });
  }

  const label = selectionLabel("x", sel);
  const pctProb = Math.round(args.probability * 100);
  const stance =
    args.probability >= 0.62
      ? "identify a statistical edge for"
      : args.probability >= 0.48
        ? "lean towards"
        : "remain cautious on";

  const bandWord =
    args.confidence >= 75
      ? "high"
      : args.confidence >= 65
        ? "moderate"
        : args.confidence >= 50
          ? "low"
          : "very low";

  const explanation =
    `BetIQ's statistical models ${stance} ${label} with a model probability of ${pctPercent(pctProb)}. ` +
    `Key drivers: ${lowerAll(facts.slice(0, 3))}. ` +
    `Model confidence is ${bandWord}, and the outcome remains uncertain — this analysis is informational, not a guarantee.`;

  return { facts, explanation };
}

function lowerAll(facts: ReasonFact[]): string {
  return facts
    .map((x) => x.detail.charAt(0).toLowerCase() + x.detail.slice(1))
    .join("; ");
}

const pctPercent = (p: number) => `${p}%`;

export function avoidExplanation(riskBandName: string, reason?: string): string {
  return (
    `Risk: ${riskBandName}. ` +
    (reason ? `${reason} ` : "") +
    "The statistical models disagree significantly and current performance indicators are unstable. BetIQ recommends no selection."
  );
}

export function insufficientExplanation(missing: string[]): string {
  return (
    "BetIQ cannot confidently analyze this match — verified data is insufficient" +
    (missing.length ? ` (missing: ${missing.join(", ")})` : "") +
    ". No prediction is generated rather than guessing."
  );
}
