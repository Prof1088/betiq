import { ok, fail, ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

/** GET /api/watchlist */
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return ok({ items: [] });
    const items = await prisma.watchlist.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        fixture: {
          include: {
            league: { select: { name: true } },
            homeTeam: { select: { name: true } },
            awayTeam: { select: { name: true } },
          },
        },
      },
    });
    return ok({
      items: items.map((w) => ({
        id: w.id,
        fixtureId: w.fixtureId,
        match: `${w.fixture.homeTeam.name} v ${w.fixture.awayTeam.name}`,
        league: w.fixture.league.name,
        kickoffAt: w.fixture.kickoffAt,
        status: w.fixture.status,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}

/** POST /api/watchlist { fixtureId } */
export async function POST(req: Request) {
  try {
    const user = await currentUser();
    if (!user) throw new ApiError(401, "Login required");
    const body = (await req.json()) as { fixtureId?: string };
    if (!body.fixtureId) throw new ApiError(400, "fixtureId required");

    await prisma.watchlist.upsert({
      where: { userId_fixtureId: { userId: user.id, fixtureId: body.fixtureId } },
      create: { userId: user.id, fixtureId: body.fixtureId },
      update: {},
    });
    return ok({ success: true });
  } catch (e) {
    return fail(e);
  }
}

/** DELETE /api/watchlist?id=… */
export async function DELETE(req: Request) {
  try {
    const user = await currentUser();
    if (!user) throw new ApiError(401, "Login required");
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new ApiError(400, "id required");
    await prisma.watchlist.deleteMany({ where: { id, userId: user.id } });
    return ok({ success: true });
  } catch (e) {
    return fail(e);
  }
}
