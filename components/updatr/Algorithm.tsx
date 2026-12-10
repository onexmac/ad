"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { harmonics } from "@/lib/harmonics";
import { pad } from "@/lib/updatr/format";
import { STEP, setMix, useMix, type Parts } from "@/lib/updatr/mix";
import { DEFAULT_MIX, randomOf } from "@/lib/updatr/syncState";
import { topTopics, useTaste } from "@/lib/updatr/taste";

/*
 * The algorithm's slider (Marcos, 7 Dec, with a HUD for reference: "after
 * watching add a slider for the algorithm … Minus and plus on the other end
 * sliding your finger on the bars also works"). A panel of three rows of
 * segmented bars, a bar to five points: Watched and Sources, each with its
 * minus and plus at the bars' far end, and Random, the pool, which holds what
 * the other two leave (lib/updatr/mix.ts). Points taken from a row go to the
 * pool; a row only grows by what the pool holds. A finger on the bars sets
 * the row where it is. Each row says how many stories its part gives: in a
 * day's edition, the ones it has; in an older week's, the ones this mix would
 * give it. Under Random, the topics it searches for.
 *
 * In the look's own colours: lit bars in the ink, Random's in the accent,
 * unlit ones in the steel. What s2 really used in the edition that is open
 * sits beside what is set (Marcos, 9 Dec: "faint orange fill the real amount
 * of bars the random was used on each edition. So we have what we set and
 * what was really used by s2"): each row says its share, and Random's bars
 * past its setting fill in the accent, faint, as far as the edition took it.
 */

const BARS = 100 / STEP;
/** Bars in a group: the track reads in quarters. */
const GROUP = 5;
/** The panel: its corner and its padding (its border is a hairline). */
const PANEL_R = 16;
const PANEL_PAD = 16;
/** A key's own corner: far from the panel's. */
const KEY_R = 6;
/** A topic is a pill: at least as round as the panel's corner asks of what sits in it (harmonics). */
const TOPIC_H = Math.max(22, 2 * harmonics(PANEL_R, 1 + PANEL_PAD));

type Row = "watched" | "sources";

export function AlgorithmPanel({ stories, used }: { stories: (m: Parts) => Parts; used?: Parts | null }) {
  const mix = useMix();
  // The edition's own stories, part by part, as points of a hundred (a day's edition only: an older week has no run to read).
  const total = used ? used.watched + used.sources + used.random : 0;
  const real = used && total ? { watched: Math.round((100 * used.watched) / total), sources: Math.round((100 * used.sources) / total), random: Math.round((100 * used.random) / total) } : null;
  useTaste();
  const topics = topTopics(6);
  // A day's edition counts its own stories (the mix steers the next run, not this one); an older week, what the mix would give it.
  const shown = used ?? stories(mix);
  const changed = mix.watched !== DEFAULT_MIX.watched || mix.sources !== DEFAULT_MIX.sources;

  /** A row set to `v` (whole bars), never past what it has plus the pool. */
  const set = (row: Row, v: number) => {
    const max = mix[row] + mix.random;
    const next = Math.max(0, Math.min(max, Math.round(v / STEP) * STEP));
    if (next === mix[row]) return;
    haptic.select();
    if (row === "watched") setMix(next, mix.sources);
    else setMix(mix.watched, next);
  };

  return (
    <>
      <div className="u-hud mt-6 border border-rule-soft" style={{ borderRadius: PANEL_R, padding: PANEL_PAD }}>
        <div className="u-hud-rail">
          <span className="u-hud-label">Mix</span>
          <span className="u-hud-line" />
          {changed ? (
            <button
              type="button"
              onClick={() => {
                haptic.select();
                setMix(DEFAULT_MIX.watched, DEFAULT_MIX.sources);
              }}
              className="mono -my-2 shrink-0 py-2 text-ink"
            >
              Reset
            </button>
          ) : (
            <span className="mono shrink-0 text-ink-faint">Default</span>
          )}
        </div>
        <Bars name="Watched" value={mix.watched} stories={shown.watched} mark={DEFAULT_MIX.watched} onSet={(v) => set("watched", v)} room={mix.random} used={real?.watched} />
        <Bars name="Sources" value={mix.sources} stories={shown.sources} mark={DEFAULT_MIX.sources} onSet={(v) => set("sources", v)} room={mix.random} used={real?.sources} />
        <Bars name="Random" value={mix.random} stories={shown.random} mark={randomOf(DEFAULT_MIX)} used={real?.random} hot />

        <div className="u-hud-rail mt-5">
          <span className="u-hud-label">Topics</span>
          <span className="u-hud-line" />
          <span className="mono shrink-0 text-ink-faint">Any top source</span>
        </div>
        {topics.length ? (
          <ul className="mt-[10px] flex flex-wrap gap-[6px]">
            {topics.map((t) => (
              <li
                key={t}
                className="mono flex items-center rounded-full border border-rule-soft px-[10px] text-[11px] text-ink"
                style={{ height: TOPIC_H }}
              >
                {t}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mono mt-[10px] text-ink-faint">What you like, follow and open: its topics show here.</p>
        )}
      </div>
      <p className="mono mt-4 text-ink-faint">
        {real
          ? "The stories and Used: what s2 really gave this edition. Faint bars: Random past your setting, filling in for the parts that came up short. A change counts from the next run."
          : "Counts from your next visit. Random's stories come with the next daily run."}
      </p>
    </>
  );
}

/**
 * One row: its name and points, then the bars, and at their far end the
 * minus and plus (or, for the pool, its name). A finger on the bars sets the
 * row to where it is, and dragging follows it.
 */
function Bars({
  name,
  value,
  stories,
  mark,
  onSet,
  room = 0,
  used,
  hot = false,
}: {
  name: string;
  value: number;
  /** How many stories the row's part gives at this mix. */
  stories: number;
  /** Where the default sits, marked above the bars. */
  mark?: number;
  onSet?: (v: number) => void;
  /** What the pool holds: the most this row can grow. */
  room?: number;
  /** What s2 really gave this part in the edition that is open, in points of a hundred. */
  used?: number;
  hot?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const lit = value / STEP;
  // Random's bars as far as the edition took it: the faint fill past what is set.
  const took = hot && used !== undefined ? Math.round(used / STEP) : 0;
  const at = (x: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || !r.width) return value;
    // The bar under the finger is lit: past a bar's left edge, it counts.
    return Math.ceil(Math.max(0, Math.min(1, (x - r.left) / r.width)) * BARS) * STEP;
  };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!onSet) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    onSet(at(e.clientX));
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (onSet && e.currentTarget.hasPointerCapture(e.pointerId)) onSet(at(e.clientX));
  };

  return (
    <div className="mt-4">
      <div className="flex items-baseline gap-3">
        <span className={`u-hud-label ${hot ? "text-accent" : ""}`}>{name}</span>
        <span className="mono min-w-0 flex-1 truncate text-ink-soft">
          {pad(stories)} {stories === 1 ? "story" : "stories"}
        </span>
        {used !== undefined ? <span className={`mono shrink-0 ${hot ? "u-hud-used" : "text-ink-faint"}`}>Used {pad(used)}%</span> : null}
        <span className={`u-hud-value ${hot ? "text-accent" : ""}`}>
          {pad(value)}
          <span className="mono ml-[2px] text-[10px] text-ink-soft">%</span>
        </span>
      </div>
      <div className="mt-[10px] flex items-center gap-3">
        <div
          className={`u-hud-hit ${onSet ? "" : "pointer-events-none"}`}
          onPointerDown={down}
          onPointerMove={move}
          role={onSet ? "slider" : undefined}
          aria-label={onSet ? name : undefined}
          aria-valuemin={onSet ? 0 : undefined}
          aria-valuemax={onSet ? value + room : undefined}
          aria-valuenow={onSet ? value : undefined}
          tabIndex={onSet ? 0 : undefined}
          onKeyDown={(e) => {
            if (!onSet) return;
            if (e.key === "ArrowRight" || e.key === "ArrowUp") onSet(value + STEP);
            else if (e.key === "ArrowLeft" || e.key === "ArrowDown") onSet(value - STEP);
            else return;
            e.preventDefault();
          }}
        >
          <div ref={track} className="u-hud-track">
            {Array.from({ length: BARS / GROUP }, (_, g) => (
              <div key={g} className="u-hud-group">
                {Array.from({ length: GROUP }, (_, j) => {
                  const i = g * GROUP + j;
                  return (
                    <span key={j} className={`u-hud-bar ${i < lit ? (hot ? "u-hud-bar-hot" : "u-hud-bar-on") : i < took ? "u-hud-bar-used" : ""}`}>
                      {mark !== undefined && mark > 0 && i === mark / STEP - 1 ? <span className="u-hud-mark" aria-hidden /> : null}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        {onSet ? (
          <div className="flex shrink-0 gap-[6px]">
            <Key label={`Less ${name}`} off={value <= 0} onPress={() => onSet(value - STEP)} minus />
            <Key label={`More ${name}`} off={room <= 0 || value >= 100} onPress={() => onSet(value + STEP)} />
          </div>
        ) : (
          <span className="u-hud-pool mono text-accent">Pool</span>
        )}
      </div>
    </div>
  );
}

function Key({ label, off, onPress, minus = false }: { label: string; off: boolean; onPress: () => void; minus?: boolean }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-disabled={off}
      onClick={() => {
        if (off) {
          haptic.error();
          return;
        }
        onPress();
      }}
      whileTap={off ? undefined : { scale: 0.9 }}
      transition={springs.popping}
      className={`u-hud-key ${off ? "text-ink-faint" : "text-ink"}`}
      style={{ borderRadius: KEY_R, WebkitTapHighlightColor: "transparent" }}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
        <path d={minus ? "M1 6H11" : "M1 6H11M6 1V11"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" fill="none" />
      </svg>
    </motion.button>
  );
}
