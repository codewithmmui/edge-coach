import { describe, expect, it } from "vitest";
import { parseTradebook } from "./parseTradebook";

const header = "symbol,isin,trade_date,exchange,segment,series,trade_type,auction,quantity,price,trade_id,order_id,order_execution_time";
const row = "ABC,INE123456789,2025-01-02,NSE,EQ,EQ,BUY,false,10,123.45,T1,O1,2025-01-02 09:15:00";

describe("parseTradebook", () => {
  it("parses valid Zerodha-shaped rows and interprets execution time as IST", () => {
    const result = parseTradebook(`${header}\n${row}`);
    expect(result.errors).toEqual([]);
    expect(result.fills).toHaveLength(1);
    expect(result.fills[0].executedAt.toISOString()).toBe("2025-01-02T03:45:00.000Z");
  });
  it("reports missing columns clearly", () => {
    expect(parseTradebook("symbol,quantity\nABC,10").errors[0]).toContain("Missing required columns");
  });
  it("reports row number and invalid field details", () => {
    const result = parseTradebook(`${header}\n${row}\nABC,INE123456789,2025-99-99,NSE,EQ,EQ,HOLD,false,0,NaN,T2,O2,not-time`);
    expect(result.errors[0]).toContain("Row 3:");
    expect(result.errors[0]).toContain("trade_type must be BUY or SELL");
    expect(result.errors[0]).toContain("quantity must be a positive number");
  });
  it("rejects impossible calendar dates", () => {
    const result = parseTradebook(`${header}\nABC,INE123456789,2025-02-31,NSE,EQ,EQ,BUY,false,10,123.45,T1,O1,09:15:00`);
    expect(result.errors[0]).toContain("trade_date must be YYYY-MM-DD or DD-MM-YYYY");
  });
  it("supports escaped quotes and commas in quoted fields", () => {
    const result = parseTradebook(`${header}\n"ABC, LTD",INE123456789,02-01-2025,NSE,EQ,EQ,BUY,false,10,123.45,T1,O1,09:15:00`);
    expect(result.fills[0].symbol).toBe("ABC, LTD");
    expect(result.errors).toEqual([]);
  });
});
