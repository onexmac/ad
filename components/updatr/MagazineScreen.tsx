"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, kindOrder, type Franchise, type Item, type Kind } from "@/data/updatr/types";
import { SNAPSHOT, countdown, daysFrom, dot, pad, spell } from "@/lib/updatr/format";
import { buildIssue, isMagz, isReel, isShoot, stillOf } from "@/lib/updatr/issue";
import { HoldImage, type OpenFrom } from "./HoldImage";
import { Detail, PlayGlyph } from "./Detail";
import { Row } from "./GridScreen";
import { VariantSwitch } from "./VariantSwitch";
import { SnapStrip } from "./SnapStrip";
import { BottomBar, type Tab } from "./BottomBar";
import { useOpener } from "./useOpener";
import { useEdgeSquish } from "./useEdgeSquish";
import { COMMIT as PULL_COMMIT, PullReadout, ReloadScreen, useBottomPull, useEdgePull } from "./Reload";
import { coverOut } from "@/lib/updatr/coverOut";

/** How much of the cover the pull fades by its commit; the calendar's sheet takes it the rest of the way. */
const PULL_FADE = 0.3;
/** How far the page goes down as the calendar drops, as a share of the screen (the sheet travels all of it). */
const COVER_DROP = 0.4;
/** The top pull's give: a 300 px asymptote, 85% of the finger at first (the bottom's is 160 and 60%). */
const TOP_GIVE = { max: 300, gain: 0.85 };
import { ItemLike } from "./ItemLike";
import { CommentHost } from "./CommentBox";
import { PressLike } from "./PressLike";
import { Poster, demoNext, moreNext, orderNext } from "./NextUp";
import { BENCH, CUT, LAB, LEADS, PAINT, TONES, firstLook, type LeadKind } from "@/lib/updatr/lab";
import { PieceStage, type Ctx, type Spec } from "./looks/kit";
import { NoirDates, NoirNextUp, NoirPapers } from "./looks/noir";
import { HyIndex, hyperionPages } from "./looks/hyperion";
import { spinePages } from "./looks/spine";
import { folioPages } from "./looks/folio";
import { quietPages } from "./looks/quiet";
import type { NextUp } from "@/data/updatr/types";
import { catalog, fetchLatest, LATEST_URL, newer, type Edition } from "@/lib/updatr/editions";
import { cardOf } from "@/lib/updatr/saved";
import { BEYOND, markSeen, nudge, pickSuggestions, useFrozenTaste, type FrozenTaste } from "@/lib/updatr/taste";
import { storiesFor, useFrozenMix, type Parts } from "@/lib/updatr/mix";
import { AlgorithmPanel } from "./Algorithm";
import { beginVisit, endVisit } from "@/lib/updatr/telemetry";
import { TelemetryReadout } from "./Telemetry";
import { Editions, EditionsReadout } from "./Editions";
import { SavedSheet } from "./Saved";
import { Changes } from "./Changes";
import { NEW_VERSION, NewVersion } from "./NewVersion";
import { posterId, posterItem } from "@/lib/updatr/posterItem";
import { watchCards, watchRows } from "@/lib/updatr/watchCards";
import { useWatching } from "@/lib/updatr/watch";
import { Watching, watchDecks } from "./Watching";
import { Arrow } from "./Arrow";
import { frameErrors, guardFrames } from "@/lib/updatr/frame-guard";
import { GROW_SPRING, Grow } from "./Grow";
import { Page, snapMends, snapOff, usePageProgress, useSnapPages } from "./Pages";
import { Frame, FrameScope, useFrame } from "./Frame";
import { contentY, frameRef, lockScroll, scrollTarget, scrollToY, scrollTop, viewRect } from "@/lib/updatr/scroller";
import { SyncBlock } from "./SyncBlock";
import { useSyncLifecycle } from "@/lib/updatr/sync";

// One callback that throws must not freeze every animation in the issue (lib/updatr/frame-guard.ts).
guardFrames();

/* ---------- navigation ---------- */

/** Four tabs; each owns a run of sections, in page order. */
// The bar's keys (Marcos, 7 Dec: "top (takes you to the top), watch (currently
// watching list ...), archive"); every page of the issue is in its index.
const TABS: Tab[] = [
  { id: "issue", label: "Top", anchor: "top" },
  { id: "watch", label: "Watch", anchor: "watching" },
  { id: "archive", label: "Archive", anchor: "archive" },
];

let scrolling: { stop: () => void } | null = null;
/** Spring the page to an anchor; a touch or the wheel takes over at once. */
function springScrollTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  // Pages: the jump lands on the page's top, with snapping off on the way.
  const target = id === "top" ? 0 : Math.max(0, contentY(el));
  scrolling?.stop();
  snapOff(true);
  const done = () => snapOff(false);
  const ctl = animate(scrollTop(), target, { ...springs.settling, onUpdate: (v) => scrollToY(v), onComplete: done });
  scrolling = { stop: () => (ctl.stop(), done()) };
  const stop = () => scrolling?.stop();
  window.addEventListener("wheel", stop, { once: true, passive: true });
  window.addEventListener("touchstart", stop, { once: true, passive: true });
}

/**
 * A finger sliding on the abacus (components/updatr/Abacus.tsx): the issue is
 * at each section's first page at once, snapping off while the finger is on
 * it (null: it is off).
 */
function scrubTo(id: string | null) {
  scrolling?.stop();
  if (id === null) return snapOff(false);
  const el = document.getElementById(id);
  if (!el) return;
  snapOff(true);
  scrollToY(id === "top" ? 0 : Math.max(0, contentY(el)));
}

/* ---------- small pieces ---------- */

/** Grows slightly into place from the bottom of the screen; shrinks back on the way out. */
function Reveal({ children, className, delay = 0, y = 18 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <Grow className={className} y={y} lag={Math.round(delay / 0.04)}>
      {children}
    </Grow>
  );
}

/** Scroll-linked rise (Histok's card rise): grows from smaller as it comes up into view. */
function Rise({ children, className, from = 0.84 }: { children: ReactNode; className?: string; from?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const container = useFrame();
  const { scrollYProgress } = useScroll({ container, target: ref, offset: ["start end", "start 58%"] });
  // On a page, it rises with the page's arrival.
  const page = usePageProgress();
  const source = useTransform(() => (page ? Math.max(0, Math.min(1, (page.get() - 0.25) / 0.7)) : scrollYProgress.get()));
  const p = useSpring(source, GROW_SPRING);
  const scale = useTransform(p, [0, 1], [from, 1], { clamp: false });
  const opacity = useTransform(p, [0, 1], [0.35, 1]);
  return (
    <motion.div ref={ref} className={className} style={{ scale, opacity, transformOrigin: "50% 100%" }}>
      {children}
    </motion.div>
  );
}

/** A page's running head: its folio and name, and what it carries on the right. */
function Folio({ n, label, right, onPhoto = false }: { n: string; label: string; right?: ReactNode; onPhoto?: boolean }) {
  return (
    <div className={`u-folio mono ${onPhoto ? "text-on-scrim/70" : "text-ink-soft"}`}>
      <span className="truncate">
        <span className="text-accent">P.{n}</span> — {label}
      </span>
      {right ? <span className="shrink-0">{right}</span> : null}
    </div>
  );
}

/**
 * A picture and its title, sharing a page, the way the look sets them
 * (lib/updatr/lab.ts): the title over the picture on a scrim; a panel laid on
 * it; a flat block above it (the title on the accent, an info bar, then the
 * picture); the picture dimmed, with a bar of the accent between two lines of
 * small print; or a plate, the picture framed on the page under its title.
 */
function Lead({
  kind,
  folio,
  label,
  item,
  code,
  kicker,
  image,
  titleClass,
  offset = "left",
  onRead,
}: {
  kind: LeadKind;
  folio: string;
  label: string;
  item: Item;
  code?: string;
  kicker: string;
  /** The picture, filling the box it is put in. */
  image: ReactNode;
  /** The title's own classes in the app's look. */
  titleClass: string;
  offset?: "left" | "right";
  onRead: () => void;
}) {
  const when = item.when && item.status !== "out" ? countdown(item.when) : dot(item.date);
  if (kind === "block") {
    return (
      <div className="flex h-full flex-col">
        <div className="grid grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)] pt-[var(--sat)]">
          <button type="button" onClick={onRead} className="tone-accent px-4 pb-4 pt-5 text-left">
            <span className={`u-title line-clamp-5 ${titleClass}`}>{item.title}</span>
          </button>
          <p className="mono px-3 pt-5 text-right leading-[1.7] text-ink-soft">
            <span className="text-accent">P.{folio}</span>
            <br />
            {label}
            <br />
            {code}
          </p>
        </div>
        <div className="tone-inverse mono flex justify-between gap-3 px-4 py-[7px]">
          <span className="truncate">{kicker}</span>
          <span className="shrink-0">{when}</span>
        </div>
        <div className="relative min-h-0 flex-1">{image}</div>
      </div>
    );
  }
  if (kind === "bar") {
    return (
      <div className="relative h-full">
        {image}
        <div className="pointer-events-none absolute inset-0 bg-scrim/50" />
        <div className="pointer-events-none absolute inset-x-5 top-[calc(28px+var(--sat))] text-on-scrim">
          <Folio n={folio} label={label} right={code} onPhoto />
          <p className={`u-title mt-5 line-clamp-5 ${titleClass}`}>{item.title}</p>
        </div>
        <div className="pointer-events-none absolute inset-x-5 bottom-[108px] text-on-scrim">
          <div className="mono flex justify-between gap-3 pb-2 text-on-scrim/80">
            <span>{kindLabel[item.kind]}</span>
            <span className="truncate">{item.source}</span>
          </div>
          <div className="h-[14px] bg-accent" />
          <div className="mono flex justify-between gap-3 pt-2 text-on-scrim/80">
            <span>{code}</span>
            <span>{when}</span>
          </div>
        </div>
      </div>
    );
  }
  if (kind === "plate") {
    return (
      <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
        <Folio n={folio} label={label} right={code} />
        <button type="button" onClick={onRead} className="mt-4 block text-left">
          <span className={`u-title line-clamp-4 ${titleClass}`}>{item.title}</span>
        </button>
        <div className="mono mt-3 grid grid-cols-[auto_1fr_auto] gap-3 border-t border-rule pt-2 text-ink-soft">
          <span>{kindLabel[item.kind]}</span>
          <span className="truncate">{item.source}</span>
          <span>{when}</span>
        </div>
        <div className={`relative mt-4 min-h-0 flex-1 ${offset === "right" ? "ml-12" : "mr-12"}`}>{image}</div>
      </div>
    );
  }
  if (kind === "panel") {
    return (
      <div className="relative h-full">
        {image}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-scrim/85 via-scrim/40 to-transparent px-5 pb-20 pt-[calc(28px+var(--sat))]">
          <Folio n={folio} label={label} right={code} onPhoto />
        </div>
        <Reveal className="absolute bottom-[92px] left-0 w-[84%]">
          <button type="button" onClick={onRead} className="block w-full bg-paper px-5 pb-5 pt-4 text-left text-ink">
            <span className="mono block text-ink-soft">{kicker}</span>
            <span className={`u-sub mt-2 line-clamp-3 ${titleClass}`}>{item.title}</span>
            <span className="mt-2 line-clamp-2 text-[13px] leading-[1.4] text-ink-soft">{item.dek}</span>
            <span className="mono mt-3 inline-flex items-center gap-1">
              Read <Arrow dir="downRight" />
            </span>
          </button>
        </Reveal>
      </div>
    );
  }
  return (
    <div className="relative h-full">
      {image}
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-scrim/70 to-transparent px-5 pb-16 pt-[calc(28px+var(--sat))]">
        <Folio n={folio} label={label} right={code} onPhoto />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim/90 via-scrim/55 to-transparent px-5 pb-[96px] pt-36 text-on-scrim">
        <p className="mono text-on-scrim/70">{kicker}</p>
        <p className={`u-title mt-2 line-clamp-5 ${titleClass}`}>{item.title}</p>
      </div>
    </div>
  );
}

function Marquee({ items }: { items: string[] }) {
  const line = items.join("   ■   ");
  return (
    <div className="u-marquee overflow-hidden border-y border-rule bg-ink py-[9px] text-paper">
      <div className="updatr-marquee mono flex w-max whitespace-nowrap">
        <span className="pr-12">{line}</span>
        <span className="pr-12" aria-hidden>
          {line}
        </span>
      </div>
    </div>
  );
}

/* ---------- screen ---------- */

export function MagazineScreen({
  editions: initial,
  franchises,
  version = "",
}: {
  editions: Edition[];
  franchises: Franchise[];
  /** The app's version, read from its changelog (lib/updatr/version.ts); a lab shows none (docs/changelog.md). */
  version?: string;
}) {
  // The list of changes, opened from the version at the colophon's foot.
  const [log, setLog] = useState(false);
  const showVersion = LAB === "app" && !!version;
  const closeLog = useCallback(() => setLog(false), []);
  const byId = useMemo(() => Object.fromEntries(franchises.map((f) => [f.id, f])), [franchises]);
  // The weekly editions the app carries, newest first; a pull past the bottom
  // can bring a newer one in from the server without a reload.
  const [eds, setEds] = useState(initial);
  const newest = eds[0];
  const [view, setView] = useState(() => {
    // A lab's own start: `?week=48` opens on that issue, to check a fuller week.
    const week = LAB !== "app" && typeof location !== "undefined" ? Number(new URLSearchParams(location.search).get("week")) : 0;
    const at = (week && initial.find((e) => e.week === week)) || newest;
    return { year: at.year, week: at.week };
  });
  const ed = eds.find((e) => e.year === view.year && e.week === view.week) ?? newest;
  const issueNo = ed.week;
  // What the fetch screen is doing: checking the server, or opening a past issue.
  const [fetchTarget, setFetchTarget] = useState<{ kind: "latest" } | { kind: "issue"; week: number } | null>(null);
  const fetching = fetchTarget !== null;
  const pending = useRef<Edition | null>(null);
  const [calendar, setCalendar] = useState(false);
  const latest = newest.week;
  const weeks = useMemo(() => new Map(eds.filter((e) => e.year === newest.year).map((e) => [e.week, e])), [eds, newest.year]);

  // The issue in the algorithm's parts (lib/updatr/mix.ts; by default three
  // tenths what the reader follows, seven new games news from their
  // sources, none Random's), the new content picked by their taste from this
  // week's pool and earlier weeks. Both frozen for the visit so a like or a
  // slide never reshuffles the page under the finger (they count from the
  // next visit).
  const visit = `${ed.year}-${ed.week}-${ed.updatedAt}`;
  const taste = useFrozenTaste(visit);
  const parts = useFrozenMix(visit);
  // A daily issue is the day's run whole: s2 already weighed it by the mix and
  // filled what one part lacked from the next (scripts/updatr/s2/rules.mjs, pick).
  const plan = useMemo(() => {
    if (!ed.daily) return storiesFor(ed.items.length, parts);
    const new_ = ed.suggestions.filter((i) => i.franchise === BEYOND && !isReel(i));
    return { own: ed.items.length, sources: new_.filter((i) => !i.random).length, random: new_.filter((i) => i.random).length };
  }, [ed, parts]);
  const pickFor = useMemo(() => {
    // A daily issue is the day's own news: no earlier week fills it (lib/updatr/editions.ts).
    const older = ed.daily ? [] : eds.filter((e) => e.year * 100 + e.week < ed.year * 100 + ed.week).slice(0, 6);
    // The new content is video games news: what the research brought from
    // beyond the list (the radar), this week's and earlier weeks' still to
    // come. An earlier week's entry on a followed game is not part of it.
    // The channels' trailers are not stories: they have the Trailers pages.
    const beyond = (list: Item[], random: boolean) => list.filter((i) => i.franchise === BEYOND && !isReel(i) && !!i.random === random);
    const pools = (random: boolean) => [
      { items: beyond(ed.suggestions, random), age: 0 },
      ...older.map((e, i) => ({ items: beyond(e.suggestions, random), week: e.week, age: i + 1 })),
    ];
    return (want: typeof plan, t: FrozenTaste | null) => {
      const random = pickSuggestions(ed.items, pools(true), t, want.random);
      // What Random cannot fill yet (its stories come with the research's runs), the sources do.
      const sources = pickSuggestions(ed.items, pools(false), t, want.sources + want.random - random.length);
      return { sources, random };
    };
  }, [eds, ed]);
  const suggested = useMemo(() => {
    const got = pickFor(plan, taste);
    return [...got.sources, ...got.random];
  }, [pickFor, plan, taste]);
  /** What a mix would give this issue, story by story: the algorithm's readout. */
  const storiesAt = (m: Parts) => {
    const want = storiesFor(ed.items.length, m);
    const got = pickFor(want, taste);
    return { watched: want.own, sources: got.sources.length, random: got.random.length };
  };
  // The cover's entry is in the issue whatever the mix picked: any watched entry can be the cover (scripts/updatr/cover.mjs).
  const items = useMemo(() => {
    const lead = ed.cover && !ed.items.some((i) => i.id === ed.cover!.item) && !suggested.some((i) => i.id === ed.cover!.item) ? ed.suggestions.find((i) => i.id === ed.cover!.item) : undefined;
    return [...ed.items, ...(lead ? [{ ...lead, suggested: { reason: null } }] : []), ...suggested];
  }, [ed, suggested]);
  // Of what the reader follows, what the mix leaves out of the stories this
  // time: the least important first, never the cover's.
  const benched = useMemo(() => {
    if (plan.own >= ed.items.length) return new Set<string>();
    const lead = ed.cover?.item;
    const keep = [...ed.items]
      .sort((a, b) => +(b.id === lead) - +(a.id === lead) || (b.importance ?? 1) - (a.importance ?? 1) || (b.date ?? "").localeCompare(a.date ?? ""))
      .slice(0, plan.own);
    const kept = new Set(keep.map((i) => i.id));
    return new Set(ed.items.filter((i) => !kept.has(i.id)).map((i) => i.id));
  }, [ed, plan]);
  const everything = useMemo(() => catalog(eds), [eds]);
  // The posters at the top: the newest word on each game's next season or
  // update (an earlier edition's when the newest has none). Their pictures are
  // kept out of the rest of the issue.
  // Only a poster with a date, or an estimate of one, shows: one that could
  // not find one is left out, not shown as TBA (Marcos, 8 Dec: "posters that
  // cannot fetch a date don't show them as tba. Only the ones where you have
  // set dates.").
  const posters = useMemo(
    () => orderNext((eds.find((e) => e.next.length)?.next ?? []).filter((n) => n.state !== "tba" && !!(n.at || n.window)), newest.date),
    [eds, newest.date],
  );
  // The look (lib/updatr/lab.ts): the app's own, or a lab's. The workshop's
  // labs (eva01, eva05) can try made-up dates on the posters (their colophon).
  const look = firstLook;
  // The light look kept its strips; the others read top to bottom.
  const vertical = look !== "paper";
  const [demo, setDemo] = useState<NextUp[] | null>(null);
  // The workshop can also show the cards running on to a second page, which a
  // week's few don't: its bench key (the colophon). Off at the start, since
  // only the posters with a date show and the doubled list would repeat them.
  const [more, setMore] = useState(false);
  // The entries the reader follows join the cards, by their dates (lib/updatr/watchCards.ts).
  const followed = useWatching();
  const findEntry = useCallback((id: string) => everything.find((i) => i.id === id) ?? cardOf(id), [everything]);
  // What the edition run looked up for them (scripts/updatr/s2/dates.mjs, dateWatched): the newest edition that has it.
  const looked = useMemo(() => eds.find((e) => e.watching?.length)?.watching ?? [], [eds]);
  // Every watch has a card (Marcos, 16 Dec: "Watching posters should always show all the watches"): the dated ones
  // soonest first among the games' seasons, then the TBA ones, then what is out, the latest first.
  const cards = useMemo(() => {
    const watch = watchCards(followed.ids, findEntry, looked, newest.date);
    const out = (n: NextUp) => !!n.item && !!n.at && n.at.slice(0, 10) < newest.date;
    return [...orderNext([...posters, ...watch.filter((n) => !out(n))], newest.date), ...watch.filter(out).sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))];
  }, [posters, followed.ids, findEntry, looked, newest.date]);
  // The Watching list: every followed entry, with its ETA (lib/updatr/watchCards.ts).
  const watchRowsNow = useMemo(() => watchRows(followed.ids, findEntry, looked, newest.date), [followed.ids, findEntry, looked, newest.date]);
  const shownPosters = useMemo(() => (more ? moreNext(demo ?? cards) : (demo ?? cards)), [more, demo, cards]);
  // Each poster as a page (lib/updatr/posterItem.ts): a tap opens it as a story opens; a followed entry's card opens the entry.
  const posterItems = useMemo(
    () =>
      new Map(
        shownPosters.map((n) => [posterId(n), (n.item ? findEntry(n.item) : undefined) ?? posterItem(n, byId[n.franchise], [...ed.items, ...ed.suggestions])]),
      ),
    [shownPosters, byId, ed, findEntry],
  );
  // The page arrives wearing the look (the layout). Coming back from an older
  // layout it goes on before the paint, and it comes off for them on the way out.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = look;
    return () => {
      delete root.dataset.theme;
    };
  }, [look]);
  const leads = LEADS[look];
  const pageTone = (id: string) => TONES[look][id.replace(/-\d+$/, "")] ?? "base";
  const toneOf = (p: Spec) => {
    const tone = p.tone ?? pageTone(p.id);
    return tone === "base" ? "" : `tone-${tone}`;
  };
  /** The class that paints a page's ground: under a picture the scrim, else its tone's. */
  const groundOf = (p: Spec) => (p.className?.split(" ").includes("bg-scrim") ? "bg-scrim" : toneOf(p) || "tone-base");
  const issue = useMemo(
    () =>
      buildIssue(items, franchises, posters.map((p) => p.image).filter(Boolean) as string[], ed.suggestions.filter(isReel), ed.cover?.item, {
        share: 1 - parts.watched / 100,
        benched,
        full: ed.run === "full",
        magz: ed.suggestions.filter(isMagz),
        shoots: ed.suggestions.filter(isShoot),
        feature: look !== "hyperion",
      }),
    [items, franchises, posters, ed, parts, benched, look],
  );
  const opener = useOpener();
  // Page by page: the document snaps to each page while the magazine is up.
  useSnapPages();
  // The reader is shared between their devices (lib/updatr/sync.ts).
  useSyncLifecycle();
  const { opened } = opener;
  const [where, setWhere] = useState({ section: "Cover", tab: "issue", folio: "01" });
  const [filter, setFilter] = useState<Kind | "all">("all");
  const [focus, setFocus] = useState<Item | null>(null);

  // An entry opened from Watching may come from an earlier week.
  const openItem = opened
    ? (items.find((i) => i.id === opened.id) ?? everything.find((i) => i.id === opened.id) ?? posterItems.get(opened.id) ?? cardOf(opened.id) ?? null)
    : null;
  // Opened is seen (suggested again only after the rest), and the telemetry's
  // visit (lib/updatr/telemetry.ts): the opening is logged at once, the share
  // of the story taken in when it closes.
  useEffect(() => {
    if (!openItem) return;
    markSeen(openItem.id);
    beginVisit(openItem);
    return () => endVisit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openItem?.id]);
  const cap = (i: Item) => ({ kicker: `${byId[i.franchise]?.code ?? ""} — ${kindLabel[i.kind]} — ${dot(i.date)}`, title: i.title });
  const fly = (item: Item, key: string, variant: "a" | "b" = "a") => ({
    flightKey: key,
    away: opener.isAway(key),
    onOpen: (from: OpenFrom) => opener.open(item.id, { key, ...from }, variant),
    // A long hold locks the picture up, with its verdict keys.
    like: item.mock ? undefined : item,
  });

  // Where am I: the last section whose top has passed 45% of the screen (read on
  // every scroll frame, so a jump from a tab or a fling lands on the right label).
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const view = viewRect();
      const line = view.y + view.h * 0.45;
      const els = document.querySelectorAll<HTMLElement>("[data-section]");
      let hit: HTMLElement | null = els[0] ?? null;
      for (const el of els) if (el.getBoundingClientRect().top <= line) hit = el;
      if (!hit) return;
      const next = { section: hit.dataset.section ?? "", tab: hit.dataset.tab ?? "issue", folio: hit.dataset.folio ?? "01" };
      setWhere((w) => (w.section === next.section && w.tab === next.tab && w.folio === next.folio ? w : next));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    const scroller = scrollTarget();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Histok's rubber band at the top and bottom of the page.
  // Both edges of the issue do something: the top pulls down the calendar of
  // past editions, the bottom pulls the next issue. (No squish there.)
  const { scale: bounce, origin: bounceOrigin } = useEdgeSquish({ top: false, bottom: false });
  const free = !fetching && !opened && !calendar;
  const pull = useBottomPull({ enabled: free, onCommit: () => setFetchTarget({ kind: "latest" }) });
  // Set at once on the commit, ahead of the render, so the pull springing back doesn't bring the cover back.
  const calendarOn = useRef(false);
  const topPull = useEdgePull({
    edge: "top",
    enabled: free,
    // Lighter than the bottom's (Marcos, 8 Dec: "Still too much friction"):
    // most of the finger at first, still short of a plain scroll.
    give: TOP_GIVE,
    onCommit: () => {
      calendarOn.current = true;
      dropFrom.set(topPull.lift.get());
      fadeFrom.set(coverOut.get());
      setCalendar(true);
    },
  });
  // Where the page was when the pull let go: it goes on down from there.
  const dropFrom = useMotionValue(0);
  // How far the cover had faded then: the sheet goes on from there.
  const fadeFrom = useMotionValue(0);
  // The cover's picture fades out with the pull down and the calendar's
  // sheet dropping, as one motion, and back in as the sheet leaves, up or by
  // a swipe (coverOut, hyperion's CoverFade; Marcos, 8 Dec: "Let's remove the
  // glitch effect on the cover, just be careful not to instant remove the
  // cover, fade it out, going up, down or coming back"). The pull fades it a
  // little (PULL_FADE by the commit), so letting go short brings it back.
  const calShown = useMotionValue(0);
  useEffect(
    () =>
      topPull.raw.on("change", (r) => {
        if (calendarOn.current) return;
        coverOut.stop();
        coverOut.set(Math.min(1, Math.max(0, r) / PULL_COMMIT) * PULL_FADE);
      }),
    [topPull.raw],
  );
  useEffect(
    () =>
      calShown.on("change", (e) => {
        if (!calendarOn.current) return;
        coverOut.stop();
        // Coming in from where the pull left it; going back, all the way to whole.
        coverOut.set(fadeFrom.get() * (1 - e) + e);
        // Landed: the way back ends at rest, the page in place and the cover whole.
        if (e > 0.999) {
          dropFrom.set(0);
          fadeFrom.set(0);
        }
      }),
    [calShown],
  );
  useEffect(() => {
    calendarOn.current = calendar;
    if (calendar) return;
    // The sheet is up and away; whatever fade is left goes with it.
    calShown.set(0);
    if (coverOut.get() > 0) void animate(coverOut, 0, { duration: 0.25, ease: [0.4, 0, 0.2, 1] });
  }, [calendar, calShown]);
  // Nothing goes back up (Marcos, 8 Dec: "it should all come down (slower
  // than a standard scroll down, but down, don't hold anything up)"): past the
  // commit the pull doesn't spring back, the whole page, cover, title and
  // mark, goes on down from where the finger left it as the calendar drops,
  // COVER_DROP of the screen while the sheet travels all of it, and comes back
  // up with the sheet as it leaves.
  const pageY = useTransform(() => {
    const e = calShown.get();
    const lift = topPull.lift.get() - pull.lift.get();
    if (!calendarOn.current) return lift;
    const vh = typeof window === "undefined" ? 800 : window.innerHeight;
    return dropFrom.get() * (1 - e) + e * COVER_DROP * vh;
  });
  useEffect(() => {
    if (!fetching && !calendar) return;
    return lockScroll();
  }, [fetching, calendar]);
  // While the page is off its rest (a pull at either edge, the calendar), the
  // frame mustn't snap: it would scroll the page back toward the cover by
  // part of what it moved, the title's shrink and the mark's peek, which read
  // the scroll, would jump with it, and the snap back on the way home was the
  // cover overshooting its place (Marcos, 8 Dec: "when we go back the cover
  // jerks and overshoots itself and then goes into place"). Back on at rest.
  useEffect(() => {
    const set = (v: number) => {
      const f = frameRef.current;
      if (f) f.style.scrollSnapType = Math.abs(v) > 0.25 || calendarOn.current ? "none" : "";
    };
    set(pageY.get());
    return pageY.on("change", set);
  }, [pageY, calendar]);
  const worlds = new Set(items.filter((i) => !i.mock).map((i) => i.franchise)).size;
  const archive = filter === "all" ? issue.all : issue.all.filter((i) => i.kind === filter);
  const counts = useMemo(() => {
    const c: Partial<Record<Kind, number>> = {};
    for (const i of items) c[i.kind] = (c[i.kind] ?? 0) + 1;
    return c;
  }, [items]);

  // The issue as pages, in reading order. Each is one screen; the folio is its
  // place in the issue (the contents and the home square read it from here).
  const specs: Spec[] = [];
  // What every look ends on: Watching, the archive and the colophon.
  const tail: Spec[] = [];
  // What a look with pages of its own is handed (components/updatr/looks/kit.tsx).
  const ctx: Ctx = {
    issue,
    items,
    franchises,
    byId,
    posters: shownPosters,
    posterItem: (n) => posterItems.get(posterId(n)) ?? posterItem(n, byId[n.franchise], ed.items),
    // The cover's clip, while the entry it is of leads the issue.
    clip: ed.cover?.clip && issue.cover?.id === ed.cover.item ? ed.cover : undefined,
    issueNo,
    own: ed.items.length - benched.size,
    suggested: suggested.length,
    worlds,
    open: (item, key, opts) =>
      key ? opener.openFromKey(item.id, key, opts?.variant ?? "a") : opener.open(item.id, undefined, opts?.variant ?? "a"),
    fly: (item, key, opts) => ({
      flightKey: key,
      away: opener.isAway(key),
      onOpen: (from: OpenFrom) => opener.open(item.id, { key, ...from }, opts?.variant ?? "a"),
      like: item.mock ? undefined : item,
    }),
    away: (key) => opener.isAway(key),
    cap,
    toc: () => contents.map((c) => ({ ...c, folio: folioOf[c.anchor] })),
    go: springScrollTo,
    // A saved entry may be from an earlier day or week, or from no edition kept any more (lib/updatr/saved.ts).
    lookup: (id) => items.find((i) => i.id === id) ?? everything.find((i) => i.id === id) ?? cardOf(id),
    kept: eds.map((e) => ({ year: e.year, week: e.week, date: e.date, days: e.days ?? [e.date] })),
    latest,
    pickIssue: (week) => setFetchTarget({ kind: "issue", week }),
  };
  const own = ed.items.length;
  const fullBleed = { position: "absolute", inset: 0, height: "100%" } as const;
  // A page whose picture runs to its edges sits on the scrim until the picture is in.
  const onPicture = (kind: LeadKind) => (kind === "scrim" || kind === "panel" || kind === "bar" ? "bg-scrim" : "");

  // 01 Next up: the wordmark, then each followed game's next season or
  // update. The issue's date is the edition picker's to say, not the cover's.
  specs.push({
    id: "top",
    name: "Next up",
    tab: "issue",
    render: (folio) => (
      <div className={`flex h-full flex-col pt-[calc(28px+var(--sat))] ${vertical ? "pb-[92px]" : ""}`}>
        <div className="px-5">
          <div className="mono flex items-center justify-between text-ink-soft">
            <span className="flex items-center gap-2">
              <span className="block h-[8px] w-[8px] bg-accent" />
              Issue {issueNo}
            </span>
            <span>{vertical && posters.length ? `Next up — ${pad(posters.length)} games` : `${pad(items.length)} entries`}</span>
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={springs.settling}
            className="u-mast mt-5 text-[22vw] font-bold leading-[0.8] tracking-[-0.07em] min-[520px]:text-[112px]"
          >
            Updatr
          </motion.h1>
        </div>
        {posters.length ? (
          vertical ? (
            <div className="mt-7 flex min-h-0 flex-1 flex-col">
              <NoirNextUp posters={shownPosters} byId={byId} />
            </div>
          ) : (
            <>
              <div className="mt-7 px-5 pb-3">
                <Folio n={folio} label="Next up" right={`${pad(posters.length)} games`} />
              </div>
              <SnapStrip
                label="Next up"
                fraction={0.6}
                gap={10}
                cards={shownPosters.map((n) => (
                  <Poster key={n.franchise} n={n} franchise={byId[n.franchise]} />
                ))}
              />
            </>
          )
        ) : null}
        {vertical ? null : (
          <div className="mt-auto">
            <Marquee items={issue.coming.map((i) => `${byId[i.franchise]?.code} ${i.title} — ${countdown(i.when!)}`)} />
          </div>
        )}
      </div>
    ),
  });

  // 02 Cover: the cover story's picture and its title, as the look sets them.
  if (issue.cover) {
    const c = issue.cover;
    specs.push({
      id: "cover",
      name: "Cover",
      tab: "issue",
      className: onPicture(leads.cover),
      render: (folio) => (
        <Lead
          kind={leads.cover}
          folio={folio}
          label="Cover"
          item={c}
          code={byId[c.franchise]?.code}
          kicker={`Cover — ${byId[c.franchise]?.name ?? ""}`}
          titleClass="text-[36px] font-bold uppercase leading-[0.9] tracking-[-0.04em]"
          onRead={() => opener.openFromKey(c.id, `m-cover-${c.id}`)}
          image={<HoldImage src={c.image} alt={c.title} caption={cap(c)} fallbackTitle={c.title} ratio="auto" style={fullBleed} {...fly(c, `m-cover-${c.id}`)} />}
        />
      ),
    });
  }

  // 02 Contents.
  specs.push({
    id: "contents",
    name: "Contents",
    tab: "issue",
    render: (folio) => (
      <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
        <Folio n={folio} label="Contents" right={`Nº${issueNo}`} />
        <Reveal>
          <div className="mt-5 flex items-baseline justify-between border-b-[1.5px] border-ink pb-2">
            <h2 className="u-h text-[40px] font-normal uppercase leading-none tracking-[-0.05em]">Contents</h2>
            <span className="mono text-ink-soft">{pad(contents.length)}</span>
          </div>
        </Reveal>
        <ol className="flex min-h-0 flex-1 flex-col">
          {contents.map((c, i) => (
            <Reveal key={c.anchor} delay={i * 0.04} y={14} className="flex max-h-[52px] min-h-0 flex-1 flex-col">
              <motion.a
                href={`#${c.anchor}`}
                whileTap={{ scale: 0.98, x: 4 }}
                transition={springs.snappy}
                onClick={(e) => {
                  e.preventDefault();
                  haptic.select();
                  springScrollTo(c.anchor);
                }}
                className="grid min-h-0 flex-1 grid-cols-[44px_84px_1fr] items-center gap-2 border-b border-rule-soft"
              >
                <span className="mono text-accent">P.{folioOf[c.anchor]}</span>
                <span className="mono text-ink-soft">{c.label}</span>
                <span className="truncate text-[15px] leading-snug">{c.title}</span>
              </motion.a>
            </Reveal>
          ))}
        </ol>
      </div>
    ),
  });

  // 03 Note: a page of type, and the week in four figures.
  specs.push({
    id: "note",
    name: "Note",
    tab: "issue",
    render: (folio) => (
      <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
        <Folio n={folio} label="Note" right={`Nº${issueNo}`} />
        <div className="my-auto">
          <Reveal>
            <p className="u-statement text-[40px] leading-[1.02] tracking-[-0.04em]">
              {spell(items.length)} things moved across {spell(worlds).toLowerCase()} worlds this week.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-5 text-[19px] leading-[1.25] tracking-[-0.02em] text-ink-soft">
              {issue.next ? `The next date to watch is ${dot(issue.next.when)}, in ${daysFrom(issue.next.when!)} days.` : "Nothing scheduled yet."}{" "}
              <Arrow dir="downRight" weight={1.75} />
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <dl className="grid grid-cols-4 border-t border-ink pt-3">
            {[
              ["Entries", pad(own)],
              ["Suggested", pad(suggested.length)],
              ["Worlds", pad(worlds)],
              ["Next", issue.next ? `T–${pad(Math.max(0, daysFrom(issue.next.when!)))}` : "—"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="mono text-ink-soft">{k}</dt>
                <dd className="u-fig mt-1 text-[26px] font-medium leading-none tracking-[-0.04em]">{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    ),
  });

  // Feature: the picture, the whole page; then the words.
  if (issue.feature) {
    const f = issue.feature;
    specs.push({
      id: "feature",
      name: "Feature",
      tab: "issue",
      className: onPicture(leads.feature),
      render: (folio) => (
        <Lead
          kind={leads.feature}
          folio={folio}
          label="Feature"
          item={f}
          code={byId[f.franchise]?.code}
          kicker={`${kindLabel[f.kind]} — ${dot(f.date)}`}
          titleClass="text-[40px] font-medium leading-[0.96] tracking-[-0.045em]"
          offset="right"
          onRead={() => opener.openFromKey(f.id, `m-feature-${f.id}`)}
          image={<HoldImage src={f.image} alt={f.title} caption={cap(f)} fallbackTitle={f.title} ratio="auto" style={fullBleed} {...fly(f, `m-feature-${f.id}`)} />}
        />
      ),
    });
    specs.push({
      id: "feature-text",
      name: "Feature",
      tab: "issue",
      render: (folio) => (
        <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
          <Folio n={folio} label="Feature" right={f.source} />
          <Reveal>
            <blockquote className="mt-6 border-l-[3px] border-accent pl-4 text-[26px] font-medium leading-[1.12] tracking-[-0.03em]">{f.dek}</blockquote>
          </Reveal>
          <div className="mt-7 grid min-h-0 flex-1 grid-cols-[64px_1fr] gap-4">
            <Reveal y={12}>
              <div className="mono space-y-2 text-ink-soft">
                <p>{byId[f.franchise]?.code}</p>
                <p>{kindLabel[f.kind]}</p>
                <p>{dot(f.date)}</p>
              </div>
            </Reveal>
            <div className="min-h-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black_78%,transparent)]">
              {f.body.map((p, i) => (
                <Reveal key={i} y={12} delay={i * 0.04}>
                  <p
                    className={`mb-4 text-[16px] leading-[1.55] text-ink/85 ${
                      i === 0 ? "first-letter:float-left first-letter:mr-2 first-letter:text-[54px] first-letter:font-bold first-letter:leading-[0.8]" : ""
                    }`}
                  >
                    {p}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
          <button type="button" onClick={() => opener.openFromKey(f.id, `m-feature-${f.id}`)} className="mono mt-3 self-start text-ink">
            Continue <Arrow dir="downRight" />
          </button>
        </div>
      ),
    });
  }

  // Dossier: the franchise in type, dark; then its entries, big, on a strip.
  if (issue.dossier) {
    const d = issue.dossier;
    specs.push({
      id: "dossier",
      name: "Dossier",
      tab: "issue",
      render: (folio) => (
        <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
          <Folio n={folio} label="Dossier" right={`${pad(d.items.length)} on file`} />
          <Reveal className="my-auto">
            <h2 className="u-title text-[13vw] font-bold uppercase leading-[0.86] tracking-[-0.055em] min-[520px]:text-[68px]">{d.franchise.name}</h2>
            <p className="mt-5 text-[19px] leading-[1.25] tracking-[-0.02em] text-ink-soft">In collabs this week: {spell(d.items.length).toLowerCase()} entries, on the next page.</p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="grid grid-cols-[88px_1fr] gap-x-4 gap-y-1 border-t border-rule-soft pt-3">
              <span className="text-[13px] text-ink-soft">Studio</span>
              <span className="text-[13px]">{d.franchise.studio}</span>
              <span className="text-[13px] text-ink-soft">Watching</span>
              <span className="line-clamp-2 text-[13px]">{d.franchise.watching}</span>
              <span className="text-[13px] text-ink-soft">On file</span>
              <span className="text-[13px]">{pad(d.items.length)} entries</span>
            </div>
          </Reveal>
        </div>
      ),
    });
    specs.push({
      id: "dossier-strip",
      name: "Dossier",
      tab: "issue",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[84px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label={`Dossier — ${d.franchise.code}`} right={`${pad(d.items.length)}`} />
          </div>
          {vertical ? (
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <NoirPapers ctx={ctx} items={d.items} label={`${d.franchise.name} dossier`} keyOf={(item) => `m-dossier-${item.id}`} variant="b" />
            </div>
          ) : (
            <div className="my-auto">
              <SnapStrip
                label={`${d.franchise.name} dossier`}
                              fraction={0.8}
                cards={d.items.map((item, i) => (
                  <article key={item.id}>
                    <div className="relative">
                      <HoldImage src={item.image} alt={item.title} caption={cap(item)} fallbackTitle={item.title} ratio="4 / 5" {...fly(item, `m-dossier-${item.id}`, "b")} />
                      <span className="pointer-events-none absolute -bottom-6 right-2 u-num text-[88px] font-bold leading-none tracking-[-0.06em] text-on-scrim mix-blend-difference">
                        {pad(i + 1)}
                      </span>
                    </div>
                    <p className="mono mt-8 text-ink-soft">
                      {kindLabel[item.kind]} — {item.when && item.status !== "out" ? countdown(item.when) : dot(item.date)}
                    </p>
                    <h3 className="mt-2 line-clamp-2 text-[22px] font-medium leading-[1.08] tracking-[-0.025em]">{item.title}</h3>
                  </article>
                ))}
              />
            </div>
          )}
        </div>
      ),
    });
  }

  // Wardrobe: two of it, staggered, one big and one small (this look's page holds two).
  const pair = issue.wardrobe.slice(0, 2);
  if (pair.length) {
    const two = pair.length > 1;
    specs.push({
      id: "pair",
      name: "Wardrobe",
      tab: "issue",
      render: (folio) => (
        <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
          <Folio n={folio} label="Wardrobe" right={pair.map((p) => byId[p.franchise]?.code).join(" & ")} />
          <Reveal>
            <h2 className="u-h mt-4 text-[30px] font-normal leading-none tracking-[-0.04em]">— Wardrobe</h2>
          </Reveal>
          <div className={`my-auto grid items-start gap-4 ${two ? "grid-cols-[1.45fr_1fr]" : "grid-cols-1"}`}>
            {pair.map((item, i) => (
              <Rise key={item.id} className={i === 1 ? "pt-24" : ""} from={i === 1 ? 0.78 : 0.86}>
                <HoldImage
                  src={item.image}
                  alt={item.title}
                  caption={cap(item)}
                  fallbackTitle={item.title}
                  ratio={!two ? "5 / 4" : i === 0 ? "3 / 4" : "4 / 5"}
                  {...fly(item, `m-pair-${item.id}`)}
                />
                <p className="mono mt-3 text-ink-soft">
                  {byId[item.franchise]?.code} — {kindLabel[item.kind]}
                </p>
                <button type="button" onClick={() => opener.openFromKey(item.id, `m-pair-${item.id}`)} className="mt-1 block text-left">
                  <span className="line-clamp-3 text-[16px] font-medium leading-[1.15] tracking-[-0.02em]">{item.title}</span>
                  <span className="mt-1 line-clamp-3 text-[13px] leading-[1.4] text-ink-soft">{item.dek}</span>
                </button>
              </Rise>
            ))}
          </div>
        </div>
      ),
    });
  }

  // Latest: one picture, big; then four squares; then a wide one over the index.
  const g = issue.grid;
  if (g.length) {
    const lead = g[0];
    specs.push({
      id: "latest",
      name: "Latest",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label="Latest" right={`01 / ${pad(g.length)}`} />
            <Reveal>
              <h2 className="u-h mt-4 text-[40px] font-normal uppercase leading-none tracking-[-0.05em]">Latest</h2>
            </Reveal>
          </div>
          <div className="relative mt-5 min-h-0 flex-1">
            <HoldImage src={lead.image} alt={lead.title} caption={cap(lead)} fallbackTitle={lead.title} ratio="auto" style={fullBleed} {...fly(lead, `m-grid-${lead.id}`)} />
          </div>
          <Reveal className="px-5 pt-4">
            <p className="mono text-ink-soft">
              {byId[lead.franchise]?.code} — {kindLabel[lead.kind]} — {dot(lead.date)}
            </p>
            <button type="button" onClick={() => opener.openFromKey(lead.id, `m-grid-${lead.id}`)} className="mt-1 block text-left">
              <span className="u-sub line-clamp-2 text-[24px] font-medium leading-[1.05] tracking-[-0.03em]">{lead.title}</span>
            </button>
          </Reveal>
        </div>
      ),
    });
  }
  const squares = g.slice(1, 5);
  if (squares.length) {
    specs.push({
      id: "latest-squares",
      name: "Latest",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5 pb-5">
            <Folio n={folio} label="Latest" right={`${pad(2)}–${pad(1 + squares.length)}`} />
          </div>
          <div className="my-auto">
            <div className="grid grid-cols-2 border-y border-rule">
              {squares.map((item, i) => (
                <Grow key={item.id} from={0.92} y={14} lag={i % 2} className={`border-rule ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b" : ""}`}>
                  <HoldImage
                    src={item.image}
                    alt={item.title}
                    caption={cap(item)}
                    fallbackTitle={item.title}
                    index={pad(i + 2)}
                    onHoldChange={(h) => setFocus(h ? item : null)}
                    {...fly(item, `m-grid-${item.id}`)}
                  />
                </Grow>
              ))}
            </div>
            <div className="relative h-[52px] overflow-hidden border-b border-rule px-5">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={focus?.id ?? "none"}
                  initial={{ y: 22, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -22, opacity: 0 }}
                  transition={springs.snappy}
                  className="absolute inset-x-5 top-0 flex h-[52px] items-center justify-between gap-4"
                >
                  {focus ? (
                    <>
                      <span className="truncate text-[14px] font-medium uppercase tracking-[0.02em]">{focus.title}</span>
                      <span className="mono shrink-0 text-accent">{byId[focus.franchise]?.code}</span>
                    </>
                  ) : (
                    <span className="mono text-ink-soft">Hold to look closer · tap to open</span>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      ),
    });
  }
  if (g.length > 2) {
    const wide = g[5];
    specs.push({
      id: "latest-index",
      name: "Latest",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label="Latest — index" right={pad(g.length)} />
          </div>
          {wide ? (
            <div className="relative mt-5 h-[30%] shrink-0">
              <HoldImage src={wide.image} alt={wide.title} caption={cap(wide)} fallbackTitle={wide.title} ratio="auto" index={pad(6)} style={fullBleed} {...fly(wide, `m-grid-${wide.id}`)} />
            </div>
          ) : null}
          <ol className="mt-4 min-h-0 flex-1 overflow-hidden px-5">
            {g.map((item, i) => (
              <Reveal key={item.id} delay={i * 0.03} y={10}>
                <li>
                  <button type="button" onClick={() => opener.openFromKey(item.id, `m-grid-${item.id}`)} className="grid w-full grid-cols-[28px_1fr] gap-2 py-[5px] text-left">
                    <span className="mono pt-[3px] text-ink-faint">{pad(i + 1)}</span>
                    <span className="line-clamp-2 text-[14px] leading-snug">
                      <span className="font-medium">{item.title}.</span> <span className="text-ink-soft">{item.dek}</span>
                    </span>
                  </button>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      ),
    });
  }

  // Trailers: the stories with a video, each shown by the video's still. Two
  // wide ones share a page; a Short stands tall on its own. A tap opens the
  // article with the video starting in the picture's place.
  const trailerPages: Item[][] = [];
  for (const item of issue.trailers) {
    const last = trailerPages[trailerPages.length - 1];
    if (item.video?.kind !== "short" && last?.length === 1 && last[0].video?.kind !== "short") last.push(item);
    else trailerPages.push([item]);
  }
  const trailerKey = (item: Item) => `m-trailer-${item.id}`;
  const watch = (item: Item) => ({
    ...fly(item, trailerKey(item)),
    onOpen: (from: OpenFrom) => opener.open(item.id, { key: trailerKey(item), ...from }, "a"),
  });
  /** On a still: this one plays. It leaves with the picture. */
  const playMark = (item: Item) => (
    <span
      aria-hidden
      className="tone-accent pointer-events-none absolute bottom-0 left-0 grid h-10 w-10 place-items-center transition-opacity duration-150"
      style={{ opacity: opener.isAway(trailerKey(item)) ? 0 : 1 }}
    >
      <PlayGlyph size={14} />
    </span>
  );
  const trailerLine = (item: Item) => (
    <>
      {byId[item.franchise]?.code} — {item.video?.kind === "short" ? "Short" : "Video"}
      {item.video?.by ? <span className="text-ink-faint"> · {item.video.by}</span> : null}
    </>
  );
  trailerPages.forEach((chunk, pi) => {
    const first = chunk[0];
    const tall = first.video?.kind === "short";
    specs.push({
      id: pi === 0 ? "trailers" : `trailers-${pi + 1}`,
      name: "Trailers",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label="Trailers" right={`${pad(pi + 1)} / ${pad(trailerPages.length)}`} />
          </div>
          {tall ? (
            // A Short: the still at its own height, its words in the margin.
            <div className="my-auto px-5">
              <div className="grid grid-cols-[62%_minmax(0,1fr)] gap-4">
                <Rise className="relative" from={0.9}>
                  <HoldImage src={stillOf(first)} alt={first.title} caption={cap(first)} fallbackTitle={first.title} ratio="9 / 16" {...watch(first)} />
                  {playMark(first)}
                </Rise>
                <div className="mono flex flex-col justify-between text-ink-soft">
                  <Reveal>
                    <span className="block text-accent">Short</span>
                    <span className="mt-1 block">{byId[first.franchise]?.code}</span>
                    <span className="block">{dot(first.date)}</span>
                  </Reveal>
                  <Reveal delay={0.04}>
                    <span className="block text-ink-faint">YouTube</span>
                    <span className="mt-1 block break-words text-ink">{first.video?.by}</span>
                  </Reveal>
                </div>
              </div>
              <Reveal delay={0.08}>
                <button type="button" onClick={() => opener.openFromKey(first.id, trailerKey(first), "a")} className="mt-4 block text-left">
                  <span className="line-clamp-2 text-[21px] font-medium leading-[1.08] tracking-[-0.03em]">{first.title}</span>
                </button>
              </Reveal>
            </div>
          ) : chunk.length === 1 ? (
            // One wide video: its title, the still across the page, then what it is.
            <div className="my-auto">
              <Reveal className="px-5">
                <button type="button" onClick={() => opener.openFromKey(first.id, trailerKey(first), "a")} className="block text-left">
                  <span className="u-title line-clamp-4 text-[34px] font-medium leading-[1.02] tracking-[-0.035em]">{first.title}</span>
                </button>
              </Reveal>
              <Rise className="relative mt-5" from={0.92}>
                <HoldImage src={stillOf(first)} alt={first.title} caption={cap(first)} fallbackTitle={first.title} ratio="16 / 9" {...watch(first)} />
                {playMark(first)}
              </Rise>
              <Reveal className="px-5" delay={0.04}>
                <p className="mono mt-3 truncate text-ink-soft">{trailerLine(first)}</p>
                <p className="mt-2 line-clamp-3 text-[15px] leading-[1.4] text-ink/80">{first.dek}</p>
              </Reveal>
            </div>
          ) : (
            // Two wide videos, one to each side.
            <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5">
              {chunk.map((item, i) => (
                <div key={item.id} className={`flex min-h-0 flex-1 flex-col ${i === 0 ? "pr-12" : "pl-12"}`}>
                  <Rise className="relative min-h-0 flex-1" from={0.9}>
                    <HoldImage src={stillOf(item)} alt={item.title} caption={cap(item)} fallbackTitle={item.title} ratio="auto" style={fullBleed} {...watch(item)} />
                    {playMark(item)}
                  </Rise>
                  <button type="button" onClick={() => opener.openFromKey(item.id, trailerKey(item), "a")} className={`mt-2 block text-left ${i === 0 ? "pl-5" : "pr-5"}`}>
                    <span className="mono block truncate text-ink-soft">{trailerLine(item)}</span>
                    <span className="mt-1 line-clamp-2 text-[17px] font-medium leading-[1.12] tracking-[-0.02em]">{item.title}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    });
  });

  // For you: what the reader's taste picked, big: on a dark strip in the
  // app's look, five papers a page in a lab's.
  const youPages: Item[][] = [];
  if (!vertical && issue.forYou.length) youPages.push(issue.forYou);
  else for (let i = 0; i < issue.forYou.length; i += 5) youPages.push(issue.forYou.slice(i, i + 5));
  youPages.forEach((chunk, pi) => {
    specs.push({
      id: pi === 0 ? "for-you" : `for-you-${pi + 1}`,
      name: "For you",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[84px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label="For you" right={youPages.length > 1 ? `${pad(pi * 5 + 1)}–${pad(pi * 5 + chunk.length)} / ${pad(issue.forYou.length)}` : `${pad(issue.forYou.length)} picks`} />
            {pi === 0 ? (
              <Reveal>
                <h2 className="u-h mt-4 text-[40px] font-normal uppercase leading-none tracking-[-0.05em]">For you</h2>
                <p className="mt-2 text-[14px] leading-[1.35] text-ink-soft">Picked from what you like and follow. Hold a picture to say more or less.</p>
              </Reveal>
            ) : null}
          </div>
          {vertical ? (
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <NoirPapers
                ctx={ctx}
                items={chunk}
                from={pi * 5}
                label="For you"
                keyOf={(item) => `m-you-${item.id}`}
                noteOf={(item) => (item.suggested ? `Suggested${item.suggested.reason ? ` · ${item.suggested.reason}` : ""}` : `Also this week · ${byId[item.franchise]?.code ?? ""}`)}
              />
            </div>
          ) : (
            <div className="my-auto">
              <SnapStrip
                label="For you"
                              fraction={0.72}
                cards={issue.forYou.map((item) => (
                  <article key={item.id}>
                    <HoldImage src={item.image} alt={item.title} caption={cap(item)} fallbackTitle={item.title} ratio="4 / 5" {...fly(item, `m-you-${item.id}`)} />
                    <p className="mono mt-3 truncate text-accent">
                      {item.suggested ? `Suggested${item.suggested.reason ? ` · ${item.suggested.reason}` : ""}` : `Also this week · ${byId[item.franchise]?.code ?? ""}`}
                    </p>
                    <button type="button" onClick={() => opener.openFromKey(item.id, `m-you-${item.id}`)} className="mt-1 block text-left">
                      <span className="line-clamp-2 text-[19px] font-medium leading-[1.1] tracking-[-0.025em]">{item.title}</span>
                    </button>
                  </article>
                ))}
              />
            </div>
          )}
        </div>
      ),
    });
  });

  // Duo: two big landscape pictures, one to each side.
  if (issue.duo.length === 2) {
    specs.push({
      id: "duo",
      name: "Two to see",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label="Two to see" right={issue.duo.map((d) => byId[d.franchise]?.code).join(" · ")} />
          </div>
          <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5">
            {issue.duo.map((item, i) => (
              <div key={item.id} className={`flex min-h-0 flex-1 flex-col ${i === 0 ? "pr-12" : "pl-12"}`}>
                <Rise className="relative min-h-0 flex-1" from={0.9}>
                  <HoldImage src={item.image} alt={item.title} caption={cap(item)} fallbackTitle={item.title} ratio="auto" index={pad(i + 1)} style={fullBleed} {...fly(item, `m-duo-${item.id}`)} />
                </Rise>
                <button type="button" onClick={() => opener.openFromKey(item.id, `m-duo-${item.id}`)} className={`mt-2 block text-left ${i === 0 ? "pl-5" : "pr-5"}`}>
                  <span className="mono block text-ink-soft">
                    {byId[item.franchise]?.code} — {kindLabel[item.kind]}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[17px] font-medium leading-[1.12] tracking-[-0.02em]">{item.title}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  // Mosaic: one tall picture and two squares, then their titles.
  if (issue.mosaic.length === 3) {
    const m = issue.mosaic;
    specs.push({
      id: "mosaic",
      name: "Mosaic",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
          <Folio n={folio} label="Mosaic" right={pad(m.length)} />
          <div className="mt-5 grid h-[56%] shrink-0 grid-cols-[1.25fr_1fr] grid-rows-2 gap-[6px]">
            {m.map((item, i) => (
              <Grow key={item.id} from={0.92} y={14} lag={i} className={`relative ${i === 0 ? "row-span-2" : ""}`}>
                <HoldImage src={item.image} alt={item.title} caption={cap(item)} fallbackTitle={item.title} ratio="auto" index={pad(i + 1)} style={fullBleed} {...fly(item, `m-mosaic-${item.id}`)} />
              </Grow>
            ))}
          </div>
          <ol className="mt-4 min-h-0 flex-1 overflow-hidden">
            {m.map((item, i) => (
              <Reveal key={item.id} delay={i * 0.04} y={10}>
                <li>
                  <button type="button" onClick={() => opener.openFromKey(item.id, `m-mosaic-${item.id}`)} className="grid w-full grid-cols-[28px_1fr] gap-2 py-[6px] text-left">
                    <span className="mono pt-[3px] text-ink-faint">{pad(i + 1)}</span>
                    <span className="line-clamp-2 text-[14px] leading-snug">
                      <span className="font-medium">{item.title}.</span> <span className="text-ink-soft">{item.dek}</span>
                    </span>
                  </button>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      ),
    });
  }

  // Briefs: what has no picture, four at most, text only.
  const briefPages: Item[][] = [];
  for (let i = 0; i < issue.briefs.length; i += 4) briefPages.push(issue.briefs.slice(i, i + 4));
  briefPages.forEach((chunk, pi) => {
    specs.push({
      id: pi === 0 ? "briefs" : `briefs-${pi + 1}`,
      name: "Briefs",
      tab: "latest",
      render: (folio) => (
        <div className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
          <Folio n={folio} label="Briefs" right={`${pi + 1} / ${briefPages.length}`} />
          <div className="mt-4 flex items-baseline justify-between border-b-[1.5px] border-ink pb-2">
            <h2 className="u-h text-[40px] font-normal uppercase leading-none tracking-[-0.05em]">Briefs</h2>
            <span className="mono text-ink-soft">{pad(issue.briefs.length)}</span>
          </div>
          <div className={`mt-5 grid min-h-0 flex-1 grid-rows-2 gap-x-5 gap-y-4 ${chunk.length > 2 ? "grid-cols-2" : "u-briefs-wide grid-cols-1"}`}>
            {chunk.map((item, i) => (
              <Grow
                key={item.id}
                lag={i % 2}
                y={12}
                className={`min-h-0 overflow-hidden ${chunk.length <= 2 ? (i === 0 && chunk.length === 2 ? "border-b border-rule-soft pb-4" : "") : i % 2 === 0 ? "border-r border-rule-soft pr-5" : ""}`}
              >
                {/* Tap opens it; a long press pops the like fan where the finger is. */}
                <PressLike item={item} onOpen={() => opener.open(item.id)} className="block w-full text-left">
                  {(verdict) => (
                    <>
                      <span className="mono block text-ink-soft">
                        {byId[item.franchise]?.code} · {dot(item.date)}
                        {item.suggested ? <span className="text-accent"> · Suggested</span> : null}
                        {verdict === "like" ? <span className="text-accent"> · More</span> : verdict === "dislike" ? <span className="text-ink-faint"> · Less</span> : null}
                      </span>
                      <span className="u-brief-title mt-1 line-clamp-3 text-[16px] font-medium leading-[1.12] tracking-[-0.02em]">{item.title}</span>
                      <span className="u-brief-body mt-1 line-clamp-5 text-[13px] leading-[1.42] text-ink/75">{item.body[0]}</span>
                      {item.mock ? <span className="mono mt-1 block text-ink-faint">Sample</span> : null}
                    </>
                  )}
                </PressLike>
              </Grow>
            ))}
          </div>
        </div>
      ),
    });
  });

  // Dates: the next one in giant numerals; then what is coming, on a strip.
  if (issue.next) {
    const next = issue.next;
    specs.push({
      id: "countdown",
      name: "Countdown",
      tab: "dates",
      render: (folio) => <Countdown item={next} folio={folio} franchise={byId[next.franchise]} onOpen={() => opener.open(next.id, undefined, "b")} />,
    });
  }
  if (issue.coming.length) {
    specs.push({
      id: "calendar",
      name: "Calendar",
      tab: "dates",
      render: (folio) => (
        <div className="flex h-full flex-col pb-[92px] pt-[calc(28px+var(--sat))]">
          <div className="px-5">
            <Folio n={folio} label="Coming up" right={vertical && issue.coming.length > 6 ? `06 / ${pad(issue.coming.length)} dates` : `${pad(issue.coming.length)} dates`} />
            <Reveal>
              <h2 className="u-h mt-4 text-[40px] font-normal uppercase leading-none tracking-[-0.05em]">Coming up</h2>
            </Reveal>
          </div>
          {vertical ? (
            <NoirDates ctx={ctx} items={issue.coming} />
          ) : (
            <div className="my-auto">
              <SnapStrip
                label="Coming up"
                fraction={0.7}
                gap={12}
                cards={issue.coming.map((item, i) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={springs.popping}
                    onClick={() => {
                      haptic.select();
                      opener.open(item.id, undefined, "b");
                    }}
                    className={`flex aspect-[3/4] w-full flex-col justify-between p-4 text-left ${i % 3 === 1 ? "border border-ink bg-paper text-ink" : pageTone("calendar") === "inverse" ? "tone-base" : "tone-inverse"}`}
                  >
                    <span className="mono flex justify-between opacity-70">
                      <span>{byId[item.franchise]?.code}</span>
                      <span className="text-accent">{countdown(item.when!)}</span>
                    </span>
                    <span className="u-card text-[26px] font-bold uppercase leading-[0.92] tracking-[-0.035em]">{item.title}</span>
                    <span className="grid grid-cols-[44px_1fr] gap-y-[2px] text-[12px] leading-tight opacity-80">
                      <span className="opacity-60">Date</span>
                      <span>{dot(item.when)}</span>
                      <span className="opacity-60">Type</span>
                      <span>{kindLabel[item.kind]}</span>
                    </span>
                  </motion.button>
                ))}
              />
            </div>
          )}
        </div>
      ),
    });
  }

  // Watching: every followed entry with its ETA, in as many pages as it takes
  // (components/updatr/Watching.tsx, watchDecks), each a frame tall. The archive runs as long as it needs.
  const watchList = watchDecks(watchRowsNow);
  watchList.forEach((rows, pi) => {
    tail.push({
      id: pi === 0 ? "watching" : `watching-${pi + 1}`,
      name: "Watching",
      tab: "watch",
      render: (folio) => (
        <Watching
          rows={rows}
          total={watchRowsNow.length}
          next={watchRowsNow.find((r) => r.eta)}
          index={pi}
          pages={watchList.length}
          byId={byId}
          page={folio}
          onOpen={(item) => opener.open(item.id, undefined, "b")}
        />
      ),
    });
  });
  // The algorithm's slider, after Watching however many screens it runs to.
  tail.push({
    id: "algorithm",
    name: "Algorithm",
    tab: "watch",
    tall: true,
    render: (folio) => (
      <div className="flex min-h-[var(--page-h,100svh)] flex-col px-5 pb-[calc(110px+var(--sab))] pt-[calc(28px+var(--sat))]">
        <Folio n={folio} label="Algorithm" right="100 pts" />
        {/* One line at any width: the look's title size, less on a narrow phone, so the dash never stands alone. */}
        <h2 className="u-h mt-4 whitespace-nowrap text-[30px] font-normal leading-none tracking-[-0.04em]" style={{ fontSize: "min(64px, calc((100vw - 40px) / 5.4))" }}>
          — Algorithm
        </h2>
        <p className="mono mt-3 text-ink-soft">The issue, in points of a hundred</p>
        <AlgorithmPanel stories={storiesAt} used={ed.daily ? { watched: plan.own, sources: plan.sources, random: plan.random } : null} />
      </div>
    ),
  });
  tail.push({
    id: "archive",
    name: "All entries",
    tab: "archive",
    tall: true,
    render: (folio) => (
      <div className="pb-[92px] pt-[calc(28px+var(--sat))]">
        <div className="px-5">
          <Folio n={folio} label="Archive" right={`${pad(archive.length)} entries`} />
          <h2 className="u-h mt-4 text-[30px] font-normal leading-none tracking-[-0.04em]">— Archive</h2>
        </div>
        <nav className={`mt-6 flex gap-x-5 px-5 ${vertical ? "flex-wrap gap-y-2" : "no-scrollbar overflow-x-auto"}`} aria-label="Filter">
          {(["all", ...kindOrder] as (Kind | "all")[]).map((k) => {
            const n = k === "all" ? items.length : counts[k] ?? 0;
            const active = filter === k;
            return (
              <button
                key={k}
                type="button"
                onClick={(e) => {
                  haptic.select();
                  setFilter(k);
                  if (!vertical) e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                }}
                className="relative shrink-0 pb-2"
              >
                <span className={`mono ${active ? "text-ink" : "text-ink-faint"}`}>
                  {k === "all" ? "All" : kindLabel[k]} <sup className="text-[8px]">{pad(n)}</sup>
                </span>
                {active ? <motion.span layoutId="m-filter" transition={springs.snappy} className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-ink" /> : null}
              </button>
            );
          })}
        </nav>
        <ol className="mt-3 border-t border-rule">
          <AnimatePresence initial={false} mode="popLayout">
            {archive.map((item, i) => (
              <motion.li
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={springs.settling}
                className="border-b border-rule-soft"
              >
                <Grow from={0.95} y={12}>
                  <Row
                    index={pad(i + 1)}
                    item={item}
                    franchise={byId[item.franchise]}
                    flightKey={`m-row-${item.id}`}
                    away={opener.isAway(`m-row-${item.id}`)}
                    onOpen={(from) => opener.open(item.id, from)}
                    onOpenText={() => opener.openFromKey(item.id, `m-row-${item.id}`)}
                  />
                </Grow>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </div>
    ),
  });

  // Colophon: what the issue follows, and the issue number.
  tail.push({
    id: "colophon",
    name: "Colophon",
    tab: "archive",
    tall: true,
    render: (folio) => (
      <footer className="flex min-h-[var(--page-h,100svh)] flex-col px-5 pb-[calc(110px+var(--sab))] pt-[calc(28px+var(--sat))]">
        <Folio n={folio} label="Colophon" right={`Nº${issueNo}`} />
        <div className="mt-6 border-t border-ink pt-3">
          <div className="flex items-baseline justify-between">
            <span className="u-part text-[14px] font-medium">Following</span>
            <span className="mono text-ink-soft">{pad(franchises.length)}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
            {franchises.map((fr) => (
              <div key={fr.id} className="u-entry-dek text-[13px] leading-tight">
                <span className="mono mr-2 text-ink-soft">{fr.code}</span>
                {fr.name}
              </div>
            ))}
          </div>
        </div>
        <SyncBlock />
        <p className="u-num u-issue mt-auto pt-12 text-[19vw] font-bold leading-[0.8] tracking-[-0.07em] text-ink/10 min-[520px]:text-[98px]">Nº{issueNo}</p>
        <div className="mt-8">
          <VariantSwitch current="m" />
        </div>
        {BENCH ? (
          // The workshop's bench: made-up dates, to see each state of a poster's date; and the posters twice over, to see their second page.
          <>
            <button type="button" onClick={() => setDemo((d) => (d ? null : demoNext(posters, Date.now())))} className="mono mt-4 self-start text-ink-soft">
              Bench · Demo dates {demo ? "on" : "off"}
            </button>
            <button type="button" onClick={() => setMore((m) => !m)} className="mono mt-3 self-start text-ink-soft">
              Bench · More posters {more ? "on" : "off"}
            </button>
            <button type="button" onClick={() => window.dispatchEvent(new Event(NEW_VERSION))} className="mono mt-3 self-start text-ink-soft">
              Bench · New edition
            </button>
            <TelemetryReadout lookup={(id) => everything.find((i) => i.id === id)} />
            <FrameErrorsReadout />
            <SnapMendsReadout />
          </>
        ) : null}
        <p className="mono mt-6 text-ink-faint">
          {showVersion ? (
            <>
              <button
                type="button"
                onClick={() => {
                  haptic.select();
                  setLog(true);
                }}
                className="mono -my-3 py-3 text-ink-soft underline decoration-ink-faint underline-offset-4"
                aria-label={`Updatr ${version}, list of changes`}
              >
                v{version}
              </button>{" "}
              ·{" "}
            </>
          ) : null}
          Prototype · snapshot {dot(SNAPSHOT)} · images belong to their publishers
        </p>
      </footer>
    ),
  });

  // A look with pages of its own brings them; every look ends on the same three.
  const custom = look === "hyperion" ? (PAINT === "folio" ? (CUT === "quiet" ? quietPages(ctx) : folioPages(ctx)) : hyperionPages(ctx)) : look === "spine" ? spinePages(ctx) : null;
  // What a channel's video is counted among: in hyperion, the pages it is on (the playlists, the Shorts, the wardrobe for a reveal, Film & TV).
  const playlistOf = (item: Item) => (look === "hyperion" ? ([issue.shorts, issue.wardrobe, issue.reels, issue.screen, issue.featured, issue.shoots].find((l) => l.some((i) => i.id === item.id)) ?? issue.reels) : issue.trailers);
  const pages = [...(custom ?? specs), ...tail];
  const folioOf: Record<string, string> = Object.fromEntries(pages.map((s, i) => [s.id, pad(i + 1)]));
  const classicContents = [
    issue.feature && { label: "Feature", title: issue.feature.title, anchor: "feature" },
    issue.dossier && { label: "Dossier", title: `${issue.dossier.franchise.name}, in collabs`, anchor: "dossier" },
    issue.wardrobe.length && { label: "Wardrobe", title: issue.wardrobe.slice(0, 2).map((p) => byId[p.franchise]?.name).join(" & "), anchor: "pair" },
    issue.grid.length && { label: "Latest", title: `${spell(issue.grid.length)} things that moved`, anchor: "latest" },
    issue.trailers.length && { label: "Trailers", title: `${spell(issue.trailers.length)} to watch`, anchor: "trailers" },
    issue.forYou.length && { label: "For you", title: `${spell(issue.forYou.length)} picks from your taste`, anchor: "for-you" },
    (issue.duo.length || issue.mosaic.length) && {
      label: "Gallery",
      title: `${spell(issue.duo.length + issue.mosaic.length)} more pictures`,
      anchor: issue.duo.length ? "duo" : "mosaic",
    },
    issue.briefs.length && { label: "Briefs", title: `${spell(issue.briefs.length)} without a picture`, anchor: "briefs" },
    (issue.next || issue.coming.length) && {
      label: "Dates",
      title: issue.next ? `Next: ${issue.next.title}` : `${spell(issue.coming.length)} dates ahead`,
      anchor: issue.next ? "countdown" : "calendar",
    },
    { label: "Watching", title: "The dates you follow", anchor: "watching" },
    { label: "Archive", title: `All ${items.length} entries`, anchor: "archive" },
  ].filter(Boolean) as { label: string; title: string; anchor: string }[];
  const contents = custom
    ? [
        ...custom.filter((p) => p.entry).map((p) => ({ ...p.entry!, anchor: p.id })),
        { label: "Watching", title: "The dates you follow", anchor: "watching" },
        { label: "Archive", title: `All ${items.length} entries`, anchor: "archive" },
      ]
    : classicContents;

  return (
    <LayoutGroup>
      <FrameScope>
        {/* vvt: the issue in a frame on black (components/updatr/Frame.tsx); what sits over it takes the frame's box. */}
        <Frame>
          <PullReadout raw={pull.raw} lift={pull.lift} armed={pull.armed} issueNo={issueNo} />
          <EditionsReadout raw={topPull.raw} lift={topPull.lift} armed={topPull.armed} issueNo={issueNo} commitAt={140} />
          <motion.main
            key={`${ed.year}-${ed.week}`}
            className="mx-auto w-full max-w-[520px] overflow-x-clip bg-ground"
            style={{ scale: bounce, transformOrigin: bounceOrigin, y: pageY }}
          >
            {/* The issue's pieces come in with it (looks/kit.tsx, pieces): this mounts anew with each issue. */}
            <PieceStage>
              {pages.map((s, i) => {
                // A neighbour on another ground bleeds into this page (components/updatr/Pages.tsx).
                const ground = groundOf(s);
                const before = i > 0 ? groundOf(pages[i - 1]) : ground;
                const after = i < pages.length - 1 ? groundOf(pages[i + 1]) : ground;
                return (
                  <Page
                    key={s.id}
                    id={s.id}
                    name={s.name}
                    tab={s.tab}
                    folio={folioOf[s.id]}
                    tall={s.tall}
                    screens={s.screens}
                    className={`${toneOf(s)} ${s.className ?? ""}`}
                    before={before === ground ? undefined : before}
                    after={after === ground ? undefined : after}
                  >
                    {s.render(folioOf[s.id])}
                  </Page>
                );
              })}
            </PieceStage>
          </motion.main>
        </Frame>

        <BottomBar
          tabs={TABS}
          // A page of the issue lights Top, under which it names itself.
          active={TABS.some((t) => t.id === where.tab) ? where.tab : "issue"}
          section={where.section}
          folio={where.folio}
          hidden={!!opened || fetching || calendar}
          onGo={(t) => springScrollTo(t.anchor)}
          // The app's look keeps its index in the bar: the square slides out and pops up into it.
          index={look === "hyperion" ? (o) => <HyIndex ctx={ctx} {...o} /> : undefined}
          onJump={springScrollTo}
          // ...and the abacus, a square a section, rises from the square as the issue scrolls.
          sections={look === "hyperion" ? ctx.toc() : undefined}
          onScrub={scrubTo}
          // The reading ends with the edition: its ring is full on the last page, before Watching and the archive.
          readTo={tail[0]?.id}
        />

        {calendar ? (
          <Editions
            issueNo={issueNo}
            issueDate={weeks.get(issueNo)?.date ?? null}
            latest={latest}
            has={(n) => weeks.has(n)}
            count={(n) => weeks.get(n)?.items.length ?? null}
            onPick={(n) => setFetchTarget({ kind: "issue", week: n })}
            onClose={() => {
              // Back at rest from here on, whatever happens to the sheet.
              dropFrom.set(0);
              fadeFrom.set(0);
              setCalendar(false);
            }}
            shown={calShown}
          >
            {/* The folio paint: what the reader saved, above the two weeks of editions (Saved.tsx). */}
            {PAINT === "folio" ? <SavedSheet ctx={ctx} /> : undefined}
          </Editions>
        ) : null}

        {fetchTarget !== null ? (
          <ReloadScreen
            issueNo={fetchTarget.kind === "issue" ? fetchTarget.week : newest.week}
            path={fetchTarget.kind === "latest" ? LATEST_URL : `/kit/updatr/issues/${fetchTarget.week}`}
            run={async (signal) => {
              if (fetchTarget.kind === "issue") return { text: `Issue ${fetchTarget.week} ready`, fresh: true };
              // Ask the server for its newest edition; it is new if it is a
              // later week, or this week updated since the page loaded.
              const remote = await fetchLatest(signal);
              pending.current = remote && newer(newest, remote) ? remote : null;
              if (pending.current) return { text: `Issue ${remote!.week} ${remote!.week === newest.week ? "updated" : "ready"}`, fresh: true };
              if (ed !== newest) return { text: `Latest is Nº${newest.week}`, fresh: true };
              return { text: remote ? `Up to date · Nº${newest.week}` : "Offline · showing what's here", fresh: false };
            }}
            onReady={() => {
              if (fetchTarget.kind === "issue") {
                setView({ year: newest.year, week: fetchTarget.week });
              } else {
                const got = pending.current;
                pending.current = null;
                if (got) {
                  setEds((list) => [got, ...list.filter((e) => !(e.year === got.year && e.week === got.week))]);
                  setView({ year: got.year, week: got.week });
                } else if (ed === newest) {
                  return; // nothing new: the page stays where it was
                } else {
                  setView({ year: newest.year, week: newest.week });
                }
              }
              setFilter("all");
              scrollToY(0);
            }}
            onCancel={() => {}}
            onGone={() => setFetchTarget(null)}
          />
        ) : null}

        {openItem && opened ? (
          <Detail
            key={openItem.id}
            item={openItem}
            franchise={byId[openItem.franchise]}
            variant={opened.variant}
            origin={opener.origin}
            onRelease={opener.release}
            onClosed={opener.closed}
            like={(say) => <ItemLike item={openItem} say={say} />}
            onFollowChange={(on) => nudge(openItem, "follow", on)}
            position={
              // A channel's trailer is counted among the trailers (in hyperion, among what is only a video), a magazine's piece or shoot among its section's, a story among the issue's.
              isReel(openItem) || isMagz(openItem) || isShoot(openItem)
                ? `${pad(Math.max(1, playlistOf(openItem).findIndex((i) => i.id === openItem.id) + 1))} / ${pad(playlistOf(openItem).length)}`
                : `${pad(Math.max(1, issue.all.findIndex((i) => i.id === openItem.id) + 1))} / ${pad(issue.all.length)}`
            }
          />
        ) : null}

        {/* The like fan's top choice opens the comment box, over the article or a brief. */}
        <CommentHost />

        {showVersion ? <Changes open={log} onClose={closeLog} version={version} /> : null}
        {/* A newer version live: the screen fades into black and a key reloads (eva01's bench raises it). */}
        <NewVersion version={version ?? ""} edition={newest} />
      </FrameScope>
    </LayoutGroup>
  );
}

/* ---------- countdown: giant numerals, scaled in as the page lands ---------- */

function Countdown({ item, folio, franchise, onOpen }: { item: Item; folio: string; franchise?: Franchise; onOpen: () => void }) {
  const page = usePageProgress();
  const ref = useRef<HTMLDivElement>(null);
  const container = useFrame();
  const { scrollYProgress } = useScroll({ container, target: ref, offset: ["start end", "center center"] });
  const t = useTransform(() => (page ? Math.max(0, Math.min(1, (page.get() - 0.3) / 0.7)) : scrollYProgress.get()));
  const scale = useTransform(t, [0, 1], [0.7, 1]);
  const x = useTransform(t, [0, 1], ["12%", "0%"]);
  const days = Math.max(0, daysFrom(item.when!));
  return (
    <div ref={ref} className="flex h-full flex-col px-5 pb-[92px] pt-[calc(28px+var(--sat))]">
      <Folio n={folio} label="Next" right={franchise?.code} />
      <motion.button type="button" onClick={onOpen} whileTap={{ scale: 0.97 }} transition={springs.popping} className="my-auto block w-full border-t border-ink pt-3 text-left">
        <motion.span
          style={{ scale, x, transformOrigin: "left bottom" }}
          className="u-num u-num-xl block text-[46vw] font-bold leading-[0.78] tracking-[-0.08em] text-accent min-[520px]:text-[240px]"
        >
          {pad(days)}
        </motion.span>
        <span className="mt-4 flex items-baseline justify-between gap-4">
          <span className="text-[13px] font-medium uppercase tracking-[0.02em]">Days until</span>
          <span className="mono text-ink-soft">{dot(item.when)}</span>
        </span>
        <span className="u-sub mt-2 line-clamp-3 text-[28px] font-medium leading-[1.02] tracking-[-0.035em]">{item.title}</span>
        <span className="mt-2 line-clamp-3 text-[14px] leading-[1.45] text-ink-soft">{item.dek}</span>
      </motion.button>
    </div>
  );
}

/**
 * The workshop's list of what threw inside motion's frame loop on this device
 * (lib/updatr/frame-guard.ts), newest first: caught, so nothing froze, and
 * kept so the cause can be found. A bench tool: it stays in the lab.
 */
function FrameErrorsReadout() {
  const [list] = useState(frameErrors);
  if (!list.length) return null;
  return (
    <div className="mt-6 border-t border-ink pt-3">
      <div className="flex items-baseline justify-between">
        <span className="u-part text-[14px] font-medium">Frame errors</span>
        <span className="mono text-ink-soft">Bench</span>
      </div>
      <ol className="mt-2">
        {list.map((e, i) => (
          <li key={i} className="border-t border-rule py-2 text-[13px] leading-tight">
            <span className="block">{e.message}</span>
            <span className="mono block text-ink-soft">
              {new Date(e.at).toLocaleString()} · {e.where}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The workshop's list of what the snap's guard did on this device
 * (components/updatr/Pages.tsx): each time a page came to rest off its stop
 * and was carried to it, from where to where, and whether the snap had been
 * left off. Read again every two seconds. A bench tool: it stays in the lab.
 */
function SnapMendsReadout() {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 2000);
    return () => window.clearInterval(t);
  }, []);
  if (!snapMends.length) return null;
  return (
    <div className="mt-6 border-t border-ink pt-3">
      <div className="flex items-baseline justify-between">
        <span className="u-part text-[14px] font-medium">Snap mends</span>
        <span className="mono text-ink-soft">Bench</span>
      </div>
      <ol className="mt-2">
        {snapMends.map((m, i) => (
          <li key={i} className="border-t border-rule py-2 text-[13px] leading-tight">
            <span className="block">
              {m.from} → {m.to} px ({m.to - m.from > 0 ? "+" : ""}
              {m.to - m.from}){m.stale ? " · the snap was left off" : ""}
            </span>
            <span className="mono block text-ink-soft">{new Date(m.at).toLocaleString()}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
