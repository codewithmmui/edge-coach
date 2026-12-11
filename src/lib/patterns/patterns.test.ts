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
  it("estimates only proportional loser losses after the median hold", () => {
    const winner = trade({ holdingMs: 60 * 60_000 });
    const losers = [trade({ pnl: -10, holdingMs: 60 * 60_000 }), trade({ pnl: -20, holdingMs: 2 * 60 * 60_000 }), trade({ pnl: -40, holdingMs: 4 * 60 * 60_000 })];
    const result = detectHoldingTimeAsymmetry([winner, ...losers]);
    expect(result).toMatchObject({ occurrences: 3, rupeeImpact: 20 });
    expect(result.evidence.join(" ")).toContain("Median losing hold: 2 h");
    expect(result.evidence.join(" ")).toContain("proportional estimate");
  });
  it("returns no loser-holding impact when there are no losing trades", () => {
    const result = detectHoldingTimeAsymmetry([trade({ pnl: 10 }), trade({ pnl: 20 })]);
    expect(result).toMatchObject({ occurrences: 0, rupeeImpact: 0, evidence: [] });
  });
  it("estimates early-profit impact from the average win-to-loss payoff gap", () => {
    const winners = [trade({ pnl: 10, holdingMs: 10 * 60_000 }), trade({ pnl: 20, holdingMs: 20 * 60_000 })];
    const loser = trade({ pnl: -30, holdingMs: 3 * 60 * 60_000 });
    const result = detectEarlyProfitTaking([...winners, loser]);
    expect(result).toMatchObject({ occurrences: 2, rupeeImpact: 30 });
    expect(result.evidence.join(" ")).toContain("payoff ratio");
    expect(result.evidence.join(" ")).toContain("0.50 payoff ratio");
    expect(result.evidence.join(" ")).toContain("2 × ₹15 = ₹30");
  });
});
