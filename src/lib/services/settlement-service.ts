/**
 * Settlement service — result sync + prediction grading (§30, §60).
 * Predictions are never deleted after results; every grade is recorded.
 */
import { prisma } from "@/lib/db";
import { sportsProvider } from "@/lib/sports";
import { logAudit } from "@/lib/audit";

/** Pull finished fixtures from the provider and mirror scores into DB. */
export async function syncResults(hoursBack = 36): Promise<number> {
  const p = await sportsProvider();
  const from = new Date(Date.now() - hoursBack * 3600_000);
  const list = await p.getFinished(from.toISOString(), new Date().toISOString());

  let updated = 0;
  for (const f of list) {
    if (f.homeScore == null || f.awayScore == null) continue;
    const res = await prisma.fixture.updateMany({
      where: { providerKey: f.providerKey },
      data: {
        status: "FINISHED",
        minute: undefined,
        homeScore: f.homeScore,
        awayScore: f.awayScore,
      },
    });
    updated += res.count;
  }

  await prisma.dataSyncLog.create({
    data: { job: "RESULT", provider: p.key, status: "SUCCESS", itemsProcessed: updated },
  });
  return updated;
}

/** Grade a selection against a final scoreline. */
export function outcomeFor(
  selection: string,
  h: number,
  a: number
): "WON" | "LOST" | "VOID" {
  switch (selection) {
    case "HOME":
      return h > a ? "WON" : "LOST";
    case "DRAW":
      return h === a ? "WON" : "LOST";
    case "AWAY":
      return h < a ? "WON" : "LOST";
    case "DC_1X":
      return h >= a ? "WON" : "LOST";
    case "DC_12":
      return h !== a ? "WON" : "LOST";
    case "DC_X2":
      return a >= h ? "WON" : "LOST";
    case "DNB_HOME":
      return h === a ? "VOID" : h > a ? "WON" : "LOST";
    case "DNB_AWAY":
      return h === a ? "VOID" : a > h ? "WON" : "LOST";
    case "BTTS_YES":
      return h > 0 && a > 0 ? "WON" : "LOST";
    case "BTTS_NO":
      return !(h > 0 && a > 0) ? "WON" : "LOST";
    default: {
      const m = selection.match(/^(OVER|UNDER)_(\d+)_(\d)$/);
      if (m) {
        const line = Number(`${m[2]}.${m[3]}`);
        const total = h + a;
        if (m[1] === "OVER") return total > line ? "WON" : "LOST";
        return total < line ? "WON" : "LOST";
      }
      return "VOID";
    }
  }
}

/**
 * Settle all gradeable PENDING predictions.
 * Finished+scored → WON/LOST · postponed/cancelled/stale → VOID (§30).
 */
export async function settlePending(): Promise<{
  graded: number;
  voided: number;
}> {
  const pending = await prisma.prediction.findMany({
    where: { status: "PENDING" },
    select: {
      id: true,
      fixtureId: true,
      selection: true,
      oddsUsed: true,
      fixture: {
        select: {
          status: true,
          homeScore: true,
          awayScore: true,
          kickoffAt: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 3000,
  });

  let graded = 0;
  let voided = 0;

  for (const p of pending) {
    const fx = p.fixture;
    if (!fx) continue;

    let status: "WON" | "LOST" | "VOID" | null = null;
    let note: string | undefined;

    if (
      fx.status === "FINISHED" &&
      fx.homeScore != null &&
      fx.awayScore != null
    ) {
      status = outcomeFor(p.selection, fx.homeScore, fx.awayScore);
    } else if (fx.status === "POSTPONED" || fx.status === "CANCELLED") {
      status = "VOID";
      note = `Fixture ${fx.status.toLowerCase()}`;
    } else if (
      fx.status !== "FINISHED" &&
      fx.kickoffAt.getTime() < Date.now() - 8 * 3600_000
    ) {
      status = "VOID";
      note = "No verified result received";
    }
    if (!status) continue;

    const roi =
      p.oddsUsed != null
        ? status === "WON"
          ? +(p.oddsUsed - 1).toFixed(3)
          : status === "LOST"
            ? -1
            : 0
        : null;

    await prisma.$transaction([
      prisma.prediction.update({
        where: { id: p.id },
        data: { status, settledAt: new Date() },
      }),
      prisma.predictionResult.create({
        data: {
          predictionId: p.id,
          fixtureId: p.fixtureId,
          status,
          homeScore: fx.homeScore ?? undefined,
          awayScore: fx.awayScore ?? undefined,
          oddsUsed: p.oddsUsed ?? undefined,
          roiImpact: roi ?? undefined,
          note,
        },
      }),
    ]);

    if (status === "VOID") voided++;
    graded++;
  }

  await prisma.dataSyncLog.create({
    data: {
      job: "SETTLEMENT",
      provider: "internal",
      status: "SUCCESS",
      itemsProcessed: graded,
    },
  });

  if (graded > 0) {
    logAudit({
      action: "PREDICTIONS_SETTLED",
      entity: "system",
      meta: { graded, voided },
    });
  }

  return { graded, voided };
}
