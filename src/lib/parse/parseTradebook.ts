import { TRADEBOOK_COLUMNS, type Fill, type ParseResult } from "./types";

function decodeCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);
  return rows;
}

function parseDate(value: string): string | null {
  const input = value.trim();
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (match) return validDate(Number(match[1]), Number(match[2]), Number(match[3])) ? `${match[1]}-${match[2]}-${match[3]}` : null;
  match = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(input);
  if (!match) return null;
  if (!validDate(Number(match[3]), Number(match[2]), Number(match[1]))) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function validDate(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function parseExecution(date: string, value: string): Date | null {
  const input = value.trim();
  const timeOnly = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(input);
  const timestamp = timeOnly ? `${date}T${timeOnly[1].padStart(2, "0")}:${timeOnly[2]}:${timeOnly[3] ?? "00"}+05:30` : input;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);
  const parsed = new Date(hasZone ? timestamp : `${timestamp.replace(" ", "T")}+05:30`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function numeric(value: string): number | null {
  if (!/^\d+(?:\.\d+)?$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseTradebook(csv: string): ParseResult {
  let rows: string[][];
  try { rows = decodeCsv(csv.replace(/^\uFEFF/, "")); }
  catch (error) { return { fills: [], errors: [(error as Error).message] }; }
  if (rows.length === 0) return { fills: [], errors: ["CSV is empty."] };

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  const missing = TRADEBOOK_COLUMNS.filter((column) => !headers.includes(column));
  if (missing.length) return { fills: [], errors: [`Missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}.`] };
  const index = new Map(headers.map((header, position) => [header, position]));
  const fills: Fill[] = [];
  const errors: string[] = [];

  rows.slice(1).forEach((cells, rowIndex) => {
    const line = rowIndex + 2;
    if (cells.length !== headers.length) {
      errors.push(`Row ${line}: expected ${headers.length} columns, found ${cells.length}.`);
      return;
    }
    const get = (key: typeof TRADEBOOK_COLUMNS[number]) => cells[index.get(key)!].trim();
    const problems: string[] = [];
    const symbol = get("symbol").toUpperCase();
    const side = get("trade_type").toUpperCase();
    const date = parseDate(get("trade_date"));
    const quantity = numeric(get("quantity"));
    const price = numeric(get("price"));
    const executedAt = date ? parseExecution(date, get("order_execution_time")) : null;
    const auction = get("auction").toLowerCase();
    if (!symbol) problems.push("symbol is required");
    if (!get("isin")) problems.push("isin is required");
    if (!date) problems.push("trade_date must be YYYY-MM-DD or DD-MM-YYYY");
    if (!(["BUY", "SELL"] as string[]).includes(side)) problems.push("trade_type must be BUY or SELL");
    if (quantity === null || quantity <= 0) problems.push("quantity must be a positive number");
    if (price === null || price <= 0) problems.push("price must be a positive number");
    if (auction && !["true", "false", "1", "0", "yes", "no"].includes(auction)) problems.push("auction must be true or false");
    if (!get("trade_id")) problems.push("trade_id is required");
    if (!get("order_id")) problems.push("order_id is required");
    if (!executedAt) problems.push("order_execution_time is not a valid time");
    if (problems.length) { errors.push(`Row ${line}: ${problems.join("; ")}.`); return; }
    fills.push({
      symbol, isin: get("isin"), tradeDate: date!, exchange: get("exchange"), segment: get("segment"),
      series: get("series"), side: side as Fill["side"], auction: ["true", "1", "yes"].includes(auction),
      quantity: quantity!, price: price!, tradeId: get("trade_id"), orderId: get("order_id"),
      executedAt: executedAt!, sourceRow: line,
    });
  });
  if (fills.length === 0 && errors.length === 0) errors.push("CSV has a header but no trade rows.");
  return { fills, errors };
}
