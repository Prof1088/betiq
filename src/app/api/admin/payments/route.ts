import { ok, fail } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const DAY = 86400000;

/** GET /api/admin/payments?range=today|yesterday|7d|30d&status=… (§46). */
export async function GET(req: Request) {
  try {
    await requireAdmin();
    const url = new URL(req.url);
    const range = url.searchParams.get("range") ?? "7d";
    const status = url.searchParams.get("status");

    const now = new Date();
    let gte: Date | undefined;
    switch (range) {
      case "today": {
        gte = new Date(now);
        gte.setHours(0, 0, 0, 0);
        break;
      }
      case "yesterday": {
        const y = new Date(now.getTime() - DAY);
        y.setHours(0, 0, 0, 0);
        gte = y;
        break;
      }
      case "7d":
        gte = new Date(now.getTime() - 7 * DAY);
        break;
      default:
        gte = new Date(now.getTime() - 30 * DAY);
    }

    const payments = await prisma.payment.findMany({
      where: {
        completedAt: range === "today" || range === "yesterday" ? undefined : undefined,
        initiatedAt: { gte },
        ...(status ? { status: status as never } : {}),
      },
      orderBy: { initiatedAt: "desc" },
      take: 200,
      include: {
        user: { select: { email: true } },
        plan: { select: { code: true } },
      },
    });

    // yesterday needs an upper bound too
    const filtered =
      range === "yesterday"
        ? payments.filter((p) => p.initiatedAt < now && p.initiatedAt >= gte!)
        : payments;

    return ok({
      payments: filtered.map((p) => ({
        id: p.id,
        user: p.user.email,
        phone: p.phone.replace(/^(\d{6})\d+(\d{3})$/, "$1***$2"),
        amountKes: p.amountCents / 100,
        receipt: p.mpesaReceipt,
        status: p.status,
        plan: p.plan.code,
        date: p.completedAt ?? p.initiatedAt,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}
