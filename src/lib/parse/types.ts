export type TradeSide = "BUY" | "SELL";

export interface Fill {
  symbol: string;
  isin: string;
  tradeDate: string;
  exchange: string;
  segment: string;
  series: string;
  side: TradeSide;
  auction: boolean;
  quantity: number;
  price: number;
  tradeId: string;
  orderId: string;
  executedAt: Date;
  sourceRow: number;
}

export interface ParseResult {
  fills: Fill[];
  errors: string[];
}

export const TRADEBOOK_COLUMNS = [
  "symbol", "isin", "trade_date", "exchange", "segment", "series", "trade_type",
  "auction", "quantity", "price", "trade_id", "order_id", "order_execution_time",
] as const;
