"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { harmonics } from "@/lib/harmonics";
import { FRAME_R, useFrame } from "./Frame";

/*
 * The list of changes (docs/changelog.md, "In the app"): release notes over
 * the issue, opened from the version at the foot of the colophon. One long
 * list, newest first: each version's number (the newest with its date) and
 * Claude's line, the output. A tap on the line unfolds what Marcos said, the
 * input, above it in grey; another folds it. The details stay in the file.
 *
 * It takes the frame's box like every overlay (u-framed) and leaves the same
 * ways: a pull down from its top, a swipe to the right, a push on past its
 * end against friction, Escape, or the key at its foot.
 *
 * The text is the app's own CHANGELOG.md: fetched the first time the list
 * opens (app/(updatr)/kit/updatr/changelog), or carried in the page by the
 * artifact build, which has no server.
 */
declare const __UPDATR_CHANGELOG__: string | undefined;
const CHANGELOG = "/kit/updatr/changelog";
const EMBEDDED = typeof __UPDATR_CHANGELOG__ === "string" && __UPDATR_CHANGELOG__ ? __UPDATR_CHANGELOG__ : null;

type Said = { text: string; bug: boolean };
type Entry = { ver: string; date: string; said: Said[]; claude: string[] };

// The entry format of docs/changelog.md: `## x.y.z · date`, Claude's line, then what Marcos said (an ask or a bug).
function parseLog(md: string): Entry[] {
  const out: Entry[] = [];
  let cur: Entry | null = null;
  let first: string | null = null;
  const close = () => {
    if (cur && !cur.claude.length && first) cur.claude.push(first);
  };
  for (const l of md.split("\n")) {
    const h = /^## (\d+\.\d+\.\d+) · (.+)$/.exec(l);
    if (h) {
      close();
      cur = { ver: h[1], date: h[2], said: [], claude: [] };
      first = null;
      out.push(cur);
      continue;
    }
    if (/^## /.test(l)) {
      close();
      cur = null;
      continue;
    }
    if (!cur) continue;
    let m: RegExpExecArray | null;
    if ((m = /^\*\*Claude:\*\*\s*(.*)$/.exec(l))) cur.claude.push(m[1]);
    else if ((m = /^Asked by Marcos,? (.*?): "(.*)"\s*$/.exec(l))) cur.said.push({ text: m[2], bug: false });
    else if ((m = /^- \*\*Bug fix\.\*\* Marcos,? (.*?): "(.*)"\s*$/.exec(l))) cur.said.push({ text: m[2], bug: true });
    else if (!first && (m = /^- (.*)$/.exec(l))) first = m[1];
  }
  close();
  return out;
}

const plain = (s: string) =>
  s
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/\s*\(\[?#\d+\]?\)\s*$/, "");

/** Past these, a pull, a swipe or a push closes the list; short of them it springs back. */
const PULL = 90;
const SWIPE = 90;
const PUSH = 110;

export function Changes({ open, onClose, version }: { open: boolean; onClose: () => void; version: string }) {
  const sheet = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const [entries, setEntries] = useState<Entry[] | null>(() => (EMBEDDED ? parseLog(EMBEDDED) : null));
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  // A fresh open starts with nothing unfolded (set while rendering, as React suggests, not in an effect).
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) setShown({});
  }
  // Its place: off below the frame while shut, home while open; a finger moves it from there.
  const y = useMotionValue(0);
  const x = useMotionValue(0);
  const away = useMotionValue(1);
  const lift = useTransform(() => `calc(${away.get() * 100}% + ${y.get()}px)`);
  const shade = useTransform(() => (1 - away.get()) * (1 - Math.min(1, Math.max(x.get(), y.get()) / 400)) * 0.5);
  // In the frame, the key at its lower left corner follows the frame's curve: 16 px in from both edges.
  const edge = useFrame() ? harmonics(FRAME_R, 16, 0) : 0;

  useEffect(() => {
    if (!open || entries) return;
    fetch(CHANGELOG)
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then((md) => setEntries(parseLog(md)))
      .catch(() => setFailed(true));
  }, [open, entries]);

  // In on a spring that shows its pass; out without one. A fresh open starts at the top.
  useEffect(() => {
    if (open) {
      if (scroll.current) scroll.current.scrollTop = 0;
      x.set(0);
      y.set(0);
    }
    const c = calm ? { duration: 0 } : open ? springs.expanding : springs.shrinking;
    const a = animate(away, open ? 0 : 1, c);
    const b = animate(x, 0, c);
    const d = animate(y, 0, c);
    return () => {
      a.stop();
      b.stop();
      d.stop();
    };
  }, [open, calm, away, x, y]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onClose]);

  // A pull down from its top, a swipe right, or a push on past its end: it follows the finger, and closes past a mark.
  useEffect(() => {
    const el = sheet.current;
    const sc = scroll.current;
    if (!el || !sc) return;
    let g: { id: number; x: number; y: number; top: boolean; end: boolean; mode: "" | "side" | "down" | "past" | "scroll"; d: number } | null = null;
    const back = () => {
      animate(x, 0, springs.snappy);
      animate(y, 0, springs.snappy);
    };
    const start = (e: TouchEvent) => {
      if (g) {
        if (g.mode && g.mode !== "scroll") back();
        g = null;
        return;
      }
      const t = e.touches[0];
      g = { id: t.identifier, x: t.clientX, y: t.clientY, top: sc.scrollTop <= 0, end: sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 1, mode: "", d: 0 };
    };
    const move = (e: TouchEvent) => {
      if (!g) return;
      const t = Array.from(e.touches).find((p) => p.identifier === g!.id);
      if (!t) return;
      const dx = t.clientX - g.x;
      const dy = t.clientY - g.y;
      if (!g.mode) {
        if (Math.hypot(dx, dy) < 8) return;
        g.mode = dx > Math.abs(dy) ? "side" : g.top && dy > 0 ? "down" : g.end && dy < 0 ? "past" : "scroll";
      }
      if (g.mode === "scroll") return;
      if (!e.cancelable) {
        g.mode = "scroll";
        back();
        return;
      }
      e.preventDefault();
      g.d = Math.max(0, g.mode === "side" ? dx : g.mode === "down" ? dy : -dy);
      if (g.mode === "side") x.set(g.d);
      else if (g.mode === "down") y.set(g.d * 0.7);
      // Against friction: it gives a little, and less the further it goes.
      else y.set(-Math.min(48, g.d * 0.25));
    };
    const end = (e: TouchEvent) => {
      if (!g || !Array.from(e.changedTouches).some((p) => p.identifier === g!.id)) return;
      const mark = g.mode === "side" ? SWIPE : g.mode === "down" ? PULL : PUSH;
      const go = e.type === "touchend" && g.mode && g.mode !== "scroll" && g.d > mark;
      if (go) {
        haptic.select();
        onClose();
      } else if (g.mode && g.mode !== "scroll") back();
      g = null;
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [onClose, x, y]);

  return (
    <div className="u-framed z-[60]" style={{ pointerEvents: open ? "auto" : "none" }} aria-hidden={!open}>
      <motion.div aria-hidden className="absolute inset-0 bg-black" style={{ opacity: shade }} onClick={onClose} />
      <motion.div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label="Changes"
        inert={!open}
        className="u-log tone-inverse absolute inset-0 flex flex-col"
        style={{ x, y: lift }}
      >
        <div ref={scroll} className="u-log-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-[calc(28px+var(--sat))]">
          <header className="flex items-baseline justify-between border-b border-ink pb-3">
            <span className="u-part text-[14px] font-medium">Changes</span>
            <span className="mono text-ink-soft">Updatr · v{version}</span>
          </header>
          {failed ? (
            <p className="mono py-4 text-ink-soft">The list didn&rsquo;t load.</p>
          ) : !entries ? (
            <p className="mono py-4 text-ink-soft">Loading…</p>
          ) : (
            entries.map((e, i) => {
              const on = !!shown[e.ver];
              const can = e.said.length > 0;
              const line = e.claude.map(plain).join(" ");
              return (
                <article key={e.ver} className={`u-rel${on ? " on" : ""}`}>
                  <h3 className="flex items-baseline gap-3">
                    <span className="u-num text-[22px] font-bold leading-none tracking-[-0.02em]">{e.ver}</span>
                    {i === 0 ? <span className="mono text-ink-soft">{e.date}</span> : null}
                  </h3>
                  <div className="u-rel-fold" aria-hidden={!on}>
                    <div>
                      {e.said.map((q, k) => (
                        <p key={k} className="u-rel-said">
                          <b className="mono">{q.bug ? "Input · bug" : "Input"}</b>
                          {q.text}
                        </p>
                      ))}
                    </div>
                  </div>
                  {can ? (
                    <button
                      type="button"
                      className="u-rel-line"
                      aria-expanded={on}
                      onClick={() => {
                        haptic.select();
                        setShown((s) => ({ ...s, [e.ver]: !s[e.ver] }));
                      }}
                    >
                      <b className="mono">Output</b>
                      {line}
                    </button>
                  ) : (
                    <p className="u-rel-line">{line}</p>
                  )}
                </article>
              );
            })
          )}
        </div>
        {/* The cut: a line, so the list reads as sliding under the foot. */}
        <div className="flex flex-none items-center gap-3 border-t border-ink px-4 pb-4 pt-3">
          <button
            type="button"
            onClick={() => {
              haptic.select();
              onClose();
            }}
            className="grid h-12 w-12 place-items-center bg-ink text-paper"
            style={{ borderBottomLeftRadius: edge, WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
            </svg>
          </button>
          <span className="mono text-ink-soft">Tap a line for what was asked</span>
        </div>
      </motion.div>
    </div>
  );
}
