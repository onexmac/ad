"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { IN_SCALE, IN_STEP } from "@/lib/tiles";
import type { Cover, Franchise, Item, NextUp } from "@/data/updatr/types";
import { countdown, dot } from "@/lib/updatr/format";
import { stillOf, type Issue } from "@/lib/updatr/issue";
import { PAINT, type Tone } from "@/lib/updatr/lab";
import { scrollTarget, viewRect } from "@/lib/updatr/scroller";
import { HoldImage, type OpenFrom } from "../HoldImage";
import { usePageLeave, usePageProgress } from "../Pages";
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
  /** Exactly this many screens, paged strictly (components/updatr/Pages.tsx). */
  screens?: number;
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
  /** A poster as a page (lib/updatr/posterItem.ts): what a tap on it opens. */
  posterItem: (n: NextUp) => Item;
  /** The cover's clip (scripts/updatr/cover.mjs), when the issue has one and its entry is the cover. */
  clip?: Cover;
  issueNo: number;
  /** The week in figures: its own entries, the suggested ones, the games that moved. */
  own: number;
  suggested: number;
  worlds: number;
  /** Open an article from its words: the picture with this key flies from its place when it is on screen. */
  open: (item: Item, key?: string, opts?: { variant?: "a" | "b" }) => void;
  /** What a picture needs to fly to its article and back (spread on a HoldImage; `Pic` does it). */
  fly: (
    item: Item,
    key: string,
    opts?: { variant?: "a" | "b" },
  ) => { flightKey: string; away: boolean; onOpen: (from: OpenFrom) => void; like?: Item };
  /** Is the picture with this key away in its article? What sits on it (a play mark) leaves with it. */
  away: (key: string) => boolean;
  /** A picture's caption when it is held. */
  cap: (item: Item) => { kicker: string; title: string };
  /** The pages that have a line in the contents, with their folios. Read while rendering, never before. */
  toc: () => { label: string; title: string; anchor: string; folio: string }[];
  /** Spring the issue to a page. */
  go: (anchor: string) => void;
  /** An entry by its id: this issue's, a kept edition's, or this device's copy of a saved or watched one. */
  lookup: (id: string) => Item | undefined;
  /** The editions kept (none past 16 days), newest first: each week's number, its last day, the days that brought news. */
  kept: { year: number; week: number; date: string; days: string[] }[];
  /** The latest issue's number. */
  latest: number;
  /** Open the issue of this week, as the calendar does. */
  pickIssue: (week: number) => void;
};

/** Fills the box it is put in (the box is `relative`, with a height of its own). */
export const FILL: CSSProperties = { position: "absolute", inset: 0, height: "100%" };

/** When an entry is for: the days left to its date while it is ahead, its day otherwise. */
export const whenLabel = (item: Item) => (item.when && item.status !== "out" ? countdown(item.when) : dot(item.date));

/**
 * An entry's picture: one image, black and white until it is held, filling
 * its box. A tap flies it to the article; a long hold lifts it, in colour.
 * Its box crops it by its focus, its faces kept (Marcos, 10 Dec: "Don't crop
 * faces on posts"; lib/updatr/focus.ts); a video's still is centred.
 */
export function Pic({
  ctx,
  item,
  k,
  still = false,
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
  variant?: "a" | "b";
  index?: string;
  /** "auto" fills the box; a ratio ("4 / 5") gives it a height of its own. */
  ratio?: string;
}) {
  const src = still ? stillOf(item) : item.image;
  return (
    <HoldImage
      src={src}
      alt={item.title}
      caption={ctx.cap(item)}
      fallbackTitle={item.title}
      ratio={ratio}
      index={index}
      style={ratio === "auto" ? FILL : undefined}
      focus={src && src === item.image ? item.focus : undefined}
      {...ctx.fly(item, k, { variant })}
    />
  );
}

/** What a poster's date says now (the count runs on the device's clock). */
export function usePosterWhen(n: NextUp): When {
  return whenOf(n, useNow());
}

/* ---------- pieces ---------- */

/*
 * How a page builds itself (Marcos, 6 Dec, on a Latest page: "Piece by
 * piece. The transition should rearrange like Tetris cascade fade in sort of
 * like magi0s but on this ui between sections."; 7 Dec, of the first build,
 * whose pieces slid in from the right: "the idea was vertical, you are
 * popping content from the side. Grow fade in pop slide up"):
 *
 * - A page is a board and what stands on it are its pieces: each part of its
 *   rail, a picture, a plate, a paper, a block, a key, a row. A piece comes
 *   as the indices' tiles do (lib/tiles.ts), and upward: it grows from
 *   well under its size, out of a fade, as it slides up into its place, and
 *   pops: a touch past it and back. Nothing comes from the side.
 * - They come one at a time, down the page: row by row from its top, and in
 *   a row from its right end to its left. So a rail builds from what it
 *   carries back to its number, and a sheet's upper plates stand before its
 *   lower ones.
 * - The scroll says when a piece may come: each has its turn at a share of
 *   its page's arrival, and never before some of it shows, so every piece is
 *   seen arriving and a slow drag places them one by one under the finger.
 *   A clock keeps them apart: on a flick that passes every turn at once they
 *   still come one after the other, a step between them, the last ones as
 *   the page lands. Scrolled back, the page comes apart the same way, last
 *   piece first, each sinking back to where it came from.
 * - A page that is left comes apart as it goes: its pieces rise on past
 *   their places, shrinking into a fade, the upper ones first, while the
 *   next page builds. Coming back to it, they return from there.
 * - When the issue comes (on load, and when another issue is swapped in), the
 *   page on screen builds the same way.
 *
 * This is upr (Marcos's name for it, 7 Dec: "the transition with the springy
 * grow fade"). It ends on one more move ("let's have the last element selected
 * when that element settles we select the first one so it transitions into
 * the default state of the screen"): where a page holds things one of which
 * is selected (a sheet's open plate, a stack's unfolded paper), the last one
 * is selected while the page builds, and a beat after the page is nearly in
 * and every piece of it is in full view, the first one is selected, on the
 * group's own spring (useUpr). It runs while the pieces are still rising and
 * popping and the rail's ring is still rolling, so the build and the hand-off
 * are one motion, with no wait between them (Marcos, 7 Dec: "a little sooner,
 * some overlap with the upr motion so it looks like a seamless interaction";
 * then "I still feel like I have to wait for the default position to happen,
 * overlap that animation with upr", and then "A tad less overlap"). A page goes back to its
 * last one only while it is off the screen, so nothing changes under the
 * reader's eyes but that one move.
 *
 * A hairline is drawn, not moved: from its right end as it comes, taken up
 * toward its left one as it goes.
 *
 * A piece inside a piece is part of it and does nothing of its own. A piece
 * is hidden until its stage brings it in. Reduced motion: every piece is
 * simply there.
 */

/** A piece locks a touch past its place and back: the indices' tile spring. */
export const LOCK = { stiffness: IN_SCALE.stiffness, damping: IN_SCALE.damping, mass: IN_SCALE.mass };
/** How far below its place a piece starts, and how far above it it leaves (px). */
const RISE = 32;
/**
 * The size it starts from and shrinks back to, both ways. It was 0.7, well
 * under a tile's (0.86, lib/tiles.ts), to be seen growing (Marcos, 7 Dec:
 * "try to grow the content from the fade out more"); then half that drop
 * (Marcos, 10 Dec: "don't reduce them as much").
 */
const SMALL = 0.85;
/** The share of its rise a piece fades over: the rest of its growth, and the pop, are in full view. */
const FADE = 0.4;
/** A page's arrival: its first piece may come once this much of it is in, the last of the run by BUILD_TO, never more than BUILD_STEP apart. */
const BUILD_FROM = 0.14;
const BUILD_TO = 0.84;
const BUILD_STEP = 0.09;
/** Whatever its turn, a piece may come by here. */
const BUILD_LAST = 0.93;
/** A piece waits until this much more of the page than its own top is in, so it is seen arriving (and has this much still showing as it leaves). */
const SEEN = 0.05;
/** Two pieces level with each other never share a turn: the left one's is this much later. */
const LEVEL_GAP = 0.04;
/** A page's leaving: its pieces go between these shares of it, never more than CLEAR_STEP apart. */
const CLEAR_FROM = 0.05;
const CLEAR_TO = 0.42;
const CLEAR_STEP = 0.07;
/** No piece leaves before this much of its page has: a page at rest is whole. */
const CLEAR_FIRST = 0.02;
/** A page is at rest within this of either end of its travel. */
const REST = 0.002;
/**
 * Upr's last move starts once every piece is this far into its entrance: past
 * its fade, so it is seen, and well before it settles. The page need not have
 * landed: past HAND_AT of it in is enough.
 */
const NEAR = FADE;
const HAND_AT = 0.9;
/** And then a beat: the build is seen a moment before the hand-off joins it (Marcos, 7 Dec: "A tad less overlap"). */
const BEAT = 160;
/** Edges this close (px) stand in line. */
const IN_LINE = 8;
/** The clock: a page's pieces come over about BUILD_MS, a step of IN_STEP at most between two; they go faster. */
const BUILD_MS = 360;
const CLEAR_MS = 200;
const CLEAR_STEP_MS = 26;

type Piece = {
  el: () => HTMLElement | null;
  /** Its page's arrival and its leaving (components/updatr/Pages.tsx). */
  page: MotionValue<number> | null;
  leave: MotionValue<number> | null;
  /** A hairline, drawn from an end instead of moved. */
  draw: boolean;
  /** Take its place, or stand off under it. `now`: with no move. */
  place: (there: boolean, now?: boolean) => void;
  /** Leave upward, or come back from there. */
  clear: (gone: boolean, now?: boolean) => void;
  /** It is far enough into its entrance for upr's last move to start. */
  near: () => boolean;
  /** Its board's: its turns (the share of its page's arrival it may come at, and of its leaving it goes at), and where it has been sent. */
  at: number;
  off: number;
  there: boolean;
  gone: boolean;
};
/** What a page's stage says to those listening (upr): the page is off the screen, or it is nearly in and every piece of it is in view. */
type Upr = "away" | "whole";
type Ear = (said: Upr) => void;
type Stage = { add: (piece: Piece) => () => void; hear: (page: MotionValue<number>, ear: Ear) => () => void };
const StageContext = createContext<Stage | null>(null);
/** Inside a piece. */
const InsideContext = createContext(false);

type Placed = { piece: Piece; left: number; right: number; top: number; bottom: number };

/**
 * Where a page's pieces stand on it, and its height: their places, wherever
 * they are now. Read from the element as it is drawn, not from its motion
 * values: a value set this frame is drawn the next. What is past the page's
 * edges (a strip's further cards) is `off` it.
 */
function placesOf(pieces: Piece[]) {
  const page = pieces
    .map((piece) => piece.el())
    .find(Boolean)
    ?.closest("section");
  const box = page?.getBoundingClientRect();
  if (!box || !box.width || !box.height) return null;
  const on: Placed[] = [];
  const off: Piece[] = [];
  for (const piece of pieces) {
    const el = piece.el();
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const drawn = getComputedStyle(el);
    let placed: Placed;
    if (piece.draw) {
      // Drawn: its full length from the end it is drawn from.
      const width = el.offsetWidth;
      const left = parseFloat(drawn.transformOrigin) < width / 2 ? r.left - box.left : r.right - box.left - width;
      placed = { piece, left, right: left + width, top: r.top - box.top, bottom: r.bottom - box.top };
    } else {
      // Risen and grown about its middle: back by as far as it has risen, at its full size.
      const moved = drawn.transform === "none" ? null : new DOMMatrixReadOnly(drawn.transform);
      const size = moved && moved.a > 0.05 ? moved.a : 1;
      const w = r.width / size;
      const h = r.height / size;
      const left = r.left + r.width / 2 - box.left - (moved?.m41 ?? 0) - w / 2;
      const top = r.top + r.height / 2 - box.top - (moved?.m42 ?? 0) - h / 2;
      placed = { piece, left, right: left + w, top, bottom: top + h };
    }
    if (r.height > 0 && placed.left < box.width - 1 && placed.right > 1 && placed.top < box.height - 1 && placed.bottom > 1) on.push(placed);
    else off.push(piece);
  }
  return { h: box.height, on, off };
}

const line = (px: number) => Math.round(px / IN_LINE);
/**
 * A page's pieces in rows, down the page. A row is what starts before any of
 * it has ended: a rail's ring, its name and its hairline; two cards side by
 * side. A tall piece stands in the row it starts in, not in those it runs past.
 */
function rowsOf(on: Placed[]) {
  const rows: Placed[][] = [];
  let ends = 0;
  for (const p of on.slice().sort((a, b) => a.top - b.top || b.right - a.right)) {
    const row = rows[rows.length - 1];
    if (row && p.top < ends - 1) {
      row.push(p);
      ends = Math.min(ends, p.bottom);
    } else {
      rows.push([p]);
      ends = p.bottom;
    }
  }
  return rows;
}
/** The order a row's pieces come in: right to left by their right edges; in line, the higher first. */
const arriving = (a: Placed, b: Placed) => line(b.right) - line(a.right) || line(a.top) - line(b.top) || b.left - a.left;
/** The order they leave in: left to right by their left edges; in line, the higher first. */
const leaving = (a: Placed, b: Placed) => line(a.left) - line(b.left) || line(a.top) - line(b.top) || a.right - b.right;
/** Do two pieces stand level (most of the shorter one beside the other)? */
const level = (a: Placed, b: Placed) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.bottom - a.top, b.bottom - b.top) / 2;

/** A page's pieces, and the clock that moves them one at a time. */
type Board = {
  page: MotionValue<number>;
  leave: MotionValue<number> | null;
  pieces: Set<Piece>;
  /** Those with a turn, in the order they come and in the order they leave. */
  coming: Piece[];
  going: Piece[];
  /** Its pieces, or where they stand, may have changed since their turns were given. */
  stale: boolean;
  /** When the next piece may move, and the timer to then. */
  free: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  stop: () => void;
  /** Upr: its page is off the screen; it has been since it last built whole (so the next build ends on its first thing); it is waiting for its pieces to come in. */
  away: boolean;
  armed: boolean;
  waiting: boolean;
};
/** The stage's state: the entrance has played; the issue has moved, so pieces follow their pages; who listens to which page. */
type Run = { played: boolean; live: boolean; ears: Map<MotionValue<number>, Set<Ear>> };

const tell = (run: Run, page: MotionValue<number>, said: Upr) => run.ears.get(page)?.forEach((ear) => ear(said));

/** Is a board's page off the screen (below it, or gone up past it)? Said once as it goes off. */
function aware(board: Board, run: Run) {
  const off = board.page.get() <= REST || (board.leave?.get() ?? 0) >= 1 - REST;
  if (off === board.away) return;
  board.away = off;
  if (!off) return;
  board.armed = true;
  tell(run, board.page, "away");
}

/** Upr's end: a page that has been off the screen is nearly in and every piece of it has been in view for a beat. Said once. */
function ripe(board: Board, run: Run) {
  if (!board.armed || board.waiting || !run.live) return;
  board.waiting = true;
  let since = 0;
  const check = () => {
    const whole = !board.away && board.page.get() >= HAND_AT && board.coming.length > 0 && board.coming.every((piece) => piece.there && !piece.gone);
    if (!whole || !board.armed) {
      board.waiting = false;
      return;
    }
    if (!board.coming.every((piece) => piece.near())) {
      since = 0;
      requestAnimationFrame(check);
      return;
    }
    since ||= performance.now();
    if (performance.now() - since < BEAT) {
      requestAnimationFrame(check);
      return;
    }
    board.waiting = false;
    board.armed = false;
    tell(run, board.page, "whole");
  };
  requestAnimationFrame(check);
}

/** Give a page's pieces their turns, from where they stand now. */
function setTurns(board: Board) {
  const places = placesOf([...board.pieces]);
  if (!places) return;
  board.stale = false;
  const { h, on, off } = places;
  // What is off the page has no turn: it is simply there.
  for (const piece of off) {
    piece.at = 0;
    piece.off = 2;
    if (!piece.there) {
      piece.there = true;
      piece.place(true, true);
    }
    if (piece.gone) {
      piece.gone = false;
      piece.clear(false, true);
    }
  }
  // Down the page, row by row.
  const rows = rowsOf(on);
  const coming = rows.flatMap((row) => row.slice().sort(arriving));
  const step = coming.length > 1 ? Math.min(BUILD_STEP, (BUILD_TO - BUILD_FROM) / (coming.length - 1)) : 0;
  coming.forEach((p, k) => {
    // Its place in the run, and not before it shows; after whatever stands level with it to its right.
    let at = Math.max(BUILD_FROM + k * step, p.top / h + SEEN);
    for (let j = 0; j < k; j++) if (level(coming[j], p)) at = Math.max(at, coming[j].piece.at + LEVEL_GAP);
    p.piece.at = Math.min(BUILD_LAST, at);
  });
  const going = rows.flatMap((row) => row.slice().sort(leaving));
  const stepOut = going.length > 1 ? Math.min(CLEAR_STEP, (CLEAR_TO - CLEAR_FROM) / (going.length - 1)) : 0;
  going.forEach((p, k) => {
    // Its place in the run, and while some of it still shows.
    p.piece.off = Math.max(CLEAR_FIRST, Math.min(CLEAR_FROM + k * stepOut, p.bottom / h - SEEN));
  });
  board.coming = coming.map((p) => p.piece);
  board.going = going.map((p) => p.piece);
}

const lastOf = (list: Piece[], test: (piece: Piece) => boolean) => {
  for (let i = list.length - 1; i >= 0; i--) if (test(list[i])) return list[i];
  return undefined;
};

/**
 * Move a board's next piece, if one is due and the clock allows, and come
 * back for the one after. One at a time: the next to come, else the last to
 * go back; the next to leave, else the last to return.
 */
function pump(board: Board, run: Run) {
  clearTimeout(board.timer);
  board.timer = undefined;
  const again = (ms: number) => {
    board.timer = setTimeout(() => pump(board, run), ms);
  };
  const now = performance.now();
  if (now < board.free) return again(board.free - now);
  if (board.stale) setTurns(board);
  const p = board.page.get();
  // Until the issue first moves, every piece belongs in its place.
  const here = (piece: Piece) => !run.live || p >= piece.at;
  // No leaving: a page that goes on up stays whole as it goes (Marcos, 10 Dec: "No I wanted the stickup fadout [gone]. Keep the cascade fade in spring, the growth in reverse").
  const { coming } = board;
  const slow = Math.max(18, Math.min(IN_STEP * 1000, BUILD_MS / Math.max(1, coming.length)));
  const fast = Math.max(12, Math.min(CLEAR_STEP_MS, CLEAR_MS / Math.max(1, coming.length)));
  let wait = slow;
  const come = coming.find((piece) => here(piece) && !piece.there);
  const back = come ? undefined : lastOf(coming, (piece) => !here(piece) && piece.there);
  if (come) {
    come.there = true;
    come.place(true);
  } else if (back) {
    back.there = false;
    back.place(false);
    wait = fast;
  } else return ripe(board, run);
  board.free = now + wait;
  again(wait);
}

/** Put a board's pieces where its page's place says, with no move: a page that is not on screen is not seen coming apart. One still waiting for its turn in the issue's entrance keeps it. */
function settle(board: Board) {
  const p = board.page.get();
  for (const piece of board.coming) {
    if (p < piece.at && piece.there) {
      piece.there = false;
      piece.place(false, true);
    }
  }
}

/**
 * Holds an issue's pieces, a board to a page, and builds the page on screen
 * when the issue comes. Mount it with the issue: another issue swapped in is
 * another stage (the fetch's screen lifts away over it as it builds).
 */
export function PieceStage({ children }: { children: ReactNode }) {
  const boards = useRef(new Map<MotionValue<number>, Board>());
  /** The pieces that have had their entrance: one mounted later is simply there. */
  const known = useRef(new WeakSet<Piece>());
  const state = useRef<Run>({ played: false, live: false, ears: new Map() });
  useEffect(() => {
    const run = state.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!run.played) {
      // Every piece has registered (children's effects run first).
      run.played = true;
      const view = viewRect();
      for (const board of boards.current.values()) {
        const all = [...board.pieces];
        for (const piece of all) known.current.add(piece);
        const box = all
          .map((piece) => piece.el())
          .find(Boolean)
          ?.closest("section")
          ?.getBoundingClientRect();
        const seen = !calm && !!box && box.bottom > view.y + 1 && box.top < view.y + view.h - 1;
        if (seen) setTurns(board);
        // The page on screen builds, a piece at a time; the rest are simply there.
        const turns = new Set(seen ? board.coming : []);
        for (const piece of all) {
          if (turns.has(piece)) continue;
          piece.there = true;
          piece.place(true, true);
        }
        if (seen) pump(board, run);
      }
    }
    if (run.live || calm) return;
    // The pages' places are measured a frame or two after they mount; until
    // the issue first moves, every piece belongs where it is. From then on a
    // piece follows its page.
    const target = scrollTarget();
    const go = () => {
      run.live = true;
      for (const board of boards.current.values()) {
        const p = board.page.get();
        const q = board.leave?.get() ?? 0;
        if (p > REST && q < 1 - REST) {
          // On screen: its pieces take their turns.
          setTurns(board);
          settle(board);
          pump(board, run);
          continue;
        }
        // Below the screen its pieces stand off, above it they have left: no need to measure a page nobody sees.
        board.away = true;
        board.armed = true;
        tell(run, board.page, "away");
        for (const piece of board.pieces) {
          if (p <= REST && piece.there) {
            piece.there = false;
            piece.place(false, true);
          }
        }
        board.stale = true;
      }
    };
    target.addEventListener("scroll", go, { once: true, passive: true });
    return () => target.removeEventListener("scroll", go);
  }, []);
  const stage = useMemo<Stage>(
    () => ({
      add(piece) {
        const run = state.current;
        const page = piece.page;
        if (!page) {
          // Off a page's clock (a tall page, or none): simply there, whatever it was doing before.
          piece.there = true;
          piece.place(true, true);
          piece.gone = false;
          piece.clear(false, true);
          return () => {};
        }
        let board = boards.current.get(page);
        if (!board) {
          const made: Board = {
            page,
            leave: piece.leave,
            pieces: new Set(),
            coming: [],
            going: [],
            stale: true,
            free: 0,
            timer: undefined,
            stop: () => {},
            away: false,
            armed: false,
            waiting: false,
          };
          const watch = (value: MotionValue<number>) => {
            let was = value.get();
            return value.on("change", (v) => {
              // As a page starts to move, its pieces take their turns from where they stand then.
              if ((was <= REST && v > REST) || (was >= 1 - REST && v < 1 - REST)) made.stale = true;
              was = v;
              if (!run.live) return;
              aware(made, run);
              pump(made, run);
            });
          };
          const stops = [watch(page), ...(piece.leave ? [watch(piece.leave)] : [])];
          made.stop = () => stops.forEach((stop) => stop());
          boards.current.set(page, made);
          board = made;
          if (run.live) aware(made, run);
        }
        const mine = board;
        mine.pieces.add(piece);
        mine.stale = true;
        if (run.played) {
          if (!known.current.has(piece)) {
            known.current.add(piece);
            piece.there = true;
            piece.place(true, true);
          }
          if (!mine.timer) mine.timer = setTimeout(() => pump(mine, run), 0);
        }
        return () => {
          mine.pieces.delete(piece);
          mine.stale = true;
          if (mine.pieces.size) return;
          clearTimeout(mine.timer);
          mine.timer = undefined;
          mine.stop();
          if (boards.current.get(page) === mine) boards.current.delete(page);
        };
      },
      hear(page, ear) {
        const run = state.current;
        let ears = run.ears.get(page);
        if (!ears) run.ears.set(page, (ears = new Set()));
        ears.add(ear);
        // A group that mounts on a page already off the screen starts as upr has it there.
        if (boards.current.get(page)?.away) ear("away");
        const mine = ears;
        return () => {
          mine.delete(ear);
          if (!mine.size && run.ears.get(page) === mine) run.ears.delete(page);
        };
      },
    }),
    [],
  );
  return <StageContext.Provider value={stage}>{children}</StageContext.Provider>;
}

const faded = (v: number) => Math.max(0, Math.min(1, v / FADE));
/**
 * In the folio paint a picture never fades all the way (Marcos, 10 Dec: "The
 * disappearing of the images when one scroll looks buggy on this version,
 * don't fade out completely"): a piece that holds one comes and goes from this
 * much of it, both ways; words still go from nothing.
 */
const PICTURE_FLOOR = PAINT === "folio" ? 0.5 : 0;

/**
 * A piece with an entrance of its own (a rail's ring rolling in): it takes its
 * turn as any piece, and `place` hears where the stage sends it (`now`: with
 * no move). It does not rise, it only fades in on its turn, and it leaves as
 * any piece does. Upr's last move waits until `near` says its entrance is far
 * enough along.
 */
export type OwnEntrance = { place: (there: boolean, now: boolean) => void; near: () => boolean };

/**
 * A piece's moves: what to spread on the motion element `ref` is on (nothing
 * where it is not a piece: off a stage, inside another piece, or `on` false).
 * `draw`: a hairline, drawn from its right end instead of moved. `own`: it
 * plays its own entrance (above).
 */
export function usePiece(
  ref: RefObject<HTMLElement | null>,
  { on = true, draw = false, own }: { on?: boolean; draw?: boolean; own?: OwnEntrance } = {},
) {
  const stage = useContext(StageContext);
  const inside = useContext(InsideContext);
  const active = on && !inside && !!stage;
  const page = usePageProgress();
  const leave = usePageLeave();
  // 1 once it has its place; 1 once it has left it.
  const wantIn = useMotionValue(active ? 0 : 1);
  const wantOut = useMotionValue(0);
  const inn = useSpring(wantIn, LOCK);
  const out = useSpring(wantOut, LOCK);
  const self = useRef<Piece | null>(null);
  const mine = useRef(own);
  // How much of it stays as it comes and goes: a picture's floor, read once it is in the page.
  const floor = useRef(0);
  useEffect(() => {
    floor.current = PICTURE_FLOOR && ref.current?.querySelector("img, video, iframe") ? PICTURE_FLOOR : 0;
  }, [ref]);
  useEffect(() => {
    mine.current = own;
  });
  useEffect(() => {
    if (!active || !stage) return;
    // The one piece for the life of the element, so its stage knows it again.
    const piece = (self.current ??= {
      el: () => ref.current,
      page,
      leave,
      draw,
      place: (there, now) => {
        wantIn.set(there ? 1 : 0);
        if (now) inn.jump(there ? 1 : 0);
        mine.current?.place(there, !!now);
      },
      clear: (gone, now) => {
        wantOut.set(gone ? 1 : 0);
        if (now) out.jump(gone ? 1 : 0);
      },
      // Sent in, not out, and most of the way: its pop and settle still to come.
      near: () => wantIn.get() === 1 && wantOut.get() === 0 && inn.get() >= NEAR && (mine.current?.near() ?? true),
      at: BUILD_FROM,
      off: CLEAR_TO,
      there: false,
      gone: false,
    });
    piece.page = page;
    piece.leave = leave;
    return stage.add(piece);
  }, [active, stage, ref, page, leave, draw, wantIn, wantOut, inn, out]);
  // Up into its place from under it, and on up out of it; grown from small, and back to it.
  // An own entrance comes in place: only its leaving moves it.
  const owned = !!own;
  const y = useTransform(() => (draw ? 0 : RISE * ((owned ? 0 : 1 - inn.get()) - out.get())));
  const scale = useTransform(() => (draw ? 1 : Math.max(0.5, SMALL + (1 - SMALL) * ((owned ? 1 : inn.get()) - out.get()))));
  const opacity = useTransform(() => floor.current + (1 - floor.current) * faded(inn.get()) * (1 - faded(out.get())));
  const scaleX = useTransform(() => Math.max(0, inn.get() * (1 - out.get())));
  // Drawn from its right end; taken up toward its left one.
  const transformOrigin = useTransform(() => (out.get() > 0.001 ? "0% 50%" : "100% 50%"));
  if (!active) return undefined;
  return draw ? { scaleX, opacity, transformOrigin } : { y, scale, opacity };
}

/**
 * Upr's last move, for a group of things one of which is selected (see
 * above): `count` things, `open` the selected one, `home` the one selected at
 * rest. `pick(i, now)` selects `i`; `now`, with no move (its page is off the
 * screen).
 */
export function useUpr(count: number, open: number, pick: (i: number, now: boolean) => void, home = 0) {
  const stage = useContext(StageContext);
  const page = usePageProgress();
  const latest = useRef({ count, open, pick, home });
  useEffect(() => {
    latest.current = { count, open, pick, home };
  });
  useEffect(() => {
    if (!stage || !page) return;
    return stage.hear(page, (said) => {
      const now = latest.current;
      if (now.count < 2) return;
      const i = said === "away" ? now.count - 1 : now.home;
      if (i !== now.open) now.pick(i, said === "away");
    });
  }, [stage, page]);
}

/** A piece of a page (see above). `data-piece` marks one in the page, for the checks. */
export function Piece({
  as = "div",
  draw,
  className,
  style,
  children,
}: {
  as?: "div" | "span";
  /** A hairline: drawn from its right end. */
  draw?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const piece = usePiece(ref, { draw });
  const Box = (as === "span" ? motion.span : motion.div) as typeof motion.div;
  return (
    <Box ref={ref} data-piece="" className={className} style={{ ...style, ...piece }}>
      <InsideContext.Provider value>{children}</InsideContext.Provider>
    </Box>
  );
}

/* ---------- papers ---------- */

/** Unfolding: a visible settle, a touch past and back. A sheet of plates reflows on it too. */
export const UNFOLD = { type: "spring", stiffness: 210, damping: 24, mass: 0.9 } as const;
/**
 * Upr's last move, the page growing into its default view: about twice as
 * long as a tap's unfolding, and smooth, with no pass beyond (Marcos, 7 Dec:
 * "the growth to default view a tad slower, smoother").
 */
export const SETTLE = { type: "spring", stiffness: 70, damping: 16, mass: 1 } as const;
/** How a pick moves: on a tap, at upr's end, or not at all (its page is off the screen). */
export type Pace = "tap" | "upr" | "now";
export const paceOf = (pace: Pace) => (pace === "now" ? { duration: 0 } : pace === "upr" ? SETTLE : UNFOLD);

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
  pieces = false,
}: {
  papers: Paper[];
  label: string;
  /** Told which paper unfolds: `tap`, the reader opened it (else the page's build moved it). */
  onOpen?: (i: number, tap: boolean) => void;
  /** The papers are pieces of their page (above). */
  pieces?: boolean;
  /** A folded paper's height: pixels, or a CSS length against the list's own box (`cqh`). */
  band?: number | string;
  gap?: number;
  /** The one unfolded at the start. */
  first?: number;
  className?: string;
  paperClass?: string | ((open: boolean, i: number) => string);
}) {
  const home = Math.min(first, Math.max(0, papers.length - 1));
  const [open, setOpen] = useState(home);
  // How the last pick moves: upr's own is slower, and one made while its page is off the screen takes no time.
  const [pace, setPace] = useState<Pace>("tap");
  useUpr(
    papers.length,
    open,
    (i, now) => {
      setPace(now ? "now" : "upr");
      setOpen(i);
      onOpen?.(i, false);
    },
    home,
  );
  const bandCss = typeof band === "number" ? `${band}px` : band;
  const rest = `(${papers.length - 1} * (${bandCss} + ${gap}px))`;
  return (
    <div
      role="list"
      aria-label={label}
      className={`flex min-h-0 flex-1 flex-col ${className}`}
      style={{ containerType: "size", gap, ["--paper-open" as string]: `calc(100cqh - ${rest})`, ["--paper-band" as string]: bandCss }}
    >
      {papers.map((p, i) => {
        const on = i === open;
        return (
          <PaperBox key={p.key} on={on} pace={pace} band={band} piece={pieces} className={typeof paperClass === "function" ? paperClass(on, i) : paperClass}>
            {p.render(on)}
            {on ? null : (
              <button
                type="button"
                aria-expanded={false}
                aria-label={`Open ${p.name}`}
                onClick={() => {
                  haptic.select();
                  setPace("tap");
                  setOpen(i);
                  onOpen?.(i, true);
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

/** One paper's box: its height is its share of the stack, on the spring; `piece`: it is a piece of its page too. */
function PaperBox({
  on,
  pace,
  band,
  piece,
  className,
  children,
}: {
  on: boolean;
  pace: Pace;
  band: number | string;
  piece: boolean;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const moves = usePiece(ref, { on: piece });
  return (
    <motion.div
      ref={ref}
      role="listitem"
      initial={false}
      animate={{ flexGrow: on ? 1 : 0 }}
      transition={paceOf(pace)}
      data-open={on}
      data-piece={piece ? "" : undefined}
      className={`relative min-h-0 shrink-0 overflow-hidden ${className}`}
      style={{ flexBasis: band, flexGrow: on ? 1 : 0, ...moves }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Inside a paper: a box as tall as an unfolded paper, held on the paper's
 * middle (or its top), so what is in it (a picture) stays the size it will be
 * and the paper opens over it. Folded, the paper shows a band of it: with
 * `focus`, the band of its picture's focus (its faces: lib/updatr/focus.ts),
 * so a folded paper never shows a face cut off (Marcos, 10 Dec: "Don't crop
 * faces on posts"); unfolded, it sits as it always did.
 */
export function PaperStill({
  children,
  anchor = "middle",
  less = 0,
  focus,
  className = "",
}: {
  children: ReactNode;
  anchor?: "middle" | "top";
  /** What the paper keeps for something else (a caption band), in pixels: the box is that much shorter. */
  less?: number;
  /** The line of its picture to keep in the folded band, 0 to 1 of its height: the picture's focus y (Item.focus). */
  focus?: number;
  className?: string;
}) {
  const h = less ? `calc(var(--paper-open) - ${less}px)` : "var(--paper-open)";
  // The box's line `at` sits on the paper's line `at` (as object-position does
  // with a picture), shifted so the unfolded paper holds it where the anchor does.
  const at = focus === undefined ? (anchor === "top" ? 0 : 0.5) : Math.min(1, Math.max(0, focus));
  const shift = (anchor === "top" ? 0 : less / 2) - at * less;
  const top = focus === undefined ? (anchor === "top" ? 0 : `calc(50% - ${h} / 2)`) : `calc((100% - ${h}) * ${at} + ${shift}px)`;
  return (
    <div className={`absolute inset-x-0 ${className}`} style={{ height: h, top }}>
      {children}
    </div>
  );
}
