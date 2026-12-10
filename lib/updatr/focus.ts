"use client";

import { useLayoutEffect, type RefObject } from "react";
import type { Focus } from "@/data/updatr/types";

/*
 * Where a picture is held when its box crops it (object-fit: cover). Marcos,
 * 10 Dec: "Don't crop faces on posts": a tall photo in a wide plate was cut
 * on its middle, through the face. The run finds each picture's faces and
 * keeps the point to hold in view, its `focus` (scripts/updatr/faces.mjs).
 *
 * The focus is the picture's object-position, in percent: the point at x, y
 * of the picture sits at x, y of the box. So it is always in view, whatever
 * the box's shape, and the same value holds as the picture flies from its
 * plate to its article and back (one element, carried). Without a focus (an
 * older edition's picture), a tall picture is held from its top once its
 * size is known, and any other is centred, as the browser does.
 */

const pct = (v: number) => `${Math.round(Math.min(1, Math.max(0, v)) * 1000) / 10}%`;

/** The object-position for a focus; undefined without one (the browser's centre, until `holdLoaded`). */
export const holdAt = (focus?: Focus) => (focus ? `${pct(focus.x)} ${pct(focus.y)}` : undefined);

/** The object-position of a tall picture without a focus: held from its top. */
export const TOP = "50% 0%";

/**
 * A picture without a focus, once loaded: taller than wide, it is held from
 * its top; otherwise centred. Written straight to the element, in its load
 * event, so it lands before the picture is first painted.
 */
export function holdLoaded(img: HTMLImageElement, focus?: Focus) {
  if (focus || !img.naturalWidth || !img.naturalHeight) return;
  img.style.objectPosition = img.naturalHeight > img.naturalWidth ? TOP : "";
}

/**
 * For a picture that was loaded before the page came alive (its load event
 * came before React listened): held as `holdLoaded` would, before paint.
 */
export function useHoldLoaded(ref: RefObject<HTMLImageElement | null>, focus: Focus | undefined, src: string | null | undefined) {
  const fx = focus?.x;
  const fy = focus?.y;
  useLayoutEffect(() => {
    const img = ref.current;
    if (img && img.complete) holdLoaded(img, fx === undefined || fy === undefined ? undefined : { x: fx, y: fy });
  }, [ref, fx, fy, src]);
}
