// Sr. Cubo's running text for look B (Marcos, 18 Dec, on the pixel game UI he wants: "Pay attention to the text, sooo
// good"). What makes pixel text read that well: a real lowercase with tails below the line, letters only as wide as
// their ink (an i is narrower than an m), one pixel between them, a bold for headings made by doubling every stroke a
// pixel to the right, and a shadow a pixel under every letter. The letters are the Cube OS ones Marcos already has in
// The Cubes (lib/axis-cube/glyph.js: 5 × 7, lowercase, Spanish); this only trims them to their ink and sets them.
//
// Colours stay in the stylesheet (tower.css): a letter is drawn in class f (--tf), its shadow in class s (--ts), and
// the caller names a colour class (sc-t-white, sc-t-ink, …).
import { GLYPH } from "../axis-cube/glyph.js";
import type { Shades } from "./skins";
import { SMALL } from "./small";

type Run = { w: number; px: [number, number][] };
const cache = new Map<string, Run>();

export type Face = "big" | "small";
// big: the Cube OS letters, seven tall; small: ./small.ts, five tall; each with two rows of tails under it
const METRIC: Record<Face, { cap: number; lead: number }> = { big: { cap: 7, lead: 11 }, small: { cap: 5, lead: 9 } };

/** One letter: its lit pixels, trimmed to its ink, and how wide it is. */
function glyph(ch: string, bold: boolean, face: Face = "big"): Run {
  const key = face + (bold ? "b" : "r") + ch, hit = cache.get(key);
  if (hit) return hit;
  const raw: [number, number][] = [];
  if (face === "small") {
    const rows = ch === " " ? [] : (SMALL[ch] ?? SMALL[ch.toUpperCase()] ?? SMALL["?"]);
    rows.forEach((r, y) => [...r].forEach((c, i) => { if (c === "#") raw.push([i, y]); }));
  } else {
    const rows = ch === " " ? null : (GLYPH[ch] ?? GLYPH[ch.toUpperCase()] ?? GLYPH["?"]);
    rows?.forEach((bits, y) => { for (let i = 0; i < 5; i++) if (bits & (16 >> i)) raw.push([i, y]); });
  }
  let g: Run;
  if (!raw.length) g = { w: bold ? 3 : 2, px: [] };       // a space: two pixels (three in bold), and the gaps round it
  else {
    const lo = Math.min(...raw.map((p) => p[0])), hi = Math.max(...raw.map((p) => p[0]));
    const px = raw.map(([x, y]) => [x - lo, y] as [number, number]);
    if (bold) for (const [x, y] of px.slice()) px.push([x + 1, y]);
    g = { w: hi - lo + 1 + (bold ? 1 : 0), px };
  }
  cache.set(key, g);
  return g;
}

/** A line of text, set: its pixels and its width. */
function line(text: string, bold: boolean, face: Face = "big"): Run {
  const px: [number, number][] = [];
  let x = 0;
  for (const ch of text) {
    const g = glyph(ch, bold, face);
    for (const [gx, gy] of g.px) px.push([x + gx, gy]);
    x += g.w + 1;
  }
  return { w: Math.max(0, x - 1), px };
}

/** Words onto lines no wider than maxW pixels. */
function wrap(text: string, bold: boolean, maxW: number, face: Face): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let cur = "";
    for (const word of para.split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && line(next, bold, face).w > maxW) { out.push(cur); cur = word; } else cur = next;
    }
    out.push(cur);
  }
  return out;
}

const runs = (px: [number, number][], cls: string, dx = 0, dy = 0) => {
  const lit = new Set(px.map(([x, y]) => `${x},${y}`)), seen = new Set<string>();
  let out = "";
  for (const [x, y] of px) {
    const k = `${x},${y}`;
    if (seen.has(k) || lit.has(`${x - 1},${y}`)) continue;
    seen.add(k);
    let n = 1;
    while (lit.has(`${x + n},${y}`)) n++;
    out += `<rect class="${cls}" x="${x + dx}" y="${y + dy}" width="${n}" height="1"/>`;
  }
  return out;
};

export type TextOpts = { cls: string; face?: Face; bold?: boolean; maxW?: number; shadow?: boolean; align?: "left" | "center" };

/**
 * Text in pixels, sized by the page's --u (CSS sizes the span from --pw and --ph): one line, or wrapped to maxW
 * pixels, its lines a capital, two rows of tail, the shadow and a pixel of air apart. Small by default; big for the
 * title's menu, a pop-up's name and the count.
 */
export function pixText(text: string, o: TextOpts) {
  const bold = !!o.bold, shadow = o.shadow !== false, face = o.face ?? "small", { cap, lead: LEAD } = METRIC[face];
  const lines = (o.maxW ? wrap(text, bold, o.maxW, face) : [text]).map((t) => line(t, bold, face));
  const W = Math.max(1, ...lines.map((l) => l.w));
  const px: [number, number][] = [];
  lines.forEach((l, i) => {
    const dx = o.align === "center" ? Math.floor((W - l.w) / 2) : 0;
    for (const [x, y] of l.px) px.push([x + dx, y + i * LEAD]);
  });
  const H = Math.max(cap, ...px.map((p) => p[1] + 1)) + (shadow ? 1 : 0);
  const span = document.createElement("span");
  span.className = `sc-px sc-tx ${o.cls}`;
  span.style.setProperty("--pw", String(W));
  span.style.setProperty("--ph", String(H));
  span.setAttribute("aria-label", text);
  span.innerHTML = `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">${shadow ? runs(px, "s", 0, 1) : ""}${runs(px, "f")}</svg>`;
  return span;
}

/**
 * The name, big: bold letters at twice the pixel, each built as the cubes are, in one cube's four shades: a dark
 * outline that runs on down into three rows of depth under it, the face in its mid shade, its top edge in the highlight
 * and the row under that in the light shade. One cube's colour a letter.
 */
export function logo(text: string, shades: Shades[], scale = 2) {
  const letters: { set: Set<string>; k: Shades }[] = [];
  let x = 1;
  [...text].forEach((ch, i) => {
    const g = glyph(ch, true, "big"), set = new Set<string>();
    for (const [gx, gy] of g.px) for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) set.add(`${x + gx * scale + a},${1 + gy * scale + b}`);
    letters.push({ set, k: shades[i % shades.length] });
    x += (g.w + 1) * scale;
  });
  const DEPTH = 3, W = x - scale + 1, H = 7 * scale + DEPTH + 2;
  const at = (k: string) => k.split(",").map(Number) as [number, number];
  const paint = new Map<string, string>();               // pixel → colour, later layers over earlier
  for (const { set, k } of letters) {
    const base = new Set<string>();
    for (const key of set) { const [px, py] = at(key); for (let d = 0; d <= DEPTH; d++) base.add(`${px},${py + d}`); }
    for (const key of base) {
      const [px, py] = at(key);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!paint.has(`${px + a},${py + b}`)) paint.set(`${px + a},${py + b}`, k.D);
    }
  }
  for (const { set, k } of letters) for (const key of set) {
    const [px, py] = at(key);
    paint.set(key, !set.has(`${px},${py - 1}`) ? k.H : !set.has(`${px},${py - 2}`) ? k.L : k.M);
  }
  let body = "";
  for (let py = 0; py < H; py++) for (let px = 0; px < W;) {
    const c = paint.get(`${px},${py}`);
    if (!c) { px++; continue; }
    let n = 1;
    while (paint.get(`${px + n},${py}`) === c) n++;
    body += `<rect x="${px}" y="${py}" width="${n}" height="1" fill="${c}"/>`;
    px += n;
  }
  const span = document.createElement("span");
  span.className = "sc-px sc-logo";
  span.style.setProperty("--pw", String(W));
  span.style.setProperty("--ph", String(H));
  span.setAttribute("aria-label", text);
  span.innerHTML = `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  return span;
}
