"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { Franchise, NextUp } from "@/data/updatr/types";

/*
 * The posters at the top of the issue: each followed game's next season or
 * update, a tall box in that game's own look (its key art, its colours, a face
 * close to its type), like a season poster.
 *
 * The date says what the sources say, and how far:
 * - weeks away (more than 14 days): the date, and the time when it is known;
 * - closer, and official: the days left (the hours on the last day) and the
 *   time it goes live, in Costa Rica;
 * - an estimate is marked EST.; a game with nothing announced says TBA, with
 *   what is live meanwhile.
 * On the server there is no clock: a poster shows its date until the page is
 * on the device, never a count that would be wrong by the time it is read.
 */

const DAY = 86_400_000;
const CR = "America/Costa_Rica";
/** Closer than this, an official date becomes a count. */
const COUNT_DAYS = 14;

let tick: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();
function subscribe(l: () => void) {
  listeners.add(l);
  if (!tick) tick = setInterval(() => listeners.forEach((f) => f()), 30_000);
  return () => {
    listeners.delete(l);
    if (!listeners.size && tick) {
      clearInterval(tick);
      tick = null;
    }
  };
}
/** The current minute, on the device; null on the server. */
function useNow(): number | null {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
}

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (opts: Intl.DateTimeFormatOptions, tz: string) => new Intl.DateTimeFormat("en-US", { ...opts, timeZone: tz });

export type When = {
  /** count: days or hours left; date: a day; window: a stretch of time; tba; out: already here. */
  mode: "count" | "date" | "window" | "tba" | "out";
  big: string;
  /** Under the big figure: the unit, or the weekday. */
  unit?: string;
  line: string;
  est: boolean;
};

/** What a poster's date block says, now. */
export function whenOf(n: NextUp, now: number | null): When {
  const est = n.state === "expected";
  if (n.state === "tba") return { mode: "tba", big: "TBA", line: "Not announced", est: false };
  if (!n.at) return { mode: "window", big: (n.window ?? "Soon").toUpperCase(), line: est ? "Not dated" : "", est };
  const timed = n.at.includes("T");
  // A bare date is the day as announced; read it in UTC so it never shifts a day.
  const tz = timed ? CR : "UTC";
  const target = timed ? Date.parse(n.at) : Date.parse(`${n.at}T12:00:00-06:00`);
  const day = fmt({ month: "short", day: "2-digit" }, tz).format(target).toUpperCase();
  const weekday = fmt({ weekday: "short" }, tz).format(target).toUpperCase();
  const time = timed ? fmt({ hour: "2-digit", minute: "2-digit", hour12: false }, CR).format(target) : null;
  const at = time ? ` · ${time} CR` : "";
  if (now !== null && target <= now) return { mode: "out", big: "OUT", unit: "NOW", line: `Since ${day}`, est: false };
  if (now !== null && n.state === "dated") {
    const left = target - now;
    if (timed && left < DAY) {
      return { mode: "count", big: pad(Math.ceil(left / 3_600_000)), unit: "HOURS", line: `Today${at}`, est: false };
    }
    const days = Math.round((target - now) / DAY);
    if (days <= COUNT_DAYS) return { mode: "count", big: pad(days), unit: days === 1 ? "DAY" : "DAYS", line: `${day}${at}`, est: false };
  }
  return { mode: "date", big: day, unit: weekday, line: est ? "Not dated" : time ? `${time} CR` : "", est };
}

/* ---------- the posters ---------- */

type PosterProps = { n: NextUp; franchise?: Franchise; when: When };

function Art({ src, position = "50% 30%", className = "" }: { src?: string; position?: string; className?: string }) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      referrerPolicy="no-referrer"
      decoding="async"
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
      style={{ objectPosition: position }}
    />
  );
}

/** THE FINALS: its red and cyan, the condensed face, the season in big white letters. */
function Finals({ n, when }: PosterProps) {
  return (
    <>
      <Art src={n.image} position="50% 0%" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-tf-red via-tf-red/85 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 px-4 pb-11 font-poster-anton uppercase text-white">
        <div className="mb-2 h-[5px] w-12 bg-tf-cyan" />
        <p className="text-[44px] leading-[0.9]">{n.label}</p>
        {n.name ? <p className="mt-1 text-[15px] leading-none tracking-[0.04em]">{n.name}</p> : null}
        <div className="mt-3 flex items-end gap-2">
          <span className="text-[56px] leading-[0.82]">{when.big}</span>
          {when.unit ? <span className="pb-[2px] text-[15px] leading-none text-tf-cyan">{when.unit}</span> : null}
        </div>
        <p className="mt-1 text-[13px] leading-none tracking-[0.05em]">{when.est ? `Est. · ${when.line}` : when.line}</p>
      </div>
      <Now className="bg-black font-poster-anton text-white" text={n.now} />
    </>
  );
}

/** Call of Duty: dark, wide letters, the gold of the 4. */
function Cod({ n, when }: PosterProps) {
  const [word, num] = splitNumber(n.label);
  return (
    <>
      <Art src={n.image} position="100% 50%" />
      <div className="absolute inset-0 bg-gradient-to-b from-cod-night from-[18%] via-cod-night/10 to-cod-night" />
      <div className="absolute inset-x-0 top-0 px-4 pt-4 font-poster-archivo uppercase text-white [font-stretch:125%]">
        <p className="text-[8px] font-[800] tracking-[0.32em] text-white/75">Call of Duty</p>
        <p className="mt-[2px] text-[15px] font-[900] leading-none tracking-[0.02em]">
          Modern Warfare <span className="text-cod-gold">4</span>
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pb-11 font-poster-archivo uppercase text-white [font-stretch:125%]">
        <p className="flex items-end gap-2 leading-none">
          <span className="text-[24px] font-[900]">{word}</span>
          {num ? <span className="text-[64px] font-[900] leading-[0.78] text-cod-gold">{num}</span> : null}
        </p>
        {n.name ? <p className="mt-2 text-[10px] font-[800] tracking-[0.18em] text-white/70">{n.name}</p> : null}
        <div className="mt-3 flex items-center gap-2">
          {when.est ? <span className="border border-cod-gold px-[5px] py-[2px] text-[9px] font-[900] tracking-[0.2em] text-cod-gold">Est.</span> : null}
          <span className={`${when.big.length > 8 ? "text-[17px]" : "text-[24px]"} font-[900] leading-none`}>{when.big}</span>
          {when.unit && !when.est ? <span className="text-[10px] font-[800] tracking-[0.2em] text-cod-gold">{when.unit}</span> : null}
        </div>
        <p className="mt-[6px] text-[9px] font-[800] tracking-[0.2em] text-white/60">{when.line}</p>
      </div>
      <Now className="bg-cod-night font-poster-archivo text-white/80 [font-stretch:125%]" text={n.now} />
    </>
  );
}

/** Zenless Zone Zero: black frame, mint stickers, condensed italics. */
function Zzz({ n, when }: PosterProps) {
  return (
    <>
      <Art src={n.image} position="18% 50%" />
      <div className="absolute inset-0 bg-gradient-to-t from-zzz-black via-zzz-black/20 to-transparent" />
      <div className="zzz-stripes absolute right-0 top-0 h-20 w-20" />
      <div className="absolute inset-x-0 top-0 px-4 pt-4 font-poster-archivo font-[900] uppercase italic [font-stretch:62%]">
        <span className="inline-block -skew-x-6 bg-zzz-mint px-2 py-[2px] text-[13px] leading-none text-zzz-black">Z·Z·Z</span>
        <p className="mt-2 text-[18px] leading-[0.9] text-white">
          Zenless
          <br />
          Zone Zero
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pb-11 font-poster-archivo font-[900] uppercase italic text-white [font-stretch:62%]">
        <p className="text-[70px] leading-[0.8]">{n.label.replace(/^version\s*/i, "")}</p>
        {n.name ? <p className="mt-1 text-[16px] leading-none text-zzz-mint">{n.name}</p> : null}
        <div className="mt-3 inline-flex -skew-x-6 items-baseline gap-2 bg-zzz-mint px-2 py-1 text-zzz-black">
          {when.est ? <span className="text-[12px] leading-none">Est.</span> : null}
          <span className="text-[26px] leading-none">{when.big}</span>
          {when.unit ? <span className="text-[12px] leading-none">{when.unit}</span> : null}
        </div>
        {when.line && !when.est ? <p className="mt-2 text-[12px] leading-none">{when.line}</p> : null}
      </div>
      <Now className="bg-zzz-black font-poster-archivo font-[800] italic text-zzz-mint [font-stretch:62%]" text={n.now} />
    </>
  );
}

/** Stellar Blade: deep space blue, the logo's cyan glow, wide italics. */
function Stellar({ n, when }: PosterProps) {
  return (
    <>
      <Art src={n.image} position="50% 0%" />
      <div className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-sb-navy via-sb-navy/85 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 px-4 pb-11 font-poster-archivo uppercase italic text-white [font-stretch:112%]">
        <p className="sb-glow text-[32px] font-[900] leading-[0.9]">{n.label}</p>
        {n.name ? <p className="mt-1 text-[12px] font-[300] tracking-[0.2em] text-sb-cyan">{n.name}</p> : null}
        <div className="mt-3 flex items-end gap-2">
          <span className="sb-glow text-[40px] font-[900] leading-[0.85]">{when.big}</span>
          {when.unit ? <span className="pb-[3px] text-[11px] font-[700] tracking-[0.2em] text-sb-cyan">{when.unit}</span> : null}
        </div>
        <p className="mt-1 text-[10px] font-[600] tracking-[0.16em] text-white/70">{when.est ? `Est. · ${when.line}` : when.line}</p>
      </div>
      <Now className="bg-sb-navy font-poster-archivo italic text-sb-cyan [font-stretch:112%]" text={n.now} />
    </>
  );
}

/** The First Descendant: night, the wide technical face, amber. */
function Descendant({ n, when }: PosterProps) {
  return (
    <>
      <div className="absolute inset-0 bg-tfd-night" />
      <Art src={n.image} position="50% 8%" />
      <div className="absolute inset-0 bg-gradient-to-t from-tfd-night via-tfd-night/30 to-transparent" />
      <div className="absolute inset-x-0 top-0 px-4 pt-4 font-poster-michroma uppercase text-white">
        <p className="text-[7px] tracking-[0.3em] text-white/70">The First</p>
        <p className="text-[15px] leading-none tracking-[0.02em]">Descendant</p>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pb-11 font-poster-michroma uppercase text-white">
        <div className="mb-2 h-[3px] w-10 bg-tfd-amber" />
        <p className="text-[15px] leading-[1.1] text-tfd-amber">{n.label}</p>
        {n.name ? <p className="mt-1 text-[8px] leading-[1.3] tracking-[0.08em] text-white/70">{n.name}</p> : null}
        <div className="mt-3 flex items-baseline gap-2">
          {when.est ? <span className="text-[8px] tracking-[0.2em] text-tfd-amber">Est.</span> : null}
          <span className={`${when.big.length > 7 ? "text-[15px]" : "text-[22px]"} leading-none`}>{when.big}</span>
          {when.unit && !when.est ? <span className="text-[8px] tracking-[0.2em] text-tfd-amber">{when.unit}</span> : null}
        </div>
        {when.line ? <p className="mt-[6px] text-[7px] tracking-[0.18em] text-white/60">{when.line}</p> : null}
      </div>
      <Now className="bg-tfd-night font-poster-michroma text-white/70" text={n.now} small />
    </>
  );
}

/** Any other franchise: Updatr's own look. */
function Plain({ n, franchise, when }: PosterProps) {
  return (
    <>
      <div className="absolute inset-0 bg-ink" />
      <Art src={n.image} className="opacity-70 grayscale" />
      <div className="absolute inset-x-0 bottom-0 px-4 pb-11 text-paper">
        <p className="mono text-paper/70">{franchise?.name}</p>
        <p className="mt-1 text-[28px] font-bold uppercase leading-[0.9] tracking-[-0.03em]">{n.label}</p>
        <p className="mt-3 text-[34px] font-bold leading-none tracking-[-0.04em] text-accent">{when.big}</p>
        <p className="mono mt-1 text-paper/70">{when.line}</p>
      </div>
      <Now className="mono bg-ink text-paper/70" text={n.now} />
    </>
  );
}

/** The strip at the foot of a poster: what is live meanwhile. */
function Now({ text, className, small = false }: { text?: string; className: string; small?: boolean }) {
  if (!text) return null;
  return (
    <div className={`absolute inset-x-0 bottom-0 flex h-8 items-center gap-2 px-4 uppercase ${className}`}>
      <span className={`shrink-0 ${small ? "text-[7px]" : "text-[9px]"} tracking-[0.2em] opacity-60`}>Now</span>
      <span className={`truncate ${small ? "text-[7px]" : "text-[10px]"} tracking-[0.06em]`}>{text}</span>
    </div>
  );
}

function splitNumber(label: string): [string, string | null] {
  const m = label.match(/^(.*?)(\d+(?:\.\d+)?)\s*$/);
  return m ? [m[1].trim(), m[2]] : [label, null];
}

/* ---------- the labs' looks (lib/updatr/lab.ts) ---------- */

/** One look for every game. */
export type Look = "brand" | "mono" | "polymer" | "concert" | "collage" | "hud";

const stateWord = (n: NextUp, when: When) =>
  when.mode === "count" ? "Countdown" : when.mode === "out" ? "Out now" : n.state === "dated" ? "Dated" : n.state === "expected" ? "Estimate" : "Not announced";

/** "01.13.27" for a day, else the big word ("LATE JANUARY", "TBA"). */
function numeric(n: NextUp, when: When): string {
  if (!n.at || when.mode === "window" || when.mode === "tba") return when.big;
  const timed = n.at.includes("T");
  const d = new Date(timed ? Date.parse(n.at) : Date.parse(`${n.at}T12:00:00-06:00`));
  const parts = fmt({ month: "2-digit", day: "2-digit", year: "2-digit" }, timed ? CR : "UTC").formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("month")}.${get("day")}.${get("year")}`;
}

/** The figure a poster can set huge: the days left, else the season's number, else a dash. */
function bigFigure(n: NextUp, when: When): string {
  if (when.mode === "count") return when.big;
  const [, num] = splitNumber(n.label);
  return num ?? "—";
}

/** eva02: black and white with red accents (the SMM, 73x5 and EP posters). */
function Mono({ n, franchise, when }: PosterProps) {
  const [word, num] = splitNumber(n.label);
  return (
    <>
      <Art src={n.image} position="50% 25%" className="contrast-125 grayscale" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" />
      <div className="absolute left-0 top-0 w-[66%] bg-lab-red px-3 pb-3 pt-[10px] text-black">
        <p className="mono text-[7px] leading-none">Next up · {stateWord(n, when)}</p>
        <p className="mt-[6px] font-poster-anton text-[22px] uppercase leading-[0.92]">{franchise?.name ?? n.franchise}</p>
      </div>
      <p className="mono absolute right-3 top-[10px] text-right text-[7px] text-white/80">{franchise?.code}</p>
      <div className="absolute inset-x-3 top-[47%]">
        <div className="h-[9px] bg-lab-red" />
        <div className="mono mt-[5px] flex justify-between gap-2 text-[7px] text-white/75">
          <span className="truncate">{n.name ?? n.label}</span>
          <span className="shrink-0">{when.est ? "Est." : when.mode === "count" ? "T–" + when.big : ""}</span>
        </div>
      </div>
      <div className="absolute inset-x-3 bottom-10 uppercase text-white">
        <p className="font-poster-anton text-[40px] leading-[0.86]">
          {word} {num ? <span className="text-lab-red">{num}</span> : null}
        </p>
        <p className="mt-2 flex items-end gap-2 font-poster-anton leading-none">
          <span className={when.big.length > 8 ? "text-[22px]" : "text-[30px]"}>{when.big}</span>
          {when.unit ? <span className="pb-[2px] text-[12px] text-lab-red">{when.unit}</span> : null}
        </p>
        {when.line ? <p className="mono mt-1 text-[8px] text-white/70">{when.est ? `Est. · ${when.line}` : when.line}</p> : null}
      </div>
      <Now className="mono bg-black text-white/80" text={n.now} />
    </>
  );
}

/** eva01 A, Polymer: technical Swiss, hairlines, a giant squared numeral. */
function Polymer({ n, franchise, when }: PosterProps) {
  return (
    <>
      <div className="absolute inset-0 bg-lab-paper" />
      <div className="absolute inset-0 px-3 pt-3 text-black">
        <div className="mono grid grid-cols-3 border-b border-black/70 pb-1 text-[6px] leading-[1.4]">
          <span>{franchise?.code}</span>
          <span>Next up</span>
          <span className="text-right">{stateWord(n, when)}</span>
        </div>
        <p className="mt-2 font-poster-chakra text-[22px] uppercase leading-[0.95]">{franchise?.name ?? n.franchise}</p>
        <div className="mono mt-2 grid grid-cols-2 gap-2 border-t border-black/70 pt-1 text-[6px] leading-[1.4]">
          <span>{n.label}</span>
          <span className="truncate">{n.name ?? ""}</span>
        </div>
        <p className="mt-2 font-poster-chakra text-[20px] uppercase leading-none">{when.big}</p>
        <p className="mono mt-1 text-[6px]">{when.est ? `Est. · ${when.line}` : when.line}</p>
        <div className="relative mt-3 w-[44%]">
          <div className="relative aspect-square overflow-hidden">
            <Art src={n.image} className="grayscale" />
          </div>
          <svg viewBox="0 0 40 40" className="absolute -right-5 top-1/2 size-10 -translate-y-1/2" aria-hidden>
            <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="0.6" />
            <circle cx="14" cy="20" r="6" fill="none" stroke="currentColor" strokeWidth="0.6" />
            <path d="M2 20H38M20 2V38" stroke="currentColor" strokeWidth="0.6" />
          </svg>
        </div>
        <p className="mono mt-2 max-w-[44%] text-[6px] leading-[1.4] text-black/70">Now: {n.now}</p>
      </div>
      <p
        className={`absolute -bottom-3 right-1 font-poster-chakra leading-[0.8] text-black ${
          bigFigure(n, when).length > 2 ? "text-[84px]" : bigFigure(n, when).length > 1 ? "text-[118px]" : "text-[140px]"
        }`}
      >
        {bigFigure(n, when)}
      </p>
    </>
  );
}

/** eva01 B, Concert: cream, condensed black type, the picture in three tall strips, a big date. */
function Concert({ n, franchise, when }: PosterProps) {
  return (
    <>
      <div className="absolute inset-0 border-[5px] border-black bg-lab-cream" />
      <div className="absolute inset-[5px] px-3 pt-2 text-black">
        <p className="text-right font-poster-condensed text-[10px] lowercase leading-none">the next of</p>
        <p className="text-right font-poster-condensed text-[30px] font-[800] uppercase leading-[0.88] [overflow-wrap:anywhere]">{franchise?.name ?? n.franchise}</p>
        <p className="mt-2 max-w-[58%] font-poster-condensed text-[13px] font-[700] leading-[1.05]">{n.label}</p>
        {n.name ? <p className="max-w-[58%] font-poster-condensed text-[9px] leading-[1.2] text-black/70">{n.name}</p> : null}
      </div>
      <div className="concert-strips absolute inset-x-[13px] bottom-[64px] top-[42%]">
        <Art src={n.image} position="50% 30%" className="grayscale" />
      </div>
      <div className="absolute inset-x-[13px] bottom-[10px] text-black">
        <p className="text-right font-poster-condensed text-[26px] font-[800] leading-none">{numeric(n, when)}</p>
        <p className="mt-1 text-center font-poster-condensed text-[7px] font-[700] uppercase leading-[1.3]">
          {when.est ? "Estimate · " : ""}
          {when.mode === "count" ? `${when.big} ${when.unit} · ${when.line}` : when.line || stateWord(n, when)} · Now: {n.now}
        </p>
      </div>
    </>
  );
}

/** eva01 C, Collage: grey paper, a framed photograph, a heading with a rule, a vertical label. */
function Collage({ n, franchise, when }: PosterProps) {
  const words = n.label.split(/\s+/);
  return (
    <>
      <div className="absolute inset-0 bg-lab-grey" />
      <div className="absolute inset-x-3 top-3 flex items-center gap-2 text-black">
        <span className="mono shrink-0 text-[6px]">{franchise?.code}</span>
        <span className="h-px flex-1 bg-black/60" />
        <span className="max-w-[40%] shrink-0 truncate font-poster-condensed text-[10px] font-[700] tracking-[0.04em]">{numeric(n, when)}</span>
      </div>
      <div className="absolute left-3 top-9 w-[44%] text-black">
        <p className={`${Math.max(...words.map((w) => w.length)) > 7 ? "text-[15px]" : "text-[20px]"} font-[800] uppercase leading-[0.95] tracking-[-0.02em]`}>
          {words.map((w, i) => (
            <span key={i} className="block">
              {w}
            </span>
          ))}
        </p>
        <span className="mt-2 block h-[2px] w-6 bg-black" />
        {n.name ? <p className="mono mt-2 max-w-[92%] text-[6px] leading-[1.6] [overflow-wrap:anywhere]">{n.name}</p> : null}
      </div>
      <div className="absolute right-3 top-[26%] aspect-[4/5] w-[52%] overflow-hidden">
        <Art src={n.image} className="grayscale" />
      </div>
      <p className="mono absolute bottom-24 left-[2px] origin-left -rotate-90 whitespace-nowrap text-[6px] text-black">■ Next up — {franchise?.code}</p>
      <div className="absolute bottom-3 left-3 right-3 text-black">
        <p className="font-poster-condensed text-[22px] font-[800] uppercase leading-none">
          {when.big} {when.unit ? <span className="text-[11px]">{when.unit}</span> : null}
        </p>
        <span className="mt-1 block h-[3px] w-14 bg-black" />
        <p className="mono mt-2 text-[6px] leading-[1.6]">
          {when.est ? "Estimate · " : ""}
          {when.line}
          <br />
          <b>Now:</b> {n.now}
        </p>
      </div>
    </>
  );
}

/** A four-point sparkle, the HUD poster's star. */
function Sparkle({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <path d="M10 0C10.6 7 13 9.4 20 10C13 10.6 10.6 13 10 20C9.4 13 7 10.6 0 10C7 9.4 9.4 7 10 0Z" fill="currentColor" />
    </svg>
  );
}

/** eva01 D, HUD: dark, neon green, a crosshair and brackets over a scanned picture. */
function Hud({ n, franchise, when }: PosterProps) {
  return (
    <>
      <div className="absolute inset-0 bg-lab-hud" />
      <Art src={n.image} position="50% 25%" className="opacity-70 contrast-150 grayscale" />
      <div className="hud-scan absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-lab-hud via-lab-hud/40 to-lab-hud/30" />
      <div className="absolute bottom-[44%] left-[22%] top-[16%] w-px bg-lab-green/80" />
      <Sparkle className="absolute left-[calc(22%-9px)] top-[30%] size-[18px] text-lab-green" />
      <Sparkle className="absolute right-6 top-[44%] size-3 text-lab-green" />
      <div className="absolute left-3 top-3 flex items-start gap-2">
        <span className="grid size-6 place-items-center bg-lab-green">
          <span className="size-2 bg-lab-hud" />
        </span>
        <span className="mono text-[6px] leading-[1.5] text-white/70">
          {franchise?.code}
          <br />
          {stateWord(n, when)}
        </span>
      </div>
      <svg viewBox="0 0 60 60" className="absolute right-4 top-[24%] size-16 text-lab-green" aria-hidden>
        <circle cx="30" cy="30" r="26" fill="none" stroke="currentColor" strokeWidth="0.8" />
        <path d="M30 0V12M30 48V60M0 30H12M48 30H60M22 32L30 26L38 32" fill="none" stroke="currentColor" strokeWidth="0.8" />
      </svg>
      <div className="absolute inset-x-3 bottom-11">
        <p className="font-poster-michroma text-[8px] uppercase tracking-[0.2em] text-white/80">{franchise?.name}</p>
        <p className="mt-1 font-poster-michroma text-[19px] uppercase leading-[1.05] text-lab-green">{n.label}</p>
        <div className="mt-3 inline-flex items-baseline gap-2 bg-lab-green px-2 py-1 text-lab-hud">
          {when.est ? <span className="mono text-[7px]">Est.</span> : null}
          <span className="font-poster-michroma text-[14px] leading-none">{when.big}</span>
          {when.unit ? <span className="mono text-[7px]">{when.unit}</span> : null}
        </div>
        {when.line && !when.est ? <p className="mono mt-1 text-[7px] text-white/70">{when.line}</p> : null}
      </div>
      <Now className="mono border-t border-lab-green/50 bg-lab-hud text-lab-green" text={n.now} />
    </>
  );
}

const LOOKS: Record<Exclude<Look, "brand">, (p: PosterProps) => ReactNode> = {
  mono: Mono,
  polymer: Polymer,
  concert: Concert,
  collage: Collage,
  hud: Hud,
};

/**
 * Demo dates, for a lab's bench: the same posters with made-up official
 * dates, so each state of the date can be seen (hours left, days left, a
 * date weeks away, an estimate, not announced).
 */
export function demoNext(list: NextUp[], now: number): NextUp[] {
  const iso = (ms: number) => new Date(Math.floor(ms / 60_000) * 60_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const plan: Partial<NextUp>[] = [
    { state: "dated", at: iso(now + 7 * 3_600_000), window: undefined },
    { state: "dated", at: iso(now + 5 * DAY + 2 * 3_600_000), window: undefined },
    { state: "dated", at: iso(now + 23 * DAY), window: undefined },
    { state: "expected", at: undefined, window: "Late January" },
    { state: "tba", at: undefined, window: undefined },
  ];
  return list.map((n, i) => ({ ...n, ...plan[i % plan.length] }));
}

const POSTERS: Record<string, (p: PosterProps) => ReactNode> = {
  finals: Finals,
  cod: Cod,
  zzz: Zzz,
  stellar: Stellar,
  descendant: Descendant,
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * A window such as "Late January" as a sortable day (YYYY-MM-DD): early, mid
 * and late are the 5th, 15th and 25th, and the month is the next one on or
 * after `ref`'s. Only for ordering; never shown.
 */
function windowDay(window: string, ref: string): string | null {
  const w = window.toLowerCase();
  const m = MONTHS.findIndex((x) => w.includes(x));
  if (m < 0) return null;
  const day = w.includes("early") ? 5 : w.includes("late") ? 25 : 15;
  const [y, rm] = ref.split("-").map(Number);
  const year = m + 1 < rm ? y + 1 : y;
  return `${year}-${pad(m + 1)}-${pad(day)}`;
}

/** Soonest first, `ref` being today (YYYY-MM-DD): official dates, then estimates, then what is not announced. */
export function orderNext(list: NextUp[], ref: string): NextUp[] {
  const rank = (n: NextUp) => (n.state === "dated" ? 0 : n.state === "expected" ? 1 : 2);
  const key = (n: NextUp) => (n.at ? n.at.slice(0, 10) : n.window ? (windowDay(n.window, ref) ?? "9999") : "9999");
  return [...list].sort((a, b) => rank(a) - rank(b) || key(a).localeCompare(key(b)));
}

/** One poster: a link to its source, in its game's look (`brand`) or one look for all (the labs). */
export function Poster({ n, franchise, look = "brand" }: { n: NextUp; franchise?: Franchise; look?: Look }) {
  const now = useNow();
  const when = whenOf(n, now);
  const Look = look === "brand" ? (POSTERS[n.franchise] ?? Plain) : LOOKS[look];
  const said = `${franchise?.name ?? n.franchise}: ${n.label}${n.name ? `, ${n.name}` : ""}. ${
    when.mode === "count" ? `${when.big} ${when.unit?.toLowerCase()} left, ${when.line}` : `${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.line ? `, ${when.line}` : ""}`
  }.`;
  return (
    <a
      href={n.url}
      target="_blank"
      rel="noreferrer"
      aria-label={said}
      className="relative block aspect-[2/3] w-full select-none overflow-hidden bg-ink"
      style={{ WebkitTouchCallout: "none" }}
    >
      <Look n={n} franchise={franchise} when={when} />
    </a>
  );
}
