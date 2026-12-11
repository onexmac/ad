"use client";

import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import type { Item } from "@/data/updatr/types";
import { pad, spell } from "@/lib/updatr/format";
import { CUT, PREVIEW } from "@/lib/updatr/lab";
import { summaryOf } from "@/lib/updatr/summary";
import { ripple } from "../ripple";
import { useStay } from "@/lib/updatr/telemetry";
import { recordForward } from "@/lib/updatr/taste";
import { LAYOUTS, QUIET_TWO, plan, roman } from "@/lib/updatr/layout.mjs";
import { blockOf, isCredit, isRoundup } from "@/lib/updatr/prose";
import { Arrow } from "../Arrow";
import { useFrame } from "../Frame";
import { Disliked, FlapWords, JudgeKeys, useGroundOut, useJudge, type Judge } from "../Judge";
import { Pic, Piece, paceOf, usePiece, useUpr, type Ctx, type Pace, type Spec } from "./kit";
import { CLAMP, CoverClip, CoverFade, HoldMark, Kick, PaperPlayer, PlatesPage, PlayKey, Rail, TrailersPage, hyperionPages, useOpen, useRolls, whatOf, whenOf, type Roll } from "./hyperion";

/** A story as s2's layout deals it (lib/updatr/layout.mjs). */
type Card = { id: string; pool: string; words?: number; image?: boolean; video?: boolean; name?: string; long?: boolean; rich?: boolean; group?: string };

/*
 * folio (the app, eva01, eva02 and eva07; Marcos, 10 Dec: "Hasshin"): hyperion's pages laid out as a contemporary literary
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
export function useHere(ref: RefObject<HTMLElement | null>, amount = 0.5) {
  return useInView(ref, { root: useFrame(), amount });
}

/**
 * The slide that judges a piece where it stands (Judge.tsx; Marcos, 10 Dec:
 * "slide fade out imagery, flap out the text"): slid left, its picture slides
 * with the finger and fades, its words flap out and what else it says fades
 * with them; the two keys come in where the picture was. `box` is where the
 * keys stand (the picture's place); the page takes the finger (`judge.bind`).
 */
export function useSlide(item: Item, box: RefObject<HTMLElement | null>) {
  const judge = useJudge(item, box);
  const x = useTransform(judge.out, (v) => -56 * v);
  const opacity = useTransform(judge.out, (v) => 1 - Math.min(1, Math.max(0, (v - 0.04) / 0.76)));
  const words = useGroundOut(judge.out);
  return { judge, picture: { x, opacity }, words };
}
/** What a page that takes the slide needs on its own element. */
export const slidable = { touchAction: "pan-y pinch-zoom" } as const;

/**
 * A tap on a piece's words opens its post (Marcos, 10 Dec: "Tapping in the
 * text of the main page posts should take me to the full updatr post"); with
 * the slide's keys out, the tap puts them away instead. The native click, so a
 * touch that stops a scroll opens nothing.
 */
export function tapOpen(ctx: Ctx, item: Item, k: string, judge: Judge) {
  return {
    role: "link",
    tabIndex: -1,
    onClick: (e: MouseEvent<HTMLElement>) => {
      if (judge.open) return judge.close();
      // The words ripple from the finger first (components/updatr/ripple.ts), then the post opens.
      const wait = ripple(e.currentTarget, e.clientX, e.clientY);
      if (wait < 0) return;
      haptic.select();
      if (wait) window.setTimeout(() => ctx.open(item, k), wait);
      else ctx.open(item, k);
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

/**
 * A plate that takes the slide: the keys stand in its place, under the
 * picture; the picture (its play key and a dislike's red cover with it)
 * slides and fades over them. A tap opens its post (Pic flies it there, and
 * lifts it on a hold).
 */
export function SlidePlate({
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
export function Opens({ ctx, item, k, className = "", children }: { ctx: Ctx; item: Item; k: string; className?: string; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      transition={springs.snappy}
      onClick={(e) => {
        const wait = ripple(e.currentTarget, e.clientX, e.clientY);
        if (wait < 0) return;
        haptic.select();
        if (wait) window.setTimeout(() => ctx.open(item, k), wait);
        else ctx.open(item, k);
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
export const textOf = (item: Item) => (item.body.length ? item.body : item.dek ? [item.dek] : []);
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
 * the cut"), and the paper lies over it at 40% down the left, top to foot,
 * where Rust's cut would be; the name, bold in the vermilion, reads up it;
 * the app's own mark, its icon's square and arrow in its icon's colours, at
 * the top right (held, it runs the update, as it did); the cover story as
 * Rust has its credit and its quote, what it is in small capitals in the
 * strip and its title in italic under the mark; the issue's number under
 * the name. No rail: a cover carries no status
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
        </>
      ) : null}
      <Piece className="fo-cover-dot">
        <HoldMark />
      </Piece>
      {/* The line and the name in one column: the name starts under the line's last line (folio.css, fo-cover-stack). */}
      <div className="fo-cover-stack">
        {c ? (
          <Piece className="fo-cover-line">
            <Opens ctx={ctx} item={c} k={k}>
              <span className={CLAMP[3]}>{c.title}</span>
            </Opens>
          </Piece>
        ) : null}
        <Upright text="Updatr" share={SPINE} className="fo-cover-word" />
      </div>
      <Piece className="fo-cover-no">
        <span>Nº {ctx.issueNo}</span>
      </Piece>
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

/**
 * The fold between a two-screen page's screens (Marcos, 10 Dec: "text
 * shouldn't be cut by the circle menu"): the text stays one flow, but its
 * lines step over a band from where the first screen's foot starts (the
 * round key's place) to where the second screen's text begins, as a page
 * turns mid-sentence. Two floats make it: a thin one as tall as the way down
 * to the fold from where it stands, and under it one the text's width and the
 * band's height (folio.css, "the fold"). A float can't stand higher than one
 * before it, so with a drop capital they go after it, in its paragraph, after
 * the first word (`dropped`); else at the head of the text. Where the thin one
 * stands is measured, without the pieces' entrance transforms.
 */
function useFold(page: RefObject<HTMLElement | null>, on: boolean) {
  const to = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    const p = page.current;
    if (!on || !p) return;
    const measure = () => {
      let y = 0;
      for (let e: HTMLElement | null = to.current; e && e !== p; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      setAt(Math.round(y));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(p);
    measure();
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [page, on]);
  if (!on) return null;
  return (
    <>
      <span ref={to} aria-hidden className="fo-fold-to" style={at === null ? undefined : { height: `max(0px, calc(var(--page-h, 100svh) - var(--hy-foot) - ${at}px))` }} />
      <span aria-hidden className="fo-fold" />
    </>
  );
}

/** A drop-capped paragraph with the fold after its first word (see useFold). */
function dropped(text: string, fold: ReactNode) {
  if (!fold) return text;
  const i = text.indexOf(" ");
  return i < 0 ? (
    <>
      {text}
      {fold}
    </>
  ) : (
    <>
      {text.slice(0, i)}
      {fold}
      {text.slice(i)}
    </>
  );
}

/**
 * How many screens a piece's page takes: one, or two when it has more to say
 * than one holds. Never a part of one, so every slide lands on a whole screen.
 * The quiet cut's type is larger and its margins wider, so its two pages start
 * sooner (lib/updatr/layout.mjs, QUIET_TWO).
 */
const screensOf = (item: Item) => (wordsOf(item) > (CUT === "quiet" ? QUIET_TWO : 1300) ? 2 : 1);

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
  const fold = useFold(page, !!two);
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
  if (layout === "bleed" && CUT !== "quiet")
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
        <motion.div ref={fill} {...tap} className={`fo-bleed-body fo-fill fo-tap ${two ? "fo-fold-flow" : ""} ${clipped ? "fo-clipped" : ""}`} style={{ opacity: words }}>
          {first ? null : fold}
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
              <p className="fo-text fo-drop">{dropped(first, fold)}</p>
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
  // The quiet cut's piece (Marcos, 11 Dec: "Like this one on 01. It was two pages. More breathing room tho"). On two
  // pages, a small picture above the text, which runs as one flow over both screens, so the fold falls between lines
  // (Marcos, 11 Dec: "Long form articles (the two pages ones), look better with a small image above the text not with
  // the side image approach, that one keep it for single page sometimes"). On one page, the picture set in from the
  // margin with the text running round it and on under it, standing over a room the flow keeps for it, outside the
  // words' fade.
  if (CUT === "quiet")
    return (
      <div ref={page} lang="en" className={`fo-page fo-article fo-column fo-q-art ${two ? `${two} fo-q-top` : "fo-q-side"}`} style={slidable} {...judge.bind}>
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
        <div className="fo-q-art-body">
          <Piece className="fo-q-art-plate">{plate}</Piece>
          <motion.div ref={fill} {...tap} className={`fo-column-rest fo-fill fo-tap ${two ? "fo-fold-flow" : ""} ${clipped ? "fo-clipped" : ""}`} style={{ opacity: words }}>
            {two ? null : <span aria-hidden className="fo-q-art-room" />}
            {first ? (
              <Piece>
                <p className="fo-text fo-drop">{dropped(first, fold)}</p>
              </Piece>
            ) : (
              fold
            )}
            {rest.map((p, i) => (
              <Piece key={i}>
                <p className="fo-text">{blockOf(p).text}</p>
              </Piece>
            ))}
          </motion.div>
        </div>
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
      <motion.div ref={fill} {...tap} className={`fo-column-rest fo-fill fo-tap ${two ? "fo-fold-flow" : ""} ${clipped ? "fo-clipped" : ""}`} style={{ opacity: words }}>
        {fold}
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
  const fold = useFold(page, true);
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
        className={`fo-reading-body fo-fill fo-tap fo-fold-flow ${roundup ? "fo-roundup" : ""} ${clipped ? "fo-clipped" : ""}`}
      >
        {firstText < 0 ? fold : null}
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
                <p className={`fo-text ${drop ? "fo-drop" : ""}`}>{drop ? dropped(b.text, fold) : b.text}</p>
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
 * and its standfirst. One screen. Turned round (`mirror`), the plate is off
 * the left edge and the name up the right margin.
 */
function Single({ ctx, item, folio, label, right, n, mirror = false }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; n: number; mirror?: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `f-one-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  return (
    <div ref={page} className={`fo-page fo-single ${mirror ? "fo-flip" : ""}`} style={slidable} {...judge.bind}>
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
          {/* The quiet cut has the room for the summary (lib/updatr/summary.ts). */}
          {CUT === "quiet" ? (
            <Piece>
              <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-tap fo-q-sum ${CLAMP[5]}`} style={{ opacity: words }}>
                {summaryOf(item)}
              </motion.p>
            </Piece>
          ) : item.dek ? (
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

/* ---------- the mosaic: video previews, one with more room ---------- */

/** A tile's place on the mosaic's grid of three by three: column, row, and how many of each it spans. */
type Rect = readonly [number, number, number, number];

/**
 * The mosaics (Marcos, 10 Dec, after a mosaic of Ryujin's: "Play with the
 * layout of the galleries a bit more. Like this. Some ought to have more
 * room, and smaller ... No text just the video preview"): each a big tile and
 * smaller ones, all nine cells taken, the first the big one. The planner
 * picks one by the issue's seed and may turn it round (lib/updatr/layout.mjs).
 */
const MOSAICS: Record<number, Rect[][]> = {
  5: [
    [[0, 0, 2, 2], [2, 0, 1, 2], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1]],
    [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1], [0, 2, 1, 1], [1, 2, 2, 1]],
    [[0, 1, 2, 2], [0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [2, 1, 1, 2]],
  ],
  6: [
    [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1]],
    [[0, 1, 2, 2], [0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [2, 1, 1, 1], [2, 2, 1, 1]],
  ],
};

/** The open tile's share of the mosaic's width (by how many columns it spans), and of its height (by rows). */
const ROOM = { 1: 0.6, 2: 0.74, 3: 1 } as const;

/** The three tracks' shares while the tile at `rect` is open: its tracks take its room, the others share the rest. */
function roomOf(start: number, span: number) {
  const mine = ROOM[span as 1 | 2 | 3] / span;
  const rest = span === 3 ? 0 : (1 - ROOM[span as 1 | 2 | 3]) / (3 - span);
  return [0, 1, 2].map((t) => (t >= start && t < start + span ? mine : rest));
}

/** A tile: the video's still, rolling in place while open (a trailer's paper does the same); a tap brings it forward, open it opens. */
function Tile({ ctx, item, k, rect, open, here, roll, onForward }: { ctx: Ctx; item: Item; k: string; rect: Rect; open: boolean; here: boolean; roll: Roll; onForward: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const piece = usePiece(box);
  const calm = useReducedMotion();
  const away = ctx.away(k);
  const mode = roll && !calm && !PREVIEW && item.video ? (away ? "prime" : roll) : null;
  const clock = useRef({ played: 0, duration: 0 });
  useStay(item, open && here && !away, (s) => Math.max(clock.current.duration > 0 ? clock.current.played / clock.current.duration : 0, s / 30));
  const [c, r, cs, rs] = rect;
  return (
    <motion.div
      ref={box}
      data-piece=""
      className="fo-tile"
      style={{ ...piece, gridColumn: `${c + 1} / span ${cs}`, gridRow: `${r + 1} / span ${rs}` }}
    >
      <div className="fo-plate absolute inset-0">
        <Pic ctx={ctx} item={item} k={k} still />
        {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
      </div>
      {item.video ? <PlayKey ctx={ctx} item={item} k={k} shown={open} className="fo-plate-key" /> : null}
      {open ? null : <button type="button" aria-expanded={false} aria-label={`Bring forward: ${item.title}`} onClick={onForward} className="absolute inset-0 z-[2]" />}
    </motion.div>
  );
}

/**
 * Video previews and nothing else on the page but its rail: one tile with
 * more room, the others smaller around it. A tap on another gives it the
 * room: the grid's own tracks move over on the papers' spring, so every tile
 * is the same element taking a new shape (the plates' sheet does the same);
 * the open one rolls in place, and a tap on it opens it playing.
 */
function Mosaic({ ctx, items, folio, label, right, shape, mirror, boot }: { ctx: Ctx; items: Item[]; folio: string; label: string; right: string; shape: number; mirror: boolean; boot: boolean }) {
  const { page, root, here, open, setOpen } = useOpen();
  const { rollOf, choose } = useRolls(items, page, root, here, boot);
  const calm = useReducedMotion();
  const set = MOSAICS[items.length] ?? MOSAICS[6];
  const rects = set[shape % set.length].slice(0, items.length).map(([c, r, cs, rs]) => [mirror ? 3 - c - cs : c, r, cs, rs] as Rect);
  const at = (i: number) => ({ cols: roomOf(rects[i][0], rects[i][2]), rows: roomOf(rects[i][1], rects[i][3]) });
  const start = at(0);
  const c0 = useMotionValue(start.cols[0]);
  const c1 = useMotionValue(start.cols[1]);
  const c2 = useMotionValue(start.cols[2]);
  const r0 = useMotionValue(start.rows[0]);
  const r1 = useMotionValue(start.rows[1]);
  const r2 = useMotionValue(start.rows[2]);
  const cols = useMotionTemplate`minmax(0, ${c0}fr) minmax(0, ${c1}fr) minmax(0, ${c2}fr)`;
  const rows = useMotionTemplate`minmax(0, ${r0}fr) minmax(0, ${r1}fr) minmax(0, ${r2}fr)`;
  const select = (i: number, pace: Pace) => {
    setOpen(i);
    const to = at(i);
    const pairs = [
      [c0, to.cols[0]],
      [c1, to.cols[1]],
      [c2, to.cols[2]],
      [r0, to.rows[0]],
      [r1, to.rows[1]],
      [r2, to.rows[2]],
    ] as const;
    for (const [v, x] of pairs) {
      if (calm || pace === "now") v.jump(x);
      else animate(v, x, paceOf(pace));
    }
  };
  useUpr(items.length, open, (i, now) => select(i, now ? "now" : "upr"));
  return (
    <div ref={page} className="fo-page fo-mosaic">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <motion.div className="fo-mosaic-grid" style={{ gridTemplateColumns: cols, gridTemplateRows: rows }}>
        {items.map((item, i) => (
          <Tile
            key={item.id}
            ctx={ctx}
            item={item}
            k={`f-tile-${item.id}`}
            rect={rects[i]}
            open={i === open}
            here={here}
            roll={rollOf(i)}
            onForward={() => {
              haptic.select();
              select(i, "tap");
              choose(i);
              recordForward(item);
            }}
          />
        ))}
      </motion.div>
    </div>
  );
}

/* ---------- a column in capitals beside a tall picture ---------- */

/**
 * One piece as a column of capitals, justified, beside a tall picture off the
 * page's edge (after a page of a fashion book): what it is, its title, a
 * rule, and its words in small capitals as far as the column goes, cut there
 * and fading; the rest is in its post. Turned round, the picture is on the
 * right.
 */
function Caps({ ctx, item, folio, label, right, mirror }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; mirror: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const clipped = useClipped(fill);
  const k = `f-caps-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  const text = textOf(item)
    .filter((p) => !isCredit(p))
    .map((p) => blockOf(p).text);
  return (
    <div ref={page} lang="en" className={`fo-page fo-caps ${mirror ? "fo-flip" : ""}`} style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <Piece className="fo-caps-plate">
        <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />
      </Piece>
      <div className="fo-caps-col">
        <Piece>
          <Kick what={item.source ?? whatOf(ctx, item)} when={whenOf(item)} wrap out={judge.out} className="text-ink-soft" />
        </Piece>
        <Piece className="mt-3">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className={`fo-title fo-t5 ${CLAMP[5]}`}>
              <FlapWords text={item.title} out={judge.out} />
            </h2>
          </Opens>
        </Piece>
        <Piece draw className="fo-caps-rule" />
        <motion.div ref={fill} {...tapOpen(ctx, item, k, judge)} className={`fo-fill fo-tap ${clipped ? "fo-clipped" : ""}`} style={{ opacity: words }}>
          {text.map((p, i) => (
            <Piece key={i}>
              <p className="fo-capstext">{p}</p>
            </Piece>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

/* ---------- a name cut into its syllables ---------- */

/** Two letters read as one sound: never cut between them. */
const DIGRAPH = /^(TH|CH|SH|PH|GH|CK|QU|WH)/;
const VOWEL = /[AEIOUYÁÉÍÓÚÀÈÌÒÙÄËÏÖÜÂÊÎÔÛ]/;

/** Where a word can be cut: before a consonant that opens a syllable (MA·RA·THON, FIGH·TER, BATTLE·FIELD). */
function cutsOf(word: string) {
  const units: string[] = [];
  for (let i = 0; i < word.length; ) {
    const two = DIGRAPH.exec(word.slice(i));
    const u = two ? two[0] : word[i];
    units.push(u);
    i += u.length;
  }
  const v = units.map((u) => VOWEL.test(u[0]) && u !== "QU");
  const at: number[] = [];
  let pos = 0;
  for (let i = 0; i < units.length; i++) {
    if (i >= 1 && i < units.length - 1) {
      // A vowel, then a consonant before a vowel: the consonant opens the next one.
      if (v[i - 1] && !v[i] && v[i + 1]) at.push(pos);
      // Two consonants between vowels: cut between them.
      if (i >= 2 && v[i - 2] && !v[i - 1] && !v[i] && v[i + 1]) at.push(pos);
    }
    pos += units[i].length;
  }
  return [...new Set(at)].filter((p) => p >= 2 && p <= word.length - 2);
}

/** A word in `parts` pieces, each cut nearest its even share. */
function cutWord(word: string, parts: number) {
  const at = cutsOf(word);
  const out: string[] = [];
  let from = 0;
  for (let k = 1; k < parts; k++) {
    const ideal = (word.length * k) / parts;
    const fits = at.filter((p) => p > from + 1);
    if (!fits.length) break;
    const p = fits.reduce((a, b) => (Math.abs(b - ideal) < Math.abs(a - ideal) || (Math.abs(b - ideal) === Math.abs(a - ideal) && b > a) ? b : a));
    out.push(word.slice(from, p));
    from = p;
  }
  out.push(word.slice(from));
  return out;
}

/**
 * A name as lines for the name page (after a grid of posters that cut their
 * words into syllables): a word to a line, a long one cut in two or three,
 * a number kept with the word before it; three lines at most.
 */
function linesOf(name: string) {
  const words = name.toUpperCase().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (const w of words) {
    if (lines.length && (/^\d+$/.test(w) || w.length <= 2)) lines[lines.length - 1] += ` ${w}`;
    else lines.push(w);
  }
  for (let guard = 0; guard < 3 && lines.length < 3; guard++) {
    const longest = lines.reduce((a, b, i) => (b.replace(/ .*/, "").length > lines[a].replace(/ .*/, "").length ? i : a), 0);
    const [head, ...tail] = lines[longest].split(" ");
    if (head.length < 7) break;
    const parts = head.length >= 12 && lines.length === 1 ? 3 : 2;
    const cut = cutWord(head, parts);
    if (cut.length < 2) break;
    cut[cut.length - 1] = [cut[cut.length - 1], ...tail].join(" ");
    lines.splice(longest, 1, ...cut);
  }
  return lines.slice(0, 3);
}

/** A game's name, as its own title starts with it: the longest of its tags that opens the title (Gran Turismo 7, Helldivers 2, Tiny Bookshop). */
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
function nameOf(item: Item) {
  const words = item.title.split(/\s+/);
  let best = "";
  for (const tag of item.tags ?? []) {
    const t = flat(tag);
    if (t.length < 4) continue;
    for (let n = 1; n <= Math.min(4, words.length); n++) {
      const lead = words.slice(0, n).join(" ").replace(/[:,'’].*$/, "");
      if (flat(lead) === t && lead.length > best.length) best = lead;
    }
  }
  const letters = best.replace(/[^A-Za-z]/g, "").length;
  return letters >= 4 && letters <= 16 && best.split(/\s+/).length <= 3 ? best : undefined;
}

/**
 * Lines that each run the width of their box, the shorter ones set larger,
 * never more than twice the size of the smallest and all of them never
 * taller than the box: measured at 100px, again once the face is in.
 */
function Fitted({ lines, className = "" }: { lines: string[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const spans = useRef<(HTMLSpanElement | null)[]>([]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      const wide = el.clientWidth;
      const tall = el.clientHeight;
      const ws = spans.current.map((s) => {
        if (!s) return 0;
        s.style.fontSize = "100px";
        return s.offsetWidth;
      });
      if (!wide || !tall || ws.some((w) => !w)) return;
      let sizes = ws.map((w) => (wide * 100) / w);
      const least = Math.min(...sizes);
      sizes = sizes.map((s) => Math.min(s, least * 2));
      const sum = sizes.reduce((a, b) => a + b, 0) * 0.84;
      const k = sum > tall ? tall / sum : 1;
      spans.current.forEach((s, i) => {
        if (s) s.style.fontSize = `${Math.floor(sizes[i] * k * 10) / 10}px`;
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [lines]);
  return (
    <div ref={box} className={`fo-fitted ${className}`}>
      {lines.map((l, i) => (
        <Piece key={i}>
          <span
            ref={(el) => {
              spans.current[i] = el;
            }}
            className="fo-fitted-line"
          >
            {l}
          </span>
        </Piece>
      ))}
    </div>
  );
}

/**
 * The name page: a game's name cut into its syllables and set as large as
 * the page takes, line by line, the width of the page; under it its picture,
 * and beside the picture its place in the run as a large figure, what it is
 * and its title. Turned round, the picture is on the left.
 */
function Split({ ctx, item, folio, label, right, n, mirror }: { ctx: Ctx; item: Item; folio: string; label: string; right: string; n: number; mirror: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `f-split-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  const name = nameOf(item) ?? whatOf(ctx, item);
  return (
    <div ref={page} className={`fo-page fo-name ${mirror ? "fo-flip" : ""}`} style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <motion.div className="fo-name-word" style={{ opacity: words }}>
        <Fitted lines={linesOf(name)} />
      </motion.div>
      <div className="fo-name-low">
        <div className="fo-name-words">
          <Piece>
            <motion.span className="fo-numeral fo-numeral-l" style={{ opacity: words }}>
              {String(n).padStart(3, "0")}
            </motion.span>
          </Piece>
          <Piece className="mt-auto">
            <Kick what={whatOf(ctx, item)} when={whenOf(item)} wrap out={judge.out} className="text-ink-soft" />
          </Piece>
          <Piece className="mt-2">
            <Opens ctx={ctx} item={item} k={k}>
              <h2 className={`fo-title fo-t5 ${CLAMP[4]}`}>
                <FlapWords text={item.title} out={judge.out} />
              </h2>
            </Opens>
          </Piece>
        </div>
        <Piece className="fo-name-plate">
          <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />
        </Piece>
      </div>
    </div>
  );
}

/* ---------- bands ---------- */

/** A band: a picture across the page and its line under it; it takes the slide on its own, as a row does. */
function Band({ ctx, item, n, grow }: { ctx: Ctx; item: Item; n: number; grow: number }) {
  const band = useRef<HTMLDivElement>(null);
  const k = `f-band-${item.id}`;
  const judge = useJudge(item, band);
  const words = useGroundOut(judge.out);
  const x = useTransform(judge.out, (v) => -40 * v);
  const opacity = useTransform(judge.out, (v) => 1 - Math.min(1, Math.max(0, (v - 0.04) / 0.76)));
  return (
    <div ref={band} className="fo-band" style={{ ...slidable, flexGrow: grow }} {...judge.bind}>
      <Piece className="fo-band-plate">
        <JudgeKeys judge={judge} />
        <motion.div className="fo-plate absolute inset-0" style={{ x, opacity }}>
          <Pic ctx={ctx} item={item} k={k} />
          <Disliked on={judge.verdict === "dislike"} />
          {item.video ? <PlayKey ctx={ctx} item={item} k={k} className="fo-plate-key" /> : null}
        </motion.div>
      </Piece>
      <Piece className="fo-band-line">
        <Opens ctx={ctx} item={item} k={k} className="fo-band-words">
          <motion.span className="fo-band-no" style={{ opacity: words }}>
            {pad(n)}
          </motion.span>
          <span className="fo-band-title">
            <FlapWords text={item.title} out={judge.out} />
          </span>
        </Opens>
      </Piece>
    </div>
  );
}

/** The bands' heights, by the page's seed: never two of one height in a row. */
const BANDS = [
  [5, 3, 4],
  [3, 5, 4],
  [4, 3, 5],
] as const;

/**
 * Bands (after a story's stacked frames): three pictures across the page,
 * one over the other, each its own height, each with its number and its
 * title on one line under it.
 */
function Bands({ ctx, items, folio, label, right, numbers, shape }: { ctx: Ctx; items: Item[]; folio: string; label: string; right: string; numbers: number[]; shape: number }) {
  const grows = BANDS[shape % BANDS.length];
  return (
    <div className="fo-page fo-bands">
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <div className="fo-band-stack">
        {items.map((item, i) => (
          <Band key={item.id} ctx={ctx} item={item} n={numbers[i]} grow={grows[i % grows.length]} />
        ))}
      </div>
    </div>
  );
}

/* ---------- two columns, offset ---------- */

/** A picture in an offset column, with what it is and its title under it. */
function Cell({ ctx, item, grow }: { ctx: Ctx; item: Item; grow: number }) {
  const cell = useRef<HTMLDivElement>(null);
  const k = `f-cell-${item.id}`;
  const judge = useJudge(item, cell);
  const x = useTransform(judge.out, (v) => -40 * v);
  const opacity = useTransform(judge.out, (v) => 1 - Math.min(1, Math.max(0, (v - 0.04) / 0.76)));
  return (
    <div ref={cell} className="fo-cell" style={{ ...slidable, flexGrow: grow }} {...judge.bind}>
      <Piece className="fo-cell-plate">
        <JudgeKeys judge={judge} />
        <motion.div className="fo-plate absolute inset-0" style={{ x, opacity }}>
          <Pic ctx={ctx} item={item} k={k} />
          <Disliked on={judge.verdict === "dislike"} />
        </motion.div>
      </Piece>
      <Piece className="fo-cell-words">
        <Opens ctx={ctx} item={item} k={k}>
          <span className="hy-kick block truncate text-ink-soft">
            <FlapWords text={item.source ?? whatOf(ctx, item)} out={judge.out} />
          </span>
          <span className={`fo-cell-title ${CLAMP[2]}`}>
            <FlapWords text={item.title} out={judge.out} />
          </span>
        </Opens>
      </Piece>
    </div>
  );
}

/** The month a run of pieces is from, short, for the word in brackets. */
const monthOf = (items: Item[]) => {
  const d = items.map((i) => i.date).find(Boolean);
  return d ? new Date(`${d}T12:00:00Z`).toLocaleString("en", { month: "short", timeZone: "UTC" }) : "";
};

/**
 * Two columns, offset (after a fashion spread's): a big word and the month
 * in brackets over them, the pictures in two columns, one column starting
 * lower, each picture its own height, its source and its title under it.
 * Turned round, the lower column is on the right.
 */
function Masonry({ ctx, items, folio, label, right, mirror }: { ctx: Ctx; items: Item[]; folio: string; label: string; right: string; mirror: boolean }) {
  // The upper column takes the first and the third; the lower, the second and the fourth.
  const upper = items.filter((_, i) => i % 2 === 0);
  const lower = items.filter((_, i) => i % 2 === 1);
  const grows = [5, 4, 3, 5];
  const month = monthOf(items);
  const col = (list: Item[], offset: boolean) => (
    <div className={`fo-masonry-col ${offset ? "fo-masonry-low" : ""}`}>
      {list.map((item) => (
        <Cell key={item.id} ctx={ctx} item={item} grow={grows[items.indexOf(item)]} />
      ))}
    </div>
  );
  return (
    <div className={`fo-page fo-masonry ${mirror ? "fo-flip" : ""}`}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <Piece className="fo-masonry-word">
        <span className="fo-title fo-t8">
          {label}
          {month ? <em className="fo-masonry-month"> ({month})</em> : null}
        </span>
      </Piece>
      <div className="fo-masonry-cols">
        {mirror ? col(upper, false) : col(lower, true)}
        {mirror ? col(lower, true) : col(upper, false)}
      </div>
    </div>
  );
}

/* ---------- a title page ---------- */

/**
 * A long piece's title page (after a novel's): on the paper, centred, whose
 * it is in spaced capitals, its title large, its picture small under it as
 * a vignette, a short rule, its standfirst, and at the foot how long it
 * reads. All of it follows on the page under it.
 */
function TitlePage({ ctx, item, folio, label, right }: { ctx: Ctx; item: Item; folio: string; label: string; right: string }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `f-title-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  const roundup = isRoundup(item.body);
  return (
    <div ref={page} className="fo-page fo-titlepage" style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} right={right} />
      </div>
      <div className="fo-titlepage-body">
        <Piece>
          <motion.span className="fo-titlepage-by" style={{ opacity: words }}>
            {item.source ?? whatOf(ctx, item)}
          </motion.span>
        </Piece>
        <Piece className="mt-6">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className={`fo-title fo-t8 fo-titlepage-title ${CLAMP[5]}`}>
              <FlapWords text={item.title} out={judge.out} />
            </h2>
          </Opens>
        </Piece>
        {item.image ? (
          <Piece className="fo-titlepage-plate">
            <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} keyed={false} />
          </Piece>
        ) : null}
        <Piece draw className="fo-titlepage-rule" />
        {CUT === "quiet" ? (
          <Piece>
            <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-tap fo-q-sum text-center ${CLAMP[4]}`} style={{ opacity: words }}>
              {summaryOf(item)}
            </motion.p>
          </Piece>
        ) : item.dek ? (
          <Piece>
            <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-dek fo-dek-s fo-tap text-center ${CLAMP[3]}`} style={{ opacity: words }}>
              {item.dek}
            </motion.p>
          </Piece>
        ) : null}
      </div>
      <Piece className="fo-titlepage-foot">
        <motion.span style={{ opacity: words }}>
          {roundup ? `${spell(item.body.filter((p) => p.startsWith("## ")).length)} pieces` : `A ${minutesOf(item)} minute read`} · Nº {ctx.issueNo}
        </motion.span>
      </Piece>
    </div>
  );
}

/* ---------- the pages ---------- */

/** Where a page's pieces sit in their run: one place, a run of places, or a few. */
function placesOf(nums: number[], of: number) {
  const s = [...nums].sort((a, b) => a - b);
  const run = s.every((n, i) => !i || n === s[i - 1] + 1);
  const at = s.length === 1 ? pad(s[0]) : run || s.length > 3 ? `${pad(s[0])}–${pad(s[s.length - 1])}` : s.map(pad).join(" · ");
  return `${at} / ${pad(of)}`;
}

/** Words a part's name never ends on. */
const LOOSE = new Set(["a", "an", "and", "the", "of", "to", "in", "on", "for", "with", "at", "by", "from", "is", "its"]);

/**
 * A part's name in the contents: its lead's, short (Street Fighter 6, Gran
 * Turismo 7, The Simpsons): a game's name when its title opens with one,
 * else its title up to a dash or a colon, as many words as fit in twenty
 * letters.
 */
function shortOf(item: Item) {
  const name = nameOf(item);
  if (name) return name;
  const words = item.title.split(/\s[–—-]\s|:\s/)[0].split(/\s+/);
  const out: string[] = [];
  for (const w of words) {
    if ([...out, w].join(" ").length > 20) break;
    out.push(w);
  }
  // Cut short, it ends on a name, not on a small word (The Simpsons, not The Simpsons vs.).
  const cut = out.length < words.length;
  const loose = (w: string) => LOOSE.has(w.toLowerCase()) || (cut && (/^[a-z]/.test(w) || /\.$/.test(w)));
  while (out.length > (cut ? 2 : 1) && loose(out[out.length - 1])) out.pop();
  return out.join(" ") || words[0];
}

/** Each pool's name on its rail. */
const LABEL: Record<string, string> = {
  video: "Trailers",
  screen: "Film & TV",
  short: "Shorts",
  story: "Latest",
  mag: "Featured",
  look: "Wardrobe",
  shoot: "Photoshoots",
};

/** What its slot starts with, for a pool on a sheet (its pictures' keys). */
const SLOT: Record<string, string> = { story: "h-week", mag: "h-featured", look: "h-wardrobe", shoot: "h-shoots", short: "h-short" };

/**
 * Another cut of the run (lib/updatr/lab.ts, CUT): the layouts it deals from,
 * the most a page takes when nothing else will, what has no picture dealt as
 * pieces of its own (not hyperion's one page of briefs), and its own pages
 * (`lay`, for a layout folio doesn't draw).
 */
export type Cut = {
  layouts: typeof LAYOUTS;
  most: number;
  /** A page of a layout folio doesn't draw: its pieces, which way it faces, their places in their run, its pool's name. */
  lay: (p: { layout: string; items: Item[]; mirror: boolean; numbers: number[]; label: string }) => Spec["render"] | undefined;
};

/**
 * The run after the front pages, as s2 lays it (lib/updatr/layout.mjs): the
 * issue dealt as cards, a pool for each kind, and a page a time, each the
 * layout its stories fit and the pages around it leave room for (Marcos, 10
 * Dec: "most deliberate, some random"). The kinds take turns, so the run is
 * parts that mix them (Marcos, 10 Dec: "main feed actually display dotted
 * sections that don't have that much in common so we mix the layout"): each
 * part's first page is its line in the contents, a bead on the circle menu's
 * line.
 */
function braid(ctx: Ctx, briefs?: Spec, cut?: Cut): Spec[] {
  const { issue } = ctx;
  const byId = new Map<string, Item>();
  const cards = (pool: string, items: Item[]): Card[] =>
    items.map((i) => {
      byId.set(i.id, i);
      const words = pool === "video" || pool === "screen" ? (i.about ?? i.body.filter((p) => !isCredit(p)).join(" ")).length : wordsOf(i);
      return {
        id: i.id,
        pool,
        image: !!(i.image || i.video),
        video: !!i.video,
        words,
        name: pool === "story" ? nameOf(i) : undefined,
        rich: !!i.image && i.body.length >= 2 && wordsOf(i) >= 320,
        long: i.body.length >= 2 && sectionOf(i),
        group: pool === "mag" ? i.source : i.franchise,
      };
    });
  const pools: Record<string, Card[]> = {
    video: cards("video", issue.reels),
    screen: cards("screen", issue.screen),
    short: cards("short", issue.shorts),
    story: cards("story", issue.week),
    mag: cards("mag", issue.featured),
    look: cards("look", issue.wardrobe),
    shoot: cards("shoot", issue.shoots),
    // The cut deals each brief as a piece; folio lays hyperion's page of them.
    brief: cut ? cards("brief", issue.briefs.filter((i) => !issue.reels.includes(i))) : briefs ? [{ id: "briefs", pool: "brief" }] : [],
  };
  const totals = Object.fromEntries(Object.entries(pools).map(([k, v]) => [k, v.length]));
  const placeOf = new Map(Object.values(pools).flatMap((list) => list.map((c, i) => [c.id, i + 1] as const)));
  const laid = plan(pools, { seed: `${ctx.issueNo}:${issue.cover?.id ?? ""}`, layouts: cut?.layouts, most: cut?.most });
  const out: Spec[] = [];
  const seen: Record<string, number> = {};
  let booted = false;
  for (const p of laid) {
    const items = p.ids.map((id) => byId.get(id)).filter((i): i is Item => !!i);
    const lead = items[0];
    const n = (seen[p.layout] = (seen[p.layout] ?? 0) + 1) - 1;
    const right = placesOf(
      p.ids.map((id) => placeOf.get(id) ?? 1),
      totals[p.pool] ?? 1,
    );
    const long = p.layout === "article" || p.layout === "spread" || p.layout === "title";
    const label = long && p.pool === "story" ? "Story" : (LABEL[p.pool] ?? (p.pool === "brief" ? "Briefs" : "Latest"));
    const entry = p.opens ? { label: lead ? shortOf(lead) : label, title: `${roman(p.part + 1)} · ${lead?.title ?? label}` } : undefined;
    const id = `${p.layout}-${p.ids[0]}`;
    const video = p.layout === "reel" || p.layout === "mosaic" || p.layout === "papers" || p.layout === "duo" || p.layout === "shorts" || (p.layout === "trio" && p.pool === "short");
    const boot = video && !booted;
    if (boot) booted = true;
    // Its layout's name on the page, for the checks (and a look's own styles).
    const page = (render: Spec["render"], extra: Partial<Spec> = {}): Spec => ({ id, name: label, tab: "latest", entry, className: `fo-l-${p.layout}${p.mirror ? " fo-l-flip" : ""}`, render, ...extra });
    if (p.layout === "briefs") {
      if (briefs) out.push({ ...briefs, entry: p.opens ? { label: "Briefs", title: `${roman(p.part + 1)} · Briefs` } : undefined });
      continue;
    }
    if (!lead) continue;
    const own = cut?.lay({ layout: p.layout, items, mirror: p.mirror, numbers: p.ids.map((i) => placeOf.get(i) ?? 1), label });
    if (own) {
      out.push(page(own));
      continue;
    }
    switch (p.layout) {
      case "reel":
        out.push(page((folio) => <Reel ctx={ctx} item={lead} folio={folio} label={label} right={right} boot={boot} />));
        break;
      case "mosaic":
        out.push(page((folio) => <Mosaic ctx={ctx} items={items} folio={folio} label={label} right={right} shape={n} mirror={p.mirror} boot={boot} />));
        break;
      case "papers":
      case "duo":
        out.push(page((folio) => <TrailersPage ctx={ctx} items={items} folio={folio} label={label} rail={right} boot={boot} />));
        break;
      case "shorts":
      case "rack":
      case "trio": {
        const shorts = p.pool === "short";
        out.push(
          page((folio) => <PlatesPage ctx={ctx} items={items} folio={folio} label={label} rail={right} slot={SLOT[p.pool]} columns by={shorts} spines={shorts} boot={boot} />),
        );
        break;
      }
      case "plates":
        out.push(page((folio) => <PlatesPage ctx={ctx} items={items} folio={folio} label={label} rail={right} slot={SLOT[p.pool]} />));
        break;
      case "bands":
        out.push(page((folio) => <Bands ctx={ctx} items={items} folio={folio} label={label} right={right} numbers={p.ids.map((i) => placeOf.get(i) ?? 1)} shape={n} />));
        break;
      case "masonry":
        out.push(page((folio) => <Masonry ctx={ctx} items={items} folio={folio} label={label} right={right} mirror={p.mirror} />));
        break;
      case "single":
        out.push(page((folio) => <Single ctx={ctx} item={lead} folio={folio} label={label} right={right} n={placeOf.get(lead.id) ?? 1} mirror={p.mirror} />));
        break;
      case "caps":
        out.push(page((folio) => <Caps ctx={ctx} item={lead} folio={folio} label={label} right={right} mirror={p.mirror} />));
        break;
      case "split":
        out.push(page((folio) => <Split ctx={ctx} item={lead} folio={folio} label={label} right={right} n={placeOf.get(lead.id) ?? 1} mirror={p.mirror} />));
        break;
      case "list":
        out.push(page((folio) => <List ctx={ctx} items={items} folio={folio} label={label} right={right} numbers={p.ids.map((i) => placeOf.get(i) ?? 1)} />));
        break;
      // The quiet cut's one-page piece, its picture beside the text (lib/updatr/layout.mjs, QUIET_LAYOUTS.aside).
      case "aside":
        out.push(page((folio) => <Article ctx={ctx} item={lead} folio={folio} label={label} right={right} layout="column" />));
        break;
      case "article": {
        const layout = n % 2 ? "bleed" : "column";
        out.push(page((folio) => <Article ctx={ctx} item={lead} folio={folio} label={label} right={right} layout={layout} />, { screens: screensOf(lead) === 2 ? 2 : undefined }));
        break;
      }
      case "spread":
      case "title":
        out.push(
          page((folio) => (p.layout === "spread" ? <Spread ctx={ctx} item={lead} folio={folio} label={label} right={right} /> : <TitlePage ctx={ctx} item={lead} folio={folio} label={label} right={right} />)),
          { id: `${id}-read`, name: label, tab: "latest", screens: 2, render: (folio) => <Reading ctx={ctx} item={lead} folio={folio} label={label} right={right} /> },
        );
        break;
    }
  }
  // The bar's Latest key lands on the run's first page.
  if (out.length && !out.some((s) => s.id === "latest")) out[0] = { ...out[0], id: "latest" };
  return out;
}

/** What hyperion lays that the braid lays again, its own way. */
const BRAIDED = new Set(["Wardrobe", "Featured", "Photoshoots", "Latest", "Trailers", "Shorts", "Film & TV", "Briefs"]);

export function folioPages(ctx: Ctx, cut?: Cut): Spec[] {
  const pages = hyperionPages(ctx);
  const front: Spec[] = [];
  let briefs: Spec | undefined;
  for (const p of pages) {
    // What the reader saved and the two weeks of editions are above the cover, in the sheet its pull brings down (components/updatr/Saved.tsx).
    if (p.id === "top") front.push({ ...p, className: undefined, render: (folio) => <Cover ctx={ctx} folio={folio} /> });
    else if (p.id === "briefs") briefs = cut ? undefined : { ...p, entry: undefined };
    else if (!BRAIDED.has(p.name)) front.push(p);
  }
  return [...front, ...braid(ctx, briefs, cut)];
}
