import { ok, fail } from "@/lib/api";
import { prisma } from "@/lib/db";
import { sportsProvider } from "@/lib/sports";
import { syncFixtures } from "@/lib/services/sync-service";

export const dynamic = "force-dynamic";

/** GET /api/fixtures?days=2&league=premier-league */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const days = Math.min(5, Math.max(1, Number(url.searchParams.get("days") ?? 2)));
    const league = url.searchParams.get("league");

    let count = await prisma.fixture.count({
      where: {
        kickoffAt: { gte: new Date(), lte: new Date(Date.now() + days * 86400000) },
        status: { in: ["SCHEDULED", "LIVE"] },
      },
    });

    // lazy first-load bootstrap so a fresh deploy is never empty
    if (count === 0) {
      await syncFixtures(days);
      count = -1;
    }

    const fixtures = await prisma.fixture.findMany({
      where: {
        kickoffAt: { gte: new Date(), lte: new Date(Date.now() + days * 86400000) },
        status: { in: ["SCHEDULED", "LIVE"] },
        ...(league ? { league: { slug: league } } : {}),
      },
      orderBy: { kickoffAt: "asc" },
      take: 200,
      include: {
        league: { select: { name: true, slug: true } },
        homeTeam: { select: { id: true, name: true, shortName: true } },
        awayTeam: { select: { id: true, name: true, shortName: true } },
        _count: { select: { predictions: { where: { status: "PENDING", verdict: { not: "INSUFFICIENT_DATA" } } } } },
      },
    });

    return ok({
      providerLabel: (await sportsProvider()).label,
      isDemo: (await sportsProvider()).isDemo,
      lazySynced: count === -1,
      fixtures,
    });
  } catch (e) {
    return fail(e);
  }
}
