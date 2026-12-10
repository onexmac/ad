"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { animate, motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { frameRef, snapRoot, viewHeight } from "@/lib/updatr/scroller";
import { useFrame } from "./Frame";

/*
 * The magazine as pages. Every section is one frame tall (the vvt frame,
 * components/updatr/Frame.tsx: --page-h; 100svh where there is no frame) and
 * the frame snaps to them (mandatory snap, turned on by useSnapPages): a
 * flick lands on a page with the browser's own momentum, and nothing else
 * about scrolling changes, so the edge pulls, the scroll-linked blocks and
 * the strips work as before.
 *
 * A page that can run longer than a screen (Watching, the archive, the
 * colophon) is `tall`: it grows with its content and carries stops of its own,
 * one screen apart and one where its end meets the bottom of the screen, so a
 * long list is paged through instead of trapping or skipping.
 */

/*
 * A ground bleeds (Marcos, 7 Dec: "when there's a different bg color like the
 * light bg, it should bleed into the next screen until the elements of that
 * one go over as it fades out"). Where two pages stand on different grounds,
 * no edge of colour travels up the screen between them: the ground of the
 * page being left runs on into the one arriving, and fades to that page's own
 * as its pieces come over it. What still shows of the page being left fades
 * with it, so the screen is one ground for the whole turn.
 *
 * Each page carries its neighbours' grounds as layers under what it holds
 * (`before`, `after`: their ground classes, given only where they differ from
 * its own). The one before it is all there as the page comes in and gone by
 * BLEED_TO of its arrival; the one after it comes over the same share of the
 * next page's arrival. Mixed alike on both sides of the seam, they meet
 * without an edge.
 */
const BLEED_FROM = 0.1;
const BLEED_TO = 0.66;
/** How much of the arriving page's ground shows, by how far the page has come. */
const bled = (p: number) => {
  const t = Math.max(0, Math.min(1, (p - BLEED_FROM) / (BLEED_TO - BLEED_FROM)));
  return t * t * (3 - 2 * t);
};

function Bleed({ target, ground, edge }: { target: RefObject<HTMLElement | null>; ground: string; edge: "before" | "after" }) {
  const container = useFrame();
  // Before: this page's own arrival. After: the next one's, which starts as this page's end meets the screen's (a tall page's last screen).
  const { scrollYProgress } = useScroll({ container, target, offset: edge === "before" ? ["start end", "start start"] : ["end end", "end start"] });
  const opacity = useTransform(scrollYProgress, (p) => (edge === "before" ? 1 - bled(p) : bled(p)));
  return <motion.div aria-hidden data-bleed={edge} className={`pointer-events-none absolute inset-0 -z-10 ${ground}`} style={{ opacity }} />;
}

/** 0 as a page's top enters at the bottom of the screen, 1 once it has landed at the top. */
const PageProgress = createContext<MotionValue<number> | null>(null);

/** The progress of the page this block sits on (null outside a page, or on a tall one). */
export const usePageProgress = () => useContext(PageProgress);

/** 0 while a page stands at the top of the screen (or below it), 1 once it has gone up past it. */
const PageLeave = createContext<MotionValue<number> | null>(null);

/** How far the page this block sits on has left by the top (null outside a page, or on a tall one). */
export const usePageLeave = () => useContext(PageLeave);

export function Page({
  id,
  name,
  tab,
  folio,
  tall = false,
  screens,
  className = "",
  before,
  after,
  children,
}: {
  id: string;
  /** What the home square names. */
  name: string;
  tab: string;
  folio: string;
  tall?: boolean;
  /**
   * Exactly this many screens tall, and paged strictly: a stop at each
   * screen's top and none between (Marcos, 10 Dec: "Sliding down doesn't
   * paginate to the text part, it only slides like 1/4"). A snap area taller
   * than the screen lets the browser come to rest anywhere inside it, so such
   * a page is no snap area itself, only its stops are.
   */
  screens?: number;
  className?: string;
  /** The ground classes of the pages before and after this one, where theirs is another ground (see above). */
  before?: string;
  after?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const container = useFrame();
  const { scrollYProgress } = useScroll({ container, target: ref, offset: ["start end", "start start"] });
  const { scrollYProgress: leaving } = useScroll({ container, target: ref, offset: ["start start", "end start"] });
  return (
    <section
      ref={ref}
      id={id}
      data-section={name}
      data-tab={tab}
      data-folio={folio}
      className={`relative isolate ${screens ? "overflow-clip" : `snap-start ${tall ? "min-h-[var(--page-h,100svh)]" : "h-[var(--page-h,100svh)] overflow-clip"}`} ${className}`}
      style={screens ? { height: `calc(var(--page-h, 100svh) * ${screens})` } : undefined}
    >
      {before ? <Bleed target={ref} ground={before} edge="before" /> : null}
      {after ? <Bleed target={ref} ground={after} edge="after" /> : null}
      <PageProgress.Provider value={tall || screens ? null : scrollYProgress}>
        <PageLeave.Provider value={tall || screens ? null : leaving}>{children}</PageLeave.Provider>
      </PageProgress.Provider>
      {screens ? <ScreenStops n={screens} /> : tall ? <Stops target={ref} /> : null}
    </section>
  );
}

/** A page of whole screens: a stop at each screen's top; a slide can't pass the ones inside it, so each lands on the next screen of the piece. */
function ScreenStops({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} aria-hidden className={`pointer-events-none absolute inset-x-0 h-px snap-start ${i ? "snap-always" : ""}`} style={{ top: `calc(var(--page-h, 100svh) * ${i})` }} />
      ))}
    </>
  );
}

/** Extra snap stops inside a tall page: a frame apart, and one where its end meets the frame's bottom. */
function Stops({ target }: { target: RefObject<HTMLElement | null> }) {
  const [stops, setStops] = useState<number[]>([]);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    // A page's height in pixels: the frame's, or 100svh (the bars-out height) where there is none.
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;top:0;left:0;width:1px;height:var(--page-h,100svh);visibility:hidden;pointer-events:none";
    el.appendChild(probe);
    const measure = () => {
      const h = probe.getBoundingClientRect().height || viewHeight();
      const end = el.offsetHeight - h;
      const out: number[] = [];
      for (let y = h; y < end - h * 0.25; y += h) out.push(Math.round(y));
      if (end > h * 0.25) out.push(Math.round(end));
      setStops((prev) => (prev.length === out.length && prev.every((v, i) => v === out[i]) ? prev : out));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      probe.remove();
    };
  }, [target]);
  return (
    <>
      {stops.map((y) => (
        <div key={y} aria-hidden className="pointer-events-none absolute inset-x-0 h-px snap-start" style={{ top: y }} />
      ))}
    </>
  );
}

/** Mandatory snap on the frame (or the document) while the magazine is up, and its guard (below). */
export function useSnapPages() {
  useEffect(() => {
    const root = snapRoot();
    root.classList.add("updatr-snap");
    const unguard = guardSnap();
    return () => {
      unguard();
      root.classList.remove("updatr-snap", "updatr-snap-off");
    };
  }, []);
}

/** When the snap was last turned off by a jump or a scrub (performance.now()). */
let snapOffAt = 0;

/**
 * Snap off for the length of an animated jump: every scrollTo of a spring's
 * frames would otherwise be snapped to the nearest page. The jump lands on a
 * page, so turning it back on moves nothing.
 */
export function snapOff(off: boolean) {
  if (off) snapOffAt = performance.now();
  snapRoot().classList.toggle("updatr-snap-off", off);
}

/*
 * The snap's guard. A page must come to rest on its stop, never between two
 * (Marcos, 10 Dec, Next up resting some 150 pt past its top, its first card
 * gone small and faded as a leaving page's pieces are: "Still happens, it's a
 * timing thing I think"). Mandatory snap should see to it, but the frame can
 * stop between stops: a flick whose momentum ends while the snap is off (a
 * jump, a scrub, a pull), the snap turned back on at rest (WebKit doesn't snap
 * again when it is), or the pages above changing height under a page at rest.
 * So once the frame has been still for a moment with no finger on it, and
 * nothing has the snap off on purpose, a frame off its stops is carried to
 * the nearest one on a spring. A page taller than the screen may rest
 * anywhere inside it, as the snap lets it. A snap left off at rest with no
 * finger down was left by mistake, and goes back on.
 */
/** Still this long (ms), with no finger down, before the guard looks. */
const SNAP_IDLE = 240;
/** The snap off this long (ms) at rest with no finger down was left off by mistake. */
const SNAP_STALE = 1200;
/** Off a stop by more than this (px) is off it. */
const SNAP_SLOP = 2;
/** The carry: the jumps' own settle. */
const SNAP_CARRY = { type: "spring", stiffness: 110, damping: 17.8, mass: 1 } as const;

/** What the guard did, newest first, for the lab's bench (MagazineScreen's FrameErrorsReadout). */
export const snapMends: { at: number; from: number; to: number; stale: boolean }[] = [];

/** Where the frame may rest: its stops, and the spans inside pages taller than it. */
function restsOf(f: HTMLElement) {
  const origin = f.getBoundingClientRect().top - f.scrollTop;
  const view = f.clientHeight;
  const stops = [0, Math.max(0, f.scrollHeight - view)];
  const spans: [number, number][] = [];
  // A page's own stop, and the stops inside a page; never a strip's cards (their scroller is not the frame).
  for (const el of f.querySelectorAll<HTMLElement>("section.snap-start, section > .snap-start")) {
    const r = el.getBoundingClientRect();
    const top = r.top - origin;
    stops.push(top);
    if (el.tagName === "SECTION" && r.height > view + SNAP_SLOP) spans.push([top, top + r.height - view]);
  }
  return { stops, spans };
}

function guardSnap() {
  const f = frameRef.current;
  if (!f) return () => {};
  let fingers = 0;
  let timer = 0;
  let carry: (() => void) | null = null;
  const later = (ms = SNAP_IDLE) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(look, ms);
  };
  function look() {
    timer = 0;
    if (fingers > 0 || carry) return;
    const root = snapRoot();
    if (!root.classList.contains("updatr-snap")) return;
    // Held off on purpose: an open article or screen, a pull or the calendar.
    if (f!.style.overflowY === "hidden" || f!.style.scrollSnapType === "none") return;
    let stale = false;
    if (root.classList.contains("updatr-snap-off")) {
      const since = performance.now() - snapOffAt;
      if (since < SNAP_STALE) return later(SNAP_STALE - since);
      root.classList.remove("updatr-snap-off");
      stale = true;
    }
    const y = f!.scrollTop;
    const { stops, spans } = restsOf(f!);
    if (spans.some(([a, b]) => y >= a - SNAP_SLOP && y <= b + SNAP_SLOP)) return;
    let to = stops[0];
    for (const s of stops) if (Math.abs(s - y) < Math.abs(to - y)) to = s;
    if (Math.abs(to - y) <= SNAP_SLOP) return;
    snapMends.unshift({ at: Date.now(), from: Math.round(y), to: Math.round(to), stale });
    snapMends.length = Math.min(snapMends.length, 20);
    // Carried with the snap off, so its frames aren't snapped on the way; on again once it lands.
    root.classList.add("updatr-snap-off");
    const done = () => {
      carry = null;
      root.classList.remove("updatr-snap-off");
    };
    const ctl = animate(y, to, { ...SNAP_CARRY, onUpdate: (v) => f!.scrollTo({ top: v, left: 0, behavior: "instant" }), onComplete: done });
    carry = () => {
      ctl.stop();
      done();
    };
  }
  const onScroll = () => {
    if (!carry) later();
  };
  const onTouch = (e: TouchEvent) => {
    fingers = e.touches.length;
    if (fingers) {
      // A finger takes over at once.
      carry?.();
      window.clearTimeout(timer);
    } else later();
  };
  const onWheel = () => carry?.();
  const ro = new ResizeObserver(() => later());
  ro.observe(f);
  if (f.firstElementChild) ro.observe(f.firstElementChild);
  f.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("touchstart", onTouch, { passive: true, capture: true });
  window.addEventListener("touchend", onTouch, { passive: true, capture: true });
  window.addEventListener("touchcancel", onTouch, { passive: true, capture: true });
  window.addEventListener("wheel", onWheel, { passive: true });
  return () => {
    window.clearTimeout(timer);
    carry?.();
    ro.disconnect();
    f.removeEventListener("scroll", onScroll);
    window.removeEventListener("touchstart", onTouch, true);
    window.removeEventListener("touchend", onTouch, true);
    window.removeEventListener("touchcancel", onTouch, true);
    window.removeEventListener("wheel", onWheel);
  };
}
