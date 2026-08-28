import { ok, fail } from "@/lib/api";
import { destroySession } from "@/lib/auth/session";

export async function POST() {
  try {
    await destroySession();
    return ok({ success: true });
  } catch (e) {
    return fail(e);
  }
}
