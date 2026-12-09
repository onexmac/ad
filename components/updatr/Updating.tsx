"use client";

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { animate, motion, motionValue, useMotionValueEvent, useTransform } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { LAB_RELOAD, clearFresh, goFresh, updating } from "@/lib/updatr/fresh";

/*
 * The update screen (Marcos, 8 Dec: "long pressing it should start to darken
 * the screen and slow elegant fade in grow title Updatr, slide to cancel mid
 * press should work and if not the loading bar pill should grow empty, if
 * release it updates to the new version and then it starts to fill the
 * loading with the normal new edition startup screen").
 *
 * It is the startup screen (components/loading/apps.tsx, UpdatrLoading) before
 * its bar has anything in it, drawn where that one is: the wordmark at the
 * middle, the bar three quarters down, on black. `updating` (0 to 1) draws it:
 * the screen goes dark first, the wordmark grows in out of a fade, slowly,
 * then the bar grows from a dot to its length, empty. At 1 it is armed. The
 * page then loads again (lib/updatr/fresh.ts, goFresh) and the new page's
 * loading screen comes up at once in the same place (`ld-hot`) and fills its
 * bar: one screen, from the hold to the new edition.
 *
 * In a lab there is no page to load: the bar fills here and the screen goes
 * as the loading screen goes.
 */

/** A hold, from nothing to armed (s). */
export const HOLD_S = 1.7;
/** The call's key runs it through (s). */
export const RUN_S = 1.1;

/** Already dark (the call was): the screen starts black and only the wordmark and the bar come in. */
export const updatingDark = motionValue(0);

/** A hold on the red square: on to armed, from wherever it is. */
export function startHold() {
  return animate(updating, 1, { duration: HOLD_S * (1 - updating.get()), ease: "linear" });
}

/** A slide off, or let go before armed: back to nothing, quickly. */
export function cancelHold() {
  updating.stop();
  animate(updating, 0, { type: "spring", stiffness: 260, damping: 32 });
}

export const armed = () => updating.get() >= 0.999;

/** Let go armed: load the newer Updatr. */
export function commitUpdate() {
  haptic.select();
  goFresh();
}

/** The call's key: the whole screen, then the load. */
export async function runUpdate(dark = false) {
  if (dark) updatingDark.set(1);
  await animate(updating, 1, { duration: RUN_S * (1 - updating.get()), ease: [0.4, 0, 0.2, 1] });
  commitUpdate();
}

/** A hold is clearly a hold after this long without a slide; a slide this far cancels it. */
const HOLD_AFTER_MS = 200;
const HOLD_SLIDE_PX = 14;

/**
 * A hold on a key runs the update screen under the finger, as the menu's red
 * square does (components/updatr/BottomBar.tsx): the cover's arrow box
 * (Marcos, 8 Dec: "long pressing the arrow box on the cover should bring up
 * the updatr loading screen to update the app"). A slide off cancels it, and
 * so does letting go before the bar has grown; let go after, the app loads
 * again behind its loading screen. A slide before the hold is the page's
 * scroll, untouched.
 */
export function useHoldToUpdate() {
  const press = useRef<{ id: number; x: number; y: number; timer: number | null; holding: boolean } | null>(null);
  const end = (go: boolean) => {
    const p = press.current;
    if (!p) return;
    if (p.timer) window.clearTimeout(p.timer);
    press.current = null;
    if (!p.holding) return;
    if (go && armed()) commitUpdate();
    else cancelHold();
  };
  return {
    onPointerDown: (e: RPointerEvent<HTMLElement>) => {
      if (press.current) return;
      const p = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: null as number | null, holding: false };
      press.current = p;
      const el = e.currentTarget;
      p.timer = window.setTimeout(() => {
        p.timer = null;
        if (press.current !== p) return;
        p.holding = true;
        try {
          el.setPointerCapture(p.id);
        } catch {}
        haptic.select();
        void startHold().then(() => {
          if (press.current === p && armed()) haptic.select();
        });
      }, HOLD_AFTER_MS);
    },
    onPointerMove: (e: RPointerEvent<HTMLElement>) => {
      const p = press.current;
      if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > HOLD_SLIDE_PX) end(false);
    },
    onPointerUp: (e: RPointerEvent<HTMLElement>) => {
      if (press.current?.id === e.pointerId) end(true);
    },
    onPointerCancel: () => end(false),
    onContextMenu: (e: RPointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => e.preventDefault(),
  };
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function Updating() {
  const [on, setOn] = useState(false);
  const [full, setFull] = useState(200);
  // A lab's load: the bar fills here, then the screen goes.
  const [labFill] = useState(() => motionValue(0));
  const [leaving, setLeaving] = useState(false);
  const show = () => setOn(updating.get() > 0.001 || updatingDark.get() > 0);
  useMotionValueEvent(updating, "change", show);
  useMotionValueEvent(updatingDark, "change", show);

  useEffect(() => {
    const measure = () => setFull(Math.min(window.innerWidth * 0.48, 200));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const lab = async () => {
      await animate(labFill, 1, { duration: 1.5, ease: [0.08, 0.72, 0.12, 1] });
      setLeaving(true);
      await new Promise((r) => window.setTimeout(r, 480));
      clearFresh();
      updating.set(0);
      updatingDark.set(0);
      labFill.set(0);
      setLeaving(false);
    };
    window.addEventListener(LAB_RELOAD, lab);
    return () => window.removeEventListener(LAB_RELOAD, lab);
  }, [labFill]);

  // Dark first (the first half of the hold), the wordmark out of a fade, growing, slowly, then the bar.
  const veil = useTransform(() => Math.max(easeInOut(Math.min(1, updating.get() / 0.5)), updatingDark.get()));
  const markOpacity = useTransform(updating, [0.14, 0.62], [0, 1], { clamp: true });
  const markScale = useTransform(updating, [0.14, 0.78], [0.82, 1], { clamp: true, ease: easeOut });
  const barOpacity = useTransform(updating, [0.5, 0.6], [0, 1], { clamp: true });
  const barWidth = useTransform(updating, [0.52, 1], [12, full], { clamp: true, ease: easeOut });
  const fillX = useTransform(labFill, (v) => `${v * 100 - 100}%`);

  if (!on) return null;
  return (
    <motion.div
      aria-hidden
      className="u-updating pointer-events-none fixed inset-0 z-[100]"
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: 0.42, ease: [0.4, 0, 0.6, 1] }}
    >
      <motion.div className="u-updating-ground absolute inset-0" style={{ opacity: veil }} />
      <motion.div className="absolute inset-0" animate={{ scale: leaving ? 0.94 : 1 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
        <motion.div
          className="absolute left-1/2 top-1/2 whitespace-nowrap"
          style={{ x: "-50%", y: "-50%", opacity: markOpacity, scale: markScale }}
        >
          <span className="u-h block">Updatr</span>
        </motion.div>
        <motion.span className="u-updating-bar absolute left-1/2 top-3/4 block" style={{ x: "-50%", y: "-50%", width: barWidth, opacity: barOpacity }}>
          <span className="block h-full overflow-hidden rounded-[2.5px]">
            <motion.i className="u-updating-fill block h-full rounded-[2.5px]" style={{ x: fillX }} />
          </span>
        </motion.span>
      </motion.div>
    </motion.div>
  );
}
