import type { PatternDetector } from "./types";
import { empty, inr, istTime } from "./types";

const MAX_GAP_MS = 15 * 60_000;

const detectRevengeTrading: PatternDetector = (trades) => {
  const result = empty("revenge-trading", "Re-entry after a loss with larger size");
  const evidence: string[] = [];
  let impact = 0;
  const sorted = [...trades].sort((a, b) => a.entryAt.getTime() - b.entryAt.getTime());
  for (const current of sorted) {
    const prior = sorted
      .filter((trade) => trade !== current && trade.symbol === current.symbol && trade.exitAt.getTime() <= current.entryAt.getTime())
      .sort((a, b) => b.exitAt.getTime() - a.exitAt.getTime())[0];
    if (!prior) continue;
    const gap = current.entryAt.getTime() - prior.exitAt.getTime();
    if (prior.pnl < 0 && gap >= 0 && gap <= MAX_GAP_MS && current.quantity > prior.quantity) {
      result.occurrences += 1;
      if (current.pnl < 0) impact += Math.abs(current.pnl);
      evidence.push(`${current.symbol}: re-entered at ${istTime(current.entryAt)} ${Math.round(gap / 60_000)} min after a ${inr(prior.pnl)} loss; size rose from ${prior.quantity} to ${current.quantity}. Follow-up P&L: ${inr(current.pnl)}.`);
    }
  }
  result.rupeeImpact = impact;
  result.evidence = evidence;
  return result;
};

export default detectRevengeTrading;
