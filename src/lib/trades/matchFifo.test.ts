import { describe, expect, it } from "vitest";
import { matchFifo } from "./matchFifo";
import type { Fill } from "../parse/types";

function fill(side: Fill["side"], quantity: number, price: number, minute: number, row: number): Fill {
  return { symbol: "ABC", isin: "INE123456789", tradeDate: "2025-01-02", exchange: "NSE", segment: "EQ", series: "EQ", side, auction: false, quantity, price, tradeId: `T${row}`, orderId: `O${row}`, executedAt: new Date(Date.UTC(2025, 0, 2, 4, minute)), sourceRow: row };
}

describe("matchFifo", () => {
  it("FIFO matches partial exits and computes INR P&L and holding time", () => {
    const trades = matchFifo([fill("BUY", 10, 100, 0, 2), fill("BUY", 5, 110, 10, 3), fill("SELL", 12, 120, 60, 4), fill("SELL", 3, 105, 90, 5)]);
    expect(trades.map((trade) => [trade.quantity, trade.entryPrice, trade.pnl])).toEqual([[10, 100, 200], [2, 110, 20], [3, 110, -15]]);
    expect(trades[0].holdingMs).toBe(60 * 60_000);
  });
  it("rejects sells without enough earlier buys", () => {
    expect(() => matchFifo([fill("SELL", 1, 100, 10, 8)])).toThrow("SELL quantity exceeds prior BUY quantity");
  });
  it("rejects positions still open at the end", () => {
    expect(() => matchFifo([fill("BUY", 2, 100, 10, 2)])).toThrow("Unclosed BUY position");
  });
});
