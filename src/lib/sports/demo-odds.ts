/** DEMO odds generation — implied probabilities from the same Poisson core. */
import { outcomesFromMatrix, scoreMatrix } from "@/lib/engine/poisson";
import type { ProviderOddsLine } from "./types";
import { demoTeamOf, lookupFixture, teamLambdas } from "./demo-schedule";

const priceOf = (p: number) =>
  Math.max(1.02, Math.round((1 / Math.max(p, 0.02)) * 0.94 * 100) / 100);

const mk = (
  market: string,
  selection: string,
  price: number
): ProviderOddsLine => ({ market, selection, price, bookmaker: "DemoBook" });

export function generateOdds(fixtureKey: string): ProviderOddsLine[] {
  const f = lookupFixture(fixtureKey);
  if (!f || f.status === "FINISHED") return [];
  const h = demoTeamOf(f.homeTeam.key);
  const a = demoTeamOf(f.awayTeam.key);
  if (!h || !a) return [];

  const { lh, la } = teamLambdas(h, a);
  const o = outcomesFromMatrix(scoreMatrix(lh, la));

  return [
    mk("h2h", "HOME", priceOf(o.home)),
    mk("h2h", "DRAW", priceOf(o.draw)),
    mk("h2h", "AWAY", priceOf(o.away)),
    mk("over_under_1_5", "OVER_1_5", priceOf(o.over["1.5"])),
    mk("over_under_1_5", "UNDER_1_5", priceOf(o.under["1.5"])),
    mk("over_under_2_5", "OVER_2_5", priceOf(o.over["2.5"])),
    mk("over_under_2_5", "UNDER_2_5", priceOf(o.under["2.5"])),
    mk("over_under_3_5", "OVER_3_5", priceOf(o.over["3.5"])),
    mk("over_under_3_5", "UNDER_3_5", priceOf(o.under["3.5"])),
    mk("btts", "BTTS_YES", priceOf(o.bttsYes)),
    mk("btts", "BTTS_NO", priceOf(o.bttsNo)),
  ];
}
