import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { timeLabel } from "@/lib/utils";

export interface MatchCardData {
  fixtureId?: string;
  match: string;
  league: string;
  kickoffAt: string;
  selectionLabel: string;
  probability?: number | null;
  probabilityBandOnly?: boolean;
  confidenceBand?: string | null;
  riskBand?: string | null;
  value?: number | null;
  verdict?: string | null;
}

const verdictTone: Record<string, "green" | "amber" | "slate" | "red"> = {
  STRONG_SIGNAL: "green",
  MODERATE_SIGNAL: "amber",
  WEAK_SIGNAL: "slate",
  AVOID: "red",
};

export function MatchCard({
  data,
  locked = false,
}: {
  data: MatchCardData;
  locked?: boolean;
}) {
  const href = data.fixtureId ? `/matches/${data.fixtureId}` : "/fixtures";
  return (
    <Link
      href={href}
      className="card block p-3.5 transition hover:border-accent/50"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[10px] font-bold uppercase tracking-wider text-muted">
          {data.league}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
          <Clock size={11} /> {timeLabel(data.kickoffAt)}
        </span>
      </div>

      <p className="mt-1 truncate text-[15px] font-bold text-white">
        {data.match}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="rounded-md bg-white/5 px-2 py-1 font-semibold text-slate-200">
          {data.selectionLabel}
        </span>
        {data.probability != null && (
          <span className="font-bold text-accent">
            ~{Math.round(data.probability * 100)}%
            {data.probabilityBandOnly && (
              <span className="ml-0.5 text-[9px] font-normal text-muted">
                est
              </span>
            )}
          </span>
        )}
        {data.confidenceBand && (
          <Badge tone={data.confidenceBand === "HIGH" || data.confidenceBand === "VERY_HIGH" ? "green" : "slate"}>
            {data.confidenceBand.replace("_", " ")}
          </Badge>
        )}
        {data.riskBand && (
          <Badge tone={data.riskBand === "LOW" ? "green" : data.riskBand === "MODERATE" ? "amber" : "red"}>
            RISK {data.riskBand}
          </Badge>
        )}
        {!locked && data.value != null && (
          <Badge tone={data.value > 0 ? "gold" : "slate"}>
            VALUE {data.value > 0 ? "+" : ""}
            {data.value}pp
          </Badge>
        )}
        {locked && (
          <Badge tone="gold">🔒 PREMIUM</Badge>
        )}
      </div>

      {data.verdict && (
        <div className="mt-2 border-t border-line pt-2">
          <Badge tone={verdictTone[data.verdict] ?? "slate"}>
            {data.verdict.replace("_", " ")}
          </Badge>
        </div>
      )}
    </Link>
  );
}
