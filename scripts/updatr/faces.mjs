/**
 * Where a picture is held (Marcos, 10 Dec: "Don't crop faces on posts"). A
 * post's plate fills its box with its picture (object-fit: cover), and a tall
 * photo in a wide plate was cut on its middle: through Anya Taylor-Joy's
 * mouth, on W Magazine's roundup of her press tour looks. Each picture the
 * run hands the issue is looked at once, from the bytes the photo check
 * already fetched (photocheck.mjs, `keep`), and the entry keeps its `focus`:
 * the point the app holds in view, 0 to 1 of the picture's width and height
 * (its object-position: components/updatr/HoldImage.tsx, Detail.tsx).
 *
 * With a face: the faces are found on the runner (faces.py: OpenCV's YuNet,
 * free, no model calls) and the focus is the middle of them all, a little
 * above it, so the head is kept with the face. A face much smaller than the
 * largest (the crowd behind a red carpet), a speck, or a doubtful one beside
 * a sure one (a shadow, a mask) doesn't count. With none: a tall
 * picture is held from its top (y 0); a wide one is centred (no focus).
 * A story's photos (a shoot's, a gallery's) are shown whole under the plate,
 * so only the plate's picture, their first, needs one.
 *
 * Never worth failing the run for: when the detector can't run (no Python,
 * no OpenCV, too slow) every picture gets the no-face rule, and a focus an
 * earlier run of the day found for the same picture stays.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "faces.py");
/** A face counts when it is at least this share of the largest face's width (the crowd behind a red carpet is smaller). */
const PEER = 0.55;
/** ...and at least this share of the picture's width (smaller is a poster on a wall, or noise). */
const SMALLEST = 0.02;
/** Where one face is this sure (YuNet's score), a doubtful one (below DOUBT) doesn't count: a shadow or a mask, not a face. */
const SURE = 0.85;
const DOUBT = 0.8;
/** How far above the faces' middle the focus sits, in face heights: forehead and hair stay in. */
const LIFT = 0.35;
/** The no-face rule for a tall picture: held from its top. */
export const TOP = Object.freeze({ x: 0.5, y: 0 });

const clamp = (v) => Math.min(1, Math.max(0, v));
const round = (v) => Math.round(clamp(v) * 1000) / 1000;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * A picture's focus from what faces.py found in it ({ w, h, faces: [[x, y,
 * w, h, score], ...] }, fractions of the picture): its faces' middle, lifted;
 * with no face, TOP for a tall picture and null for the rest.
 */
export function focusOf({ w, h, faces = [] }) {
  const sure = faces.some((f) => f[4] >= SURE);
  const real = faces.filter((f) => f[2] >= SMALLEST && (!sure || f[4] >= DOUBT));
  const widest = Math.max(0, ...real.map((f) => f[2]));
  const kept = real.filter((f) => f[2] >= PEER * widest);
  if (!kept.length) return h > w ? { ...TOP } : null;
  const x0 = Math.min(...kept.map((f) => f[0]));
  const y0 = Math.min(...kept.map((f) => f[1]));
  const x1 = Math.max(...kept.map((f) => f[0] + f[2]));
  const y1 = Math.max(...kept.map((f) => f[1] + f[3]));
  return { x: round((x0 + x1) / 2), y: round((y0 + y1) / 2 - LIFT * median(kept.map((f) => f[3]))) };
}

/**
 * The faces in these image files, found by faces.py in one go: { how, found:
 * { <file>: { w, h, faces } | null } }, or { how: null, why } when it can't
 * run. `python`: UPDATR_PYTHON, else python3.
 */
export function findFaces(files, { python = process.env.UPDATR_PYTHON || "python3", ms = 240000 } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const end = (v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(v);
    };
    let child;
    try {
      child = spawn(python, [SCRIPT], { stdio: ["pipe", "pipe", "pipe"] });
    } catch (err) {
      return resolve({ how: null, why: err instanceof Error ? err.message : String(err) });
    }
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      end({ how: null, why: `no answer in ${ms / 1000} s` });
    }, ms);
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => end({ how: null, why: e.code === "ENOENT" ? `no ${python}` : e.message }));
    child.on("close", (code) => {
      if (code !== 0) return end({ how: null, why: err.trim().split("\n").pop() || `exit ${code}` });
      try {
        const got = JSON.parse(out);
        end(got && typeof got.found === "object" ? got : { how: null, why: "no answer" });
      } catch {
        end({ how: null, why: "unreadable answer" });
      }
    });
    child.stdin.on("error", () => {});
    child.stdin.end(JSON.stringify(files));
  });
}

/**
 * The lists with each picture's focus: `which(e)`, the entries to look at
 * (the run's own); `checker`, the run's photo checker, made with `keep`.
 */
export async function withFocus(lists, { checker, which = () => true, faces = findFaces, log = console.log }) {
  const mine = lists.flat().filter((e) => which(e) && !e.mock && e.image);
  const checked = new Map();
  for (const e of mine) if (!checked.has(e.image)) checked.set(e.image, await checker.known(e.image));
  const files = [...new Set([...checked.values()].map((r) => r?.file).filter(Boolean))];
  const seen = files.length ? await faces(files) : { how: "none", found: {} };
  const tally = { face: 0, top: 0, centred: 0, kept: 0 };
  const place = (e) => {
    if (!which(e) || e.mock || !e.image) return e;
    const r = checked.get(e.image);
    const got = r?.file && seen.found ? seen.found[r.file] : null;
    let focus;
    if (got) focus = focusOf(got);
    else if (e.focus) {
      // Not looked at this run (the detector didn't run, or the picture won't decode): what was found stays.
      tally.kept++;
      return e;
    } else focus = r?.size && r.size.h > r.size.w ? { ...TOP } : null;
    if (!focus) tally.centred++;
    else if (focus.x === TOP.x && focus.y === TOP.y) tally.top++;
    else tally.face++;
    if (focus) return { ...e, focus };
    const { focus: old, ...rest } = e;
    void old;
    return rest;
  };
  const out = lists.map((list) => list.map(place));
  log(
    seen.how
      ? `faces (${seen.how}): ${tally.face} of ${mine.length} pictures held by their faces, ${tally.top} tall ones from the top, ${tally.centred} centred${tally.kept ? `, ${tally.kept} as before` : ""}`
      : `faces: skipped (${seen.why}); ${tally.top} tall pictures held from the top, ${tally.centred} centred${tally.kept ? `, ${tally.kept} as before` : ""}`,
  );
  return out;
}
