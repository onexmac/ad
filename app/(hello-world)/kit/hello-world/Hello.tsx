"use client";

import { useCallback, useState } from "react";
import { Vvs } from "@/components/vvv/Vvv";
import { harmonics } from "@/lib/harmonics";
import { Changes } from "./Changes";

/** The panel's radius, and how far the version sits from the panel's bottom and right edges (globals.css). */
const PANEL = 22;
const VER_INSET = 6;
/** The version's corner toward the panel's: drawn from the panel's curve, the same gap on both axes (22 − 6 = 16). */
const VER_CORNER = `${harmonics(PANEL, VER_INSET, 8)}px`;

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
            <button type="button" className="hw-ver" style={{ borderBottomRightRadius: VER_CORNER }} onClick={() => setLog(true)} aria-label={`Versión ${version}: lista de cambios`}>
              VER <b>{version}</b>
            </button>
          )}
        </section>
      </main>
      <Changes open={log} onClose={close} />
    </Vvs>
  );
}
