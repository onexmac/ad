"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { snapRoot, viewHeight } from "@/lib/updatr/scroller";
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

/** Mandatory snap on the frame (or the document) while the magazine is up. */
export function useSnapPages() {
  useEffect(() => {
    const root = snapRoot();
    root.classList.add("updatr-snap");
    return () => root.classList.remove("updatr-snap", "updatr-snap-off");
  }, []);
}

/**
 * Snap off for the length of an animated jump: every scrollTo of a spring's
 * frames would otherwise be snapped to the nearest page. The jump lands on a
 * page, so turning it back on moves nothing.
 */
export function snapOff(off: boolean) {
  snapRoot().classList.toggle("updatr-snap-off", off);
}
