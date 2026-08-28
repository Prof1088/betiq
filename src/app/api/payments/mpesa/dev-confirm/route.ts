import { ApiError, fail, ok } from "@/lib/api";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db";
import { processCallback } from "@/lib/mpesa/callback-service";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/payments/mpesa/dev-confirm  { checkoutRequestId }
 * ─────────────────────────────────────────────────────────────────
 * DEVELOPMENT ONLY — refuses to run unless MPESA_ENVIRONMENT=simulated.
 * It fabricates a Daraja-shaped callback payload and pushes it through the
 * REAL processCallback() pipeline, so dev behaves exactly like production.
 */
export async function POST(req: Request) {
  try {
    if (env().MPESA_ENVIRONMENT !== "simulated") {
      throw new ApiError(
        403,
        "dev-confirm is only available in MPESA_ENVIRONMENT=simulated"
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      checkoutRequestId?: string;
      outcome?: "success" | "cancelled" | "failed";
    };
    const checkoutRequestId = body.checkoutRequestId;
    if (!checkoutRequestId) throw new ApiError(400, "checkoutRequestId required");

    const payment = await prisma.payment.findUnique({
      where: { checkoutRequestId },
      select: { id: true, phone: true, amountCents: true, status: true },
    });
    if (!payment) throw new ApiError(404, "Payment not found");
    if (payment.status !== "PENDING")
      throw new ApiError(409, `Payment already ${payment.status}`);

    const outcome = body.outcome ?? "success";

    const payload =
      outcome === "success"
        ? {
            Body: {
              stkCallback: {
                MerchantRequestID: `DEV-MR-${Date.now()}`,
                CheckoutRequestID: checkoutRequestId,
                ResultCode: 0,
                ResultDesc: "The service request is processed successfully.",
                CallbackMetadata: {
                  Item: [
                    { Name: "Amount", Value: payment.amountCents / 100 },
                    { Name: "MpesaReceiptNumber", Value: `DEV${Date.now().toString().slice(-8)}` },
                    { Name: "PhoneNumber", Value: Number(payment.phone) },
                  ],
                },
              },
            },
          }
        : {
            Body: {
              stkCallback: {
                MerchantRequestID: `DEV-MR-${Date.now()}`,
                CheckoutRequestID: checkoutRequestId,
                ResultCode: outcome === "cancelled" ? 1032 : 1,
                ResultDesc:
                  outcome === "cancelled"
                    ? "Request cancelled by user"
                    : "DS timeout user cannot be reached",
              },
            },
          };

    logAudit({
      action: "MPESA_DEV_CONFIRM",
      entity: "payment",
      entityId: payment.id,
      meta: { outcome },
    });

    const result = await processCallback(payload);
    return ok({ ok: true, outcome, ...result });
  } catch (e) {
    return fail(e);
  }
}
