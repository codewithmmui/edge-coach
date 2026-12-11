import { parseTradebook } from "./parse/parseTradebook";
import { matchFifo } from "./trades/matchFifo";
import { detectPatterns } from "./patterns";
import type { PatternResult } from "./patterns";
import type { RoundTrip } from "./trades/types";

export interface AnalysisResult { trades: RoundTrip[]; patterns: PatternResult[]; summary: { fills: number; roundTrips: number; wins: number; losses: number; netPnl: number } }

export function analyzeTradebook(csv: string): AnalysisResult {
  const parsed = parseTradebook(csv);
  if (parsed.errors.length) throw new Error(parsed.errors.join("\n"));
  const trades = matchFifo(parsed.fills);
  return {
    trades,
    patterns: detectPatterns(trades),
    summary: {
      fills: parsed.fills.length,
      roundTrips: trades.length,
      wins: trades.filter((trade) => trade.pnl > 0).length,
      losses: trades.filter((trade) => trade.pnl < 0).length,
      netPnl: trades.reduce((sum, trade) => sum + trade.pnl, 0),
    },
  };
}
