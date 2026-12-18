// The ribbon in the margin, as cloth (Marcos, 18 Dec: "You carbon copy my wiggle for the bookmark. No, do it with love
// as physics, like a bookmark coming from the side and falling down"). The ribbon at the top of a page (ribbon.ts) is
// its own thing, uncurled over the page's edge and swung as he set it; this one is not a copy of it turned sideways.
// It is the same cloth (the same width, colour and V cut in its foot), and it is simulated: a strip of short lengths,
// each point carried on by its own speed, pulled down by its weight and slowed by the air, and kept its length from
// its neighbours (Verlet, as cloth in games is done). Nothing in it is a curve drawn ahead of time.
//
// It comes from the side: the strip lies flat across the air off the right edge of the page, its foot leading, and
// is slid in along the line it will mark. As it slides it is already falling, the foot first since it is farthest
// from where it is held; the slide eases off, the cloth runs on a little past and drops, and hangs. The air takes the
// swing out of it in about a second, so it does not sway. The top of it, a short band over the page's edge, is what a
// hand moves: under a finger it is where the finger puts it, and the rest follows as cloth does. Taken up, the band is
// drawn back out over the edge and the cloth is dragged after it. Its rest is whatever the same physics settles to,
// worked out once, so a ribbon laid at once and one that has fallen look the same.

const S = 3; // px, a length of the strip
const W = 9; // px, its width: ribbon.ts's
const V = 4.5; // px, how deep the V is cut into its foot: hunny.css's .rb.foot
// The band over the edge, held: px from the page's right edge, and down from the mark's top. It comes over the edge
// already rounding down, so the cloth leaves the hand curving, never at a corner (Marcos, 18 Dec: "Too stiff, strong
// angle").
const PIN = [9, 6, 3, 0, -3, -5.7, -8, -9.7];
const PIN_Y = [2, 2, 2, 2, 2.3, 3.4, 5.1, 7.4];
const FREE = 20; // lengths below the band: sixty px of cloth
const N = PIN.length + FREE;
const D = 82; // px off to the right it comes from, all of it out of sight
const G = 1300; // px a second, each second: its weight
// The air, as it takes cloth: of its speed kept each step, across the strip and along it. Broadside the air holds it,
// so it floats down and does not swing; edgeways it slips through, so the cloth runs on along itself and its foot
// trails. Together they make the fall a glide.
const AIR_N = 0.958;
const AIR_T = 0.997;
const HZ = 240; // steps a second
const BEND = 1.55 * S; // two lengths apart at least: it bends softly, it does not fold flat
const IN_T = 0.7; // s: the slide in, easing off
const OUT_T = 0.4; // s: drawn out, gathering speed
const LET_GO = 0.5; // of the slide in: where the hand starts to let it go (all of it by the end)

type Tween = { from: number; to: number; t: number; dur: number; out: boolean; carried: boolean; done?: () => void };

let REST: Float64Array | null = null;

class Cloth {
  p = new Float64Array(N * 2);
  q = new Float64Array(N * 2); // where each point was a step ago: its speed
  off = 0; // the band's offset to the right, 0 to 1 of D
  tw: Tween | null = null;
  held = false; // a finger has its band
  flatNow = false; // lying flat off to the side, not moved since
  calm = 0;
  constructor(
    public el: HTMLElement,
    public path: SVGPathElement | null,
  ) {}
  pin() {
    for (let i = 0; i < PIN.length; i++) {
      this.p[i * 2] = PIN[i] + this.off * D;
      // held flat by the hand that slides it in; let go, it rounds over the edge
      this.p[i * 2 + 1] = PIN_Y[0] + (PIN_Y[i] - PIN_Y[0]) * this.free;
    }
  }
  /** How much its weight and the air have it, 0 to 1: carried in flat by the hand that slides it, nothing has it;
   *  let go, everything does. */
  free = 1;
  /** One step of `h` seconds; how far the most moved point went. */
  step(h: number) {
    const { p, q } = this;
    let most = 0;
    const k = PIN.length;
    const prev0 = p[(k - 1) * 2];
    this.pin();
    most = Math.abs(p[(k - 1) * 2] - prev0);
    const an = 1 - (1 - AIR_N) * this.free;
    const at = 1 - (1 - AIR_T) * this.free;
    for (let i = k; i < N; i++) {
      const x = i * 2;
      // along the strip here
      const a = (i - 1) * 2;
      const b = Math.min(N - 1, i + 1) * 2;
      let tx = p[b] - p[a];
      let ty = p[b + 1] - p[a + 1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      const ux = p[x] - q[x];
      const uy = p[x + 1] - q[x + 1];
      const along = ux * tx + uy * ty;
      const vx = along * tx * at + (ux - along * tx) * an;
      const vy = along * ty * at + (uy - along * ty) * an;
      q[x] = p[x];
      q[x + 1] = p[x + 1];
      p[x] += vx;
      p[x + 1] += vy + G * this.free * h * h;
    }
    for (let it = 0; it < 6; it++) {
      for (let i = k - 1; i < N - 1; i++) this.keep(i, i + 1, S, false);
      for (let i = k - 2; i < N - 2; i++) this.keep(i, i + 2, BEND, true);
    }
    for (let i = k; i < N; i++) most = Math.max(most, Math.abs(p[i * 2] - q[i * 2]), Math.abs(p[i * 2 + 1] - q[i * 2 + 1]));
    return most;
  }
  private keep(a: number, b: number, len: number, atLeast: boolean) {
    const { p } = this;
    const dx = p[b * 2] - p[a * 2];
    const dy = p[b * 2 + 1] - p[a * 2 + 1];
    const d = Math.hypot(dx, dy) || 1e-6;
    if (atLeast && d >= len) return;
    const k = PIN.length;
    const f = (d - len) / d;
    const wa = a < k ? 0 : b < k ? 1 : 0.5;
    const wb = b < k ? 0 : a < k ? 1 : 0.5;
    p[a * 2] += dx * f * wa;
    p[a * 2 + 1] += dy * f * wa;
    p[b * 2] -= dx * f * wb;
    p[b * 2 + 1] -= dy * f * wb;
  }
  /** Lying flat, off to the right: where it comes from. */
  flat() {
    this.off = 1;
    this.flatNow = true;
    for (let i = 0; i < N; i++) {
      this.p[i * 2] = PIN[0] - i * S + D;
      this.p[i * 2 + 1] = PIN_Y[0];
    }
    this.q.set(this.p);
  }
  rest() {
    this.off = 0;
    this.flatNow = false;
    this.p.set(rest());
    this.q.set(this.p);
  }
  draw() {
    if (!this.path) return;
    const { p } = this;
    const L: number[] = [];
    const R: number[] = [];
    let tx = 0;
    let ty = 0;
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(N - 1, i + 1);
      tx = p[b * 2] - p[a * 2];
      ty = p[b * 2 + 1] - p[a * 2 + 1];
      const d = Math.hypot(tx, ty) || 1;
      tx /= d;
      ty /= d;
      const nx = -ty * (W / 2);
      const ny = tx * (W / 2);
      L.push(p[i * 2] + nx, p[i * 2 + 1] + ny);
      R.push(p[i * 2] - nx, p[i * 2 + 1] - ny);
    }
    const e = (N - 1) * 2;
    const vx = p[e] - tx * V;
    const vy = p[e + 1] - ty * V;
    const back: number[] = [];
    for (let i = N - 1; i >= 0; i--) back.push(R[i * 2], R[i * 2 + 1]);
    this.path.setAttribute("d", `M${side(L)}L${vx.toFixed(2)} ${vy.toFixed(2)}L${side(back)}Z`);
  }
}

/** A side of the strip, smoothed through the midpoints of its points. */
function side(a: number[]) {
  const n = a.length / 2;
  const f = (v: number) => v.toFixed(2);
  let s = `${f(a[0])} ${f(a[1])}`;
  for (let i = 1; i < n - 1; i++) {
    const mx = (a[i * 2] + a[i * 2 + 2]) / 2;
    const my = (a[i * 2 + 1] + a[i * 2 + 3]) / 2;
    s += `Q${f(a[i * 2])} ${f(a[i * 2 + 1])} ${f(mx)} ${f(my)}`;
  }
  s += `L${f(a[(n - 1) * 2])} ${f(a[(n - 1) * 2 + 1])}`;
  return s;
}

/** Where it settles, held at rest: worked out once, by letting it hang. */
function rest() {
  if (REST) return REST;
  const c = new Cloth(null as unknown as HTMLElement, null);
  for (let i = 0; i < N; i++) {
    const x = i < PIN.length ? PIN[i] : PIN[PIN.length - 1] - 2;
    const y = i < PIN.length ? PIN_Y[i] : PIN_Y[PIN.length - 1] + (i - PIN.length + 1) * S;
    c.p[i * 2] = x;
    c.p[i * 2 + 1] = y;
  }
  c.q.set(c.p);
  for (let i = 0; i < HZ * 6; i++) c.step(1 / HZ);
  REST = c.p.slice();
  return REST;
}

const ease = (u: number, out: boolean) => (out ? u * u : 1 - (1 - u) ** 3);

const cloths = new Map<HTMLElement, Cloth>();
let raf = 0;
let last = 0;
let carry = 0;
function tick(now: number) {
  raf = 0;
  const dt = Math.min(1 / 20, last ? (now - last) / 1000 : 1 / 60);
  last = now;
  carry += dt;
  const steps = Math.floor(carry * HZ);
  carry -= steps / HZ;
  for (const [el, c] of cloths) {
    if (!el.isConnected) {
      cloths.delete(el);
      continue;
    }
    let most = 0;
    for (let s = 0; s < steps; s++) {
      const tw = c.tw;
      if (tw) {
        tw.t += 1 / HZ;
        const u = tw.dur ? Math.min(1, tw.t / tw.dur) : 1;
        c.off = tw.from + (tw.to - tw.from) * ease(u, tw.out);
        // coming in from the side it is carried flat, and let go as the slide eases off
        c.free = tw.carried ? Math.min(1, Math.max(0, (u - LET_GO) / (1 - LET_GO))) : 1;
      }
      most = Math.max(most, c.step(1 / HZ));
    }
    c.draw();
    const tw = c.tw;
    if (tw && tw.t >= tw.dur) {
      // drawn out: it goes once none of it shows
      if (tw.to >= 1) {
        let gone = true;
        for (let i = 0; i < N; i++) if (c.p[i * 2] < W) gone = false;
        if (gone || tw.t > tw.dur + 1.2) {
          c.tw = null;
          cloths.delete(el);
          tw.done?.();
          continue;
        }
      } else {
        c.tw = null;
        tw.done?.();
      }
    }
    if (!c.tw && !c.held) {
      c.calm = most < 0.002 ? c.calm + 1 : 0;
      if (c.calm > 20) cloths.delete(el);
    }
  }
  if (cloths.size) raf = requestAnimationFrame(tick);
  else last = 0;
}
function wake() {
  if (!raf) raf = requestAnimationFrame(tick);
}

const SVG = "http://www.w3.org/2000/svg";
const all = new WeakMap<HTMLElement, Cloth>();

/** A ribbon's element, holding its drawing: laid at rest, or (`from`) lying off to the side, to come in. */
export function drape(el: HTMLElement, from = false) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  svg.appendChild(path);
  el.appendChild(svg);
  const c = new Cloth(el, path);
  if (from) c.flat();
  else c.rest();
  c.draw();
  all.set(el, c);
  return el;
}
/** Its band where a finger puts it, `k` of the way out (0 laid, 1 off to the side): the cloth follows. */
export function drapeHold(el: HTMLElement, k: number) {
  const c = all.get(el);
  if (!c) return;
  c.tw = null;
  c.held = true;
  c.free = 1;
  c.flatNow = false;
  c.off = k;
  cloths.set(el, c);
  wake();
}
/** Laid (0) or drawn out (1), from where it is; `done` once it is there (drawn out: once none of it shows). With
 *  `still`, at once. */
export function drapeTo(el: HTMLElement, to: 0 | 1, done?: () => void, still = false) {
  const c = all.get(el);
  if (!c) return done?.();
  c.held = false;
  if (still) {
    if (to) c.flat();
    else c.rest();
    c.draw();
    cloths.delete(el);
    return done?.();
  }
  const far = Math.abs(c.off - to);
  const out = to === 1;
  const dur = (out ? OUT_T : IN_T) * Math.sqrt(Math.max(far, 0.05));
  // lying flat off to the side, it is slid in whole, at the speed the slide starts with
  const carried = !out && c.flatNow;
  if (carried) {
    const v = (3 * far * D) / dur / HZ;
    for (let i = PIN.length; i < N; i++) c.q[i * 2] = c.p[i * 2] + v;
  }
  c.flatNow = false;
  c.tw = { from: c.off, to, t: 0, dur, out, carried, done };
  cloths.set(el, c);
  wake();
}
/** Lying off to the side again, ready to come in. */
export function drapeAway(el: HTMLElement) {
  const c = all.get(el);
  if (!c) return;
  c.held = false;
  c.tw = null;
  c.flat();
  c.draw();
}
