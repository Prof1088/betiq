/**
 * Sports data factory (§34). Vendors are never imported outside this module.
 */
import { env } from "@/lib/env";
import type { SportsDataProvider } from "./types";

let instance: SportsDataProvider | null = null;
let warnedDemo = false;

export async function sportsProvider(): Promise<SportsDataProvider> {
  if (instance) return instance;

  const cfg = env();
  try {
    switch (cfg.SPORTS_DATA_PROVIDER) {
      case "apifootball": {
        if (!cfg.APIFOOTBALL_KEY) {
          console.warn("[betiq] APIFOOTBALL_KEY missing — falling back to DEMO data");
          break;
        }
        const m = await import("./apifootball-provider");
        instance = m.apiFootballProvider;
        break;
      }
      case "footballdata":
      case "sportmonks":
        // Adapter scaffolds — see README roadmap (Phase 2 expansion).
        console.warn(
          `[betiq] SPORTS_DATA_PROVIDER=${cfg.SPORTS_DATA_PROVIDER} adapter pending — using DEMO data`
        );
        break;
      case "mock":
      default:
        break;
    }
  } catch (e) {
    console.error("[betiq] sports provider init failed, using demo:", e);
  }

  if (!instance) instance = (await import("./demo-provider")).demoProvider;
  if (instance.isDemo && !warnedDemo) {
    warnedDemo = true;
    console.warn("[betiq] DEMO SPORTS DATA ACTIVE — output is labeled mock in UI");
  }
  return instance;
}

export * from "./types";
