/*
 * A tap on a post's words ripples before the post opens (Marcos, 10 Dec:
 * "Tapping text should create a medium flap out ripple effect so the user
 * knows it was touched, before opening the article"). From the finger
 * outward, the letters it reaches flap out (flap in's way back: each turns
 * through a few others to blank, Eva lingo) and land again, a ring that
 * spreads over REACH pixels; the post opens once the ring is most of the way
 * out (OPEN_AFTER).
 *
 * The letters are the words' own: each word the ring reaches is set as a row
 * of cells for the ripple (the letter, held invisible for its width, and the
 * flap over it, as FlapWords does), in place of the text it was cut from, and
 * the very same text node goes back when the ring has passed, so React's own
 * nodes are untouched. A word that breaks over two lines is left as it is.
 */

/**
 * What a letter turns through: letters of its own case and about its width,
 * so the turning stays in its cell and the line keeps its texture.
 */
const LOWER = "aceonrsuvxz";
const UPPER = "ABCDEHKNOPRSUVXZ";
const DIGITS = "0123456789";
const poolOf = (ch: string) => (/[0-9]/.test(ch) ? DIGITS : ch !== ch.toLowerCase() ? UPPER : LOWER);
/** How far the ring spreads (px): a medium one. */
const REACH = 104;
/** Its speed (px a millisecond). */
const SPEED = 0.55;
/** A flap's step, and a letter's time blank before it turns back in. */
const TURN = 40;
const HOLD = 90;
/** The post opens this long after the tap. */
const OPEN_AFTER = 240;

type Cell = { glyph: HTMLSpanElement; ch: string; at: number; out: string[]; back: string[] };

const firstText = (el: Element) => document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/\S/.test(n.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) }).nextNode();
const spin = (ch: string, n: number) => {
  const pool = poolOf(ch);
  return Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)]);
};

/** Ripple the words of `block` round (x, y), client pixels. Returns how long to wait before opening (0: none ran). */
export function ripple(block: HTMLElement, x: number, y: number): number {
  if (typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  if (block.dataset.rippling) return -1;
  // The words in reach, by text node.
  const hits = new Map<Text, { start: number; end: number }[]>();
  const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
    const text = node.data;
    // A drop cap is its paragraph's first letter (::first-letter): that word stays as it is, or the cap would drop out.
    const cap = node.parentElement?.closest(".fo-drop");
    const capWord = !!cap && firstText(cap) === node ? text.search(/\S/) : -1;
    for (const m of text.matchAll(/\S+/g)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (start === capWord) continue;
      range.setStart(node, start);
      range.setEnd(node, end);
      const rects = range.getClientRects();
      if (rects.length !== 1) continue;
      const r = rects[0];
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      if (Math.hypot(dx, dy) > REACH) continue;
      const list = hits.get(node) ?? [];
      list.push({ start, end });
      hits.set(node, list);
    }
  }
  range.detach?.();
  if (!hits.size) return OPEN_AFTER / 2;
  block.dataset.rippling = "1";

  // Each text node with words in reach is stood in for by a span of its text, those words as cells.
  const swaps: { node: Text; stand: HTMLSpanElement }[] = [];
  const cells: Cell[] = [];
  for (const [node, words] of hits) {
    const stand = document.createElement("span");
    let from = 0;
    for (const { start, end } of words) {
      if (start > from) stand.append(node.data.slice(from, start));
      const word = document.createElement("span");
      word.style.whiteSpace = "nowrap";
      for (const ch of node.data.slice(start, end)) {
        const cell = document.createElement("span");
        cell.style.cssText = "position:relative;display:inline-block";
        const hold = document.createElement("span");
        hold.style.visibility = "hidden";
        hold.textContent = ch;
        const glyph = document.createElement("span");
        glyph.style.cssText = "position:absolute;inset:0;text-align:center";
        glyph.textContent = ch;
        cell.append(hold, glyph);
        word.append(cell);
        cells.push({ glyph, ch, at: 0, out: spin(ch, 2), back: spin(ch, 2 + Math.floor(Math.random() * 2)) });
      }
      stand.append(word);
      from = end;
    }
    if (from < node.data.length) stand.append(node.data.slice(from));
    node.replaceWith(stand);
    swaps.push({ node, stand });
  }
  // Each letter's start: its distance from the finger, at the ring's speed.
  for (const c of cells) {
    const r = c.glyph.getBoundingClientRect();
    c.at = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) / SPEED;
  }
  const outFor = 2 * TURN;
  const length = (c: Cell) => c.at + outFor + HOLD + c.back.length * TURN;
  const end = Math.max(...cells.map(length));
  const t0 = performance.now();
  let raf = 0;
  const restore = () => {
    cancelAnimationFrame(raf);
    for (const { node, stand } of swaps) if (stand.isConnected) stand.replaceWith(node);
    delete block.dataset.rippling;
  };
  const draw = () => {
    const t = performance.now() - t0;
    if (t >= end || !block.isConnected) return restore();
    for (const c of cells) {
      const s = t - c.at;
      let g = c.ch;
      if (s >= 0 && s < outFor) g = c.out[Math.floor(s / TURN)];
      else if (s >= outFor && s < outFor + HOLD) g = "";
      else if (s >= outFor + HOLD) {
        const k = Math.floor((s - outFor - HOLD) / TURN);
        g = k < c.back.length ? c.back[k] : c.ch;
      }
      if (c.glyph.textContent !== g) c.glyph.textContent = g;
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
  return OPEN_AFTER;
}
