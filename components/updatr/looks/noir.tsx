"use client";

import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type NextUp } from "@/data/updatr/types";
import { MONTHS, countdown, daysFrom } from "@/lib/updatr/format";
import { Arrow } from "../Arrow";
import { PaperStill, Papers, Pic, usePosterWhen, whenLabel, type Ctx } from "./kit";

/*
 * noir's own pieces for the app's pages (eva00): what was a strip that scrolled
 * sideways is a stack of papers, and the dates are a list.
 *
 * A paper here is a picture over a caption band. The band is the same folded
 * and unfolded (the same words in the same place), so unfolding only opens the
 * picture above it; the open paper's band takes the accent.
 */

const BAND = 54;

const band = (open: boolean) =>
  `shrink-0 px-5 text-left transition-colors duration-200 ${open ? "tone-accent" : "border-t border-rule-soft"}`;

/** A followed game's next season: its key art over what is coming and when. Unfolded, it is a link to the source. */
function PosterPaper({ n, franchise, open }: { n: NextUp; franchise?: Franchise; open: boolean }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  return (
    <a
      href={n.url}
      target="_blank"
      rel="noreferrer"
      tabIndex={open ? 0 : -1}
      aria-label={`${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`}
      className="absolute inset-0 flex flex-col"
    >
      <span className="relative block min-h-0 flex-1 overflow-hidden">
        <PaperStill less={BAND}>
          {n.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="paper-art" />
          ) : null}
        </PaperStill>
        <span className="tone-base absolute right-0 top-0 grid h-9 w-9 place-items-center text-[15px]">
          <Arrow dir="out" />
        </span>
      </span>
      <span className={`flex items-center justify-between gap-4 ${band(open)}`} style={{ height: BAND }}>
        <span className="min-w-0">
          <span className="mono block truncate text-ink-soft">
            {franchise?.code} — {game}
          </span>
          <span className="u-sub block truncate">{n.label}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="mono block text-ink-soft">{when.est ? "Est." : when.time ? `${when.time} CR` : n.state === "tba" ? "No date" : "Official"}</span>
          <span className="u-sub block text-accent">{when.big}</span>
        </span>
      </span>
    </a>
  );
}

/** Next up, on the cover: one paper a game, the soonest unfolded. */
export function NoirNextUp({ posters, byId }: { posters: NextUp[]; byId: Record<string, Franchise> }) {
  return (
    <Papers
      label="Next up"
      band={BAND}
      papers={posters.map((n) => ({
        key: n.franchise,
        name: `${byId[n.franchise]?.name ?? n.franchise}, ${n.label}`,
        render: (open) => <PosterPaper n={n} franchise={byId[n.franchise]} open={open} />,
      }))}
    />
  );
}

/** An entry as a paper: its picture over its number, its title and its date. */
function ItemPaper({ ctx, item, k, n, note, open, variant }: { ctx: Ctx; item: Item; k: string; n: string; note?: string; open: boolean; variant?: "a" | "b" }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className={`relative min-h-0 flex-1 overflow-hidden ${open ? "" : "pointer-events-none"}`}>
        <PaperStill less={BAND} focus={item.focus?.y}>
          <Pic ctx={ctx} item={item} k={k} variant={variant} />
        </PaperStill>
      </div>
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        onClick={() => ctx.open(item, k, { variant })}
        className={`grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-2 ${band(open)}`}
        style={{ height: BAND }}
      >
        <span className="u-sub text-accent">{n}</span>
        <span className="min-w-0">
          <span className="mono block truncate text-ink-soft">{note ?? `${ctx.byId[item.franchise]?.code ?? ""} — ${kindLabel[item.kind]}`}</span>
          <span className="u-sub block truncate">{item.title}</span>
        </span>
        <span className="mono shrink-0 pl-1">{whenLabel(item)}</span>
      </button>
    </div>
  );
}

/** Entries that share a page, stacked: the first unfolded. At most five, so the open one keeps its room. */
export function NoirPapers({
  ctx,
  items,
  label,
  keyOf,
  noteOf,
  variant,
  from = 0,
}: {
  ctx: Ctx;
  items: Item[];
  label: string;
  /** How many came before, on earlier pages: the numbers carry on. */
  from?: number;
  keyOf: (item: Item) => string;
  noteOf?: (item: Item) => string;
  variant?: "a" | "b";
}) {
  return (
    <Papers
      label={label}
      band={BAND}
      papers={items.slice(0, 5).map((item, i) => ({
        key: item.id,
        name: item.title,
        render: (open) => (
          <ItemPaper ctx={ctx} item={item} k={keyOf(item)} n={String(from + i + 1).padStart(2, "0")} note={noteOf?.(item)} open={open} variant={variant} />
        ),
      }))}
    />
  );
}

/** The dates ahead, top to bottom: the day in numerals, what it is, how long is left. */
export function NoirDates({ ctx, items }: { ctx: Ctx; items: Item[] }) {
  // What is still ahead comes first, soonest on top; what is already live fills the rest. Six at most.
  const ahead = [...items.filter((i) => daysFrom(i.when!) > 0), ...items.filter((i) => daysFrom(i.when!) <= 0)].slice(0, 6);
  return (
    <ol className="mt-5 flex min-h-0 flex-1 flex-col border-t border-rule">
      {ahead.map((item) => {
        const [y, m, d] = item.when!.split("-");
        return (
          <li key={item.id} className="min-h-0 flex-1 border-b border-rule-soft">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98, x: 4 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                ctx.open(item, undefined, { variant: "b" });
              }}
              className="grid h-full w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 px-5 text-left"
            >
              <span className="u-title text-accent">{d}</span>
              <span className="min-w-0">
                <span className="mono block truncate text-ink-soft">
                  {MONTHS[Number(m) - 1]} {y} — {ctx.byId[item.franchise]?.code} — {kindLabel[item.kind]}
                </span>
                <span className="u-sub mt-1 block truncate">{item.title}</span>
              </span>
              <span className="mono shrink-0">{countdown(item.when!)}</span>
            </motion.button>
          </li>
        );
      })}
    </ol>
  );
}
