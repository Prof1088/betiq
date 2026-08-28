/** Market table + verdict helpers for the match page. */
import { Badge } from "@/components/ui/primitives";

export const verdictMeta: Record<
  string,
  { label: string; tone: "green" | "amber" | "slate" | "red"; note: string }
> = {
  STRONG_SIGNAL: { label: "STRONG SIGNAL", tone: "green", note: "Best model-supported opportunities." },
  MODERATE_SIGNAL: { label: "MODERATE SIGNAL", tone: "amber", note: "Interesting but keep stakes sensible." },
  WEAK_SIGNAL: { label: "WEAK SIGNAL", tone: "slate", note: "Thin edge — treat with caution." },
  AVOID: { label: "AVOID", tone: "red", note: "BetIQ recommends no selection on this match." },
};

export function bandTone(band: string): "green" | "amber" | "red" {
  if (band === "LOW") return "green";
  if (band === "MODERATE") return "amber";
  if (band === "HIGH" || band === "VERY_HIGH") return "red";
  return "green";
}

export function verdictColor(v?: string): string {
  switch (v) {
    case "STRONG_SIGNAL": return "#00E676";
    case "MODERATE_SIGNAL": return "#FFC24B";
    case "AVOID": return "#FB7185";
    default: return "#8A97B4";
  }
}

export function prettyMarket(sel: string): string {
  const map: Record<string, string> = {
    HOME: "Home Win", AWAY: "Away Win", DRAW: "Draw",
    DC_1X: "Double Chance 1X", DC_12: "Double Chance 12", DC_X2: "Double Chance X2",
    DNB_HOME: "DNB Home", DNB_AWAY: "DNB Away",
    BTTS_YES: "BTTS Yes", BTTS_NO: "BTTS No",
  };
  if (map[sel]) return map[sel];
  const m = sel.match(/^(OVER|UNDER)_(\d)_(\d)$/);
  if (m) return `${m[1] === "OVER" ? "Over" : "Under"} ${m[2]}.${m[3]}`;
  return sel.replace(/_/g, " ");
}

export function MarketsTable({
  predictions,
  premium,
}: {
  predictions: {
    id: string;
    selection: string;
    modelProbability: number;
    confidenceBand: string;
    riskBand: string;
    verdict: string;
    oddsUsed: number | null;
  }[];
  premium: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <table className="w-full text-left text-xs">
        <thead className="bg-ink-800 text-muted">
          <tr>
            <th className="p-2.5 font-bold uppercase tracking-wider">Market</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Model</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Conf.</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Risk</th>
            <th className="p-2.5 font-bold uppercase tracking-wider">Verdict</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-surface/60">
          {predictions.map((p) => (
            <tr key={p.id}>
              <td className="p-2.5 font-semibold text-slate-200">
                {prettyMarket(p.selection)}
                {p.oddsUsed != null && premium && (
                  <span className="ml-1 text-[10px] text-muted">@{p.oddsUsed.toFixed(2)}</span>
                )}
              </td>
              <td className={`p-2.5 font-bold ${premium ? "text-accent" : "select-none blur-[5px]"}`}>
                {Math.round(p.modelProbability * 100)}%
              </td>
              <td className="p-2.5">
                <Badge tone={p.confidenceBand === "HIGH" || p.confidenceBand === "VERY_HIGH" ? "green" : p.confidenceBand === "MODERATE" ? "amber" : "slate"}>
                  {p.confidenceBand.replace("_", " ")}
                </Badge>
              </td>
              <td className="p-2.5">
                <Badge tone={bandTone(p.riskBand)}>{p.riskBand}</Badge>
              </td>
              <td className="p-2.5 font-bold" style={{ color: verdictColor(p.verdict) }}>
                {p.verdict.replace("_", " ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
