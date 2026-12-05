// The shelf's long-press drag and drop (Marcos, 4 Dec: "I can long press to drag and drop between sections ... the
// books should wiggle subtly when the drag one comes between them as if to start to make room for it, they only make
// full room if the user releases the book there"). No library: pointer and touch events and the app's own springs
// (the ones tried each drag a copy, or make room as the book passes, which is the thing asked not to happen).
// One element: the book that is lifted is the shelf's own, following the finger on its `translate`. The books either
// side of where it would go lean apart and wobble; nothing is moved in the document until the release, and then every
// book glides from where it was drawn to where it lies.
import { Spring, SPRINGS, Tracker } from "./spring";

export type Gap =
  | { kind: "gap"; section: HTMLElement; index: number } // before the index-th book of the section, counted WITHOUT the lifted one
  | { kind: "new" } // on the strip that makes a new section
  | null;

export type ShelfDragOpts = {
  scroller: HTMLElement; // what scrolls the shelf, and holds every section
  card: string; // a book
  section: string; // what holds a section's books
  zone?: string; // the section itself, heading and all: a book let go anywhere on it goes to it
  fresh?: string; // the strip a book is dropped on to make a new section
  also?: string; // what else lies on the shelf and is pushed about when a book lands (headings, notes)
  hold?: number; // ms a finger rests before the book lifts
  slop?: number; // px it may wander meanwhile
  edge?: number; // px from the scroller's top and bottom where it starts to scroll
  inset?: { top?: number; bottom?: number }; // what covers the scroller's ends (the dock)
  can?(): boolean; // whether a book may be lifted now
  onLift?(card: HTMLElement): void;
  onHover?(gap: Gap, card: HTMLElement): void;
  /** Move the book (and write the order down). Called once, between the two measurements of the settle. */
  onDrop(card: HTMLElement, gap: Exclude<Gap, null>): void;
};

type Slot = { el: HTMLElement; l: number; t: number; r: number; b: number };
type Sec = Slot & { slots: Slot[] };
type Move = { x: Spring; y: Spring; k: Spring; up: Spring; dx: number; dy: number; lean: number; lift: number };

// Calm by rule everywhere else (spring.ts); here a wobble is what was asked for: a book nudged by the one coming
// between it and its neighbour rocks a little before it stands leaning (damping ratio 0.32).
const WIGGLE = { stiffness: 300, damping: 11 };

export function shelfDrag(o: ShelfDragOpts): () => void {
  const sc = o.scroller;
  const HOLD = o.hold ?? 400;
  const SLOP = o.slop ?? 8;
  const EDGE = o.edge ?? 72;
  let id = -1; // the one pointer
  let tid = -1; // and, when it is a finger, its touch
  let byTouch = false; // a lifted book follows the touch itself: a browser that takes the pointer for a scroll leaves the touch
  let card: HTMLElement | null = null;
  let lifted = false;
  let holdT = 0;
  let x0 = 0, y0 = 0, fx = 0, fy = 0, scroll0 = 0;
  let secs: Sec[] = [];
  let fresh: Slot | null = null;
  let gap: Gap = null;
  let rowT = 0, gapRow = 0; // the top of the row the finger is in; the row of the gap that is hinted
  let raf = 0, last = 0;
  let yLift = 0, armT = false, armB = false; // an edge scrolls the shelf only for a finger that came to it
  let maxScroll = 0; // how far the shelf scrolls as it rests: the book carried past its end must not make it longer
  let scrolled = -1e4; // when the shelf last moved by the reader's hand: a touch that stops a fling lifts nothing
  let swallow = 0; // the click that ends a hold is not a tap
  const tr = new Tracker();
  // everything that moves keeps its springs: where it is drawn from its place (x, y), how far it leans (k), how far up it is
  const moves = new WeakMap<HTMLElement, Move>();
  const mv = (el: HTMLElement) => {
    let m = moves.get(el);
    if (!m) {
      const s: Move = { dx: 0, dy: 0, lean: 0, lift: 0 } as Move;
      const paint = () => {
        // the properties of their own: they leave `transform` (a book's pressed look and its transition) alone
        const still = !s.dx && !s.dy && !s.lean && !s.lift;
        el.style.translate = still ? "" : `${(s.dx + s.lean * 7).toFixed(2)}px ${s.dy.toFixed(2)}px`;
        el.style.rotate = s.lean ? `${(s.lean * 1.4).toFixed(3)}deg` : "";
        el.style.scale = s.lift ? `${(1 + s.lift * 0.05).toFixed(4)}` : "";
        if (s.lift) el.style.setProperty("--up", s.lift.toFixed(3)); // hunny.css: the shadow under a book that is up
        else el.style.removeProperty("--up");
      };
      s.x = new Spring(0, (v) => ((s.dx = v), paint()));
      s.y = new Spring(0, (v) => ((s.dy = v), paint()));
      s.k = new Spring(0, (v) => ((s.lean = v), paint()));
      s.up = new Spring(0, (v) => ((s.lift = v), paint()));
      moves.set(el, (m = s));
    }
    return m;
  };
  const cardsOf = (s: HTMLElement) => [...s.querySelectorAll<HTMLElement>(o.card)];
  /** Where an element lies in the scroller's content, from layout alone (offset*): no transform, no scroll and no
   *  spring still in flight can bend it. (getBoundingClientRect would read a pressed book at its pressed size.) */
  const box = (el: HTMLElement): Slot => {
    let l = 0, t = 0;
    for (let n: HTMLElement | null = el; n && n !== sc; n = n.offsetParent as HTMLElement | null) {
      l += n.offsetLeft;
      t += n.offsetTop;
    }
    return { el, l, t, r: l + el.offsetWidth, b: t + el.offsetHeight };
  };
  /** The finger in that same space. */
  const at = () => {
    const r = sc.getBoundingClientRect();
    return { x: fx - r.left - sc.clientLeft + sc.scrollLeft, y: fy - r.top - sc.clientTop + sc.scrollTop };
  };

  // ---- the hold ----
  const down = (e: PointerEvent) => {
    if (id !== -1 || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    const c = (e.target as HTMLElement).closest<HTMLElement>(o.card);
    if (!c || !sc.contains(c) || performance.now() - scrolled < 150 || o.can?.() === false) return;
    id = e.pointerId;
    card = c;
    x0 = fx = e.clientX;
    y0 = fy = e.clientY;
    tr.reset();
    clearTimeout(holdT);
    // a mouse has no scroll to tell from a drag: it lifts on the move (below). A finger or a pen rests first.
    if (e.pointerType !== "mouse") holdT = window.setTimeout(() => lift(e.pointerType), HOLD);
  };
  const moved = (x: number, y: number) => {
    fx = x;
    fy = y;
    tr.add(fx, fy);
    follow();
    hover();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (lifted) return byTouch ? undefined : moved(e.clientX, e.clientY);
    fx = e.clientX;
    fy = e.clientY;
    if (Math.hypot(fx - x0, fy - y0) < SLOP) return;
    if (e.pointerType === "mouse" && e.buttons === 1) return lift("mouse");
    quit(); // the shelf's scroll, or nothing: not ours
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (!lifted) return quit(); // a tap: the native click opens the book
    if (byTouch) return; // the touch's own end lets it go
    swallow = performance.now() + 400;
    drop();
  };
  const cancel = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (!lifted) return quit(); // the browser took the touch for its scroll
    if (byTouch) return; // the pointer is gone, the finger is not: the touch carries on
    home(); // the system took it: settle back, a cancel is not a release
  };
  const quit = () => {
    clearTimeout(holdT);
    id = -1;
    card = null;
  };

  // ---- the lift ----
  function lift(kind: string) {
    if (!card || lifted) return;
    if (o.can?.() === false) return quit();
    lifted = true;
    byTouch = kind === "touch" && tid !== -1;
    try {
      card.setPointerCapture(id); // a mouse that leaves the shelf is still ours; a finger already is
    } catch {}
    scroll0 = sc.scrollTop;
    // the shelf as it rests, measured once: the hit test reads this, never the books as they lean (no feedback)
    // (a section is caught over all of itself, heading included: one with no books in it is else a thin thing to hit)
    secs = [...sc.querySelectorAll<HTMLElement>(o.section)].map((el) => {
      const b = box(el);
      const z = o.zone ? el.closest<HTMLElement>(o.zone) : null;
      const zb = z ? box(z) : b;
      return { ...b, t: Math.min(b.t, zb.t), b: Math.max(b.b, zb.b), slots: cardsOf(el).map(box) };
    });
    maxScroll = Math.max(0, sc.scrollHeight - sc.clientHeight);
    const f = o.fresh ? sc.querySelector<HTMLElement>(o.fresh) : null;
    fresh = f ? box(f) : null;
    card.classList.add("lifted");
    sc.classList.add("dragging");
    mv(card).up.to(1, SPRINGS.lively);
    o.onLift?.(card);
    last = performance.now();
    yLift = fy;
    armT = armB = false;
    raf = requestAnimationFrame(tick);
    if (kind === "mouse") follow();
    hover();
  }
  const follow = () => {
    if (!card) return;
    const m = mv(card);
    m.x.jump(fx - x0);
    m.y.jump(fy - y0 + (sc.scrollTop - scroll0)); // the book rides the shelf's scroll: give that back
  };

  // ---- where the finger is: which section, which gap ----
  function find(): Gap {
    const { x, y } = at();
    if (fresh && x >= fresh.l && x <= fresh.r && y >= fresh.t && y <= fresh.b) return { kind: "new" };
    let best: Sec | null = null;
    let bd = 48; // how far outside a section still counts as it
    for (const s of secs) {
      const d = y < s.t ? s.t - y : y > s.b ? y - s.b : 0;
      if (d < bd) {
        best = s;
        bd = d;
      }
    }
    // past the last section there is only the shelf's foot, and over the first only its head: those are theirs
    if (!best && secs.length) {
      if (y > secs[secs.length - 1].b) best = secs[secs.length - 1];
      else if (y < secs[0].t) best = secs[0];
    }
    if (!best) return null;
    const slots = best.slots;
    const from = slots.findIndex((s) => s.el === card);
    let i = slots.length;
    if (slots.length) {
      // the row the finger is in (or nearest to), then the first book in it whose middle is past the finger
      let row = slots[0];
      let rd = Infinity;
      for (const s of slots) {
        const d = y < s.t ? s.t - y : y > s.b ? y - s.b : 0;
        if (d < rd) {
          row = s;
          rd = d;
        }
      }
      const inRow = slots.filter((s) => sameRow(s, row.t));
      const hit = inRow.find((s) => x < (s.l + s.r) / 2);
      i = hit ? slots.indexOf(hit) : slots.indexOf(inRow[inRow.length - 1]) + 1;
      rowT = row.t;
    }
    // counted without the lifted book; either side of its own place is home
    if (from !== -1 && i > from) i--;
    return { kind: "gap", section: best.el, index: i };
  }
  const sameRow = (s: Slot, top: number) => top > s.t - (s.b - s.t) / 2 && top < (s.t + s.b) / 2;
  const same = (a: Gap, b: Gap) => a === b || (!!a && !!b && a.kind === b.kind && (a.kind === "new" || (a.section === (b as typeof a).section && a.index === (b as typeof a).index)));
  /** Whether a gap is the lifted book's own place: letting go there changes nothing. */
  const isHome = (g: Gap) => {
    if (!g || g.kind !== "gap") return false;
    const sec = secs.find((s) => s.el === g.section);
    return !!sec && sec.slots.findIndex((s) => s.el === card) === g.index;
  };
  function hover() {
    const g = find();
    if (same(g, gap) && rowT === gapRow) return;
    const changed = !same(g, gap);
    lean(gap, 0);
    gap = g;
    gapRow = rowT;
    lean(gap, 1);
    if (changed) o.onHover?.(gap, card!);
  }
  /** The two books either side of a gap lean apart and wobble (on), or stand back up (off). They do not make room. */
  function lean(g: Gap, on: 0 | 1) {
    if (!g || g.kind !== "gap" || isHome(g)) return;
    const sec = secs.find((s) => s.el === g.section);
    if (!sec) return;
    const rest = sec.slots.filter((s) => s.el !== card);
    const before = rest[g.index - 1];
    const after = rest[g.index];
    const how = on ? WIGGLE : SPRINGS.soft;
    // only the books in the finger's row: a gap at a row's end is also the next row's start, and that one stays put
    if (before && sameRow(before, gapRow)) mv(before.el).k.to(-on, how);
    if (after && sameRow(after, gapRow)) mv(after.el).k.to(on, how);
  }

  // ---- the shelf scrolls when the book is held near its top or bottom ----
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const r = sc.getBoundingClientRect();
    const top = r.top + (o.inset?.top ?? 0);
    const bot = r.bottom - (o.inset?.bottom ?? 0);
    // a book lifted where it lies, near the top or the dock, must not send the shelf running: an edge is live once
    // the finger has been clear of it, or has gone on toward it
    const inT = fy < top + EDGE;
    const inB = fy > bot - EDGE;
    if (!inT || fy < yLift - 16) armT = true;
    if (!inB || fy > yLift + 16) armB = true;
    let v = 0;
    if (inT && armT) v = -Math.min(1, (top + EDGE - fy) / EDGE);
    else if (inB && armB) v = Math.min(1, (fy - (bot - EDGE)) / EDGE);
    if (!v) return;
    const before = sc.scrollTop;
    // eased: slow at the zone's rim, 900 px/s at the edge. Never past the shelf's own end: the lifted book hangs
    // below it as it is carried down, and the browser counts that as more to scroll
    sc.scrollTop = Math.min(Math.max(maxScroll, before), before + v * Math.abs(v) * 900 * dt);
    if (sc.scrollTop !== before) {
      follow();
      hover();
    }
  }

  // ---- the release ----
  /** Whatever `run` moves in the document, everything on the shelf glides from where it was drawn to where it lies. */
  function settle(run: () => void, v = { x: 0, y: 0 }) {
    const books = secs.flatMap((s) => s.slots.map((q) => q.el));
    const others = o.also ? [...sc.querySelectorAll<HTMLElement>(o.also)] : [];
    const all = [...books, ...others];
    const first = new Map(all.map((el) => [el, el.getBoundingClientRect()]));
    lean(gap, 0);
    run();
    for (const el of all) {
      if (!el.isConnected) continue;
      const m = mv(el);
      // where it is drawn now, less where it lies now: measured with its own offsets off
      const keep = [el.style.translate, el.style.rotate, el.style.scale];
      el.style.translate = el.style.rotate = el.style.scale = "";
      const b = el.getBoundingClientRect();
      [el.style.translate, el.style.rotate, el.style.scale] = keep;
      const a = first.get(el)!;
      if (!a.width && !a.height) continue; // it was not there to be seen: it has nowhere to come from
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const mine = el === card;
      if (!mine && Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && !m.x.moving && !m.y.moving) continue;
      m.x.jump(dx);
      m.y.jump(dy);
      m.x.to(0, { ...SPRINGS.lively, velocity: mine ? v.x * 1000 : 0 });
      m.y.to(0, { ...SPRINGS.lively, velocity: mine ? v.y * 1000 : 0 });
    }
  }
  function end() {
    const c = card!;
    cancelAnimationFrame(raf);
    raf = 0;
    lifted = false;
    byTouch = false;
    sc.classList.remove("dragging");
    mv(c).up.to(0, SPRINGS.settle, () => c.classList.remove("lifted"));
    try {
      c.releasePointerCapture(id);
    } catch {}
    gap = null;
    quit();
  }
  function drop() {
    const g = gap;
    const c = card!;
    const v = tr.velocity();
    const stay = !g || isHome(g);
    settle(() => {
      if (!stay) o.onDrop(c, g!);
    }, v);
    o.onHover?.(null, c);
    end();
  }
  function home() {
    settle(() => {});
    o.onHover?.(null, card!);
    end();
  }

  // ---- the finger itself ----
  // A lifted book follows the touch, not the pointer made from it: where a browser takes the pointer away for a
  // scroll of its own (pointercancel), the touch still reports, and the book is not dropped half way.
  // The move listener is there before any touch begins, and not passive: one added once the finger is down is too
  // late to stop the scroll.
  const touchOf = (list: TouchList) => {
    for (let i = 0; i < list.length; i++) if (list[i].identifier === tid) return list[i];
    return null;
  };
  const touchstart = (e: TouchEvent) => {
    if (e.touches.length === 1) tid = e.changedTouches[0].identifier;
  };
  const touchmove = (e: TouchEvent) => {
    if (!lifted) return;
    if (e.cancelable) e.preventDefault();
    const t = byTouch ? touchOf(e.touches) : null;
    if (t) moved(t.clientX, t.clientY);
  };
  const touchend = (e: TouchEvent) => {
    if (!touchOf(e.changedTouches)) return;
    tid = -1;
    if (!lifted || !byTouch) return;
    swallow = performance.now() + 400;
    drop();
  };
  const touchcancel = (e: TouchEvent) => {
    if (!touchOf(e.changedTouches)) return;
    tid = -1;
    if (lifted && byTouch) home();
  };
  const menu = (e: Event) => {
    if ((e.target as HTMLElement).closest?.(o.card)) e.preventDefault();
  };
  const click = (e: MouseEvent) => {
    if (performance.now() < swallow) {
      swallow = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  };
  const onScroll = () => {
    if (!lifted) scrolled = performance.now();
  };
  const key = (e: KeyboardEvent) => {
    if (lifted && e.key === "Escape") home();
  };
  const away = () => {
    if (lifted) home();
    else quit();
  };
  sc.addEventListener("pointerdown", down);
  sc.addEventListener("pointermove", move);
  sc.addEventListener("pointerup", up);
  sc.addEventListener("pointercancel", cancel);
  sc.addEventListener("touchstart", touchstart, { passive: true });
  sc.addEventListener("touchmove", touchmove, { passive: false });
  sc.addEventListener("touchend", touchend);
  sc.addEventListener("touchcancel", touchcancel);
  sc.addEventListener("scroll", onScroll, { passive: true });
  sc.addEventListener("contextmenu", menu);
  sc.addEventListener("dragstart", menu);
  sc.addEventListener("click", click, true);
  window.addEventListener("keydown", key);
  window.addEventListener("blur", away);
  return () => {
    away();
    sc.removeEventListener("pointerdown", down);
    sc.removeEventListener("pointermove", move);
    sc.removeEventListener("pointerup", up);
    sc.removeEventListener("pointercancel", cancel);
    sc.removeEventListener("touchstart", touchstart);
    sc.removeEventListener("touchmove", touchmove);
    sc.removeEventListener("touchend", touchend);
    sc.removeEventListener("touchcancel", touchcancel);
    sc.removeEventListener("scroll", onScroll);
    sc.removeEventListener("contextmenu", menu);
    sc.removeEventListener("dragstart", menu);
    sc.removeEventListener("click", click, true);
    window.removeEventListener("keydown", key);
    window.removeEventListener("blur", away);
  };
}
