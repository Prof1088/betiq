import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { TeamPanel } from "@/components/match/panels";
import { MarketsTable } from "@/components/match/markets-table";
import {
  MatchHeader,
  IntelScoreCard,
  OddsReference,
  VerdictCard,
} from "@/components/match/sections";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await currentUser();
  const premium = user ? await hasPremium(user) : false;

  const fixture = await prisma.fixture.findUnique({
    where: { id },
    include: {
      league: { select: { name: true, slug: true } },
      homeTeam: {
        select: {
          name: true,
          stats: { orderBy: { snapshotAt: "desc" }, take: 1 },
        },
      },
      awayTeam: {
        select: {
          name: true,
          stats: { orderBy: { snapshotAt: "desc" }, take: 1 },
        },
      },
      odds: true,
      injuries: true,
    },
  });
  if (!fixture) notFound();

  const predictions = await prisma.prediction.findMany({
    where: { fixtureId: id, isPublished: true },
    orderBy: [{ marketType: "asc" }, { confidenceScore: "desc" }],
  });

  const primary = predictions[0];
  const intel =
    primary
      ? Math.round(
          primary.confidenceScore * 0.42 +
            (100 - primary.riskScore) * 0.23 +
            primary.dataQualityScore * 0.2
        )
      : 0;

  return (
    <AppShell>
      <MatchHeader
        league={fixture.league.name}
        home={fixture.homeTeam.name}
        away={fixture.awayTeam.name}
        kickoffAt={fixture.kickoffAt}
        status={fixture.status}
        minute={fixture.minute}
        homeScore={fixture.homeScore}
        awayScore={fixture.awayScore}
      />

      {primary ? (
        <IntelScoreCard primary={primary} intel={intel} premium={premium} />
      ) : (
        <Card className="mt-5 border-amber-500/40 bg-amber-500/10 text-center text-sm font-semibold text-amber-300">
          INSUFFICIENT DATA — BetIQ cannot confidently analyze this match.
        </Card>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <TeamPanel title={fixture.homeTeam.name} sub="Home form" stats={fixture.homeTeam.stats[0] ?? null} />
        <TeamPanel title={fixture.awayTeam.name} sub="Away form" stats={fixture.awayTeam.stats[0] ?? null} />
      </div>

      <OddsReference odds={fixture.odds.map((o) => ({ selection: o.selection, price: o.price }))} />

      {predictions.length > 0 && (
        <>
          <h2 className="label-xs mt-6">ALL MARKETS · MODEL PROBABILITY</h2>
          <div className="mt-2">
            <MarketsTable predictions={predictions} premium={premium} />
          </div>
          {!premium && (
            <p className="mt-2 text-center text-[11px] text-gold">
              🔒 Exact model probabilities are Premium — KSh 100 / 7 days
            </p>
          )}
        </>
      )}

      {primary && <VerdictCard primary={primary} premium={premium} />}

      {!premium && (
        <Link href="/premium" className="btn-accent mt-5 w-full">
          UNLOCK FULL ANALYSIS · KSh 100 / 7 DAYS
        </Link>
      )}

      {fixture.injuries.length > 0 && (
        <>
          <h2 className="label-xs mt-6">VERIFIED SQUAD NEWS</h2>
          <Card className="mt-2 space-y-1 text-sm">
            {fixture.injuries.map((i, idx) => (
              <p key={idx} className="flex items-center justify-between text-slate-300">
                <span>{i.playerName}</span>
                <Badge tone={i.status === "OUT" ? "red" : "amber"}>
                  {i.status}{i.reason ? ` · ${i.reason}` : ""}
                </Badge>
              </p>
            ))}
          </Card>
        </>
      )}
    </AppShell>
  );
}
