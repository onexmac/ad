"use client";

import { useCallback, useState } from "react";
import { Vvs } from "@/components/vvv/Vvv";
import { Changes } from "./Changes";

/**
 * Hello World: one panel in a vvs, the words on its core, and the version, quiet, at the panel's bottom right. A tap
 * on the version opens the list of changes. The frame is the panel's radius plus the gutter (22 + 6 = 28: harmonics,
 * solved for the outer), as on the portal's indices.
 */
export function Hello({ version }: { version: string }) {
  const [log, setLog] = useState(false);
  const close = useCallback(() => setLog(false), []);

  return (
    <Vvs radius={28} gutter={6} maxWidth={460} className="hw-deck">
      <main className="hw-main">
        <section className="hw-panel">
          <p className="hw-word" lang="en">hello world</p>
          {version && (
            <button type="button" className="hw-ver" onClick={() => setLog(true)} aria-label={`Versión ${version}: lista de cambios`}>
              VER <b>{version}</b>
            </button>
          )}
        </section>
      </main>
      <Changes open={log} onClose={close} />
    </Vvs>
  );
}
