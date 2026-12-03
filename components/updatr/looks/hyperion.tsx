"use client";

import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type NextUp } from "@/data/updatr/types";
import { MONTHS, countdown, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { Arrow } from "../Arrow";
import { PlayGlyph } from "../Detail";
import { Grow } from "../Grow";
import { PressLike } from "../PressLike";
import { PaperStill, Papers, Pic, usePosterWhen, whenLabel, type Ctx, type Spec } from "./kit";

/*
 * eva01 · hyperion: the issue as a technical sheet (its faces and pieces are
 * in app/(updatr)/kit/updatr/looks/hyperion.css).
 *
 * Each page takes one printed thing apart and sets the issue in it: a poster
 * of marks and readings (the cover, the dates), a magazine's contents on a
 * dark and a light page with numbered tabs, a sheet of flat blocks that abut
 * (the cover story), a photograph crossed by one bar (the feature), a title
 * block over a landscape (the spotlight), a collage with its corners labelled
 * (the wardrobe, the gallery), a contact sheet (latest).
 *
 * Nothing scrolls sideways: what shares a place is Papers, each with a
 * numbered tab on a band that is the same folded and unfolded.
 */

/* ---------- marks ---------- */

/** A registration cross, drawn. */
function Cross({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 9 9" width="9" height="9" aria-hidden focusable="false" className={className} style={{ display: "block", flexShrink: 0, ...style }}>
      <path d="M4.5 0V9M0 4.5H9" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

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

/* ---------- papers ---------- */

const BAND = 50;

/** A paper's band: its tab, what it is, a hairline, its reading. */
function Band({ n, open, kicker, title, wide = false, reading }: { n: string; open: boolean; kicker: string; title: string; wide?: boolean; reading: string }) {
  return (
    <span className={`hy-band ${open ? "hy-band-on" : ""}`} style={{ height: BAND }}>
      <span className={`hy-tab hy-num ${open ? "hy-tab-on" : ""}`}>{n}</span>
      <span className="min-w-0">
        <span className="mono block truncate text-ink-soft">{kicker}</span>
        <span className={wide ? "hy-wide block truncate text-[12px]" : "block truncate text-[15px] font-medium leading-[1.2] tracking-[-0.02em]"}>{title}</span>
      </span>
      <span className="hy-line" />
      <span className="hy-num shrink-0 text-[17px] text-accent">{reading}</span>
    </span>
  );
}

/** A followed game's next season: its key art, labelled in the corners, over its band. Unfolded, a link to the source. */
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
      className="absolute inset-0 flex flex-col"
    >
      <span className="relative block min-h-0 flex-1 overflow-hidden">
        <PaperStill less={BAND}>
          {n.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="paper-art" />
          ) : null}
          <span className="hy-veil" />
          <Brackets />
          <span className="hy-corner left-5 top-4">{game}</span>
          <span className="hy-corner right-5 top-4 text-[13px]">
            <Arrow dir="out" />
          </span>
          {n.name ? <span className="hy-corner bottom-4 left-5 max-w-[80%]">{n.name}</span> : null}
        </PaperStill>
      </span>
      <Band n={pad(i + 1)} open={open} kicker={`${franchise?.code ?? ""} — ${state}`} title={n.label} wide reading={when.big} />
    </a>
  );
}

/** Next up, on the cover: one paper a game, the soonest unfolded. */
function NextPapers({ ctx }: { ctx: Ctx }) {
  return (
    <Papers
      label="Next up"
      band={BAND}
      papers={ctx.posters.map((n, i) => ({
        key: n.franchise,
        name: `${ctx.byId[n.franchise]?.name ?? n.franchise}, ${n.label}`,
        render: (open) => <PosterPaper n={n} i={i} franchise={ctx.byId[n.franchise]} open={open} />,
      }))}
    />
  );
}

/** An entry as a paper: its picture, bracketed, over its band. */
function ItemPaper({ ctx, item, k, n, note, open, variant }: { ctx: Ctx; item: Item; k: string; n: string; note?: string; open: boolean; variant?: "a" | "b" }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className={`relative min-h-0 flex-1 overflow-hidden ${open ? "" : "pointer-events-none"}`}>
        <PaperStill less={BAND}>
          <Pic ctx={ctx} item={item} k={k} variant={variant} />
          <Brackets gone={ctx.away(k)} />
        </PaperStill>
      </div>
      <button type="button" tabIndex={open ? 0 : -1} onClick={() => ctx.open(item, k, { variant })} className="block w-full">
        <Band n={n} open={open} kicker={note ?? `${ctx.byId[item.franchise]?.code ?? ""} — ${kindLabel[item.kind]}`} title={item.title} reading={whenLabel(item)} />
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

/* ---------- contents: a dark page and a light one ---------- */

function Contents({ ctx, folio }: { ctx: Ctx; folio: string }) {
  const toc = ctx.toc();
  // Where a run of pages starts, the dark column cuts a tab into the light page.
  const heads = new Set([toc[0]?.anchor, "latest", "countdown", "watching"]);
  const dense = toc.length > 10;
  return (
    <div className="grid h-full grid-cols-[104px_minmax(0,1fr)]">
      <div className="tone-alt relative overflow-hidden pt-[calc(28px+var(--sat))]">
        <span className="hy-folio mono ml-5">{folio}</span>
        <p className="mono ml-5 mt-4 text-ink-soft">
          Issue
          <br />
          {ctx.issueNo}
        </p>
        <p aria-hidden className="hy-wide hy-vertical absolute bottom-[104px] right-[12px] text-[64px]">
          Updatr
        </p>
      </div>
      <div className="tone-inverse flex min-w-0 flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
        <div className="hy-rail pl-4 pr-5">
          <span className="hy-line hy-line-lead" />
          <h2 className="hy-wide shrink-0 text-[15px]">Contents</h2>
        </div>
        <ol className="mt-3 flex min-h-0 flex-1 flex-col">
          {toc.map((c) => {
            const head = heads.has(c.anchor);
            return (
              <li key={c.anchor} className="flex max-h-[62px] min-h-0 flex-1 flex-col justify-center">
                <motion.a
                  href={`#${c.anchor}`}
                  whileTap={{ scale: 0.98, x: 4 }}
                  transition={springs.snappy}
                  onClick={(e) => {
                    e.preventDefault();
                    haptic.select();
                    ctx.go(c.anchor);
                  }}
                  className="flex items-center gap-3 pr-5"
                >
                  {head ? <span className="hy-tab-big hy-num">{c.folio}</span> : <span className="mono w-[46px] shrink-0 pl-4 text-ink-soft">{c.folio}</span>}
                  {head ? <span className="flex-1" /> : <span className="hy-line" />}
                  <span className="min-w-0 text-right">
                    <span className={`hy-wide block ${head ? "text-[13px]" : "text-[10px]"}`}>{c.label}</span>
                    {head || !dense ? <span className="mono block truncate text-[10px] text-ink-soft">{c.title}</span> : null}
                  </span>
                </motion.a>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* ---------- pictures that share a page ---------- */

/** Where each picture of a collage sits in its field, by how many there are; later ones lie over earlier ones. */
const COLLAGE: Record<number, CSSProperties[]> = {
  1: [{ left: 0, top: 0, width: "86%", height: "100%" }],
  2: [
    { left: 0, top: 0, width: "62%", height: "64%" },
    { right: 0, bottom: 0, width: "58%", height: "46%" },
  ],
  3: [
    { left: 0, top: "9%", width: "54%", height: "55%" },
    { right: 0, top: 0, width: "41%", height: "46%" },
    { left: "27%", bottom: 0, width: "73%", height: "41%" },
  ],
};

/** A collage: overlapping pictures on a grey field, its name between two squares, its corners labelled, its lines set right. */
function Collage({ ctx, items, label, folio, prefix }: { ctx: Ctx; items: Item[]; label: string; folio: string; prefix: string }) {
  const boxes = COLLAGE[Math.min(3, items.length)];
  const codes = [...new Set(items.map((i) => ctx.byId[i.franchise]?.code).filter(Boolean))];
  return (
    <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
      <div className="mono flex justify-between gap-3 text-ink-soft">
        <span>
          P.{folio} — {label}
        </span>
        <span className="truncate">{codes.join(" · ")}</span>
      </div>
      <p className="hy-wide mt-5 flex items-center gap-3 text-[13px]">
        <i className="hy-sq" />
        {label}
        <i className="hy-sq" />
      </p>
      <div className="relative mt-4 min-h-0 flex-1">
        {items.slice(0, 3).map((item, i) => (
          <div key={item.id} className="absolute" style={{ ...boxes[i], zIndex: i + 1 }}>
            <Pic ctx={ctx} item={item} k={`${prefix}-${item.id}`} index={pad(i + 1)} />
          </div>
        ))}
        {items.length > 1 ? (
          <p aria-hidden className="mono hy-vertical absolute bottom-[4%] left-[2px] flex items-center gap-2 text-ink-soft" style={items.length === 2 ? { left: "auto", right: 2, top: "4%", bottom: "auto" } : undefined}>
            <i className="hy-sq" />
            {codes[0]}
            <i className="hy-sq" />
          </p>
        ) : null}
      </div>
      <ol className="mt-4">
        {items.slice(0, 3).map((item, i) => (
          <li key={item.id}>
            <button type="button" onClick={() => ctx.open(item, `${prefix}-${item.id}`)} className="flex w-full items-baseline justify-end gap-3 py-[3px] text-right">
              <span className="truncate text-[14px] font-medium tracking-[-0.015em]">{item.title}</span>
              <span className="mono shrink-0 text-accent">{pad(i + 1)}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="mono mt-3 flex justify-between text-ink-soft">
        <span>{items[0].date ? dot(items[0].date) : kindLabel[items[0].kind]}</span>
        <span>{pad(items.length, 3)}</span>
      </div>
    </div>
  );
}

/** A frame: a picture, bracketed, with what it is underneath. A video's still carries the play mark. */
function Frame({ ctx, item, k, play = false, side }: { ctx: Ctx; item: Item; k: string; play?: boolean; side: "left" | "right" }) {
  const f = ctx.byId[item.franchise];
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${side === "left" ? "pr-10" : "pl-10"}`}>
      <div className="relative min-h-0 flex-1">
        <Pic ctx={ctx} item={item} k={k} still={play} play={play} />
        <Brackets gone={ctx.away(k)} />
        {play ? (
          <span aria-hidden className="tone-accent pointer-events-none absolute bottom-0 left-0 grid h-10 w-10 place-items-center transition-opacity duration-150" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
            <PlayGlyph size={14} />
          </span>
        ) : null}
      </div>
      <button type="button" onClick={() => ctx.open(item, k, { play })} className={`mt-2 block text-left ${side === "left" ? "pl-5" : "pr-5"}`}>
        <span className="mono flex items-center gap-2 text-ink-soft">
          <span className="truncate">
            {f?.code} — {play ? (item.video?.kind === "short" ? "Short" : "Video") : kindLabel[item.kind]}
            {play && item.video?.by ? ` · ${item.video.by}` : ""}
          </span>
          <span className="hy-line" />
          <span className="shrink-0">{whenLabel(item)}</span>
        </span>
        <span className="mt-1 line-clamp-2 text-[16px] font-medium leading-[1.14] tracking-[-0.02em]">{item.title}</span>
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

/** The next date, in numerals as large as the page gives them, and its dial. */
function Countdown({ ctx, lead }: { ctx: Ctx; lead: Lead }) {
  const body = (
    <>
      <span className="flex items-end justify-between gap-3">
        <span className="hy-num hy-count text-accent">{pad(lead.days)}</span>
        <Dial days={lead.days} />
      </span>
      <span className="mono mt-4 flex items-center gap-2 text-ink-soft">
        <span className="shrink-0">Days until{lead.est ? " · est." : ""}</span>
        <span className="hy-line" />
        <span className="shrink-0">{lead.date}</span>
      </span>
      <span className="mt-2 block line-clamp-2 text-[19px] font-medium leading-[1.1] tracking-[-0.025em]">{lead.title}</span>
      <span className="mono mt-1 flex items-center gap-1 text-ink-soft">
        {lead.kicker}
        {lead.href ? <Arrow dir="out" /> : null}
      </span>
    </>
  );
  if (lead.item) {
    const item = lead.item;
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={springs.popping}
        onClick={() => {
          haptic.select();
          ctx.open(item, undefined, { variant: "b" });
        }}
        className="mt-6 block w-full px-5 text-left"
      >
        {body}
      </motion.button>
    );
  }
  return (
    <a href={lead.href} target="_blank" rel="noreferrer" className="mt-6 block px-5">
      {body}
    </a>
  );
}

/** Dates as rows that share the page: the day in numerals, what it is, a hairline, how long is left. */
function DateRows({ ctx, items, roomy = false }: { ctx: Ctx; items: Item[]; roomy?: boolean }) {
  return (
    <ol className="flex min-h-0 flex-1 flex-col border-t border-rule-soft">
      {items.map((item) => {
        const [, m, d] = item.when!.split("-");
        return (
          <li key={item.id} className={`min-h-0 flex-1 border-b border-rule-soft ${roomy ? "max-h-[112px]" : "max-h-[66px]"}`}>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98, x: 4 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(item, undefined, { variant: "b" });
              }}
              className="grid h-full w-full grid-cols-[50px_minmax(0,1fr)_auto] items-center gap-3 px-5 text-left"
            >
              <span>
                <span className="hy-num block text-[22px]">{d}</span>
                <span className="mono mt-1 block text-ink-soft">{MONTHS[Number(m) - 1]}</span>
              </span>
              <span className="min-w-0">
                <span className="mono block truncate text-ink-soft">
                  {ctx.byId[item.franchise]?.code} — {kindLabel[item.kind]}
                </span>
                <span className={`block text-[15px] font-medium leading-[1.2] tracking-[-0.02em] ${roomy ? "line-clamp-2" : "truncate"}`}>{item.title}</span>
              </span>
              <span className="mono shrink-0 text-accent">{countdown(item.when!)}</span>
            </motion.button>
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

  // 01 The cover: the issue, the wordmark, and each followed game's next
  // season as a paper. The issue's date is the edition picker's to say.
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
            <span>{ctx.posters.length ? `Next up — ${pad(ctx.posters.length)}` : `${pad(ctx.items.length)} entries`}</span>
          </div>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={springs.settling} className="hy-wide hy-mast mt-7">
            Updatr
          </motion.h1>
        </div>
        {ctx.posters.length ? (
          <div className="mt-8 flex min-h-0 flex-1 flex-col">
            <NextPapers ctx={ctx} />
          </div>
        ) : null}
      </div>
    ),
  });

  // The cover story as a sheet of flat blocks: its title on the accent beside
  // a grey block of what it is, the picture, then its line beside the block
  // that opens it (the arrow in its upper right, the word in its lower left).
  if (issue.cover) {
    const c = issue.cover;
    const k = `h-cover-${c.id}`;
    front.push({
      id: "cover",
      name: "Cover",
      tab: "issue",
      entry: { label: "Cover", title: c.title },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className="grid grid-cols-[minmax(0,1fr)_104px]">
            <button type="button" onClick={() => ctx.open(c, k)} className="tone-accent px-5 pb-5 pt-[calc(28px+var(--sat))] text-left">
              <span className="mono block text-ink-soft">P.{folio} — Cover</span>
              <span className="hy-head mt-4 line-clamp-5 text-[29px]">{c.title}</span>
            </button>
            <div className="tone-alt flex flex-col items-end justify-between px-3 pb-4 pt-[calc(28px+var(--sat))] text-right">
              <p className="mono leading-[1.7] text-ink-soft">
                <span className="text-ink">{code(c)}</span>
                <br />
                {kindLabel[c.kind]}
                <br />
                {dot(c.date)}
              </p>
              <Cross className="text-ink-soft" />
            </div>
          </div>
          <div className="relative min-h-0 flex-1">
            <Pic ctx={ctx} item={c} k={k} />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_104px]">
            <div className="border-t border-rule-soft px-5 py-4">
              <p className="line-clamp-3 text-[14px] leading-[1.35] tracking-[-0.01em]">{c.dek}</p>
              <p className="mono mt-2 truncate text-ink-soft">{c.source}</p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={springs.popping}
              onClick={() => {
                haptic.select();
                ctx.open(c, k);
              }}
              className="tone-accent relative min-h-[104px] text-left"
            >
              <Arrow dir="downRight" weight={1.75} className="absolute right-3 top-3 text-[30px]" />
              <span className="absolute bottom-3 left-3 text-[15px] font-medium tracking-[-0.02em]">Read.</span>
            </motion.button>
          </div>
        </div>
      ),
    });
  }

  // Contents: the dark page with the wordmark up its edge, the light page with the list.
  front.push({
    id: "contents",
    name: "Contents",
    tab: "issue",
    render: (folio) => <Contents ctx={ctx} folio={folio} />,
  });

  // Status: the week in a sentence, a lamp for each thing followed, and the
  // issue's number as large as the page gives it.
  const moved = (id: string) => ctx.items.filter((i) => i.franchise === id && !i.mock).length;
  const next = issue.next;
  // The next date to watch. With no dated entry ahead, the soonest season on the posters leads.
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
  front.push({
    id: "note",
    name: "Status",
    tab: "issue",
    render: (folio) => (
      <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
        <Rail n={folio} label="Status" right={`${pad(ctx.items.length)} entries`} />
        <Grow>
          <p className="hy-head mt-6 text-[27px]">
            {spell(ctx.items.length)} things moved across {spell(ctx.worlds).toLowerCase()} worlds this week.
          </p>
        </Grow>
        <div className="tone-alt -mx-5 mt-6 px-5 py-4">
          <p className="flex items-baseline justify-between text-[14px] font-medium tracking-[-0.01em]">
            Signal this week
            <span className="mono text-ink-soft">{pad(ctx.franchises.length)} followed</span>
          </p>
          <ol className="mono mt-2">
            {ctx.franchises.map((f, i) => {
              const n = moved(f.id);
              return (
                <li key={f.id} className={`flex items-center gap-2 py-[2px] ${n ? "" : "text-ink-faint"}`}>
                  <span className="w-[26px] text-ink-faint">{pad(i + 1)}.</span>
                  <span className="truncate">{f.name}</span>
                  <span className="ml-auto">{pad(n)}</span>
                  <i className={`hy-led ${n ? "hy-led-on" : ""}`} />
                </li>
              );
            })}
          </ol>
        </div>
        <div className="mt-auto flex items-end justify-between gap-4 pt-5">
          <span aria-hidden className="hy-num hy-giant -mb-[0.04em] -ml-[0.04em]">
            {issueNo}
          </span>
          <dl className="mono grid shrink-0 grid-cols-[auto_auto] gap-x-3 gap-y-1 whitespace-nowrap pb-1 text-right">
            {[
              ["Own", pad(ctx.own)],
              ["Suggested", pad(ctx.suggested)],
              ["Worlds", pad(ctx.worlds)],
              ["Next", lead ? `T–${pad(lead.days)}` : "—"],
            ].map(([key, v]) => (
              <div key={key} className="contents">
                <dt className="text-ink-soft">{key}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    ),
  });

  // The feature as a poster: the photograph, its title in heavy capitals, and
  // one bar of the accent across it between two lines of small print. The bar opens it.
  if (issue.feature) {
    const f = issue.feature;
    const k = `h-feature-${f.id}`;
    front.push({
      id: "feature",
      name: "Feature",
      tab: "issue",
      className: "bg-scrim",
      entry: { label: "Feature", title: f.title },
      render: (folio) => (
        <div className="relative h-full">
          <Pic ctx={ctx} item={f} k={k} />
          <div className="pointer-events-none absolute inset-0 bg-scrim/45" />
          <p className="hy-caps pointer-events-none absolute inset-x-5 top-[calc(28px+var(--sat))] line-clamp-5 text-[33px] text-on-scrim">{f.title}</p>
          <div className="absolute inset-x-5 bottom-[212px] text-on-scrim">
            <div className="mono pointer-events-none grid grid-cols-[1fr_1.5fr] gap-3 pb-3">
              <span className="text-on-scrim/75">Feature</span>
              <span>
                {byId[f.franchise]?.name}
                <br />
                <span className="text-on-scrim/75">{kindLabel[f.kind]}</span>
              </span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(f, k);
              }}
              className="tone-accent mono flex h-[36px] w-full items-center justify-end gap-1 px-3"
            >
              Read <Arrow dir="downRight" />
            </motion.button>
            <div className="mono pointer-events-none grid grid-cols-[1fr_1.5fr_auto] gap-3 pt-3">
              <span className="text-on-scrim/75">
                P.{folio} — {code(f)}
              </span>
              <span>
                {f.when && f.status !== "out" ? "Release" : f.date ? "Filed" : "Issue"}
                <br />
                <span className="text-on-scrim/75">{f.when && f.status !== "out" ? dot(f.when) : f.date ? dot(f.date) : `W${issueNo}`}</span>
              </span>
              <span className="text-on-scrim/75">Nº{issueNo}</span>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-5 bottom-[108px] flex items-end justify-between gap-4 text-on-scrim">
            <span className="hy-stamp hy-num text-[13px]">{code(f)}</span>
            <p className="mono line-clamp-3 max-w-[64%] text-right text-on-scrim/75">{f.source}</p>
          </div>
        </div>
      ),
    });
  }

  // The dossier: the franchise as a credits page (its name, a hairline to a
  // square, who makes it and what is watched for), then its entries as papers.
  if (issue.dossier) {
    const d = issue.dossier;
    chunk(d.items, 5).forEach((group, pi) => {
      front.push({
        id: pi === 0 ? "dossier" : `dossier-${pi + 1}`,
        name: "Dossier",
        tab: "issue",
        entry: pi === 0 ? { label: "Dossier", title: `${d.franchise.name}, in collabs` } : undefined,
        render: (folio) => (
          <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
            <div className="px-5">
              <Rail n={folio} label="Dossier" right={`${pad(d.items.length)} on file`} />
              {pi === 0 ? (
                <Grow>
                  <h2 className="hy-wide mt-5 text-[23px]">{d.franchise.name}</h2>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-[12px] leading-[1.35]">
                    <p>
                      <span className="font-medium">Studio</span>
                      <br />
                      <span className="text-ink-soft">{d.franchise.studio}</span>
                    </p>
                    <p>
                      <span className="font-medium">Watching</span>
                      <br />
                      <span className="line-clamp-2 text-ink-soft">{d.franchise.watching}</span>
                    </p>
                  </div>
                </Grow>
              ) : null}
            </div>
            <div className="mt-5 flex min-h-0 flex-1 flex-col">
              <ItemPapers ctx={ctx} items={group} label={`${d.franchise.name} dossier`} from={pi * 5} keyOf={(item) => `h-dossier-${item.id}`} variant="b" />
            </div>
          </div>
        ),
      });
    });
  }

  // The spotlight as a poster: its title on the accent beside a dark block of
  // credits, a light strip of what it is, then the picture down to the bar.
  if (issue.spotlight) {
    const sp = issue.spotlight;
    const k = `h-spot-${sp.id}`;
    front.push({
      id: "spotlight",
      name: "Spotlight",
      tab: "issue",
      entry: { label: "Spotlight", title: sp.title },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px]">
          <div className="grid grid-cols-2">
            <button type="button" onClick={() => ctx.open(sp, k)} className="tone-accent px-5 pb-5 pt-[calc(28px+var(--sat))] text-left">
              <span className="hy-poster line-clamp-6 text-[22px]">{sp.title}</span>
            </button>
            <div className="tone-alt mono px-4 pb-5 pt-[calc(28px+var(--sat))] text-right">
              <p className="text-ink-soft">Source</p>
              <p className="line-clamp-2">{sp.source}</p>
              <p className="mt-3 border-t border-rule-soft pt-3 text-ink-soft">{sp.when && sp.status !== "out" ? "Release" : "Filed"}</p>
              <p>{dot(sp.when && sp.status !== "out" ? sp.when : sp.date)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2">
            <div className="tone-inverse mono flex items-center gap-2 px-5 py-[9px]">
              <i className="hy-sq" />
              <span className="truncate">
                {code(sp)} — {kindLabel[sp.kind]}
              </span>
            </div>
            <div className="tone-alt mono flex items-center justify-end px-4 py-[9px] text-ink-soft">
              P.{folio} — Spotlight
            </div>
          </div>
          <div className="relative min-h-0 flex-1">
            <Pic ctx={ctx} item={sp} k={k} />
          </div>
        </div>
      ),
    });
  }

  // The wardrobe as a collage on the grey ground.
  if (issue.pair.length) {
    front.push({
      id: "pair",
      name: "Wardrobe",
      tab: "issue",
      tone: "alt",
      entry: { label: "Wardrobe", title: issue.pair.map((p) => byId[p.franchise]?.name).join(" & ") },
      render: (folio) => <Collage ctx={ctx} items={issue.pair} label="Wardrobe" folio={folio} prefix="h-pair" />,
    });
  }

  // Latest as a contact sheet: the frames edge to edge, a cross where four meet, then their names.
  const g = issue.grid;
  if (g.length) {
    const rows = Math.ceil(g.length / 2);
    latest.push({
      id: "latest",
      name: "Latest",
      tab: "latest",
      entry: { label: "Latest", title: `${spell(g.length)} things that moved` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Rail n={folio} label="Latest" right={`${pad(g.length)} frames`} />
          </div>
          <div className="relative mt-5 grid min-h-0 flex-1 grid-cols-2 gap-[2px]" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
            {g.map((item, i) => (
              <div key={item.id} className={`relative ${g.length % 2 && i === g.length - 1 ? "col-span-2" : ""}`}>
                <Pic ctx={ctx} item={item} k={`h-grid-${item.id}`} index={pad(i + 1)} />
              </div>
            ))}
            {Array.from({ length: Math.floor(g.length / 2) - (g.length % 2 ? 0 : 1) }, (_, r) => (
              <Cross key={r} className="pointer-events-none absolute z-[1] text-accent" style={{ left: "calc(50% - 4.5px)", top: `calc(${((r + 1) / rows) * 100}% - 4.5px)` }} />
            ))}
          </div>
          <ol className="mt-3 px-5">
            {g.map((item, i) => (
              <li key={item.id}>
                <button type="button" onClick={() => ctx.open(item, `h-grid-${item.id}`)} className="grid w-full grid-cols-[24px_minmax(0,1fr)_auto] items-baseline gap-2 py-[3px] text-left">
                  <span className="mono text-accent">{pad(i + 1)}</span>
                  <span className="truncate text-[13px] leading-[1.3]">{item.title}</span>
                  <span className="mono text-ink-soft">{code(item)}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      ),
    });
  }

  // Trailers: two wide stills to a page, one to each side; a Short stands tall beside its readings.
  const reels: Item[][] = [];
  for (const item of issue.trailers) {
    const last = reels[reels.length - 1];
    if (item.video?.kind !== "short" && last?.length === 1 && last[0].video?.kind !== "short") last.push(item);
    else reels.push([item]);
  }
  reels.forEach((group, pi) => {
    const first = group[0];
    const tall = first.video?.kind === "short";
    const k = (item: Item) => `h-trailer-${item.id}`;
    latest.push({
      id: pi === 0 ? "trailers" : `trailers-${pi + 1}`,
      name: "Trailers",
      tab: "latest",
      tone: pi % 2 ? "base" : "alt",
      entry: pi === 0 ? { label: "Trailers", title: `${spell(issue.trailers.length)} to watch` } : undefined,
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Rail n={folio} label="Trailers" right={`${pad(pi + 1)} / ${pad(reels.length)}`} />
          </div>
          {tall ? (
            <div className="mt-5 grid min-h-0 flex-1 grid-cols-[56%_minmax(0,1fr)] gap-4 pr-5">
              <div className="relative min-h-0">
                <Pic ctx={ctx} item={first} k={k(first)} still play />
                <Brackets gone={ctx.away(k(first))} />
                <span aria-hidden className="tone-accent pointer-events-none absolute bottom-0 left-0 grid h-10 w-10 place-items-center transition-opacity duration-150" style={{ opacity: ctx.away(k(first)) ? 0 : 1 }}>
                  <PlayGlyph size={14} />
                </span>
              </div>
              <div className="flex min-h-0 flex-col justify-between">
                <dl className="mono">
                  {[
                    ["Type", "Short"],
                    ["Game", code(first)],
                    ["Filed", dot(first.date)],
                    ["By", first.video?.by ?? "—"],
                  ].map(([key, v]) => (
                    <div key={key} className="border-b border-rule-soft py-2">
                      <dt className="text-ink-soft">{key}</dt>
                      <dd className="break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="block text-left">
                  <span className="hy-head line-clamp-6 text-[19px]">{first.title}</span>
                  <span className="mono mt-2 flex items-center gap-1 text-accent">
                    Play <Arrow dir="downRight" />
                  </span>
                </button>
              </div>
            </div>
          ) : group.length === 1 ? (
            // One wide video: the still at its own shape across the page, then its words and its readings.
            <div className="mt-5 flex min-h-0 flex-1 flex-col">
              <div className="relative">
                <Pic ctx={ctx} item={first} k={k(first)} still play ratio="16 / 9" />
                <Brackets gone={ctx.away(k(first))} />
                <span aria-hidden className="tone-accent pointer-events-none absolute bottom-0 left-0 grid h-10 w-10 place-items-center transition-opacity duration-150" style={{ opacity: ctx.away(k(first)) ? 0 : 1 }}>
                  <PlayGlyph size={14} />
                </span>
              </div>
              <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="mt-5 block px-5 text-left">
                <span className="hy-head line-clamp-4 text-[25px]">{first.title}</span>
                <span className="mt-3 line-clamp-3 text-[14px] leading-[1.4] text-ink-soft">{first.dek}</span>
              </button>
              <dl className="mono mx-5 mt-auto grid grid-cols-2 gap-x-4 border-t border-rule-soft">
                {[
                  ["Type", "Video"],
                  ["Game", code(first)],
                  ["Filed", first.date ? dot(first.date) : `W${issueNo}`],
                  ["By", first.video?.by ?? "—"],
                ].map(([key, v]) => (
                  <div key={key} className="border-b border-rule-soft py-2">
                    <dt className="text-ink-soft">{key}</dt>
                    <dd className="truncate">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <div className="mt-5 flex min-h-0 flex-1 flex-col gap-4">
              {group.map((item, i) => (
                <Frame key={item.id} ctx={ctx} item={item} k={k(item)} play side={i === 0 ? "left" : "right"} />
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
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Rail n={folio} label="For you" right={all.length > 1 ? `${pad(pi + 1)} / ${pad(all.length)}` : `${pad(issue.forYou.length)} picks`} />
            {pi === 0 ? <p className="mt-4 text-[14px] leading-[1.35] text-ink-soft">Picked from what you like and follow. Hold a picture to say more or less.</p> : null}
          </div>
          <div className="mt-5 flex min-h-0 flex-1 flex-col">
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

  // Two to see: two frames, one to each side.
  if (issue.duo.length === 2) {
    latest.push({
      id: "duo",
      name: "Two to see",
      tab: "latest",
      entry: { label: "Gallery", title: `${spell(issue.duo.length + issue.mosaic.length)} more pictures` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Rail n={folio} label="Two to see" right={issue.duo.map(code).join(" · ")} />
          </div>
          <div className="mt-5 flex min-h-0 flex-1 flex-col gap-4">
            {issue.duo.map((item, i) => (
              <Frame key={item.id} ctx={ctx} item={item} k={`h-duo-${item.id}`} side={i === 0 ? "left" : "right"} />
            ))}
          </div>
        </div>
      ),
    });
  }

  // Three more, as a collage.
  if (issue.mosaic.length === 3) {
    latest.push({
      id: "mosaic",
      name: "Gallery",
      tab: "latest",
      tone: "alt",
      entry: issue.duo.length === 2 ? undefined : { label: "Gallery", title: `${spell(issue.mosaic.length)} more pictures` },
      render: (folio) => <Collage ctx={ctx} items={issue.mosaic} label="Gallery" folio={folio} prefix="h-mosaic" />,
    });
  }

  // Briefs: what has no picture, as cells on the light ground: a heading, then small capitals.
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
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Rail n={folio} label="Briefs" right={pad(b.length)} />
          </div>
          <div className={`mt-5 grid min-h-0 flex-1 border-t border-rule-soft ${few ? "grid-cols-1" : "grid-cols-2"}`} style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
            {b.map((item, i) => (
              <div key={item.id} className={`min-h-0 overflow-hidden border-b border-rule-soft ${!few && i % 2 === 0 ? "border-r" : ""} ${!few && b.length % 2 && i === b.length - 1 ? "col-span-2 border-r-0" : ""}`}>
                {/* Tap opens it; a long press pops the like fan where the finger is. */}
                <PressLike item={item} onOpen={() => ctx.open(item)} className="flex h-full w-full flex-col items-start px-5 py-4 text-left">
                  {(verdict) => (
                    <>
                      <span className="mono flex items-center gap-2 text-ink-soft">
                        <span className="text-accent">{pad(i + 1)}</span>
                        {code(item)} · {dot(item.date)}
                        {verdict === "like" ? " · More" : verdict === "dislike" ? " · Less" : ""}
                      </span>
                      <span className={few ? "hy-head mt-3 line-clamp-4 text-[25px]" : "mt-2 line-clamp-4 text-[16px] font-medium leading-[1.12] tracking-[-0.03em]"}>{item.title}</span>
                      <span className={`mono text-ink-soft ${few ? "mt-4 line-clamp-[9] leading-[1.5]" : "mt-2 line-clamp-6 text-[10px] leading-[1.45]"}`}>
                        {few ? item.body.join(" ") || item.dek : (item.body[0] ?? item.dek)}
                      </span>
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

  // Dates: the next one in numerals with its dial, then what is coming, as rows.
  // What is still ahead comes first, soonest on top; what is already live follows.
  const rest = issue.coming.filter((i) => i.id !== next?.id);
  const coming = [...rest.filter((i) => daysFrom(i.when!) > 0), ...rest.filter((i) => daysFrom(i.when!) <= 0)];
  const firstRows = coming.slice(0, lead ? 4 : 6);
  if (lead || coming.length) {
    dates.push({
      id: "countdown",
      name: "Dates",
      tab: "dates",
      entry: { label: "Dates", title: lead ? `Next: ${lead.title}` : `${spell(coming.length)} dates ahead` },
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Rail n={folio} label="Dates" right={`${pad(issue.coming.length)} on file`} />
          </div>
          {lead ? <Countdown ctx={ctx} lead={lead} /> : null}
          {firstRows.length ? (
            <div className="mt-6 flex min-h-0 flex-1 flex-col">
              <DateRows ctx={ctx} items={firstRows} roomy={firstRows.length <= 4} />
            </div>
          ) : null}
        </div>
      ),
    });
    chunk(coming.slice(firstRows.length), 8)
      .slice(0, 2)
      .forEach((group, pi) => {
        dates.push({
          id: pi === 0 ? "calendar" : `calendar-${pi + 1}`,
          name: "Calendar",
          tab: "dates",
          tone: "alt",
          render: (folio) => (
            <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
              <div className="px-5">
                <Rail n={folio} label="Calendar" right={`${pad(coming.length)} dates`} />
              </div>
              <div className="mt-5 flex min-h-0 flex-1 flex-col">
                <DateRows ctx={ctx} items={group} />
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
