export interface RoundTrip {
  symbol: string;
  quantity: number;
  entryAt: Date;
  exitAt: Date;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  holdingMs: number;
  entryTradeId: string;
  exitTradeId: string;
  entrySourceRow: number;
  exitSourceRow: number;
}
