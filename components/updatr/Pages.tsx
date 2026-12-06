"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useScroll, type MotionValue } from "motion/react";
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
  className = "",
  children,
}: {
  id: string;
  /** What the home square names. */
  name: string;
  tab: string;
  folio: string;
  tall?: boolean;
  className?: string;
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
      className={`relative snap-start ${tall ? "min-h-[var(--page-h,100svh)]" : "h-[var(--page-h,100svh)] overflow-clip"} ${className}`}
    >
      <PageProgress.Provider value={tall ? null : scrollYProgress}>
        <PageLeave.Provider value={tall ? null : leaving}>{children}</PageLeave.Provider>
      </PageProgress.Provider>
      {tall ? <Stops target={ref} /> : null}
    </section>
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
