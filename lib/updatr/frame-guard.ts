import { frameSteps } from "motion/react";

/*
 * Every animation in Updatr runs on motion's one frame loop: springs, the
 * pieces' entrances and leavings, the scroll-linked values. A callback that
 * throws inside that loop stops it for good (motion-dom's batcher marks the
 * frame as still running and never schedules another), and the whole issue
 * freezes wherever it was that frame. Marcos, 10 Dec: "There's a bug when
 * changing page the box that ought to get bigger at the end gets stuck small
 * and faded": the page had started to leave, its picture was half out and its
 * rail gone, and nothing moved again.
 *
 * The guard wraps each callback the loop is given, so one that throws is
 * reported and the loop runs on. Each wrapper is made once per callback and
 * kept, so motion's own bookkeeping (a callback queued once a frame, cancelled
 * by the same reference, kept alive across frames) works as before. What
 * threw is kept on this device, the last few, for eva01's bench to show.
 */

type Callback = (data: unknown) => void;
type Step = {
  schedule: (callback: Callback, keepAlive?: boolean, immediate?: boolean) => Callback;
  cancel: (callback: Callback) => void;
};

/** What threw: when, its message, and the first line of where. */
export type FrameError = { at: number; message: string; where: string };

const KEY = "updatr.frameErrors";
const KEEP = 5;
const wrapped = new WeakMap<Callback, Callback>();
const wrappers = new WeakSet<Callback>();
let installed = false;

/** The errors the guard has caught on this device, newest first. */
export function frameErrors(): FrameError[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function report(error: unknown) {
  const e = error instanceof Error ? error : new Error(String(error));
  const where = (e.stack ?? "").split("\n").find((l) => l.includes("@") || l.trim().startsWith("at ")) ?? "";
  try {
    localStorage.setItem(KEY, JSON.stringify([{ at: Date.now(), message: e.message, where: where.trim().slice(0, 160) }, ...frameErrors()].slice(0, KEEP)));
  } catch {}
  // Still seen in the console, without stopping anything.
  if (typeof window.reportError === "function") window.reportError(e);
  else console.error(e);
}

function guard(callback: Callback): Callback {
  if (wrappers.has(callback)) return callback;
  let wrapper = wrapped.get(callback);
  if (!wrapper) {
    wrapper = (data) => {
      try {
        callback(data);
      } catch (error) {
        report(error);
      }
    };
    wrapped.set(callback, wrapper);
    wrappers.add(wrapper);
  }
  return wrapper;
}

/** Put the guard on motion's frame loop, once, in the browser. */
export function guardFrames() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  for (const step of Object.values(frameSteps as unknown as Record<string, Step>)) {
    const schedule = step.schedule;
    const cancel = step.cancel;
    step.schedule = (callback, keepAlive, immediate) => {
      schedule(guard(callback), keepAlive, immediate);
      return callback;
    };
    step.cancel = (callback) => cancel(wrapped.get(callback) ?? callback);
  }
}
