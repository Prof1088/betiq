import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { ApiSportsWidget } from "@/components/widgets/api-sports-widget";
import { timeLabel } from "@/lib/utils";
import { prisma } from "@/lib/db";
import { sportsProvider } from "@/lib/sports";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fixtures" };

const DAY = 86400000;

export default async function FixturesPage({
  searchParams,
}: {
  searchParams: Promise<{ league?: string; days?: string }>;
}) {
  const sp = await searchParams;
  const days = Math.min(4, Math.max(1, Number(sp.days ?? 2)));

  const leagues = await prisma.league.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });

  const fixtures = await prisma.fixture.findMany({
    where: {
      kickoffAt: { gte: new Date(), lte: new Date(Date.now() + days * DAY) },
      status: { in: ["SCHEDULED", "LIVE"] },
      ...(sp.league ? { league: { slug: sp.league } } : {}),
    },
    orderBy: { kickoffAt: "asc" },
    take: 150,
    include: {
      league: { select: { name: true, slug: true } },
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
      _count: { select: { predictions: { where: { status: "PENDING" } } } },
    },
  });

  const provider = await sportsProvider();

  return (
    <AppShell>
      <h1 className="text-xl font-black text-white">FIXTURES</h1>
      <p className="mt-0.5 text-sm text-muted">
        Next {days} day(s) · data via {provider.label}
        {provider.isDemo && " (demo)"}
      </p>

      {/* league filter chips */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <FilterChip href="/fixtures" active={!sp.league}>All</FilterChip>
        {leagues.map((l) => (
          <FilterChip key={l.slug} href={`/fixtures?league=${l.slug}`} active={sp.league === l.slug}>
            {l.name}
          </FilterChip>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {fixtures.map((f) => (
          <Link
            key={f.id}
            href={`/matches/${f.id}`}
            className={`card flex items-center gap-3 p-3 transition hover:border-accent/50 ${f.status === "LIVE" ? "border-rose-500/40" : ""}`}
          >
            <div className="w-12 shrink-0 text-center">
              <p className="font-mono text-sm font-bold text-slate-200">{timeLabel(f.kickoffAt)}</p>
              {f.status === "LIVE" ? (
                <Badge tone="red">LIVE{f.minute ? ` ${f.minute}′` : ""}</Badge>
              ) : (
                <Badge tone="slate">{f.round ?? ""}</Badge>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {f.homeTeam.name} <span className="text-muted">v</span> {f.awayTeam.name}
              </p>
              <p className="truncate text-[11px] text-muted">{f.league.name}</p>
            </div>
            <div className="shrink-0 text-right">
              {f.status !== "SCHEDULED" && f.homeScore != null ? (
                <p className="font-mono text-lg font-black text-accent">{f.homeScore}-{f.awayScore}</p>
              ) : f._count.predictions > 0 ? (
                <Badge tone="green">{f._count.predictions} signals</Badge>
              ) : (
                <span className="text-[11px] text-muted">no analysis</span>
              )}
            </div>
          </Link>
        ))}
        {fixtures.length === 0 && (
          <Card className="text-sm text-muted">
            No fixtures in this window yet — run the pipeline to sync today&apos;s schedule.
          </Card>
        )}
      </div>

      {/* Leagues directory — embeddable API-Football widget */}
      <section className="mt-8">
        <h2 className="text-xs font-bold uppercase tracking-widest text-muted">
          Leagues directory · powered by API-Football
        </h2>
        <ApiSportsWidget
          type="leagues"
          className="card mt-3 overflow-hidden p-2"
        />
      </section>
    </AppShell>
  );
}

function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        active
          ? "border-accent bg-accent-soft text-accent"
          : "border-line bg-transparent text-muted hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}
