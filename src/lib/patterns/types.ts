import type { RoundTrip } from "../trades/types";

export interface PatternResult {
  id: string;
  title: string;
  occurrences: number;
  rupeeImpact: number;
  evidence: string[];
}

export type PatternDetector = (trades: RoundTrip[]) => PatternResult;

export const inr = (amount: number): string => `${amount < 0 ? "-" : ""}₹${Math.round(Math.abs(amount)).toLocaleString("en-IN")}`;
export const duration = (milliseconds: number): string => {
  const minutes = Math.round(milliseconds / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = milliseconds / 3_600_000;
  return `${Number(hours.toFixed(1))} h`;
};
export const istDate = (date: Date): string => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);
export const istTime = (date: Date): string => new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
}).format(date);
export const empty = (id: string, title: string): PatternResult => ({ id, title, occurrences: 0, rupeeImpact: 0, evidence: [] });
