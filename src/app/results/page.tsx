import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { prisma } from "@/lib/db";
import { overallPerformance, recentSettled } from "@/lib/services/performance-service";
import { dateLabel, timeLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Results",
  description: "Every BetIQ prediction is tracked and settled publicly — losses included.",
};

const statusTone = (s: string) =>
  s === "WON" ? "green" : s === "LOST" ? "red" : s === "VOID" ? "slate" : "amber";

export default async function ResultsPage() {
  let perf: Awaited<ReturnType<typeof overallPerformance>> | null = null;
  let rows: Awaited<ReturnType<typeof recentSettled>> = [];
  try {
    [perf, rows] = await Promise.all([overallPerformance(), recentSettled(50)]);
  } catch {
    /* db not ready */
  }

  return (
    <AppShell>
      <h1 className="text-xl font-black text-white">BETIQ RESULTS</h1>
      <p className="mt-0.5 text-sm text-muted">
        Every prediction is stored and settled publicly. Losses included.
      </p>

      {perf && perf.predictions > 0 && (
        <div className="grid-metrics mt-4">
          {[
            [String(perf.predictions), "Predictions", "text-white"],
            [String(perf.won), "Won", "text-accent"],
            [String(perf.lost), "Lost", "text-rose-400"],
            [
              perf.winRate != null ? `${Math.round(perf.winRate * 100)}%` : "—",
              "Win rate",
              "text-white",
            ],
            [
              perf.roi != null ? `${perf.roi > 0 ? "+" : ""}${perf.roi}%` : "—",
              "ROI",
              perf.roi != null && perf.roi < 0 ? "text-rose-400" : "text-accent",
            ],
            [perf.brier != null ? String(perf.brier) : "—", "Brier ↓", "text-white"],
          ].map(([v, l, c]) => (
            <Card key={l} className="py-3 text-center">
              <p className={`text-xl font-black sm:text-2xl ${c}`}>{v}</p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">{l}</p>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-5 space-y-2">
        {rows.map((r) => {
          const p = r.prediction;
          return (
            <Link key={r.id} href={`/matches/${p.fixture.id}`} className="card flex items-center gap-3 p-3 transition hover:border-accent/50">
              <Badge tone={statusTone(r.status) as "green" | "red" | "slate" | "amber"}>{r.status}</Badge>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {p.fixture.homeTeam.name} v {p.fixture.awayTeam.name}
                  {r.homeScore != null && (
                    <span className="ml-2 font-mono text-accent">{r.homeScore}-{r.awayScore}</span>
                  )}
                </p>
                <p className="truncate text-[11px] text-muted">
                  {prettySel(p.selection)} · {p.fixture.league.name} ·{" "}
                  {timeLabel(r.settledAt)} · v{p.modelVersion.slice(1)}
                </p>
              </div>
              <div className="shrink-0 text-right text-xs text-muted">
                {dateLabel(p.fixture.kickoffAt).split(",")[0]}
              </div>
            </Link>
          );
        })}
        {rows.length === 0 && (
          <Card className="text-sm text-muted">
            No settled predictions yet — the settlement job grades results as
            matches finish.
          </Card>
        )}
      </div>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
        ROI reflects per-unit stakes on selections with recorded odds.
        Historical performance never guarantees future results.
      </p>
    </AppShell>
  );
}

function prettySel(sel: string): string {
  const m = sel.match(/^(OVER|UNDER)_(\d)_(\d)$/);
  if (m) return `${m[1] === "OVER" ? "Over" : "Under"} ${m[2]}.${m[3]}`;
  return sel.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
