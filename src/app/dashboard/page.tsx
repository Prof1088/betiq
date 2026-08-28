import Link from "next/link";
import { redirect } from "next/navigation";
import { Gem, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MatchCard } from "@/components/match/match-card";
import { Card, Badge } from "@/components/ui/primitives";
import type { BoardItem } from "@/lib/services/board-service";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { getBoard } from "@/lib/services/board-service";
import { overallPerformance } from "@/lib/services/performance-service";
import { dateLabel, greeting, pct } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const premium = await hasPremium(user);
  const [board, perf] = await Promise.all([getBoard(premium), overallPerformance()]);

  const name = user.profile?.fullName?.split(" ")[0];
  const section = (key: string) =>
    board.sections.find((s) => s.key === key)?.items ?? [];

  return (
    <AppShell>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-white sm:text-2xl">
            {greeting()}{name ? `, ${name}` : ""}
          </h1>
          <p className="mt-0.5 text-sm font-semibold text-muted">
            Today&apos;s Football Intelligence · {dateLabel(new Date())}
          </p>
        </div>
        {premium && <Badge tone="gold"><Gem size={11} /> PREMIUM</Badge>}
      </div>

      {/* AI Market Overview (§14) */}
      <div className="grid-metrics mt-4">
        {[
          [String(board.overview.matchesAnalyzed), "Matches Analyzed", "text-white"],
          [String(board.overview.strongSignals), "Strong Signals", "text-accent"],
          [String(board.overview.highRisk), "High Risk", "text-amber-400"],
          [String(board.overview.avoid), "Avoid", "text-rose-400"],
        ].map(([v, l, c]) => (
          <Card key={l} className="py-3 text-center">
            <p className={`text-2xl font-black sm:text-3xl ${c}`}>{v}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">{l}</p>
          </Card>
        ))}
      </div>

      <Section title="🔥 Top AI Signals" items={section("strong")} />
      <Section title="🛡 Low-Risk Intelligence" items={section("lowrisk")} />
      <Section title="💰 Value Alerts" items={section("value")} />
      <Section title="🚫 Avoid Today" items={section("avoid")} />

      {!board.overview.matchesAnalyzed && (
        <Card className="mt-4 text-sm text-muted">
          The board is empty right now. Predictions generate automatically every
          cycle — trigger one via{" "}
          <code className="rounded bg-white/5 px-1">npm run worker</code> or the admin panel.
        </Card>
      )}

      <h2 className="label-xs mt-6">RECENT AI PERFORMANCE</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [String(perf.predictions), "Settled", "text-white"],
          [perf.winRate != null ? pct(perf.winRate) : "—", "Win rate", "text-accent"],
          [perf.roi != null ? `${perf.roi > 0 ? "+" : ""}${perf.roi}%` : "—", "ROI", perf.roi != null && perf.roi < 0 ? "text-rose-400" : "text-accent"],
          [String(perf.lost), "Losses shown", "text-rose-400"],
        ].map(([v, l, c]) => (
          <Card key={l} className="py-3 text-center">
            <p className={`text-xl font-black ${c}`}>{v}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">{l}</p>
          </Card>
        ))}
      </div>

      {!premium && (
        <Card className="mt-8 border-accent/50 bg-gradient-to-br from-surface to-ink-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-black uppercase tracking-wide text-accent">UPGRADE TO PREMIUM</p>
              <p className="mt-1 text-sm text-muted">Full board · exact scores · Slip Analyzer · AI Assistant.</p>
              <p className="mt-1 font-black text-white">KSh 100 <span className="text-xs font-semibold text-muted">/ 7 DAYS</span></p>
            </div>
            <Link href="/premium" className="btn-accent shrink-0">GET PREMIUM</Link>
          </div>
        </Card>
      )}
    </AppShell>
  );
}

function Section({ title, items }: { title: string; items: BoardItem[] }) {
  if (!items.length) return null;
  return (
    <>
      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-200">{title}</h2>
        <Link href="/picks" className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
          View all <ArrowRight size={12} />
        </Link>
      </div>
      <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, 3).map((it) => (
          <MatchCard
            key={it.predictionId}
            data={{
              fixtureId: it.fixtureId,
              match: it.match,
              league: it.league,
              kickoffAt: it.kickoffAt,
              selectionLabel: it.label,
              probability: it.probability,
              probabilityBandOnly: true,
              confidenceBand: it.confidenceBand,
              riskBand: it.riskBand,
              value: it.value,
              verdict: it.verdict,
            }}
          />
        ))}
      </div>
    </>
  );
}
