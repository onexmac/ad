"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { isLoaded } from "@/components/loading/gate";
import { BENCH, LAB } from "@/lib/updatr/lab";
import { MONTHS } from "@/lib/updatr/format";
import {
  clearFresh,
  dismissFresh,
  editionNewer,
  freshFor,
  goFresh,
  markFreshFor,
  setFresh,
  useFresh,
  versionNewer,
  type Fresh,
  type Stamp,
} from "@/lib/updatr/fresh";
import { Mark } from "./Mark";
import { Updating, runUpdate } from "./Updating";

/*
 * A newer Updatr (Marcos, 8 Dec: "The new edition detection is not working,
 * look how we did it at The Cubes; app checks server"). The app asks the site
 * what it carries (app/(updatr)/kit/updatr/version: its version and its newest
 * edition) as it opens, whenever it comes back on screen or online, and every
 * few minutes while it is on screen. An edition is content, but every
 * edition's commit builds the site again, so a new edition is news as much as
 * a push is.
 *
 * As it opens, behind the loading screen, an old page reloads at once and
 * nothing is asked (The Cubes does the same), once for the same news. Later,
 * the call: the screen slowly goes black (two seconds), then, out of a slow
 * fade, growing, the app's red square with its arrow, NEW EDITION over a red
 * line, and DISMISS over a grey one (Marcos's picture of a launcher's clock:
 * wide-set capitals over a long line, the second line grey). The red line
 * loads it (components/updatr/Updating.tsx); Dismiss, or a swipe any way at
 * any moment, even before the black is whole, lets it go, and the menu's
 * square turns red with the arrow until the reader updates from it
 * (components/updatr/BottomBar.tsx).
 *
 * A lab has no site to ask: the bench (eva01, eva05) raises it
 * (`NEW_VERSION`), and those labs open as if a new edition had landed while
 * they were being read (`LAB_NEWS_MS` after they open).
 */

/** The bench's event: show the call as if a new edition had landed. */
export const NEW_VERSION = "updatr:new-version";

const CHECK_MS = 5 * 60 * 1000;
/**
 * eva01 has a new edition (Marcos, 8 Dec: "Can you put Eva01 to behave like
 * if it had a new edition so I can see the ux?"): every time it opens, this
 * long after (a lab has no loading screen to wait for), the news lands, as the
 * site's check would bring it mid-read. Updated once, it has it; the colophon's bench key
 * raises it again.
 */
const LAB_NEWS_MS = 4000;
/** The black comes in this slowly (s). */
const DARK_S = 2;
/** Called from the menu's key, the black comes in this quickly (s); the pieces keep their pace. */
const DARK_CALLED_S = 0.6;
/** Then the pieces, each out of a fade, growing, one after the other (s). */
const PIECES_AT = 0.95;
const PIECE_STEP = 0.16;
const PIECE = { duration: 1.15, ease: [0.22, 1, 0.36, 1] as const };
/** A swipe this far, or this fast, lets the call go. */
const AWAY_PX = 72;
const AWAY_SPEED = 0.5; // px/ms

const RUN: Record<string, string> = { morning: "Morning", refresh: "Refresh", full: "Evening" };

function captionOf(f: Fresh) {
  const e = f.edition;
  const when = e?.date ? `${e.date.slice(8, 10)} ${MONTHS[Number(e.date.slice(5, 7)) - 1]}` : null;
  const parts = e ? [RUN[e.run ?? "morning"] ?? "Edition", when, `Nº${e.week}`] : [];
  if (f.version) parts.push(`Updatr ${f.version}`);
  return parts.filter(Boolean).join(" · ");
}

export function NewVersion({ version, edition }: { version: string; edition?: Stamp }) {
  const { fresh, dismissed, called } = useFresh();
  const [going, setGoing] = useState(false);
  const mine = useRef({ version, edition });
  useEffect(() => {
    mine.current = { version, edition };
  });

  useEffect(() => {
    if (LAB !== "app" || !version) return;
    let gone = false;
    let asking = false;
    const ask = async () => {
      if (gone || asking || document.visibilityState !== "visible") return;
      asking = true;
      try {
        const r = await fetch(`/kit/updatr/version?at=${Date.now()}`, { cache: "no-store" });
        const site = r.ok ? ((await r.json()) as { version?: unknown; edition?: Stamp | null }) : null;
        if (gone || !site) return;
        const { version: v0, edition: e0 } = mine.current;
        const v = typeof site.version === "string" && versionNewer(site.version, v0) ? site.version : undefined;
        const e = site.edition && e0 && editionNewer(e0, site.edition) ? site.edition : undefined;
        if (!v && !e) return clearFresh();
        const key = `${site.version}|${site.edition?.updatedAt ?? ""}`;
        // Opened old: behind the loading screen it simply loads again, once for the same news.
        if (!isLoaded() && freshFor() !== key) {
          markFreshFor(key);
          return goFresh();
        }
        setFresh({ ...(v ? { version: v } : {}), ...(e ? { edition: e } : {}), key });
      } catch {
        // Offline, or the site mid-deploy: the next look asks again.
      } finally {
        asking = false;
      }
    };
    const onShow = () => {
      if (document.visibilityState === "visible") void ask();
    };
    void ask();
    const every = window.setInterval(ask, CHECK_MS);
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("online", onShow);
    return () => {
      gone = true;
      window.clearInterval(every);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("online", onShow);
    };
  }, [version]);

  // The bench: a new edition, as the site would say it, written now.
  useEffect(() => {
    const bench = () => {
      const e = mine.current.edition;
      const now = new Date().toISOString();
      setGoing(false);
      setFresh({
        edition: { year: e?.year ?? 2026, week: e?.week ?? 50, date: now.slice(0, 10), run: "refresh", updatedAt: now },
        key: `bench-${now}`,
      });
    };
    window.addEventListener(NEW_VERSION, bench);
    return () => window.removeEventListener(NEW_VERSION, bench);
  }, []);

  // The bench's labs (eva01, eva05) open with a new edition out: the news lands a moment into the read.
  useEffect(() => {
    if (!BENCH) return;
    const t = window.setTimeout(() => window.dispatchEvent(new Event(NEW_VERSION)), LAB_NEWS_MS);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <>
      <Updating />
      {fresh && !dismissed && !going ? (
        <Call key={fresh.key} fresh={fresh} dark={called ? DARK_CALLED_S : DARK_S} onGo={() => void runUpdate(true)} onGone={() => setGoing(true)} onDismiss={dismissFresh} />
      ) : null}
    </>
  );
}

/** A piece of the call: out of a fade, growing from its left, in its turn. */
function Piece({ i, at, className, children }: { i: number; at: number; className?: string; children?: React.ReactNode }) {
  return (
    <motion.span
      className={`block origin-left ${className ?? ""}`}
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ ...PIECE, delay: at + i * PIECE_STEP }}
    >
      {children}
    </motion.span>
  );
}

/** A line under a word: drawn from its left, in its turn. */
function Line({ i, at, className }: { i: number; at: number; className: string }) {
  return (
    <motion.span
      aria-hidden
      className={`block h-[2px] origin-left ${className}`}
      initial={{ scaleX: 0, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 1 }}
      transition={{ scaleX: { duration: 1.3, ease: [0.65, 0, 0.35, 1], delay: at + i * PIECE_STEP }, opacity: { duration: 0.3, delay: at + i * PIECE_STEP } }}
    />
  );
}

function Call({ fresh, dark, onGo, onGone, onDismiss }: { fresh: Fresh; dark: number; onGo: () => void; onGone: () => void; onDismiss: () => void }) {
  // The pieces come in as far into the black as ever, at their own pace.
  const at = PIECES_AT * (dark / DARK_S);
  const veil = useMotionValue(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const words = useMotionValue(1);
  const drag = useRef<{ id: number; x: number; y: number; t: number; vx: number; vy: number; on: boolean; veil: number } | null>(null);
  const swallow = useRef(false);
  const leaving = useRef(false);

  useEffect(() => {
    const a = animate(veil, 1, { duration: dark, ease: [0.45, 0, 0.2, 1] });
    return () => a.stop();
  }, [veil, dark]);

  /** Let it go: the words carry on the way they were pushed, and the black goes with them. */
  const leave = (dx = 0, dy = 0) => {
    if (leaving.current) return;
    leaving.current = true;
    haptic.select();
    veil.stop();
    const d = Math.hypot(dx, dy) || 1;
    const out = { type: "spring" as const, stiffness: 220, damping: 30 };
    if (dx || dy) {
      animate(x, (dx / d) * 220, out);
      animate(y, (dy / d) * 220, out);
    }
    animate(words, 0, { duration: 0.28, ease: [0.4, 0, 1, 1] });
    animate(veil, 0, { duration: 0.42, ease: [0.4, 0, 0.6, 1] }).then(onDismiss);
  };

  /** Load it: the update screen comes in under the call, black at once, and the call's words fade off it. */
  const go = () => {
    if (leaving.current) return;
    leaving.current = true;
    haptic.select();
    onGo();
    animate(words, 0, { duration: 0.32, ease: [0.4, 0, 1, 1] }).then(onGone);
  };

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current || leaving.current) return;
    swallow.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0, on: false, veil: veil.get() };
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.hypot(dx, dy) < 8) return;
      // A swipe, even while the black is still coming in: it stops where it is and goes with the finger.
      g.on = true;
      swallow.current = true;
      veil.stop();
      g.veil = veil.get();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    const now = performance.now();
    const dt = Math.max(1, now - g.t);
    g.vx = (dx - x.get()) / dt;
    g.vy = (dy - y.get()) / dt;
    g.t = now;
    x.set(dx);
    y.set(dy);
    const d = Math.hypot(dx, dy);
    words.set(1 - Math.min(1, d / 220));
    veil.set(g.veil * (1 - Math.min(1, d / 280)));
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    if (!g.on) return;
    const d = Math.hypot(x.get(), y.get());
    if (d > AWAY_PX || Math.hypot(g.vx, g.vy) > AWAY_SPEED) return leave(x.get() || g.vx, y.get() || g.vy);
    const back = { type: "spring" as const, stiffness: 300, damping: 30 };
    animate(x, 0, back);
    animate(y, 0, back);
    animate(words, 1, back);
    animate(veil, 1, { duration: dark * (1 - veil.get()), ease: [0.45, 0, 0.2, 1] });
  };

  const title = fresh.edition ? "New edition" : "New version";
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${title}. ${captionOf(fresh)}`}
      className="u-call fixed inset-0 z-[101]"
      style={{ touchAction: "none" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        if (!swallow.current) return;
        swallow.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <motion.div className="u-call-ground absolute inset-0" style={{ opacity: veil }} />
      <motion.div className="u-call-words absolute" style={{ x, y, opacity: words }}>
        <button type="button" onClick={go} className="block w-full text-left" style={{ WebkitTapHighlightColor: "transparent" }}>
          <Piece i={0} at={at} className="u-call-mark tone-accent">
            <Mark />
          </Piece>
          <Piece i={1} at={at} className="u-call-title mt-[26px]">
            {title}
          </Piece>
          <Line i={2} at={at} className="u-call-line mt-[14px] w-full" />
          <Piece i={3} at={at} className="u-call-caption mt-[12px]">
            {captionOf(fresh)}
          </Piece>
        </button>
        <button type="button" onClick={() => leave()} className="mt-[64px] block w-full text-left" style={{ WebkitTapHighlightColor: "transparent" }}>
          <Piece i={4} at={at} className="u-call-dismiss">
            Dismiss
          </Piece>
          <Line i={5} at={at} className="u-call-line-soft mt-[14px] w-[58%]" />
        </button>
      </motion.div>
    </motion.div>
  );
}
