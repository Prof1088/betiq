/**
 * Subscription service (§6–§7). Premium activates ONLY here, and only after
 * a server-confirmed payment. Extension rule: an active subscription's new
 * period starts from its current endDate, never resetting early purchases.
 */
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const PREMIUM_PLAN_CODE = "PREMIUM_7D";
export const FREE_PLAN_CODE = "FREE";

export function premiumEndDate(from: Date, days: number): Date {
  return new Date(from.getTime() + days * 86400000);
}

/**
 * Activate/extend Premium for a confirmed payment (idempotent by design).
 */
export async function activatePremiumForPayment(paymentId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { plan: true, subscription: true },
    });
    if (!payment) throw new Error(`Payment ${paymentId} not found`);
    if (payment.status !== "SUCCESS") {
      throw new Error("Refusing activation: payment not confirmed");
    }

    // Idempotency: already linked to a subscription
    if (payment.subscription) {
      return { subscription: payment.subscription, extended: false };
    }

    const now = new Date();
    const active = await tx.subscription.findFirst({
      where: {
        userId: payment.userId,
        status: "ACTIVE",
        endDate: { gt: now },
      },
      orderBy: { endDate: "desc" },
    });

    const duration = payment.plan.durationDays || 7;
    const base = active ? active.endDate : now; // §6 extension rule
    const end = premiumEndDate(base, duration);

    let subscription;
    let extended = false;
    if (active) {
      extended = true;
      subscription = await tx.subscription.update({
        where: { id: active.id },
        data: { endDate: end, updatedAt: now },
      });
      // A payment can only ever be consumed once
      if (!active.paymentId) {
        await tx.subscription.update({
          where: { id: active.id },
          data: { paymentId: payment.id },
        });
      }
    } else {
      subscription = await tx.subscription.create({
        data: {
          userId: payment.userId,
          planId: payment.planId,
          status: "ACTIVE",
          startDate: now,
          endDate: end,
          paymentId: payment.id,
        },
      });
    }

    return { subscription, extended };
  });

  logAudit({
    actorUserId: result.subscription.userId,
    action: "SUBSCRIPTION_ACTIVATED",
    entity: "subscription",
    entityId: result.subscription.id,
    meta: {
      paymentId,
      extended: result.extended,
      endDate: result.subscription.endDate.toISOString(),
    },
  });

  await prisma.notification.create({
    data: {
      userId: result.subscription.userId,
      type: "SUB_ACTIVATED",
      title: result.extended ? "Premium extended" : "Welcome to BetIQ Premium",
      body: `Your access runs until ${result.subscription.endDate.toDateString()}. Don't Guess. Analyze.`,
      linkUrl: "/premium",
    },
  }).catch(() => {});

  return result.subscription;
}

/** §7 scheduled sweep — backend-enforced expiry. */
export async function expireDueSubscriptions(): Promise<number> {
  const res = await prisma.subscription.updateMany({
    where: { status: "ACTIVE", endDate: { lte: new Date() } },
    data: { status: "EXPIRED" },
  });
  if (res.count > 0) {
    logAudit({
      action: "SUBSCRIPTIONS_EXPIRED",
      entity: "system",
      meta: { count: res.count },
    });
  }
  return res.count;
}

/** Grant bonus premium days (referrals §44). Extends or creates a sub. */
export async function grantBonusDays(
  userId: string,
  days: number,
  planId: string
): Promise<void> {
  const now = new Date();
  const active = await prisma.subscription.findFirst({
    where: { userId, status: "ACTIVE", endDate: { gt: now } },
    orderBy: { endDate: "desc" },
  });

  if (active) {
    await prisma.subscription.update({
      where: { id: active.id },
      data: { endDate: premiumEndDate(active.endDate, days) },
    });
  } else {
    await prisma.subscription.create({
      data: {
        userId,
        planId,
        status: "ACTIVE",
        startDate: now,
        endDate: premiumEndDate(now, days),
      },
    });
  }

  logAudit({
    actorUserId: userId,
    action: "BONUS_DAYS_GRANTED",
    entity: "user",
    entityId: userId,
    meta: { days },
  });
}
