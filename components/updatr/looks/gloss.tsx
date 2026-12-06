"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type Kind, type NextUp } from "@/data/updatr/types";
import { MONTHS, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { stillOf } from "@/lib/updatr/issue";
import { Arrow } from "../Arrow";
import { PlayGlyph } from "../Detail";
import { PressLike } from "../PressLike";
import { Pic, usePosterWhen, whenLabel, type Ctx, type Spec } from "./kit";

/*
 * Cut A · gloss (lib/updatr/lab.ts): the issue as a glossy monthly about games.
 * The fashion glossy gives the cover and the feature well: a Didone masthead,
 * pictures that bleed, titles in mixed case with one italic phrase, italic
 * standfirsts, small-cap credits. The mechanics monthly gives the service
 * pages: captions under the pictures, figure numbers keyed to a caption list,
 * spec tables, the week by the numbers, department slugs in heavy capitals.
 *
 * One grid (20px margins, six columns, 8px gutters) and one type scale
 * (looks/gloss.css). Dark pages carry the pictures and light ones the reading,
 * and no two neighbours are set alike. Red is a spot colour: one red thing a
 * page at most, and one loud moment in the issue, the next date's numeral.
 */

/* ---------- words ---------- */

const count = (s: string) => s.trim().split(/\s+/).length;

/** The game a trailer is for, when its title says so the way the channels do: "Game – what it is". */
const gameIn = (title: string) => {
  const at = title.indexOf(" – ");
  return at > 0 && count(title.slice(0, at)) <= 6 ? title.slice(0, at) : "";
};

/**
 * A title's one italic phrase: a name in quotes; else the game a trailer names
 * before its dash; else what follows a dash or a colon when it is short (a
 * name, most often); else a short lead-in before one; else its last two words.
 */
function phrase(title: string): [string, string, string] {
  const q = title.match(/["“][^"”]{2,40}["”]|(?<=^|\s)'[^']{2,40}'(?=$|[\s,.;:!?])/);
  if (q && q.index !== undefined) return [title.slice(0, q.index), q[0], title.slice(q.index + q[0].length)];
  const game = gameIn(title);
  if (game) return ["", game, title.slice(game.length)];
  const cut = title.match(/\s[—–]\s|:\s/);
  if (cut && cut.index !== undefined) {
    const head = title.slice(0, cut.index);
    const tail = title.slice(cut.index + cut[0].length);
    if (count(tail) <= 4) return [title.slice(0, cut.index + cut[0].length), tail, ""];
    if (count(head) <= 3) return ["", head, title.slice(cut.index)];
  }
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return [title, "", ""];
  const n = words.length >= 4 ? 2 : 1;
  return [`${words.slice(0, -n).join(" ")} `, words.slice(-n).join(" "), ""];
}

function Words({ title }: { title: string }) {
  const [a, b, c] = phrase(title);
  return (
    <>
      {a}
      {b ? <em className="gl-it">{b}</em> : null}
      {c}
    </>
  );
}

/** A title's step on the scale, by its length: the longer, the smaller. */
const step = (title: string, steps: [number, string][], last: string) => steps.find(([max]) => title.length <= max)?.[1] ?? last;

const KIND: Record<Kind, string> = { game: "Game", collab: "Collab", skin: "Skin", character: "Character", movie: "Film", book: "Book", tv: "TV" };

const chunk = <T,>(list: T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
};

/**
 * How a run of wide videos shares its pages: two, three, four or six to a
 * page (five would not fit one at their own shape), and none left alone.
 */
const SHEETS: number[][] = [[], [1], [2], [3], [4], [3, 2], [6], [4, 3], [4, 4], [6, 3], [6, 4], [4, 4, 3]];
const sheetsOf = (n: number): number[] => (n < 0 ? [] : n < SHEETS.length ? [...SHEETS[n]] : [6, ...sheetsOf(n - 6)]);

/** What an entry is and when, as one line of small print. `short`: its game and when, for a narrow column. */
const lineOf = (ctx: Ctx, item: Item, short = false) => {
  const what = [ctx.byId[item.franchise]?.code, short ? "" : KIND[item.kind]].filter(Boolean).join(" · ");
  return item.date || (item.when && item.status !== "out") ? [what, whenLabel(item)].filter(Boolean).join(" · ") : what || KIND[item.kind];
};

/** Who and when: an entry's credit. */
const creditOf = (item: Item) => [kindLabel[item.kind], item.date ? dot(item.date) : "", item.source].filter(Boolean).join(" · ");

/**
 * Small print that takes what is left of its cell: as many whole lines as
 * fit, never half a line. With no room for a line it shows nothing.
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
      <span className="gl-lines" style={{ WebkitLineClamp: lines ?? undefined, visibility: lines === 0 ? "hidden" : undefined }}>
        {children}
      </span>
    </span>
  );
}

/* ---------- furniture ---------- */

/** The running head: a rule, the department's slug, a note, and the folio at the edge. */
function Head({ slug, folio, note }: { slug: string; folio: string; note?: string }) {
  return (
    <div className="gl-head">
      <span className="gl-slug">{slug}</span>
      {note ? <span className="gl-util gl-note">{note}</span> : null}
      <span className="gl-util gl-folio">{folio}</span>
    </div>
  );
}

/** A video's play mark: it leaves with its picture. `small`: on a still half the page wide. */
function Play({ ctx, k, small = false }: { ctx: Ctx; k: string; small?: boolean }) {
  return (
    <span aria-hidden className={`gl-play ${small ? "gl-play-small" : ""}`} style={{ opacity: ctx.away(k) ? 0 : 1 }}>
      <PlayGlyph size={small ? 12 : 14} />
    </span>
  );
}

/** A picture on the grid with its caption under it. `play`: a video, shown by its still. */
function Plate({ ctx, item, k, wide = false, play = false, slug, line }: { ctx: Ctx; item: Item; k: string; wide?: boolean; play?: boolean; slug?: string; line?: string }) {
  return (
    <div className={`gl-plate ${wide ? "gl-plate-wide" : ""}`}>
      <div className="gl-slot min-h-0">
        <Pic ctx={ctx} item={item} k={k} still={play} play={play} />
        {play ? <Play ctx={ctx} k={k} small={!wide} /> : null}
      </div>
      <button type="button" onClick={() => ctx.open(item, k, play ? { play: true } : undefined)} className="gl-plate-cap">
        {slug ? <span className="gl-slug mb-[6px] block">{slug}</span> : null}
        <span className="gl-util block truncate text-ink-soft">{line ?? lineOf(ctx, item, !wide)}</span>
        <span className={`mt-1 ${play ? "line-clamp-4" : "block"} ${wide || slug ? "gl-serif gl-t3" : "gl-cap font-medium"}`}>{item.title}</span>
      </button>
    </div>
  );
}

/**
 * Plates, two across; an odd one out leads across the page. `stack`: one to a
 * row, each across the page. Pictures take the height the page has. Videos
 * (`play`) do not: a still keeps its own wide shape, since its edges carry the
 * game's name, so it grows no taller than 3:2 and what the page has left
 * over opens between the rows.
 */
function Plates({
  ctx,
  items,
  keyOf,
  play = false,
  stack = false,
  slugOf,
  lineOf: line,
  className = "",
}: {
  ctx: Ctx;
  items: Item[];
  keyOf: (item: Item) => string;
  play?: boolean;
  stack?: boolean;
  slugOf?: (item: Item) => string;
  /** Each plate's line of small print, when the page has its own to say (a video's channel). */
  lineOf?: (item: Item, wide: boolean) => string;
  className?: string;
}) {
  const lead = !stack && items.length % 2 === 1;
  const rows = stack ? items.length : Math.ceil(items.length / 2);
  const wide = (i: number) => stack || (lead && i === 0);
  const template = Array.from({ length: rows }, (_, r) => {
    const across = stack || (lead && r === 0);
    if (play) return `minmax(0, var(--gl-still-${across ? 1 : 2})) ${r < rows - 1 ? "minmax(auto, 1fr)" : "auto"}`;
    return `minmax(0, ${across && rows > 1 ? 1.3 : 1}fr) auto`;
  }).join(" ");
  return (
    <div className={`gl-plates ${className}`} style={{ gridTemplateRows: template }}>
      {items.map((item, i) => (
        <Plate key={item.id} ctx={ctx} item={item} k={keyOf(item)} wide={wide(i)} play={play} slug={slugOf?.(item)} line={line?.(item, wide(i))} />
      ))}
    </div>
  );
}

/* ---------- next up ---------- */

/** A poster's picture: the game's key art, black and white. */
function Art({ n }: { n: NextUp }) {
  // eslint-disable-next-line @next/next/no-img-element
  return n.image ? <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="paper-art" /> : null;
}

const said = (n: NextUp, game: string, when: { big: string; est: boolean; time?: string }) =>
  `${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`;

/** The soonest season: its key art on four columns, what it is and when on the other two. */
function NextLead({ n, franchise }: { n: NextUp; franchise?: Franchise }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  const state = when.est ? "Expected" : when.time ? `${when.time} CR` : n.state === "tba" ? "No date yet" : "Official";
  return (
    <a href={n.url} target="_blank" rel="noreferrer" aria-label={said(n, game, when)} className="gl-grid mt-3 min-h-0 flex-1">
      <span className="gl-slot col-span-4 block min-h-0">
        <Art n={n} />
      </span>
      <span className="col-span-2 flex min-h-0 flex-col">
        <span className="gl-slug">Next up</span>
        <span className="gl-serif gl-t4 mt-2">{game}</span>
        <span className="gl-cap mt-[6px] text-ink-soft">
          {n.label}
          {n.name ? `: ${n.name}` : ""}
        </span>
        <span className="gl-serif gl-t6 mt-auto pt-2">
          {when.big.split(" ").map((w) => (
            <span key={w} className="block">
              {w}
            </span>
          ))}
        </span>
        <span className="gl-util mt-2 flex items-center justify-between border-t border-rule-soft pt-2 text-ink-soft">
          {state}
          <Arrow dir="out" />
        </span>
      </span>
    </a>
  );
}

/** Another game's next season: its key art, its code, what is coming and when. */
function NextPlate({ n, franchise }: { n: NextUp; franchise?: Franchise }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  return (
    <a href={n.url} target="_blank" rel="noreferrer" aria-label={said(n, game, when)} className="flex min-w-0 flex-col">
      <span className="gl-slot block aspect-[4/5]">
        <Art n={n} />
      </span>
      <span className="mt-2 flex h-[13px] items-end justify-between gap-1">
        <span className="gl-slug">{franchise?.code ?? game}</span>
        {when.est ? <span className="gl-util text-ink-faint">Est.</span> : null}
      </span>
      <span className="gl-cap mt-1">{n.label}</span>
      <span className="gl-util mt-[3px] text-ink-soft">{when.big}</span>
    </a>
  );
}

/* ---------- contents ---------- */

/** The feature well: the pages a story has to itself. The rest are departments. */
const WELL = new Set(["cover", "feature", "dossier", "spotlight"]);

function Contents({ ctx, folio }: { ctx: Ctx; folio: string }) {
  const toc = ctx.toc();
  const well = toc.filter((c) => WELL.has(c.anchor));
  const depts = toc.filter((c) => !WELL.has(c.anchor));
  const go = (anchor: string) => ({
    href: `#${anchor}`,
    onClick: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      haptic.select();
      ctx.go(anchor);
    },
  });
  const figures = (
    [
      [ctx.own, ctx.own === 1 ? "Entry" : "Entries"],
      [ctx.suggested, ctx.suggested === 1 ? "Pick for you" : "Picks for you"],
      [ctx.worlds, ctx.worlds === 1 ? "Game moved" : "Games moved"],
    ] as [number, string][]
  ).filter(([n]) => n > 0);
  return (
    <div className="gl-page">
      <Head slug="Contents" folio={folio} note={`Nº ${ctx.issueNo}`} />
      <ol className="mt-1 flex min-h-0 flex-1 flex-col">
        {well.map((c) => (
          <li key={c.anchor} className="flex min-h-[52px] flex-1 border-b border-rule-soft">
            <motion.a {...go(c.anchor)} whileTap={{ opacity: 0.55 }} transition={springs.snappy} className="gl-grid w-full items-center">
              <span className="gl-no gl-t5">{c.folio}</span>
              <span className="col-span-5 min-w-0">
                <span className="gl-slug block">{c.label}</span>
                <span className="gl-serif gl-t3 mt-[5px] line-clamp-2">{c.title}</span>
              </span>
            </motion.a>
          </li>
        ))}
      </ol>
      {depts.length ? (
        <>
          <p className="gl-util mt-3 shrink-0 text-ink-soft">Departments</p>
          <ol className="mt-[6px] grid shrink-0 grid-cols-3 gap-x-2 border-b border-rule-soft">
            {depts.map((c) => (
              <li key={c.anchor} className="min-w-0 border-t border-rule-soft">
                <motion.a {...go(c.anchor)} whileTap={{ opacity: 0.55 }} transition={springs.snappy} className="grid h-[44px] grid-cols-[26px_minmax(0,1fr)] items-center gap-x-2">
                  <span className="gl-no gl-t4">{c.folio}</span>
                  <span className="gl-slug truncate">{c.label}</span>
                </motion.a>
              </li>
            ))}
          </ol>
        </>
      ) : null}
      <div className="mt-3 shrink-0">
        <p className="gl-slug">By the numbers</p>
        <dl className="gl-grid mt-2">
          {figures.map(([n, label]) => (
            <div key={label} className={`flex flex-col-reverse border-t border-rule pt-[6px] ${figures.length === 2 ? "col-span-3" : "col-span-2"}`}>
              <dt className="gl-util mt-1 text-ink-soft">{label}</dt>
              <dd className="gl-no gl-t6">{pad(n)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/* ---------- for you ---------- */

/** A pick: its picture on three columns, why it is here on the other three; the sides swap down the page. */
function PickRow({ ctx, item, k, flip }: { ctx: Ctx; item: Item; k: string; flip: boolean }) {
  return (
    <li className="gl-grid min-h-0 flex-1 border-t border-rule-soft py-3 last:pb-0">
      <div className={`gl-slot col-span-3 min-h-0 ${flip ? "order-2" : ""}`}>
        <Pic ctx={ctx} item={item} k={k} />
      </div>
      <button type="button" onClick={() => ctx.open(item, k)} className="col-span-3 flex min-h-0 flex-col items-start text-left">
        <span className="gl-util text-ink-soft">{lineOf(ctx, item)}</span>
        <span className="gl-serif gl-t3 mt-1 line-clamp-4 shrink-0">{item.title}</span>
        <Fill className="gl-cap mt-[6px] text-ink-soft">{item.suggested?.reason ?? item.dek}</Fill>
      </button>
    </li>
  );
}

/* ---------- dates ---------- */

type Lead = { days: number; title: string; kicker: string; date: string; est: boolean; item?: Item; href?: string };

const dayOf = (item: Item) => {
  const [, m, d] = (item.when ?? item.date ?? "").split("-");
  return { day: d ?? "—", month: m ? MONTHS[Number(m) - 1] : "" };
};

/**
 * A date as a row: its day, what it is, and its picture when no page has shown
 * it. A row with a picture or a long title is taller, and its title may take a
 * third line. `roomy`: a few rows with a page to themselves are set larger.
 */
function DateRow({ ctx, item, art, roomy = false }: { ctx: Ctx; item: Item; art: boolean; roomy?: boolean }) {
  const k = `g-date-${item.id}`;
  const { day, month } = dayOf(item);
  const long = art || item.title.length > 70;
  return (
    <li className={`flex items-stretch gap-2 border-t border-rule-soft last:border-b ${roomy ? "max-h-[132px] min-h-[64px] flex-1" : `max-h-[104px] min-h-[48px] ${long ? "flex-[1.4]" : "flex-1"}`}`}>
      <button type="button" onClick={() => ctx.open(item, art ? k : undefined)} className={`grid min-w-0 flex-1 items-center gap-x-2 text-left ${roomy ? "grid-cols-[56px_minmax(0,1fr)]" : "grid-cols-[44px_minmax(0,1fr)]"}`}>
        <span>
          <span className={`gl-no block ${roomy ? "gl-t6" : "gl-t5"}`}>{day}</span>
          <span className="gl-util mt-[3px] block text-ink-soft">{month}</span>
        </span>
        <span className="min-w-0">
          <span className={`gl-serif ${roomy ? "gl-t4 line-clamp-3" : `gl-t3 ${long ? "line-clamp-3" : "line-clamp-2"}`}`}>{item.title}</span>
          <span className="gl-util mt-[3px] block truncate text-ink-soft">{lineOf(ctx, item)}</span>
        </span>
      </button>
      {art ? (
        <span className={`gl-slot my-[6px] block shrink-0 ${roomy ? "w-[96px]" : "w-[72px]"}`}>
          <Pic ctx={ctx} item={item} k={k} />
        </span>
      ) : null}
    </li>
  );
}

/* ---------- the issue ---------- */

export function glossPages(ctx: Ctx): Spec[] {
  const { issue, byId, issueNo } = ctx;
  const code = (item: Item) => byId[item.franchise]?.code ?? "";
  const front: Spec[] = [];
  const latest: Spec[] = [];
  const dates: Spec[] = [];

  // 01 The masthead, and each followed game's next season: the soonest across
  // the page, the others as a row of plates. The upper right is the cut switch's.
  const [soonest, ...others] = ctx.posters;
  front.push({
    id: "top",
    name: "Next up",
    tab: "issue",
    render: () => (
      <div className="gl-page">
        <p className="gl-util shrink-0">
          <span className="text-accent">Nº {issueNo}</span>
          <span className="text-ink-soft"> — The week in games</span>
        </p>
        <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={springs.settling} className="gl-mast mt-[26px] shrink-0">
          Updatr
        </motion.h1>
        <div className="mt-3 flex shrink-0 items-baseline justify-between gap-3 border-y border-rule py-[7px]">
          <span className="gl-stand">The games you follow, weekly</span>
          <span className="gl-util text-ink-soft">{ctx.posters.length ? `${pad(ctx.posters.length)} seasons ahead` : `${pad(ctx.items.length)} entries`}</span>
        </div>
        {soonest ? <NextLead n={soonest} franchise={byId[soonest.franchise]} /> : null}
        {others.length ? (
          <div className="mt-3 grid shrink-0 gap-x-2 gap-y-3" style={{ gridTemplateColumns: `repeat(${Math.min(4, others.length)}, minmax(0, 1fr))` }}>
            {others.map((n) => (
              <NextPlate key={n.franchise} n={n} franchise={byId[n.franchise]} />
            ))}
          </div>
        ) : null}
      </div>
    ),
  });

  // The cover: the picture is the page. Its main line at the foot, and above
  // it two or three more of the issue's lines, each with its folio.
  if (issue.cover) {
    const c = issue.cover;
    const k = `g-cover-${c.id}`;
    front.push({
      id: "cover",
      name: "Cover",
      tab: "issue",
      className: "bg-scrim",
      entry: { label: "The cover", title: c.title },
      render: (folio) => {
        const toc = ctx.toc().filter((t) => t.anchor !== "cover");
        const first = ["feature", "trailers", "dossier", "spotlight", "latest", "countdown"];
        const lines = [...first.flatMap((a) => toc.filter((t) => t.anchor === a)), ...toc.filter((t) => !first.includes(t.anchor))].slice(0, 3);
        return (
          <div className="relative h-full">
            <Pic ctx={ctx} item={c} k={k} />
            <div className="gl-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
              <span className="gl-shade-top" />
              <span className="gl-shade-bottom" />
              <div className="absolute inset-x-5 top-[calc(28px+var(--sat))]">
                <Head slug="The cover" folio={folio} note={`Nº ${issueNo}`} />
                <ul className="mt-[2px]">
                  {lines.map((l) => (
                    <li key={l.anchor}>
                      <motion.a
                        href={`#${l.anchor}`}
                        onClick={(e) => {
                          e.preventDefault();
                          haptic.select();
                          ctx.go(l.anchor);
                        }}
                        whileTap={{ opacity: 0.55 }}
                        transition={springs.snappy}
                        className="gl-line"
                      >
                        <span className="gl-no gl-t5">{l.folio}</span>
                        <span className="min-w-0">
                          <span className="gl-slug block">{l.label}</span>
                          <span className="gl-stand gl-bal mt-[5px] line-clamp-2">{l.title}</span>
                        </span>
                      </motion.a>
                    </li>
                  ))}
                </ul>
              </div>
              <button type="button" onClick={() => ctx.open(c, k)} className="pointer-events-auto absolute inset-x-5 bottom-[108px] block text-left">
                <span className="gl-credit block text-ink-soft">{creditOf(c)}</span>
                <span className={`gl-serif mt-2 block ${step(c.title, [[30, "gl-t8"], [56, "gl-t7"]], "gl-t6")}`}>
                  <Words title={c.title} />
                </span>
                <span className="gl-util mt-3 flex items-center gap-2 text-accent">
                  Read the cover story
                  <Arrow dir="downRight" />
                </span>
              </button>
            </div>
          </div>
        );
      },
    });
  }

  // Contents, on the light ground: the feature well, the departments, and the week by the numbers.
  front.push({
    id: "contents",
    name: "Contents",
    tab: "issue",
    tone: "inverse",
    render: (folio) => <Contents ctx={ctx} folio={folio} />,
  });

  // The feature opens the well: its picture bleeds off the top, its title
  // under it with one phrase in italics, its standfirst, its credit.
  if (issue.feature) {
    const f = issue.feature;
    const k = `g-feature-${f.id}`;
    front.push({
      id: "feature",
      name: "Feature",
      tab: "issue",
      entry: { label: "Feature", title: f.title },
      render: (folio) => (
        <div className="gl-bleed pb-[92px]">
          <div className="gl-slot min-h-[150px] flex-1">
            <Pic ctx={ctx} item={f} k={k} />
          </div>
          <div className="gl-inset shrink-0 pt-3">
            <Head slug="Feature" folio={folio} note={byId[f.franchise]?.name} />
            <button type="button" onClick={() => ctx.open(f, k)} className="mt-3 block w-full text-left">
              <span className={`gl-serif block ${step(f.title, [[52, "gl-t7"]], "gl-t6")}`}>
                <Words title={f.title} />
              </span>
              <span className="gl-stand mt-3 line-clamp-3 text-ink-soft">{f.dek}</span>
              <span className="gl-credit mt-3 flex items-baseline justify-between gap-3 border-t border-rule-soft pt-[9px]">
                <span className="min-w-0">{creditOf(f)}</span>
                <Arrow dir="downRight" />
              </span>
            </button>
          </div>
        </div>
      ),
    });
  }

  // The dossier, a service page on the light ground: the game's spec table,
  // then what is on file as plates, four to a page.
  if (issue.dossier) {
    const d = issue.dossier;
    const groups = chunk(d.items, 4);
    groups.forEach((group, pi) => {
      front.push({
        id: pi === 0 ? "dossier" : `dossier-${pi + 1}`,
        name: "Dossier",
        tab: "issue",
        tone: "inverse",
        entry: pi === 0 ? { label: "Dossier", title: `${d.franchise.name}, on file: ${spell(d.items.length).toLowerCase()} entries` } : undefined,
        render: (folio) => (
          <div className="gl-page">
            <Head slug="Dossier" folio={folio} note={groups.length > 1 ? `${pi + 1} of ${groups.length}` : d.franchise.code} />
            {pi === 0 ? (
              <>
                <h2 className="gl-serif gl-t6 mt-3 shrink-0">
                  <em className="gl-it">{d.franchise.name}</em>, on file
                </h2>
                <dl className="gl-spec mt-3 shrink-0">
                  <div>
                    <dt>Studio</dt>
                    <dd>{d.franchise.studio}</dd>
                  </div>
                  <div>
                    <dt>Watching</dt>
                    <dd>{d.franchise.watching}</dd>
                  </div>
                  <div>
                    <dt>On file</dt>
                    <dd>
                      {spell(d.items.length)} {d.items.length === 1 ? "entry" : "entries"} this week
                    </dd>
                  </div>
                </dl>
              </>
            ) : null}
            {/* Two on file: one over the other, each picture at its own shape (a game's art often shares a corner). */}
            <Plates ctx={ctx} items={group} keyOf={(item) => `g-dossier-${item.id}`} stack={group.length === 2} className="mt-3" />
          </div>
        ),
      });
    });
  }

  // The spotlight reads first: its title and standfirst, then its picture, which runs off the foot of the page.
  if (issue.spotlight) {
    const sp = issue.spotlight;
    const k = `g-spot-${sp.id}`;
    front.push({
      id: "spotlight",
      name: "Spotlight",
      tab: "issue",
      tone: "alt",
      entry: { label: "Spotlight", title: sp.title },
      render: (folio) => (
        <div className="gl-bleed">
          <div className="gl-inset gl-top shrink-0">
            <Head slug="Spotlight" folio={folio} note={code(sp)} />
            <button type="button" onClick={() => ctx.open(sp, k)} className="mt-4 block w-full text-left">
              <span className={`gl-serif block ${step(sp.title, [[44, "gl-t7"]], "gl-t6")}`}>
                <Words title={sp.title} />
              </span>
              <span className="gl-stand mt-3 line-clamp-3 text-ink-soft">{sp.dek}</span>
              <span className="gl-credit mt-3 flex items-baseline gap-2">
                <span className="min-w-0">{creditOf(sp)}</span>
                <Arrow dir="downRight" />
              </span>
            </button>
          </div>
          <div className="gl-slot mt-5 min-h-[160px] flex-1">
            <Pic ctx={ctx} item={sp} k={k} />
          </div>
        </div>
      ),
    });
  }

  // The wardrobe: a skin and a character, side by side and tall, each under its own slug.
  if (issue.pair.length) {
    const p = issue.pair;
    const kinds = p.map((i) => KIND[i.kind].toLowerCase());
    front.push({
      id: "pair",
      name: "Wardrobe",
      tab: "issue",
      entry: { label: "Wardrobe", title: p.map((i) => byId[i.franchise]?.name).filter(Boolean).join(" & ") },
      render: (folio) => (
        <div className="gl-page">
          <Head slug="Wardrobe" folio={folio} note={p.map(code).filter(Boolean).join(" & ")} />
          <h2 className="gl-serif gl-t6 mt-3 shrink-0">
            {p.length === 2 ? (
              <>
                A {kinds[0]} <em className="gl-it">&amp; a {kinds[1]}</em>
              </>
            ) : (
              <>
                From the <em className="gl-it">wardrobe</em>
              </>
            )}
          </h2>
          <Plates ctx={ctx} items={p} keyOf={(item) => `g-pair-${item.id}`} slugOf={(item) => KIND[item.kind]} className="mt-4" />
        </div>
      ),
    });
  }

  // Latest, on the light ground: six things that moved, as a sheet of plates.
  if (issue.grid.length) {
    const g = issue.grid;
    latest.push({
      id: "latest",
      name: "Latest",
      tab: "latest",
      tone: "inverse",
      entry: { label: "Latest", title: `${spell(g.length)} that moved` },
      render: (folio) => (
        <div className="gl-page">
          <Head slug="Latest" folio={folio} note={`${spell(g.length)} that moved`} />
          <Plates ctx={ctx} items={g} keyOf={(item) => `g-grid-${item.id}`} className="mt-3" />
        </div>
      ),
    });
  }

  // Trailers, up to fourteen: the first wide video has a page to itself, with its
  // spec table; then the Shorts, standing two to a page; then the other wide
  // ones, never one left alone: six to a sheet, four as a list, three with one
  // leading, two one over the other.
  const wides = issue.trailers.filter((i) => i.video?.kind !== "short");
  const shorts = issue.trailers.filter((i) => i.video?.kind === "short");
  const reels: Item[][] = [...(wides.length ? [[wides[0]]] : []), ...chunk(shorts, 2)];
  for (let at = 1, sizes = sheetsOf(wides.length - 1); sizes.length; at += sizes.shift()!) reels.push(wides.slice(at, at + sizes[0]));
  reels.forEach((group, pi) => {
    const first = group[0];
    const tall = first.video?.kind === "short";
    const k = (item: Item) => `g-trailer-${item.id}`;
    const note = reels.length > 1 ? `${pi + 1} of ${reels.length}` : undefined;
    const facts = (item: Item): [string, string][] => [
      ["Type", item.video?.kind === "short" ? "Short" : "Video"],
      ["Game", gameIn(item.title) || (byId[item.franchise]?.name ?? code(item))],
      ["Filed", item.date ? dot(item.date) : `W${issueNo}`],
      ["By", item.video?.by ?? item.source],
    ];
    // A video's line of small print: the channel it is on, and the day where there is room.
    const by = (item: Item, wide = true) => [item.video?.by ?? code(item), wide && item.date ? dot(item.date) : ""].filter(Boolean).join(" · ");
    latest.push({
      id: pi === 0 ? "trailers" : `trailers-${pi + 1}`,
      name: "Trailers",
      tab: "latest",
      tone: pi % 2 ? "alt" : "base",
      entry: pi === 0 ? { label: "Trailers", title: `${spell(issue.trailers.length)} to watch` } : undefined,
      render: (folio) =>
        group.length === 1 && !tall ? (
          // One wide video: its still across the page (no taller than 3:2: its edges carry the game's name),
          // its title and standfirst under it, its spec table at the foot.
          <div className="gl-bleed pb-[92px]">
            <div className="gl-inset gl-top shrink-0">
              <Head slug="Trailers" folio={folio} note={note} />
            </div>
            <div className="gl-slot gl-still-lead mt-3 min-h-[150px] flex-1">
              <Pic ctx={ctx} item={first} k={k(first)} still play />
              <Play ctx={ctx} k={k(first)} />
            </div>
            <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="gl-inset mt-4 block shrink-0 text-left">
              <span className={`gl-serif block ${step(first.title, [[56, "gl-t6"]], "gl-t5")}`}>
                <Words title={first.title} />
              </span>
              <span className="gl-stand mt-2 line-clamp-3 text-ink-soft">{first.dek}</span>
            </button>
            <dl className="gl-spec gl-spec-2 gl-inset mt-auto shrink-0 pt-4">
              {facts(first).map(([key, v]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : group.length === 1 ? (
          // One Short: it stands on four columns at its own shape, its small print and its spec table down the
          // other two, its title under it across the page.
          <div className="gl-page">
            <Head slug="Trailers" folio={folio} note={note} />
            <div className="gl-grid gl-short-one mt-3">
              <div className="gl-slot col-span-4 min-h-0">
                <Pic ctx={ctx} item={first} k={k(first)} still play />
                <Play ctx={ctx} k={k(first)} />
              </div>
              <div className="col-span-2 flex min-h-0 flex-col">
                <Fill className="gl-cap text-ink-soft">{first.dek}</Fill>
                <dl className="gl-spec gl-spec-stack mt-3 shrink-0">
                  {facts(first).map(([key, v]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            <button type="button" onClick={() => ctx.open(first, k(first), { play: true })} className="mt-3 block min-h-[44px] shrink-0 text-left">
              <span className={`gl-serif line-clamp-4 ${step(first.title, [[64, "gl-t5"]], "gl-t4")}`}>
                <Words title={first.title} />
              </span>
            </button>
          </div>
        ) : tall ? (
          // Two Shorts, standing side by side.
          <div className="gl-page">
            <Head slug="Trailers" folio={folio} note={note} />
            <h2 className="gl-serif gl-t6 mt-3 shrink-0">
              Two <em className="gl-it">shorts</em>
            </h2>
            <div className="mt-4 grid min-h-0 flex-1 grid-cols-2 gap-x-2">
              {group.map((item) => (
                <div key={item.id} className="flex min-h-0 min-w-0 flex-col">
                  <div className="gl-slot gl-short min-h-0 flex-1">
                    <Pic ctx={ctx} item={item} k={k(item)} still play />
                    <Play ctx={ctx} k={k(item)} />
                  </div>
                  <button type="button" onClick={() => ctx.open(item, k(item), { play: true })} className="flex h-[124px] shrink-0 flex-col items-start overflow-hidden pt-2 text-left">
                    <span className="gl-util max-w-full shrink-0 truncate text-ink-soft">{by(item, false)}</span>
                    <span className="gl-cap mt-1 line-clamp-3 shrink-0 font-medium">{item.title}</span>
                    <Fill className="gl-cap mt-1 text-ink-soft">{item.dek}</Fill>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : group.length === 4 ? (
          // Four wide videos: a list, each still at its own shape with its channel and its title beside it.
          <div className="gl-page">
            <Head slug="Trailers" folio={folio} note={note} />
            <ul className="flex min-h-0 flex-1 flex-col">
              {group.map((item) => (
                <li key={item.id} className="gl-grid min-h-0 flex-1 content-center border-t border-rule-soft first:border-t-0">
                  <div className="gl-slot col-span-3 self-start">
                    <Pic ctx={ctx} item={item} k={k(item)} still play ratio="16 / 9" />
                    <Play ctx={ctx} k={k(item)} small />
                  </div>
                  <button type="button" onClick={() => ctx.open(item, k(item), { play: true })} className="col-span-3 flex min-h-[44px] flex-col items-start self-start text-left">
                    <span className="gl-util max-w-full truncate text-ink-soft">{by(item, false)}</span>
                    <span className={`mt-1 ${item.title.length > 80 ? "gl-cap line-clamp-5 font-medium" : "gl-serif gl-t3 line-clamp-4"}`}>{item.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          // Two wide videos, one over the other; three, one leading; six, a sheet. Each still has its play mark
          // and its caption under it.
          <div className="gl-page">
            <Head slug="Trailers" folio={folio} note={note} />
            <Plates ctx={ctx} items={group} keyOf={k} play stack={group.length === 2} lineOf={by} className="mt-3" />
          </div>
        ),
    });
  });

  // For you: what the reader's taste picked. Three to the first page, on the
  // light ground under its headline, picture and words swapping sides down
  // the page; then four to a page, a dark sheet of plates and a light page of
  // rows taking turns.
  const picks = [issue.forYou.slice(0, 3), ...chunk(issue.forYou.slice(3), 4)].filter((g) => g.length);
  picks.forEach((group, pi) => {
    const sheet = pi % 2 === 1;
    latest.push({
      id: pi === 0 ? "for-you" : `for-you-${pi + 1}`,
      name: "For you",
      tab: "latest",
      tone: sheet ? "alt" : "inverse",
      entry: pi === 0 ? { label: "For you", title: `${spell(issue.forYou.length)} picks` } : undefined,
      render: (folio) => (
        <div className="gl-page">
          <Head slug="For you" folio={folio} note={picks.length > 1 ? `${pi + 1} of ${picks.length}` : undefined} />
          {pi === 0 ? (
            <h2 className="gl-serif gl-t6 mt-3 shrink-0">
              Picked <em className="gl-it">for you</em>
            </h2>
          ) : null}
          {sheet || group.length === 1 ? (
            <Plates ctx={ctx} items={group} keyOf={(item) => `g-you-${item.id}`} className="mt-3" />
          ) : (
            <ol className="mt-3 flex min-h-0 flex-1 flex-col">
              {group.map((item, i) => (
                <PickRow key={item.id} ctx={ctx} item={item} k={`g-you-${item.id}`} flip={i % 2 === 1} />
              ))}
            </ol>
          )}
        </div>
      ),
    });
  });

  // The gallery: two pictures across the page, one over the other, each with its line under it.
  if (issue.duo.length === 2) {
    latest.push({
      id: "duo",
      name: "Two to see",
      tab: "latest",
      entry: { label: "Gallery", title: `${spell(issue.duo.length + issue.mosaic.length)} more pictures` },
      render: (folio) => (
        <div className="gl-bleed pb-[92px]">
          <div className="gl-inset gl-top shrink-0">
            <Head slug="Gallery" folio={folio} note="Two to see" />
          </div>
          {issue.duo.map((item) => {
            const k = `g-duo-${item.id}`;
            return (
              <div key={item.id} className="mt-3 flex min-h-0 flex-1 flex-col">
                <div className="gl-slot min-h-0 flex-1">
                  <Pic ctx={ctx} item={item} k={k} />
                </div>
                <button type="button" onClick={() => ctx.open(item, k)} className="gl-inset block shrink-0 pt-[10px] text-left">
                  <span className="gl-serif gl-t4 line-clamp-2">{item.title}</span>
                  <span className="gl-credit mt-[5px] block truncate text-ink-soft">{creditOf(item)}</span>
                </button>
              </div>
            );
          })}
        </div>
      ),
    });
  }

  // The gallery's other page: one tall picture and two beside it, numbered, and the captions the numbers are for.
  if (issue.mosaic.length === 3) {
    const m = issue.mosaic;
    const k = (item: Item) => `g-mosaic-${item.id}`;
    latest.push({
      id: "mosaic",
      name: "Gallery",
      tab: "latest",
      tone: "alt",
      entry: issue.duo.length === 2 ? undefined : { label: "Gallery", title: `${spell(m.length)} more pictures` },
      render: (folio) => (
        <div className="gl-page">
          <Head slug="Gallery" folio={folio} note="Three, numbered" />
          <div className="mt-3 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2">
            {m.map((item, i) => (
              <div key={item.id} className={`gl-slot min-h-0 ${i === 0 ? "row-span-2" : ""}`}>
                <Pic ctx={ctx} item={item} k={k(item)} />
                <span aria-hidden className="gl-fig" style={{ opacity: ctx.away(k(item)) ? 0 : 1 }}>
                  {i + 1}
                </span>
              </div>
            ))}
          </div>
          <ol className="mt-3 shrink-0 border-b border-rule-soft">
            {m.map((item, i) => (
              <li key={item.id} className="border-t border-rule-soft">
                <button type="button" onClick={() => ctx.open(item, k(item))} className="grid min-h-[50px] w-full grid-cols-[26px_minmax(0,1fr)] items-center gap-x-2 py-[7px] text-left">
                  <span className="gl-no gl-t4">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="gl-cap gl-bal line-clamp-2 font-medium">{item.title}</span>
                    <span className="gl-util mt-[2px] block text-ink-soft">{lineOf(ctx, item)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      ),
    });
  }

  // Briefs, on the light ground: what has no picture, as reading columns.
  if (issue.briefs.length) {
    const b = issue.briefs;
    const few = b.length <= 2;
    latest.push({
      id: "briefs",
      name: "Briefs",
      tab: "latest",
      tone: "inverse",
      entry: { label: "Briefs", title: `${spell(b.length)} without a picture` },
      render: (folio) => (
        <div className="gl-page">
          <Head slug="Briefs" folio={folio} note={`${spell(b.length)} without a picture`} />
          <h2 className="gl-serif gl-t6 mt-3 shrink-0">
            In <em className="gl-it">brief</em>
          </h2>
          <div className={few ? "mt-4 flex min-h-0 flex-1 flex-col gap-4" : "gl-cols mt-4 gap-y-4"} style={few ? undefined : { gridTemplateRows: `repeat(${Math.ceil(b.length / 2)}, minmax(0, 1fr))` }}>
            {b.map((item, i) => (
              <div key={item.id} className={`min-h-0 border-t border-rule pt-[10px] ${few ? "flex-1" : `gl-col ${b.length % 2 && i === b.length - 1 ? "col-span-2" : ""}`}`}>
                {/* Tap opens it; a long press pops the like fan where the finger is. */}
                <PressLike item={item} onOpen={() => ctx.open(item)} className="flex h-full w-full flex-col items-start text-left">
                  {(verdict) => (
                    <>
                      <span className="gl-util text-ink-soft">
                        {[code(item), KIND[item.kind], item.date ? dot(item.date) : ""].filter(Boolean).join(" · ")}
                        {verdict === "like" ? " · More" : verdict === "dislike" ? " · Less" : ""}
                      </span>
                      <span className={`gl-serif mt-2 shrink-0 ${few ? "gl-t5" : "gl-t4"}`}>{item.title}</span>
                      <Fill className={`mt-2 text-ink-soft ${few ? "gl-read" : "gl-cap gl-brief"}`}>{few ? item.body.join(" ") || item.dek : (item.body[0] ?? item.dek)}</Fill>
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

  // The next date to watch. With no dated entry ahead, the soonest season on the posters leads.
  const next = issue.next;
  const soon = ctx.posters.find((n) => n.at && daysFrom(n.at.slice(0, 10)) > 0);
  const lead: Lead | null = next
    ? { days: Math.max(0, daysFrom(next.when!)), title: next.title, kicker: lineOf(ctx, next), date: dot(next.when), est: false, item: next }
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

  // Dates: what is still ahead comes first, soonest on top; what is already live follows.
  const rest = issue.coming.filter((i) => i.id !== next?.id);
  const coming = [...rest.filter((i) => daysFrom(i.when!) > 0), ...rest.filter((i) => daysFrom(i.when!) <= 0)];
  // A date shows its picture only when no page has shown it: the issue never
  // shows a picture twice (lib/updatr/issue.ts).
  const placed = [issue.cover, issue.feature, ...(issue.dossier?.items ?? []), ...issue.pair, issue.spotlight, ...issue.grid, ...issue.duo, ...issue.mosaic, ...issue.forYou].filter(Boolean) as Item[];
  const shown = new Set<string>([...placed.map((i) => i.image), ...issue.trailers.flatMap((i) => [stillOf(i), i.image]), ...ctx.posters.map((n) => n.image)].filter(Boolean) as string[]);
  // A lead with its picture beside its title takes a line more: one row fewer under it.
  const leadPictured = !!next?.image && !next.mock && !shown.has(next.image);
  const room = lead ? (leadPictured ? 3 : 4) : 6;
  const firstRows = coming.slice(0, coming.length === room + 1 ? room + 1 : room);
  const calendar = chunk(coming.slice(firstRows.length), 7).slice(0, 2);
  const own = new Set<string>();
  for (const item of [...(next ? [next] : []), ...firstRows, ...calendar.flat()]) {
    if (!item.image || item.mock || shown.has(item.image)) continue;
    shown.add(item.image);
    own.add(item.id);
  }
  const art = (item: Item) => own.has(item.id);

  // The countdown: the days to the next date in the issue's one loud numeral,
  // what it is under it, then the dates that follow as rows.
  if (lead || coming.length) {
    const leadKey = lead?.item ? `g-next-${lead.item.id}` : "";
    const leadArt = !!lead?.item && art(lead.item);
    const words = lead ? (
      <>
        <span className="gl-util block text-ink-soft">{lead.kicker}</span>
        <span className={`gl-serif mt-[6px] block ${step(lead.title, [[48, "gl-t5"]], "gl-t4")}`}>
          <Words title={lead.title} />
        </span>
      </>
    ) : null;
    dates.push({
      id: "countdown",
      name: "Dates",
      tab: "dates",
      entry: { label: "Dates", title: lead ? `Next in ${lead.days} ${lead.days === 1 ? "day" : "days"}` : `${spell(coming.length)} dates ahead` },
      render: (folio) => (
        <div className="gl-page">
          <Head slug="Dates" folio={folio} note={`${pad(issue.coming.length)} on file`} />
          {lead ? (
            <div className="mt-6 shrink-0">
              <div className="flex items-end gap-3">
                <span className={`gl-numeral ${lead.days > 99 || firstRows.length > 4 ? "gl-numeral-long" : ""}`}>{pad(lead.days)}</span>
                <span className="shrink-0 pb-[2px]">
                  <span className="gl-serif gl-t5 gl-it block">{lead.days === 1 ? "day" : "days"}</span>
                  <span className="gl-util mt-1 block text-ink-soft">
                    {lead.est ? "Est. " : ""}
                    {lead.date}
                  </span>
                </span>
              </div>
              {lead.item ? (
                // The numeral keeps its row; the picture sits beside what the date is.
                <div className="mt-4 flex items-start gap-3">
                  <button type="button" onClick={() => ctx.open(lead.item!, leadArt ? leadKey : undefined)} className="block min-w-0 flex-1 text-left">
                    {words}
                  </button>
                  {leadArt ? (
                    <span className="gl-slot block h-[88px] w-[88px] shrink-0">
                      <Pic ctx={ctx} item={lead.item} k={leadKey} />
                    </span>
                  ) : null}
                </div>
              ) : (
                <a href={lead.href} target="_blank" rel="noreferrer" className="mt-4 block">
                  {words}
                </a>
              )}
            </div>
          ) : null}
          {firstRows.length ? (
            <>
              <p className="gl-slug mt-5 shrink-0">{lead ? "Then" : "Ahead"}</p>
              <ol className="mt-2 flex min-h-0 flex-1 flex-col">
                {firstRows.map((item) => (
                  <DateRow key={item.id} ctx={ctx} item={item} art={art(item)} roomy={!lead && firstRows.length <= 4} />
                ))}
              </ol>
            </>
          ) : null}
        </div>
      ),
    });
    calendar.forEach((group, pi) => {
      dates.push({
        id: pi === 0 ? "calendar" : `calendar-${pi + 1}`,
        name: "Calendar",
        tab: "dates",
        tone: pi % 2 ? "alt" : "inverse",
        render: (folio) => (
          <div className="gl-page">
            <Head slug="Calendar" folio={folio} note={calendar.length > 1 ? `${pi + 1} of ${calendar.length}` : `${pad(coming.length)} dates`} />
            {pi === 0 ? (
              <h2 className="gl-serif gl-t6 mt-3 shrink-0">
                The <em className="gl-it">calendar</em>
              </h2>
            ) : null}
            <ol className="mt-3 flex min-h-0 flex-1 flex-col">
              {group.map((item) => (
                <DateRow key={item.id} ctx={ctx} item={item} art={art(item)} roomy={group.length <= 4} />
              ))}
            </ol>
          </div>
        ),
      });
    });
  }

  // The bar's Latest and Dates tabs land on the first page of each run.
  if (latest.length && !latest.some((p) => p.id === "latest")) latest[0].id = "latest";
  return [...front, ...latest, ...dates];
}
