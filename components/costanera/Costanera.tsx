"use client";

import { useEffect, useRef } from "react";

/** Mounts the game from lib/costanera/app.js, the same code the artifact runs. three.js loads with it, client-side only. */
export function Costanera() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/lib/costanera/app.js").then(({ mountCostanera }) => {
      if (!gone && root.current) stop = mountCostanera(root.current);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return <div ref={root} />;
}
