// Where a vvv frame sits, measured with plain DOM and nothing else to load: useVvvInset (./inset) wraps it for
// React, and mountVvv (./plain) for a page that isn't React (Beehive, whose artifact runs the same code).

export type VvvInset = { top: number; bottom: number; sat: number };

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
    const bar = Math.max(0, L - svh.getBoundingClientRect().height, L - dvh.getBoundingClientRect().height, L - seen);
    onChange({ top: Math.round(sat + gutter), bottom: Math.round(Math.max(bar, sab) + gutter), sat: Math.round(sat) });
  };
  measure();
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  return () => {
    window.removeEventListener("resize", measure);
    window.visualViewport?.removeEventListener("resize", measure);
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
  const emit = () => {
    const c = Math.round(Math.max(seen, vv));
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
  return () => {
    io?.disconnect();
    window.visualViewport?.removeEventListener("scroll", fromViewport);
    window.visualViewport?.removeEventListener("resize", fromViewport);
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
