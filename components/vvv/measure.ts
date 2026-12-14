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
    // a keyboard is not a bar: what the visual viewport leaves out counts only while nothing is being typed in, and
    // only as far as a bar could reach (`holdVvv`)
    const short = L - seen;
    const bar = Math.max(0, L - svh.getBoundingClientRect().height, L - dvh.getBoundingClientRect().height, short <= BAR_MAX && !typingNow() ? short : 0);
    onChange({ top: Math.round(sat + gutter), bottom: Math.round(Math.max(bar, sab) + gutter), sat: Math.round(sat) });
  };
  measure();
  // the keyboard going down sends its last resize before the focus has gone: measure again once it has settled
  let later = 0;
  const onFocus = () => {
    clearTimeout(later);
    measure();
    later = window.setTimeout(measure, 450);
  };
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  return () => {
    clearTimeout(later);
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
  // out of sight while words are typed, so nothing is cut.
  const own = typeof window !== "undefined" && window.top === window;
  const emit = () => {
    const c = own && typingNow() ? 0 : Math.round(Math.max(seen, vv));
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
 * and the frame went with it: cut at the top, or shrunk to a strip above the keys. While words are typed in a page of
 * its own, the ground (the fixed black page the frame sits on) is put back down by as far as the page was slid, so
 * the frame stays exactly where it was and the keyboard goes over its foot. `onKeyboard` is told how much of the
 * ground's foot the keyboard covers (0 when it is down), for whatever scrolls in the frame to make room and keep the
 * line being typed above it. Returns the stop.
 */
export function holdVvv(ground: HTMLElement, onKeyboard?: (covered: number) => void): () => void {
  if (typeof window === "undefined" || window.top !== window) return () => undefined;
  let off = -1;
  let kb = -1;
  const apply = () => {
    const v = window.visualViewport;
    const typing = !!v && typingNow();
    const o = typing ? Math.max(0, Math.round(v!.offsetTop)) : 0;
    if (o !== off) {
      off = o;
      ground.style.translate = o ? `0 ${o}px` : "";
    }
    const k = typing ? Math.max(0, Math.round(ground.offsetHeight - v!.height)) : 0;
    if (k !== kb) {
      kb = k;
      onKeyboard?.(k);
    }
  };
  let later = 0;
  const onFocus = () => {
    clearTimeout(later);
    window.setTimeout(apply, 0);
    later = window.setTimeout(apply, 450);
  };
  apply();
  window.visualViewport?.addEventListener("scroll", apply);
  window.visualViewport?.addEventListener("resize", apply);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  return () => {
    clearTimeout(later);
    window.visualViewport?.removeEventListener("scroll", apply);
    window.visualViewport?.removeEventListener("resize", apply);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("focusout", onFocus);
    ground.style.translate = "";
  };
}
