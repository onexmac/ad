"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue, type Variants } from "motion/react";
import { springs } from "@/lib/histok/springs";
import { haptic } from "@/lib/histok/haptic";
import { kindLabel, type Franchise, type Item, type Video } from "@/data/updatr/types";
import { countdown, dot, relative } from "@/lib/updatr/format";
import {
  AXIS_LOCK,
  BACK_COMMIT,
  CANCEL_SPRING,
  CLOSE_SPRING,
  OPEN_SPRING,
  findFlightSource,
  freshVelocity,
  layoutRectOf,
  openArea,
  rectOf,
  resist,
  swipeDistance,
  swipeProgress,
  unresist,
  visibleFraction,
  type Rect,
} from "@/lib/updatr/flight";
import type { Carrier } from "@/lib/updatr/carrier";
import { PREVIEW } from "@/lib/updatr/lab";
import { lockScroll } from "@/lib/updatr/scroller";
import { harmonics } from "@/lib/harmonics";
import { videoClock } from "@/lib/updatr/telemetry";
import { siteOf } from "@/lib/updatr/sites";
import { isbnLink } from "@/lib/updatr/isbn.mjs";
import { FRAME_R, useFrame } from "./Frame";
import { Arrow } from "./Arrow";
import { ItemSave } from "./ItemSave";
import { usePicture } from "@/lib/updatr/picture";
import { holdAt, holdLoaded, useHoldLoaded } from "@/lib/updatr/focus";
import { blockOf, bodyOf } from "@/lib/updatr/prose";

/** Asymptote for the pull-down: the sheet approaches this travel and grips. */
const PULL_MAX = 400;
const PULL_COMMIT = 110;
/** Past the end of an article: how far the sheet lifts (asymptote, px)... */
const END_LIFT_MAX = 200;
/** ...and how far the finger must push past the end, against that friction, to go back. */
const END_COMMIT = 130;
const endLiftOf = (raw: number) => END_LIFT_MAX * (1 - Math.exp((-Math.max(0, raw) * 0.6) / END_LIFT_MAX));
/** Histok's chrome spring: back button and pills arriving. */
const CHROME_SPRING = { type: "spring" as const, stiffness: 280, damping: 30, mass: 1 };
/** A swipe may start this long into the opening flight (the picture is ~95% there). */
const EARLY_GRAB_MS = 300;
/** Touches this close to the left edge are ours, not Safari's history swipe. */
const EDGE_GUARD_PX = 30;

type Stage = "opening" | "open" | "flying-home" | "leaving";
type Exit = "button" | "pull" | "swipe" | "end";

export type DetailOrigin = { rect: Rect; key?: string; carrier?: Carrier };

/** Words the sheet says on its own; another app can put them in its language. */
const STRINGS = {
  back: "Back",
  backTo: "Back to the issue",
  release: "Release to go back",
  source: "Source",
  sample: "Sample",
  watching: "Watching for updates",
  stopped: "Stopped watching",
  follow: "Follow",
  unfollow: "Stop following",
};

/**
 * Another app's article inside the same sheet (same gestures, same flights):
 * it supplies the body around the hero box, its own words, and its source.
 */
export type DetailSkin = {
  body: (hero: ReactNode, C: typeof Cascade) => ReactNode;
  strings?: Partial<typeof STRINGS>;
  source?: { url: string } | null;
  /** Hero proportions (default 1 / 1 for variant a, 4 / 5 for b). */
  ratio?: string;
};

const cascade: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { ...springs.expanding, delay: 0.1 + i * 0.035 } }),
};

function Cascade({ i, children, className }: { i: number; children: ReactNode; className?: string }) {
  return (
    <motion.div custom={i} variants={cascade} initial="hidden" animate="show" className={className}>
      {children}
    </motion.div>
  );
}

function Row({ k, v, accent }: { k: string; v: ReactNode; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-rule-soft py-[10px]">
      <span className="mono text-ink-soft">{k}</span>
      <span className={`text-right text-[14px] leading-snug ${accent ? "text-accent" : ""}`}>{v}</span>
    </div>
  );
}

/** Square press with Histok's halo ring. */
function Halo({
  onPress,
  label,
  children,
  className,
  style,
  corner = 0,
}: {
  onPress: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  style?: React.ComponentProps<typeof motion.button>["style"];
  /** Its lower left corner, when it sits in the frame's (harmonics); the ring around it follows. */
  corner?: number;
}) {
  const [down, setDown] = useState(false);
  return (
    <motion.button
      type="button"
      aria-label={label}
      onPointerDown={() => {
        setDown(true);
        haptic.select();
      }}
      onPointerUp={() => setDown(false)}
      onPointerLeave={() => setDown(false)}
      onPointerCancel={() => setDown(false)}
      onClick={onPress}
      animate={{ scale: down ? 0.94 : 1 }}
      transition={down ? springs.snappy : springs.popping}
      className={`pointer-events-auto relative ${className ?? ""}`}
      style={{ WebkitTapHighlightColor: "transparent", touchAction: "manipulation", borderBottomLeftRadius: corner, ...style }}
    >
      {children}
      <span
        aria-hidden
        className="absolute -inset-[6px] border-[6px] border-accent"
        style={{
          borderBottomLeftRadius: corner ? corner + 6 : 0,
          opacity: down ? 1 : 0,
          transition: down ? "opacity 80ms ease-out" : "opacity 180ms ease-out 120ms",
          pointerEvents: "none",
        }}
      />
    </motion.button>
  );
}

const vw = () => (typeof window === "undefined" ? 400 : window.innerWidth || 400);

/**
 * The open article. Its picture is the tile's own image element, carried here
 * and dropped into the hero slot (one image, never a copy). It leaves three
 * ways, all spring-driven from wherever the finger let go:
 * - Back (floating, bottom left) or Escape.
 * - Swipe right from anywhere (Histok's back-swipe): the sheet slides and shrinks.
 * - Pull down while at the top: the sheet follows with growing resistance.
 * When the picture and its tile are on screen, the picture flies home into the
 * tile, draining back to black and white; otherwise the sheet is flung away.
 */
const pad2 = (n: number) => String(n).padStart(2, "0");

export function Detail({
  item,
  franchise,
  variant,
  position,
  origin,
  onRelease,
  onClosed,
  skin,
  like,
  onFollowChange,
}: {
  item: Item;
  franchise: Franchise;
  variant: "a" | "b";
  position: string;
  origin?: DetailOrigin;
  /** The tile may go back to black and white: the picture is heading home. */
  onRelease?: () => void;
  /** Exit finished: unmount. */
  onClosed: () => void;
  skin?: DetailSkin;
  /** A control placed before the bookmark (Updatr's like fan); `say` shows its note above the controls. */
  like?: (say: (text: string) => void) => ReactNode;
  /** The bookmark was toggled (a follow teaches the taste model). */
  onFollowChange?: (on: boolean) => void;
}) {
  const t = { ...STRINGS, ...skin?.strings };
  // In the frame, the keys at its lower corners follow its curve: 16 px in from both edges.
  const edge = useFrame() ? harmonics(FRAME_R, 16, 0) : 0;
  const [carried] = useState<Carrier | undefined>(() => origin?.carrier);
  // Follow this entry for updates (the bookmark in the controls).
  const [note, setNote] = useState<{ key: number; text: string } | null>(null);
  // Lets a control in the bar (the like fan) say what it just did.
  const say = useCallback((text: string) => setNote((n) => ({ key: (n?.key ?? 0) + 1, text })), []);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 1700);
    return () => clearTimeout(t);
  }, [note]);
  // A picture that fails tries once through our server (lib/updatr/picture.ts).
  const { src: picSrc, onError: picError, ref: picRef } = usePicture(item.image);
  const ownImage = !carried && !!picSrc;
  // A book's cover heads a books post: the picture itself is its Amazon page.
  const heroBuy = item.photos?.[0] ? buyOf(item, item.photos[0]) : undefined;
  // Held by its faces, or a tall one from its top (lib/updatr/focus.ts); a
  // carried picture brings its own position from its plate.
  useHoldLoaded(picRef, item.focus, picSrc);
  // Its video plays in the picture's place: the box takes the video's shape
  // on a spring and the player sits over the picture, which stays where it
  // is, so its way home is the same. Every video starts by itself, muted, as
  // the article lands (Marcos, 8 Dec: "Can you pre-play on all without
  // sound?"); iOS lets a video start without a tap only muted, and the tap
  // that opened the article never reaches YouTube's frame. Sound is the
  // player's own key. A lab's preview cannot hold YouTube's player (it has no
  // network of its own): there the key opens YouTube.
  const video = skin ? undefined : item.video;
  const started = !!video && !PREVIEW;
  // The player's clock, for the telemetry (lib/updatr/telemetry.ts): YouTube's
  // embed reports its time, length, state and sound over postMessage once it
  // is told someone listens. Only messages from this player count, and only
  // with sound on: a muted pre-play is not watching.
  const player = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (!started || !video) return;
    const id = item.id;
    const heard = { state: -1, muted: true };
    const watching = () => heard.state === 1 && !heard.muted;
    const onMessage = (e: MessageEvent) => {
      if (!player.current || e.source !== player.current.contentWindow) return;
      let m: { event?: string; info?: unknown } | null = null;
      try {
        m = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!m || typeof m !== "object") return;
      if (m.event === "onStateChange" && typeof m.info === "number") {
        heard.state = m.info;
        videoClock(id, undefined, undefined, watching());
      } else if ((m.event === "infoDelivery" || m.event === "initialDelivery") && m.info && typeof m.info === "object") {
        const i = m.info as { currentTime?: unknown; duration?: unknown; playerState?: unknown; muted?: unknown };
        if (typeof i.playerState === "number") heard.state = i.playerState;
        if (typeof i.muted === "boolean") heard.muted = i.muted;
        videoClock(
          id,
          typeof i.currentTime === "number" ? i.currentTime : undefined,
          typeof i.duration === "number" ? i.duration : undefined,
          watching(),
        );
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      videoClock(id, undefined, undefined, false);
    };
  }, [started, video, item.id]);
  const listen = () => player.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
  // A photoshoot opens on its first photo standing, as it was shot.
  const baseRatio = variant === "a" && item.franchise !== "shoots" ? 1 : 4 / 5;
  // A Short is 9:16; the box stops at 3:4 so it never outgrows the screen.
  const heroRatio = video && started ? (video.kind === "short" ? 3 / 4 : 16 / 9) : baseRatio;
  const [stage, setStageState] = useState<Stage>(carried ? "opening" : "open");
  const stageRef = useRef<Stage>(stage);
  const setStage = (s: Stage) => {
    stageRef.current = s;
    setStageState(s);
  };

  const chrome = useMotionValue(0);
  const controlsIn = useMotionValue(0);
  const pullY = useMotionValue(0);
  const swipeX = useMotionValue(0);

  const sheet = useRef<HTMLDivElement>(null);
  const heroSlot = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  const callbacks = useRef({ onClosed, onRelease });
  useEffect(() => {
    callbacks.current = { onClosed, onRelease };
  });
  // Exits finish on springs; one that ends after this article was replaced
  // (a new tap during the fly-home) must not close the next one.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Pushing on past the end of the article (Histok's end of reel): the finger's
  // raw travel, felt through friction as a lift that grips and slows.
  const endRaw = useMotionValue(0);
  const exitY = useMotionValue(0);
  const endLift = useTransform(endRaw, endLiftOf);
  const endK = useTransform(endLift, (t) => t / END_LIFT_MAX);
  const [endArmed, setEndArmed] = useState(false);

  // One gesture channel feeds scale, corners and how much of the page shows through.
  const gesture = useTransform(() =>
    Math.max(Math.min(pullY.get() / 380, 1), Math.min(swipeX.get() / vw(), 1), endK.get() * 0.45),
  );
  const sheetScale = useTransform(
    () =>
      1 -
      Math.min(pullY.get() / PULL_MAX, 1) * 0.18 -
      Math.min(swipeX.get() / vw(), 1) * 0.08 -
      endK.get() * 0.16,
  );
  const sheetRadius = useTransform(
    () =>
      Math.max(Math.min(pullY.get() / 90, 1), Math.min(swipeX.get() / (vw() * 0.25), 1), Math.min(endLift.get() / 50, 1)) *
      28,
  );
  // The end lift shrinks the sheet up toward the top, revealing the way back below.
  const sheetY = useTransform(() => pullY.get() + exitY.get() - endLift.get() * 0.35);
  const sheetOrigin = useTransform(() => (endLift.get() > 0.5 ? "50% 0%" : "50% 30%"));
  const signOff = useTransform(endLift, [8, 90], [0, 1], { clamp: true });
  const signOffY = useTransform(endLift, [0, 90], [18, 0], { clamp: true });
  const backdrop = useTransform(() => Math.max(0, Math.min(1, chrome.get())) * (1 - gesture.get()));
  const sheetBg = useTransform(
    chrome,
    (v) => `color-mix(in srgb, var(--ground) ${Math.round(Math.max(0, Math.min(1, v)) * 100)}%, transparent)`,
  );
  const contentOpacity = useTransform(chrome, [0, 1], [0, 1], { clamp: true });
  // Floating controls: rise in on Histok's chrome spring; Back rides the swipe 1:1.
  const ctrlY = useTransform(controlsIn, [0, 1], [110, 0]);
  const ctrlOpacity = useTransform(
    () =>
      Math.max(0, Math.min(1, controlsIn.get())) *
      (1 - Math.min(pullY.get() / 140, 1)) *
      (1 - Math.min(endLift.get() / 60, 1)),
  );
  const sideOpacity = useTransform(() => 1 - Math.min(swipeX.get() / (vw() * 0.3), 1));
  // The band behind the controls leaves with the sheet on a swipe, too.
  const bandOpacity = useTransform(() => ctrlOpacity.get() * sideOpacity.get());

  // Arrive: the page fades in, the controls rise, the picture flies to the hero.
  // Leaving (unmount) never strands the picture: it goes home. Under StrictMode
  // React runs this cleanup once and the effect again, so the effect re-lifts
  // a picture that was sent home and flies it all the same.
  useLayoutEffect(() => {
    openedAt.current = performance.now();
    animate(chrome, 1, { duration: 0.28, ease: [0.2, 0, 0, 1] });
    const c = animate(controlsIn, 1, { ...CHROME_SPRING, delay: 0.22 });
    const slot = heroSlot.current;
    if (!carried || !slot) return () => c.stop();
    if (!carried.flying && !slot.contains(carried.piece)) carried.lift(carried.rect);
    carried.fly(
      rectOf(slot),
      OPEN_SPRING,
      () => {
        carried.land(slot);
        setStage("open");
      },
      // A tile half under the bottom bar comes out from under it.
      { clip: { from: openArea(), to: null } },
    );
    return () => {
      c.stop();
      carried.stop();
      if (!carried.atHome) carried.goHome();
    };
    // Mount-only: the arrival plays once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The issue's scroll lock (lib/updatr/scroller.ts), released the moment an
  // exit starts so the page under a closing article already scrolls.
  const release = useRef<(() => void) | null>(null);
  const unlock = () => {
    release.current?.();
    release.current = null;
  };

  const close = (how: Exit) => {
    const s = stageRef.current;
    if (s === "flying-home" || s === "leaving") return;
    if (how === "button") haptic.select();
    unlock();
    animate(controlsIn, 0, { duration: 0.18, ease: "easeIn" });
    const src = findFlightSource(origin?.key);
    // Only what shows counts: a tile under the bottom bar is not on screen.
    const area = openArea();
    const home = src ? layoutRectOf(src) : null;

    if (carried && src && home && visibleFraction(home, area) > 0.05) {
      const from = carried.flying ? carried.bake() : heroSlot.current ? rectOf(heroSlot.current) : null;
      if (from && visibleFraction(from) > 0.15) {
        // The picture flies home from exactly where it is now (pull and swipe
        // included), tracking the tile if the page moves under it, and slides
        // under the bottom bar rather than over it.
        if (!carried.flying) carried.lift(from);
        setStage("flying-home");
        callbacks.current.onRelease?.();
        animate(chrome, 0, { duration: 0.24, ease: "easeOut" });
        carried.fly(
          () => layoutRectOf(src),
          CLOSE_SPRING,
          () => {
            carried.goHome();
            if (alive.current) callbacks.current.onClosed();
          },
          { opacity: carried.homeOpacity(), clip: { from: null, to: area } },
        );
        return;
      }
    }

    setStage("leaving");
    // A picture that won't be seen leaving goes home at once, so its tile is
    // never an empty hole; one still showing in the hero leaves with the sheet.
    const heroShows =
      !!carried && !carried.flying && !!heroSlot.current && visibleFraction(rectOf(heroSlot.current)) > 0;
    if (carried && !heroShows) carried.goHome();
    callbacks.current.onRelease?.();
    const done = () => {
      if (carried && !carried.atHome) carried.goHome();
      if (alive.current) callbacks.current.onClosed();
    };
    if (how === "end") {
      // Out the top, the way the finger was pushing.
      animate(chrome, 0, { duration: 0.35 });
      animate(exitY, -window.innerHeight * 1.1, { ...CLOSE_SPRING, onComplete: done });
    } else if (how === "pull") {
      animate(chrome, 0, { duration: 0.35 });
      animate(pullY, window.innerHeight * 1.1, { ...CLOSE_SPRING, onComplete: done });
    } else if (how === "swipe") {
      animate(chrome, 0, { duration: 0.35 });
      animate(swipeX, vw() * 1.1, { ...CLOSE_SPRING, onComplete: done });
    } else {
      animate(pullY, 60, { duration: 0.24, ease: "easeIn" });
      animate(chrome, 0, { duration: 0.24, ease: "easeIn", onComplete: done });
    }
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  // Scroll lock + Escape.
  useEffect(() => {
    release.current = lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current("button");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Histok's guard: a touch at the very left edge is our back-swipe, not
  // Safari's history swipe (which would leave Updatr). Buttons and links there
  // still take their taps.
  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || t.clientX > EDGE_GUARD_PX || !e.cancelable) return;
      const target = e.target as Element | null;
      if (target?.closest?.("a,button,textarea,input")) return;
      e.preventDefault();
    };
    document.addEventListener("touchstart", onStart, { passive: false });
    return () => document.removeEventListener("touchstart", onStart);
  }, []);

  // Swipe-right and pull-down. Hand-rolled on touch events so the first move can
  // be claimed (preventDefault) before iOS commits to its own scroll or bounce;
  // vertical moves that aren't a pull stay native scrolling. Mouse mirrors it.
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let mode: "idle" | "pending" | "pull" | "swipe" | "end" | "native" = "idle";
    let sx = 0;
    let sy = 0;
    let atTop = false;
    // Only a gesture that starts at the end can push past it: a scroll that
    // merely arrives there (momentum included) never does. That is the friction
    // that confirms intent, with the resisted lift and the commit distance.
    let atEnd = false;
    let baseEnd = 0;
    let armed = false;
    const arm = (on: boolean) => {
      if (on === armed) return;
      armed = on;
      setEndArmed(on);
      if (on) haptic.select();
    };
    let last = { x: 0, y: 0, t: 0 };
    let vx = 0;
    let vy = 0;
    let dragged = false;
    // Finger travel already "in" the sheet when it is grabbed mid-spring, so
    // the drag picks up from where the sheet is instead of jumping.
    let baseX = 0;
    let baseY = 0;

    const begin = (x: number, y: number) => {
      const st = stageRef.current;
      if (st !== "open" && st !== "opening") {
        mode = "idle";
        return;
      }
      sx = x;
      sy = y;
      atTop = el.scrollTop <= 0;
      atEnd = el.scrollTop >= el.scrollHeight - el.clientHeight - 1;
      mode = "pending";
      last = { x, y, t: performance.now() };
      vx = 0;
      vy = 0;
      dragged = false;
    };

    const offset = () => pullY.get() !== 0 || swipeX.get() !== 0 || endRaw.get() !== 0;
    const settle = () => {
      animate(pullY, 0, CANCEL_SPRING);
      animate(swipeX, 0, CANCEL_SPRING);
      animate(endRaw, 0, CANCEL_SPRING);
      arm(false);
    };

    /** The article is still arriving: finish it now (if nearly there) so the gesture can take it. */
    const takeOver = () => {
      if (stageRef.current === "open") return true;
      const slot = heroSlot.current;
      if (stageRef.current !== "opening" || !carried || !slot) return false;
      if (performance.now() - openedAt.current < EARLY_GRAB_MS) return false;
      carried.land(slot);
      setStage("open");
      return true;
    };

    const move = (x: number, y: number, cancelable: boolean, prevent: () => void) => {
      if (mode === "idle" || mode === "native") return;
      const dx = x - sx;
      const dy = y - sy;
      if (mode === "pending") {
        if (Math.abs(dx) < AXIS_LOCK && Math.abs(dy) < AXIS_LOCK) {
          // A downward start at the top may become a pull, an upward one at the
          // end a push past it: keep them ours.
          if (((atTop && dy > 0) || (atEnd && dy < 0)) && cancelable) prevent();
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) && dx > 0) mode = "swipe";
        else if (atTop && dy > 0 && Math.abs(dy) >= Math.abs(dx)) mode = "pull";
        else if (atEnd && dy < 0 && Math.abs(dy) >= Math.abs(dx)) mode = "end";
        else {
          mode = "native";
          if (offset()) settle();
          return;
        }
        if (!cancelable || !takeOver()) {
          // iOS already started scrolling (or the article is still arriving):
          // leave it to the browser.
          mode = "native";
          if (offset()) settle();
          return;
        }
        // Grab the sheet where it is (it may still be springing back).
        pullY.stop();
        swipeX.stop();
        endRaw.stop();
        baseX = swipeDistance(swipeX.get() / vw(), vw());
        baseY = unresist(pullY.get(), PULL_MAX);
        baseEnd = endRaw.get();
        if (mode !== "swipe") swipeX.set(0);
        if (mode !== "pull") pullY.set(0);
        if (mode !== "end") endRaw.set(0);
        dragged = true;
        if (mode === "swipe") haptic.select();
        else haptic.drag();
      }
      if (!cancelable) {
        mode = "native";
        settle();
        return;
      }
      prevent();
      const now = performance.now();
      const dt = Math.max(1, now - last.t);
      vx = ((x - last.x) / dt) * 1000;
      vy = ((y - last.y) / dt) * 1000;
      last = { x, y, t: now };
      if (mode === "swipe") swipeX.set(swipeProgress(dx + baseX, vw()) * vw());
      else if (mode === "end") {
        const raw = Math.max(0, baseEnd - dy);
        endRaw.set(raw);
        arm(raw > END_COMMIT);
      } else pullY.set(resist(Math.max(0, dy + baseY), PULL_MAX));
    };

    const end = () => {
      const m = mode;
      mode = "idle";
      // A finger that rested before letting go has no fling left in it.
      const now = performance.now();
      const rvx = freshVelocity(vx, last.t, now);
      const rvy = freshVelocity(vy, last.t, now);
      if (m === "swipe") {
        const p = swipeX.get() / vw();
        if (p > BACK_COMMIT || (p > 0.1 && rvx > 520)) closeRef.current("swipe");
        else animate(swipeX, 0, { ...CANCEL_SPRING, velocity: rvx });
      } else if (m === "end") {
        const raw = endRaw.get();
        arm(false);
        if (raw > END_COMMIT) closeRef.current("end");
        else animate(endRaw, 0, { ...CANCEL_SPRING, velocity: -rvy });
      } else if (m === "pull") {
        const d = pullY.get();
        if (d > PULL_COMMIT || (d > 24 && rvy > 700)) closeRef.current("pull");
        else animate(pullY, 0, { ...CANCEL_SPRING, velocity: rvy });
      } else if (stageRef.current === "open" && offset()) {
        settle();
      }
    };

    /** The system took the touch (an edge swipe, a call): never a release. */
    const cancel = () => {
      mode = "idle";
      if (stageRef.current === "open" && offset()) settle();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        if (mode === "pull" || mode === "swipe" || mode === "end") settle();
        mode = "native";
        return;
      }
      begin(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      move(e.touches[0].clientX, e.touches[0].clientY, e.cancelable, () => e.preventDefault());
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      begin(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      move(e.clientX, e.clientY, true, () => e.preventDefault());
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "mouse") end();
    };
    // A drag that ends over a link or button must not also click it.
    const onClick = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    };

    // Wheel and trackpad: the same push past the end. A wheel run that started
    // above the end (momentum carrying into it) never counts; a fresh one at the
    // end drags the lift, and going quiet decides: back past the mark, or settle.
    let wheelIdle: ReturnType<typeof setTimeout> | null = null;
    let wheelFromEnd: boolean | null = null;
    const onWheel = (e: WheelEvent) => {
      if (stageRef.current !== "open" || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const bottom = el.scrollTop >= el.scrollHeight - el.clientHeight - 1;
      if (wheelFromEnd === null) wheelFromEnd = bottom && e.deltaY > 0;
      if (wheelIdle) clearTimeout(wheelIdle);
      wheelIdle = setTimeout(() => {
        wheelIdle = null;
        wheelFromEnd = null;
        const raw = endRaw.get();
        arm(false);
        if (raw > END_COMMIT) closeRef.current("end");
        else if (raw > 0) animate(endRaw, 0, CANCEL_SPRING);
      }, 160);
      if (!wheelFromEnd) return;
      endRaw.stop();
      const raw = Math.max(0, endRaw.get() + e.deltaY * 0.6);
      endRaw.set(raw);
      arm(raw > END_COMMIT);
    };

    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", cancel);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("click", onClick, true);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (wheelIdle) clearTimeout(wheelIdle);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", cancel);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("click", onClick, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pullY, swipeX]);

  // What it is and when; a story with no date says only what it is.
  // A magazine's piece (scripts/updatr/s2/magz.mjs) says its magazine, not the franchise it is filed under.
  const shoot = item.franchise === "shoots";
  const magz = item.franchise === "magz" || shoot;
  // A photoshoot's photos, or a magazine gallery's (scripts/updatr/s2/magz.mjs): under the article, one under the other.
  const gallery = shoot || (item.photos?.length ?? 0) > 1;
  const meta = (magz ? [item.source, item.date ? dot(item.date) : null] : [franchise.code, kindLabel[item.kind], item.date ? dot(item.date) : null]).filter(Boolean).join(" — ");
  const status = item.status === "upcoming" ? "Upcoming" : item.status === "live" ? "Live now" : "Out";
  const source = skin ? skin.source?.url ?? null : item.url && !item.mock ? item.url : null;

  const heroBox = (
    <motion.div
      style={{ position: "relative", aspectRatio: skin?.ratio }}
      initial={false}
      animate={skin?.ratio ? undefined : { aspectRatio: heroRatio }}
      transition={springs.expanding}
    >
      {carried ? (
        // The tile's own picture lands here. React renders this empty on purpose.
        <div ref={heroSlot} className={`absolute inset-0 overflow-hidden ${shoot ? "u-keep" : ""}`} style={{ containerType: "inline-size" }} />
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springs.expanding}
          className="absolute inset-0 overflow-hidden bg-[var(--slot,var(--ink))]"
        >
          {ownImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={picRef}
              src={picSrc ?? undefined}
              alt={item.title}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={picError}
              onLoad={(e) => holdLoaded(e.currentTarget, item.focus)}
              className={`block h-full w-full object-cover ${shoot ? "u-keep" : ""}`}
              style={{ objectPosition: holdAt(item.focus) }}
            />
          ) : (
            <div className="absolute inset-0 flex items-end bg-accent p-6 text-[40px] font-bold uppercase leading-[0.92] tracking-[-0.03em] text-paper">
              {item.title}
            </div>
          )}
        </motion.div>
      )}
      {heroBuy ? (
        // Marcos, 11 Dec: "The url doesn't show, it is embedded in the book cover image."
        <a href={heroBuy} target="_blank" rel="noopener noreferrer" aria-label={`${item.title}, on Amazon`} className="absolute inset-0" style={{ WebkitTapHighlightColor: "transparent" }} />
      ) : null}
      {video && stage === "open" ? (
        started ? (
          <motion.iframe
            key="player"
            ref={player}
            onLoad={listen}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.12 }}
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
            title={video.title ?? item.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0 bg-scrim"
          />
        ) : (
          <PlayKey video={video} title={item.title} />
        )
      ) : null}
    </motion.div>
  );

  return (
    <div
      // Once it is leaving, the page underneath is live again (scroll, taps).
      className={`u-framed z-50 ${stage === "flying-home" || stage === "leaving" ? "pointer-events-none" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <motion.div className="absolute inset-0 bg-ground" style={{ opacity: backdrop }} />
      <motion.div
        ref={sheet}
        className={`absolute inset-0 overscroll-none [scrollbar-gutter:stable] ${stage === "open" ? "overflow-y-auto" : "overflow-hidden"}`}
        style={{
          x: swipeX,
          y: sheetY,
          scale: sheetScale,
          borderRadius: sheetRadius,
          background: sheetBg,
          transformOrigin: sheetOrigin,
          touchAction: "pan-y",
        }}
      >
        <div className="mx-auto w-full max-w-[520px] pb-[calc(110px+var(--sab))]">
          {/* Grabber: says "pull me down". */}
          <motion.div className="flex justify-center pb-3 pt-[calc(10px+var(--sat))]" style={{ opacity: contentOpacity }} aria-hidden>
            <span className="block h-[5px] w-10 rounded-full bg-ink/20" />
          </motion.div>

          {skin ? (
            skin.body(heroBox, Cascade)
          ) : variant === "a" ? (
            <>
              <div className="border-y border-rule">{heroBox}</div>
              <motion.div className="px-5" style={{ opacity: contentOpacity }}>
                <Cascade i={1} className="mono mt-6 text-ink-soft">
                  {meta}
                  {item.suggested ? (
                    <span className="mt-2 block text-accent">
                      Suggested{item.suggested.reason ? ` · ${item.suggested.reason}` : ""}
                      {item.suggested.week ? ` · from Nº${item.suggested.week}` : ""}
                    </span>
                  ) : null}
                </Cascade>
                <Cascade i={2}>
                  <h2 className="u-title mt-3 text-[34px] font-medium leading-[1.02] tracking-[-0.035em]">{item.title}</h2>
                </Cascade>
                <Cascade i={3}>
                  <p className="u-dek mt-5 text-[19px] leading-[1.35] tracking-[-0.01em]">{item.dek}</p>
                </Cascade>
                {shoot ? null : (
                <Cascade i={4} className="mt-8 border-b border-rule-soft">
                  {magz ? (
                    <Row k="Magazine" v={item.source} />
                  ) : (
                    <>
                      <Row k="Franchise" v={franchise.name} />
                      <Row k="Studio" v={franchise.studio} />
                    </>
                  )}
                  <Row k="Type" v={kindLabel[item.kind]} />
                  <Row k="Status" v={status} />
                  {item.date ? <Row k="Published" v={`${dot(item.date)} · ${relative(item.date)}`} /> : null}
                  {item.when ? <Row k="Starts" v={`${dot(item.when)} · ${countdown(item.when)}`} accent /> : null}
                  {magz ? null : <Row k="Source" v={item.source} />}
                  {item.standin ? <Row k="Photo" v={`Stand-in · ${item.standin.topic} · ${item.standin.from}`} /> : null}
                  {video ? <Row k="Video" v={`${video.by ?? "YouTube"}${video.by ? " · YouTube" : ""}`} /> : null}
                </Cascade>
                )}
                {shoot
                  ? null
                  : bodyOf(item).map((para, i) => (
                      <Cascade key={i} i={5 + i}>
                        <Para text={para} className="u-prose mt-6 max-w-[60ch] text-[16px] leading-[1.55] text-ink/85" />
                      </Cascade>
                    ))}
                {gallery ? null : (
                  <Cascade i={6 + bodyOf(item).length}>
                    <SourceLink item={item} />
                  </Cascade>
                )}
              </motion.div>
              {gallery ? <Gallery item={item} from={shoot ? 4 : 6 + bodyOf(item).length} opacity={contentOpacity} /> : null}
            </>
          ) : (
            <div className="px-5">
              <div className="overflow-hidden">{heroBox}</div>
              <motion.div style={{ opacity: contentOpacity }}>
                <Cascade i={1} className="bg-ink px-6 pb-10 pt-6 text-paper">
                  <div className="mono mb-8 flex justify-between text-paper/60">
                    <span>{franchise.code}</span>
                    <span>{item.when ? countdown(item.when) : relative(item.date)}</span>
                  </div>
                  {item.suggested ? (
                    <p className="mono -mt-5 mb-6 text-accent">
                      Suggested{item.suggested.reason ? ` · ${item.suggested.reason}` : ""}
                    </p>
                  ) : null}
                  <h2 className="u-title text-[40px] font-bold uppercase leading-[0.9] tracking-[-0.04em]">{item.title}</h2>
                </Cascade>
                <Cascade i={2}>
                  <p className="mt-7 text-[13px] font-medium uppercase tracking-[0.02em]">
                    {franchise.name} — {franchise.studio}
                  </p>
                </Cascade>
                <Cascade i={3} className="mt-5 grid grid-cols-[96px_1fr] gap-x-4 gap-y-[6px] text-[14px] leading-snug">
                  <span className="text-ink-soft">Type</span>
                  <span>{kindLabel[item.kind]}</span>
                  <span className="text-ink-soft">Status</span>
                  <span>{status}</span>
                  <span className="mt-3 text-ink-soft">Published</span>
                  <span className="mt-3">{dot(item.date)}</span>
                  {item.when ? (
                    <>
                      <span className="text-ink-soft">Starts</span>
                      <span className="text-accent">{dot(item.when)}</span>
                    </>
                  ) : null}
                  <span className="mt-3 text-ink-soft">Source</span>
                  <span className="mt-3">{item.source}</span>
                  {video ? (
                    <>
                      <span className="text-ink-soft">Video</span>
                      <span>{video.by ?? "YouTube"}</span>
                    </>
                  ) : null}
                  <span className="text-ink-soft">Reference</span>
                  <span className="font-mono text-[13px]">UPD-{franchise.code}-{item.id.slice(-4).toUpperCase()}</span>
                </Cascade>
                <Cascade i={4}>
                  <p className="mt-9 text-[20px] leading-[1.3] tracking-[-0.015em]">{item.dek}</p>
                </Cascade>
                {bodyOf(item).map((para, i) => (
                  <Cascade key={i} i={5 + i}>
                    <Para text={para} className="mt-5 max-w-[60ch] text-[16px] leading-[1.55] text-ink/85" />
                  </Cascade>
                ))}
                {gallery ? null : (
                  <Cascade i={6 + bodyOf(item).length}>
                    <SourceLink item={item} />
                  </Cascade>
                )}
              </motion.div>
              {gallery ? (
                <div className="-mx-5">
                  <Gallery item={item} from={6 + bodyOf(item).length} opacity={contentOpacity} />
                </div>
              ) : null}
            </div>
          )}
        </div>
      </motion.div>

      {/* The way back, revealed under the sheet as it is pushed past its end. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--sab)+34px)] flex flex-col items-center gap-2"
        style={{ opacity: signOff, y: signOffY }}
      >
        <motion.span
          className="grid h-10 w-10 place-items-center bg-ink text-paper"
          animate={{ scale: endArmed ? 1.12 : 1, backgroundColor: endArmed ? "var(--accent)" : "var(--ink)" }}
          transition={springs.popping}
        >
          <Arrow dir="up" weight={1.75} />
        </motion.span>
        <span className="mono bg-ground px-2 py-[5px] text-ink">{endArmed ? t.release : t.backTo}</span>
      </motion.div>

      {/* What the bookmark just did, briefly, above the controls. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--sab)+80px)]">
        <div className="mx-auto flex max-w-[520px] justify-end px-4">
          <AnimatePresence>
            {note ? (
              <motion.span
                key={note.key}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={springs.snappy}
                className="mono bg-ink px-3 py-2 text-paper"
              >
                {note.text}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Floating controls under the thumb (Histok's bottom chrome, squared). */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <motion.div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[calc(120px+var(--sab))] bg-gradient-to-t from-ground via-ground/80 to-transparent"
          style={{ opacity: bandOpacity }}
        />
        <motion.div
          className="relative mx-auto flex max-w-[520px] items-center justify-between gap-3 px-4 pb-[calc(var(--sab)+16px)]"
          style={{ y: ctrlY, opacity: ctrlOpacity }}
        >
          <Halo
            label={t.back}
            onPress={() => close("button")}
            className="grid h-12 w-12 place-items-center bg-ink text-paper"
            style={{ x: swipeX }}
            corner={edge}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
              <path d="M12.5 4l-6 6 6 6" stroke="currentColor" strokeWidth="2.25" strokeLinecap="square" />
            </svg>
          </Halo>
          <motion.span
            className="mono bg-ground/85 px-3 py-2 text-ink backdrop-blur-md"
            style={{ opacity: sideOpacity }}
          >
            {position}
          </motion.span>
          <motion.div className="flex items-center gap-2" style={{ opacity: sideOpacity }}>
            {like?.(say)}
            {/* The bookmark, a diamond as the like key is: watch left, save right, stop watching up (components/updatr/ItemSave.tsx). */}
            <ItemSave item={item} say={say} onFollowChange={onFollowChange} />
            {source ? (
              like ? (
                // With the like fan there is room for a key, not a label.
                <a
                  href={source}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t.source}
                  className="pointer-events-auto grid h-12 w-12 place-items-center bg-ink text-paper"
                  style={{ borderBottomRightRadius: edge }}
                >
                  <Arrow dir="out" />
                </a>
              ) : (
                <a
                  href={source}
                  target="_blank"
                  rel="noreferrer"
                  className="mono pointer-events-auto flex h-12 items-center gap-2 bg-ink px-4 text-paper"
                  style={{ borderBottomRightRadius: edge }}
                >
                  {t.source} <Arrow dir="out" />
                </a>
              )
            ) : (
              <span className={`mono flex h-12 items-center text-ink-faint ${like ? "px-1" : "px-4"}`}>{t.sample}</span>
            )}
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

/** Where a video lives on YouTube itself. */
export const youtubeUrl = (v: Video) => (v.kind === "short" ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`);

/** The play glyph: a flat triangle, drawn on its core (its centre of mass sits a touch right of its box). */
export function PlayGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden>
      <path d="M5.5 2.5v13l10.5-6.5z" fill="currentColor" />
    </svg>
  );
}

/**
 * The key on a picture that has a video, in a lab's preview (the app plays it
 * in place by itself): the accent square and what it plays, a link to the
 * video on YouTube.
 */
function PlayKey({ video, title }: { video: Video; title: string }) {
  const what = video.kind === "short" ? "Short" : "Video";
  return (
    <motion.a
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springs.snappy}
      href={youtubeUrl(video)}
      target="_blank"
      rel="noreferrer"
      aria-label={`${video.title ?? title}, on YouTube`}
      className="absolute bottom-0 left-0 flex max-w-[86%] items-stretch text-left"
    >
      <span className="tone-accent grid h-14 w-14 shrink-0 place-items-center">
        <PlayGlyph />
      </span>
      <span className="mono flex min-w-0 flex-col justify-center gap-[3px] bg-scrim px-3 text-on-scrim">
        <span>{what} on YouTube</span>
        <span className="truncate text-on-scrim/60">{video.by ?? "YouTube"}</span>
      </span>
    </motion.a>
  );
}

/** A paragraph of a post, as the edition marks it (lib/updatr/prose.ts): a subhead, a quote set apart, a byline, or text. */
function Para({ text, className }: { text: string; className: string }) {
  const b = blockOf(text);
  if (b.t === "h") return <h3 className="u-subhead mt-9 max-w-[60ch] text-[22px] leading-[1.2] tracking-[-0.01em] text-ink">{b.text}</h3>;
  if (b.t === "q") return <blockquote className="u-quote mt-6 max-w-[60ch] border-l-2 border-accent pl-4 text-[19px] leading-[1.4] text-ink">{b.text}</blockquote>;
  if (b.t === "b") return <p className="mt-2 max-w-[60ch] text-[13px] uppercase tracking-[0.08em] text-ink-soft">{b.text}</p>;
  return <p className={className}>{b.text}</p>;
}

function SourceLink({ item }: { item: Item }) {
  if (item.mock) {
    return <p className="mono mt-10 border-t border-rule pt-4 text-ink-soft">Sample entry — no source yet</p>;
  }
  if (!item.url) return null;
  // The same story's other pages, one box each, by their site's name (Marcos,
  // 8 Dec: "When a story has dupes you can have at the bottom a boxed button
  // link with the source (on the open article, not on main)").
  const others = [...new Map((item.also ?? []).filter((u) => u !== item.url).map((u) => [siteOf(u), u])).entries()].filter(([site]) => site !== item.source);
  return (
    <>
      <motion.a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        whileTap={{ scale: 0.98 }}
        transition={springs.popping}
        className="mt-10 flex items-center justify-between border-y border-rule py-4 text-[17px] font-medium"
      >
        <span>{item.reel ? "Watch on YouTube" : `Read at ${item.source}`}</span>
        <Arrow dir="out" />
      </motion.a>
      {others.length ? (
        <div className="mt-5">
          <p className="mono text-ink-soft">Also told by</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {others.map(([site, url]) => (
              <motion.a
                key={url}
                href={url}
                target="_blank"
                rel="noreferrer"
                whileTap={{ scale: 0.96 }}
                transition={springs.popping}
                className="flex items-center gap-3 border border-rule px-4 py-3 text-[15px] font-medium"
              >
                <span>{site}</span>
                <Arrow dir="out" />
              </motion.a>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

/**
 * A story's photos under its article (Marcos, 9 Dec, the photoshoots: "when
 * user opens, it displays the photos in a vertical gallery"; 10 Dec, a
 * magazine's roundup of looks: "this is the sort of post I want to see the
 * many photos it has without a third interaction of opening the source
 * website"): the rest of its photos, one under the other, edge to edge, each
 * whole, then its source. The first is the picture above, carried in from
 * its plate. `from`: where its pieces come in the article's cascade.
 */
function Gallery({ item, from, opacity }: { item: Item; from: number; opacity: MotionValue<number> }) {
  if (isShelf(item)) return <Shelf item={item} from={from} opacity={opacity} />;
  return (
    <motion.div style={{ opacity }}>
      <Cascade i={from} className="mono mt-8 flex justify-between px-5 pb-3 text-ink-soft">
        <span>{pad2(item.photos?.length ?? 1)} photos</span>
        <span>{item.source}</span>
      </Cascade>
      <div className="flex flex-col gap-[3px] border-y border-rule">
        {(item.photos ?? []).slice(1).map((src, i) => (
          <Cascade key={src} i={from + 1 + Math.min(i, 4)}>
            <GalleryPhoto src={src} alt={`${item.title}, photo ${i + 2}`} eager={i < 2} buy={buyOf(item, src)} />
          </Cascade>
        ))}
      </div>
      <div className="px-5">
        <Cascade i={from + 6}>
          <SourceLink item={item} />
        </Cascade>
      </div>
    </motion.div>
  );
}

/** A cover's Amazon page: the one the run kept (s2/magz.mjs, bookLinks), else the one its file's ISBN gives (lib/updatr/isbn.mjs). */
const buyOf = (item: Item, src: string): string | undefined => item.buy?.[src] ?? isbnLink(src) ?? undefined;

/** A books piece: two or more of its photos (after the first, the picture above) are books' covers. */
const isShelf = (item: Item) => (item.photos ?? []).slice(1).filter((src) => item.shelf?.[src] || buyOf(item, src)).length >= 2;

/**
 * A books piece's covers as a shelf (Marcos, 12 Dec, with Editor's Picks as
 * the model: "Can we have the book covers be smaller? Like this"; a cover
 * the width of the page was a page of its own). A book the run named
 * (`shelf`, s2/magz.mjs, bookShelf) is a line: its cover small, its title
 * and author beside it, the line Amazon's page for it; the covers it could
 * not name stand three to a row under them, each its own link; a photo that
 * is no book's goes under those, whole, as in any gallery. Nothing says
 * Amazon: the cover is the link (Marcos, 11 Dec: "it is embedded in the book
 * cover image").
 */
function Shelf({ item, from, opacity }: { item: Item; from: number; opacity: MotionValue<number> }) {
  const rest = (item.photos ?? []).slice(1);
  const named = rest.filter((src) => item.shelf?.[src]);
  const covers = rest.filter((src) => !item.shelf?.[src] && buyOf(item, src));
  const other = rest.filter((src) => !item.shelf?.[src] && !buyOf(item, src));
  const count = named.length + covers.length;
  return (
    <motion.div style={{ opacity }}>
      <Cascade i={from} className="mono mt-8 flex justify-between px-5 pb-3 text-ink-soft">
        <span>{pad2(count)} books</span>
        <span>{item.source}</span>
      </Cascade>
      {named.length ? (
        <ul className="border-y border-rule">
          {named.map((src, i) => {
            const book = item.shelf![src];
            const buy = buyOf(item, src);
            const line = (
              <>
                <ShelfCover src={src} alt={`${book.title}${book.author ? `, by ${book.author}` : ""}`} eager={i < 4} className="w-[64px] shrink-0" />
                <span className="min-w-0 flex-1 pt-0.5">
                  <span className="u-card block text-[22px] font-medium leading-[1.08] tracking-[-0.02em] text-ink">{book.title}</span>
                  {book.author ? <span className="mono mt-2 block text-ink-soft">{book.author}</span> : null}
                </span>
              </>
            );
            return (
              <Cascade key={src} i={from + 1 + Math.min(i, 4)} className={i ? "border-t border-rule-soft" : ""}>
                {buy ? (
                  <motion.a
                    href={buy}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${book.title}, on Amazon`}
                    whileTap={{ scale: 0.98 }}
                    transition={springs.popping}
                    className="flex items-start gap-4 px-5 py-4"
                    style={{ WebkitTapHighlightColor: "transparent" }}
                  >
                    {line}
                  </motion.a>
                ) : (
                  <div className="flex items-start gap-4 px-5 py-4">{line}</div>
                )}
              </Cascade>
            );
          })}
        </ul>
      ) : null}
      {covers.length ? (
        <div className={`grid grid-cols-3 gap-x-4 gap-y-5 px-5 py-5 ${named.length ? "" : "border-y border-rule"}`}>
          {covers.map((src, i) => (
            <Cascade key={src} i={from + 1 + Math.min(named.length + i, 5)}>
              <motion.a
                href={buyOf(item, src)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.title}, book ${named.length + i + 1}, on Amazon`}
                whileTap={{ scale: 0.96 }}
                transition={springs.popping}
                className="block"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                <ShelfCover src={src} alt={`${item.title}, book ${named.length + i + 1}`} eager={i < 6} className="w-full" />
              </motion.a>
            </Cascade>
          ))}
        </div>
      ) : null}
      {other.length ? (
        <div className="flex flex-col gap-[3px] border-b border-rule">
          {other.map((src, i) => (
            <Cascade key={src} i={from + 6}>
              <GalleryPhoto src={src} alt={`${item.title}, photo ${count + i + 2}`} eager={false} />
            </Cascade>
          ))}
        </div>
      ) : null}
      <div className="px-5">
        <Cascade i={from + 6}>
          <SourceLink item={item} />
        </Cascade>
      </div>
    </motion.div>
  );
}

/** A book's cover on the shelf: a book's shape (2:3), whole, on the page's ground; one that fails leaves the shelf. */
function ShelfCover({ src, alt, eager, className }: { src: string; alt: string; eager: boolean; className: string }) {
  const { src: picSrc, onError: picError, ref: picRef } = usePicture(src);
  if (!picSrc) return null;
  return (
    <span className={`${className} block aspect-[2/3] overflow-hidden bg-scrim`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={picRef} src={picSrc} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={picError} className="u-keep block h-full w-full object-cover" />
    </span>
  );
}

/**
 * A photo of a story's gallery; one that fails tries once through our server,
 * then leaves the gallery. A book's cover (`buy`, scripts/updatr/s2/magz.mjs,
 * bookLinks; Marcos, 11 Dec: "the cover images of the books featured in it
 * (on the post page) have the Amazon link to it") is that link, and nothing
 * else says so (Marcos, 11 Dec: "The url doesn't show, it is embedded in the
 * book cover image"): a tap on the cover opens the book on Amazon.
 */
function GalleryPhoto({ src, alt, eager, buy }: { src: string; alt: string; eager: boolean; buy?: string }) {
  const { src: picSrc, onError: picError, ref: picRef } = usePicture(src);
  if (!picSrc) return null;
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img ref={picRef} src={picSrc} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={picError} className="u-keep block h-auto w-full bg-scrim" />;
  if (!buy) return img;
  return (
    <a href={buy} target="_blank" rel="noopener noreferrer" aria-label={`${alt}, on Amazon`} className="block" style={{ WebkitTapHighlightColor: "transparent" }}>
      {img}
    </a>
  );
}
