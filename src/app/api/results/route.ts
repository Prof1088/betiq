import { ok, fail } from "@/lib/api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET /api/results — public settled-predictions feed (§30). Losses included. */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = Math.min(
      100,
      Math.max(10, Number(url.searchParams.get("limit") ?? 40))
    );

    const results = await prisma.predictionResult.findMany({
      orderBy: { settledAt: "desc" },
      take: limit,
      select: {
        id: true,
        status: true,
        homeScore: true,
        awayScore: true,
        settledAt: true,
        roiImpact: true,
        prediction: {
          select: {
            id: true,
            selection: true,
            marketType: true,
            modelVersion: true,
            fixtureId: true,
            fixture: {
              select: {
                kickoffAt: true,
                homeTeam: { select: { name: true } },
                awayTeam: { select: { name: true } },
                league: { select: { name: true, slug: true } },
              },
            },
          },
        },
      },
    });

    return ok({
      results: results.map((r) => ({
        id: r.id,
        status: r.status,
        score:
          r.homeScore != null && r.awayScore != null
            ? `${r.homeScore}-${r.awayScore}`
            : null,
        settledAt: r.settledAt,
        roiImpact: r.roiImpact,
        selection: r.prediction.selection,
        marketType: r.prediction.marketType,
        modelVersion: r.prediction.modelVersion,
        match: `${r.prediction.fixture.homeTeam.name} v ${r.prediction.fixture.awayTeam.name}`,
        league: r.prediction.fixture.league.name,
        leagueSlug: r.prediction.fixture.league.slug,
        fixtureId: r.prediction.fixtureId,
        kickoffAt: r.prediction.fixture.kickoffAt,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}
