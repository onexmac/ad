"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Cover, type Franchise, type Item, type NextUp, type Video } from "@/data/updatr/types";
import { daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { isMagz, isReel, isShoot } from "@/lib/updatr/issue";
import { Arrow } from "../Arrow";
import { TurnMark } from "../TurnMark";
import { usePageProgress } from "../Pages";
import { PlayGlyph } from "../Detail";
import { PressLike } from "../PressLike";
import { useFrame } from "../Frame";
import { LD_WAIT, onLoaded } from "@/components/loading/gate";
import { CUT, PAINT, PREVIEW } from "@/lib/updatr/lab";
import { likelihood, recordForward } from "@/lib/updatr/taste";
import { glanceSeconds, useStay } from "@/lib/updatr/telemetry";
import { FlapText } from "@/components/noticss/b/Flap";
import { HoldImage } from "../HoldImage";
import { Disliked, FlapWords, JudgeKeys, useGlitch, useGroundOut, useJudge } from "../Judge";
import { useHoldToUpdate } from "../Updating";
import { coverOut } from "@/lib/updatr/coverOut";
import { posterId } from "@/lib/updatr/posterItem";
import { FILL, LOCK, PaperStill, Papers, Pic, Piece, paceOf, usePiece, usePosterWhen, useUpr, whenLabel, type Ctx, type Pace, type Spec } from "./kit";

/*
 * hyperion (bare in eva05; under the folio paint in the app, eva01, eva02 and eva07,
 * components/updatr/looks/folio.tsx): noir's voice on the technical sheet's furniture, with the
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
 * Featured follows the wardrobe (Marcos, 8 Dec: "featured has to have more
 * articles more like the other sections and move it below wardrobe (this one
 * will have magz)"): the magazines' pieces as sheets, as Latest's are. It
 * took the place of the one feature page that closed the issue. The
 * Photoshoots follow Featured (Marcos, 9 Dec): standing plates, each opening
 * as its photos one under the other.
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

/**
 * The wordmark, as wide as the page between its margins. A face's width is
 * its own, so the size is measured: the word is set at its size in the sheet
 * (hy-mast) and then scaled to its line.
 */
export function Mast() {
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
 *
 * It is never seen under the loading screen, and never turns up at once
 * (Marcos, 10 Dec: "Fade in the cover video. It cannot show until the
 * loading screen has load"): it stays clear until the screen has gone and it
 * has its frames (or its still stands in), then fades in (CLIP_IN).
 */
/**
 * The cover's picture, faded out as the page is pulled down to the calendar
 * of past editions and in as it comes back, on the same motion (coverOut,
 * driven in MagazineScreen.tsx). Never taken away at once (Marcos, 8 Dec:
 * "Let's remove the glitch effect on the cover, just be careful not to
 * instant remove the cover, fade it out, going up, down or coming back").
 * The picture's own box, never a copy over it.
 */
export function CoverFade({ children }: { children: ReactNode }) {
  const opacity = useTransform(coverOut, (v) => 1 - Math.min(1, Math.max(0, v)));
  return (
    <motion.div className="absolute inset-0" style={{ opacity }}>
      {children}
    </motion.div>
  );
}

/**
 * The cover's arrow box: held, it runs the update screen and loads the app
 * again behind its loading screen (Updating.tsx, useHoldToUpdate), whether or
 * not a newer one is out. A slide off cancels it.
 */
export function HoldMark() {
  const hold = useHoldToUpdate();
  return (
    <span {...hold} className="pointer-events-auto block select-none" style={{ WebkitTouchCallout: "none" }}>
      <TurnMark />
    </span>
  );
}

/** The clip's fade in, once the loading screen has gone: soft, and long enough to be seen. */
const CLIP_IN = { duration: 1.1, ease: [0.25, 0.1, 0.25, 1] as const };
/** A beat after the screen goes, so the fade is seen on its own. */
const CLIP_AFTER = 0.15;
/** A clip still not playing this long after the screen has gone fades in all the same: its still stands in until its frames come. */
const CLIP_WAIT = 2500;

export function CoverClip({ clip }: { clip: Cover }) {
  const video = useRef<HTMLVideoElement>(null);
  const here = useInView(video, { root: useFrame(), amount: 0.5 });
  const calm = useReducedMotion();
  const shown = useRef(here);
  // How much of it shows: nothing until the loading screen has gone.
  const seen = useMotionValue(0);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let ready = false;
    let gone = false;
    let late: number | undefined;
    let fade: { stop: () => void } | undefined;
    const show = () => {
      if (!ready || !gone || fade) return;
      window.clearTimeout(late);
      if (calm) return seen.set(1);
      fade = animate(seen, 1, { ...CLIP_IN, delay: CLIP_AFTER });
      // Kept clear, it may have been held back: it plays as it comes in.
      if (shown.current && v.paused) v.play().catch(() => {});
    };
    const done = () => {
      v.removeAttribute(LD_WAIT);
      if (!shown.current) v.pause();
      ready = true;
      show();
    };
    const off = onLoaded(() => {
      gone = true;
      late = window.setTimeout(() => {
        ready = true;
        show();
      }, CLIP_WAIT);
      show();
    });
    if (calm) done();
    else {
      // Set here too: a clip plays by itself only when the element itself is muted.
      v.muted = true;
      // Playing means it has its frames; refused (low power) or failed, its still stands in. Either way the bar may go.
      // (Not `canplay`: the clip starts loading from the server's page, and may be ready before this runs.)
      v.play().then(done, done);
    }
    return () => {
      off();
      window.clearTimeout(late);
      fade?.stop();
    };
  }, [calm, seen]);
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
  return (
    <motion.video
      ref={video}
      {...wait}
      src={clip.clip}
      poster={clip.still}
      muted
      loop
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      preload="auto"
      aria-hidden
      tabIndex={-1}
      className="hy-clip"
      style={{ opacity: seen }}
    />
  );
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

/**
 * A page's rail; in the quiet cut (eva01, lib/updatr/lab.ts) none: no header
 * (Marcos, 11 Dec: "Remove the header"), and the page's number is already on
 * the round key.
 */
export function Rail(props: { n: string; label: string; right?: string; on?: boolean }) {
  return CUT === "quiet" ? null : <FullRail {...props} />;
}

function FullRail({ n, label, right, on = false }: { n: string; label: string; right?: string; on?: boolean }) {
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
        <span className="hy-rail-right mono shrink-0 text-ink-soft">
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
export const pager = (i: number, of: number, alone: string) => (of > 1 ? `${pad(i + 1)} / ${pad(of)}` : alone);

/**
 * Small print that takes what is left of its cell: as many whole lines as
 * fit, the last one ending in an ellipsis, never half a line. With no room
 * for a line it shows nothing.
 */
export function Fill({ className = "", children }: { className?: string; children: ReactNode }) {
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
/** A story's franchise and kind; a film's or show's trailer only which it is (not "TV — TV"): its channel is on the status line; a magazine's piece its magazine. */
export const whatOf = (ctx: Ctx, item: Item) =>
  item.reel && (item.franchise === "film" || item.franchise === "tv")
    ? item.kind === "tv"
      ? "Series"
      : "Film"
    : isMagz(item) || isShoot(item)
      ? (item.source ?? "")
      : `${ctx.byId[item.franchise]?.code ?? ""} — ${kindLabel[item.kind]}`;
/** When it is for; an entry with no date says only what it is. */
export const whenOf = (item: Item) => (item.date || (item.when && item.status !== "out") ? whenLabel(item) : "");

/**
 * The caption line, the same everywhere: CODE — Kind · when. It is one line;
 * on a narrow plate (`wrap`) it may break, and only before the when. What
 * opens something ends the line with the drawn arrow. `by`: a credit at the
 * line's end, left out whole when the line has no room for it.
 */
export function Kick({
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
export function PlayKey({ ctx, item, k, variant, shown = true, className = "" }: { ctx: Ctx; item: Item; k: string; variant?: "a" | "b"; shown?: boolean; className?: string }) {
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
export const fit = (title: string, at: number, large: string, small: string) => (title.length > at ? small : large);

export const CLAMP = { 2: "line-clamp-2", 3: "line-clamp-3", 4: "line-clamp-4", 5: "line-clamp-5", 6: "line-clamp-6" } as const;

/* ---------- papers ---------- */

/** A folded paper is as tall as its caption: its line and a title of three lines. */
const BAND = 72;
/**
 * In the quiet cut (eva01) a folded paper keeps a good part of the page, so
 * the open one never squeezes it to a strip (Marcos, 11 Dec: "the selected
 * image is pushing too hard on the other one here, no need to make it feel so
 * small. Almost everywhere"): of two, the folded one about two fifths.
 */
/** And the papers stand apart, two plates on the paper rather than one stack (folio.css, "the quiet cut"). */
const QUIET_SEAM = 14;
const bandOf = (n: number): number | string => (CUT !== "quiet" ? BAND : n <= 2 ? "38cqh" : n === 3 ? "25cqh" : BAND);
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

function Carried({ open, flip = false, children }: { open: boolean; flip?: boolean; children: ReactNode }) {
  return (
    <motion.div initial={false} animate={{ x: open ? "0%" : flip ? `-${CARRY}` : CARRY }} transition={CARRIED} className="absolute inset-0">
      {children}
    </motion.div>
  );
}

/**
 * The folio paint alternates its papers' sides (Marcos, 10 Dec: "Alternate the
 * images, one on the left one on the right that way the text have a better
 * sense of chunking"): every other paper hangs its label on the right
 * (folio.css, hy-paper-flip) and its folded picture is carried left, so what
 * shows of it is its middle.
 */
const FLIPS = PAINT === "folio";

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
  const k = `poster-${posterId(n)}`;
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
        <Kick what={`${n.item ? "Watch" : (franchise?.code ?? n.franchise)} — ${state}`} arrow={n.video ? "play" : "downRight"} />
        <span className="poster-label">{n.label}</span>
        <span className="poster-date">{when.big}</span>
      </span>
    </div>
  );
}

/**
 * As many cards as a page holds: six, two by three (Marcos, 16 Dec: "Can we
 * show 6 per page?"; it was four, two by two), and the rest run on to a page
 * of their own instead of shrinking (Marcos, 10 Dec: "I'm pretty sure the
 * watched posters would have to be at least two pages at some point"). Seven
 * are four and three. The quiet cut (eva01) keeps them so (Marcos, 11 Dec:
 * "Leave watched posters as it was").
 */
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
  // A card that runs the page's width: every card of one or two, the first of three or five.
  const wide = (i: number) => cards.length < 3 || ((cards.length === 3 || cards.length === 5) && i === 0);
  return (
    <div className="hy-cards" data-cards={cards.length}>
      {cards.map((n, i) => (
        <Piece key={`${i}-${posterId(n)}`} className="hy-card-cell">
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
  flip = false,
}: {
  ctx: Ctx;
  item: Item;
  k: string;
  open: boolean;
  variant?: "a" | "b";
  /** Its label on the right and its picture carried left (FLIPS). */
  flip?: boolean;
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
  // Gone, the caption takes no taps: the keys under it do.
  const groundShown = useTransform(ground, (g) => (g > 0.01 ? "visible" : "hidden"));
  return (
    <div ref={box} className={`absolute inset-0 overflow-hidden ${open ? "" : "pointer-events-none"} ${flip ? "hy-paper-flip" : ""}`} style={{ touchAction: "pan-y pinch-zoom" }} {...judge.bind}>
      {/* The keys lie under the picture: they show where its glitch has taken it away, never over what is left. */}
      {open ? <JudgeKeys judge={judge} /> : null}
      <motion.div className="absolute inset-0" style={glitch}>
        <PaperStill className="hy-still" focus={watch ? undefined : item.focus?.y}>
          <Carried open={open} flip={flip}>
            <Pic ctx={ctx} item={item} k={k} variant={variant} still={watch} />
          </Carried>
          {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
        </PaperStill>
        <Disliked on={judge.verdict === "dislike"} />
      </motion.div>
      <motion.div style={{ opacity: ground, visibility: groundShown }}>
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
    </div>
  );
}

/** Where the trailer starts, past its opening cards (ratings, logos), and how long its still holds once it rolls. */
const ROLL_FROM = 6;
const ROLL_HOLD = 3;
/** One step of the player's clock longer than this is a jump, not playing. */
const ROLL_STEP = 3;

/** What a trailer's player does: rolls in place (play), waits warm at its start (prime), or isn't there (null). */
export type Roll = "play" | "prime" | null;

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
export function PaperPlayer({ video, play, clock }: { video: Video; play: boolean; clock?: { current: { played: number; duration: number } } }) {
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
      band={bandOf(items.length)}
      gap={CUT === "quiet" ? QUIET_SEAM : SEAM}
      onOpen={onOpen}
      pieces
      papers={items.map((item, i) => ({
        key: item.id,
        name: item.title,
        render: (open) => <ItemPaper ctx={ctx} item={item} k={keyOf(item)} open={open} variant={variant} watch={watch} here={here} roll={rollOf?.(i) ?? null} flip={FLIPS && i % 2 === 1} />,
      }))}
    />
  );
}

export const chunk = <T,>(list: T[], n: number): T[][] => {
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
export const CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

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
export function useOpen() {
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
export function useRolls(items: Item[], page: RefObject<HTMLDivElement | null>, root: ReturnType<typeof useFrame>, here: boolean, boot = false) {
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
export function PlatesPage({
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
  spines = false,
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
  /** The open one takes the page, the others stand beside it as spines (Shorts; Sheet). */
  spines?: boolean;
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
        spines={spines}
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
export function TrailersPage({ ctx, items, folio, rail, boot = false, label = "Trailers" }: { ctx: Ctx; items: Item[]; folio: string; rail: string; boot?: boolean; label?: string }) {
  const { page, root, seen, here, open, setOpen } = useOpen();
  const { rollOf, choose } = useRolls(items, page, root, here, boot);
  const now = items[open] ?? items[0];
  return (
    <div ref={page} className="hy-page">
      <div className="hy-head">
        <Rail n={folio} label={label} right={rail} />
        <Status text={seen ? genreOf(ctx, now) : ""}>
          <Piece as="span" className="max-w-[55%] shrink-0 truncate text-ink-soft">
            <FlapText text={seen ? (now.video?.by ?? "") : ""} flaps={CAPS} />
          </Piece>
        </Status>
      </div>
      <div className="hy-papers flex min-h-0 flex-1 flex-col">
        <ItemPapers
          ctx={ctx}
          items={items}
          label={label}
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

/** The open plate's share of its sheet's width, and of its height (gentler in the quiet cut: bandOf). */
const WIDE = CUT === "quiet" ? 0.56 : 0.62;
const TALL = CUT === "quiet" ? 0.56 : 0.6;

/**
 * Shorts (Marcos, 10 Dec: "Shorts could be almost full screen"): the open one
 * takes the page's width but its spines', its full height, near a short's own
 * 9:16 on a phone; the page's others stand beside it as spines, a sliver of
 * their pictures each, and a tap on one widens it as the open one narrows (the
 * grid's own tracks, as the sheet's: nothing scaled, nothing laid over).
 */
/** A spine's share: a finger's width on a phone, 44 pt (Marcos, 10 Dec: "the touch point of the columns is too narrow"). */
const SPINE = 0.115;
const SPINES_MAX = 4;
/** In the quiet cut, of two side by side the other keeps a third of the width, more than a spine (bandOf). */
const spineOf = (m: number) => (CUT === "quiet" && m === 2 ? 0.32 : SPINE);
const spinesOf = (n: number, open: number) => {
  const m = Math.min(n, SPINES_MAX);
  return Array.from({ length: SPINES_MAX }, (_, i) => (i >= m ? 0 : m === 1 ? 1 : i === open ? 1 - (m - 1) * spineOf(m) : spineOf(m)));
};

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
  spine = false,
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
  /** A spine beside the open one: its picture only, its words wait for it to open. */
  spine?: boolean;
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
  // Gone, the caption takes no taps: the keys under it do.
  const groundShown = useTransform(ground, (g) => (g > 0.01 ? "visible" : "hidden"));
  return (
    <motion.div ref={box} data-piece="" style={{ ...piece, touchAction: "pan-y pinch-zoom" }} {...judge.bind} className={`relative min-h-0 min-w-0 overflow-hidden ${className}`}>
      {/* The keys lie under the picture: they show where its glitch has taken it away, never over what is left. */}
      <JudgeKeys judge={judge} />
      <motion.div className="absolute inset-0" style={glitch}>
        <Pic ctx={ctx} item={item} k={k} variant={variant} />
        {mode && item.video ? <PaperPlayer key={item.video.id} video={item.video} play={mode === "play"} clock={clock} /> : null}
        <Disliked on={judge.verdict === "dislike"} />
      </motion.div>
      <div className="hy-over" style={{ opacity: away ? 0 : 1 }}>
        <motion.div className="absolute inset-0" style={{ opacity: ground, visibility: groundShown }}>
          <span className="hy-dim" style={{ opacity: open ? 0 : 1 }} />
          <div className={`hy-plate-foot ${open ? "" : "hy-plate-back"}`} style={spine ? { opacity: 0, transition: "opacity 120ms" } : { transition: "opacity 240ms 160ms" }}>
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
  spines = false,
  variant,
  here,
  rollOf,
  onOpen,
}: {
  ctx: Ctx;
  items: Item[];
  keyOf: (item: Item) => string;
  columns?: boolean;
  /** One row: the open plate takes all but the spines' share, the others stand beside it as spines. */
  spines?: boolean;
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
  // Spines: a share for each plate (four at most), its own column in one row.
  const shares0 = spinesOf(n, 0);
  const s0 = useMotionValue(shares0[0]);
  const s1 = useMotionValue(shares0[1]);
  const s2 = useMotionValue(shares0[2]);
  const s3 = useMotionValue(shares0[3]);
  const shares = [s0, s1, s2, s3].slice(0, Math.min(n, SPINES_MAX));
  const spineCols = useTransform(() => shares.map((s) => `minmax(0, ${s.get()}fr)`).join(" "));
  const select = (i: number, pace: Pace) => {
    setOpen(i);
    onOpen?.(i, pace === "tap");
    if (spines) {
      const to = spinesOf(n, i);
      shares.forEach((s, j) => (calm || pace === "now" ? s.jump(to[j]) : animate(s, to[j], paceOf(pace))));
      return;
    }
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
      style={
        spines
          ? {
              gridTemplateColumns: spineCols,
              gridTemplateRows: "minmax(0, 1fr)",
              // A caption is as wide as the open plate; a spine's is cut by its edge, and hidden.
              ["--plate-cap" as string]: `calc((100cqw - ${SEAM * (shares.length - 1)}px) * ${spinesOf(n, 0)[0]})`,
            }
          : {
              gridTemplateColumns: twoCols ? cols : undefined,
              gridTemplateRows: twoRows ? rows : undefined,
              // A caption is as wide as a plate at its narrowest.
              ["--plate-cap" as string]: `calc((100cqw - ${SEAM}px) * ${1 - WIDE})`,
            }
      }
    >
      {items.slice(0, spines ? SPINES_MAX : items.length).map((item, i) => (
        <Plate
          key={item.id}
          ctx={ctx}
          item={item}
          k={keyOf(item)}
          open={n === 1 || i === open}
          across={!spines && (!twoCols || (n === 3 && i === 0))}
          spine={spines && n > 1 && i !== open}
          variant={variant}
          here={here}
          roll={rollOf?.(i) ?? null}
          onForward={() => forward(i)}
          className={!spines && n === 3 && i === 0 ? "col-span-2" : ""}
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

/* ---------- the next date (the index's status line) ---------- */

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

/* ---------- the pages ---------- */

/** A run as sheets: four plates and three in turn, so no two pages in a row share a grid; never one alone on the last. */
function sheetsOf(run: Item[]) {
  const sheets: Item[][] = [];
  for (let i = 0; i < run.length; i += sheets[sheets.length - 1].length) sheets.push(run.slice(i, i + (sheets.length % 2 ? 3 : 4)));
  if (sheets.length > 1 && sheets[sheets.length - 1].length === 1) sheets[sheets.length - 1].unshift(sheets[sheets.length - 2].pop()!);
  return sheets;
}

export function hyperionPages(ctx: Ctx): Spec[] {
  const { issue, byId, issueNo } = ctx;
  const front: Spec[] = [];
  const latest: Spec[] = [];
  const screen: Spec[] = [];

  // 01 The cover, which is the first page (Marcos, 7 Dec: "Cover ought to be
  // cover. It starts first"). The page is the cover story's clip, a few
  // seconds of its trailer swung slowly back and forth (ctx.clip), or the
  // story's own picture in a week that has none. On it: the issue on the
  // rail, the app's mark in the upper right, the wordmark across the foot and,
  // under it, the story's line, which opens it, as a tap anywhere on the clip
  // or the picture does. It carries no key: the page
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
              <CoverFade>
                <CoverClip clip={clip} />
                <span className="hy-shade hy-shade-cover" />
                {/* The clip opens its story, as the picture does (Marcos, 9 Dec: "the cover video should send me on tap to the article of the cover"); on the native click, so a touch that stops a scroll opens nothing. */}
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
            <Piece className="absolute inset-0">
              <CoverFade>
                <Pic ctx={ctx} item={c} k={k} />
                <span className="hy-shade hy-shade-cover" style={{ opacity: ctx.away(k) ? 0 : 1 }} />
              </CoverFade>
            </Piece>
          ) : null}
          <div className="hy-over" style={{ opacity: c && ctx.away(k) ? 0 : 1 }}>
            <div className="hy-head hy-head-on">
              <div className="hy-cover-head">
                <Rail n={folio} label={`Issue ${issueNo}`} on />
                <Piece className="tone-accent hy-mark">
                  <HoldMark />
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
  // With the entries the reader follows among them (lib/updatr/watchCards.ts), the cards count dates, not games.
  const mixed = ctx.posters.some((n) => n.item);
  const counted = mixed ? `${pad(games)} ${games === 1 ? "watch" : "watches"}` : `${pad(games)} ${games === 1 ? "game" : "games"}`;
  decks.forEach((cards, pi) => {
    front.push({
      id: pi === 0 ? "next" : `next-${pi + 1}`,
      name: "Next up",
      tab: "issue",
      entry: pi === 0 ? { label: "Next up", title: `${spell(games)} ${mixed ? "watches" : "seasons"} ahead` } : undefined,
      render: (folio) => (
        <div className="hy-page">
          <div className="hy-head">
            <Rail n={folio} label="Next up" right={pager(pi, decks.length, counted)} />
          </div>
          <NextCards ctx={ctx} cards={cards} />
        </div>
      ),
    });
  });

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

  // Featured: the magazines' pieces (scripts/updatr/s2/magz.mjs), as Latest's
  // sheets are, four plates and three in turn, never one alone on the last
  // page. The line says the piece's beat; its caption, its magazine.
  const featured = issue.featured;
  const shelves = sheetsOf(featured);
  shelves.forEach((group, pi) => {
    front.push({
      id: pi === 0 ? "featured" : `featured-${pi + 1}`,
      name: "Featured",
      tab: "issue",
      entry: pi === 0 ? { label: "Featured", title: `${spell(new Set(featured.map((i) => i.source)).size)} magazines` } : undefined,
      render: (folio) => <PlatesPage ctx={ctx} items={group} folio={folio} label="Featured" slot="h-featured" rail={pager(pi, shelves.length, `${pad(featured.length)} pieces`)} />,
    });
  });

  // Photoshoots (Marcos, 9 Dec: "Have one section of photoshoots, when user
  // opens, it displays the photos in a vertical gallery"): the magazines'
  // shoots (scripts/updatr/s2/shoots.mjs), standing as the wardrobe's plates
  // do, four to a page, shared evenly. Opened, each is its photos, one under
  // the other (Detail). The caption says the magazine.
  const shoots = issue.shoots;
  const sets = shoots.length ? chunk(shoots, Math.ceil(shoots.length / Math.ceil(shoots.length / 4))) : [];
  sets.forEach((group, pi) => {
    front.push({
      id: pi === 0 ? "shoots" : `shoots-${pi + 1}`,
      name: "Photoshoots",
      tab: "issue",
      entry: pi === 0 ? { label: "Photoshoots", title: `${spell(shoots.length)} ${shoots.length === 1 ? "shoot" : "shoots"}` } : undefined,
      render: (folio) => (
        <PlatesPage ctx={ctx} items={group} folio={folio} label="Photoshoots" slot="h-shoots" rail={pager(pi, sets.length, `${pad(shoots.reduce((n, i) => n + (i.photos?.length ?? 0), 0))} photos`)} columns />
      ),
    });
  });

  // Latest: the week as one run of sheets, the reader's own and the radar's
  // three to seven (no page of picks: Marcos, 6 Dec, "remove for you"). Four
  // plates and three take turns, so no two pages in a row share a grid; a
  // plate never stands alone on the last page.
  const week = issue.week;
  const sheets = sheetsOf(week);
  const stills: Spec[] = sheets.map((group, pi) => ({
    id: pi === 0 ? "latest" : `latest-${pi + 1}`,
    name: "Latest",
    tab: "latest",
    entry: pi === 0 ? { label: "Latest", title: `${spell(week.length)} things that moved` } : undefined,
    render: (folio) => <PlatesPage ctx={ctx} items={group} folio={folio} label="Latest" slot="h-week" rail={pager(pi, sheets.length, `${pad(week.length)} frames`)} hint={pi === 0} />,
  }));

  // Trailers: what is only a video (the channels' trailers), as playlists of
  // up to five, shared evenly, as many as the week keeps. A story's own video plays from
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

  // Film & TV: the week's film and TV trailers, where the dates were (Marcos,
  // 8 Dec: "Can we remove the dates section and have a trailers section
  // (movies and tv shows)"), as the games' playlists are: up to five a page,
  // shared evenly. The dates stay on the Watching posters.
  const films = issue.screen;
  const reelsOfFilm = films.length ? chunk(films, Math.ceil(films.length / Math.ceil(films.length / 5))) : [];
  reelsOfFilm.forEach((group, pi) => {
    screen.push({
      id: pi === 0 ? "screen" : `screen-${pi + 1}`,
      name: "Film & TV",
      tab: "screen",
      entry: pi === 0 ? { label: "Film & TV", title: `${spell(films.length)} trailers` } : undefined,
      render: (folio) => <TrailersPage ctx={ctx} items={group} folio={folio} label="Film & TV" rail={pager(pi, reelsOfFilm.length, `${pad(films.length)} to watch`)} />,
    });
  });

  // The bar's Latest tab lands on the first page of its run.
  if (latest.length && !latest.some((p) => p.id === "latest")) latest[0].id = "latest";
  return [...front, ...latest, ...screen];
}
