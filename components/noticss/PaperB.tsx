"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, motionValue, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { harmonics } from "@/lib/harmonics";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import type { Edition } from "@/data/noticss/types";
import { Arrow } from "@/components/updatr/Arrow";
import { AbSwitch } from "./AbSwitch";
import { Cover } from "./b/Cover";
import { Gallery } from "./b/Gallery";
import { TopFill, type FillMode } from "./b/TopFill";
import { useVvvInset } from "@/components/vvv/inset";
import { editionKey } from "@/lib/noticss/editions";
import { featuresOf, itemId, markSeen, nudge, setVerdict, useFrozenTaste, useTaste, verdictOf, type Verdict } from "@/lib/noticss/taste";
import { LikeFan, type Fan } from "./b/LikeFan";
import { SectionsOverview } from "./b/Sections";
import { orderSections, saveSectionOrder, useSectionOrder } from "@/lib/noticss/order";
import { darken, hexToRgb, topTone } from "@/lib/noticss/tone";
import { Page, Peek, SectionEnd, StackFlow, titleOf, type SectionNext } from "./b/Pages";
import { useFollowing } from "@/lib/noticss/following";
import { Bookmark } from "@/components/updatr/Bookmark";
import {
  BOTTOM,
  COLLAPSE,
  END_COMMIT,
  END_LIFT_MAX,
  EXPAND,
  G,
  GLIDE,
  PAD,
  PAGE,
  RU,
  S,
  SECTION,
  SETTLE,
  TRAY,
  Tray,
  clamp,
  endLiftOf,
  mediaOf,
  rubber,
  sectionsOf,
  stacksOf,
  type Media,
  type SectionDef,
} from "./b/model";

/*
 * Version B: the Paper / Push Pop Press grammar. Each section is a whole
 * screen: a full-bleed cover above, a tray of cards below. A card is not a
 * thumbnail of its page, it IS the page, drawn at full size and scaled down
 * (one transform on the row). Lift a card and it grows from under the finger,
 * its neighbours riding along beside it, until it is the screen; the cover
 * behind sinks to near black. A storyline is one stack: open, its page and
 * its notes run on in one scroll, each its own card, black between them.
 * Sideways is the next storyline; down from the top puts it back; on past
 * the end of a storyline, the next one rises from below. The row's order
 * never changes: a page that arrives from somewhere else (from below) is a
 * visual override on top of a jump the row has already made underneath,
 * released once it is covered.
 */

/** card: the page open (a storyline's first card carries all of it); at: the card in view. */
type Open = { sec: number; card: number; at: number };
type GalleryState = { sec: number; items: Media[]; start: number; piece: HTMLElement; home: HTMLElement };

const HOLD_MS = 260;
/** On the tray, each card behind the top of its stack peeks this far above it, and is this much narrower. */
const PILE_Y = 6;
const PILE_K = 0.05;
/** A press this long on a section's title opens the sections overview. */
const SECTIONS_HOLD_MS = 450;
/** Open, a page stops this far above the bottom edge: a card, its rounded corners in view. */
/** vvt: the frame's bottom corners, the same as an open page's (it fills the frame). */
const FRAME_R = RU;
/** How far B runs up behind Safari's status bar (more than any status bar is tall). */
const BLEED = 80;

export function PaperB({ editions }: { editions: Edition[] }) {
  const [edIndex, setEdIndex] = useState(0);
  const ed = editions[edIndex];
  const [open, setOpenState] = useState<Open | null>(null);
  const openRef = useRef<Open | null>(null);
  const setOpen = (o: Open | null) => {
    openRef.current = o;
    setOpenState(o);
  };
  // Followed topics: the section is rebuilt from them only while no page is
  // open (a page never changes under the finger).
  const following = useFollowing();
  const [snap, setSnap] = useState<string[]>(following.ids);
  if (!open && snap !== following.ids) setSnap(following.ids);
  // The reader's taste picks a share of every section. It is read once per
  // edition and visit (a verdict counts from the next one), so cards never
  // reshuffle under the finger.
  const taste = useFrozenTaste(editionKey(ed));
  const baseSections = useMemo(() => sectionsOf(ed, editions, snap, taste ?? undefined), [ed, editions, snap, taste]);
  // The reader's own order (the sections overview): Titulares first, the rest as arranged.
  const savedOrder = useSectionOrder();
  const sections = useMemo(() => orderSections(baseSections, savedOrder), [baseSections, savedOrder]);
  /**
   * On past the last section: Titulares again. While the paper wraps round, a
   * stand-in of Titulares rides in just past the last section (`wrap`); once
   * it is in place, the real one takes its place at the front.
   */
  const [wrap, setWrapState] = useState(false);
  const wrapRef = useRef(false);
  const setWrap = (v: boolean) => {
    if (wrapRef.current === v) return;
    wrapRef.current = v;
    setWrapState(v);
  };
  const [landing, setLanding] = useState(false);
  /** True while the paper slides round to Titulares: a touch then waits for it to land. */
  const roundingRef = useRef(false);
  /** The sections overview: open, from a press and hold on a section's title. */
  const [overview, setOverviewState] = useState(false);
  const overviewRef = useRef(false);
  const setOverview = (v: boolean) => {
    overviewRef.current = v;
    setOverviewState(v);
  };
  const [sec, setSec] = useState(0);
  const secRef = useRef(0);
  const secX = useMemo(() => motionValue(0), []);
  /**
   * Back past Titulares, round to the last section: the black between two
   * cards of a storyline turned 90 degrees. A swipe back (to the right) on
   * Titulares slides it right, and a screen of black comes in from the left
   * after it, the last section hinted in it (its content stacked as ever);
   * a second swipe carries on, the black going right and the last section
   * coming in from the left. All of it sideways, gesture and motion. One
   * value for the whole way (px, 0 to two screens' width); the paper turns to
   * the last section behind the black, out of sight (`roundSwitched`).
   * Marcos, 2 Dec: "The black system comes form the left on main, it's a
   * vertical design, everything else, element movement and gesture is
   * horizontal."
   */
  const rv = useMemo(() => motionValue(0), []);
  const roundSwitched = useMemo(() => motionValue(0), []);
  /** 0: idle; 1: on the way (the finger, or a spring); 2: the black is in, waiting for the second swipe. */
  const [round, setRoundState] = useState<0 | 1 | 2>(0);
  const roundRef = useRef<0 | 1 | 2>(0);
  const setRound = (v: 0 | 1 | 2) => {
    roundRef.current = v;
    setRoundState(v);
  };
  const roundAnim = useRef<{ stop: () => void } | null>(null);
  /**
   * Which way round: 1, back past Titulares to the last section (right: the
   * black comes in from the left, hinting the last section); -1, on past the
   * last section to Titulares (left: the black comes in from the right, saying
   * the edition ends and Titulares follows). Marcos, 2 Dec: "si vengo de
   * última sección me da hint del main y que termina. Si vengo de main me da
   * hint de buenas noticias".
   */
  const roundDirV = useMemo(() => motionValue(1), []);
  const roundDirRef = useRef<1 | -1>(1);
  const [roundDir, setRoundDirState] = useState<1 | -1>(1);
  const setRoundDir = (d: 1 | -1) => {
    roundDirRef.current = d;
    roundDirV.set(d);
    setRoundDirState(d);
  };
  // One tray per section, kept across rebuilds of the section list (the
  // followed section changes its cards; its tray keeps its motion).
  const [trayCache] = useState(() => new Map<string, Tray>());
  const trays = useMemo(
    () =>
      sections.map((sd) => {
        const key = `${editionKey(ed)}:${sd.id}`;
        let t = trayCache.get(key);
        if (!t) {
          t = new Tray();
          trayCache.set(key, t);
        }
        t.setCount(sd.cards.length);
        t.setStacks(stacksOf(sd.cards));
        return t;
      }),
    [sections, ed, trayCache],
  );
  /** What each section's end hints at: the next section, or Titulares again past the last. */
  const ends = useMemo(
    () =>
      sections.map((_, i): SectionNext | null => {
        if (sections.length < 2) return null;
        const round = i === sections.length - 1;
        const n = sections[round ? 0 : i + 1];
        const first = n.cards.find((c) => c.type === "subject");
        const lead = n.lead?.title ?? (first && first.type === "subject" ? first.subject.title : null);
        return { name: n.name, lead, round };
      }),
    [sections],
  );
  const [gallery, setGallery] = useState<GalleryState | null>(null);
  const galleryRef = useRef(false);
  /** Pages that must stay fully drawn while an override carries them. */
  const [keep, setKeep] = useState<number[]>([]);
  /** Pushing on past the end of a page: the lift (px) and whether it would commit. */
  const endLift = useMemo(() => motionValue(0), []);
  const [endArmed, setEndArmed] = useState(false);
  const [endNext, setEndNext] = useState<string | null>(null);
  /** On past a section's last storyline: the section a second slide goes to. */
  const [endSection, setEndSection] = useState<string | null>(null);
  /** Pushing on past the tray's last card: the next section peeks in (px), and whether letting go goes there. */
  const sideLift = useMemo(() => motionValue(0), []);
  const [sideArmed, setSideArmed] = useState(false);
  /** Which way the pull goes: 1, the next section (past the last card); −1, the previous one (back past the first). */
  const [sideDir, setSideDir] = useState<1 | -1>(1);
  const sideDirV = useMemo(() => motionValue(1), []);

  const col = useRef<HTMLDivElement>(null);
  const Wm = useMemo(() => motionValue(390), []);
  const Hm = useMemo(() => motionValue(844), []);
  /** A page's height: the screen below the status bar (an open page stays below the cut). */
  const Cm = useMemo(() => motionValue(844), []);
  /** The tray's bottom inset: its margin plus the home indicator's safe area. */
  const Bm = useMemo(() => motionValue(BOTTOM), []);
  const root = useRef<HTMLDivElement>(null);
  /**
   * vvt (components/vvv): the frame runs from the top of the screen (the page
   * shows around the Dynamic Island) down to just above Safari's bar or the
   * home indicator; beyond it, black.
   */
  const inset = useVvvInset(6);

  const [dims, setDims] = useState({ w: 390, h: 844 });
  useLayoutEffect(() => {
    const el = col.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      // The frame already ends above the browser's bar and the home
      // indicator, so the tray sits on its own margin. An open page fills
      // the frame: its content starts below the status bar.
      Bm.set(BOTTOM);
      Wm.set(w);
      Hm.set(h);
      Cm.set(h);
      setDims({ w, h });
      secX.set(-secRef.current * w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [Wm, Hm, Cm, Bm, secX]);

  /*
   * Behind the clock. Safari (iOS 26, in the browser) draws real page content
   * behind its status bar only while the document is scrolled; a fixed layer
   * touching the top it paints as one solid bar, and an unscrolled page shows
   * the html colour there. So on an iPhone in Safari, B runs BLEED px taller
   * than the screen and pins the document scrolled down by that much: its top
   * BLEED px sit behind the clock, and the cut (where content starts) is the
   * viewport's top. From the home screen the page already runs under the
   * status bar, and the safe-area inset says where the cut is.
   */
  const [bleed, setBleed] = useState(0);
  useLayoutEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top,0px)";
    document.body.appendChild(probe);
    const sat = parseFloat(getComputedStyle(probe).paddingTop) || 0;
    probe.remove();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the device
    if (ios && !nav.standalone && !matchMedia("(display-mode: standalone)").matches && sat === 0) setBleed(BLEED);
  }, []);
  // The document behind must not scroll or bounce; with a bleed it is pinned
  // at the bleed instead (scrolled, so Safari shows the page behind the clock).
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = [html.style.overflow, body.style.overflow, html.style.overscrollBehavior, history.scrollRestoration] as const;
    html.style.overscrollBehavior = "none";
    if (!bleed) {
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
    }
    history.scrollRestoration = "manual";
    let raf = 0;
    const pin = () => {
      raf = 0;
      if (bleed && Math.abs(window.scrollY - bleed) > 0.5) window.scrollTo({ top: bleed, left: 0, behavior: "instant" });
      if (!bleed && window.scrollY !== 0) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };
    const soon = () => {
      if (!raf) raf = requestAnimationFrame(pin);
    };
    pin();
    const late = window.setTimeout(pin, 300);
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(late);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
      [html.style.overflow, body.style.overflow, html.style.overscrollBehavior] = prev;
      history.scrollRestoration = prev[3];
    };
  }, [bleed]);

  /* ---------- geometry helpers ---------- */

  const W = () => Wm.get();
  const H = () => Hm.get();
  const visible = () => (W() - PAD + G * S) / ((W() + G) * S);
  const maxPos = (n: number) => Math.max(0, n - visible());
  /** Height of a page (the cards are pages, drawn below the status bar). */
  const C = () => Cm.get();
  const trayTop = () => H() - C() * S - Bm.get();
  /** The scroller card c is read in: its own page, or its storyline's (drawn by the stack's first card). */
  const pageEl = (s: number, c: number) =>
    col.current?.querySelector<HTMLElement>(`[data-page="${s}-${trays[s]?.carrierOf(c) ?? c}"]`) ?? null;
  /** Back to the top of card c: of its page, or of its own card in its storyline. */
  const toTop = (s: number, c: number) => {
    const el = pageEl(s, c);
    if (!el) return;
    const m = el.querySelector<HTMLElement>(`[data-member="${c}"]`);
    el.scrollTop = m ? m.offsetTop : 0;
  };

  /* ---------- actions ---------- */

  const goSection = (i: number, v = 0) => {
    const last = sections.length - 1;
    // On past the last section: round to Titulares.
    if (i > last && last > 0) {
      haptic.select();
      setWrap(true);
      roundingRef.current = true;
      const target = -(last + 1) * W();
      let landed = false;
      // It lands as soon as the stand-in is in place, not when the spring is fully at rest.
      const land = () => {
        if (landed) return;
        landed = true;
        off();
        secRef.current = 0;
        setSec(0);
        setLanding(true);
      };
      const off = secX.on("change", (x) => {
        if (Math.abs(x - target) < 0.75) land();
      });
      trays[last].run(secX, target, { ...SECTION, velocity: v }, land);
      return;
    }
    const to = clamp(i, 0, last);
    if (to !== secRef.current) haptic.select();
    secRef.current = to;
    setSec(to);
    trays[to].run(secX, -to * W(), { ...SECTION, velocity: v }, () => setWrap(false));
  };

  /** Grow card j into the page (fx: which point of the card the growth comes from). */
  const expand = (j0: number, vp = 0, fx = 0.5) => {
    const s = secRef.current;
    const t = trays[s];
    // A storyline opens by its first card, at the card the reader was on.
    const j = t.carrierOf(j0);
    if (t.p.get() < 0.02 && !openRef.current) {
      t.cur.set(j);
      t.fx.set(fx);
    }
    setOpen({ sec: s, card: j, at: t.markOf(t.slotOf(j)) });
    haptic.complete();
    t.run(t.p, 1, { ...EXPAND, velocity: vp });
    t.run(t.ox, 0, EXPAND);
  };

  /** Before a page shrinks: choose where it lands on the tray (in view), from its centre. */
  const prepareCollapse = (s: number, fx = 0.5) => {
    const t = trays[s];
    const o = openRef.current;
    // The storyline goes back showing the card the reader was on.
    const j = o && o.sec === s ? o.card : t.carrierOf(Math.round(t.cur.get()));
    t.cur.set(j);
    if (o && o.sec === s) t.setMark(o.at);
    const sj = t.slotOf(j);
    const pc = t.posC.get();
    const vis = Math.floor(visible());
    if (sj < pc) t.posC.set(sj);
    else if (sj > pc + vis - 1) t.posC.set(Math.min(maxPos(t.slots), Math.max(0, sj - vis + 1)));
    t.fx.set(fx);
    return j;
  };

  const collapse = (vp = 0) => {
    const o = openRef.current;
    if (!o) return;
    const t = trays[o.sec];
    prepareCollapse(o.sec);
    // Read down a storyline, it goes back to the top of the card in view as it shrinks (never the black between two).
    const sc = pageEl(o.sec, o.card);
    const m = sc?.querySelector<HTMLElement>(`[data-member="${o.at}"]`);
    const to = m ? m.offsetTop : 0;
    if (sc && Math.abs(sc.scrollTop - to) > 1) {
      const rewind = motionValue(sc.scrollTop);
      rewind.on("change", (y) => {
        sc.scrollTop = y;
      });
      t.run(rewind, to, COLLAPSE);
    }
    setOpen(null);
    haptic.select();
    t.run(t.ox, 0, COLLAPSE);
    t.run(t.p, 0, { ...COLLAPSE, velocity: vp }, () => toTop(o.sec, o.at));
  };

  /* ---------- round between Titulares and the last section, through the black (sideways) ---------- */

  /** Turn the paper to a section at once, behind the black. */
  const jumpTo = (i: number) => {
    secRef.current = i;
    setSec(i);
    secX.jump(-i * W());
  };
  /** Out of sight behind the black, the paper turns to where the swipe leads (the last section, or Titulares). */
  const switchRound = () => {
    roundSwitched.set(1);
    jumpTo(roundDirRef.current > 0 ? sections.length - 1 : 0);
  };
  /** The second swipe given up: back to where it started, still behind the black. */
  const unswitchRound = () => {
    roundSwitched.set(0);
    jumpTo(roundDirRef.current > 0 ? 0 : sections.length - 1);
    setRound(2);
  };
  /** On through the black: it goes on the way the swipe went, and the section it hinted comes in after it. */
  const finishRound = (v = 0) => {
    if (!roundSwitched.get()) switchRound();
    haptic.complete();
    roundAnim.current?.stop();
    setRound(1);
    roundAnim.current = animate(rv, 2 * W(), {
      ...SECTION,
      velocity: v,
      onComplete: () => {
        roundSwitched.jump(0);
        rv.jump(0);
        setRound(0);
      },
    });
  };
  /** Let go on the way: on to the black (or on to the last section, past the second mark), or back. `vd`: the finger's speed along the way (px/s, + onward). */
  const settleRound = (switched: boolean, vd = 0, fromBlack = false) => {
    const W0 = W();
    // Where the finger was taking it (a flick carries on), as iOS projects a scroll.
    const proj = rv.get() + vd * 0.22;
    roundAnim.current?.stop();
    if (switched) {
      if (proj > 1.35 * W0) return finishRound(vd);
      roundAnim.current = animate(rv, W0, { ...SETTLE, velocity: vd, onComplete: unswitchRound });
      return;
    }
    // On: past a third of the way (or flicked there); from the black, back past a third brings Titulares back.
    const on = proj > W0 * (fromBlack ? 0.65 : 0.35);
    if (on) haptic.select();
    roundAnim.current = animate(rv, on ? W0 : 0, {
      ...SECTION,
      velocity: vd,
      onComplete: () => setRound(on ? 2 : 0),
    });
  };

  /** From a section's end (its black, past its last card): the page folds back as the paper moves on to the next section. */
  const goNextSection = (v = 0) => {
    const o = openRef.current;
    if (!o) return;
    haptic.complete();
    collapse();
    goSection(o.sec + 1, v);
  };

  /**
   * Open, sideways: on to the next or previous storyline (dir ±1), at the card
   * on top of its stack; dir 0 puts the open page back in place. The cursor
   * crosses from the edge card of this stack to the facing edge of the next,
   * the only stretch where the row moves, then sits on the card shown.
   */
  const pageStack = (dir: number, v = 0) => {
    const o = openRef.current;
    if (!o) return;
    const t = trays[o.sec];
    const st = t.stacks;
    const sl = t.slotOf(o.card);
    const to = clamp(sl + dir, 0, t.slots - 1);
    const from = o.at;
    if (to === sl) {
      t.run(t.cur, Math.round(t.cur.get()), { ...PAGE, velocity: v }, () => t.cur.jump(o.card));
      return;
    }
    const edge = to > sl ? st.last[sl] : st.front[sl];
    const via = to > sl ? st.front[to] : st.last[to];
    const card = t.topOf(to);
    // From the keyboard the cursor may sit inside the stack: on to its edge first (nothing moves on screen).
    if (Math.abs(t.cur.get() - edge) >= 1) t.cur.jump(edge);
    haptic.select();
    t.setMark(from);
    setOpen({ sec: o.sec, card, at: t.markOf(to) });
    t.run(t.cur, via, { ...PAGE, velocity: v }, () => {
      if (via !== card) t.cur.jump(card);
      toTop(o.sec, from);
    });
  };

  /**
   * A note picked from a storyline's list: the page runs on down to it (a
   * storyline is one scroll, its notes below its page).
   */
  const presentFrom = (noteId: string) => {
    const o = openRef.current;
    if (!o) return;
    const t = trays[o.sec];
    const j = sections[o.sec].cards.findIndex((c, i) => c.type === "note" && c.note.id === noteId && t.carrierOf(i) === o.card);
    const sc = pageEl(o.sec, o.card);
    const m = j < 0 ? null : sc?.querySelector<HTMLElement>(`[data-member="${j}"]`);
    if (!sc || !m) return;
    haptic.select();
    sc.scrollTo({ top: m.offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  /** The end pull committed: the next page rises from below; the row is already there. */
  const commitNext = (v: number) => {
    const o = openRef.current;
    if (!o) return;
    const s = o.sec;
    const t = trays[s];
    // From the end of this storyline to the first card of the next.
    const i = o.card;
    const j = t.nextOf(i);
    const w = W();
    const h = H();
    t.setMark(o.at);
    const tr = t.begin(() => {
      t.resetOverride(i);
      t.resetOverride(j);
      setKeep([]);
      toTop(s, o.at);
    });
    const oi = t.override(i);
    const oj = t.override(j);
    // Where the page we leave sits from the new one: beside it.
    const off = (t.slotOf(j) - t.slotOf(i)) * (w + G);
    haptic.complete();
    t.cur.stop();
    t.cur.jump(j);
    oj.x.jump(0);
    oi.x.jump(off);
    setOpen({ sec: s, card: j, at: t.markOf(t.slotOf(j)) });
    let left = 2;
    const done = () => {
      if (!--left) t.complete(tr);
    };
    tr.anims.push(t.run(oj.y, 0, { ...PAGE, velocity: v }, done));
    // The page we leave becomes the background: it sinks back from its centre
    // and fades all the way out, a little slower than the new one rises, so
    // nothing is left to vanish when it is put back in its place.
    const y0 = oi.y.get();
    const o0 = oi.o.get();
    const q = motionValue(0);
    t.hold();
    let held = true;
    const letGo = () => {
      if (!held) return;
      held = false;
      t.release();
    };
    tr.anims.push(
      animate(q, 1, {
        duration: 0.62,
        ease: [0.33, 0, 0.2, 1],
        onUpdate: (k) => {
          const sc = 1 - 0.08 * k;
          oi.s.set(sc);
          oi.x.set(off + (w * (1 - sc)) / 2);
          oi.y.set(y0 + (-h * 0.06 - y0) * k + (h * (1 - sc)) / 2);
          oi.o.set(o0 * Math.pow(1 - k, 1.35));
        },
        onStop: letGo,
        onComplete: () => {
          letGo();
          done();
        },
      }),
    );
    t.run(endLift, 0, SETTLE);
  };

  const cancelNext = () => {
    const o = openRef.current;
    if (!o) return;
    const t = trays[o.sec];
    const i = o.card;
    const nx = t.nextOf(i);
    const hasNext = !!sections[o.sec].cards[nx];
    const tr = t.begin(() => {
      t.resetOverride(i);
      if (hasNext) t.resetOverride(nx);
      setKeep([]);
    });
    const oi = t.override(i);
    let left = hasNext ? 3 : 2;
    const done = () => {
      if (!--left) t.complete(tr);
    };
    tr.anims.push(t.run(oi.y, 0, SETTLE, done), t.run(oi.o, 1, SETTLE, done));
    if (hasNext) tr.anims.push(t.run(t.override(nx).y, H(), SETTLE, done));
    t.run(endLift, 0, SETTLE);
  };

  /** The page's picture lifts into the gallery of the section's media. */
  const openGallery = (media: HTMLElement) => {
    const o = openRef.current;
    const piece = media.querySelector("img");
    if (!o || !piece || galleryRef.current) return;
    const items = mediaOf(sections[o.sec]);
    // The card whose picture it is (in a storyline, the one it heads).
    const card = Number(media.dataset.media?.split("-")[1] ?? o.at);
    const start = items.findIndex((m) => m.card === card);
    if (start < 0) return;
    galleryRef.current = true;
    haptic.complete();
    setGallery({ sec: o.sec, items, start, piece, home: media });
  };

  /* ---------- the one gesture surface ---------- */

  useEffect(() => {
    const el = col.current;
    if (!el) return;
    type Zone = "cover" | "tray" | "page" | "round";
    type Mode = "none" | "x" | "y" | "native" | "held" | "end" | "collapse" | "round";
    let g: {
      zone: Zone;
      mode: Mode;
      x0: number;
      y0: number;
      t0: number;
      card: number;
      base: number;
      fx: number;
      fy: number;
      atTop: boolean;
      atEnd: boolean;
      /** p and the drift where the finger caught them (a card caught mid-flight). */
      pBase: number;
      oxBase: number;
      /** Caught while opening: whatever this gesture does, the page finishes opening. */
      resume: boolean;
      /** The touch landed on something moving: it only stops it, it opens nothing. */
      stopped: boolean;
      /** On a button or link: a tap is its own (the native click), not ours. */
      onControl: boolean;
      /** This gesture holds the row as its own layer (released at the end). */
      layer: boolean;
      media: HTMLElement | null;
      hold: number;
      armed: boolean;
      /** The end pull goes on to the next section (past a section's last storyline). */
      toSection: boolean;
      /** Round to the last section: this swipe is the second one (the paper has turned to it behind the black). */
      roundSwitch: boolean;
      samples: { x: number; y: number; t: number }[];
      last: { x: number; y: number; t: number };
      id: number | "mouse";
    } | null = null;
    /** A finger that held a picture up: its touches no longer pass through the column. */
    let heldFinger: number | null = null;
    /** When the open page last scrolled (a touch that stops momentum is not a tap). */
    let lastScroll = 0;

    const cardAt = (x: number) => {
      const t = trays[secRef.current];
      const step = (W() + G) * S;
      const sl = clamp(Math.floor(t.posC.get() + (x - PAD) / step), 0, Math.max(0, t.slots - 1));
      return t.topOf(sl);
    };
    const local = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top };
    };
    /** Finger travel that takes a card from the tray to the page, keeping the grabbed point under the finger. */
    const travel = (fy: number) => Math.max(170, (1 - fy) * C() * (1 - S) - Bm.get());
    /** Release velocity over the last ~100 ms of the finger (px/s), zero if it rested. */
    const velocity = (gg: NonNullable<typeof g>) => {
      const now = performance.now();
      const sm = gg.samples.filter((p) => now - p.t < 100);
      if (sm.length < 2 || now - sm[sm.length - 1].t > 80) return { vx: 0, vy: 0 };
      const a = sm[0];
      const b = sm[sm.length - 1];
      const dt = Math.max(16, b.t - a.t) / 1000;
      return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
    };

    /**
     * Put back whatever the touch stopped and this gesture will not drive:
     * the section between two, the tray between cards, a page between pages
     * or half open. Branches that animate afterwards replace these.
     */
    const settleRest = (gg: NonNullable<typeof g>) => {
      const s = secRef.current;
      const t = trays[s];
      const w = W();
      if (!(gg.zone === "cover" && gg.mode === "x") && Math.abs(secX.get() + s * w) > 0.5) goSection(s);
      const o = openRef.current;
      if (o) {
        if (gg.mode !== "collapse" && t.p.get() < 0.999) t.run(t.p, 1, EXPAND);
        if (gg.mode !== "x" && Math.abs(t.cur.get() - o.card) > 0.001) t.run(t.cur, o.card, PAGE);
        if (gg.mode !== "collapse" && Math.abs(t.ox.get()) > 0.5) t.run(t.ox, 0, EXPAND);
      } else {
        if (!(gg.zone === "tray" && gg.mode === "x")) {
          const rest = clamp(Math.round(t.posC.get()), 0, maxPos(t.slots));
          if (Math.abs(t.posC.get() - rest) > 0.001) t.run(t.posC, rest, TRAY);
        }
        if (!(gg.zone === "tray" && gg.mode === "y") && t.p.get() > 0.001) t.run(t.p, 0, COLLAPSE);
        if (!(gg.zone === "tray" && gg.mode === "y") && Math.abs(t.ox.get()) > 0.5) t.run(t.ox, 0, COLLAPSE);
      }
    };

    const start = (cx: number, cy: number, id: number | "mouse", target: EventTarget | null) => {
      if (galleryRef.current) return;
      // Sliding round to Titulares: the touch waits for it to land (the tray under the finger is changing hands).
      if (roundingRef.current) return;
      const { x, y } = local(cx, cy);
      const o = openRef.current;
      const s = secRef.current;
      const t = trays[s];
      const w = W();
      // Was anything moving? Then this touch only stops it (iOS): it opens nothing.
      const sc0 = o ? pageEl(s, o.card) : null;
      const stopped =
        Math.abs(secX.getVelocity()) > 40 ||
        Math.abs(t.posC.getVelocity()) * (w + G) * S > 40 ||
        Math.abs(t.cur.getVelocity()) * (w + G) > 40 ||
        Math.abs(t.p.getVelocity()) > 0.3 ||
        (!!sc0 && performance.now() - lastScroll < 120);
      const sliding = !o && Math.abs(secX.get() + s * w) > 0.5;
      // A page arriving from elsewhere is finished at once; whatever moves stops
      // where it is, and the finger takes it from there.
      t.settle();
      t.stopAll();
      secX.stop();
      // A card caught on its way back to the tray belongs to the tray gesture;
      // a section caught sliding belongs to the cover.
      const caught = !o && !sliding && t.p.get() > 0.02;
      // On the way round to Titulares (or its black up): the finger takes that, wherever it lands.
      roundAnim.current?.stop();
      const rounding = !o && (roundRef.current > 0 || rv.get() > 0.5);
      const zone: Zone = rounding ? "round" : o ? "page" : sliding ? "cover" : caught || y >= trayTop() - 6 ? "tray" : "cover";
      const step = (w + G) * S;
      const card = caught ? Math.round(t.cur.get()) : zone === "tray" ? cardAt(x) : o?.card ?? Math.round(t.cur.get());
      const left0 = PAD + (t.slotOf(card) - t.posC.get()) * step;
      const sc = sc0;
      const tgt = target as HTMLElement | null;
      const media = o && sc && tgt ? (tgt.closest("[data-media]") as HTMLElement | null) : null;
      const now = performance.now();
      g = {
        zone,
        mode: "none",
        x0: x,
        y0: y,
        t0: now,
        card,
        base: zone === "cover" ? secX.get() : zone === "tray" ? t.posC.get() : t.cur.get(),
        fx: caught ? t.fx.get() : zone === "tray" ? clamp((x - left0) / (w * S), 0, 1) : clamp(x / w, 0, 1),
        fy: zone === "tray" ? clamp((y - trayTop()) / (C() * S), 0, 1) : clamp((y - (H() - C())) / C(), 0, 1),
        atTop: !sc || sc.scrollTop <= 0,
        atEnd: !sc || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2,
        pBase: caught ? t.p.get() : o ? t.p.get() : 0,
        oxBase: t.ox.get(),
        resume: !!o && t.p.get() < 0.999,
        stopped,
        onControl: !!tgt?.closest("a,button"),
        layer: false,
        media: media && sc!.contains(media) && !stopped ? media : null,
        hold: 0,
        armed: false,
        toSection: false,
        roundSwitch: false,
        samples: [{ x, y, t: now }],
        last: { x, y, t: now },
        id,
      };
      // A press and hold on a section's title opens the sections overview.
      if (zone === "cover" && !o && !stopped && tgt?.closest("[data-section-label]")) {
        const gg = g;
        gg.hold = window.setTimeout(() => {
          if (g !== gg || gg.mode !== "none") return;
          g = null;
          gg.mode = "held";
          settleRest(gg);
          haptic.complete();
          setOverview(true);
        }, SECTIONS_HOLD_MS);
      }
      if (g.media) {
        const gg = g;
        gg.hold = window.setTimeout(() => {
          if (g !== gg || gg.mode !== "none") return;
          // The gesture ends here: the picture leaves the column, and so do
          // this finger's touches. Put back what it stopped, then lift.
          g = null;
          gg.mode = "held";
          settleRest(gg);
          if (gg.id !== "mouse") heldFinger = gg.id;
          openGallery(gg.media!);
        }, HOLD_MS);
      }
    };

    /** True when the move is ours (the caller then blocks the native scroll). */
    const move = (cx: number, cy: number, cancelable = true): boolean => {
      if (!g) return false;
      const { x, y } = local(cx, cy);
      const now = performance.now();
      g.samples.push({ x, y, t: now });
      if (g.samples.length > 12) g.samples.shift();
      g.last = { x, y, t: now };
      const dx = x - g.x0;
      const dy = y - g.y0;
      if (g.mode === "native") return false;
      if (g.mode === "held") return true;
      const s = secRef.current;
      const t = trays[s];
      const n = sections[s].cards.length;
      if (g.mode === "none") {
        if (Math.hypot(dx, dy) < 8) {
          if (g.zone !== "page") return true;
          // Inside the slop on a page: hold iOS off whatever may become ours
          // (sideways, a pull at the top, a push at the end); let a scroll start.
          return Math.abs(dx) > Math.abs(dy) || (dy > 0 && g.atTop) || (dy < 0 && g.atEnd);
        }
        clearTimeout(g.hold);
        // iOS already owns this touch: give it back before changing anything.
        if (!cancelable) {
          g.mode = "native";
          return false;
        }
        const lastSec = sections.length - 1;
        if (g.zone === "round") {
          // On the black: on the way it was going carries on, the other way goes back; up and down do nothing.
          if (Math.abs(dy) > Math.abs(dx)) {
            g.mode = "held";
            return true;
          }
          g.mode = "round";
          setRound(1);
          if (roundDirRef.current * dx > 0 && !roundSwitched.get() && rv.get() > W() * 0.98) switchRound();
          g.roundSwitch = roundSwitched.get() > 0;
          g.base = rv.get();
        } else if (
          // Round between Titulares and the last section, on the cover or with the tray at its edge: a swipe back (right)
          // on Titulares, or on (left) past the last section.
          Math.abs(dx) > Math.abs(dy) &&
          lastSec > 0 &&
          Math.abs(secX.get() + s * W()) < 0.5 &&
          ((dx > 0 && s === 0 && (g.zone === "cover" || (g.zone === "tray" && g.pBase <= 0 && t.posC.get() < 0.01))) ||
            (dx < 0 &&
              s === lastSec &&
              (g.zone === "cover" || (g.zone === "tray" && g.pBase <= 0 && t.posC.get() > maxPos(t.slots) - 0.01))))
        ) {
          g.mode = "round";
          setRoundDir(dx > 0 ? 1 : -1);
          g.roundSwitch = false;
          g.base = rv.get();
          setRound(1);
          haptic.drag();
        } else if (Math.abs(dx) > Math.abs(dy) && !(g.zone === "tray" && g.pBase > 0)) {
          g.mode = "x";
          // Open, the row moves storyline by storyline: the cursor first sits on
          // the edge card of this stack facing the swipe (nothing moves on screen).
          if (g.zone === "page") {
            const sl = t.slotOf(g.card);
            const edge = dx < 0 ? t.stacks.last[sl] : t.stacks.front[sl];
            if (edge !== undefined && Math.abs(t.cur.get() - edge) > 0.001) {
              t.cur.stop();
              t.cur.jump(edge);
            }
            g.base = t.cur.get();
          }
        }
        else if (g.zone === "page") {
          if (dy > 0 && g.atTop) {
            g.mode = "collapse";
            prepareCollapse(s, g.fx);
            haptic.drag();
          } else if (dy < 0 && g.atEnd) {
            g.mode = "end";
            const nx = t.nextOf(g.card);
            const next = sections[s].cards[nx];
            // Past the section's last storyline, from its black: a second slide goes to the next section.
            g.toSection = !next && !!ends[s];
            setEndNext(next ? titleOf(next) : null);
            setEndSection(g.toSection ? ends[s]!.name : null);
            setKeep([g.card, nx]);
            if (next) {
              const oj = t.override(nx);
              oj.x.set(-(t.slotOf(nx) - t.slotOf(g.card)) * (W() + G));
              oj.y.set(H());
              oj.z.set(5);
            }
          } else {
            g.mode = "native";
            return false;
          }
        } else {
          g.mode = "y";
          if (g.zone === "tray") {
            t.cur.set(g.card);
            t.fx.set(g.fx);
            haptic.drag();
          }
        }
        // Moving the row without scaling it: it may be its own layer meanwhile.
        if (g.mode === "x" || g.mode === "end") {
          t.hold();
          g.layer = true;
        }
      }
      const w = W();
      const h = H();
      if (g.mode === "round") {
        let v = g.base + roundDirRef.current * dx;
        // The first swipe stops at the black (a second one goes on); the second can't go back past it.
        if (g.roundSwitch) v = v < w ? w - rubber(w - v, w) * 0.25 : Math.min(v, 2 * w);
        else {
          if (v > w) v = w + rubber(v - w, w) * 0.25;
          if (v < 0) v = 0;
        }
        rv.set(v);
        return true;
      }
      if (g.zone === "cover") {
        if (g.mode !== "x") return true;
        let v = g.base + dx;
        const lastSec = sections.length - 1;
        // At the last section the cover follows on to Titulares, riding in after it.
        const atEnd = lastSec > 0 && s === lastSec;
        if (atEnd && v < -lastSec * w) setWrap(true);
        const min = -(lastSec + (atEnd ? 1 : 0)) * w;
        if (v > 0) v = rubber(v, w);
        else if (v < min) v = min + rubber(v - min, w);
        secX.set(v);
        return true;
      }
      if (g.zone === "tray") {
        if (g.mode === "x") {
          const step = (w + G) * S;
          let v = g.base - dx / step;
          const mx = maxPos(t.slots);
          // Past the last card the finger pulls the next section in, against
          // friction; back past the first, the previous one, which shows its
          // own end. Past the mark, letting go goes there.
          const roundEnd = s === sections.length - 1 && s > 0;
          const dir = v > mx && (!!sections[s + 1] || roundEnd) ? 1 : v < 0 && !!sections[s - 1] ? -1 : 0;
          if (dir === 1 && roundEnd) setWrap(true);
          const past = dir === 1 ? (v - mx) * step : dir === -1 ? -v * step : 0;
          if (dir) {
            setSideDir((d) => (d === dir ? d : dir));
            sideDirV.set(dir);
            // The previous section comes in showing its last cards: its tray waits at its end.
            if (dir === -1) {
              const pt = trays[s - 1];
              const pm = maxPos(trays[s - 1].slots);
              if (Math.abs(pt.posC.get() - pm) > 0.001) pt.posC.jump(pm);
            }
          }
          if (v < 0) v = -rubber(-v * step, w) / step;
          else if (v > mx) v = mx + rubber((v - mx) * step, w) / step;
          t.posC.set(v);
          const lift = endLiftOf(past);
          sideLift.set(lift);
          secX.set(-s * w - (dir || 1) * lift * 0.6);
          const armed = past >= END_COMMIT;
          if (armed !== g.armed) {
            g.armed = armed;
            setSideArmed(armed);
            if (armed) haptic.select();
          }
        } else {
          // The grabbed point stays under the finger; the card follows it sideways too.
          const d = travel(g.fy);
          const p = g.pBase - dy / d;
          t.p.set(p < 0 ? -rubber(-p * d, h) / d : Math.min(1.03, p));
          t.ox.set(g.oxBase + dx);
        }
        return true;
      }
      // page
      if (g.mode === "x") {
        let v = g.base - dx / (w + G);
        // On past the last page, the next section comes in from the right
        // (round to Titulares from the last one): a long swipe goes there.
        const nextSec = !!sections[s + 1] || (s === sections.length - 1 && s > 0);
        if (v > n - 1 && nextSec) {
          const past = (v - (n - 1)) * (w + G);
          if (!sections[s + 1]) setWrap(true);
          t.cur.set(n - 1);
          secX.set(-s * w - rubber(past, w));
          setSideDir((d) => (d === 1 ? d : 1));
          sideDirV.set(1);
          sideLift.set(endLiftOf(past));
          const armed = past >= END_COMMIT;
          if (armed !== g.armed) {
            g.armed = armed;
            setSideArmed(armed);
            if (armed) haptic.select();
          }
          return true;
        }
        if (v < 0) v = -rubber(-v * w, w) / w;
        else if (v > n - 1) v = n - 1 + rubber((v - (n - 1)) * w, w) / w;
        t.cur.set(v);
        return true;
      }
      if (g.mode === "collapse") {
        const d = travel(g.fy);
        t.p.set(clamp(g.pBase - dy / d, -0.02, 1));
        t.ox.set(g.oxBase + dx);
        return true;
      }
      if (g.mode === "end") {
        const raw = -dy;
        const lift = endLiftOf(raw);
        endLift.set(lift);
        // Between storylines the page gives way to the next one rising; at a section's end the black holds still (nothing rises to cover it), and only the hint answers.
        if (!g.toSection) {
          const oi = t.override(g.card);
          oi.y.set(-lift * 0.4);
          oi.o.set(1 - (0.25 * lift) / END_LIFT_MAX);
        }
        const nx = t.nextOf(g.card);
        if (sections[s].cards[nx]) t.override(nx).y.set(h - lift);
        const armed = raw >= END_COMMIT && (!!sections[s].cards[nx] || g.toSection);
        if (armed !== g.armed) {
          g.armed = armed;
          setEndArmed(armed);
          if (armed) haptic.select();
        }
        return true;
      }
      return true;
    };

    const end = (cancelled = false) => {
      if (!g) return;
      const gg = g;
      g = null;
      clearTimeout(gg.hold);
      const { vx, vy } = velocity(gg);
      const w = W();
      const s = secRef.current;
      const t = trays[s];
      const dist = Math.hypot(gg.last.x - gg.x0, gg.last.y - gg.y0);
      const quick = performance.now() - gg.t0 < 420;
      if (gg.layer) t.release();
      // First, everything this gesture stopped and will not drive goes back to rest.
      settleRest(gg);
      if (gg.mode === "native" || gg.mode === "held") return;
      if (gg.mode === "round") return settleRound(gg.roundSwitch, cancelled ? 0 : roundDirRef.current * vx, gg.base > W() * 0.98);

      if (gg.mode === "none") {
        const tap = !cancelled && !gg.stopped && !gg.onControl && dist < 10 && quick;
        if (tap && gg.zone === "tray") return expand(gg.card, 0, gg.fx);
        if (tap && gg.zone === "cover") return expand(t.topOf(clamp(Math.round(t.posC.get()), 0, Math.max(0, t.slots - 1))));
        if (tap && gg.media) return openGallery(gg.media);
        return;
      }

      if (gg.zone === "cover") {
        if (gg.mode !== "x") return;
        const dx = gg.last.x - gg.x0;
        let to = secRef.current;
        if (!cancelled && (dx < -w * 0.2 || vx < -350)) to += 1;
        else if (!cancelled && (dx > w * 0.2 || vx > 350)) to -= 1;
        return goSection(to, vx);
      }

      if (gg.zone === "tray") {
        if (gg.mode === "x") {
          const step = (w + G) * S;
          if (sideLift.get() > 0 || gg.armed) {
            t.run(sideLift, 0, SETTLE);
            setSideArmed(false);
            // Past the mark: on to that section, carried by the finger's speed.
            if (!cancelled && gg.armed) {
              const back = t.posC.get() < 0;
              t.run(t.posC, back ? 0 : maxPos(t.slots), TRAY);
              haptic.complete();
              return goSection(back ? s - 1 : s + 1, back ? Math.max(vx, 0) : Math.min(vx, 0));
            }
          }
          // Momentum carries the tray (iOS's deceleration), then it lands on a card.
          const projected = t.posC.get() - (vx * GLIDE.power) / step;
          const to = clamp(Math.round(projected), 0, maxPos(t.slots));
          if (Math.round(to) !== Math.round(gg.base)) haptic.select();
          // Momentum: the tray glides on and decelerates, then lands on a card.
          t.glide(t.posC, -vx / step, 0, maxPos(t.slots));
          return;
        }
        const vp = -vy / travel(gg.fy);
        if (!cancelled && (t.p.get() > 0.28 || vy < -380) && vy < 300) return expand(gg.card, vp, gg.fx);
        t.run(t.ox, 0, COLLAPSE);
        t.run(t.p, 0, { ...COLLAPSE, velocity: vp });
        return;
      }

      // page
      const o = openRef.current;
      // A long swipe on past the last page: the page folds back into its card
      // as the paper moves on to the next section (round to Titulares from the last).
      if (gg.mode === "x" && o && Math.abs(secX.get() + o.sec * w) > 0.5) {
        t.run(sideLift, 0, SETTLE);
        setSideArmed(false);
        if (!cancelled && (gg.armed || (vx < -650 && sideLift.get() > 12))) {
          collapse();
          return goSection(o.sec + 1, Math.min(vx, 0));
        }
        return goSection(o.sec, vx);
      }
      if (gg.mode === "x" && o) {
        const dx = gg.last.x - gg.x0;
        let dir = 0;
        if (!cancelled && (dx < -w * 0.18 || vx < -320)) dir = 1;
        else if (!cancelled && (dx > w * 0.18 || vx > 320)) dir = -1;
        return pageStack(dir, -vx / (w + G));
      }
      if (gg.mode === "collapse") {
        const vp = -vy / travel(gg.fy);
        if (!cancelled && (t.p.get() < 0.8 || vy > 380) && vy > -300) return collapse(vp);
        t.run(t.ox, 0, EXPAND);
        t.run(t.p, 1, { ...EXPAND, velocity: vp });
        return;
      }
      if (gg.mode === "end") {
        setEndArmed(false);
        if (!cancelled && gg.armed && gg.toSection) {
          cancelNext();
          return goNextSection();
        }
        if (!cancelled && gg.armed) commitNext(vy);
        else cancelNext();
      }
    };

    // Touch: one finger drives; a second settles. preventDefault on the first
    // move that is ours, before iOS commits to its own scroll.
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) return end(true);
      // A control with a gesture of its own (the like fan) keeps its finger.
      if ((e.target as HTMLElement | null)?.closest("[data-own-gesture]")) return;
      const t = e.touches[0];
      start(t.clientX, t.clientY, t.identifier, e.target);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!g || g.id === "mouse") return;
      const t = [...e.changedTouches].find((c) => c.identifier === g!.id);
      if (!t) return;
      if (move(t.clientX, t.clientY, e.cancelable) && e.cancelable) e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!g || g.id === "mouse") return;
      if ([...e.changedTouches].some((c) => c.identifier === g!.id)) end(false);
    };
    const onTouchCancel = () => end(true);
    const onScroll = () => {
      lastScroll = performance.now();
    };

    // Mouse, for desktop.
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if ((e.target as HTMLElement).closest("a,button,[data-own-gesture]")) return;
      start(e.clientX, e.clientY, "mouse", e.target);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!g || g.id !== "mouse") return;
      if (move(e.clientX, e.clientY)) e.preventDefault();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!g || g.id !== "mouse" || e.pointerType !== "mouse") return;
      end(false);
    };

    // Document level: the left edge is ours, not Safari's history swipe (B is
    // sideways edge to edge); and a finger that held a picture up must not
    // scroll the page underneath while the gallery takes over.
    const docStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || t.clientX > 30 || !e.cancelable) return;
      if ((e.target as HTMLElement | null)?.closest("a,button")) return;
      e.preventDefault();
    };
    const docMove = (e: TouchEvent) => {
      if (heldFinger === null) return;
      if ([...e.changedTouches].some((c) => c.identifier === heldFinger) && e.cancelable) e.preventDefault();
    };
    const docEnd = (e: TouchEvent) => {
      if (heldFinger !== null && [...e.changedTouches].some((c) => c.identifier === heldFinger)) heldFinger = null;
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchCancel);
    el.addEventListener("scroll", onScroll, { capture: true, passive: true });
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    document.addEventListener("touchstart", docStart, { capture: true, passive: false });
    document.addEventListener("touchmove", docMove, { capture: true, passive: false });
    document.addEventListener("touchend", docEnd, true);
    document.addEventListener("touchcancel", docEnd, true);
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchCancel);
      el.removeEventListener("scroll", onScroll, true);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("touchstart", docStart, true);
      document.removeEventListener("touchmove", docMove, true);
      document.removeEventListener("touchend", docEnd, true);
      document.removeEventListener("touchcancel", docEnd, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, trays]);

  // Keys: arrows step, Enter opens, Escape puts the card back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (galleryRef.current || overviewRef.current) return;
      const o = openRef.current;
      const s = secRef.current;
      const t = trays[s];
      const n = sections[s].cards.length;
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Escape" && o) collapse();
      else if (step && o) pageStack(step);
      else if (step && e.shiftKey) goSection(s + step);
      else if (step) t.run(t.posC, clamp(Math.round(t.posC.get()) + step, 0, maxPos(t.slots)), TRAY);
      else if (e.key === "Enter" && !o && n) expand(t.topOf(clamp(Math.round(t.posC.get()), 0, t.slots - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections, trays]);

  const onPick = useCallback((noteId: string) => presentFrom(noteId), // eslint-disable-next-line react-hooks/exhaustive-deps
  [sections, trays]);
  // Reading down a storyline: the card in view is the one the buttons and the count speak for.
  const onAt = useCallback((card: number) => {
    const o = openRef.current;
    if (!o || o.at === card) return;
    const t = trays[o.sec];
    if (t.carrierOf(card) !== o.card) return;
    t.setMark(card);
    setOpen({ ...o, at: card });
  }, [trays]);
  const onHome = useCallback(() => collapse(), // eslint-disable-next-line react-hooks/exhaustive-deps
  [sections, trays]);
  const onNextSection = useCallback(() => goNextSection(), // eslint-disable-next-line react-hooks/exhaustive-deps
  [sections, trays]);

  // A story opened: its notes' photos are fetched and decoded now, so a note
  // popped from its list arrives with its picture.
  const warmed = useRef(new Map<string, HTMLImageElement>());
  useEffect(() => {
    if (!open) return;
    const c = sections[open.sec]?.cards[open.card];
    if (!c || c.type !== "subject") return;
    for (const n of c.subject.notes) {
      const src = n.image?.src;
      if (!src || warmed.current.has(src)) continue;
      const im = new Image();
      im.src = src;
      im.decode().catch(() => {});
      warmed.current.set(src, im);
    }
  }, [open, sections]);

  /*
   * The colour at the top of what is showing, for the status bar: the top of
   * the open page's photo (or its paper once scrolled past it), the cover's
   * sky or photo under its dark gradient on the tray, black in the gallery.
   * Safari's own chrome and the overscroll take it too.
   */
  const [tone, setTone] = useState("rgb(20, 17, 14)");
  const [fill, setFill] = useState<FillMode>("none");
  useEffect(() => {
    /*
     * Open, a page is a frame below the status bar with the dark around it,
     * so the top (and the bottom) read as that dark. On the tray the top is
     * the cover's own top colour, and the bottom its own bottom colour.
     */
    const DARK = "rgb(12, 11, 10)";
    const PAPER = "rgb(248, 245, 238)";
    const GROUND = "rgb(241, 236, 226)";
    const read = (): { tone: string; mode: FillMode } | null => {
      if (gallery) return { tone: "rgb(0, 0, 0)", mode: "none" };
      // The black on the way round to Titulares.
      if (round === 2) return { tone: DARK, mode: "none" };
      const o = openRef.current;
      const c = col.current;
      if (!c) return null;
      // Open, the page fills the frame up to the screen's top: its photo runs
      // up under the status bar; scrolled past it, a band in the page's own
      // paper keeps the words below the cut.
      if (o) {
        let card = sections[o.sec]?.cards[o.card];
        const sc = pageEl(o.sec, o.card);
        if (!card || !sc) return null;
        const sat = parseFloat(getComputedStyle(c).getPropertyValue("--sat-px")) || 0;
        // Past a section's last card: its black.
        const endZone = sc.querySelector<HTMLElement>("[data-section-end]");
        if (endZone && endZone.getBoundingClientRect().top - sc.getBoundingClientRect().top <= sat) return { tone: DARK, mode: "none" };
        // A storyline: the card under the status bar, or the black between two.
        let unit: HTMLElement = sc;
        let base = 0;
        const members = sc.querySelectorAll<HTMLElement>("[data-member]");
        if (members.length) {
          const y = sc.scrollTop + sat;
          const m = [...members].find((el) => y >= el.offsetTop && y < el.offsetTop + el.offsetHeight);
          if (!m) return { tone: DARK, mode: "none" };
          unit = m;
          base = m.offsetTop;
          card = sections[o.sec].cards[Number(m.dataset.member)] ?? card;
        }
        if (card.type === "figures") return { tone: PAPER, mode: "none" };
        const media = unit.querySelector<HTMLElement>("[data-media]");
        const head = unit.querySelector<HTMLElement>("[data-head]");
        const top = media?.parentElement ?? head;
        const inTop = !!top && sc.scrollTop - base < top.offsetTop + top.clientHeight - sat - 2;
        if (media && inTop) return { tone: topTone(media.querySelector("img")) ?? DARK, mode: "none" };
        if (inTop) return { tone: PAPER, mode: "none" };
        return { tone: GROUND, mode: "solid" };
      }
      const sd = sections[secRef.current];
      if (sd?.kind === "hoy") {
        const sky = ed.weather?.sky;
        return { tone: hexToRgb(sky?.[0] ?? "#6f6a62"), mode: "none" };
      }
      const img = c.querySelector<HTMLImageElement>(`[data-cover="${secRef.current}"] img`);
      const t = topTone(img);
      return { tone: t ? darken(t, 0.55) : DARK, mode: "none" };
    };
    let raf = 0;
    const apply = () => {
      raf = 0;
      const t = read();
      if (!t) return;
      setTone((p) => (p === t.tone ? p : t.tone));
      setFill((m) => (m === t.mode ? m : t.mode));
    };
    const soon = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    // Pictures may still be arriving: look again once they have.
    const later = window.setTimeout(apply, 450);
    const el = col.current;
    el?.addEventListener("scroll", soon, { capture: true, passive: true });
    el?.addEventListener("load", soon, true);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(later);
      el?.removeEventListener("scroll", soon, true);
      el?.removeEventListener("load", soon, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sec, open, gallery, sections, ed, round]);
  useEffect(() => {
    // vvt: beyond the frame (under Safari's bar, past its bottom corners) is
    // black, always. The top is inside the frame, so the status bar takes
    // the colour at the top of what shows.
    const html = document.documentElement;
    html.style.backgroundColor = "#000";
    html.style.backgroundImage = "";
    html.style.minHeight = "100%";
    document.body.style.background = "transparent";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = tone;
  }, [tone]);
  useEffect(
    () => () => {
      const html = document.documentElement;
      html.style.backgroundColor = "";
      html.style.backgroundImage = "";
      html.style.minHeight = "";
      document.body.style.background = "";
    },
    [],
  );

  // The wrap lands: the real Titulares is drawn at the front; the row moves
  // there in the same frame the stand-in leaves.
  useLayoutEffect(() => {
    if (!landing) return;
    secX.jump(0);
    trays[0].settle();
    roundingRef.current = false;
    setWrap(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the landing is a one-frame handoff
    setLanding(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landing]);

  /** Another edition: everything starts again at the front. */
  /** The overview closes: keep the order it made, and go where it was tapped (or stay on the same section). */
  const finishOverview = (order: string[] | null, go?: string) => {
    const target = go ?? sections[secRef.current]?.id;
    saveSectionOrder(order);
    const next = orderSections(baseSections, order);
    const i = Math.max(0, next.findIndex((s) => s.id === target));
    secRef.current = i;
    setSec(i);
    secX.set(-i * W());
    setOverview(false);
    if (go) haptic.select();
  };

  const pickEdition = (i: number) => {
    if (i === edIndex) return;
    haptic.complete();
    secRef.current = 0;
    setSec(0);
    secX.jump(0);
    trays.forEach((t) => t.settle());
    endLift.jump(0);
    sideLift.jump(0);
    roundAnim.current?.stop();
    rv.jump(0);
    roundSwitched.jump(0);
    setRound(0);
    setEndArmed(false);
    setSideArmed(false);
    setKeep([]);
    setOpen(null);
    setEdIndex(i);
  };

  // Going round, the section it leads to waits mounted, ready to come in after the black.
  const near = (i: number) =>
    Math.abs(i - sec) <= 1 || (round > 0 && i === (roundDir > 0 ? sections.length - 1 : 0));
  // Going round, the sections ride sideways as one, the way the swipe goes; the black comes in after them, a screen behind.
  const secRX = useTransform(() => roundDirV.get() * (roundSwitched.get() ? rv.get() - 2 * Wm.get() : rv.get()));
  const roundX = useTransform(() => roundDirV.get() * (rv.get() - Wm.get()));
  // Sliding, the sections meet the black as a card does, turned on its side: the edge that faces the black takes the
  // frame's corners (44 px; at its top, which is square at rest (vvt), they grow in from 0 and flatten as it lands).
  const secClip = useTransform(() => {
    const v = rv.get();
    if (v < 0.5) return "none";
    const R = FRAME_R;
    const leaving = Math.min(R, v);
    const arriving = Math.max(0, Math.min(R, 2 * Wm.get() - v));
    // Right (back past Titulares): the leaving section's left edge, then the arriving one's right edge; left, the other way round.
    const leftEdge = roundDirV.get() > 0 ? !roundSwitched.get() : !!roundSwitched.get();
    const t = roundSwitched.get() ? arriving : leaving;
    return leftEdge ? `inset(0 round ${t}px 0px ${R}px ${R}px)` : `inset(0 round 0px ${t}px ${R}px ${R}px)`;
  });
  /** What the black hints at going round: back past Titulares, the last section; on past the last, Titulares (the end). */
  const roundEnds = useMemo((): { back: SectionNext; on: SectionNext } | null => {
    if (sections.length < 2) return null;
    const hint = (n: SectionDef, round: boolean): SectionNext => {
      const first = n.cards.find((c) => c.type === "subject");
      return { name: n.name, lead: n.lead?.title ?? (first && first.type === "subject" ? first.subject.title : null), round };
    };
    return { back: hint(sections[sections.length - 1], false), on: hint(sections[0], true) };
  }, [sections]);
  const openCard = open ? sections[open.sec].cards[open.at] : null;
  // The bookmark follows the story's topic (its storyline), from any of its pages.
  const topic = openCard && openCard.type !== "figures" ? openCard.subject : null;
  // What the open page is about: a storyline, or one of its notes.
  const openStory = openCard && openCard.type !== "figures" ? openCard : null;
  const openNote = openStory?.type === "note" ? openStory.note : undefined;
  // Opened is seen (suggested again only after the rest); a page read for
  // twenty seconds is a weak like.
  useEffect(() => {
    if (!openStory) return;
    markSeen(openStory.subject.id);
    const f = featuresOf(openStory.subject, openNote);
    const id = itemId(openStory.subject, openNote);
    const t = window.setTimeout(() => nudge(`r:${id}`, "read", true, f), 20000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openStory?.id]);
  const verdictId = openStory ? itemId(openStory.subject, openNote) : null;
  const verdict = verdictId ? verdictOf(verdictId) : null;
  const choose = (v: Verdict) => {
    if (!openStory || !verdictId) return;
    const next = verdict === v ? null : v;
    setVerdict(verdictId, next, featuresOf(openStory.subject, openNote));
    setNote((n) => ({ key: (n?.key ?? 0) + 1, text: next === "like" ? "Más como esta" : next === "dislike" ? "Menos como esta" : "Sin opinión" }));
  };
  const followed = !!topic && following.has(topic.id);
  const [note, setNote] = useState<{ key: number; text: string } | null>(null);
  // Like or dislike the open page; the fan closes with the page.
  useTaste();
  const [fan, setFan] = useState<Fan>(null);
  if (fan && !open) setFan(null);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 1600);
    return () => clearTimeout(t);
  }, [note]);
  const endY = useTransform(() => Hm.get() - endLift.get() - 44);
  const endO = useTransform(endLift, [0, 40, END_LIFT_MAX], [0, 0.6, 1]);
  // The side pill rides at the tray's middle height and slides in from the right edge.
  const sideY = useTransform(() => Hm.get() - Bm.get() - (Cm.get() * S) / 2 - 20);
  const sideX = useTransform(() => 40 * sideDirV.get() * (1 - Math.min(1, sideLift.get() / END_LIFT_MAX)));
  const sideO = useTransform(sideLift, [0, 30, END_LIFT_MAX], [0, 0.7, 1]);
  const sideNext = sections[sec + sideDir]?.name ?? (sideDir === 1 && sec === sections.length - 1 && sec > 0 ? sections[0].name : null);

  return (
    <div
      ref={root}
      // Absolute, not fixed: nothing of B may be a fixed layer at the top edge
      // (Safari paints one as a solid bar over its status bar).
      className="absolute inset-x-0 top-0 overflow-hidden"
      data-app
      style={{
        height: `calc(100lvh + ${bleed}px)`,
        touchAction: "none",
        // The frame ends above the bottom bar and the home indicator: nothing inside needs their inset.
        ["--sab" as string]: "0px",
        // The cut: below the status bar, or (with a bleed) the viewport's top.
        ...(bleed ? { ["--sat" as string]: `${bleed}px` } : {}),
      }}
    >
      {/* Beyond the frame at the bottom: black, and Safari tints its bottom bar from it. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 h-[50lvh]" style={{ backgroundColor: "#000" }} />
      {/* vvt: no top curve (the phone's own corners round it), the bottom rounded above the bar. */}
      <div
        ref={col}
        data-vvv
        className="absolute inset-x-0 top-0 mx-auto w-full max-w-[520px] overflow-hidden"
        style={{
          bottom: inset.bottom,
          borderRadius: `0 0 ${FRAME_R}px ${FRAME_R}px`,
          clipPath: `inset(0 round 0 0 ${FRAME_R}px ${FRAME_R}px)`,
          WebkitClipPath: `inset(0 round 0 0 ${FRAME_R}px ${FRAME_R}px)`,
          // The frame's own surface is the top colour too, wherever Safari samples it.
          backgroundColor: tone,
          touchAction: open ? "pan-y" : "none",
          ["--sat-px" as string]: `${bleed || inset.sat}`,
        }}
      >
        {/* Going round, black behind the sections: their corners open onto it, not onto the frame's own colour. */}
        {round > 0 ? <div aria-hidden className="absolute inset-0 bg-black" /> : null}
        <motion.div className="absolute inset-0" style={{ x: secRX, clipPath: secClip, WebkitClipPath: secClip }}>
        {sections.map((s, i) =>
          near(i) ? (
            <SectionScreen
              key={`${editionKey(ed)}-${s.id}`}
              section={s}
              index={i}
              count={sections.length}
              edition={ed}
              tray={trays[i]}
              secX={secX}
              W={Wm}
              H={Hm}
              B={Bm}
              C={Cm}
              dims={dims}
              open={open?.sec === i ? open.card : null}
              keep={open?.sec === i ? keep : NONE}
              onPick={onPick}
              onAt={onAt}
              onHome={onHome}
              end={ends[i]}
              onNextSection={onNextSection}
              editions={editions}
              onEdition={pickEdition}
            />
          ) : null,
        )}
        {/* Titulares' stand-in, just past the last section, while the paper wraps round */}
        {wrap && sections.length > 1 ? (
          <SectionScreen
            key={`${editionKey(ed)}-${sections[0].id}-round`}
            section={sections[0]}
            index={0}
            slot={sections.length}
            count={sections.length}
            edition={ed}
            tray={trays[0]}
            secX={secX}
            W={Wm}
            H={Hm}
            B={Bm}
            C={Cm}
            dims={dims}
            open={null}
            keep={NONE}
            onPick={onPick}
            onAt={onAt}
            onHome={onHome}
            end={ends[0]}
            onNextSection={onNextSection}
            editions={editions}
            onEdition={pickEdition}
          />
        ) : null}
        </motion.div>

        {/* Round between Titulares and the last section: the black, coming in after the section it leaves, hinting the one ahead */}
        {round > 0 && roundEnds ? (
          <motion.div className="absolute inset-0 z-[15]" style={{ x: roundX }}>
            {roundDir > 0 ? (
              <SectionEnd next={roundEnds.back} h="100%" onNext={() => finishRound()} label="Última sección" cue="Desliza otra vez" arrow="left" />
            ) : (
              <SectionEnd next={roundEnds.on} h="100%" onNext={() => finishRound()} cue="Desliza otra vez" arrow="right" />
            )}
          </motion.div>
        ) : null}

        {/* The sections overview */}
        <AnimatePresence>
          {overview ? (
            <SectionsOverview
              key="sections"
              sections={sections}
              current={sections[sec]?.id ?? ""}
              defaultOrder={baseSections.slice(1).map((s) => s.id)}
              onDone={finishOverview}
            />
          ) : null}
        </AnimatePresence>

        {/* Section dots */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 top-[calc(14px+var(--sat))] z-20 flex items-center gap-[6px] px-4"
          animate={{ opacity: open || round ? 0 : 1 }}
          transition={springs.snappy}
        >
          {sections.map((s, i) => (
            <span key={s.id} className={`block h-[6px] rounded-full transition-all duration-300 ${i === sec ? "w-5 bg-paper" : "w-[6px] bg-paper/45"}`} />
          ))}
        </motion.div>

        {/* On past the end: what comes next, riding on top of it */}
        <motion.div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center" style={{ y: endY, opacity: endO }}>
          <span className={`rounded-full px-4 py-2 text-[14px] italic shadow-[0_6px_18px_rgba(0,0,0,.25)] ${endArmed ? "bg-accent text-paper" : "bg-paper text-ink"}`}>
            {endSection
              ? endArmed
                ? `Suelta para ir a ${endSection}`
                : `Sigue hacia ${endSection}`
              : endNext
                ? endArmed
                  ? "Suelta para seguir"
                  : "Sigue para la siguiente"
                : "Fin de la sección"}
          </span>
        </motion.div>

        {/* On past the tray's end: the next section rides in from the right; back past its start, the previous one from the left */}
        {sideNext ? (
          <motion.div
            className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex px-3 ${sideDir === 1 ? "justify-end" : "justify-start"}`}
            style={{ y: sideY, x: sideX, opacity: sideO }}
          >
            <span className={`rounded-full px-4 py-2 text-[14px] italic shadow-[0_6px_18px_rgba(0,0,0,.25)] ${sideArmed ? "bg-accent text-paper" : "bg-paper text-ink"}`}>
              {sideArmed ? `Suelta: ${sideNext}` : sideDir === 1 ? `Sigue a ${sideNext}` : `Vuelve a ${sideNext}`}
            </span>
          </motion.div>
        ) : null}

        {/* What the bookmark just did, briefly, above the controls */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--sab)+80px)] z-30 flex justify-end px-4">
          <AnimatePresence>
            {note && !fan ? (
              <motion.span
                key={note.key}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={springs.snappy}
                className="rounded-full bg-paper px-4 py-2 text-[14px] italic text-ink shadow-[0_6px_18px_rgba(0,0,0,.25)]"
              >
                {note.text}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>

        {/* The like fan's veil: the page dims while it is open; a tap on it closes the fan. */}
        <AnimatePresence>
          {fan ? (
            <motion.div
              key="veil"
              data-own-gesture
              aria-hidden
              className="absolute inset-0 z-[29] bg-ink/35"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setFan(null)}
            />
          ) : null}
        </AnimatePresence>

        {/* Full page controls, under the thumb */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-center justify-between px-4 pb-[calc(var(--sab)+16px)]"
          initial={false}
          animate={{ opacity: open ? 1 : 0, y: open ? 0 : 24 }}
          transition={springs.snappy}
        >
          <button
            type="button"
            aria-label="Volver a la bandeja"
            onClick={() => collapse()}
            className={`grid h-12 w-12 place-items-center rounded-full bg-ink text-paper shadow-[0_6px_18px_rgba(0,0,0,.25)] ${open ? "pointer-events-auto" : ""}`}
          >
            <Arrow dir="down" weight={1.75} />
          </button>
          {open ? (
            <span className="lnum rounded-full bg-ground/90 px-3 py-2 text-[14px] italic text-ink backdrop-blur-md">
              {open.at + 1}/{sections[open.sec].cards.length}
            </span>
          ) : null}
          <span className="flex items-center gap-2">
            {openStory ? <LikeFan verdict={verdict} fan={fan} setFan={setFan} onChoose={choose} enabled={!!open} /> : null}
            {topic ? (
              <motion.button
                type="button"
                key={followed ? "on" : "off"}
                aria-pressed={followed}
                aria-label={followed ? `Dejar de seguir: ${topic.title}` : `Seguir el tema: ${topic.title}`}
                onClick={() => {
                  const on = following.toggle(topic.id);
                  // Following a topic is a weak like.
                  nudge(`f:${topic.id}`, "follow", on, featuresOf(topic));
                  if (on) haptic.complete();
                  else haptic.select();
                  setNote({ key: Date.now(), text: on ? "Siguiendo este tema" : "Ya no lo sigues" });
                }}
                animate={{ scale: [1, followed ? 1.14 : 0.9, 1] }}
                transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
                className={`grid h-12 w-12 place-items-center rounded-full shadow-[0_6px_18px_rgba(0,0,0,.25)] ${open ? "pointer-events-auto" : ""} ${
                  followed ? "bg-accent text-paper" : "bg-ink text-paper"
                }`}
                style={{ touchAction: "manipulation" }}
              >
                <Bookmark on={followed} size="18px" />
              </motion.button>
            ) : null}
            {openCard && openCard.type === "note" && openCard.note.source.url ? (
              <a href={openCard.note.source.url} target="_blank" rel="noreferrer" className="mono pointer-events-auto flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-paper">
                Fuente <Arrow dir="out" />
              </a>
            ) : null}
          </span>
        </motion.div>
      </div>

      <TopFill tone={tone} mode={fill} />
      {/* Fixed to the viewport, whose top is already the cut. */}
      <div style={{ ["--sat" as string]: bleed ? "0px" : "env(safe-area-inset-top, 0px)" }}>
        <AbSwitch current="b" hidden={!!open || overview || round > 0} tone="dark" />

      {gallery ? (
        <Gallery
          items={gallery.items}
          start={gallery.start}
          piece={gallery.piece}
          home={gallery.home}
          onNavigate={(card) => {
            const o = openRef.current;
            if (!o || card === o.at) return;
            const t = trays[gallery.sec];
            const carrier = t.carrierOf(card);
            t.setMark(card);
            if (carrier !== o.card) {
              toTop(gallery.sec, o.at);
              t.cur.set(carrier);
            }
            setOpen({ sec: gallery.sec, card: carrier, at: card });
            toTop(gallery.sec, card);
          }}
          homeOf={(card) => col.current?.querySelector<HTMLElement>(`[data-media="${gallery.sec}-${card}"]`) ?? null}
          onClosed={() => {
            galleryRef.current = false;
            setGallery(null);
          }}
        />
      ) : null}
      </div>
    </div>
  );
}

const NONE: number[] = [];

/* ---------- one section: cover + tray ---------- */

function SectionScreen({
  section,
  index,
  slot,
  count,
  edition,
  tray,
  secX,
  W,
  H,
  B,
  C: Cpage,
  dims,
  open,
  keep,
  onPick,
  onAt,
  onHome,
  end,
  onNextSection,
  editions,
  onEdition,
}: {
  section: SectionDef;
  index: number;
  /** Where in the row it is drawn, when not at its own index (Titulares' stand-in past the end). */
  slot?: number;
  count: number;
  edition: Edition;
  tray: Tray;
  secX: MotionValue<number>;
  W: MotionValue<number>;
  H: MotionValue<number>;
  B: MotionValue<number>;
  C: MotionValue<number>;
  dims: { w: number; h: number };
  open: number | null;
  keep: number[];
  onPick: (noteId: string, from: DOMRect) => void;
  onAt: (card: number) => void;
  onHome: () => void;
  /** What the section's end hints at (the next section), shown past its last storyline. */
  end: SectionNext | null;
  onNextSection: () => void;
  editions: Edition[];
  onEdition: (i: number) => void;
}) {
  const at = slot ?? index;
  const left = useTransform(() => at * W.get() + secX.get());
  // Push Pop parallax: the cover photo lags its page.
  const photoX = useTransform(() => -(at * W.get() + secX.get()) * 0.4);
  const { p, posC, cur } = tray;
  useEffect(() => tray.setCount(section.cards.length), [tray, section.cards.length]);
  // The cover sinks to near black from 80% open, so pages turn over the dark.
  const dim = useTransform(p, [0, 0.5, 0.8, 1], [0, 0.14, 0.9, 0.9]);

  // Which pages are drawn in full: a few around the one in view, plus any an override carries.
  // Two windows, always both: around the page in view, and around the tray's
  // view, each leading in the direction it moves. Nothing changes while a
  // card grows or shrinks, so no page is mounted mid-flight by the window.
  const winOf = (): [number, number, number, number] => {
    // Both windows are in stacks (a storyline's first card draws all of it); drawn are all the cards of the stacks in them.
    const st = tray.stacks;
    const last = st.front.length - 1;
    const c = Math.round(tray.slotAt(cur.get()));
    const t = Math.floor(posC.get());
    const vc = cur.getVelocity();
    const vt = posC.getVelocity();
    const lc = Math.ceil(Math.abs(vc) * 0.15);
    const lt = Math.ceil(Math.abs(vt) * 0.15);
    const cLo = Math.max(0, c - 2 - (vc < 0 ? lc : 0));
    const cHi = Math.min(last, c + 2 + (vc > 0 ? lc : 0));
    const sLo = Math.max(0, t - 1 - (vt < 0 ? lt : 0));
    const sHi = Math.min(last, t + 4 + (vt > 0 ? lt : 0));
    return [st.front[cLo] ?? cLo, st.last[cHi] ?? cHi, st.front[sLo] ?? sLo, st.last[sHi] ?? sHi];
  };
  const [win, setWin] = useState<[number, number, number, number]>([-2, 2, -1, 4]);
  const syncWin = () => {
    const nw = winOf();
    setWin((w) => (w.every((v, k) => v === nw[k]) ? w : nw));
  };
  useMotionValueEvent(cur, "change", syncWin);
  useMotionValueEvent(posC, "change", syncWin);
  const [lifted, setLifted] = useState(false);
  useMotionValueEvent(p, "change", (v) => setLifted(v > 0.005));


  return (
    <motion.section className="absolute inset-y-0 w-full overflow-hidden" style={{ x: left }} aria-label={section.name}>
      <Cover section={section} index={index} count={count} edition={edition} photoX={photoX} editions={editions} onEdition={onEdition} />
      <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: dim }} />
      <div className="absolute left-0 top-0" style={{ zIndex: lifted ? 10 : 1 }}>
        {section.cards.map((c, i) => {
          const heavy = (i >= win[0] && i <= win[1]) || (i >= win[2] && i <= win[3]) || i === open || keep.includes(i);
          const next = section.cards[i + 1];
          const sl = tray.slotOf(i);
          const front = tray.stacks.front[sl] ?? i;
          const last = tray.stacks.last[sl] ?? i;
          // The section's last storyline carries its end: the black, and the next section.
          const tail = last === section.cards.length - 1 ? end : null;
          return (
            <RowCard key={c.id} tray={tray} i={i} w={dims.w} h={dims.h} W={W} H={H} C={Cpage} B={B} layer={heavy}>
              {i !== front ? (
                <Peek card={c} light={!heavy} />
              ) : last > front ? (
                <StackFlow
                  cards={section.cards}
                  front={front}
                  last={last}
                  tray={tray}
                  edition={edition}
                  sec={index}
                  live={open === i}
                  h={dims.h}
                  light={!heavy}
                  onPick={onPick}
                  onAt={onAt}
                  onHome={onHome}
                  end={tail}
                  onNextSection={onNextSection}
                />
              ) : (
                <Page
                  card={c}
                  edition={edition}
                  live={open === i}
                  id={`${index}-${i}`}
                  h={dims.h}
                  light={!heavy}
                  next={next ? titleOf(next) : null}
                  onPick={onPick}
                  end={tail}
                  onNextSection={onNextSection}
                />
              )}
            </RowCard>
          );
        })}
      </div>
    </motion.section>
  );
}

/**
 * One page in the row. Its place comes from its own openness (the thread:
 * the card in focus leads, the others follow), then its override on top
 * (where it appears to be, if not its place).
 *
 * At openness v a card is at scale k = S + (1 - S)v. The focus card (cur)
 * sits where the tray put it, plus the finger's drift, and grows from the
 * grabbed point (fx); each other card keeps its place beside it at its own
 * openness, so a card still low on the thread is smaller and further down.
 *
 * Places are counted in stacks (a storyline's cards share one): on the tray
 * the cards behind the first of their stack peek above it, a little narrower;
 * open, they wait behind it, as the first card carries the whole storyline.
 */
const RowCard = memo(function RowCard({
  tray,
  i,
  w,
  h,
  W,
  H,
  C,
  B,
  layer,
  children,
}: {
  tray: Tray;
  i: number;
  w: number;
  h: number;
  W: MotionValue<number>;
  H: MotionValue<number>;
  C: MotionValue<number>;
  B: MotionValue<number>;
  /** Near the view: its own compositor layer. */
  layer: boolean;
  children: React.ReactNode;
}) {
  const o = tray.override(i);
  const v = tray.pi(i);
  const { posC, cur, ox, fx, rev } = tray;
  /** Depth in its stack (0 on top), counted only as far as it shows on the tray. */
  const pile = () => {
    rev.get();
    return Math.min(2, tray.depth(i));
  };
  const x = useTransform(() => {
    const t = v.get();
    const kk = S + (1 - S) * t;
    const ww = W.get();
    const a = tray.slotAt(cur.get());
    const left0 = PAD + (a - posC.get()) * (ww + G) * S;
    const L = (left0 + fx.get() * ww * S + ox.get() - fx.get() * ww * kk) * (1 - t);
    // Behind the top of its stack, on the tray: narrower, still centred.
    const inset = (ww * kk * PILE_K * pile() * (1 - t)) / 2;
    return L + (tray.slotOf(i) - a) * (ww + G) * kk + inset + o.x.get();
  });
  const y = useTransform(() => {
    const t = v.get();
    const kk = S + (1 - S) * t;
    // Anchored to the bottom on the tray; open, a page fills the frame. Behind the top of its stack, it peeks above.
    return H.get() - B.get() * (1 - t) - C.get() * kk - PILE_Y * pile() * (1 - t) + o.y.get();
  });
  const scale = useTransform(() => (S + (1 - S) * v.get()) * o.s.get() * (1 - PILE_K * pile() * (1 - v.get())));
  // The card in focus on top, then outward; in a stack, its top first; an override can lift a card above.
  const zIndex = useTransform(() => {
    rev.get();
    const far = Math.min(22, Math.round(Math.abs(tray.slotOf(i) - tray.slotAt(cur.get()))));
    return 100 - far * 4 - Math.min(3, tray.depth(i)) + o.z.get();
  });
  // Deeper than the pile shows, a card waits out of sight on the tray.
  const opacity = useTransform(() => {
    rev.get();
    return o.o.get() * (tray.depth(i) > 2 ? v.get() : 1);
  });
  // The page is clipped to its rounded frame by a clip path, always: Safari
  // does not clip a composited child (the page's scroller, the photo) to a
  // parent's border radius with overflow alone, and the square page showed.
  // Open, it fills the vvt frame: its top corners go square (the phone's
  // round them), its bottom ones are the frame's.
  const top = useTransform(() => RU * Math.min(1, (1 - v.get()) * 3));
  // The bottom corners are drawn from the frame's (harmonics, on each axis, as vvvCorner does): a card low in
  // the tray, 16 px over the frame's bottom and near one of its sides, rounds that corner as the frame's curve
  // drawn inward, not as a small copy of its own. Away from the frame's corners it fades back to its own radius
  // (fully by twice the frame's radius), so nothing jumps as the cards slide by; open, the gaps are 0 and the
  // corner is the frame's. Marcos, 29 Nov: harmonics on every listed app.
  const frame = useRef<HTMLDivElement>(null);
  const fw = useMotionValue(0);
  const fh = useMotionValue(0);
  useLayoutEffect(() => {
    // The section the cards ride in fills the frame.
    const sec = frame.current?.parentElement?.parentElement;
    if (!sec) return;
    const measure = () => {
      fw.set(sec.clientWidth);
      fh.set(sec.clientHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sec);
    return () => ro.disconnect();
  }, [fw, fh]);
  const bottomCorner = (right: boolean): [number, number] => {
    const k = scale.get();
    const W0 = fw.get();
    const H0 = fh.get();
    if (!W0 || !H0 || k <= 0) return [RU, RU];
    const own = RU * k; // its own corner, as drawn
    const gx = Math.max(0, right ? W0 - (x.get() + w * k) : x.get());
    const gy = Math.max(0, H0 - (y.get() + h * k));
    const fade = (g: number) => Math.min(1, Math.max(0, (2 * FRAME_R - g) / (0.5 * FRAME_R)));
    const f = Math.min(fade(gx), fade(gy));
    const rx = own + (harmonics(FRAME_R, gx, own) - own) * f;
    const ry = own + (harmonics(FRAME_R, gy, own) - own) * f;
    return [rx / k, ry / k];
  };
  const radius = useTransform(() => {
    const t = top.get();
    const [lx, ly] = bottomCorner(false);
    const [rx, ry] = bottomCorner(true);
    return `${t}px ${t}px ${rx}px ${lx}px / ${t}px ${t}px ${ry}px ${ly}px`;
  });
  const clipPath = useTransform(() => `inset(0px 0px ${Math.max(0, o.clip.get())}px 0px round ${radius.get()})`);
  // The frame's shadow, except while the page grows out of a row (its window is smaller).
  const boxShadow = useTransform(o.clip, (b) => (b > 0.5 ? "none" : "0 10px 40px rgba(0,0,0,.35)"));
  return (
    <motion.div
      ref={frame}
      className="absolute left-0 top-0"
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        x,
        y,
        scale,
        opacity,
        zIndex,
        originX: 0,
        originY: 0,
        boxShadow,
        willChange: layer ? "transform" : "auto",
      }}
    >
      {/* The page inside, clipped to the frame (the card keeps its shadow). */}
      <motion.div className="absolute inset-0 bg-ground" style={{ clipPath, WebkitClipPath: clipPath }}>
        {children}
      </motion.div>
    </motion.div>
  );
});
