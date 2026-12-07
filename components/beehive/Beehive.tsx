"use client";

import { useEffect, useRef } from "react";

/** Mounts the page from lib/beehive/app.js, the same code the artifact runs. three.js loads with it, client-side only. */
export function Beehive({ version }: { version?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/lib/beehive/app.js").then(({ mountBeehive }) => {
      if (!gone && root.current) stop = mountBeehive(root.current, { sketchBase: "/ad/beehive/", version, logUrl: "/ad/beehive/changelog" });
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [version]);
  return <div ref={root} />;
}
