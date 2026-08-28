import { ok, fail } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { overallPerformance } from "@/lib/services/performance-service";

export const dynamic = "force-dynamic";

const DAY = 86400000;

/** GET /api/admin/stats — overview, revenue, data health (§45–48). */
export async function GET() {
  try {
    await requireAdmin();

    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      premiumUsers,
      dailyRegistrations,
      revenueToday,
      revenue7,
      revenue30,
      activeSubs,
      expiringSoon,
      predCounts,
      perf,
      syncLogs,
      recentPayments,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.subscription.findMany({
        where: { status: "ACTIVE", endDate: { gt: now } },
        select: { userId: true },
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
      prisma.subscription.findMany({
        where: { status: "ACTIVE", endDate: { gt: now } },
        select: { endDate: true },
        take: 5000,
      }),
      prisma.subscription.count({
        where: {
          status: "ACTIVE",
          endDate: { gt: now, lte: new Date(now.getTime() + 2 * DAY) },
        },
      }),
      prisma.prediction.groupBy({ by: ["status"], _count: true }),
      overallPerformance(),
      prisma.dataSyncLog.findMany({
        orderBy: { startedAt: "desc" },
        take: 12,
      }),
      prisma.payment.findMany({
        orderBy: { initiatedAt: "desc" },
        take: 8,
        select: {
          id: true,
          amountCents: true,
          status: true,
          mpesaReceipt: true,
          completedAt: true,
          initiatedAt: true,
          user: { select: { email: true } },
          plan: { select: { code: true } },
        },
      }),
    ]);

    // revenue series for chart (last 14 days)
    const payments = await prisma.payment.findMany({
      where: { status: "SUCCESS", completedAt: { gte: new Date(now.getTime() - 14 * DAY) } },
      select: { amountCents: true, completedAt: true, initiatedAt: true },
    });
    const seriesMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * DAY);
      seriesMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const p of payments) {
      const k = (p.completedAt ?? p.initiatedAt).toISOString().slice(0, 10);
      if (seriesMap.has(k))
        seriesMap.set(k, (seriesMap.get(k) ?? 0) + p.amountCents / 100);
    }

    return ok({
      users: {
        total: totalUsers,
        premium: new Set(premiumUsers.map((s) => s.userId)).size,
        dailyRegistrations,
      },
      revenue: {
        todayKes: (revenueToday._sum.amountCents ?? 0) / 100,
        last7dKes: (revenue7._sum.amountCents ?? 0) / 100,
        last30dKes: (revenue30._sum.amountCents ?? 0) / 100,
        series: [...seriesMap.entries()].map(([date, kes]) => ({ date, kes })),
      },
      subscriptions: {
        active: activeSubs.length,
        expiringSoon,
      },
      predictions: Object.fromEntries(
        predCounts.map((p) => [p.status, p._count])
      ),
      aiPerformance: perf,
      dataHealth: {
        logs: syncLogs.map((l) => ({
          job: l.job,
          provider: l.provider,
          status: l.status,
          items: l.itemsProcessed,
          startedAt: l.startedAt,
          durationMs: l.durationMs,
          error: l.error,
        })),
      },
      recentPayments: recentPayments.map((p) => ({
        id: p.id,
        email: p.user.email,
        amountKes: p.amountCents / 100,
        status: p.status,
        receipt: p.mpesaReceipt,
        plan: p.plan.code,
        at: p.completedAt ?? p.initiatedAt,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}
