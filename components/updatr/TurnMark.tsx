"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ARROWS, ARROW_WEIGHT, TURN, turnHead } from "@/lib/updatr/arrows";
import { useFresh } from "@/lib/updatr/fresh";
import { MARK_BOX, MARK_CORE, MARK_FIT } from "./Mark";

/*
 * The cover's mark (Marcos, 8 Dec: "when there a new edition let's spin the
 * black arrow on the cover icon (box stays in place) and morph into the reload
 * double chevron"; then: "Make the icon flip to reload mode as soon as a new
 * edition is detected"). As soon as a newer Updatr is heard of
 * (lib/updatr/fresh.ts), the arrow turns once, clockwise, on its red square,
 * and as it turns it becomes the reload of the update key by the
 * menu's X (lib/updatr/arrows.ts, TURN): its head's corner opens into the top
 * arc, its shaft bends into the bottom one, and the two solid heads grow out of
 * the arcs' ends. The square stays where it is. It is one drawing changing,
 * never one glyph faded over another, at the arrow's weight throughout. Off
 * screen it waits, and turns when the cover comes back; with the news gone (an
 * update) it turns back the other way.
 */

const SPIN_S = 1.2;
const SPIN_EASE = [0.65, 0, 0.35, 1] as const;
/** Points along each stroke while it bends. */
const N = 24;
const HALF = ARROW_WEIGHT / 2;
const { k } = MARK_FIT;
/** The reload on the square's core: its centre, a touch above the middle. */
const TURN_AT = { x: MARK_BOX / 2, y: MARK_BOX / 2 - 0.5 };

type P = [number, number];
const lerp = (a: number, b: number, m: number) => a + (b - a) * m;
const smooth = (v: number) => {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
};
const onArrow = ([x, y]: P): P => [MARK_FIT.x + x * k, MARK_FIT.y + y * k];
const onTurn = ([x, y]: P): P => [TURN_AT.x + (x - TURN.c) * k, TURN_AT.y + (y - TURN.c) * k];
const circle = (deg: number): P => [TURN.c + TURN.r * Math.cos((deg * Math.PI) / 180), TURN.c + TURN.r * Math.sin((deg * Math.PI) / 180)];

// The arrow's two strokes, their ends carried half a weight on, as its square caps carry them.
const [tailX, tailY, tipX, tipY, headX, headY, cornerX, endY] = (ARROWS.out.match(/[\d.]+/g) ?? []).map(Number);
const along = Math.SQRT1_2 * HALF;
const tail: P = [tailX - along, tailY + along];
const tip: P = [tipX + along, tipY - along];
const headStart: P = [headX - HALF, headY];
const corner: P = [cornerX, headY];
const headEnd: P = [cornerX, endY + HALF];
const mix = (a: P, b: P, f: number): P => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];

/** Each stroke from the arrow to the reload, point for point: the head's corner to the top arc, the shaft (tip first) to the bottom one. */
const STROKES: { from: P[]; to: P[] }[] = [
  {
    from: Array.from({ length: N + 1 }, (_, i) => (i <= N / 2 ? mix(headStart, corner, i / (N / 2)) : mix(corner, headEnd, i / (N / 2) - 1))).map(onArrow),
    to: Array.from({ length: N + 1 }, (_, i) => onTurn(circle(lerp(TURN.arcs[0][0], TURN.arcs[0][1], i / N)))),
  },
  {
    from: Array.from({ length: N + 1 }, (_, i) => mix(tip, tail, i / N)).map(onArrow),
    to: Array.from({ length: N + 1 }, (_, i) => onTurn(circle(lerp(TURN.arcs[1][0], TURN.arcs[1][1], i / N)))),
  },
];
/** Each arc's head, as offsets from the arc's end, scaled onto the square. */
const HEADS: P[][] = TURN.arcs.map(([, b]) => {
  const [ex, ey] = circle(b);
  return turnHead(b).map(([x, y]) => [(x - ex) * k, (y - ey) * k] as P);
});

const f2 = (v: number) => v.toFixed(2);

/** The drawing at `t` (0 the arrow, 1 the reload): its strokes and its heads, turned. */
function shapeAt(t: number) {
  const m = smooth((t - 0.12) / 0.76);
  const grow = smooth((m - 0.35) / 0.65);
  const turn = (t * 2 * Math.PI) % (2 * Math.PI);
  const cx = lerp(MARK_CORE.x, TURN_AT.x, m);
  const cy = lerp(MARK_CORE.y, TURN_AT.y, m);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const spin = ([x, y]: P) => `${f2(cx + (x - cx) * cos - (y - cy) * sin)} ${f2(cy + (x - cx) * sin + (y - cy) * cos)}`;
  let strokes = "";
  let heads = "";
  STROKES.forEach(({ from, to }, s) => {
    const pts = from.map((a, i) => mix(a, to[i], m));
    strokes += `M${pts.map(spin).join("L")}`;
    if (grow > 0) {
      const [ex, ey] = pts[pts.length - 1];
      heads += `M${HEADS[s].map(([dx, dy]) => spin([ex + dx * grow, ey + dy * grow])).join("L")}Z`;
    }
  });
  return { strokes, heads };
}

/** The cover's mark: the arrow, or, while a newer Updatr is out, the reload it turns into. */
export function TurnMark({ className = "block h-full w-full" }: { className?: string }) {
  const on = !!useFresh().fresh;
  const [start] = useState(() => (on ? 1 : 0));
  const t = useMotionValue(start);
  const strokes = useTransform(t, (v) => shapeAt(v).strokes);
  const heads = useTransform(t, (v) => shapeAt(v).heads);
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref);
  const still = useReducedMotion();

  useEffect(() => {
    const to = on ? 1 : 0;
    if (t.get() === to) return;
    if (still) {
      t.set(to);
      return;
    }
    if (!inView) return;
    const a = animate(t, to, { duration: SPIN_S * Math.abs(to - t.get()), ease: SPIN_EASE });
    return () => a.stop();
  }, [on, inView, still, t]);

  return (
    <svg ref={ref} viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`} aria-hidden focusable="false" className={className}>
      <motion.path d={strokes} fill="none" stroke="currentColor" strokeWidth={ARROW_WEIGHT * k} strokeLinecap="butt" strokeLinejoin="miter" />
      <motion.path d={heads} fill="currentColor" />
    </svg>
  );
}
