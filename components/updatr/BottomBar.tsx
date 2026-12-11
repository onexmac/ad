"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useScroll, useTransform } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { freshVelocity, lerp } from "@/lib/updatr/flight";
import { harmonics } from "@/lib/harmonics";
import { vvvCorner } from "@/components/vvv/Vvv";
import { scrollTarget, scrollTop, viewHeight } from "@/lib/updatr/scroller";
import { ARROW_WEIGHT, TURN_ARCS, TURN_HEADS } from "@/lib/updatr/arrows";
import { FRAME_R, useFrame } from "./Frame";
import { Abacus, type AbacusDrive, type Section } from "./Abacus";
import { Mark } from "./Mark";
import { armed, cancelHold, commitUpdate, startHold } from "./Updating";
import { callFresh, useFresh } from "@/lib/updatr/fresh";
import { PAINT } from "@/lib/updatr/lab";

export type Tab = { id: string; label: string; anchor: string };

/** Collapsed: a square in the thumb's corner. */
const SQUARE = 60;
/** Expanded: the home bar's height. */
const BAR_H = 62;
/** Distance from the screen edges. */
const INSET = 12;
/** The page column the bar lines up with. */
const COLUMN = 520;
/** Ground-coloured gutter between the folded square's frame and its ink. */
const GUTTER = 3;
/** The ink square's share of the frame at the very top of the issue. */
const MIN_FILL = 0.16;
/**
 * In the vvt frame (components/updatr/Frame.tsx) the square sits INSET from
 * the frame's lower right corner, so that corner is the frame's curve drawn
 * inward (harmonics): 28 − 12 = 16. Its other corners stay square; the bar,
 * once open, takes the same curve at its lower left. The ink inside follows
 * the square's corner across the gutter and the hairline (16 − 3 − 1 = 12).
 */
const CORNER = harmonics(FRAME_R, INSET, 0);
/**
 * The folio paint's key is a circle (Marcos, 10 Dec: "if you change the icon
 * to a circle, it should be a circle menu"): the page's number on it, as the
 * rail's dot has it, and the reading as an arc of the vermilion round its rim
 * instead of the ink square. It opens as the square does (the panel's 2xpop
 * above it, the X spinning in on it); the red update key is a disc. A circle
 * as round as its size asks nothing of the frame's corner (harmonics: 30 ≥ 16).
 */
const ROUND = PAINT === "folio";
/** Histok's chrome spring. */
const HOME_SPRING = { type: "spring" as const, stiffness: 280, damping: 30, mass: 1 };
/** Scrolling this far with the bar open folds it back. */
const SCROLL_FOLD_PX = 48;
/** The tabs take taps only once they are this far in (no blind double-tap). */
const READY_AT = 0.9;
/** ...and not before this long after opening (a double tap is not a choice). */
const READY_MS = 320;
/** After choosing a section: time for the paper block to land before folding. */
const PICK_FOLD_MS = 240;
/*
 * 2xpop (Eva lingo, once slide and pop; Marcos, 7 Dec: "grow from the box,
 * grow in two steps slide and pop", as the green button grows into its sheet in Adelante's control
 * usuarios, components/pads/movil/nuevo-usuario-sheet.tsx): where the bar
 * carries an index, the square first slides out into the bar, its width, and
 * then, the same element, pops up into the index, its height, a touch past
 * and back. It folds the other way round: down into the bar, then back into
 * the square.
 */
/** The pop starts this long after the slide. */
const POP_AFTER = 0.18;
/** The pop: a touch past its height and back. */
const POP = { type: "spring" as const, stiffness: 340, damping: 26, mass: 1 };
/** Folding down: near critical, no pass beyond. */
const UNPOP = { type: "spring" as const, stiffness: 300, damping: 34, mass: 1 };
/** The slide back into the square waits this long for the fold down. */
const UNSLIDE_AFTER = 0.12;
/** A pull this long folds the index down into the bar; the bar's own pull follows. */
const POP_PULL = 220;
/** Its words flap in once the pop is this far up; its rows take taps from here on. */
const SHOWN_AT = 0.5;
/** Choosing a page in the index: time for its tab to land before folding. */
const PICK_INDEX_MS = 320;
/**
 * The close key: at the bar's right end, where the square was, it grows in
 * with the pop (as the bar lands, where there is no index) and pushes the
 * tabs over (Marcos, 7 Dec: "where archive is there should soon grow an x
 * button to close it down"). It is as wide as the bar's keys are tall.
 */
const KEY = BAR_H - 10;
/**
 * Its X, drawn as the app icon draws its arrow (Marcos, 7 Dec: "The x ought
 * to be bigger like the arrow of the icon"): the house arrows' stroke and
 * square caps (lib/updatr/arrows.ts), its inked box the share of the key the
 * arrow takes of the icon's square (scripts/updatr/icon.mjs, SIZE). On their
 * 16 grid: two bars corner to corner, and the size that inks that share.
 */
const X_CUT = "M4 4L12 12M12 4L4 12";
const X_SHARE = 0.48;
const X_SIZE = (16 * KEY * X_SHARE) / (8 + ARROW_WEIGHT * Math.SQRT2);
/**
 * ...and it spins as it grows, with the rest of the menu ("spin grow while the
 * rest of the ui is happening"): it comes in a plus, small, and turns into the
 * X as the pop lands, a touch past and back with it; folding, the other way.
 */
const X_SPIN = -135;
/** The lines between the keys: short, centred, never the bar's height ("not end to end"). */
const SEP_H = 24;
/*
 * With an index (Updatr), the open menu is two boxes (Marcos, 8 Dec: "While
 * open the footer items aren't useful (they are the same as above). So let's
 * make the ui two boxes one the upper part, two the closed box that holds the
 * x, they have a slight overlap. And when it's expanded let's apply a 20%
 * opacity black cover for the content behind"): the index, a panel that 2xpops
 * out of the square (it slides out beside it, the square's height, then pops
 * up off the bottom into its place above it), and the square itself, which
 * stays where it is and as it is, dark, its reading ink going back into the
 * corner as the X spins in. The panel runs this far down behind the square's
 * top.
 */
const OVERLAP = 8;
/** The cover over the issue behind the open menu. */
const COVER = 0.2;
/** A finger sliding up off the closed square this far brings the abacus up (and goes on driving it). */
const LIFT_PX = 8;
/*
 * A newer Updatr out (lib/updatr/fresh.ts; Marcos, 8 Dec: "when there's a new
 * version the box menu should be red and have the updatr arrow; long pressing
 * it should start to darken the screen ... slide to cancel mid press should
 * work"): the closed square is the app's red square with its arrow. A hold on
 * it, once it is clearly a hold, runs the update screen (components/updatr/
 * Updating.tsx) under the finger; a slide this far cancels it, and so does
 * letting go before the bar has grown; let go after, it loads. Open, the key
 * by the X is the same red with the turning arrows: a tap brings the call
 * back (components/updatr/NewVersion.tsx), its black quicker.
 */
const HOLD_AFTER_MS = 200;
const HOLD_SLIDE_PX = 14;
/** Between the X's square and the update key beside it. */
const KEY_GAP = 6;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** An element's top in the scroller's content (the frame, or the page without one), from layout alone: transforms on the way (a bounce, a pull) don't count. */
function layoutTop(el: HTMLElement, root: HTMLElement | null) {
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root && (!root || root.contains(n))) {
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  // The chain left the scroller without meeting it (it isn't positioned): its own offset is in every step, take it back.
  if (n !== root && root) y -= root.offsetTop + root.clientTop;
  return y;
}

/**
 * Home: a square in the bottom-right corner whose ink grows from the corner as
 * you read, from a small block at the cover to a full square at the colophon,
 * with the page you are on in its top-left. Tap it and the ink keeps growing:
 * the square opens into the home bar (Top, Watch and Archive, the active one
 * naming where you are, and a key that closes it where the square was). Choosing a section, tapping elsewhere (that tap only
 * dismisses), scrolling, Escape, or a pull down or right on the bar folds it
 * back into the square. One spring value (open, 0..1) drives the whole morph,
 * so a finger can hold it anywhere in between. It steps aside while an article
 * is open.
 *
 * With an index (Updatr) there is no bar: the index opens as a panel above the
 * square, over a cover on the issue, and the square holds the X (OVERLAP,
 * above). Closed, a finger sliding up off the square brings the abacus up and
 * goes on through it in the same slide (components/updatr/Abacus.tsx).
 */
export function BottomBar({
  tabs,
  active,
  section,
  folio,
  hidden = false,
  onGo,
  index,
  onJump,
  sections,
  onScrub,
  readTo,
}: {
  tabs: Tab[];
  active: string;
  section: string;
  /** Page number of the section in view, as in the contents. */
  folio: string;
  /** An article is open: the square steps out of the way. */
  hidden?: boolean;
  onGo: (tab: Tab) => void;
  /**
   * The index the bar pops up into (slide and pop, above), above its tabs: what
   * it renders, told the folio in view, the page chosen in it and whether its
   * words are shown. A tap on anything in it with a `data-anchor` goes there.
   */
  index?: (o: { folio: string; picked: string | null; shown: boolean }) => ReactNode;
  /** Go to a page chosen in the index. */
  onJump?: (anchor: string) => void;
  /** The contents' sections, for the abacus that rises from the square while the issue scrolls (components/updatr/Abacus.tsx). */
  sections?: Section[];
  /** Take the issue to a section at once as a finger slides on the abacus (null: the finger is off). */
  onScrub?: (anchor: string | null) => void;
  /** The page the reading ends before (the first after the edition's own): full once the page above it fills the screen. */
  readTo?: string;
}) {
  const frame = useFrame();
  const { scrollY, scrollYProgress } = useScroll({ container: frame });
  // The reading runs to the edition's last page, never through Watching or the archive after it (Marcos, 11 Dec:
  // "The competition ring on the menu circle cannot include archived or watched. It ends with the last page of the
  // current edition"). Where that page fills the screen is measured once, again when the pages or the frame change
  // size or a new issue brings new pages, never on a scroll step; in layout terms, so a bounce or a pull that moves
  // the pages at that moment doesn't move the end.
  const endAt = useMotionValue(0);
  const readEnd = useRef<{ el: HTMLElement | null; find: (() => void) | null; looking: boolean }>({ el: null, find: null, looking: false });
  useEffect(() => {
    if (!readTo) return;
    const end = readEnd.current;
    const measure = () => endAt.set(end.el?.isConnected ? Math.max(1, layoutTop(end.el, frame?.current ?? null) - viewHeight()) : 0);
    const ro = new ResizeObserver(measure);
    end.find = () => {
      end.looking = false;
      if (end.el?.isConnected) return;
      if (end.el?.parentElement) ro.unobserve(end.el.parentElement);
      end.el = document.getElementById(readTo);
      if (end.el?.parentElement) ro.observe(end.el.parentElement);
      measure();
    };
    if (frame?.current) ro.observe(frame.current);
    end.find();
    return () => {
      ro.disconnect();
      end.el = null;
      end.find = null;
      endAt.set(0);
    };
  }, [frame, readTo, endAt]);
  const reading = useTransform(() => {
    const y = scrollY.get();
    const whole = scrollYProgress.get();
    const at = endAt.get();
    const end = readEnd.current;
    // A new issue mounts new pages: look for the end again, after this step.
    if (end.find && !end.looking && !end.el?.isConnected) {
      end.looking = true;
      queueMicrotask(end.find);
    }
    return at > 0 && end.el?.isConnected ? clamp01(y / at) : clamp01(whole);
  });
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLButtonElement>(null);
  const abacus = useRef<AbacusDrive | null>(null);
  // A finger on the closed square: where it went down, and whether it is driving the abacus.
  const press = useRef<{ id: number; x: number; y: number; lifting: boolean; el: HTMLElement; timer: number | null; holding: boolean; off: boolean } | null>(null);
  // A newer Updatr out: the square is red with the arrow, and open, the update key stands by the X.
  const { fresh } = useFresh();
  const red = !!fresh && !!index;
  /** Whether a node is the menu's (the square, or the panel above it). */
  // The update key by the X is the menu's too: a press on it is no tap elsewhere.
  const updateKey = useRef<HTMLDivElement>(null);
  const ours = (n: Node | null) =>
    !!n && (!!box.current?.contains(n) || !!panel.current?.contains(n) || !!updateKey.current?.contains(n));
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [isOpen, setIsOpen] = useState(false);
  const openRef = useRef(false);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const open = useMotionValue(0);
  // The pop: 0 at the bar, 1 with the index up; and the index's height, measured.
  const grow = useMotionValue(0);
  const indexH = useMotionValue(0);
  const indexBox = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  // With an index: the menu is (being) open, so the panel and the cover are there.
  const [covered, setCovered] = useState(false);
  const shownRef = useRef(false);
  const [pickedRow, setPickedRow] = useState<string | null>(null);
  const span = useMotionValue(360); // the bar's full width, measured
  const foldTimer = useRef<number | null>(null);
  const jumping = useRef(false);
  const focusTabOnReady = useRef(false);
  const refocus = useRef(false);
  const openedAt = useRef(0);
  const sectionRef = useRef(section);
  const activeRef = useRef(active);
  useEffect(() => {
    sectionRef.current = section;
    activeRef.current = active;
  });

  // The open bar spans the page column (520px at most) less the insets.
  useLayoutEffect(() => {
    const measure = () => {
      const w = document.documentElement.clientWidth;
      span.set(Math.max(SQUARE, Math.min(w, COLUMN) - INSET * 2));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [span]);

  // The index's height, whatever its words come to.
  useLayoutEffect(() => {
    const el = indexBox.current;
    if (!el) return;
    const measure = () => indexH.set(el.offsetHeight);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
    // With an index the panel mounts as the menu opens: measured then.
  }, [indexH, index, covered]);

  // Its words flap in once the pop is well up, and its rows take taps.
  useEffect(
    () =>
      grow.on("change", (v) => {
        const s = openRef.current && v >= SHOWN_AT;
        if (s === shownRef.current) return;
        shownRef.current = s;
        setShown(s);
      }),
    [grow],
  );

  // Spoken progress, written straight to the label (no re-render per scroll step).
  useEffect(() => {
    const label = (v: number) => `Sections. ${section}, ${Math.round(v * 100)}% read`;
    face.current?.setAttribute("aria-label", label(reading.get()));
    return reading.on("change", (v) => face.current?.setAttribute("aria-label", label(v)));
  }, [reading, section]);

  // The tabs come alive only once they are actually there.
  useEffect(
    () =>
      open.on("change", (v) => {
        const r = openRef.current && v >= READY_AT;
        if (r === readyRef.current) return;
        readyRef.current = r;
        setReady(r);
        if (r && focusTabOnReady.current) {
          focusTabOnReady.current = false;
          tabRefs.current[activeRef.current]?.focus();
        }
      }),
    [open],
  );

  // Without an index the frame morphs from the corner square to the full bar; with one the square stays and the panel opens above it.
  const width = useTransform(() => (index ? SQUARE : lerp(SQUARE, span.get(), clamp01(open.get()))));
  const height = useTransform(() => (index ? SQUARE : lerp(SQUARE, BAR_H, clamp01(open.get())) + indexH.get() * Math.max(0, grow.get())));
  // The panel: out beside the square to the bar's width (the slide), then up off the bottom into its place above it, a touch past (the pop).
  const panelW = useTransform(() => lerp(SQUARE, span.get(), clamp01(open.get())));
  const panelLift = useTransform(() => (SQUARE - OVERLAP) * clamp01(grow.get()));
  const panelH = useTransform(() => SQUARE + indexH.get() * Math.max(0, grow.get()) - panelLift.get());
  // Its lower right follows the frame's curve while it is near it, and squares off as it rises (vvvCorner); its lower
  // left is square all the way (Marcos, 8 Dec: "the expanded view still has rounded on the left corner when it 2x
  // slide open ... it should be sharp in there").
  const panelRightCorner = useTransform(() => vvvCorner(FRAME_R, INSET, INSET + panelLift.get(), 0));
  const cover = useTransform(open, [0, 1], [0, COVER], { clamp: true });
  // Round, the key is a solid disc in its own ground (Marcos, 10 Dec: "Remove the stroke on the circle menu. Creamy light gray").
  const groundShare = useTransform(open, [0, 0.4], [ROUND && index ? 100 : 86, index ? 100 : 86], { clamp: true });
  const groundMix = useMotionTemplate`color-mix(in srgb, var(--u-key-ground, var(--ground)) ${groundShare}%, transparent)`;
  useEffect(() => open.on("change", (v) => setCovered(v > 0.001)), [open]);
  // The index's furniture comes in with the pop; its words flap in on their own.
  const indexOpacity = useTransform(grow, [0.3, 0.8], [0, 1], { clamp: true });
  // Folded, a ground gutter keeps the ink apart from whatever is behind (a dark
  // photo, the dossier): the progress always reads as a block inside a frame.
  const gutter = useTransform(open, [0, 0.6], [GUTTER, 0], { clamp: true });
  // The ink grows from the corner with reading, then fills the bar as it opens;
  // it outruns the frame so the tabs only ever appear on ink.
  // With an index the square stays the closed box: its ink goes back into the corner as the X comes in, so the two boxes read apart.
  const fill = useTransform(() => {
    const read = MIN_FILL + (1 - MIN_FILL) * reading.get();
    return lerp(read, index ? 0 : 1, clamp01(open.get() * 1.7));
  });
  const inkW = useTransform(() => (width.get() - 2 * gutter.get()) * fill.get());
  const inkH = useTransform(() => (height.get() - 2 * gutter.get()) * fill.get());
  // Red with the arrow while a newer Updatr is out, the square closed; open, it is the X's dark square again.
  const redMV = useMotionValue(0);
  useEffect(() => {
    const a = animate(redMV, red ? 1 : 0, { duration: 0.45, ease: [0.4, 0, 0.2, 1] });
    return () => a.stop();
  }, [red, redMV]);
  const redShown = useTransform(() => redMV.get() * (1 - clamp01(open.get() * 2.5)));
  const folioOpacity = useTransform(() => clamp01(1 - open.get() / 0.35) * (1 - redMV.get()));
  // Round: the reading as an arc of the rim, from the top, never quite nothing.
  const readArc = useTransform(() => 0.02 + 0.98 * reading.get());
  // The update key by the X comes in with the pop, turning in as the X spins in.
  const keyIn = useTransform(() => 0.6 + 0.4 * clamp01(grow.get()));
  const keyShown = useTransform(() => clamp01(grow.get() * 1.4));
  const keySpin = useTransform(() => (1 - clamp01(grow.get())) * -180);
  const tabsOpacity = useTransform(open, [0.6, 1], [0, 1], { clamp: true });
  const tabsY = useTransform(open, [0, 1], [10, 0], { clamp: true });
  // In the frame: the open bar's lower left takes the frame's curve too, and
  // the ink, wherever it reaches a rounded corner, follows it across the
  // gutter and the hairline (never more than half its own size).
  const leftCorner = useTransform(open, [0.4, 1], [0, index ? 0 : CORNER], { clamp: true });
  const inkCorner = useTransform(() => Math.min(harmonics(CORNER, gutter.get() + 1, 0), inkW.get() / 2, inkH.get() / 2));
  const inkLeft = useTransform(() =>
    Math.min(harmonics(leftCorner.get(), gutter.get() + 1, 0), inkH.get() / 2) * clamp01((fill.get() - 0.9) / 0.1),
  );
  const shadow = useTransform(
    open,
    (v) => `0 18px 40px -18px rgba(11,11,11,${(0.55 * clamp01(v)).toFixed(3)})`,
  );

  const clearFoldTimer = () => {
    if (foldTimer.current !== null) window.clearTimeout(foldTimer.current);
    foldTimer.current = null;
  };
  useEffect(() => clearFoldTimer, []);

  const setOpen = (v: boolean, velocity = 0) => {
    clearFoldTimer();
    if (!v) {
      jumping.current = false;
      setPicked(null);
      setPickedRow(null);
      shownRef.current = false;
      setShown(false);
      // Keyboard focus never stays on a face that is going away: it returns
      // to the square once the square is live again (see below).
      if (ours(document.activeElement)) refocus.current = true;
    } else {
      openedAt.current = performance.now();
    }
    const was = openRef.current;
    openRef.current = v;
    setIsOpen(v);
    if (!index) {
      animate(open, v ? 1 : 0, { ...HOME_SPRING, velocity });
      return;
    }
    if (v) {
      // Slide, then pop; from a hold in between, both straight back up.
      animate(open, 1, { ...HOME_SPRING, velocity: open.get() < 1 ? velocity : 0 });
      animate(grow, 1, { ...POP, velocity: open.get() >= 1 ? velocity : 0, delay: was || open.get() > 0.5 ? 0 : POP_AFTER });
      return;
    }
    // Down into the bar, then back into the square.
    const up = grow.get() > 0.02;
    animate(grow, 0, { ...UNPOP, velocity: up ? velocity : 0 });
    animate(open, 0, { ...HOME_SPRING, velocity: up ? 0 : velocity, delay: up ? UNSLIDE_AFTER : 0 });
  };
  const expand = (fromKeyboard: boolean) => {
    if (openRef.current) return;
    haptic.select();
    focusTabOnReady.current = fromKeyboard;
    setOpen(true);
  };
  const fold = (velocity = 0) => {
    if (!openRef.current) return;
    setOpen(false, velocity);
  };

  useEffect(() => {
    if (isOpen || !refocus.current) return;
    refocus.current = false;
    face.current?.focus({ preventScroll: true });
  }, [isOpen]);

  // An article opening folds the bar and the square steps aside.
  useEffect(() => {
    if (hidden) fold();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden]);

  // While open: a tap elsewhere (which then only dismisses), a scroll, or Escape folds it back.
  useEffect(() => {
    if (!isOpen) return;
    const y0 = scrollTop();
    const onDown = (e: PointerEvent) => {
      if (!box.current || ours(e.target as Node)) return;
      fold();
      // Like an iOS menu: the tap that dismisses does nothing else. A drag or a
      // hold that starts there still scrolls or lifts as usual.
      const s = (ev: MouseEvent) => {
        ev.preventDefault();
        ev.stopPropagation();
        document.removeEventListener("click", s, true);
      };
      document.addEventListener("click", s, true);
      window.setTimeout(() => document.removeEventListener("click", s, true), 600);
    };
    const onScroll = () => {
      if (!jumping.current && Math.abs(scrollTop() - y0) > SCROLL_FOLD_PX) fold();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") fold();
    };
    const scroller = scrollTarget();
    document.addEventListener("pointerdown", onDown, true);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      // A pending swallow is for the tap that folded the bar: it outlives the
      // open state and removes itself on that click or after its timeout.
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Pull the open bar down or to the right: it shrinks back under the finger.
  // Upward swipes stay native, so the page scrolls (and that folds the bar).
  const drag = useRef<{ id: number; x: number; y: number; d: number; t: number; v: number; on: boolean } | null>(null);
  const swallowClick = useRef(false);
  useEffect(() => {
    const els = [box.current, panel.current].filter((e): e is HTMLDivElement => !!e);
    if (!els.length) return;
    let sx = 0;
    let sy = 0;
    let claim: "unknown" | "ours" | "page" = "unknown";
    const onStart = (e: TouchEvent) => {
      claim = "unknown";
      sx = e.touches[0]?.clientX ?? 0;
      sy = e.touches[0]?.clientY ?? 0;
    };
    const onMove = (e: TouchEvent) => {
      if (!openRef.current || e.touches.length !== 1) return;
      if (claim === "unknown") {
        const dx = e.touches[0].clientX - sx;
        const dy = e.touches[0].clientY - sy;
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
          if (e.cancelable) e.preventDefault();
          return;
        }
        claim = dy > 0 || dx > Math.abs(dy) ? "ours" : "page";
      }
      if (claim === "ours" && e.cancelable) e.preventDefault();
    };
    for (const el of els) {
      el.addEventListener("touchstart", onStart, { passive: true });
      el.addEventListener("touchmove", onMove, { passive: false });
    }
    return () => {
      for (const el of els) {
        el.removeEventListener("touchstart", onStart);
        el.removeEventListener("touchmove", onMove);
      }
    };
  }, [index]);

  // A page chosen in the index: its tab lands on it, the page follows, then it folds.
  const pick = (anchor: string) => {
    if (!shownRef.current || grow.get() < READY_AT || performance.now() - openedAt.current < READY_MS) return;
    haptic.select();
    setPickedRow(anchor);
    jumping.current = true;
    onJump?.(anchor);
    clearFoldTimer();
    foldTimer.current = window.setTimeout(() => fold(), PICK_INDEX_MS);
  };

  const go = (t: Tab, at: number) => {
    if (!readyRef.current || at - openedAt.current < READY_MS) return;
    haptic.select();
    // The paper block lands on the choice at once; the page follows; then fold.
    setPicked(t.id);
    jumping.current = true;
    onGo(t);
    clearFoldTimer();
    foldTimer.current = window.setTimeout(() => fold(), PICK_FOLD_MS);
  };
  // Pull the open menu down or to the right: it folds back under the finger (either box takes it).
  const pull = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      swallowClick.current = false;
      if (!openRef.current || drag.current) return; // one finger drives the menu
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: performance.now(), v: 0, on: false };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const g = drag.current;
      if (!g || g.id !== e.pointerId) return;
      const d = Math.max(e.clientY - g.y, e.clientX - g.x, 0);
      if (!g.on) {
        if (d < 8) return;
        g.on = true;
        swallowClick.current = true;
        open.stop();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      }
      const now = performance.now();
      g.v = ((d - g.d) / Math.max(1, now - g.t)) * 1000;
      g.d = d;
      g.t = now;
      if (index) {
        // The index folds down first, then back into the square.
        grow.stop();
        grow.set(1 - Math.min(1, d / POP_PULL));
        open.set(1 - Math.min(1, Math.max(0, d - POP_PULL) / 160));
      } else open.set(1 - Math.min(1, d / 160));
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      const g = drag.current;
      if (!g || g.id !== e.pointerId) return;
      drag.current = null;
      if (!g.on) return;
      const v = freshVelocity(g.v, g.t);
      if (index ? grow.get() < 0.72 || v > 450 : open.get() < 0.72 || v > 450) fold(-v / (index ? POP_PULL : 160));
      else setOpen(true);
    },
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
      const g = drag.current;
      if (!g || g.id !== e.pointerId) return;
      drag.current = null;
      // The page took the touch (an upward swipe scrolls): settle open.
      if (openRef.current) setOpen(true);
    },
    onClickCapture: (e: ReactMouseEvent<HTMLElement>) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
  const panelY = useTransform(() => -panelLift.get());

  const current = picked ?? active;
  const closeIn = useTransform(() => (index ? Math.max(0, grow.get()) : clamp01((open.get() - 0.6) / 0.4)));
  const closeW = useTransform(() => KEY * Math.min(1.1, closeIn.get()));
  const closeShown = useTransform(() => clamp01(closeIn.get()));
  // Round, the rim goes as the grey disc comes.
  const closeSpin = useTransform(() => (1 - closeIn.get()) * X_SPIN);
  const columns = useMotionTemplate`repeat(${tabs.length}, minmax(0, 1fr)) ${closeW}px`;
  // The keys sit 5 px inside the open bar's rounded corners; the last tab's lower right is drawn from the corner across the close key too.
  const edge = frame ? harmonics(CORNER, 5, 0) : 0;
  const lastCorner = useTransform(() => (frame ? `${harmonics(CORNER, 5 + closeW.get(), 0)}px ${edge}px` : "0px"));

  return (
    // Only the square itself is fixed: iOS Safari tints its toolbar from
    // elements fixed at the screen edge, so no transparent full-width strip.
    <nav aria-label="Sections">
        {sections && onScrub ? (
          <Abacus
            sections={sections}
            hidden={hidden || isOpen}
            right={`max(${INSET}px, calc((100% - ${COLUMN}px) / 2 + ${INSET}px))`}
            bottom={`calc(var(--frame-b, var(--sab)) + ${INSET}px)`}
            box={SQUARE}
            onScrub={onScrub}
            drive={abacus}
          />
        ) : null}
        {/* The cover over the issue while the menu is open (with an index): taps through it only fold the menu. */}
        {index && covered ? <motion.div aria-hidden className="u-framed pointer-events-none z-[29] bg-scrim" style={{ opacity: cover }} /> : null}
        {/* The panel (with an index): out of the square, above it; the square, drawn after, sits over its foot. */}
        {index && covered ? (
          <motion.div
            ref={panel}
            className="u-menu-panel fixed z-30 overflow-hidden bg-ink"
            style={{
              right: `max(${INSET}px, calc((100% - ${COLUMN}px) / 2 + ${INSET}px))`,
              bottom: `calc(var(--frame-b, var(--sab)) + ${INSET}px)`,
              y: panelY,
              width: panelW,
              height: panelH,
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: frame ? panelRightCorner : 0,
              boxShadow: shadow,
              touchAction: "pan-y",
              pointerEvents: hidden ? "none" : "auto",
            }}
            {...pull}
          >
            {/* The index, at its full size from the start, standing on the strip behind the square: the pop uncovers it. */}
            <motion.div
              ref={indexBox}
              className="absolute right-0 flex flex-col"
              style={{
                bottom: OVERLAP,
                width: span,
                // Never past the top of the screen, a margin under its safe area.
                maxHeight: `calc(100lvh - var(--frame-b, var(--sab, 0px)) - var(--sat, 0px) - ${SQUARE + INSET * 3}px)`,
                opacity: indexOpacity,
                pointerEvents: shown ? "auto" : "none",
              }}
              inert={!shown}
              onClick={(e) => {
                const anchor = (e.target as HTMLElement).closest("[data-anchor]")?.getAttribute("data-anchor");
                if (anchor) pick(anchor);
              }}
            >
              {index({ folio, picked: pickedRow, shown })}
            </motion.div>
          </motion.div>
        ) : null}
        <motion.div
          ref={box}
          data-updatr-chrome={isOpen && !index ? "bottom" : "corner"}
          className={`fixed z-30 overflow-hidden${ROUND && index ? " u-key-round" : ""}`}
          style={{
            right: `max(${INSET}px, calc((100% - ${COLUMN}px) / 2 + ${INSET}px))`,
            // Above the frame's end, or the home indicator where there is no frame.
            bottom: `calc(var(--frame-b, var(--sab)) + ${INSET}px)`,
            borderRadius: ROUND && index ? "50%" : undefined,
            borderBottomRightRadius: ROUND && index ? "50%" : frame ? CORNER : 0,
            borderBottomLeftRadius: ROUND && index ? "50%" : frame ? leftCorner : 0,
            width,
            height,
            boxShadow: shadow,
            // Opaque as it opens over the panel's foot (with an index), so the panel never shows through it.
            background: groundMix,
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            // Closed with an index, a slide up off the square is the abacus's, not the page's.
            touchAction: isOpen ? "pan-y" : index && sections ? "none" : "manipulation",
            transformOrigin: "100% 100%",
            pointerEvents: hidden ? "none" : "auto",
            WebkitTouchCallout: "none",
            WebkitUserSelect: "none",
            userSelect: "none",
          }}
          initial={{ y: 90, opacity: 0 }}
          animate={{
            y: hidden ? 90 : 0,
            opacity: hidden ? 0 : 1,
            scale: pressed && !isOpen ? 0.9 : 1,
          }}
          transition={{ ...HOME_SPRING, delay: hidden ? 0 : 0.35, scale: pressed ? springs.snappy : springs.popping }}
          onPointerDown={(e) => {
            swallowClick.current = false;
            if (!openRef.current) {
              setPressed(true);
              if (index && !press.current) {
                const p = { id: e.pointerId, x: e.clientX, y: e.clientY, lifting: false, el: e.currentTarget, timer: null as number | null, holding: false, off: false };
                press.current = p;
                // Red: once it is clearly a hold (no slide, a moment), the update screen runs under the finger.
                if (red)
                  p.timer = window.setTimeout(() => {
                    p.timer = null;
                    if (press.current !== p || p.lifting) return;
                    p.holding = true;
                    swallowClick.current = true;
                    try {
                      p.el.setPointerCapture(p.id);
                    } catch {}
                    haptic.select();
                    void startHold().then(() => {
                      if (press.current === p && p.holding && armed()) haptic.select();
                    });
                  }, HOLD_AFTER_MS);
              }
              return;
            }
            pull.onPointerDown(e);
          }}
          onContextMenu={(e) => {
            if (red) e.preventDefault();
          }}
          onPointerMove={(e) => {
            // Closed: a slide up off the square brings the abacus up, and the same finger drives it.
            const p = press.current;
            if (p && p.id === e.pointerId && !openRef.current) {
              const slid = Math.hypot(e.clientX - p.x, e.clientY - p.y);
              if (p.holding) {
                // Slid off mid-hold: it all goes back, and nothing else happens for this press.
                if (slid > HOLD_SLIDE_PX) {
                  p.holding = false;
                  p.off = true;
                  setPressed(false);
                  cancelHold();
                }
                return;
              }
              if (p.off) return;
              if (!p.lifting) {
                // A slide before the hold is a slide, not a hold.
                if (p.timer !== null && slid > LIFT_PX) {
                  window.clearTimeout(p.timer);
                  p.timer = null;
                }
                if (!sections) return;
                const up = p.y - e.clientY;
                if (up < LIFT_PX || Math.abs(e.clientX - p.x) > up) return;
                if (!abacus.current?.start()) {
                  press.current = null;
                  return;
                }
                p.lifting = true;
                swallowClick.current = true;
                setPressed(false);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }
              abacus.current?.move(e.clientY);
              return;
            }
            pull.onPointerMove(e);
          }}
          onPointerLeave={() => setPressed(false)}
          onPointerUp={(e) => {
            setPressed(false);
            const p = press.current;
            if (p && p.id === e.pointerId) {
              press.current = null;
              if (p.timer !== null) window.clearTimeout(p.timer);
              // Let go armed: it loads; before, it all goes back.
              if (p.holding) {
                if (armed()) commitUpdate();
                else cancelHold();
                return;
              }
              if (p.lifting) abacus.current?.end(e.clientY);
              return;
            }
            pull.onPointerUp(e);
          }}
          onPointerCancel={(e) => {
            setPressed(false);
            const p = press.current;
            if (p && p.id === e.pointerId) {
              press.current = null;
              if (p.timer !== null) window.clearTimeout(p.timer);
              if (p.holding) cancelHold();
              if (p.lifting) abacus.current?.cancel();
              return;
            }
            pull.onPointerCancel(e);
          }}
          onClickCapture={pull.onClickCapture}
        >

          {/* Hairline frame: where the square ends (round, none: the disc is its own edge). */}
          {ROUND && index ? null : <span aria-hidden className="pointer-events-none absolute inset-0 border border-ink" style={{ borderRadius: "inherit" }} />}
          {/* The ink: reading progress, then the bar itself (round: an arc round the rim). */}
          {ROUND && index ? (
            <motion.svg aria-hidden viewBox={`0 0 ${SQUARE} ${SQUARE}`} className="u-key-arc pointer-events-none absolute inset-0 h-full w-full" style={{ opacity: folioOpacity }}>
              <motion.circle cx={SQUARE / 2} cy={SQUARE / 2} r={SQUARE / 2 - GUTTER - 1} style={{ pathLength: readArc }} />
            </motion.svg>
          ) : (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute bg-ink"
              style={{ right: gutter, bottom: gutter, width: inkW, height: inkH, borderBottomRightRadius: frame ? inkCorner : 0, borderBottomLeftRadius: frame ? inkLeft : 0 }}
            />
          )}
          {/* A newer Updatr out: the app's red square with its arrow, over the reading's ink. */}
          {index ? (
            <motion.span aria-hidden className="u-box-red pointer-events-none absolute inset-0" style={{ opacity: redShown, borderRadius: "inherit" }}>
              <Mark />
            </motion.span>
          ) : null}

          {/* Folded face: the page you are on. Tap to open. The blend sits on
              the element that fades, so the folio stays legible mid-fade. */}
          <motion.button
            ref={face}
            type="button"
            aria-expanded={isOpen}
            inert={isOpen}
            onClick={(e) => expand(e.detail === 0)}
            className="absolute inset-0 block"
            style={{
              opacity: folioOpacity,
              mixBlendMode: ROUND && index ? "normal" : "difference",
              pointerEvents: isOpen ? "none" : "auto",
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {ROUND && index ? (
              <span className="u-key-folio absolute inset-0 grid place-items-center leading-none text-ink">{folio}</span>
            ) : (
              <span className="mono absolute left-[7px] top-[6px] text-[10px] leading-none text-paper">{folio}</span>
            )}
          </motion.button>

          {/* Round, the close key is a grey disc with the X in white, no rim (Marcos, 10 Dec): the disc fills in as the X spins in. */}
          {ROUND && index ? <motion.span aria-hidden className="u-key-shut pointer-events-none absolute inset-0" style={{ opacity: closeShown, borderRadius: "inherit" }} /> : null}
          {/* With an index, the open square is the close key: its X spins in as the panel pops (the bar's key, without the bar). */}
          {index ? (
            <motion.button
              type="button"
              aria-label="Close"
              inert={!isOpen}
              whileTap={{ scale: 0.92 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                fold();
              }}
              className={`absolute inset-0 flex items-center justify-center ${ROUND ? "u-key-x" : "text-ink"}`}
              style={{ pointerEvents: isOpen ? "auto" : "none", WebkitTapHighlightColor: "transparent" }}
            >
              {ROUND ? (
                // Round, the x is a letter: Newsreader's roman, one diagonal heavy and one a hairline (Marcos, 10 Dec:
                // "Don't draw the x use a typography", "Newsreader but not italic").
                <motion.span aria-hidden className="u-key-xs block flex-none" style={{ scale: closeIn, rotate: closeSpin, opacity: closeShown }}>
                  x
                </motion.span>
              ) : (
                <motion.svg
                  width={X_SIZE}
                  height={X_SIZE}
                  viewBox="0 0 16 16"
                  aria-hidden
                  className="block flex-none"
                  style={{ scale: closeIn, rotate: closeSpin, opacity: closeShown }}
                >
                  <path d={X_CUT} fill="none" stroke="currentColor" strokeWidth={ARROW_WEIGHT} strokeLinecap="square" />
                </motion.svg>
              )}
            </motion.button>
          ) : null}

          {/* Open face (without an index): the issue's sections. */}
          {index ? null : (
          <motion.div
            className="absolute inset-x-0 bottom-0 text-paper"
            style={{ height: BAR_H, opacity: tabsOpacity, y: tabsY, pointerEvents: ready ? "auto" : "none" }}
            inert={!isOpen}
          >
            <motion.div
              aria-hidden
              className="absolute inset-x-0 top-0 h-[2px] origin-left bg-accent"
              style={{ scaleX: reading }}
            />
            <motion.div className="relative grid h-full p-[5px]" style={{ gridTemplateColumns: columns }}>
              {/* The lines between the keys, each in the cell to its right (out of the flow, it takes the cell as its box);
                  as a segmented control does, none beside the lit key. The close key's grows in with it. */}
              {tabs.slice(1).map((t, i) => {
                const by = t.id === current || tabs[i].id === current;
                return (
                  <span
                    key={`sep-${t.id}`}
                    aria-hidden
                    className="pointer-events-none absolute left-0 top-1/2 w-px -translate-x-1/2 -translate-y-1/2 bg-paper/20 transition-opacity duration-200"
                    style={{ gridColumn: i + 2, gridRow: 1, height: SEP_H, opacity: by ? 0 : 1 }}
                  />
                );
              })}
              <motion.span
                aria-hidden
                className="pointer-events-none absolute left-0 top-1/2 w-px -translate-x-1/2 -translate-y-1/2 bg-paper/20"
                style={{ gridColumn: tabs.length + 1, gridRow: 1, height: SEP_H, opacity: tabs[tabs.length - 1]?.id === current ? 0 : closeShown }}
              />
              {tabs.map((t, i) => {
                const on = t.id === current;
                return (
                  <motion.button
                    key={t.id}
                    ref={(el) => {
                      tabRefs.current[t.id] = el;
                    }}
                    type="button"
                    aria-current={on ? "true" : undefined}
                    whileTap={{ scale: 0.92 }}
                    transition={springs.snappy}
                    onClick={(e) => go(t, e.timeStamp)}
                    className="relative flex flex-col items-center justify-center gap-[3px]"
                    style={{ WebkitTapHighlightColor: "transparent" }}
                  >
                    {on ? (
                      <motion.span
                        layoutId="updatr-tab"
                        transition={springs.snappy}
                        className="pointer-events-none absolute inset-0 bg-paper"
                        style={{ borderBottomLeftRadius: i === 0 ? edge : 0, borderBottomRightRadius: i === tabs.length - 1 ? lastCorner : 0 }}
                      />
                    ) : null}
                    <span className={`mono relative ${on ? "text-ink" : "text-paper/60"}`}>{t.label}</span>
                    <span className="relative block h-[11px] w-full overflow-hidden text-center">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {on && !picked ? (
                          <motion.span
                            key={section}
                            initial={{ y: 11, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -11, opacity: 0 }}
                            transition={springs.snappy}
                            className="mono block truncate px-1 text-[8.5px] leading-[11px] text-ink-soft"
                          >
                            {section}
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </span>
                  </motion.button>
                );
              })}
              <motion.button
                type="button"
                aria-label="Close"
                whileTap={{ scale: 0.92 }}
                transition={springs.snappy}
                onClick={() => {
                  haptic.select();
                  fold();
                }}
                className="relative flex min-w-0 items-center justify-center overflow-hidden"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                <motion.svg
                  width={X_SIZE}
                  height={X_SIZE}
                  viewBox="0 0 16 16"
                  aria-hidden
                  className="block flex-none"
                  style={{ scale: closeIn, rotate: closeSpin, opacity: closeShown }}
                >
                  <path d={X_CUT} fill="none" stroke="currentColor" strokeWidth={ARROW_WEIGHT} strokeLinecap="square" />
                </motion.svg>
              </motion.button>
            </motion.div>
          </motion.div>
          )}
        </motion.div>
        {/* Open, with a newer Updatr out: the update key, red, beside the X's square, turning in as the X spins in. */}
        {index && covered && red ? (
          <motion.div
            ref={updateKey}
            className="fixed z-30"
            style={{
              right: `calc(max(${INSET}px, calc((100% - ${COLUMN}px) / 2 + ${INSET}px)) + ${SQUARE + KEY_GAP}px)`,
              bottom: `calc(var(--frame-b, var(--sab)) + ${INSET}px)`,
              width: SQUARE,
              height: SQUARE,
              scale: keyIn,
              opacity: keyShown,
              transformOrigin: "100% 100%",
              pointerEvents: isOpen && !hidden ? "auto" : "none",
            }}
          >
            <motion.button
              type="button"
              aria-label="Update Updatr"
              inert={!isOpen}
              whileTap={{ scale: 0.92 }}
              transition={springs.snappy}
              onClick={() => {
                haptic.select();
                fold();
                callFresh();
              }}
              className="u-box-red flex h-full w-full items-center justify-center"
              style={{ WebkitTapHighlightColor: "transparent" }}
            >
              <motion.svg width={X_SIZE} height={X_SIZE} viewBox="0 0 16 16" aria-hidden className="block flex-none" style={{ rotate: keySpin }}>
                <path d={TURN_ARCS} fill="none" stroke="currentColor" strokeWidth={ARROW_WEIGHT} strokeLinecap="butt" />
                <path d={TURN_HEADS} fill="currentColor" />
              </motion.svg>
            </motion.button>
          </motion.div>
        ) : null}
    </nav>
  );
}
