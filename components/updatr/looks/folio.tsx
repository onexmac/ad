"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { motion, useInView, useReducedMotion, useTransform } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import type { Item } from "@/data/updatr/types";
import { pad, spell } from "@/lib/updatr/format";
import { PREVIEW } from "@/lib/updatr/lab";
import { useStay } from "@/lib/updatr/telemetry";
import { blockOf, isCredit, isRoundup } from "@/lib/updatr/prose";
import { Arrow } from "../Arrow";
import { useFrame } from "../Frame";
import { Disliked, FlapWords, JudgeKeys, useGroundOut, useJudge, type Judge } from "../Judge";
import { Pic, Piece, type Ctx, type Spec } from "./kit";
import { CLAMP, CoverClip, CoverFade, HoldMark, Kick, PaperPlayer, PlatesPage, PlayKey, Rail, TrailersPage, hyperionPages, useOpen, useRolls, whatOf, whenOf } from "./hyperion";

/*
 * eva02 · folio: hyperion's pages laid out as a contemporary literary
 * magazine (Marcos, 10 Dec: "contemporary editorial minimalist", after Rust's
 * cover, Emergence Magazine, Apple News+ and Push Pop Press; "make the ui
 * feel breadth and some times compact, but most of the time roomie"). The
 * paint is folio.css; this file is the layout, on hyperion's own pieces, so
 * every motion is theirs: the rail's roll, the flaps, the page building piece
 * by piece, the pictures flying into their posts and lifting on a hold, the
 * players rolling in place, and the slide that judges a post where it stands.
 *
 * - One thing leads each page, and most pages are mostly paper. Some pages
 *   are one picture or one video; some carry a whole piece, words and all;
 *   a few are compact, a numbered list between rules, so the roomy ones read
 *   as roomy (Marcos: "keep it fresh and breathable most of the time (frank
 *   lloyd principle in reverse)").
 * - Kinds take turns, never a run of one (Marcos, 10 Dec: "Too many galleries
 *   at once ... one page could have just one trailer and a summary, then
 *   more trailers. Then gallery, then an article. More editorial feeling").
 * - A long piece is a section of its own: a spread, then all of it to read
 *   (Marcos, 10 Dec: "Don't be afraid to be more longform").
 * - All of it runs down: nothing on main scrolls or peeks sideways (Marcos,
 *   10 Dec: "Never horizontal breaks").
 * - Pictures on main are analog (lib/updatr/lab.ts, PICTURE; loud ones
 *   quieter still, lib/updatr/tone.ts; the grain is folio.css); in their
 *   posts they are their own again.
 */

/* ---------- small parts ---------- */

/** Is this block on screen (by a share of it). */
function useHere(ref: RefObject<HTMLElement | null>, amount = 0.5) {
  return useInView(ref, { root: useFrame(), amount });
}

/**
 * The slide that judges a piece where it stands (Judge.tsx; Marcos, 10 Dec:
 * "slide fade out imagery, flap out the text"): slid left, its picture slides
 * with the finger and fades, its words flap out and what else it says fades
 * with them; the two keys come in where the picture was. `box` is where the
 * keys stand (the picture's place); the page takes the finger (`judge.bind`).
 */
function useSlide(item: Item, box: RefObject<HTMLElement | null>) {
  const judge = useJudge(item, box);
  const x = useTransform(judge.out, (v) => -56 * v);
  const opacity = useTransform(judge.out, (v) => 1 - Math.min(1, Math.max(0, (v - 0.04) / 0.76)));
  const words = useGroundOut(judge.out);
  return { judge, picture: { x, opacity }, words };
}
/** What a page that takes the slide needs on its own element. */
const slidable = { touchAction: "pan-y pinch-zoom" } as const;

/**
 * A tap on a piece's words opens its post (Marcos, 10 Dec: "Tapping in the
 * text of the main page posts should take me to the full updatr post"); with
 * the slide's keys out, the tap puts them away instead. The native click, so a
 * touch that stops a scroll opens nothing.
 */
function tapOpen(ctx: Ctx, item: Item, k: string, judge: Judge) {
  return {
    role: "link",
    tabIndex: -1,
    onClick: () => {
      if (judge.open) return judge.close();
      haptic.select();
      ctx.open(item, k);
    },
  } as const;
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

/**
 * A plate that takes the slide: the keys stand in its place, under the
 * picture; the picture (its play key and a dislike's red cover with it)
 * slides and fades over them. A tap opens its post (Pic flies it there, and
 * lifts it on a hold).
 */
function SlidePlate({
  ctx,
  item,
  k,
  judge,
  picture,
  box,
  still = false,
  keyed = true,
  children,
}: {
  ctx: Ctx;
  item: Item;
  k: string;
  judge: Judge;
  picture: ReturnType<typeof useSlide>["picture"];
  box: RefObject<HTMLDivElement | null>;
  still?: boolean;
  /** Its video's key on it. */
  keyed?: boolean;
  /** What rolls on it (a player). */
  children?: ReactNode;
}) {
  return (
    <div ref={box} className="absolute inset-0">
      <JudgeKeys judge={judge} />
      <motion.div className="fo-plate absolute inset-0" style={picture}>
        <Pic ctx={ctx} item={item} k={k} still={still} />
        {children}
        <Disliked on={judge.verdict === "dislike"} />
        {keyed && item.video ? <PlayKey ctx={ctx} item={item} k={k} className="fo-plate-key" /> : null}
      </motion.div>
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
function ReadOn({ ctx, item, k, label = "Read the piece" }: { ctx: Ctx; item: Item; k: string; label?: string }) {
  return (
    <Piece className="fo-readon">
      <Opens ctx={ctx} item={item} k={k} className="fo-readon-key">
        <span>{label}</span>
        <Arrow dir="downRight" />
      </Opens>
    </Piece>
  );
}

/** Its paragraphs, as the post has them. */
const textOf = (item: Item) => (item.body.length ? item.body : item.dek ? [item.dek] : []);
/** How much it has to say. */
const wordsOf = (item: Item) => item.body.join(" ").length;
/** Long enough to be a section of its own: a spread, then all of it to read. */
const LONG = 2400;
/** A section of its own: long, or a roundup of other pieces. */
const sectionOf = (item: Item) => wordsOf(item) >= LONG || isRoundup(item.body);
/** Minutes to read it, at 230 words a minute. */
const minutesOf = (item: Item) => Math.max(1, Math.round(item.body.join(" ").split(/\s+/).length / 230));

/* ---------- the cover ---------- */

/** The cover's name: its share of the page's width (folio.css sets the plate under its edge: --fo-spine). */
const SPINE = 0.3;

/**
 * The cover, after Rust's (Marcos, 10 Dec: "Cover should have the video full
 * size, and the Updatr could be bolder like this"): the clip fills the page
 * (Marcos, 10 Dec: "Updatr cover should be full page, if you want to do the
 * line break do it by putting a 40% opacity rectangle to make it look like
 * the cut"), and the paper lies over it at 40% where Rust's cut would be, a
 * band across the top and down the left; the name, bold in the vermilion,
 * reads up the left edge; the app's mark is a dot of the vermilion on the
 * cut's corner at the right (held, it runs the update, as it did); in the
 * band, the cover story as Rust has its credit and its quote, what it is in
 * small capitals at the left and its title in italic at the right; the
 * issue's number under the name. No rail: a cover carries no status
 * (Marcos, 10 Dec: "No status on the cover").
 */
function Cover({ ctx }: { ctx: Ctx; folio: string }) {
  const c = ctx.issue.cover;
  const k = c ? `f-cover-${c.id}` : "";
  const clip = ctx.clip;
  return (
    <div className="fo-page fo-cover">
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
      </div>
      <span aria-hidden className="fo-cover-veil" />
      {c ? (
        <>
          <Piece className="fo-cover-credit">
            <Kick what={whatOf(ctx, c)} when={whenOf(c)} wrap />
          </Piece>
          <Piece className="fo-cover-line">
            <Opens ctx={ctx} item={c} k={k}>
              <span className={CLAMP[4]}>{c.title}</span>
            </Opens>
          </Piece>
        </>
      ) : null}
      <Piece className="fo-cover-dot">
        <HoldMark />
      </Piece>
      <Upright text="Updatr" share={SPINE} className="fo-cover-word" />
      <Piece className="fo-cover-no">
        <span>Nº {ctx.issueNo}</span>
      </Piece>
    </div>
  );
}

/* ---------- a section's opener ---------- */

/**
 * A section opens on its contents (Marcos, 10 Dec, of a title page with only
 * a name and a number: "This page doesn't tell me anything"): its name as wide
 * as the page, what it holds in italic between brackets, then each piece in
 * it as a line of a magazine's contents, its place, its title and whose it
 * is. A line opens its piece.
 */
function Contents({ ctx, folio, label, note, items, right }: { ctx: Ctx; folio: string; label: string; note: string; items: Item[]; right: string }) {
  return (
    <div className="fo-page fo-contents">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <div className="fo-contents-head">
        <Piece>
          <Wide text={label} className="fo-opener-name" />
        </Piece>
        <Piece>
          <p className="fo-bracket">[{note}]</p>
        </Piece>
      </div>
      <Piece draw className="fo-rule" />
      <ol className="fo-toc" style={{ gridTemplateRows: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item, i) => (
          <li key={item.id} className="fo-toc-row">
            <Piece className="h-full">
              <Opens ctx={ctx} item={item} k={`f-toc-${item.id}`} className="fo-toc-key">
                <span className="fo-toc-no">{pad(i + 1)}</span>
                <span className="fo-toc-title">{item.title}</span>
                <span className="fo-toc-src">{item.source ?? whatOf(ctx, item)}</span>
              </Opens>
            </Piece>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- a piece on main ---------- */

/**
 * Text that runs past its place is cut there and fades out (on main a piece
 * is never all of it: Marcos, 10 Dec, "don't put the full article here, too
 * long, one page and a half of text is enough"); the whole is in its post.
 */
function useClipped(ref: RefObject<HTMLElement | null>) {
  const [clipped, setClipped] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setClipped(el.scrollHeight > el.clientHeight + 2);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    check();
    document.fonts?.ready.then(check);
    return () => ro.disconnect();
  }, [ref]);
  return clipped;
}

/** How many screens a piece's page takes: one, or two when it has more to say than one holds. Never a part of one, so every slide lands on a whole screen. */
const screensOf = (item: Item) => (wordsOf(item) > 1300 ? 2 : 1);

/**
 * A piece on its page (Marcos, 10 Dec: "remember you can have full articles
 * on a page in main feed"): what it is, its title, its standfirst and as much
 * of its text as one screen holds, or two (a page and a half of text), with
 * its picture; the rest is in its post. Two layouts, in turn:
 * - `column`: the picture a tall plate off the left edge, the first paragraph
 *   beside it, the rest across the measure under them;
 * - `bleed`: the picture across the page's head, the title on a label of the
 *   paper over its lower edge, the paragraphs under it, its source's name up
 *   the margin beside them.
 */
function Article({ ctx, item, folio, label, right, layout }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; layout: "column" | "bleed" }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const clipped = useClipped(fill);
  const k = `f-art-${item.id}`;
  const here = useHere(page, 0.25);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  const tap = tapOpen(ctx, item, k, judge);
  const [first, ...rest] = textOf(item);
  const two = screensOf(item) === 2 ? "fo-two" : "";
  const kick = <Kick what={whatOf(ctx, item)} when={whenOf(item)} out={judge.out} className="text-ink-soft" />;
  const title = (
    <Opens ctx={ctx} item={item} k={k}>
      <h2 className="fo-title fo-t7">
        <FlapWords text={item.title} out={judge.out} />
      </h2>
    </Opens>
  );
  const plate = <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />;
  const foot = (
    <motion.div className="fo-foot" style={{ opacity: words }}>
      <ReadOn ctx={ctx} item={item} k={k} label={clipped ? "Continue reading" : "Read the piece"} />
    </motion.div>
  );
  if (layout === "bleed")
    return (
      <div ref={page} lang="en" className={`fo-page fo-article fo-bleed ${two}`} style={slidable} {...judge.bind}>
        <div className="fo-bleed-head">
          <Piece className="absolute inset-0 overflow-hidden">
            {plate}
            {/* The rail is set on the picture: a shade at its head, part of the picture's piece, so the rail reads on any picture. */}
            <motion.span className="fo-shade" style={{ opacity: ctx.away(k) ? 0 : words }} />
          </Piece>
          <motion.div className="hy-head hy-head-on" style={{ opacity: picture.opacity }}>
            <Rail n={folio} label={label} right={right} on />
          </motion.div>
        </div>
        <div className="fo-bleed-label">
          <Piece>{kick}</Piece>
          <Piece className="mt-3">{title}</Piece>
        </div>
        <motion.div ref={fill} {...tap} className={`fo-bleed-body fo-fill fo-tap ${clipped ? "fo-clipped" : ""}`} style={{ opacity: words }}>
          <Piece className="fo-margin-word">
            <span className="fo-vlabel">{item.source ?? whatOf(ctx, item)}</span>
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
              <p className="fo-text">{blockOf(p).text}</p>
            </Piece>
          ))}
        </motion.div>
        {foot}
      </div>
    );
  return (
    <div ref={page} lang="en" className={`fo-page fo-article fo-column ${two}`} style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <div className="fo-column-head">
        <Piece>{kick}</Piece>
        <Piece className="mt-3">{title}</Piece>
        {item.dek && item.body.length ? (
          <Piece className="mt-4">
            <motion.p {...tap} className={`fo-dek fo-tap ${CLAMP[3]}`} style={{ opacity: words }}>
              {item.dek}
            </motion.p>
          </Piece>
        ) : null}
      </div>
      <div className="fo-split">
        <Piece className="fo-split-plate">{plate}</Piece>
        {first ? (
          <Piece className="fo-split-col">
            <motion.p {...tap} className="fo-text fo-just fo-drop fo-tap" style={{ opacity: words }}>
              {first}
            </motion.p>
          </Piece>
        ) : null}
      </div>
      <motion.div ref={fill} {...tap} className={`fo-column-rest fo-fill fo-tap ${clipped ? "fo-clipped" : ""}`} style={{ opacity: words }}>
        {rest.map((p, i) => (
          <Piece key={i}>
            <p className="fo-text">{blockOf(p).text}</p>
          </Piece>
        ))}
      </motion.div>
      {foot}
    </div>
  );
}

/**
 * A long piece as a section of its own (Marcos, 10 Dec: "this type of
 * articles ... should expand into a section. Don't be afraid to be more
 * longform"): first its spread, one screen, the picture across the page, the
 * title large under it, the standfirst, who wrote it and how long it reads;
 * then the piece itself, all of it, on the page under it.
 */
function Spread({ ctx, item, folio, label, right }: { ctx: Ctx; item: Item; folio: string; label: string; right: string }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `f-spread-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  return (
    <div ref={page} className="fo-page fo-spread" style={slidable} {...judge.bind}>
      <div className="fo-spread-plate">
        <Piece className="absolute inset-0 overflow-hidden">
          <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />
          <motion.span className="fo-shade" style={{ opacity: ctx.away(k) ? 0 : words }} />
        </Piece>
        {/* Set on the picture, the rail leaves with it. */}
        <motion.div className="hy-head hy-head-on" style={{ opacity: picture.opacity }}>
          <Rail n={folio} label={label} right={right} on />
        </motion.div>
      </div>
      <div className="fo-spread-words">
        <Piece>
          <Kick what={whatOf(ctx, item)} when={isRoundup(item.body) ? `${spell(item.body.filter((p) => p.startsWith("## ")).length)} pieces` : `${minutesOf(item)} min read`} out={judge.out} className="text-ink-soft" />
        </Piece>
        <Piece className="mt-3">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className={`fo-title fo-t8 ${CLAMP[4]}`}>
              <FlapWords text={item.title} out={judge.out} />
            </h2>
          </Opens>
        </Piece>
        {item.dek ? (
          <Piece className="mt-4">
            <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-dek fo-tap ${CLAMP[3]}`} style={{ opacity: words }}>
              {item.dek}
            </motion.p>
          </Piece>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The piece itself, after its spread: two screens of it, its subheads, a pull
 * quote after its opening paragraphs (or a roundup's numbered entries), cut
 * where the second screen ends; the rest is in its post.
 */
function Reading({ ctx, item, folio, label, right }: { ctx: Ctx; item: Item; folio: string; label: string; right: string }) {
  const page = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const clipped = useClipped(fill);
  const k = `f-read-${item.id}`;
  const here = useHere(page, 0.2);
  useStay(item, here);
  const blocks = item.body.map(blockOf);
  const roundup = isRoundup(item.body);
  const heads = blocks.map((b, i) => (b.t === "h" ? blocks.slice(0, i + 1).filter((x) => x.t === "h").length : 0));
  // One sentence pulled out after the opening paragraphs, where it is still on the page, unless the piece quotes something itself or is a roundup.
  const pull = roundup || blocks.some((b) => b.t === "q") ? -1 : Math.min(3, blocks.length - 1);
  const pulled = pull > 0 ? (blocks[pull].text.match(/[^.!?]+[.!?]/)?.[0] ?? "").trim() : "";
  // A drop capital opens the piece, not a roundup's first entry.
  const firstText = roundup ? -1 : blocks.findIndex((b) => b.t === "p");
  return (
    <div ref={page} lang="en" className="fo-page fo-article fo-reading fo-two">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <div
        ref={fill}
        role="link"
        tabIndex={-1}
        onClick={() => {
          haptic.select();
          ctx.open(item, k);
        }}
        className={`fo-reading-body fo-fill fo-tap ${roundup ? "fo-roundup" : ""} ${clipped ? "fo-clipped" : ""}`}
      >
        <Piece className="fo-margin-word">
          <span className="fo-vlabel">{item.source ?? whatOf(ctx, item)}</span>
        </Piece>
        {blocks.map((b, i) => {
          const drop = i === firstText;
          return (
            <Piece key={i}>
              {i === pull && pulled.length > 40 && pulled.length < 220 ? <blockquote className="fo-pull">{pulled}</blockquote> : null}
              {b.t === "h" ? (
                <h3 className={`fo-subhead ${roundup ? "fo-subhead-n" : ""}`}>
                  {roundup ? <span className="fo-numeral fo-numeral-s">{pad(heads[i])}</span> : null}
                  <span>{b.text}</span>
                </h3>
              ) : b.t === "q" ? (
                <blockquote className="fo-pull">{b.text}</blockquote>
              ) : b.t === "b" ? (
                <p className="fo-byline">{b.text}</p>
              ) : (
                <p className={`fo-text ${drop ? "fo-drop" : ""}`}>{b.text}</p>
              )}
            </Piece>
          );
        })}
      </div>
      <div className="fo-foot">
        <ReadOn ctx={ctx} item={item} k={k} label={clipped ? "Continue reading" : "Read the piece"} />
      </div>
    </div>
  );
}

/**
 * One piece, its picture leading (after the Fashion and Thank You posters):
 * a plate off the right edge, its source's name up the margin beside it,
 * and under it its place in the run as a large figure in brackets, its title
 * and its standfirst. One screen.
 */
function Single({ ctx, item, folio, label, right, n }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; n: number }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `f-one-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  return (
    <div ref={page} className="fo-page fo-single" style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <Piece className="fo-single-word">
        <motion.span className="fo-vlabel block" style={{ opacity: words }}>
          {item.source ?? whatOf(ctx, item)}
        </motion.span>
      </Piece>
      <Piece className="fo-single-plate">
        <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />
      </Piece>
      <div className="fo-single-words">
        <Piece className="fo-single-no">
          <motion.span className="fo-figure" style={{ opacity: words }}>
            ({pad(n)})
          </motion.span>
        </Piece>
        <div className="min-w-0">
          <Piece>
            <Kick what={whatOf(ctx, item)} when={whenOf(item)} out={judge.out} className="text-ink-soft" />
          </Piece>
          <Piece className="mt-2">
            <Opens ctx={ctx} item={item} k={k}>
              <h2 className={`fo-title fo-t6 ${CLAMP[3]}`}>
                <FlapWords text={item.title} out={judge.out} />
              </h2>
            </Opens>
          </Piece>
          {item.dek ? (
            <Piece className="mt-2">
              <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-dek fo-dek-s fo-tap ${CLAMP[2]}`} style={{ opacity: words }}>
                {item.dek}
              </motion.p>
            </Piece>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** A row of the compact page: it takes the slide on its own. */
function Row({ ctx, item, n }: { ctx: Ctx; item: Item; n: number }) {
  const row = useRef<HTMLDivElement>(null);
  const k = `f-row-${item.id}`;
  const judge = useJudge(item, row);
  const words = useGroundOut(judge.out);
  const x = useTransform(judge.out, (v) => -40 * v);
  const opacity = useTransform(judge.out, (v) => 1 - Math.min(1, Math.max(0, (v - 0.04) / 0.76)));
  return (
    <div ref={row} className="fo-row" style={slidable} {...judge.bind}>
      <JudgeKeys judge={judge} />
      <Piece className="fo-row-no">
        <motion.span className="fo-numeral fo-numeral-s" style={{ opacity: words }}>
          {pad(n)}
        </motion.span>
      </Piece>
      <Piece className="min-w-0">
        <Opens ctx={ctx} item={item} k={k}>
          <span className="hy-kick block truncate text-ink-soft">
            <FlapWords text={item.source ?? whatOf(ctx, item)} out={judge.out} />
          </span>
          <span className={`fo-title fo-t5 mt-2 ${CLAMP[3]}`}>
            <FlapWords text={item.title} out={judge.out} />
          </span>
        </Opens>
      </Piece>
      <Piece className="fo-row-plate">
        <motion.div className="fo-plate absolute inset-0" style={{ x, opacity }}>
          <Pic ctx={ctx} item={item} k={k} />
          <Disliked on={judge.verdict === "dislike"} />
        </motion.div>
      </Piece>
    </div>
  );
}

/**
 * The compact page (the grids' index): a few pieces as a numbered list
 * between rules, each its figure, its source, its title and a small plate.
 * The page that is close, so the others read as open.
 */
function List({ ctx, items, folio, label, right, numbers }: { ctx: Ctx; items: Item[]; folio: string; label: string; right: string; numbers: number[] }) {
  return (
    <div className="fo-page fo-list">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <Piece draw className="fo-rule" />
      <div className="fo-rows" style={{ gridTemplateRows: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item, i) => (
          <Row key={item.id} ctx={ctx} item={item} n={numbers[i]} />
        ))}
      </div>
      <Piece draw className="fo-rule" />
    </div>
  );
}

/* ---------- one video ---------- */

/**
 * One video on its page, and what it is about (Marcos, 10 Dec: "one page
 * could have a just one Trailer and a summary, the more trailers"): a
 * playlist's first, its still a plate across the page, rolling in place while
 * the page is on screen, as a paper's does; its key opens it playing. Under
 * it whose it is, its title and its summary.
 */
function Reel({ ctx, item, folio, label, right, boot }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; boot: boolean }) {
  const { page, root, here } = useOpen();
  const { rollOf } = useRolls([item], page, root, here, boot);
  const calm = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const k = `f-reel-${item.id}`;
  const away = ctx.away(k);
  const roll = rollOf(0);
  const mode = roll && !calm && !PREVIEW && item.video ? (away ? "prime" : roll) : null;
  const clock = useRef({ played: 0, duration: 0 });
  useStay(item, here && !away, (s) => Math.max(clock.current.duration > 0 ? clock.current.played / clock.current.duration : 0, s / 30));
  const { judge, picture, words } = useSlide(item, box);
  // What the game is and what is different (Marcos, 10 Dec: "This looks like metadata. Have a summary of what the game is
  // about"): its about, else its channel's own words; never the dek, which says only whose upload it is.
  const summary = item.about ?? item.body.filter((p) => !isCredit(p)).join(" ");
  return (
    <div ref={page} className="fo-page fo-reel" style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <Piece className="fo-reel-plate">
        <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} still keyed={false}>
          {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
        </SlidePlate>
        {item.video ? (
          <motion.div style={{ opacity: words }}>
            <PlayKey ctx={ctx} item={item} k={k} className="fo-reel-key" />
          </motion.div>
        ) : null}
      </Piece>
      <div className="fo-reel-words">
        <Piece>
          <Kick what={item.video?.by ?? whatOf(ctx, item)} when={whenOf(item)} out={judge.out} className="text-ink-soft" />
        </Piece>
        <Piece className="mt-2">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className={`fo-title fo-t6 ${CLAMP[3]}`}>
              <FlapWords text={item.title} out={judge.out} />
            </h2>
          </Opens>
        </Piece>
        {summary ? (
          <Piece className="mt-3">
            <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-dek fo-dek-s fo-tap ${CLAMP[4]}`} style={{ opacity: words }}>
              {summary}
            </motion.p>
          </Piece>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- the pages ---------- */

const pager = (i: number, of: number) => `${pad(i)} / ${pad(of)}`;

/** A whole piece: a section of its own when it is long (a spread, then all of it), else one page in one of two layouts. */
function wholePiece(ctx: Ctx, item: Item, id: string, label: string, right: string, turn: number, entry?: Spec["entry"]): Spec[] {
  if (sectionOf(item))
    return [
      { id, name: label, tab: "issue", entry, render: (folio) => <Spread ctx={ctx} item={item} folio={folio} label={label} right={right} /> },
      { id: `${id}-read`, name: label, tab: "issue", tall: true, render: (folio) => <Reading ctx={ctx} item={item} folio={folio} label={label} right={right} /> },
    ];
  const layout = turn % 2 ? "bleed" : "column";
  return [{ id, name: label, tab: "issue", tall: screensOf(item) === 2, entry, render: (folio) => <Article ctx={ctx} item={item} folio={folio} label={label} right={right} layout={layout} /> }];
}

/**
 * Featured's pieces as pages, in turns of three: a whole piece (the one in
 * the turn with the most to say; a section of its own when it is long), a
 * single plate, and a compact page of three. A last one or two join the
 * last list.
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
      <Contents
        ctx={ctx}
        folio={folio}
        label="Featured"
        note={`${spell(of).toLowerCase()} pieces from ${spell(mags.length).toLowerCase()} magazines`}
        items={featured}
        right={`${pad(of)} pieces`}
      />
    ),
  });
  let turn = 0;
  while (left.length) {
    // The whole piece: of the next three, the one with the most to say.
    const pick = left.slice(0, 3).reduce((a, b) => (wordsOf(b) > wordsOf(a) ? b : a));
    left.splice(left.indexOf(pick), 1);
    pages.push(...wholePiece(ctx, pick, `featured-${pick.id}`, "Featured", pager(place.get(pick.id)!, of), turn));
    if (!left.length) break;
    // The single and the list leave the long pieces for the turns ahead: each of those is a section of its own.
    const short = left.filter((i) => !sectionOf(i));
    const one = short.find((i) => i.image) ?? short[0];
    if (one) {
      left.splice(left.indexOf(one), 1);
      pages.push({
        id: `featured-${one.id}`,
        name: "Featured",
        tab: "issue",
        render: (folio) => <Single ctx={ctx} item={one} folio={folio} label="Featured" right={pager(place.get(one.id)!, of)} n={place.get(one.id)!} />,
      });
    }
    const rest = left.filter((i) => !sectionOf(i));
    // One left over stands on its own page; a list is at least two.
    if (rest.length === 1) {
      const last = rest[0];
      left.splice(left.indexOf(last), 1);
      pages.push({
        id: `featured-${last.id}`,
        name: "Featured",
        tab: "issue",
        render: (folio) => <Single ctx={ctx} item={last} folio={folio} label="Featured" right={pager(place.get(last.id)!, of)} n={place.get(last.id)!} />,
      });
    } else if (rest.length) {
      const many = rest.slice(0, rest.length <= 5 && rest.length > 3 && left.length === rest.length ? rest.length : 3);
      for (const m of many) left.splice(left.indexOf(m), 1);
      // A list counts by its pieces' places.
      const ordered = [...many].sort((a, b) => place.get(a.id)! - place.get(b.id)!);
      const numbers = ordered.map((i) => place.get(i.id)!);
      pages.push({
        id: `featured-list-${turn}`,
        name: "Featured",
        tab: "issue",
        render: (folio) => <List ctx={ctx} items={ordered} folio={folio} label="Featured" right={`${numbers.every((n, i) => !i || n === numbers[i - 1] + 1) ? `${pad(numbers[0])}–${pad(numbers[numbers.length - 1])}` : numbers.map((n) => pad(n)).join(" · ")} / ${pad(of)}`} numbers={numbers} />,
      });
    }
    turn++;
  }
  return pages;
}

/** The playlists as hyperion cuts them: up to five, shared evenly. */
function chunk5(list: Item[]) {
  if (!list.length) return [];
  const n = Math.ceil(list.length / Math.ceil(list.length / 5));
  const out: Item[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

/**
 * The week, as a magazine runs it (Marcos, 10 Dec: "Too many galleries at
 * once ... one page could have a just one Trailer and a summary, the more
 * trailers. Then gallery, then an article"). Turns of:
 * - a trailer on its own with what it is about, then the rest of its playlist;
 * - a gallery of the week's stories;
 * - one story in full (or, when those run out, one on its own);
 * - a page of Shorts;
 * - and, where a gallery would follow a gallery, a compact page of three
 *   between them ("In brief").
 * Two galleries never meet: a page of Shorts counts as one.
 */
type Turn =
  | { k: "reel"; list: Item[]; n: number }
  | { k: "gallery"; items: Item[] }
  | { k: "story"; item: Item }
  | { k: "single"; item: Item }
  | { k: "shorts"; spec: Spec }
  | { k: "list"; items: Item[] };

function weekPages(ctx: Ctx, shorts: Spec[]): Spec[] {
  const { issue } = ctx;
  const week = issue.week;
  const lists = chunk5(issue.reels);
  // The stories with the most to say are told in full, one a turn; the rest fill the other pages.
  const turns = Math.max(lists.length, shorts.length, 1);
  const rich = [...week]
    .filter((i) => i.image && i.body.length >= 2 && wordsOf(i) >= 320)
    .sort((a, b) => wordsOf(b) - wordsOf(a))
    .slice(0, Math.max(turns, Math.floor(week.length / 6)));
  const told = new Set(rich.map((i) => i.id));
  const stories = week.filter((i) => told.has(i.id));
  const queue = week.filter((i) => !told.has(i.id));
  const plan: Turn[] = [];
  let s = 0;
  let sh = 0;
  let g = 0;
  for (let t = 0; queue.length || s < stories.length || t < lists.length || sh < shorts.length; t++) {
    const reel = lists[t];
    if (reel) plan.push({ k: "reel", list: reel, n: t });
    if (queue.length >= 2) plan.push({ k: "gallery", items: queue.splice(0, g++ % 2 ? 3 : 4) });
    if (s < stories.length) plan.push({ k: "story", item: stories[s++] });
    else if (queue.length) plan.push({ k: "single", item: queue.shift()! });
    if (sh < shorts.length) plan.push({ k: "shorts", spec: shorts[sh++] });
    // Before the next turn's gallery, unless a trailer comes first.
    if ((!lists[t + 1] || sh >= shorts.length) && queue.length >= 3) plan.push({ k: "list", items: queue.splice(0, 3) });
    else if (!lists[t + 1] && queue.length) plan.push({ k: "single", item: queue.shift()! });
  }
  const count = (k: Turn["k"]) => plan.filter((p) => p.k === k).length;
  const of = { gallery: count("gallery"), story: count("story"), list: count("list") };
  const seen = { gallery: 0, story: 0, list: 0 };
  const out: Spec[] = [];
  for (const p of plan) {
    if (p.k === "reel") {
      const right = pager(p.n + 1, lists.length);
      const [lead, ...rest] = p.list;
      const t = p.n;
      out.push({
        id: t === 0 ? "trailers" : `trailers-${t + 1}`,
        name: "Trailers",
        tab: "latest",
        entry: t === 0 ? { label: "Trailers", title: `${spell(issue.reels.length)} to watch` } : undefined,
        render: (folio) => <Reel ctx={ctx} item={lead} folio={folio} label="Trailers" right={right} boot={t === 0} />,
      });
      if (rest.length)
        out.push({
          id: `trailers-${t + 1}-more`,
          name: "Trailers",
          tab: "latest",
          render: (folio) => <TrailersPage ctx={ctx} items={rest} folio={folio} rail={right} />,
        });
    } else if (p.k === "gallery") {
      const i = seen.gallery++;
      const group = p.items;
      out.push({
        id: i === 0 ? "latest" : `latest-${i + 1}`,
        name: "Latest",
        tab: "latest",
        entry: i === 0 ? { label: "Latest", title: `${spell(week.length)} things that moved` } : undefined,
        render: (folio) => <PlatesPage ctx={ctx} items={group} folio={folio} label="Latest" slot="h-week" rail={pager(i + 1, of.gallery)} />,
      });
    } else if (p.k === "story") {
      const i = seen.story++;
      const item = p.item;
      const entry = i === 0 ? { label: "Stories", title: `${spell(of.story)} told in full` } : undefined;
      for (const spec of wholePiece(ctx, item, `story-${item.id}`, "Story", pager(i + 1, of.story), i, entry)) out.push({ ...spec, tab: "latest" });
    } else if (p.k === "single") {
      const item = p.item;
      out.push({
        id: `one-${item.id}`,
        name: "Latest",
        tab: "latest",
        render: (folio) => <Single ctx={ctx} item={item} folio={folio} label="Latest" right={whatOf(ctx, item)} n={week.indexOf(item) + 1} />,
      });
    } else if (p.k === "shorts") {
      out.push(p.spec);
    } else {
      const i = seen.list++;
      const items = p.items;
      const numbers = items.map((it) => week.indexOf(it) + 1);
      out.push({
        id: `brief-${i + 1}`,
        name: "In brief",
        tab: "latest",
        entry: i === 0 ? { label: "In brief", title: `${spell(of.list * 3)} in a line` } : undefined,
        render: (folio) => <List ctx={ctx} items={items} folio={folio} label="In brief" right={pager(i + 1, of.list)} numbers={numbers} />,
      });
    }
  }
  return out;
}

export function folioPages(ctx: Ctx): Spec[] {
  const pages = hyperionPages(ctx);
  const shorts = pages.filter((p) => p.name === "Shorts");
  const out: Spec[] = [];
  let featuredDone = false;
  let weekDone = false;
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
    if (p.name === "Latest" || p.name === "Trailers" || p.name === "Shorts") {
      if (!weekDone) out.push(...weekPages(ctx, shorts));
      weekDone = true;
      continue;
    }
    out.push(p);
  }
  return out;
}
