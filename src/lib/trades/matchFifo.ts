import type { Fill } from "../parse/types";
import type { RoundTrip } from "./types";

interface Lot { fill: Fill; remaining: number }

export function matchFifo(fills: Fill[]): RoundTrip[] {
  const sorted = [...fills].sort((a, b) => a.executedAt.getTime() - b.executedAt.getTime() || a.sourceRow - b.sourceRow);
  const lots = new Map<string, Lot[]>();
  const trades: RoundTrip[] = [];
  for (const fill of sorted) {
    const queue = lots.get(fill.symbol) ?? [];
    if (fill.side === "BUY") {
      queue.push({ fill, remaining: fill.quantity });
      lots.set(fill.symbol, queue);
      continue;
    }
    let toMatch = fill.quantity;
    while (toMatch > 0 && queue.length) {
      const lot = queue[0];
      const quantity = Math.min(toMatch, lot.remaining);
      const holdingMs = fill.executedAt.getTime() - lot.fill.executedAt.getTime();
      trades.push({
        symbol: fill.symbol, quantity, entryAt: lot.fill.executedAt, exitAt: fill.executedAt,
        entryPrice: lot.fill.price, exitPrice: fill.price, pnl: (fill.price - lot.fill.price) * quantity,
        holdingMs, entryTradeId: lot.fill.tradeId, exitTradeId: fill.tradeId,
        entrySourceRow: lot.fill.sourceRow, exitSourceRow: fill.sourceRow,
      });
      lot.remaining -= quantity;
      toMatch -= quantity;
      if (lot.remaining === 0) queue.shift();
    }
    if (toMatch > 0) throw new Error(`Row ${fill.sourceRow}: SELL quantity exceeds prior BUY quantity for ${fill.symbol} by ${toMatch}.`);
    lots.set(fill.symbol, queue);
  }
  const open = [...lots.entries()].flatMap(([symbol, queue]) => queue.filter((lot) => lot.remaining > 0).map((lot) => `${symbol} ${lot.remaining}`));
  if (open.length) throw new Error(`Unclosed BUY position${open.length > 1 ? "s" : ""}: ${open.join(", ")}.`);
  return trades;
}
