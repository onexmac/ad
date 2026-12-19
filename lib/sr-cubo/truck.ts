// The truck, as the player sees it after Flip: its bed of places, empty sockets showing where a cubo can still go, the
// cubos loaded in it and the crates it came with; on its right a gauge of how full it is, ten segments, lit from the
// foot up, the empty ones dotted (Marcos, 18 Dec, showing a pixel bar: "the cargo should have on the right side a bar
// like this. When it's at max it shines like a button"). The model is ./cargo.ts; this draws, and with the truck in
// front it hands the cubos in it to the finger: dragged, one goes to the free places it lands on; tapped, it turns
// where it lies (Marcos, 19 Dec: "Allow the user to move cubos on truck around"). Crates stay where they dropped.
import { TRUCK, type Spot, type Stencil } from "./cargo";
import { el } from "./pix";
import { LOOK, SHADES, type Square } from "./skins";

type Kind = Square | "cubo" | "crate";
type Piece = { el: HTMLElement; spot: Spot; kind: Kind };
/** Can a cubo of kind go from one place to another (commit: and is it so now)? The game's say (./tower.ts). */
export type Mover = (from: Spot, to: Spot, kind: Square | "cubo", commit: boolean) => boolean;

export function mountTruck(panel: HTMLElement, orderBox: HTMLElement) {
  const bed = el("div", "sc-bed"), gauge = el("div", "sc-gauge"), aim = el("i", "sc-aim");
  const segs = Array.from({ length: 10 }, () => el("i", "sc-seg"));
  gauge.append(...segs.slice().reverse());
  panel.append(bed, gauge);
  // the order slip: the packages the truck wants, one of each colour, in their tray under the truck (menu.ts), each
  // gone as its colour comes in
  const order = orderBox;
  // the slip's belt: each package on a place, 0 to 2 down the belt, a fourth (3) out of sight between the foot and the
  // top; a colour in, the belt rolls that package down to the fourth place, every other package as far, round the loop
  const slots = new Map<HTMLElement, number>();
  let slipQ: number[] = [], slipBusy = 0, belt = 0;
  const STEP_MS = 220;
  function rollAway(gone: HTMLElement) {
    // (one roll at a time: a second colour in while the belt runs waits for it)
    const wait = Math.max(0, slipBusy - performance.now());
    slipBusy = performance.now() + wait + 4 * STEP_MS;
    slipQ.push(window.setTimeout(() => {
      const k = 3 - (slots.get(gone) ?? 3);
      if (k <= 0) return;
      const U = (size / 16) * 20, ms = k * STEP_MS;
      for (const [c, p] of slots) {
        const frames: Keyframe[] = [];
        for (let i = 0; i <= k; i++) {
          const q = (p + i) % 4, offset = i / k;
          // (the fourth place is both just past the foot and just over the top: out at one, in at the other)
          if (q === 3) {
            frames.push({ transform: `translateY(${3 * U}px)`, offset });
            if (i < k) frames.push({ transform: `translateY(${-U}px)`, offset });
          } else frames.push({ transform: `translateY(${q * U}px)`, offset });
        }
        const to = (p + k) % 4;
        slots.set(c, to);
        c.animate(frames, { duration: ms, easing: `steps(${k * 6}, end)` });
        c.style.setProperty("--slot", String(to));
      }
      // (the gone one stays out of sight in the fourth place, and leaves the loop)
      gone.animate([{ visibility: "visible" }, { visibility: "visible" }], { duration: ms });
      slots.delete(gone);
      gone.style.visibility = "hidden";
      belt += k * U;
      order.animate([{ backgroundPositionY: `${belt - k * U}px` }, { backgroundPositionY: `${belt}px` }], { duration: ms, easing: `steps(${k * 6}, end)` });
      order.style.setProperty("--roll", `${belt}px`);
    }, wait));
  }
  let stens: { el: HTMLElement; spot: Spot }[] = [];
  const socks = Array.from({ length: TRUCK.rows * TRUCK.cols }, () => { const k = el("i", "sc-sock"); bed.append(k); return k; });
  let pieces: Piece[] = [];
  let size = 48, sizeY = 54, gap = 6, pad = 6;
  let mover: Mover = () => false;
  const place = (p: { el: HTMLElement; spot: Spot }) => {
    const { r, c, w, h } = p.spot;
    p.el.style.left = `${pad + c * (size + gap)}px`; p.el.style.top = `${pad + r * (sizeY + gap)}px`;
    p.el.style.width = `${w * size + (w - 1) * gap}px`; p.el.style.height = `${h * sizeY + (h - 1) * gap}px`;
  };
  // ---- the finger on a cubo in the bed: past a few pixels it's a drag, the cubo under the finger and a frame where it
  // would land if it can; let go, it lands there or goes home; a tap turns it where it lies, if it can
  const at = (s: Spot) => ({ x: pad + s.c * (size + gap), y: pad + s.r * (sizeY + gap), w: s.w * size + (s.w - 1) * gap, h: s.h * sizeY + (s.h - 1) * gap });
  const same = (a: Spot, b: Spot) => a.r === b.r && a.c === b.c && a.w === b.w && a.h === b.h;
  let hold: { p: Piece; id: number; x0: number; y0: number; k: number; drag: boolean; to: Spot | null } | null = null;
  // (it lands from where it shows: its new place, then a step-by-step slide from the finger's spot to it)
  function settle(p: Piece, from: { x: number; y: number }) {
    place(p);
    const now = at(p.spot);
    p.el.classList.remove("sc-settle", "sc-lift");
    p.el.style.transform = `translate(${from.x - now.x}px, ${from.y - now.y}px)`;
    void p.el.offsetWidth;
    p.el.classList.add("sc-settle"); p.el.style.transform = "";
    window.setTimeout(() => p.el.classList.remove("sc-settle"), 220);
  }
  bed.addEventListener("pointerdown", (e) => {
    if (hold) return;
    const t = (e.target as HTMLElement).closest(".sc-load") as HTMLElement | null;
    const p = t && pieces.find((q) => q.el === t);
    if (!p || p.kind === "crate" || t!.classList.contains("sc-away")) return;
    const k = bed.getBoundingClientRect().width / (bed.offsetWidth || 1);
    hold = { p, id: e.pointerId, x0: e.clientX, y0: e.clientY, k, drag: false, to: null };
    bed.setPointerCapture(e.pointerId);
  });
  bed.addEventListener("pointermove", (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    const { p, k } = hold, dx = (e.clientX - hold.x0) / k, dy = (e.clientY - hold.y0) / k;
    if (!hold.drag && Math.hypot(dx, dy) * k < 6) return;
    hold.drag = true;
    p.el.classList.add("sc-lift");
    p.el.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    const o = at(p.spot), s = p.spot;
    const c = Math.max(0, Math.min(TRUCK.cols - s.w, Math.round((o.x + dx - pad) / (size + gap))));
    const r = Math.max(0, Math.min(TRUCK.rows - s.h, Math.round((o.y + dy - pad) / (sizeY + gap))));
    const to = { r, c, w: s.w, h: s.h };
    hold.to = !same(to, s) && mover(s, to, p.kind as Square | "cubo", false) ? to : null;
    if (hold.to) {
      const a = at(hold.to);
      Object.assign(aim.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${a.w}px`, height: `${a.h}px` });
      if (!aim.isConnected) bed.append(aim);
    } else aim.remove();
  });
  const up = (e: PointerEvent, cancel = false) => {
    if (!hold || e.pointerId !== hold.id) return;
    const { p, drag, to } = hold;
    hold = null; aim.remove();
    const o = at(p.spot), from = p.spot;
    if (drag) {
      const m = new DOMMatrixReadOnly(getComputedStyle(p.el).transform), shown = { x: o.x + m.m41, y: o.y + m.m42 };
      if (!cancel && to && mover(from, to, p.kind as Square | "cubo", true)) p.spot = to;
      settle(p, shown);
      return;
    }
    if (cancel || from.w === from.h) return;
    // turned about its corner, or pushed back in from the bed's edge, or about its other corners
    const w = from.h, h = from.w, tries = [[0, 0], [0, from.w - w], [from.h - h, 0], [from.h - h, from.w - w]];
    for (const [dr, dc] of tries) {
      const s = { r: Math.max(0, Math.min(TRUCK.rows - h, from.r + dr)), c: Math.max(0, Math.min(TRUCK.cols - w, from.c + dc)), w, h };
      if (mover(from, s, p.kind as Square | "cubo", true)) {
        p.spot = s;
        p.el.innerHTML = LOOK.block(p.kind as Square, w, h, "happy");
        settle(p, { x: o.x, y: o.y });
        p.el.classList.remove("sc-pop-in"); void p.el.offsetWidth; p.el.classList.add("sc-pop-in");
        window.setTimeout(() => p.el.classList.remove("sc-pop-in"), 520);
        return;
      }
    }
    p.el.classList.remove("sc-nope"); void p.el.offsetWidth; p.el.classList.add("sc-nope");
    mover(from, from, p.kind as Square | "cubo", false);
  };
  bed.addEventListener("pointerup", (e) => up(e));
  bed.addEventListener("pointercancel", (e) => up(e, true));

  return {
    /** What the game says to a cubo moved in the bed. */
    movable(f: Mover) { mover = f; },
    /** The truck's size on the tower's pixel. */
    layout(nsize: number, nsizeY: number, ngap: number, npad: number) {
      size = nsize; sizeY = nsizeY; gap = ngap; pad = npad;
      bed.style.width = `${2 * pad + TRUCK.cols * size + (TRUCK.cols - 1) * gap}px`;
      bed.style.height = `${2 * pad + TRUCK.rows * sizeY + (TRUCK.rows - 1) * gap}px`;
      bed.style.setProperty("--cell", `${size}px`); bed.style.setProperty("--cell-h", `${sizeY}px`);
      bed.style.setProperty("--step", `${size + gap}px`); bed.style.setProperty("--step-y", `${sizeY + gap}px`);
      bed.style.setProperty("--pad", `${pad}px`);
      gauge.style.height = bed.style.height;
      socks.forEach((k, i) => {
        const r = Math.floor(i / TRUCK.cols), c = i % TRUCK.cols;
        k.style.left = `${pad + c * (size + gap)}px`; k.style.top = `${pad + r * (sizeY + gap)}px`;
        k.style.width = `${size}px`; k.style.height = `${sizeY}px`;
      });
      for (const p of pieces) place(p);
      for (const p of stens) place(p);
    },
    /** The order slip: these colours wanted, each shown as its package on the slip's belt; one whose colour is in (got)
     * rolls away down the belt, the others riding along and coming round from the top. */
    order(kinds: Square[], got: Set<string>) {
      const fresh = order.childElementCount !== kinds.length || [...order.children].some((c, i) => (c as HTMLElement).dataset.kind !== kinds[i]);
      if (fresh) {
        slipQ.forEach(clearTimeout); slipQ = []; slipBusy = 0;
        order.replaceChildren(...kinds.map((k, i) => {
          const c = el("i", "sc-chip"); c.dataset.kind = k; c.innerHTML = LOOK.square(k);
          slots.set(c, i); c.style.setProperty("--slot", String(i));
          return c;
        }));
      }
      [...order.children].forEach((c) => {
        const on = got.has((c as HTMLElement).dataset.kind!), was = c.classList.contains("sc-got");
        c.classList.toggle("sc-got", on);
        if (on && !was) { if (fresh) (c as HTMLElement).hidden = true; else rollAway(c as HTMLElement); }
      });
    },
    /** The stencils drawn in the bed (none to clear them); done ones filled by their cubo. */
    stencils(list: Stencil[]) {
      for (const s of stens) s.el.remove();
      stens = list.map((s) => {
        const e = el("div", "sc-sten");
        e.style.setProperty("--sten", SHADES[s.kind as Square].M);
        const p = { el: e, spot: s };
        place(p); bed.insertBefore(e, bed.querySelector(".sc-load"));
        return p;
      });
    },
    /** A stencil filled: it goes under its cubo. */
    stencilDone(i: number) { stens[i]?.el.classList.add("sc-done"); },
    /** A stencil's cubo moved out of it: it shows again. */
    stencilOpen(i: number) { stens[i]?.el.classList.remove("sc-done"); },
    /** A cubo loaded (or a crate dropped) at spot: it pops in where it lies. */
    add(spot: Spot, kind: Square | "cubo" | "crate") {
      const e = el("div", "sc-load");
      e.innerHTML = kind === "crate" ? LOOK.crate() : LOOK.block(kind, spot.w, spot.h, "happy");
      const p = { el: e, spot, kind };
      pieces.push(p); place(p); bed.append(e);
      e.classList.add(kind === "crate" ? "sc-drop" : "sc-pop-in");
      window.setTimeout(() => e.classList.remove("sc-drop", "sc-pop-in"), 520);
    },
    /** The truck drives off to the right, and an empty one is there. */
    leave(done?: () => void) {
      if (hold) { hold.p.el.classList.remove("sc-lift"); hold.p.el.style.transform = ""; hold = null; aim.remove(); }
      const going = pieces;
      pieces = [];
      for (const p of going) p.el.classList.add("sc-away");
      window.setTimeout(() => { for (const p of going) p.el.remove(); done?.(); }, 420);
    },
    /** How full, from 0 to 1: lit segments from the foot up; full, it shines. */
    gauge(f: number) {
      const n = Math.round(f * 10);
      segs.forEach((s, i) => s.classList.toggle("sc-on", i < n));
      gauge.classList.toggle("sc-full", f >= 1);
    },
  };
}
