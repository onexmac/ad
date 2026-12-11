"use client";

import { useRef } from "react";
import { motion } from "motion/react";
import type { Item } from "@/data/updatr/types";
import { pad } from "@/lib/updatr/format";
import { QUIET_LAYOUTS } from "@/lib/updatr/layout.mjs";
import { summaryOf } from "@/lib/updatr/summary";
import { useStay } from "@/lib/updatr/telemetry";
import { FlapWords, JudgeKeys, useGroundOut, useJudge } from "../Judge";
import { Piece, type Ctx, type Spec } from "./kit";
import { CLAMP, Fill, Kick, Rail, whatOf, whenOf } from "./hyperion";
import { Opens, SlidePlate, folioPages, slidable, tapOpen, textOf, useHere, useSlide, type Cut } from "./folio";

/*
 * The quiet cut (eva01, begun in eva02; Marcos, 11 Dec: "Let's rethink eva02, way more
 * minimal, always contemporary editorial. Remove the header, cleaner less
 * repetitive ui, no more than 2 posts per page. 3 on rare occasions"):
 * folio's issue dealt from fewer, emptier layouts (lib/updatr/layout.mjs,
 * QUIET_LAYOUTS), with no rail heading a page (hyperion.tsx, Rail). After fashion and furniture magazines' pages:
 * a lot of paper, a picture set off-centre, a small date in spaced capitals,
 * a thin vermilion bar beside a title, an italic standfirst, a hairline. No
 * crosses, no marks for their own sake (Marcos: "I don't want any x on the
 * ui like that").
 *
 * Its own pages are three: a pair (two stories, an editor's picks), a plate
 * (one story, its picture off-centre) and notes (what has no picture, two to
 * a page). The rest are folio's, one piece a page, or two, under the same
 * paint (folio.css, "the quiet cut").
 */

/** A post's date and kind, and its title beside the vermilion bar. */
function Head({ ctx, item, k, judge, size = "fo-t5", lines = 4 }: { ctx: Ctx; item: Item; k: string; judge: ReturnType<typeof useJudge>; size?: string; lines?: 3 | 4 }) {
  return (
    <>
      <Piece>
        <Kick what={whatOf(ctx, item)} when={whenOf(item)} out={judge.out} className="fo-q-date" />
      </Piece>
      <Piece className="fo-q-mark">
        <Opens ctx={ctx} item={item} k={k}>
          <h2 className={`fo-title ${size} ${CLAMP[lines]}`}>
            <FlapWords text={item.title} out={judge.out} />
          </h2>
        </Opens>
      </Piece>
    </>
  );
}

/**
 * A post's summary, where the dek was (lib/updatr/summary.ts): set in the
 * text serif, roman, a few lines (Marcos, 11 Dec: "we may need to have better
 * summaries (since we are going to have more room for them)").
 */
function Summary({ ctx, item, k, judge, words, lines }: { ctx: Ctx; item: Item; k: string; judge: ReturnType<typeof useJudge>; words: ReturnType<typeof useSlide>["words"]; lines: 4 | 5 | 6 }) {
  const text = summaryOf(item);
  if (!text) return null;
  return (
    <Piece>
      <motion.p {...tapOpen(ctx, item, k, judge)} className={`fo-tap fo-q-sum ${CLAMP[lines]}`} style={{ opacity: words }}>
        {text}
      </motion.p>
    </Piece>
  );
}

/**
 * One of a pair: its picture to one side, run off the page's edge, its words
 * on the other. The first stands taller with its words at its foot, the
 * second narrower with its words at its head, so the two read down the page
 * on a slant.
 */
function PairItem({ ctx, item, flip, second }: { ctx: Ctx; item: Item; flip: boolean; second: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `q-pair-${item.id}`;
  const here = useHere(row);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  return (
    <div ref={row} className={`fo-q-item ${second ? "fo-q-second" : ""} ${flip ? "fo-flip" : ""}`} style={slidable} {...judge.bind}>
      <Piece className="fo-q-item-plate">
        <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />
      </Piece>
      <div className="fo-q-item-words">
        <Head ctx={ctx} item={item} k={k} judge={judge} />
        <Summary ctx={ctx} item={item} k={k} judge={judge} words={words} lines={second ? 4 : 5} />
      </div>
    </div>
  );
}

/** Two stories on a page, an editor's picks: one picture left, one right. */
function Pair({ ctx, items, folio, label, mirror }: { ctx: Ctx; items: Item[]; folio: string; label: string; mirror: boolean }) {
  return (
    <div className="fo-page fo-q-pair">
      <div className="hy-head">
        <Rail n={folio} label={label} />
      </div>
      <div className="fo-q-pair-rows">
        {items.slice(0, 2).map((item, i) => (
          <PairItem key={item.id} ctx={ctx} item={item} second={i === 1} flip={(i === 1) !== mirror} />
        ))}
      </div>
    </div>
  );
}

/**
 * One story alone: its picture set off-centre on the paper, and under it, to
 * the other side, its place in the run and where it is from in spaced
 * capitals, its title, its standfirst and a short hairline.
 */
function Plate({ ctx, item, folio, label, n, mirror }: { ctx: Ctx; item: Item; folio: string; label: string; n: number; mirror: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const k = `q-plate-${item.id}`;
  const here = useHere(page);
  useStay(item, here && !ctx.away(k));
  const { judge, picture, words } = useSlide(item, box);
  return (
    <div ref={page} className={`fo-page fo-q-plate ${mirror ? "fo-flip" : ""}`} style={slidable} {...judge.bind}>
      <div className="hy-head">
        <Rail n={folio} label={label} />
      </div>
      <Piece className="fo-q-plate-pic">
        <SlidePlate ctx={ctx} item={item} k={k} judge={judge} picture={picture} box={box} />
      </Piece>
      <div className="fo-q-plate-words">
        <Piece>
          <span className="fo-q-index">
            <FlapWords text={`${pad(n)}. ${item.source ?? whatOf(ctx, item)}`} out={judge.out} />
          </span>
        </Piece>
        <Piece className="fo-q-gap">
          <Opens ctx={ctx} item={item} k={k}>
            <h2 className={`fo-title fo-t6 ${CLAMP[3]}`}>
              <FlapWords text={item.title} out={judge.out} />
            </h2>
          </Opens>
        </Piece>
        <Summary ctx={ctx} item={item} k={k} judge={judge} words={words} lines={6} />
        <Piece draw className="fo-q-hair" />
      </div>
    </div>
  );
}

/** A piece with no picture: its date, its title by the bar, and as much of it as its half of the page holds. */
function Note({ ctx, item }: { ctx: Ctx; item: Item }) {
  const box = useRef<HTMLDivElement>(null);
  const k = `q-note-${item.id}`;
  const judge = useJudge(item, box);
  const words = useGroundOut(judge.out);
  const here = useHere(box);
  useStay(item, here);
  return (
    <div ref={box} className="fo-q-note" style={slidable} {...judge.bind}>
      <JudgeKeys judge={judge} />
      <Head ctx={ctx} item={item} k={k} judge={judge} size="fo-t6" lines={3} />
      <motion.div {...tapOpen(ctx, item, k, judge)} className="fo-q-note-text fo-tap" style={{ opacity: words }}>
        <Fill className="fo-text">{textOf(item).join(" ")}</Fill>
      </motion.div>
    </div>
  );
}

/** What has no picture, one or two to a page, as notes between hairlines. */
function Notes({ ctx, items, folio, label }: { ctx: Ctx; items: Item[]; folio: string; label: string }) {
  return (
    <div className="fo-page fo-q-notes">
      <div className="hy-head">
        <Rail n={folio} label={label} />
      </div>
      <div className="fo-q-notes-rows" style={{ gridTemplateRows: `repeat(${Math.max(2, items.length)}, minmax(0, 1fr))` }}>
        {items.map((item) => (
          <Note key={item.id} ctx={ctx} item={item} />
        ))}
      </div>
    </div>
  );
}

/** The quiet cut's issue: folio's front pages and run, dealt from the quiet layouts, with its own three. */
export function quietPages(ctx: Ctx): Spec[] {
  const cut: Cut = {
    layouts: QUIET_LAYOUTS,
    most: 2,
    lay: ({ layout, items, mirror, numbers, label }) => {
      const lead = items[0];
      if (!lead) return undefined;
      const own: Record<string, Spec["render"]> = {
        pair: (folio) => <Pair ctx={ctx} items={items} folio={folio} label={label} mirror={mirror} />,
        plate: (folio) => <Plate ctx={ctx} item={lead} folio={folio} label={label} n={numbers[0] ?? 1} mirror={mirror} />,
        notes: (folio) => <Notes ctx={ctx} items={items} folio={folio} label={label} />,
      };
      return own[layout];
    },
  };
  return folioPages(ctx, cut);
}
