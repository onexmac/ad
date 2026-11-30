"use client";

import { useCallback, useState } from "react";
import { N_BODY, WORDMARK_N } from "@/lib/noticss/wordmark";

/*
 * A picture's place. Until the picture is in, and for good if it never comes
 * (a linked photo can disappear), its place shows the paper's N, white, on
 * blue-grey: a skeleton with a soft sheen running across it while it loads.
 * The picture then fades in over it (at once if it was already there).
 *
 * The N is just the wordmark's N, its hooked curl included, centred on its
 * core (N_BODY.centre: the stems, serifs and the thick head, not the curl's
 * hairline), the way the icon centres it (Principles 8, core).
 */

export type ShotState = "loading" | "ready" | "failed";

/** The picture's state, for one <img>: its ref (bind), its handlers, and whether it fades in. */
export function useShot(src: string | null | undefined) {
  const [s, setS] = useState<{ src: typeof src; state: ShotState; fade: boolean }>({ src, state: "loading", fade: true });
  // A new picture starts over.
  const cur = s.src === src ? s : { src, state: "loading" as const, fade: true };
  if (cur !== s) setS(cur);
  // Already there when drawn (cached, or loaded before the page woke): no fade.
  const bind = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !img.complete) return;
      const state: ShotState = img.naturalWidth > 0 ? "ready" : "failed";
      setS((p) => (p.src === src && p.state === "loading" ? { src, state, fade: false } : p));
    },
    [src],
  );
  const onLoad = () => setS((p) => (p.state === "loading" ? { ...p, state: "ready" } : p));
  const onError = () => setS((p) => ({ ...p, state: "failed" }));
  return {
    state: cur.state,
    ready: cur.state === "ready",
    failed: cur.state === "failed",
    /** The <img>'s ref: a picture already there counts at once. */
    bind,
    onLoad,
    onError,
    /** For the <img>: hidden until it is in, then faded in (or shown at once). */
    imgClass: `${cur.state === "ready" ? "opacity-100" : "opacity-0"} ${cur.fade ? "transition-opacity duration-300 ease-out" : ""}`,
  };
}

/** The N's drawing, its core at the middle of the box (the curl runs out to the left, past it). */
const [CX, CY] = N_BODY.centre;
const HALF_W = CX - WORDMARK_N.box[0] + 4;
const HALF_H = Math.max(CY - WORDMARK_N.box[1], WORDMARK_N.box[1] + WORDMARK_N.box[3] - CY) + 4;
const VIEW = `${CX - HALF_W} ${CY - HALF_H} ${2 * HALF_W} ${2 * HALF_H}`;

/**
 * The skeleton under a picture: blue-grey, the white N at its middle, and the
 * sheen while it loads. `size` is the N's height as a share of the place's
 * shorter side; `at` moves its centre (a cover's picture is mostly under the
 * title and the tray, so its N sits in the open part).
 */
export function ShotGround({
  state,
  size = 0.22,
  max = 96,
  at = "50% 50%",
  className = "",
}: {
  state: ShotState;
  size?: number;
  max?: number;
  at?: string;
  className?: string;
}) {
  const [left, top] = at.split(" ");
  return (
    <div aria-hidden className={`nx-shot pointer-events-none absolute inset-0 overflow-hidden bg-shot [container-type:size] ${state === "loading" ? "nx-shot-loading" : ""} ${className}`}>
      <svg
        viewBox={VIEW}
        className="absolute text-shot-mark"
        style={{
          left,
          top,
          height: `min(${size * 100}cqmin, ${max}px)`,
          aspectRatio: `${2 * HALF_W} / ${2 * HALF_H}`,
          transform: "translate(-50%, -50%)",
          overflow: "visible",
        }}
      >
        <path d={WORDMARK_N.d} fill="currentColor" fillRule="evenodd" />
      </svg>
    </div>
  );
}
