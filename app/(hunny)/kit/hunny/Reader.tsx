"use client";

import { useEffect, useRef } from "react";
import type { ShelfBook } from "@/lib/hunny/parts";
import { mountHunny } from "@/lib/hunny/reader";

/** The reader is plain DOM on its own springs (lib/hunny/reader.ts); React only gives it a place to live. */
export function Reader({ shelf, version }: { shelf: ShelfBook[]; version: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    // (every address the site gives carries its file's version: the books and the drawings are kept on the device)
    return mountHunny(ref.current, { shelf, base: "/kit/hunny/img/", fonts: "/kit/hunny/fonts/", keep: true, version, logUrl: "/kit/hunny/changelog", paceUrl: "/kit/hunny/pace" });
  }, [shelf, version]);
  return <div ref={ref} />;
}
