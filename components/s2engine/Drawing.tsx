"use client";

import { useCallback, useEffect, useState } from "react";
import { mountDrawing } from "@/lib/s2engine/drawing";
import { Changes } from "./Changes";

/**
 * The drawing as HTML (drawing.html), with its tables and motion mounted once it is in the document. The version in
 * the title block's REV cell opens the list of changes.
 */
export function Drawing({ html }: { html: string }) {
  const [log, setLog] = useState(false);
  const close = useCallback(() => setLog(false), []);

  useEffect(() => mountDrawing(), []);

  useEffect(() => {
    const open = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("[data-ver]")) setLog(true);
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);

  return (
    <>
      <div id="s2page" dangerouslySetInnerHTML={{ __html: html }} />
      <Changes open={log} onClose={close} />
    </>
  );
}
