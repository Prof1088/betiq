import { z } from "zod";
import { ok, fail, ApiError } from "@/lib/api";
import { currentUser, hasPremium, freeQuotaLeft, requireUser } from "@/lib/auth/guards";
import { assistantAnswer } from "@/lib/ai/assistant";

export const dynamic = "force-dynamic";

const schema = z.object({ message: z.string().min(2).max(500) });

/**
 * POST /api/ai/chat { message }
 * Free users get 3 queries/day (§41); Premium unlimited.
 */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const { message } = schema.parse(await req.json());

    const premium = await hasPremium(user);
    if (!premium) {
      const left = await freeQuotaLeft(user.id);
      if (left <= 0) {
        throw new ApiError(
          402,
          "Free plan limit reached (3 questions/day). Upgrade to Premium for unlimited AI assistance — KSh 100 / 7 days."
        );
      }
    }

    const result = await assistantAnswer(message, user.id, true);
    return ok({
      ...result,
      remainingFreeQueries: premium ? null : Math.max(0, (await freeQuotaLeft(user.id)) - 0),
    });
  } catch (e) {
    return fail(e);
  }
}
