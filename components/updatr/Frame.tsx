"use client";

import { createContext, useContext, useLayoutEffect, type ReactNode, type RefObject } from "react";
import { useVvvInset } from "@/components/vvv/inset";
import { frameRef } from "@/lib/updatr/scroller";

/*
 * The issue in a vvt (the repo's CLAUDE.md, "vvv"; docs/ux-playbook.md): a
 * frame on a black screen that runs from the top of the screen, with no top
 * curve, so the page shows around the Dynamic Island, down to just above
 * Safari's bar or the home indicator, where its corners round. Beyond it,
 * black. The document never scrolls: the frame does, page by page
 * (components/updatr/Pages.tsx), and everything that reads the scroll reads
 * it through lib/updatr/scroller.ts.
 *
 * Its own box rather than <Vvt>: every page draws behind the status bar and
 * keeps its head below it (the pages' own --sat padding), so a page is the
 * frame's full height and each one lands at the frame's top. <Vvt> starts the
 * content below the status bar, which on a paged issue left a band of the
 * page before showing above each page.
 *
 * What sits over the issue (an article, the past editions, the next issue
 * loading) takes the frame's box too: `u-framed` (globals.css). The home
 * square sits in the frame's lower right corner and follows its curve.
 */

/** The frame's bottom corners. */
export const FRAME_R = 28;
/** Black between the frame and Safari's bar or the home indicator. */
const GUTTER = 6;

const FrameContext = createContext<RefObject<HTMLDivElement | null> | undefined>(undefined);

/** The frame's scroller, as `container` for useScroll; undefined outside the magazine (the window scrolls there). */
export const useFrame = () => useContext(FrameContext);

/** Everything that belongs to the framed issue, inside the frame or over it. */
export function FrameScope({ children }: { children: ReactNode }) {
  return <FrameContext.Provider value={frameRef}>{children}</FrameContext.Provider>;
}

export function Frame({ children }: { children: ReactNode }) {
  const inset = useVvvInset(GUTTER);

  // Where the frame ends and how it rounds, for the frame, its pages and what sits over it.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.style.setProperty("--frame-b", `${inset.bottom}px`);
    html.style.setProperty("--frame-r", `${FRAME_R}px`);
    html.style.setProperty("--frame-w", "520px");
  }, [inset.bottom]);

  // The document behind the frame never scrolls or bounces.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = [html.style.overflow, html.style.overscrollBehavior, body.style.overflow] as const;
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    return () => {
      [html.style.overflow, html.style.overscrollBehavior, body.style.overflow] = prev;
      html.style.removeProperty("--frame-b");
      html.style.removeProperty("--frame-r");
      html.style.removeProperty("--frame-w");
    };
  }, []);

  return (
    <div className="u-frame-ground">
      <div ref={frameRef} data-vvv className="u-frame">
        {children}
      </div>
    </div>
  );
}
