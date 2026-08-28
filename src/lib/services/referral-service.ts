/**
 * Referral system (§44). Friend registers with code → friend pays →
 * referrer receives +3 Premium Days. No monetary commissions in MVP.
 */
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { grantBonusDays, PREMIUM_PLAN_CODE } from "./subscription-service";

const REFERRAL_DAYS = 3;

export async function handleReferralConversion(
  referredUserId: string
): Promise<boolean> {
  const referred = await prisma.user.findUnique({
    where: { id: referredUserId },
    select: { id: true, referredById: true },
  });
  if (!referred?.referredById) return false;

  const referrerId = referred.referredById;

  const existing = await prisma.referral.findUnique({
    where: { referredUserId },
  });

  if (existing?.convertedAt) return false; // already rewarded once

  const referral = existing
    ? await prisma.referral.update({
        where: { id: existing.id },
        data: { convertedAt: new Date() },
      })
    : await prisma.referral.create({
        data: { referrerId, referredUserId, convertedAt: new Date() },
      });

  await prisma.referralReward.create({
    data: {
      referralId: referral.id,
      amountDays: REFERRAL_DAYS,
      rewardStatus: "PENDING",
    },
  });

  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: PREMIUM_PLAN_CODE },
  });
  if (plan) {
    await grantBonusDays(referrerId, REFERRAL_DAYS, plan.id);
    const reward = await prisma.referralReward.findFirst({
      where: { referralId: referral.id, rewardStatus: "PENDING" },
    });
    if (reward) {
      await prisma.referralReward.update({
        where: { id: reward.id },
        data: { rewardStatus: "GRANTED", grantedAt: new Date() },
      });
    }
  }

  logAudit({
    actorUserId: referrerId,
    action: "REFERRAL_REWARDED",
    entity: "referral",
    entityId: referral.id,
    meta: { referredUserId, days: REFERRAL_DAYS },
  });

  await prisma.notification
    .create({
      data: {
        userId: referrerId,
        type: "REFERRAL_REWARD",
        title: "+3 Premium days earned",
        body: "A friend you invited just joined BetIQ Premium. Enjoy 3 extra days on us.",
        linkUrl: "/profile",
      },
    })
    .catch(() => {});

  return true;
}
