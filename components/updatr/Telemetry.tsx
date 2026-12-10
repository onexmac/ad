"use client";

import type { Item } from "@/data/updatr/types";
import { useMix } from "@/lib/updatr/mix";
import { WEIGHTS, telemetryLog, useTaste, type Logged } from "@/lib/updatr/taste";

const pc = (share: number) => `${Math.round(share * 100)}%`;
/** One entry's line: read (the story, opened) · forward · stayed (on its page). */
const said = (e: Logged) =>
  [e.opened || e.share ? `Read ${e.share ? pc(e.share) : "—"}` : "", e.forward ? "Fwd" : "", e.stay ? `Stay ${pc(e.stay)}` : ""].filter(Boolean).join(" · ");

/**
 * The workshop's readout of the telemetry (lib/updatr/telemetry.ts), on
 * eva01's colophon: the weights, the mix, and the entries the reader opened,
 * brought forward or stayed on here, newest first: the share of the story
 * taken in, and the share taken in on its page. A bench tool: it stays in the
 * lab.
 */
export function TelemetryReadout({ lookup }: { lookup: (id: string) => Item | undefined }) {
  useTaste();
  const log = telemetryLog().slice(0, 8);
  const pts = (w: number) => Math.round(w * 30);
  const mix = useMix();
  return (
    <div className="mt-6 border-t border-ink pt-3">
      <div className="flex items-baseline justify-between">
        <span className="u-part text-[14px] font-medium">Telemetry</span>
        <span className="mono text-ink-soft">Bench</span>
      </div>
      <p className="mono mt-2 text-ink-soft">
        Likes {pts(WEIGHTS.verdict)} · Opens {pts(WEIGHTS.open)} · Read {pts(WEIGHTS.time)} · Forward {pts(WEIGHTS.forward)} · Stay {pts(WEIGHTS.stay)} · Mix {mix.watched}:{mix.sources}:
        {mix.random}
      </p>
      {log.length ? (
        <ol className="mt-3">
          {log.map((e) => (
            <li key={e.id} className="flex items-baseline justify-between gap-3 border-t border-rule py-2 text-[13px] leading-tight">
              <span className="min-w-0 truncate">{lookup(e.id)?.title ?? e.id}</span>
              <span className="mono shrink-0 text-ink-soft">{said(e)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mono mt-3 text-ink-faint">Open a story, bring one forward or stay on one: it shows here, with its shares.</p>
      )}
    </div>
  );
}
