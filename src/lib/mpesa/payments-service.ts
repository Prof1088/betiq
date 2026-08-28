/**
 * Payment service — STK Push initiation & status polling (§5).
 * Frontend responses NEVER activate Premium; only the callback processor does.
 */
import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { normalizeKenyanPhone } from "@/lib/utils";
import {
  PREMIUM_PLAN_CODE,
} from "@/lib/services/subscription-service";
import { isSimulated, stkPush } from "./daraja";

/** Initiate an STK Push for the 7-day Premium plan. */
export async function initiatePremiumPurchase(
  userId: string,
  phoneInput: string
) {
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: PREMIUM_PLAN_CODE },
  });
  if (!plan || !plan.isActive) throw new ApiError(400, "Premium plan unavailable");

  const phone = normalizeKenyanPhone(phoneInput ?? "");
  if (!phone) {
    throw new ApiError(
      400,
      "Enter a valid Safaricom M-PESA number (07XX or +2547XX)"
    );
  }

  // Server-side amount authority: price comes only from the DB plan
  const payment = await prisma.payment.create({
    data: {
      userId,
      planId: plan.id,
      provider: "MPESA",
      amountCents: plan.priceCents,
      currency: plan.currency,
      phone,
      status: "PENDING",
      idempotencyKey: randomUUID(),
    },
  });
  await prisma.paymentEvent.create({
    data: {
      paymentId: payment.id,
      type: "INITIATED",
      payload: { amountCents: plan.priceCents },
    },
  });

  try {
    const callbackUrl =
      env().MPESA_CALLBACK_URL ||
      `${env().APP_URL}/api/payments/mpesa/callback`;
    const push = await stkPush({
      phone,
      amountCents: plan.priceCents,
      accountReference: "BETIQ",
      description: "BetIQ Premium",
      callbackUrl,
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        merchantRequestId: push.merchantRequestId,
        checkoutRequestId: push.checkoutRequestId,
      },
    });
    return {
      paymentId: payment.id,
      checkoutRequestId: push.checkoutRequestId,
      amountKes: plan.priceCents / 100,
      simulated: isSimulated(),
      message:
        push.customerMessage ?? "An M-PESA request has been sent to your phone.",
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "STK push failed";
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        resultDesc: msg.slice(0, 200),
        completedAt: new Date(),
      },
    });
    await prisma.paymentEvent.create({
      data: { paymentId: payment.id, type: "FAILED", payload: { error: msg } },
    }).catch(() => {});
    throw new ApiError(
      502,
      "Could not send the M-PESA request. Try again shortly."
    );
  }
}

/** Backing the M-PESA modal polling — read-only, never activates anything. */
export async function purchaseStatus(checkoutRequestId: string, userId: string) {
  const p = await prisma.payment.findFirst({
    where: { checkoutRequestId, userId },
    select: {
      id: true,
      status: true,
      resultDesc: true,
      completedAt: true,
      amountCents: true,
      subscription: { select: { endDate: true } },
    },
  });
  if (!p) return null;
  return {
    status: p.status,
    resultDesc: p.resultDesc,
    completedAt: p.completedAt,
    premiumUntil: p.subscription?.endDate ?? null,
  };
}
