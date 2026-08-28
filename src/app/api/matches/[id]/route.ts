import { ok, fail, ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** GET /api/matches/:id — full intelligence payload for one fixture. */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;

    const fixture = await prisma.fixture.findUnique({
      where: { id },
      include: {
        league: { select: { name: true, slug: true, country: true } },
        homeTeam: {
          select: {
            id: true, name: true, shortName: true,
            stats: { orderBy: { snapshotAt: "desc" }, take: 1 },
          },
        },
        awayTeam: {
          select: {
            id: true, name: true, shortName: true,
            stats: { orderBy: { snapshotAt: "desc" }, take: 1 },
          },
        },
        injuries: { where: { verified: true }, take: 10 },
        odds: { orderBy: [{ market: "asc" }, { selection: "asc" }] },
        predictions: {
          where: { isPublished: true },
          orderBy: [{ marketType: "asc" }, { confidenceScore: "desc" }],
        },
      },
    });
    if (!fixture) throw new ApiError(404, "Match not found");

    const p0 = fixture.predictions[0];
    const intel = p0
      ? (() => {
          const vClamped = Math.min(25, Math.max(-10, p0.valueScore ?? 0));
          return {
            intelligenceScore: Math.round(
              p0.confidenceScore * 0.42 +
                (100 - p0.riskScore) * 0.23 +
                p0.dataQualityScore * 0.2 +
                ((vClamped + 10) / 35) * 15
            ),
            dataQualityScore: p0.dataQualityScore,
            modelVersion: p0.modelVersion,
          };
        })()
      : null;

    return ok({
      fixture: {
        id: fixture.id,
        kickoffAt: fixture.kickoffAt,
        status: fixture.status,
        minute: fixture.minute,
        homeScore: fixture.homeScore,
        awayScore: fixture.awayScore,
        venue: fixture.venue,
        round: fixture.round,
        league: fixture.league,
        home: {
          name: fixture.homeTeam.name,
          shortName: fixture.homeTeam.shortName,
          form: fixture.homeTeam.stats[0]?.formLast5 ?? null,
          avgScored: fixture.homeTeam.stats[0]?.avgScored ?? null,
          avgConceded: fixture.homeTeam.stats[0]?.avgConceded ?? null,
          bttsRate: fixture.homeTeam.stats[0]?.bttsRate ?? null,
          over25Rate: fixture.homeTeam.stats[0]?.over25Rate ?? null,
        },
        away: {
          name: fixture.awayTeam.name,
          shortName: fixture.awayTeam.shortName,
          form: fixture.awayTeam.stats[0]?.formLast5 ?? null,
          avgScored: fixture.awayTeam.stats[0]?.avgScored ?? null,
          avgConceded: fixture.awayTeam.stats[0]?.avgConceded ?? null,
          bttsRate: fixture.awayTeam.stats[0]?.bttsRate ?? null,
          over25Rate: fixture.awayTeam.stats[0]?.over25Rate ?? null,
        },
      },
      intelligence: intel,
      predictions: fixture.predictions.map((p) => ({
        id: p.id,
        marketType: p.marketType,
        selection: p.selection,
        label:
          p.marketType === "OVER_UNDER"
            ? p.selection.replace(/_(\d)_(\d)/, " $1.$2")
            : p.selection.replace(/_/g, " "),
        modelProbability: p.modelProbability,
        marketProbability: p.marketProbability,
        odds: p.oddsUsed,
        value: p.valueScore,
        confidence: p.confidenceScore,
        confidenceBand: p.confidenceBand,
        risk: p.riskScore,
        riskBand: p.riskBand,
        dataQuality: p.dataQualityScore,
        verdict: p.verdict,
        explanation: p.explanation,
        reasoning: p.reasoning,
        status: p.status,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}
