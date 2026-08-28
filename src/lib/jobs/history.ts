/**
 * Bootstrap DEMO history through the REAL engine pipeline (§72 honesty):
 * predictions generated pre-match from provider data, settled against actual
 * final scores — losses included, nothing fabricated. Runs only when the
 * results table is empty AND the provider is the demo provider.
 */
import { prisma } from "@/lib/db";
import { sportsProvider } from "@/lib/sports";
import { persistHistoryFixture } from "./history-persist";

const DAY = 86400000;
const HISTORY_DAYS = 7;
const MAX_PER_DAY = 24;

export async function ensureDemoHistoryOnce(): Promise<void> {
  const existing = await prisma.predictionResult.count();
  if (existing > 0) return;

  const provider = await sportsProvider();
  if (!provider.isDemo) return;

  console.log("[history] bootstrapping demo history via engine…");
  let total = 0;

  for (let d = HISTORY_DAYS; d >= 1; d--) {
    const dayStart = new Date(Date.now() - d * DAY);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + DAY - 1);

    let fixtures;
    try {
      fixtures = await provider.getFinished(
        dayStart.toISOString(),
        dayEnd.toISOString()
      );
    } catch {
      continue;
    }

    const scored = fixtures
      .filter((f) => f.homeScore != null && f.awayScore != null)
      .slice(0, MAX_PER_DAY);

    for (const f of scored) {
      try {
        total += await persistHistoryFixture(provider, f);
      } catch (e) {
        console.error("[history] failed:", f.providerKey, e);
      }
    }
  }
  console.log(`[history] bootstrap complete — ${total} predictions settled`);
}
