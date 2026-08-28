import { ok, fail } from "@/lib/api";
import { requireAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET /api/admin/users?q=… — search & manage users (§45). */
export async function GET(req: Request) {
  try {
    await requireAdmin();
    const q =
      new URL(req.url).searchParams.get("q")?.trim().toLowerCase() ?? "";

    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { email: { contains: q } },
              { profile: { fullName: { contains: q } } },
            ],
          }
        : {},
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        lastLoginAt: true,
        ageConfirmedAt: true,
        subscriptions: {
          where: { status: "ACTIVE" },
          select: { endDate: true },
          take: 1,
        },
        _count: { select: { payments: true, slips: true } },
      },
    });

    return ok({
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        premiumUntil: u.subscriptions[0]?.endDate ?? null,
        payments: u._count.payments,
        slips: u._count.slips,
        ageConfirmed: Boolean(u.ageConfirmedAt),
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}
