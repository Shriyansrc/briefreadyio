import type { FinSec } from "./analysis";

// The person using the brief can add their own section at the bottom of the
// final brief. It behaves like a generated one: it is edited in place, it is
// saved with the rest of the session, and it is exported to the .txt.
export const CUSTOM_SECTION_TITLE = "Custom section";

export function addCustomSection(list: FinSec[]): FinSec[] {
  return [...list, { area: CUSTOM_SECTION_TITLE, text: "", custom: true }];
}

export function removeSection(list: FinSec[], index: number): FinSec[] {
  return list.filter((_, i) => i !== index);
}

export function updateSection(list: FinSec[], index: number, patch: Partial<FinSec>): FinSec[] {
  return list.map((x, i) => (i === index ? { ...x, ...patch } : x));
}

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * A written date, not a locale one: "13 December 2026". A brief that says
 * 12/13/2026 reads as 12 March to half the world, and the client is the reader.
 */
export function formatDate(d: Date): string {
  return d.getDate() + " " + MONTHS_LONG[d.getMonth()] + " " + d.getFullYear();
}

// The downloaded .txt has to match what is on screen, so it is built from the
// same sections the page renders, in the same order.
export function briefToText(
  title: string,
  list: FinSec[] | null,
  date: Date = new Date(),
  approvedOn: Date | null = null,
): string {
  const stamp = approvedOn ? "Approved by the client on " + formatDate(approvedOn) + "\n" : "";
  const head = "PROJECT BRIEF - " + title + "\n" + formatDate(date) + "\n" + stamp + "\n";
  const body = (list ?? []).map((b) => b.area.toUpperCase() + "\n" + (b.text.trim() || "To be confirmed")).join("\n\n");
  return head + body;
}
