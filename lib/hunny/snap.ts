// A page, painted once. Pages mode turns its pages on a sheet of WebGL (curl.ts), and the sheet needs the leaving page
// as a picture: this paints it into a canvas from the browser's own layout, so the picture lies exactly on the words
// it replaces and swapping one for the other shows nothing. It walks the column's text a word at a time, asks the
// DOM where each word sits (Range.getClientRects) and draws it there in its computed font; the drawings go in through
// their own outline in the page's ink, the highlights as the bars they are.
//
// Why not a general DOM snapshot: HTML-in-Canvas is a Chrome trial and not on an iPhone, and an SVG foreignObject
// loses the web fonts in Safari. The reader owns its text, so it can paint it.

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
  /** the paper */
  bg: string;
  /** things outside the column that belong to the sheet (the page count), with the words they carry on this page */
  extras?: SnapExtra[];
};

type Tint = { c: HTMLCanvasElement; w: number; h: number };
const pictures = new Map<string, HTMLImageElement>();
const tints = new Map<string, Tint>();

const srcOf = (ink: HTMLElement) => /url\(\s*['"]?([^'")]+)['"]?\s*\)/.exec(ink.style.getPropertyValue("--src") || "")?.[1] ?? "";

/** Load the drawings of a column ahead of the first turn: a page is painted in one go and cannot wait for a picture. */
export function preloadPictures(page: HTMLElement): Promise<void> {
  const waits: Promise<unknown>[] = [];
  page.querySelectorAll<HTMLElement>(".ill .ink").forEach((ink) => {
    const src = srcOf(ink);
    if (!src || pictures.has(src)) return;
    const im = new Image();
    im.decoding = "async";
    im.src = src;
    pictures.set(src, im);
    waits.push(im.decode().catch(() => undefined));
  });
  return Promise.all(waits).then(() => undefined);
}

/** Are this column's drawings in hand? */
export const picturesReady = (page: HTMLElement) =>
  Array.from(page.querySelectorAll<HTMLElement>(".ill .ink")).every((ink) => {
    const im = pictures.get(srcOf(ink));
    return !!im && im.complete && im.naturalWidth > 0;
  });

/** A drawing in one ink, at the size it is drawn: the picture's own outline filled with the colour. */
function tinted(src: string, color: string, dw: number, dh: number): Tint | null {
  const im = pictures.get(src);
  if (!im || !im.complete || !im.naturalWidth) return null;
  const key = `${src}|${color}|${dw}x${dh}`;
  let t = tints.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = Math.max(1, dw);
  c.height = Math.max(1, dh);
  const x = c.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(im, 0, 0, c.width, c.height);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  t = { c, w: c.width, h: c.height };
  if (tints.size > 24) tints.delete(tints.keys().next().value as string);
  tints.set(key, t);
  return t;
}

type Face = { font: string; asc: number; desc: number };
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
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const spaced = "letterSpacing" in (ctx as object);

  // viewport → sheet
  const dx = -s.left;
  const dy = -s.colTop - s.scroll;
  const bandT = s.from - s.scroll;
  const bandB = s.to - s.scroll;
  const snapY = (y: number) => Math.round(y * k) / k;

  const styles = new Map<Element, CSSStyleDeclaration>();
  const cs = (el: Element) => {
    let c = styles.get(el);
    if (!c) styles.set(el, (c = getComputedStyle(el)));
    return c;
  };
  const faces = new Map<string, Face>();
  const face = (st: CSSStyleDeclaration): Face => {
    const font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    let f = faces.get(font);
    if (!f) {
      ctx.font = font;
      const m = ctx.measureText("Hg");
      f = { font, asc: m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent, desc: m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent };
      faces.set(font, f);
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
    // browsers lay a line out on its font's ascent and descent rounded to whole px, and the run's box is those two
    const A = Math.round(f.asc);
    const y = snapY(r.top + dy + (r.height - (A + Math.round(f.desc))) / 2 + A);
    ctx.font = f.font;
    ctx.fillStyle = color;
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
      type Part = { a: number; b: number; r: DOMRect; big: boolean };
      const parts: Part[] = [];
      for (let i = a; i < b; ) {
        const step = data.codePointAt(i)! > 0xffff ? 2 : 1;
        const r = boxes(node, i, i + step)[0];
        if (r) {
          const big = capLeft && r.height > (f.asc + f.desc) * 1.5;
          const last = parts[parts.length - 1];
          if (last && last.big === big && Math.abs(last.r.top - r.top) < 2) {
            last.b = i + step;
            last.r = new DOMRect(last.r.left, last.r.top, r.right - last.r.left, last.r.height);
          } else parts.push({ a: i, b: i + step, r, big });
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
        // broken by the browser's own hyphenation: it drew a hyphen that is not in the text
        const next = parts[n + 1];
        if (hyph && next && !next.big && next.r.top > p.r.top + 2 && LETTER.test(str.slice(-1)) && LETTER.test(data.slice(next.a, next.a + 1))) str += "-";
        draw(str, p.r, f, st.color, ls);
      });
    }
  }

  function walk(rootEl: Element) {
    // the bars first (highlights), so the words lie on them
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
    const t = tinted(srcOf(ink), cs(ink).backgroundColor, Math.round(w * k), Math.round(hh * k));
    if (t) ctx.drawImage(t.c, r.left + dx + (r.width - w) / 2, r.top + dy + (r.height - hh) / 2, w, hh);
    const capn = fig.querySelector("figcaption");
    if (capn) walk(capn);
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
