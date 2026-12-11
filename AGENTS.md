# Edge Coach – agent instructions

## Product
Edge Coach analyses a trader's Zerodha tradebook CSV and reports costly behavioural habits in plain English. It coaches behaviour only: never give buy/sell recommendations, stock picks or price predictions.

## Stack
- Next.js (App Router) + TypeScript (strict), Tailwind CSS
- Recharts for charts
- No database: process uploads in memory; never store user files
- Vitest for unit tests
- Optional OpenAI API (env OPENAI_API_KEY); if missing, fall back to a deterministic template-based report

## Structure
- src/lib/parse/ CSV parsing + validation (Zerodha tradebook columns)
- src/lib/trades/ FIFO matching of buy/sell fills into round-trip trades
- src/lib/patterns/ one file per pattern detector
- src/lib/coach/ report generation
- src/app/ App Router pages (phase 1 does not add UI)
- samples/ synthetic sample data

## Rules
- All money in INR, formatted en-IN (₹1,23,456).
- Times in IST.
- Every pattern detector must have unit tests with small fixture data.
- Keep functions pure in src/lib; UI components only render.
- Run `npm test` and `npm run lint` before declaring a task done.
