"use client";

import type { Item } from "@/data/updatr/types";
import { useMix } from "@/lib/updatr/mix";
import { WEIGHTS, telemetryLog, useTaste } from "@/lib/updatr/taste";

/**
 * The workshop's readout of the telemetry (lib/updatr/telemetry.ts), on
 * eva01's colophon: the weights, the mix, and the stories the reader opened
 * here, newest first, with the share of each taken in. A bench tool: it stays
 * in the lab.
 */
export function TelemetryReadout({ lookup }: { lookup: (id: string) => Item | undefined }) {
  useTaste();
  const log = telemetryLog().slice(0, 8);
  const pts = (w: number) => Math.round(w * 30);
  const mix = useMix();
  return (
    <div className="mt-6 border-t border-ink pt-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[14px] font-medium">Telemetry</span>
        <span className="mono text-ink-soft">Bench</span>
      </div>
      <p className="mono mt-2 text-ink-soft">
        Likes {pts(WEIGHTS.verdict)} · Opens {pts(WEIGHTS.open)} · Time {pts(WEIGHTS.time)}, as a share of each story · Mix {mix.watched}:{mix.sources}:{mix.random}
      </p>
      {log.length ? (
        <ol className="mt-3">
          {log.map((e) => (
            <li key={e.id} className="flex items-baseline justify-between gap-3 border-t border-rule py-2 text-[13px] leading-tight">
              <span className="min-w-0 truncate">{lookup(e.id)?.title ?? e.id}</span>
              <span className="mono shrink-0 text-ink-soft">{e.share ? `${Math.round(e.share * 100)}%` : "Opened"}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mono mt-3 text-ink-faint">Open a story: it shows here, and its share once it closes.</p>
      )}
    </div>
  );
}
