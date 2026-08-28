/** Structured-fact gathering for the AI assistant (grounding layer). */
import { prisma } from "@/lib/db";
import { overallPerformance } from "@/lib/services/performance-service";

const pct = (x: number) => `${Math.round(x * 100)}%`;

async function topLines(
  where: Record<string, unknown>,
  take: number,
  fmt: (p: {
    home: string;
    away: string;
    league: string;
    label: string;
    prob: number;
    confBand: string;
    riskBand: string;
    value: number | null;
  }) => string
): Promise<string[]> {
  const rows = await prisma.prediction.findMany({
    where: { status: "PENDING", isPublished: true, ...where },
    orderBy: [{ confidenceScore: "desc" }],
    take,
    select: {
      selection: true,
      modelProbability: true,
      confidenceBand: true,
      riskBand: true,
      valueScore: true,
      fixture: {
        select: {
          homeTeam: { select: { name: true } },
          awayTeam: { select: { name: true } },
          league: { select: { name: true } },
        },
      },
    },
  });
  return rows.map((r) =>
    fmt({
      home: r.fixture.homeTeam.name,
      away: r.fixture.awayTeam.name,
      league: r.fixture.league.name,
      label: r.selection.replace(/_/g, " "),
      prob: r.modelProbability,
      confBand: r.confidenceBand,
      riskBand: r.riskBand,
      value: r.valueScore ?? null,
    })
  );
}

export async function buildFactBlock(question: string): Promise<string> {
  const [signals, lowRisk, value, avoidCount, perf] = await Promise.all([
    topLines(
      { verdict: { in: ["STRONG_SIGNAL", "MODERATE_SIGNAL"] } },
      6,
      (p) =>
        `${p.home} v ${p.away} (${p.league}) — ${p.label}: ${pct(p.prob)} probability, confidence ${p.confBand}, risk ${p.riskBand}`
    ),
    topLines(
      { riskBand: "LOW" },
      4,
      (p) => `${p.home} v ${p.away} — ${p.label} (${pct(p.prob)})`
    ),
    topLines(
      { valueScore: { gte: 6 } },
      4,
      (p) =>
        `${p.home} v ${p.away} — ${p.label}, potential value +${p.value?.toFixed(1) ?? "?"}pp`
    ),
    prisma.prediction.count({
      where: { status: "PENDING", verdict: "AVOID" },
    }),
    overallPerformance(),
  ]);

  // targeted match lookup from question text
  const qTokens = new Set(
    question
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 3)
  );
  let targeted: string[] = [];
  if (qTokens.size > 0) {
    const fixtures = await prisma.fixture.findMany({
      where: {
        status: { in: ["SCHEDULED", "LIVE"] },
        kickoffAt: { lte: new Date(Date.now() + 48 * 3600_000) },
      },
      take: 150,
      orderBy: { kickoffAt: "asc" },
      select: {
        id: true,
        homeTeam: { select: { name: true } },
        awayTeam: { select: { name: true } },
      },
    });
    const hit = fixtures.find((f) => {
      const hay = `${f.homeTeam.name} ${f.awayTeam.name}`.toLowerCase();
      let hits = 0;
      for (const t of qTokens) if (hay.includes(t)) hits++;
      return hits >= 2 || (hits >= 1 && qTokens.size <= 2);
    });
    if (hit) {
      const drafts = await prisma.prediction.findMany({
        where: { fixtureId: hit.id, status: "PENDING", isPublished: true },
        orderBy: [{ confidenceScore: "desc" }],
        take: 4,
        select: {
          selection: true,
          modelProbability: true,
          confidenceScore: true,
          riskScore: true,
          explanation: true,
        },
      });
      targeted = drafts.map((d) =>
        `${hit.homeTeam.name} v ${hit.awayTeam.name} — ${d.selection.replace(/_/g, " ")}: ${pct(d.modelProbability)}, confidence ${d.confidenceScore}/100, risk ${d.riskScore}/100. ${d.explanation.slice(0, 220)}`
      );
    }
  }

  const perfLine =
    perf.predictions > 0
      ? `${perf.predictions} settled predictions · win rate ${
          perf.winRate != null ? pct(perf.winRate) : "n/a"
        } · ROI ${
          perf.roi != null ? `${perf.roi > 0 ? "+" : ""}${perf.roi}%` : "n/a"
        }`
      : "no settled history yet";

  return [
    "FACTS (from BetIQ statistical engine — do not add numbers):",
    ...(targeted.length
      ? ["MATCH IN QUESTION:", ...targeted.map((t) => `- ${t}`)]
      : []),
    `- Strong signals now: ${signals.join(" | ") || "none published yet"}`,
    `- Low-risk options: ${lowRisk.join(" | ") || "none right now"}`,
    `- Value alerts: ${value.join(" | ") || "no clear market gaps detected"}`,
    `- Matches flagged AVOID today: ${avoidCount}`,
    `- Engine track record: ${perfLine}`,
    "",
    `USER QUESTION: ${question}`,
  ].join("\n");
}
