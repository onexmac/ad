"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type NextUp } from "@/data/updatr/types";
import { MONTHS, countdown, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { stillOf } from "@/lib/updatr/issue";
import { Arrow } from "../Arrow";
import { PlayGlyph } from "../Detail";
import { PressLike } from "../PressLike";
import { SnapStrip } from "../SnapStrip";
import { useFrame } from "../Frame";
import { FlapText } from "@/components/noticss/b/Flap";
import { PaperStill, Papers, Pic, usePosterWhen, whenLabel, type Ctx, type Spec } from "./kit";

/*
 * eva01 · hyperion: noir's voice on the technical sheet's furniture, with the
 * pictures leading (its faces, its scale and its pieces are in
 * app/(updatr)/kit/updatr/looks/hyperion.css).
 *
 * From noir: every title in heavy condensed capitals, flat blocks of the
 * accent, the wordmark across the page. From the technical sheet: a rail at
 * each page's head (its number in a ring, a hairline to a small square),
 * brackets, mono small print, blocks that abut.
 *
 * The picture is the largest thing on a page. A lead's picture is the page
 * and its title is set on it, or on a block that abuts it; pictures that
 * share a page are plates, edge to edge, each with its title on it; a
 * paper's caption covers only the lower left of its picture, so a folded
 * paper still shows its picture beside it. No picture is on two pages
 * (lib/updatr/issue.ts): the two pages that have none (the contents, the
 * briefs) are type on flat grounds.
 *
 * The issue reads in three movements, and a page's ground says which one it
 * is in, never alternating page by page (Marcos, 6 Dec: "Re arrange them. It
 * looks all over the place."):
 * - the issue, on black: the first page, the cover, the feature well (the
 *   feature, the dossier, the spotlight, the wardrobe), then the week's
 *   pictures (Latest, For you);
 * - the screen and the calendar, on the blue-grey: the trailers, the dates;
 * - type on the light ground: the contents, the briefs (which close the
 *   week's news), and the back matter the shell adds (Watching, the archive,
 *   the colophon).
 *
 * Set by the book:
 * - Sizes are the eight steps of the sheet's scale (hy-t1 … hy-t8), spaces
 *   multiples of its unit; none is written here.
 * - The accent marks one thing a page: the open paper, the cover's bar, the
 *   feature's block, the count. Nothing else is red.
 * - A number is a folio (the rail's ring, the contents' tabs) or a place in a
 *   run of pages (01 / 04). Plates and papers are not numbered.
 * - One caption line everywhere (Kick): CODE — Kind · when. A picture or a
 *   block that opens an article ends it with the drawn arrow; a video carries
 *   the play mark; a list's rows carry neither.
 * - No title is cut: each is sized for its place by its length (fit), and a
 *   page takes fewer things rather than shorter titles.
 *
 * Nothing scrolls sideways but the first page's posters (the old design's
 * strip, Marcos's ask): elsewhere what shares a place is Papers.
 */

/* ---------- marks ---------- */

/** Brackets in a picture's corners; they leave with the picture. */
function Brackets({ gone = false }: { gone?: boolean }) {
  return (
    <span aria-hidden className="hy-brackets" style={{ opacity: gone ? 0 : 1 }}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * A page's head, in the same place on every page: its number in a ring, its
 * name, a hairline to a small square, what it carries. `on`: on a picture.
 */
function Rail({ n, label, right, on = false }: { n: string; label: string; right?: ReactNode; on?: boolean }) {
  return (
    <div className={`hy-rail ${on ? "hy-rail-on" : ""}`}>
      <span className="hy-folio mono">{n}</span>
      <span className="hy-wide hy-t2 shrink-0">{label}</span>
      <span className="hy-line" />
      {right ? <span className="mono shrink-0 text-ink-soft">{right}</span> : null}
    </div>
  );
}

/** A run of pages says which one this is; a single page says what it holds. */
const pager = (i: number, of: number, alone: string) => (of > 1 ? `${pad(i + 1)} / ${pad(of)}` : alone);

/**
 * Small print that takes what is left of its cell: as many whole lines as
 * fit, the last one ending in an ellipsis, never half a line. With no room
 * for a line it shows nothing.
 */
function Fill({ className = "", children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const line = parseFloat(getComputedStyle(el).lineHeight);
      if (line) setLines(Math.floor((el.clientHeight + 1) / line));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <span ref={box} className={`block min-h-0 flex-1 self-stretch overflow-hidden ${className}`}>
      <span className="hy-lines" style={{ WebkitLineClamp: lines ?? undefined, visibility: lines === 0 ? "hidden" : undefined }}>
        {children}
      </span>
    </span>
  );
}

/** What an entry is: its game's code and its kind. */
const whatOf = (ctx: Ctx, item: Item) => `${ctx.byId[item.franchise]?.code ?? ""} — ${kindLabel[item.kind]}`;
/** When it is for; an entry with no date says only what it is. */
const whenOf = (item: Item) => (item.date || (item.when && item.status !== "out") ? whenLabel(item) : "");

/**
 * The caption line, the same everywhere: CODE — Kind · when. It is one line;
 * on a narrow plate (`wrap`) it may break, and only before the when. What
 * opens something ends the line with the drawn arrow. `by`: a credit at the
 * line's end, left out whole when the line has no room for it.
 */
function Kick({ what, when, wrap = false, arrow, by, className = "" }: { what: string; when?: string; wrap?: boolean; arrow?: "downRight" | "out"; by?: string; className?: string }) {
  return (
    <span className={`hy-kick ${by ? "hy-kick-pair" : ""} ${className}`}>
      <span className={by ? "whitespace-nowrap" : `min-w-0 flex-1 ${wrap ? "" : "truncate"}`}>
        <span className="whitespace-nowrap">
          {what}
          {when ? " ·" : ""}
        </span>
        {when ? " " : null}
        {when ? <span className="whitespace-nowrap">{when}</span> : null}
      </span>
      {by ? <span className="whitespace-nowrap">{by}</span> : null}
      {arrow ? <Arrow dir={arrow} /> : null}
    </span>
  );
}

/** A title's size for its place: the larger step while the title is short enough for it, the smaller past `at` characters. */
const fit = (title: string, at: number, large: string, small: string) => (title.length > at ? small : large);

const CLAMP = { 2: "line-clamp-2", 3: "line-clamp-3", 4: "line-clamp-4", 5: "line-clamp-5", 6: "line-clamp-6" } as const;

/* ---------- papers ---------- */

/** A folded paper is as tall as its caption: its line and a title of three lines. */
const BAND = 72;
/** The seam between papers (the sheet's unit). */
const SEAM = 4;
/**
 * A paper's caption covers the lower left of its picture (hy-cap, 64% wide).
 * Folded, the paper is as tall as the caption and the picture shows in the
 * window beside it: the one picture is carried over so its middle sits there,
 * and carried back as the paper unfolds.
 */
const CARRY = "32%";
const CARRIED = { type: "spring", stiffness: 210, damping: 30, mass: 0.9 } as const;

function Carried({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <motion.div initial={false} animate={{ x: open ? "0%" : CARRY }} transition={CARRIED} className="absolute inset-0">
      {children}
    </motion.div>
  );
}

/** The open paper's caption is the page's one block of the accent. */
const cap = (open: boolean) => `hy-cap ${open ? "tone-accent" : ""}`;

/**
 * A followed game's next season as the old design's poster box (Marcos, 6 Dec:
 * "Add the watching dates on top like the old design"): its key art at 2:3,
 * what is coming and when set on it, the date as large as the box allows. In
 * this look the art is black and white and the game is named on the caption
 * line, since its colours no longer say which one it is. A link to the source.
 */
function HyPoster({ n, franchise }: { n: NextUp; franchise?: Franchise }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  const state = when.est ? "Est." : when.time ? `${when.time} CR` : n.state === "tba" ? "No date" : "Official";
  return (
    <a
      href={n.url}
      target="_blank"
      rel="noreferrer"
      data-brand={n.franchise}
      aria-label={`${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`}
      className="poster hy-poster"
    >
      {n.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="poster-art" />
      ) : (
        <span className="poster-art poster-blank">{game}</span>
      )}
      <span className="poster-text">
        <Kick what={`${franchise?.code ?? n.franchise} — ${state}`} arrow="out" />
        <span className="poster-label">{n.label}</span>
        <span className="poster-date">{when.big}</span>
      </span>
    </a>
  );
}

/** What a strip's counter, bar and arrows take under its cards (SnapStrip: mt-5 and a 36 px row). */
const STRIP_FOOT = 56;
/** The strip's side margins (SnapStrip's px-5), the page's margin. */
const STRIP_SIDES = 40;

/**
 * Next up, on the first page: the posters in a strip that lands on a card,
 * each as tall as what is left of the page allows. Its swipes are sideways
 * only (pan-y passes the page's own slides through).
 */
function NextPosters({ ctx }: { ctx: Ctx }) {
  const box = useRef<HTMLDivElement>(null);
  const [fraction, setFraction] = useState(0.6);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const inner = el.clientWidth - STRIP_SIDES;
      if (inner <= 0) return;
      // A poster is 2:3: the width whose height fills the room, within reason.
      const f = (el.clientHeight - STRIP_FOOT) / 1.5 / inner;
      setFraction(Math.round(Math.max(0.42, Math.min(0.72, f)) * 1000) / 1000);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="mt-4 flex min-h-0 flex-1 flex-col justify-end">
      <SnapStrip
        label="Next up"
        fraction={fraction}
        gap={SEAM * 2}
        cards={ctx.posters.map((n) => (
          <HyPoster key={n.franchise} n={n} franchise={ctx.byId[n.franchise]} />
        ))}
      />
    </div>
  );
}

/** An entry as a paper: its picture, with its caption over the lower left. `note`: why it is here, in the picture's corner. */
function ItemPaper({ ctx, item, k, note, open, variant }: { ctx: Ctx; item: Item; k: string; note?: string; open: boolean; variant?: "a" | "b" }) {
  return (
    <div className={`absolute inset-0 ${open ? "" : "pointer-events-none"}`}>
      <PaperStill className="hy-still">
        <Carried open={open}>
          <Pic ctx={ctx} item={item} k={k} variant={variant} />
        </Carried>
        {note ? (
          <span aria-hidden className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
            <span className="hy-veil" />
            <span className="hy-corner">{note}</span>
          </span>
        ) : null}
      </PaperStill>
      <button type="button" tabIndex={open ? 0 : -1} onClick={() => ctx.open(item, k, { variant })} className={cap(open)} style={{ height: BAND }}>
        <span className="min-w-0 flex-1">
          <Kick what={whatOf(ctx, item)} when={whenOf(item)} arrow={open ? "downRight" : undefined} className={open ? "" : "text-ink-soft"} />
          <span className={`hy-caps hy-t4 mt-1 ${CLAMP[3]}`}>{item.title}</span>
        </span>
      </button>
    </div>
  );
}

/** Entries that share a page, stacked. */
function ItemPapers({
  ctx,
  items,
  label,
  keyOf,
  noteOf,
  variant,
  onOpen,
}: {
  ctx: Ctx;
  items: Item[];
  label: string;
  keyOf: (item: Item) => string;
  noteOf?: (item: Item) => string | undefined;
  variant?: "a" | "b";
  onOpen?: (i: number) => void;
}) {
  return (
    <Papers
      label={label}
      band={BAND}
      gap={SEAM}
      onOpen={onOpen}
      papers={items.map((item) => ({
        key: item.id,
        name: item.title,
        render: (open) => <ItemPaper ctx={ctx} item={item} k={keyOf(item)} note={noteOf?.(item)} open={open} variant={variant} />,
      }))}
    />
  );
}

const chunk = <T,>(list: T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
};

/** What a game is, for For you's line: its own genre, its franchise's, or what kind of entry it is. */
const genreOf = (ctx: Ctx, item: Item) => item.genre ?? ctx.byId[item.franchise]?.genre ?? kindLabel[item.kind];

/** What the line's letters turn through: it is set in capitals. */
const CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * A For you page (Marcos, 6 Dec: "the for you tells me nothing, animate that
 * status indicator with something useful", then "genre of the games in the
 * section below"). Under the rail, a status line: a small square and the open
 * paper's genre, which flaps in when the page comes into view and flaps over
 * to another's when that paper opens; the square blinks as it changes. Why
 * each is here stays in its picture's corner, when the taste gave a reason.
 */
function ForYouPage({ ctx, items, folio, rail, hint }: { ctx: Ctx; items: Item[]; folio: string; rail: string; hint: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  const seen = useInView(page, { root: useFrame(), amount: 0.5, once: true });
  const [open, setOpen] = useState(0);
  const genre = seen ? genreOf(ctx, items[open] ?? items[0]) : "";
  return (
    <div ref={page} className="hy-page">
      <div className="hy-head">
        <Rail n={folio} label="For you" right={rail} />
        <p className="hy-note hy-genre pb-4">
          <span key={genre} aria-hidden className="hy-led" />
          <FlapText text={genre} flaps={CAPS} className="min-w-0 flex-1 truncate" />
          {hint ? <span className="shrink-0 text-ink-soft">Hold: more / less</span> : null}
        </p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <ItemPapers
          ctx={ctx}
          items={items}
          label="For you"
          keyOf={(item) => `h-you-${item.id}`}
          noteOf={(item) => (item.suggested ? (item.suggested.reason ?? undefined) : "Also this week")}
          onOpen={setOpen}
        />
      </div>
    </div>
  );
}

/* ---------- plates ---------- */

/**
 * A plate: a picture that fills its cell, its caption line and its title on
 * it, at the foot, on a shade. A tap anywhere opens it (the words lie on the
 * picture and leave with it). `wide`: it runs across the page, so its words
 * keep the page's margin.
 */
function Plate({
  ctx,
  item,
  k,
  size = "hy-t4",
  wide = false,
  variant,
  className = "",
}: {
  ctx: Ctx;
  item: Item;
  k: string;
  /** The title's step. */
  size?: string;
  wide?: boolean;
  variant?: "a" | "b";
  className?: string;
}) {
  return (
    <div className={`relative h-full min-h-0 overflow-hidden ${className}`}>
      <Pic ctx={ctx} item={item} k={k} variant={variant} />
      <div aria-hidden className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
        <span className="hy-shade" />
        <span className={`hy-words ${wide ? "hy-words-wide" : ""}`}>
          <Kick what={whatOf(ctx, item)} when={whenOf(item)} wrap arrow="downRight" className="text-on-scrim/75" />
          <span className={`hy-caps mt-1 ${size} ${CLAMP[6]}`}>{item.title}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * Plates that share a page, edge to edge, laid out by how many there are: one
 * is the page; two stand one over the other; three are one across and two
 * under it; four are two by two. A plate across the page takes a larger title.
 */
function Sheet({ ctx, items, keyOf, columns = false }: { ctx: Ctx; items: Item[]; keyOf: (item: Item) => string; columns?: boolean }) {
  const n = items.length;
  const shape = n === 1 ? "grid-rows-1" : n === 2 ? (columns ? "grid-cols-2 grid-rows-1" : "grid-rows-2") : n === 3 ? "grid-cols-2 hy-sheet-3" : "grid-cols-2 grid-rows-2";
  return (
    <div className={`grid min-h-0 flex-1 gap-1 ${shape}`}>
      {items.map((item, i) => {
        const across = n === 1 || (n === 2 && !columns) || (n === 3 && i === 0);
        const size = n === 1 ? fit(item.title, 64, "hy-t7", "hy-t6") : across ? "hy-t6" : n === 2 ? "hy-t5" : "hy-t4";
        return <Plate key={item.id} ctx={ctx} item={item} k={keyOf(item)} size={size} wide={across} className={n === 3 && i === 0 ? "col-span-2" : ""} />;
      })}
    </div>
  );
}

/** A video's mark on its still; it leaves with the still. */
function PlayMark({ gone }: { gone: boolean }) {
  return (
    <span aria-hidden className="tone-accent hy-play" style={{ opacity: gone ? 0 : 1 }}>
      <PlayGlyph size={16} />
    </span>
  );
}

/* ---------- the week in a sentence, and the contents ---------- */

function Contents({ ctx, folio, next }: { ctx: Ctx; folio: string; next: string }) {
  const toc = ctx.toc();
  const rows = Math.ceil(toc.length / 2);
  return (
    <div className="flex h-full flex-col">
      <div className="tone-accent hy-head pb-4">
        <Rail n={folio} label="Status" right={`Nº${ctx.issueNo}`} />
        <p className="hy-caps hy-t7">
          {spell(ctx.items.length)} things moved across {spell(ctx.worlds)} worlds this week.
        </p>
        <p className="hy-note mt-3">
          {pad(ctx.own)} entries · {pad(ctx.suggested)} suggested · next date {next}
        </p>
      </div>
      <div className="tone-inverse flex min-h-0 flex-1 flex-col pb-[var(--hy-foot)] pt-3">
        <div className="hy-rail px-5">
          <h2 className="hy-wide hy-t2 shrink-0">Contents</h2>
          <span className="hy-line" />
          <span className="mono shrink-0 text-ink-soft">{pad(toc.length)} pages</span>
        </div>
        <ol className="grid min-h-0 flex-1 grid-cols-2 border-t border-rule-soft" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
          {toc.map((c, i) => (
            <li key={c.anchor} className={`flex min-h-0 border-b border-rule-soft ${i % 2 === 0 ? "border-r" : ""}`}>
              <motion.a
                href={`#${c.anchor}`}
                whileTap={{ scale: 0.97 }}
                transition={springs.snappy}
                onClick={(e) => {
                  e.preventDefault();
                  haptic.select();
                  ctx.go(c.anchor);
                }}
                className={`hy-row ${i % 2 ? "hy-row-in" : ""}`}
              >
                <span className="hy-tab hy-num">{c.folio}</span>
                <span className="hy-caps hy-t5 truncate">{c.label}</span>
              </motion.a>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ---------- videos ---------- */

/** A video's still across the page, its mark in the corner, and what it is underneath. */
function Reel({ ctx, item, k }: { ctx: Ctx; item: Item; k: string }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <Pic ctx={ctx} item={item} k={k} still play />
        <PlayMark gone={ctx.away(k)} />
      </div>
      <button type="button" onClick={() => ctx.open(item, k, { play: true })} className="block shrink-0 px-5 pt-2 text-left">
        <Kick what={whatOf(ctx, item)} when={whenOf(item)} by={item.video?.by} className="text-ink-soft" />
        <span className={`hy-caps hy-t5 mt-1 ${CLAMP[3]}`}>{item.title}</span>
      </button>
    </div>
  );
}

/* ---------- dates ---------- */

/** A dial: twelve ticks, a cross, and a hand at the share of thirty days still to go. */
function Dial({ days }: { days: number }) {
  const turn = (Math.min(30, Math.max(0, days)) / 30) * 360;
  return (
    <svg viewBox="0 0 100 100" width="96" height="96" aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth="1" className="shrink-0 text-ink-soft">
      <circle cx="50" cy="50" r="46" />
      <circle cx="50" cy="50" r="30" strokeDasharray="1 4" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 4V10" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <path d="M50 38V62M38 50H62" />
      <path d="M50 50V8" transform={`rotate(${-turn} 50 50)`} stroke="var(--ink)" strokeWidth="1.5" />
    </svg>
  );
}

type Lead = { days: number; title: string; what: string; date: string; est: boolean; item?: Item; href?: string };

/** The next date: its count in numerals as large as the block gives them (the page's one red thing), beside its picture when it has one of its own, its dial when not. */
function Countdown({ ctx, lead, art }: { ctx: Ctx; lead: Lead; art: boolean }) {
  const item = lead.item;
  const k = item ? `h-next-${item.id}` : "";
  const count = <span className={`hy-caps hy-count block text-accent ${lead.days > 99 ? "hy-count-long" : ""}`}>{pad(lead.days)}</span>;
  const words = (
    <>
      <span className="hy-kick hy-kick-rule mt-3 text-ink-soft">
        <span className="shrink-0">Days until{lead.est ? " · est." : ""}</span>
        <span className="hy-line" />
      </span>
      <span className={`hy-caps hy-t5 mt-2 ${CLAMP[4]}`}>{lead.title}</span>
      <Kick what={lead.what} when={lead.date} wrap={art} arrow={lead.href ? "out" : "downRight"} className="mt-2 text-ink-soft" />
    </>
  );
  // With a picture of its own the count and its words stand beside it; without, the dial stands beside the count and the words run the page's width.
  const body =
    item && art ? (
      words
    ) : (
      <>
        <span className="flex items-start justify-between gap-3">
          {count}
          <Dial days={lead.days} />
        </span>
        {words}
      </>
    );
  if (item && art) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_42%] gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={springs.popping}
          onClick={() => {
            haptic.select();
            ctx.open(item, k, { variant: "b" });
          }}
          className="block min-w-0 pl-5 text-left"
        >
          {count}
          {body}
        </motion.button>
        <div className="relative min-h-50">
          <Pic ctx={ctx} item={item} k={k} variant="b" />
          <Brackets gone={ctx.away(k)} />
        </div>
      </div>
    );
  }
  if (item) {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={springs.popping}
        onClick={() => {
          haptic.select();
          ctx.open(item, undefined, { variant: "b" });
        }}
        className="block w-full px-5 text-left"
      >
        {body}
      </motion.button>
    );
  }
  return (
    <a href={lead.href} target="_blank" rel="noreferrer" className="block px-5">
      {body}
    </a>
  );
}

/**
 * Dates as rows that share the page: the day in numerals in the list's first
 * column, then what it is, how long is left, and its picture when it has one
 * of its own. `roomy`: few rows, so each stands taller and takes a larger title.
 */
function DateRows({ ctx, items, roomy = false, art }: { ctx: Ctx; items: Item[]; roomy?: boolean; art: (item: Item) => boolean }) {
  return (
    <ol className="flex min-h-0 flex-1 flex-col border-t border-rule-soft">
      {items.map((item) => {
        const [, m, d] = item.when!.split("-");
        const pic = art(item);
        const k = `h-date-${item.id}`;
        return (
          <li key={item.id} className={`flex min-h-12 flex-1 border-b border-rule-soft ${roomy ? "max-h-40" : "max-h-24"}`}>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98, x: 4 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(item, pic ? k : undefined, { variant: "b" });
              }}
              className={`hy-row ${pic ? "pr-3" : "pr-5"}`}
            >
              <span>
                <span className={`hy-caps block ${roomy ? "hy-t7" : "hy-t6"}`}>{d}</span>
                <span className="hy-note block">{MONTHS[Number(m) - 1]}</span>
              </span>
              <span className="min-w-0">
                <Kick what={whatOf(ctx, item)} when={countdown(item.when!)} className="text-ink-soft" />
                <span className={`hy-caps mt-1 ${roomy ? "hy-t5" : "hy-t4"} ${CLAMP[3]}`}>{item.title}</span>
              </span>
            </motion.button>
            {pic ? (
              <div className="hy-date-pic">
                <Pic ctx={ctx} item={item} k={k} variant="b" />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- the pages ---------- */

export function hyperionPages(ctx: Ctx): Spec[] {
  const { issue, byId, issueNo } = ctx;
  const code = (item: Item) => byId[item.franchise]?.code ?? "";
  const front: Spec[] = [];
  const latest: Spec[] = [];
  const dates: Spec[] = [];

  // 01 The first page: the issue on the rail, the wordmark across the page,
  // and each followed game's next season as a poster box, in a strip. The
  // issue's date is the edition picker's to say.
  front.push({
    id: "top",
    name: "Next up",
    tab: "issue",
    render: (folio) => (
      <div className="hy-page">
        <div className="hy-head">
          <Rail n={folio} label={`Issue ${issueNo}`} right={ctx.posters.length ? `Next up — ${pad(ctx.posters.length)}` : undefined} />
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={springs.settling} className="hy-caps hy-mast">
            Updatr
          </motion.h1>
        </div>
        {ctx.posters.length ? <NextPosters ctx={ctx} /> : null}
      </div>
    ),
  });

  // The cover story: its picture is the page and its title is set on it, over
  // one bar of the accent that opens it.
  if (issue.cover) {
    const c = issue.cover;
    const k = `h-cover-${c.id}`;
    front.push({
      id: "cover",
      name: "Cover",
      tab: "issue",
      className: "bg-scrim",
      entry: { label: "Cover", title: c.title },
      render: (folio) => (
        <div className="relative h-full">
          <Pic ctx={ctx} item={c} k={k} />
          <div className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
            <span className="hy-shade hy-shade-deep" />
            <div className="hy-head hy-head-on">
              <Rail n={folio} label="Cover" on />
            </div>
            <div className="hy-foot text-on-scrim">
              <Kick what={whatOf(ctx, c)} when={whenOf(c)} className="text-on-scrim/75" />
              <p className={`hy-caps mt-2 ${fit(c.title, 56, "hy-t8", "hy-t7")} ${CLAMP[5]}`}>{c.title}</p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={springs.snappy}
                onClick={() => {
                  haptic.select();
                  ctx.open(c, k);
                }}
                className="tone-accent mono pointer-events-auto mt-4 flex h-11 w-full items-center justify-between px-3"
              >
                Read
                <Arrow dir="downRight" />
              </motion.button>
            </div>
          </div>
        </div>
      ),
    });
  }

  // The next date to watch. With no dated entry ahead, the soonest season on the posters leads.
  const next = issue.next;
  const soon = ctx.posters.find((n) => n.at && daysFrom(n.at.slice(0, 10)) > 0);
  const lead: Lead | null = next
    ? { days: Math.max(0, daysFrom(next.when!)), title: next.title, what: whatOf(ctx, next), date: dot(next.when), est: false, item: next }
    : soon
      ? {
          days: daysFrom(soon.at!.slice(0, 10)),
          title: `${byId[soon.franchise]?.name ?? soon.franchise}: ${soon.label}`,
          what: soon.source,
          date: dot(soon.at!.slice(0, 10)),
          est: soon.state === "expected",
          href: soon.url,
        }
      : null;

  // The week in a sentence, on the accent, over the contents on the light ground.
  front.push({
    id: "contents",
    name: "Contents",
    tab: "issue",
    render: (folio) => <Contents ctx={ctx} folio={folio} next={lead ? `T–${pad(lead.days)}` : "—"} />,
  });

  // The feature: its picture down to two blocks that abut, its title on the
  // accent beside the arrow. The blocks open it.
  if (issue.feature) {
    const f = issue.feature;
    const k = `h-feature-${f.id}`;
    front.push({
      id: "feature",
      name: "Feature",
      tab: "issue",
      entry: { label: "Feature", title: f.title },
      render: (folio) => (
        <div className="flex h-full flex-col">
          <div className="relative min-h-0 flex-1">
            <Pic ctx={ctx} item={f} k={k} />
            <div className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
              <span className="hy-veil" />
              <div className="hy-head hy-head-on">
                <Rail n={folio} label="Feature" on />
              </div>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            transition={springs.snappy}
            onClick={() => {
              haptic.select();
              ctx.open(f, k);
            }}
            className="hy-split text-left"
          >
            <span className="tone-accent hy-pad-foot block pl-5 pr-3 pt-4">
              <Kick what={whatOf(ctx, f)} when={whenOf(f)} className="text-ink-soft" />
              <span className={`hy-caps mt-2 ${fit(f.title, 64, "hy-t7", "hy-t6")} ${CLAMP[5]}`}>{f.title}</span>
            </span>
            <span className="tone-alt hy-pad-foot flex items-end justify-end pr-5">
              <Arrow dir="downRight" weight={1.75} className="hy-t6" />
            </span>
          </motion.button>
        </div>
      ),
    });
  }

  // The dossier: the franchise's name, then its entries as papers, four to a
  // page so each caption has room for its title.
  if (issue.dossier) {
    const d = issue.dossier;
    chunk(d.items, 4).forEach((group, pi, all) => {
      front.push({
        id: pi === 0 ? "dossier" : `dossier-${pi + 1}`,
        name: "Dossier",
        tab: "issue",
        entry: pi === 0 ? { label: "Dossier", title: `${d.franchise.name}, in collabs` } : undefined,
        render: (folio) => (
          <div className="hy-page">
            <div className="hy-head">
              <Rail n={folio} label="Dossier" right={pager(pi, all.length, `${pad(d.items.length)} on file`)} />
              {pi === 0 ? (
                <>
                  <h2 className={`hy-caps hy-t8 ${CLAMP[2]}`}>{d.franchise.name}</h2>
                  <p className="hy-note mt-2 pb-4">
                    {d.franchise.studio} — {d.franchise.watching}
                  </p>
                </>
              ) : null}
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <ItemPapers ctx={ctx} items={group} label={`${d.franchise.name} dossier`} keyOf={(item) => `h-dossier-${item.id}`} variant="b" />
            </div>
          </div>
        ),
      });
    });
  }

  // The spotlight: its picture is the page; its title is on a light block that
  // bites into the left edge under the rail and opens it.
  if (issue.spotlight) {
    const sp = issue.spotlight;
    const k = `h-spot-${sp.id}`;
    front.push({
      id: "spotlight",
      name: "Spotlight",
      tab: "issue",
      className: "bg-scrim",
      entry: { label: "Spotlight", title: sp.title },
      render: (folio) => (
        <div className="relative h-full">
          <Pic ctx={ctx} item={sp} k={k} />
          <div className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
            <span className="hy-veil" />
            <div className="hy-head hy-head-on">
              <Rail n={folio} label="Spotlight" on />
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(sp, k);
              }}
              className="tone-inverse hy-bite pointer-events-auto text-left"
            >
              <Kick what={whatOf(ctx, sp)} when={whenOf(sp)} className="text-ink-soft" />
              <span className={`hy-caps mt-2 ${fit(sp.title, 44, "hy-t7", "hy-t6")} ${CLAMP[6]}`}>{sp.title}</span>
              <span className="mono mt-3 flex items-center gap-1 text-accent">
                Read <Arrow dir="downRight" />
              </span>
            </motion.button>
          </div>
        </div>
      ),
    });
  }

  // The wardrobe: its pictures stand side by side, the height of the page.
  if (issue.pair.length) {
    front.push({
      id: "pair",
      name: "Wardrobe",
      tab: "issue",
      entry: { label: "Wardrobe", title: issue.pair.map((p) => byId[p.franchise]?.name).join(" & ") },
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Wardrobe" />
          </div>
          <Sheet ctx={ctx} items={issue.pair} keyOf={(item) => `h-pair-${item.id}`} columns />
        </div>
      ),
    });
  }

  // Latest: the week's pictures (its own and the picks, half and half) in one
  // run of sheets, edge to edge. Four plates and three take turns, so no two
  // pages in a row share a grid and a title always has room on its plate; a
  // plate never stands alone on the last page.
  const week = [...issue.grid, ...issue.mosaic, ...issue.duo];
  const sheets: Item[][] = [];
  for (let i = 0; i < week.length; i += sheets[sheets.length - 1].length) sheets.push(week.slice(i, i + (sheets.length % 2 ? 3 : 4)));
  if (sheets.length > 1 && sheets[sheets.length - 1].length === 1) sheets[sheets.length - 1].unshift(sheets[sheets.length - 2].pop()!);
  sheets.forEach((group, pi) => {
    latest.push({
      id: pi === 0 ? "latest" : `latest-${pi + 1}`,
      name: "Latest",
      tab: "latest",
      entry: pi === 0 ? { label: "Latest", title: `${spell(week.length)} things that moved` } : undefined,
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Latest" right={pager(pi, sheets.length, `${pad(week.length)} frames`)} />
          </div>
          <Sheet ctx={ctx} items={group} keyOf={(item) => `h-grid-${item.id}`} />
        </div>
      ),
    });
  });

  // For you: what the reader's taste picked, as papers, under a line that
  // says the open one's genre.
  chunk(issue.forYou, 5).forEach((group, pi, all) => {
    latest.push({
      id: pi === 0 ? "for-you" : `for-you-${pi + 1}`,
      name: "For you",
      tab: "latest",
      entry: pi === 0 ? { label: "For you", title: `${spell(issue.forYou.length)} picks from your taste` } : undefined,
      render: (folio) => <ForYouPage ctx={ctx} items={group} folio={folio} rail={pager(pi, all.length, `${pad(issue.forYou.length)} picks`)} hint={pi === 0} />,
    });
  });

  // Briefs: what has no picture, as cells on the light ground: a title in
  // capitals, then small print. It closes the week's news, between the
  // pictures and the screen.
  if (issue.briefs.length) {
    const b = issue.briefs;
    // Up to three read as bulletins, one under the other, across the page; four share a grid.
    const grid = b.length > 3;
    const rows = grid ? Math.ceil(b.length / 2) : b.length;
    const size = b.length <= 2 ? "hy-t7" : b.length === 3 ? "hy-t6" : "hy-t5";
    latest.push({
      id: "briefs",
      name: "Briefs",
      tab: "latest",
      tone: "inverse",
      entry: { label: "Briefs", title: `${spell(b.length)} without a picture` },
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Briefs" right={`${pad(b.length)} on file`} />
          </div>
          <div className={`grid min-h-0 flex-1 border-t border-rule-soft ${grid ? "grid-cols-2" : "grid-cols-1"}`} style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
            {b.map((item, i) => (
              <div key={item.id} className={`min-h-0 overflow-hidden border-b border-rule-soft ${grid && i % 2 === 0 ? "border-r" : ""}`}>
                {/* Tap opens it; a long press pops the like fan where the finger is. */}
                <PressLike item={item} onOpen={() => ctx.open(item)} className="flex h-full w-full flex-col items-start px-5 py-4 text-left">
                  {(verdict) => (
                    <>
                      <Kick
                        what={whatOf(ctx, item)}
                        when={[whenOf(item), verdict === "like" ? "More" : verdict === "dislike" ? "Less" : ""].filter(Boolean).join(" · ")}
                        wrap={grid}
                        arrow="downRight"
                        className="w-full shrink-0 text-ink-soft"
                      />
                      <span className={`hy-caps mt-2 shrink-0 ${size} ${CLAMP[5]}`}>{item.title}</span>
                      <Fill className="hy-body mt-2 text-ink-soft">{grid ? (item.body[0] ?? item.dek) : item.body.join(" ") || item.dek}</Fill>
                    </>
                  )}
                </PressLike>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  // Trailers, on the second ground with the dates after them: what to watch,
  // then what is coming. Two wide stills to a page, across it; a Short stands tall beside its readings.
  // A wide still joins the first one still alone, even with a Short between them.
  const groups: Item[][] = [];
  for (const item of issue.trailers) {
    const wide = item.video?.kind !== "short";
    const alone = wide ? groups.find((g) => g.length === 1 && g[0].video?.kind !== "short") : undefined;
    if (alone) alone.push(item);
    else groups.push([item]);
  }
  // Tall pages and wide ones take turns while there are both, starting with the first video's.
  const isTall = (g: Item[]) => g[0].video?.kind === "short";
  const turns = [groups.filter((g) => isTall(g) === isTall(groups[0])), groups.filter((g) => isTall(g) !== isTall(groups[0]))];
  const reels: Item[][] = [];
  while (turns[0].length || turns[1].length) {
    for (const side of turns) {
      const g = side.shift();
      if (g) reels.push(g);
    }
  }
  reels.forEach((group, pi) => {
    const first = group[0];
    const tall = isTall(group);
    const k = (item: Item) => `h-trailer-${item.id}`;
    const facts = [
      ["Type", tall ? "Short" : "Video"],
      ["Game", code(first)],
      ["Filed", first.date ? dot(first.date) : `W${issueNo}`],
      ["By", first.video?.by ?? "—"],
    ];
    latest.push({
      id: pi === 0 ? "trailers" : `trailers-${pi + 1}`,
      name: "Trailers",
      tab: "latest",
      tone: "alt",
      entry: pi === 0 ? { label: "Trailers", title: `${spell(issue.trailers.length)} to watch` } : undefined,
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Trailers" right={pager(pi, reels.length, `${pad(issue.trailers.length)} to watch`)} />
          </div>
          {tall ? (
            <div className="grid min-h-0 flex-1 grid-cols-[58%_minmax(0,1fr)] gap-3 pr-5">
              <div className="relative min-h-0">
                <Pic ctx={ctx} item={first} k={k(first)} still play />
                <PlayMark gone={ctx.away(k(first))} />
              </div>
              <div className="flex min-h-0 flex-col justify-between">
                <dl className="mono border-t border-rule-soft">
                  {facts.map(([key, v]) => (
                    <div key={key} className="border-b border-rule-soft py-2">
                      <dt className="hy-t1 text-ink-soft">{key}</dt>
                      <dd className="break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="block pt-3 text-left">
                  <span className={`hy-caps ${fit(first.title, 56, "hy-t5", "hy-t4")} ${CLAMP[6]}`}>{first.title}</span>
                  <span className="mono mt-2 flex items-center gap-1">
                    Play <Arrow dir="downRight" />
                  </span>
                </button>
              </div>
            </div>
          ) : group.length === 1 ? (
            // One wide video: the still at its own shape across the page, then its line, its title and what it says.
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="relative shrink-0">
                <Pic ctx={ctx} item={first} k={k(first)} still play ratio="16 / 9" />
                <PlayMark gone={ctx.away(k(first))} />
              </div>
              <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="flex min-h-0 flex-1 flex-col px-5 pt-4 text-left">
                <Kick what={whatOf(ctx, first)} when={whenOf(first)} by={first.video?.by} className="shrink-0 text-ink-soft" />
                <span className={`hy-caps mt-2 shrink-0 ${fit(first.title, 72, "hy-t7", "hy-t6")} ${CLAMP[5]}`}>{first.title}</span>
                <Fill className="hy-body mt-3 text-ink-soft">{first.dek}</Fill>
              </button>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              {group.map((item) => (
                <Reel key={item.id} ctx={ctx} item={item} k={k(item)} />
              ))}
            </div>
          )}
        </div>
      ),
    });
  });

  // Dates: the next one in numerals, then what is coming, as rows. What is
  // still ahead comes first, soonest on top; what is already live follows.
  const rest = issue.coming.filter((i) => i.id !== next?.id);
  const coming = [...rest.filter((i) => daysFrom(i.when!) > 0), ...rest.filter((i) => daysFrom(i.when!) <= 0)];
  // Under the count there is room for four rows, or five when that is all of them (no page for one row);
  // the rest go to the calendar, two pages at most, shared evenly so neither is left half empty.
  const firstRows = coming.slice(0, lead ? (coming.length === 5 ? 5 : 4) : 6);
  const after = coming.slice(firstRows.length, firstRows.length + 14);
  const calendar = after.length ? chunk(after, Math.ceil(after.length / Math.ceil(after.length / 7))) : [];

  // A date shows its picture only when no page has shown it: the issue never
  // shows a picture twice (lib/updatr/issue.ts).
  const placed = [issue.cover, issue.feature, ...(issue.dossier?.items ?? []), ...issue.pair, issue.spotlight, ...issue.grid, ...issue.duo, ...issue.mosaic, ...issue.forYou].filter(Boolean) as Item[];
  const shown = new Set<string>([...placed.map((i) => i.image), ...issue.trailers.flatMap((i) => [stillOf(i), i.image]), ...ctx.posters.map((n) => n.image)].filter(Boolean) as string[]);
  const own = new Set<string>();
  for (const item of [...(next ? [next] : []), ...firstRows, ...calendar.flat()]) {
    if (!item.image || item.mock || shown.has(item.image)) continue;
    shown.add(item.image);
    own.add(item.id);
  }
  const art = (item: Item) => own.has(item.id);

  if (lead || coming.length) {
    dates.push({
      id: "countdown",
      name: "Dates",
      tab: "dates",
      tone: "alt",
      entry: { label: "Dates", title: lead ? `Next: ${lead.title}` : `${spell(coming.length)} dates ahead` },
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Dates" right={`${pad(issue.coming.length)} on file`} />
          </div>
          {lead ? <Countdown ctx={ctx} lead={lead} art={!!lead.item && art(lead.item)} /> : null}
          {firstRows.length ? (
            <div className={`flex min-h-0 flex-1 flex-col ${lead ? "mt-4" : ""}`}>
              <DateRows ctx={ctx} items={firstRows} roomy={!lead && firstRows.length <= 4} art={art} />
            </div>
          ) : null}
        </div>
      ),
    });
    calendar.forEach((group, pi) => {
      dates.push({
        id: pi === 0 ? "calendar" : `calendar-${pi + 1}`,
        name: "Calendar",
        tab: "dates",
        tone: "alt",
        render: (folio) => (
          <div className="hy-page">
            <div className="hy-head">
              <Rail n={folio} label="Calendar" right={pager(pi, calendar.length, `${pad(coming.length)} dates`)} />
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <DateRows ctx={ctx} items={group} roomy={group.length <= 4} art={art} />
            </div>
          </div>
        ),
      });
    });
  }

  // The bar's Latest and Dates tabs land on the first page of each run.
  if (latest.length && !latest.some((p) => p.id === "latest")) latest[0].id = "latest";
  return [...front, ...latest, ...dates];
}
