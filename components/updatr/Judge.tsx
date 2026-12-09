"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type RefObject } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import type { Item } from "@/data/updatr/types";
import { scrollTarget } from "@/lib/updatr/scroller";
import { setVerdict, useTaste, verdictOf, type Verdict } from "@/lib/updatr/taste";
import { Heart } from "./LikeFan";
import { isHolding } from "./HoldImage";

/*
 * Judging a post where it stands (Marcos, 8 Dec: "Sliding to the left a post
 * on main should flap out text and glitch out image to make room to the like
 * and dislike button. Long slide should start to make the dislike button red
 * grow if released when complete then it dislikes the article. Disliked post
 * should have a bit of a red overlay cover on it.").
 *
 * - A finger that slides a post to the left clears it as it goes: its words
 *   flap out, letter by letter, left to right, and its picture glitches out
 *   the same way, in columns, left to right with the finger (glitchAt). In
 *   their place the two keys come in from its right edge, less
 *   (dislike) leading, more (like) behind it. Slid back, it all comes back
 *   the same way round.
 * - Let go past OPEN_SHARE of the way (or flung), it stays cleared with the
 *   keys up: a tap on one gives that verdict (again takes it back), a tap
 *   anywhere else or a scroll puts the post back. Let go short: it comes back.
 * - Slid on past the keys, the dislike key heats: it turns red and grows,
 *   taking the middle as like gives way. Full, it ticks; let go there and the
 *   post is disliked. Back short of full, it cools again and nothing is given.
 * - A disliked post wears a thin red cover (Disliked).
 *
 * The verdict is the same one the held picture gives (HoldImage, LikeFan):
 * lib/updatr/taste.ts.
 */

/** A slide left past this (and more sideways than down) is the post's; down first, it is the page's scroll. */
const ENGAGE_PX = 10;
/** The slide that clears the post and brings the keys all the way in. */
const OPEN_PX = 120;
/** Let go past this share of OPEN_PX (or flung left), it stays open. */
const OPEN_SHARE = 0.45;
/** Past OPEN_PX, this much more heats the dislike key to full. */
const LONG_PX = 120;
/** Past full, the slide gives this share of the finger's travel. */
const RUBBER = 0.25;
const FLING_PX_MS = 0.5;
/** The keys' side, and the room between them. */
export const JUDGE_KEY = 56;
const JUDGE_GAP = 6;
/** The words go blank between these shares of the clearing, left to right. */
const FLAP_FROM = 0.04;
const FLAP_TO = 0.6;
/** The caption's ground and the shade leave once the words are gone. */
const GROUND_FROM = 0.55;
const GROUND_TO = 0.9;

const SETTLE = { type: "spring", stiffness: 420, damping: 38 } as const;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** One post open at a time: opening another puts the last one back. */
let shut: (() => void) | null = null;

/** The next click after a slide is the slide's, not a tap on what was under the finger. */
function swallowClick() {
  const s = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener("click", s, true);
  window.setTimeout(() => document.removeEventListener("click", s, true), 500);
}

export type Judge = {
  /** How far the post is cleared: 0 whole, 1 cleared, the keys in. */
  out: MotionValue<number>;
  /** How hot the dislike key is: 1, let go and it dislikes. */
  heat: MotionValue<number>;
  /** How far the keys still have to come, in pixels. */
  shift: MotionValue<number>;
  open: boolean;
  verdict: Verdict | null;
  pick: (v: Verdict) => void;
  close: () => void;
  bind: {
    onPointerDown: (e: RPointerEvent<HTMLElement>) => void;
    onPointerMove: (e: RPointerEvent<HTMLElement>) => void;
    onPointerUp: (e: RPointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: RPointerEvent<HTMLElement>) => void;
  };
};

/** The slide on a post (`box`: the post's own element, which takes the handlers in `bind`). */
export function useJudge(item: Item, box: RefObject<HTMLElement | null>): Judge {
  useTaste();
  const verdict = verdictOf(item.id);
  const x = useMotionValue(0);
  const heat = useMotionValue(0);
  // Where the keys rest, just past the post's right edge: half its width and a key, kept up to date with its width.
  const span = useMotionValue(10_000);
  const out = useTransform(x, (v) => clamp01(v / OPEN_PX));
  const shift = useTransform(() => (1 - out.get()) ** 1.6 * span.get());
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  // Given: the key stays hot while the post goes back.
  const given = useRef(false);
  // The press that put the open post back (it is not a new slide).
  const shutBy = useRef<number | null>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; from: number; on: boolean; dead: boolean; lx: number; lt: number; vx: number } | null>(null);

  // This post's way back, the same function from render to render (`shut` holds it).
  const closeRef = useRef<() => void>(() => {});
  const me = useRef(() => closeRef.current());
  const settle = (to: number) => {
    if (to === 0) {
      openRef.current = false;
      setOpen(false);
      if (shut === me.current) shut = null;
    } else {
      if (shut && shut !== me.current) shut();
      shut = me.current;
      openRef.current = true;
      setOpen(true);
    }
    return animate(x, to, SETTLE);
  };
  const close = () => {
    void settle(0).then(() => {
      if (x.get() === 0) {
        given.current = false;
        heat.jump(0);
      }
    });
  };
  useLayoutEffect(() => {
    closeRef.current = close;
  });
  // The rest place follows the post's width (Marcos, 8 Dec: "Theres a bug where i can see the dislike box on some
  // posts": it rested at a guessed 240 px until the first slide measured the post, inside any post wider than that).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => span.set(el.offsetWidth / 2 + JUDGE_KEY + JUDGE_GAP);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [box, span]);
  const pick = (v: Verdict) => {
    haptic.select();
    setVerdict(item, verdict === v ? null : v);
    close();
  };

  // The dislike key follows the slide past the keys, unless the verdict is in and it is going home hot.
  useMotionValueEvent(x, "change", (v) => {
    if (given.current) return;
    const h = clamp01((v - OPEN_PX) / LONG_PX);
    const was = heat.get();
    heat.set(h);
    if (h >= 1 && was < 1) haptic.select();
  });

  // Open, a tap elsewhere or a scroll puts it back.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const keys = box.current?.querySelector("[data-judge-keys]");
      if (keys && e.target instanceof Node && keys.contains(e.target)) return;
      if (box.current && e.target instanceof Node && box.current.contains(e.target)) {
        // A tap on the post itself puts it back, and only that: no article, no new slide.
        swallowClick();
        shutBy.current = e.pointerId;
      }
      close();
    };
    const scroller = scrollTarget();
    const onScroll = () => close();
    document.addEventListener("pointerdown", away, true);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", away, true);
      scroller.removeEventListener("scroll", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const end = (e: RPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    swallowClick();
    const v = x.get();
    if (!cancelled && heat.get() >= 1) {
      haptic.complete();
      given.current = true;
      heat.set(1);
      setVerdict(item, "dislike");
      return close();
    }
    const flung = !cancelled && Math.abs(d.vx) > FLING_PX_MS ? (d.vx < 0 ? 1 : 0) : null;
    if (flung === 1 || (flung === null && v > OPEN_PX * OPEN_SHARE)) {
      if (!openRef.current) haptic.select();
      return void settle(OPEN_PX);
    }
    close();
  };

  const bind: Judge["bind"] = {
    onPointerDown: (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (shutBy.current === e.pointerId) {
        shutBy.current = null;
        return;
      }
      x.stop();
      drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: x.get(), on: false, dead: false, lx: e.clientX, lt: e.timeStamp, vx: 0 };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId || d.dead) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (!d.on) {
        // Down first, or a held picture: not ours.
        if (Math.abs(dy) > ENGAGE_PX && Math.abs(dy) >= Math.abs(dx)) return void (d.dead = true);
        if (isHolding()) return void (d.dead = true);
        const way = openRef.current ? Math.abs(dx) : -dx;
        if (way < ENGAGE_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        d.on = true;
        d.x0 = e.clientX;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      }
      const dt = Math.max(1, e.timeStamp - d.lt);
      d.vx = 0.7 * ((e.clientX - d.lx) / dt) + 0.3 * d.vx;
      d.lx = e.clientX;
      d.lt = e.timeStamp;
      const raw = d.from - (e.clientX - d.x0);
      const full = OPEN_PX + LONG_PX;
      x.set(raw <= 0 ? 0 : raw <= full ? raw : full + (raw - full) * RUBBER);
    },
    onPointerUp: (e) => end(e, false),
    onPointerCancel: (e) => end(e, true),
  };

  return { out, heat, shift, open, verdict, pick, close, bind };
}

/* ---------- the words ---------- */

const CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const TURN = 40;

/**
 * Words that flap out as `out` grows and back in as it falls (Eva lingo, flap
 * in): letter by letter, left to right, each blank once `out` passes its
 * share; coming back, each turns through a few others and lands. Each letter
 * keeps its cell, so nothing shifts; at rest it is plain text.
 */
export function FlapWords({ text, out, from = FLAP_FROM, to = FLAP_TO, flaps = CAPS }: { text: string; out: MotionValue<number>; from?: number; to?: number; flaps?: string }) {
  const [glyphs, setGlyphs] = useState<string[] | null>(null);
  useEffect(() => {
    const letters = [...text];
    const n = letters.length;
    const at = letters.map((_, i) => from + ((to - from) * i) / Math.max(1, n - 1));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // null: showing its own; -1: blank; else turning back in since then.
    const st: (number | null)[] = letters.map(() => null);
    const spins = letters.map((ch) => (ch === " " ? [] : Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => flaps[Math.floor(Math.random() * flaps.length)])));
    let raf = 0;
    const draw = () => {
      raf = 0;
      const now = performance.now();
      let turning = false;
      const next = letters.map((ch, i) => {
        const s = st[i];
        if (s === null || ch === " ") return ch;
        if (s < 0) return " ";
        const k = Math.floor((now - s) / TURN);
        if (k < spins[i].length) {
          turning = true;
          return spins[i][k];
        }
        st[i] = null;
        return ch;
      });
      if (!turning && out.get() <= 0 && st.every((s) => s === null)) return setGlyphs(null);
      setGlyphs((was) => (was && was.join("\u0000") === next.join("\u0000") ? was : next));
      if (turning) raf = requestAnimationFrame(draw);
    };
    const hear = (v: number) => {
      const now = performance.now();
      letters.forEach((_, i) => {
        if (v > at[i]) st[i] = -1;
        else if (st[i] === -1) st[i] = calm ? null : now;
      });
      if (!raf) raf = requestAnimationFrame(draw);
    };
    if (out.get() > 0) hear(out.get());
    const off = out.on("change", hear);
    return () => {
      off();
      cancelAnimationFrame(raf);
    };
  }, [text, out, from, to, flaps]);
  if (!glyphs) return <>{text}</>;
  let i = 0;
  const words = text.split(" ");
  return (
    <span aria-label={text}>
      {words.map((word, w) => {
        const cells = [...word].map((ch) => {
          const g = glyphs[i++];
          return (
            <span key={i} className="relative inline-block overflow-x-clip" aria-hidden>
              <span className="invisible">{ch}</span>
              <span className="absolute inset-0 text-center">{g === " " ? "" : g}</span>
            </span>
          );
        });
        if (w < words.length - 1) i++;
        return (
          <span key={w}>
            <span className="whitespace-nowrap">{cells}</span>
            {w < words.length - 1 ? " " : null}
          </span>
        );
      })}
    </span>
  );
}

/** What lies on the picture (the caption's ground, the shade): it goes once the words have. */
export function useGroundOut(out: MotionValue<number>) {
  return useTransform(out, (v) => 1 - smooth(GROUND_FROM, GROUND_TO, v));
}

/* ---------- the picture ---------- */

/** The picture goes over this share of the clearing, right to left with the finger (FLAP_FROM … FLAP_TO). */
const SWEEP_FROM = FLAP_FROM;
const SWEEP_TO = 0.85;
/** The glitching edge's width, and the picture's columns, as shares of its width (%). */
const EDGE = 22;
const COLUMNS = 36;
/** How often the edge's columns flicker anew along the slide. */
const FLICKERS = 90;
/** A fixed noise for draw `s`, `k`: the same glitch each time through, so coming back retraces it. */
const noise = (s: number, k: number) => {
  const t = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453;
  return t - Math.floor(t);
};
/** The columns' edges, each a little off the even grid, the same every time. */
const CUTS = Array.from({ length: COLUMNS + 1 }, (_, k) => (k === 0 ? 0 : k === COLUMNS ? 100 : (k * 100) / COLUMNS + (noise(0.5, k) - 0.5) * (60 / COLUMNS)));

/**
 * The picture's glitch at `v` (0 whole, 1 gone), vertical (Marcos, 8 Dec:
 * "The glitch has to be vertical so it fades as the finger slides like the
 * text flap out"), in columns, following the finger (Marcos, 8 Dec: "the
 * glitch is happening in reverse, it should follow the finger to the left and
 * behind come the boxes"): its edge moves right to left as the finger slides
 * left. Right of the edge the picture is gone, and the keys come in there,
 * behind it; left of it, whole. On the edge its columns flicker, fewer kept
 * the further right, anew as the finger moves on and held while it rests. A
 * clip on the one picture element, never a copy laid over it; slid back it
 * returns the same way.
 */
function glitchAt(v: number, down = false) {
  if (v <= SWEEP_FROM) return "none";
  // Gone: drawn to nothing at the side the edge ends on (the left; the bottom).
  if (v >= SWEEP_TO) return down ? "inset(100% 0% 0% 0%)" : "inset(0% 100% 0% 0%)";
  const p = ((v - SWEEP_FROM) / (SWEEP_TO - SWEEP_FROM)) * (100 + EDGE) - EDGE / 2;
  const s = Math.floor(v * FLICKERS);
  const bands: [number, number][] = [];
  for (let i = 0; i < COLUMNS; i++) {
    const a = CUTS[i];
    const b = CUTS[i + 1];
    const t = ((a + b) / 2 - (p - EDGE / 2)) / EDGE;
    if (!(t >= 1 || (t > 0 && noise(s, i + 1) < t))) continue;
    const last = bands[bands.length - 1];
    if (last && Math.abs(last[1] - a) < 0.001) last[1] = b;
    else bands.push([a, b]);
  }
  if (!bands.length) return down ? "inset(100% 0% 0% 0%)" : "inset(0% 100% 0% 0%)";
  if (bands.length === 1 && bands[0][0] <= 0 && bands[0][1] >= 100) return "none";
  // Down: worked from the top, drawn as it is, in rows; the edge goes down with the pull.
  if (down) return `polygon(${bands.map(([a, b]) => `0% ${a.toFixed(2)}%, 100% ${a.toFixed(2)}%, 100% ${b.toFixed(2)}%, 0% ${b.toFixed(2)}%`).join(", ")})`;
  // Worked from the left, drawn from the right: the edge leaves with the finger.
  const poly = bands
    .map(([a, b]) => [100 - b, 100 - a])
    .reverse()
    .map(([a, b]) => `${a.toFixed(2)}% 0%, ${a.toFixed(2)}% 100%, ${b.toFixed(2)}% 100%, ${b.toFixed(2)}% 0%`).join(", ");
  return `polygon(${poly})`;
}

/** The style that glitches the picture's own box out as `out` grows (and back in as it falls). */
export function useGlitch(out: MotionValue<number>) {
  const clipPath = useTransform(out, (v) => glitchAt(v));
  return { clipPath };
}

/**
 * The same glitch in rows, top to bottom (Marcos, 8 Dec: "swiping down to
 * reveal the calendar of previous editions should glitch out the video cover
 * from top to bottom (so horizontal glitch lines)"): the cover as the page is
 * pulled down; above the edge it is gone, below it whole.
 */
export function useGlitchDown(out: MotionValue<number>) {
  const clipPath = useTransform(out, (v) => glitchAt(v, true));
  return { clipPath };
}

/**
 * The glitch's value whose edge (the middle of its flickering band) sits at
 * `front` of the picture's height, 0 the top, 1 the bottom: so the edge can
 * be put where something on screen is (the calendar's sheet as it drops).
 */
export function glitchDownAt(front: number) {
  const k = (front * 100 + EDGE / 2) / (100 + EDGE);
  return SWEEP_FROM + Math.min(1, Math.max(0, k)) * (SWEEP_TO - SWEEP_FROM);
}


/* ---------- the keys ---------- */

/**
 * The two keys, in the middle of the cleared post: less (the crossed heart)
 * and more (the heart). They come in from the post's right edge with the
 * clearing, less leading. Heated (the long slide), less turns red and grows
 * into the middle while more gives way. A key whose verdict is in is filled.
 */
export function JudgeKeys({ judge }: { judge: Judge }) {
  const { out, heat, shift, open, verdict, pick } = judge;
  // At rest there are no keys at all, wherever they would sit.
  const shown = useTransform(out, (v) => (v > 0.001 ? "visible" : "hidden"));
  const lessX = useTransform(() => shift.get() + heat.get() * ((JUDGE_KEY + JUDGE_GAP) / 2));
  const moreX = useTransform(() => shift.get() * 1.18);
  const lessScale = useTransform(heat, (v) => 1 + 0.5 * smooth(0, 1, v));
  const moreScale = useTransform(heat, (v) => 1 - 0.4 * smooth(0, 0.7, v));
  const moreOpacity = useTransform(heat, (v) => 1 - smooth(0, 0.7, v));
  const hot = useTransform(heat, (v) => Math.round(100 * Math.max(v, verdict === "dislike" ? 1 : 0)));
  const lessGround = useTransform(hot, (h) => `color-mix(in srgb, var(--acc-ground) ${h}%, var(--judge-ground))`);
  const lessInk = useTransform(hot, (h) => `color-mix(in srgb, var(--acc-ink) ${h}%, var(--judge-ink))`);
  return (
    <motion.div data-judge-keys="" className={`hy-judge ${open ? "hy-judge-open" : ""}`} aria-hidden={!open} style={{ visibility: shown }}>
      <motion.button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label={verdict === "dislike" ? "Less like this. Take it back" : "Less like this"}
        onClick={() => pick("dislike")}
        className="hy-judge-key"
        style={{ x: lessX, scale: lessScale, background: lessGround, color: lessInk, zIndex: 1 }}
      >
        <Heart on={verdict === "dislike"} crossed size={20} />
      </motion.button>
      <motion.button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label={verdict === "like" ? "More like this. Take it back" : "More like this"}
        onClick={() => pick("like")}
        className={`hy-judge-key ${verdict === "like" ? "hy-judge-liked" : ""}`}
        style={{ x: moreX, scale: moreScale, opacity: moreOpacity }}
      >
        <Heart on={verdict === "like"} size={20} />
      </motion.button>
    </motion.div>
  );
}

/** A disliked post's thin red cover. */
export function Disliked({ on }: { on: boolean }) {
  return <span aria-hidden className="hy-disliked" style={{ opacity: on ? 1 : 0 }} />;
}
