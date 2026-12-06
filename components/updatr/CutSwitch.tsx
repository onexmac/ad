"use client";

import { useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { CUTS, PREVIEW, firstLook, type Look } from "@/lib/updatr/lab";

const KEY = "updatr:cut";
/** Does this build carry the cuts? The app and its workshop do; a lab in a look of its own does not. */
export const HAS_CUTS = CUTS.some((c) => c.look === firstLook);

const lookOf = (id: string | null | undefined) => CUTS.find((c) => c.id === id?.toUpperCase())?.look ?? null;

// The cut on screen: the reader's last choice on this device, else the first.
// A preview's own start, `?cut=b`, opens on that cut, to check one.
let current: Look | null = null;
const listeners = new Set<() => void>();
function snapshot(): Look {
  if (current) return current;
  let kept: string | null = null;
  try {
    kept = localStorage.getItem(KEY);
  } catch {
    // A private window: the choice lasts as long as the page.
  }
  const asked = PREVIEW ? new URLSearchParams(location.search).get("cut") : null;
  current = (HAS_CUTS && (lookOf(asked) ?? lookOf(kept))) || firstLook;
  return current;
}
function pick(look: Look) {
  current = look;
  try {
    localStorage.setItem(KEY, CUTS.find((c) => c.look === look)?.id ?? "");
  } catch {
    // As above.
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Whether `look` is the reader's own cut: once it is on, the page held back for it (CutGuard) is let through. */
export const cutSettled = (look: Look) => look === snapshot();

/** The look the issue wears and the way to change it. The page arrives in the first cut and takes the reader's own before anything is painted. */
export function useCut(): [Look, (look: Look) => void] {
  return [useSyncExternalStore(subscribe, snapshot, () => firstLook), pick];
}

/**
 * A B C, at the upper right of the first page: the app's three cuts
 * (lib/updatr/lab.ts). One box on its own ground, so it reads on whatever a
 * cut puts under it; the filled key is the cut on screen and slides to the
 * next one on a spring. It belongs to the issue's shell, not to a cut, so it
 * is the same element across the change. Each key is 44 px tall to the touch.
 */
export function CutSwitch({ look, onPick }: { look: Look; onPick: (look: Look) => void }) {
  return (
    <div className="cut-switch absolute right-5 top-[calc(20px+var(--sat))] z-20 flex border border-rule-soft bg-ground" role="group" aria-label="Cut">
      {CUTS.map((c) => {
        const on = c.look === look;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (on) return;
              haptic.select();
              onPick(c.look);
            }}
            className="relative -my-2 flex h-[44px] w-[30px] items-center justify-center"
          >
            {on ? <motion.span layoutId="cut-on" transition={springs.snappy} className="pointer-events-none absolute inset-x-0 inset-y-2 bg-ink" /> : null}
            <span className={`mono relative text-[11px] ${on ? "text-ground" : "text-ink-soft"}`}>{c.id}</span>
          </button>
        );
      })}
    </div>
  );
}
