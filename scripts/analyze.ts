import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { analyzeTradebook } from "../src/lib/analyze";
import { inr } from "../src/lib/patterns/types";

const path = process.argv[2];
async function main(): Promise<void> {
  if (!path) {
    console.error("Usage: npm run analyze -- <tradebook.csv>");
    process.exitCode = 1;
    return;
  }
  try {
    const csv = await readFile(resolve(path), "utf8");
    const analysis = analyzeTradebook(csv);
    const { summary } = analysis;
    const rows = [
      ["Fills", String(summary.fills)],
      ["Round trips", String(summary.roundTrips)],
      ["Winners", String(summary.wins)],
      ["Losers", String(summary.losses)],
      ["Net realized P&L", inr(summary.netPnl)],
    ];
    const width = Math.max(...rows.map(([label]) => label.length));
    console.log("TRADEBOOK SUMMARY");
    for (const [label, value] of rows) console.log(`${label.padEnd(width)}  ${value}`);
    const topThree = analysis.patterns.filter((pattern) => pattern.rupeeImpact > 0).slice(0, 3);
    console.log("\nTOP 3 COSTLY HABITS");
    if (!topThree.length) console.log("  No measurable impact estimates found.");
    else topThree.forEach((pattern, index) => console.log(`  ${index + 1}. ${pattern.title} — ${inr(pattern.rupeeImpact)}`));
    console.log("  Estimates can overlap between habits; they are not additive.");
    console.log("\nDETECTED PATTERNS");
    for (const pattern of analysis.patterns) {
      console.log(`\n${pattern.title} — ${pattern.occurrences} occurrence${pattern.occurrences === 1 ? "" : "s"} — ${inr(pattern.rupeeImpact)} impact`);
      if (!pattern.evidence.length) console.log("  No evidence found.");
      else for (const evidence of pattern.evidence) console.log(`  • ${evidence}`);
    }
  } catch (error) {
    console.error(`Analysis failed: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}

void main();
