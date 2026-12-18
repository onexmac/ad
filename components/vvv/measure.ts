// Where a vvv frame sits, measured with plain DOM and nothing else to load: useVvvInset (./inset) wraps it for
// React, and mountVvv (./plain) for a page that isn't React (Beehive, whose artifact runs the same code).

export type VvvInset = { top: number; bottom: number; sat: number };

/** The most a browser's own bar can take off the bottom of the screen; anything shorter by more is a keyboard. */
export const BAR_MAX = 150;
/** Words are being typed in: a field, or text that can be changed where it stands. */
export function typingNow(): boolean {
  const a = typeof document === "undefined" ? null : document.activeElement;
  return a instanceof HTMLElement && (a.isContentEditable || a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT");
}

// When a field last took or lost the focus: a keyboard comes up or goes down over the next moment, and the visual
// viewport shrinks or grows through every height in between. Nothing measured in that moment is a bar.
let focusAt = -1e9;
let focusWatched = false;
/** How long after a field takes or loses the focus a keyboard may still be on its way. */
export const KB_SETTLE = 1200;
/** A keyboard is up, or on its way up or down (Marcos, 18 Dec: "Pulling up the keyboard makes the vvv flicker"). */
export function keyboardNear(): boolean {
  if (!focusWatched && typeof document !== "undefined") {
    focusWatched = true;
    const on = () => (focusAt = performance.now());
    document.addEventListener("focusin", on, true);
    document.addEventListener("focusout", on, true);
  }
  return typingNow() || performance.now() - focusAt < KB_SETTLE;
}

/**
 * Top (vvs): the status bar (safe-area top) + gutter; `sat` is the status bar alone, for vvt's content. Bottom:
 * Safari's bar + gutter, where the bar is the largest of what the small and dynamic viewports and the visual
 * viewport leave out of the large one, or the home indicator (safe-area bottom) when there is no bar. Calls
 * `onChange` now and again on resize and as the visual viewport changes; returns the stop.
 */
export function watchVvvInset(gutter: number, onChange: (inset: VvvInset) => void): () => void {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;" +
    "padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  const lvh = document.createElement("div");
  const svh = document.createElement("div");
  const dvh = document.createElement("div");
  for (const [el, h] of [[lvh, "100lvh"], [svh, "100svh"], [dvh, "100dvh"]] as const) {
    el.style.cssText = `position:fixed;left:0;top:0;width:0;height:${h};visibility:hidden;pointer-events:none`;
    document.body.appendChild(el);
  }
  document.body.appendChild(probe);
  const measure = () => {
    const cs = getComputedStyle(probe);
    const sat = parseFloat(cs.paddingTop) || 0;
    const sab = parseFloat(cs.paddingBottom) || 0;
    const L = lvh.getBoundingClientRect().height;
    const seen = window.visualViewport?.height ?? window.innerHeight;
    // a keyboard is not a bar: what the visual viewport leaves out counts only while no keyboard is up or on its way
    // (`keyboardNear`: going down, it passed through bar-sized heights and the frame's foot jumped up and back), and
    // only as far as a bar could reach (`holdVvv`)
    const short = L - seen;
    const bar = Math.max(0, L - svh.getBoundingClientRect().height, L - dvh.getBoundingClientRect().height, short <= BAR_MAX && !keyboardNear() ? short : 0);
    onChange({ top: Math.round(sat + gutter), bottom: Math.round(Math.max(bar, sab) + gutter), sat: Math.round(sat) });
  };
  measure();
  // the keyboard going down sends its last resize before the focus has gone: measure again once it has settled
  let later = 0;
  let settled = 0;
  const onFocus = () => {
    clearTimeout(later);
    clearTimeout(settled);
    measure();
    later = window.setTimeout(measure, 450);
    settled = window.setTimeout(measure, KB_SETTLE + 50);
  };
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  return () => {
    clearTimeout(later);
    clearTimeout(settled);
    window.removeEventListener("resize", measure);
    window.visualViewport?.removeEventListener("resize", measure);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("focusout", onFocus);
    for (const el of [probe, lvh, svh, dvh]) el.remove();
  };
}

/**
 * How much of a frame's top is out of sight: slid up under whatever stands above the page, as a phone's keyboard
 * slides it (Marcos, 14 Dec, a screenshot of a reader cut flat under the Claude app's bar: "Improve vvv so it stays
 * detached from this. See how it looks cropped at the top."). Read two ways: the visual viewport's top, for a page of
 * its own (Safari); and what of the frame's ground the screen still shows (an IntersectionObserver), which also sees a page slid
 * inside the page it is framed in, as Claude's artifact viewer frames one. Calls `onChange` with the pixels out of
 * sight (0: all of it shows) each time that changes; returns the stop. The frame then clips its own top that far down
 * plus its gutter, with its own curve, so it stays whole: `vvvClip`.
 */
export function watchVvvCut(frame: HTMLElement, onChange: (cut: number) => void): () => void {
  let seen = 0;
  let vv = 0;
  let last = -1;
  // A page of its own (not framed in another) holds its frame still under a keyboard (`holdVvv`): nothing of it goes
  // out of sight, so nothing is cut.
  const own = typeof window !== "undefined" && window.top === window;
  // (and not only while typing: as the keyboard goes down the page slides back, and a cut drawn for that moment
  // flickered the frame's top)
  const emit = () => {
    const c = own ? 0 : Math.round(Math.max(seen, vv));
    if (c === last) return;
    last = c;
    onChange(c);
  };
  const fromViewport = () => {
    const v = window.visualViewport;
    vv = v && v.offsetTop > 1 ? Math.max(0, v.offsetTop - frame.getBoundingClientRect().top) : 0;
    emit();
  };
  // What shows is read off the black ground the frame sits on, never the frame: a browser counts an element's own clip
  // path in what of it shows, and the frame's clip is what this moves.
  const ground = frame.parentElement ?? frame;
  const io =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(
          (es) => {
            const e = es[es.length - 1];
            const hid = e.intersectionRatio > 0 ? Math.max(0, e.intersectionRect.top - e.boundingClientRect.top) : 0;
            seen = Math.max(0, hid - (frame.getBoundingClientRect().top - e.boundingClientRect.top));
            emit();
          },
          // fine steps, so the clip follows the slide closely (a ground 800 tall: 4 px a step)
          { threshold: Array.from({ length: 201 }, (_, i) => i / 200) },
        )
      : null;
  io?.observe(ground);
  window.visualViewport?.addEventListener("scroll", fromViewport);
  window.visualViewport?.addEventListener("resize", fromViewport);
  const onFocus = () => window.setTimeout(emit, 0);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  return () => {
    io?.disconnect();
    window.visualViewport?.removeEventListener("scroll", fromViewport);
    window.visualViewport?.removeEventListener("resize", fromViewport);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("focusout", onFocus);
  };
}

/**
 * The frame's clip path: its curve on every corner (vvt: the bottom ones only), and, while a keyboard has slid its top
 * out of sight (`cut`, from watchVvvCut), its top drawn again below the cut, a gutter of black under it and the
 * frame's own curve, vvt's too, so the frame never shows cropped flat.
 */
export function vvvClip(radius: number, tall: boolean, cut = 0, gutter = 6): string {
  if (cut > 0) return `inset(${Math.round(cut + gutter)}px 0 0 0 round ${radius}px)`;
  return tall ? `inset(0 round 0 0 ${radius}px ${radius}px)` : `inset(0 round ${radius}px)`;
}

/**
 * A keyboard never moves, shrinks or cuts a vvv frame (Marcos, 14 Dec: "the keyboard shrinking the vignette should be
 * something that cannot happen on vvv"). The phone slides the page up under a keyboard to show the line being typed,
 * and the frame went with it: cut at the top, or shrunk to a strip above the keys. In a page of its own, the ground
 * (the fixed black page the frame sits on) is put back down by as far as the page is slid, so the frame stays exactly
 * where it was and the keyboard goes over its foot. `onKeyboard` is told how much of the ground's foot the keyboard
 * covers (0 when it is down), for whatever scrolls in the frame to make room and keep the line being typed above it.
 * Returns the stop.
 *
 * It flickered (Marcos, 18 Dec: "Pulling up the keyboard makes the vvv flicker. It's not the first time"): the slide
 * was put back only while words were typed, and only when the phone said it had slid. The keyboard going down lets go
 * of the typing first and slides the page back after, so the ground jumped up and came down again; and the phone
 * slides in steps it reports late, so the ground trailed it. Now any slide is put back, typing or not (a page that is
 * not zoomed is never slid otherwise), and while a keyboard is near (`keyboardNear`) the slide is read every frame.
 * The slide itself is mostly never made: a tap that would bring a keyboard up over the line it lands on scrolls the
 * words up first (`calmTaps`), and the phone, finding the line in sight, slides nothing.
 */
export function holdVvv(ground: HTMLElement, onKeyboard?: (covered: number) => void): () => void {
  if (typeof window === "undefined" || window.top !== window) return () => undefined;
  let off = -1;
  let kb = -1;
  const apply = () => {
    const v = window.visualViewport;
    // pinched in, the page is meant to be moved about: it is left as the phone has it
    const plain = !!v && Math.abs(v.scale - 1) < 0.01;
    const o = plain ? Math.max(0, Math.round(v!.offsetTop)) : 0;
    if (o !== off) {
      off = o;
      ground.style.translate = o ? `0 ${o}px` : "";
    }
    const k = plain && typingNow() ? Math.max(0, Math.round(ground.offsetHeight - v!.height)) : 0;
    if (k !== kb) {
      kb = k;
      onKeyboard?.(k);
    }
  };
  // every frame while a keyboard is near, so the ground moves in the same frame as the page under it
  let raf = 0;
  const follow = () => {
    apply();
    raf = keyboardNear() || off > 0 ? requestAnimationFrame(follow) : 0;
  };
  const wake = () => {
    apply();
    if (!raf) raf = requestAnimationFrame(follow);
  };
  apply();
  window.visualViewport?.addEventListener("scroll", wake);
  window.visualViewport?.addEventListener("resize", wake);
  document.addEventListener("focusin", wake);
  document.addEventListener("focusout", wake);
  return () => {
    cancelAnimationFrame(raf);
    window.visualViewport?.removeEventListener("scroll", wake);
    window.visualViewport?.removeEventListener("resize", wake);
    document.removeEventListener("focusin", wake);
    document.removeEventListener("focusout", wake);
    ground.style.translate = "";
  };
}

/** Where the top of a keyboard came to last time, from the top of the screen; a guess before any has come up. */
let kbTopSeen = 0;
const kbTop = () => {
  const v = window.visualViewport;
  if (v && typingNow() && window.innerHeight - v.height > BAR_MAX) kbTopSeen = v.height;
  return kbTopSeen || Math.round(window.innerHeight * 0.5);
};

/**
 * A tap that brings a keyboard up does not slide the page (Marcos, 18 Dec, the vvv flickering as the keyboard came
 * up). The phone slides the page whenever the line a tap lands on would end up under the keyboard; the frame is put
 * back (`holdVvv`), but the slide and its putting back cannot be one frame. So a tap on words that can be typed in,
 * not typed in yet, low enough to be covered: the caret is set where the finger landed, the words are scrolled up so
 * that line stands well above where the keyboard will reach (`room` is told how much room the words may need under
 * them first, or says no, for words that do not scroll), and the words take the focus without being scrolled to. The phone finds the line in sight and slides
 * nothing. A tap high on the screen, a hold, a drag, and every tap once words are being typed are the phone's own.
 * Returns the stop.
 */
export function calmTaps(area: HTMLElement, scroller: HTMLElement, room?: (px: number) => boolean | void): () => void {
  if (typeof window === "undefined" || window.top !== window) return () => undefined;
  let t: { id: number; x: number; y: number; at: number } | null = null;
  const ac = new AbortController();
  const o = { signal: ac.signal };
  area.addEventListener(
    "touchstart",
    (e) => {
      const p = e.changedTouches[0];
      t = e.touches.length === 1 && !typingNow() ? { id: p.identifier, x: p.clientX, y: p.clientY, at: e.timeStamp } : null;
    },
    { ...o, passive: true },
  );
  area.addEventListener(
    "touchmove",
    (e) => {
      const p = t && [...e.changedTouches].find((x) => x.identifier === t!.id);
      if (p && Math.hypot(p.clientX - t!.x, p.clientY - t!.y) > 10) t = null;
    },
    { ...o, passive: true },
  );
  area.addEventListener(
    "touchend",
    (e) => {
      const p = t && [...e.changedTouches].find((x) => x.identifier === t!.id);
      const s = t;
      t = null;
      if (!p || !s || e.timeStamp - s.at > 500 || e.defaultPrevented || typingNow()) return;
      const el = e.target instanceof Element ? (e.target.closest("[contenteditable]") as HTMLElement | null) : null;
      if (!el || !el.isContentEditable || !area.contains(el)) return;
      const top = kbTop();
      if (s.y < top - 72) return; // it lands in sight of the keyboard: nothing slides
      const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
      let r: Range | null = null;
      if (typeof d.caretRangeFromPoint === "function") r = d.caretRangeFromPoint(s.x, s.y);
      else if (typeof d.caretPositionFromPoint === "function") {
        const c = d.caretPositionFromPoint(s.x, s.y);
        if (c) {
          r = document.createRange();
          r.setStart(c.offsetNode, c.offset);
        }
      }
      if (!r || !el.contains(r.startContainer)) return;
      // (a page that does not scroll this way, a book laid in pages: `room` says no, and the tap is the phone's)
      if (room?.(Math.max(0, window.innerHeight - top)) === false) return;
      e.preventDefault();
      const want = Math.round(top * 0.45); // where the line is set: under halfway to the keyboard's top
      scroller.scrollTop += s.y - want;
      el.focus({ preventScroll: true });
      r.collapse(true);
      const sl = window.getSelection();
      sl?.removeAllRanges();
      sl?.addRange(r);
    },
    { ...o, passive: false },
  );
  return () => ac.abort();
}
