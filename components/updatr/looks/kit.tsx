"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import type { Franchise, Item, NextUp } from "@/data/updatr/types";
import { countdown, dot } from "@/lib/updatr/format";
import { stillOf, type Issue } from "@/lib/updatr/issue";
import type { Tone } from "@/lib/updatr/lab";
import { HoldImage, type OpenFrom } from "../HoldImage";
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
}: {
  papers: Paper[];
  label: string;
  /** Told which paper unfolds, when the reader opens another. */
  onOpen?: (i: number) => void;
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
          <motion.div
            key={p.key}
            role="listitem"
            initial={false}
            animate={{ flexGrow: on ? 1 : 0 }}
            transition={UNFOLD}
            data-open={on}
            className={`relative min-h-0 shrink-0 overflow-hidden ${typeof paperClass === "function" ? paperClass(on, i) : paperClass}`}
            style={{ flexBasis: band, flexGrow: on ? 1 : 0 }}
          >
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
          </motion.div>
        );
      })}
    </div>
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
