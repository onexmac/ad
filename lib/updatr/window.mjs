/**
 * A release window, as a story states it (Marcos, 11 Dec: "Watching can be
 * many pages (all needed to show all the currently watches with etas"): an
 * entry the reader follows that carries no day of its own often says when
 * all the same, "heads to Xbox in Spring 2027", "a February release", "for
 * PS5 in 2027". That is its ETA, read here by rule, with no query: the app
 * shows it the moment the entry is marked (lib/updatr/watchCards.ts), and the
 * edition run asks the model only for what the rule can't read, then for a
 * day where the rule found only a window (scripts/updatr/s2/dates.mjs,
 * dateWatched). A window already past is none.
 *
 * Shared, plain JS with no Node, as tells.mjs and layout.mjs are.
 */

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const SEASONS = { spring: [3, 5], summer: [6, 8], fall: [9, 11], autumn: [9, 11], winter: [1, 3], holiday: [11, 12], holidays: [11, 12] };
const PARTS = { early: [0, 1 / 3], mid: [1 / 3, 2 / 3], late: [2 / 3, 1] };

const UNIT =
  "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|spring|summer|fall|autumn|winter|holidays?|q[1-4]|h[12])";
const CORE = `(?:(early|mid|late)[-\\s]+)?${UNIT}(?:,?\\s+(?:of\\s+)?(20\\d\\d))?`;
/** Not a name that starts with one ("The Fall of Sil Myrrha", "Summer Game Fest"). */
const NOT_NAME = "(?!\\s+(?:of|game|games|fest|showcase|sale|sales|event|update|season|pass|edition|collection|drop|break)\\b)";
/** "in Spring 2027", "for January", "this fall", "until late March", "arrives late January". */
const AFTER_WORD = new RegExp(`\\b(?:in|for|by|until|due|from|this|coming|before|around|arriv(?:es|ing)|launch(?:es|ing)?|lands?|releas(?:es|ing)|hits?|drops?|starts?|begins?|premieres?|debuts?|returns?)\\s+(?:the\\s+)?${CORE}\\b${NOT_NAME}`, "i");
/** "a February release", "Spring 2027 launch". */
const BEFORE_WORD = new RegExp(`\\b${CORE}\\s+(?:release|launch|premiere|debut|arrival|beta|start|window|date)\\b`, "i");
/** "in 2027", "for early 2027". */
const YEAR = /\b(?:in|for|by|until|due|from|around)\s+(?:(early|mid|late)[-\s]+)?(20\d\d)\b/i;
const NEXT_YEAR = /\bnext year\b/i;
const THIS_YEAR = /\b(?:later\s+)?this year\b/i;

const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** A unit's months (1–12, first and last) and its name as shown. */
function unitOf(word) {
  const w = word.toLowerCase();
  const m = MONTHS.findIndex((x) => x.startsWith(w.slice(0, 3)) && x.startsWith(w));
  if (m >= 0) return { from: m + 1, to: m + 1, name: cap(MONTHS[m]) };
  if (SEASONS[w]) return { from: SEASONS[w][0], to: SEASONS[w][1], name: w.startsWith("holiday") ? "Holidays" : cap(w) };
  if (/^q[1-4]$/.test(w)) {
    const q = Number(w[1]);
    return { from: q * 3 - 2, to: q * 3, name: `Q${q}` };
  }
  if (/^h[12]$/.test(w)) return w[1] === "1" ? { from: 1, to: 6, name: "H1" } : { from: 7, to: 12, name: "H2" };
  return null;
}

/**
 * A window's days: `part` early, mid or late, `unit` its months, `year` as
 * stated, else the first year from `ref` (YYYY-MM-DD) whose window hasn't
 * ended by it. Its first and last day, and a day to sort it by.
 */
function span(part, unit, year, ref) {
  const [ry, rm] = ref.split("-").map(Number);
  const y = year ?? (unit.to < rm ? ry + 1 : ry);
  // Months as a run of days, then the part's share of it.
  const first = Date.UTC(y, unit.from - 1, 1);
  const end = Date.UTC(y, unit.to - 1, lastDay(y, unit.to));
  const [a, b] = PARTS[part] ?? [0, 1];
  const len = end - first;
  const day = (t) => new Date(t).toISOString().slice(0, 10);
  const from = day(first + len * a);
  const to = day(first + len * b);
  return { from, to, day: day(first + len * ((a + b) / 2)), year: y };
}

/** A window from its parts: its label ("Late January 2027", "Spring 2027", "2027") and its days. */
function windowFrom(part, word, year, ref) {
  if (!word) {
    const y = Number(year);
    const s = span(part, { from: 1, to: 12 }, y, ref);
    return { window: `${part ? `${cap(part)} ` : ""}${y}`, ...s };
  }
  const unit = unitOf(word);
  if (!unit) return null;
  const s = span(part, unit, year ? Number(year) : null, ref);
  return { window: `${part ? `${cap(part)} ` : ""}${unit.name} ${s.year}`, ...s };
}

/**
 * The window a text states, still ahead on `today` (YYYY-MM-DD): read
 * against `ref`, the story's own day, for a window without a year. Its label
 * (`window`), first and last day, and the day to sort it by; else null.
 */
export function windowIn(text, ref, today = ref) {
  const t = String(text ?? "").replace(/\s+/g, " ");
  const base = (ref ?? today).slice(0, 10);
  let w = null;
  const m = t.match(AFTER_WORD) ?? t.match(BEFORE_WORD);
  if (m) w = windowFrom(m[1]?.toLowerCase(), m[2], m[3], base);
  if (!w) {
    const y = t.match(YEAR);
    if (y) w = windowFrom(y[1]?.toLowerCase(), null, y[2], base);
  }
  if (!w && NEXT_YEAR.test(t)) w = windowFrom(null, null, Number(base.slice(0, 4)) + 1, base);
  if (!w && THIS_YEAR.test(t)) w = windowFrom(null, null, Number(base.slice(0, 4)), base);
  if (!w || w.to < today.slice(0, 10)) return null;
  // A year alone with less than a month of it left is a look back ("the art they saw in 2026"), not an ETA.
  if (/^(?:\w+ )?20\d\d$/.test(w.window) && Date.parse(w.to) - Date.parse(today.slice(0, 10)) < 31 * 86400000) return null;
  return w;
}

/**
 * A window as it is stored ("Late January", "Spring 2027", "Q1 2027",
 * "2027") as its days, read against `ref` (YYYY-MM-DD) when it names no
 * year: the day to sort it by, and its last. Null when it names no month,
 * season, quarter, half or year.
 */
export function windowDays(window, ref) {
  const t = String(window ?? "").trim();
  const m = t.match(new RegExp(`^${CORE}$`, "i"));
  if (m) return windowFrom(m[1]?.toLowerCase(), m[2], m[3], ref);
  const y = t.match(/^(?:(early|mid|late)[-\s]+)?(20\d\d)$/i);
  if (y) return windowFrom(y[1]?.toLowerCase(), null, y[2], ref);
  // A looser one ("Late Jan–Feb"): its first window.
  const any = t.match(new RegExp(`\\b${CORE}\\b`, "i"));
  return any ? windowFrom(any[1]?.toLowerCase(), any[2], any[3], ref) : null;
}

/** A window's sortable day (YYYY-MM-DD), or null: for ordering, never shown. */
export const windowDay = (window, ref) => windowDays(window, ref)?.day ?? null;
