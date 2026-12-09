// A page, painted once. Pages mode turns its pages on a sheet of WebGL (curl.ts), and the sheet needs the leaving page
// as a picture: this paints it into a canvas from the browser's own layout, so the picture lies exactly on the words
// it replaces and swapping one for the other shows nothing. It walks the column's text a word at a time, asks the
// DOM where each word sits (Range.getClientRects) and draws it there in its computed font; the drawings go in through
// their own outline in the page's ink, the highlights as the bars they are.
//
// Why not a general DOM snapshot: HTML-in-Canvas is a Chrome trial and not on an iPhone, and an SVG foreignObject
// loses the web fonts in Safari. The reader owns its text, so it can paint it.

import { picture as decoded, pictureNow } from "./pictures";

export type SnapExtra = { el: HTMLElement; text: string };
export type SnapSpec = {
  /** the column of text (.hb-page) */
  page: HTMLElement;
  /** the sheet in CSS px, and the density it is painted at */
  w: number;
  h: number;
  dpr: number;
  /** viewport x and y of the sheet's top left corner */
  left: number;
  top: number;
  /** viewport y of the column's own top (where its y = 0 is now) */
  colTop: number;
  /** how far the column is scrolled when this page shows */
  scroll: number;
  /** the band of the column this page shows (the page's cut above and below), in column px */
  from: number;
  to: number;
  /** the paper, and its grain if it has one: a tile whose px are device px, laid from the sheet's top left corner */
  bg: string;
  grain?: HTMLCanvasElement | null;
  /** things outside the column that belong to the sheet (the page count), with the words they carry on this page */
  extras?: SnapExtra[];
};

let gridAt = 0;
let grid = 1;
/**
 * The grid a line of text is painted on, in CSS px. A browser rounds a baseline to a whole pixel of its own layout:
 * a device pixel on a real screen, where layout runs in device pixels (Chromium) or text is snapped to them (WebKit,
 * from its source, not measured here). Chromium under an emulated screen density (DevTools' device mode, a test
 * browser) lays out in CSS px and rounds to those, three device pixels at a time: measured, lines 30.4 px apart come
 * out 90, 93, 90, 90, 93 device px apart. That case is told by its layout: positions come in 64ths of a CSS px.
 */
function textGrid(dpr: number) {
  if (gridAt === dpr) return grid;
  gridAt = dpr;
  grid = 1 / dpr;
  // Chromium, by two things only it has (a headless one has no window.chrome)
  if (dpr > 1 && ("chrome" in window || "webkitRequestFileSystem" in window)) {
    const el = document.createElement("i");
    el.style.cssText = "position:fixed;left:0;top:0.4px;width:1px;height:1px;visibility:hidden;pointer-events:none";
    document.body.append(el);
    const q = el.getBoundingClientRect().top * 64;
    el.remove();
    if (Math.abs(q - Math.round(q)) < 0.01) grid = 1;
  }
  return grid;
}

type Tint = { c: HTMLCanvasElement; w: number; h: number };
const tints = new Map<string, Tint>();

/** A drawing's address, as the reader wrote it on its element. What it is drawn from may be a blob (pictures.ts). */
const srcOf = (ink: HTMLElement) => ink.dataset.src ?? "";

/** What a page draws from pictures.ts: its drawings, and its plain pictures (the frontispiece). */
const PICS = ".ill .ink, img[data-src]";

/** Have the drawings of a column decoded ahead of the first turn: a page is painted in one go and cannot wait. */
export function preloadPictures(page: HTMLElement): Promise<void> {
  const waits = Array.from(page.querySelectorAll<HTMLElement>(PICS), (ink) => (srcOf(ink) ? decoded(srcOf(ink)) : null));
  return Promise.all(waits).then(() => undefined);
}

/** The same for drawings that are not on the page yet: the chapter next door, before a turn goes into it. */
export function warmPictures(srcs: string[]) {
  for (const src of srcs) if (src) void decoded(src);
}

/** Are this column's drawings in hand, decoded? */
export const picturesReady = (page: HTMLElement) => Array.from(page.querySelectorAll<HTMLElement>(PICS)).every((ink) => !!pictureNow(srcOf(ink)));

/** A drawing in one ink, at its own size: the picture's outline filled with the colour. The page scales it once. */
function tinted(src: string, color: string): Tint | null {
  const im = pictureNow(src);
  if (!im) return null;
  const key = `${src}|${color}`;
  let t = tints.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  const x = c.getContext("2d")!;
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  t = { c, w: c.width, h: c.height };
  // a few: a page's drawings and the next one's (each is as large as its picture, a map's 11 MB)
  if (tints.size > 4) tints.delete(tints.keys().next().value as string);
  tints.set(key, t);
  return t;
}

type Face = { font: string; asc: number; desc: number; /** the face set at another size and scaled back: see face() */ big: string; scale: number };
const LETTER = /\p{L}/u;

export function paintPage(s: SnapSpec, into?: HTMLCanvasElement): HTMLCanvasElement {
  const cv = into ?? document.createElement("canvas");
  const W = Math.round(s.w * s.dpr);
  const H = Math.round(s.h * s.dpr);
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const ctx = cv.getContext("2d", { alpha: false })!;
  const k = s.dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = s.bg;
  ctx.fillRect(0, 0, W, H);
  const tooth = s.grain ? ctx.createPattern(s.grain, "repeat") : null;
  if (tooth) {
    ctx.fillStyle = tooth;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  // a canvas left on "auto" sets its type for speed, without the kerning and the fine outlines the page's text has
  // (measured on Newsreader: the hairlines came out heavier); asked for legibility, it sets it as the page does
  const fine = "textRendering" in (ctx as object);
  /** Set the face. Chromium forgets the text rendering when the font changes, so it is asked for again each time. */
  const setFont = (font: string) => {
    ctx.font = font;
    if (fine) ctx.textRendering = "optimizeLegibility";
  };
  const spaced = "letterSpacing" in (ctx as object);

  // viewport → sheet
  const dx = -s.left;
  const dy = -s.colTop - s.scroll;
  const bandT = s.from - s.scroll;
  const bandB = s.to - s.scroll;
  // layout leaves a baseline between two pixels and the browser paints it on the nearest whole one
  const g = textGrid(k);
  const snapY = (y: number) => Math.floor(y / g + 0.5) * g;

  const styles = new Map<Element, CSSStyleDeclaration>();
  const cs = (el: Element) => {
    let c = styles.get(el);
    if (!c) styles.set(el, (c = getComputedStyle(el)));
    return c;
  };
  const faces = new Map<string, Face>();
  const face = (st: CSSStyleDeclaration): Face => {
    const font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    const fvs = st.fontVariationSettings || "";
    const key = `${font}|${fvs}`;
    let f = faces.get(key);
    if (!f) {
      setFont(font);
      const m = ctx.measureText("Hg");
      // An optical size set by hand (the titles, the raised first letter). A canvas has no word for it, but its
      // automatic one follows the size of the type: so the type is set at the size that gives that cut, and scaled
      // back to its own. Its line is still measured at its own size.
      const o = /["']opsz["']\s+([\d.]+)/.exec(fvs);
      const size = parseFloat(st.fontSize);
      const cut = o && size > 0 && Math.abs(+o[1] - size) > 0.5 ? +o[1] : 0;
      f = {
        font,
        asc: m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent,
        desc: m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent,
        big: cut ? `${st.fontStyle} ${st.fontWeight} ${cut}px ${st.fontFamily}` : font,
        scale: cut ? size / cut : 1,
      };
      faces.set(key, f);
    }
    return f;
  };
  const cased = (str: string, tt: string) => (tt === "uppercase" ? str.toUpperCase() : tt === "lowercase" ? str.toLowerCase() : str);
  const range = document.createRange();

  /** One run of glyphs where the DOM has it. `r` is the run's own box: its height is the font's, so the baseline is
   *  its top plus the font's ascent. */
  const draw = (str: string, r: DOMRect, f: Face, color: string, ls: number) => {
    if (!str) return;
    const x = r.left + dx;
    // a line is laid out on its font's ascent and descent rounded to whole px, and the run's box is those two
    const A = Math.round(f.asc);
    const y = snapY(r.top + dy + (r.height - (A + Math.round(f.desc))) / 2 + A);
    ctx.fillStyle = color;
    if (f.scale === 1) return run(str, x, y, f.font, ls);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(f.scale, f.scale);
    run(str, 0, 0, f.big, ls / f.scale);
    ctx.restore();
  };
  const run = (str: string, x: number, y: number, font: string, ls: number) => {
    setFont(font);
    if (!ls) return ctx.fillText(str, x, y);
    if (spaced) {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = `${ls}px`;
      ctx.fillText(str, x, y);
      (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
      return;
    }
    let cx = x;
    for (const ch of str) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + ls;
    }
  };
  /** The hyphen the browser put at a break: the true one if the face has it, else the keyboard's, told by its width. */
  const hyphenOf = (f: Face, w: number) => {
    setFont(f.font);
    return Math.abs(ctx.measureText("\u2010").width - w) < Math.abs(ctx.measureText("-").width - w) ? "\u2010" : "-";
  };
  const boxes = (node: Text, a: number, b: number) => {
    range.setStart(node, a);
    range.setEnd(node, b);
    return Array.from(range.getClientRects()).filter((r) => r.width > 0.01 && r.height > 0.01);
  };
  const inBand = (r: DOMRect) => {
    const mid = (r.top + r.bottom) / 2 + dy;
    return mid > bandT && mid < bandB;
  };

  function textNode(node: Text, cap: Element | null) {
    const el = node.parentElement;
    if (!el) return;
    const st = cs(el);
    if (st.visibility === "hidden" || st.display === "none") return;
    const f = face(st);
    const ls = parseFloat(st.letterSpacing) || 0;
    const tt = st.textTransform;
    const hyph = st.hyphens === "auto" || (st as unknown as { webkitHyphens?: string }).webkitHyphens === "auto";
    const data = node.data;
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    let capLeft = !!cap; // the drop cap is still to come: it is the head of this paragraph's first word
    while ((m = re.exec(data))) {
      const a = m.index;
      const b = a + m[0].length;
      const rs = boxes(node, a, b);
      if (!rs.length) continue;
      if (rs.length === 1 && !capLeft) {
        if (inBand(rs[0])) draw(cased(m[0], tt), rs[0], f, st.color, ls);
        continue;
      }
      // a word in more than one box: broken over two lines, or the paragraph's raised first letter. Go by letter.
      type Part = { a: number; b: number; r: DOMRect; big: boolean; hy?: DOMRect };
      const parts: Part[] = [];
      for (let i = a; i < b; ) {
        const step = data.codePointAt(i)! > 0xffff ? 2 : 1;
        // a letter beside a break the browser hyphenated answers with two boxes, its own and the hyphen's: before the
        // break the hyphen's comes second, on the same line; after it, first, back on the line above
        const lr = boxes(node, i, i + step);
        const after = lr.length > 1 && lr[lr.length - 1].top > lr[0].top + 2;
        const r = after ? lr[lr.length - 1] : lr[0];
        if (r) {
          const big = capLeft && r.height > (f.asc + f.desc) * 1.5;
          let last = parts[parts.length - 1];
          if (last && last.big === big && Math.abs(last.r.top - r.top) < 2) {
            last.b = i + step;
            last.r = new DOMRect(last.r.left, last.r.top, r.right - last.r.left, last.r.height);
          } else parts.push((last = { a: i, b: i + step, r, big }));
          if (lr.length > 1 && !after) last.hy = lr[1];
        }
        i += step;
      }
      capLeft = false;
      parts.forEach((p, n) => {
        if (!inBand(p.r)) return;
        let str = cased(data.slice(p.a, p.b), tt);
        if (p.big && cap) {
          const fl = getComputedStyle(cap, "::first-letter");
          return draw(str, p.r, face(fl), fl.color, 0);
        }
        // broken by the browser's own hyphenation: it drew a hyphen that is not in the text. It goes where the
        // browser says it put it; a browser that does not say gets one set after the last letter
        const next = parts[n + 1];
        if (p.hy) {
          draw(str, p.r, f, st.color, ls);
          return draw(hyphenOf(f, p.hy.width), p.hy, f, st.color, 0);
        }
        if (hyph && next && !next.big && next.r.top > p.r.top + 2 && LETTER.test(str.slice(-1)) && LETTER.test(data.slice(next.a, next.a + 1))) str += "-";
        draw(str, p.r, f, st.color, ls);
      });
    }
  }

  /** A popular quote's wiggly line, as hunny.css draws it under .pg-text u.pop: the same rings' arcs, an upper and
   *  a lower by turns, begun again at the left of each line the quote runs over. */
  function wave(u: Element) {
    const st = cs(u);
    if (st.backgroundImage === "none") return; // switched off in Settings
    const em = parseFloat(st.fontSize);
    const len = (name: string) => parseFloat(st.getPropertyValue(name)) * em;
    const P = len("--pop-p");
    const a = len("--pop-a");
    const w = len("--pop-w");
    const r = len("--pop-r");
    if (!(P > 0 && r >= P / 4 && w > 0)) return;
    const half = Math.asin(P / 4 / r);
    ctx.strokeStyle = st.textDecorationColor;
    ctx.lineWidth = w;
    for (const q of Array.from(u.getClientRects())) {
      if (!inBand(q)) continue;
      const x0 = q.left + dx;
      const mid = q.bottom + dy - a - w / 2;
      ctx.save();
      // one arc joins the next without a corner, but drawn as a mitre the join throws a spike: joined round
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.rect(x0, mid - a - w, q.width, 2 * (a + w));
      ctx.clip();
      ctx.beginPath();
      for (let x = x0; x < x0 + q.width; x += P) {
        ctx.arc(x + P / 4, mid + r - a, r, -Math.PI / 2 - half, -Math.PI / 2 + half);
        ctx.arc(x + (3 * P) / 4, mid - r + a, r, Math.PI / 2 + half, Math.PI / 2 - half, true);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function walk(rootEl: Element) {
    // the popular quotes' lines first, then the bars (highlights), as the page lays them; the words lie on both
    // a plain picture (the frontispiece's whole-page collage), as it stands, under the words. Drawn from the copy
    // pictures.ts holds, never from the <img> itself: where the page's files come from another origin (the artifact's
    // sandbox) the <img> taints the canvas, and a tainted canvas can go neither to the GL nor into a blob.
    rootEl.querySelectorAll<HTMLImageElement>("img[data-src]").forEach((el) => {
      const src = el.dataset.src!;
      const im = pictureNow(src);
      if (!im) return void decoded(src);
      const r = el.getBoundingClientRect();
      if (!inBand(r)) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "medium";
      ctx.drawImage(im, r.left + dx, r.top + dy, r.width, r.height);
    });
    rootEl.querySelectorAll("u.pop").forEach(wave);
    rootEl.querySelectorAll("mark").forEach((mk) => {
      const st = cs(mk);
      ctx.fillStyle = st.backgroundColor;
      for (const r of Array.from(mk.getClientRects())) if (inBand(r)) ctx.fillRect(r.left + dx, r.top + dy, r.width, r.height);
    });
    const tw = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let first: Text | null = null;
    const cap = rootEl.matches("p.first") ? rootEl : null;
    for (let n = tw.nextNode() as Text | null; n; n = tw.nextNode() as Text | null) {
      if (!n.data.trim()) continue;
      if (!first) first = n;
      textNode(n, cap && n === first ? cap : null);
    }
  }

  function picture(fig: Element) {
    const ink = fig.querySelector<HTMLElement>(".ink");
    if (!ink) return;
    const r = ink.getBoundingClientRect();
    const nw = +(fig as HTMLElement).dataset.w! || 1;
    const nh = +(fig as HTMLElement).dataset.h! || 1;
    const sc = Math.min(r.width / nw, r.height / nh); // mask: center / contain
    const w = nw * sc;
    const hh = nh * sc;
    const t = tinted(srcOf(ink), cs(ink).backgroundColor);
    if (t) {
      // where the mask puts it, between pixels and all, in one scaling as the browser does its own
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "medium";
      ctx.drawImage(t.c, r.left + dx + (r.width - w) / 2, r.top + dy + (r.height - hh) / 2, w, hh);
    }
  }

  const touches = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom + dy > bandT && r.top + dy < bandB;
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(-40, bandT, s.w + 80, bandB - bandT);
  ctx.clip();
  for (const el of Array.from(s.page.children)) {
    if (el.classList.contains("snap-marks") || !touches(el)) continue;
    if (el.classList.contains("ill")) picture(el);
    else if (!el.classList.contains("pg-text")) walk(el);
    else
      for (const b of Array.from(el.children)) {
        if (!touches(b)) continue;
        if (b.classList.contains("ill")) picture(b);
        else if (b.classList.contains("hr")) {
          b.querySelectorAll("i").forEach((dot) => {
            const r = dot.getBoundingClientRect();
            ctx.fillStyle = cs(dot).backgroundColor;
            ctx.beginPath();
            ctx.arc(r.left + dx + r.width / 2, r.top + dy + r.height / 2, r.width / 2, 0, Math.PI * 2);
            ctx.fill();
          });
        } else walk(b);
      }
  }
  ctx.restore();

  // what rides on the sheet from outside the column: the page's number. It is not scrolled and not cut.
  for (const x of s.extras ?? []) {
    const node = x.el.firstChild as Text | null;
    if (!node || node.nodeType !== 3) continue;
    const was = node.data;
    if (was !== x.text) node.data = x.text;
    const st = cs(x.el);
    const f = face(st);
    const ls = parseFloat(st.letterSpacing) || 0;
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(x.text))) {
      const r = boxes(node, m.index, m.index + m[0].length)[0];
      // `draw` places by the column's offset; these sit in the frame, so hand it a box that undoes it
      if (r) draw(cased(m[0], st.textTransform), new DOMRect(r.left, r.top - s.top - dy, r.width, r.height), f, st.color, ls);
    }
    if (was !== x.text) node.data = was;
  }
  return cv;
}
