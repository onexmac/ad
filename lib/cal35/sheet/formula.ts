// The sheet's formulas: Excel's and Numbers' grammar, read the way Adelante writes numbers (a point for decimals,
// a comma or a semicolon between arguments, Spanish function names with their English twins).
//
//   =SUMA(C2:C9)  =C2*(1+D2)  =Partidas::E10  =SI(F2>E2;"sobre";"bajo")  =AD("pre:burgos:cim")
//
// A formula is parsed once into a tree (cached by its text) and evaluated against a reader the book gives it, so
// the engine knows nothing about tables, versions or AD: it asks for a cell, a range or an AD value and gets one.
// References are A1 (column letter, row number from 1, the header row being 1), optionally behind a table's name
// and `::`; `$` pins a column or a row when a formula is filled or copied. Errors are values, as in every
// spreadsheet: they travel up the formulas that read them.

export type Err = { err: "#REF!" | "#DIV/0!" | "#NAME?" | "#VALUE!" | "#CIRC!" | "#ERROR!" | "#N/A" };
export type Val = number | string | boolean | Err | null;
export const isErr = (v: unknown): v is Err => typeof v === "object" && v !== null && "err" in v;
export const err = (e: Err["err"]): Err => ({ err: e });

/** A cell address: a table (by name, or the formula's own when absent), a row and a column, both from 0. */
export type Ref = { t?: string; r: number; c: number; ar?: boolean; ac?: boolean }; // ar/ac: $ pinned
export type Node =
  | { k: "n"; v: number }
  | { k: "s"; v: string }
  | { k: "b"; v: boolean }
  | { k: "ref"; ref: Ref }
  | { k: "rng"; a: Ref; b: Ref }
  | { k: "fn"; name: string; args: Node[] }
  | { k: "un"; op: "-" | "+" | "%"; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node }
  | { k: "bad"; e: Err["err"] };

// ----- addresses -----
export const colName = (c: number): string => (c < 26 ? String.fromCharCode(65 + c) : colName(Math.floor(c / 26) - 1) + String.fromCharCode(65 + (c % 26)));
export const colIndex = (s: string): number => [...s.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
const quoteName = (t: string) => (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(t) ? t : `'${t.replace(/'/g, "''")}'`);
export const refText = (r: Ref, own?: string) =>
  (r.t && r.t !== own ? quoteName(r.t) + "::" : "") + (r.ac ? "$" : "") + colName(r.c) + (r.ar ? "$" : "") + (r.r + 1);

// ----- tokens -----
export type Tok =
  | { k: "num"; v: number; s: string }
  | { k: "str"; v: string; s: string }
  | { k: "ref"; ref: Ref; s: string }
  | { k: "id"; v: string; s: string }
  | { k: "op"; v: string; s: string }
  | { k: "(" | ")" | ","; s: string }
  | { k: "sp"; s: string }
  | { k: "bad"; s: string };

const OPS = ["<=", ">=", "<>", "+", "-", "*", "/", "^", "&", "=", "<", ">", "%", "×", "÷", "−", ":"];
const NORM: Record<string, string> = { "×": "*", "÷": "/", "−": "-" };
const REF = /^(\$?)([A-Za-z]{1,3})(\$?)([0-9]{1,6})(?![\p{L}\p{N}_(])/u;

/** The formula's text (without its `=`) as tokens, spaces kept, so a reference can be coloured or rewritten in place. */
export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    const ch = src[i];
    if (/\s/.test(ch)) { const m = rest.match(/^\s+/)![0]; out.push({ k: "sp", s: m }); i += m.length; continue; }
    if (ch === '"') {
      let j = i + 1, v = "";
      while (j < src.length) { if (src[j] === '"') { if (src[j + 1] === '"') { v += '"'; j += 2; continue; } break; } v += src[j++]; }
      out.push({ k: "str", v, s: src.slice(i, j + 1) });
      i = j + 1;
      continue;
    }
    // a table's name before `::`, bare or quoted
    const tm = rest.match(/^('(?:[^']|'')+'|[\p{L}_][\p{L}\p{N}_]*)::/u);
    if (tm) {
      const t = tm[1].startsWith("'") ? tm[1].slice(1, -1).replace(/''/g, "'") : tm[1];
      const rm = rest.slice(tm[0].length).match(REF);
      if (rm) {
        out.push({ k: "ref", ref: { t, ac: !!rm[1], c: colIndex(rm[2]), ar: !!rm[3], r: +rm[4] - 1 }, s: tm[0] + rm[0] });
        i += tm[0].length + rm[0].length;
        continue;
      }
    }
    const rm = rest.match(REF);
    if (rm) { out.push({ k: "ref", ref: { ac: !!rm[1], c: colIndex(rm[2]), ar: !!rm[3], r: +rm[4] - 1 }, s: rm[0] }); i += rm[0].length; continue; }
    const nm = rest.match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
    if (nm) { out.push({ k: "num", v: parseFloat(nm[0]), s: nm[0] }); i += nm[0].length; continue; }
    const im = rest.match(/^[\p{L}_][\p{L}\p{N}_.]*/u);
    if (im) { out.push({ k: "id", v: im[0], s: im[0] }); i += im[0].length; continue; }
    if (ch === "(" || ch === ")") { out.push({ k: ch, s: ch }); i++; continue; }
    if (ch === "," || ch === ";") { out.push({ k: ",", s: ch }); i++; continue; }
    const op = OPS.find((o) => rest.startsWith(o));
    if (op) { out.push({ k: "op", v: NORM[op] ?? op, s: op }); i += op.length; continue; }
    out.push({ k: "bad", s: ch });
    i++;
  }
  return out;
}

// ----- parsing: precedence climbing -----
const BIN: Record<string, number> = { "=": 1, "<>": 1, "<": 1, ">": 1, "<=": 1, ">=": 1, "&": 2, "+": 3, "-": 3, "*": 4, "/": 4, "^": 5 };

export function parse(src: string): Node {
  const toks = tokenize(src).filter((t) => t.k !== "sp");
  let i = 0;
  const peek = () => toks[i];
  const fail = (): Node => { throw new Error("parse"); };
  const primary = (): Node => {
    const t = toks[i++];
    if (!t) return fail();
    if (t.k === "num") return { k: "n", v: t.v };
    if (t.k === "str") return { k: "s", v: t.v };
    if (t.k === "ref") {
      if (peek()?.k === "op" && (peek() as { v: string }).v === ":" && toks[i + 1]?.k === "ref") {
        i++;
        const b = (toks[i++] as { ref: Ref }).ref;
        return { k: "rng", a: t.ref, b: { ...b, t: b.t ?? t.ref.t } };
      }
      return { k: "ref", ref: t.ref };
    }
    if (t.k === "id") {
      const name = t.v.toUpperCase();
      if (peek()?.k === "(") {
        i++;
        const args: Node[] = [];
        if (peek()?.k !== ")") {
          for (;;) {
            args.push(peek()?.k === "," || peek()?.k === ")" ? { k: "s", v: "" } : expr(0));
            if (peek()?.k === ",") { i++; continue; }
            break;
          }
        }
        if (toks[i++]?.k !== ")") return fail();
        return { k: "fn", name, args };
      }
      if (name === "VERDADERO" || name === "TRUE") return { k: "b", v: true };
      if (name === "FALSO" || name === "FALSE") return { k: "b", v: false };
      if (name === "PI") return { k: "n", v: Math.PI };
      return { k: "bad", e: "#NAME?" };
    }
    if (t.k === "(") { const e = expr(0); if (toks[i++]?.k !== ")") return fail(); return e; }
    if (t.k === "op" && (t.v === "-" || t.v === "+")) return { k: "un", op: t.v, a: expr(6) };
    return fail();
  };
  const expr = (min: number): Node => {
    let a = primary();
    for (;;) {
      const t = peek();
      if (t?.k === "op" && t.v === "%") { i++; a = { k: "un", op: "%", a }; continue; }
      if (t?.k !== "op" || !(t.v in BIN) || BIN[t.v] < min) break;
      i++;
      // ^ binds right to left; the rest left to right
      const b = expr(t.v === "^" ? BIN[t.v] : BIN[t.v] + 1);
      a = { k: "bin", op: t.v, a, b };
    }
    return a;
  };
  try {
    const n = expr(0);
    if (i < toks.length) return { k: "bad", e: "#ERROR!" };
    return n;
  } catch {
    return { k: "bad", e: "#ERROR!" };
  }
}

// Parsed formulas are kept by their text: a column of the same formula filled down parses once per distinct text.
const cache = new Map<string, Node>();
export function compiled(src: string): Node {
  let n = cache.get(src);
  if (!n) {
    n = parse(src);
    if (cache.size > 4000) cache.clear();
    cache.set(src, n);
  }
  return n;
}

// ----- evaluation -----
/** What a formula reads: a cell's value, a block of them, an AD figure. `own` is the formula's table. */
export type Reader = {
  cell: (ref: Ref) => Val;
  range: (a: Ref, b: Ref) => Val[][];
  ad: (key: string) => Val;
};

const num = (v: Val): number | Err => {
  if (isErr(v)) return v;
  if (v === null || v === "") return 0;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = Number(String(v).replace(/[\s\u00a0₡$]/g, ""));
  return Number.isFinite(n) ? n : err("#VALUE!");
};
const truthy = (v: Val): boolean | Err => {
  if (isErr(v)) return v;
  if (typeof v === "string") return v !== "" && v.toUpperCase() !== "FALSO" && v.toUpperCase() !== "FALSE";
  return !!v;
};
const text = (v: Val): string => (v === null ? "" : typeof v === "boolean" ? (v ? "VERDADERO" : "FALSO") : isErr(v) ? v.err : String(v));

/** Every value an argument holds: a range gives all of its cells, anything else itself. */
function values(n: Node, rd: Reader): Val[] {
  if (n.k === "rng") return rd.range(n.a, n.b).flat();
  return [evaluate(n, rd)];
}
/** The numbers in a set of arguments, as SUMA reads them: text and blanks in ranges skipped, errors kept. */
function numbers(args: Node[], rd: Reader): number[] | Err {
  const out: number[] = [];
  for (const a of args) {
    for (const v of values(a, rd)) {
      if (isErr(v)) return v;
      if (typeof v === "number") out.push(v);
      else if (a.k !== "rng" && v !== null && v !== "") { const n = num(v); if (isErr(n)) return n; out.push(n); }
    }
  }
  return out;
}
const round = (v: number, d: number, how: "near" | "up" | "down") => {
  const f = 10 ** d, x = Math.abs(v) * f;
  const r = how === "near" ? Math.round(x + 1e-9) : how === "up" ? Math.ceil(x - 1e-9) : Math.floor(x + 1e-9);
  return (Math.sign(v) * r) / f;
};
/** SUMAR.SI's test: "> 5", "<>0", "Acabados", or a number. */
function matches(v: Val, test: Val): boolean {
  if (typeof test === "number") return v === test;
  const m = String(test ?? "").match(/^(<=|>=|<>|=|<|>)?(.*)$/)!;
  const op = m[1] ?? "=", rhs = m[2];
  const n = Number(rhs.replace(/\s/g, ""));
  if (rhs !== "" && Number.isFinite(n) && typeof v === "number") {
    return op === "=" ? v === n : op === "<>" ? v !== n : op === "<" ? v < n : op === ">" ? v > n : op === "<=" ? v <= n : v >= n;
  }
  const a = text(v).toLowerCase(), b = rhs.toLowerCase();
  return op === "<>" ? a !== b : a === b;
}

type Fn = (args: Node[], rd: Reader) => Val;
const agg = (f: (xs: number[]) => Val): Fn => (args, rd) => { const xs = numbers(args, rd); return isErr(xs) ? xs : f(xs); };
const one = (f: (x: number, rest: number[]) => Val): Fn => (args, rd) => {
  const xs: number[] = [];
  for (const a of args) { const n = num(evaluate(a, rd)); if (isErr(n)) return n; xs.push(n); }
  return xs.length ? f(xs[0], xs.slice(1)) : err("#VALUE!");
};
const FNS: Record<string, Fn> = {
  SUMA: agg((xs) => xs.reduce((s, x) => s + x, 0)),
  PROMEDIO: agg((xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : err("#DIV/0!"))),
  MIN: agg((xs) => (xs.length ? Math.min(...xs) : 0)),
  MAX: agg((xs) => (xs.length ? Math.max(...xs) : 0)),
  CONTAR: (args, rd) => args.flatMap((a) => values(a, rd)).filter((v) => typeof v === "number").length,
  CONTARA: (args, rd) => args.flatMap((a) => values(a, rd)).filter((v) => v !== null && v !== "").length,
  PRODUCTO: agg((xs) => xs.reduce((s, x) => s * x, 1)),
  REDONDEAR: one((x, [d = 0]) => round(x, d, "near")),
  "REDONDEAR.MAS": one((x, [d = 0]) => round(x, d, "up")),
  "REDONDEAR.MENOS": one((x, [d = 0]) => round(x, d, "down")),
  ENTERO: one((x) => Math.floor(x)),
  ABS: one((x) => Math.abs(x)),
  RAIZ: one((x) => (x < 0 ? err("#VALUE!") : Math.sqrt(x))),
  POTENCIA: one((x, [y = 1]) => x ** y),
  RESIDUO: one((x, [y = 1]) => (y === 0 ? err("#DIV/0!") : x - y * Math.floor(x / y))),
  SI: (args, rd) => {
    const c = truthy(evaluate(args[0] ?? { k: "b", v: false }, rd));
    if (isErr(c)) return c;
    return c ? (args[1] ? evaluate(args[1], rd) : true) : args[2] ? evaluate(args[2], rd) : false;
  },
  "SI.ERROR": (args, rd) => { const v = evaluate(args[0], rd); return isErr(v) ? (args[1] ? evaluate(args[1], rd) : "") : v; },
  Y: (args, rd) => { for (const v of args.flatMap((a) => values(a, rd))) { const b = truthy(v); if (isErr(b)) return b; if (!b) return false; } return true; },
  O: (args, rd) => { for (const v of args.flatMap((a) => values(a, rd))) { const b = truthy(v); if (isErr(b)) return b; if (b) return true; } return false; },
  NO: (args, rd) => { const b = truthy(evaluate(args[0], rd)); return isErr(b) ? b : !b; },
  "SUMAR.SI": (args, rd) => {
    if (args[0]?.k !== "rng") return err("#VALUE!");
    const test = evaluate(args[1], rd);
    const keys = rd.range(args[0].a, args[0].b).flat();
    const sums = args[2]?.k === "rng" ? rd.range(args[2].a, args[2].b).flat() : keys;
    let s = 0;
    keys.forEach((k, i) => { if (matches(k, test) && typeof sums[i] === "number") s += sums[i] as number; });
    return s;
  },
  CONCATENAR: (args, rd) => { let s = ""; for (const v of args.flatMap((a) => values(a, rd))) { if (isErr(v)) return v; s += text(v); } return s; },
  HOY: () => Math.floor(Date.now() / 86_400_000) + 25569, // a serial day, as the spreadsheets count them
  AD: (args, rd) => { const k = evaluate(args[0], rd); return isErr(k) ? k : rd.ad(text(k)); },
};
// English names, and the accented spellings, read the same
const ALIAS: Record<string, string> = {
  SUM: "SUMA", AVERAGE: "PROMEDIO", COUNT: "CONTAR", COUNTA: "CONTARA", PRODUCT: "PRODUCTO", ROUND: "REDONDEAR",
  ROUNDUP: "REDONDEAR.MAS", "REDONDEAR.MÁS": "REDONDEAR.MAS", ROUNDDOWN: "REDONDEAR.MENOS", INT: "ENTERO",
  SQRT: "RAIZ", RAÍZ: "RAIZ", POWER: "POTENCIA", MOD: "RESIDUO", IF: "SI", IFERROR: "SI.ERROR", AND: "Y", OR: "O",
  NOT: "NO", SUMIF: "SUMAR.SI", CONCAT: "CONCATENAR", CONCATENATE: "CONCATENAR", TODAY: "HOY", MÍN: "MIN", MÁX: "MAX",
};
export const fnName = (s: string) => { const u = s.toUpperCase(); return ALIAS[u] ?? u; };
export const hasFn = (s: string) => fnName(s) in FNS;

/** The functions the fx list offers, with what each one does, in the app's words. */
export const FUNCTIONS: { name: string; args: string; does: string }[] = [
  { name: "SUMA", args: "rango", does: "Suma los números" },
  { name: "PROMEDIO", args: "rango", does: "El promedio de los números" },
  { name: "MIN", args: "rango", does: "El menor" },
  { name: "MAX", args: "rango", does: "El mayor" },
  { name: "CONTAR", args: "rango", does: "Cuántos números hay" },
  { name: "SI", args: "prueba; si sí; si no", does: "Uno u otro valor, según la prueba" },
  { name: "SUMAR.SI", args: "rango; prueba; a sumar", does: "Suma donde la prueba se cumple" },
  { name: "REDONDEAR", args: "número; decimales", does: "Redondea" },
  { name: "REDONDEAR.MAS", args: "número; decimales", does: "Redondea hacia arriba" },
  { name: "ABS", args: "número", does: "Sin signo" },
  { name: "RAIZ", args: "número", does: "Raíz cuadrada" },
  { name: "SI.ERROR", args: "valor; si hay error", does: "Otro valor cuando hay un error" },
  { name: "AD", args: "dato", does: "Un dato del sistema de Adelante" },
];

const cmp = (a: Val, b: Val, op: string): Val => {
  if (isErr(a)) return a;
  if (isErr(b)) return b;
  const both = typeof a === "number" && typeof b === "number";
  const x = both ? (a as number) : text(a).toLowerCase(), y = both ? (b as number) : text(b).toLowerCase();
  return op === "=" ? x === y : op === "<>" ? x !== y : op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y;
};

export function evaluate(n: Node, rd: Reader): Val {
  switch (n.k) {
    case "n": return n.v;
    case "s": return n.v;
    case "b": return n.v;
    case "bad": return err(n.e);
    case "ref": { const v = rd.cell(n.ref); return v === null ? 0 : v; }
    case "rng": { const vs = rd.range(n.a, n.b).flat(); return vs.length === 1 ? vs[0] ?? 0 : err("#VALUE!"); }
    case "un": {
      const a = num(evaluate(n.a, rd));
      if (isErr(a)) return a;
      return n.op === "-" ? -a : n.op === "%" ? a / 100 : a;
    }
    case "bin": {
      const a = evaluate(n.a, rd), b = evaluate(n.b, rd);
      if (n.op === "&") return isErr(a) ? a : isErr(b) ? b : text(a) + text(b);
      if (!(n.op in { "+": 1, "-": 1, "*": 1, "/": 1, "^": 1 })) return cmp(a, b, n.op);
      const x = num(a), y = num(b);
      if (isErr(x)) return x;
      if (isErr(y)) return y;
      if (n.op === "/" && y === 0) return err("#DIV/0!");
      const r = n.op === "+" ? x + y : n.op === "-" ? x - y : n.op === "*" ? x * y : n.op === "/" ? x / y : x ** y;
      return Number.isFinite(r) ? r : err("#VALUE!");
    }
    case "fn": {
      const f = FNS[fnName(n.name)];
      return f ? f(n.args, rd) : err("#NAME?");
    }
  }
}

// ----- rewriting references: fill, copy, rows and columns inserted or removed -----
/** The formula's text with every reference passed through `f` (null: the reference is gone, #REF!). `role` says
 *  whether it stands alone or is a range's first or last end, as a row inserted at a range's foot needs to know. */
export function mapRefs(src: string, f: (r: Ref, role: "one" | "a" | "b") => Ref | null): string {
  const toks = tokenize(src);
  let out = "";
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.k !== "ref") { out += t.s; continue; }
    // a range's second end keeps the first one's table
    const nx = toks[i + 1], end = toks[i + 2];
    if (nx?.k === "op" && nx.v === ":" && end?.k === "ref") {
      const a = f(t.ref, "a"), b = f({ ...end.ref, t: end.ref.t ?? t.ref.t }, "b");
      out += a && b ? refText(a, undefined) + ":" + refText({ ...b, t: undefined }) : "#REF!";
      i += 2;
      continue;
    }
    const r = f(t.ref, "one");
    out += r ? refText(r) : "#REF!";
  }
  return out;
}

/** A formula moved by (dr, dc), as a fill or a paste moves it: unpinned parts follow, pinned ones stay. */
export const shift = (src: string, dr: number, dc: number) =>
  mapRefs(src, (r) => {
    const nr = r.ar ? r.r : r.r + dr, nc = r.ac ? r.c : r.c + dc;
    return nr < 0 || nc < 0 ? null : { ...r, r: nr, c: nc };
  });

/** Every reference in a formula, ranges as their two ends, for colouring the cells it reads. */
export function refsIn(src: string): { a: Ref; b?: Ref; at: number; len: number }[] {
  const toks = tokenize(src);
  const out: { a: Ref; b?: Ref; at: number; len: number }[] = [];
  let pos = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.k === "ref") {
      const nx = toks[i + 1], end = toks[i + 2];
      if (nx?.k === "op" && nx.v === ":" && end?.k === "ref") {
        out.push({ a: t.ref, b: { ...end.ref, t: end.ref.t ?? t.ref.t }, at: pos, len: t.s.length + 1 + end.s.length });
        pos += t.s.length + 1 + end.s.length;
        i += 2;
        continue;
      }
      out.push({ a: t.ref, at: pos, len: t.s.length });
    }
    pos += t.s.length;
  }
  return out;
}
