// Cal35's calculation engine: the canvas model, the evaluator and the cascade.
//
// The canvas holds lines placed anywhere (x, y). A line is an expression of tokens and always shows its result:
// `1 + 2 × 3 = 7`, with operator precedence (× and ÷ before + and −, as Tydlig and every textbook do).
// A token is a number typed by hand, a link to another line's result, or a capture: a number that came from the
// company's system with its metadata (lib/cal35/system.ts). Edit any number and every result that depends on it
// recalculates, down the links, in order (`cascade`), so the app can flap the digits in as the change travels.

export type Op = "+" | "−" | "×" | "÷" | "^";
/** A function that takes the value right after it: √ and 1/x (Calcbot's second page). */
export type Fn = "√" | "1/";
/** A number's currency: colones or dollars. A line in both reads in colones; a plain number is a quantity. */
export type Cur = "CRC" | "USD";

/** Colones per dollar. Demo: in the app it comes from the system, as BCCR publishes it. */
export const TC = 505.2;

export type Tok =
  | { k: "num"; id: string; v: number; cur?: Cur; sym?: "π" }
  | { k: "ref"; id: string; to: string } // live: another line's result, or one number (a num or cap token) on any line
  | { k: "cap"; id: string; cap: string } // a capture from the system (Capture in the doc's caps)
  | { k: "op"; id: string; op: Op }
  | { k: "par"; id: string; p: "(" | ")" }
  | { k: "fn"; id: string; fn: Fn }
  | { k: "pct"; id: string }; // after a value: a percent (of what it is added to, as a till does)

/** `as`: the currency the line reads in, when it was turned with ⇄ (otherwise its numbers decide). */
export type Line = { id: string; x: number; y: number; toks: Tok[]; label?: string; as?: Cur };

/** Does a line ending in this token wait for a value (nothing yet, an operator, an open paren, a function)? */
export const wantsValue = (t?: Tok) => !t || t.k === "op" || t.k === "fn" || (t.k === "par" && t.p === "(");

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 9);

const PREC: Record<Op, number> = { "+": 1, "−": 1, "×": 2, "÷": 2, "^": 3 };
type Unary = Fn | "neg";

/** A line's value, or NaN when it doesn't read yet (a trailing operator, an open paren, nothing at all). */
export function evaluate(toks: Tok[], valueOf: (t: Tok) => number): number {
  // shunting-yard; a unary minus and the functions wait on the stack for the value after them (a number or a group)
  const out: number[] = [];
  const ops: (Op | "(" | Unary)[] = [];
  let expectValue = true;
  const isUnary = (o: Op | "(" | Unary | undefined): o is Unary => o === "neg" || o === "√" || o === "1/";
  const unwind = () => {
    while (isUnary(ops[ops.length - 1])) {
      const u = ops.pop() as Unary;
      const v = out.pop()!;
      out.push(u === "neg" ? -v : u === "√" ? Math.sqrt(v) : 1 / v);
    }
  };
  const apply = () => {
    const op = ops.pop() as Op;
    const b = out.pop();
    const a = out.pop();
    if (a === undefined || b === undefined) return false;
    out.push(op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : op === "÷" ? a / b : Math.pow(a, b));
    return true;
  };
  for (const t of toks) {
    if (t.k === "op") {
      if (expectValue) {
        if (t.op === "−") { ops.push("neg"); continue; }
        return NaN;
      }
      const top = () => ops[ops.length - 1];
      while (ops.length && top() !== "(" && !isUnary(top()) && (PREC[top() as Op] > PREC[t.op] || (PREC[top() as Op] === PREC[t.op] && t.op !== "^"))) if (!apply()) return NaN;
      ops.push(t.op);
      expectValue = true;
    } else if (t.k === "fn") {
      if (!expectValue) return NaN;
      ops.push(t.fn);
    } else if (t.k === "pct") {
      if (expectValue || !out.length) return NaN;
      const v = out.pop()!;
      const top = ops[ops.length - 1];
      // 50 + 10 % is 55, as on a till; anywhere else a percent is a hundredth
      out.push((top === "+" || top === "−") && out.length ? (out[out.length - 1] * v) / 100 : v / 100);
    } else if (t.k === "par") {
      if (t.p === "(") { if (!expectValue) return NaN; ops.push("("); }
      else {
        if (expectValue) return NaN;
        while (ops.length && ops[ops.length - 1] !== "(") { if (isUnary(ops[ops.length - 1])) return NaN; if (!apply()) return NaN; }
        if (!ops.length) return NaN;
        ops.pop();
        unwind();
      }
    } else {
      if (!expectValue) return NaN;
      out.push(valueOf(t));
      unwind();
      expectValue = false;
    }
  }
  if (expectValue && toks.length) return NaN;
  while (ops.length) { const o = ops[ops.length - 1]; if (o === "(" || isUnary(o)) return NaN; if (!apply()) return NaN; }
  return out.length === 1 ? out[0] : NaN;
}

/** The currency of every line and every number in it: a capture is colones, a typed number what it was tagged,
 *  a link its source's; a line the one it was turned to, else colones if any of its numbers is, else dollars if any is. */
export function currencies(lines: Line[]): Map<string, Cur | undefined> {
  const byId = new Map(lines.map((l) => [l.id, l]));
  const cur = new Map<string, Cur | undefined>();
  for (const l of lines) for (const t of l.toks) if (t.k === "num") cur.set(t.id, t.cur); else if (t.k === "cap") cur.set(t.id, "CRC");
  const busy = new Set<string>();
  const of = (id: string): Cur | undefined => {
    if (cur.has(id)) return cur.get(id);
    const l = byId.get(id);
    if (!l || busy.has(id)) return undefined;
    busy.add(id);
    const mine = l.toks.map((t) => (t.k === "ref" ? of(t.to) : t.k === "num" || t.k === "cap" ? cur.get(t.id) : undefined));
    busy.delete(id);
    const c = l.as ?? (mine.includes("CRC") ? "CRC" : mine.includes("USD") ? "USD" : undefined);
    cur.set(id, c);
    return c;
  };
  lines.forEach((l) => of(l.id));
  return cur;
}

/** A value in one currency, read in another (a quantity, or the same currency, stays as it is). */
export const convert = (v: number, from: Cur | undefined, to: Cur | undefined) =>
  !from || !to || from === to ? v : from === "USD" ? v * TC : v / TC;

/** Every line's result, each computed once, in dependency order, in the line's currency; a loop reads as NaN. */
export function results(lines: Line[], capValue: (cap: string) => number): Map<string, number> {
  const byId = new Map(lines.map((l) => [l.id, l]));
  const cur = currencies(lines);
  const res = new Map<string, number>();
  // a number can be linked on its own (Tydlig's arrow): its value sits in the map under its token's id
  for (const l of lines) for (const t of l.toks) if (t.k === "num") res.set(t.id, t.v); else if (t.k === "cap") res.set(t.id, capValue(t.cap));
  const busy = new Set<string>();
  const of = (id: string): number => {
    if (res.has(id)) return res.get(id)!;
    const l = byId.get(id);
    if (!l || busy.has(id)) return NaN;
    busy.add(id);
    const to = cur.get(l.id);
    const v = evaluate(l.toks, (t) =>
      t.k === "num" ? convert(t.v, t.cur, to) : t.k === "ref" ? convert(of(t.to), cur.get(t.to), to) : t.k === "cap" ? convert(capValue(t.cap), "CRC", to) : NaN,
    );
    busy.delete(id);
    res.set(id, v);
    return v;
  };
  lines.forEach((l) => of(l.id));
  return res;
}

/** How far each line sits down the links from a changed one (0: changed itself), for the flap's stagger. */
export function depths(lines: Line[], changedLines: Set<string>, changedCaps: Set<string> = new Set()): Map<string, number> {
  const d = new Map<string, number>();
  const owner = new Map<string, string>(); // a linked number moves with the line it sits on
  for (const l of lines) for (const t of l.toks) owner.set(t.id, l.id);
  for (const l of lines) if (changedLines.has(l.id) || l.toks.some((t) => t.k === "cap" && changedCaps.has(t.cap))) d.set(l.id, 0);
  let grew = true;
  while (grew) {
    grew = false;
    for (const l of lines) {
      for (const t of l.toks) {
        const src = t.k === "ref" ? (d.has(t.to) ? t.to : owner.get(t.to)) : undefined;
        if (src && d.has(src)) {
          const n = d.get(src)! + 1;
          if (!d.has(l.id) || d.get(l.id)! < n) { if (n < 64) { d.set(l.id, n); grew = true; } }
        }
      }
    }
  }
  return d;
}

/** The lines a line reads from, directly. */
export const inputsOf = (l: Line) => l.toks.filter((t): t is Extract<Tok, { k: "ref" }> => t.k === "ref").map((t) => t.to);

// ----- numbers: a space between thousands, a point for decimals (Marcos, 18 Dec: "use points for decimals not commas") -----

export function fmt(v: number, money = false): string {
  if (!Number.isFinite(v)) return "—";
  const neg = v < 0;
  let a = Math.abs(v);
  if (a !== 0 && (a >= 1e15 || a < 1e-6)) return (neg ? "−" : "") + a.toExponential(4).replace("e+", "e").replace("e-", "e−");
  const dec = money ? (a >= 1000 ? 0 : 2) : Math.min(6, Math.max(0, 9 - Math.floor(Math.log10(a || 1))));
  a = Number(a.toFixed(dec));
  let [int, frac = ""] = a.toFixed(dec).split(".");
  frac = frac.replace(/0+$/, "");
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (neg ? "−" : "") + (money ? "₡" : "") + int + (frac ? "." + frac : "");
}

/** A value in its currency: colones as money, dollars with their cents (when it has any), a quantity as it is. */
export function fmtCur(v: number, cur: Cur | undefined, big = false): string {
  if (cur === "CRC") return fmt(v, true);
  if (cur === "USD") {
    if (!Number.isFinite(v)) return "—";
    const [int, frac] = Math.abs(v).toFixed(2).split(".");
    return (v < 0 ? "−" : "") + "$" + int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac === "00" ? "" : "." + frac);
  }
  return fmt(v, big);
}

/** What the keypad has typed so far into a number, kept as text so "12." and "0.50" show as typed (a comma, from a
 *  draft kept before points, reads as one too). */
export function draftValue(s: string): number {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
