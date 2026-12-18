"use client";
import { memo, useLayoutEffect, useRef } from "react";
import { busy } from "@/lib/cal35/telemetry";

// flap in (Eva lingo): a number lands like a station's split-flap board. Each digit turns through a few others and
// lands on its own, left to right, starting after `delay` ms (the cascade's stagger: a result starts once the
// number it reads from has landed). Quiet: no sound. Only a change flaps; the first paint lands at once.
//
// The turning digits never go through React: one rAF loop per flap writes the span's text, and React renders the
// span once. A cascade over a hundred numbers costs a hundred text writes a frame, not a hundred renders.
const DIGITS = "0123456789";
const TICK = 38;
// while a finger scrubs a value (the slider), numbers land at once: a flap per frame would be noise
let quiet = false;
export const setQuiet = (q: boolean) => { quiet = q; };

export const Flap = memo(function Flap({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const last = useRef<string | null>(null);
  const raf = useRef(0);
  const wait = useRef(delay);
  useLayoutEffect(() => {
    wait.current = delay;
  });

  useLayoutEffect(() => {
    const node = el.current!;
    if (last.current === null || last.current === text || quiet) { cancelAnimationFrame(raf.current); node.textContent = text; last.current = text; return; }
    const from = last.current;
    last.current = text;
    cancelAnimationFrame(raf.current);
    const len = Math.max(text.length, from.length);
    // right-align old and new, as digits sit in a tabular column
    const a = from.padStart(len, " ").split("");
    const b = text.padStart(len, " ").split("");
    // each changed place: when it starts, how many turns, and the last turn it showed
    const plan = b.map((ch, i) => (a[i] === ch ? null : { at: wait.current + i * 28, turns: /\d/.test(ch) ? 3 + (i % 3) : 1, shown: -1 }));
    const cur = [...a];
    const t0 = performance.now();
    const step = (t: number) => {
      const gone = t - t0;
      let done = true, dirty = false;
      plan.forEach((p, i) => {
        if (!p) return;
        const k = Math.min(p.turns - 1, Math.floor((gone - p.at) / TICK));
        if (k < p.turns - 1) done = false;
        if (k < 0 || k === p.shown) return;
        p.shown = k;
        dirty = true;
        cur[i] = k === p.turns - 1 ? b[i] : /\d/.test(b[i]) ? DIGITS[Math.floor(Math.random() * 10)] : " ";
      });
      if (dirty) node.textContent = cur.join("").replace(/^ +/, "");
      if (!done) { busy("flap"); raf.current = requestAnimationFrame(step); }
    };
    raf.current = requestAnimationFrame(step);
  }, [text]);
  useLayoutEffect(() => () => cancelAnimationFrame(raf.current), []);

  return <span ref={el} className={className} />;
});
