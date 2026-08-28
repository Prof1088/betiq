import { ok, fail, ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

/** GET /api/notifications?unread=1 */
export async function GET(req: Request) {
  try {
    const user = await currentUser();
    if (!user) return ok({ items: [], unread: 0 });

    const onlyUnread =
      new URL(req.url).searchParams.get("unread") === "1";

    const items = await prisma.notification.findMany({
      where: { userId: user.id, ...(onlyUnread ? { readAt: null } : {}) },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    const unread = await prisma.notification.count({
      where: { userId: user.id, readAt: null },
    });
    return ok({
      items,
      unread,
      preferences: await prisma.notificationPreference.findUnique({
        where: { userId: user.id },
      }),
    });
  } catch (e) {
    return fail(e);
  }
}

/** PATCH /api/notifications { ids?: string[], all?: boolean } — mark read. */
export async function PATCH(req: Request) {
  try {
    const user = await currentUser();
    if (!user) throw new ApiError(401, "Login required");
    const body = (await req.json().catch(() => ({}))) as {
      ids?: string[];
      all?: boolean;
    };

    if (body.all) {
      await prisma.notification.updateMany({
        where: { userId: user.id, readAt: null },
        data: { readAt: new Date() },
      });
    } else if (body.ids?.length) {
      await prisma.notification.updateMany({
        where: { id: { in: body.ids }, userId: user.id },
        data: { readAt: new Date() },
      });
    }
    return ok({ success: true });
  } catch (e) {
    return fail(e);
  }
}
