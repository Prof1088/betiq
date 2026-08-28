import Link from "next/link";
import { Lock } from "lucide-react";
import { LandingHero } from "@/components/landing/hero";
import { MatchCard, type MatchCardData } from "@/components/match/match-card";
import {
  HowSection, PerformanceSection, WhySection,
} from "@/components/landing/sections";
import {
  PricingSection, ResponsibleGamblingSection, LandingFooter,
} from "@/components/landing/pricing";
import { Card } from "@/components/ui/primitives";
import { prisma } from "@/lib/db";
import { overallPerformance, type PerfBucket } from "@/lib/services/performance-service";

export const dynamic = "force-dynamic";

export default async function Landing() {
  let perf: PerfBucket | null = null;
  let sampleCards: MatchCardData[] = [];
  try {
    perf = await overallPerformance();
    const rows = await prisma.prediction.findMany({
      where: { status: "PENDING", isPublished: true, verdict: "STRONG_SIGNAL" },
      orderBy: [{ confidenceScore: "desc" }],
      take: 3,
      include: {
        fixture: {
          select: {
            id: true, kickoffAt: true,
            homeTeam: { select: { name: true } },
            awayTeam: { select: { name: true } },
            league: { select: { name: true } },
          },
        },
      },
    });
    sampleCards = rows.map((r) => ({
      fixtureId: r.fixture.id,
      match: `${r.fixture.homeTeam.name} v ${r.fixture.awayTeam.name}`,
      league: r.fixture.league.name,
      kickoffAt: r.fixture.kickoffAt.toISOString(),
      selectionLabel: r.selection.replace(/_/g, " ").toLowerCase(),
      probability: Math.round(r.modelProbability * 20) / 20,
      probabilityBandOnly: true,
      confidenceBand: r.confidenceBand,
      riskBand: r.riskBand,
      verdict: r.verdict,
    }));
    // One card per fixture — multiple predictions on the same match would
    // otherwise duplicate React keys on the landing grid.
    const seenFixture = new Set<string>();
    sampleCards = sampleCards.filter((c) => {
      if (seenFixture.has(c.fixtureId)) return false;
      seenFixture.add(c.fixtureId);
      return true;
    });
  } catch {
    /* database not reachable yet — static fallback */
  }

  return (
    <div className="min-h-dvh bg-ink-850">
      <LandingHero sampleCards={sampleCards} />

      {/* TODAY'S INTELLIGENCE */}
      <section className="border-y border-line bg-ink-900/40 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-black text-white sm:text-3xl">TODAY&apos;S INTELLIGENCE</h2>
            <Link href="/picks" className="text-sm font-semibold text-accent hover:underline">
              Full board →
            </Link>
          </div>
          {sampleCards.length > 0 ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {sampleCards.map((c) => (
                <MatchCard key={c.fixtureId} data={c} />
              ))}
            </div>
          ) : (
            <Card className="mt-6 flex flex-wrap items-center gap-2 text-sm text-muted">
              <Lock size={16} /> The board unlocks after the first pipeline run —
              start <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">npm run worker</code> or
              POST <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">/api/cron</code>.
            </Card>
          )}
        </div>
      </section>

      <HowSection />
      <WhySection />
      <PerformanceSection perf={perf} />
      <PricingSection />
      <ResponsibleGamblingSection />
      <LandingFooter />
    </div>
  );
}
