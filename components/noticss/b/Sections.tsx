"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import type { SectionDef } from "./model";
import { photoAt } from "@/lib/noticss/photo";
import { DevicesBox } from "./Devices";

/*
 * The sections overview: a press and hold on any section's title opens every
 * section as a card on a dark sheet, jiggling like a home screen in edit
 * mode. A card is dragged to a new place; a tap goes to that section.
 * Titulares opens the paper and stays first. Facebook Paper kept a similar
 * view for its sections.
 *
 * It closes like every overlay: a pull down, a slide to the right, Listo at
 * the bottom, or Escape. The order is the reader's (lib/noticss/order.ts).
 * At its foot, the box that links another device (b/Devices.tsx, 1.3.0).
 */

const GAP = 10;
const COLS = 2;
/** Past this, a pull down or a slide to the right closes the sheet (px). */
const CLOSE_PX = 100;

type Tile = { id: string; name: string; sub: string; image: string | null; pinned: boolean };

function tileOf(s: SectionDef, pinned: boolean): Tile {
  const stories = s.cards.filter((c) => c.type === "subject");
  const own = stories.filter((c) => c.type === "subject" && !c.suggested).length;
  const firstImage = stories.find((c) => c.type === "subject" && c.subject.image);
  const image = s.lead?.image?.src ?? (firstImage && firstImage.type === "subject" ? firstImage.subject.image!.src : null);
  const sub =
    s.kind === "siguiendo"
      ? stories.length
        ? `${stories.length} temas`
        : "vacío"
      : own
        ? `${own} ${own === 1 ? "tema" : "temas"}`
        : `${stories.length} ${stories.length === 1 ? "sugerida" : "sugeridas"}`;
  return { id: s.id, name: s.name, sub, image, pinned };
}

export function SectionsOverview({
  sections,
  current,
  defaultOrder,
  devices = false,
  onDone,
}: {
  /** In the reader's order; the first one (Titulares) is pinned. */
  sections: SectionDef[];
  current: string;
  /** The ids, Titulares excluded, in the paper's own order. */
  defaultOrder: string[];
  /** Show the box that links another device (on the web, not in the artifact). */
  devices?: boolean;
  /** order: the ids, Titulares excluded (null: the paper's own order); go: a section to go to. */
  onDone: (order: string[] | null, go?: string) => void;
}) {
  const tiles = new Map(sections.map((s, i) => [s.id, tileOf(s, i === 0)]));
  const pinned = sections[0]?.id;
  const [order, setOrder] = useState(() => sections.slice(1).map((s) => s.id));
  const ids = pinned ? [pinned, ...order] : order;
  const custom = order.join() !== defaultOrder.join();

  // The grid fills what is between the header and the bar; tiles size to fit, so nothing scrolls.
  const grid = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const rows = Math.ceil(ids.length / COLS);
  const colW = (box.w - GAP * (COLS - 1)) / COLS;
  const tileH = Math.max(58, Math.min(112, (box.h - GAP * (rows - 1)) / rows));
  const slot = (i: number) => ({ x: (i % COLS) * (colW + GAP), y: Math.floor(i / COLS) * (tileH + GAP) });

  const done = (go?: string) => {
    onDone(custom ? order : null, go);
  };

  /** A dragged card's centre (grid px): the slot under it takes the card. */
  const onMove = (id: string, cx: number, cy: number) => {
    const col = cx > box.w / 2 ? 1 : 0;
    const row = Math.max(0, Math.min(rows - 1, Math.floor((cy + GAP / 2) / (tileH + GAP))));
    const to = Math.max(1, Math.min(ids.length - 1, row * COLS + col)) - 1;
    const from = order.indexOf(id);
    if (from < 0 || from === to) return;
    const next = [...order];
    next.splice(from, 1);
    next.splice(to, 0, id);
    setOrder(next);
    haptic.select();
  };

  // Escape closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") done();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The sheet follows a pull down or a slide to the right, and closes past the mark.
  const sx = useMotionValue(0);
  const sy = useMotionValue(0);
  const pull = useRef<{ x0: number; y0: number; axis: "x" | "y" | null; id: number } | null>(null);
  const onSheetDown = (e: React.PointerEvent) => {
    pull.current = { x0: e.clientX, y0: e.clientY, axis: null, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onSheetMove = (e: React.PointerEvent) => {
    const p = pull.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x0;
    const dy = e.clientY - p.y0;
    if (!p.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      p.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      haptic.drag();
    }
    if (p.axis === "y") sy.set(dy > 0 ? dy * 0.7 : dy * 0.15);
    else sx.set(dx > 0 ? dx * 0.8 : dx * 0.15);
  };
  const onSheetUp = (e: React.PointerEvent) => {
    const p = pull.current;
    if (!p || p.id !== e.pointerId) return;
    pull.current = null;
    if (sy.get() > CLOSE_PX || sx.get() > CLOSE_PX) return done();
    animate(sx, 0, springs.snappy);
    animate(sy, 0, springs.snappy);
  };

  return (
    <motion.div
      data-own-gesture
      className="nx-night absolute inset-0 z-[60] flex select-none flex-col bg-night text-night-ink [-webkit-touch-callout:none]"
      style={{ x: sx, y: sy, touchAction: "none" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.2 }}
      onPointerDown={onSheetDown}
      onPointerMove={onSheetMove}
      onPointerUp={onSheetUp}
      onPointerCancel={onSheetUp}
    >
      <header className="px-4 pb-3 pt-[calc(var(--sat)+22px)]">
        <p className="mono text-night-soft">Secciones</p>
        <p className="mt-1 text-[22px] italic leading-[1.15]">Arrastra para reacomodar, toca para ir.</p>
      </header>

      <div ref={grid} className="relative mx-4 min-h-0 flex-1">
        {box.w > 0
          ? ids.map((id, i) => {
              const t = tiles.get(id);
              if (!t) return null;
              return (
                <SectionTile
                  key={id}
                  tile={t}
                  index={i}
                  at={slot(i)}
                  w={colW}
                  h={tileH}
                  current={id === current}
                  grid={grid}
                  onMove={onMove}
                  onTap={() => done(id)}
                />
              );
            })
          : null}
      </div>

      {devices ? <DevicesBox /> : null}

      {/* The bar: a hairline marks where the sheet ends. */}
      <div className="mt-3 flex items-center gap-3 border-t border-night-line px-4 pb-[calc(var(--sab)+14px)] pt-3">
        {custom ? (
          <button
            type="button"
            className="rounded-full px-4 py-3 text-[15px] italic text-night-soft active:bg-night-raised"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setOrder(defaultOrder);
              haptic.select();
            }}
          >
            Orden original
          </button>
        ) : null}
        <button
          type="button"
          className="ml-auto rounded-full bg-night-ink px-6 py-3 text-[16px] text-night active:opacity-80"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => done()}
        >
          Listo
        </button>
      </div>
    </motion.div>
  );
}

function SectionTile({
  tile,
  index,
  at,
  w,
  h,
  current,
  grid,
  onMove,
  onTap,
}: {
  tile: Tile;
  index: number;
  at: { x: number; y: number };
  w: number;
  h: number;
  current: boolean;
  grid: React.RefObject<HTMLDivElement | null>;
  onMove: (id: string, cx: number, cy: number) => void;
  onTap: () => void;
}) {
  const x = useMotionValue(at.x);
  const y = useMotionValue(at.y);
  const [dragging, setDragging] = useState(false);
  const d = useRef<{ id: number; px: number; py: number; gx: number; gy: number; moved: boolean } | null>(null);

  // Off the finger, a card springs to its slot whenever the order moves it.
  useEffect(() => {
    if (dragging) return;
    const a = animate(x, at.x, springs.snappy);
    const b = animate(y, at.y, springs.snappy);
    return () => {
      a.stop();
      b.stop();
    };
  }, [at.x, at.y, dragging, x, y]);

  const local = (e: React.PointerEvent) => {
    const r = grid.current!.getBoundingClientRect();
    return { lx: e.clientX - r.left, ly: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent) => {
    e.stopPropagation();
    const { lx, ly } = local(e);
    d.current = { id: e.pointerId, px: e.clientX, py: e.clientY, gx: lx - x.get(), gy: ly - y.get(), moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const moveTo = (e: React.PointerEvent) => {
    const g = d.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.px, e.clientY - g.py) < 6 || tile.pinned) return;
      g.moved = true;
      setDragging(true);
      haptic.drag();
    }
    const { lx, ly } = local(e);
    x.set(lx - g.gx);
    y.set(ly - g.gy);
    onMove(tile.id, x.get() + w / 2, y.get() + h / 2);
  };
  const up = (e: React.PointerEvent) => {
    const g = d.current;
    if (!g || g.id !== e.pointerId) return;
    d.current = null;
    if (g.moved) setDragging(false);
    else onTap();
  };

  return (
    <motion.div
      className="absolute left-0 top-0"
      style={{ x, y, width: w, height: h, zIndex: dragging ? 5 : 1, touchAction: "none" }}
      onPointerDown={down}
      onPointerMove={moveTo}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <motion.div
        className="h-full w-full"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: dragging ? 1.07 : 1 }}
        transition={{ ...springs.snappy, delay: dragging ? 0 : Math.min(index * 0.025, 0.25) }}
      >
        <div
          className={`relative h-full w-full overflow-hidden rounded-[18px] bg-night-raised ${tile.pinned || dragging ? "" : "nx-jiggle"} ${dragging ? "shadow-[0_14px_30px_rgba(0,0,0,.55)]" : ""}`}
          style={tile.pinned || dragging ? undefined : { animationDelay: `${-((index * 97) % 260)}ms`, animationDuration: `${230 + ((index * 37) % 50)}ms` }}
        >
          {tile.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoAt(tile.image, "card")} alt="" draggable={false} decoding="async" referrerPolicy="no-referrer" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70" />
          ) : null}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-night via-night/55 to-night/10" />
          <div className="pointer-events-none absolute inset-x-3 bottom-[10px]">
            <p className="font-display text-[21px] leading-[1.02]">{tile.name}</p>
            <p className="mono mt-[3px] text-night-soft">
              {tile.sub}
              {tile.pinned ? " · fija" : ""}
            </p>
          </div>
          {current ? <div className="pointer-events-none absolute inset-0 rounded-[18px] shadow-[inset_0_0_0_2px_var(--night-ink)]" /> : null}
        </div>
      </motion.div>
    </motion.div>
  );
}

