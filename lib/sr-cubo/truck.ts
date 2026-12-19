// The truck, as the player sees it after Flip: its bed of places, empty sockets showing where a cubo can still go, the
// cubos loaded in it and the crates it came with; on its right a gauge of how full it is, ten segments, lit from the
// foot up, the empty ones dotted (Marcos, 18 Dec, showing a pixel bar: "the cargo should have on the right side a bar
// like this. When it's at max it shines like a button"). The model is ./cargo.ts; this only draws.
import { TRUCK, type Spot, type Stencil } from "./cargo";
import { mountDriver } from "./driver";
import { el } from "./pix";
import { DRIVER, LOOK, SHADES, type Square } from "./skins";

type Piece = { el: HTMLElement; spot: Spot };

export function mountTruck(panel: HTMLElement, stand: HTMLElement) {
  // the driver's cab, outside the truck on its stand (./menu.ts), by its left on its floor
  const cab = el("div", "sc-cab"), bed = el("div", "sc-bed"), gauge = el("div", "sc-gauge");
  const segs = Array.from({ length: 10 }, () => el("i", "sc-seg"));
  gauge.append(...segs.slice().reverse());
  panel.append(bed, gauge); stand.append(cab);
  const driver = mountDriver(cab);
  // the order slip: the colours the truck wants, as little squares over the driver's head, lit as each comes in
  const order = el("div", "sc-order");
  cab.append(order);
  let stens: { el: HTMLElement; spot: Spot }[] = [];
  const socks = Array.from({ length: TRUCK.rows * TRUCK.cols }, () => { const k = el("i", "sc-sock"); bed.append(k); return k; });
  let pieces: Piece[] = [];
  let size = 48, sizeY = 54, gap = 6, pad = 6;
  const place = (p: Piece) => {
    const { r, c, w, h } = p.spot;
    p.el.style.left = `${pad + c * (size + gap)}px`; p.el.style.top = `${pad + r * (sizeY + gap)}px`;
    p.el.style.width = `${w * size + (w - 1) * gap}px`; p.el.style.height = `${h * sizeY + (h - 1) * gap}px`;
  };
  return {
    driver,
    /** The truck's size on the tower's pixel. */
    layout(nsize: number, nsizeY: number, ngap: number, npad: number) {
      size = nsize; sizeY = nsizeY; gap = ngap; pad = npad;
      bed.style.width = `${2 * pad + TRUCK.cols * size + (TRUCK.cols - 1) * gap}px`;
      bed.style.height = `${2 * pad + TRUCK.rows * sizeY + (TRUCK.rows - 1) * gap}px`;
      bed.style.setProperty("--cell", `${size}px`); bed.style.setProperty("--cell-h", `${sizeY}px`);
      bed.style.setProperty("--step", `${size + gap}px`); bed.style.setProperty("--step-y", `${sizeY + gap}px`);
      bed.style.setProperty("--pad", `${pad}px`);
      gauge.style.height = bed.style.height;
      // (his picture a pixel to the warehouse's: a place is 16 of its pixels, the gap 2)
      const k = (size + gap) / 18;
      cab.style.width = `${DRIVER.w * k}px`; cab.style.height = `${DRIVER.h * k}px`;
      cab.style.setProperty("--k", `${k}px`);
      order.style.bottom = `${(DRIVER.foot + DRIVER.cubeH + 4) * k}px`;
      socks.forEach((k, i) => {
        const r = Math.floor(i / TRUCK.cols), c = i % TRUCK.cols;
        k.style.left = `${pad + c * (size + gap)}px`; k.style.top = `${pad + r * (sizeY + gap)}px`;
        k.style.width = `${size}px`; k.style.height = `${sizeY}px`;
      });
      for (const p of pieces) place(p);
      for (const p of stens) place(p as Piece);
    },
    /** The order slip: these colours wanted, the ones in got already in. */
    order(kinds: Square[], got: Set<string>) {
      if (order.childElementCount !== kinds.length || [...order.children].some((c, i) => (c as HTMLElement).dataset.kind !== kinds[i])) {
        order.replaceChildren(...kinds.map((k) => { const c = el("i", "sc-chip"); c.dataset.kind = k; c.style.setProperty("--chip", SHADES[k].M); return c; }));
      }
      [...order.children].forEach((c) => {
        const on = got.has((c as HTMLElement).dataset.kind!), was = c.classList.contains("sc-got");
        c.classList.toggle("sc-got", on);
        if (on && !was) { c.classList.remove("sc-chip-pop"); void (c as HTMLElement).offsetWidth; c.classList.add("sc-chip-pop"); }
      });
    },
    /** The stencils drawn in the bed (none to clear them); done ones filled by their cubo. */
    stencils(list: Stencil[]) {
      for (const s of stens) s.el.remove();
      stens = list.map((s) => {
        const e = el("div", "sc-sten");
        e.style.setProperty("--sten", SHADES[s.kind as Square].M);
        const p = { el: e, spot: s };
        place(p as Piece); bed.insertBefore(e, bed.querySelector(".sc-load"));
        return p;
      });
    },
    /** A stencil filled: it goes under its cubo. */
    stencilDone(i: number) { stens[i]?.el.classList.add("sc-done"); },
    /** A cubo loaded (or a crate dropped) at spot: it pops in where it lies. */
    add(spot: Spot, kind: Square | "cubo" | "crate") {
      const e = el("div", "sc-load");
      e.innerHTML = kind === "crate" ? LOOK.crate() : LOOK.block(kind, spot.w, spot.h, "happy");
      const p = { el: e, spot };
      pieces.push(p); place(p); bed.append(e);
      e.classList.add(kind === "crate" ? "sc-drop" : "sc-pop-in");
      window.setTimeout(() => e.classList.remove("sc-drop", "sc-pop-in"), 520);
    },
    /** The truck drives off to the right, and an empty one is there. */
    leave(done?: () => void) {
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
