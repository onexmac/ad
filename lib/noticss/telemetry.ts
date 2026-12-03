"use client";

import { useEffect } from "react";

/*
 * What happened before Noticss went away (1.3.2). A page that reloads by
 * itself is the browser's doing: iOS ends a tab's process when it uses too
 * much memory, in use or in the background, and Safari opens the page again.
 * No event fires as it goes, so this keeps a running note in the tab's
 * sessionStorage (which outlives the process): a heartbeat, whether the page
 * was in view, what it held (elements, photos and the memory their pixels
 * take), and the last few things the reader did. A page that leaves normally
 * marks the note clean. The next load in the same tab finds a note that isn't
 * clean, and sends it: "killed", and whether it was in view.
 *
 * Errors the page throws are sent as they happen. Everything goes to
 * /kit/noticss/telemetry (kept in Upstash, read by the workflow: `report: yes`).
 * No reader id, nothing typed: the device, the app's state and the crumbs.
 */

const KEY = "noticss.tel.v1";
const BEAT_MS = 5000;
const CRUMBS = 25;
const MAX_ERRORS = 5;

type Stats = { nodes: number; imgs: number; photoMB: number; heapMB: number | null; upS: number };
type Note = {
  start: number;
  beat: number;
  visible: boolean;
  /** When it last went out of view (ms since epoch), if it is out of view. */
  hiddenAt: number | null;
  clean: boolean;
  stats: Stats | null;
  /** The most photo memory seen in this life of the page. */
  peakMB: number;
  crumbs: [number, string][];
};

let note: Note | null = null;
let errors = 0;

const read = (): Note | null => {
  try {
    const s = sessionStorage.getItem(KEY);
    return s ? (JSON.parse(s) as Note) : null;
  } catch {
    return null;
  }
};
const save = () => {
  if (!note) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(note));
  } catch {}
};

function stats(): Stats {
  let px = 0;
  for (const i of Array.from(document.images)) if (i.complete && i.naturalWidth) px += i.naturalWidth * i.naturalHeight;
  const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  return {
    nodes: document.getElementsByTagName("*").length,
    imgs: document.images.length,
    photoMB: Math.round((px * 4) / 1e6),
    heapMB: mem ? Math.round(mem.usedJSHeapSize / 1e6) : null,
    upS: Math.round(performance.now() / 1000),
  };
}

function device() {
  const nav = navigator as Navigator & { standalone?: boolean; deviceMemory?: number };
  return {
    ua: navigator.userAgent,
    screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`,
    standalone: !!nav.standalone || matchMedia("(display-mode: standalone)").matches,
    memGB: nav.deviceMemory ?? null,
    page: location.pathname,
  };
}

function send(kind: string, body: Record<string, unknown>) {
  try {
    const text = JSON.stringify({ kind, ...device(), ...body });
    void fetch("/kit/noticss/telemetry", { method: "POST", body: text, keepalive: text.length < 60_000, headers: { "content-type": "application/json" } }).catch(() => {});
  } catch {}
}

/** One line of what the reader did, kept with the note. */
export function crumb(text: string) {
  if (!note) return;
  note.crumbs.push([Math.round(performance.now() / 1000), text.slice(0, 120)]);
  if (note.crumbs.length > CRUMBS) note.crumbs.splice(0, note.crumbs.length - CRUMBS);
  save();
}

function beat() {
  if (!note) return;
  const s = stats();
  note.beat = Date.now();
  note.visible = document.visibilityState === "visible";
  note.stats = s;
  note.peakMB = Math.max(note.peakMB, s.photoMB);
  save();
}

let users = 0;
let stop: (() => void) | null = null;

function start() {
  const before = read();
  const nav = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type ?? "unknown";
  if (before && !before.clean) {
    const now = Date.now();
    send("killed", {
      nav,
      wasVisible: before.visible,
      ranS: Math.round((before.beat - before.start) / 1000),
      gapS: Math.round((now - before.beat) / 1000),
      hiddenForS: before.hiddenAt ? Math.round((before.beat - before.hiddenAt) / 1000) : null,
      stats: before.stats,
      peakMB: before.peakMB,
      crumbs: before.crumbs,
    });
  }
  note = { start: Date.now(), beat: Date.now(), visible: document.visibilityState === "visible", hiddenAt: null, clean: false, stats: null, peakMB: 0, crumbs: [] };
  crumb(`start (${nav})`);
  beat();

  const timer = window.setInterval(() => {
    if (document.visibilityState === "visible") beat();
  }, BEAT_MS);
  const onVisibility = () => {
    if (!note) return;
    const hidden = document.visibilityState === "hidden";
    note.hiddenAt = hidden ? Date.now() : null;
    crumb(hidden ? "hidden" : "shown");
    beat();
  };
  const onHide = () => {
    if (!note) return;
    note.clean = true;
    beat();
  };
  const onShow = (e: PageTransitionEvent) => {
    if (!note || !e.persisted) return;
    note.clean = false;
    crumb("back from cache");
    beat();
  };
  const onError = (e: ErrorEvent) => {
    if (errors++ >= MAX_ERRORS) return;
    send("error", { message: String(e.message).slice(0, 500), where: `${e.filename}:${e.lineno}:${e.colno}`, stack: String(e.error?.stack ?? "").slice(0, 2000), stats: stats(), crumbs: note?.crumbs ?? [] });
  };
  const onRejection = (e: PromiseRejectionEvent) => {
    if (errors++ >= MAX_ERRORS) return;
    const r = e.reason as { message?: string; stack?: string } | undefined;
    send("rejection", { message: String(r?.message ?? r).slice(0, 500), stack: String(r?.stack ?? "").slice(0, 2000), stats: stats(), crumbs: note?.crumbs ?? [] });
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onHide);
  window.addEventListener("pageshow", onShow);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onHide);
    window.removeEventListener("pageshow", onShow);
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
    // Leaving the app's page inside the portal is a normal exit.
    if (note) {
      note.clean = true;
      save();
    }
  };
}

/** Keeps the note while mounted (off in the artifact, which has no portal to send to). */
export function useTelemetry(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (users++ === 0) stop = start();
    return () => {
      if (--users === 0) {
        stop?.();
        stop = null;
      }
    };
  }, [on]);
}
