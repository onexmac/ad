import type { Item } from "@/data/updatr/types";
import { isCredit } from "./prose";

/** A line that only says what the source left out ("No exact date is given"): the writer is told not to write them now. */
const LACK = /\b(the (source|post|text|article|announcement)|source text|full post)\b[^.]*\b(no |not |doesn.t|does not|isn.t|unclear|unspecified|check)|\b(no|not) (exact|further|specific)\b[^.]*\b(given|stated|provided|detailed)/i;

/**
 * The standfirst a page with room shows under a title (Marcos, 11 Dec, of
 * eva02's quiet pages: "we may need to have better summaries (since we are
 * going to have more room for them)"): the writer's summary
 * (scripts/updatr/s2/write.mjs for news, s2/about.mjs for magazine pieces);
 * for an entry written before it, its first paragraph without such lines,
 * when that says more than the dek; else the dek.
 */
export function summaryOf(item: Item): string {
  if (item.summary) return item.summary;
  const first = item.body.find((p) => !isCredit(p)) ?? "";
  const lead = first
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !LACK.test(s))
    .join(" ")
    .trim();
  return lead.length > item.dek.length + 24 ? lead : item.dek;
}
