"use client";

import { useEffect, useRef } from "react";

/** Mounts the page from components/babychain/mount.ts, the same code the artifact runs. Client-side only: the live chain needs WebCrypto. */
export function Babychain({ version }: { version?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./mount").then(({ mountBabychain }) => {
      if (!gone && root.current) stop = mountBabychain(root.current, { version, logUrl: "/ad/babychain/changelog" });
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [version]);
  return <div ref={root} />;
}
