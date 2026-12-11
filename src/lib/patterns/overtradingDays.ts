import type { PatternDetector } from "./types";
import { empty, inr, istDate } from "./types";

const detectOvertradingDays: PatternDetector = (trades) => {
  const result = empty("overtrading-days", "More than 8 completed trades in a day");
  const days = new Map<string, typeof trades>();
  for (const trade of trades) {
    const date = istDate(trade.exitAt);
    days.set(date, [...(days.get(date) ?? []), trade]);
  }
  const evidence: string[] = [];
  for (const [date, dayTrades] of days) {
    if (dayTrades.length <= 8) continue;
    result.occurrences += 1;
    const loss = dayTrades.reduce((sum, trade) => sum + Math.min(0, trade.pnl), 0);
    result.rupeeImpact += Math.abs(loss);
    evidence.push(`${date}: ${dayTrades.length} completed trades; losses total ${inr(loss)}.`);
  }
  result.evidence = evidence;
  return result;
};

export default detectOvertradingDays;
