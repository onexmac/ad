"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import type { Item } from "@/data/updatr/types";
import { pad, spell } from "@/lib/updatr/format";
import { PREVIEW } from "@/lib/updatr/lab";
import { useStay } from "@/lib/updatr/telemetry";
import { Arrow } from "../Arrow";
import { useFrame } from "../Frame";
import { Pic, Piece, type Ctx, type Spec } from "./kit";
import { CLAMP, CoverClip, CoverFade, HoldMark, Kick, PaperPlayer, PlayKey, Rail, TrailersPage, hyperionPages, useOpen, useRolls, whatOf, whenOf } from "./hyperion";

/*
 * eva02 · folio: hyperion's pages laid out as a contemporary literary
 * magazine (Marcos, 10 Dec: "contemporary editorial minimalist", after Rust's
 * cover, Emergence Magazine, Apple News+ and Push Pop Press; "make the ui
 * feel breadth and some times compact, but most of the time roomie"). The
 * paint is folio.css; this file is the layout, on hyperion's own pieces, so
 * every motion is theirs: the rail's roll, the flaps, the page building piece
 * by piece, the pictures flying into their posts and lifting on a hold, the
 * players rolling in place.
 *
 * - One thing leads each page, and most pages are mostly paper. Some pages
 *   are one picture or one video; some carry a whole piece, words and all;
 *   a few are compact, a numbered list between rules, so the roomy ones read
 *   as roomy (Marcos: "keep it fresh and breathable most of the time (frank
 *   lloyd principle in reverse)").
 * - All of it runs down: nothing on main scrolls or peeks sideways (Marcos,
 *   10 Dec: "Never horizontal breaks"). What a reference set side by side
 *   (staggered columns, a column peeking in) is set one under the other.
 * - Pictures on main are analog (lib/updatr/lab.ts, PICTURE; the grain is
 *   folio.css); in their posts they are their own again.
 *
 * What this file sets: the cover (Rust's: the name up the left edge, the
 * clip as a plate bleeding off the right, the app's mark as a dot on its
 * corner); Featured as an opener and then its pieces as pages, in a turn of
 * a whole piece, a single plate, and a compact list; and the first trailer of
 * each playlist on a page of its own. Every other page is hyperion's, in the
 * paint.
 */

/* ---------- small parts ---------- */

/** Is this block on screen (by a share of it). */
function useHere(ref: React.RefObject<HTMLElement | null>, amount = 0.5) {
  return useInView(ref, { root: useFrame(), amount });
}

/**
 * A word set upright, reading up the page as a spine does, as thick as its
 * `share` of the page's width and never longer than its box is tall: measured
 * as the masthead is (hyperion.tsx, Mast), again once its face is in.
 */
function Upright({ text, share, className = "" }: { text: string; share: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const w = word.current;
    if (!el || !w) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      w.style.fontSize = "100px";
      const thick = w.offsetWidth;
      const long = w.offsetHeight;
      const wide = el.closest<HTMLElement>(".fo-page")?.clientWidth ?? 0;
      const tall = el.clientHeight;
      if (!thick || !long || !wide || !tall) return;
      const size = Math.min((share * wide * 100) / thick, (tall * 100) / long);
      w.style.fontSize = `${Math.floor(size * 10) / 10}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [share, text]);
  return (
    <div ref={box} className={`fo-upright ${className}`}>
      <Piece>
        <span ref={word} className="fo-upright-word">
          {text}
        </span>
      </Piece>
    </div>
  );
}

/** A word as wide as its line (a section's name on its opener): measured, as the masthead is. */
function Wide({ text, className = "" }: { text: string; className?: string }) {
  const line = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = line.current;
    const w = word.current;
    if (!el || !w) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      w.style.fontSize = "100px";
      const wide = w.offsetWidth;
      if (wide && el.clientWidth) w.style.fontSize = `${Math.floor(((100 * el.clientWidth) / wide) * 10) / 10}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [text]);
  return (
    <div ref={line} className={className}>
      <span ref={word} className="inline-block whitespace-nowrap">
        {text}
      </span>
    </div>
  );
}

/** A plate: a picture in its box, which opens its post (Pic flies it there, and lifts it on a hold). */
function Plate({ ctx, item, k, className = "", still = false }: { ctx: Ctx; item: Item; k: string; className?: string; still?: boolean }) {
  return (
    <div className={`fo-plate ${className}`}>
      <Pic ctx={ctx} item={item} k={k} still={still} />
    </div>
  );
}

/** What opens a piece from its words. */
function Opens({ ctx, item, k, className = "", children }: { ctx: Ctx; item: Item; k: string; className?: string; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      transition={springs.snappy}
      onClick={() => {
        haptic.select();
        ctx.open(item, k);
      }}
      className={`block w-full text-left ${className}`}
    >
      {children}
    </motion.button>
  );
}

/** The line that ends a piece on main: where to read the rest. */
function ReadOn({ ctx, item, k }: { ctx: Ctx; item: Item; k: string }) {
  return (
    <Piece className="fo-readon">
      <Opens ctx={ctx} item={item} k={k} className="fo-readon-key">
        <span>Read the piece</span>
        <Arrow dir="downRight" />
      </Opens>
    </Piece>
  );
}

/** Its paragraphs, as the post has them. */
const textOf = (item: Item) => (item.body.length ? item.body : item.dek ? [item.dek] : []);
/** How much it has to say. */
const wordsOf = (item: Item) => item.body.join(" ").length;

/* ---------- the cover ---------- */

/** The cover's name: its share of the page's width (folio.css sets the plate past it: --fo-spine). */
const SPINE = 0.28;

/**
 * The cover, after Rust's (Marcos, 10 Dec: "Updatr could be display vertical
 * like the rust cover"): the name up the left edge, as tall as the page lets
 * it be; the clip (or the cover story's picture) a plate off the right edge;
 * the app's mark a dot of the vermilion on the plate's corner (held, it runs
 * the update, as it did); the week in a line of italic over the plate, and
 * the story under it. A tap on the clip or the story opens it.
 */
function Cover({ ctx, folio }: { ctx: Ctx; folio: string }) {
  const c = ctx.issue.cover;
  const k = c ? `f-cover-${c.id}` : "";
  const clip = ctx.clip;
  const moved = ctx.own + ctx.suggested;
  return (
    <div className="fo-page fo-cover">
      <div className="hy-head">
        <Rail n={folio} label="Issue" right={`Nº ${ctx.issueNo}`} />
      </div>
      <Piece className="fo-cover-line">
        <p>
          {spell(moved)} things that moved this week, {spell(ctx.worlds).toLowerCase()} worlds
        </p>
      </Piece>
      <Upright text="Updatr" share={SPINE} className="fo-cover-word" />
      <div className="fo-cover-plate">
        {clip ? (
          <Piece className="absolute inset-0 overflow-hidden">
            <CoverFade>
              <CoverClip clip={clip} />
              {c ? (
                <button
                  type="button"
                  aria-label={`Open ${c.title}`}
                  onClick={() => {
                    haptic.select();
                    ctx.open(c, k);
                  }}
                  className="absolute inset-0 block h-full w-full cursor-pointer"
                />
              ) : null}
            </CoverFade>
          </Piece>
        ) : c ? (
          <Piece className="absolute inset-0 overflow-hidden">
            <CoverFade>
              <Pic ctx={ctx} item={c} k={k} />
            </CoverFade>
          </Piece>
        ) : null}
        <Piece className="fo-cover-dot">
          <HoldMark />
        </Piece>
      </div>
      {c ? (
        <div className="fo-cover-story">
          <Piece>
            <Kick what={whatOf(ctx, c)} when={whenOf(c)} className="text-ink-soft" />
          </Piece>
          <Piece className="mt-2">
            <Opens ctx={ctx} item={c} k={k}>
              <span className={`fo-title fo-t6 ${CLAMP[3]}`}>{c.title}</span>
            </Opens>
          </Piece>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- a section's opener ---------- */

/**
 * A section opens on a page of its own, mostly paper, after a novel's title
 * page and the Petrichor poster: what it holds in italic between brackets,
 * its name as wide as the page, its number over a double rule, and the names
 * it draws on as a justified block of small capitals.
 */
function Opener({ folio, label, note, names, right }: { folio: string; label: string; note: string; names: string[]; right: string }) {
  return (
    <div className="fo-page fo-opener">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <div className="fo-opener-body">
        <Piece>
          <p className="fo-bracket">[{note}]</p>
        </Piece>
        <Piece>
          <Wide text={label} className="fo-opener-name" />
        </Piece>
        <Piece className="fo-opener-no">
          <span className="fo-numeral">{folio}</span>
        </Piece>
        <Piece draw className="fo-double" />
        <Piece>
          <p className="fo-names">{names.join("  ·  ")}</p>
        </Piece>
      </div>
    </div>
  );
}

/* ---------- a piece on main ---------- */

/**
 * A whole piece on its page (Marcos, 10 Dec: "remember you can have full
 * articles on a page in main feed"): its magazine, its title, its standfirst
 * and all its paragraphs, with its picture. Two layouts, in turn:
 * - `column`: the picture a tall plate off the left edge, the first paragraph
 *   justified beside it, the rest across the measure under them;
 * - `bleed`: the picture across the page's head, the title on a label of the
 *   paper over its lower edge, the paragraphs under it, the magazine's name
 *   up the margin beside them.
 * It runs as long as it needs (a tall page: it stops a screen at a time).
 */
function Article({ ctx, item, folio, n, of, layout }: { ctx: Ctx; item: Item; folio: string; n: number; of: number; layout: "column" | "bleed" }) {
  const box = useRef<HTMLDivElement>(null);
  const k = `f-art-${item.id}`;
  const here = useHere(box, 0.25);
  useStay(item, here && !ctx.away(k));
  const [first, ...rest] = textOf(item);
  const right = `${pad(n)} / ${pad(of)}`;
  const kick = <Kick what={whatOf(ctx, item)} when={whenOf(item)} className="text-ink-soft" />;
  if (layout === "bleed")
    return (
      <div ref={box} lang="en" className="fo-page fo-article fo-bleed">
        <div className="fo-bleed-head">
          <Piece className="absolute inset-0 overflow-hidden">
            <Plate ctx={ctx} item={item} k={k} />
            {/* The rail is set on the picture: a shade at its head, part of the picture's piece, so the rail reads on any picture. */}
            <span className="fo-shade" style={{ opacity: ctx.away(k) ? 0 : 1 }} />
          </Piece>
          <div className="hy-head hy-head-on">
            <Rail n={folio} label="Featured" right={right} on />
          </div>
        </div>
        <div className="fo-bleed-label">
          <Piece>{kick}</Piece>
          <Piece className="mt-3">
            <Opens ctx={ctx} item={item} k={k}>
              <h2 className="fo-title fo-t7">{item.title}</h2>
            </Opens>
          </Piece>
        </div>
        <div className="fo-bleed-body">
          <Piece className="fo-margin-word">
            <span className="fo-vlabel">{item.source}</span>
          </Piece>
          {item.dek && item.body.length ? (
            <Piece>
              <p className="fo-dek">{item.dek}</p>
            </Piece>
          ) : null}
          {first ? (
            <Piece>
              <p className="fo-text fo-drop">{first}</p>
            </Piece>
          ) : null}
          {rest.map((p, i) => (
            <Piece key={i}>
              <p className="fo-text">{p}</p>
            </Piece>
          ))}
          <ReadOn ctx={ctx} item={item} k={k} />
        </div>
      </div>
    );
  return (
    <div ref={box} lang="en" className="fo-page fo-article fo-column">
      <div className="hy-head">
        <Rail n={folio} label="Featured" right={right} />
      </div>
      <div className="fo-column-head">
        <Piece>{kick}</Piece>
        <Piece className="mt-3">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className="fo-title fo-t7">{item.title}</h2>
          </Opens>
        </Piece>
        {item.dek && item.body.length ? (
          <Piece className="mt-4">
            <p className="fo-dek">{item.dek}</p>
          </Piece>
        ) : null}
      </div>
      <div className="fo-split">
        <Piece className="fo-split-plate">
          <Plate ctx={ctx} item={item} k={k} className="h-full" />
        </Piece>
        {first ? (
          <Piece className="fo-split-col">
            <p className="fo-text fo-just fo-drop">{first}</p>
          </Piece>
        ) : null}
      </div>
      {rest.length ? (
        <div className="fo-column-rest">
          {rest.map((p, i) => (
            <Piece key={i}>
              <p className="fo-text">{p}</p>
            </Piece>
          ))}
        </div>
      ) : null}
      <div className="fo-column-rest">
        <ReadOn ctx={ctx} item={item} k={k} />
      </div>
    </div>
  );
}

/**
 * One piece, its picture leading (after the Fashion and Thank You posters):
 * a plate off the right edge, the magazine's name up the margin beside it,
 * and under it the piece's place in the run as a large figure in brackets,
 * its title and its standfirst. One screen.
 */
function Single({ ctx, item, folio, n, of }: { ctx: Ctx; item: Item; folio: string; n: number; of: number }) {
  const box = useRef<HTMLDivElement>(null);
  const k = `f-one-${item.id}`;
  const here = useHere(box);
  useStay(item, here && !ctx.away(k));
  return (
    <div ref={box} className="fo-page fo-single">
      <div className="hy-head">
        <Rail n={folio} label="Featured" right={`${pad(n)} / ${pad(of)}`} />
      </div>
      <Piece className="fo-single-word">
        <span className="fo-vlabel">{item.source}</span>
      </Piece>
      <Piece className="fo-single-plate">
        <Plate ctx={ctx} item={item} k={k} className="h-full" />
      </Piece>
      <div className="fo-single-words">
        <Piece className="fo-single-no">
          <span className="fo-figure">({pad(n)})</span>
        </Piece>
        <div className="min-w-0">
          <Piece>
            <Kick what={whatOf(ctx, item)} when={whenOf(item)} className="text-ink-soft" />
          </Piece>
          <Piece className="mt-2">
            <Opens ctx={ctx} item={item} k={k}>
              <h2 className={`fo-title fo-t6 ${CLAMP[3]}`}>{item.title}</h2>
            </Opens>
          </Piece>
          {item.dek ? (
            <Piece className="mt-2">
              <p className={`fo-dek fo-dek-s ${CLAMP[2]}`}>{item.dek}</p>
            </Piece>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * The compact page (the grids' index): a few pieces as a numbered list
 * between rules, each its figure, its magazine, its title and a small plate.
 * The page that is close, so the others read as open.
 */
function List({ ctx, items, folio, from, of }: { ctx: Ctx; items: Item[]; folio: string; from: number; of: number }) {
  return (
    <div className="fo-page fo-list">
      <div className="hy-head">
        <Rail n={folio} label="Featured" right={`${pad(from)}–${pad(from + items.length - 1)} / ${pad(of)}`} />
      </div>
      <Piece draw className="fo-rule" />
      <div className="fo-rows" style={{ gridTemplateRows: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item, i) => {
          const k = `f-row-${item.id}`;
          return (
            <div key={item.id} className="fo-row">
              <Piece className="fo-row-no">
                <span className="fo-numeral fo-numeral-s">{pad(from + i)}</span>
              </Piece>
              <Piece className="min-w-0">
                <Opens ctx={ctx} item={item} k={k}>
                  <span className="hy-kick block truncate text-ink-soft">{item.source}</span>
                  <span className={`fo-title fo-t5 mt-2 ${CLAMP[3]}`}>{item.title}</span>
                </Opens>
              </Piece>
              <Piece className="fo-row-plate">
                <Plate ctx={ctx} item={item} k={k} className="h-full" />
              </Piece>
            </div>
          );
        })}
      </div>
      <Piece draw className="fo-rule" />
    </div>
  );
}

/* ---------- one video ---------- */

/**
 * One video on its page (Marcos, 10 Dec: "Sometimes it's just one video
 * preview per page"): a playlist's first trailer, its still a plate across
 * the page, rolling in place while the page is on screen, as a paper's does;
 * its key opens it playing. Under it, whose it is and its title.
 */
function Reel({ ctx, item, folio, label, right, boot }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; boot: boolean }) {
  const { page, root, here } = useOpen();
  const { rollOf } = useRolls([item], page, root, here, boot);
  const calm = useReducedMotion();
  const k = `f-reel-${item.id}`;
  const away = ctx.away(k);
  const roll = rollOf(0);
  const mode = roll && !calm && !PREVIEW && item.video ? (away ? "prime" : roll) : null;
  const clock = useRef({ played: 0, duration: 0 });
  useStay(item, here && !away, (s) => Math.max(clock.current.duration > 0 ? clock.current.played / clock.current.duration : 0, s / 30));
  return (
    <div ref={page} className="fo-page fo-reel">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <Piece className="fo-reel-plate">
        <div className="hy-still absolute inset-0 overflow-hidden">
          <Pic ctx={ctx} item={item} k={k} still />
          {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
        </div>
        {item.video ? <PlayKey ctx={ctx} item={item} k={k} className="fo-reel-key" /> : null}
      </Piece>
      <div className="fo-reel-words">
        <Piece>
          <Kick what={item.video?.by ?? whatOf(ctx, item)} when={whenOf(item)} className="text-ink-soft" />
        </Piece>
        <Piece className="mt-2">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className={`fo-title fo-t6 ${CLAMP[3]}`}>{item.title}</h2>
          </Opens>
        </Piece>
      </div>
    </div>
  );
}

/* ---------- the pages ---------- */

/**
 * Featured's pieces as pages, in turns of three: a whole piece (the one in
 * the turn with the most to say), a single plate, and a compact page of
 * three. A last one or two join the last list.
 */
function featuredPages(ctx: Ctx): Spec[] {
  const featured = ctx.issue.featured;
  if (!featured.length) return [];
  const of = featured.length;
  const place = new Map(featured.map((item, i) => [item.id, i + 1]));
  const left = [...featured];
  const pages: Spec[] = [];
  const mags = [...new Set(featured.map((i) => i.source).filter(Boolean))] as string[];
  pages.push({
    id: "featured",
    name: "Featured",
    tab: "issue",
    entry: { label: "Featured", title: `${spell(mags.length)} magazines` },
    render: (folio) => (
      <Opener
        folio={folio}
        label="Featured"
        note={`${spell(of).toLowerCase()} pieces from ${spell(mags.length).toLowerCase()} magazines`}
        names={mags}
        right={`${pad(of)} pieces`}
      />
    ),
  });
  let turn = 0;
  while (left.length) {
    // The whole piece: of the next three, the one with the most to say.
    const pick = left.slice(0, 3).reduce((a, b) => (wordsOf(b) > wordsOf(a) ? b : a));
    left.splice(left.indexOf(pick), 1);
    const layout = turn % 2 ? "bleed" : "column";
    pages.push({
      id: `featured-${pick.id}`,
      name: "Featured",
      tab: "issue",
      tall: true,
      render: (folio) => <Article ctx={ctx} item={pick} folio={folio} n={place.get(pick.id)!} of={of} layout={layout} />,
    });
    if (!left.length) break;
    const one = left.find((i) => i.image) ?? left[0];
    left.splice(left.indexOf(one), 1);
    pages.push({
      id: `featured-${one.id}`,
      name: "Featured",
      tab: "issue",
      render: (folio) => <Single ctx={ctx} item={one} folio={folio} n={place.get(one.id)!} of={of} />,
    });
    if (!left.length) break;
    const many = left.splice(0, left.length <= 5 && left.length > 3 ? left.length : 3);
    // A list counts from its first piece's place.
    const ordered = [...many].sort((a, b) => place.get(a.id)! - place.get(b.id)!);
    pages.push({
      id: `featured-list-${turn}`,
      name: "Featured",
      tab: "issue",
      render: (folio) => <List ctx={ctx} items={ordered} folio={folio} from={place.get(ordered[0].id)!} of={of} />,
    });
    turn++;
  }
  return pages;
}

export function folioPages(ctx: Ctx): Spec[] {
  const pages = hyperionPages(ctx);
  const out: Spec[] = [];
  let featuredDone = false;
  for (const p of pages) {
    if (p.id === "top") {
      out.push({ ...p, className: undefined, render: (folio) => <Cover ctx={ctx} folio={folio} /> });
      continue;
    }
    if (p.name === "Featured") {
      if (!featuredDone) out.push(...featuredPages(ctx));
      featuredDone = true;
      continue;
    }
    out.push(p);
  }
  return withReels(ctx, out);
}

/**
 * Each playlist's first trailer on a page of its own, before the rest of its
 * playlist (a playlist of two stays whole).
 */
function withReels(ctx: Ctx, pages: Spec[]): Spec[] {
  const reels = ctx.issue.reels;
  if (!reels.length) return pages;
  const lists = chunk5(reels);
  let at = 0;
  return pages.flatMap((p) => {
    if (p.name !== "Trailers") return [p];
    const i = at++;
    const group = lists[i];
    if (!group || group.length < 3) return [p];
    const [lead, ...rest] = group;
    const right = `${pad(i + 1)} / ${pad(lists.length)}`;
    const one: Spec = {
      id: p.id,
      name: "Trailers",
      tab: p.tab,
      entry: p.entry,
      render: (folio) => <Reel ctx={ctx} item={lead} folio={folio} label="Trailers" right={right} boot={i === 0} />,
    };
    const list: Spec = {
      id: `${p.id}-list`,
      name: "Trailers",
      tab: p.tab,
      render: (folio) => <TrailersPage ctx={ctx} items={rest} folio={folio} rail={right} />,
    };
    return [one, list];
  });
}

/** The playlists as hyperion cuts them: up to five, shared evenly. */
function chunk5(list: Item[]) {
  const n = Math.ceil(list.length / Math.ceil(list.length / 5));
  const out: Item[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}
