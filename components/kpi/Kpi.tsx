"use client";

import { useEffect, useRef } from "react";

/** Mounts the page from lib/kpi/app.js, the same code the artifact runs. The seal reader loads when Sellos opens. */
export function Kpi({ version }: { version?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/lib/kpi/app.js").then(({ mountKpi }) => {
      if (!gone && root.current)
        stop = mountKpi(root.current, { assetBase: "/ad/kpi/", ocrBase: "/ad/kpi/ocr/", version, logUrl: "/ad/kpi/changelog" });
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [version]);
  return <div ref={root} />;
}
