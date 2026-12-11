import detectRevengeTrading from "./revengeTrading";
import detectOvertradingDays from "./overtradingDays";
import detectTimeOfDayLosses from "./timeOfDayLosses";
import detectHoldingTimeAsymmetry from "./holdingTimeAsymmetry";
import detectEarlyProfitTaking from "./earlyProfitTaking";
import type { PatternResult } from "./types";
import type { RoundTrip } from "../trades/types";

export const detectors = [detectRevengeTrading, detectOvertradingDays, detectTimeOfDayLosses, detectHoldingTimeAsymmetry, detectEarlyProfitTaking];
export function detectPatterns(trades: RoundTrip[]): PatternResult[] {
  return detectors.map((detector) => detector(trades)).sort((a, b) => b.rupeeImpact - a.rupeeImpact);
}
export type { PatternResult } from "./types";
