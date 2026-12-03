"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { slotName } from "@/data/noticss/types";
import { editionKey, type EditionRef, type EntryRef } from "@/lib/noticss/editions";
import { dayMonth, shortDate, weekday } from "@/lib/noticss/format";

/*
 * Titulares' edition switch: one chip, the edition on screen. A tap on it
 * opens the list of editions as Cube OS's menu opens (The Cubes): in two moves
 * that run into each other, down out of the chip as wide as it, then out to
 * the right on a spring, a little past and back, the rows uncovered as it
 * widens. It folds back the other way, in first and then up.
 *
 * It closes with a tap on the chip or anywhere else (that tap does nothing
 * more), a slide to the right or a pull down on it, Escape, or a pick: the
 * list folds away first, then the paper turns to that edition.
 *
 * The list is drawn in the frame's own layer (a portal into the vvv frame),
 * over the cover and the tray, so it can run down past the cover's column:
 * the column clips what is inside it.
 */

/** Opening: springy, a little past and back. Closing: straight in. */
const OPEN_H = { type: "spring", stiffness: 300, damping: 22 } as const;
const OPEN_W = { type: "spring", stiffness: 240, damping: 20 } as const;
const SHUT = { type: "spring", stiffness: 900, damping: 60 } as const;
/** The second move starts when the first is this far along. */
const HANDOFF = 0.85;

const label = (e: EditionRef) =>
  `Nº ${e.number} · ${e.slot ? `${shortDate(e.date)} · ${slotName[e.slot]}` : dayMonth(e.date)}`;

/**
 * The chip: the edition's number and its slot. Its date is the cover's line
 * above it (one date on the page, 1.3.5); only a short screen, which hides
 * that line, shows it here.
 */
function ChipLabel({ e }: { e: EditionRef }) {
  return (
    <span>
      {`Nº ${e.number}`}
      <span className="hidden [@media(max-height:640px)]:inline">{` · ${e.slot ? shortDate(e.date) : dayMonth(e.date)}`}</span>
      {e.slot ? ` · ${slotName[e.slot]}` : ""}
    </span>
  );
}

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 6"
      width="10"
      height="6"
      aria-hidden
      className={className}
    >
      <path
        d="M1 1l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function EditionPicker({
  editions,
  current,
  onPick,
}: {
  editions: EntryRef[];
  current: EditionRef;
  onPick: (i: number) => void;
}) {
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const wrap = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ cw: 0, ch: 0, fw: 0, fh: 0 });
  /** The frame the list is drawn in, and where the chip sits in it. */
  const [frame, setFrame] = useState<{
    el: HTMLElement;
    x: number;
    y: number;
  } | null>(null);
  /** The two moves, 0 to 1: down (ph) and out (pw); the card's size follows them. */
  const ph = useMotionValue(0);
  const pw = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  const dims = useRef(size);
  useEffect(() => {
    const fit = () => {
      const d = dims.current;
      width.set(d.cw + (d.fw - d.cw) * pw.get());
      height.set(d.ch + (d.fh - d.ch) * Math.max(0, ph.get()));
    };
    dims.current = size;
    fit();
    const a = ph.on("change", fit);
    const b = pw.on("change", fit);
    return () => {
      a();
      b();
    };
  }, [size, ph, pw, width, height]);
  const turn = useTransform(ph, [0, 1], [0, 180]);
  const runs = useRef<AnimationPlaybackControls[]>([]);
  const stopAll = () => {
    runs.current.forEach((r) => r.stop());
    runs.current = [];
  };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Where the chip sits in the frame, as the list opens.
  useLayoutEffect(() => {
    if (phase !== "open" || !chip.current || frame) return;
    const el = chip.current.closest("[data-vvv]") as HTMLElement | null;
    if (!el) return;
    const c = chip.current.getBoundingClientRect();
    const f = el.getBoundingClientRect();
    setFrame({ el, x: c.left - f.left, y: c.top - f.top });
  }, [phase, frame]);
  // Measured once the list is drawn: the chip, the list at its full size, and the room under the chip (to near the frame's foot).
  useLayoutEffect(() => {
    if (phase !== "open" || !frame || !chip.current || !content.current) return;
    const c = chip.current.getBoundingClientRect();
    const room = frame.el.getBoundingClientRect().bottom - c.top - 96;
    setSize({
      cw: c.width,
      ch: c.height,
      fw: Math.max(c.width, content.current.scrollWidth),
      fh: Math.min(content.current.scrollHeight, room),
    });
  }, [phase, frame]);

  // Then it opens: down, and out once the first move is nearly there.
  useEffect(() => {
    if (phase !== "open" || !size.fw) return;
    stopAll();
    if (reduced()) {
      ph.set(1);
      pw.set(1);
      return;
    }
    let out = false;
    const off = ph.on("change", (v) => {
      if (out || v < HANDOFF) return;
      out = true;
      runs.current.push(animate(pw, 1, OPEN_W));
    });
    runs.current.push(animate(ph, 1, OPEN_H));
    return () => off();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, size.fw]);

  const close = (then?: () => void) => {
    if (phase !== "open") return;
    setPhase("closing");
    stopAll();
    const done = () => {
      setPhase("closed");
      setFrame(null);
      setSize({ cw: 0, ch: 0, fw: 0, fh: 0 });
      ph.set(0);
      pw.set(0);
      then?.();
    };
    if (reduced()) return done();
    let down = false;
    const off = pw.on("change", (v) => {
      if (down || v > 0.2) return;
      down = true;
      off();
      runs.current.push(animate(ph, 0, { ...SHUT, onComplete: done }));
    });
    runs.current.push(animate(pw, 0, SHUT));
  };

  // Anywhere else, a touch only closes it; Escape too.
  useEffect(() => {
    if (phase !== "open") return;
    const outside = (e: Event) => {
      if (
        wrap.current?.contains(e.target as Node) ||
        card.current?.contains(e.target as Node)
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      haptic.select();
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("touchstart", outside, {
      capture: true,
      passive: false,
    });
    document.addEventListener("mousedown", outside, true);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("touchstart", outside, true);
      document.removeEventListener("mousedown", outside, true);
      window.removeEventListener("keydown", onKey);
    };
  });

  // A slide to the right or a pull down on the list closes it; a row that was slid over is not a pick.
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const s = swipe.current;
    if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8) s.moved = true;
  };
  const onUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if ((dx > 60 && dx > Math.abs(dy)) || (dy > 60 && dy > Math.abs(dx))) {
      haptic.select();
      close();
    }
  };
  const slid = () => !!swipe.current?.moved;

  const others = editions
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => editionKey(e) !== editionKey(current));

  return (
    <div
      ref={wrap}
      data-own-gesture={phase !== "closed" ? true : undefined}
      className="relative z-10 mt-3 self-start [@media(max-height:700px)]:mt-2"
    >
      <button
        ref={chip}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={phase === "open"}
        onClick={() => {
          haptic.select();
          if (phase === "closed") setPhase("open");
          else close();
        }}
        className="flex items-center gap-2 rounded-full bg-paper px-3 py-[6px] text-[13px] italic text-ink"
      >
        <ChipLabel e={current} />
        <Chevron className="text-ink-soft" />
      </button>

      {phase !== "closed" && frame
        ? createPortal(
            <motion.div
              ref={card}
              data-own-gesture
              role="listbox"
              aria-label="Ediciones"
              className="absolute z-[45] overflow-hidden rounded-[16px] bg-paper text-ink shadow-[0_10px_28px_rgba(0,0,0,.28)]"
              style={
                size.fw
                  ? { left: frame.x, top: frame.y, width, height }
                  : { left: frame.x, top: frame.y, visibility: "hidden" }
              }
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
            >
              <div ref={content} className="w-max min-w-full">
                {/* The chip again, at the same place: the list grows out of it. */}
                <button
                  type="button"
                  aria-selected
                  role="option"
                  onClick={() => !slid() && close()}
                  className="flex w-full items-center gap-2 whitespace-nowrap px-3 py-[6px] text-left text-[13px] italic"
                >
                  <ChipLabel e={current} />
                  <motion.span
                    style={{ rotate: turn }}
                    className="inline-flex text-ink-soft"
                  >
                    <Chevron />
                  </motion.span>
                </button>
                <div className="mx-3 border-t border-rule-soft" />
                <div
                  className="overflow-y-auto overscroll-contain p-1"
                  style={{
                    maxHeight: size.fh ? size.fh - size.ch - 1 : undefined,
                    touchAction: "pan-y",
                  }}
                >
                  {others.map(({ e, i }) => (
                    <button
                      key={editionKey(e)}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => {
                        if (slid()) return;
                        haptic.select();
                        close(() => onPick(i));
                      }}
                      className="flex w-full items-baseline justify-between gap-6 whitespace-nowrap rounded-[12px] px-2 py-[7px] text-left text-[14px] italic active:bg-ink/[0.06]"
                    >
                      <span>{label(e)}</span>
                      <span className="mono text-ink-faint">
                        {weekday(e.date).slice(0, 3)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>,
            frame.el,
          )
        : null}
    </div>
  );
}
