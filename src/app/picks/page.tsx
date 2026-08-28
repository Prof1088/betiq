import { AppShell } from "@/components/layout/app-shell";
import { MatchCard } from "@/components/match/match-card";
import { Card, Badge } from "@/components/ui/primitives";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { getBoard } from "@/lib/services/board-service";
import { dateLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Today's AI Board" };

export default async function PicksPage() {
  const user = await currentUser();
  const premium = user ? await hasPremium(user) : false;
  const board = await getBoard(premium);

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-white">TODAY&apos;S BETIQ BOARD</h1>
        {!premium && <Badge tone="gold">FREE PREVIEW</Badge>}
      </div>
      <p className="mt-0.5 text-sm font-semibold text-muted">{board.dateLabel}</p>

      {!premium && (
        <Card className="mt-3 border-gold/30 bg-gold/5 text-xs leading-relaxed text-slate-300">
          Exact probability, confidence, risk and value scores are{" "}
          <strong>Premium intelligence</strong>. Free preview shows rounded
          estimates. Unlock everything for KSh 100 / 7 days on the{" "}
          <a href="/premium" className="font-bold text-accent underline">
            Premium page
          </a>.
        </Card>
      )}

      <div className="mt-4 space-y-8">
        {board.sections.map((s) =>
          s.items.length === 0 ? null : (
            <section key={s.key}>
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-slate-200">
                <span aria-hidden>{s.emoji}</span> {s.title}
                <span className="text-muted">({s.items.length})</span>
              </h2>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {s.items.map((it) => (
                  <MatchCard
                    key={it.predictionId}
                    data={{
                      fixtureId: it.fixtureId,
                      match: it.match,
                      league: it.league,
                      kickoffAt: it.kickoffAt,
                      selectionLabel: it.label,
                      probability: it.probability,
                      probabilityBandOnly: !premium,
                      confidenceBand: it.confidenceBand,
                      riskBand: it.riskBand,
                      value: it.value,
                      verdict: it.verdict,
                    }}
                  />
                ))}
              </div>
            </section>
          )
        )}
      </div>

      {board.overview.matchesAnalyzed === 0 && (
        <Card className="mt-6 text-sm text-muted">
          No predictions for this window yet. The pipeline refreshes
          automatically — or trigger it from the admin panel.
        </Card>
      )}
    </AppShell>
  );
}
