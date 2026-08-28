/**
 * M-PESA callback processor (§53) — the ONLY path that activates Premium.
 * validate → identify → de-dupe → verify amount/phone/receipt →
 * record events → update payment → activate subscription → audit.
 */
import { prisma } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { normalizeKenyanPhone } from "@/lib/utils";
import { activatePremiumForPayment } from "@/lib/services/subscription-service";
import { handleReferralConversion } from "@/lib/services/referral-service";

interface StkCallbackItem {
  Name: string;
  Value?: string | number;
}
interface StkCallbackBody {
  Body?: {
    stkCallback?: {
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: { Item?: StkCallbackItem[] };
    };
  };
}

export async function processCallback(raw: unknown): Promise<{
  handled: boolean;
  duplicate?: boolean;
}> {
  const cb = (raw as StkCallbackBody)?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return { handled: false };

  const payment = await prisma.payment.findUnique({
    where: { checkoutRequestId: cb.CheckoutRequestID },
  });
  if (!payment) {
    logAudit({
      action: "MPESA_CALLBACK_UNKNOWN",
      entity: "payment",
      entityId: cb.CheckoutRequestID,
      meta: { resultDesc: cb.ResultDesc ?? null },
    });
    return { handled: false };
  }

  await safeEvent(payment.id, "CALLBACK_RECEIVED", raw as object);

  // Idempotency guard — duplicate callbacks & replay attacks (§8)
  if (payment.status !== "PENDING") {
    await safeEvent(payment.id, "DUPLICATE_SUPPRESSED", {
      priorStatus: payment.status,
    });
    logAudit({
      action: "MPESA_DUPLICATE_SUPPRESSED",
      entity: "payment",
      entityId: payment.id,
      meta: { priorStatus: payment.status },
    });
    return { handled: true, duplicate: true };
  }

  const success = (cb.ResultCode ?? 1) === 0;
  const items = cb.CallbackMetadata?.Item ?? [];
  const getVal = (n: string) => items.find((i) => i.Name === n)?.Value;

  if (!success) {
    const desc = String(cb.ResultDesc ?? "Payment failed");
    const cancelled =
      desc.toLowerCase().includes("cancel") || cb.ResultCode === 1032;
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: cancelled ? "CANCELLED" : "FAILED",
        resultDesc: desc.slice(0, 250),
        completedAt: new Date(),
      },
    });
    await safeEvent(payment.id, "FAILED", {
      resultCode: cb.ResultCode,
      desc,
    });
    logAudit({
      action: "PAYMENT_NOT_COMPLETED",
      entity: "payment",
      entityId: payment.id,
      meta: { resultCode: cb.ResultCode },
    });
    return { handled: true };
  }

  /* ── Security validations (§8) ── */
  const receipt = getVal("MpesaReceiptNumber") as string | undefined;
  const amount = getVal("Amount") as number | undefined;
  const msisdn = getVal("PhoneNumber") as string | undefined;

  if (
    amount != null &&
    Math.round(Number(amount) * 100) !== payment.amountCents
  ) {
    await failValidation(payment.id, "AMOUNT_MISMATCH", {
      expected: payment.amountCents,
      got: amount,
    });
    return { handled: false };
  }
  if (msisdn != null) {
    const normalized = normalizeKenyanPhone(String(msisdn));
    if (!normalized || normalized !== payment.phone) {
      await failValidation(payment.id, "PHONE_MISMATCH", { msisdn });
      return { handled: false };
    }
  }
  if (receipt) {
    const dup = await prisma.payment.findFirst({
      where: { mpesaReceipt: receipt, NOT: { id: payment.id } },
    });
    if (dup) {
      await failValidation(payment.id, "REPLAYED_RECEIPT", { receipt });
      return { handled: false };
    }
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "SUCCESS",
      completedAt: new Date(),
      mpesaReceipt: receipt ?? undefined,
      resultDesc: String(cb.ResultDesc ?? "").slice(0, 250),
      rawCallback: raw as never,
    },
  });
  await safeEvent(payment.id, "SUCCEEDED", { receipt, amount });
  logAudit({
    action: "PAYMENT_CONFIRMED",
    entity: "payment",
    entityId: payment.id,
    meta: { receipt, amount },
  });

  // Premium activates server-side only
  try {
    await activatePremiumForPayment(payment.id);
    await handleReferralConversion(payment.userId);
  } catch (e) {
    console.error("[callback] activation failed:", e);
    logAudit({
      action: "ACTIVATION_ERROR",
      entity: "payment",
      entityId: payment.id,
      meta: { error: e instanceof Error ? e.message : "unknown" },
    });
  }

  return { handled: true };
}

async function failValidation(
  paymentId: string,
  reason: string,
  meta: Record<string, unknown>
): Promise<void> {
  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: "FAILED", resultDesc: reason, completedAt: new Date() },
  });
  await safeEvent(paymentId, "VALIDATION_FAILED", { reason, ...meta });
  logAudit({
    action: `SECURITY_${reason}`,
    entity: "payment",
    entityId: paymentId,
    meta,
  });
}

async function safeEvent(
  paymentId: string,
  type:
    | "CALLBACK_RECEIVED"
    | "VALIDATION_FAILED"
    | "SUCCEEDED"
    | "FAILED"
    | "DUPLICATE_SUPPRESSED",
  payload: object
): Promise<void> {
  await prisma.paymentEvent
    .create({ data: { paymentId, type, payload: payload as never } })
    .catch(() => {});
}
