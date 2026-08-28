import Link from "next/link";
import { Card, Badge } from "@/components/ui/primitives";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { Stat } from "@/components/admin/widgets";
import {
  DataHealthPanel,
  RecentPaymentsPanel,
} from "@/components/admin/ops-panels";
import { prisma } from "@/lib/db";
import { overallPerformance } from "@/lib/services/performance-service";
import { pct } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DAY = 86400000;
const KES = (cents?: number | null) =>
  `KSh ${Math.round((cents ?? 0) / 100).toLocaleString()}`;

export default async function AdminOverview() {
  const now = new Date();
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);

  const [users, premiumRows, todayRegs, revToday, rev7, rev30, activeSubs, expiringSoon, predGroups, perf, payments14d] =
    await Promise.all([
      prisma.user.count(),
      prisma.subscription.findMany({
        where: { status: "ACTIVE", endDate: { gt: now } },
        select: { userId: true },
        distinct: ["userId"],
      }),
      prisma.user.count({ where: { createdAt: { gte: startToday } } }),
      prisma.payment.aggregate({
        where: { status: "SUCCESS", completedAt: { gte: startToday } },
        _sum: { amountCents: true },
      }),
      prisma.payment.aggregate({
        where: { status: "SUCCESS", completedAt: { gte: new Date(now.getTime() - 7 * DAY) } },
        _sum: { amountCents: true },
      }),
      prisma.payment.aggregate({
        where: { status: "SUCCESS", completedAt: { gte: new Date(now.getTime() - 30 * DAY) } },
        _sum: { amountCents: true },
      }),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.subscription.count({
        where: { status: "ACTIVE", endDate: { lte: new Date(now.getTime() + 2 * DAY), gt: now } },
      }),
      prisma.prediction.groupBy({ by: ["status"], _count: true }),
      overallPerformance(),
      prisma.payment.findMany({
        where: { status: "SUCCESS", completedAt: { gte: new Date(now.getTime() - 14 * DAY) } },
        select: { amountCents: true, completedAt: true },
      }),
    ]);

  const seriesMap = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    seriesMap.set(new Date(now.getTime() - i * DAY).toISOString().slice(0, 10), 0);
  }
  for (const p of payments14d) {
    const k = (p.completedAt ?? now).toISOString().slice(0, 10);
    if (seriesMap.has(k)) seriesMap.set(k, (seriesMap.get(k) ?? 0) + p.amountCents / 100);
  }
  const series = [...seriesMap.entries()].map(([date, kes]) => ({ date, kes }));
  const predStatus = Object.fromEntries(predGroups.map((g) => [g.status, g._count]));

  return (
    <>
      <h1 className="text-xl font-black text-white">OVERVIEW</h1>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total users" value={String(users)} sub={`+${todayRegs} today`} />
        <Stat label="Active premium" value={String(premiumRows.length)} sub={`${activeSubs} subs`} tone="gold" />
        <Stat label="Revenue today" value={KES(revToday._sum.amountCents)} />
        <Stat label="30-day revenue" value={KES(rev30._sum.amountCents)} sub={`7-day ${KES(rev7._sum.amountCents)}`} tone="accent" />
      </div>

      <Card className="mt-4 pb-1">
        <div className="flex items-center justify-between">
          <p className="label-xs">REVENUE · LAST 14 DAYS</p>
          <Badge tone="slate">{expiringSoon} subs expire ≤48h</Badge>
        </div>
        <RevenueChart data={series} />
      </Card>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <Card>
          <p className="label-xs">PREDICTIONS BY STATUS</p>
          <div className="mt-2 grid grid-cols-5 gap-2 text-center">
            {(["PENDING", "WON", "LOST", "VOID", "CANCELLED"] as const).map((s) => (
              <div key={s}>
                <p className={`text-xl font-black ${s === "WON" ? "text-accent" : s === "LOST" ? "text-rose-400" : "text-white"}`}>
                  {predStatus[s] ?? 0}
                </p>
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{s}</p>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <p className="label-xs">AI PERFORMANCE</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
            <MetricBig v={String(perf.predictions)} l="settled" />
            <MetricBig v={perf.winRate != null ? pct(perf.winRate) : "—"} l="accuracy" accent />
            <MetricBig v={perf.roi != null ? `${perf.roi > 0 ? "+" : ""}${perf.roi}%` : "—"} l="ROI" accent />
          </div>
          <Link href="/performance" className="mt-3 inline-block text-xs font-semibold text-accent hover:underline">
            Full model breakdown →
          </Link>
        </Card>
      </div>

      <DataHealthPanel />
      <RecentPaymentsPanel />
    </>
  );
}

function MetricBig({ v, l, accent }: { v: string; l: string; accent?: boolean }) {
  return (
    <div>
      <p className={`text-lg font-black ${accent ? "text-accent" : "text-white"}`}>{v}</p>
      <p className="text-[10px] uppercase text-muted">{l}</p>
    </div>
  );
}
