import { describe, expect, it } from "vitest";
import detectRevengeTrading from "./revengeTrading";
import detectOvertradingDays from "./overtradingDays";
import detectTimeOfDayLosses from "./timeOfDayLosses";
import detectHoldingTimeAsymmetry from "./holdingTimeAsymmetry";
import detectEarlyProfitTaking from "./earlyProfitTaking";
import type { RoundTrip } from "../trades/types";

function trade(overrides: Partial<RoundTrip> = {}): RoundTrip {
  const entryAt = new Date("2025-01-02T04:00:00Z");
  const exitAt = new Date(entryAt.getTime() + 10 * 60_000);
  return { symbol: "ABC", quantity: 10, entryAt, exitAt, entryPrice: 100, exitPrice: 101, pnl: 10, holdingMs: 10 * 60_000, entryTradeId: "B", exitTradeId: "S", entrySourceRow: 2, exitSourceRow: 3, ...overrides };
}

describe("pattern detectors", () => {
  it("finds a larger re-entry within 15 minutes after a loss", () => {
    const first = trade({ pnl: -20, exitAt: new Date("2025-01-02T04:10:00Z") });
    const second = trade({ quantity: 20, pnl: -30, entryAt: new Date("2025-01-02T04:20:00Z"), exitAt: new Date("2025-01-02T04:30:00Z") });
    expect(detectRevengeTrading([first, second])).toMatchObject({ occurrences: 1, rupeeImpact: 30 });
  });
  it("finds a day with more than eight completed trades", () => {
    const result = detectOvertradingDays(Array.from({ length: 9 }, (_, i) => trade({ symbol: `S${i}`, pnl: -10 })));
    expect(result).toMatchObject({ occurrences: 1, rupeeImpact: 90 });
  });
  it("finds repeated losses in the midday window", () => {
    const midday = new Date("2025-01-02T07:00:00Z");
    const result = detectTimeOfDayLosses([trade({ pnl: -20, exitAt: midday }), trade({ pnl: -5, exitAt: new Date(midday.getTime() + 20 * 60_000) })]);
    expect(result).toMatchObject({ occurrences: 1, rupeeImpact: 25 });
  });
  it("finds losers held at least 1.5 times longer than winners", () => {
    const winner = trade({ holdingMs: 60 * 60_000 });
    const loser = trade({ pnl: -40, holdingMs: 2 * 60 * 60_000 });
    expect(detectHoldingTimeAsymmetry([winner, loser])).toMatchObject({ occurrences: 1, rupeeImpact: 40 });
  });
  it("finds short winners relative to losing holds without inventing foregone P&L", () => {
    const winners = [trade({ holdingMs: 10 * 60_000 }), trade({ holdingMs: 20 * 60_000 })];
    const loser = trade({ pnl: -30, holdingMs: 3 * 60 * 60_000 });
    expect(detectEarlyProfitTaking([...winners, loser])).toMatchObject({ occurrences: 2, rupeeImpact: 0 });
  });
});
