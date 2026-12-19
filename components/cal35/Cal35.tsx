"use client";
/* eslint-disable react-hooks/purity, react-hooks/refs, react-hooks/preserve-manual-memoization --
   The clock and the ids (Date.now, uid) are read in event handlers; the compiler sees them through the menu's
   items, which are built in render but only run on a tap. */
// Cal35: a calculator on an open canvas (Tydlig's model), reading Adelante's data with its metadata (the babychain).
//
//   tap            a number to edit it; a result to pick it (an operator then makes a linked line below);
//                  empty canvas to start a line there
//   drag           a number or a result onto a line (or empty canvas) to link it, an arrow following the finger;
//                  the = to move its line. Lines sit on a grid of rows and never overlap: one that grows pushes
//                  its neighbour down a row, one that lands where another is takes the nearest free row.
//   press & hold   a number or a result: the menu
//   double-tap     empty canvas: the menu (search, snap). The first tap acts at once; the second upgrades it.
//   the keypad     Calcbot's: slide it left for more keys (₡, $, ⇄, √, x², %, π…); swipe it right for the tape, the
//                  latest results and AD numbers, newest at the foot, a search bar under them.
//   Deslizar       (the menu, on a number) Tydlig's slider: drag along it and the number and all that reads from
//                  it move with the finger; one entry goes on the chain when it's let go.
//
// Smooth (Losa Flotante): nothing that follows a finger goes through React state. Drags write motion values
// (the line's x/y, the arrow, the bar's pull); React hears once at the start and once at the end. Lines are
// memoized and only those near the screen are mounted; flaps write their text without renders. Saves wait for
// the hand to stop and for the browser to be idle. Telemetry (lib/cal35/telemetry.ts) counts the frames of
// every gesture, so a jitter shows as a number, not a hunch.
//
// Snaps: Snap in the menu takes one corner where the menu opened; a double-tap sets the other. What's inside
// becomes a folder. It is live but never updates in the background: opening it is the update, and what changed
// flaps in down the links. Edits by someone other than a version's author fork it inside the folder.
import { memo, Profiler, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Vvt, useVvvCorner } from "@/components/vvv/Vvv";
import { watchVvvCut } from "@/components/vvv/measure";
import { Flap, setQuiet } from "./Flap";
import { currencies, depths, draftValue, fmt, fmtCur, inputsOf, results, TC, uid, wantsValue, type Cur, type Line, type Op, type Tok } from "@/lib/cal35/engine";
import { append, head, pack, unpack, verify, WHY_ES, type Chain } from "@/lib/cal35/chain";
import * as sys from "@/lib/cal35/system";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import * as tm from "@/lib/cal35/telemetry";
import { track, type Track } from "@/lib/cal35/track";
import { presupuesto, seal as sealBook, type Book } from "@/lib/cal35/sheet/book";
import { driftOf, useBook } from "./sheet/state";
import { FormulaBar, HojaBody, sheetKey } from "./sheet/Phone";
import { Dots, MoreMenu, PAGE_NAMES, SwEdit, SwPage, useSwipr, type PageId } from "./sheet/Swipr";

type Caps = Record<string, sys.Capture>;
type Space = { lines: Line[]; caps: Caps; chains: Record<string, Chain> };
/** A snap's version. In a container from AD: `tag` ("original", "18 dic", "1. 18 dic"); `sealed` once its maker
 *  leaves it (an edit after that is a new version); `archived` instead of ever being deleted; `locked`: when its AD
 *  numbers were held at their value (the sources go on changing in AD). */
type Version = Space & { id: string; who: string; t: number; parent?: string; tag?: string; sealed?: boolean; archived?: { t: number; why: "archived" | "merged" }; locked?: number };
/** A snap: a folder on the canvas. `ad`: a container from AD (a presupuesto), opened from its numbers, never drawn
 *  on the canvas; `current`, the version new work reads from. */
type Snap = { id: string; name: string; x: number; y: number; owner: string; versions: Version[]; chain: Chain; ad?: { model: string }; current?: string };
/** The tape: what was closed with =, and what came from AD (the company's system), newest last. `line`: where it lives, while it does. */
type Tape = { id: string; t: number; expr: string; v: number; cur?: Cur; label?: string; src: "Cal35" | "AD"; line?: string };
type Doc = Space & { snaps: Snap[]; tape: Tape[] };

type Target =
  | { kind: "tok"; line: string; tok: string }
  | { kind: "result"; line: string }
  | { kind: "snap"; snap: string }
  | { kind: "empty" };
type Menu = { ax: number; at: number; ab: number; cx: number; cy: number; target: Target };
type Item = { label: string; icon?: ReactNode; word?: boolean; act: () => void; tone?: "danger" };
type Sheet =
  | { kind: "search"; cx?: number; cy?: number; text: string }
  | { kind: "log"; node: string; title: string; snap?: string }
  | { kind: "label"; line: string; text: string }
  | null;

const STORE = "cal35.doc";
/** eva04, folded: the calculator key 12 px in from the card's lower right corner (28): harmonics(28, 12, 12) = 16. */
const CALC_CORNER = "16px";
/** eva04 b: the keypad's band, what stays in the frame when the keys go down (cal35.css .cal-kgrip). */
const BAND = 28;
const H = 68; // a line's pitch on the canvas
const EMPTY: Doc = { lines: [], caps: {}, chains: {}, snaps: [], tape: [] };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/** `lab`: the Eva this build is (its label). `inverted`: the canvas as a card on black and the numpad under it on
 *  the black, dark keys (eva04's trial, after an iOS reply sheet over its keyboard). */
/** `hoja`: open straight on the presupuesto's sheet, full or streamlined (the sheet's own artifacts). */
export function Cal35({ bench = true, lab = "eva01", inverted = false, hoja: hojaStart }: { bench?: boolean; lab?: string; inverted?: boolean; hoja?: "full" | "lite" }) {
  const [doc, setDoc] = useState<Doc>(EMPTY);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<{ snap: string; version: string } | null>(null);
  const [who, setWho] = useState("Marcos");
  // ----- the presupuesto as a sheet (components/cal35/sheet): one book per house model, kept on the device -----
  const [books, setBooks] = useState<Record<string, Book>>({});
  const [hojaM, setHojaM] = useState<string | null>(null);
  const [hojaForm, setHojaForm] = useState<"full" | "lite">(() => {
    if (hojaStart) return hojaStart;
    try { return typeof window !== "undefined" && localStorage.getItem("cal35.hojaform") === "lite" ? "lite" : "full"; } catch { return "full"; }
  });
  const [epoch, setEpoch] = useState(0);
  const [typing, setTyping] = useState(false); // words being written with the phone's own keyboard (a cell, a name)
  const txt = useRef<HTMLInputElement>(null);
  // the swipr: the keyboards and menus under the hoja, their order and which show (./sheet/Swipr.tsx)
  const sw = useSwipr(hojaForm);
  const [swAt, setSwAt] = useState(0);
  const [swEdit, setSwEdit] = useState(false);
  const [more, setMore] = useState<{ bottom: number; max: number } | null>(null);
  const [spare] = useState(() => presupuesto("burgos")); // the hook needs a book while none is open
  const hojaBook = hojaM ? books[hojaM] : undefined;
  const hoja = useBook(hojaBook ?? spare, (b) => setBooks((x) => ({ ...x, [b.model]: b })), who, { onlyMain: hojaForm === "lite", epoch });
  const drift = useMemo(() => driftOf(hoja), [hoja.ver, epoch]); // eslint-disable-line react-hooks/exhaustive-deps
  // the line being written; `tok` the number being edited, `draft` its text, `fresh` until the first key replaces it
  const [active, setActive] = useState<{ line: string; tok?: string; draft?: string; fresh?: boolean } | null>(null);
  const [picked, setPicked] = useState<string | null>(null); // a result picked for linking
  const [menu, setMenu] = useState<Menu | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [snapping, setSnapping] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  // `src`: what a link would read (a line's result, or one number); `sx, sy`: where its arrow starts
  // where the finger is goes to motion values (dragX/Y), never to state: React hears a drag start and end, no frame between
  const [drag, setDrag] = useState<{ kind: "result" | "move"; line: string; src: string; ox: number; oy: number; sx: number; sy: number } | null>(null);
  const [linking, setLinking] = useState<{ src: string; line: string; sx: number; sy: number; moved?: boolean } | null>(null); // the menu's arrow: tap where the link goes
  const dragX = useMotionValue(0), dragY = useMotionValue(0);
  const ghostY = useTransform(dragY, (v) => v - 58);
  // each mounted line's position, as motion values: a moved line follows the finger without a render
  const places = useRef(new Map<string, { x: MotionValue<number>; y: MotionValue<number> }>());
  const place = useCallback((id: string, mv: { x: MotionValue<number>; y: MotionValue<number> } | null) => { if (mv) places.current.set(id, mv); else places.current.delete(id); }, []);
  const [slider, setSlider] = useState<{ line: string; tok: string; v0: number } | null>(null); // Tydlig's slider on one number
  const widths = useRef(new Map<string, number>()); // each line's last measured width: lines off screen aren't mounted
  // Inverted: the canvas card's foot is the handle. The keypad lies still under it; the finger moves the foot down
  // over the keys (folded: the card fills the screen) or up off them. `lift`: how far it is down, 0 open.
  const lift = useMotionValue(0);
  const cardFoot = useTransform(lift, (v) => -v);
  const footG = useRef<{ y0: number; l0: number; tr: Track; moved: boolean } | null>(null);
  // the keypad recedes as the foot comes down: a touch smaller, a touch fainter, never gone; on a spring of its own
  // behind the foot, so it gives a little after the finger, both ways
  const barHeight = useMotionValue(300);
  const covered = useTransform(() => Math.max(0, Math.min(1, lift.get() / Math.max(1, barHeight.get() + 2))));
  const recede = useSpring(covered, { stiffness: springs.popping.stiffness, damping: springs.popping.damping, mass: springs.popping.mass });
  const keysScale = useTransform(recede, (p) => 1 - 0.08 * p);
  const keysFade = useTransform(recede, (p) => 1 - 0.5 * p);
  const footSkip = useRef(false);
  const kbWas = useRef(false);
  // eva04's two handles, side by side on the bench (Marcos, 18 Dec: "an abc and b has the inverted handle approach"):
  //   a: the card's foot is the handle; it comes down over the keys, which lie still and recede.
  //   b: inverted, the handle is the keypad's: a band on its top. The keys slide down out of the frame, all but that
  //      band, and the card's foot rides down on them; the band stays to be grabbed back.
  const [handle, setHandle] = useState<"a" | "b">(() => {
    try { return typeof window !== "undefined" && localStorage.getItem("cal35.handle") === "b" ? "b" : "a"; } catch { return "a"; }
  });
  const swapHandle = () => {
    const h = handle === "a" ? "b" : "a";
    try { localStorage.setItem("cal35.handle", h); } catch {}
    setHandle(h);
  };
  const [delays, setDelays] = useState<Map<string, number>>(new Map());
  const [toast, setToast] = useState<string | null>(null);
  const [folded, setFolded] = useState(false); // the keypad pulled down out of the way
  const [page, setPage] = useState(1); // Calcbot's keypad: 0 the tape, 1 the keys, 2 more keys
  const barH = useRef(300);
  const [clip, setClip] = useState<{ v: number; line?: string } | null>(null); // Copy, then Paste on empty canvas
  const [late, setLate] = useState(0);
  // the cascade's stagger holds for one update, then every change lands at once again
  useEffect(() => {
    if (!delays.size) return;
    const t = window.setTimeout(() => setDelays(new Map()), 4000);
    return () => clearTimeout(t);
  }, [delays]);

  // ----- the space on screen: the canvas, or an open snap's version -----
  const snapOpen = open ? doc.snaps.find((s) => s.id === open.snap) : undefined;
  const version = snapOpen?.versions.find((v) => v.id === open!.version);
  const space: Space = version ?? doc;

  const res = useMemo(() => results(space.lines, (c) => space.caps[c]?.v ?? NaN), [space]);
  const curs = useMemo(() => currencies(space.lines), [space]);

  const say = (t: string) => {
    setToast(t);
    window.setTimeout(() => setToast((x) => (x === t ? null : x)), 2600);
  };

  // Write to the space on screen. In a snap version someone else made, the first edit forks it.
  const forks = useRef(new Map<string, string>()); // a version → the fork this person made of it
  const edit = useCallback(
    (fn: (s: Space) => Space, noFork = false) => {
      setDoc((d) => {
        if (!open) return { ...d, ...fn({ lines: d.lines, caps: d.caps, chains: d.chains }) };
        const snaps = d.snaps.map((s) => {
          if (s.id !== open.snap) return s;
          const vid = forks.current.get(`${open.version}/${who}`) ?? open.version;
          const v = s.versions.find((x) => x.id === vid)!;
          if (v.who !== who && !noFork) {
            const fork: Version = { ...clone(v), ...fn(clone(v)), id: uid("v"), who, t: Date.now(), parent: v.id };
            forks.current.set(`${open.version}/${who}`, fork.id);
            window.setTimeout(() => {
              setOpen({ snap: s.id, version: fork.id });
              say(`Fork de ${who} dentro del snap`);
            });
            return { ...s, versions: [...s.versions, fork], chain: append(s.chain, { t: Date.now(), who, why: "forked", src: "Cal35", note: `desde la versión de ${v.who}` }) };
          }
          return { ...s, versions: s.versions.map((x) => (x.id === v.id ? { ...x, ...fn(x) } : x)) };
        });
        return { ...d, snaps };
      });
    },
    [open, who],
  );

  // Bring every chain up to date with what is on screen: a number typed or edited, a result calculated.
  const settle = useCallback((noFork = false) => {
    edit((s) => {
      const r = results(s.lines, (c) => s.caps[c]?.v ?? NaN);
      const chains = { ...s.chains };
      const capTok = new Map(s.lines.flatMap((l) => l.toks.flatMap((t) => (t.k === "cap" ? [[t.id, t.cap] as const] : []))));
      const sealOf = (t: Tok) =>
        t.k === "cap" ? head(s.caps[t.cap]?.chain) : t.k === "ref" ? head(chains[t.to]) ?? head(s.caps[capTok.get(t.to) ?? ""]?.chain) : head(chains[t.id]);
      for (const l of s.lines) {
        for (const t of l.toks) {
          if (t.k !== "num") continue;
          const h = head(chains[t.id]);
          if (!h || h.v !== t.v) chains[t.id] = append(chains[t.id] || [], { t: Date.now(), who, v: t.v, why: h ? "edited" : "typed", src: "Cal35" });
        }
      }
      // results in dependency order, so each one's `from` points at its inputs' newest entries
      const dm = depthMap(s.lines);
      const order = [...s.lines].sort((a, b) => dm.get(a.id)! - dm.get(b.id)!);
      for (const l of order) {
        const v = r.get(l.id)!;
        if (!Number.isFinite(v)) continue;
        const h = head(chains[l.id]);
        if (h && h.v === v) continue;
        const from = l.toks.filter((t) => t.k !== "op" && t.k !== "par" && t.k !== "fn" && t.k !== "pct").map((t) => ({ node: t.k === "ref" ? t.to : t.k === "cap" ? t.cap : t.id, seal: sealOf(t)?.seal || "?" }));
        chains[l.id] = append(chains[l.id] || [], { t: Date.now(), who, v, why: h ? "recalculated" : "calculated", src: "Cal35", from });
      }
      return { ...s, chains };
    }, noFork);
  }, [edit, who]);

  /** Opening is the update: each live capture is checked against the system; what moved flaps in, down the links. */
  const refresh = useCallback(
    (target: { snap: string; version: string } | null) => {
      setDoc((d) => {
        const run = (s: Space): { s: Space; moved: number } => {
          const caps = { ...s.caps };
          const changed = new Set<string>();
          for (const c of Object.values(caps)) {
            if (c.carried) continue;
            const now = sys.live(c.q);
            if (now.v === c.v && now.version === c.version) { if (c.drift) caps[c.id] = { ...c, drift: undefined }; continue; }
            if (c.frozen) { caps[c.id] = { ...c, drift: { ...now, at: Date.now() } }; continue; }
            caps[c.id] = { ...c, v: now.v, version: now.version, chain: append(c.chain, { t: Date.now(), who, v: now.v, why: "refreshed", src: "AD", q: sys.describe(c.q), ref: sys.recordId(c.q, now.version), note: `antes ${fmt(c.v, true)}` }) };
            changed.add(c.id);
          }
          if (changed.size) {
            const dep = depths(s.lines, new Set(), changed);
            const m = new Map<string, number>();
            for (const l of s.lines) {
              for (const t of l.toks) if (t.k === "cap" && changed.has(t.cap)) m.set(t.id, 0);
              if (dep.has(l.id)) m.set(l.id, 320 + dep.get(l.id)! * 380);
            }
            window.setTimeout(() => { setDelays(m); settle(true); });
          }
          return { s: { ...s, caps }, moved: changed.size };
        };
        if (!target) {
          const { s, moved } = run(d);
          if (moved) window.setTimeout(() => say(`${moved} ${moved === 1 ? "número cambió" : "números cambiaron"} en AD desde la última vez`));
          return { ...d, ...s };
        }
        return {
          ...d,
          snaps: d.snaps.map((sn) => {
            if (sn.id !== target.snap) return sn;
            let moved = 0;
            const versions = sn.versions.map((v) => {
              if (v.id !== target.version) return v;
              const r = run(v);
              moved = r.moved;
              return { ...v, ...r.s };
            });
            return { ...sn, versions, chain: moved ? append(sn.chain, { t: Date.now(), who, why: "refreshed", src: "Cal35", note: `${moved} ${moved === 1 ? "número" : "números"} al abrir` }) : sn.chain };
          }),
        };
      });
    },
    [who, settle],
  );

  // ----- load, and the update on open -----
  useEffect(() => {
    tm.start();
    let d = EMPTY;
    try { d = prune(packDoc({ ...EMPTY, ...JSON.parse(localStorage.getItem(STORE) || "null") }, unpack)); } catch {}
    d = { ...d, snaps: d.snaps.filter((s) => !s.ad) }; // the presupuestos open as sheets now (lib/cal35/sheet): the old line containers go
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the canvas lives on the device: read once, on mount
    setDoc(d);
    try {
      const b = JSON.parse(localStorage.getItem(`cal35.hoja.${lab}`) || "null") as Record<string, Book> | null;
      if (b) setBooks(Object.fromEntries(Object.entries(b).map(([k, v]) => [k, sealBook(v)])));
    } catch {}
    setLate(sys.lateCount());
    setReady(true);
    window.setTimeout(() => refresh(null), 450);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Saving waits: for the doc to rest 700 ms, for no finger to be moving anything, then for the browser to be idle.
  // What's saved is pruned (chains and captures nothing points at any more), and its size goes to telemetry.
  const docRef = useRef(doc);
  useEffect(() => {
    docRef.current = doc;
    if (!ready) return;
    let t = 0, idle = 0;
    const run = () => {
      if (tm.moving()) { t = window.setTimeout(run, 400); return; }
      save(doc);
    };
    t = window.setTimeout(() => { const ric = (window as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback; if (ric) idle = ric(run, { timeout: 1500 }); else run(); }, 700);
    return () => { clearTimeout(t); if (idle) (window as { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(idle); };
  }, [doc, ready]);
  useEffect(() => {
    const out = () => { if (document.visibilityState === "hidden" && docRef.current !== EMPTY) save(docRef.current); };
    document.addEventListener("visibilitychange", out);
    return () => document.removeEventListener("visibilitychange", out);
  }, []);

  // ----- editing -----
  const lineOf = (id: string) => space.lines.find((l) => l.id === id);

  const commit = () => {
    if (active?.tok) settle();
    setActive((a) => (a ? { line: a.line } : a));
  };

  // A new line takes the free row nearest where it was asked for (`near`: up or down; else the first one down).
  const newLine = (x: number, y: number, toks: Tok[] = [], near = false) => {
    const { width, fixed } = measure();
    const boxes = [...fixed, ...space.lines.map((l) => ({ x: l.x, w: width.get(l.id) ?? 48, r: rowOf(l.y) }))];
    const lx = gx(x);
    const r = freeRow(boxes, lx, 64, rowOf(y), near);
    const l: Line = { id: uid("l"), x: lx, y: ry(r), toks };
    edit((s) => ({ ...s, lines: [...s.lines, l] }));
    return l;
  };

  /** What sits on the canvas now, measured: each line's width (its label's too), and the snaps' rows. */
  const measure = () => {
    // lines on screen are measured; those off it (not mounted) keep the width they last had
    const width = widths.current;
    const fixed: Box[] = [];
    const b = board.current;
    if (!b) return { width, fixed };
    b.querySelectorAll<HTMLElement>("[data-k='line']").forEach((n) => {
      const label = n.querySelector<HTMLElement>(".cal-linelabel");
      width.set(n.dataset.line!, Math.max(n.offsetWidth - 16, label ? label.offsetWidth + 2 : 0));
    });
    if (!open)
      for (const sn of doc.snaps) {
        const n = b.querySelector<HTMLElement>(`[data-snap='${sn.id}']`);
        const w = n?.offsetWidth ?? 200, h = n?.offsetHeight ?? 56;
        for (let r = rowOf(sn.y) - 1; ry(r) < sn.y + h; r++) if (r >= 0 && ry(r) + ROWH > sn.y) fixed.push({ x: sn.x, w, r });
      }
    return { width, fixed };
  };

  /** A value where the keypad is writing: on the line being written if it waits for one, else on a new line under it
   *  (or under the picked result, or at the foot of the canvas). `draft`: the number is being typed. */
  const placeValue = (t: Tok, draft?: string) => {
    let line = active ? lineOf(active.line) : undefined;
    if (!line || picked) {
      const base = picked ? lineOf(picked) : undefined;
      line = newLine(base ? base.x : 24, base ? base.y + H : nextY());
      setPicked(null);
    }
    const at = draft === undefined ? undefined : t.id;
    if (!wantsValue(line.toks[line.toks.length - 1])) {
      // a value right after a value: start a new line under it
      const nl = newLine(line.x, line.y + H, [t]);
      setActive({ line: nl.id, tok: at, draft });
      return;
    }
    const lid = line.id;
    edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === lid ? { ...l, toks: [...l.toks, t] } : l)) }));
    setActive({ line: lid, tok: at, draft });
  };

  /** A new line under the picked result that reads it, then `rest` (Calcbot: x² on a result squares it). */
  const fromPicked = (rest: Tok[]) => {
    const base = lineOf(picked!)!;
    const nl = newLine(base.x, base.y + H, [{ k: "ref", id: uid("r"), to: base.id }, ...rest]);
    setPicked(null);
    setActive({ line: nl.id });
    window.setTimeout(settle);
  };

  const record = (es: Omit<Tape, "id" | "t">[]) =>
    setDoc((d) => {
      const tape = [...(d.tape ?? [])];
      for (const e of es) {
        const last = tape[tape.length - 1];
        if (last && last.line === e.line && last.v === e.v && last.expr === e.expr) continue;
        tape.push({ ...e, id: uid("h"), t: Date.now() });
      }
      return { ...d, tape: tape.slice(-200) };
    });

  /** A line as text, its links read as the values they show. */
  const exprText = (l: Line) =>
    l.toks
      .map((t) =>
        t.k === "num" ? (t.sym ?? fmtCur(t.v, t.cur)) : t.k === "ref" ? fmtCur(res.get(t.to) ?? NaN, curs.get(t.to), Math.abs(res.get(t.to) ?? 0) >= 10_000) : t.k === "cap" ? fmt(space.caps[t.cap]?.v ?? NaN, true) : t.k === "op" ? t.op : t.k === "par" ? t.p : t.k === "fn" ? t.fn : "%",
      )
      .join(" ")
      .replace(/(√|1\/) /g, "$1")
      .replace(/ %/g, "%")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")");

  /** A number from the tape onto the canvas: a link while its line lives, else the value it had. */
  const fromTape = (e: Tape) => {
    const live = e.line && space.lines.some((l) => l.id === e.line);
    commit();
    placeValue(live ? { k: "ref", id: uid("r"), to: e.line! } : { k: "num", id: uid("n"), v: e.v, cur: e.cur });
    haptic.complete();
    setPage(1);
    window.setTimeout(settle);
  };

  const press = (k: string) => {
    setMenu(null);
    if (hojaBook) { sheetKey(hoja, k, () => goPage("ad")); return; }
    const cur = active ? lineOf(active.line) : undefined;
    const last = cur?.toks[cur.toks.length - 1];
    const ended = !!cur && !wantsValue(last); // the line being written ends in a value
    if (/^([0-9.]|000)$/.test(k)) {
      if (active?.tok) {
        const before = active.fresh ? "" : active.draft ?? "";
        if (k === "." && before.includes(".")) return;
        const draft = before + (k === "." && !before.replace("-", "") ? "0." : k === "000" && !before.replace("-", "") ? "0" : k);
        setActive({ ...active, draft, fresh: false });
        const v = draftValue(draft);
        edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === active.line ? { ...l, toks: l.toks.map((t) => (t.id === active.tok && t.k === "num" ? { ...t, v } : t)) } : l)) }));
        return;
      }
      const d = k === "." ? "0." : k === "000" ? "0" : k;
      placeValue({ k: "num", id: uid("n"), v: draftValue(d) }, d);
      return;
    }
    if (k === "π") { commit(); placeValue({ k: "num", id: uid("n"), v: Math.PI, sym: "π" }); window.setTimeout(settle); return; }
    if (k === "₡" || k === "$") {
      const c: Cur = k === "₡" ? "CRC" : "USD";
      const tok = active?.tok ?? (cur && last?.k === "num" && !picked ? last.id : undefined);
      if (cur && tok) {
        edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === cur.id ? { ...l, toks: l.toks.map((t) => (t.id === tok && t.k === "num" ? { ...t, cur: t.cur === c ? undefined : c } : t)) } : l)) }));
        haptic.select();
        window.setTimeout(settle);
        return;
      }
      // nothing to mark yet: the mark first, then the digits go into it
      placeValue({ k: "num", id: uid("n"), v: 0, cur: c }, "");
      return;
    }
    if (k === "±") {
      const t = cur?.toks.find((x) => x.id === active?.tok) ?? (last?.k === "num" ? last : undefined);
      if (!cur || !t || t.k !== "num") { if (cur && wantsValue(last)) press("−"); return; }
      const was = active?.tok === t.id && !active.fresh ? active.draft ?? "" : String(t.v);
      const draft = was.startsWith("-") ? was.slice(1) : "-" + was;
      setActive({ line: cur.id, tok: t.id, draft, fresh: false });
      edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === cur.id ? { ...l, toks: l.toks.map((x) => (x.id === t.id && x.k === "num" ? { ...x, v: draftValue(draft) } : x)) } : l)) }));
      return;
    }
    if (k === "√" || k === "1/x") {
      const fn: Tok = { k: "fn", id: uid("f"), fn: k === "√" ? "√" : "1/" };
      if (picked) {
        // the function goes in front of the link to the picked result
        const base = lineOf(picked)!;
        const nl = newLine(base.x, base.y + H, [fn, { k: "ref", id: uid("r"), to: base.id }]);
        setPicked(null);
        setActive({ line: nl.id });
        window.setTimeout(settle);
        return;
      }
      if (!cur) { const nl = newLine(24, nextY(), [fn]); setActive({ line: nl.id }); return; }
      commit();
      edit((s) => ({
        ...s,
        lines: s.lines.map((l) => {
          if (l.id !== cur.id) return l;
          if (wantsValue(l.toks[l.toks.length - 1])) return { ...l, toks: [...l.toks, fn] };
          // after a value it takes that value (or the group it closes): √ on 9 reads √9
          let i = l.toks.length - 1;
          if (l.toks[i].k === "par") for (let depth = 0; i >= 0; i--) { const t = l.toks[i]; if (t.k === "par") depth += t.p === ")" ? 1 : -1; if (!depth) break; }
          const toks = [...l.toks];
          toks.splice(Math.max(0, i), 0, fn);
          return { ...l, toks };
        }),
      }));
      setActive({ line: cur.id });
      window.setTimeout(settle);
      return;
    }
    if (k === "x²" || k === "%") {
      const rest: Tok[] = k === "%" ? [{ k: "pct", id: uid("p") }] : [{ k: "op", id: uid("o"), op: "^" }, { k: "num", id: uid("n"), v: 2 }];
      if (picked) { fromPicked(rest); return; }
      if (!ended) return;
      commit();
      edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === cur!.id ? { ...l, toks: [...l.toks, ...rest] } : l)) }));
      setActive({ line: cur!.id });
      window.setTimeout(settle);
      return;
    }
    if (k === "⇄") {
      const l = cur ?? (picked ? lineOf(picked) : undefined);
      if (!l) { say("Tocá una línea para pasarla de moneda"); return; }
      const now = curs.get(l.id);
      const as: Cur = now === "USD" ? "CRC" : "USD";
      edit((s) => ({ ...s, lines: s.lines.map((x) => (x.id === l.id ? { ...x, as } : x)) }));
      haptic.select();
      window.setTimeout(settle);
      return;
    }
    if (k === "AC") {
      const id = cur?.id ?? picked;
      if (!id) return;
      removeLine(id);
      setActive(null);
      setPicked(null);
      haptic.complete();
      return;
    }
    if (["+", "−", "×", "÷", "^"].includes(k)) {
      const op = k as Op;
      if (picked) {
        const base = lineOf(picked)!;
        const nl = newLine(base.x, base.y + H, [{ k: "ref", id: uid("r"), to: base.id }, { k: "op", id: uid("o"), op }]);
        setPicked(null);
        setActive({ line: nl.id });
        settle();
        return;
      }
      if (!active) return;
      settle();
      edit((s) => ({
        ...s,
        lines: s.lines.map((l) => {
          if (l.id !== active.line) return l;
          const last = l.toks[l.toks.length - 1];
          if (!last) return op === "−" ? { ...l, toks: [{ k: "op", id: uid("o"), op }] } : l;
          if (last.k === "op") return { ...l, toks: [...l.toks.slice(0, -1), { ...last, op }] };
          return { ...l, toks: [...l.toks, { k: "op", id: uid("o"), op }] };
        }),
      }));
      setActive({ line: active.line });
      return;
    }
    if (k === "(" || k === ")") {
      if (!active) return;
      settle();
      edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === active.line ? { ...l, toks: [...l.toks, { k: "par", id: uid("p"), p: k }] } : l)) }));
      setActive({ line: active.line });
      return;
    }
    if (k === "=") {
      settle();
      if (active) {
        const v = res.get(active.line);
        if (cur && cur.toks.length && v !== undefined && Number.isFinite(v)) record([{ expr: exprText(cur), v, cur: curs.get(cur.id), label: cur.label, src: "Cal35", line: cur.id }]);
        setPicked(active.line);
        setActive(null);
      }
      return;
    }
    if (k === "⌫") {
      if (!active) { if (picked) { setPicked(null); } return; }
      if (active.tok && active.draft) {
        const draft = active.draft.slice(0, -1);
        if (draft !== "-") {
          // down to nothing, it reads 0 and stays; one more ⌫ takes the number out
          setActive({ ...active, draft, fresh: false });
          edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === active.line ? { ...l, toks: l.toks.map((t) => (t.id === active.tok && t.k === "num" ? { ...t, v: draftValue(draft) } : t)) } : l)) }));
          return;
        }
      }
      const line = lineOf(active.line);
      if (!line) return;
      const toks = active.tok ? line.toks.filter((t) => t.id !== active.tok) : line.toks.slice(0, -1);
      if (!toks.length && !line.toks.length) { removeLine(line.id); setActive(null); return; }
      edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === line.id ? { ...l, toks } : l)) }));
      setActive({ line: line.id });
      return;
    }
    if (k === "search") openSearch();
  };

  const nextY = () => (space.lines.length ? Math.max(...space.lines.map((l) => l.y)) + H : 40);

  const removeLine = (id: string) => {
    edit((s) => ({
      ...s,
      // a line that read from this one keeps the value it had, as a number
      lines: (() => {
        const gone = new Set([id, ...(s.lines.find((l) => l.id === id)?.toks.map((t) => t.id) ?? [])]);
        return s.lines.filter((l) => l.id !== id).map((l) => ({ ...l, toks: l.toks.map((t) => (t.k === "ref" && gone.has(t.to) ? ({ k: "num", id: uid("n"), v: res.get(t.to) ?? 0 } as Tok) : t)) }));
      })(),
    }));
  };

  // ----- gestures on the canvas -----
  const board = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const g = useRef<{ x: number; y: number; t: number; target: HTMLElement; moved: boolean; held: boolean; timer: number; id: number } | null>(null);
  const lastTap = useRef<{ t: number; x: number; y: number; created?: string } | null>(null);

  const toCanvas = (cx: number, cy: number) => {
    const r = board.current!.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top };
  };
  const targetOf = (el: HTMLElement): Target => {
    const n = el.closest<HTMLElement>("[data-k]");
    if (!n) return { kind: "empty" };
    const k = n.dataset.k!;
    if (k === "tok") return { kind: "tok", line: n.dataset.line!, tok: n.dataset.tok! };
    if (k === "result" || k === "eq" || k === "line") return { kind: "result", line: n.dataset.line! };
    if (k === "snap") return { kind: "snap", snap: n.dataset.snap! };
    return { kind: "empty" };
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.button > 0) return;
    const target = e.target as HTMLElement;
    const kind = target.closest<HTMLElement>("[data-k]")?.dataset.k;
    const timer = window.setTimeout(() => {
      const s = g.current;
      if (!s || s.moved || linking || snapping) return;
      const tg = targetOf(s.target);
      if (tg.kind === "empty") return;
      s.held = true;
      haptic.select();
      tm.log("hold", tg.kind);
      const c = toCanvas(s.x, s.y);
      const box = (s.target.closest("[data-k='tok'], [data-k='result'], [data-k='eq'], [data-k='snap']") ?? s.target.closest("[data-k]"))!.getBoundingClientRect();
      setMenu({ ax: box.left + box.width / 2, at: box.top, ab: box.bottom, cx: c.x, cy: c.y, target: tg });
    }, 460);
    g.current = { x: e.clientX, y: e.clientY, t: Date.now(), target, moved: false, held: false, timer, id: e.pointerId };
    if (kind === "result" || kind === "eq" || kind === "tok") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (snapping) { const c = toCanvas(e.clientX, e.clientY); setSnapping((r) => (r ? { ...r, x1: c.x, y1: c.y } : r)); }
    if (linking) { const c = toCanvas(e.clientX, e.clientY); dragX.set(c.x); dragY.set(c.y); if (!linking.moved) setLinking({ ...linking, moved: true }); }
    if (!s || s.held) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) > 8) {
      s.moved = true;
      clearTimeout(s.timer);
      const n = s.target.closest<HTMLElement>("[data-k]");
      const k = n?.dataset.k;
      if ((k === "result" || k === "eq" || k === "tok") && n && !linking && !snapping) {
        const l = lineOf(n.dataset.line!)!;
        const src = k === "tok" ? sourceOf(l, n.dataset.tok!) : l.id;
        const c = toCanvas(e.clientX, e.clientY);
        const o = foot(n);
        commit();
        if (k !== "tok" || src) {
          haptic.drag();
          const kind = k === "eq" ? "move" : "result";
          dragX.set(c.x);
          dragY.set(c.y);
          tm.begin(`drag-${kind}`);
          const d = { kind, line: l.id, src: src ?? l.id, ox: l.x - c.x, oy: l.y - c.y, sx: o.x, sy: o.y } as const;
          setDrag(d);
          edgeStart(d, e.clientX, e.clientY);
        }
      }
    }
    if (drag) {
      edge.current.pt = { x: e.clientX, y: e.clientY };
      follow(e.clientX, e.clientY);
    }
  };

  const onUp = (e: React.PointerEvent) => {
    const s = g.current;
    g.current = null;
    if (!s) return;
    clearTimeout(s.timer);
    ended.current = s;
    if (drag) {
      tm.end(`drag-${drag.kind}`);
      if (drag.kind === "result") { link(drag.src, drag.line, e.clientX, e.clientY); edgeEnd(e.clientY, null); }
      else {
        const c = toCanvas(e.clientX, e.clientY);
        land(drag.line, c.x + drag.ox, c.y + drag.oy);
        if (!edgeEnd(e.clientY, ry(rowOf(Math.max(8, c.y + drag.oy))))) reveal(drag.line);
      }
      setDrag(null);
      return;
    }
  };
  // Taps act on the native click, never on pointerup (playbook, Principles 6): a touch that only stops a scroll
  // sends no click, so it starts nothing. The target is the one the finger came down on (the board holds the capture).
  const ended = useRef<{ target: HTMLElement; moved: boolean; held: boolean } | null>(null);
  const onClick = (e: React.MouseEvent) => {
    const s = ended.current;
    ended.current = null;
    if (!s || s.moved || s.held) return;
    tap(s.target, e.clientX, e.clientY);
  };

  /** The middle of an element's foot on the canvas: where a link's arrow leaves from. */
  const foot = (n: HTMLElement) => {
    const r = n.getBoundingClientRect();
    const c = toCanvas(r.left + r.width / 2, r.bottom);
    return { x: c.x, y: c.y + 2 };
  };
  /** What a link to a number reads: the number itself, or for a link, what that link reads. */
  const sourceOf = (l: Line, tokId: string): string | undefined => {
    const t = l.toks.find((x) => x.id === tokId);
    return !t ? undefined : t.k === "ref" ? t.to : t.k === "num" || t.k === "cap" ? t.id : undefined;
  };

  /** A link from `src` (a line's result or one number on `from`) to the line under the finger, or a new line there. */
  const link = (src: string, from: string, cx: number, cy: number) => {
    const under = document.elementsFromPoint(cx, cy).find((el) => {
      const d = (el as HTMLElement).dataset;
      return d?.line && !(src === from && d.line === from) && board.current?.contains(el);
    }) as HTMLElement | undefined;
    const ref: Tok = { k: "ref", id: uid("r"), to: src };
    if (under) {
      const target = under.dataset.line!;
      if (readsFrom(space.lines, src, target)) { say("Eso haría un círculo: esa línea ya depende de esta"); return; }
      edit((sp) => ({
        ...sp,
        lines: sp.lines.map((l) => {
          if (l.id !== target) return l;
          const last = l.toks[l.toks.length - 1];
          const needOp = !wantsValue(last);
          return { ...l, toks: [...l.toks, ...(needOp ? [{ k: "op", id: uid("o"), op: "+" } as Tok] : []), ref] };
        }),
      }));
      setActive({ line: target });
    } else {
      const c = toCanvas(cx, cy);
      const nl = newLine(c.x - 20, c.y - ROWH / 2, [ref], true);
      setActive({ line: nl.id });
    }
    haptic.complete();
    window.setTimeout(settle);
  };

  /** A line let go after a move takes the nearest free row: lines snap into place, never on top of each other. */
  const land = (id: string, lx: number, ly: number) => {
    const { width, fixed } = measure();
    edit((sp) => {
      const l = sp.lines.find((x) => x.id === id);
      if (!l) return sp;
      const boxes = [...fixed, ...sp.lines.filter((x) => x.id !== id).map((x) => ({ x: x.x, w: width.get(x.id) ?? 48, r: rowOf(x.y) }))];
      const x = gx(Math.max(8, lx));
      const r = freeRow(boxes, x, width.get(id) ?? 48, rowOf(Math.max(8, ly)), true);
      return { ...sp, lines: sp.lines.map((o) => (o.id === id ? { ...o, x, y: ry(r) } : o)) };
    });
  };

  const tap = (el: HTMLElement, cx: number, cy: number) => {
    setMenu(null);
    tm.log("tap", el.closest<HTMLElement>("[data-k]")?.dataset.k ?? "empty");
    if (slider) { setSlider(null); return; }
    const c = toCanvas(cx, cy);
    const prev = lastTap.current;
    const double = prev && Date.now() - prev.t < 320 && Math.hypot(cx - prev.x, cy - prev.y) < 30;
    let tg = targetOf(el);
    // the second tap lands on the line the first one just started: it is still a double-tap on empty canvas
    if (double && prev?.created && tg.kind === "result" && tg.line === prev.created) tg = { kind: "empty" };
    const now: { t: number; x: number; y: number; created?: string } = { t: Date.now(), x: cx, y: cy };
    lastTap.current = now;

    if (linking) {
      setLinking(null);
      tm.log("link", "menu");
      link(linking.src, linking.line, cx, cy);
      return;
    }
    if (snapping) {
      if (double && tg.kind !== "snap") finishSnap({ ...snapping, x1: c.x, y1: c.y });
      else setSnapping({ ...snapping, x1: c.x, y1: c.y });
      return;
    }
    if (tg.kind === "empty") {
      if (double) {
        // the first tap already started a line here: the second takes it back and opens the menu
        if (prev?.created) edit((s) => ({ ...s, lines: s.lines.filter((l) => l.id !== prev.created || l.toks.length) }));
        setActive(null);
        setMenu({ ax: cx, at: cy - 6, ab: cy + 6, cx: c.x, cy: c.y, target: { kind: "empty" } });
        return;
      }
      commit();
      setPicked(null);
      if (active) {
        const cur = lineOf(active.line);
        if (cur && !cur.toks.length) removeLine(cur.id);
      }
      const nl = newLine(c.x - 12, c.y - ROWH / 2, [], true);
      now.created = nl.id;
      setActive({ line: nl.id });
      setFolded(false);
      return;
    }
    if (tg.kind === "snap") { openSnap(tg.snap); return; }
    if (tg.kind === "tok") {
      const line = lineOf(tg.line)!;
      const t = line.toks.find((x) => x.id === tg.tok)!;
      commit();
      setPicked(null);
      // a double tap on a number from AD opens what it comes from: its presupuesto, as a spreadsheet, with its versions
      if (t.k === "cap" && double && space.caps[t.cap]) { tm.log("container", "open"); openHoja(sys.modelOf(space.caps[t.cap].q)); return; }
      if (t.k === "num") { setActive({ line: line.id, tok: t.id, draft: String(t.v), fresh: true }); setFolded(false); window.setTimeout(() => scrollTo(line.x, line.y), 120); }
      else setActive({ line: line.id });
      return;
    }
    if (tg.kind === "result") {
      commit();
      const l = lineOf(tg.line);
      if (!l) return;
      if (el.closest("[data-k]")?.getAttribute("data-k") === "line") { setActive({ line: l.id }); setPicked(null); return; }
      setActive(null);
      setPicked((p) => (p === l.id ? null : l.id));
    }
  };

  // ----- snaps -----
  const startSnap = (cx: number, cy: number) => {
    setMenu(null);
    commit();
    setActive(null);
    setPicked(null);
    setSnapping({ x0: cx, y0: cy, x1: cx + 1, y1: cy + 1 });
  };

  const finishSnap = (r: { x0: number; y0: number; x1: number; y1: number }) => {
    setSnapping(null);
    const x0 = Math.min(r.x0, r.x1), x1 = Math.max(r.x0, r.x1), y0 = Math.min(r.y0, r.y1), y1 = Math.max(r.y0, r.y1);
    // by place on the canvas, not by the DOM: lines off screen aren't mounted
    const inside = new Set<string>();
    const { width } = measure();
    for (const l of space.lines) {
      const mx = l.x + (width.get(l.id) ?? 48) / 2, my = l.y + ROWH / 2;
      if (mx >= x0 && mx <= x1 && my >= y0 && my <= y1) inside.add(l.id);
    }
    if (!inside.size) { say("No quedó ningún número adentro"); return; }
    const now = Date.now();
    setDoc((d) => {
      const owner = new Map(d.lines.flatMap((l) => l.toks.map((t) => [t.id, l.id] as const)));
      const side = (id: string) => inside.has(owner.get(id) ?? id);
      const carry = (lines: Line[], chains: Record<string, Chain>, keep: (id: string) => boolean) =>
        lines.map((l) => ({
          ...l,
          toks: l.toks.map((t) => {
            if (t.k !== "ref" || keep(t.to)) return t;
            // a link across the edge: carried in as the value it had, pointing back to where it came from
            const id = uid("n");
            chains[id] = append([], { t: now, who, v: res.get(t.to), why: "carried", src: "Cal35", from: [{ node: t.to, seal: head(d.chains[t.to])?.seal || "?" }], note: "desde el otro lado del snap" });
            return { k: "num", id, v: res.get(t.to) ?? 0 } as Tok;
          }),
        }));
      const inLines = d.lines.filter((l) => inside.has(l.id));
      const outLines = d.lines.filter((l) => !inside.has(l.id));
      const chainsIn: Record<string, Chain> = {};
      const chainsOut: Record<string, Chain> = { ...d.chains };
      const linesIn = carry(clone(inLines), chainsIn, (id) => side(id));
      const linesOut = carry(outLines, chainsOut, (id) => !side(id));
      const capIds = new Set(inLines.flatMap((l) => l.toks.filter((t) => t.k === "cap").map((t) => (t as Extract<Tok, { k: "cap" }>).cap)));
      const ids = new Set(inLines.flatMap((l) => [l.id, ...l.toks.map((t) => t.id)]));
      for (const [k, v] of Object.entries(d.chains)) if (ids.has(k)) chainsIn[k] = v;
      const caps: Caps = {};
      for (const c of capIds) caps[c] = clone(d.caps[c]);
      const minX = Math.min(...linesIn.map((l) => l.x)), minY = Math.min(...linesIn.map((l) => l.y));
      linesIn.forEach((l) => { l.x = l.x - minX + 24; l.y = l.y - minY + 40; });
      const n = d.snaps.length + 1;
      const snap: Snap = {
        id: uid("s"),
        name: `Snap ${n}`,
        x: x0,
        y: y0,
        owner: who,
        versions: [{ id: uid("v"), who, t: now, lines: linesIn, caps, chains: chainsIn }],
        chain: append([], { t: now, who, why: "snapped", src: "Cal35", note: `${linesIn.length} ${linesIn.length === 1 ? "línea" : "líneas"}`, from: linesIn.map((l) => ({ node: l.id, seal: head(chainsIn[l.id])?.seal || "?" })) }),
      };
      const restCaps = { ...d.caps };
      const usedOut = new Set(linesOut.flatMap((l) => l.toks.filter((t) => t.k === "cap").map((t) => (t as Extract<Tok, { k: "cap" }>).cap)));
      for (const c of capIds) if (!usedOut.has(c)) delete restCaps[c];
      return { ...d, lines: linesOut, chains: chainsOut, caps: restCaps, snaps: [...d.snaps, snap] };
    });
  };

  const openSnap = (id: string) => {
    const s = doc.snaps.find((x) => x.id === id);
    if (!s) return;
    commit();
    setActive(null);
    setPicked(null);
    const v = s.versions[0];
    setOpen({ snap: id, version: v.id });
    window.setTimeout(() => refresh({ snap: id, version: v.id }), 420);
  };

  // ----- the presupuesto behind a number from AD: a spreadsheet (Marcos, 19 Dec: "when we open the budget
  // presupuesto details it opens on a real spreadsheet"), Numbers' way, versioned the Babychain way -----
  const openHoja = (model: string) => {
    commit();
    setActive(null);
    setPicked(null);
    setSheet(null);
    setMenu(null);
    // a draft left from before is sealed as it opens: the next edit makes a new version
    setBooks((x) => ({ ...x, [model]: x[model] ? sealBook(x[model]) : presupuesto(model) }));
    setHojaM(model);
    hoja.setPg(0);
    hoja.setSel(null);
    setEpoch((e) => e + 1); // opening is the update: AD's figures are read again
    haptic.select();
  };
  // the sheet's own artifacts open straight on it, once the canvas has loaded
  const started = useRef(false);
  useEffect(() => {
    if (!ready || !hojaStart || started.current) return;
    started.current = true;
    openHoja("burgos");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  const closeHoja = () => {
    hoja.commit("stay");
    hoja.leave();
    hoja.setSel(null);
    txt.current?.blur();
    setHojaM(null);
    setSheet(null);
    setMore(null);
    setSwEdit(false);
  };
  // a page of the swipr by its name; a hidden one asked for shows again
  const swId: PageId = sw.visible[Math.min(swAt, sw.visible.length - 1)] ?? "num";
  const goPage = (id: PageId) => {
    let vis = sw.visible;
    if (sw.layout.hidden.includes(id)) {
      const l = { ...sw.layout, hidden: sw.layout.hidden.filter((x) => x !== id) };
      sw.set(l);
      vis = l.order.filter((x) => !l.hidden.includes(x));
    }
    const i = vis.indexOf(id);
    if (i >= 0) setSwAt(i);
    setSwEdit(false);
    setFolded(false);
  };
  // Texto's key: the cell picked, written with the phone's keyboard (inside the tap, so iOS raises it)
  const writeText = () => {
    if (!hoja.sel) return;
    hoja.begin(undefined, "text", hoja.sel);
    txt.current?.focus({ preventScroll: true });
  };
  // ⋮: Apple's menu, growing from the key, over the card; it reaches no higher than the card's top
  const footRef = useRef<HTMLDivElement>(null);
  const openMore = () => {
    const f = footRef.current?.getBoundingClientRect(), c = calRef.current?.getBoundingClientRect();
    if (!f || !c) return;
    hoja.commit("stay");
    txt.current?.blur();
    setMore({ bottom: c.bottom - f.top + 6, max: f.top - c.top - 12 });
  };
  // the version on screen is always in sight in the tag strip: the newest sits at its far end
  const tagStrip = useRef<HTMLDivElement>(null);
  const tagCount = hojaBook?.versions.length ?? 0;
  // Measured on screen, against the strip's gutter (it runs to the card's edges): the tag lands whole on the gutter.
  useLayoutEffect(() => {
    const el = tagStrip.current, on = el?.querySelector<HTMLElement>(".cal-chip.on");
    if (!el || !on) return;
    const v = el.getBoundingClientRect(), c = on.getBoundingClientRect(), pad = 18;
    const over = c.right - (v.right - pad), under = v.left + pad - c.left;
    if (over > 0) el.scrollBy({ left: over, behavior: "smooth" });
    else if (under > 0) el.scrollBy({ left: -under, behavior: "smooth" });
  }, [hoja.vid, tagCount]);

  // ----- search -----
  const openSearch = (cx?: number, cy?: number, text = "conciliación de costos de los Burgos de los últimos 3 meses en Castilla") => {
    setMenu(null);
    commit();
    setSheet({ kind: "search", cx, cy, text });
  };

  const insertCaptures = (qs: sys.Query[], at?: { cx?: number; cy?: number }, withDiff = false) => {
    const base = active ? lineOf(active.line) : undefined;
    let x = at?.cx ?? (base ? base.x : 24);
    let y = at?.cy ?? (base ? base.y + H : nextY());
    x = Math.max(16, x - 12);
    y = Math.max(16, y - 20);
    const made: Line[] = [];
    const caps: Caps = {};
    for (const q of qs) {
      const c = sys.capture(q, who, uid("c"));
      caps[c.id] = c;
      made.push({ id: uid("l"), x, y, toks: [{ k: "cap", id: uid("t"), cap: c.id }], label: c.label });
      y += H;
    }
    if (withDiff && made.length === 2) {
      made.push({ id: uid("l"), x, y, label: "Diferencia · real − presupuesto", toks: [{ k: "ref", id: uid("r"), to: made[1].id }, { k: "op", id: uid("o"), op: "−" }, { k: "ref", id: uid("r"), to: made[0].id }] });
      y += H;
      made.push({ id: uid("l"), x, y, label: "Desvío %", toks: [{ k: "ref", id: uid("r"), to: made[2].id }, { k: "op", id: uid("o"), op: "÷" }, { k: "ref", id: uid("r"), to: made[0].id }, { k: "op", id: uid("o"), op: "×" }, { k: "num", id: uid("n"), v: 100 }] });
    }
    record(made.filter((l) => l.toks[0].k === "cap").map((l) => { const c = caps[(l.toks[0] as Extract<Tok, { k: "cap" }>).cap]; return { expr: c.label, v: c.v, cur: "CRC" as const, label: c.label, src: "AD" as const, line: l.id }; }));
    const lowest = Math.max(...made.map((l) => l.y));
    edit((s) => ({ ...s, caps: { ...s.caps, ...caps }, lines: [...pushDown(s.lines, x, made[0].y, lowest + H - made[0].y), ...made] }));
    setSheet(null);
    // one value brought from AD: the caret waits right after it, the keys up on their main page, so the next key
    // (an operation, most likely) chains on to it (Marcos, 18 Dec)
    if (made.length === 1) { setActive({ line: made[0].id }); setPage(1); setFolded(false); }
    else setActive(null);
    window.setTimeout(settle);
  };

  const scrollTo = (x: number, y: number) => {
    const sc = scroller.current;
    if (!sc) return;
    const open = sc.clientHeight - (inverted ? 0 : barH.current) - 16; // inverted, the numpad is under the canvas, not over it
    if (y < sc.scrollTop + 40 || y > sc.scrollTop + open - 90) sc.scrollTo({ top: Math.max(0, y - 40), behavior: "smooth" });
    if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 160) sc.scrollTo({ left: Math.max(0, x - 24), behavior: "smooth" });
  };

  // ----- menu actions -----
  const drill = (lineId: string, capId: string) => {
    const l = lineOf(lineId)!;
    const c = space.caps[capId];
    const kids = sys.children(c.q);
    if (!kids.length) { say("Este número ya es un movimiento: no hay más abajo"); return; }
    const caps: Caps = {};
    const made: Line[] = [];
    let y = l.y + H;
    for (const q of kids) {
      const k = sys.capture(q, who, uid("c"));
      if (c.frozen) { k.frozen = true; k.chain = append(k.chain, { t: Date.now(), who, v: k.v, why: "frozen", src: "Cal35", note: "como su padre" }); }
      caps[k.id] = k;
      made.push({ id: uid("l"), x: l.x + 28, y, toks: [{ k: "cap", id: uid("t"), cap: k.id }], label: k.label });
      y += H;
    }
    const sum: Line = { id: uid("l"), x: l.x + 28, y, label: `Suma · ${c.label}`, toks: made.flatMap((m, i) => [...(i ? [{ k: "op", id: uid("o"), op: "+" } as Tok] : []), { k: "ref", id: uid("r"), to: m.id } as Tok]) };
    made.push(sum);
    edit((s) => ({ ...s, caps: { ...s.caps, ...caps }, lines: [...pushDown(s.lines, l.x, l.y + 1, (made.length + 0.4) * H, l.id), ...made] }));
    window.setTimeout(settle);
  };

  const setFrozen = (capId: string, frozen: boolean) =>
    edit((s) => {
      const c = s.caps[capId];
      return { ...s, caps: { ...s.caps, [capId]: { ...c, frozen, chain: append(c.chain, { t: Date.now(), who, v: c.v, why: frozen ? "frozen" : "unfrozen", src: "Cal35" }) } } };
    });

  const takeDrift = (capId: string) => {
    const c = space.caps[capId];
    if (!c.drift) return;
    const m = new Map<string, number>();
    space.lines.forEach((l) => l.toks.forEach((t) => t.k === "cap" && t.cap === capId && m.set(t.id, 0)));
    depths(space.lines, new Set(), new Set([capId])).forEach((d, id) => m.set(id, 320 + d * 380));
    setDelays(m);
    edit((s) => {
      const k = s.caps[capId];
      return { ...s, caps: { ...s.caps, [capId]: { ...k, v: k.drift!.v, version: k.drift!.version, drift: undefined, chain: append(k.chain, { t: Date.now(), who, v: k.drift!.v, why: "refreshed", src: "AD", q: sys.describe(k.q), ref: sys.recordId(k.q, k.drift!.version), note: `a mano, sigue congelado; antes ${fmt(k.v, true)}` }) } } };
    });
    window.setTimeout(settle);
  };

  const zero = (lineId: string, tokId: string) => {
    edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === lineId ? { ...l, toks: l.toks.map((t) => (t.id === tokId && t.k === "num" ? { ...t, v: 0 } : t)) } : l)) }));
    window.setTimeout(settle);
  };

  // ----- bench (eva01) -----
  const postLate = () => {
    const q = Object.values(doc.caps)[0]?.q ?? doc.snaps.flatMap((s) => s.versions.flatMap((v) => Object.values(v.caps)))[0]?.q;
    const m = sys.postLate(q);
    setLate(sys.lateCount());
    if (m) say(`AD: ${m.id} por ${fmt(m.v, true)}. Se ve al abrir.`);
  };
  const reset = () => {
    try { localStorage.removeItem(STORE); localStorage.removeItem("cal35.system"); } catch {}
    location.reload();
  };

  // ----- inverted: the card's foot over the keypad -----
  // a: down this far, the foot reaches the frame's foot and the keys are covered. b: the keys go down this far,
  // leaving their band in the frame
  const footMax = () => (handle === "b" ? barH.current + 2 - BAND : barH.current + 2);
  // The keyboard's height, on a spring: the keys (and the card's foot on them, with the formula bar) rise over it and
  // come back down with it, never in one jump. holdVvv writes it on the frame's ground (--vvv-kb).
  const kbm = useMotionValue(0);
  const calRef = useRef<HTMLDivElement>(null);
  const [kbOn, setKbOn] = useState(false);
  const kbTo = useRef<(k: number) => void>(() => {});
  useEffect(() => {
    let target = 0, run: { stop: () => void } | null = null;
    const to = (k: number) => {
      if (k === target) return;
      target = k;
      run?.stop();
      run = animate(kbm, k, springs.snappy);
      setKbOn(k > 40);
    };
    kbTo.current = to;
    if (window.top !== window) return () => run?.stop(); // framed: the keyboard follows the words being written (below)
    const ground = calRef.current?.closest("[data-vvv]")?.parentElement;
    if (!ground) return;
    const read = () => to(parseFloat(ground.style.getPropertyValue("--vvv-kb")) || 0);
    const mo = new MutationObserver(read);
    mo.observe(ground, { attributes: true, attributeFilter: ["style"] });
    read();
    return () => { mo.disconnect(); run?.stop(); };
  }, [kbm]);
  // words being written (a cell's text, a table's name): the phone's keyboard is theirs
  useEffect(() => {
    const el = calRef.current;
    if (!el) return;
    const words = (n: unknown) => n instanceof HTMLInputElement || n instanceof HTMLTextAreaElement;
    const on = (e: FocusEvent) => { if (words(e.target)) setTyping(true); };
    const off = () => window.setTimeout(() => setTyping(words(document.activeElement)), 0);
    el.addEventListener("focusin", on);
    el.addEventListener("focusout", off);
    return () => { el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); };
  }, []);
  // ...and they end whenever the field lets go, even when iOS takes the focus away without a word (a field hidden, a
  // page gone inert): the swipr and the keys never stay up for a keyboard that has gone
  useEffect(() => {
    if (!typing) return;
    const id = window.setInterval(() => {
      const a = document.activeElement;
      if (!(a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement) || !calRef.current?.contains(a)) setTyping(false);
    }, 400);
    return () => clearInterval(id);
  }, [typing]);
  // Framed (the Claude app's artifact) the page is never told the keyboard's height, and holdVvv stays out. The lift
  // follows the words being written and nothing else, so it can never outlive them: about two fifths of the screen (an
  // iPhone's keyboard: 336 of 852), less whatever the app has already slid the page up for it (the frame's top out of
  // sight), never the two at once (Marcos, 19 Dec: the keys lifted over black, the sheet gone: "What is this!?").
  useEffect(() => {
    if (window.top === window || !matchMedia("(pointer: coarse)").matches) return;
    if (!typing) { kbTo.current(0); return; }
    const est = Math.round(Math.min(360, Math.max(260, screen.height * 0.4)));
    const frame = calRef.current?.closest<HTMLElement>("[data-vvv]");
    let cut = 0;
    const put = () => kbTo.current(Math.max(0, est - cut));
    put();
    const stop = frame ? watchVvvCut(frame, (c) => { cut = c; put(); }) : undefined;
    return () => stop?.();
  }, [typing]);
  // A keyboard never moves the frame (vvv): iOS scrolls whatever box holds a focused field to bring it over the
  // keyboard, an overflow: hidden one too, and never scrolls it back. Only the scrollers that are ours (auto, scroll:
  // the canvas, the sheet, a strip, a list) keep a scroll; every other box, the document too, stays at 0.
  useEffect(() => {
    const pin = (e: Event) => {
      const el = e.target === document ? document.scrollingElement : e.target instanceof HTMLElement ? e.target : null;
      if (!el || !(el.scrollTop || el.scrollLeft)) return;
      if (el !== document.scrollingElement) {
        const cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowX + cs.overflowY)) return;
      }
      el.scrollTop = 0;
      el.scrollLeft = 0;
    };
    document.addEventListener("scroll", pin, true);
    return () => document.removeEventListener("scroll", pin, true);
  }, []);
  // folded or not (a tap on the canvas opens the keys; a sheet needs them open) moves the foot on a spring; a
  // release of the foot has already set its own spring going, carrying the finger's speed
  useEffect(() => {
    if (!inverted) return;
    if (footSkip.current) { footSkip.current = false; return; }
    tm.busy("card-foot");
    const max = handle === "b" ? barH.current + 2 - BAND : barH.current + 2; // footMax(), for this handle
    // The phone's keyboard up: on the canvas the keys fold under the card as it rises, on its spring, so the card's
    // foot goes from the keys to the keyboard in one move. In the hoja the swipr stays, folded to the row being
    // written, and rides up on the keyboard (the double stack): the card's foot sits on it
    const c = animate(lift, (folded || (kbOn && !hojaBook)) && !sheet ? max : 0, kbOn !== kbWas.current ? springs.snappy : springs.expanding);
    kbWas.current = kbOn;
    return () => c.stop();
  }, [folded, sheet, inverted, lift, handle, kbOn, hojaBook]);
  // The formula bar is handle a's foot: a press that turns up or down (more than sideways) takes the foot along, a tap
  // stays the bar's (its keys, its text). The pill, on its top edge, is the handle as before.
  const soft = useRef<{ id: number; x: number; y: number; on: boolean } | null>(null);
  const softDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("input")) return;
    const onPill = e.clientY - e.currentTarget.getBoundingClientRect().top < 12;
    soft.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: onPill };
    if (onPill) footDown(e);
  };
  const softMove = (e: React.PointerEvent) => {
    const sf = soft.current;
    if (!sf || sf.id !== e.pointerId) return;
    if (!sf.on) {
      const dx = e.clientX - sf.x, dy = e.clientY - sf.y;
      if (Math.abs(dy) < 6 || Math.abs(dy) < Math.abs(dx)) return;
      sf.on = true;
      footDown(e);
      if (footG.current) { footG.current.y0 = sf.y; footG.current.moved = true; }
    }
    footMove(e);
  };
  const softUp = (e: React.PointerEvent, cancel = false) => {
    const sf = soft.current;
    soft.current = null;
    if (sf?.on) footUp(e, cancel);
  };
  // a number or a formula is written with the keys: they come up for it
  const edMode = hoja.ed?.mode;
  // and each kind of cell its keyboard (Marcos, 19 Dec: the keyboard behaved "like numpad not like separate
  // entities"): a number or a formula the keypads (a page of them stays put), words Texto, over the phone's keyboard
  useEffect(() => {
    if (!hojaBook || !edMode) return;
    if (edMode === "text") { if (swId !== "txt") goPage("txt"); return; }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the keys answer the cell being written
    if (folded) setFolded(false);
    if (!["num", "fx", "ad"].includes(swId)) goPage("num");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edMode]);
  // the phone's keyboard comes in under the swipr: open it, and a cell's text goes with Texto
  useEffect(() => {
    if (!hojaBook || !typing) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the swipr answers the keyboard
    if (folded) setFolded(false);
    if (document.activeElement === txt.current && swId !== "txt") goPage("txt");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typing]);
  // the books are saved when the hand is still
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => { try { localStorage.setItem(`cal35.hoja.${lab}`, JSON.stringify(books)); } catch {} }, 600);
    return () => clearTimeout(t);
  }, [books, ready, lab]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the sheet's notes come out as the canvas's toasts
    if (hoja.note) say(hoja.note.text);
  }, [hoja.note]);
  const footDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lift.stop();
    footG.current = { y0: e.clientY, l0: lift.get(), tr: track(), moved: false };
    footG.current.tr.add(e);
    tm.log("foot-down", handle, folded ? 1 : 0, Math.round(e.clientY), Math.round(window.innerHeight), e.pointerType);
    tm.begin("card-foot");
  };
  const footMove = (e: React.PointerEvent) => {
    const g = footG.current;
    if (!g) return;
    const dy = e.clientY - g.y0;
    if (Math.abs(dy) > 4) g.moved = true;
    const raw = g.l0 + dy, max = footMax();
    // one to one between open and covered; past either end it gives, against friction
    const give = (x: number) => 22 * (1 - Math.exp(-x / 60));
    lift.set(raw < 0 ? -give(-raw) : raw > max ? max + give(raw - max) : raw);
    g.tr.add(e);
  };
  const footUp = (e: React.PointerEvent, cancel = false) => {
    e.stopPropagation();
    const g = footG.current;
    footG.current = null;
    if (!g) return;
    const max = footMax(), v = g.tr.velocity(e.timeStamp).y;
    // a tap on the handle toggles; a flick goes its way; otherwise the nearer end
    const down = !g.moved ? !folded : cancel ? folded : Math.abs(v) > 0.4 ? v > 0 : lift.get() > max / 2;
    tm.end("card-foot", down ? "covered" : "open");
    if (down !== folded) { haptic.select(); footSkip.current = true; setFolded(down); }
    animate(lift, down ? max : 0, { ...springs.snappy, velocity: g.moved ? v * 1000 : 0 });
  };

  // ----- a drag at the edge: it pushes the frame on (Marcos, 18 Dec: "Dragging down an element should push the
  // frame down as well to make it easier to place"; then: "Once I let go the drop point should be taken up with the
  // whole frame and make room for the numpad again. The same drag and scroll should happen when going up or when
  // going down after the bottom most of the stretched frame") -----
  // What counts is the dragged thing's own edges (a moved line, or the number riding above the finger), never the
  // finger alone. Inverted, the card's foot is in the way: the dragged thing shoves it down over the keys, and back up
  // with it. Once the foot is all the way down (the frame stretched), or with no foot to push (eva01), the canvas
  // scrolls under it, faster the deeper it goes into the edge; at the top edge it scrolls back up the same way.
  // Let go, and the keys come back: the foot rises on a spring and the canvas rises with it, so the drop point is
  // carried up by the frame and stays just above the keys.
  const NUDGE = 16; // the foot gives when the dragged thing comes this close
  const EDGE = 52; // the band at either edge that scrolls
  type EdgeDrag = { kind: "result" | "move"; ox: number; oy: number; line: string };
  const edge = useRef<{ raf: number; pt: { x: number; y: number } | null; d: EdgeDrag | null; h: number; base: number; pushed: boolean; full: boolean }>({ raf: 0, pt: null, d: null, h: 0, base: 0, pushed: false, full: false });
  /** Puts what is dragged under the finger: the arrow's tip, or the moved line itself. */
  const follow = (cx: number, cy: number) => {
    const d = edge.current.d;
    const c = toCanvas(cx, cy);
    dragX.set(c.x);
    dragY.set(c.y);
    if (d?.kind === "move") {
      const mv = places.current.get(d.line);
      mv?.x.set(Math.max(8, c.x + d.ox));
      mv?.y.set(Math.max(8, c.y + d.oy));
    }
  };
  /** The dragged thing's top and bottom on screen: a moved line from its offset to the finger, the number from the
   *  ghost that rides 58 px above it. The finger counts too: it can be lower than what it carries. */
  const reach = (y: number) => {
    const E = edge.current, d = E.d!;
    const top = d.kind === "move" ? y + d.oy : y - 58;
    return { hi: Math.min(y, top), lo: Math.max(y, top + E.h) };
  };
  /** What a placed line keeps clear above the canvas's foot. The A grip has its own strip under the canvas now, never
   *  over it (Marcos, 18 Dec: "sometimes picking a number there gets confuse with a handle grab"). */
  const clearance = () => 20;
  const edgeStep = () => {
    const E = edge.current, sc = scroller.current, p = E.pt;
    if (!E.d || !sc) { E.raf = 0; return; }
    if (p) {
      const { hi, lo } = reach(p.y);
      if (inverted && !sheet) {
        const max = footMax(), open = sc.getBoundingClientRect().bottom - lift.get();
        const want = Math.min(max, Math.max(E.base, lo + NUDGE - open));
        if (Math.abs(want - lift.get()) > 0.25) {
          if (!E.pushed && want > E.base) { E.pushed = true; lift.stop(); tm.log("push", Math.round(p.y)); }
          if (E.pushed) lift.set(want);
        }
        const full = lift.get() >= max - 0.5;
        if (full && !E.full) haptic.select();
        E.full = full;
      }
      const r = sc.getBoundingClientRect();
      const free = !inverted || !!sheet || E.full;
      const speed = (d: number) => (d <= 0 ? 0 : Math.min(1.4, d / EDGE) ** 2 * 14);
      const v = (free ? speed(lo - (r.bottom - EDGE)) : 0) - speed(r.top + EDGE - hi);
      if (v) {
        const before = sc.scrollTop;
        sc.scrollTop = before + v;
        if (sc.scrollTop !== before) follow(p.x, p.y);
      }
    }
    E.raf = requestAnimationFrame(edgeStep);
  };
  const edgeStart = (d: EdgeDrag, cx: number, cy: number) => {
    const E = edge.current;
    E.d = d;
    E.pt = { x: cx, y: cy };
    const el = d.kind === "move" ? scroller.current?.querySelector<HTMLElement>(`.cal-line[data-line="${d.line}"]`) : null;
    E.h = el ? el.getBoundingClientRect().height : 38;
    E.base = inverted && !sheet && folded ? footMax() : 0;
    E.pushed = false;
    E.full = E.base > 0;
    if (!E.raf) E.raf = requestAnimationFrame(edgeStep);
  };
  /** The drag is over: the loop stops. A foot it pushed goes back up over the keys' place on a spring, and the canvas
   *  rises with it, carrying what was let go (`row`: a moved line's top on the canvas, the row it lands on; else
   *  the drop point) to just above the keys.
   *  Says whether it moved the canvas. `cy` null: cancelled, the foot just goes back. */
  const edgeEnd = (cy: number | null, row: number | null): boolean => {
    const E = edge.current;
    cancelAnimationFrame(E.raf);
    E.raf = 0;
    E.d = null;
    E.pt = null;
    if (!E.pushed || !inverted || sheet) return false;
    E.pushed = false;
    E.full = false;
    const sc = scroller.current, h = E.h;
    if (!sc || cy === null) { animate(lift, 0, springs.snappy); return false; }
    // how far the canvas must rise to keep what was let go whole above the keys: the row it lands on, not where its
    // spring has it this frame
    requestAnimationFrame(() => {
      const L0 = lift.get(), open = sc.getBoundingClientRect().bottom - L0;
      const bottom = row !== null && board.current ? board.current.getBoundingClientRect().top + row + h : cy + 30;
      const rise = Math.max(0, Math.min(bottom + clearance() - open, sc.scrollHeight - (sc.clientHeight - L0) - sc.scrollTop));
      const s0 = sc.scrollTop;
      tm.busy("card-foot");
      animate(lift, 0, { ...springs.snappy, onUpdate: (v) => { sc.scrollTop = s0 + rise * (L0 > 0 ? 1 - v / L0 : 1); } });
    });
    return true;
  };
  /** A line let go with no foot pushed may land on a row past the edge: the canvas scrolls on, gently, just enough
   *  to show it whole, once it has settled. Never a jump to put it at the top. */
  const reveal = (id: string) => {
    window.setTimeout(() => {
      const sc = scroller.current, el = sc?.querySelector<HTMLElement>(`.cal-line[data-line="${id}"]`);
      if (!sc || !el) return;
      const r = el.getBoundingClientRect(), v = sc.getBoundingClientRect();
      const over = r.bottom + clearance() - v.bottom, under = v.top + 24 - r.top;
      if (over > 0) sc.scrollBy({ top: over, behavior: "smooth" });
      else if (under > 0) sc.scrollBy({ top: -under, behavior: "smooth" });
    }, 260);
  };

  // ----- what's new is in sight (Marcos, 18 Dec: "When a new item gets added the screen should be able to make it
  // visible, never hidden from view") -----
  // Whatever adds lines (a key, a search, a drill, a paste, a container's own lines), the canvas scrolls, gently and
  // only as far as it must, until all of them show whole in its open area: above the keypad, clear of the grip.
  // Read from the model, not the DOM: a line far off isn't mounted. A space just opened keeps its own place.
  const spaceRef = useRef(space);
  spaceRef.current = space;
  const known = useRef<{ at: string; ids: Set<string> } | null>(null);
  const inSight = (ids: string[]) => {
    window.setTimeout(() => {
      const sc = scroller.current, b = board.current;
      const ls = spaceRef.current.lines.filter((l) => ids.includes(l.id));
      if (!sc || !b || !ls.length || tm.moving()) return;
      const { width } = measure();
      const top = b.offsetTop + Math.min(...ls.map((l) => l.y)) - 6;
      const bottom = b.offsetTop + Math.max(...ls.map((l) => l.y)) + H - 6;
      const left = b.offsetLeft + Math.min(...ls.map((l) => l.x)) - 6;
      const right = b.offsetLeft + Math.max(...ls.map((l) => l.x + (width.get(l.id) ?? 48))) + 6;
      const openH = sc.clientHeight - (inverted ? 0 : barH.current) - clearance();
      let dy = 0, dx = 0;
      if (bottom > sc.scrollTop + openH) dy = bottom - (sc.scrollTop + openH);
      if (top - dy < sc.scrollTop + 24) dy = top - 24 - sc.scrollTop; // taller than the open area: its top first
      if (right > sc.scrollLeft + sc.clientWidth - 16) dx = right - (sc.scrollLeft + sc.clientWidth - 16);
      if (left - dx < sc.scrollLeft + 16) dx = left - 16 - sc.scrollLeft;
      if (Math.abs(dy) > 1 || Math.abs(dx) > 1) sc.scrollBy({ top: dy, left: dx, behavior: "smooth" });
    }, 280); // once the new lines have taken their rows, and the keypad its height
  };
  useLayoutEffect(() => {
    const at = open ? `${open.snap}/${open.version}` : "canvas";
    const k = known.current, ids = new Set(space.lines.map((l) => l.id));
    known.current = { at, ids };
    if (!ready || !k || k.at !== at || drag) return;
    const fresh = space.lines.filter((l) => !k.ids.has(l.id)).map((l) => l.id);
    if (fresh.length) inSight(fresh);
  });

  // ----- render -----
  const lines = space.lines;
  // Only lines near the screen are mounted (the canvas grows forever; the DOM doesn't). The window moves in bands,
  // so a scroll re-renders once per 240 px, not once per frame. What's being touched stays mounted wherever it is.
  const [view, setView] = useState({ top: 0, left: 0, h: 900, w: 500 });
  const scrollRaf = useRef(0);
  // Each space keeps its own scroll: a snap or a presupuesto opens at its top, and going back finds the canvas where
  // it was left, the number that opened it still in sight. They share one scroller; before, a scroll inside a
  // presupuesto came back with the canvas and slid that number under the header, a row each time.
  const canvasAt = useRef({ top: 0, left: 0 });
  const wasIn = useRef<string | null>(null);
  useLayoutEffect(() => {
    const sc = scroller.current, now = open?.snap ?? null;
    if (!sc || now === wasIn.current) return;
    if (now) sc.scrollTo({ top: 0, left: 0 });
    else sc.scrollTo({ top: canvasAt.current.top, left: canvasAt.current.left });
    wasIn.current = now;
  }, [open?.snap]);
  const onScroll = () => {
    tm.busy("scroll");
    if (!wasIn.current && scroller.current) canvasAt.current = { top: scroller.current.scrollTop, left: scroller.current.scrollLeft };
    if (scrollRaf.current) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = 0;
      const sc = scroller.current;
      if (!sc) return;
      const top = Math.floor(sc.scrollTop / 240) * 240, left = Math.floor(sc.scrollLeft / 240) * 240;
      setView((v) => (v.top === top && v.left === left && v.h === sc.clientHeight && v.w === sc.clientWidth ? v : { top, left, h: sc.clientHeight, w: sc.clientWidth }));
    });
  };
  useEffect(() => {
    onScroll();
    return () => cancelAnimationFrame(scrollRaf.current);
  }, []);
  const keep = new Set([active?.line, picked, drag?.line, slider?.line, linking?.line].filter(Boolean) as string[]);
  const shown = lines.filter((l) => keep.has(l.id) || (l.y > view.top - 700 && l.y < view.top + view.h + 700 && l.x > view.left - 900 && l.x < view.left + view.w + 700));
  const extentW = Math.max(900, ...lines.map((l) => l.x + 640), ...(open ? [] : doc.snaps.filter((s) => !s.ad).map((s) => s.x + 300)));
  const extentH = Math.max(1400, ...lines.map((l) => l.y + 900), ...(open ? [] : doc.snaps.filter((s) => !s.ad).map((s) => s.y + 900)));

  const nodeTitle = (node: string) => {
    for (const l of space.lines) {
      if (l.id === node) return l.label || `Resultado · ${fmt(res.get(l.id) ?? NaN)}`;
      for (const t of l.toks) if (t.id === node) return `Número · ${t.k === "num" ? fmt(t.v) : ""}`;
    }
    return "Número";
  };

  // Tydlig's menu, so it feels at home: Copy first as a word, delete, then the rest as marks
  /** The menu's arrow does what dragging does: the source waits, marked, for a tap where the link goes. */
  const startLink = (src: string, line: string, tok?: string) => {
    commit();
    setActive(null);
    setPicked(null);
    const n = board.current?.querySelector<HTMLElement>(tok ? `[data-tok='${tok}']` : `[data-k='result'][data-line='${line}']`);
    const o = n ? foot(n) : { x: 0, y: 0 };
    setLinking({ src, line, sx: o.x, sy: o.y });
  };

  const menuItems = (m: Menu): Item[] => {
    const tg = m.target;
    if (tg.kind === "empty")
      return [
        ...(clip ? [{ label: "Pegar", word: true, act: () => paste(m.cx, m.cy) }] : []),
        { label: "Buscar en AD", icon: <IcSearch />, act: () => openSearch(m.cx, m.cy) },
        ...(open ? [] : [{ label: "Snap", icon: <IcSnap />, act: () => startSnap(m.cx, m.cy) }]),
      ];
    if (tg.kind === "snap") {
      const s = doc.snaps.find((x) => x.id === tg.snap)!;
      return [
        { label: "Abrir", word: true, act: () => openSnap(s.id) },
        { label: "Borrar snap", icon: <IcX />, act: () => setDoc((d) => ({ ...d, snaps: d.snaps.filter((x) => x.id !== s.id) })) },
        { label: "Historial", icon: <IcLog />, act: () => setSheet({ kind: "log", node: s.id, title: s.name, snap: s.id }) },
      ];
    }
    const l = lineOf(tg.line)!;
    const tail: Item[] = [
      { label: "Etiqueta", icon: <IcTag />, act: () => setSheet({ kind: "label", line: l.id, text: l.label || "" }) },
      ...(open ? [] : [{ label: "Snap", icon: <IcSnap />, act: () => startSnap(l.x - 10, l.y - 18) }]),
    ];
    if (tg.kind === "result")
      return [
        { label: "Copiar", word: true, act: () => { setClip({ v: res.get(l.id) ?? NaN, line: l.id }); say("Copiado: doble toque en blanco para pegar"); } },
        { label: "Vincular", icon: <IcLink />, act: () => startLink(l.id, l.id) },
        { label: "Borrar línea", icon: <IcX />, act: () => removeLine(l.id) },
        { label: "Historial", icon: <IcLog />, act: () => setSheet({ kind: "log", node: l.id, title: nodeTitle(l.id) }) },
        ...tail,
      ];
    const t = l.toks.find((x) => x.id === tg.tok)!;
    const value = t.k === "num" ? t.v : t.k === "ref" ? res.get(t.to) ?? NaN : t.k === "cap" ? space.caps[t.cap]?.v ?? NaN : NaN;
    const head0: Item[] = [
      { label: "Copiar", word: true, act: () => { setClip({ v: value, line: sourceOf(l, t.id) }); say("Copiado: doble toque en blanco para pegar"); } },
      ...(sourceOf(l, t.id) ? [{ label: "Vincular", icon: <IcLink />, act: () => startLink(sourceOf(l, t.id)!, l.id, t.id) }] : []),
      { label: "Borrar", icon: <IcX />, act: () => removeTok(l.id, t.id) },
    ];
    if (t.k === "cap") {
      const c = space.caps[t.cap];
      return [
        ...head0,
        ...(sys.children(c.q).length ? [{ label: "Abrir: de qué está hecho", icon: <IcOpen />, act: () => drill(l.id, c.id) }] : []),
        ...(c.drift ? [{ label: "Tomar valor nuevo", icon: <IcRefresh />, act: () => takeDrift(c.id) }] : []),
        { label: c.frozen ? "Descongelar" : "Congelar", icon: c.frozen ? <IcUnlock /> : <IcLock />, act: () => setFrozen(c.id, !c.frozen) },
        { label: "Historial", icon: <IcLog />, act: () => setSheet({ kind: "log", node: c.id, title: c.label }) },
        ...tail,
      ];
    }
    return [
      ...head0,
      ...(t.k === "ref" ? [{ label: "Romper el link", icon: <IcUnlink />, act: () => unlink(l.id, t.id) }] : []),
      ...(t.k === "num" ? [{ label: "Deslizar", icon: <IcSlider />, act: () => openSlider(l.id, t.id, t.v) }] : []),
      ...(t.k === "num" ? [{ label: "Cero", icon: <IcZero />, act: () => zero(l.id, t.id) }] : []),
      { label: "Historial", icon: <IcLog />, act: () => setSheet({ kind: "log", node: t.k === "ref" ? t.to : t.id, title: nodeTitle(t.k === "ref" ? t.to : t.id) }) },
      ...tail,
    ];
  };

  const paste = (cx: number, cy: number) => {
    if (!clip) return;
    const live = clip.line && space.lines.some((l) => l.id === clip.line || l.toks.some((t) => t.id === clip.line));
    const nl = newLine(cx - 12, cy - ROWH / 2, [live ? { k: "ref", id: uid("r"), to: clip.line! } : { k: "num", id: uid("n"), v: clip.v }], true);
    setActive({ line: nl.id });
    window.setTimeout(settle);
  };

  /** Take one item out of its line, with the operator that tied it to the rest. */
  const removeTok = (lineId: string, tokId: string) => {
    edit((s) => ({
      ...s,
      lines: s.lines.map((l) => {
        if (l.id !== lineId) return { ...l, toks: l.toks.map((t) => (t.k === "ref" && t.to === tokId ? ({ k: "num", id: uid("n"), v: res.get(tokId) ?? 0 } as Tok) : t)) };
        const i = l.toks.findIndex((t) => t.id === tokId);
        const toks = [...l.toks];
        const cut = i > 0 && toks[i - 1].k === "op" ? [i - 1, 2] : toks[i + 1]?.k === "op" ? [i, 2] : [i, 1];
        toks.splice(cut[0], cut[1]);
        return { ...l, toks };
      }),
    }));
    window.setTimeout(settle);
  };

  /** Tydlig's slider: the number follows the finger along a track under its line, and all that reads from it. */
  const openSlider = (lineId: string, tokId: string, v0: number) => {
    commit();
    setActive(null);
    setPicked(null);
    setSlider({ line: lineId, tok: tokId, v0 });
    tm.log("slider", "open");
  };
  const scrub = useCallback((v: number) => {
    if (!slider) return;
    edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === slider.line ? { ...l, toks: l.toks.map((t) => (t.id === slider.tok && t.k === "num" ? { ...t, v } : t)) } : l)) }));
  }, [slider, edit]);

  /** A link becomes the number it showed. */
  const unlink = (lineId: string, tokId: string) => {
    edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === lineId ? { ...l, toks: l.toks.map((t) => (t.id === tokId && t.k === "ref" ? ({ k: "num", id: uid("n"), v: res.get(t.to) ?? 0 } as Tok) : t)) } : l)) }));
    window.setTimeout(settle);
  };

  const marked = menu ? (menu.target.kind === "tok" ? menu.target.tok : menu.target.kind === "result" ? menu.target.line : null) : linking ? linking.src : null;

  // Lines on the grid: every line on a row, none on another. The one being written keeps its place and pushes;
  // a neighbour in its way moves down a row (and pushes the next). An empty line that isn't being written goes.
  useLayoutEffect(() => {
    if (!ready || drag?.kind === "move") return;
    const empty = space.lines.filter((l) => !l.toks.length && l.id !== active?.line).map((l) => l.id);
    const { width, fixed } = measure();
    const next = arrange(space.lines.filter((l) => !empty.includes(l.id)), (id) => width.get(id) ?? 48, active?.line, fixed);
    const moved = next.filter((l, i) => l !== space.lines.filter((x) => !empty.includes(x.id))[i]);
    if (!empty.length && !moved.length) return;
    const at = new Map(next.map((l) => [l.id, l]));
    edit((s) => ({ ...s, lines: s.lines.filter((l) => !empty.includes(l.id)).map((l) => (at.has(l.id) ? { ...l, x: at.get(l.id)!.x, y: at.get(l.id)!.y } : l)) }), true);
  });

  return (
    <Vvt radius={28} gutter={6} className={`cal-frame${inverted ? " inv" : ""}`}>
      <div className="cal" ref={calRef}>
        <motion.div className="cal-card" style={inverted ? { marginBottom: cardFoot } : undefined}>
        {/* the hoja has no header: it is all spreadsheet, its chrome behind ⋮ at the card's foot */}
        {!hojaBook && (
        <header className="cal-top">
          {open && snapOpen ? (
            <div className="cal-snaphead">
              <button className="cal-back" onClick={() => { setOpen(null); setActive(null); setPicked(null); setSheet(null); }} aria-label="Volver al canvas">
                <IcBack />
              </button>
              <div className="cal-snapname">{snapOpen.name}</div>
            </div>
          ) : null}
          {open && snapOpen ? (
            <div className="cal-versions cal-strip" ref={tagStrip}>
              {snapOpen.versions.map((v) => (
                <button key={v.id} className={`cal-chip ${v.id === open.version ? "on" : ""}`} onClick={() => { setOpen({ snap: snapOpen.id, version: v.id }); window.setTimeout(() => refresh({ snap: snapOpen.id, version: v.id }), 300); }}>
                  {v.parent ? "fork" : "principal"} · {v.who}
                </button>
              ))}
            </div>
          ) : null}
          {open && snapOpen ? null : (
            <div className="cal-label">
              <Brick />
              <span>Cal35</span>
              <i />
              <b className="cal-demo">DEMO</b>
              <b className="cal-eva">{lab}</b>
            </div>
          )}
          {bench && (
            <div className="cal-bench cal-strip">
              <span>Banco</span>
              <button onClick={postLate}>+ movimiento AD{late ? ` · ${late}` : ""}</button>
              <button onClick={() => setWho((w) => (w === "Marcos" ? "Daniela" : "Marcos"))}>Quién: {who}</button>
              <button onClick={reset}>Reiniciar</button>
              {inverted && <button onClick={swapHandle}>Manija: {handle.toUpperCase()}</button>}
              <button
                onClick={() => {
                  const st = tm.stats;
                  tm.flush();
                  navigator.clipboard?.writeText(tm.dump()).catch(() => {});
                  say(`${st.gestures} gestos · ${st.janks} saltos · peor ${st.worst} ms · ${Math.round(st.docBytes / 1024)} KB · ${st.chainEntries} entradas`);
                }}
              >
                Telemetría
              </button>
            </div>
          )}
        </header>
        )}

        {hojaBook && <HojaBody st={hoja} lite={hojaForm === "lite"} drift={drift} txt={txt} />}
        <div ref={scroller} className={`cal-scroll${hojaBook ? " away" : ""}`} onScroll={onScroll} aria-hidden={hojaBook ? true : undefined}>
          <div
            ref={board}
            className={`cal-board ${snapping ? "snapping" : ""}`}
            style={{ width: extentW, height: extentH }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onClick={onClick}
            onPointerCancel={() => { if (g.current) clearTimeout(g.current.timer); g.current = null; if (drag) { tm.end(`drag-${drag.kind}`, "cancel"); edgeEnd(null, null); if (drag.kind === "move") land(drag.line, places.current.get(drag.line)?.x.get() ?? 0, places.current.get(drag.line)?.y.get() ?? 0); } setDrag(null); }}
            onContextMenu={(e) => e.preventDefault()}
          >
            {!lines.length && !(doc.snaps.length && !open) && (
              <div className="cal-hint">
                Tocá para escribir.
                <br />
                Doble toque para buscar en AD o hacer un snap.
              </div>
            )}
            {!open &&
              doc.snaps.filter((s) => !s.ad).map((s) => (
                <div key={s.id} className="cal-snap" data-k="snap" data-snap={s.id} style={{ left: s.x, top: s.y }}>
                  <div className="cal-snap-ic"><IcSnap /></div>
                  <div className="cal-snap-tx">
                    <b>{s.name}</b>
                    <span>
                      {s.versions[0].lines.length} líneas · {s.owner}
                      {s.versions.length > 1 ? ` · ${s.versions.length - 1} fork${s.versions.length > 2 ? "s" : ""}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            <Profiler id="lines" onRender={tm.onRender}>
              {shown.map((l) => (
                <LineView
                  key={l.id}
                  line={l}
                  caps={space.caps}
                  value={res.get(l.id) ?? NaN}
                  res={res}
                  curs={curs}
                  active={active?.line === l.id ? active : null}
                  picked={picked === l.id}
                  dragging={drag?.line === l.id ? drag.kind : null}
                  marked={marked && (marked === l.id || l.toks.some((t) => t.id === marked)) ? marked : null}
                  delays={delays}
                  place={place}
                />
              ))}
            </Profiler>
            {drag?.kind === "result" && <LinkArrow x0={drag.sx} y0={drag.sy} x={dragX} y={dragY} lift={14} />}
            {linking?.moved && <LinkArrow x0={linking.sx} y0={linking.sy} x={dragX} y={dragY} lift={0} />}
            {drag?.kind === "result" && (
              <motion.div className="cal-ghost" style={{ x: dragX, y: ghostY }}>
                {fmtCur(res.get(drag.src) ?? NaN, curs.get(drag.src), Math.abs(res.get(drag.src) ?? 0) >= 10_000)}
              </motion.div>
            )}
            {slider && lineOf(slider.line) && (
              <Slider key={`${slider.line}/${slider.tok}`} x={lineOf(slider.line)!.x} y={lineOf(slider.line)!.y + 40} v0={slider.v0} set={scrub} done={() => settle()} />
            )}
            {snapping && (
              <div
                className="cal-snaprect"
                style={{ left: Math.min(snapping.x0, snapping.x1), top: Math.min(snapping.y0, snapping.y1), width: Math.abs(snapping.x1 - snapping.x0), height: Math.abs(snapping.y1 - snapping.y0) }}
              />
            )}
          </div>
        </div>
        {/* folded, a small key in the card's lower right corner brings the keys back (Marcos, 18 Dec: "a small
            stroked button with blocks as calculator symbol"); it springs in as the card covers them, and out */}
        <AnimatePresence>
          {inverted && folded && !sheet && !hojaBook && (
            <motion.button
              key="calc"
              className="cal-calc"
              style={{ borderBottomRightRadius: CALC_CORNER }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={springs.popping}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); haptic.select(); setFolded(false); }}
              aria-label="Mostrar el teclado"
            >
              <IcCalc />
            </motion.button>
          )}
        </AnimatePresence>
        {inverted && handle === "a" && !hojaBook && (
          <div className="cal-foot" onPointerDown={footDown} onPointerMove={footMove} onPointerUp={(e) => footUp(e)} onPointerCancel={(e) => footUp(e, true)} onClick={(e) => e.stopPropagation()} aria-label="Teclado: arrastrá o tocá">
            <i />
          </div>
        )}
        {hojaBook && (
          // the formula bar is the card's foot, right on the keys: it rides with them (a) and with the keyboard.
          // Handle a: the foot is still the handle; a drag that turns up or down takes it, a tap is the bar's
          <div
            ref={footRef}
            className={inverted && handle === "a" ? "cal-foot bar" : "cal-hojafoot"}
            onPointerDown={inverted && handle === "a" ? softDown : undefined}
            onPointerMove={inverted && handle === "a" ? softMove : undefined}
            onPointerUp={inverted && handle === "a" ? softUp : undefined}
            onPointerCancel={inverted && handle === "a" ? (e) => softUp(e, true) : undefined}
          >
            {inverted && handle === "a" && <i />}
            <FormulaBar st={hoja} txt={txt} more={openMore} keys={() => { setSwEdit(false); setFolded((f) => !f); }} keysIcon={<IcCalc />} />
          </div>
        )}
        </motion.div>

        {snapping && (
          <div className="cal-banner">
            <span>Doble toque donde termina el snap</span>
            <button onClick={() => setSnapping(null)}>Cancelar</button>
          </div>
        )}
        {linking && (
          <div className="cal-banner">
            <span>Tocá dónde va el link: una línea o el blanco</span>
            <button onClick={() => setLinking(null)}>Cancelar</button>
          </div>
        )}
        {toast && <div className="cal-toast">{toast}</div>}

        <AnimatePresence>
          {more && hojaBook && (
            <MoreMenu
              key="more"
              bottom={more.bottom}
              max={more.max}
              close={() => setMore(null)}
              sections={[
                hojaForm === "full" && hoja.ver.pages.length > 1 ? hoja.ver.pages.map((p, i) => ({ label: p.name, check: i === hoja.pg, act: () => { hoja.setPg(i); hoja.setSel(null); } })) : [],
                [
                  { label: PAGE_NAMES.ver, value: hoja.ver.tag, act: () => goPage("ver") },
                  { label: "Editar teclados", act: () => { setFolded(false); setSwEdit(true); } },
                ],
                [{ label: "Volver al canvas", act: closeHoja }],
              ]}
              bench={bench ? (
                <>
                  <button onClick={postLate}>+ movimiento AD{late ? ` · ${late}` : ""}</button>
                  <button onClick={() => setWho((w) => (w === "Marcos" ? "Daniela" : "Marcos"))}>Quién: {who}</button>
                  <button onClick={() => { const f = hojaForm === "full" ? "lite" : "full"; setHojaForm(f); try { localStorage.setItem("cal35.hojaform", f); } catch {} hoja.setSel(null); setSwAt(0); }}>Hoja: {hojaForm === "full" ? "completa" : "ligera"}</button>
                  {inverted && <button onClick={swapHandle}>Manija: {handle.toUpperCase()}</button>}
                  <button onClick={reset}>Reiniciar</button>
                </>
              ) : undefined}
            />
          )}
        </AnimatePresence>
        {menu && (
          <>
            <div className="cal-scrim" onPointerDown={() => setMenu(null)} />
            <MenuView m={menu} items={menuItems(menu)} close={() => setMenu(null)} />
          </>
        )}

        <Profiler id="bar" onRender={tm.onRender}>
        <Bar kb={inverted ? kbm : undefined} recede={inverted && handle === "a" ? { scale: keysScale, opacity: keysFade } : undefined} drop={inverted && handle === "b" ? lift : undefined} sheet={sheet} page={!sheet && !folded && !hojaBook ? page : undefined} close={() => setSheet(null)} fold={() => setFolded(true)} onHeight={(h) => { barH.current = h; barHeight.set(h); }}>
          {sheet?.kind === "search" ? (
            <Search sheet={sheet} setText={(text) => setSheet({ ...sheet, text })} insert={insertCaptures} />
          ) : sheet?.kind === "log" ? (
            <LogView sheet={sheet} space={space} doc={doc} />
          ) : sheet?.kind === "label" ? (
            <LabelEdit
              sheet={sheet}
              save={(text) => {
                edit((s) => ({ ...s, lines: s.lines.map((l) => (l.id === sheet.line ? { ...l, label: text || undefined } : l)) }));
                setSheet(null);
              }}
            />
          ) : folded && !inverted ? (
            <div className="cal-folded">
              <button className="cal-key fn" onClick={() => setFolded(false)} aria-label="Teclado"><IcKeys /></button>
              <span>Tocá un número o el canvas para escribir</span>
              <button className="cal-key find" onClick={() => openSearch()} aria-label="Buscar en AD"><IcSearch /></button>
            </div>
          ) : (
            <>
            {inverted && handle === "b" && (
              <div className="cal-kgrip" onPointerDown={footDown} onPointerMove={footMove} onPointerUp={(e) => footUp(e)} onPointerCancel={(e) => footUp(e, true)} onClick={(e) => e.stopPropagation()} aria-label="Teclado: arrastrá o tocá">
                <i />
              </div>
            )}
            {hojaBook ? (
              swEdit ? (
                <SwEdit layout={sw.layout} set={sw.set} done={() => setSwEdit(false)} />
              ) : (
                <>
                  {!typing && <Dots ids={sw.visible} at={Math.min(swAt, sw.visible.length - 1)} go={setSwAt} edit={() => { hoja.commit("stay"); setSwEdit(true); }} />}
                  <Pad page={Math.min(swAt, sw.visible.length - 1)} setPage={setSwAt} lock={typing} className={`sw${typing ? " typing" : ""}`}>
                    {sw.visible.map((id) =>
                      id === "num" ? <Keys key="num" rows={MAIN} press={press} />
                      : id === "fx" ? <Keys key="fx" rows={FX} press={press} />
                      : <SwPage key={id} id={id} st={hoja} model={hojaBook.model} edit={() => { hoja.commit("stay"); setSwEdit(true); }} write={writeText} />,
                    )}
                  </Pad>
                </>
              )
            ) : (
            <Pad page={page} setPage={setPage}>
              <TapeView tape={doc.tape ?? []} lives={(id) => space.lines.some((l) => l.id === id)} pick={fromTape} findBC={(q) => openSearch(undefined, undefined, q)} />
              <Keys rows={MAIN} press={press} />
              <Keys rows={MORE} press={press} />
            </Pad>
            )}
            </>
          )}
        </Bar>
        </Profiler>
      </div>
    </Vvt>
  );
}

// ----- a line on the canvas -----

type LineProps = { line: Line; caps: Caps; value: number; res: Map<string, number>; curs: Map<string, Cur | undefined>; active: { tok?: string; draft?: string; fresh?: boolean } | null; picked: boolean; dragging: "result" | "move" | null; delays: Map<string, number>; marked: string | null; place: (id: string, mv: { x: MotionValue<number>; y: MotionValue<number> } | null) => void };
// A line re-renders only when something it shows changed: itself, its focus, or a value one of its links reads.
const sameLine = (a: LineProps, b: LineProps) =>
  a.line === b.line && a.caps === b.caps && a.value === b.value && a.curs.get(a.line.id) === b.curs.get(b.line.id) && a.active === b.active && a.picked === b.picked && a.dragging === b.dragging && a.delays === b.delays && a.marked === b.marked && a.place === b.place &&
  a.line.toks.every((t) => t.k !== "ref" || (a.res.get(t.to) === b.res.get(t.to) && a.curs.get(t.to) === b.curs.get(t.to)));

const LineView = memo(function LineView({ line, caps, value, res, curs, active, picked, dragging, delays, marked, place }: LineProps) {
  const mk = (id: string) => (marked === id ? " marked" : "");
  // its place as motion values: a spring carries it to its row; a move drag writes them straight from the finger
  const x = useMotionValue(line.x), y = useMotionValue(line.y);
  useLayoutEffect(() => { place(line.id, { x, y }); return () => place(line.id, null); }, [line.id, place, x, y]);
  useEffect(() => {
    if (dragging === "move" || (x.get() === line.x && y.get() === line.y)) return;
    tm.busy("line");
    const a = animate(x, line.x, springs.snappy), b = animate(y, line.y, springs.snappy);
    return () => { a.stop(); b.stop(); };
  }, [line.x, line.y, dragging, x, y]);
  const single = line.toks.length === 1 && line.toks[0].k === "cap" && (!line.as || line.as === "CRC");
  const lineCur = curs.get(line.id);
  const money = line.toks.some((t) => t.k === "cap") || line.toks.some((t) => t.k === "ref" && Math.abs(res.get((t as { to: string }).to) ?? 0) >= 10_000);
  const pct = line.label?.includes("%");
  return (
    <motion.div
      className={`cal-line ${active ? "active" : ""} ${dragging === "move" ? "moving" : ""}`}
      data-k="line"
      data-line={line.id}
      style={{ x, y }}
    >
      {line.label && <div className="cal-linelabel">{line.label}</div>}
      <div className="cal-row">
        {line.toks.map((t) => {
          if (t.k === "op") return <span key={t.id} className="cal-op">{t.op}</span>;
          if (t.k === "fn") return <span key={t.id} className="cal-op cal-fn">{t.fn}</span>;
          if (t.k === "pct") return <span key={t.id} className="cal-op cal-pct">%</span>;
          if (t.k === "par") return <span key={t.id} className="cal-op">{t.p}</span>;
          if (t.k === "num") {
            const editing = active?.tok === t.id;
            return (
              <span key={t.id} className={`cal-num ${editing ? "editing" : ""}${editing && active!.fresh ? " fresh" : ""}${mk(t.id)}`} data-k="tok" data-line={line.id} data-tok={t.id}>
                {editing ? <span>{(t.cur === "USD" ? "$" : t.cur === "CRC" ? "₡" : "") + ((active!.draft || "0").replace("-", "−"))}</span> : <Flap text={t.sym ?? (t.cur ? fmtCur(t.v, t.cur) : fmt(t.v))} delay={delays.get(t.id)} />}
                {editing && <i className="cal-caret" />}
              </span>
            );
          }
          if (t.k === "ref")
            return (
              <span key={t.id} className={`cal-ref${mk(t.id)}`} data-k="tok" data-line={line.id} data-tok={t.id}>
                <Flap text={fmtCur(res.get(t.to) ?? NaN, curs.get(t.to), Math.abs(res.get(t.to) ?? 0) >= 10_000)} delay={delays.get(t.to)} />
              </span>
            );
          const c = caps[t.cap];
          if (!c) return <span key={t.id} className="cal-cap">?</span>;
          return (
            <span key={t.id} className={`cal-cap ${c.frozen ? "frozen" : ""} ${c.drift ? "drift" : ""}${mk(t.id)}`} data-k="tok" data-line={line.id} data-tok={t.id}>
              <b className="cal-src">AD</b>
              {c.frozen && <IcLockS />}
              <Flap text={fmt(c.v, true)} delay={delays.get(t.id)} />
              {c.drift && <em className="cal-driftmark">ahora {fmt(c.drift.v, true)} · {c.drift.v >= c.v ? "+" : "−"}{fmt(Math.abs((c.drift.v - c.v) / (c.v || 1)) * 100)} %</em>}
            </span>
          );
        })}
        {active && !active.tok && <span className="cal-empty"><i className="cal-caret" /></span>}
        {!single && line.toks.length > 0 && (
          <>
            <span className="cal-eq" data-k="eq" data-line={line.id}>=</span>
            <span className={`cal-res ${picked ? "picked" : ""} ${dragging === "result" ? "lifted" : ""}${mk(line.id)}`} data-k="result" data-line={line.id}>
              <Flap text={Number.isFinite(value) ? (pct && !lineCur ? fmt(Math.round(value * 100) / 100) + " %" : fmtCur(value, lineCur, money)) : "…"} delay={delays.get(line.id)} />
            </span>
          </>
        )}
        {single && <span className={`cal-handle ${picked ? "picked" : ""}${mk(line.id)}`} data-k="result" data-line={line.id} aria-label="Tomar este número" />}
      </div>
    </motion.div>
  );
}, sameLine);

// ----- the bar: the keypad, and the sheets it turns into (one element: it takes the sheet's shape on a spring) -----

function Bar({ children, sheet, page, close, fold, onHeight, recede, drop, kb }: { children: ReactNode; sheet: Sheet; page?: number; close: () => void; fold: () => void; onHeight: (h: number) => void; recede?: { scale: MotionValue<number>; opacity: MotionValue<number> }; drop?: MotionValue<number>; kb?: MotionValue<number> }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  // its height follows what it holds, written straight to the element (no render per resize), on a spring
  useLayoutEffect(() => {
    const el = inner.current, o = outer.current;
    if (!el || !o) return;
    // the first fit is set; every one after goes on a spring (a sheet growing out of the keypad is one element)
    let first = true, run: { stop: () => void } | null = null;
    const fit = () => {
      const h = el.offsetHeight + 2;
      onHeight(el.offsetHeight);
      if (first) { o.style.height = `${h}px`; first = false; return; }
      run?.stop();
      tm.busy("bar-size");
      run = animate(o, { height: h }, springs.expanding);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => { ro.disconnect(); run?.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measured once; onHeight only reports
  }, []);
  // Pull down to close a sheet, or to fold the keypad. One value, 0 at rest; the finger writes it, against tension
  // past the first pixels (Losa Flotante: travel = MAX·(1 − e^(−finger/MAX))); let go, it closes on distance or on
  // a flick, and springs home carrying the finger's speed. No CSS transition on it, no render per frame.
  const y = useMotionValue(0);
  const pull = useRef<{ y0: number; tr: Track } | null>(null);
  const MAX = 150;
  const cornerL = useVvvCorner(8, 8, 20);
  const cornerR = useVvvCorner(8, 8, 20);
  // inverted, the bar has no surface: the corner keys are what sits by the frame's corners (8 in from each edge)
  const keyCorner = useVvvCorner(8, 8, 11);
  const release = (cancel: boolean, now?: number) => {
    const p = pull.current;
    pull.current = null;
    if (!p) return;
    const v = p.tr.velocity(now).y; // px/ms, from every sample the screen took
    const go = !cancel && (y.get() > 56 || (v > 0.45 && y.get() > 10));
    tm.end("bar-pull", go ? "close" : "back");
    if (go) { haptic.select(); if (sheet) close(); else fold(); }
    animate(y, 0, { ...springs.snappy, velocity: go ? 0 : -Math.abs(v) * 300 });
  };
  return (
    <motion.div
      ref={outer}
      className={`cal-bar ${sheet ? "sheet" : ""}`}
      style={{ y: drop && !sheet ? drop : y, borderBottomLeftRadius: cornerL, borderBottomRightRadius: cornerR, ["--kc" as string]: keyCorner, ...(kb ? { ["--kbm" as string]: kb } : {}) }} /* the keyboard's spring as a variable, never an inline margin: one left behind would hold a sheet on the frame's floor */
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest(".cal-grip")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        y.stop();
        pull.current = { y0: e.clientY - y.get(), tr: track() };
        pull.current.tr.add(e);
        tm.begin("bar-pull");
      }}
      onPointerMove={(e) => {
        const p = pull.current;
        if (!p) return;
        const raw = e.clientY - p.y0;
        y.set(raw > 0 ? MAX * (1 - Math.exp(-raw / MAX)) : -6 * (1 - Math.exp(raw / 30)));
        p.tr.add(e);
      }}
      onPointerUp={(e) => release(false, e.timeStamp)}
      onPointerCancel={() => release(true)}
    >
      <motion.div ref={inner} className="cal-bar-in" style={recede && !sheet ? { scale: recede.scale, opacity: recede.opacity, transformOrigin: "50% 100%" } : undefined}>
        <div className="cal-grip">
          {/* on the keypad the grip is also its page dots: the page you're on is the long one */}
          {page !== undefined &&
            [0, 1, 2].map((i) => <motion.i key={i} initial={false} animate={{ width: i === page ? 16 : 5 }} transition={springs.snappy} />)}
        </div>
        <div key={sheet?.kind ?? "keys"} className="cal-swap">{children}</div>
        {sheet && (
          <button className="cal-close" onClick={close}>
            Cerrar
          </button>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Tydlig's slider, under its line: the thumb follows the finger, the value goes with it, squared from the middle
 *  so small moves are fine and the ends reach far (± the number's own size, at least 10). Past the ends, tension. */
function Slider({ x, y, v0, set, done }: { x: number; y: number; v0: number; set: (v: number) => void; done: () => void }) {
  const W = 248, R = W / 2 - 16;
  const span = Math.max(10, Math.abs(v0));
  const step = Math.pow(10, Math.floor(Math.log10(span)) - 2);
  const valueAt = (px: number) => { const p = Math.max(-1, Math.min(1, px / R)); return Math.round((v0 + Math.sign(p) * p * p * span) / step) * step; };
  const thumb = useMotionValue(0);
  const g = useRef<{ x0: number; last: number } | null>(null);
  const raf = useRef(0);
  const next = useRef<number | null>(null);
  useEffect(() => () => { cancelAnimationFrame(raf.current); setQuiet(false); }, []);
  const end = () => {
    if (!g.current) return;
    g.current = null;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    if (next.current !== null) { set(next.current); next.current = null; }
    setQuiet(false);
    tm.end("slider");
    haptic.select();
    done();
    const t = thumb.get();
    if (Math.abs(t) > R) animate(thumb, Math.sign(t) * R, springs.snappy);
  };
  return (
    <div
      className="cal-slider"
      style={{ left: x - 8, top: y, width: W }}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        thumb.stop();
        g.current = { x0: e.clientX - thumb.get(), last: NaN };
        setQuiet(true);
        haptic.select();
        tm.begin("slider");
      }}
      onPointerMove={(e) => {
        const s = g.current;
        if (!s) return;
        const px = e.clientX - s.x0;
        const over = Math.abs(px) - R;
        thumb.set(over > 0 ? Math.sign(px) * (R + 18 * (1 - Math.exp(-over / 40))) : px);
        const v = valueAt(px);
        if (v === s.last) return;
        s.last = v;
        // one write a frame at most: the value goes to the doc on the next frame, whatever the pointer rate
        next.current = v;
        if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; if (next.current !== null) { set(next.current); next.current = null; } });
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={(e) => e.stopPropagation()}
    >
      <span className="cal-slider-end">{fmt(valueAt(-R))}</span>
      <div className="cal-slider-track">
        <i className="cal-slider-mid" />
        <motion.b className="cal-slider-thumb" style={{ x: thumb }} />
      </div>
      <span className="cal-slider-end">{fmt(valueAt(R))}</span>
    </div>
  );
}

// Calcbot's keypad: three pages on one strip. Left of the keys, the tape; right of them, more keys.
// Tydlig's keypad, in Cal35's dress (Marcos, 18 Dec): a header row (the brackets, each its own key, sharing the first
// place; search, delete, and ÷ at its end, heading the operations), the digits under it, and the other operations in their own column on the right,
// as tall as the digits' rows, = a tad taller, at the foot. Marcos: "operation buttons can't be this small".
type Layout = { head: (string | string[])[]; body: string[][]; ops: string[] };
const HEAD = [["(", ")"], "search", "⌫", "÷"];
const OPS = ["×", "−", "+", "="];
const MAIN: Layout = { head: HEAD, body: [["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"], ["0", ".", "±"]], ops: OPS };
const MORE: Layout = { head: HEAD, body: [["₡", "$", "⇄"], ["√", "x²", "^"], ["1/x", "%", "±"], ["π", "000", "AC"]], ops: OPS };
/** The hoja's formula keyboard (Numbers' own has one): functions, separators, comparisons. */
const FX: Layout = { head: [[";", ":"], "&", '"', "⌫"], body: [["SUMA", "PROMEDIO", "SI"], ["MIN", "MAX", "CONTAR"], ["REDONDEAR", "SUMAR.SI", "SI.ERROR"], ["ABS", "RAIZ", "AD"]], ops: ["<", ">", "≠", "="] };

/** The strip under the finger: it follows a sideways drag (rubber-banding past either end) and lands on a page on a
 *  spring, carrying the release velocity. A drag that turned sideways is not a tap: its click is swallowed. */
function Pad({ page, setPage, children, lock, className }: { page: number; setPage: (p: number) => void; children: ReactNode[]; lock?: boolean; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const w = useRef(0);
  const x = useMotionValue(0);
  const g = useRef<{ id: number; x: number; y: number; x0: number; lock?: "h" | "v"; tr: Track } | null>(null);
  const swallow = useRef(false);
  const n = children.length;
  useLayoutEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(() => { w.current = el.offsetWidth; if (!g.current) x.set(-page * w.current); });
    ro.observe(el);
    w.current = el.offsetWidth;
    x.set(-page * w.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measured once; the page lands by the effect below
  }, []);
  // a flick that turns the page hands its speed to the spring, so the landing carries on from the finger
  const fling = useRef(0);
  useEffect(() => {
    tm.busy("pad");
    const c = animate(x, -page * w.current, { ...springs.snappy, velocity: fling.current * 1000 });
    fling.current = 0;
    return () => c.stop();
  }, [page, x]);
  const land = (v = 0) => {
    const at = -x.get() / (w.current || 1);
    let to = Math.round(at);
    if (Math.abs(v) > 0.35) to = v < 0 ? Math.ceil(at) : Math.floor(at);
    to = Math.max(0, Math.min(n - 1, to));
    if (to !== page) { haptic.select(); fling.current = v; setPage(to); }
    else animate(x, -to * w.current, { ...springs.snappy, velocity: v * 1000 });
  };
  return (
    <div
      ref={wrap}
      className={`cal-pad${className ? ` ${className}` : ""}`}
      onPointerDown={(e) => {
        if (lock) return; // the double stack: the page being written stays
        const on = e.target as HTMLElement;
        if (on.closest(".sw-chips") || (on.matches("input") && on === document.activeElement)) return; // a strip of its own, a field being written: theirs, not a page turn
        if (g.current) { land(); g.current = null; return; } // a second finger: settle
        g.current = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: x.get(), tr: track() };
        g.current.tr.add(e);
      }}
      onPointerMove={(e) => {
        const s = g.current;
        if (!s || s.id !== e.pointerId) return;
        const dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (!s.lock && Math.hypot(dx, dy) > 8) {
          s.lock = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
          if (s.lock === "h") { wrap.current!.setPointerCapture(e.pointerId); swallow.current = true; tm.begin("pad"); }
        }
        if (s.lock !== "h") return;
        const min = -(n - 1) * w.current;
        let to = s.x0 + dx;
        if (to > 0) to *= 0.32; // the ends give, with friction
        else if (to < min) to = min + (to - min) * 0.32;
        x.set(to);
        s.tr.add(e);
      }}
      onPointerUp={(e) => {
        const s = g.current;
        if (!s || s.id !== e.pointerId) return;
        g.current = null;
        if (s.lock !== "h") return;
        // velocity from every sample of the last 60 ms; a finger that rested has none
        const v = s.tr.velocity(e.timeStamp).x;
        tm.end("pad", v.toFixed(2));
        land(v);
        window.setTimeout(() => (swallow.current = false), 60);
      }}
      onPointerCancel={() => { if (g.current) { g.current = null; tm.end("pad", "cancel"); land(); } swallow.current = false; }}
      onClickCapture={(e) => { if (swallow.current) { e.stopPropagation(); e.preventDefault(); swallow.current = false; } }}
    >
      <motion.div className="cal-pages" style={{ x }}>
        {children.map((c, i) => (
          <div key={i} className={`cal-page${i === page ? " on" : ""}`} inert={i !== page}>
            {c}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

function Keys({ rows, press }: { rows: Layout; press: (k: string) => void }) {
  const key = (k: string, i: number, where: string) => (
        <button
          key={i}
          className={`cal-key ${/^[÷×−+]$/.test(k) ? "op" : k === "=" ? "eq" : k === "search" ? "find" : /^[0-9.]$|^000$/.test(k) ? "" : /^[A-Z][A-Z.]+$/.test(k) ? "fn word" : "fn"}${where}`}
          onPointerDown={(e) => { e.preventDefault(); e.currentTarget.classList.add("down"); haptic.select(); }}
          onPointerUp={(e) => e.currentTarget.classList.remove("down")}
          onPointerLeave={(e) => e.currentTarget.classList.remove("down")}
          onPointerCancel={(e) => e.currentTarget.classList.remove("down")}
          onClick={() => {
            // a key's answer must paint within two frames: slower ones go to telemetry
            const t = performance.now();
            press(k);
            requestAnimationFrame(() => requestAnimationFrame(() => { const ms = performance.now() - t; if (ms > 40) tm.log("key", k, Math.round(ms)); }));
          }}
          aria-label={k === "search" ? "Buscar en AD" : k === "⇄" ? "Pasar de moneda" : k === "±" ? "Más o menos" : k}
        >
          {k === "search" ? <IcSearch /> : k === "⌫" ? <IcBackspace /> : k === "⇄" ? (
            <span className="cal-key-tc"><IcSwap /><small>TC {fmt(TC)}</small></span>
          ) : k === "±" ? <span className="cal-pm"><sup>+</sup>/<sub>−</sub></span> : k === "x²" ? <span>x<sup>2</sup></span> : k === "^" ? <span>x<sup>y</sup></span> : k}
        </button>
  );
  const body = rows.body.flat();
  return (
    <div className="cal-keys">
      <div className="cal-keys-head">
        {rows.head.map((k, i) => (Array.isArray(k) ? <div key={i} className="cal-keys-pair">{k.map((x, j) => key(x, j, " head"))}</div> : key(k, i, k === "÷" ? "" : " head")))}
      </div>
      {/* the keys at the frame's lower corners are marked: inverted, they take its curve */}
      <div className="cal-keys-body">{body.map((k, i) => key(k, i, i === body.length - 3 ? " bl" : ""))}</div>
      <div className="cal-keys-ops">{rows.ops.map((k, i) => key(k, i, k === "=" ? " br" : ""))}</div>
    </div>
  );
}

/** The tape: the latest results and the numbers brought from AD, newest at the foot, by the search bar. A tap puts
 *  one on the canvas (a link while its line still lives). What the search doesn't find, it can look for in AD. */
function TapeView({ tape, lives, pick, findBC }: { tape: Tape[]; lives: (line: string) => boolean; pick: (e: Tape) => void; findBC: (q: string) => void }) {
  const [q, setQ] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s\u00a0]/g, "");
  const shown = q.trim() ? tape.filter((e) => norm(`${e.label ?? ""} ${e.expr} ${fmtCur(e.v, e.cur)} ${e.src}`).includes(norm(q))) : tape;
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [shown.length]);
  return (
    <div className="cal-tape">
      <div ref={list} className="cal-tape-list">
        {!tape.length && <p className="cal-tape-empty">Lo que cerrás con = queda aquí, con lo que traés de AD. Tocá uno para usarlo.</p>}
        {tape.length > 0 && !shown.length && <p className="cal-tape-empty">Nada en la cinta con «{q.trim()}».</p>}
        {shown.map((e) => (
          <button key={e.id} className="cal-tape-row" onClick={() => pick(e)}>
            <span className="cal-tape-l">
              <small>
                {e.src !== "Cal35" && <b className="cal-src">AD</b>}
                {new Date(e.t).toLocaleTimeString("es-CR", { hour: "2-digit", minute: "2-digit" })}
                {e.line && lives(e.line) ? " · en el canvas" : ""}
              </small>
              <span>{e.src !== "Cal35" ? e.label : e.label ? `${e.label} · ${e.expr}` : e.expr}</span>
            </span>
            <em>{fmtCur(e.v, e.cur)}</em>
          </button>
        ))}
      </div>
      <div className="cal-tape-foot">
        <label className="cal-tape-find">
          <IcSearch />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && q.trim() && !shown.length) findBC(q.trim()); }}
            placeholder="Buscar en la cinta"
            enterKeyHint="search"
          />
        </label>
        {q.trim() && !shown.length && (
          <button className="cal-tape-bc" onClick={() => findBC(q.trim())}>
            En AD
          </button>
        )}
      </div>
    </div>
  );
}

function Search({ sheet, setText, insert }: { sheet: Extract<Sheet, { kind: "search" }>; setText: (t: string) => void; insert: (qs: sys.Query[], at?: { cx?: number; cy?: number }, withDiff?: boolean) => void }) {
  const p = sys.parse(sheet.text);
  const [over, setOver] = useState<Partial<sys.Parsed>>({});
  const q: sys.Parsed = { ...p, ...over };
  const qs = sys.queriesFor(q);
  const { from, to } = sys.period(q.months);
  const cycle = <T,>(list: T[], cur: T) => list[(list.indexOf(cur) + 1) % list.length];
  return (
    <div className="cal-search">
      <div className="cal-sheet-title">Buscar en AD</div>
      <textarea className="cal-input" rows={2} value={sheet.text} onChange={(e) => { setText(e.target.value); setOver({}); }} placeholder="Ej.: conciliación de costos de los Burgos de los últimos 3 meses en Castilla" />
      <div className="cal-chips">
        <button className="cal-chip" onClick={() => setOver({ ...over, project: cycle([undefined, ...sys.PROJECTS.map((x) => x.id)], q.project) })}>{sys.projectName(q.project)}</button>
        <button className="cal-chip" onClick={() => setOver({ ...over, model: cycle([undefined, ...sys.MODELS.map((x) => x.id)], q.model) })}>{sys.modelName(q.model)}</button>
        <button className="cal-chip" onClick={() => setOver({ ...over, months: cycle([1, 3, 6, 12], q.months) })}>
          entregadas {sys.dayLabel(from)} – {sys.dayLabel(to)}
        </button>
        <button className="cal-chip" onClick={() => setOver({ ...over, kind: cycle(["conciliacion", "real", "presupuesto"] as const, q.kind) })}>
          {q.kind === "conciliacion" ? "Conciliación: presupuesto vs real" : q.kind === "real" ? "Costo real" : "Presupuesto"}
        </button>
      </div>
      <div className="cal-found">
        {qs.map((x) => {
          const r = sys.live(x);
          return (
            <button key={x.measure} className="cal-hit" onClick={() => insert([x], sheet)}>
              <span>
                <b>{x.measure === "real" ? "Costo real" : "Presupuesto"}</b>
                <small>{r.version} registros · {sys.recordId(x, r.version)}</small>
              </span>
              <em>{fmt(r.v, true)}</em>
            </button>
          );
        })}
      </div>
      {qs.length > 1 && (
        <button className="cal-primary" onClick={() => insert(qs, sheet, true)}>
          Poner la conciliación en el canvas
        </button>
      )}
      <p className="cal-note">Datos de demostración con la forma de Business Central. Lo que se captura lleva su metadata.</p>
    </div>
  );
}

function LogView({ sheet, space, doc }: { sheet: Extract<Sheet, { kind: "log" }>; space: Space; doc: Doc }) {
  const chain: Chain = sheet.snap ? doc.snaps.find((s) => s.id === sheet.snap)?.chain ?? [] : space.caps[sheet.node]?.chain ?? space.chains[sheet.node] ?? [];
  const ok = verify(chain);
  return (
    <div className="cal-log">
      <div className="cal-sheet-title">
        {sheet.title}
        <span className={`cal-seal ${ok ? "ok" : "bad"}`}>{ok ? "cadena íntegra" : "cadena rota"}</span>
      </div>
      <div className="cal-log-list">
        {!chain.length && <p className="cal-note">Sin historial todavía.</p>}
        {[...chain].reverse().map((e) => (
          <div key={e.seal} className="cal-entry">
            <div className="cal-entry-top">
              <b>{WHY_ES[e.why]}</b>
              <span>{new Date(e.t).toLocaleString("es-CR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            {e.v !== undefined && <div className="cal-entry-v">{fmt(e.v, !!e.src && e.src !== "Cal35")}</div>}
            <div className="cal-entry-meta">
              {e.who} · {e.src}
              {e.ref ? ` · ${e.ref}` : ""}
            </div>
            {e.q && <div className="cal-entry-q">{e.q}</div>}
            {e.note && <div className="cal-entry-q">{e.note}</div>}
            {e.why === "checkpoint" && <div className="cal-entry-q">{e.n} entradas anteriores en una · raíz #{(e.root ?? "").slice(0, 8)} · la cadena completa vive en el sistema</div>}
            {e.from && e.from.length > 0 && <div className="cal-entry-from">de {e.from.map((f) => "#" + f.seal.slice(0, 6)).join(" ")}</div>}
            <div className="cal-entry-seal">#{e.seal.slice(0, 8)} ← #{e.prev === "genesis" ? "génesis" : e.prev.slice(0, 8)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A container's versions, from the three dots at the far right of its header: delete (which archives), merge (the
 *  one picked becomes the default, the rest archived), lock (its AD numbers held at today's value), its history, and
 *  the archived ones, still there to open. Nothing here deletes anything. */

function LabelEdit({ sheet, save }: { sheet: Extract<Sheet, { kind: "label" }>; save: (t: string) => void }) {
  const [t, setT] = useState(sheet.text);
  return (
    <div className="cal-search">
      <div className="cal-sheet-title">Etiqueta</div>
      <input className="cal-input" value={t} autoFocus onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save(t.trim())} placeholder="Qué representa este número" />
      <button className="cal-primary" onClick={() => save(t.trim())}>Guardar</button>
    </div>
  );
}

/** Tydlig's menu: a dark strip of segments over the item, its point on the item; under it when there's no room above. */
function MenuView({ m, items, close }: { m: Menu; items: Item[]; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => setW(ref.current?.offsetWidth ?? 0), [items.length]);
  const vw = typeof innerWidth === "number" ? innerWidth : 390;
  const below = m.at < 120;
  const left = Math.min(Math.max(8, m.ax - w / 2), vw - w - 8);
  const tip = Math.min(Math.max(18, m.ax - left), w - 18);
  return (
    <div
      ref={ref}
      className={`cal-menu ${below ? "below" : ""}`}
      style={{ left, top: below ? m.ab + 12 : m.at - 12, visibility: w ? "visible" : "hidden", ["--tip" as string]: `${tip}px`, transformOrigin: `${tip}px ${below ? "0" : "100%"}` }}
    >
      <div className="cal-menu-in">
        {items.map((it) => (
          <button key={it.label} className={`cal-mi ${it.word ? "word" : ""}`} aria-label={it.label} title={it.label} onClick={() => { close(); it.act(); }}>
            {it.word ? it.label : it.icon}
          </button>
        ))}
      </div>
    </div>
  );
}

// ----- helpers -----

/** What nothing points at any more goes: chains of removed numbers and lines, captures no line shows. */
function pruneSpace<T extends Space>(sp: T): T {
  const live = new Set<string>();
  const capsUsed = new Set<string>();
  for (const l of sp.lines) {
    live.add(l.id);
    for (const t of l.toks) { live.add(t.id); if (t.k === "cap") capsUsed.add(t.cap); }
  }
  const chains: Record<string, Chain> = {};
  for (const k in sp.chains) if (live.has(k)) chains[k] = sp.chains[k];
  const caps: Caps = {};
  for (const k in sp.caps) if (capsUsed.has(k)) caps[k] = sp.caps[k];
  return { ...sp, chains, caps };
}
function prune(d: Doc): Doc {
  return { ...pruneSpace(d), snaps: d.snaps.map((s) => ({ ...s, versions: s.versions.map(pruneSpace) })) };
}
/** Every chain in a doc through `f`: packed to store, unpacked on load. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- packed and unpacked chains share the doc's shape
function packDoc(d: Doc, f: (c: any) => any): Doc {
  const sp = <T extends Space>(s: T): T => {
    const chains: Record<string, Chain> = {};
    for (const k in s.chains) chains[k] = f(s.chains[k]);
    const caps: Caps = {};
    for (const k in s.caps) caps[k] = { ...s.caps[k], chain: f(s.caps[k].chain) };
    return { ...s, chains, caps };
  };
  return { ...sp(d), snaps: (d.snaps ?? []).map((s) => ({ ...s, chain: f(s.chain), versions: s.versions.map(sp) })) };
}
function save(d: Doc) {
  try {
    const p = prune(d);
    const json = tm.time("save", () => JSON.stringify(packDoc(p, pack)), 6);
    localStorage.setItem(STORE, json);
    let n = 0;
    const count = (sp: Space) => { for (const k in sp.chains) n += sp.chains[k].length; for (const k in sp.caps) n += sp.caps[k].chain.length; };
    count(p);
    p.snaps.forEach((s) => { n += s.chain.length; s.versions.forEach(count); });
    tm.size(json.length, n);
  } catch {}
}

/** Each line's depth down the links, every line once (a result's chain entries go after its inputs'). */
function depthMap(lines: Line[]): Map<string, number> {
  const by = new Map(lines.map((l) => [l.id, l]));
  const owner = new Map(lines.flatMap((l) => l.toks.map((t) => [t.id, l.id] as const)));
  const d = new Map<string, number>();
  const walk = (id: string, seen: Set<string>): number => {
    if (d.has(id)) return d.get(id)!;
    const l = by.get(id);
    if (!l || seen.has(id)) return 0;
    seen.add(id);
    const ins = inputsOf(l).map((i) => (by.has(i) ? i : owner.get(i))).filter((i): i is string => !!i && i !== id);
    const v = ins.length ? 1 + Math.max(...ins.map((i) => walk(i, seen))) : 0;
    d.set(id, v);
    return v;
  };
  for (const l of lines) walk(l.id, new Set());
  return d;
}

/** Does `from` read (directly or down the links) from `target`? Linking target ← from would then make a loop. */
function readsFrom(lines: Line[], from: string, target: string, seen = new Set<string>()): boolean {
  if (from === target) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  const l = lines.find((x) => x.id === from);
  return !!l && inputsOf(l).some((i) => readsFrom(lines, i, target, seen));
}

// ----- the grid: lines sit on rows H apart, their left edges on columns COL apart; none overlaps another -----

const COL = 24, LEFT = 24, TOP = 40, ROWH = 32, GAP = 20;
type Box = { x: number; w: number; r: number };
const gx = (x: number) => LEFT + Math.max(0, Math.round((x - LEFT) / COL)) * COL;
const rowOf = (y: number) => Math.max(0, Math.round((y - TOP) / H));
const ry = (r: number) => TOP + r * H;
const hits = (a: Box, b: Box) => a.r === b.r && a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP;

/** The first free row for a box at `x`, from `r` down, or (`near`) the nearest either way, down on a tie. */
function freeRow(boxes: Box[], x: number, w: number, r: number, near: boolean): number {
  for (let i = 0; i < 500; i++)
    for (const c of near ? (i ? [r + i, r - i] : [r]) : [r + i]) if (c >= 0 && !boxes.some((b) => hits({ x, w, r: c }, b))) return c;
  return r;
}

/** Every line onto the grid, none overlapping: `first` keeps its row; the rest, top to bottom, left to right, move down to a free one. */
function arrange(lines: Line[], width: (id: string) => number, first: string | undefined, fixed: Box[]): Line[] {
  const order = [...lines].sort((a, b) => Number(b.id === first) - Number(a.id === first) || rowOf(a.y) - rowOf(b.y) || a.x - b.x);
  const placed: Box[] = [...fixed];
  const at = new Map<string, { x: number; y: number }>();
  for (const l of order) {
    const x = gx(l.x), w = width(l.id);
    const r = freeRow(placed, x, w, rowOf(l.y), false);
    placed.push({ x, w, r });
    at.set(l.id, { x, y: ry(r) });
  }
  return lines.map((l) => { const p = at.get(l.id)!; return p.x === l.x && p.y === l.y ? l : { ...l, ...p }; });
}

/** Make room: lines below `y` near `x` move down by `by`, so new lines never land on old ones. */
function pushDown(lines: Line[], x: number, y: number, by: number, except?: string): Line[] {
  return lines.map((l) => (l.id !== except && l.y >= y && l.x > x - 200 && l.x < x + 420 ? { ...l, y: l.y + by } : l));
}


// ----- marks -----
/** The link's arrow: a hairline curve from the source's foot to the finger, with the house's right-angle head. */
function LinkArrow({ x0, y0, x, y, lift }: { x0: number; y0: number; x: MotionValue<number>; y: MotionValue<number>; lift: number }) {
  const dot = useRef<SVGCircleElement>(null), curve = useRef<SVGPathElement>(null), tip = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const draw = () => {
      const x1 = x.get(), y1 = y.get() - lift;
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      const hide = len < 14;
      for (const n of [dot.current, curve.current, tip.current]) n?.setAttribute("visibility", hide ? "hidden" : "visible");
      if (hide) return;
      // bow to one side, a quarter of the length, like a hand-drawn link
      const bend = Math.min(80, len * 0.25) * (dx >= 0 ? 1 : -1);
      const cx = (x0 + x1) / 2 + (-dy / len) * bend, cy = (y0 + y1) / 2 + (dx / len) * bend;
      const tx = x1 - cx, ty = y1 - cy, tl = Math.hypot(tx, ty) || 1;
      const ux = tx / tl, uy = ty / tl, a = 9, k = Math.SQRT1_2;
      curve.current?.setAttribute("d", `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`);
      tip.current?.setAttribute("d", `M${x1 - a * (ux * k - uy * k)} ${y1 - a * (uy * k + ux * k)} L${x1} ${y1} L${x1 - a * (ux * k + uy * k)} ${y1 - a * (uy * k - ux * k)}`);
    };
    draw();
    const u1 = x.on("change", draw), u2 = y.on("change", draw);
    return () => { u1(); u2(); };
  }, [x0, y0, x, y, lift]);
  return (
    <svg className="cal-arrow" aria-hidden>
      <circle ref={dot} cx={x0} cy={y0} r={2.5} />
      <path ref={curve} />
      <path ref={tip} />
    </svg>
  );
}

// hairlines with square caps and mitred joins (playbook, Principles 7)
const S = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "square" as const, strokeLinejoin: "miter" as const };
const IcSearch = () => <svg {...S}><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg>;
const IcSnap = () => <svg {...S}><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" /><rect x="8.5" y="8.5" width="7" height="7" rx="1.2" /></svg>;
const IcLog = () => <svg {...S}><path d="M5 6h14M5 12h14M5 18h9" /></svg>;
// Tydlig's arrow: a curve down into a right-angle head, the link
const IcLink = () => <svg {...S}><path d="M19 4c0 6-3 8-7 8s-6 2-6 7" /><path d="M3 16l3 3 3-3" /></svg>;
const IcTag = () => <svg {...S}><path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8z" /><circle cx="8.5" cy="8.5" r="1.3" /></svg>;
const IcX = () => <svg {...S}><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>;
const IcUnlock = () => <svg {...S}><rect x="5.5" y="10.5" width="13" height="9" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.8-1.2" /></svg>;
const IcUnlink = () => <svg {...S}><path d="M9 7.5 7.4 9.1a3.6 3.6 0 0 0 5.1 5.1M15 16.5l1.6-1.6a3.6 3.6 0 0 0-5.1-5.1M4 4l16 16" /></svg>;
/** A calculator in blocks, filled: the display, and six keys under it. A frame within the key's frame (Marcos, 18 Dec):
 *  its outline is the key's, drawn inward by the 9 px between them: harmonics(12, 9, 0) = 3 at three corners and
 *  harmonics(16, 9, 0) = 7 at the lower right, where the key takes the card's curve. */
const IcCalc = () => (
  <svg width={26} height={26} viewBox="0 0 26 26" fill="currentColor" aria-hidden>
    <path d="M0 7V3a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v4z" />
    <rect x="0" y="9.5" width="7" height="7" /><rect x="9.5" y="9.5" width="7" height="7" /><rect x="19" y="9.5" width="7" height="7" />
    <path d="M0 19h7v7H3a3 3 0 0 1-3-3z" /><rect x="9.5" y="19" width="7" height="7" /><path d="M19 19h7a7 7 0 0 1-7 7z" />
  </svg>
);
const IcKeys = () => <svg {...S}><rect x="3.5" y="6" width="17" height="12" rx="2" /><path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8" /></svg>;
const IcOpen = () => <svg {...S}><path d="M6 9l6 6 6-6" /></svg>;
const IcLock = () => <svg {...S}><rect x="5.5" y="10.5" width="13" height="9" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;
const IcLockS = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="miter"><rect x="5.5" y="10.5" width="13" height="9" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;
const IcRefresh = () => <svg {...S}><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4" /><path d="M19.5 4.5v4h-4" /></svg>;
const IcSlider = () => <svg {...S}><path d="M3 12h18" /><rect x="9" y="8" width="6" height="8" rx="1.5" /></svg>;
const IcZero = () => <svg {...S}><ellipse cx="12" cy="12" rx="5" ry="7.5" /></svg>;
const IcBack = () => <svg {...S}><path d="M14.5 6 8.5 12l6 6" /></svg>;
const IcSwap = () => <svg {...S}><path d="M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5" /></svg>;
/** Delete: a key-cap pointing left, its corners square like every hairline here, the cross on the cap's LCL, its area centre (13.2, `lib/lcl.ts`), not its box's middle. */
const IcBackspace = () => <svg {...S} width={28} height={28} strokeWidth={1.35}><path d="M8 6.5h13v11H8L3 12z" /><path d="M11.2 10l4 4M15.2 10l-4 4" /></svg>;

/** The brick: Adelante green, from the AD Visual file's cover. */
export function Brick({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="cal-brick" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--green-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--green)" }} />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="9" fill="url(#cal-brick)" />
      <g style={{ fill: "var(--green-deep)" }} opacity=".85">
        <rect x="7" y="8" width="3" height="5" rx="1.5" /><rect x="12" y="8" width="9" height="5" rx="1.5" /><rect x="23" y="8" width="10" height="5" rx="1.5" />
        <rect x="7" y="15" width="9" height="5" rx="1.5" /><rect x="18" y="15" width="9" height="5" rx="1.5" /><rect x="29" y="15" width="4" height="5" rx="1.5" />
        <rect x="7" y="22" width="3" height="5" rx="1.5" /><rect x="12" y="22" width="9" height="5" rx="1.5" /><rect x="23" y="22" width="10" height="5" rx="1.5" />
        <rect x="7" y="29" width="9" height="4" rx="1.5" /><rect x="18" y="29" width="9" height="4" rx="1.5" /><rect x="29" y="29" width="4" height="4" rx="1.5" />
      </g>
    </svg>
  );
}
