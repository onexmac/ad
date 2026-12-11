"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, motionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import type { Verdict } from "@/lib/updatr/taste";

/*
 * Updatr's like control, next to the bookmark: Noticss's fan
 * (components/noticss/b/LikeFan.tsx, kept in step with it) in Updatr's
 * square, mono look. Path's fan with Pinterest's press:
 *
 * - tap: the choices spin out of the button along an arc, each with its
 *   label, on a spring that overshoots and settles; tap one (or anywhere else
 *   to close, and they spin back in);
 * - press, slide, release: hold the button (or start sliding at once), the
 *   fan opens under the finger, slide onto a choice and let go to pick it.
 *
 * Gravity: while the finger slides, each choice leans toward it, more the
 * closer it gets, and within reach it slides under the finger. The choice
 * meets the finger halfway, so picking feels like less travel than it is.
 *
 * Picking the verdict already given takes it back.
 *
 * A diamond (Marcos, 9 Dec: "it has to be a long slide so it'll look more
 * like a diamond, the og button down, left like, right dislike, up
 * comment"): the button is its lower point, like and dislike its sides, and
 * the comment its top, a long slide up between the two. On that slide
 * neither side draws while the finger runs up the lane between them, so it
 * reaches the top without catching one on the way.
 */

export type Fan = null | "tap" | "hold";

const HOLD_MS = 240;
/** Sliding this far before the hold fires opens the fan at once. */
const SLIDE_PX = 10;
/** A choice is caught when the finger is this close to where gravity has drawn it. */
export const CATCH_PX = 40;
/** Gravity reaches this far; the pull grows as (1 − d/R)^1.5. */
const REACH_PX = 140;
const PULL = 0.9;
const PULL_MAX = 34;

/** What the fan offers: a verdict, or a comment in the reader's own words. */
export type Pick = Verdict | "comment";

/** A choice of a diamond: where it sits from the key's centre, what it says. The bookmark's diamond has its own (components/updatr/ItemSave.tsx). */
export type FanChoice<V extends string = string> = { v: V; dx: number; dy: number; label: string; tag: string };

/** Out of the button into a diamond: like and dislike its sides, the comment its top. */
export const CHOICES: FanChoice<Pick>[] = [
  { v: "like", dx: -60, dy: -80, label: "More like this", tag: "More" },
  { v: "dislike", dx: 60, dy: -80, label: "Less like this", tag: "Less" },
  { v: "comment", dx: 0, dy: -160, label: "Comment", tag: "Comment" },
];

/**
 * The choice gravity draws: the nearest, only when it is clearly the nearest.
 * Within this many pixels of a tie nobody draws, which leaves a lane up the
 * diamond's middle for the long slide to the comment.
 */
const TIE_PX = 24;
function nearestOf(fx: number, fy: number, list: readonly FanChoice[] = CHOICES): string | null {
  let best: string | null = null;
  let d1 = Infinity;
  let d2 = Infinity;
  for (const c of list) {
    const d = Math.hypot(fx - c.dx, fy - c.dy);
    if (d < d1) {
      d2 = d1;
      d1 = d;
      best = c.v;
    } else if (d < d2) d2 = d;
  }
  return d2 - d1 >= TIE_PX ? best : null;
}

/** Out: an overshooting spring (Path's bounce); back in: quick and flat. */
export const OUT = { type: "spring", stiffness: 520, damping: 16, mass: 0.9 } as const;
const BACK = { type: "spring", stiffness: 700, damping: 40 } as const;
/** Like first, dislike a clear beat behind, the comment last (it goes farthest). */
const STAGGER = 0.15;
/** The label's spin trails its circle's by this much, on a slightly softer spring, and it fades in later still. */
const LABEL_LAG = 0.06;
const LABEL_FADE = 0.24;
const LABEL_SPIN = { type: "spring", stiffness: 260, damping: 30, mass: 0.9 } as const;
/** On the way back the labels go first, then the circles. */
const LABEL_OUT = 0.08;

export function Heart({ on, crossed = false, size = 18 }: { on: boolean; crossed?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="miter" aria-hidden focusable="false">
      <path
        d="M8 13.6C8 13.6 1.9 9.9 1.9 5.9C1.9 3.9 3.4 2.4 5.2 2.4C6.4 2.4 7.4 3.1 8 4.1C8.6 3.1 9.6 2.4 10.8 2.4C12.6 2.4 14.1 3.9 14.1 5.9C14.1 9.9 8 13.6 8 13.6Z"
        fill={on ? "currentColor" : "none"}
      />
      {crossed ? <path d="M2.2 13.8L13.8 2.2" strokeLinecap="square" /> : null}
    </svg>
  );
}

/** A square speech bubble, filled once the reader has said something. */
export function Bubble({ on, size = 18 }: { on: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="miter" aria-hidden focusable="false">
      <path d="M2.2 2.8H13.8V10.6H7.4L4.4 13.4V10.6H2.2Z" fill={on ? "currentColor" : "none"} />
    </svg>
  );
}

export function Cross({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="square" aria-hidden focusable="false">
      <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" />
    </svg>
  );
}

/**
 * Where gravity puts a choice: its place, drawn toward the finger (both
 * relative to the button's centre). The pull is a share of the distance that
 * grows as (1 − d/R)^1.5, capped in pixels: faint at the edge of reach, more
 * than half the way when close, so the choice slides under the finger. Only
 * the clearly nearest choice is drawn (nearestOf). `d` is what is left
 * between them.
 */
export function pulled(o: { v: string; dx: number; dy: number }, fx: number, fy: number, on: boolean, list: readonly FanChoice[] = CHOICES) {
  const vx = fx - o.dx;
  const vy = fy - o.dy;
  const d0 = Math.hypot(vx, vy);
  // Only the nearest choice reaches; the others stay where they are.
  if (!on || nearestOf(fx, fy, list) !== o.v || d0 >= REACH_PX) return { x: o.dx, y: o.dy, d: d0 };
  const k = Math.min(PULL * Math.pow(1 - d0 / REACH_PX, 1.5), PULL_MAX / Math.max(d0, 1));
  return { x: o.dx + vx * k, y: o.dy + vy * k, d: d0 * (1 - k) };
}

/** Red starts this far from a choice's place and is full by here, before the finger covers it. */
const RED_FROM = 120;
const RED_FULL = 72;

/** How near the finger is to a choice, 0..1, for the nearest choice only (the one gravity draws). */
function nearness(o: { v: string; dx: number; dy: number }, fx: number, fy: number, on: boolean, list: readonly FanChoice[] = CHOICES) {
  if (!on || nearestOf(fx, fy, list) !== o.v) return 0;
  const d0 = Math.hypot(fx - o.dx, fy - o.dy);
  return Math.max(0, Math.min(1, (RED_FROM - d0) / (RED_FROM - RED_FULL)));
}

/** The choice the finger has caught, judged where gravity has drawn each one (finger relative to the button's centre). */
export function caught<V extends string = Pick>(fx: number, fy: number, list: readonly FanChoice<V>[] = CHOICES as unknown as FanChoice<V>[]): V | null {
  let best: { v: V; d: number } | null = null;
  for (const o of list) {
    const p = pulled(o, fx, fy, true, list);
    if (p.d < CATCH_PX && (!best || p.d < best.d)) best = { v: o.v, d: p.d };
  }
  return best?.v ?? null;
}

const mix = (a: string, b: string, t: number) => `color-mix(in srgb, var(${a}) ${Math.round(t * 100)}%, var(${b}))`;

export function Choice({
  o,
  i,
  fx,
  fy,
  pulling,
  hover,
  chosen,
  onPick,
  list = CHOICES,
  icon,
  off = false,
  vanish = "comment",
}: {
  o: FanChoice;
  i: number;
  fx: MotionValue<number>;
  fy: MotionValue<number>;
  pulling: MotionValue<number>;
  hover: boolean;
  chosen: boolean;
  onPick: () => void;
  /** The diamond's choices that gravity draws (an `off` one is not among them). */
  list?: readonly FanChoice[];
  /** Its mark (the like fan's: a heart, a crossed heart, a bubble). */
  icon?: ReactNode;
  /** Shown, not offered: faint, and never caught. */
  off?: boolean;
  /** The choice that is gone at once when picked, for what opens in its place. */
  vanish?: string;
}) {
  // Gravity's offset from the choice's own place, on a soft spring so it leans rather than jumps.
  const tx = useTransform(() => pulled(o, fx.get(), fy.get(), pulling.get() > 0, list).x - o.dx);
  const ty = useTransform(() => pulled(o, fx.get(), fy.get(), pulling.get() > 0, list).y - o.dy);
  const gx = useSpring(tx, { stiffness: 420, damping: 26 });
  const gy = useSpring(ty, { stiffness: 420, damping: 26 });
  // The approaching finger warms the choice to red, quickly, so it shows red
  // before the finger hides it: the circle, its mark and its label.
  const near = useSpring(
    useTransform(() => nearness(o, fx.get(), fy.get(), pulling.get() > 0, list)),
    { stiffness: 900, damping: 50 },
  );
  const fill = useTransform(near, (t) => mix("--accent", "--paper", t));
  const mark = useTransform(near, (t) => mix("--paper", "--ink", Math.min(1, t * 1.6)));
  const tag = useTransform(near, (t) => mix("--accent", "--ink", t));
  const n = Math.max(list.length, i + 1);
  // Like comes out first, dislike close behind, the comment last; back in, the other way round.
  const lead = i * STAGGER;
  const back = (n - 1 - i) * STAGGER * 0.6;
  return (
    // The choice's place on the diamond: it flies out of the button and back.
    <motion.div
      className="pointer-events-none absolute left-0 top-0 h-12 w-12"
      initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
      animate={{ x: o.dx, y: o.dy, scale: 1, opacity: 1, transition: { ...OUT, delay: lead } }}
      exit="gone"
      variants={{
        // Back into the button; or, picked to open the comment box, gone at
        // once, since the box takes its place in the same frame (the fan's
        // AnimatePresence passes what was picked as `custom`).
        gone: (picked?: string | null) =>
          picked === vanish && o.v === vanish
            ? { opacity: 0, transition: { duration: 0 } }
            : { x: 0, y: 0, scale: 0.2, opacity: 0, transition: { ...BACK, delay: back + LABEL_OUT } },
      }}
    >
      <motion.div className="relative h-full w-full" style={{ x: gx, y: gy }}>
        {/* The circle spins in as it flies. */}
        <motion.div
          className="absolute inset-0"
          initial={{ rotate: -220 }}
          animate={{ rotate: 0, transition: { ...OUT, delay: lead } }}
          exit={{ rotate: -220, transition: { ...BACK, delay: back + LABEL_OUT } }}
        >
          <motion.button
            type="button"
            aria-label={o.label}
            aria-pressed={chosen}
            data-choice={o.v}
            onClick={off ? undefined : onPick}
            disabled={off}
            animate={{ scale: hover ? 1.2 : 1, opacity: off ? 0.4 : 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 22 }}
            className="pointer-events-auto grid h-12 w-12 place-items-center border border-ink shadow-[0_10px_24px_-10px_rgba(11,11,11,.45)]"
            style={{ touchAction: "none", backgroundColor: chosen ? "var(--accent)" : fill, color: chosen ? "var(--paper)" : mark }}
          >
            {icon ?? (o.v === "comment" ? <Bubble on={chosen} /> : <Heart on={chosen} crossed={o.v === "dislike"} />)}
          </motion.button>
        </motion.div>
        {/*
         * The label rides on the circle (it turns about the circle's centre, so
         * it orbits with it and is never left behind) but its spin trails the
         * circle's by a beat, and it fades in after it. It goes first on the
         * way back.
         */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ rotate: -220, opacity: 0 }}
          animate={{
            rotate: 0,
            opacity: 1,
            transition: { rotate: { ...LABEL_SPIN, delay: lead + LABEL_LAG }, opacity: { duration: 0.22, ease: "easeOut", delay: lead + LABEL_FADE } },
          }}
          exit={{ rotate: -120, opacity: 0, transition: { duration: LABEL_OUT, ease: "easeIn" } }}
        >
          <motion.span
            animate={{ scale: hover ? 1.06 : 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 24 }}
            className="absolute inset-x-0 bottom-[calc(100%+6px)] flex justify-center"
          >
            {/* Light text on a dark tag, warming to red with the circle. */}
            <motion.span className="mono whitespace-nowrap px-2 py-[4px] text-paper" style={{ backgroundColor: tag }}>
              {o.tag}
            </motion.span>
          </motion.span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function LikeFan({
  verdict,
  commented = false,
  fan,
  setFan,
  onChoose,
  onComment,
  enabled,
}: {
  verdict: Verdict | null;
  /** The reader has a comment on this entry: the top choice shows it filled. */
  commented?: boolean;
  fan: Fan;
  setFan: (f: Fan) => void;
  onChoose: (v: Verdict) => void;
  /** The top choice was picked: `from` is where it was, for the box to open out of; `home`, the button it folds back into. */
  onComment?: (from: DOMRect, home: DOMRect) => void;
  enabled: boolean;
}) {
  const choices = onComment ? CHOICES : CHOICES.filter((c) => c.v !== "comment");
  return (
    <DiamondKey
      choices={choices}
      icon={(v, on) => (v === "comment" ? <Bubble on={on} /> : <Heart on={on} crossed={v === "dislike"} />)}
      chosen={(v) => (v === "comment" ? commented : verdict === v)}
      face={<Heart on={verdict === "like"} crossed={verdict === "dislike"} />}
      faceKey="heart"
      keyClass={verdict === "like" && !fan ? "bg-accent text-paper" : verdict === "dislike" && !fan ? "bg-ink text-paper/60" : "bg-ink text-paper"}
      label={verdict === "like" ? "Liked. Change" : verdict === "dislike" ? "Less like this. Change" : "More or less like this"}
      fan={fan}
      setFan={setFan}
      vanish="comment"
      onPick={(v, from, home) => (v === "comment" ? onComment?.(from, home) : onChoose(v))}
      enabled={enabled}
    />
  );
}

/**
 * The diamond itself, for any key: the like key's (above) and the
 * bookmark's (components/updatr/ItemSave.tsx). The key is its lower point;
 * a tap spins the choices out, a press and slide picks one on release.
 */
export function DiamondKey<V extends string>({
  choices,
  icon,
  chosen,
  off,
  face,
  faceKey,
  keyClass,
  keyStyle,
  label,
  fan,
  setFan,
  vanish,
  onPick,
  enabled,
}: {
  choices: readonly FanChoice<V>[];
  /** A choice's mark, filled when it is the reader's. */
  icon: (v: V, chosen: boolean) => ReactNode;
  chosen: (v: V) => boolean;
  /** Choices shown but not offered now (faint, never caught). */
  off?: (v: V) => boolean;
  /** The key's mark while the fan is in; `faceKey` changes when it does, so the new one turns in. */
  face: ReactNode;
  faceKey: string;
  /** The key's ground and ink. */
  keyClass: string;
  keyStyle?: CSSProperties;
  label: string;
  fan: Fan;
  setFan: (f: Fan) => void;
  /** The choice that is gone at once when picked (what it opens takes its place). */
  vanish?: V;
  /** A choice picked: `from` is where it was (gravity may have drawn it), `home` the key. */
  onPick: (v: V, from: DOMRect, home: DOMRect) => void;
  enabled: boolean;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<V | null>(null);
  const [picked, setPicked] = useState<V | null>(null);
  const press = useRef<{ id: number; x: number; y: number; timer: number; held: boolean } | null>(null);
  // The finger, relative to the button's centre, and whether gravity is on.
  const [fx] = useState(() => motionValue(0));
  const [fy] = useState(() => motionValue(0));
  const [pulling] = useState(() => motionValue(0));
  useEffect(() => {
    if (!fan) pulling.set(0);
  }, [fan, pulling]);
  // What gravity draws and a release can catch: the choices offered now.
  const live = choices.filter((c) => !off?.(c.v));

  const centre = () => {
    const r = btn.current!.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  /** The choice the finger has caught, judged where gravity has drawn each one. */
  const under = (x: number, y: number): V | null => {
    const c = centre();
    return caught(x - c.x, y - c.y, live);
  };
  const follow = (x: number, y: number) => {
    const c = centre();
    fx.set(x - c.x);
    fy.set(y - c.y);
  };
  const open = (f: Exclude<Fan, null>) => {
    setPicked(null);
    setFan(f);
  };
  const openHold = () => {
    const p = press.current;
    if (!p || p.held) return;
    p.held = true;
    haptic.select();
    open("hold");
  };
  const close = () => {
    pulling.set(0);
    setHover(null);
    setFan(null);
  };
  const choose = (v: V) => {
    haptic.complete();
    // Where the choice is now (gravity may have drawn it): what it opens opens out of it.
    const home = btn.current!.getBoundingClientRect();
    const from = wrap.current?.querySelector<HTMLElement>(`[data-choice="${v}"]`)?.getBoundingClientRect() ?? home;
    setPicked(v);
    close();
    onPick(v, from, home);
  };

  return (
    <div ref={wrap} className="relative" data-own-gesture>
      <AnimatePresence custom={picked}>
        {fan
          ? choices.map((o, i) => (
              <Choice
                key={o.v}
                o={o}
                i={i}
                fx={fx}
                fy={fy}
                pulling={pulling}
                hover={hover === o.v}
                chosen={chosen(o.v)}
                onPick={() => choose(o.v)}
                list={live}
                icon={icon(o.v, chosen(o.v))}
                off={!!off?.(o.v)}
                vanish={vanish}
              />
            ))
          : null}
      </AnimatePresence>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-expanded={!!fan}
        className={`relative grid h-12 w-12 place-items-center overflow-hidden ${enabled ? "pointer-events-auto" : ""} ${keyClass}`}
        style={{ touchAction: "none", WebkitTouchCallout: "none", userSelect: "none", WebkitUserSelect: "none", ...keyStyle }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: 0, held: false };
          p.timer = window.setTimeout(openHold, HOLD_MS);
          press.current = p;
          follow(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p || p.id !== e.pointerId) return;
          if (!p.held && Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLIDE_PX) {
            clearTimeout(p.timer);
            openHold();
          }
          if (!p.held) return;
          follow(e.clientX, e.clientY);
          pulling.set(1);
          const v = under(e.clientX, e.clientY);
          if (v !== hover) {
            if (v) haptic.select();
            setHover(v);
          }
        }}
        onPointerUp={(e) => {
          const p = press.current;
          if (!p || p.id !== e.pointerId) return;
          clearTimeout(p.timer);
          press.current = null;
          if (p.held) {
            const v = under(e.clientX, e.clientY);
            if (v) choose(v);
            else close();
            return;
          }
          // A tap opens the fan (or closes it).
          haptic.select();
          if (fan) close();
          else open("tap");
        }}
        onPointerCancel={() => {
          const p = press.current;
          if (p) clearTimeout(p.timer);
          press.current = null;
          if (fan === "hold") close();
        }}
        onClick={(e) => {
          // Keyboard: Enter or Space opens the fan (pointer taps are handled above).
          if (e.detail === 0) {
            if (fan) close();
            else open("tap");
          }
        }}
      >
        {/* Path's turn: the mark spins away into a cross while the fan is out. */}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={fan ? "x" : faceKey}
            className="grid place-items-center"
            initial={{ rotate: -135, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 135, scale: 0.4, opacity: 0 }}
            transition={OUT}
          >
            {fan ? <Cross /> : face}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
