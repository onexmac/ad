// The sheets a book passes as it opens (Marcos, 5 Dec: "if the book is halfway pass more pages to get to where we are
// (if you can pass the first pages (a bit visible the actual pages and then flip through the rest it'll be really
// cool)"). A book opened past its start turns its first real sheets, the title page and then the first chapter's
// opening, slowly enough to be read for a moment, and then riffles through the rest to the reader's place, more of
// them the further in that is. Each sheet carries a page in the reader's own look: built off screen as the reader
// builds its pages, and painted once (snap.ts), a little at a time while the book is already on its way.
//
// When each part moves (`planOf`), in ms into the opening; the reader eases each over its own stretch (reader.ts,
// "a book opens"). Without sheets the opening is BASE_MS long; with them it runs on until the last has landed.

import { paintPage, picturesReady, preloadPictures } from "./snap";

export const BASE_MS = 1500;

/** The opening's timings, in ms: the whole, the cover's swing, the blank leaf's roll, each sheet's turn, and how
 *  the book's travel to the screen is spread over it (`k` < 1: it gets most of the way while the sheets turn). */
export type Plan = { ms: number; cover: [number, number]; fly: [number, number]; sheets: [number, number][]; k: number };

/** `real`: sheets that are read as they pass (their turn slow); `riffle`: the run after them, quick, quickest in the
 *  middle of the run, slowing again toward its last so it lands rather than stops. */
export function planOf(real: number, riffle: number): Plan {
  if (!real && !riffle) return { ms: BASE_MS, cover: [60, 760], fly: [430, 1000], sheets: [], k: 1 };
  const sheets: [number, number][] = [];
  for (let j = 0; j < real; j++) sheets.push([600 + 240 * j, 600 + 240 * j + 520]);
  let s = 600 + 240 * real + 60;
  for (let k = 0; k < riffle; k++) {
    sheets.push([s, s + 320]);
    s += 30 + 70 * (1 - Math.sin((Math.PI * (k + 0.5)) / riffle));
  }
  const end = Math.max(...sheets.map((w) => w[1]));
  return { ms: Math.max(BASE_MS, end + 280), cover: [60, 700], fly: [400, 880], sheets, k: 0.9 };
}

/** Is sheet `j` drawn now: `s`, how far each sheet has turned; `over`, how far the blank leaf over them all has. One
 *  still lying shows once the one over it has begun to lift (under it, nothing can be seen); one that has gone over
 *  shows until the next has come down on it. */
export function shown(s: number[], j: number, over: number): boolean {
  const v = s[j];
  if (v <= 0) return (j ? s[j - 1] : over) > 0;
  return j + 1 >= s.length || s[j + 1] < 1;
}

/** A page for a sheet: `fill` builds it into a column (.hb-page) as the reader would; it is painted at `dpr` by
 *  `due` ms into the opening, when its sheet first shows. */
export type Master = { fill: (page: HTMLElement) => void; dpr: number; due: number };

/** The sheets' pages, `masters` in the order they are needed: each built in a column of its own, out of sight beside
 *  the reader's, and painted when its turn comes (`step`, one a frame). `canvas(i)` is master i painted; `url(i)`
 *  the same as a picture, for the painted flight (hunny.css `.bk-sheet`), made only when it is asked for. */
export class Faces {
  private hosts: (HTMLElement | null)[];
  private cvs: (HTMLCanvasElement | null)[];
  private urls: (string | null | undefined)[];
  private next = 0;
  private dead = false;
  constructor(
    host: HTMLElement,
    pageH: string,
    private masters: Master[],
    private paper: { bg: string; grain: HTMLCanvasElement | null; foot: number },
    /** shutting: the clock runs back, so the last page is wanted first, and each is painted as soon as it can be */
    private back = false,
    /** the book's accent, for pages made while another book (or none) is open (reader.ts, "made ahead") */
    accent = "",
  ) {
    this.cvs = masters.map(() => null);
    this.urls = masters.map(() => undefined);
    this.hosts = masters.map((m) => {
      const el = document.createElement("div");
      el.className = "hb-scroll hb-ghost";
      el.setAttribute("aria-hidden", "true");
      if (pageH) el.style.setProperty("--page-h", pageH);
      if (accent) el.style.setProperty("--accent", accent);
      const page = document.createElement("div");
      page.className = "hb-page";
      el.appendChild(page);
      m.fill(page);
      host.appendChild(el);
      void preloadPictures(page);
      return el;
    });
  }
  get count() {
    return this.masters.length;
  }
  /** How many are painted (in order: made ahead, the first `painted`). */
  get painted() {
    return this.next;
  }
  canvas(i: number): HTMLCanvasElement | null {
    return this.cvs[i] ?? null;
  }
  url(i: number): string | null {
    const cv = this.cvs[i];
    if (!cv) return null;
    if (this.urls[i] === undefined) {
      this.urls[i] = null;
      cv.toBlob(
        (b) => {
          if (b && !this.dead) this.urls[i] = URL.createObjectURL(b);
        },
        "image/jpeg",
        0.9,
      );
    }
    return this.urls[i] ?? null;
  }
  /** Paint the next page if its time has come, `e` ms into the opening: a while before its sheet shows, so the work
   *  is spread over the flight (shutting, the last first, one a frame). A page whose drawings are still on their way waits for them while it can. Says
   *  whether it painted. */
  step(e: number): boolean {
    const i = this.back ? this.masters.length - 1 - this.next : this.next;
    const m = this.masters[i];
    const el = this.hosts[i];
    if (!m || !el || this.dead || (!this.back && e < m.due - 350)) return false;
    const page = el.firstElementChild as HTMLElement;
    if (!this.back && !picturesReady(page) && e < m.due - 150) return false;
    return this.paint(i);
  }
  /** Paint the next page now, ahead of any opening (reader.ts, "made ahead"): once its drawings are in, or anyway
   *  (`force`). Says whether any page is left to paint. */
  ahead(force: boolean): boolean {
    const el = this.hosts[this.next];
    if (this.dead || !el) return false;
    // and each as a picture too, for the painted flight
    if ((force || picturesReady(el.firstElementChild as HTMLElement)) && this.paint(this.next)) this.url(this.next - 1);
    return this.next < this.masters.length;
  }
  get done() {
    return !this.dead && this.next >= this.masters.length;
  }
  /** Paint master `i`, in its turn. Not before its column is laid out. */
  private paint(i: number): boolean {
    const m = this.masters[i];
    const el = this.hosts[i]!;
    const page = el.firstElementChild as HTMLElement;
    const r = el.getBoundingClientRect();
    const pr = page.getBoundingClientRect();
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return false;
    const cv = document.createElement("canvas");
    paintPage({ page, w, h, dpr: m.dpr, left: r.left, top: r.top, colTop: pr.top - page.offsetTop, scroll: 0, from: 0, to: h - this.paper.foot, bg: this.paper.bg, grain: this.paper.grain }, cv);
    this.cvs[i] = cv;
    el.remove();
    this.hosts[i] = null;
    this.next++;
    return true;
  }
  drop() {
    this.dead = true;
    for (const el of this.hosts) el?.remove();
    for (const u of this.urls) if (u) URL.revokeObjectURL(u);
    for (const cv of this.cvs) if (cv) cv.width = cv.height = 0;
    this.hosts = [];
    this.cvs = [];
    this.urls = [];
  }
}
