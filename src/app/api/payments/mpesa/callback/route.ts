import { processCallback } from "@/lib/mpesa/callback-service";

/**
 * POST /api/payments/mpesa/callback — Safaricom Daraja webhook (§53).
 * Always ACKs 200 so the gateway does not retry storms; every security
 * failure is recorded and audited server-side.
 */
export async function POST(req: Request) {
  try {
    const raw = await req.json();
    await processCallback(raw);
  } catch (e) {
    // Never leak internals to the gateway; audit trail holds details.
    console.error("[mpesa-callback] processing error:", e);
  }
  return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
