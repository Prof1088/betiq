import { ok, fail, ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { runCycle } from "@/lib/jobs/worker";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * POST /api/cron — protected pipeline trigger (§36/§60).
 * Authorization: Bearer <CRON_SECRET>
 */
export async function POST(req: Request) {
  try {
    const auth = req.headers.get("authorization") ?? "";
    const expected = `Bearer ${env().CRON_SECRET}`;
    if (auth !== expected) {
      throw new ApiError(401, "Invalid cron secret");
    }
    const result = await runCycle();
    return ok({ ok: true, ...result });
  } catch (e) {
    return fail(e);
  }
}

export async function GET(req: Request) {
  return POST(req);
}
