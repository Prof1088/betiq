/** Match page sections — header, intel score, odds, verdict (server-safe). */
import { Badge, Card } from "@/components/ui/primitives";
import { Metric, DataQualityBar } from "./panels";
import { verdictMeta, bandTone, verdictColor } from "./markets-table";
import { dateLabel, timeLabel } from "@/lib/utils";

type PredRow = {
  selection: string;
  modelVersion: string;
  confidenceScore: number;
  confidenceBand: string;
  riskScore: number;
  riskBand: string;
  valueScore: number | null;
  dataQualityScore: number;
  verdict: string;
  explanation: string;
  reasoning: unknown;
};

export function MatchHeader({
  league,
  home,
  away,
  kickoffAt,
  status,
  minute,
  homeScore,
  awayScore,
}: {
  league: string;
  home: string;
  away: string;
  kickoffAt: Date;
  status: string;
  minute: number | null;
  homeScore: number | null;
  awayScore: number | null;
}) {
  return (
    <div className="text-center">
      <p className="label-xs">
        {league} · {dateLabel(kickoffAt)} · {timeLabel(kickoffAt)}
      </p>
      <h1 className="mt-2 text-2xl font-black text-white sm:text-4xl">{home}</h1>
      <p className="my-1 text-xs font-bold uppercase tracking-widest text-muted">vs</p>
      <h1 className="text-2xl font-black text-white sm:text-4xl">{away}</h1>
      {status !== "SCHEDULED" && (
        <p className="mt-2 font-mono text-3xl font-black text-accent">
          {homeScore ?? 0}-{awayScore ?? 0}
          {status === "LIVE" && minute ? (
            <span className="ml-2 align-middle text-sm text-rose-400">{minute}′</span>
          ) : null}
        </p>
      )}
    </div>
  );
}

export function IntelScoreCard({
  primary,
  intel,
  premium,
}: {
  primary: PredRow;
  intel: number;
  premium: boolean;
}) {
  const v = primary.valueScore;
  return (
    <Card className="mt-5 border-accent/30">
      <div className="grid grid-cols-3 items-center gap-3 sm:grid-cols-5">
        <div className="col-span-3 text-center sm:col-span-1">
          <p className="text-4xl font-black text-accent">{intel}/100</p>
          <p className="label-xs mt-1">INTELLIGENCE SCORE</p>
        </div>
        <Metric
          label="AI CONFIDENCE"
          value={`${Math.round(primary.confidenceScore / 20) * 20}%`}
          locked={!premium}
        />
        <Metric label="RISK" value={primary.riskBand} tone={bandTone(primary.riskBand)} />
        <Metric
          label="VALUE"
          value={v != null ? (premium ? `${v > 0 ? "+" : ""}${v}pp` : "—") : "n/a"}
          tone="gold"
          locked={!premium || v == null}
        />
        <DataQualityBar score={primary.dataQualityScore} />
      </div>
    </Card>
  );
}

export function OddsReference({
  odds,
}: {
  odds: { selection: string; price: number }[];
}) {
  const h2h = odds.filter((o) => o.selection !== "BTTS_YES" && o.selection !== "BTTS_NO");
  if (h2h.length === 0) return null;
  return (
    <>
      <h2 className="label-xs mt-6">MARKET REFERENCE · MATCH ODDS</h2>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {["HOME", "DRAW", "AWAY"].map((s) => {
          const o = h2h.find((x) => x.selection === s);
          return (
            <Card key={s} className="py-3 text-center">
              <p className="label-xs">{s}</p>
              <p className="mt-1 text-xl font-black text-white">{o ? o.price.toFixed(2) : "—"}</p>
              {o && (
                <p className="text-[10px] text-muted">
                  implied {Math.round((100 / o.price) * 10) / 10}%
                </p>
              )}
            </Card>
          );
        })}
      </div>
      <p className="mt-1 text-[10px] leading-relaxed text-muted">
        Implied probability = 1 ÷ decimal odds. Where BetIQ&apos;s model
        probability exceeds it we flag Potential Value (+pp) — never guaranteed profit.
      </p>
    </>
  );
}

export function VerdictCard({
  primary,
  premium,
}: {
  primary: PredRow;
  premium: boolean;
}) {
  const meta = verdictMeta[primary.verdict] ?? verdictMeta.WEAK_SIGNAL;
  const reasoning = Array.isArray(primary.reasoning)
    ? (primary.reasoning as { label?: string; detail?: string }[])
    : null;

  return (
    <Card className={`mt-6 ${primary.verdict === "AVOID" ? "border-rose-500/50" : "border-accent/40"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="label-xs">BETIQ VERDICT</p>
          <Badge tone={meta.tone} className="mt-1 !text-[11px]">{meta.label}</Badge>
        </div>
        <div className="text-right text-xs text-muted">
          Risk: <strong style={{ color: verdictColor(primary.verdict) }}>{primary.riskBand}</strong> · engine v{primary.modelVersion.slice(1)}
        </div>
      </div>

      {reasoning && reasoning.length > 0 && premium ? (
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-slate-300">
          {reasoning.map((f, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span><strong className="text-slate-100">{f.label}:</strong> {f.detail}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`mt-3 rounded-xl bg-white/5 p-3 text-sm italic leading-relaxed text-slate-300 ${premium ? "" : "select-none blur-[3px]"}`}>
          {primary.explanation}
        </p>
      )}

      <p className="mt-3 border-t border-line pt-2 text-[11px] leading-relaxed text-muted">
        {meta.note} Outcomes remain uncertain — analysis is informational and never a guarantee.
      </p>
    </Card>
  );
}
