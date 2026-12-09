"use client";

import { Fragment, createContext, createRef, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { categoryName, kindName, translatedFrom, type Edition, type Indicator, type Note, type Subject } from "@/data/noticss/types";
import type { EditionRef } from "@/lib/noticss/editions";
import { photoAt, type PhotoSize } from "@/lib/noticss/photo";
import { dayMonth, longDate, shortDate } from "@/lib/noticss/format";
import { Arrow } from "@/components/updatr/Arrow";
import { SourceLine } from "../Article";
import { ShotGround, useShot } from "./Shot";
import { SectionTitle } from "./Cover";
import { Delta, Sparkline } from "../Figures";
import { RU, type Card, type Suggested, type Tray } from "./model";

export type Pick = (noteId: string, from: DOMRect) => void;

/**
 * A page: the card at full size. Only the page in view scrolls and takes
 * taps; the rest are pictures of themselves. Far from the view a page is a
 * plain sheet with its headline (cheap to keep in the row).
 */
export const Page = memo(function Page({
  card,
  edition,
  live,
  id,
  h,
  light,
  next,
  onPick,
  end = null,
  onNextSection,
}: {
  card: Card;
  edition: Edition;
  live: boolean;
  id: string;
  h: number;
  light: boolean;
  next: string | null;
  onPick: Pick;
  /** The section's last page: past it, the black and the next section (SectionEnd). */
  end?: SectionNext | null;
  onNextSection?: () => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  // A page is a frame below the status bar, scrolling within; nothing lies over it.
  const onScroll = () => {
    const y = scroller.current?.scrollTop ?? 0;
    // The photo drifts at half speed as the page scrolls (depth, Push Pop style).
    if (photo.current) photo.current.style.transform = `translate3d(0, ${Math.max(0, y) * 0.5}px, 0)`;
  };
  if (light) {
    const title = card.type === "figures" ? "Los números del día" : card.type === "subject" ? card.subject.title : card.note.headline;
    return (
      <div className="h-full w-full bg-ground px-6 pt-[55%]">
        <p className="text-[36px] leading-[1.02] text-ink/80">{title}</p>
      </div>
    );
  }
  return (
    <Sized.Provider value={live ? "page" : "card"}>
      <div
        ref={scroller}
        data-page={id}
        onScroll={onScroll}
        className={`no-scrollbar h-full w-full overscroll-none ${end ? "relative bg-black" : ""} ${live ? "pointer-events-auto overflow-y-auto" : "pointer-events-none overflow-hidden"}`}
      >
        {end ? (
          <>
            {/* The section's last card: rounded where it meets the black. */}
            <div className={`relative ${card.type === "figures" ? "bg-paper" : "bg-ground"}`} style={{ minHeight: h, clipPath: END_CLIP, WebkitClipPath: END_CLIP }}>
              <PageBody card={card} edition={edition} photo={photo} h={h} id={id} next={next} onPick={onPick} flow />
            </div>
            <SectionEnd next={end} h={h} onNext={onNextSection} />
          </>
        ) : (
          <PageBody card={card} edition={edition} photo={photo} h={h} id={id} next={next} onPick={onPick} />
        )}
      </div>
    </Sized.Provider>
  );
});

/** The size a card's photos are shown at: a card on the tray (small), or open (large). */
const Sized = createContext<PhotoSize>("card");

/** What a page shows: a storyline's page, one of its notes, or the day's numbers. */
function PageBody({
  card,
  edition,
  photo,
  h,
  id,
  next,
  onPick,
  flow = false,
}: {
  card: Card;
  edition: Edition;
  photo: RefObject<HTMLDivElement | null>;
  h: number;
  id: string;
  next: string | null;
  onPick: Pick;
  /** Another card of its storyline follows (the black between them clears the buttons, not the page). */
  flow?: boolean;
}) {
  if (card.type === "figures") return <FiguresPage indicators={card.indicators} />;
  if (card.type === "subject")
    return (
      <SubjectPage
        subject={card.subject}
        edition={card.from ?? edition}
        earlier={!!card.from}
        suggested={card.suggested}
        more={card.more}
        photo={photo}
        h={h}
        id={id}
        onPick={onPick}
        flow={flow}
      />
    );
  return <NotePage note={card.note} subject={card.subject} edition={card.from ?? edition} suggested={card.suggested} photo={photo} h={h} id={id} next={next} flow={flow} />;
}

/**
 * A card behind the first of its stack. It is only ever seen as the sliver
 * that peeks above the stack on the tray (open, the first card carries the
 * whole storyline), so it is drawn as just its picture.
 */
export const Peek = memo(function Peek({ card, light }: { card: Card; light: boolean }) {
  const img = card.type === "subject" ? card.subject.image : card.type === "note" ? card.note.image : null;
  const { src: shotSrc, bind: shotRef, state: shotState, onLoad: shotLoad, onError: shotError, imgClass: shotClass } = useShot(img && !light ? img.src : null, img?.backup?.src);
  return (
    <div className="h-full w-full bg-ground">
      {img ? (
        <div className="relative w-full overflow-hidden" style={{ height: card.type === "subject" ? "100%" : "52%" }}>
          <ShotGround state={light ? "loading" : shotState} />
          {!light ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={shotRef}
              src={photoAt(shotSrc, "card")}
              alt=""
              decoding="async"
              draggable={false}
              onLoad={shotLoad}
              onError={shotError}
              className={`relative block h-full w-full object-cover ${shotClass}`}
              style={{ filter: "saturate(.92) contrast(1.03)" }}
            />
          ) : null}
        </div>
      ) : card.type === "note" ? (
        <div className="h-[44%] bg-paper" />
      ) : null}
    </div>
  );
});

/** Between two pages of one storyline: this much black, with the way home in it (px). */
export const STACK_GAP = 120;

/**
 * A storyline open: its page and its notes run on in one scroll, each its
 * own card, black between them. Nothing overlaps and nothing needs a pull:
 * one card ends, the black goes by with a way home in it (back to the
 * tray), and the next card comes up under the finger. Only past the last
 * card does the paper ask for a pull, on to the next storyline.
 *
 * It is drawn by the stack's first card. Not being read, it shows the top of
 * the card the reader was on (the stack's mark), so the tray shows it too.
 */
export const StackFlow = memo(function StackFlow({
  cards,
  front,
  last,
  tray,
  edition,
  sec,
  live,
  h,
  light,
  onPick,
  onAt,
  onHome,
  end = null,
  onNextSection,
}: {
  /** The section's cards; the storyline runs from front to last. */
  cards: Card[];
  front: number;
  last: number;
  tray: Tray;
  edition: Edition;
  /** The section's place, for the pages' ids. */
  sec: number;
  live: boolean;
  h: number;
  light: boolean;
  onPick: Pick;
  /** The card in view changed (while being read). */
  onAt: (card: number) => void;
  onHome: () => void;
  /** The section's last storyline: past its last card, the black and the next section (SectionEnd). */
  end?: SectionNext | null;
  onNextSection?: () => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const members = useRef<(HTMLDivElement | null)[]>([]);
  const n = last - front + 1;
  const photos = useMemo(() => Array.from({ length: n }, () => createRef<HTMLDivElement>()), [n]);
  const at = useRef(-1);
  const onScroll = () => {
    const sc = scroller.current;
    if (!sc) return;
    const y = sc.scrollTop;
    // In view: the card across the middle of the screen.
    const mid = y + sc.clientHeight / 2;
    let k = 0;
    members.current.forEach((m, j) => {
      if (!m) return;
      const top = m.offsetTop;
      if (top <= mid) k = j;
      // Each photo drifts at half speed as its own card scrolls up (Push Pop's depth).
      const ph = photos[j]?.current;
      if (ph) ph.style.transform = `translate3d(0, ${Math.min(h, Math.max(0, y - top)) * 0.5}px, 0)`;
    });
    if (live && at.current !== front + k) {
      at.current = front + k;
      onAt(front + k);
    }
  };
  // Drawn (or drawn again): at the top of the card the reader was on.
  useLayoutEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const mark = Math.min(last, Math.max(front, tray.markOf(tray.slotOf(front))));
    at.current = live ? mark : -1;
    sc.scrollTop = members.current[mark - front]?.offsetTop ?? 0;
    onScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [light]);
  useEffect(() => {
    if (!live) at.current = -1;
  }, [live]);

  if (light) {
    const c = cards[Math.min(last, Math.max(front, tray.markOf(tray.slotOf(front))))];
    return (
      <div className="h-full w-full bg-ground px-6 pt-[55%]">
        <p className="text-[36px] leading-[1.02] text-ink/80">{titleOf(c)}</p>
      </div>
    );
  }
  const r = (on: boolean) => (on ? RU : 0);
  return (
    <Sized.Provider value={live ? "page" : "card"}>
      <div
        ref={scroller}
        data-page={`${sec}-${front}`}
        onScroll={onScroll}
        className={`no-scrollbar relative h-full w-full overscroll-none bg-black ${live ? "pointer-events-auto overflow-y-auto" : "pointer-events-none overflow-hidden"}`}
      >
        {Array.from({ length: n }, (_, j) => {
          const i = front + j;
          const c = cards[i];
          const nx = cards[i + 1];
          // Each its own card: rounded where it meets the black (Safari clips a moving photo only by a clip path).
          const tail = j < n - 1 || !!end;
          const clip = `inset(0 round ${r(j > 0)}px ${r(j > 0)}px ${r(tail)}px ${r(tail)}px)`;
          return (
            <Fragment key={c.id}>
              {j > 0 ? <StackGap onHome={onHome} /> : null}
              <div
                ref={(el) => {
                  members.current[j] = el;
                }}
                data-member={i}
                className="relative bg-ground"
                style={{ minHeight: j === n - 1 ? h : undefined, clipPath: clip, WebkitClipPath: clip }}
              >
                <PageBody card={c} edition={edition} photo={photos[j]} h={h} id={`${sec}-${i}`} next={nx ? titleOf(nx) : null} onPick={onPick} flow={tail} />
              </div>
            </Fragment>
          );
        })}
        {end ? <SectionEnd next={end} h={h} onNext={onNextSection} /> : null}
      </div>
    </Sized.Provider>
  );
});

/** What comes after a section's last storyline: the next section (round: back to Titulares). */
export type SectionNext = { name: string; lead: string | null; round: boolean };

/** The section's last card meets the black with the frame's corners, as a storyline's cards do. */
const END_CLIP = `inset(0 round 0 0 ${RU}px ${RU}px)`;

/**
 * Past a section's last card, a whole screen of black: one slide lets the
 * article go into it, and in it the next section is hinted, its name in the
 * titles' face and its lead story. A second slide (a fresh push on past the
 * end, as between storylines) or a tap on the ring goes there. Like the black
 * between a storyline's cards, with more room: a screen instead of 120 px.
 * Going back past Titulares, the paper rounds to the last section through
 * the same black, coming in from the left (PaperB, "round").
 */
export function SectionEnd({
  next,
  h,
  onNext,
  label,
  cue = "Sigue bajando",
  arrow = "down",
}: {
  next: SectionNext;
  h: number | string;
  onNext?: () => void;
  /** Over the name; by default "Siguiente sección" (or, past the last section, "Fin de la edición"). */
  label?: string;
  /** Under the ring: what the second move is. */
  cue?: string;
  /** Which way the next section comes from. */
  arrow?: "down" | "left" | "right";
}) {
  return (
    <div data-section-end className="flex flex-col items-center justify-center bg-black px-8 text-center text-night-ink" style={{ height: h }}>
      <p className="mono text-night-soft">{label ?? (next.round ? "Fin de la edición" : "Siguiente sección")}</p>
      <SectionTitle name={next.name} className="mt-3 w-full font-display text-[56px] leading-[0.95] tracking-[-0.02em]" />
      {/* Its lead story: two lines at most, balanced, never broken by a hyphen. */}
      {next.lead ? (
        <p className="mt-4 line-clamp-2 max-w-[30ch] text-[17px] italic leading-[1.3] text-night-soft [hyphens:manual] [text-wrap:balance]">{next.lead}</p>
      ) : null}
      <button
        type="button"
        aria-label={`Ir a ${next.name}`}
        onClick={onNext}
        className="mt-10 grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-night-ink text-[18px] text-night-ink active:bg-night-ink/15"
      >
        <Arrow dir={arrow} weight={1.6} />
      </button>
      <p className="mono mt-3 text-night-soft">{cue}</p>
    </div>
  );
}

/**
 * The home icon, as Marcos drew it in AD Visual (Graveyard, the "Home" component of its nav bars): a small
 * house with a round roof, a round-arched door and soft feet, in a 24 px box (ink x 3–21, y 2.36–21).
 */
const HOME =
  "M21 18V12.5925C21 10.8237 21 9.93935 20.649 9.15764C20.2979 8.37593 19.6369 7.78837 18.3149 6.61325L17.3149 5.72437C14.7855 3.476 13.5208 2.35182 12 2.35182C10.4792 2.35182 9.2145 3.476 6.68509 5.72437L5.68509 6.61325C4.36308 7.78837 3.70208 8.37593 3.35104 9.15764C3 9.93935 3 10.8237 3 12.5925V18C3 18.9319 3 19.3978 3.15224 19.7654C3.35523 20.2554 3.74458 20.6448 4.23463 20.8478C4.60218 21 5.06812 21 6 21H6.33333C6.95331 21 7.26331 21 7.51764 20.9319C8.20782 20.7469 8.74692 20.2078 8.93185 19.5176C9 19.2633 9 18.9533 9 18.3333V16C9 14.3431 10.3431 13 12 13C13.6569 13 15 14.3431 15 16V18.3333C15 18.9533 15 19.2633 15.0681 19.5176C15.2531 20.2078 15.7922 20.7469 16.4824 20.9319C16.7367 21 17.0467 21 17.6667 21H18C18.9319 21 19.3978 21 19.7654 20.8478C20.2554 20.6448 20.6448 20.2554 20.8478 19.7654C21 19.3978 21 18.9319 21 18Z";

/** The black between two cards of a storyline, and in it a hollow button home (back to the tray). */
function StackGap({ onHome }: { onHome: () => void }) {
  return (
    <div className="flex items-center justify-center" style={{ height: STACK_GAP }}>
      <button
        type="button"
        aria-label="Volver a la bandeja"
        onClick={onHome}
        className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-night-ink text-night-ink active:bg-night-ink/15"
      >
        {/* Centred on its core (y 11.86: between its box's middle, 11.68, and its centre of mass, 12.04),
            set a touch above the ring's middle. */}
        <svg viewBox="0 0.12 24 24" width="22" height="22" aria-hidden>
          <path fill="currentColor" d={HOME} />
        </svg>
      </button>
    </div>
  );
}

/**
 * The media slot: today a photo, later a vertical short. Its holder is where a
 * lifted picture comes home. Until the photo is in, its place is a skeleton
 * (the N on blue-grey, Shot.tsx); a photo that never loads (a linked one can
 * disappear) leaves the skeleton, never a broken picture.
 */
function Media({
  src,
  backup,
  alt,
  photo,
  h,
  id,
  markAt,
}: {
  src: string;
  /** The stand-in when the photo doesn't load. */
  backup?: string;
  alt: string;
  photo: RefObject<HTMLDivElement | null>;
  h: number | string;
  id: string;
  /** Where the skeleton's N sits (a storyline's page sets its words over the lower half of its photo). */
  markAt?: string;
}) {
  const { src: shotSrc, bind: shotRef, state: shotState, ready: shotReady, failed: shotFailed, onLoad: shotLoad, onError: shotError, imgClass: shotClass } = useShot(src, backup);
  // Small on the tray; once its card opens, the large one on the same element (kept after: it is in by then).
  const size = useContext(Sized);
  const [big, setBig] = useState(size === "page");
  if (size === "page" && !big) setBig(true);
  return (
    <div data-head className="relative overflow-hidden" style={{ height: h }}>
      <ShotGround state={shotState} at={markAt} />
      {/* Only a picture that is in can be lifted into the gallery. */}
      <div ref={photo} data-media={shotReady ? id : undefined} className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={shotRef}
          src={photoAt(shotSrc, big ? "page" : "card")}
          alt={shotFailed ? "" : alt}
          decoding="async"
          draggable={false}
          onLoad={shotLoad}
          onError={shotError}
          className={`block h-full w-full object-cover ${shotClass}`}
          style={{ filter: "saturate(.92) contrast(1.03)", visibility: shotFailed ? "hidden" : undefined }}
        />
      </div>
    </div>
  );
}

/** The mark of a suggestion: why the reader's taste picked it, or that it is there to explore. */
function SuggestedMark({ suggested, onPhoto }: { suggested: Suggested; onPhoto: boolean }) {
  return (
    <p className={`mono mb-2 flex items-center gap-2 ${onPhoto ? "text-paper" : "text-accent"}`}>
      <span className={`inline-block h-[7px] w-[7px] rounded-full ${onPhoto ? "bg-paper" : "bg-accent"}`} />
      Sugerida · {suggested.reason ? `por tu interés en ${suggested.reason}` : "para explorar"}
    </p>
  );
}

function SubjectPage({
  subject,
  edition,
  earlier,
  suggested,
  more,
  photo,
  h,
  id,
  onPick,
  flow,
}: {
  subject: Subject;
  suggested?: Suggested;
  more?: { count: number; section: string };
  edition: EditionRef;
  earlier: boolean;
  photo: RefObject<HTMLDivElement | null>;
  h: number;
  id: string;
  onPick: Pick;
  flow?: boolean;
}) {
  return (
    <div className={`min-h-full bg-ground ${flow ? "pb-12" : "pb-[calc(110px+var(--sab))]"}`}>
      <div data-head className="relative" style={{ height: h }}>
        {subject.image ? <Media src={subject.image.src} backup={subject.image.backup?.src} alt={subject.image.alt} photo={photo} h={h} id={id} markAt="50% 30%" /> : <div className="absolute inset-0 bg-paper" />}
        <div className={`pointer-events-none absolute inset-0 ${subject.image ? "bg-[linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(0,0,0,.78)_78%)]" : ""}`} />
        <div className={`pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-[calc(96px+var(--sab))] ${subject.image ? "text-paper" : "text-ink"}`}>
          {suggested ? <SuggestedMark suggested={suggested} onPhoto={!!subject.image} /> : null}
          <p className={`mono ${subject.image ? "text-paper/80" : "text-accent"}`}>
            {categoryName[subject.category]} · {subject.scope === "mundo" ? "Mundo" : "Costa Rica"}
          </p>
          <h2 className="mt-3 text-[44px] leading-[0.98] tracking-[-0.018em]" style={{ fontVariationSettings: '"opsz" 60' }}>
            {subject.title}
          </h2>
          <p className={`mt-4 text-[13px] italic ${subject.image ? "text-paper/70" : "text-ink-soft"}`}>
            {earlier ? `De la edición del ${dayMonth(edition.date)} · ` : ""}
            {subject.notes.length + (more?.count ?? 0)} {subject.notes.length + (more?.count ?? 0) === 1 ? "nota" : "notas"}
            {subject.image?.credit ? ` · Foto: ${subject.image.credit}` : ""}
          </p>
        </div>
      </div>
      <div className="px-6 pt-10">
        <p className="text-[23px] italic leading-[1.4] first-letter:float-left first-letter:mr-2 first-letter:mt-[6px] first-letter:text-[64px] first-letter:not-italic first-letter:leading-[0.74] first-letter:text-accent">
          {subject.synopsis}
        </p>
        <div className="mt-10 border-t-[3px] border-ink pt-2">
          <p className="mono">Las notas</p>
        </div>
        {subject.notes.map((n, i) => (
          <button
            key={n.id}
            type="button"
            onClick={(e) => onPick(n.id, e.currentTarget.getBoundingClientRect())}
            className="grid w-full grid-cols-[28px_1fr_16px] items-start gap-2 border-b border-rule-soft py-4 text-left active:bg-ink/[0.04]"
          >
            <span className="lnum pt-[2px] text-[16px] italic text-accent">{i + 1}</span>
            <span>
              <span className={`block text-[19px] leading-[1.2] ${n.corrected ? "line-through decoration-accent/70" : ""}`}>{n.headline}</span>
              <span className="mono mt-1 block text-ink-faint">
                {n.source.name} · {kindName[n.kind]}
                {translatedFrom(n.source.lang) ? ` · trad. ${translatedFrom(n.source.lang)}` : ""}
              </span>
            </span>
            <span className="pt-1 text-ink-faint">
              <Arrow dir="right" />
            </span>
          </button>
        ))}
        {more ? (
          <p className="mono mt-5 text-ink-soft">
            {more.count} {more.count === 1 ? "nota más" : "notas más"} en {more.section}
          </p>
        ) : null}
        <p className="mt-6 text-[15px] italic text-ink-soft">Toca una nota, o sigue bajando.</p>
      </div>
    </div>
  );
}

function NotePage({
  note,
  subject,
  edition,
  suggested,
  photo,
  h,
  id,
  next,
  flow,
}: {
  note: Note;
  suggested?: Suggested;
  subject: Subject;
  edition: EditionRef;
  photo: RefObject<HTMLDivElement | null>;
  h: number;
  id: string;
  next: string | null;
  flow?: boolean;
}) {
  return (
    <div className={`min-h-full bg-ground ${flow ? "pb-12" : "pb-[calc(120px+var(--sab))]"}`}>
      {note.image ? (
        <Media src={note.image.src} backup={note.image.backup?.src} alt={note.image.alt} photo={photo} h={Math.round(h * 0.52)} id={id} />
      ) : (
        <div data-head className="relative flex items-end overflow-hidden bg-paper px-6 pb-6" style={{ height: Math.round(h * 0.44) }}>
          <span className="pointer-events-none absolute -right-4 -top-10 select-none text-[260px] italic leading-none text-accent/10">
            {note.kind === "quote" ? "“" : note.kind === "number" ? "№" : "§"}
          </span>
          <p className="relative text-[15px] italic text-ink-soft">{subject.title}</p>
        </div>
      )}
      <div className="relative bg-ground px-6 pt-6">
        {suggested ? <SuggestedMark suggested={suggested} onPhoto={false} /> : null}
        <p className="mono text-accent">
          {categoryName[subject.category]} · {kindName[note.kind]}
          {/* Its date only when it is not the edition's day (the cover has that one). */}
          {note.published && note.published.slice(0, 10) !== edition.date ? ` · ${shortDate(note.published)}` : ""}
        </p>
        <h2
          className={`mt-3 text-[36px] leading-[1.02] tracking-[-0.012em] ${note.corrected ? "line-through decoration-accent/70 decoration-1" : ""}`}
          style={{ fontVariationSettings: '"opsz" 48' }}
        >
          {note.headline}
        </h2>
        {note.corrected ? (
          <div className="mt-5 border-y border-accent py-3">
            <p className="mono text-accent">Corrección</p>
            <p className="mt-1 text-[17px] italic leading-[1.4]">{note.corrected}</p>
          </div>
        ) : null}
        <p className="mt-5 text-[19px] leading-[1.52]">{note.body}</p>
        {note.why ? (
          <div className="mt-8 border-l-[2px] border-accent pl-4">
            <p className="mono text-ink-soft">Por qué importa</p>
            <p className="mt-2 text-[19px] italic leading-[1.42] text-ink/90">{note.why}</p>
          </div>
        ) : null}
        {note.tags.length ? (
          <div className="mt-7 flex flex-wrap gap-x-4 gap-y-1">
            {note.tags.map((t) => (
              <span key={t} className="text-[15px] italic text-ink-soft">
                #{t}
              </span>
            ))}
          </div>
        ) : null}
        <p className="mono mt-8 text-ink-soft">Del tema</p>
        <p className="mt-1 text-[17px] leading-snug">{subject.title}</p>
        <SourceLine name={note.source.name} url={note.source.url} credit={note.image?.credit} lang={note.source.lang} />
        <p className="mt-6 text-[13px] italic text-ink-faint">Edición del {longDate(edition.date).toLowerCase()}</p>
        {next ? (
          <div className="mt-12 border-t border-rule-soft pt-4">
            <p className="mono flex items-center gap-2 text-ink-soft">
              Sigue bajando <Arrow dir="down" />
            </p>
            <p className="mt-1 text-[17px] italic leading-snug text-ink-soft">{next}</p>
          </div>
        ) : (
          <p className="mono mt-12 border-t border-rule-soft pt-4 text-ink-faint">Fin de la sección</p>
        )}
      </div>
    </div>
  );
}

function FiguresPage({ indicators }: { indicators: Indicator[] }) {
  return (
    <div className="min-h-full bg-paper px-6 pb-[calc(120px+var(--sab))] pt-[calc(4rem+var(--sat))]">
      <p className="mono text-accent">Cifras</p>
      <h2 className="mt-3 text-[52px] italic leading-[0.95] tracking-[-0.02em]" style={{ fontVariationSettings: '"opsz" 72' }}>
        Los números del día
      </h2>
      <div className="mt-8">
        {indicators.map((ind) => (
          <div key={ind.id} className="grid grid-cols-[1fr_auto] items-end gap-4 border-t border-rule-soft py-5">
            <div>
              <p className="mono text-ink-soft">{ind.label}</p>
              <p className="lnum mt-1 text-[46px] font-light leading-none tracking-[-0.02em]">{ind.value ?? "—"}</p>
              <p className="mt-2 text-[13px] italic leading-snug text-ink-soft">{ind.note}</p>
            </div>
            <div className="pb-1 text-right">
              <Sparkline series={ind.series} className="ml-auto text-ink" w={104} h={32} />
              <p className="lnum mt-1 text-[13px]">
                <Delta d={ind.delta} />
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12px] italic text-ink-faint">Un guion es un dato que no se pudo verificar: nunca se inventa.</p>
    </div>
  );
}

export function titleOf(card: Card) {
  return card.type === "figures" ? "Los números del día" : card.type === "subject" ? card.subject.title : card.note.headline;
}
