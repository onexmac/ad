"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { IN_FADE, IN_FROM, IN_SCALE, IN_STEP, shuffle } from "@/lib/tiles";
import type { Franchise, Item, NextUp } from "@/data/updatr/types";
import { countdown, dot } from "@/lib/updatr/format";
import { stillOf, type Issue } from "@/lib/updatr/issue";
import type { Tone } from "@/lib/updatr/lab";
import { scrollTarget, viewRect } from "@/lib/updatr/scroller";
import { GROW_SPRING } from "../Grow";
import { HoldImage, type OpenFrom } from "../HoldImage";
import { usePageProgress } from "../Pages";
import { useNow, whenOf, type When } from "../NextUp";

/*
 * What a look with pages of its own is written with (lib/updatr/lab.ts).
 * MagazineScreen keeps the issue, the reader and the open article; a look
 * turns the issue into pages. Nothing in a look scrolls sideways: where
 * several things share a place they are Papers, stacked, one unfolded.
 */

/** One page of the issue: a screen tall, or `tall` and as long as it needs. */
export type Spec = {
  id: string;
  /** What the home square names. */
  name: string;
  tab: string;
  tall?: boolean;
  className?: string;
  /** Its tone; the app's pages take theirs from lib/updatr/lab.ts. */
  tone?: Tone;
  /** Its line in the contents, when it has one. */
  entry?: { label: string; title: string };
  render: (folio: string) => ReactNode;
};

/** What MagazineScreen hands a look. */
export type Ctx = {
  issue: Issue;
  /** This week's entries and the reader's picks. */
  items: Item[];
  franchises: Franchise[];
  byId: Record<string, Franchise>;
  /** Each followed game's next season or update, soonest first. */
  posters: NextUp[];
  issueNo: number;
  /** The week in figures: its own entries, the suggested ones, the games that moved. */
  own: number;
  suggested: number;
  worlds: number;
  /** Open an article from its words: the picture with this key flies from its place when it is on screen. */
  open: (item: Item, key?: string, opts?: { variant?: "a" | "b"; play?: boolean }) => void;
  /** What a picture needs to fly to its article and back (spread on a HoldImage; `Pic` does it). */
  fly: (
    item: Item,
    key: string,
    opts?: { variant?: "a" | "b"; play?: boolean },
  ) => { flightKey: string; away: boolean; onOpen: (from: OpenFrom) => void; like?: Item };
  /** Is the picture with this key away in its article? What sits on it (a play mark) leaves with it. */
  away: (key: string) => boolean;
  /** A picture's caption when it is held. */
  cap: (item: Item) => { kicker: string; title: string };
  /** The pages that have a line in the contents, with their folios. Read while rendering, never before. */
  toc: () => { label: string; title: string; anchor: string; folio: string }[];
  /** Spring the issue to a page. */
  go: (anchor: string) => void;
};

/** Fills the box it is put in (the box is `relative`, with a height of its own). */
export const FILL: CSSProperties = { position: "absolute", inset: 0, height: "100%" };

/** When an entry is for: the days left to its date while it is ahead, its day otherwise. */
export const whenLabel = (item: Item) => (item.when && item.status !== "out" ? countdown(item.when) : dot(item.date));

/**
 * An entry's picture: one image, black and white until it is held, filling
 * its box. A tap flies it to the article; a long hold lifts it, in colour.
 */
export function Pic({
  ctx,
  item,
  k,
  still = false,
  play = false,
  variant,
  index,
  ratio = "auto",
}: {
  ctx: Ctx;
  item: Item;
  /** Its key: unique to this place on the page. */
  k: string;
  /** Show the video's still instead of the entry's own picture. */
  still?: boolean;
  /** Open with the video starting. */
  play?: boolean;
  variant?: "a" | "b";
  index?: string;
  /** "auto" fills the box; a ratio ("4 / 5") gives it a height of its own. */
  ratio?: string;
}) {
  return (
    <HoldImage
      src={still ? stillOf(item) : item.image}
      alt={item.title}
      caption={ctx.cap(item)}
      fallbackTitle={item.title}
      ratio={ratio}
      index={index}
      style={ratio === "auto" ? FILL : undefined}
      {...ctx.fly(item, k, { variant, play })}
    />
  );
}

/** What a poster's date says now (the count runs on the device's clock). */
export function usePosterWhen(n: NextUp): When {
  return whenOf(n, useNow());
}

/* ---------- rise ---------- */

/*
 * How a page's parts arrive, as on the portal's own pages (components/tech-index;
 * Marcos, 6 Dec: "I want that here also how on scroll there's this cascade
 * springy growth fade in"):
 *
 * - On scroll, each part grows into place on a spring as its page comes up
 *   (Grow's: a little larger, a little higher, out of a fade), each a step
 *   behind the one before it, so a page arrives as a cascade. Scrolled back
 *   down it shrinks back the same way. It follows the page's arrival, not the
 *   part's own place, so a part low on the page is whole once the page has
 *   landed.
 * - When the issue comes (on load, and when another issue is swapped in), the
 *   parts on screen spring in one by one, in a random order (the indices'
 *   tiles, lib/tiles.ts); the rest are simply there.
 *
 * A part is hidden until its stage brings it in. Reduced motion: the parts
 * are simply there.
 */

type Part = { el: () => HTMLElement | null; come: (delay: number) => void; show: () => void; live: () => void };
type Stage = { add: (part: Part) => () => void };
const StageContext = createContext<Stage | null>(null);

/**
 * Holds an issue's parts and brings them in when it comes. Mount it with the
 * issue: another issue swapped in is another stage (the fetch's screen lifts
 * away over it as its parts come).
 */
export function RiseStage({ children }: { children: ReactNode }) {
  const parts = useRef(new Set<Part>());
  const played = useRef(false);
  const live = useRef(false);
  useEffect(() => {
    if (played.current) return;
    // Every part has registered (children's effects run first).
    played.current = true;
    const all = [...parts.current];
    const view = viewRect();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = calm
      ? []
      : shuffle(
          all.filter((part) => {
            const r = part.el()?.getBoundingClientRect();
            return !!r && r.height > 0 && r.bottom > view.y && r.top < view.y + view.h;
          }),
        );
    for (const part of all) if (!seen.includes(part)) part.show();
    seen.forEach((part, i) => part.come(i * IN_STEP));
    // The pages' places are measured a frame or two after they mount; until
    // the issue first moves, every part is where it belongs. From then on a
    // part follows its page.
    const target = scrollTarget();
    const go = () => {
      live.current = true;
      parts.current.forEach((part) => part.live());
    };
    target.addEventListener("scroll", go, { once: true, passive: true });
    return () => target.removeEventListener("scroll", go);
  }, []);
  const stage = useMemo<Stage>(
    () => ({
      add(part) {
        parts.current.add(part);
        if (played.current) part.show();
        if (live.current) part.live();
        return () => void parts.current.delete(part);
      },
    }),
    [],
  );
  return <StageContext.Provider value={stage}>{children}</StageContext.Provider>;
}

/** How far into its page's arrival a part starts to grow, and how much of the arrival it takes: each step of lag starts a little later. */
const RISE_FROM = 0.28;
const RISE_STEP = 0.08;
const RISE_SPAN = 0.45;
/** The last steps still have a stretch of the arrival to grow over. */
const RISE_STEPS = 8;

/**
 * A part's arrival: what to spread on the motion element `ref` is on. `lag`:
 * its place in the page's cascade. `on`: false leaves the element alone (for
 * a piece that only sometimes is a part).
 */
export function useRise(ref: RefObject<HTMLElement | null>, lag = 0, { from = 0.94, lift = 18, on = true }: { from?: number; lift?: number; on?: boolean } = {}) {
  const stage = useContext(StageContext);
  const staged = on && !!stage;
  const page = usePageProgress();
  const calm = useReducedMotion();
  const a = RISE_FROM + Math.min(lag, RISE_STEPS) * RISE_STEP;
  const b = Math.min(1, a + RISE_SPAN);
  // On a stage a part follows its page only once the issue has moved (RiseStage).
  const live = useMotionValue(staged ? 0 : 1);
  const source = useTransform(() => (on && page && !calm && live.get() ? Math.max(0, Math.min(1, (page.get() - a) / (b - a))) : 1));
  const grown = useSpring(source, GROW_SPRING);
  const inScale = useMotionValue(staged ? IN_FROM : 1);
  const inFade = useMotionValue(staged ? 0 : 1);
  useEffect(() => {
    if (!on || !stage) return;
    return stage.add({
      el: () => ref.current,
      show: () => {
        inScale.set(1);
        inFade.set(1);
      },
      come: (delay) => {
        animate(inScale, 1, { ...IN_SCALE, delay });
        animate(inFade, 1, { ...IN_FADE, delay });
      },
      live: () => {
        live.set(1);
        // Where its page is now, with no spring to get there: a page below the fold is not seen settling.
        grown.jump(source.get());
      },
    });
  }, [ref, on, stage, inScale, inFade, live, grown, source]);
  const scale = useTransform(() => (from + (1 - from) * grown.get()) * inScale.get());
  const y = useTransform(() => lift * (1 - grown.get()));
  const opacity = useTransform(() => (0.35 + 0.65 * Math.max(0, Math.min(1, grown.get()))) * inFade.get());
  return { scale, y, opacity, transformOrigin: "50% 100%" };
}

/** A part of a page (see above). */
export function Rise({
  lag,
  from,
  lift,
  className,
  style,
  children,
}: {
  /** Its place in the page's cascade: each step arrives a little after the one before. */
  lag?: number;
  from?: number;
  lift?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rise = useRise(ref, lag, { from, lift });
  return (
    <motion.div ref={ref} className={className} style={{ ...style, ...rise }}>
      {children}
    </motion.div>
  );
}

/* ---------- papers ---------- */

/** Unfolding: a visible settle, a touch past and back. A sheet of plates reflows on it too. */
export const UNFOLD = { type: "spring", stiffness: 210, damping: 24, mass: 0.9 } as const;

export type Paper = {
  key: string;
  /** What it is, for a screen reader: "Open <name>". */
  name: string;
  render: (open: boolean) => ReactNode;
};

/**
 * Papers: things that share a place, stacked. One is unfolded and takes the
 * room; the others are folded to a band. A tap on a band unfolds it and the
 * open one folds, each the same element growing or giving way (its real
 * height, on a spring: nothing is scaled, and nothing is laid over to fake it).
 *
 * It fills the height its parent gives it (put it in a flex column). Inside a
 * paper, `--paper-open` is the height of an unfolded one: a `PaperStill` uses
 * it to hold a picture at that size, so unfolding opens a window on a picture
 * that does not move or stretch.
 */
export function Papers({
  papers,
  label,
  band = 56,
  gap = 0,
  first = 0,
  className = "",
  paperClass = "",
  onOpen,
  rise,
}: {
  papers: Paper[];
  label: string;
  /** Told which paper unfolds, when the reader opens another. */
  onOpen?: (i: number) => void;
  /** The papers are parts of their page (Rise): the first one's place in its cascade, each next one a step behind. */
  rise?: number;
  /** A folded paper's height. */
  band?: number;
  gap?: number;
  /** The one unfolded at the start. */
  first?: number;
  className?: string;
  paperClass?: string | ((open: boolean, i: number) => string);
}) {
  const [open, setOpen] = useState(Math.min(first, Math.max(0, papers.length - 1)));
  const rest = (papers.length - 1) * (band + gap);
  return (
    <div
      role="list"
      aria-label={label}
      className={`flex min-h-0 flex-1 flex-col ${className}`}
      style={{ containerType: "size", gap, ["--paper-open" as string]: `calc(100cqh - ${rest}px)`, ["--paper-band" as string]: `${band}px` }}
    >
      {papers.map((p, i) => {
        const on = i === open;
        return (
          <PaperBox key={p.key} on={on} band={band} lag={rise === undefined ? undefined : rise + i} className={typeof paperClass === "function" ? paperClass(on, i) : paperClass}>
            {p.render(on)}
            {on ? null : (
              <button
                type="button"
                aria-expanded={false}
                aria-label={`Open ${p.name}`}
                onClick={() => {
                  haptic.select();
                  setOpen(i);
                  onOpen?.(i);
                }}
                className="absolute inset-0 z-[2]"
              />
            )}
          </PaperBox>
        );
      })}
    </div>
  );
}

/** One paper's box: its height is its share of the stack, on the spring; with a `lag` it is a part of its page too. */
function PaperBox({ on, band, lag, className, children }: { on: boolean; band: number; lag?: number; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const rise = useRise(ref, lag ?? 0, { on: lag !== undefined });
  return (
    <motion.div
      ref={ref}
      role="listitem"
      initial={false}
      animate={{ flexGrow: on ? 1 : 0 }}
      transition={UNFOLD}
      data-open={on}
      className={`relative min-h-0 shrink-0 overflow-hidden ${className}`}
      style={{ flexBasis: band, flexGrow: on ? 1 : 0, ...(lag === undefined ? null : rise) }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Inside a paper: a box as tall as an unfolded paper, held on the paper's
 * middle (or its top), so what is in it (a picture) stays the size it will be
 * and the paper opens over it. Folded, the paper shows a band of it.
 */
export function PaperStill({
  children,
  anchor = "middle",
  less = 0,
  className = "",
}: {
  children: ReactNode;
  anchor?: "middle" | "top";
  /** What the paper keeps for something else (a caption band), in pixels: the box is that much shorter. */
  less?: number;
  className?: string;
}) {
  const h = less ? `calc(var(--paper-open) - ${less}px)` : "var(--paper-open)";
  return (
    <div className={`absolute inset-x-0 ${className}`} style={{ height: h, top: anchor === "top" ? 0 : `calc(50% - ${h} / 2)` }}>
      {children}
    </div>
  );
}
