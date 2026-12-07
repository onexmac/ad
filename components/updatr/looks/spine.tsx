"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type NextUp } from "@/data/updatr/types";
import { MONTHS, countdown, daysFrom, dot, pad, spell, weekday } from "@/lib/updatr/format";
import { Arrow } from "../Arrow";
import { PlayGlyph } from "../Detail";
import { Grow } from "../Grow";
import { PressLike } from "../PressLike";
import { PaperStill, Papers, Pic, usePosterWhen, whenLabel, type Ctx, type Spec } from "./kit";

/*
 * eva02 · spine: the issue as an editorial column (lib/updatr/lab.ts; its
 * faces and pieces are in looks/spine.css).
 *
 * A band runs down the left edge of every page, so the issue has a spine from
 * its cover to its last date. It carries what numbers the page, a character a
 * line: the wordmark on the cover, the folio after it, the day over the month
 * on the dates. Beside it, each page is set its own way: papers with their
 * dates as superscripts, a picture under its title, tiles, numbered rows.
 * Nothing scrolls sideways.
 */

/** A folded paper's height: its title line. */
const BAND = 46;

function chunk<T>(list: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

/** A title broken into short lines, for one set a line at a time; the last line says when it was cut. */
function lines(text: string, max: number, most: number): string[] {
  const out: string[] = [];
  for (const w of text.trim().split(/\s+/)) {
    const last = out[out.length - 1];
    if (last !== undefined && `${last} ${w}`.length <= max) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  const stray = out[out.length - 1];
  if (out.length > 1 && stray.length <= 2 && out.length <= most) out.splice(-2, 2, `${out[out.length - 2]} ${stray}`);
  if (out.length <= most) return out;
  const kept = out.slice(0, most);
  kept[most - 1] = `${kept[most - 1].replace(/[\s.,:;–—-]+$/, "")}…`;
  return kept;
}

/** An entry's date as a superscript, when it has one. */
function Sup({ item }: { item: Item }) {
  const when = whenLabel(item);
  return when === "—" ? null : <sup className="sp-sup">{when}</sup>;
}

/** Heavy capitals running into a thin weight: the first words heavy, the rest thin. */
function HT({ text, heavy, className = "" }: { text: string; heavy?: number; className?: string }) {
  const words = text.trim().split(/\s+/);
  const n = heavy ?? Math.max(1, Math.min(3, Math.ceil(words.length * 0.4)));
  const rest = words.slice(n).join(" ");
  return (
    <span className={`sp-face ${className.includes("line-clamp") ? "" : "block"} ${className}`}>
      {words.slice(0, n).join(" ")}
      {rest ? <span className="sp-thin"> {rest}</span> : null}
    </span>
  );
}

/** The band. `n` is stacked on it a character a line; `note` runs up it in small print. */
function Spine({ n, note, children }: { n?: string; note?: string; children?: ReactNode }) {
  return (
    <div aria-hidden className="sp-spine">
      {n ? (
        <span className="sp-digits">
          {[...n].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </span>
      ) : null}
      {children}
      {note ? <span className="sp-spine-note mono">{note}</span> : null}
    </div>
  );
}

/** A page's head: the name over a hairline, and what the page is. */
function Head({ label, right, name = "Updatr" }: { label: string; right?: ReactNode; name?: string }) {
  return (
    <div className="sp-head">
      <span className="sp-face text-[15px] leading-none">{name}</span>
      <span className="mono min-w-0 truncate text-ink-soft">
        {label}
        {right ? <> — {right}</> : null}
      </span>
    </div>
  );
}

/** A page: the band with the folio on it, and the column beside it under its head. */
function Sheet({ n, label, right, note, children }: { n: string; label: string; right?: ReactNode; note?: string; children: ReactNode }) {
  return (
    <div className="relative h-full">
      <Spine n={n} note={note} />
      <div className="sp-col flex h-full flex-col pb-[92px] pt-[calc(22px+var(--sat))]">
        <Head label={label} right={right} />
        {children}
      </div>
    </div>
  );
}

/* ---------- papers ---------- */

const STATE: Record<NextUp["state"], string> = { dated: "Official", expected: "Estimate", tba: "Not announced" };

/** A game's next season: what is coming, whose, and when as a superscript; unfolded, its key art, a link to the source. */
function PosterPaper({ n, franchise, open }: { n: NextUp; franchise?: Franchise; open: boolean }) {
  const when = usePosterWhen(n);
  const game = franchise?.name ?? n.franchise;
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="sp-row" style={{ height: BAND }}>
        <span className="sp-face min-w-0 truncate py-1 text-[20px]">
          {n.label}
          <span className="sp-thin"> {game}</span>
        </span>
        <sup className="sp-sup">
          {when.big}
          {when.time ? ` ${when.time}` : ""}
        </sup>
      </div>
      <a
        href={n.url}
        target="_blank"
        rel="noreferrer"
        tabIndex={open ? 0 : -1}
        aria-label={`${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`}
        className="relative block min-h-0 flex-1 overflow-hidden text-on-scrim"
      >
        <PaperStill less={BAND}>
          {n.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={n.image} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" className="paper-art" />
          ) : null}
        </PaperStill>
        <span className="absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-scrim/70 to-transparent pb-10 pl-4 pr-4 pt-3">
          <span className="flex flex-wrap gap-[6px]">
            <span className="sp-pill sp-pill-solid">{franchise?.code ?? game}</span>
            <span className="sp-pill">{STATE[n.state]}</span>
          </span>
          <span className="text-[19px]">
            <Arrow dir="out" />
          </span>
        </span>
        <span className="sp-vert mono absolute bottom-3 right-3 max-h-[calc(100%-70px)] overflow-hidden text-ellipsis text-on-scrim/80">{n.source.split(" (")[0]}</span>
      </a>
    </div>
  );
}

/** An entry as a paper: its title running heavy into thin, its date a superscript; unfolded, its picture. */
function ItemPaper({ ctx, item, k, open, variant, note }: { ctx: Ctx; item: Item; k: string; open: boolean; variant?: "a" | "b"; note?: string }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <button type="button" tabIndex={open ? 0 : -1} onClick={() => ctx.open(item, k, { variant })} className="sp-row w-full text-left" style={{ height: BAND }}>
        <HT text={item.title} className="min-w-0 truncate py-1 text-[25px]" />
        <Sup item={item} />
      </button>
      <div className={`relative min-h-0 flex-1 overflow-hidden ${open ? "" : "pointer-events-none"}`}>
        <PaperStill less={BAND}>
          <Pic ctx={ctx} item={item} k={k} variant={variant} />
        </PaperStill>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap gap-[6px] bg-gradient-to-b from-scrim/70 to-transparent px-4 pb-10 pt-3 text-on-scrim">
          <span className="sp-pill sp-pill-solid">{ctx.byId[item.franchise]?.code}</span>
          <span className="sp-pill">{kindLabel[item.kind]}</span>
        </div>
        <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim/90 to-transparent px-4 pb-3 pt-12 text-[13px] leading-[1.35] text-on-scrim">
          <span className="line-clamp-2">{note ?? item.dek}</span>
        </p>
      </div>
    </div>
  );
}

function ItemPapers({ ctx, items, label, keyOf, noteOf, variant }: { ctx: Ctx; items: Item[]; label: string; keyOf: (i: Item) => string; noteOf?: (i: Item) => string; variant?: "a" | "b" }) {
  return (
    <Papers
      label={label}
      band={BAND}
      papers={items.map((item) => ({
        key: item.id,
        name: item.title,
        render: (open) => <ItemPaper ctx={ctx} item={item} k={keyOf(item)} open={open} variant={variant} note={noteOf?.(item)} />,
      }))}
    />
  );
}

/* ---------- tiles ---------- */

/** Squares edge to edge, three across; `rows` of them fill the column's height (square while it has the room). */
function Tiles({ rows, children }: { rows: number; children: ReactNode }) {
  return (
    <div className="sp-tiles-box min-h-0 flex-1">
      <div className="sp-tiles" style={{ ["--sp-rows" as string]: rows }}>
        {children}
      </div>
    </div>
  );
}

/** A tile that says something: a small line at its top, big type at its foot. */
function WordTile({ top, big, small, tone, onTap }: { top: ReactNode; big: ReactNode; small?: ReactNode; tone: string; onTap?: () => void }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={springs.snappy}
      onClick={() => {
        haptic.select();
        onTap?.();
      }}
      className={`sp-tile ${tone} flex flex-col justify-between p-[9px] text-left`}
    >
      <span className="mono text-ink-soft">{top}</span>
      <span className="min-w-0">
        <span className="sp-face block text-[21px]">{big}</span>
        {small ? <span className="mt-1 line-clamp-2 text-[10.5px] leading-[1.2] text-ink-soft">{small}</span> : null}
      </span>
    </motion.button>
  );
}

/* ---------- the pages ---------- */

export function spinePages(ctx: Ctx): Spec[] {
  const { issue, byId, issueNo, posters } = ctx;
  const code = (i: Item) => byId[i.franchise]?.code ?? "";
  const meta = (i: Item) => `${code(i)} — ${kindLabel[i.kind]}`;
  const issuePages: Spec[] = [];
  const latestPages: Spec[] = [];
  const datePages: Spec[] = [];

  // Cover: the wordmark down the band, a letter a line; beside it, each followed
  // game's next season as a paper. The date is the edition picker's to say.
  issuePages.push({
    id: "top",
    name: "Next up",
    tab: "issue",
    render: () => (
      <div className="relative h-full">
        <div aria-hidden className="sp-spine">
          <span className="sp-mast">
            {[..."Updatr"].map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </span>
        </div>
        <h1 className="sr-only">Updatr</h1>
        <div className="sp-col flex h-full flex-col pb-[92px] pt-[calc(22px+var(--sat))]">
          <Head name={`Issue ${issueNo}`} label="Next up" right={posters.length ? `${pad(posters.length)} games` : undefined} />
          {posters.length ? (
            <div className="mt-5 flex min-h-0 flex-1 flex-col">
              <Papers
                label="Next up"
                band={BAND}
                papers={posters.map((n) => ({
                  key: n.franchise,
                  name: `${byId[n.franchise]?.name ?? n.franchise}, ${n.label}`,
                  render: (open) => <PosterPaper n={n} franchise={byId[n.franchise]} open={open} />,
                }))}
              />
            </div>
          ) : (
            <div className="sp-inset my-auto">
              <HT text={`${spell(ctx.items.length)} things moved across ${spell(ctx.worlds)} worlds this week`} heavy={3} className="text-[48px]" />
            </div>
          )}
        </div>
      </div>
    ),
  });

  // The cover story: the picture down the page, its title set big over it, small print in the gaps.
  if (issue.cover) {
    const c = issue.cover;
    const k = `s-cover-${c.id}`;
    issuePages.push({
      id: "cover",
      name: "Cover",
      tab: "issue",
      className: "bg-scrim",
      render: (folio) => (
        <div className="relative h-full">
          <Spine n={folio} note={`Cover — ${byId[c.franchise]?.name ?? ""}`} />
          <div className="sp-col relative h-full">
            <Pic ctx={ctx} item={c} k={k} />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap gap-[6px] bg-gradient-to-b from-scrim/75 to-transparent px-4 pb-14 pt-[calc(22px+var(--sat))] text-on-scrim">
              <span className="sp-pill sp-pill-solid">Cover</span>
              <span className="sp-pill">{code(c)}</span>
              <span className="sp-pill">{kindLabel[c.kind]}</span>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim/95 via-scrim/70 to-transparent px-4 pb-[104px] pt-32 text-on-scrim">
              <p className="mono mb-2 flex justify-between text-on-scrim/75">
                <span>(Issue:) #{issueNo}</span>
                <span>{whenLabel(c) === "—" ? "" : whenLabel(c)}</span>
              </p>
              <p className="sp-face line-clamp-5 text-[44px]">{c.title}</p>
              <button type="button" onClick={() => ctx.open(c, k)} className="sp-pill pointer-events-auto mt-4 w-full justify-center py-[11px]">
                Read full article <Arrow dir="downRight" />
              </button>
            </div>
          </div>
        </div>
      ),
    });
  }

  // Contents: a tile a section, its folio at the top and its name at the foot,
  // with the issue's number spelt out between them.
  issuePages.push({
    id: "contents",
    name: "Contents",
    tab: "issue",
    render: (folio) => {
      const toc = ctx.toc().slice(0, 12);
      const fill = 15 - toc.length;
      const no = String(issueNo);
      // What is spelt between the sections, by how many tiles are left: a whole word, never part of one.
      const marks =
        fill >= 8 ? [..."Index", "Nº", ...no] : fill === 7 ? [..."Issue", ...no] : fill === 6 ? [..."Issue", no] : fill === 5 ? [..."Index"] : ["Nº", ...no, ""].slice(0, fill);
      // They fall evenly among the sections, in reading order.
      const at = new Map(marks.map((m, i) => [Math.floor((i * 15) / marks.length), m]));
      // One tile takes the accent: the issue's number, where it is not against the band (which is the accent too).
      const red = [...at].find(([slot, m]) => slot % 3 !== 0 && (m === "Nº" || m === no || /^\d$/.test(m)))?.[0];
      const cells: ReactNode[] = [];
      let e = 0;
      for (let slot = 0; slot < 15; slot++) {
        const mark = at.get(slot);
        const c = mark === undefined ? toc[e++] : undefined;
        if (!c) {
          cells.push(
            <div key={slot} aria-hidden className={`sp-tile sp-letter ${slot === red ? "tone-accent" : ""}`}>
              {mark ?? ""}
            </div>,
          );
          continue;
        }
        const n = e - 1;
        cells.push(
          <WordTile key={slot} top={`P.${c.folio}`} big={c.label} tone={n % 3 === 1 ? "tone-inverse" : n % 3 === 2 ? "bg-steel" : "tone-alt"} onTap={() => ctx.go(c.anchor)} />,
        );
      }
      return (
        <div className="relative h-full">
          <Spine n={folio} note={`Contents — Issue ${issueNo}`} />
          <div className="sp-col flex h-full flex-col pb-[92px] pt-[var(--sat)]">
            <Tiles rows={5}>{cells}</Tiles>
          </div>
        </div>
      );
    },
  });

  // The week in figures: four columns, a tall thin numeral in each.
  const figures: [string, string, string][] = [
    ["Entries", pad(ctx.own), "this week"],
    ["Picks", pad(ctx.suggested), "from your taste"],
    ["Worlds", pad(ctx.worlds), "that moved"],
    issue.next ? ["Days", pad(Math.max(0, daysFrom(issue.next.when!))), "to the next date"] : ["Dates", pad(issue.coming.length), "ahead"],
  ];
  issuePages.push({
    id: "note",
    name: "Note",
    tab: "issue",
    render: (folio) => (
      <Sheet n={folio} label="The week" right="in figures">
        <div className="mt-0 grid min-h-0 flex-1 grid-cols-4">
          {figures.map(([label, n, what], i) => (
            <div key={label} className={`flex min-h-0 flex-col justify-between border-rule-soft px-[9px] pb-4 pt-5 ${i ? "border-l" : ""} ${i === 3 ? "tone-inverse" : i === 1 ? "tone-alt" : ""}`}>
              <div className="h-[236px] overflow-hidden">
                <Grow lag={i} y={12}>
                  <span className="sp-tall text-[84px]">{n}</span>
                </Grow>
              </div>
              <div>
                <span className="sp-pill">{label}</span>
                <p className="mt-3 text-[12px] leading-[1.25] text-ink-soft">{what}</p>
              </div>
            </div>
          ))}
        </div>
      </Sheet>
    ),
  });

  // Feature: the picture, then its title running heavy into thin, then the words.
  if (issue.feature) {
    const f = issue.feature;
    const k = `s-feature-${f.id}`;
    issuePages.push({
      id: "feature",
      name: "Feature",
      tab: "issue",
      tone: "inverse",
      entry: { label: "Feature", title: f.title },
      render: (folio) => (
        <Sheet n={folio} label="Feature" right={code(f)} note={f.source}>
          <div className="sp-inset relative mt-4 min-h-0 flex-1">
            <Pic ctx={ctx} item={f} k={k} />
          </div>
          <button type="button" onClick={() => ctx.open(f, k)} className="sp-inset mt-4 block text-left">
            <HT text={f.title} className="line-clamp-4 text-[34px]" />
          </button>
          <p className="sp-inset mt-3 line-clamp-3 text-[13.5px] leading-[1.45] text-ink-soft">{f.dek}</p>
          <p className="mono sp-inset mt-3 flex justify-between">
            <span className="text-ink-soft">
              {kindLabel[f.kind]}
              {f.date ? ` — ${dot(f.date)}` : ""}
            </span>
            <span>
              Continue <Arrow dir="downRight" />
            </span>
          </p>
        </Sheet>
      ),
    });
  }

  // Dossier: the franchise, then its entries as papers.
  if (issue.dossier) {
    const d = issue.dossier;
    chunk(d.items, 5).forEach((part, pi) => {
      issuePages.push({
        id: pi === 0 ? "dossier" : `dossier-${pi + 1}`,
        name: "Dossier",
        tab: "issue",
        tone: "alt",
        entry: pi === 0 ? { label: "Dossier", title: `${d.franchise.name}, in collabs` } : undefined,
        render: (folio) => (
          <Sheet n={folio} label="Dossier" right={`${pad(d.items.length)} on file`} note={d.franchise.studio}>
            {pi === 0 ? (
              <div className="sp-inset mt-4">
                <HT text={`${d.franchise.name} on file this week`} heavy={d.franchise.name.split(/\s+/).length} className="line-clamp-2 text-[38px]" />
                <p className="mt-2 line-clamp-2 text-[13px] leading-[1.4] text-ink-soft">{d.franchise.watching}</p>
              </div>
            ) : null}
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <ItemPapers ctx={ctx} items={part} label={`${d.franchise.name} dossier`} keyOf={(i) => `s-dossier-${i.id}`} variant="b" />
            </div>
          </Sheet>
        ),
      });
    });
  }

  // Wardrobe: the pair side by side, the section's name big at the foot.
  if (issue.pair.length) {
    const pair = issue.pair;
    issuePages.push({
      id: "pair",
      name: "Wardrobe",
      tab: "issue",
      entry: { label: "Wardrobe", title: pair.map((p) => byId[p.franchise]?.name).join(" & ") },
      render: (folio) => (
        <Sheet n={folio} label="Wardrobe" right={pair.map(code).join(" & ")}>
          <div className={`sp-inset mt-4 grid min-h-0 flex-1 gap-[10px] ${pair.length > 1 ? "grid-cols-2" : ""}`}>
            {pair.map((item, i) => {
              const k = `s-pair-${item.id}`;
              return (
                <div key={item.id} className={`flex min-h-0 flex-col ${i === 1 ? "pt-10" : "pb-10"}`}>
                  <div className="relative min-h-0 flex-1">
                    <Pic ctx={ctx} item={item} k={k} />
                  </div>
                  <button type="button" onClick={() => ctx.open(item, k)} className="mt-2 block text-left">
                    <span className="mono flex gap-1 text-ink-soft">
                      {meta(item)}
                      <Sup item={item} />
                    </span>
                    <HT text={item.title} className="mt-1 line-clamp-3 text-[19px]" />
                  </button>
                </div>
              );
            })}
          </div>
          <p aria-hidden className="sp-inset sp-face mt-3 text-[72px] leading-[0.8] text-accent">
            Wardrobe
          </p>
        </Sheet>
      ),
    });
  }

  // Spotlight: one picture down the page, its title stepped a line at a time, small print up its edge.
  if (issue.spotlight) {
    const sp = issue.spotlight;
    const k = `s-spot-${sp.id}`;
    issuePages.push({
      id: "spotlight",
      name: "Spotlight",
      tab: "issue",
      className: "bg-scrim",
      entry: { label: "Spotlight", title: sp.title },
      render: (folio) => (
        <div className="relative h-full">
          <Spine n={folio} note="Spotlight" />
          <div className="sp-col relative h-full">
            <Pic ctx={ctx} item={sp} k={k} />
            <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-scrim/75 to-transparent pb-14 pt-[calc(22px+var(--sat))] text-on-scrim">
              <div className="sp-head border-on-scrim/60">
                <span className="sp-face text-[15px] leading-none">Updatr</span>
                <span className="mono">Spotlight</span>
              </div>
            </div>
            <span className="sp-vert mono pointer-events-none absolute right-3 top-[calc(64px+var(--sat))] max-h-[34%] overflow-hidden text-ellipsis text-on-scrim/85">
              {byId[sp.franchise]?.name} / {kindLabel[sp.kind]} / {sp.source}
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim via-scrim/90 to-transparent px-4 pb-[108px] pt-36 text-on-scrim">
              <p className="mono mb-2 text-on-scrim/80">
                {code(sp)} — {whenLabel(sp) === "—" ? kindLabel[sp.kind] : whenLabel(sp)}
              </p>
              <p className="sp-face text-[40px]">
                {lines(sp.title, 12, 5).map((l, i) => (
                  <span key={i} className="block whitespace-nowrap" style={{ paddingLeft: l.length > 11 ? 0 : i % 3 === 1 ? (l.length > 9 ? "0.75em" : "1.5em") : i % 3 === 2 ? "0.5em" : 0 }}>
                    {l}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      ),
    });
  }

  // Latest: tiles. The word a letter a tile, the pictures between its letters, and what they are in small print.
  const g = issue.grid;
  if (g.length) {
    // L A · / · T · / E · S / · · · / · T ·   (a dot: a picture or a note)
    const word = new Map<number, string>([[0, "L"], [1, "a"], [4, "t"], [6, "e"], [8, "s"], [13, "t"]]);
    const notes = new Set([5, 10, 12]);
    const list = (from: number) => (
      <span className="flex h-full flex-col justify-between">
        {g.slice(from, from + 3).map((item, i) => (
          <button key={item.id} type="button" onClick={() => ctx.open(item, `s-grid-${item.id}`)} className="block w-full text-left">
            <span className="line-clamp-2 text-[10.5px] leading-[1.18]">
              <span className="mono text-accent">{pad(from + i + 1)}</span> {item.title}
            </span>
          </button>
        ))}
      </span>
    );
    latestPages.push({
      id: "grid",
      name: "Latest",
      tab: "latest",
      entry: { label: "Latest", title: `${spell(g.length)} things that moved` },
      render: (folio) => {
        const cells: ReactNode[] = [];
        let p = 0;
        let note = 0;
        for (let slot = 0; slot < 15; slot++) {
          const letter = word.get(slot);
          if (letter) {
            cells.push(
              <div key={slot} aria-hidden className="sp-tile sp-letter">
                {letter}
              </div>,
            );
          } else if (notes.has(slot)) {
            const which = note++;
            cells.push(
              which === 0 ? (
                <div key={slot} className="sp-tile tone-accent flex flex-col justify-between p-[9px]">
                  <span className="mono">This week</span>
                  <span>
                    <span className="sp-face block text-[44px] leading-[0.8]">{pad(g.length)}</span>
                    <span className="mono mt-1 block">moved</span>
                  </span>
                </div>
              ) : (
                <div key={slot} className={`sp-tile p-[9px] ${which === 1 ? "tone-inverse" : "tone-alt"}`}>
                  {g.length > (which - 1) * 3 ? list((which - 1) * 3) : null}
                </div>
              ),
            );
          } else {
            const item = g[p++];
            cells.push(
              <div key={slot} className={`sp-tile ${item ? "" : "bg-steel-deep"}`}>
                {item ? <Pic ctx={ctx} item={item} k={`s-grid-${item.id}`} index={pad(p)} /> : null}
              </div>,
            );
          }
        }
        return (
          <div className="relative h-full">
            <Spine n={folio} note="Latest — hold a picture to look closer" />
            <div className="sp-col flex h-full flex-col pb-[92px] pt-[var(--sat)]">
              <Tiles rows={5}>{cells}</Tiles>
            </div>
          </div>
        );
      },
    });
  }

  // Trailers: the stories with a video, by the video's still. Two wide ones
  // share a page; a Short stands tall on its own.
  const trailerPages: Item[][] = [];
  for (const item of issue.trailers) {
    const last = trailerPages[trailerPages.length - 1];
    if (item.video?.kind !== "short" && last?.length === 1 && last[0].video?.kind !== "short") last.push(item);
    else trailerPages.push([item]);
  }
  const tk = (item: Item) => `s-trailer-${item.id}`;
  /** On a still: this one plays. It leaves with the picture. */
  const play = (item: Item) => (
    <span aria-hidden className="tone-accent pointer-events-none absolute bottom-0 left-0 grid h-10 w-10 place-items-center transition-opacity duration-150" style={{ opacity: ctx.away(tk(item)) ? 0 : 1 }}>
      <PlayGlyph size={14} />
    </span>
  );
  const words = (item: Item, size: string, clamp: string) => (
    <button type="button" onClick={() => ctx.open(item, tk(item), { play: true })} className="sp-pad mt-2 block w-full text-left">
      <span className="mono flex gap-1 text-ink-soft">
        <span className="truncate">
          {code(item)} — {item.video?.by ?? item.source}
        </span>
        <sup className="sp-sup">{item.video?.kind === "short" ? "Short" : "Video"}</sup>
      </span>
      <HT text={item.title} className={`mt-1 ${clamp} ${size}`} />
    </button>
  );
  trailerPages.forEach((part, pi) => {
    const first = part[0];
    latestPages.push({
      id: pi === 0 ? "trailers" : `trailers-${pi + 1}`,
      name: "Trailers",
      tab: "latest",
      tone: "alt",
      entry: pi === 0 ? { label: "Trailers", title: `${spell(issue.trailers.length)} to watch` } : undefined,
      render: (folio) => (
        <Sheet n={folio} label="Trailers" right={`${pad(pi + 1)} / ${pad(trailerPages.length)}`}>
          {first.video?.kind === "short" ? (
            // A Short: the still at its own height, its words beside it.
            <div className="sp-inset mt-4 grid min-h-0 flex-1 grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-3">
              <div className="relative min-h-0">
                <Pic ctx={ctx} item={first} k={tk(first)} still play />
                {play(first)}
              </div>
              <button type="button" onClick={() => ctx.open(first, tk(first), { play: true })} className="flex min-h-0 flex-col justify-between text-left">
                <span>
                  <span className="sp-pill sp-pill-solid">Short</span>
                  <span className="mono mt-3 block text-ink-soft">{code(first)}</span>
                  <span className="mono block text-ink-soft">{dot(first.date)}</span>
                </span>
                <span>
                  <HT text={first.title} className="line-clamp-6 text-[22px]" />
                  <span className="mono mt-2 block break-words text-ink-soft">{first.video?.by}</span>
                </span>
              </button>
            </div>
          ) : (
            <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4">
              {part.map((item) => (
                // Two share the page's height; one keeps the video's own shape.
                <div key={item.id} className={`flex min-h-0 flex-col ${part.length > 1 ? "flex-1" : ""}`}>
                  <div className={`relative ${part.length > 1 ? "min-h-0 flex-1" : "aspect-video shrink-0"}`}>
                    <Pic ctx={ctx} item={item} k={tk(item)} still play />
                    {play(item)}
                  </div>
                  {words(item, part.length > 1 ? "text-[22px]" : "text-[30px]", part.length > 1 ? "line-clamp-2" : "line-clamp-4")}
                </div>
              ))}
            </div>
          )}
        </Sheet>
      ),
    });
  });

  // For you: what the reader's taste picked, as papers, five to a page.
  const picks = chunk(issue.forYou, 5);
  picks.forEach((part, pi) => {
    latestPages.push({
      id: pi === 0 ? "for-you" : `for-you-${pi + 1}`,
      name: "For you",
      tab: "latest",
      entry: pi === 0 ? { label: "For you", title: `${spell(issue.forYou.length)} picks from your taste` } : undefined,
      render: (folio) => (
        <Sheet n={folio} label="For you" right={picks.length > 1 ? `${pad(pi + 1)} / ${pad(picks.length)}` : `${pad(issue.forYou.length)} picks`}>
          {pi === 0 ? (
            <div className="sp-inset mt-4">
              <HT text="For you picked from what you like and follow" heavy={2} className="text-[30px]" />
            </div>
          ) : null}
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            <ItemPapers
              ctx={ctx}
              items={part}
              label="For you"
              keyOf={(i) => `s-you-${i.id}`}
              noteOf={(i) => (i.suggested?.reason ? `Suggested: ${i.suggested.reason}. ${i.dek}` : i.dek)}
            />
          </div>
        </Sheet>
      ),
    });
  });

  // Two to see: one beside the band, one laid over it.
  if (issue.duo.length === 2) {
    const [a, b] = issue.duo;
    const cap = (item: Item, k: string) => (
      <button type="button" onClick={() => ctx.open(item, k)} className="sp-col sp-pad mt-2 block text-left">
        <span className="mono flex gap-1 text-ink-soft">
          {meta(item)}
          <Sup item={item} />
        </span>
        <HT text={item.title} className="mt-1 line-clamp-2 text-[21px]" />
      </button>
    );
    latestPages.push({
      id: "duo",
      name: "Two to see",
      tab: "latest",
      tone: "inverse",
      entry: { label: "Gallery", title: `${spell(issue.duo.length + issue.mosaic.length)} more pictures` },
      render: (folio) => (
        <div className="relative h-full">
          <Spine n={folio} />
          <div className="flex h-full flex-col pb-[92px] pt-[calc(22px+var(--sat))]">
            <div className="sp-col">
              <Head label="Two to see" right={`${code(a)} · ${code(b)}`} />
            </div>
            <div className="sp-col relative mt-4 min-h-0 flex-1">
              <Pic ctx={ctx} item={a} k={`s-duo-${a.id}`} index="01" />
            </div>
            {cap(a, `s-duo-${a.id}`)}
            <div className="relative z-[2] mr-[var(--sp-w)] mt-4 min-h-0 flex-1">
              <Pic ctx={ctx} item={b} k={`s-duo-${b.id}`} index="02" />
            </div>
            {cap(b, `s-duo-${b.id}`)}
          </div>
        </div>
      ),
    });
  }

  // Mosaic: one tall picture and two squares, then what they are.
  if (issue.mosaic.length === 3) {
    const m = issue.mosaic;
    latestPages.push({
      id: "mosaic",
      name: "Mosaic",
      tab: "latest",
      entry: issue.duo.length === 2 ? undefined : { label: "Gallery", title: `${spell(m.length)} more pictures` },
      render: (folio) => (
        <Sheet n={folio} label="Mosaic" right={pad(m.length)}>
          <div className="mt-4 grid min-h-0 flex-1 grid-cols-[1fr_1.3fr] grid-rows-2 gap-px">
            {m.map((item, i) => (
              <div key={item.id} className={`relative min-h-0 ${i === 0 ? "col-start-2 row-span-2 row-start-1" : "col-start-1"}`}>
                <Pic ctx={ctx} item={item} k={`s-mosaic-${item.id}`} index={pad(i + 1)} />
              </div>
            ))}
          </div>
          <ol className="sp-inset mt-3">
            {m.map((item, i) => (
              <li key={item.id} className="border-t border-rule-soft">
                <button type="button" onClick={() => ctx.open(item, `s-mosaic-${item.id}`)} className="flex w-full items-center gap-2 py-[7px] text-left">
                  <span className="mono text-accent">{pad(i + 1)}</span>
                  <HT text={item.title} className="min-w-0 truncate py-[2px] text-[19px]" />
                  <sup className="sp-sup">{code(item)}</sup>
                </button>
              </li>
            ))}
          </ol>
        </Sheet>
      ),
    });
  }

  // Briefs: what has no picture, as numbered rows on the accent.
  chunk(issue.briefs, 5).forEach((part, pi, all) => {
    const roomy = part.length <= 2;
    latestPages.push({
      id: pi === 0 ? "briefs" : `briefs-${pi + 1}`,
      name: "Briefs",
      tab: "latest",
      tone: "accent",
      entry: pi === 0 ? { label: "Briefs", title: `${spell(issue.briefs.length)} without a picture` } : undefined,
      render: (folio) => (
        <Sheet n={folio} label="Briefs" right={all.length > 1 ? `${pi + 1} / ${all.length}` : pad(issue.briefs.length)}>
          <ol className="sp-inset flex min-h-0 flex-1 flex-col">
            {part.map((item, i) => (
              <li key={item.id} className={`flex min-h-0 flex-1 border-b border-rule-soft ${roomy ? "max-h-[196px]" : "max-h-[104px]"}`}>
                {/* Tap opens it; a long press pops the like fan where the finger is. */}
                <PressLike item={item} onOpen={() => ctx.open(item)} className="grid w-full grid-cols-[34px_minmax(0,1fr)] items-center gap-1 text-left">
                  {(verdict) => (
                    <>
                      <span className="sp-face text-[34px]">{pi * 5 + i + 1}</span>
                      <span className="min-w-0">
                        <span className="mono block truncate text-ink-soft">
                          {code(item)} · {dot(item.date)}
                          {item.suggested ? " · Suggested" : ""}
                          {verdict === "like" ? " · More" : verdict === "dislike" ? " · Less" : ""}
                          {item.mock ? " · Sample" : ""}
                        </span>
                        <HT text={item.title} className={`mt-1 ${roomy ? "line-clamp-3 text-[28px]" : "line-clamp-2 text-[20px]"}`} />
                        {roomy ? <span className="mt-2 line-clamp-3 text-[13px] leading-[1.4]">{item.dek}</span> : null}
                      </span>
                    </>
                  )}
                </PressLike>
              </li>
            ))}
          </ol>
          <p aria-hidden className="sp-inset sp-face mt-3 text-[72px] leading-[0.8]">
            Briefs
          </p>
        </Sheet>
      ),
    });
  });

  // The next date: its title split, heavy at the top of the page and thin at the foot, the count in tiles between.
  if (issue.next) {
    const next = issue.next;
    const days = Math.max(0, daysFrom(next.when!));
    const [, mm, dd] = next.when!.split("-");
    const w = next.title.trim().split(/\s+/);
    const cut = Math.ceil(w.length / 2);
    const tiles: [string, string][] = [
      [pad(Math.floor(days / 7)), "Weeks"],
      [pad(days % 7), "Days"],
      [dd, weekday(next.when!)],
      [mm, MONTHS[Number(mm) - 1]],
    ];
    datePages.push({
      id: "next",
      name: "Countdown",
      tab: "dates",
      tone: "inverse",
      entry: { label: "Dates", title: `Next: ${next.title}` },
      render: (folio) => (
        <Sheet n={folio} label="Next" right={byId[next.franchise]?.code} note={`T–${pad(days)} days`}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={springs.popping}
            onClick={() => {
              haptic.select();
              ctx.open(next, undefined, { variant: "b" });
            }}
            className="sp-inset mt-4 flex min-h-0 flex-1 flex-col justify-between text-left"
          >
            <span className="sp-face line-clamp-4 text-[40px]">{w.slice(0, cut).join(" ")}</span>
            <span className="relative grid grid-cols-4 gap-[6px]">
              <span aria-hidden className="absolute inset-x-[-16px] top-[38%] h-px bg-rule" />
              {tiles.map(([n, label], i) => (
                <span key={label} className={`relative grid place-items-center pb-2 pt-3 tone-base ${i < 2 ? "" : "sp-steel"}`}>
                  <span className="sp-face text-[46px] leading-[0.82]">{n}</span>
                  <span className="mono mt-2 text-ink-soft">{label}</span>
                </span>
              ))}
            </span>
            <span>
              <span className="sp-face sp-thin line-clamp-4 text-[40px]">{w.slice(cut).join(" ")}</span>
              <span className="mono mt-3 flex justify-between">
                <span className="text-ink-soft">{kindLabel[next.kind]}</span>
                <span>
                  Read <Arrow dir="downRight" />
                </span>
              </span>
            </span>
          </motion.button>
        </Sheet>
      ),
    });
  }

  // Coming up: the band as a timeline. Each date sits on it, the day over the month, with what it is beside it.
  const ahead = issue.coming.filter((i) => daysFrom(i.when!) > 0);
  const running = issue.coming.filter((i) => daysFrom(i.when!) <= 0).reverse();
  chunk([...ahead, ...running].slice(0, 10), 5).forEach((part, pi, all) => {
    const more = issue.coming.length - 10;
    datePages.push({
      id: pi === 0 ? "calendar" : `calendar-${pi + 1}`,
      name: "Calendar",
      tab: "dates",
      entry: pi === 0 && !issue.next ? { label: "Dates", title: `${spell(issue.coming.length)} on the calendar` } : undefined,
      render: (folio) => (
        <div className="relative h-full">
          <Spine>
            <span className="sp-ticks" />
          </Spine>
          <div className="flex h-full flex-col pb-[92px] pt-[calc(22px+var(--sat))]">
            <div className="sp-col">
              <Head label="Coming up" right={`P.${folio}`} />
              <div className="sp-inset mt-4 flex items-end justify-between gap-3">
                <p className="sp-face text-[38px]">
                  <span className="block">{spell(issue.coming.length)}</span>
                  <span className="sp-thin block">dates</span>
                </p>
                <p className="mono pb-[3px] text-right text-ink-soft">
                  <span className="block">{pad(ahead.length)} ahead</span>
                  <span className="block">{pad(running.length)} live</span>
                </p>
              </div>
            </div>
            <ol className="mt-3 flex min-h-0 flex-1 flex-col">
              {part.map((item) => {
                const [, mm, dd] = item.when!.split("-");
                return (
                  <li key={item.id} className="relative z-[2] flex max-h-[128px] min-h-0 flex-1 items-center">
                    <span aria-hidden className="sp-date">
                      <span>{dd}</span>
                      <span>{mm}</span>
                    </span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98, x: 4 }}
                      transition={springs.snappy}
                      onClick={() => {
                        haptic.select();
                        ctx.open(item, undefined, { variant: "b" });
                      }}
                      className="sp-pad flex h-full min-w-0 flex-1 flex-col justify-center border-t border-rule-soft text-left"
                    >
                      <span className="mono flex gap-1 text-ink-soft">
                        <span className="truncate">
                          {weekday(item.when!)} {dd} {MONTHS[Number(mm) - 1]} — {meta(item)}
                        </span>
                        <sup className="sp-sup">{countdown(item.when!)}</sup>
                      </span>
                      <HT text={item.title} className="mt-1 line-clamp-2 text-[23px]" />
                    </motion.button>
                  </li>
                );
              })}
            </ol>
            {more > 0 && pi === all.length - 1 ? (
              <button type="button" onClick={() => ctx.go("archive")} className="mono sp-col sp-pad pt-2 text-left text-ink-soft">
                And {more} more in the archive <Arrow dir="downRight" />
              </button>
            ) : null}
          </div>
        </div>
      ),
    });
  });

  // The tabs land on the first page of their run, whatever it holds this week.
  if (latestPages[0]) latestPages[0] = { ...latestPages[0], id: "latest" };
  if (datePages[0]) datePages[0] = { ...datePages[0], id: "countdown" };
  return [...issuePages, ...latestPages, ...datePages];
}
