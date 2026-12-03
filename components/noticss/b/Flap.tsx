"use client";

import { useEffect, useRef, useState, type ElementType } from "react";

/*
 * Flap in, in the paper's own type (Eva lingo; The Cubes' pixel boards are the
 * worked case, lib/axis-cube/scene.js `flapLabel`). When the words change, the
 * old ones turn to blank a letter at a time, left to right, and the new ones
 * come up as a station's split-flap board shows them: each letter turns
 * through a few others and lands on its own, left to right. Quiet.
 *
 * Each letter keeps its own width while it turns (the letter it lands on
 * holds its place, the turning one is drawn over it, inside that cell as on a
 * board: a wider one is cut at its sides), so nothing shifts, and words break
 * only between them. At rest it is plain text.
 */

const FLAPS = "abcdefghijklmnopqrstuvwxyzáéíóúñ";
/** A flap's turn (ms), and how many turns a letter takes before its own. */
const TURN = 40;
const TURNS_MIN = 2;
const TURNS_MAX = 4;
/** The old words go blank over this long, left to right; the new letters start over this long (ms). */
const OUT_SPAN = 150;
const IN_SPAN = 140;

type Run = { from: string; to: string; t0: number; out: number[]; start: number[]; spins: string[][]; end: number };

function plan(from: string, to: string, t0: number, flaps = FLAPS): Run {
  const outStep = Math.min(18, OUT_SPAN / Math.max(1, from.length));
  const inStep = Math.min(16, IN_SPAN / Math.max(1, to.length));
  const out = [...from].map((_, i) => i * outStep);
  const outEnd = from.trim() ? out[out.length - 1] + TURN : 0;
  const start = [...to].map((_, i) => outEnd + i * inStep);
  const spins = [...to].map((ch) => {
    if (ch === " ") return [];
    const n = TURNS_MIN + Math.floor(Math.random() * (TURNS_MAX - TURNS_MIN + 1));
    return Array.from({ length: n }, () => flaps[Math.floor(Math.random() * flaps.length)]);
  });
  const end = Math.max(outEnd, ...start.map((s, i) => s + spins[i].length * TURN)) + TURN;
  return { from, to, t0, out, start, spins, end };
}

/** What each letter shows `t` ms into the run, and which words it is laying out. */
function frame(r: Run, t: number): { words: string; glyphs: string[] } {
  const outEnd = r.from.trim() ? r.out[r.out.length - 1] + TURN : 0;
  if (t < outEnd) return { words: r.from, glyphs: [...r.from].map((ch, i) => (t >= r.out[i] ? " " : ch)) };
  return {
    words: r.to,
    glyphs: [...r.to].map((ch, i) => {
      if (ch === " " || t < r.start[i]) return " ";
      const k = Math.floor((t - r.start[i]) / TURN);
      return k < r.spins[i].length ? r.spins[i][k] : ch;
    }),
  };
}

export function FlapText({
  text,
  className = "",
  as: Tag = "span",
  flaps,
}: {
  text: string;
  className?: string;
  as?: ElementType;
  /** What the letters turn through on the way (default: lower-case letters; a code turns through its own alphabet). */
  flaps?: string;
}) {
  const [view, setView] = useState<{ words: string; glyphs: string[] | null }>({ words: text, glyphs: null });
  const shown = useRef(text);
  const raf = useRef(0);
  useEffect(() => {
    if (text === shown.current) return;
    cancelAnimationFrame(raf.current);
    if (typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = text;
      raf.current = requestAnimationFrame(() => setView({ words: text, glyphs: null }));
      return () => cancelAnimationFrame(raf.current);
    }
    const run = plan(shown.current, text, performance.now(), flaps);
    shown.current = text;
    const step = (now: number) => {
      const t = now - run.t0;
      if (t >= run.end) return setView({ words: run.to, glyphs: null });
      setView(frame(run, t));
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [text, flaps]);

  if (!view.glyphs) return <Tag className={className}>{view.words}</Tag>;
  // Turning: each word unbreakable, each letter holding its own width under the one turning over it.
  let i = 0;
  const glyphs = view.glyphs;
  return (
    <Tag className={className} aria-label={text}>
      {view.words.split(" ").map((word, w, all) => {
        const cells = [...word].map((ch) => {
          const g = glyphs[i++];
          return (
            <span key={i} className="relative inline-block overflow-x-clip" aria-hidden>
              <span className="invisible">{ch}</span>
              <span className="absolute inset-0 text-center">{g}</span>
            </span>
          );
        });
        if (w < all.length - 1) i++; // the space between words
        return (
          <span key={w}>
            <span className="whitespace-nowrap">{cells}</span>
            {w < all.length - 1 ? " " : null}
          </span>
        );
      })}
    </Tag>
  );
}
