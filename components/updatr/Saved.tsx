"use client";

import { useContext, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type RefObject } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import type { Item } from "@/data/updatr/types";
import { isoDate, isoWeekMonday, pad } from "@/lib/updatr/format";
import { keepCard, useSaved } from "@/lib/updatr/saved";
import { scrollTarget } from "@/lib/updatr/scroller";
import { useWatching } from "@/lib/updatr/watch";
import { Bookmark, Eye } from "./Bookmark";
import { SheetPick } from "./Editions";
import { isHolding } from "./HoldImage";
import { FlapWords, swallowClick, useGlitch } from "./Judge";
import { CLAMP, whatOf, whenOf } from "./looks/hyperion";
import { Piece, Pic, type Ctx } from "./looks/kit";
import { ripple } from "./ripple";

/*
 * Saved, above the cover: the sheet the cover's pull brings down
 * (Editions.tsx; Marcos, 11 Dec: "the first thing the user sees at the bottom
 * of this page is the two weeks of the latest editions, and above that we
 * start the list of the bookmarked items, swiping to the right brings (flap
 * out reveal) an icon to remove it from bookmarked and also one to watch
 * it"; then, the same day: "Calendar and bookmarks should go above the cover
 * like before"). The sheet opens at its end, on the weeks.
 *
 * - At its foot, the two weeks of editions (none is kept past 16 days), the
 *   older week above, as the calendar has them: a tap on a week opens its issue.
 * - Above them, what the bookmark's right choice saved (components/updatr/
 *   ItemSave.tsx), the last saved nearest the weeks, the list running up the
 *   sheet.
 * - A row slid right clears as a post on main does when slid left (Judge.tsx):
 *   its words flap out and its picture glitches out with the finger, and two
 *   keys come in from its left edge, watch (the eye, the diamond's left) and
 *   take out of saved (the crossed bookmark, its right). The taken-out row
 *   stays two seconds with its key red, then shrinks out (zero jerks); a
 *   second tap on the key keeps it.
 */

/** A slide right past this (and more sideways than down) is the row's. */
const ENGAGE_PX = 10;
/** The slide that clears the row and brings the keys all the way in. */
const OPEN_PX = 120;
/** Let go past this share of OPEN_PX (or flung right), it stays open. */
const OPEN_SHARE = 0.45;
/** Past open, the row gives this share of the finger's travel. */
const RUBBER = 0.25;
const FLING_PX_MS = 0.5;
/** The keys' side (hy-judge-key) and the room between them. */
const KEY = 56;
const GAP = 6;
/** How long a taken-out row stays, showing it, before it goes (zero jerks). */
const LEAVE_MS = 2000;
/** A watched row shows its key filled this long before it closes. */
const WATCH_SHOWN_MS = 420;

const SETTLE = { type: "spring", stiffness: 420, damping: 38 } as const;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** One row open at a time: opening another puts the last one back. */
let shut: (() => void) | null = null;

type Reveal = {
  out: MotionValue<number>;
  /** How far the keys still have to come, in pixels. */
  shift: MotionValue<number>;
  open: boolean;
  close: () => void;
  bind: {
    onPointerDown: (e: RPointerEvent<HTMLElement>) => void;
    onPointerMove: (e: RPointerEvent<HTMLElement>) => void;
    onPointerUp: (e: RPointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: RPointerEvent<HTMLElement>) => void;
  };
};

/** The slide right on a row (`box`: the row's own element, which takes the handlers in `bind`). */
function useReveal(box: RefObject<HTMLElement | null>): Reveal {
  const x = useMotionValue(0);
  // Where the keys rest, left of the row's left edge: half its width and a key, kept up to date with its width.
  const span = useMotionValue(10_000);
  const out = useTransform(x, (v) => clamp01(v / OPEN_PX));
  const shift = useTransform(() => (1 - out.get()) ** 1.6 * span.get());
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const shutBy = useRef<number | null>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; from: number; on: boolean; dead: boolean; lx: number; lt: number; vx: number } | null>(null);

  const closeRef = useRef<() => void>(() => {});
  const me = useRef(() => closeRef.current());
  const settle = (to: number) => {
    if (to === 0) {
      openRef.current = false;
      setOpen(false);
      if (shut === me.current) shut = null;
    } else {
      if (shut && shut !== me.current) shut();
      shut = me.current;
      openRef.current = true;
      setOpen(true);
    }
    return animate(x, to, SETTLE);
  };
  const close = () => void settle(0);
  useLayoutEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    const mine = me.current;
    return () => {
      if (shut === mine) shut = null;
    };
  }, []);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => span.set(el.offsetWidth / 2 + KEY + GAP);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [box, span]);

  // Open, a tap elsewhere or a scroll (the page's or the list's) puts it back.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const keys = box.current?.querySelector("[data-judge-keys]");
      if (keys && e.target instanceof Node && keys.contains(e.target)) return;
      if (box.current && e.target instanceof Node && box.current.contains(e.target)) {
        // A tap on the row itself puts it back, and only that: no article, no new slide.
        swallowClick();
        shutBy.current = e.pointerId;
      }
      closeRef.current();
    };
    const page = scrollTarget();
    // The sheet it is in (Editions.tsx) scrolls, not the page.
    const list = box.current?.closest("[data-sheet]");
    const onScroll = () => closeRef.current();
    document.addEventListener("pointerdown", away, true);
    page.addEventListener("scroll", onScroll, { passive: true });
    list?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", away, true);
      page.removeEventListener("scroll", onScroll);
      list?.removeEventListener("scroll", onScroll);
    };
  }, [open, box]);

  const end = (e: RPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    swallowClick();
    const flung = !cancelled && Math.abs(d.vx) > FLING_PX_MS ? (d.vx > 0 ? 1 : 0) : null;
    if (flung === 1 || (flung === null && x.get() > OPEN_PX * OPEN_SHARE)) {
      if (!openRef.current) haptic.select();
      return void settle(OPEN_PX);
    }
    close();
  };

  const bind: Reveal["bind"] = {
    onPointerDown: (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (shutBy.current === e.pointerId) {
        shutBy.current = null;
        return;
      }
      x.stop();
      drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: x.get(), on: false, dead: false, lx: e.clientX, lt: e.timeStamp, vx: 0 };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId || d.dead) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (!d.on) {
        // Down first, or a held picture: not ours.
        if (Math.abs(dy) > ENGAGE_PX && Math.abs(dy) >= Math.abs(dx)) return void (d.dead = true);
        if (isHolding()) return void (d.dead = true);
        const way = openRef.current ? Math.abs(dx) : dx;
        if (way < ENGAGE_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        d.on = true;
        d.x0 = e.clientX;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      }
      const dt = Math.max(1, e.timeStamp - d.lt);
      d.vx = 0.7 * ((e.clientX - d.lx) / dt) + 0.3 * d.vx;
      d.lx = e.clientX;
      d.lt = e.timeStamp;
      const raw = d.from + (e.clientX - d.x0);
      x.set(raw <= 0 ? 0 : raw <= OPEN_PX ? raw : OPEN_PX + (raw - OPEN_PX) * RUBBER);
    },
    onPointerUp: (e) => end(e, false),
    onPointerCancel: (e) => end(e, true),
  };

  return { out, shift, open, close, bind };
}

/** The two keys, in the middle of the cleared row: watch (the eye) and take out (the crossed bookmark), coming in from its left edge, take-out leading. */
function Keys({ reveal, watched, leaving, onWatch, onRemove }: { reveal: Reveal; watched: boolean; leaving: boolean; onWatch: () => void; onRemove: () => void }) {
  const { out, shift, open } = reveal;
  // At rest there are no keys at all, wherever they would sit.
  const shown = useTransform(out, (v) => (v > 0.001 ? "visible" : "hidden"));
  const removeX = useTransform(() => -shift.get());
  const watchX = useTransform(() => -shift.get() * 1.18);
  return (
    <motion.div data-judge-keys="" className={`hy-judge ${open ? "hy-judge-open" : ""}`} aria-hidden={!open} style={{ visibility: shown }}>
      <motion.button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label={watched ? "Stop watching" : "Watch its date"}
        onClick={onWatch}
        className="hy-judge-key"
        style={{ x: watchX }}
      >
        <Eye on={watched} size="20px" />
      </motion.button>
      <motion.button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label={leaving ? "Keep it saved" : "Take out of saved"}
        onClick={onRemove}
        className={`hy-judge-key ${leaving ? "fo-saved-gone" : ""}`}
        style={{ x: removeX, zIndex: 1 }}
      >
        <Bookmark on={false} crossed size="20px" />
      </motion.button>
    </motion.div>
  );
}

/** One saved entry: its picture, what it is and its title; slid right, its keys. */
function Row({ ctx, item, watched, leaving, onWatch, onRemove }: { ctx: Ctx; item: Item; watched: boolean; leaving: boolean; onWatch: () => void; onRemove: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const reveal = useReveal(box);
  const glitch = useGlitch(reveal.out, true);
  const marks = useTransform(reveal.out, (v) => 1 - clamp01(v / 0.3));
  const k = `f-saved-${item.id}`;
  // A copy from another device may not know its game: its source says what it is.
  const what = ctx.byId[item.franchise] ? whatOf(ctx, item) : item.source || "Saved";
  const when = whenOf(item);
  const off = reveal.open ? ({ pointerEvents: "none" } as const) : undefined;
  return (
    // data-own-x: the slide right is the row's, not the sheet's swipe away (Editions.tsx).
    <div ref={box} data-own-x="" className={`fo-saved-row ${leaving ? "fo-saved-leaving" : ""}`} style={{ touchAction: "pan-y pinch-zoom" }} {...reveal.bind}>
      <Keys
        reveal={reveal}
        watched={watched}
        leaving={leaving}
        onWatch={() => {
          onWatch();
          window.setTimeout(() => reveal.close(), WATCH_SHOWN_MS);
        }}
        onRemove={onRemove}
      />
      <div className="fo-saved-plate" style={off}>
        <motion.div className="fo-plate absolute inset-0" style={glitch}>
          <Pic ctx={ctx} item={item} k={k} />
        </motion.div>
      </div>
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
        className="fo-saved-words"
        style={off}
      >
        <span className="hy-kick flex items-center gap-2 text-ink-soft">
          {watched ? (
            <motion.span aria-label="Watching" className="flex text-ink" style={{ opacity: marks }}>
              <Eye on size="12px" />
            </motion.span>
          ) : null}
          <span className="min-w-0 truncate">
            <FlapWords text={when ? `${what} · ${when}` : what} out={reveal.out} />
          </span>
        </span>
        <span className={`fo-title fo-t5 mt-1 ${CLAMP[2]}`}>
          <FlapWords text={item.title} out={reveal.out} />
        </span>
      </motion.button>
    </div>
  );
}

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * The two weeks of editions at the page's foot, as the calendar draws them
 * (Editions.tsx): the week's number, then its days, the ones that brought
 * news in ink, today marked in the vermilion, the issue in view boxed on its
 * day. A tap on a week opens its issue.
 */
function Weeks({ ctx, pick }: { ctx: Ctx; pick: (n: number) => void }) {
  const newest = ctx.kept[0];
  // Costa Rica's day, as the calendar takes it (Editions.tsx).
  const [today] = useState(() => new Date(Date.now() - 6 * 3600 * 1000).toISOString().slice(0, 10));
  if (!newest) return null;
  const rows = [newest.week - 1, newest.week].filter((n) => n >= 1);
  return (
    <div className="fo-weeks">
      <Piece className="fo-weeks-head">
        <span className="hy-kick text-ink-soft">Editions · the last two weeks</span>
      </Piece>
      <Piece className="fo-wk fo-wk-days" as="div">
        <span />
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="fo-wk-cell">
            {d}
          </span>
        ))}
      </Piece>
      {rows.map((n) => {
        const ed = ctx.kept.find((e) => e.year === newest.year && e.week === n);
        const monday = isoWeekMonday(newest.year, n);
        const days = Array.from({ length: 7 }, (_, i) => isoDate(new Date(monday.getTime() + i * 86_400_000)));
        const inView = n === ctx.issueNo && !!ed;
        const news = new Set(ed?.days ?? []);
        return (
          <Piece key={n} className="fo-wk-row">
            <motion.button
              type="button"
              disabled={!ed}
              // The sheet's pick: up and away, then that issue (the one in view, only away).
              onClick={() => pick(n)}
              whileTap={ed ? { scale: 0.98 } : undefined}
              transition={springs.snappy}
              aria-label={ed ? `Issue ${n}${inView ? ", in view" : ""}` : `No edition for week ${n}`}
              aria-current={inView ? "true" : undefined}
              className={`fo-wk ${ed ? "" : "fo-wk-none"}`}
            >
              <span className="fo-wk-no">
                {n === ctx.latest && !inView ? <span aria-hidden className="fo-wk-new" /> : null}
                Nº{pad(n)}
              </span>
              {days.map((d) => (
                <span
                  key={d}
                  className={`fo-wk-cell fo-wk-day ${news.has(d) ? "fo-wk-news" : ""} ${inView && d === ed?.date ? "fo-wk-in" : ""} ${d === today ? "fo-wk-today" : ""}`}
                >
                  {Number(d.slice(8, 10))}
                </span>
              ))}
            </motion.button>
          </Piece>
        );
      })}
    </div>
  );
}

/** The sheet's page: what the reader saved, above the two weeks of editions (a week's pick: the sheet's, Editions.tsx). */
export function SavedSheet({ ctx }: { ctx: Ctx }) {
  const sheetPick = useContext(SheetPick);
  const pick = sheetPick ?? ctx.pickIssue;
  const saved = useSaved();
  const watch = useWatching();
  // Newest saved first: the list runs up from the weeks (fo-saved-list is column-reverse).
  const list = saved.ids.map((id) => ctx.lookup(id)).filter((i): i is Item => !!i);
  const [leaving, setLeaving] = useState<string[]>([]);
  const timers = useRef(new Map<string, number>());
  const takeOut = (id: string) => {
    timers.current.delete(id);
    if (useSaved.read().includes(id)) saved.toggle(id);
    setLeaving((l) => l.filter((x) => x !== id));
  };
  // Leaving the page, what is on its way out goes at once (the toggle keeps its time for the sync).
  const toggle = useRef(saved.toggle);
  useLayoutEffect(() => {
    toggle.current = saved.toggle;
  });
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const [id, t] of pending) {
        window.clearTimeout(t);
        if (useSaved.read().includes(id)) toggle.current(id);
      }
      pending.clear();
    };
  }, []);
  const remove = (id: string) => {
    haptic.select();
    const t = timers.current.get(id);
    if (t !== undefined) {
      // Again, before it went: it stays.
      window.clearTimeout(t);
      timers.current.delete(id);
      setLeaving((l) => l.filter((x) => x !== id));
      return;
    }
    setLeaving((l) => [...l, id]);
    timers.current.set(
      id,
      window.setTimeout(() => takeOut(id), LEAVE_MS),
    );
  };
  return (
    <div className="fo-saved">
      <p className="fo-saved-head hy-kick text-ink-soft">
        <span>Saved</span>
        <span>{pad(list.length)}</span>
      </p>
      <div className="fo-saved-list">
        {list.length ? (
          <AnimatePresence initial={false}>
            {list.map((item) => (
              <motion.div
                key={item.id}
                className="fo-saved-item"
                exit={{ height: 0, opacity: 0, transition: { type: "spring", stiffness: 380, damping: 40 } }}
              >
                <Piece>
                  <Row
                    ctx={ctx}
                    item={item}
                    watched={watch.has(item.id)}
                    leaving={leaving.includes(item.id)}
                    onWatch={() => {
                      haptic.select();
                      if (watch.toggle(item.id)) keepCard(item);
                    }}
                    onRemove={() => remove(item.id)}
                  />
                </Piece>
              </motion.div>
            ))}
          </AnimatePresence>
        ) : (
          <Piece className="fo-saved-empty">
            <p className="fo-title fo-t5">Nothing saved yet.</p>
            <p className="hy-kick mt-2 flex items-center gap-2 text-ink-soft">
              In an entry, slide the <Bookmark on={false} size="12px" /> key right to save it
            </p>
          </Piece>
        )}
      </div>
      <Weeks ctx={ctx} pick={pick} />
    </div>
  );
}
