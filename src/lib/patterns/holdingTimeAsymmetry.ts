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
  result.rupeeImpact = losers.reduce((sum, trade) => sum + Math.abs(trade.pnl), 0);
  result.evidence = [`Average winning hold: ${duration(avgWinner)}; average losing hold: ${duration(avgLoser)} (${(avgLoser / avgWinner).toFixed(1)}× longer).`, `${losers.length} losing trades realized ${inr(-result.rupeeImpact)} in losses.`];
  return result;
};

export default detectHoldingTimeAsymmetry;
