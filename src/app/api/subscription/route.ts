import { ok, fail } from "@/lib/api";
import { prisma } from "@/lib/db";
import {
  currentUser,
  hasPremium,
} from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

/** GET /api/subscription — current plan state + referral info. */
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return ok({ authenticated: false, premium: false });

    const [premium, subs] = await Promise.all([
      hasPremium(user),
      prisma.subscription.findMany({
        where: { userId: user.id },
        orderBy: { endDate: "desc" },
        take: 5,
        include: { plan: true },
      }),
    ]);

    const referrals = await prisma.referral.count({
      where: { referrerId: user.id },
    });
    const converted = await prisma.referral.count({
      where: { referrerId: user.id, convertedAt: { not: null } },
    });

    return ok({
      authenticated: true,
      premium,
      activeUntil:
        subs.find((s) => s.status === "ACTIVE" && s.endDate > new Date())
          ?.endDate ?? null,
      subscriptions: subs.map((s) => ({
        id: s.id,
        plan: s.plan.name,
        code: s.plan.code,
        status: s.status,
        startDate: s.startDate,
        endDate: s.endDate,
      })),
      referralCode: user.referralCode,
      referrals: { invited: referrals, converted },
      payments: await prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { initiatedAt: "desc" },
        take: 10,
        select: {
          id: true,
          amountCents: true,
          currency: true,
          status: true,
          mpesaReceipt: true,
          initiatedAt: true,
        },
      }),
    });
  } catch (e) {
    return fail(e);
  }
}
