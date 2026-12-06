"use client";

import { useCallback, useEffect, useState } from "react";
import { labelStacks, mountFigure } from "@/lib/eukaryote/figure";
import { Changes } from "./Changes";

/**
 * The essay as Marcos wrote it: the article's HTML, Figure 1 mounted on it once it is in the document, and the
 * footer with the version, quiet, which opens the list of changes.
 */
export function Essay({ html, version }: { html: string; version: string }) {
  const [log, setLog] = useState(false);
  const close = useCallback(() => setLog(false), []);

  useEffect(() => {
    labelStacks();
    mountFigure();
  }, []);

  return (
    <>
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />
      <footer className="band">
        <div className="col note eu-foot">
          <span>Marcos · diciembre de 2026</span>
          {version && (
            <button type="button" className="eu-ver" onClick={() => setLog(true)} aria-label={`Versión ${version}: lista de cambios`}>
              v{version}
            </button>
          )}
        </div>
      </footer>
      <Changes open={log} onClose={close} />
    </>
  );
}
