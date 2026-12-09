"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A picture that failed on the device tries once more through our own
 * server (app/(updatr)/kit/updatr/img), before its place shows the title
 * instead (Marcos, 9 Dec, a Latest page of three blank plates: "Blank.
 * Why?"). The photo check fetched them all at the run; the phone's own fetch
 * can still fail: a dropped connection while a page loads its pictures, or a
 * site's firewall turning the phone away. One failure used to blank the
 * picture for good.
 */
export const viaUs = (url: string) => `/kit/updatr/img?u=${encodeURIComponent(url)}`;

/**
 * The address to show for `src`, the error handler that steps to the next
 * one, the ref for the <img>, and whether all have failed.
 */
export function usePicture(src: string | null | undefined) {
  const [step, setStep] = useState<{ of: string | null | undefined; n: number }>({ of: src, n: 0 });
  // A new picture starts over: a place that failed for one never blanks the next.
  const n = step.of === src ? step.n : 0;
  const shown = !src ? null : n === 0 ? src : n === 1 && /^https?:\/\//.test(src) ? viaUs(src) : null;
  const ref = useRef<HTMLImageElement>(null);
  // React hears no error from before the page came alive: a first address
  // that failed while it hydrated is found broken here, and steps on.
  useEffect(() => {
    const el = ref.current;
    if (n === 0 && shown && el && el.complete && el.naturalWidth === 0) setStep({ of: src, n: 1 });
  }, [n, shown, src]);
  return {
    src: shown,
    failed: !!src && shown === null,
    onError: () => setStep({ of: src, n: n + 1 }),
    ref,
  };
}
