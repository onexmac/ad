"use client";
import { useEffect, useRef, useState } from "react";

// flap in (Eva lingo): a number lands like a station's split-flap board. Each digit turns through a few others and
// lands on its own, left to right, starting after `delay` ms (the cascade's stagger: a result starts once the
// number it reads from has landed). Quiet: no sound. Only a change flaps; the first paint lands at once.
const DIGITS = "0123456789";
const TICK = 38;

export function Flap({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  const [shown, setShown] = useState(text);
  const last = useRef(text);
  const timers = useRef<number[]>([]);
  const wait = useRef(delay);
  useEffect(() => {
    wait.current = delay;
  });

  useEffect(() => {
    if (text === last.current) return;
    const from = last.current;
    last.current = text;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const len = Math.max(text.length, from.length);
    // right-align old and new, as digits sit in a tabular column
    const a = from.padStart(len, " ").split("");
    const b = text.padStart(len, " ").split("");
    const cur = [...a];
    b.forEach((ch, i) => {
      if (a[i] === ch) return;
      const turns = /\d/.test(ch) ? 3 + (i % 3) : 1;
      for (let k = 0; k < turns; k++) {
        timers.current.push(
          window.setTimeout(() => {
            cur[i] = k === turns - 1 ? ch : /\d/.test(ch) ? DIGITS[Math.floor(Math.random() * 10)] : " ";
            setShown(cur.join("").replace(/^ +/, ""));
          }, wait.current + i * 28 + k * TICK),
        );
      }
    });
  }, [text]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return <span className={className}>{shown}</span>;
}
