/**
 * BetIQ background worker (§36, §60).
 * Run standalone: `npm run worker` (10-min cycle) or WORKER_RUN_ONCE=1.
 * Each stage is isolated — cron routes can call runPipeline() directly.
 */
import { syncFixtures, syncOdds } from "@/lib/services/sync-service";
import { generateDailyPredictions } from "@/lib/services/prediction-service";
import {
  settlePending,
  syncResults,
} from "@/lib/services/settlement-service";
import { expireDueSubscriptions } from "@/lib/services/subscription-service";
import { ensureDemoHistoryOnce } from "./history";
import { prisma } from "@/lib/db";

let busy = false;

/** §60 daily pipeline + post-match settlement sweep. */
export async function runPipeline(): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};

  try { out.fixtures = await syncFixtures(4); } catch (e) { console.error("[pipeline] fixtures:", e); }
  try { out.odds = await syncOdds(); } catch (e) { console.error("[pipeline] odds:", e); }
  try { out.predictions = await generateDailyPredictions(); } catch (e) { console.error("[pipeline] predictions:", e); }
  try { out.results = await syncResults(36); } catch (e) { console.error("[pipeline] results:", e); }
  try { out.settlement = await settlePending(); } catch (e) { console.error("[pipeline] settlement:", e); }
  try { out.expiredSubs = await expireDueSubscriptions(); } catch (e) { console.error("[pipeline] expiry:", e); }
  try { await dailyBoardNotifications(); } catch (e) { console.error("[pipeline] board notify:", e); }

  return out;
}

/** §42 premium daily-board push (once per day, active subscribers only). */
async function dailyBoardNotifications(): Promise<void> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const already = await prisma.notification.count({
    where: { type: "DAILY_BOARD", createdAt: { gte: start } },
  });
  if (already > 0) return;

  const strong = await prisma.prediction.count({
    where: { status: "PENDING", verdict: "STRONG_SIGNAL" },
  });
  if (strong === 0) return;

  const subs = await prisma.subscription.findMany({
    where: { status: "ACTIVE", endDate: { gt: new Date() } },
    select: { userId: true },
    distinct: ["userId"],
    take: 5000,
  });
  if (subs.length === 0) return;

  await prisma.notification.createMany({
    data: subs.map((s) => ({
      userId: s.userId,
      type: "DAILY_BOARD",
      title: "Today's intelligence board is live",
      body: `${strong} strong signals on the board right now. Don't Guess. Analyze.`,
      linkUrl: "/picks",
    })),
  });
}

export async function runCycle(): Promise<{
  skipped?: boolean;
  result?: Record<string, unknown>;
}> {
  if (busy) return { skipped: true };
  busy = true;
  try {
    await ensureDemoHistoryOnce();
    const result = await runPipeline();
    return { result };
  } finally {
    busy = false;
  }
}

const RUN_ONCE = process.env.WORKER_RUN_ONCE === "1";

function isDirectRun(): boolean {
  // Never self-start inside Next.js — neither during production builds (module
  // evaluation happens in Next's `jest-worker/processChild.js`, whose path
  // contains "worker"!) nor in server runtime. The pipeline is invoked there
  // via POST /api/cron instead.
  if (process.env.NEXT_PHASE === "phase-production-build") return false;
  if (process.env.NEXT_RUNTIME) return false;
  // Works under tsx/ESM and CommonJS alike, but must be this exact script.
  const p = process.argv[1]?.replace(/\\/g, "/") ?? "";
  return p.endsWith("/worker.ts") || p.endsWith("/worker.js");
}

if (RUN_ONCE) {
  runCycle()
    .then((r) => {
      console.log("[worker] single run complete:", JSON.stringify(r.result ?? r));
      process.exit(0);
    })
    .catch((e) => {
      console.error("[worker] fatal:", e);
      process.exit(1);
    });
} else if (isDirectRun()) {
  console.log("[betiq worker] started · pipeline every 10 minutes");
  setTimeout(
    () =>
      void runCycle()
        .then(() => console.log("[worker] boot cycle done"))
        .catch((e) => console.error("[worker] boot cycle failed:", e)),
    4000
  );
  setInterval(
    () => void runCycle().catch((e) => console.error("[worker] cycle:", e)),
    600_000
  );
}
