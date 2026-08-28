import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import {
  overallPerformance,
  performanceByConfidence,
  performanceByLeague,
  performanceByMarket,
  performanceByRisk,
  type PerfBucket,
} from "@/lib/services/performance-service";
import { pct } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Performance",
  description: "BetIQ's full public prediction record — accuracy, ROI, calibration. Losses included.",
};

function BucketTable({
  title,
  data,
}: {
  title: string;
  data: Record<string, PerfBucket>;
}) {
  const entries = Object.entries(data).sort(
    (a, b) => b[1].predictions - a[1].predictions
  );
  if (entries.length === 0) return null;
  return (
    <>
      <h2 className="label-xs mt-6">{title}</h2>
      <div className="mt-2 overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left text-xs">
          <thead className="bg-ink-800 text-muted">
            <tr>
              <th className="p-2.5 font-bold uppercase tracking-wider">Category</th>
              <th className="p-2.5 text-right font-bold uppercase tracking-wider">Preds</th>
              <th className="p-2.5 text-right font-bold uppercase tracking-wider">W-L-V</th>
              <th className="p-2.5 text-right font-bold uppercase tracking-wider">Win %</th>
              <th className="p-2.5 text-right font-bold uppercase tracking-wider">ROI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-surface/60">
            {entries.map(([k, v]) => (
              <tr key={k}>
                <td className="p-2.5 font-semibold text-slate-200">{k.replace(/_/g, " ")}</td>
                <td className="p-2.5 text-right text-slate-300">{v.predictions}</td>
                <td className="p-2.5 text-right text-slate-300">
                  <span className="text-accent">{v.won}</span>-<span className="text-rose-400">{v.lost}</span>-{v.void}
                </td>
                <td className="p-2.5 text-right text-slate-300">
                  {v.winRate != null ? pct(v.winRate) : "—"}
                </td>
                <td className={`p-2.5 text-right font-bold ${v.roi != null && v.roi < 0 ? "text-rose-400" : v.roi != null ? "text-accent" : "text-muted"}`}>
                  {v.roi != null ? `${v.roi > 0 ? "+" : ""}${v.roi}%` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default async function PublicPerformancePage() {
  let overall: PerfBucket | null = null;
  let byMarket: Record<string, PerfBucket> = {};
  let byConfidence: Record<string, PerfBucket> = {};
  let byRisk: Record<string, PerfBucket> = {};
  let byLeague: Record<string, PerfBucket> = {};

  try {
    [overall, byMarket, byConfidence, byRisk, byLeague] = await Promise.all([
      overallPerformance(),
      performanceByMarket(),
      performanceByConfidence(),
      performanceByRisk(),
      performanceByLeague(),
    ]);
  } catch {
    /* db not ready */
  }

  return (
    <AppShell>
      <h1 className="text-xl font-black text-white">TRANSPARENT PERFORMANCE</h1>
      <p className="mt-0.5 max-w-xl text-sm leading-relaxed text-muted">
        The complete public record of BetIQ&apos;s statistical engine —
        including every loss and void. Past performance never guarantees
        future results.
      </p>

      {overall && overall.predictions > 0 ? (
        <>
          <div className="grid-metrics mt-4">
            {[
              [String(overall.predictions), "All-time predictions", "text-white"],
              [String(overall.won), "Won", "text-accent"],
              [String(overall.lost), "Lost", "text-rose-400"],
              [String(overall.void), "Void", "text-muted"],
              [overall.winRate != null ? pct(overall.winRate) : "—", "Win rate", "text-white"],
              [
                overall.roi != null ? `${overall.roi > 0 ? "+" : ""}${overall.roi}%` : "—",
                "ROI",
                overall.roi != null && overall.roi < 0 ? "text-rose-400" : "text-accent",
              ],
            ].map(([v, l, c]) => (
              <Card key={l} className="py-3 text-center">
                <p className={`text-xl font-black sm:text-2xl ${c}`}>{v}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">{l}</p>
              </Card>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
            <Badge tone="slate">Brier score ↓ {overall.brier ?? "—"}</Badge>
            <Badge tone="slate">Profit factor {overall.profitFactor ?? "—"}</Badge>
          </div>

          <BucketTable title="BY MARKET" data={byMarket} />
          <BucketTable title="BY CONFIDENCE BAND (§23)" data={byConfidence} />
          <BucketTable title="BY RISK BAND (§24)" data={byRisk} />
          <BucketTable title="BY LEAGUE" data={byLeague} />
        </>
      ) : (
        <Card className="mt-6 text-sm text-muted">
          Statistics publish here once the first predictions settle.
        </Card>
      )}
    </AppShell>
  );
}
