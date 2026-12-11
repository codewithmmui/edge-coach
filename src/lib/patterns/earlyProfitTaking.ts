import type { PatternDetector } from "./types";
import { duration, empty, inr } from "./types";

const EARLY_HOLD_MS = 30 * 60_000;

const detectEarlyProfitTaking: PatternDetector = (trades) => {
  const result = empty("early-profit-taking", "Profitable trades are closed quickly");
  const earlyWinners = trades.filter((trade) => trade.pnl > 0 && trade.holdingMs <= EARLY_HOLD_MS);
  const losers = trades.filter((trade) => trade.pnl < 0);
  const avgEarly = earlyWinners.length ? earlyWinners.reduce((sum, trade) => sum + trade.holdingMs, 0) / earlyWinners.length : 0;
  const avgLoser = losers.length ? losers.reduce((sum, trade) => sum + trade.holdingMs, 0) / losers.length : 0;
  if (earlyWinners.length < 2 || (losers.length > 0 && avgLoser <= avgEarly)) return result;
  result.occurrences = earlyWinners.length;
  // A tradebook contains no prices after an exit, so foregone profit cannot be measured.
  result.rupeeImpact = 0;
  result.evidence = [`${earlyWinners.length} winners were closed within 30 minutes; their realized profit was ${inr(earlyWinners.reduce((sum, trade) => sum + trade.pnl, 0))}.`, ...(losers.length ? [`Average losing hold was ${duration(avgLoser)} versus ${duration(avgEarly)} for these winners.`] : []), "Foregone profit is not estimated because the tradebook has no post-exit prices."];
  return result;
};

export default detectEarlyProfitTaking;
