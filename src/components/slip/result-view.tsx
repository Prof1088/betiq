/** Slip analysis results rendering (§28 output). */
import { Card, Badge } from "@/components/ui/primitives";
import type { SlipAnalysisResult } from "@/lib/ai/slip-analyzer";

function riskColor(band?: string | null): string {
  switch (band) {
    case "LOW": return "text-accent";
    case "MODERATE": return "text-amber-400";
    case "HIGH": return "text-orange-400";
    case "VERY_HIGH": return "text-rose-400";
    default: return "text-white";
  }
}

export function SlipResultView({ r }: { r: SlipAnalysisResult }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="py-3 text-center">
          <p className="text-2xl font-black text-accent">{r.slipScore ?? "—"}/100</p>
          <p className="label-xs mt-1">SLIP SCORE</p>
        </Card>
        <Card className="py-3 text-center">
          <p className={`text-2xl font-black ${riskColor(r.riskBand)}`}>
            {r.riskBand?.replace("_", "-") ?? "—"}
          </p>
          <p className="label-xs mt-1">RISK</p>
        </Card>
        <Card className="py-3 text-center">
          <p className="text-2xl font-black text-white">
            {r.combinedProbability != null ? `${(r.combinedProbability * 100).toFixed(1)}%` : "—"}
          </p>
          <p className="label-xs mt-1">ALL LEGS LAND</p>
        </Card>
        <Card className="py-3 text-center">
          <p className="text-2xl font-black text-gold">{r.combinedOdds ?? "—"}</p>
          <p className="label-xs mt-1">COMBINED ODDS</p>
        </Card>
      </div>

      <Card className="mt-3 border-accent/30">
        <p className="label-xs">AI COMMENT</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{r.comment}</p>
      </Card>

      <h2 className="label-xs mt-5">
        LEGS ({r.matchedCount}/{r.totalLines} matched)
      </h2>
      <div className="mt-2 space-y-2">
        {r.legs.map((leg, i) => {
          const weakest = i === r.weakestIndex && leg.matched;
          const strongest = i === r.strongestIndex && leg.matched;
          return (
            <Card key={i} className={`p-3 ${weakest ? "border-rose-500/60" : strongest ? "border-accent/50" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold text-white">{leg.text}</p>
                {weakest && <Badge tone="red">WEAKEST LEG</Badge>}
                {strongest && <Badge tone="green">STRONGEST</Badge>}
              </div>
              {leg.matched ? (
                <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                  <span>{leg.matchLabel}</span>
                  <span>· {leg.label}</span>
                  <span className="font-bold text-accent">
                    {Math.round((leg.probability ?? 0) * 100)}%
                  </span>
                  {leg.odds != null && <span>@{leg.odds}</span>}
                  <span>risk {leg.riskScore}/100 · strength {leg.strength}</span>
                </div>
              ) : (
                <p className="mt-1 text-xs italic text-muted">{leg.note}</p>
              )}
            </Card>
          );
        })}
      </div>

      {r.correlationFlags.length > 0 && (
        <Card className="mt-3 border-amber-500/40 bg-amber-500/10 text-xs leading-relaxed text-amber-300">
          ⚠ Correlation warning — overlapping selections multiply hidden risk:
          {r.correlationFlags.map((c) => (
            <p key={c} className="mt-1">• {c}</p>
          ))}
        </Card>
      )}

      <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
        Estimated probabilities are informational, not guarantees. Even a high
        slip score loses sometimes — stake responsibly.
      </p>
    </>
  );
}
