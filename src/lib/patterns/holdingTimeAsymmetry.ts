import type { PatternDetector } from "./types";
import { duration, empty, inr } from "./types";

const MIN_RATIO = 1.5;

const detectHoldingTimeAsymmetry: PatternDetector = (trades) => {
  const result = empty("holding-time-asymmetry", "Losers are held longer than winners");
  const winners = trades.filter((trade) => trade.pnl > 0);
  const losers = trades.filter((trade) => trade.pnl < 0);
  if (!winners.length || !losers.length) return result;
  const avgWinner = winners.reduce((sum, trade) => sum + trade.holdingMs, 0) / winners.length;
  const avgLoser = losers.reduce((sum, trade) => sum + trade.holdingMs, 0) / losers.length;
  if (avgWinner <= 0 || avgLoser < avgWinner * MIN_RATIO) return result;
  result.occurrences = losers.length;
  const sortedLoserHolds = losers.map((trade) => trade.holdingMs).sort((a, b) => a - b);
  const middle = Math.floor(sortedLoserHolds.length / 2);
  const medianLoserHold = sortedLoserHolds.length % 2 ? sortedLoserHolds[middle] : (sortedLoserHolds[middle - 1] + sortedLoserHolds[middle]) / 2;
  const overMedianLosers = losers.filter((trade) => trade.holdingMs > medianLoserHold);
  result.rupeeImpact = overMedianLosers.reduce((sum, trade) => sum + Math.abs(trade.pnl) * (trade.holdingMs - medianLoserHold) / trade.holdingMs, 0);
  result.evidence = [`Average winning hold: ${duration(avgWinner)}; average losing hold: ${duration(avgLoser)} (${(avgLoser / avgWinner).toFixed(1)}× longer).`, `Median losing hold: ${duration(medianLoserHold)}. Estimated extra loss after that point: ${inr(result.rupeeImpact)} across ${overMedianLosers.length} longer-held losers. Tradebook prices do not show the loss path, so this is a proportional estimate that assumes loss accrued evenly over each trade's holding time; it is not the total of all losses (${inr(-losers.reduce((sum, trade) => sum + Math.abs(trade.pnl), 0))}).`];
  return result;
};

export default detectHoldingTimeAsymmetry;
