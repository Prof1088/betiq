import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card, Badge } from "@/components/ui/primitives";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live" };

export default async function LivePage() {
  const live = await prisma.fixture.findMany({
    where: { status: "LIVE" },
    orderBy: { kickoffAt: "asc" },
    include: {
      league: { select: { name: true } },
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
      _count: { select: { predictions: { where: { status: "PENDING" } } } },
    },
  });

  return (
    <AppShell>
      <h1 className="flex items-center gap-2 text-xl font-black text-white">
        LIVE NOW
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
        </span>
      </h1>

      <div className="mt-4 space-y-2.5">
        {live.map((f) => (
          <Link key={f.id} href={`/matches/${f.id}`} className="card flex items-center gap-3 p-3 transition hover:border-accent/50">
            <div className="w-12 shrink-0 text-center">
              <Badge tone="red">{f.minute ? `${f.minute}′` : "LIVE"}</Badge>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {f.homeTeam.name} v {f.awayTeam.name}
              </p>
              <p className="truncate text-[11px] text-muted">{f.league.name}</p>
            </div>
            <p className="shrink-0 font-mono text-xl font-black text-accent">
              {f.homeScore ?? 0}-{f.awayScore ?? 0}
            </p>
          </Link>
        ))}
        {live.length === 0 && (
          <Card className="text-sm text-muted">
            No matches in play right now. Check{" "}
            <Link href="/fixtures" className="font-semibold text-accent hover:underline">
              upcoming fixtures
            </Link>{" "}
            instead.
          </Card>
        )}
      </div>
    </AppShell>
  );
}
