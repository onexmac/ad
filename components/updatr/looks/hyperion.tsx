"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Cover, type Franchise, type Item, type NextUp, type Video } from "@/data/updatr/types";
import { MONTHS, countdown, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { isReel, stillOf } from "@/lib/updatr/issue";
import { Arrow } from "../Arrow";
import { TurnMark } from "../TurnMark";
import { usePageProgress } from "../Pages";
import { PlayGlyph } from "../Detail";
import { PressLike } from "../PressLike";
import { useFrame } from "../Frame";
import { LD_WAIT, onLoaded } from "@/components/loading/gate";
import { PREVIEW } from "@/lib/updatr/lab";
import { likelihood, recordForward } from "@/lib/updatr/taste";
import { glanceSeconds, useStay } from "@/lib/updatr/telemetry";
import { FlapText } from "@/components/noticss/b/Flap";
import { HoldImage } from "../HoldImage";
import { Disliked, FlapWords, JudgeKeys, useGlitch, useGroundOut, useJudge } from "../Judge";
import { FILL, LOCK, PaperStill, Papers, Pic, Piece, paceOf, usePiece, usePosterWhen, useUpr, whenLabel, type Ctx, type Pace, type Spec } from "./kit";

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
 * (lib/updatr/issue.ts): the page that has none (the briefs) is type on a
 * flat ground.
 *
 * One open thing (Marcos, 6 Dec, of the papers: "I love how dynamic this ui
 * feels here. That's what I'm looking for."): on a page that holds several
 * things one is open and the rest give way. A tap on another brings it
 * forward, the page reflowing around it on a spring; a tap on the open one
 * opens it. The open one carries the page's accent and the page's status
 * line says what it is. Papers do it in a stack, a sheet of plates across
 * the page ("the open thing", below).
 *
 * A video is part of its story (Marcos, 6 Dec: "it shows that you add video
 * options later"): a story with one carries its key wherever it sits, and
 * there is no index of videos. What is only a video (the channels' trailers)
 * is a playlist, and the playlists come between the week's sheets, never as
 * a section after them.
 *
 * The issue reads in three movements, and a page's ground says which one it
 * is in, never alternating page by page (Marcos, 6 Dec: "Re arrange them. It
 * looks all over the place."):
 * - the issue, on black: the cover, which is the first page, the followed
 *   games' next seasons as cards on the page it faces, the well (the
 *   dossier, the wardrobe), then the week as one run, two
 *   sheets and a playlist in turn (Latest, Trailers). There are no
 *   pages of picks (Marcos, 6 Dec: "remove for you"): the reader's own and
 *   the radar's share the sheets, three to seven (lib/updatr/issue.ts, braid);
 * - the calendar, on the blue-grey: the dates;
 * - type on the light ground: the briefs (which close the week's news), and
 *   the back matter the shell adds (Watching, the archive, the colophon).
 * The feature closes the issue: its last page of its own, after the dates and
 * before the back matter (Marcos, 7 Dec: "Put the feature section at the
 * bottom of the issue").
 *
 * The index is not a page (Marcos, 7 Dec: "No index on updatr main, it lives
 * when the user press the box"): the week in a sentence and the contents grow
 * out of the bottom bar's square, which slides out into the bar and pops up
 * into them (HyIndex, components/updatr/BottomBar.tsx).
 *
 * Set by the book:
 * - Sizes are the eight steps of the sheet's scale (hy-t1 … hy-t8), spaces
 *   multiples of its unit; none is written here.
 * - The accent marks what a page has open: the open paper or plate and its
 *   video's key, the feature's block, the count; and the app's own mark on
 *   the cover. Nothing else is red.
 * - A number is a folio (the rail's ring, the index's tabs) or a place in a
 *   run of pages (01 / 04). Plates and papers are not numbered.
 * - One caption line everywhere (Kick): CODE — Kind · when. A picture or a
 *   block that opens an article ends it with the drawn arrow; a closed thing
 *   with a video ends it with the small play mark; a list's rows carry
 *   neither.
 * - No title is cut: each is sized for its place by its length (fit), and a
 *   page takes fewer things rather than shorter titles.
 * - Nothing jumps: a caption keeps its width while its plate changes shape,
 *   so its lines never break anew (zero jerks).
 *
 * Nothing scrolls sideways: what shares a place is Papers, a sheet, or cards
 * that cover the page (the next seasons).
 *
 * A page builds itself (kit.tsx, pieces; Marcos, 6 Dec: "Piece by piece.";
 * 7 Dec: "the idea was vertical ... Grow fade in pop slide up"): what stands
 * on it are pieces (each part of its rail, a picture, a plate, a paper, a
 * block, a key, a row), and as the page comes up each grows out of a fade as
 * it slides up into its place and pops there, row by row down the page,
 * while the page before it comes apart upward. A piece is a flat thing that
 * stands on the page's ground. What a page's lines and grounds are stays
 * put: only what stands on them moves.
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
 * The wordmark, as wide as the page between its margins. A face's width is
 * its own, so the size is measured: the word is set at its size in the sheet
 * (hy-mast) and then scaled to its line.
 */
function Mast() {
  const line = useRef<HTMLHeadingElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = line.current;
    const w = word.current;
    if (!el || !w) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      w.style.fontSize = "";
      const set = parseFloat(getComputedStyle(w).fontSize);
      // Its width as it is laid out, whatever is moving it.
      const wide = w.offsetWidth;
      if (set && wide && el.clientWidth) w.style.fontSize = `${Math.floor(((set * el.clientWidth) / wide) * 10) / 10}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // Again once its face is in: until then it is measured in the fallback's.
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, []);
  return (
    <h1 ref={line} className="hy-caps hy-mast">
      <span ref={word} className="inline-block whitespace-nowrap">
        Updatr
      </span>
    </h1>
  );
}

/**
 * The cover's clip (scripts/updatr/cover.mjs): a few seconds of the cover
 * story's trailer, slowed and swung back and forth, in colour as it is
 * served (Marcos, 8 Dec: "let's put color on the cover video"). It is the page's picture and nothing on it is pressed: it runs
 * muted, only while its page is the one on screen, and where a clip may not
 * start by itself (low power, less motion) its still stands in its place.
 *
 * It loads on the loading screen (Marcos, 8 Dec: "cover video has to load on
 * the loading screen"): it starts as it mounts, under the loading bar, and
 * holds the bar (`LD_WAIT`, components/loading/gate.ts) until it can play,
 * or until it is clear it won't (then its still is the picture). Starting
 * it, not only preloading it: iOS fetches a clip's frames only once it plays.
 */
function CoverClip({ clip }: { clip: Cover }) {
  const video = useRef<HTMLVideoElement>(null);
  const here = useInView(video, { root: useFrame(), amount: 0.5 });
  const calm = useReducedMotion();
  const shown = useRef(here);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const done = () => {
      v.removeAttribute(LD_WAIT);
      if (!shown.current) v.pause();
    };
    if (calm) return done();
    // Set here too: a clip plays by itself only when the element itself is muted.
    v.muted = true;
    // Playing means it has its frames; refused (low power) or failed, its still stands in. Either way the bar may go.
    // (Not `canplay`: the clip starts loading from the server's page, and may be ready before this runs.)
    v.play().then(done, done);
  }, [calm]);
  useEffect(() => {
    shown.current = here;
    const v = video.current;
    // Still loading under the bar: it keeps going whatever is on screen.
    if (!v || v.hasAttribute(LD_WAIT)) return;
    if (!here || calm) return v.pause();
    v.muted = true;
    v.play().catch(() => {});
  }, [here, calm]);
  const wait = { [LD_WAIT]: "" };
  return <video ref={video} {...wait} src={clip.clip} poster={clip.still} muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" aria-hidden tabIndex={-1} className="hy-clip" />;
}

/**
 * A page's head, in the same place on every page: its number in a ring, its
 * name, a hairline to a small square, what it carries. `on`: on a picture.
 * Each is a piece of the page, so the rail builds from what it carries back
 * to its number, the hairline drawn between them.
 */
/*
 * A rail builds as its ring rolls in (Marcos, 7 Dec: "It should be a full
 * circle on the right that starts spinning and then it shows it really was a
 * dashed circle as the rest of the ui grows and the text flaps in out of
 * him"). On its turn the ring turns up whole at the rail's right end, round
 * the hairline's square, and rolls home to the left: it starts turning, runs,
 * and slows into place. The hairline comes out of its middle as it goes, the
 * name flaps in a letter at a time as the ring passes each, and the ring's
 * dashes open as it slows, so it lands the dashed ring it always was; its
 * number flaps in as it lands. What the rail carries at the right flaps in as
 * it sets off. The rest of the page builds meanwhile, and the page's last
 * move may start as soon as the ring sets off. It leaves as any piece does.
 */
/** The roll: how long, and its pace (it gets going, then runs on and slows into place). */
const ROLL = { duration: 0.9, ease: [0.55, 0, 0.2, 1] as const };
/** The ring turns up whole on its turn and waits; it sets off once this much of its page is in, so the start is seen. */
const ROLL_AT = 0.85;
/** Sent back off its page while in view, it rolls back out fast. */
const UNROLL = { duration: 0.3, ease: [0.4, 0, 1, 1] as const };
/** A turn of the ring is this many dashes and gaps; the gaps open between these shares of the roll. */
const DASHES = 12;
const OPEN_FROM = 0.3;
const OPEN_TO = 0.95;
/** Its number flaps in as it lands. */
const NUMBER_AT = [0.86, 0.9];
/** The hairline's square (hy-line::after), the hub the ring turns up round. */
const SQUARE = 7;
const DIGITS = "0123456789";
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function Rail({ n, label, right, on = false }: { n: string; label: string; right?: string; on?: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  // 0: at the right end; 1: home. Off a stage the rail is simply there.
  const roll = useMotionValue(1);
  const appear = useMotionValue(1);
  // Set with no move: the letters land without turning.
  const quiet = useRef(true);
  const shift = useMotionValue(0);
  const radius = useMotionValue(12);
  const lineFrom = useMotionValue(0);
  const lineLong = useMotionValue(0);
  const [at, setAt] = useState<number[]>([]);
  const page = usePageProgress();
  // Waiting at the right end for its page to come in: what stops the wait.
  const wait = useRef<(() => void) | null>(null);
  const style = usePiece(rail, {
    own: {
      place: (there, now) => {
        quiet.current = now;
        wait.current?.();
        wait.current = null;
        if (now) {
          roll.stop();
          roll.jump(there ? 1 : 0);
          appear.jump(there ? 1 : 0);
          return;
        }
        animate(appear, there ? 1 : 0, { type: "spring", ...LOCK });
        if (!there) {
          animate(roll, 0, UNROLL);
          return;
        }
        const go = () => {
          wait.current?.();
          wait.current = null;
          animate(roll, 1, ROLL);
        };
        if (!page || page.get() >= ROLL_AT) return go();
        wait.current = page.on("change", (v) => {
          if (v >= ROLL_AT) go();
        });
      },
      // Upr's last move may start once the ring has set off: they roll together.
      near: () => !wait.current,
    },
  });
  useEffect(() => () => wait.current?.(), []);
  const staged = !!style;
  useLayoutEffect(() => {
    // On a stage it stands off until its turn.
    if (staged) {
      roll.jump(0);
      appear.jump(0);
    }
  }, [staged, roll, appear]);
  useLayoutEffect(() => {
    const box = rail.current;
    const hoop = ring.current;
    const hair = line.current;
    if (!box || !hoop || !hair) return;
    const measure = () => {
      const r = hoop.offsetWidth / 2;
      const home = hoop.offsetLeft + r;
      const start = hair.offsetLeft + hair.offsetWidth - SQUARE / 2;
      const span = Math.max(1, start - home);
      radius.set(r);
      shift.set(start - home);
      lineFrom.set(hair.offsetLeft);
      lineLong.set(hair.offsetWidth);
      // A letter turns once the ring's middle has passed its own.
      const cells = [...(word.current?.querySelectorAll<HTMLElement>("[data-cell]") ?? [])];
      const next = cells.map((c) => Math.max(0, Math.min(1, (start - (c.offsetLeft + c.offsetWidth / 2)) / span)));
      setAt((was) => (was.join() === next.join() ? was : next));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [label, radius, shift, lineFrom, lineLong]);
  const x = useTransform(() => (1 - roll.get()) * shift.get());
  const scale = useTransform(() => 0.7 + 0.3 * appear.get());
  // Rolling: a turn for each length of its rim it travels.
  const rotate = useTransform(() => (((1 - roll.get()) * shift.get()) / radius.get()) * (180 / Math.PI));
  const dash = useTransform(() => {
    const period = (2 * Math.PI * (radius.get() - 0.5)) / DASHES;
    const gap = (period / 2) * smooth(OPEN_FROM, OPEN_TO, roll.get());
    return `${period - gap} ${gap}`;
  });
  // The hairline from the ring's middle to its square, the square always whole.
  const clipPath = useTransform(() => {
    const middle = radius.get() + x.get();
    const cut = Math.max(0, Math.min(lineLong.get() - SQUARE, middle - lineFrom.get()));
    // Its square stands above and below the 1 px line: the cut runs past both.
    return `inset(-${SQUARE}px 0 -${SQUARE}px ${cut}px)`;
  });
  return (
    <motion.div ref={rail} className={`hy-rail relative ${on ? "hy-rail-on" : ""}`} style={style}>
      <motion.span ref={ring} className="hy-folio mono" style={{ x, scale }}>
        <motion.svg className="hy-ring" viewBox="0 0 24 24" aria-hidden style={{ rotate }}>
          <motion.circle cx="12" cy="12" r="11.5" style={{ strokeDasharray: dash }} />
        </motion.svg>
        <Flaps text={n} gate={roll} at={NUMBER_AT} quiet={quiet} flaps={DIGITS} />
      </motion.span>
      <span ref={word} className="hy-wide hy-t2 shrink-0">
        <Flaps text={label} gate={roll} at={at} quiet={quiet} flaps={CAPS} />
      </span>
      <motion.span ref={line} className="hy-line" style={{ clipPath }} />
      {right ? (
        <span className="mono shrink-0 text-ink-soft">
          <Flaps text={right} gate={roll} at={[0.001]} quiet={quiet} flaps={DIGITS} step={16} />
        </span>
      ) : null}
    </motion.div>
  );
}

/**
 * Words that flap in as something passes over them (a rail's ring): letter
 * `i` starts turning once `gate` reaches `at[i]` (the last threshold serves
 * those past the list, `step` ms apart, left to right) and is blank while
 * `gate` is below it. Set `quiet` and the letters land without turning; with
 * reduced motion they always do. Each letter keeps its cell, so nothing
 * shifts (FlapText, the same board).
 */
function Flaps({ text, gate, at, quiet, flaps, step = 0 }: { text: string; gate: MotionValue<number>; at: number[]; quiet: { current: boolean }; flaps: string; step?: number }) {
  const chars = [...text];
  const [glyphs, setGlyphs] = useState<string[]>(chars);
  useEffect(() => {
    const letters = [...text];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gateOf = (i: number) => at[Math.min(i, at.length - 1)] ?? 0;
    // When each letter starts (-1: landed long ago; null: blank), and what it turns through.
    const starts: (number | null)[] = letters.map((_, i) => (gate.get() >= gateOf(i) ? -1 : null));
    const spins = letters.map((ch) =>
      ch === " " ? [] : Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => flaps[Math.floor(Math.random() * flaps.length)]),
    );
    let raf = 0;
    const draw = () => {
      raf = 0;
      const now = performance.now();
      let turning = false;
      const next = letters.map((ch, i) => {
        const s = starts[i];
        if (s === null) return " ";
        if (s < 0 || ch === " ") return ch;
        if (now < s) {
          turning = true;
          return " ";
        }
        const k = Math.floor((now - s) / 40);
        if (k < spins[i].length) {
          turning = true;
          return spins[i][k];
        }
        return ch;
      });
      setGlyphs((was) => (was.join("\u0000") === next.join("\u0000") ? was : next));
      if (turning) raf = requestAnimationFrame(draw);
    };
    const hear = (v: number) => {
      const now = performance.now();
      letters.forEach((_, i) => {
        if (v < gateOf(i)) starts[i] = null;
        else if (starts[i] === null) starts[i] = calm || quiet.current ? -1 : now + i * step;
      });
      if (!raf) raf = requestAnimationFrame(draw);
    };
    hear(gate.get());
    const off = gate.on("change", hear);
    return () => {
      off();
      cancelAnimationFrame(raf);
    };
  }, [text, gate, at, quiet, flaps, step]);
  return (
    <span>
      <span className="sr-only">{text}</span>
      {chars.map((ch, i) => (
        <span key={i} data-cell="" className="relative inline-block overflow-x-clip" aria-hidden>
          <span className="invisible">{ch === " " ? "\u00a0" : ch}</span>
          <span className="absolute inset-0 text-center">{glyphs[i] === " " ? "" : glyphs[i]}</span>
        </span>
      ))}
    </span>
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
function Kick({
  what,
  when,
  wrap = false,
  arrow,
  by,
  out,
  className = "",
}: {
  what: string;
  when?: string;
  wrap?: boolean;
  arrow?: "downRight" | "out" | "play";
  by?: string;
  /** Its post being judged (Judge.tsx): the line flaps out as it clears. */
  out?: MotionValue<number>;
  className?: string;
}) {
  const head = `${what}${when ? " ·" : ""}`;
  return (
    <span className={`hy-kick ${by ? "hy-kick-pair" : ""} ${className}`}>
      <span className={by ? "whitespace-nowrap" : `min-w-0 flex-1 ${wrap ? "" : "truncate"}`}>
        <span className="whitespace-nowrap">{out ? <FlapWords text={head} out={out} /> : head}</span>
        {when ? " " : null}
        {when ? <span className="whitespace-nowrap">{out ? <FlapWords text={when} out={out} /> : when}</span> : null}
      </span>
      {by ? <span className="whitespace-nowrap">{by}</span> : null}
      {arrow ? <KickArrow arrow={arrow} out={out} /> : null}
    </span>
  );
}

/** The caption line's mark; on a post being judged it goes with the words. */
function KickArrow({ arrow, out }: { arrow: "downRight" | "out" | "play"; out?: MotionValue<number> }) {
  const fade = useTransform(() => (out ? 1 - Math.min(1, out.get() / 0.3) : 1));
  const mark = arrow === "play" ? <PlayGlyph size={10} /> : <Arrow dir={arrow} />;
  return out ? (
    <motion.span className="inline-flex" style={{ opacity: fade }}>
      {mark}
    </motion.span>
  ) : (
    mark
  );
}

/**
 * A video's key: the accent square that opens it playing. A story with a
 * video carries one wherever it sits, standing on its caption or beside its
 * bar, so a video is part of its story and never a page apart (Marcos, 6 Dec:
 * "it shows that you add video options later"). It leaves with the picture.
 */
function PlayKey({ ctx, item, k, variant, shown = true, className = "" }: { ctx: Ctx; item: Item; k: string; variant?: "a" | "b"; shown?: boolean; className?: string }) {
  const on = shown && !ctx.away(k);
  return (
    <button
      type="button"
      aria-label={`Play: ${item.video?.title ?? item.title}`}
      tabIndex={on ? 0 : -1}
      onClick={() => {
        haptic.select();
        ctx.open(item, k, { variant });
      }}
      className={`tone-accent hy-key ${on ? "pointer-events-auto" : "pointer-events-none"} ${className}`}
      style={{ opacity: on ? 1 : 0 }}
    >
      <PlayGlyph size={16} />
    </button>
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
 * "Add the watching dates on top like the old design"): its key art, what is
 * coming and when set on it, the date as large as the box allows. In this
 * look the art is black and white and the game is named on the caption line,
 * since its colours no longer say which one it is. A tap opens its page
 * (lib/updatr/posterItem.ts; Marcos, 8 Dec: "the poster updates should open a
 * summary of the update, not only sent me to the steam"): its picture flies
 * there and the update's video, when it has one, plays in its place.
 * `wide`: the box runs the page's width, so its words are set for half of it.
 */
function HyPoster({ ctx, n, franchise, wide = false }: { ctx: Ctx; n: NextUp; franchise?: Franchise; wide?: boolean }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  const state = when.est ? "Est." : when.time ? `${when.time} CR` : n.state === "tba" ? "No date" : "Official";
  const item = ctx.posterItem(n);
  const k = `poster-${n.franchise}`;
  // A hold lifts it as any picture, but it is no story: no verdict keys.
  const fly = { ...ctx.fly(item, k), like: undefined };
  return (
    <div
      data-brand={n.franchise}
      aria-label={`${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`}
      className={`poster hy-poster hy-card ${wide ? "hy-card-wide" : ""}`}
    >
      {n.image ? (
        <HoldImage src={n.image} alt={`${game}: ${item.title}`} caption={ctx.cap(item)} fallbackTitle={game} ratio="auto" style={FILL} {...fly} />
      ) : (
        <button type="button" onClick={() => ctx.open(item, undefined)} className="poster-art poster-blank text-left">
          {game}
        </button>
      )}
      <span className="poster-text pointer-events-none" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
        <Kick what={`${franchise?.code ?? n.franchise} — ${state}`} arrow={n.video ? "play" : "downRight"} />
        <span className="poster-label">{n.label}</span>
        <span className="poster-date">{when.big}</span>
      </span>
    </div>
  );
}

/** As many cards as a page holds. */
const CARDS = 6;
/** The cards in pages: no page over CARDS, shared evenly, so a last page is never left with one. */
const decksOf = (posters: NextUp[]) => (posters.length ? chunk(posters, Math.ceil(posters.length / Math.ceil(posters.length / CARDS))) : []);

/**
 * Next up, on the page the cover faces (Marcos, 7 Dec: "The posters let's put
 * them as cards covering the page we face"): each followed game's next season
 * as a card, and the cards cover the page from its rail to the bottom bar,
 * edge to edge, a seam between them (hy-cards, by their count). They come
 * soonest first, so the soonest takes the largest card. Each is a piece, and
 * a link to its source. More than a page holds go on to a page of their own
 * under it (Marcos, 7 Dec: "if there are more posters than the first page
 * scroll snap the next ones from below").
 */
function NextCards({ ctx, cards }: { ctx: Ctx; cards: NextUp[] }) {
  // A card that runs the page's width: every card of one or two, the first of three.
  const wide = (i: number) => cards.length < 3 || (cards.length === 3 && i === 0);
  return (
    <div className="hy-cards" data-cards={cards.length}>
      {cards.map((n, i) => (
        <Piece key={`${i}-${n.franchise}`} className="hy-card-cell">
          <HyPoster ctx={ctx} n={n} franchise={ctx.byId[n.franchise]} wide={wide(i)} />
        </Piece>
      ))}
    </div>
  );
}

/**
 * An entry as a paper: its picture, with its caption over the lower left.
 * With a video, its key stands on the caption (unfolding uncovers it) and,
 * folded, its line ends with the small play mark. `watch`: it is only a video
 * (a trailer), shown by its still, and all of it plays.
 */
function ItemPaper({
  ctx,
  item,
  k,
  open,
  variant,
  watch = false,
  roll = null,
  here = false,
}: {
  ctx: Ctx;
  item: Item;
  k: string;
  open: boolean;
  variant?: "a" | "b";
  watch?: boolean;
  /** What its trailer's player does (a trailer's page decides: TrailersPage). */
  roll?: Roll;
  /** Its page is on screen. */
  here?: boolean;
}) {
  const video = !!item.video;
  const calm = useReducedMotion();
  const away = ctx.away(k);
  // Away in its article, it plays there with its sound: here it waits, warm.
  const mode: Roll = watch && roll && !calm && !PREVIEW && item.video ? (away ? "prime" : roll) : null;
  // The player's clock: of a trailer, staying is the share of it played in place, or of its still while it didn't play.
  const clock = useRef({ played: 0, duration: 0 });
  const stayed = (s: number) => {
    const { played, duration } = clock.current;
    return Math.max(duration > 0 ? played / duration : 0, (s - played) / glanceSeconds(item));
  };
  useStay(item, open && here && !away, watch ? stayed : undefined);
  // Slid left, the open paper clears for the verdict keys (Judge.tsx).
  const box = useRef<HTMLDivElement>(null);
  const judge = useJudge(item, box);
  const glitch = useGlitch(judge.out);
  const ground = useGroundOut(judge.out);
  return (
    <div ref={box} className={`absolute inset-0 overflow-hidden ${open ? "" : "pointer-events-none"}`} style={{ touchAction: "pan-y pinch-zoom" }} {...judge.bind}>
      <motion.div className="absolute inset-0" style={glitch}>
        <PaperStill className="hy-still">
          <Carried open={open}>
            <Pic ctx={ctx} item={item} k={k} variant={variant} still={watch} />
          </Carried>
          {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
        </PaperStill>
        <Disliked on={judge.verdict === "dislike"} />
      </motion.div>
      <motion.div style={{ opacity: ground }}>
        {video ? <PlayKey ctx={ctx} item={item} k={k} variant={variant} shown={open} className="hy-key-paper" /> : null}
        <button type="button" tabIndex={open ? 0 : -1} onClick={() => ctx.open(item, k, { variant })} className={cap(open)} style={{ height: BAND }}>
          <span className="min-w-0 flex-1">
            <Kick what={whatOf(ctx, item)} when={whenOf(item)} arrow={open ? (watch ? undefined : "downRight") : video ? "play" : undefined} out={judge.out} className={open ? "" : "text-ink-soft"} />
            <span className={`hy-caps hy-t4 mt-1 ${CLAMP[3]}`}>
              <FlapWords text={item.title} out={judge.out} />
            </span>
          </span>
        </button>
      </motion.div>
      {open ? <JudgeKeys judge={judge} /> : null}
    </div>
  );
}

/** Where the trailer starts, past its opening cards (ratings, logos), and how long its still holds once it rolls. */
const ROLL_FROM = 6;
const ROLL_HOLD = 3;
/** One step of the player's clock longer than this is a jump, not playing. */
const ROLL_STEP = 3;

/** What a trailer's player does: rolls in place (play), waits warm at its start (prime), or isn't there (null). */
type Roll = "play" | "prime" | null;

/**
 * A trailer's player, where its still is: YouTube's player, muted, with no
 * controls and nothing on it pressed (the paper's own taps still open the
 * article, where it plays with its keys and sound).
 *
 * `play`: it rolls (Marcos, 8 Dec, of the Trailers page: "This is what i want
 * to play in auto"). YouTube lays its title over a video's first seconds and
 * again when it starts after a pause, so the still holds until the trailer
 * has rolled `ROLL_HOLD` seconds, and then the moving picture fades in over
 * it, in the page's black and white like the still under it.
 *
 * Otherwise it is primed (Marcos, 8 Dec: "preload the first video of each
 * page ... predict and play in the background what you expect me to open
 * next"): it starts by itself, muted, just long enough to load its player and
 * fill its buffer, then waits paused at its start, unseen, so when its turn
 * comes it starts at once, from the start. Where a phone won't start a video
 * that isn't on screen, it still waits loaded. Where it won't start by itself
 * at all (low power) the still stays; a lab's preview can't hold YouTube's
 * player. `clock` hears the seconds played while it rolls, and its length.
 */
function PaperPlayer({ video, play, clock }: { video: Video; play: boolean; clock?: { current: { played: number; duration: number } } }) {
  const player = useRef<HTMLIFrameElement>(null);
  const [rolling, setRolling] = useState(false);
  // Each start holds the still anew (YouTube's title shows again after a pause).
  const [was, setWas] = useState(play);
  if (was !== play) {
    setWas(play);
    setRolling(false);
  }
  const wants = useRef(play);
  // The player's last state and time, and the time it was at when it started rolling (null: not yet).
  const heard = useRef<{ state: number; time: number | null; from: number | null }>({ state: -1, time: null, from: null });
  const send = (func: string) => player.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [], id: 1, channel: "widget" }), "*");
  useEffect(() => {
    wants.current = play;
    heard.current.from = null;
    send(play ? "playVideo" : "pauseVideo");
  }, [play]);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!player.current || e.source !== player.current.contentWindow) return;
      let m: { event?: string; info?: unknown } | null = null;
      try {
        m = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const info = (m?.event === "infoDelivery" ? m.info : m?.event === "onStateChange" ? { playerState: m.info } : null) as {
        playerState?: unknown;
        currentTime?: unknown;
        duration?: unknown;
      } | null;
      if (!info) return;
      const h = heard.current;
      if (typeof info.playerState === "number") {
        h.state = info.playerState;
        // Primed: it started by itself to fill its buffer, and waits there.
        if (h.state === 1 && !wants.current) send("pauseVideo");
      }
      if (clock && typeof info.duration === "number" && info.duration > 0) clock.current.duration = info.duration;
      const t = info.currentTime;
      if (typeof t !== "number" || !Number.isFinite(t)) return;
      if (wants.current && h.state === 1) {
        if (clock && h.time !== null && t - h.time > 0 && t - h.time <= ROLL_STEP) clock.current.played += t - h.time;
        if (h.from === null) h.from = t;
        else if (t >= h.from + ROLL_HOLD) setRolling(true);
      }
      h.time = t;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const listen = () => player.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
  const q = `autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&loop=1&playlist=${video.id}&start=${ROLL_FROM}&enablejsapi=1`;
  return (
    <motion.div initial={false} animate={{ opacity: rolling ? 1 : 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className="hy-roll" aria-hidden>
      <iframe
        ref={player}
        onLoad={listen}
        src={`https://www.youtube-nocookie.com/embed/${video.id}?${q}&origin=${encodeURIComponent(window.location.origin)}`}
        title={video.title ?? "Trailer"}
        tabIndex={-1}
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        className={video.kind === "short" ? "hy-roll-tall" : "hy-roll-wide"}
      />
    </motion.div>
  );
}

/** Entries that share a page, stacked. `watch`: they are videos (ItemPaper), whose players `rollOf` says what to do. */
function ItemPapers({
  ctx,
  items,
  label,
  keyOf,
  variant,
  watch,
  here,
  rollOf,
  onOpen,
}: {
  ctx: Ctx;
  items: Item[];
  label: string;
  keyOf: (item: Item) => string;
  variant?: "a" | "b";
  watch?: boolean;
  here?: boolean;
  rollOf?: (i: number) => Roll;
  onOpen?: (i: number, tap: boolean) => void;
}) {
  return (
    <Papers
      label={label}
      band={BAND}
      gap={SEAM}
      onOpen={onOpen}
      pieces
      papers={items.map((item, i) => ({
        key: item.id,
        name: item.title,
        render: (open) => <ItemPaper ctx={ctx} item={item} k={keyOf(item)} open={open} variant={variant} watch={watch} here={here} roll={rollOf?.(i) ?? null} />,
      }))}
    />
  );
}

const chunk = <T,>(list: T[], n: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
};

/* ---------- the open thing ---------- */

/*
 * One rule for every page that holds several things (Marcos, 6 Dec, of the
 * papers: "I love how dynamic this ui feels here. That's what I'm looking
 * for."): one of them is open and the rest give way. A tap on another brings
 * it forward, the page reflowing around it on a spring, each thing the same
 * element taking a new share of the page; a tap on the open one opens it. The
 * open one carries the page's accent, and the page's status line says what it
 * is. Papers do it in a stack; a sheet of plates does it across the page.
 */

/**
 * What the open thing is, for the status line: the game's genre, or its
 * franchise's. What is not one game says what it is instead: a channel's
 * video its kind, a story its first tag (a showcase, an awards night), else
 * the kind of entry it is.
 */
const genreOf = (ctx: Ctx, item: Item) =>
  item.genre ??
  ctx.byId[item.franchise]?.genre ??
  (isReel(item) ? (item.video?.kind === "short" ? "Short" : "Trailer") : (item.tags?.[0]?.replace(/-/g, " ") ?? kindLabel[item.kind]));

/** What the line's letters turn through: it is set in capitals. */
const CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * A page's status line, under its rail (Marcos, 6 Dec: "animate that status
 * indicator with something useful", then "genre of the games in the section
 * below"): a small square and what the open thing is. The words flap in when
 * the page comes into view and flap over when another thing opens; the square
 * blinks as they change. What a page adds stands at the line's end. The
 * square and its words are one piece of the page, as wide as the words;
 * what a page adds is another.
 */
function Status({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <p className="hy-note hy-status">
      <Piece as="span" className="hy-status-what">
        <span key={text} aria-hidden className="hy-led" />
        <FlapText text={text} flaps={CAPS} className="min-w-0 truncate" />
      </Piece>
      {children}
    </p>
  );
}

/** Which of a page's things is open, whether the page is on screen, and whether it has been (its status line flaps in then). */
function useOpen() {
  const page = useRef<HTMLDivElement>(null);
  const root = useFrame();
  const seen = useInView(page, { root, amount: 0.5, once: true });
  const here = useInView(page, { root, amount: 0.5 });
  const [open, setOpen] = useState(0);
  return { page, root, seen, here, open, setOpen };
}

/** True once the app's loading screen has gone (components/loading/gate.ts), or after a while without one. */
function useLoaded() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLoaded(true), 8000);
    const off = onLoaded(() => setLoaded(true));
    return () => {
      window.clearTimeout(t);
      off();
    };
  }, []);
  return loaded;
}

/**
 * The paper the reader likely brings forward next on a page: the one the
 * taste ranks first (lib/updatr/taste.ts, likelihood, which learns from
 * this visit too: what they bring forward and stay on), and, on a tie (a
 * taste with nothing yet), the one after the open one.
 */
function likeliest(items: Item[], open: number) {
  let best = -1;
  let top = -Infinity;
  items.forEach((item, i) => {
    if (i === open || !item.video) return;
    const after = ((i - open + items.length) % items.length) / items.length;
    const score = likelihood(item) - after * 1e-3;
    if (score > top) {
      top = score;
      best = i;
    }
  });
  return best;
}

/**
 * How far ahead a page warms its player (Marcos, 8 Dec: "Warm ahead could
 * start a couple of pages away. User scrolls too fast down."): the frame
 * stretched a page and a half below reaches the next two pages, and half a
 * page above the one before, so going back finds it warm too.
 */
const AWAY = "50% 0px 150% 0px";

/**
 * What each player on a page does: the chosen one (the first, until the
 * reader brings another forward) rolls while the page is on screen and waits
 * warm while it is near (AWAY), or, on the first page that has one (`boot`),
 * as soon as the cover is up; on screen, the one the reader likely brings
 * forward next waits warm too (likeliest). One that is not a video has none.
 */
function useRolls(items: Item[], page: RefObject<HTMLDivElement | null>, root: ReturnType<typeof useFrame>, here: boolean, boot = false) {
  const near = useInView(page, { root, margin: AWAY });
  const reached = useInView(page, { root, margin: AWAY, once: true });
  const loaded = useLoaded();
  // The page's build moving the open one doesn't count: only the reader's tap.
  const [chosen, choose] = useState(0);
  const warm = near || (boot && loaded && !reached);
  const next = here ? likeliest(items, chosen) : -1;
  const rollOf = (i: number): Roll => (!items[i]?.video ? null : i === chosen ? (here ? "play" : warm ? "prime" : null) : i === next ? "prime" : null);
  return { rollOf, choose };
}

/**
 * A page of plates: a sheet under the status line (the week's run; the
 * wardrobe and the Shorts, whose plates stand side by side: `columns`).
 * `hint`: the line also says what a hold does; `by`: it ends with whose
 * channel the open one is from. A plate with a video rolls it in place as a
 * trailer does (Marcos, 8 Dec, of the stories: "Yeah same for story").
 */
function PlatesPage({
  ctx,
  items,
  folio,
  label,
  rail,
  slot,
  columns,
  hint = false,
  by = false,
  boot = false,
}: {
  ctx: Ctx;
  items: Item[];
  folio: string;
  label: string;
  rail?: string;
  /** What its pictures' keys start with: unique to the page's run. */
  slot: string;
  columns?: boolean;
  hint?: boolean;
  by?: boolean;
  /** The first page of its run with a video: it warms as soon as the cover is up. */
  boot?: boolean;
}) {
  const { page, root, seen, here, open, setOpen } = useOpen();
  const { rollOf, choose } = useRolls(items, page, root, here, boot);
  const now = items[open] ?? items[0];
  return (
    <div ref={page} className="hy-page">
      <div className="hy-head">
        <Rail n={folio} label={label} right={rail} />
        <Status text={seen ? genreOf(ctx, now) : ""}>
          {hint ? (
            <Piece as="span" className="shrink-0 text-ink-soft">
              Hold: more / less
            </Piece>
          ) : by ? (
            <Piece as="span" className="max-w-[55%] shrink-0 truncate text-ink-soft">
              <FlapText text={seen ? (now.video?.by ?? now.source ?? "") : ""} flaps={CAPS} />
            </Piece>
          ) : null}
        </Status>
      </div>
      <Sheet
        ctx={ctx}
        items={items}
        keyOf={(item) => `${slot}-${item.id}`}
        columns={columns}
        here={here}
        rollOf={rollOf}
        onOpen={(i, tap) => {
          setOpen(i);
          if (!tap) return;
          choose(i);
          recordForward(items[i]);
        }}
      />
    </div>
  );
}

/**
 * A page of trailers: a playlist, as papers. The open one's still stands wide
 * with its key; the line says its genre and, at its end, whose channel it is.
 *
 * The open one rolls in place while the page is on screen (PaperPlayer), and
 * the page warms what comes next, so it starts at once when its turn comes
 * (Marcos, 8 Dec: "preload the first video of each page when cover loads ...
 * predict and play in the background what you expect me to open next"): the
 * first trailer of the first playlist as soon as the cover is up (`boot`),
 * the first of any playlist within two pages below or one above (AWAY), and,
 * on screen, the paper the reader likely brings forward next (likeliest;
 * useRolls). Two players at most for a page: a phone keeps a few.
 */
function TrailersPage({ ctx, items, folio, rail, boot = false }: { ctx: Ctx; items: Item[]; folio: string; rail: string; boot?: boolean }) {
  const { page, root, seen, here, open, setOpen } = useOpen();
  const { rollOf, choose } = useRolls(items, page, root, here, boot);
  const now = items[open] ?? items[0];
  return (
    <div ref={page} className="hy-page">
      <div className="hy-head">
        <Rail n={folio} label="Trailers" right={rail} />
        <Status text={seen ? genreOf(ctx, now) : ""}>
          <Piece as="span" className="max-w-[55%] shrink-0 truncate text-ink-soft">
            <FlapText text={seen ? (now.video?.by ?? "") : ""} flaps={CAPS} />
          </Piece>
        </Status>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <ItemPapers
          ctx={ctx}
          items={items}
          label="Trailers"
          keyOf={(item) => `h-trailer-${item.id}`}
          watch
          here={here}
          rollOf={rollOf}
          onOpen={(i, tap) => {
            setOpen(i);
            if (!tap) return;
            choose(i);
            recordForward(items[i]);
          }}
        />
      </div>
    </div>
  );
}

/* ---------- plates ---------- */

/** The open plate's share of its sheet's width, and of its height. */
const WIDE = 0.62;
const TALL = 0.6;

/** The first column's and the first row's share of a sheet of `n` plates while plate `open` is the open one. */
function tracksOf(n: number, columns: boolean, open: number) {
  if (n === 2) return columns ? { col: open === 0 ? WIDE : 1 - WIDE, row: 1 } : { col: 1, row: open === 0 ? TALL : 1 - TALL };
  // Three: one across the page and two under it. A lower one open takes the row and its column.
  if (n === 3) return open === 0 ? { col: 0.5, row: TALL } : { col: open === 1 ? WIDE : 1 - WIDE, row: 1 - WIDE };
  return { col: open % 2 === 0 ? WIDE : 1 - WIDE, row: open < 2 ? TALL : 1 - TALL };
}

/**
 * A plate: a picture that fills its cell, with its caption line and its title
 * at the foot. Open, the caption is a block of the accent that opens the
 * article, and a video's key stands on it; closed, the plate stands back (its
 * picture dimmed, its words on a shade as tall as they are) and a tap
 * anywhere brings it forward. The caption is as wide as the
 * plate is at its narrowest (`across`: a plate that always runs the page's
 * width, so its caption is wider and its title a step up), so its words keep
 * their lines while the picture around them takes a new shape.
 *
 * A plate with a video rolls it over its picture as a trailer's paper does
 * (PaperPlayer; `roll`, its page's say, useRolls): a Short fills its tall
 * cell, a trailer is cut to it. Staying on it is then the share of it played
 * in place, or of its picture while it didn't play.
 */
function Plate({
  ctx,
  item,
  k,
  open,
  across = false,
  variant,
  here = false,
  roll = null,
  onForward,
  className = "",
}: {
  ctx: Ctx;
  item: Item;
  k: string;
  open: boolean;
  across?: boolean;
  variant?: "a" | "b";
  /** Its page is on screen: open, it is staying (lib/updatr/telemetry.ts, useStay). */
  here?: boolean;
  roll?: Roll;
  onForward: () => void;
  className?: string;
}) {
  const video = !!item.video;
  const box = useRef<HTMLDivElement>(null);
  const piece = usePiece(box);
  const calm = useReducedMotion();
  const away = ctx.away(k);
  // Away in its article, it plays there with its sound: here it waits, warm.
  const mode: Roll = roll && !calm && !PREVIEW && item.video ? (away ? "prime" : roll) : null;
  const clock = useRef({ played: 0, duration: 0 });
  const stayed = (s: number) => {
    const { played, duration } = clock.current;
    return Math.max(duration > 0 ? played / duration : 0, (s - played) / glanceSeconds(item));
  };
  useStay(item, open && here && !away, video ? stayed : undefined);
  // Slid left, it clears for the verdict keys (Judge.tsx).
  const judge = useJudge(item, box);
  const glitch = useGlitch(judge.out);
  const ground = useGroundOut(judge.out);
  return (
    <motion.div ref={box} data-piece="" style={{ ...piece, touchAction: "pan-y pinch-zoom" }} {...judge.bind} className={`relative min-h-0 min-w-0 overflow-hidden ${className}`}>
      <motion.div className="absolute inset-0" style={glitch}>
        <Pic ctx={ctx} item={item} k={k} variant={variant} />
        {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
        <Disliked on={judge.verdict === "dislike"} />
      </motion.div>
      <div className="hy-over" style={{ opacity: away ? 0 : 1 }}>
        <motion.div className="absolute inset-0" style={{ opacity: ground }}>
          <span className="hy-dim" style={{ opacity: open ? 0 : 1 }} />
          <div className={`hy-plate-foot ${open ? "" : "hy-plate-back"}`}>
            <div className={`hy-plate-cap ${across ? "hy-plate-cap-wide" : ""}`}>
              {video ? <PlayKey ctx={ctx} item={item} k={k} variant={variant} shown={open} className="hy-key-plate" /> : null}
              <button type="button" tabIndex={open ? 0 : -1} onClick={() => ctx.open(item, k, { variant })} className={`hy-plate-words ${open ? "tone-accent pointer-events-auto" : ""}`}>
                <Kick what={whatOf(ctx, item)} when={whenOf(item)} wrap arrow={open ? "downRight" : video ? "play" : undefined} out={judge.out} />
                <span className={`hy-caps mt-1 ${across ? "hy-t5" : "hy-t4"} ${CLAMP[5]}`}>
                  <FlapWords text={item.title} out={judge.out} />
                </span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
      {open ? null : <button type="button" aria-expanded={false} aria-label={`Bring forward: ${item.title}`} onClick={onForward} className="absolute inset-0 z-[2]" />}
      <JudgeKeys judge={judge} />
    </motion.div>
  );
}

/**
 * A sheet: plates that share a page, edge to edge, around the open one. Two
 * stand one over the other (`columns`: side by side); three are one across
 * and two under it; four are two by two. The open plate's column and row take
 * the larger share, and a tap on another moves the shares over on the papers'
 * spring: the grid's own tracks, so every plate is the same element taking a
 * new shape and nothing is scaled or laid over. While its page builds the last
 * plate is the open one, and the first takes over once it has settled (upr,
 * kit.tsx).
 */
function Sheet({
  ctx,
  items,
  keyOf,
  columns = false,
  variant,
  here,
  rollOf,
  onOpen,
}: {
  ctx: Ctx;
  items: Item[];
  keyOf: (item: Item) => string;
  columns?: boolean;
  variant?: "a" | "b";
  here?: boolean;
  /** What each plate's player does (useRolls). */
  rollOf?: (i: number) => Roll;
  /** Told which plate is open: `tap`, the reader brought it forward (else the page's build moved it). */
  onOpen?: (i: number, tap: boolean) => void;
}) {
  const n = items.length;
  const [open, setOpen] = useState(0);
  const calm = useReducedMotion();
  const start = tracksOf(n, columns, 0);
  const col = useMotionValue(start.col);
  const row = useMotionValue(start.row);
  const colRest = useTransform(col, (v) => 1 - v);
  const rowRest = useTransform(row, (v) => 1 - v);
  const cols = useMotionTemplate`minmax(0, ${col}fr) minmax(0, ${colRest}fr)`;
  const rows = useMotionTemplate`minmax(0, ${row}fr) minmax(0, ${rowRest}fr)`;
  const twoCols = n >= 3 || (n === 2 && columns);
  const twoRows = n >= 3 || (n === 2 && !columns);
  const select = (i: number, pace: Pace) => {
    setOpen(i);
    onOpen?.(i, pace === "tap");
    const to = tracksOf(n, columns, i);
    if (calm || pace === "now") {
      col.jump(to.col);
      row.jump(to.row);
      return;
    }
    animate(col, to.col, paceOf(pace));
    animate(row, to.row, paceOf(pace));
  };
  const forward = (i: number) => {
    haptic.select();
    select(i, "tap");
  };
  // Upr's end grows the sheet into its default view on its own, slower spring.
  useUpr(n, open, (i, now) => select(i, now ? "now" : "upr"));
  return (
    <motion.div
      className="hy-sheet"
      style={{
        gridTemplateColumns: twoCols ? cols : undefined,
        gridTemplateRows: twoRows ? rows : undefined,
        // A caption is as wide as a plate at its narrowest.
        ["--plate-cap" as string]: `calc((100cqw - ${SEAM}px) * ${1 - WIDE})`,
      }}
    >
      {items.map((item, i) => (
        <Plate
          key={item.id}
          ctx={ctx}
          item={item}
          k={keyOf(item)}
          open={n === 1 || i === open}
          across={!twoCols || (n === 3 && i === 0)}
          variant={variant}
          here={here}
          roll={rollOf?.(i) ?? null}
          onForward={() => forward(i)}
          className={n === 3 && i === 0 ? "col-span-2" : ""}
        />
      ))}
    </motion.div>
  );
}

/* ---------- the week in a sentence, and the contents ---------- */

/**
 * The index: the week in a sentence on the accent, over the contents, on the
 * bottom bar's own ink. It is not a page of the issue (Marcos, 7 Dec: "No
 * index on updatr main, it lives when the user press the box"): the bar's
 * square slides out into the bar and pops up into it, one element, and folds
 * back down the same way (slide and pop, components/updatr/BottomBar.tsx).
 * Its words flap in once it is up (`shown`) and flap out as it goes. The tab
 * of the part of the issue in view (`folio`) is filled; a tap on a row
 * (its `data-anchor`, which the bar reads) fills its tab, the issue springs to
 * that page and the index folds away.
 */
export function HyIndex({ ctx, folio, picked, shown }: { ctx: Ctx; folio: string; picked: string | null; shown: boolean }) {
  const toc = ctx.toc();
  const lead = leadOf(ctx);
  const rows = Math.ceil(toc.length / 2);
  // An odd count's last line runs the width.
  const alone = (i: number) => toc.length % 2 === 1 && i === toc.length - 1;
  // Where the reader is: the last entry at or before the page in view.
  const here = picked ?? toc.filter((c) => c.folio <= folio).pop()?.anchor ?? toc[0]?.anchor;
  const say = (text: string) => (shown ? text : "");
  return (
    <div className="hy-index tone-inverse flex min-h-0 flex-col">
      <div className="tone-accent hy-index-head shrink-0">
        <div className="hy-rail">
          <span className="hy-wide hy-t2 shrink-0">
            <FlapText text={say("Status")} flaps={CAPS} />
          </span>
          <span className="hy-line" />
          <span className="mono shrink-0 text-ink-soft">Nº{ctx.issueNo}</span>
        </div>
        <p className="hy-caps hy-t6">
          {spell(ctx.items.length)} things moved across {spell(ctx.worlds)} worlds this week.
        </p>
        {/* It breaks only between its parts. */}
        <p className="hy-note mt-2">
          <span className="whitespace-nowrap">{pad(ctx.own)} followed</span> · <span className="whitespace-nowrap">{pad(ctx.suggested)} on the radar</span> ·{" "}
          <span className="whitespace-nowrap">next date {lead ? `T–${pad(lead.days)}` : "—"}</span>
        </p>
      </div>
      <div className="hy-rail hy-index-rail shrink-0">
        <span className="hy-wide hy-t2 shrink-0">
          <FlapText text={say("Contents")} flaps={CAPS} />
        </span>
        <span className="hy-line" />
        <span className="mono shrink-0 text-ink-soft">{pad(toc.length)} pages</span>
      </div>
      <ol className="hy-index-rows grid min-h-0 flex-1 grid-cols-2 border-t border-rule-soft" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, var(--hy-index-row)))` }}>
        {toc.map((c, i) => {
          const on = c.anchor === here;
          return (
            <li key={c.anchor} className={`flex min-h-0 border-b border-rule-soft ${alone(i) ? "col-span-2" : i % 2 === 0 ? "border-r" : ""}`}>
              <motion.button
                type="button"
                aria-current={on ? "page" : undefined}
                whileTap={{ scale: 0.97 }}
                transition={springs.snappy}
                data-anchor={c.anchor}
                className={`hy-row ${i % 2 ? "hy-row-in" : ""}`}
              >
                <span className={`hy-tab hy-num ${on ? "hy-tab-on" : ""}`}>{c.folio}</span>
                <span className="hy-caps hy-t5 truncate">
                  <FlapText text={say(c.label)} flaps={CAPS} />
                </span>
              </motion.button>
            </li>
          );
        })}
      </ol>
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

/** The next date to watch. With no dated entry ahead, the soonest season on the posters leads. */
function leadOf(ctx: Ctx): Lead | null {
  const next = ctx.issue.next;
  if (next) return { days: Math.max(0, daysFrom(next.when!)), title: next.title, what: whatOf(ctx, next), date: dot(next.when), est: false, item: next };
  const soon = ctx.posters.find((n) => n.at && daysFrom(n.at.slice(0, 10)) > 0);
  if (!soon) return null;
  return {
    days: daysFrom(soon.at!.slice(0, 10)),
    title: `${ctx.byId[soon.franchise]?.name ?? soon.franchise}: ${soon.label}`,
    what: soon.source,
    date: dot(soon.at!.slice(0, 10)),
    est: soon.state === "expected",
    href: soon.url,
  };
}

/** The next date: its count in numerals as large as the block gives them (the page's one red thing), beside its picture when it has one of its own, its dial when not. The block is a piece of the page, and so is its picture. */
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
        <Piece className="min-w-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={springs.popping}
            onClick={() => {
              haptic.select();
              ctx.open(item, k, { variant: "b" });
            }}
            className="block w-full pl-5 text-left"
          >
            {count}
            {body}
          </motion.button>
        </Piece>
        <Piece className="relative min-h-50">
          <Pic ctx={ctx} item={item} k={k} variant="b" />
          <Brackets gone={ctx.away(k)} />
        </Piece>
      </div>
    );
  }
  if (item) {
    return (
      <Piece>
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
      </Piece>
    );
  }
  return (
    <Piece>
      <a href={lead.href} target="_blank" rel="noreferrer" className="block px-5">
        {body}
      </a>
    </Piece>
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
            {/* The lines stay; a row's words are a piece, and its picture another. */}
            <Piece className="flex min-w-0 flex-1">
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
            </Piece>
            {pic ? (
              <Piece className="hy-date-pic">
                <Pic ctx={ctx} item={item} k={k} variant="b" />
              </Piece>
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
  const front: Spec[] = [];
  const latest: Spec[] = [];
  const dates: Spec[] = [];
  // The feature, which closes the issue (above: after the dates, before the back matter).
  const end: Spec[] = [];

  // 01 The cover, which is the first page (Marcos, 7 Dec: "Cover ought to be
  // cover. It starts first"). The page is the cover story's clip, a few
  // seconds of its trailer swung slowly back and forth (ctx.clip), or the
  // story's own picture in a week that has none. On it: the issue on the
  // rail, the app's mark in the upper right, the wordmark across the foot and,
  // under it, the story's line, which opens it. It carries no key: the page
  // is the story's video already, and the mark is its one block of the
  // accent. The issue's date is the edition picker's to say.
  {
    const c = issue.cover;
    const k = c ? `h-cover-${c.id}` : "";
    const clip = ctx.clip;
    front.push({
      id: "top",
      name: "Cover",
      tab: "issue",
      className: "bg-scrim",
      entry: c ? { label: "Cover", title: c.title } : undefined,
      render: (folio) => (
        <div className="relative h-full">
          {/* A picture's shade is part of its piece: it comes and goes with it, never ahead of it on a ground that has bled in. */}
          {clip ? (
            <Piece className="absolute inset-0">
              <CoverClip clip={clip} />
              <span className="hy-shade hy-shade-cover" />
            </Piece>
          ) : c ? (
            <Piece className="absolute inset-0">
              <Pic ctx={ctx} item={c} k={k} />
              <span className="hy-shade hy-shade-cover" style={{ opacity: ctx.away(k) ? 0 : 1 }} />
            </Piece>
          ) : null}
          <div className="hy-over" style={{ opacity: c && ctx.away(k) ? 0 : 1 }}>
            <div className="hy-head hy-head-on">
              <div className="hy-cover-head">
                <Rail n={folio} label={`Issue ${issueNo}`} on />
                <Piece className="tone-accent hy-mark">
                  <TurnMark />
                </Piece>
              </div>
            </div>
            <div className="hy-foot text-on-scrim">
              <Piece>
                <Mast />
              </Piece>
              {c ? (
                <Piece className="mt-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    transition={springs.snappy}
                    onClick={() => {
                      haptic.select();
                      ctx.open(c, k);
                    }}
                    className="pointer-events-auto block w-full text-left"
                  >
                    <Kick what={whatOf(ctx, c)} when={whenOf(c)} arrow="downRight" className="text-on-scrim/75" />
                    <span className={`hy-caps mt-2 block ${fit(c.title, 44, "hy-t6", "hy-t5")} ${CLAMP[3]}`}>{c.title}</span>
                  </motion.button>
                </Piece>
              ) : null}
            </div>
          </div>
        </div>
      ),
    });
  }

  // 02 Next up, on the page the cover faces: each followed game's next season
  // as a card, the cards covering the page. What a page can't hold is on the
  // page under it, and so on: each snaps up from below like any other.
  const decks = decksOf(ctx.posters);
  const games = ctx.posters.length;
  decks.forEach((cards, pi) => {
    front.push({
      id: pi === 0 ? "next" : `next-${pi + 1}`,
      name: "Next up",
      tab: "issue",
      entry: pi === 0 ? { label: "Next up", title: `${spell(games)} seasons ahead` } : undefined,
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Next up" right={pager(pi, decks.length, `${pad(games)} ${games === 1 ? "game" : "games"}`)} />
          </div>
          <NextCards ctx={ctx} cards={cards} />
        </div>
      ),
    });
  });

  // The next date to watch.
  const next = issue.next;
  const lead = leadOf(ctx);

  // The feature: its picture down to two blocks that abut, its title on the
  // accent beside the arrow. The blocks open it; a video's key stands on them.
  // The picture, each block and the key are pieces. It is built here, with
  // the well, and set at the issue's end.
  if (issue.feature) {
    const f = issue.feature;
    const k = `h-feature-${f.id}`;
    end.push({
      id: "feature",
      name: "Feature",
      tab: "issue",
      entry: { label: "Feature", title: f.title },
      render: (folio) => (
        <div className="flex h-full flex-col">
          <div className="relative min-h-0 flex-1">
            <Piece className="absolute inset-0">
              <Pic ctx={ctx} item={f} k={k} />
              <span className="hy-veil" style={{ opacity: ctx.away(k) ? 0 : 1 }} />
            </Piece>
            <div className="hy-over" style={{ opacity: ctx.away(k) ? 0 : 1 }}>
              <div className="hy-head hy-head-on">
                <Rail n={folio} label="Feature" on />
              </div>
            </div>
          </div>
          <div className="relative">
            {f.video ? (
              <Piece className="hy-key-plate">
                <PlayKey ctx={ctx} item={f} k={k} />
              </Piece>
            ) : null}
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(f, k);
              }}
              className="hy-split w-full text-left"
            >
              <Piece as="span" className="tone-accent hy-pad-foot block pl-5 pr-3 pt-4">
                <Kick what={whatOf(ctx, f)} when={whenOf(f)} className="text-ink-soft" />
                <span className={`hy-caps mt-2 ${fit(f.title, 64, "hy-t7", "hy-t6")} ${CLAMP[5]}`}>{f.title}</span>
              </Piece>
              <Piece as="span" className="tone-alt hy-pad-foot flex items-end justify-end pr-5">
                <Arrow dir="downRight" weight={1.75} className="hy-t6" />
              </Piece>
            </motion.button>
          </div>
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
                <Piece>
                  <h2 className={`hy-caps hy-t8 ${CLAMP[2]}`}>{d.franchise.name}</h2>
                  <p className="hy-note mt-2 pb-4">
                    {d.franchise.studio} — {d.franchise.watching}
                  </p>
                </Piece>
              ) : null}
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <ItemPapers
                ctx={ctx}
                items={group}
                label={`${d.franchise.name} dossier`}
                keyOf={(item) => `h-dossier-${item.id}`}
                variant="b"
                onOpen={(i, tap) => tap && recordForward(group[i])}
              />
            </div>
          </div>
        ),
      });
    });
  }

  // The wardrobe: every new collab, skin and character (Marcos, 8 Dec), and
  // the games' own reveals (an outfit's Short rolls in its plate), as sheets
  // of plates; two stand side by side, the height of the page, the open one
  // the wider; more share a page as Latest's do, four at most, shared evenly,
  // so a plate never stands alone on a page and a third page comes when
  // there is enough for it (Marcos, 8 Dec: "Add one more page to wardrobe
  // when content is enough"). The line says whose each is by its genre.
  const outfits = issue.wardrobe;
  const racks = outfits.length ? chunk(outfits, Math.ceil(outfits.length / Math.ceil(outfits.length / 4))) : [];
  racks.forEach((rack, pi) => {
    front.push({
      id: pi === 0 ? "wardrobe" : `wardrobe-${pi + 1}`,
      name: "Wardrobe",
      tab: "issue",
      entry: pi === 0 ? { label: "Wardrobe", title: [...new Set(outfits.map((p) => byId[p.franchise]?.name).filter(Boolean))].join(" & ") } : undefined,
      render: (folio) => (
        <PlatesPage ctx={ctx} items={rack} folio={folio} label="Wardrobe" rail={racks.length > 1 ? `${pad(pi + 1)} / ${pad(racks.length)}` : undefined} slot="h-wardrobe" columns />
      ),
    });
  });

  // Latest: the week as one run of sheets, the reader's own and the radar's
  // three to seven (no page of picks: Marcos, 6 Dec, "remove for you"). Four
  // plates and three take turns, so no two pages in a row share a grid; a
  // plate never stands alone on the last page.
  const week = issue.week;
  const sheets: Item[][] = [];
  for (let i = 0; i < week.length; i += sheets[sheets.length - 1].length) sheets.push(week.slice(i, i + (sheets.length % 2 ? 3 : 4)));
  if (sheets.length > 1 && sheets[sheets.length - 1].length === 1) sheets[sheets.length - 1].unshift(sheets[sheets.length - 2].pop()!);
  const stills: Spec[] = sheets.map((group, pi) => ({
    id: pi === 0 ? "latest" : `latest-${pi + 1}`,
    name: "Latest",
    tab: "latest",
    entry: pi === 0 ? { label: "Latest", title: `${spell(week.length)} things that moved` } : undefined,
    render: (folio) => <PlatesPage ctx={ctx} items={group} folio={folio} label="Latest" slot="h-week" rail={pager(pi, sheets.length, `${pad(week.length)} frames`)} hint={pi === 0} />,
  }));

  // Trailers: what is only a video (the channels' trailers), as playlists of
  // up to five, shared evenly, three at most. A story's own video plays from
  // the story.
  const reels = issue.reels;
  const lists = reels.length ? chunk(reels, Math.ceil(reels.length / Math.ceil(reels.length / 5))) : [];
  const playlists: Spec[] = lists.map((group, pi) => ({
    id: pi === 0 ? "trailers" : `trailers-${pi + 1}`,
    name: "Trailers",
    tab: "latest",
    entry: pi === 0 ? { label: "Trailers", title: `${spell(reels.length)} to watch` } : undefined,
    render: (folio) => <TrailersPage ctx={ctx} items={group} folio={folio} rail={pager(pi, lists.length, `${pad(reels.length)} to watch`)} boot={pi === 0} />,
  }));

  // Shorts (Marcos, 8 Dec: "I'm missing YouTube video shorts content ... may
  // be use the wardrobe design approach"): the followed games' own, tall, as
  // the wardrobe's plates stand, four at most to a page, shared evenly. The
  // open one rolls in place; the line ends with whose channel it is.
  const shorts = issue.shorts;
  const reelsOfShorts = shorts.length ? chunk(shorts, Math.ceil(shorts.length / Math.ceil(shorts.length / 4))) : [];
  const tall: Spec[] = reelsOfShorts.map((group, pi) => ({
    id: pi === 0 ? "shorts" : `shorts-${pi + 1}`,
    name: "Shorts",
    tab: "latest",
    entry: pi === 0 ? { label: "Shorts", title: `${spell(shorts.length)} short ones` } : undefined,
    render: (folio) => (
      <PlatesPage ctx={ctx} items={group} folio={folio} label="Shorts" rail={pager(pi, reelsOfShorts.length, `${pad(shorts.length)} shorts`)} slot="h-short" columns by boot={pi === 0 && !playlists.length} />
    ),
  }));

  // The videos take turns: a playlist, then a page of Shorts.
  const screens: Spec[] = [];
  for (let i = 0; i < Math.max(playlists.length, tall.length); i++) screens.push(...[playlists[i], tall[i]].filter((p): p is Spec => !!p));

  // The two are one braid, on the one ground: two sheets, then a playlist
  // (a sheet and a playlist in turn when there are as many of one as of the
  // other), never the playlists as a block after the sheets. What playlists
  // are left when the sheets run out follow them.
  const stride = Math.min(2, Math.max(1, Math.round(stills.length / Math.max(1, screens.length))));
  let queued = 0;
  stills.forEach((page, i) => {
    latest.push(page);
    if ((i + 1) % stride === 0 && queued < screens.length) latest.push(screens[queued++]);
  });
  latest.push(...screens.slice(queued));

  // Briefs: what has neither a picture nor a video, as cells on the light
  // ground: a title in capitals, then small print. It closes the week's news.
  const b = issue.briefs.filter((i) => !reels.includes(i));
  if (b.length) {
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
                <Piece className="h-full">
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
                </Piece>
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
  // Under the count there is room for four rows, or five when that is all of them (no page for one row);
  // the rest go to the calendar, two pages at most (three in the full edition), shared evenly so neither is left half empty.
  const firstRows = coming.slice(0, lead ? (coming.length === 5 ? 5 : 4) : 6);
  const after = coming.slice(firstRows.length, firstRows.length + (issue.full ? 21 : 14));
  const calendar = after.length ? chunk(after, Math.ceil(after.length / Math.ceil(after.length / 7))) : [];

  // A date shows its picture only when no page has shown it: the issue never
  // shows a picture twice (lib/updatr/issue.ts).
  const placed = [issue.cover, issue.feature, ...(issue.dossier?.items ?? []), ...issue.wardrobe, ...week].filter(Boolean) as Item[];
  const shown = new Set<string>([...placed.map((i) => i.image), ...[...reels, ...shorts].flatMap((i) => [stillOf(i), i.image]), ...ctx.posters.map((n) => n.image)].filter(Boolean) as string[]);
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
  return [...front, ...latest, ...dates, ...end];
}
