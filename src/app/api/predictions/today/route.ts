import { ok, fail } from "@/lib/api";
import { currentUser, hasPremium } from "@/lib/auth/guards";
import { getBoard } from "@/lib/services/board-service";

export const dynamic = "force-dynamic";

/** GET /api/predictions/today?date=YYYY-MM-DD — the Daily AI Board (§26). */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const date = url.searchParams.get("date") ?? undefined;

    const user = await currentUser();
    const premium = user ? await hasPremium(user) : false;

    const board = await getBoard(premium, date);
    return ok(board);
  } catch (e) {
    return fail(e);
  }
}
