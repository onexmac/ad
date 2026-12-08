"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FlapText } from "@/components/noticss/b/Flap";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import { LAB } from "@/lib/updatr/lab";

/*
 * A new version (Marcos, 8 Dec: "App fades into black and a rectangle button
 * that says reload new version when there's a new Eva push"). The app asks the
 * site which version is live (app/(updatr)/kit/updatr/version) a few seconds
 * after it opens, whenever it comes back on screen or online, and every few
 * minutes while it is on screen. When the live one is newer than the one
 * running, a push changed the app: the screen fades into black and a
 * rectangle comes up in the middle, its words flapping in, and a tap on it
 * reloads. An edition (content) leaves the version as it is, so it never
 * asks. A lab has no site to ask: eva01's bench raises it (`NEW_VERSION`).
 */

/** The bench's event: show the new-version screen as if a push had landed. */
export const NEW_VERSION = "updatr:new-version";

const CHECK_MS = 5 * 60 * 1000;
const FIRST_MS = 4000;
/** The rectangle comes up once the black is nearly whole; its words flap in once it has. */
const KEY_DELAY = 0.55;
const WORDS_MS = 900;

/** Is version `a` newer than `b` (x.y.z)? */
function newer(a: string, b: string) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return false;
}

export function NewVersion({ version }: { version: string }) {
  const [live, setLive] = useState<string | null>(null);

  useEffect(() => {
    if (LAB !== "app" || !version) return;
    let gone = false;
    let asking = false;
    const ask = async () => {
      if (gone || asking || document.visibilityState !== "visible") return;
      asking = true;
      try {
        const r = await fetch(`/kit/updatr/version?at=${Date.now()}`, { cache: "no-store" });
        const v = r.ok ? ((await r.json()) as { version?: unknown }).version : null;
        if (!gone && typeof v === "string" && newer(v, version)) setLive(v);
      } catch {
        // Offline, or the site mid-deploy: the next look asks again.
      } finally {
        asking = false;
      }
    };
    const onShow = () => {
      if (document.visibilityState === "visible") void ask();
    };
    const first = window.setTimeout(ask, FIRST_MS);
    const every = window.setInterval(ask, CHECK_MS);
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("online", onShow);
    return () => {
      gone = true;
      window.clearTimeout(first);
      window.clearInterval(every);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("online", onShow);
    };
  }, [version]);

  useEffect(() => {
    const bench = () => setLive("bench");
    window.addEventListener(NEW_VERSION, bench);
    return () => window.removeEventListener(NEW_VERSION, bench);
  }, []);

  return <AnimatePresence>{live ? <Reload key="reload" /> : null}</AnimatePresence>;
}

function Reload() {
  const [words, setWords] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setWords("Reload new version"), WORDS_MS);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="A new version of Updatr"
      className="u-new-version fixed inset-0 z-[100] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
    >
      <motion.button
        type="button"
        onClick={() => {
          haptic.select();
          window.location.reload();
        }}
        className="u-new-version-key mono flex h-12 min-w-[200px] items-center justify-center px-5"
        initial={{ opacity: 0, scale: 0.82, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        whileTap={{ scale: 0.96 }}
        transition={{ ...springs.popping, delay: KEY_DELAY }}
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <FlapText text={words} />
      </motion.button>
    </motion.div>
  );
}
