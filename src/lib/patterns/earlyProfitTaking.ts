import type { PatternDetector } from "./types";
import { duration, empty, inr } from "./types";

const EARLY_HOLD_MS = 30 * 60_000;

const detectEarlyProfitTaking: PatternDetector = (trades) => {
  const result = empty("early-profit-taking", "Profitable trades are closed quickly");
  const earlyWinners = trades.filter((trade) => trade.pnl > 0 && trade.holdingMs <= EARLY_HOLD_MS);
  const losers = trades.filter((trade) => trade.pnl < 0);
  const winners = trades.filter((trade) => trade.pnl > 0);
  const avgEarly = earlyWinners.length ? earlyWinners.reduce((sum, trade) => sum + trade.holdingMs, 0) / earlyWinners.length : 0;
  const avgLoser = losers.length ? losers.reduce((sum, trade) => sum + trade.holdingMs, 0) / losers.length : 0;
  if (earlyWinners.length < 2 || (losers.length > 0 && avgLoser <= avgEarly) || !winners.length || !losers.length) return result;
  const avgWin = winners.reduce((sum, trade) => sum + trade.pnl, 0) / winners.length;
  const avgLoss = losers.reduce((sum, trade) => sum + Math.abs(trade.pnl), 0) / losers.length;
  result.occurrences = earlyWinners.length;
  const payoffRatio = avgWin / avgLoss;
  const perWinnerGap = Math.max(0, avgLoss - avgWin);
  result.rupeeImpact = perWinnerGap * earlyWinners.length;
  result.evidence = [`${earlyWinners.length} winners were closed within 30 minutes; their realized profit was ${inr(earlyWinners.reduce((sum, trade) => sum + trade.pnl, 0))}.`, `Average win ${inr(avgWin)} / average loss ${inr(avgLoss)} = ${payoffRatio.toFixed(2)} payoff ratio. Estimated missed profit is early winners × (average loss − average win): ${earlyWinners.length} × ${inr(perWinnerGap)} = ${inr(result.rupeeImpact)}.`, `Average losing hold was ${duration(avgLoser)} versus ${duration(avgEarly)} for these winners. This is a payoff-size estimate, not a forecast from post-exit prices.`];
  return result;
};

export default detectEarlyProfitTaking;
