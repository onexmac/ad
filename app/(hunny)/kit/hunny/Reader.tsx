"use client";

import { useEffect, useRef } from "react";
import type { Book } from "@/lib/hunny/book";
import type { Popular } from "@/lib/hunny/popular";
import { mountHunny } from "@/lib/hunny/reader";

/** The reader is plain DOM on its own springs (lib/hunny/reader.ts); React only gives it a place to live. */
export function Reader({ books, popular, stamps, version }: { books: Book[]; popular: Popular; stamps: Record<string, string>; version: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    return mountHunny(ref.current, { books, popular, base: "/kit/hunny/img/", stamps, version, logUrl: "/kit/hunny/changelog", paceUrl: "/kit/hunny/pace" });
  }, [books, popular, stamps, version]);
  return <div ref={ref} />;
}
