import { ok, fail } from "@/lib/api";
import { clientIp } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { initiatePremiumPurchase } from "@/lib/mpesa/payments-service";
import { logAudit } from "@/lib/audit";

/** POST /api/payments/mpesa/initiate { phone } — starts STK Push (§5). */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => ({}))) as { phone?: string };
    const result = await initiatePremiumPurchase(
      user.id,
      String(body.phone ?? "")
    );
    logAudit({
      actorUserId: user.id,
      action: "MPESA_STK_INITIATED",
      entity: "payment",
      entityId: result.paymentId,
      ip: clientIp(req),
    });
    return ok(result);
  } catch (e) {
    return fail(e);
  }
}
