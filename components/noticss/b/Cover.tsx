"use client";

import { photoAt } from "@/lib/noticss/photo";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { motion, type MotionValue } from "motion/react";
import { slotName, type Edition } from "@/data/noticss/types";
import { dayMonth, longDate, weekday } from "@/lib/noticss/format";
import { RainStrip } from "../Figures";
import { EditionPicker } from "./EditionPicker";
import type { EntryRef } from "@/lib/noticss/editions";
import { ShotGround, useShot } from "./Shot";
import { Masthead } from "../Masthead";
import { Bookmark } from "@/components/updatr/Bookmark";
import { BOTTOM, S, type SectionDef } from "./model";

/** A section's cover: full bleed behind its tray. Titulares is today's sky. */
export function Cover({
  section,
  index,
  count,
  edition,
  photoX,
  editions = [],
  onEdition,
}: {
  section: SectionDef;
  index: number;
  count: number;
  edition: Edition;
  photoX: MotionValue<number>;
  /** Titulares carries the edition switch. */
  editions?: EntryRef[];
  onEdition?: (i: number) => void;
}) {
  const w = edition.weather;
  if (section.kind === "hoy") {
    const sky = w?.sky ?? ["#6f6a62", "#8f897f", "#b3ada2", "#d2cdc3", "#ebe6dc"];
    return (
      <div data-cover={index} className="absolute inset-0 text-paper" style={{ background: `linear-gradient(180deg, ${sky.join(", ")})` }}>
        <div
          data-cover-col
          className="absolute inset-x-0 top-[calc(46px+var(--sat))] flex flex-col overflow-hidden px-5"
          style={{ bottom: `calc(${S} * 100% + ${BOTTOM + 40}px + var(--sab))` }}
        >
          {/* On a short screen this line gives its room to the rain: the edition chip says the same. */}
          <p className="mono text-paper/80 [@media(max-height:700px)]:hidden">
            Nº {edition.number} · {weekday(edition.date)}
            {edition.slot ? ` · ${slotName[edition.slot]}` : ""}
          </p>
          <h1 className="mt-1 text-[19vw] italic leading-[0.86] tracking-[-0.03em] text-paper min-[520px]:text-[98px] [@media(max-height:620px)]:text-[15vw]" style={{ fontVariationSettings: '"opsz" 72' }}>
            <Masthead />
          </h1>
          <p className="mt-2 text-[16px] italic text-paper/90 [@media(max-height:640px)]:hidden">{longDate(edition.date)}</p>
          {editions.length > 1 && onEdition ? <EditionPicker editions={editions} current={edition} onPick={onEdition} /> : null}
          {/*
            The weather, and the next 24 hours of rain. On a short screen the
            rain sits beside the temperature, under its words, so it always fits.
          */}
          <div className="mt-auto grid grid-cols-[auto_1fr] items-end gap-x-4 pt-3 [@media(max-height:800px)]:items-start">
            <span className="lnum text-[68px] font-light leading-[0.8] tracking-[-0.04em] [@media(max-height:800px)]:row-span-2 [@media(max-height:800px)]:text-[60px]">
              {w?.tempC ?? "—"}°
            </span>
            <span className="pb-1 text-[15px] leading-snug [@media(max-height:800px)]:pb-0">
              <span className="block italic">{w?.condition ?? "sin pronóstico"}</span>
              <span className="mono block text-paper/75">
                {w?.place ?? ""} · {w?.minC ?? "—"}° / {w?.maxC ?? "—"}°
              </span>
            </span>
            <div className="col-span-2 mt-4 max-w-[340px] text-paper [@media(max-height:800px)]:col-span-1 [@media(max-height:800px)]:col-start-2 [@media(max-height:800px)]:mt-2 [&_.bg-ink]:bg-paper [&_.bg-ink\/25]:bg-paper/35 [&_.text-ink-faint]:text-paper/60">
              <RainStrip hours={w?.rainHours ?? null} barsClassName="h-[44px] [@media(min-height:601px)_and_(max-height:800px)]:h-[26px] [@media(max-height:600px)]:h-[18px]" />
            </div>
          </div>
        </div>
        <SectionLabel name="Titulares" sub={`${section.cards.filter((c) => c.type === "subject" && !c.suggested).length} temas · lo principal`} index={index} count={count} />
      </div>
    );
  }
  if (section.kind === "siguiendo") return <Following section={section} index={index} count={count} photoX={photoX} />;
  const lead = section.lead;
  return (
    <div data-cover={index} className="absolute inset-0 overflow-hidden bg-ink text-paper">
      {lead?.image ? <CoverPhoto image={lead.image} photoX={photoX} filter="saturate(.92) contrast(1.04)" /> : null}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.55)_0%,rgba(0,0,0,.05)_32%,rgba(0,0,0,.1)_45%,rgba(0,0,0,.82)_62%,rgba(0,0,0,.92)_100%)]" />
      <div className="absolute inset-x-0 top-[calc(54px+var(--sat))] px-5">
        <SectionTitle name={section.name} className="font-display text-[19vw] leading-[0.9] tracking-[-0.02em] min-[520px]:text-[98px]" />
        {lead ? <p className="mt-4 max-w-[30ch] text-[21px] leading-[1.18] [hyphens:manual] [text-wrap:balance]">{lead.title}</p> : null}
        {lead?.image?.credit ? <p className="mt-2 text-[12px] italic text-paper/60">Foto: {lead.image.credit}</p> : null}
      </div>
      <SectionLabel name={section.name} sub={`${section.cards.length} páginas`} index={index} count={count} />
    </div>
  );
}

/** The line just above the tray: section, count, and the hint. */
/** A section's title on its cover; a press and hold on it opens the sections overview. */
export function SectionLabel({ name, sub, index, count }: { name: string; sub: string; index: number; count: number }) {
  return (
    <div
      data-section-label
      className="absolute inset-x-0 select-none px-[14px] py-[10px] [-webkit-touch-callout:none]"
      style={{ bottom: `calc(${S} * 100% + ${BOTTOM + 2}px + var(--sab))` }}
    >
      <div className="mono flex items-baseline justify-between text-paper/75">
        <span>
          {name} · {sub}
        </span>
        <span>
          {index + 1} / {count}
        </span>
      </div>
    </div>
  );
}


/**
 * Siguiendo: the topics the reader follows. Today's ones first; a topic not
 * in today's edition shows its latest earlier version, dated. Empty, it says
 * how to fill it, with the real icon.
 */
function Following({ section, index, count, photoX }: { section: SectionDef; index: number; count: number; photoX: MotionValue<number> }) {
  const first = section.cards.find((c) => c.type === "subject");
  const lead = first && first.type === "subject" ? first.subject : null;
  const from = first && first.type === "subject" ? first.from : undefined;
  const topics = (section.current ?? 0) + (section.previous ?? 0);
  return (
    <div data-cover={index} className="absolute inset-0 overflow-hidden bg-ink text-paper">
      {lead?.image ? <CoverPhoto image={lead.image} photoX={photoX} filter="saturate(.6) contrast(1.04)" /> : null}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.62)_0%,rgba(0,0,0,.2)_32%,rgba(0,0,0,.25)_45%,rgba(0,0,0,.85)_62%,rgba(0,0,0,.94)_100%)]" />
      <div className="absolute inset-x-0 top-[calc(54px+var(--sat))] px-5">
        <SectionTitle name="Siguiendo" className="font-display text-[17vw] leading-[0.9] tracking-[-0.02em] min-[520px]:text-[88px]" />
        {topics ? (
          <>
            <p className="mono mt-4 text-paper/75">
              {section.current ? `${section.current} ${section.current === 1 ? "tema" : "temas"} hoy` : "Nada nuevo hoy"}
              {section.previous ? ` · ${section.previous} de antes` : ""}
            </p>
            {lead ? <p className="mt-3 max-w-[30ch] text-[21px] leading-[1.18]">{lead.title}</p> : null}
            {from ? <p className="mt-2 text-[13px] italic text-paper/60">De la edición del {dayMonth(from.date)}</p> : null}
          </>
        ) : (
          <div className="mt-6 max-w-[30ch]">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-paper/10">
              <Bookmark on={false} size="20px" />
            </span>
            <p className="mt-4 text-[20px] leading-[1.25]">Todavía no sigues ningún tema.</p>
            <p className="mt-2 text-[15px] italic leading-[1.4] text-paper/70">
              Toca el marcador al leer una historia: su tema queda aquí, con lo de hoy primero y lo de ediciones anteriores después.
            </p>
          </div>
        )}
      </div>
      <SectionLabel name="Siguiendo" sub={topics ? `${section.cards.length} páginas` : "vacío"} index={index} count={count} />
    </div>
  );
}

/**
 * A cover's photo, riding its parallax. Until it is in, the cover shows its
 * skeleton (the N on blue-grey), the N in the open part between the title and
 * the tray, under the cover's own shade.
 */
function CoverPhoto({ image, photoX, filter }: { image: { src: string; alt: string }; photoX: MotionValue<number>; filter: string }) {
  const { bind: shotRef, state: shotState, failed: shotFailed, onLoad: shotLoad, onError: shotError, imgClass: shotClass } = useShot(image.src);
  return (
    <>
      <ShotGround state={shotState} at="50% 47%" size={0.22} max={104} />
      <motion.img
        ref={shotRef}
        src={photoAt(image.src, "cover")}
        alt={shotFailed ? "" : image.alt}
        draggable={false}
        onLoad={shotLoad}
        onError={shotError}
        className={`absolute inset-y-0 left-[-20%] h-full w-[140%] max-w-none object-cover ${shotClass}`}
        style={{ x: photoX, filter, visibility: shotFailed ? "hidden" : undefined }}
      />
    </>
  );
}

/**
 * A section's title, in the display cut (near the wordmark). Never broken by a
 * hyphen, as the wordmark is not: a one-word title stays on one line, and one
 * of two words wraps between them ("Buenas / noticias"); either is set a
 * little smaller when a word would not fit its line ("Construcción").
 */
export function SectionTitle({ name, className, children }: { name: string; className: string; children?: ReactNode }) {
  const el = useRef<HTMLHeadingElement>(null);
  const one = !/\s/.test(name.trim());
  useLayoutEffect(() => {
    const h = el.current;
    if (!h) return;
    const fit = () => {
      h.style.fontSize = "";
      const need = h.scrollWidth;
      const room = h.clientWidth;
      if (need > room + 0.5) h.style.fontSize = `${(parseFloat(getComputedStyle(h).fontSize) * room) / need}px`;
    };
    fit();
    // Again once the display cut is in (its fallback measures differently), and on any resize.
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(h);
    return () => ro.disconnect();
  }, [name, one]);
  return (
    <h2 ref={el} className={`${className} [hyphens:manual] ${one ? "whitespace-nowrap" : "[text-wrap:balance]"}`}>
      {children ?? name}
    </h2>
  );
}
