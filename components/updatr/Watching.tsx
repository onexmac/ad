"use client";

import { AnimatePresence, motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item } from "@/data/updatr/types";
import { countdown, daysFrom, pad, weekday } from "@/lib/updatr/format";
import { useWatching } from "@/lib/updatr/watch";
import type { WatchRow } from "@/lib/updatr/watchCards";
import { Bookmark, Eye } from "./Bookmark";

const ddmm = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

/** Rows a page holds: four under the title, five on the pages after it. */
const FIRST = 4;
const REST = 5;

/**
 * The Watching list in pages a frame tall (Marcos, 11 Dec: "Watching can be
 * many pages (all needed to show all the currently watches with etas"):
 * however many it takes, no page over what it holds, shared evenly so a last
 * page is never left with one.
 */
export function watchDecks<T>(rows: T[]): T[][] {
  if (rows.length <= FIRST) return [rows];
  const pages = 1 + Math.ceil((rows.length - FIRST) / REST);
  const first = Math.min(FIRST, Math.ceil(rows.length / pages));
  const rest = rows.length - first;
  const per = Math.ceil(rest / (pages - 1));
  const out: T[][] = [rows.slice(0, first)];
  for (let i = first; i < rows.length; i += per) out.push(rows.slice(i, i + per));
  return out;
}

/** A window as the date column sets it: "Late January 2027" is JAN over LATE · 2027; "2027" is 2027 over YEAR. */
function windowFace(window: string): { big: string; small: string } {
  const m = window.trim().match(/^(?:(early|mid|late)[-\s]+)?(.*?)(?:\s+(20\d\d))?$/i);
  const part = m?.[1]?.toLowerCase();
  const unit = (m?.[2] ?? window).trim();
  const year = m?.[3];
  if (/^20\d\d$/.test(unit)) return { big: unit, small: part ? `${part} · year` : "Year" };
  const big = /^holidays?$/i.test(unit) ? "Hol" : /^(spring|summer|fall|autumn|winter)$/i.test(unit) ? unit : /^[qh][1-4]$/i.test(unit) ? unit : unit.slice(0, 3);
  return { big, small: [part, year].filter(Boolean).join(" · ") || "Window" };
}

/** What a row says of when: the date column (big over small) and the line over the title. */
function faceOf(row: WatchRow): { big: string; small: string; line: string; lit: boolean; faint: boolean } {
  const { eta } = row;
  if (eta?.at) {
    const day = eta.at.slice(0, 10);
    const today = daysFrom(day) === 0;
    return {
      big: ddmm(day),
      small: `${weekday(day)} · ${day.slice(0, 4)}`,
      line: eta.state === "dated" ? (today ? "Live today" : countdown(day)) : `Est. ${countdown(day)}`,
      lit: true,
      faint: false,
    };
  }
  if (eta?.window) return { ...windowFace(eta.window), line: "Expected", lit: true, faint: false };
  if (row.status === "out" && row.day) return { big: ddmm(row.day), small: `${weekday(row.day)} · ${row.day.slice(0, 4)}`, line: "Out", lit: false, faint: true };
  if (row.status === "none") return { big: "TBA", small: "Not announced", line: "No date yet", lit: false, faint: false };
  return { big: "—", small: "ETA soon", line: "Looking up its date", lit: false, faint: false };
}

/** The date column's size by what it holds, so SPRING fits where 06.01 does. */
const bigSize = (s: string) => (s.length <= 5 ? "text-[36px]" : s.length <= 6 ? "text-[28px]" : "text-[22px]");

/**
 * Watching: the entries the reader follows, date first, every one with its
 * ETA: its own day, the day or window the edition run found for it, or the
 * window its own words state; else that its date is being looked up. The ETA
 * is the headline (day.month set large, or the window), with its weekday or
 * its part of the year, and the countdown; the title follows. One page of
 * the list (`index` of `pages`); the first carries the title and the next
 * date. Tap a row to open it; the eye at its end stops following.
 */
export function Watching({
  rows,
  total,
  next,
  index,
  pages,
  byId,
  page,
  onOpen,
}: {
  rows: WatchRow[];
  /** Every followed entry, across the pages. */
  total: number;
  /** The soonest ETA, for the first page's line. */
  next?: WatchRow;
  index: number;
  pages: number;
  byId: Record<string, Franchise>;
  page: string;
  onOpen: (item: Item) => void;
}) {
  const watch = useWatching();
  const nextFace = next ? faceOf(next) : null;

  return (
    <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
      <div className="mono flex justify-between border-t border-ink pt-3 text-ink-soft">
        <span>P.{page} — Watching</span>
        <span>{pages > 1 ? `${pad(index + 1)}/${pad(pages)} · ${pad(total)}` : pad(total)}</span>
      </div>
      {index === 0 ? (
        <>
          <h2 className="u-h mt-6 text-[30px] font-normal leading-none tracking-[-0.04em]">— Watching</h2>
          <p className="mono mt-3 text-ink-soft">
            {next?.eta?.at && nextFace ? `Next: ${ddmm(next.eta.at)} · ${countdown(next.eta.at.slice(0, 10))}` : next?.eta?.window ? `Next: ${next.eta.window}` : "Release dates you follow"}
          </p>
        </>
      ) : null}

      {rows.length ? (
        <ol className={`flex min-h-0 flex-1 flex-col border-t border-rule ${index === 0 ? "mt-7" : "mt-4"}`}>
          <AnimatePresence initial={false} mode="popLayout">
            {rows.map((row) => {
              const face = faceOf(row);
              const f = byId[row.franchise];
              const item = row.item;
              return (
                <motion.li
                  key={row.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 48, transition: { duration: 0.18 } }}
                  transition={springs.settling}
                  className="flex max-h-[132px] min-h-0 flex-1 items-stretch overflow-hidden border-b border-rule-soft"
                >
                  <motion.button
                    type="button"
                    disabled={!item}
                    onClick={() => {
                      if (!item) return;
                      haptic.select();
                      onOpen(item);
                    }}
                    whileTap={item ? { scale: 0.985 } : undefined}
                    transition={springs.snappy}
                    className="grid min-w-0 flex-1 grid-cols-[104px_1fr] content-start gap-4 py-4 text-left"
                    style={{ WebkitTapHighlightColor: "transparent" }}
                  >
                    <span className={face.faint ? "text-ink-faint" : face.lit ? "text-ink" : "text-ink-soft"}>
                      <span className={`u-date block ${bigSize(face.big)} font-medium uppercase leading-[0.9] tracking-[-0.045em] tabular-nums`}>{face.big}</span>
                      <span className="mono mt-2 block text-ink-soft">{face.small}</span>
                    </span>
                    <span className="min-w-0">
                      <span className={`mono block ${face.lit ? "text-accent" : "text-ink-soft"}`}>{face.line}</span>
                      <span className="u-entry mt-1 line-clamp-2 block text-[17px] font-medium leading-[1.15] tracking-[-0.02em]">{row.title}</span>
                      <span className="mono mt-2 block text-ink-soft">
                        {f?.code}
                        {item ? ` · ${kindLabel[item.kind]}` : ""}
                      </span>
                    </span>
                  </motion.button>
                  <motion.button
                    type="button"
                    aria-label={`Stop following ${row.title}`}
                    onClick={() => {
                      haptic.select();
                      watch.toggle(row.id);
                    }}
                    whileTap={{ scale: 0.86 }}
                    transition={springs.popping}
                    className="grid w-11 shrink-0 place-items-start justify-end pt-4 text-ink"
                    style={{ WebkitTapHighlightColor: "transparent" }}
                  >
                    <Eye on size="18px" />
                  </motion.button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      ) : (
        <div className="mt-8 border-y border-rule-soft py-10">
          <p className="text-[19px] leading-[1.3] tracking-[-0.015em]">Nothing followed yet.</p>
          <p className="mono mt-3 flex items-center gap-2 text-ink-soft">
            Open an entry, hold <Bookmark on={false} size="13px" /> and slide left to watch its date
          </p>
        </div>
      )}
    </div>
  );
}
