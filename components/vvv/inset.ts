"use client";

import { useLayoutEffect, useState } from "react";
import { watchVvvInset } from "./measure";

// The measuring is in a file of its own, with nothing else to load, so that a page which is not a scroller (Axis
// Cube's canvas) can sit in the same place as a Vvv without taking the scroller and its animation library with it.
// components/vvv/Vvv.tsx uses it and exports it too. The measure itself is plain DOM, in ./measure.

/**
 * Where the frame sits. Top (vvs): the status bar (safe-area top) + gutter;
 * `sat` is the status bar alone, for vvt's content. Bottom:
 * Safari's bar + gutter, where the bar is the largest of what the small and
 * dynamic viewports and the visual viewport leave out of the large one, or the
 * home indicator (safe-area bottom) when there is no bar. Re-measured on
 * resize and as the visual viewport changes.
 */
export function useVvvInset(gutter = 6) {
  const [inset, setInset] = useState({ top: gutter, bottom: gutter, sat: 0 });
  useLayoutEffect(() => watchVvvInset(gutter, setInset), [gutter]);
  return inset;
}
