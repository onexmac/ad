"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { haptic } from "@/lib/histok/haptic";
import { contentY, scrollTarget, scrollToY, scrollTop, viewHeight } from "@/lib/updatr/scroller";

export type Section = { anchor: string; label: string; folio: string };

/**
 * The abacus driven by a finger that started on the box (BottomBar): `start`
 * brings it up, `move` and `end` follow that finger, `cancel` lets it go.
 */
export type AbacusDrive = {
  start: () => boolean;
  move: (clientY: number) => void;
  end: (clientY: number) => void;
  cancel: () => void;
};
/** A finger from the box goes a section for this much of its travel at least (the rod's own pitch when that is more). */
const STEP_MIN = 16;

/** A bead: a square, the sheet's two units. */
const BEAD = 8;
/** The least room between two beads: they never touch. */
const GAP_MIN = 5;
/** The room the beads share out among their gaps, the most of it beside the one in view. */
const SPARE = 56;
/** How far from the one in view a gap still widens, in beads. */
const REACH = 1.15;
/** How fast the beads follow the page: their share of the way each sixtieth of a second. */
const FOLLOW = 0.28;
/** Shown this long after the scroll stops, unless a finger is on it. */
const LINGER_MS = 1400;

/**
 * The abacus (Marcos, 8 Dec: "From the box menu can we have a line with
 * squares as sections and have the go ábaco as you scroll down (never touching
 * each other just expanding a bit between them, the current one has the next
 * one more apart, they get closer the farther from the active one. User can
 * slide his finger there for a quick scroll."): a line that rises from the
 * menu box while the issue scrolls, a square for each section of the
 * contents, top to bottom in reading order. The beads slide along it as the
 * page goes: the widest gap is the one after the section in view, and the
 * gaps close in step by step away from it, never to touching. The rod's ends
 * stay put: the beads share out a fixed room. The one in view is the accent,
 * the ones read are filled, the ones ahead hollow.
 *
 * A finger on the line goes through the sections as it slides: each bead it
 * passes takes the issue straight to that section's first page, with a tick,
 * and the line stays while the finger is on it. Then it folds back into the
 * box a moment after the scroll stops.
 *
 * It also rises from the box itself (Marcos, 8 Dec: "While closed, sliding
 * up in the menu box should bring the slider (and be able to interact in the
 * same motion)"), and the slide is the scroll from its start (Marcos, 8 Dec:
 * "Sliding up from the box menu should trigger the scroll"): a finger that
 * slides up off the closed box brings the line up and scrolls the issue at
 * once, as a scroll does: up goes on through the issue, a section for each
 * bead's room of travel, with a tick, the lit bead going down the line as the
 * issue goes on (a scroll bar's way); down goes back. Where the finger lets
 * go, the issue stays; back where it started, the issue is back where it was.
 *
 * `right` and `bottom`: the box's place, so the line rises from its middle.
 */
export function Abacus({
  sections,
  hidden,
  right,
  bottom,
  box,
  onScrub,
  drive: driveRef,
}: {
  sections: Section[];
  hidden: boolean;
  right: string;
  bottom: string;
  /** The box's side: the line stands on its middle. */
  box: number;
  /** Take the issue to a section at once while the finger slides (null: the finger is off). */
  onScrub: (anchor: string | null) => void;
  /** Filled here: the line driven by a finger that started on the box. */
  drive?: RefObject<AbacusDrive | null>;
}) {
  const n = sections.length;
  const beads = useRef<(HTMLSpanElement | null)[]>([]);
  const rod = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const [here, setHere] = useState(0);
  const hereRef = useRef(0);
  const scrub = useRef<{ id: number; at: number } | null>(null);
  const linger = useRef(0);
  const tops = useRef<number[]>([]);
  const centre = useRef(0);
  const target = useRef(0);
  const raf = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  // A finger from the box: where its travel counts from, the section and the place it started at, the section it is at.
  const lift = useRef<{ y0: number | null; from: number; top0: number; at: number } | null>(null);
  const length = n * BEAD + Math.max(0, n - 1) * GAP_MIN + SPARE;

  /** Each section's first page, from the issue's top. */
  const measure = () => {
    tops.current = sections.map((s) => {
      const el = document.getElementById(s.anchor);
      return el ? Math.max(0, contentY(el)) : 0;
    });
  };

  /** Where the issue is, in beads: the section at the top of the screen and how far through it. */
  const read = () => {
    const t = tops.current;
    if (!t.length) return { at: 0, inView: 0 };
    const y = scrollTop() + 2;
    const mid = scrollTop() + viewHeight() / 2;
    let k = 0;
    let v = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] <= y) k = i;
      if (t[i] <= mid) v = i;
    }
    const span = k < t.length - 1 ? t[k + 1] - t[k] : 0;
    const through = span > 0 ? Math.max(0, Math.min(1, (y - t[k]) / span)) : 0;
    return { at: k + through, inView: v };
  };

  /** The beads' places along the rod for a centre (in beads): each gap's share of the spare room by its nearness to it. */
  const lay = (c: number) => {
    const weights = Array.from({ length: Math.max(0, n - 1) }, (_, g) => Math.exp(-((g - c) ** 2) / (2 * REACH * REACH)));
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    let y = 0;
    for (let i = 0; i < n; i++) {
      const el = beads.current[i];
      if (el) el.style.translate = `0 ${y.toFixed(2)}px`;
      if (i < n - 1) y += BEAD + GAP_MIN + (SPARE * weights[i]) / sum;
    }
  };

  const tick = () => {
    raf.current = 0;
    const d = target.current - centre.current;
    centre.current = Math.abs(d) < 0.002 ? target.current : centre.current + d * FOLLOW;
    lay(centre.current);
    if (centre.current !== target.current) raf.current = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  };

  const follow = () => {
    const { at, inView } = read();
    target.current = at;
    if (inView !== hereRef.current) {
      hereRef.current = inView;
      setHere(inView);
    }
    wake();
  };

  const hideLater = () => {
    window.clearTimeout(linger.current);
    linger.current = window.setTimeout(() => {
      if (!scrub.current && !lift.current) setShown(false);
    }, LINGER_MS);
  };

  // Laid out before the first paint, where the issue is; which bead is lit, a frame on.
  useLayoutEffect(() => {
    measure();
    const { at } = read();
    centre.current = target.current = at;
    lay(at);
    const id = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  useEffect(() => {
    const scroller = scrollTarget();
    const onScroll = () => {
      if (hidden) return;
      if (!scrub.current) measure();
      follow();
      setShown(true);
      hideLater();
    };
    const onResize = () => {
      measure();
      follow();
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(linger.current);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, n]);

  /** The section under the finger: its share of the rod, a bead's room each. */
  const under = (clientY: number, top: number) => Math.max(0, Math.min(n - 1, Math.round(((clientY - top) / length) * (n - 1))));
  const go = (i: number) => {
    if (scrub.current && scrub.current.at === i) return;
    if (scrub.current) scrub.current.at = i;
    haptic.select();
    onScrub(sections[i].anchor);
    hereRef.current = i;
    setHere(i);
    measure();
    target.current = i;
    wake();
  };

  // The finger from the box (above): the line follows it the way it follows a finger on itself.
  useEffect(() => {
    if (!driveRef) return;
    const release = () => {
      lift.current = null;
      if (scrub.current) {
        scrub.current = null;
        onScrub(null);
      }
      hideLater();
    };
    /** The issue at the section `i` sections on from where the finger started; at none on, back where it was. */
    const take = (l: NonNullable<typeof lift.current>, i: number) => {
      if (i === l.at) return;
      l.at = i;
      if (!scrub.current) scrub.current = { id: -1, at: -1 };
      if (i !== l.from) return go(i);
      scrub.current.at = i;
      haptic.select();
      scrollToY(l.top0);
      hereRef.current = i;
      setHere(i);
      measure();
      follow();
    };
    driveRef.current = {
      start: () => {
        if (hidden || n < 2) return false;
        window.clearTimeout(linger.current);
        measure();
        follow();
        lift.current = { y0: null, from: hereRef.current, top0: scrollTop(), at: hereRef.current };
        setShown(true);
        haptic.select();
        return true;
      },
      move: (y) => {
        const l = lift.current;
        if (!l) return;
        if (l.y0 === null) l.y0 = y;
        const step = Math.max(STEP_MIN, length / (n - 1));
        take(l, Math.max(0, Math.min(n - 1, l.from + Math.round((l.y0 - y) / step))));
      },
      end: (y) => {
        if (lift.current) driveRef.current?.move(y);
        release();
      },
      cancel: release,
    };
    return () => {
      driveRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driveRef, hidden, n, sections]);

  const on = shown && !hidden && n > 1;
  return (
    <div
      ref={root}
      aria-hidden
      className={`abacus ${on ? "abacus-on" : ""}`}
      style={{ right: `calc(${right} + ${box / 2}px - var(--abacus-hit) / 2)`, bottom: `calc(${bottom} + ${box}px + var(--abacus-lift))`, height: length, "--abacus-n": n } as React.CSSProperties}
      onPointerDown={(e) => {
        if (!on) return;
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
        window.clearTimeout(linger.current);
        scrub.current = { id: e.pointerId, at: -1 };
        go(under(e.clientY, e.currentTarget.getBoundingClientRect().top));
      }}
      onPointerMove={(e) => {
        if (scrub.current?.id !== e.pointerId) return;
        go(under(e.clientY, e.currentTarget.getBoundingClientRect().top));
      }}
      onPointerUp={(e) => {
        if (scrub.current?.id !== e.pointerId) return;
        scrub.current = null;
        onScrub(null);
        hideLater();
      }}
      onPointerCancel={() => {
        if (!scrub.current) return;
        scrub.current = null;
        onScrub(null);
        hideLater();
      }}
    >
      <span ref={rod} className="abacus-rod" style={{ top: BEAD / 2, bottom: BEAD / 2 }} />
      {sections.map((s, i) => (
        <span
          key={s.anchor}
          ref={(el) => {
            beads.current[i] = el;
          }}
          className={`abacus-bead ${i === here ? "abacus-here" : i < here ? "abacus-read" : ""}`}
          style={{ "--abacus-i": n - 1 - i } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
