// Cal35's calculation engine: the canvas model, the evaluator and the cascade.
//
// The canvas holds lines placed anywhere (x, y). A line is an expression of tokens and always shows its result:
// `1 + 2 × 3 = 7`, with operator precedence (× and ÷ before + and −, as Tydlig and every textbook do).
// A token is a number typed by hand, a link to another line's result, or a capture: a number that came from the
// company's system with its metadata (lib/cal35/system.ts). Edit any number and every result that depends on it
// recalculates, down the links, in order (`cascade`), so the app can flap the digits in as the change travels.

export type Op = "+" | "−" | "×" | "÷";

export type Tok =
  | { k: "num"; id: string; v: number }
  | { k: "ref"; id: string; to: string } // live: another line's result, or one number (a num or cap token) on any line
  | { k: "cap"; id: string; cap: string } // a capture from the system (Capture in the doc's caps)
  | { k: "op"; id: string; op: Op }
  | { k: "par"; id: string; p: "(" | ")" };

export type Line = { id: string; x: number; y: number; toks: Tok[]; label?: string };

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 9);

const PREC: Record<Op, number> = { "+": 1, "−": 1, "×": 2, "÷": 2 };

/** A line's value, or NaN when it doesn't read yet (a trailing operator, an open paren, nothing at all). */
export function evaluate(toks: Tok[], valueOf: (t: Tok) => number): number {
  // shunting-yard, with a unary minus folded into the number after it
  const out: number[] = [];
  const ops: (Op | "(")[] = [];
  let expectValue = true;
  let negate = false;
  const apply = () => {
    const op = ops.pop() as Op;
    const b = out.pop();
    const a = out.pop();
    if (a === undefined || b === undefined) return false;
    out.push(op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b);
    return true;
  };
  for (const t of toks) {
    if (t.k === "op") {
      if (expectValue) {
        if (t.op === "−") { negate = !negate; continue; }
        return NaN;
      }
      while (ops.length && ops[ops.length - 1] !== "(" && PREC[ops[ops.length - 1] as Op] >= PREC[t.op]) if (!apply()) return NaN;
      ops.push(t.op);
      expectValue = true;
    } else if (t.k === "par") {
      if (t.p === "(") { if (!expectValue) return NaN; ops.push("("); }
      else {
        if (expectValue) return NaN;
        while (ops.length && ops[ops.length - 1] !== "(") if (!apply()) return NaN;
        if (!ops.length) return NaN;
        ops.pop();
      }
    } else {
      if (!expectValue) return NaN;
      const v = valueOf(t);
      out.push(negate ? -v : v);
      negate = false;
      expectValue = false;
    }
  }
  if (expectValue && toks.length) return NaN;
  while (ops.length) { if (ops[ops.length - 1] === "(") return NaN; if (!apply()) return NaN; }
  return out.length === 1 ? out[0] : NaN;
}

/** Every line's result, each computed once, in dependency order; a loop reads as NaN. */
export function results(lines: Line[], capValue: (cap: string) => number): Map<string, number> {
  const byId = new Map(lines.map((l) => [l.id, l]));
  const res = new Map<string, number>();
  // a number can be linked on its own (Tydlig's arrow): its value sits in the map under its token's id
  for (const l of lines) for (const t of l.toks) if (t.k === "num") res.set(t.id, t.v); else if (t.k === "cap") res.set(t.id, capValue(t.cap));
  const busy = new Set<string>();
  const of = (id: string): number => {
    if (res.has(id)) return res.get(id)!;
    const l = byId.get(id);
    if (!l || busy.has(id)) return NaN;
    busy.add(id);
    const v = evaluate(l.toks, (t) => (t.k === "num" ? t.v : t.k === "ref" ? of(t.to) : t.k === "cap" ? capValue(t.cap) : NaN));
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

// ----- numbers, as Costa Rica writes them: a space between thousands, a comma for decimals -----

export function fmt(v: number, money = false): string {
  if (!Number.isFinite(v)) return "—";
  const neg = v < 0;
  let a = Math.abs(v);
  if (a !== 0 && (a >= 1e15 || a < 1e-6)) return (neg ? "−" : "") + a.toExponential(4).replace(".", ",").replace("e+", "e").replace("e-", "e−");
  const dec = money ? (a >= 1000 ? 0 : 2) : Math.min(6, Math.max(0, 9 - Math.floor(Math.log10(a || 1))));
  a = Number(a.toFixed(dec));
  let [int, frac = ""] = a.toFixed(dec).split(".");
  frac = frac.replace(/0+$/, "");
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (neg ? "−" : "") + (money ? "₡" : "") + int + (frac ? "," + frac : "");
}

/** What the keypad has typed so far into a number, kept as text so "12," and "0,50" show as typed. */
export function draftValue(s: string): number {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
