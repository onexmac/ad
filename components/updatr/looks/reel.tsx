"use client";

import { Fragment, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type NextUp } from "@/data/updatr/types";
import { MONTHS, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { stillOf } from "@/lib/updatr/issue";
import { Arrow } from "../Arrow";
import { PlayGlyph } from "../Detail";
import { usePageProgress } from "../Pages";
import { PressLike } from "../PressLike";
import { PaperStill, Papers, Pic, usePosterWhen, whenLabel, type Ctx, type Spec } from "./kit";

/*
 * Cut C · reel: the issue as a newsreel (its faces, its one scale and its
 * pieces are in app/(updatr)/kit/updatr/looks/reel.css).
 *
 * One story, one frame. A lead (the cover, the feature, the spotlight, a
 * Short) is a frame the height of the page, its words in a lower third as a
 * subtitle is set. Lesser stories share a page as two or three stacked
 * frames. What has no picture is an intertitle, type alone on the ground: a
 * brief, and each section's opening, which stands over the section's first
 * frames. The contents is the running order; the next date is the leader, one
 * numeral in a dial, and what follows it are the cards of what is coming.
 *
 * Every frame carries a slate (its section and its place in it) and a counter
 * (its place in the reel, as issue:frame). A frame's words lie on its picture
 * and let a tap through, so a tap anywhere on a frame opens its story and the
 * picture flies; the words leave with it.
 *
 * The accent is spent once a page at most: the title card's dot, the leader's
 * numeral, the play key of a video that has its page to itself.
 */

/* ---------- frames ---------- */

/** A story as it stands in the reel. */
type Shot = {
  item: Item;
  /** Its picture's key: unique to this place. */
  k: string;
  /** Its place in the reel: "49:07". */
  no: string;
  /** Its section, and its place in it when it shares one: "Latest 2/6". */
  slate: string;
  /** A video: shown by its still, opened playing. */
  play?: boolean;
};

/**
 * What an entry is and when, as one line of small print; an entry with no
 * date says only what it is. A video (`by`) says whose channel it is on.
 */
const lineOf = (ctx: Ctx, item: Item, by?: string) => {
  const what = `${ctx.byId[item.franchise]?.code ?? ""} — ${by ?? kindLabel[item.kind]}`;
  return item.date || (item.when && item.status !== "out") ? `${what} · ${whenLabel(item)}` : what;
};

/** The steps a title is set in, the largest first, and the characters three lines of each hold across the page's measure. */
const STEPS = [
  ["rl-t5", 66],
  ["rl-t4", 88],
  ["rl-t3", 110],
  ["rl-t2", 140],
] as const;

/** A title's length as it sets: capitals run wide, so a title mostly in them counts for more. */
const span = (title: string) => {
  const caps = title.replace(/[^A-Z]/g, "").length / (title.length || 1);
  return title.length * (1 + 0.45 * Math.max(0, caps - 0.15));
};

/**
 * A title's step and width for its place, so it keeps to three lines: the
 * place's own step (`from`), drawn a little narrower when it runs long, then
 * a step down, as far as the smallest (an upload's own title can run to a
 * hundred characters). `room` is the share of the measure it has (a video's
 * key takes some).
 */
function fit(title: string, from: 0 | 1 | 2, room = 1) {
  const n = span(title) / room;
  for (let i = from; i < STEPS.length; i++) {
    const [step, holds] = STEPS[i];
    if (n <= holds) return step;
    if (n <= holds * 1.12) return `${step} rl-tight`;
  }
  return "rl-t2 rl-tight";
}

/** The share of the measure a title keeps beside a video's key. */
const KEYED = 0.83;

/**
 * A lead's picture settles as its page lands: a touch large while the page
 * comes up, its own size once it is there, so its flight to the article and
 * back starts and ends where it sits. The cut's one motion.
 */
function Push({ children }: { children: ReactNode }) {
  const progress = usePageProgress();
  const rest = useMotionValue(1);
  const still = useReducedMotion();
  const scale = useTransform(progress ?? rest, [0, 1], [still ? 1 : 1.07, 1]);
  return (
    <motion.div className="absolute inset-0" style={{ scale }}>
      {children}
    </motion.div>
  );
}

/** What lies on a frame's picture: the slate, the counter, and the lower third with a video's key. */
function Marks({ ctx, shot, from, hot = false }: { ctx: Ctx; shot: Shot; from: 0 | 1 | 2; hot?: boolean }) {
  const { item, k } = shot;
  return (
    <div aria-hidden className="rl-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
      <span className="rl-chip rl-slate rl-tl">{shot.slate}</span>
      <span className="rl-chip rl-code rl-tr">{shot.no}</span>
      <div className="rl-third">
        <div className="rl-words">
          <p className="rl-code truncate text-on-scrim/75">{lineOf(ctx, item, shot.play ? item.video?.by : undefined)}</p>
          <p className={`rl-title ${fit(item.title, from, shot.play ? KEYED : 1)} line-clamp-3`}>{item.title}</p>
        </div>
        {shot.play ? (
          <span className={`rl-key ${hot ? "tone-accent" : "tone-inverse"}`}>
            <PlayGlyph size={16} />
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** A lead: a frame the height of the page. Its picture runs under the bar; its words stop above it. */
function Lead({ ctx, shot }: { ctx: Ctx; shot: Shot }) {
  return (
    <div className="rl-frame rl-first rl-lead">
      <Push>
        <Pic ctx={ctx} item={shot.item} k={shot.k} still={shot.play} play={shot.play} />
      </Push>
      <Marks ctx={ctx} shot={shot} from={0} hot />
    </div>
  );
}

/** Frames that share a page, stacked; `weights` gives each its share of the height. */
function Stack({ ctx, shots, weights, opening }: { ctx: Ctx; shots: Shot[]; weights?: number[]; opening?: ReactNode }) {
  // A title's step goes by its frame's share of the page: alone, a half, a third.
  const from = shots.length >= 3 ? 2 : shots.length === 2 ? 1 : 0;
  // A play key takes the accent only when it is the page's one.
  const hot = shots.filter((s) => s.play).length === 1;
  return (
    <div className="rl-stack">
      {opening}
      {shots.map((shot, i) => (
        <div key={shot.k} className={`rl-frame ${i === 0 && !opening ? "rl-first" : ""}`} style={{ flex: `${weights?.[i] ?? 1} 1 0%` }}>
          <Pic ctx={ctx} item={shot.item} k={shot.k} still={shot.play} play={shot.play} />
          <Marks ctx={ctx} shot={shot} from={from} hot={hot} />
        </div>
      ))}
    </div>
  );
}

/** A section's opening: an intertitle over its first frames. */
function Opening({ title, note }: { title: string; note: string }) {
  return (
    <header className="rl-inter rl-opening">
      <h2 className="rl-title rl-t6">{title}</h2>
      <p className="rl-code text-ink-soft">{note}</p>
    </header>
  );
}

/* ---------- how frames share pages ---------- */

/** r frames in threes and twos, a three first; one alone only when it is all there is. */
const cut = (r: number): number[] => {
  if (r <= 0) return [];
  if (r === 1) return [1];
  let twos = r % 3 === 0 ? 0 : r % 3 === 2 ? 1 : 2;
  let threes = (r - twos * 2) / 3;
  const out: number[] = [];
  while (threes || twos) {
    if (threes) {
      out.push(3);
      threes--;
    }
    if (twos) {
      out.push(2);
      twos--;
    }
  }
  return out;
};

/**
 * A section of n frames, a page at a time. One or two stand under its
 * opening, whichever leaves the pages after it fewer and less alike; `prefer`
 * settles a tie.
 */
function plan(n: number, prefer: 1 | 2 = 1): number[] {
  if (n <= 2) return n ? [n] : [];
  const cost = (first: number) => {
    const rest = cut(n - first);
    return rest.length + rest.filter((v, i) => i > 0 && v === rest[i - 1]).length + (rest.includes(1) ? 2 : 0);
  };
  const other = prefer === 1 ? 2 : 1;
  const first = cost(other) < cost(prefer) ? other : prefer;
  return [first, ...cut(n - first)];
}

const deal = <T,>(list: T[], sizes: number[]): T[][] => {
  let at = 0;
  return sizes.map((n) => list.slice(at, (at += n)));
};

/** Two frames on a page: their shares of it, in turn, so two such pages never look alike. */
const SPLITS = [
  [1, 1],
  [3, 2],
  [2, 3],
];

/* ---------- the title card ---------- */

const BAND = 48;
const GAP = 2;

/** A followed game's next season: its picture, and a strap that is the same folded and unfolded. */
function PosterPaper({ n, i, of, franchise, open }: { n: NextUp; i: number; of: number; franchise?: Franchise; open: boolean }) {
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
      <PaperStill className="rl-still">
        {n.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="paper-art" />
        ) : null}
        <span className="rl-chip rl-slate rl-tl">
          Next up {i + 1}/{of}
        </span>
        <span className="rl-chip rl-code rl-tr">
          <Arrow dir="out" />
        </span>
      </PaperStill>
      <span className="rl-strap" style={{ height: BAND }}>
        <span className="min-w-0 flex-1">
          <span className="rl-code block truncate text-on-scrim/75">
            {franchise?.code ?? game} — {state}
            {n.name ? ` · ${n.name}` : ""}
          </span>
          <span className="rl-title rl-t3 block truncate">{n.label}</span>
        </span>
        <span className="rl-slate shrink-0">{when.big}</span>
      </span>
    </a>
  );
}

/* ---------- the running order ---------- */

function RunningOrder({ ctx, firsts, frames }: { ctx: Ctx; firsts: Record<string, string>; frames: number }) {
  const toc = ctx.toc();
  return (
    <div className="flex h-full flex-col px-5 pb-[var(--rl-bar)] pt-[calc(28px+var(--sat))]">
      <div className="flex items-center justify-between">
        <h2 className="rl-slate">Running order</h2>
        <span className="rl-code text-ink-soft">Issue {ctx.issueNo}</span>
      </div>
      <p className="rl-code mt-2 text-ink-soft">
        {pad(ctx.own)} entries · {pad(ctx.suggested)} suggested · {pad(ctx.worlds)} worlds · {pad(frames)} frames
      </p>
      <ol className="mt-3 flex min-h-0 flex-1 flex-col border-t border-rule-soft">
        {toc.map((c) => (
          <li key={c.anchor} className="flex min-h-0 flex-1 border-b border-rule-soft">
            <a
              href={`#${c.anchor}`}
              onClick={(e) => {
                e.preventDefault();
                haptic.select();
                ctx.go(c.anchor);
              }}
              className="rl-row"
            >
              <span className="flex min-w-0 flex-col gap-[3px]">
                <span className="rl-slate truncate">{c.label}</span>
                <span className="rl-code text-ink-soft">{firsts[c.anchor] ?? `P.${c.folio}`}</span>
              </span>
              <span className="rl-title rl-t2 line-clamp-2">{c.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- briefs ---------- */

type Brief = { item: Item; no: string };

/** Stories with no picture: intertitles, one under the other. A tap opens one; a long press pops the like fan. */
function Briefs({ ctx, briefs, of }: { ctx: Ctx; briefs: Brief[]; of: number }) {
  const few = briefs.length <= 2;
  return (
    <div className="flex h-full flex-col pb-[var(--rl-bar)] pt-[calc(28px+var(--sat))]">
      <div className="flex items-center justify-between px-5 pb-3">
        <h2 className="rl-slate">Briefs</h2>
        <span className="rl-code text-ink-soft">{spell(of)} without a picture</span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {briefs.map(({ item, no }) => (
          <PressLike key={item.id} item={item} onOpen={() => ctx.open(item)} className="rl-inter rl-brief">
            {(verdict) => (
              <>
                <span className="rl-code text-ink-soft">
                  {no} · {lineOf(ctx, item)}
                  {verdict === "like" ? " · More" : verdict === "dislike" ? " · Less" : ""}
                </span>
                <span className={`rl-title ${fit(item.title, few ? 0 : 1)} line-clamp-3`}>{item.title}</span>
                <span className={`rl-dek text-ink-soft ${few ? "line-clamp-3" : "line-clamp-2"}`}>{item.dek}</span>
              </>
            )}
          </PressLike>
        ))}
      </div>
    </div>
  );
}

/* ---------- the leader, and what is coming ---------- */

type Next = { days: number; title: string; kicker: string; date: string; est: boolean; item?: Item; href?: string };

/** The leader's dial: two rings and the days to go in numerals. Its crosshair is the frame's (rl-leader). */
function Dial({ days }: { days: number }) {
  const n = String(days);
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid meet" aria-hidden focusable="false" className="rl-dial">
      <circle cx="100" cy="100" r="99" />
      <circle cx="100" cy="100" r="84" />
      <text x="100" y="103" textAnchor="middle" dominantBaseline="central" fontSize={n.length > 2 ? 62 : 104} className="rl-dial-n">
        {n}
      </text>
      <rect x="78" y="151" width="44" height="13" className="rl-dial-hub" />
      <text x="101" y="161" textAnchor="middle" fontSize="8" className="rl-dial-unit">
        {days === 1 ? "Day" : "Days"}
      </text>
    </svg>
  );
}

/** The next date: the leader counts down to it, and its story stands under the leader. */
function Leader({ ctx, next, shot, art, onFile }: { ctx: Ctx; next: Next; shot?: Shot; art: boolean; onFile: number }) {
  const words = (
    <>
      <span className="rl-code block text-ink-soft">
        {shot ? `${shot.no} · ` : ""}
        {next.kicker} · {next.date}
        {next.est ? " · est." : ""}
      </span>
      <span className={`rl-title mt-1 block ${fit(next.title, 0)} line-clamp-3`}>{next.title}</span>
    </>
  );
  return (
    <div className="flex h-full flex-col pb-[var(--rl-bar)] pt-[calc(28px+var(--sat))]">
      <div className="flex items-center justify-between px-5 pb-3">
        <h2 className="rl-slate">Next date</h2>
        <span className="rl-code text-ink-soft">{pad(onFile)} on file</span>
      </div>
      <div className="rl-leader" role="img" aria-label={`${next.days} ${next.days === 1 ? "day" : "days"} to go`}>
        <Dial days={next.days} />
      </div>
      {shot && art ? (
        <div className="rl-frame h-[36%] shrink-0">
          <Pic ctx={ctx} item={shot.item} k={shot.k} />
          <Marks ctx={ctx} shot={shot} from={1} />
        </div>
      ) : shot ? (
        <button type="button" onClick={() => ctx.open(shot.item)} className="block min-h-[44px] shrink-0 px-5 pb-1 pt-4 text-left">
          {words}
        </button>
      ) : (
        <a href={next.href} target="_blank" rel="noreferrer" className="block min-h-[44px] shrink-0 px-5 pb-1 pt-4">
          {words}
          <span className="rl-code mt-2 flex items-center gap-1 text-ink-soft">
            Source <Arrow dir="out" />
          </span>
        </a>
      )}
    </div>
  );
}

type Card = Shot & { art: boolean };

/** The share of the measure a card's words keep beside its day. */
const DATED = 0.8;

/** How much of a page a card takes: one with a picture of its own stands taller. */
const share = (c: Card) => (c.art ? 2.2 : 1);
const ROOM = 6;

/** Cards a page at a time: no more than a page has room for, and shared evenly between the pages they need. */
const pagesOfCards = (cards: Card[]): Card[][] => {
  const total = cards.reduce((n, c) => n + share(c), 0);
  const pages = Math.max(1, Math.ceil(total / ROOM));
  const even = total / pages;
  const out: Card[][] = [];
  let page: Card[] = [];
  let used = 0;
  for (const c of cards) {
    const s = share(c);
    if (page.length && (used + s > ROOM || (out.length < pages - 1 && used + s / 2 > even))) {
      out.push(page);
      page = [];
      used = 0;
    }
    page.push(c);
    used += s;
  }
  if (page.length) out.push(page);
  return out;
};

/** What is coming: a card a date, the day in numerals over its month, then what it is for. */
function ComingSoon({ ctx, cards }: { ctx: Ctx; cards: Card[] }) {
  const live = cards.every((c) => daysFrom(c.item.when!) <= 0);
  return (
    <div className="flex h-full flex-col pb-[var(--rl-bar)] pt-[calc(28px+var(--sat))]">
      <div className="flex items-center justify-between px-5 pb-3">
        <h2 className="rl-slate">{live ? "Now showing" : "Coming soon"}</h2>
        <span className="rl-code text-ink-soft">
          {cards[0].no}
          {cards.length > 1 ? ` – ${cards[cards.length - 1].no}` : ""}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {cards.map((c, i) => {
          const { item, k } = c;
          const [, m, d] = item.when!.split("-");
          const day = (
            <span className="rl-day">
              <span className="rl-title rl-t6">{d}</span>
              <span className="rl-slate">{MONTHS[Number(m) - 1]}</span>
            </span>
          );
          const words = (tone: string) => (
            <span className="min-w-0 flex-1">
              <span className={`rl-code block truncate ${tone}`}>{lineOf(ctx, item)}</span>
              <span className={`rl-title mt-[3px] block ${fit(item.title, 2, DATED)} line-clamp-3`}>{item.title}</span>
            </span>
          );
          // Cards share the page's height, each up to a height of its own.
          const room = { flex: `${share(c)} 1 0%`, maxHeight: share(c) * 136 };
          // Where the dates ahead end and what is already live begins.
          const turn = i > 0 && daysFrom(item.when!) <= 0 && daysFrom(cards[i - 1].item.when!) > 0;
          return (
            <Fragment key={item.id}>
              {turn ? <h3 className="rl-slate rl-turn">Now showing</h3> : null}
              {c.art ? (
                <div className="rl-frame" style={room}>
                  <Pic ctx={ctx} item={item} k={k} />
                  <div aria-hidden className="rl-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
                    <div className="rl-third">
                      {day}
                      {words("text-on-scrim/75")}
                    </div>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => ctx.open(item)} className="rl-coming rl-card" style={room}>
                  {day}
                  {words("text-ink-soft")}
                </button>
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- the pages ---------- */

export function reelPages(ctx: Ctx): Spec[] {
  const { issue, byId, issueNo } = ctx;
  const front: Spec[] = [];
  const latest: Spec[] = [];
  const dates: Spec[] = [];
  const code = (item: Item) => byId[item.franchise]?.code ?? "";

  // Every story is a frame, numbered as it comes in the reel; a page that
  // has a line in the running order is listed by its first frame.
  let frames = 0;
  const count = () => `${issueNo}:${pad(++frames)}`;
  const firsts: Record<string, string> = {};
  const shoot = (section: string, items: Item[], key: string, play = false): Shot[] =>
    items.map((item, i) => ({
      item,
      k: `r-${key}-${item.id}`,
      no: count(),
      slate: items.length > 1 ? `${section} ${i + 1}/${items.length}` : section,
      play,
    }));

  let splits = 0;
  /** One page of frames: one alone is a lead, more are stacked. */
  const framesPage = (shots: Shot[]) => {
    if (shots.length === 1) return <Lead ctx={ctx} shot={shots[0]} />;
    return <Stack ctx={ctx} shots={shots} weights={shots.length === 2 ? SPLITS[splits++ % SPLITS.length] : undefined} />;
  };

  /** A section: its opening over its first frames, then its other pages. */
  const section = (
    into: Spec[],
    o: { id: string; name: string; tab: string; title: string; what: string; entry: string; shots: Shot[]; groups: Shot[][] },
  ) => {
    const note = `${o.what} · ${o.shots[0].no}${o.shots.length > 1 ? ` – ${o.shots[o.shots.length - 1].no}` : ""}`;
    firsts[o.id] = o.shots[0].no;
    o.groups.forEach((group, pi) => {
      const page = pi === 0 ? <Stack ctx={ctx} shots={group} opening={<Opening title={o.title} note={note} />} /> : framesPage(group);
      into.push({
        id: pi === 0 ? o.id : `${o.id}-${pi + 1}`,
        name: o.name,
        tab: o.tab,
        className: pi > 0 && group.length === 1 ? "bg-scrim" : undefined,
        entry: pi === 0 ? { label: o.name, title: o.entry } : undefined,
        render: () => page,
      });
    });
  };

  /** A lead: one story, one page. */
  const lead = (into: Spec[], id: string, name: string, tab: string, item: Item) => {
    const [shot] = shoot(name, [item], id);
    firsts[id] = shot.no;
    into.push({
      id,
      name,
      tab,
      className: "bg-scrim",
      entry: { label: name, title: item.title },
      render: () => <Lead ctx={ctx} shot={shot} />,
    });
  };

  // The title card: the wordmark, the issue, and each followed game's next
  // season as a paper, the soonest unfolded. Its upper right is the cuts' switch's.
  front.push({
    id: "top",
    name: "Next up",
    tab: "issue",
    render: () => (
      <div className="flex h-full flex-col pb-[var(--rl-bar)] pt-[calc(28px+var(--sat))]">
        <div className="px-5">
          <p className="rl-code flex items-center gap-2 pr-[120px] text-ink-soft">
            <i className="rl-rec" />
            <span className="truncate">
              Issue {issueNo} · {pad(frames)} frames
            </span>
          </p>
          <h1 className="rl-mast mt-6">Updatr</h1>
        </div>
        {ctx.posters.length ? (
          <>
            <div className="mt-4 flex items-center justify-between px-5 pb-2">
              <h2 className="rl-slate">Next up</h2>
              <span className="rl-code text-ink-soft">{spell(ctx.posters.length)} games</span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <Papers
                label="Next up"
                band={BAND}
                gap={GAP}
                papers={ctx.posters.map((n, i) => ({
                  key: n.franchise,
                  name: `${byId[n.franchise]?.name ?? n.franchise}, ${n.label}`,
                  render: (open) => <PosterPaper n={n} i={i} of={ctx.posters.length} franchise={byId[n.franchise]} open={open} />,
                }))}
              />
            </div>
          </>
        ) : (
          <div className="mt-4 px-5">
            <p className="rl-slate">The week in {spell(frames).toLowerCase()} frames</p>
            <p className="rl-code mt-2 text-ink-soft">
              {pad(ctx.own)} entries · {pad(ctx.worlds)} worlds
            </p>
          </div>
        )}
      </div>
    ),
  });

  if (issue.cover) lead(front, "cover", "Cover", "issue", issue.cover);

  front.push({
    id: "contents",
    name: "Running order",
    tab: "issue",
    tone: "alt",
    render: () => <RunningOrder ctx={ctx} firsts={firsts} frames={frames} />,
  });

  if (issue.feature) lead(front, "feature", "Feature", "issue", issue.feature);

  if (issue.dossier) {
    const d = issue.dossier;
    const shots = shoot("Dossier", d.items, "dossier");
    section(front, {
      id: "dossier",
      name: "Dossier",
      tab: "issue",
      title: d.franchise.name,
      what: `Dossier · ${spell(shots.length)} stories`,
      entry: d.franchise.name,
      shots,
      groups: deal(shots, plan(shots.length)),
    });
  }

  if (issue.spotlight) lead(front, "spotlight", "Spotlight", "issue", issue.spotlight);

  // A skin and a character, a frame each.
  if (issue.pair.length) {
    const shots = shoot("Wardrobe", issue.pair, "pair");
    const page = framesPage(shots);
    front.push({ id: "pair", name: "Wardrobe", tab: "issue", className: shots.length === 1 ? "bg-scrim" : undefined, render: () => page });
  }

  if (issue.grid.length) {
    const shots = shoot("Latest", issue.grid, "grid");
    section(latest, {
      id: "latest",
      name: "Latest",
      tab: "latest",
      title: "Latest",
      what: `${spell(shots.length)} ${shots.length === 1 ? "story" : "stories"}`,
      entry: `${spell(shots.length)} ${shots.length === 1 ? "story" : "stories"} that moved`,
      shots,
      groups: deal(shots, plan(shots.length)),
    });
  }

  // Trailers: a wide still is a frame among others, two under the opening
  // (a still's own shape, near enough); a Short is tall, so it is a lead.
  // After the opening the Shorts and the pages of wide ones come in turn.
  if (issue.trailers.length) {
    const wides = issue.trailers.filter((i) => i.video?.kind !== "short");
    const talls = issue.trailers.filter((i) => i.video?.kind === "short");
    const sizes = plan(wides.length, 2);
    const first = wides.length ? wides.slice(0, sizes[0]) : talls.slice(0, 1);
    const leads = wides.length ? talls : talls.slice(1);
    const stacks = deal(wides.slice(first.length), sizes.slice(1));
    const pages = [first];
    for (let i = 0; i < Math.max(leads.length, stacks.length); i++) {
      if (leads[i]) pages.push([leads[i]]);
      if (stacks[i]) pages.push(stacks[i]);
    }
    const shots = shoot("Trailers", pages.flat(), "trailer", true);
    section(latest, {
      id: "trailers",
      name: "Trailers",
      tab: "latest",
      title: "Trailers",
      what: `${spell(shots.length)} to watch`,
      entry: `${spell(shots.length)} to watch`,
      shots,
      groups: deal(shots, pages.map((p) => p.length)),
    });
  }

  if (issue.forYou.length) {
    const shots = shoot("For you", issue.forYou, "foryou");
    section(latest, {
      id: "for-you",
      name: "For you",
      tab: "latest",
      title: "For you",
      what: `${spell(shots.length)} from your taste`,
      entry: `${spell(shots.length)} from your taste`,
      shots,
      groups: deal(shots, plan(shots.length)),
    });
  }

  // More pictures: two frames, then three.
  if (issue.duo.length || issue.mosaic.length) {
    const shots = shoot("Gallery", [...issue.duo, ...issue.mosaic], "gallery");
    const duo = shots.slice(0, issue.duo.length);
    const mosaic = shots.slice(issue.duo.length);
    for (const [id, group] of [
      ["duo", duo],
      ["mosaic", mosaic],
    ] as const) {
      if (!group.length) continue;
      const page = framesPage(group);
      latest.push({ id, name: "Gallery", tab: "latest", className: group.length === 1 ? "bg-scrim" : undefined, render: () => page });
    }
  }

  // Briefs: what has no picture, three to a page at most.
  if (issue.briefs.length) {
    const briefs: Brief[] = issue.briefs.map((item) => ({ item, no: count() }));
    firsts.briefs = briefs[0].no;
    deal(briefs, briefs.length > 3 ? [2, briefs.length - 2] : [briefs.length]).forEach((group, pi) => {
      latest.push({
        id: pi === 0 ? "briefs" : `briefs-${pi + 1}`,
        name: "Briefs",
        tab: "latest",
        entry: pi === 0 ? { label: "Briefs", title: `${spell(briefs.length)} without a picture` } : undefined,
        render: () => <Briefs ctx={ctx} briefs={group} of={briefs.length} />,
      });
    });
  }

  // Dates. The next one is the leader's; with no dated entry ahead, the
  // soonest season on the posters leads. What is still ahead comes first,
  // soonest on top; what is already live follows.
  const next = issue.next;
  const soon = ctx.posters.find((n) => n.at && daysFrom(n.at.slice(0, 10)) > 0);
  const ahead: Next | null = next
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
  const rest = issue.coming.filter((i) => i.id !== next?.id);
  const coming = [...rest.filter((i) => daysFrom(i.when!) > 0), ...rest.filter((i) => daysFrom(i.when!) <= 0)].slice(0, 12);

  // A date shows its picture only when no page has shown it: the issue never
  // shows a picture twice (lib/updatr/issue.ts).
  const placed = [issue.cover, issue.feature, ...(issue.dossier?.items ?? []), ...issue.pair, issue.spotlight, ...issue.grid, ...issue.duo, ...issue.mosaic, ...issue.forYou].filter(Boolean) as Item[];
  const shown = new Set<string>([...placed.map((i) => i.image), ...issue.trailers.flatMap((i) => [stillOf(i), i.image]), ...ctx.posters.map((n) => n.image)].filter(Boolean) as string[]);
  const own = new Set<string>();
  for (const item of [...(next ? [next] : []), ...coming]) {
    if (!item.image || item.mock || shown.has(item.image)) continue;
    shown.add(item.image);
    own.add(item.id);
  }

  if (ahead || coming.length) {
    const nextShot = next ? shoot("Next date", [next], "next")[0] : undefined;
    const cards: Card[] = shoot("Coming soon", coming, "date").map((s) => ({ ...s, art: own.has(s.item.id) }));
    const pages = pagesOfCards(cards);
    if (nextShot) firsts.countdown = nextShot.no;
    else if (cards.length) firsts.countdown = cards[0].no;
    const entry = { label: "Dates", title: ahead ? `Next in ${ahead.days} ${ahead.days === 1 ? "day" : "days"}` : `${spell(coming.length)} dates ahead` };
    if (ahead) {
      dates.push({
        id: "countdown",
        name: "Dates",
        tab: "dates",
        tone: "inverse",
        entry,
        render: () => <Leader ctx={ctx} next={ahead} shot={nextShot} art={!!nextShot && own.has(nextShot.item.id)} onFile={issue.coming.length} />,
      });
    }
    pages.forEach((group, pi) => {
      // With no leader, the first page of cards is where the bar's Dates tab lands.
      const n = ahead ? pi : pi - 1;
      dates.push({
        id: n < 0 ? "countdown" : n === 0 ? "calendar" : `calendar-${n + 1}`,
        name: "Calendar",
        tab: "dates",
        entry: n < 0 ? entry : undefined,
        render: () => <ComingSoon ctx={ctx} cards={group} />,
      });
    });
  }

  // The bar's Latest tab lands on the first page of its run.
  if (latest.length && !latest.some((p) => p.id === "latest")) {
    firsts.latest = firsts[latest[0].id];
    latest[0].id = "latest";
  }
  return [...front, ...latest, ...dates];
}
