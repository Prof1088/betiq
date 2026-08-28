/** Daily AI board (§26) + dashboard overview (§14), free/premium aware (§41). */
import { prisma } from "@/lib/db";

const DAY = 86400000;

export interface BoardItem {
  predictionId: string;
  fixtureId: string;
  match: string;
  league: string;
  leagueSlug: string;
  kickoffAt: string;
  selection: string;
  label: string;
  marketType: string;
  probability: number;
  odds: number | null;
  confidence: number | null;
  confidenceBand: string | null;
  risk: number | null;
  riskBand: string | null;
  value: number | null;
  verdict: string;
}

export interface BoardSection {
  key: string;
  title: string;
  emoji: string;
  items: BoardItem[];
}

export interface BoardData {
  dateLabel: string;
  sections: BoardSection[];
  overview: {
    matchesAnalyzed: number;
    strongSignals: number;
    highRisk: number;
    avoid: number;
  };
  lockedFieldsForFree: boolean;
}

const LABELS: Record<string, string> = {
  HOME: "Home Win", AWAY: "Away Win", DRAW: "Draw",
  DC_1X: "Home or Draw", DC_12: "Home or Away", DC_X2: "Draw or Away",
  DNB_HOME: "DNB Home", DNB_AWAY: "DNB Away",
  BTTS_YES: "BTTS Yes", BTTS_NO: "BTTS No",
  OVER_0_5: "Over 0.5", OVER_1_5: "Over 1.5", OVER_2_5: "Over 2.5",
  OVER_3_5: "Over 3.5", UNDER_1_5: "Under 1.5", UNDER_2_5: "Under 2.5",
  UNDER_3_5: "Under 3.5",
};

type Row = Awaited<ReturnType<typeof fetchPending>>[number];

function toItem(r: Row, premium: boolean): BoardItem {
  const masked = !premium; // §41: exact numbers are premium
  return {
    predictionId: r.id,
    fixtureId: r.fixture.id,
    match: `${r.fixture.homeTeam.name} v ${r.fixture.awayTeam.name}`,
    league: r.fixture.league.name,
    leagueSlug: r.fixture.league.slug,
    kickoffAt: r.fixture.kickoffAt.toISOString(),
    selection: r.selection,
    label: LABELS[r.selection] ?? r.selection.replace(/_/g, " "),
    marketType: r.marketType,
    probability: masked
      ? Math.round(r.modelProbability * 20) / 20
      : +r.modelProbability.toFixed(4),
    odds: r.oddsUsed ?? null,
    confidence: masked ? null : r.confidenceScore,
    confidenceBand: r.confidenceBand,
    risk: masked ? null : r.riskScore,
    riskBand: r.riskBand,
    value: masked ? null : (r.valueScore ?? null),
    verdict: r.verdict,
  };
}

async function fetchPending(dayStartISO?: string) {
  const start = dayStartISO
    ? new Date(`${dayStartISO}T00:00:00+03:00`)
    : new Date(Date.now() - 6 * 3600_000);
  const end = new Date(
    (dayStartISO ? start.getTime() : Date.now()) + DAY
  );
  return prisma.prediction.findMany({
    where: {
      status: "PENDING",
      isPublished: true,
      fixture: { kickoffAt: { gte: start, lte: end } },
    },
    include: {
      fixture: {
        select: {
          id: true,
          kickoffAt: true,
          homeTeam: { select: { name: true } },
          awayTeam: { select: { name: true } },
          league: { select: { name: true, slug: true } },
        },
      },
    },
    orderBy: [{ confidenceScore: "desc" }],
    take: 700,
  });
}

export async function getBoard(
  premium: boolean,
  dayStartISO?: string
): Promise<BoardData> {
  const rows = await fetchPending(dayStartISO);

  // best primary signal per fixture
  const bestPerFixture = new Map<string, Row>();
  for (const r of rows) {
    const cur = bestPerFixture.get(r.fixtureId);
    if (
      !cur ||
      r.confidenceScore - r.riskScore * 0.35 >
        cur.confidenceScore - cur.riskScore * 0.35
    ) {
      bestPerFixture.set(r.fixtureId, r);
    }
  }
  const primaries = [...bestPerFixture.values()];
  const mk = (arr: Row[], limit: number) =>
    arr.slice(0, limit).map((r) => toItem(r, premium));

  const sections: BoardSection[] = [
    { key: "strong", title: "Strong Signals", emoji: "🔥",
      items: mk(primaries.filter((p) => p.verdict === "STRONG_SIGNAL"), 12) },
    { key: "lowrisk", title: "Low Risk", emoji: "🛡",
      items: mk(primaries.filter((p) => p.riskBand === "LOW" && p.confidenceScore >= 60), 10) },
    { key: "value", title: "Value Alerts", emoji: "💰",
      items: mk(rows.filter((p) => (p.valueScore ?? -99) >= 6)
        .sort((a, b) => (b.valueScore ?? 0) - (a.valueScore ?? 0)), 10) },
    { key: "highrisk", title: "High Risk", emoji: "⚠",
      items: mk(primaries.filter((p) =>
        (p.riskBand === "HIGH" || p.riskBand === "VERY_HIGH") &&
        p.verdict !== "AVOID"), 8) },
    { key: "avoid", title: "Avoid Today", emoji: "🚫",
      items: mk(primaries.filter((p) => p.verdict === "AVOID"), 10) },
  ];

  return {
    dateLabel: new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Africa/Nairobi",
    }).format(dayStartISO ? new Date(`${dayStartISO}T12:00:00Z`) : new Date()),
    sections,
    overview: {
      matchesAnalyzed: primaries.length,
      strongSignals: sections[0].items.length,
      highRisk: sections[3].items.length,
      avoid: sections[4].items.length,
    },
    lockedFieldsForFree: !premium,
  };
}
