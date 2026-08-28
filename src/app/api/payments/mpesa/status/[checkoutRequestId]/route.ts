import { ok, fail, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { purchaseStatus } from "@/lib/mpesa/payments-service";

export const dynamic = "force-dynamic";

/** GET /api/payments/mpesa/status/:checkoutRequestId — modal polling. */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ checkoutRequestId: string }> }
) {
  try {
    const user = await requireUser();
    const { checkoutRequestId } = await ctx.params;
    const status = await purchaseStatus(checkoutRequestId, user.id);
    if (!status) throw new ApiError(404, "Transaction not found");
    return ok(status);
  } catch (e) {
    return fail(e);
  }
}
