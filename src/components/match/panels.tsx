/** Match-page metric/team panels (server-safe). */
import { Card, Progress } from "@/components/ui/primitives";

export function Metric({
  label, value, tone, locked,
}: {
  label: string;
  value: string;
  tone?: "green" | "amber" | "red" | "gold";
  locked?: boolean;
}) {
  const color =
    tone === "red" ? "text-rose-400"
    : tone === "amber" ? "text-amber-400"
    : tone === "gold" ? "text-gold"
    : "text-accent";
  return (
    <div className="text-center">
      <p className={`text-lg font-black ${locked ? "select-none blur-[4px]" : color}`}>
        {value}
      </p>
      <p className="label-xs mt-1">{label}{locked ? " 🔒" : ""}</p>
    </div>
  );
}

type Stats = {
  formLast5: string | null;
  avgScored: number;
  avgConceded: number;
  bttsRate: number;
  over25Rate: number;
  played: number;
} | null;

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd className="font-bold text-slate-200">{v}</dd>
    </div>
  );
}

export function TeamPanel({
  title, sub, stats,
}: {
  title: string;
  sub: string;
  stats: Stats;
}) {
  if (!stats) {
    return (
      <Card>
        <p className="font-bold text-white">{title}</p>
        <p className="mt-2 text-xs text-muted">No verified season statistics available.</p>
      </Card>
    );
  }
  return (
    <Card>
      <p className="font-bold text-white">{title}</p>
      <p className="label-xs mt-0.5">{sub}</p>
      <div className="mt-2 flex gap-1">
        {[...(stats.formLast5 ?? "")].map((c, i) => (
          <span
            key={i}
            className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black ${
              c === "W"
                ? "bg-accent-soft text-accent"
                : c === "D"
                  ? "bg-white/10 text-muted"
                  : "bg-rose-500/15 text-rose-400"
            }`}
          >
            {c}
          </span>
        ))}
        {!stats.formLast5 && <span className="text-xs text-muted">no form data</span>}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <Row k="Avg scored" v={String(stats.avgScored)} />
        <Row k="Avg conceded" v={String(stats.avgConceded)} />
        <Row k="BTTS rate" v={`${Math.round(stats.bttsRate * 100)}%`} />
        <Row k="Over 2.5 rate" v={`${Math.round(stats.over25Rate * 100)}%`} />
        <Row k="Sample" v={`${stats.played} matches`} />
      </dl>
    </Card>
  );
}

export function DataQualityBar({ score }: { score: number }) {
  return (
    <div className="text-center">
      <p className="text-lg font-black text-white">{score}%</p>
      <p className="label-xs mt-1">DATA QUALITY</p>
      <Progress value={score} />
    </div>
  );
}
