/** Market/selection mappings shared by models, engine and UI. */
import type { OutcomeProbs } from "./poisson";
import type { Selection } from "@/lib/sports/types";

export type Probs = Record<Selection, number>;

export interface ModelOutput {
  engine: string;
  version: string;
  lambdaHome: number;
  lambdaAway: number;
  probs: Probs;
}

export function outcomeToProbs(o: OutcomeProbs): Probs {
  return {
    HOME: o.home,
    DRAW: o.draw,
    AWAY: o.away,
    DC_1X: o.dc1x,
    DC_12: o.dc12,
    DC_X2: o.dcx2,
    DNB_HOME: o.dnbHome,
    DNB_AWAY: o.dnbAway,
    BTTS_YES: o.bttsYes,
    BTTS_NO: o.bttsNo,
    OVER_0_5: o.over["0.5"],
    OVER_1_5: o.over["1.5"],
    OVER_2_5: o.over["2.5"],
    OVER_3_5: o.over["3.5"],
    UNDER_1_5: o.under["1.5"],
    UNDER_2_5: o.under["2.5"],
    UNDER_3_5: o.under["3.5"],
  };
}

export const MARKET_TYPE: Record<Selection, MarketTypeName> = {
  HOME: "MATCH_RESULT",
  DRAW: "MATCH_RESULT",
  AWAY: "MATCH_RESULT",
  DC_1X: "DOUBLE_CHANCE",
  DC_12: "DOUBLE_CHANCE",
  DC_X2: "DOUBLE_CHANCE",
  OVER_0_5: "OVER_UNDER",
  OVER_1_5: "OVER_UNDER",
  OVER_2_5: "OVER_UNDER",
  OVER_3_5: "OVER_UNDER",
  UNDER_1_5: "OVER_UNDER",
  UNDER_2_5: "OVER_UNDER",
  UNDER_3_5: "OVER_UNDER",
  BTTS_YES: "BTTS",
  BTTS_NO: "BTTS",
  DNB_HOME: "DRAW_NO_BET",
  DNB_AWAY: "DRAW_NO_BET",
};

export type MarketTypeName =
  | "MATCH_RESULT"
  | "DOUBLE_CHANCE"
  | "OVER_UNDER"
  | "BTTS"
  | "DRAW_NO_BET";

export const MARKET_LABEL: Record<MarketTypeName, string> = {
  MATCH_RESULT: "Match Result",
  DOUBLE_CHANCE: "Double Chance",
  OVER_UNDER: "Goals Over/Under",
  BTTS: "Both Teams To Score",
  DRAW_NO_BET: "Draw No Bet",
};
