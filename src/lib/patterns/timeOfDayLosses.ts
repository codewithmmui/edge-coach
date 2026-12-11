import type { PatternDetector } from "./types";
import { empty, inr, istTime } from "./types";

const windows = [
  { label: "opening hour (09:15–10:00 IST)", from: 555, to: 600 },
  { label: "midday (12:00–14:00 IST)", from: 720, to: 840 },
  { label: "last hour (14:30–15:30 IST)", from: 870, to: 930 },
];

const detectTimeOfDayLosses: PatternDetector = (trades) => {
  const result = empty("time-of-day-losses", "Losses cluster at particular times of day");
  for (const window of windows) {
    const matching = trades.filter((trade) => {
      const [hour, minute] = istTime(trade.exitAt).split(":").map(Number);
      const minutes = hour * 60 + minute;
      return minutes >= window.from && minutes < window.to;
    });
    const loss = matching.reduce((sum, trade) => sum + Math.min(0, trade.pnl), 0);
    if (matching.length >= 2 && loss < 0) {
      result.occurrences += 1;
      result.rupeeImpact += Math.abs(loss);
      result.evidence.push(`${window.label}: ${matching.length} trades, including ${inr(loss)} in realized losses.`);
    }
  }
  return result;
};

export default detectTimeOfDayLosses;
