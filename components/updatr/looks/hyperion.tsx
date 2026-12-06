"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type NextUp } from "@/data/updatr/types";
import { MONTHS, countdown, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { stillOf } from "@/lib/updatr/issue";
import { Arrow } from "../Arrow";
import { PlayGlyph } from "../Detail";
import { PressLike } from "../PressLike";
import { PaperStill, Papers, Pic, usePosterWhen, whenLabel, type Ctx, type Spec } from "./kit";

/*
 * eva01 · hyperion: noir's voice on the technical sheet's furniture, with the
 * pictures leading (its faces and pieces are in
 * app/(updatr)/kit/updatr/looks/hyperion.css).
 *
 * From noir: every title in heavy condensed capitals, flat blocks of the
 * accent, the wordmark across the page. From the technical sheet: numbered
 * tabs, a rail at each page's head (its number in a ring, a hairline to a
 * small square), brackets, mono small print, blocks that abut.
 *
 * The picture is the largest thing on a page. A lead's picture is the page
 * and its title is set on it, or on a block that abuts it; pictures that
 * share a page are plates, edge to edge, each with its tab and its title on
 * it; a paper's caption covers only the lower left of its picture, so a
 * folded paper still shows its picture beside it. No picture is on two
 * pages (lib/updatr/issue.ts): the two pages that have none (the contents,
 * the briefs) are type on flat grounds.
 *
 * Nothing scrolls sideways: what shares a place is Papers.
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

/** A page's head: its number in a ring, its name, a hairline to a small square, what it carries. */
function Rail({ n, label, right }: { n: string; label: string; right?: ReactNode }) {
  return (
    <div className="hy-rail">
      <span className="hy-folio mono">{n}</span>
      <span className="hy-wide shrink-0 text-[11px]">{label}</span>
      <span className="hy-line" />
      {right ? <span className="mono shrink-0 text-ink-soft">{right}</span> : null}
    </div>
  );
}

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

/** What an entry is and when, as one line of small print; an entry with no date says only what it is. */
const lineOf = (ctx: Ctx, item: Item) => {
  const what = `${ctx.byId[item.franchise]?.code ?? ""} — ${kindLabel[item.kind]}`;
  return item.date || (item.when && item.status !== "out") ? `${what} · ${whenLabel(item)}` : what;
};

const CLAMP = { 2: "line-clamp-2", 3: "line-clamp-3", 4: "line-clamp-4", 5: "line-clamp-5" } as const;

/* ---------- papers ---------- */

const BAND = 60;
const GAP = 2;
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

const cap = (open: boolean) => `hy-cap ${open ? "tone-accent" : ""}`;

/** What a caption says: its tab, a line of small print with its reading, its title. `big`: one line, the reading as large as the title. */
function CapWords({ n, open, kicker, title, reading, big = false }: { n: string; open: boolean; kicker: string; title: string; reading: string; big?: boolean }) {
  return (
    <>
      <span className={`hy-tab hy-num ${open ? "hy-tab-on" : ""}`}>{n}</span>
      <span className="min-w-0 flex-1">
        <span className="mono flex items-center justify-between gap-2 text-[10px] text-ink-soft">
          <span className="truncate">{kicker}</span>
          {big ? null : <span className="shrink-0 text-accent">{reading}</span>}
        </span>
        {big ? (
          <span className="mt-[3px] flex items-center justify-between gap-2">
            <span className="hy-caps truncate text-[22px]">{title}</span>
            <span className="hy-caps shrink-0 text-[22px] text-accent">{reading}</span>
          </span>
        ) : (
          <span className={`hy-caps mt-[3px] text-[16px] ${CLAMP[2]}`}>{title}</span>
        )}
      </span>
    </>
  );
}

/** A followed game's next season: its key art, with what is coming and when on the caption. Unfolded, a link to the source. */
function PosterPaper({ n, i, franchise, open }: { n: NextUp; i: number; franchise?: Franchise; open: boolean }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  const state = when.est ? "Est." : when.time ? `${when.time} CR` : n.state === "tba" ? "No date" : "Official";
  return (
    <a
      href={n.url}
      target="_blank"
      rel="noreferrer"
      tabIndex={open ? 0 : -1}
      aria-label={`${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`}
      className="absolute inset-0 block"
    >
      <PaperStill className="hy-still">
        <Carried open={open}>
          {n.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="paper-art" />
          ) : null}
        </Carried>
        <span className="hy-veil" />
        <span className="hy-corner left-5 top-4">
          {game}
          {n.name ? ` — ${n.name}` : ""}
        </span>
        <span className="tone-base absolute right-0 top-0 grid h-9 w-9 place-items-center text-[15px]">
          <Arrow dir="out" />
        </span>
      </PaperStill>
      <span className={cap(open)} style={{ height: BAND }}>
        <CapWords n={pad(i + 1)} open={open} kicker={`${franchise?.code ?? ""} — ${state}`} title={n.label} reading={when.big} big />
      </span>
    </a>
  );
}

/** Next up, on the cover: one paper a game, the soonest unfolded. */
function NextPapers({ ctx }: { ctx: Ctx }) {
  return (
    <Papers
      label="Next up"
      band={BAND}
      gap={GAP}
      papers={ctx.posters.map((n, i) => ({
        key: n.franchise,
        name: `${ctx.byId[n.franchise]?.name ?? n.franchise}, ${n.label}`,
        render: (open) => <PosterPaper n={n} i={i} franchise={ctx.byId[n.franchise]} open={open} />,
      }))}
    />
  );
}

/** An entry as a paper: its picture, with its caption over the lower left. */
function ItemPaper({ ctx, item, k, n, note, open, variant }: { ctx: Ctx; item: Item; k: string; n: string; note?: string; open: boolean; variant?: "a" | "b" }) {
  return (
    <div className={`absolute inset-0 ${open ? "" : "pointer-events-none"}`}>
      <PaperStill className="hy-still">
        <Carried open={open}>
          <Pic ctx={ctx} item={item} k={k} variant={variant} />
        </Carried>
      </PaperStill>
      <button type="button" tabIndex={open ? 0 : -1} onClick={() => ctx.open(item, k, { variant })} className={cap(open)} style={{ height: BAND }}>
        <CapWords n={n} open={open} kicker={note ?? `${ctx.byId[item.franchise]?.code ?? ""} — ${kindLabel[item.kind]}`} title={item.title} reading={whenLabel(item)} />
      </button>
    </div>
  );
}

/** Entries that share a page, stacked; numbered from `from`. */
function ItemPapers({
  ctx,
  items,
  label,
  from = 0,
  keyOf,
  noteOf,
  variant,
}: {
  ctx: Ctx;
  items: Item[];
  label: string;
  from?: number;
  keyOf: (item: Item) => string;
  noteOf?: (item: Item) => string;
  variant?: "a" | "b";
}) {
  return (
    <Papers
      label={label}
      band={BAND}
      gap={GAP}
      papers={items.map((item, i) => ({
        key: item.id,
        name: item.title,
        render: (open) => <ItemPaper ctx={ctx} item={item} k={keyOf(item)} n={pad(from + i + 1)} note={noteOf?.(item)} open={open} variant={variant} />,
      }))}
    />
  );
}

const chunk = <T,>(list: T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
};

/* ---------- plates ---------- */

/**
 * A plate: a picture that fills its cell, its tab in the upper left corner and
 * its title on it, at the foot. A tap anywhere opens it (the words lie on the
 * picture and leave with it).
 */
function Plate({
  ctx,
  item,
  k,
  n,
  title = "text-[18px]",
  lines = 3,
  note,
  variant,
  className = "",
}: {
  ctx: Ctx;
  item: Item;
  k: string;
  n?: string;
  /** The title's size. */
  title?: string;
  lines?: keyof typeof CLAMP;
  note?: string;
  variant?: "a" | "b";
  className?: string;
}) {
  return (
    <div className={`relative h-full min-h-0 overflow-hidden ${className}`}>
      <Pic ctx={ctx} item={item} k={k} variant={variant} />
      <div aria-hidden className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
        <span className="hy-shade" />
        {n ? <span className="hy-tab-pic hy-num">{n}</span> : null}
        <span className="absolute inset-x-3 bottom-[10px] block text-on-scrim">
          <span className="mono block truncate text-[10px] text-on-scrim/75">{note ?? lineOf(ctx, item)}</span>
          <span className={`hy-caps mt-[3px] ${title} ${CLAMP[lines]}`}>{item.title}</span>
        </span>
      </div>
    </div>
  );
}

/* ---------- the week in a sentence, and the contents ---------- */

function Contents({ ctx, folio, next }: { ctx: Ctx; folio: string; next: string }) {
  const toc = ctx.toc();
  const rows = Math.ceil(toc.length / 2);
  return (
    <div className="flex h-full flex-col">
      <div className="tone-accent px-5 pb-4 pt-[calc(28px+var(--sat))]">
        <Rail n={folio} label="Status" right={`Nº${ctx.issueNo}`} />
        <p className="hy-caps mt-4 text-[38px]">
          {spell(ctx.items.length)} things moved across {spell(ctx.worlds)} worlds this week.
        </p>
        <dl className="mt-4 grid grid-cols-4 gap-x-3 border-t border-rule-soft pt-2">
          {[
            ["Entries", pad(ctx.own)],
            ["Suggested", pad(ctx.suggested)],
            ["Worlds", pad(ctx.worlds)],
            ["Next", next],
          ].map(([key, v]) => (
            <div key={key}>
              <dt className="mono text-[10px] text-ink-soft">{key}</dt>
              <dd className="hy-caps mt-1 text-[26px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="tone-inverse flex min-h-0 flex-1 flex-col pb-[92px] pt-3">
        <div className="hy-rail px-5">
          <h2 className="hy-wide shrink-0 text-[11px]">Contents</h2>
          <span className="hy-line" />
          <span className="mono shrink-0 text-ink-soft">{pad(toc.length)} pages</span>
        </div>
        <ol className="mt-2 grid min-h-0 flex-1 grid-cols-2 border-t border-rule-soft" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
          {toc.map((c, i) => (
            <li key={c.anchor} className={`min-h-0 border-b border-rule-soft ${i % 2 === 0 ? "border-r" : ""}`}>
              <motion.a
                href={`#${c.anchor}`}
                whileTap={{ scale: 0.97 }}
                transition={springs.snappy}
                onClick={(e) => {
                  e.preventDefault();
                  haptic.select();
                  ctx.go(c.anchor);
                }}
                className={`flex h-full items-center gap-[10px] ${i % 2 === 0 ? "pl-5 pr-2" : "pl-3 pr-5"}`}
              >
                <span className="hy-tab hy-num">{c.folio}</span>
                <span className="min-w-0">
                  <span className="hy-caps block truncate text-[18px]">{c.label}</span>
                  <span className="mono block truncate text-[10px] text-ink-soft">{c.title}</span>
                </span>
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
  const f = ctx.byId[item.franchise];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <Pic ctx={ctx} item={item} k={k} still play />
        <span aria-hidden className="tone-accent hy-play" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
          <PlayGlyph size={14} />
        </span>
      </div>
      <button type="button" onClick={() => ctx.open(item, k, { play: true })} className="block px-5 pt-2 text-left">
        <span className="mono flex items-center gap-2 text-[10px] text-ink-soft">
          <span className="truncate">
            {f?.code} — Video{item.video?.by ? ` · ${item.video.by}` : ""}
          </span>
          <span className="hy-line" />
          <span className="shrink-0">{whenLabel(item)}</span>
        </span>
        <span className={`hy-caps mt-1 text-[20px] ${CLAMP[2]}`}>{item.title}</span>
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
      <path d="M50 50V8" transform={`rotate(${-turn} 50 50)`} stroke="var(--accent)" strokeWidth="1.5" />
    </svg>
  );
}

type Lead = { days: number; title: string; kicker: string; date: string; est: boolean; item?: Item; href?: string };

/** The next date: its count in numerals as large as the block gives them, beside its picture when it has one of its own, its dial when not. */
function Countdown({ ctx, lead, art }: { ctx: Ctx; lead: Lead; art: boolean }) {
  const item = lead.item;
  const k = item ? `h-next-${item.id}` : "";
  const count = <span className={`hy-caps hy-count block text-accent ${lead.days > 99 ? "hy-count-long" : ""}`}>{pad(lead.days)}</span>;
  const words = (
    <>
      <span className="mono mt-3 flex items-center gap-2 text-[10px] text-ink-soft">
        <span className="shrink-0">Days until{lead.est ? " · est." : ""}</span>
        <span className="hy-line" />
        <span className="shrink-0">{lead.date}</span>
      </span>
      <span className={`hy-caps mt-2 text-[22px] ${art ? CLAMP[3] : CLAMP[2]}`}>{lead.title}</span>
      <span className="mono mt-2 flex items-center gap-1 text-[10px] text-ink-soft">
        {lead.kicker}
        {lead.href ? <Arrow dir="out" /> : null}
      </span>
    </>
  );
  // With a picture of its own the count and its words stand beside it; without, the dial stands beside the count and the words run the page's width.
  const body =
    item && art ? (
      words
    ) : (
      <>
        <span className="flex items-start justify-between gap-4">
          {count}
          <Dial days={lead.days} />
        </span>
        {words}
      </>
    );
  if (item && art) {
    return (
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_42%] gap-4">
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
        <div className="relative min-h-[200px]">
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
        className="mt-5 block w-full px-5 text-left"
      >
        {body}
      </motion.button>
    );
  }
  return (
    <a href={lead.href} target="_blank" rel="noreferrer" className="mt-5 block px-5">
      {body}
    </a>
  );
}

/** Dates as rows that share the page: the day in numerals, what it is, how long is left, and its picture when it has one of its own. */
function DateRows({ ctx, items, roomy = false, art }: { ctx: Ctx; items: Item[]; roomy?: boolean; art: (item: Item) => boolean }) {
  return (
    <ol className="flex min-h-0 flex-1 flex-col border-t border-rule-soft">
      {items.map((item) => {
        const [, m, d] = item.when!.split("-");
        const pic = art(item);
        const k = `h-date-${item.id}`;
        return (
          <li key={item.id} className={`flex min-h-0 flex-1 border-b border-rule-soft ${roomy ? "max-h-[112px]" : "max-h-[76px]"}`}>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98, x: 4 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(item, pic ? k : undefined, { variant: "b" });
              }}
              className={`grid min-w-0 flex-1 grid-cols-[46px_minmax(0,1fr)] items-center gap-3 pl-5 text-left ${pic ? "pr-3" : "pr-5"}`}
            >
              <span>
                <span className="hy-caps block text-[30px] text-accent">{d}</span>
                <span className="mono mt-[2px] block text-[10px] text-ink-soft">{MONTHS[Number(m) - 1]}</span>
              </span>
              <span className="min-w-0">
                <span className="mono flex items-center justify-between gap-2 text-[10px] text-ink-soft">
                  <span className="truncate">
                    {ctx.byId[item.franchise]?.code} — {kindLabel[item.kind]}
                  </span>
                  <span className="shrink-0 text-accent">{countdown(item.when!)}</span>
                </span>
                <span className={`hy-caps mt-[3px] text-[17px] ${roomy ? CLAMP[3] : CLAMP[2]}`}>{item.title}</span>
              </span>
            </motion.button>
            {pic ? (
              <div className="relative w-[104px] shrink-0">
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
  const head = "px-5 pt-[calc(28px+var(--sat))]";

  // 01 The cover: the issue, the wordmark across the page, and each followed
  // game's next season as a paper. The issue's date is the edition picker's to say.
  front.push({
    id: "top",
    name: "Next up",
    tab: "issue",
    render: () => (
      <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
        <div className="px-5">
          <div className="mono flex items-center justify-between text-ink-soft">
            <span className="flex items-center gap-2">
              <span className="block h-[8px] w-[8px] bg-accent" />
              Issue {issueNo}
            </span>
            <span>{ctx.posters.length ? `Next up — ${pad(ctx.posters.length)} games` : `${pad(ctx.items.length)} entries`}</span>
          </div>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={springs.settling} className="hy-caps hy-mast mt-3">
            Updatr
          </motion.h1>
        </div>
        {ctx.posters.length ? (
          <div className="mt-3 flex min-h-0 flex-1 flex-col">
            <NextPapers ctx={ctx} />
          </div>
        ) : null}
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
            <div className="mono absolute inset-x-5 top-[calc(28px+var(--sat))] flex items-center justify-between text-on-scrim">
              <span>P.{folio} — Cover</span>
              <span className="hy-stamp hy-num text-[12px]">{code(c)}</span>
            </div>
            <div className="absolute inset-x-5 bottom-[108px] text-on-scrim">
              <p className="mono flex items-center gap-2 text-on-scrim/75">
                <i className="hy-sq text-accent" />
                <span className="truncate">{[kindLabel[c.kind], c.date ? dot(c.date) : "", c.source].filter(Boolean).join(" · ")}</span>
              </p>
              <p className={`hy-caps mt-2 text-[44px] ${CLAMP[5]}`}>{c.title}</p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={springs.snappy}
                onClick={() => {
                  haptic.select();
                  ctx.open(c, k);
                }}
                className="tone-accent mono pointer-events-auto mt-4 flex h-[40px] w-full items-center justify-between px-3"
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
    ? { days: Math.max(0, daysFrom(next.when!)), title: next.title, kicker: `${code(next)} — ${kindLabel[next.kind]}`, date: dot(next.when), est: false, item: next }
    : soon
      ? {
          days: daysFrom(soon.at!.slice(0, 10)),
          title: `${byId[soon.franchise]?.name ?? soon.franchise}: ${soon.label}`,
          kicker: soon.source,
          date: dot(soon.at!.slice(0, 10)),
          est: soon.state === "expected",
          href: soon.url,
        }
      : null;

  // The week in a sentence and its figures, on the accent, over the contents on the light ground.
  front.push({
    id: "contents",
    name: "Contents",
    tab: "issue",
    render: (folio) => <Contents ctx={ctx} folio={folio} next={lead ? `T–${pad(lead.days)}` : "—"} />,
  });

  // The feature: its picture down to two blocks that abut, its title on the
  // accent beside what it is. The blocks open it.
  if (issue.feature) {
    const f = issue.feature;
    const k = `h-feature-${f.id}`;
    const dated = f.when && f.status !== "out";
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
              <div className="mono absolute inset-x-5 top-[calc(28px+var(--sat))] flex items-center justify-between text-on-scrim">
                <span>P.{folio} — Feature</span>
                <span className="hy-stamp hy-num text-[12px]">{code(f)}</span>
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
            className="grid grid-cols-[minmax(0,1fr)_100px] text-left"
          >
            <span className="tone-accent block px-5 pb-[108px] pt-4">
              <span className="mono block truncate text-ink-soft">
                {byId[f.franchise]?.name} — {kindLabel[f.kind]}
              </span>
              <span className={`hy-caps mt-2 text-[34px] ${CLAMP[5]}`}>{f.title}</span>
            </span>
            <span className="tone-alt mono flex flex-col items-end justify-between px-3 pb-[108px] pt-4 text-right">
              <span className="block leading-[1.7] text-ink-soft">
                {dated ? "Release" : "Filed"}
                <br />
                <span className="text-ink">{dated ? dot(f.when) : f.date ? dot(f.date) : `W${issueNo}`}</span>
              </span>
              <Arrow dir="downRight" weight={1.75} className="text-[28px] text-accent" />
            </span>
          </motion.button>
        </div>
      ),
    });
  }

  // The dossier: the franchise's name on the accent, then its entries as papers.
  if (issue.dossier) {
    const d = issue.dossier;
    chunk(d.items, 5).forEach((group, pi) => {
      front.push({
        id: pi === 0 ? "dossier" : `dossier-${pi + 1}`,
        name: "Dossier",
        tab: "issue",
        entry: pi === 0 ? { label: "Dossier", title: `${d.franchise.name}, in collabs` } : undefined,
        render: (folio) => (
          <div className="flex h-full flex-col pb-[92px]">
            {pi === 0 ? (
              <div className={`tone-accent pb-4 ${head}`}>
                <Rail n={folio} label="Dossier" right={`${pad(d.items.length)} on file`} />
                <h2 className={`hy-caps mt-4 text-[46px] ${CLAMP[2]}`}>{d.franchise.name}</h2>
                <p className="mono mt-2 line-clamp-2 text-ink-soft">
                  {d.franchise.studio} — {d.franchise.watching}
                </p>
              </div>
            ) : (
              <div className={`pb-4 ${head}`}>
                <Rail n={folio} label="Dossier" right={`${pad(d.items.length)} on file`} />
              </div>
            )}
            <div className="flex min-h-0 flex-1 flex-col">
              <ItemPapers ctx={ctx} items={group} label={`${d.franchise.name} dossier`} from={pi * 5} keyOf={(item) => `h-dossier-${item.id}`} variant="b" />
            </div>
          </div>
        ),
      });
    });
  }

  // The spotlight: its picture is the page; its title is on a light block that
  // bites into the upper left corner and opens it.
  if (issue.spotlight) {
    const sp = issue.spotlight;
    const k = `h-spot-${sp.id}`;
    const dated = sp.when && sp.status !== "out";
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
            <span className="hy-shade" />
            <div className="mono absolute inset-x-5 bottom-[108px] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 text-on-scrim">
              <span className="line-clamp-2 text-on-scrim/75">{sp.source}</span>
              <span className="text-right">
                <span className="text-on-scrim/75">{dated ? "Release" : "Filed"}</span>
                <br />
                {dated ? dot(sp.when) : sp.date ? dot(sp.date) : `W${issueNo}`}
              </span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(sp, k);
              }}
              className="tone-inverse pointer-events-auto absolute left-0 top-0 block w-[76%] px-5 pb-4 pt-[calc(28px+var(--sat))] text-left"
            >
              <span className="mono flex items-center gap-2 text-ink-soft">
                <i className="hy-sq text-accent" />
                <span className="truncate">
                  P.{folio} — Spotlight · {code(sp)}
                </span>
              </span>
              <span className={`hy-caps mt-3 text-[30px] ${CLAMP[5]}`}>{sp.title}</span>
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
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="Wardrobe" right={issue.pair.map(code).join(" · ")} />
          </div>
          <div className={`grid min-h-0 flex-1 gap-[2px] ${issue.pair.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {issue.pair.map((item, i) => (
              <Plate key={item.id} ctx={ctx} item={item} k={`h-pair-${item.id}`} n={pad(i + 1)} title={issue.pair.length > 1 ? "text-[22px]" : "text-[34px]"} lines={4} />
            ))}
          </div>
        </div>
      ),
    });
  }

  // Latest as a sheet of plates, edge to edge. An odd one out leaves a cell: it takes the accent and says what the sheet is.
  const g = issue.grid;
  if (g.length) {
    const odd = g.length > 1 && g.length % 2 === 1;
    const rows = g.length > 1 ? Math.ceil(g.length / 2) : 1;
    latest.push({
      id: "latest",
      name: "Latest",
      tab: "latest",
      entry: { label: "Latest", title: `${spell(g.length)} things that moved` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="Latest" right={`${pad(g.length)} frames`} />
          </div>
          <div className={`grid min-h-0 flex-1 gap-[2px] ${g.length > 1 ? "grid-cols-2" : "grid-cols-1"}`} style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
            {g.map((item, i) => (
              <Plate key={item.id} ctx={ctx} item={item} k={`h-grid-${item.id}`} n={pad(i + 1)} title={g.length > 4 ? "text-[16px]" : g.length > 1 ? "text-[20px]" : "text-[34px]"} lines={g.length > 4 ? 2 : 3} />
            ))}
            {odd ? (
              <div className="tone-accent flex min-h-0 flex-col justify-between p-3">
                <span className="mono text-ink-soft">P.{folio}</span>
                <span className="hy-caps text-[26px]">{spell(g.length)} things that moved</span>
              </div>
            ) : null}
          </div>
        </div>
      ),
    });
  }

  // Trailers: two wide stills to a page, across it; a Short stands tall beside its readings.
  // A wide still joins the first one still alone, even with a Short between them.
  const reels: Item[][] = [];
  for (const item of issue.trailers) {
    const wide = item.video?.kind !== "short";
    const alone = wide ? reels.find((g) => g.length === 1 && g[0].video?.kind !== "short") : undefined;
    if (alone) alone.push(item);
    else reels.push([item]);
  }
  reels.forEach((group, pi) => {
    const first = group[0];
    const tall = first.video?.kind === "short";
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
      tone: pi % 2 ? "base" : "alt",
      entry: pi === 0 ? { label: "Trailers", title: `${spell(issue.trailers.length)} to watch` } : undefined,
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="Trailers" right={`${pad(pi + 1)} / ${pad(reels.length)}`} />
          </div>
          {tall ? (
            <div className="grid min-h-0 flex-1 grid-cols-[58%_minmax(0,1fr)] gap-4 pr-5">
              <div className="relative min-h-0">
                <Pic ctx={ctx} item={first} k={k(first)} still play />
                <span aria-hidden className="tone-accent hy-play" style={{ opacity: ctx.away(k(first)) ? 0 : 1 }}>
                  <PlayGlyph size={14} />
                </span>
              </div>
              <div className="flex min-h-0 flex-col justify-between">
                <dl className="mono text-[10px]">
                  {facts.map(([key, v]) => (
                    <div key={key} className="border-b border-rule-soft py-2">
                      <dt className="text-ink-soft">{key}</dt>
                      <dd className="break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="block text-left">
                  <span className={`hy-caps text-[22px] ${CLAMP[5]}`}>{first.title}</span>
                  <span className="mono mt-2 flex items-center gap-1 text-accent">
                    Play <Arrow dir="downRight" />
                  </span>
                </button>
              </div>
            </div>
          ) : group.length === 1 ? (
            // One wide video: the still at its own shape across the page, then its title and its readings.
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="relative shrink-0">
                <Pic ctx={ctx} item={first} k={k(first)} still play ratio="16 / 9" />
                <span aria-hidden className="tone-accent hy-play" style={{ opacity: ctx.away(k(first)) ? 0 : 1 }}>
                  <PlayGlyph size={14} />
                </span>
              </div>
              <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="mt-4 block px-5 text-left">
                <span className={`hy-caps text-[34px] ${CLAMP[4]}`}>{first.title}</span>
                <span className="mt-3 line-clamp-3 text-[14px] leading-[1.4] text-ink-soft">{first.dek}</span>
                <span className="mono mt-3 flex items-center gap-1 text-accent">
                  Play <Arrow dir="downRight" />
                </span>
              </button>
              <dl className="mono mx-5 mt-auto grid grid-cols-2 gap-x-4 border-t border-rule-soft text-[10px]">
                {facts.map(([key, v]) => (
                  <div key={key} className="border-b border-rule-soft py-2">
                    <dt className="text-ink-soft">{key}</dt>
                    <dd className="truncate">{v}</dd>
                  </div>
                ))}
              </dl>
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

  // For you: what the reader's taste picked, as papers.
  chunk(issue.forYou, 5).forEach((group, pi, all) => {
    latest.push({
      id: pi === 0 ? "for-you" : `for-you-${pi + 1}`,
      name: "For you",
      tab: "latest",
      entry: pi === 0 ? { label: "For you", title: `${spell(issue.forYou.length)} picks from your taste` } : undefined,
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="For you" right={all.length > 1 ? `${pad(pi + 1)} / ${pad(all.length)}` : `${pad(issue.forYou.length)} picks`} />
            {pi === 0 ? <p className="mono mt-3 text-[10px] leading-[1.5] text-ink-soft">Picked from what you like and follow. Hold a picture to say more or less.</p> : null}
          </div>
          <div className="flex min-h-0 flex-1 flex-col">
            <ItemPapers
              ctx={ctx}
              items={group}
              label="For you"
              from={pi * 5}
              keyOf={(item) => `h-you-${item.id}`}
              noteOf={(item) => (item.suggested ? `Suggested${item.suggested.reason ? ` · ${item.suggested.reason}` : ""}` : `Also this week · ${code(item)}`)}
            />
          </div>
        </div>
      ),
    });
  });

  // Two to see: two plates, one over the other, across the page.
  if (issue.duo.length === 2) {
    latest.push({
      id: "duo",
      name: "Two to see",
      tab: "latest",
      entry: { label: "Gallery", title: `${spell(issue.duo.length + issue.mosaic.length)} more pictures` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="Two to see" right={issue.duo.map(code).join(" · ")} />
          </div>
          <div className="grid min-h-0 flex-1 grid-rows-2 gap-[2px]">
            {issue.duo.map((item, i) => (
              <Plate key={item.id} ctx={ctx} item={item} k={`h-duo-${item.id}`} n={pad(i + 1)} title="text-[26px]" />
            ))}
          </div>
        </div>
      ),
    });
  }

  // Three more: one across the page, two under it.
  if (issue.mosaic.length === 3) {
    latest.push({
      id: "mosaic",
      name: "Gallery",
      tab: "latest",
      entry: issue.duo.length === 2 ? undefined : { label: "Gallery", title: `${spell(issue.mosaic.length)} more pictures` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="Gallery" right={issue.mosaic.map(code).join(" · ")} />
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,1.3fr)_minmax(0,1fr)] gap-[2px]">
            {issue.mosaic.map((item, i) => (
              <Plate
                key={item.id}
                ctx={ctx}
                item={item}
                k={`h-mosaic-${item.id}`}
                n={pad(i + 1)}
                title={i === 0 ? "text-[26px]" : "text-[17px]"}
                className={i === 0 ? "col-span-2" : ""}
              />
            ))}
          </div>
        </div>
      ),
    });
  }

  // Briefs: what has no picture, as cells on the light ground: a title in capitals, then small print.
  if (issue.briefs.length) {
    const b = issue.briefs;
    // One or two read as bulletins, one under the other; more share a grid.
    const few = b.length <= 2;
    const rows = few ? b.length : Math.ceil(b.length / 2);
    latest.push({
      id: "briefs",
      name: "Briefs",
      tab: "latest",
      tone: "inverse",
      entry: { label: "Briefs", title: `${spell(b.length)} without a picture` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={`pb-4 ${head}`}>
            <Rail n={folio} label="Briefs" right={pad(b.length)} />
          </div>
          <div className={`grid min-h-0 flex-1 border-t border-rule-soft ${few ? "grid-cols-1" : "grid-cols-2"}`} style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
            {b.map((item, i) => (
              <div key={item.id} className={`min-h-0 overflow-hidden border-b border-rule-soft ${!few && i % 2 === 0 ? "border-r" : ""} ${!few && b.length % 2 && i === b.length - 1 ? "col-span-2 border-r-0" : ""}`}>
                {/* Tap opens it; a long press pops the like fan where the finger is. */}
                <PressLike item={item} onOpen={() => ctx.open(item)} className="flex h-full w-full flex-col items-start px-5 py-4 text-left">
                  {(verdict) => (
                    <>
                      <span className="mono flex items-center gap-2 text-[10px] text-ink-soft">
                        <span className="hy-tab hy-num text-ink">{pad(i + 1)}</span>
                        <span>
                          {code(item)} · {dot(item.date)}
                          {verdict === "like" ? " · More" : verdict === "dislike" ? " · Less" : ""}
                        </span>
                      </span>
                      <span className={`hy-caps mt-3 shrink-0 ${few ? `text-[34px] ${CLAMP[3]}` : `text-[20px] ${CLAMP[4]}`}`}>{item.title}</span>
                      <Fill className={`mt-3 text-ink-soft ${few ? "text-[14px] leading-[1.45]" : "text-[12px] leading-[1.4]"}`}>
                        {few ? item.body.join(" ") || item.dek : (item.body[0] ?? item.dek)}
                      </Fill>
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

  // Dates: the next one in numerals, then what is coming, as rows. What is
  // still ahead comes first, soonest on top; what is already live follows.
  const rest = issue.coming.filter((i) => i.id !== next?.id);
  const coming = [...rest.filter((i) => daysFrom(i.when!) > 0), ...rest.filter((i) => daysFrom(i.when!) <= 0)];
  const firstRows = coming.slice(0, lead ? 4 : 6);
  const calendar = chunk(coming.slice(firstRows.length), 7).slice(0, 2);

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
      entry: { label: "Dates", title: lead ? `Next: ${lead.title}` : `${spell(coming.length)} dates ahead` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className={head}>
            <Rail n={folio} label="Dates" right={`${pad(issue.coming.length)} on file`} />
          </div>
          {lead ? <Countdown ctx={ctx} lead={lead} art={!!lead.item && art(lead.item)} /> : null}
          {firstRows.length ? (
            <div className="mt-5 flex min-h-0 flex-1 flex-col">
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
          <div className="flex h-full flex-col pb-[92px]">
            <div className={`pb-4 ${head}`}>
              <Rail n={folio} label="Calendar" right={`${pad(coming.length)} dates`} />
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <DateRows ctx={ctx} items={group} art={art} />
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
