"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { lerp } from "@/lib/updatr/flight";
import { vvvCorner } from "@/components/vvv/Vvv";
import { FlapText } from "@/components/noticss/b/Flap";
import type { Item } from "@/data/updatr/types";
import { COMMENT_MAX } from "@/lib/updatr/syncState";
import { commentOf, setComment } from "@/lib/updatr/comments";
import { FRAME_R } from "./Frame";
import { Cross } from "./LikeFan";

/*
 * The comment box: the like fan's top choice opens into it (Marcos, 9 Dec:
 * "up comment"). One element, by 2xpop (the repo's CLAUDE.md; BottomBar's
 * square is the worked case): the picked choice slides out to the box's
 * width, a bar at the bottom of where the box will be, then pops up to its
 * height, a touch past and back, its red top running on above it in the pass.
 * The box sits above the keyboard and rides it. It folds the other way round
 * into the like button: down first, then the slide back in.
 *
 * Closes by its key, Escape, a pull down, a right swipe or a tap outside (that
 * tap only dismisses). Send keeps the comment, Delete takes it back; both
 * fold it. What is written stays on the device and syncs (lib/updatr/comments.ts);
 * the edition's next run reads it as the reader's words, never as orders.
 */

type Box = { x: number; y: number; w: number; h: number };
type Open = {
  item: Item;
  /** The choice it opens out of (client pixels). */
  from: DOMRect;
  /** The button it folds back into (client pixels). */
  home: DOMRect;
  /** What happened, for the caller's note. */
  onDone?: (said: "kept" | "taken back" | null) => void;
};

let current: (Open & { key: number }) | null = null;
let primer: HTMLInputElement | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/**
 * Opens the box for an entry. Called inside the tap or the release that
 * picked the choice, so the keyboard can come up: iOS raises it only for a
 * focus inside a gesture, so a hidden field takes the focus now and hands it
 * to the box's field when it mounts.
 */
export function openComment(o: Open) {
  try {
    primer?.focus({ preventScroll: true });
  } catch {}
  current = { ...o, key: (current?.key ?? 0) + 1 };
  emit();
}

function closeComment() {
  current = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Mount once, over the issue and the open article. */
export function CommentHost() {
  const open = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  return (
    <>
      <input
        ref={(el) => {
          primer = el;
        }}
        aria-hidden
        tabIndex={-1}
        className="pointer-events-none fixed left-0 top-[30%] h-px w-px opacity-0"
        style={{ fontSize: 16 }}
      />
      {open ? <CommentBox key={open.key} open={open} /> : null}
    </>
  );
}

/** Histok's chrome spring: the slide. */
const SLIDE = { type: "spring" as const, stiffness: 280, damping: 30, mass: 1 };
/** The pop: a touch past its height and back. */
const POP = { type: "spring" as const, stiffness: 340, damping: 26, mass: 1 };
const POP_AFTER = 0.18;
/** Folding down: near critical, then the slide back in. */
const UNPOP = { type: "spring" as const, stiffness: 300, damping: 34, mass: 1 };
const UNSLIDE_AFTER = 0.12;

/** The bar the choice slides into, the red top, the field between. */
const BAR = 56;
const HEAD = 40;
const FIELD = 128;
const H = HEAD + FIELD + BAR;
/** From the frame's sides, and above the keyboard or the frame's bottom. */
const SIDE = 16;
const GAP = 12;
const MAX_W = 488;
/** The red top runs on this far above the box, for the pop's pass. */
const BLEED = 64;
/** Keys take taps once the slide is this far in, and this long after opening. */
const READY_AT = 0.9;
const READY_MS = 320;
/** A pull this long folds the pop; the slide's follows. */
const POP_PULL = 200;
const SLIDE_PULL = 140;
const SWIPE_PX = 90;

/**
 * The share of the screen the keyboard takes, its bar of arrows and the check
 * with it: measured on this device the last time it came up, and kept; until
 * then a share a touch over a phone's (0.44 with the bar), so the box waits
 * above where the keyboard will be, never under it.
 */
const SHARE_KEY = "updatr.keyboardShare";
const SHARE_GUESS = 0.47;
let keyboardShare: number | null = null;
function shareOf() {
  if (keyboardShare === null) {
    try {
      const kept = parseFloat(localStorage.getItem(SHARE_KEY) ?? "");
      keyboardShare = kept > 0.2 && kept < 0.7 ? kept : SHARE_GUESS;
    } catch {
      keyboardShare = SHARE_GUESS;
    }
  }
  return keyboardShare;
}
function keepShare(share: number) {
  keyboardShare = share;
  try {
    localStorage.setItem(SHARE_KEY, share.toFixed(3));
  } catch {}
}
/** How long the box waits for a touch keyboard to come up before it takes the frame's bottom. */
const KEYBOARD_WAIT = 900;

/**
 * Safari pans the page up to show a field it thinks the keyboard covers, the
 * frame with it (Marcos, 10 Dec: "I was trying to write a comment, and box flew
 * away. When I tap it back it was overlapping with part of the keyboard": the
 * box waited under where the keyboard really came, Safari panned the page off
 * the screen, and the box, which followed the pan, chased it). The box keeps
 * above the keyboard on its own, so the page is put back where it stands.
 */
function unpan() {
  const vv = window.visualViewport;
  if ((vv?.offsetTop ?? 0) > 0.5 || window.scrollY > 0.5) window.scrollTo(0, 0);
}

/**
 * Keeps the frame's width and the keyboard's top (both in the layer's own
 * pixels) in `w` and `floor`. Called after the transforms that read them, so
 * its first measure reaches them (their subscriptions are set up first).
 */
function useMeasure(
  layer: React.RefObject<HTMLDivElement | null>,
  w: MotionValue<number>,
  floor: MotionValue<number>,
  frame: { left: MotionValue<number>; top: MotionValue<number>; h: MotionValue<number> },
) {
  useLayoutEffect(() => {
    const t0 = performance.now();
    const touch = window.matchMedia("(pointer: coarse)").matches;
    let seen = false;
    const measure = () => {
      const el = layer.current;
      if (!el) return;
      unpan();
      const r = el.getBoundingClientRect();
      frame.left.set(r.left);
      frame.top.set(r.top);
      frame.h.set(r.height);
      const vv = window.visualViewport;
      // The keyboard's top is the visible viewport's height, the page unpanned.
      // Never its pan added (`offsetTop`): a box that follows the pan gives
      // Safari another reason to pan, and the two chase off the screen.
      let kb = (vv?.height ?? window.innerHeight) - r.top;
      if (vv && vv.height < window.innerHeight - 80) {
        if (!seen) keepShare(1 - vv.height / window.innerHeight);
        seen = true;
      } else if (touch && !seen && performance.now() - t0 < KEYBOARD_WAIT) {
        // The keyboard is on its way: wait for it where it will be (a touch
        // above), so no part of the box is under it and Safari has nothing to pan for.
        kb = Math.min(kb, window.innerHeight * (1 - shareOf()) - r.top);
      }
      w.set(r.width);
      floor.set(Math.min(r.height, kb));
    };
    measure();
    const late = window.setTimeout(measure, KEYBOARD_WAIT + 20);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", measure);
    vv?.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", unpan, { passive: true });
    return () => {
      clearTimeout(late);
      vv?.removeEventListener("resize", measure);
      vv?.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", unpan);
      // Whatever Safari did while it was open, the page is left where it stands.
      unpan();
    };
  }, [layer, w, floor, frame.left, frame.top, frame.h]);
}

function CommentBox({ open: o }: { open: Open }) {
  const layer = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  // What the reader had said before, fixed for the box's life.
  const [had] = useState(() => commentOf(o.item.id));
  const [text, setText] = useState(had ?? "");
  const [shown, setShown] = useState(false);
  const closing = useRef(false);
  const leaving = useMotionValue(0);
  const openedAt = useRef(0);
  const w = useMotionValue(0);
  const floor = useMotionValue(0);
  const frame = { left: useMotionValue(0), top: useMotionValue(0), h: useMotionValue(0) };

  const slide = useMotionValue(0);
  const pop = useMotionValue(0);
  const sx = useMotionValue(0);
  // Where the slide starts from (the choice) and, folding, ends (the button), in the layer's pixels.
  const src = useRef<Box | null>(null);
  const toBox = (r: DOMRect): Box => ({ x: r.left - frame.left.get(), y: r.top - frame.top.get(), w: r.width, h: r.height });

  // The box's place: centred in the frame, above the keyboard or the frame's bottom.
  const boxW = useTransform(() => Math.min(MAX_W, w.get() - SIDE * 2));
  const boxL = useTransform(() => (w.get() - boxW.get()) / 2);
  const boxB = useTransform(() => floor.get() - GAP);
  // The element: from the choice, out to the box's width as a bar at its bottom, then up to its height.
  const left = useTransform(() => lerp(src.current?.x ?? 0, boxL.get(), slide.get()));
  const right = useTransform(() => lerp((src.current?.x ?? 0) + (src.current?.w ?? 0), boxL.get() + boxW.get(), slide.get()));
  const bottom = useTransform(() => lerp((src.current?.y ?? 0) + (src.current?.h ?? 0), boxB.get(), slide.get()));
  const barH = useTransform(() => lerp(src.current?.h ?? BAR, BAR, slide.get()));
  const top = useTransform(() => lerp(bottom.get() - barH.get(), boxB.get() - H, pop.get()));
  const width = useTransform(() => right.get() - left.get());
  const height = useTransform(() => bottom.get() - top.get());
  // The parts keep their places while the element uncovers them.
  const headY = useTransform(() => boxB.get() - H - top.get());
  const innerX = useTransform(() => boxL.get() - left.get());
  // Near the frame's bottom corners its own lower corners follow the frame's curve (harmonics); above the keyboard they are square.
  const corner = useTransform(() => vvvCorner(FRAME_R, boxL.get(), Math.max(0, frame.h.get() - boxB.get()), 0));
  const scrim = useTransform(slide, [0, 1], [0, 0.2]);
  // Folding, it fades out over the last of the slide, into the button.
  const fade = useTransform(() => (leaving.get() ? Math.min(1, slide.get() / 0.2) : 1));
  const closeIn = useTransform(pop, [0.5, 1], [0, 1], { clamp: true });
  useMeasure(layer, w, floor, frame);

  useLayoutEffect(() => {
    src.current = toBox(o.from);
    openedAt.current = performance.now();
    slide.set(0);
    pop.set(0);
    // The field takes the focus the hidden one held, so the keyboard stays up.
    field.current?.focus({ preventScroll: true });
    const len = field.current?.value.length ?? 0;
    field.current?.setSelectionRange(len, len);
    animate(slide, 1, SLIDE);
    animate(pop, 1, { ...POP, delay: POP_AFTER });
    const off = pop.on("change", (v) => {
      if (v > 0.5) setShown(true);
    });
    return off;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fold = (said: "kept" | "taken back" | null, velocity = 0) => {
    if (closing.current) return;
    closing.current = true;
    leaving.set(1);
    field.current?.blur();
    src.current = toBox(o.home);
    setShown(false);
    animate(pop, 0, { ...UNPOP, velocity });
    animate(sx, 0, UNPOP);
    animate(slide, 0, { ...SLIDE, delay: UNSLIDE_AFTER, onComplete: closeComment });
    o.onDone?.(said);
  };
  const ready = () => slide.get() >= READY_AT && performance.now() - openedAt.current > READY_MS && !closing.current;

  const clean = text.trim();
  const canSend = clean.length > 0 && clean !== (had ?? "");
  const send = () => {
    if (!ready() || !canSend) return;
    haptic.complete();
    setComment(o.item, text);
    fold("kept");
  };
  const remove = () => {
    if (!ready()) return;
    haptic.select();
    setComment(o.item, "");
    fold("taken back");
  };

  // Escape folds the box, and only the box (the article under it stays open).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        fold(null);
      } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        send();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  // Pull down or swipe right on the top or the bar (the field keeps its own touches).
  const drag = useRef<{ id: number; x: number; y: number; axis: "x" | "y" | null; t: number; v: number; last: number } | null>(null);
  const onDown = (e: ReactPointerEvent) => {
    if ((e.target as Element).closest("textarea,button") || closing.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: null, t: performance.now(), v: 0, last: e.clientY };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      field.current?.blur();
    }
    const now = performance.now();
    if (d.axis === "y") {
      const pull = Math.max(0, dy);
      d.v = ((e.clientY - d.last) / Math.max(1, now - d.t)) * 1000;
      d.last = e.clientY;
      d.t = now;
      pop.set(1 - Math.min(1, pull / POP_PULL));
      slide.set(1 - Math.min(1, Math.max(0, pull - POP_PULL) / SLIDE_PULL));
    } else {
      d.v = ((e.clientX - d.last) / Math.max(1, now - d.t)) * 1000;
      d.last = e.clientX;
      d.t = now;
      sx.set(Math.max(0, dx) * 0.85);
    }
  };
  const onUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const fresh = performance.now() - d.t < 80 ? d.v : 0;
    if (d.axis === "y") {
      if (pop.get() < 0.72 || fresh > 450) fold(null, -fresh / POP_PULL);
      else {
        animate(pop, 1, POP);
        animate(slide, 1, SLIDE);
      }
    } else if (d.axis === "x") {
      if (sx.get() > SWIPE_PX || fresh > 450) fold(null);
      else animate(sx, 0, POP);
    }
  };

  return (
    <div ref={layer} className="u-framed z-[70]" data-own-gesture>
      {/* 20% scrim: a tap outside only folds the box. */}
      <motion.div
        className="absolute inset-0 bg-scrim"
        style={{ opacity: scrim }}
        onPointerDown={(e) => {
          e.preventDefault();
          fold(null);
        }}
      />
      <motion.div
        role="dialog"
        aria-label={`Comment on ${o.item.title}`}
        className="absolute overflow-hidden bg-accent"
        style={{ left, top, width, height, x: sx, opacity: fade, borderBottomLeftRadius: corner, borderBottomRightRadius: corner }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {/* The top and the field, at their full size from the start: the pop uncovers them. */}
        <motion.div className="absolute left-0 top-0" style={{ x: innerX, y: headY, width: boxW }}>
          <Head shown={shown} count={text.length} />
          <div className="bg-paper" style={{ height: FIELD }}>
            <textarea
              ref={field}
              value={text}
              maxLength={COMMENT_MAX}
              onChange={(e) => setText(e.target.value)}
              placeholder="What should the next edition know?"
              aria-label="Your comment"
              className="block h-full w-full resize-none bg-transparent px-3 py-3 text-ink outline-none placeholder:text-ink/40"
              style={{ fontSize: 16, lineHeight: 1.35 }}
            />
          </div>
        </motion.div>
        {/* The bar: it is the choice, slid out; its keys come with the pop. */}
        <motion.div
          className="absolute bottom-0 left-0 flex items-center gap-2 bg-accent px-2"
          style={{ x: innerX, width: boxW, height: BAR, touchAction: "none" }}
        >
          {had ? (
            <Key onPress={remove} show={closeIn} className="mono px-3 text-paper">
              Delete
            </Key>
          ) : null}
          <span className="flex-1" />
          <Key onPress={send} show={closeIn} disabled={!canSend} className="mono bg-ink px-4 text-paper">
            Send
          </Key>
          <Key onPress={() => ready() && fold(null)} show={closeIn} label="Close" className="w-10 justify-center bg-ink text-paper">
            <Cross />
          </Key>
        </motion.div>
        {/* A 1 px ink edge round the element, whatever its size. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 border border-ink"
          style={{ borderBottomLeftRadius: corner, borderBottomRightRadius: corner }}
        />
      </motion.div>
    </div>
  );
}

function Head({ shown, count }: { shown: boolean; count: number }) {
  return (
    <div className="relative flex items-center justify-between bg-accent px-3 text-paper" style={{ height: HEAD, touchAction: "none" }}>
      {/* The red runs on above the top, for the pop's pass beyond its height. */}
      <span aria-hidden className="absolute inset-x-0 bottom-full bg-accent" style={{ height: BLEED }} />
      <FlapText text={shown ? "Comment" : ""} className="mono" />
      <span className="mono text-paper/70" style={{ opacity: shown ? 1 : 0, transition: "opacity .2s" }}>
        {count}/{COMMENT_MAX}
      </span>
    </div>
  );
}

function Key({
  children,
  onPress,
  show,
  disabled = false,
  label,
  className = "",
}: {
  children: React.ReactNode;
  onPress: () => void;
  show: MotionValue<number>;
  disabled?: boolean;
  label?: string;
  className?: string;
}) {
  const scale = useTransform(show, [0, 1], [0.4, 1]);
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onPress}
      className={`flex h-10 shrink-0 items-center disabled:opacity-40 ${className}`}
      style={{ scale, opacity: show }}
    >
      {children}
    </motion.button>
  );
}
