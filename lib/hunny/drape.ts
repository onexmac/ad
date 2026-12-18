// The ribbon in the margin, as cloth (Marcos, 18 Dec: "You carbon copy my wiggle for the bookmark. No, do it with love
// as physics, like a bookmark coming from the side and falling down"). The ribbon at the top of a page (ribbon.ts) is
// its own thing, uncurled over the page's edge and swung as he set it; this one is not a copy of it turned sideways.
// It is the same cloth (the same width, colour and V cut in its foot), and it is simulated: a strip of short lengths,
// each point carried on by its own speed, slowed by the air, and kept its length from its neighbours (Verlet, as
// cloth in games is done). It lies in a curve, not plumb (below), and each point is drawn back to its place in it, the
// way a ribbon that has lived pressed in a book keeps its bend: that, not its weight, is what brings it down.
//
// It comes from the side: the strip lies flat across the air off the right edge of the page, its foot leading, and
// is slid in by a hand along the line it will mark (a finger sliding the words does the same). As the slide eases off
// the hand lets it go, and it falls into its curve: the curve it is drawn to is turned in from flat as a weight falls,
// slow and then quicker, so the cloth by the edge turns down first and the foot comes last, and it is never asked to
// be anywhere its own length will not reach (asked all at once, a quick pull tied it in a loop). The air takes the swing out of it, so it settles
// in about a second and does not sway. The top of it, a short band over the page's edge, is what a hand moves: under
// a finger it is where the finger puts it, and the rest follows as cloth does. Taken up, the band is drawn back out
// over the edge and the cloth is dragged after it.

const S = 3; // px, a length of the strip
const W = 9; // px, its width: ribbon.ts's
const V = 4.5; // px, how deep the V is cut into its foot: hunny.css's .rb.foot
// The band over the edge, held: px from the page's right edge, and down from the mark's top.
const PIN = [9, 6, 3, 0, -3];
const PIN_Y = [2, 2, 2, 2, 2];
const FREE = 25; // lengths past the band: seventy-five px of cloth
const N = PIN.length + FREE;
const D = 95; // px off to the right it comes from, all of it out of sight
// How it lies at rest (Marcos, 18 Dec, drawn on the page: "Not stiff, no 90 angle, curved smooth"): it leaves the
// edge flat and turns down in one sweep that is tight at first and opens out, never a corner, to fall away at 80
// degrees, its foot ending some 26 px in from the edge and 66 px down. Ribbon has a body: it keeps the curve it was
// pressed into in the book, and comes back to it when moved.
const SWEEP = 80; // degrees, the most it turns from flat
const OPEN = 11; // px along it: how soon the turn is mostly made
// How hard each point goes back to its place in that curve, a second squared: hard near the band, soft at the foot,
// so the cloth by the edge turns down first and the foot trails it and comes last. And how much each is held back
// as it goes: under what would make it swing past.
const KEEP_TOP = 220;
const KEEP_FOOT = 70;
const CALM = 0.8;
// Of the way to its place, each pass, by the band and at the foot: not while it is slid in and let fall, which needs
// nothing of it, only after, and under a finger.
const HOME_TOP = 0.004;
const HOME_FOOT = 0.001;
const HOME_IN = 2; // s: how slowly it comes back after the slide, so it is never seen to tug
const SMOOTH = 0.04; // of the way, each pass: enough to keep a zigzag out, not so much it turns into a stick
// The air, as it takes cloth: of its speed kept each step, across the strip and along it. Broadside the air holds it,
// so it floats down and does not swing; edgeways it slips through, so the cloth runs on along itself and its foot
// trails. Together they make the fall a glide.
const AIR_N = 0.985;
const AIR_T = 0.998;
const HZ = 240; // steps a second
const BEND = 1.55 * S; // two lengths apart at least: it bends softly, it does not fold flat
const IN_T = 0.7; // s: the slide in, easing off
const OUT_T = 0.4; // s: drawn out, gathering speed
const LET_GO = 0.5; // of the slide in: where the hand starts to let it go (all of it by the end)

type Tween = { from: number; to: number; t: number; dur: number; out: boolean; carried: boolean; flat?: boolean; done?: () => void };

class Cloth {
  p = new Float64Array(N * 2);
  q = new Float64Array(N * 2); // where each point was a step ago: its speed
  off = 0; // the band's offset to the right, 0 to 1 of D
  tw: Tween | null = null;
  held = false; // a finger has its band
  flatNow = false; // lying flat off to the side, not moved since
  homing = 1; // how much it is being eased to its place (home): none while slid in, coming back after
  stuck = 0; // s it has been still but out of its curve: a loop it could not work out alone, eased out harder
  inHand = false; // a finger is sliding it in, flat
  bend = 1; // how far into its curve it is drawn: 0 flat, as a hand holds it; let go, it comes into it as it falls
  /** How far the point furthest from its place in the curve is, px. */
  off_rest() {
    const r = shape(this.bend);
    let most = 0;
    for (let i = PIN.length; i < N; i++)
      most = Math.max(most, Math.abs(this.p[i * 2] - r[i * 2] - this.off * D), Math.abs(this.p[i * 2 + 1] - r[i * 2 + 1]));
    return most;
  }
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
    const band = p[(k - 1) * 2] - prev0; // how far the band moved this step, across
    most = Math.abs(band);
    // what the hand still holds of it is carried with the band, whole: flat, it cannot be pushed along by one end
    const carry = band * (1 - this.free);
    if (carry)
      for (let i = k; i < N; i++) {
        p[i * 2] += carry;
        q[i * 2] += carry;
      }
    if (!this.tw?.carried) this.homing = Math.min(1, this.homing + h / HOME_IN);
    const r = shape(this.bend);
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
      const j = (i - k) / (N - 1 - k);
      const keep = KEEP_TOP + (KEEP_FOOT - KEEP_TOP) * j;
      const hold = 1 - 2 * CALM * Math.sqrt(keep) * h * this.free;
      const vx = (along * tx * at + (ux - along * tx) * an) * hold;
      const vy = (along * ty * at + (uy - along * ty) * an) * hold;
      q[x] = p[x];
      q[x + 1] = p[x + 1];
      p[x] += vx;
      p[x + 1] += vy;
      // drawn back to its place in the curve, which moves with the band
      const pull = keep * this.free * h * h;
      p[x] += pull * (r[x] + this.off * D - p[x]);
      p[x + 1] += pull * (r[x + 1] - p[x + 1]);
    }
    // to and fro along the strip, so no end of it is favoured
    for (let it = 0; it < 4; it++) {
      for (let i = k - 1; i < N - 1; i++) this.keep(i, i + 1, S, false);
      for (let i = N - 2; i >= k - 1; i--) this.keep(i, i + 1, S, false);
      for (let i = k - 2; i < N - 2; i++) this.keep(i, i + 2, BEND, true);
      if (this.free > 0) this.smooth(SMOOTH * this.free);
      if (this.free > 0 && this.homing > 0) this.home(this.free * this.homing * (1 + this.stuck * 12));
    }
    for (let i = k; i < N; i++) most = Math.max(most, Math.abs(p[i * 2] - q[i * 2]), Math.abs(p[i * 2 + 1] - q[i * 2 + 1]));
    return most;
  }
  /** Each point eased toward the middle of its neighbours, as far as it is out of the bend it has there at rest: a
   *  ribbon has a body, and will not lie in a zigzag (pulled to its curve point by point, it did). */
  private smooth(k: number) {
    const { p } = this;
    const r = shape(this.bend);
    for (let i = PIN.length; i < N - 1; i++) {
      const x = i * 2;
      const lx = (p[x - 2] + p[x + 2]) / 2 - p[x] - ((r[x - 2] + r[x + 2]) / 2 - r[x]);
      const ly = (p[x - 1] + p[x + 3]) / 2 - p[x + 1] - ((r[x - 1] + r[x + 3]) / 2 - r[x + 1]);
      p[x] += lx * k;
      p[x + 1] += ly * k;
    }
  }
  /** Each point eased a little toward its place in the curve, the cloth kept together as it goes: so a loop tied in
   *  it by a quick pull works itself out (pulled point by point and held at its lengths, a loop held, and was the
   *  bump by the edge in the app). */
  private home(k: number) {
    const { p } = this;
    const r = shape(this.bend);
    const n = N - PIN.length;
    for (let i = PIN.length; i < N; i++) {
      const x = i * 2;
      const f = k * (HOME_TOP + (HOME_FOOT - HOME_TOP) * ((i - PIN.length) / (n - 1)));
      p[x] += (r[x] + this.off * D - p[x]) * f;
      p[x + 1] += (r[x + 1] - p[x + 1]) * f;
    }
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
    this.bend = 0;
    this.off = 1;
    this.flatNow = true;
    for (let i = 0; i < N; i++) {
      this.p[i * 2] = PIN[0] - i * S + D;
      this.p[i * 2 + 1] = PIN_Y[0];
    }
    this.q.set(this.p);
  }
  rest() {
    this.bend = 1;
    this.off = 0;
    this.flatNow = false;
    this.inHand = false;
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

/** How it lies with `f` of its bend (0 flat, 1 at rest): the band, then the sweep turned `f` of the way, a length at
 *  a time. Every one of these is the cloth at its own lengths, so drawn toward any of them it is never squeezed. */
function lay(f: number) {
  const r = new Float64Array(N * 2);
  for (let i = 0; i < PIN.length; i++) {
    r[i * 2] = PIN[i];
    r[i * 2 + 1] = PIN_Y[i];
  }
  let x = PIN[PIN.length - 1];
  let y = PIN_Y[PIN.length - 1];
  let at = 0;
  const ds = 0.05;
  // each point a length in a straight line from the one before, as the cloth holds them: a curve's points spaced
  // along the curve would sit closer than that, and the cloth would buckle into a zigzag pushing them apart
  for (let i = PIN.length; i < N; i++) {
    const px = r[(i - 1) * 2];
    const py = r[(i - 1) * 2 + 1];
    while (Math.hypot(x - px, y - py) < S) {
      const th = f * SWEEP * (Math.PI / 180) * (1 - Math.exp(-(at + ds / 2) / OPEN));
      x -= Math.cos(th) * ds;
      y += Math.sin(th) * ds;
      at += ds;
    }
    const d = Math.hypot(x - px, y - py);
    r[i * 2] = px + ((x - px) * S) / d;
    r[i * 2 + 1] = py + ((y - py) * S) / d;
  }
  return r;
}
const LAYS = 32;
const LAID: Float64Array[] = [];
const LERP = new Float64Array(N * 2);
/** The lie at `f` of its bend, from a table worked out once. */
function shape(f: number) {
  if (!LAID.length) for (let j = 0; j <= LAYS; j++) LAID.push(lay(j / LAYS));
  if (f >= 1) return LAID[LAYS];
  if (f <= 0) return LAID[0];
  const j = Math.floor(f * LAYS);
  const t = f * LAYS - j;
  const a = LAID[j];
  const b = LAID[j + 1];
  for (let i = 0; i < N * 2; i++) LERP[i] = a[i] + (b[i] - a[i]) * t;
  return LERP;
}
const rest = () => shape(1);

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
        c.free = tw.carried ? Math.min(1, Math.max(0, (u - LET_GO) / (1 - LET_GO))) : tw.flat ? 0 : 1;
        // and let go, it comes into its curve as a weight falls, slow at first
        if (tw.carried) c.bend = c.free * c.free;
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
      if (c.calm > 20) {
        // still, but not where it lies: tangled. It is eased out, harder the longer it stays
        if (c.off_rest() > 1) {
          c.stuck += 0.05;
          c.calm = 0;
        } else {
          c.stuck = 0;
          cloths.delete(el);
        }
      }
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
  // lying flat off to the side, a finger slides it in flat, as a hand would, and it falls when let go; one that hangs
  // is taken by its band and the cloth follows
  if (c.flatNow) c.inHand = true;
  c.free = c.inHand ? 0 : 1;
  c.bend = c.inHand ? 0 : 1;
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
  // lying flat off to the side, or in a finger's hand, it is slid in whole and let go as the slide ends; never let
  // go faster than the slide in from all the way out does it, or the cloth by the band turns down before the rest
  // can follow and ties itself in a loop
  const carried = !out && (c.flatNow || c.inHand);
  const dur = Math.max((out ? OUT_T : IN_T) * Math.sqrt(Math.max(far, 0.05)), carried ? IN_T : 0);
  // slid back out of a finger's hand before it was let go, it goes out flat as it came
  const flat = out && c.inHand;
  if (carried) c.homing = 0;
  c.flatNow = false;
  c.inHand = false;
  c.tw = { from: c.off, to, t: 0, dur, out, carried, flat, done };
  cloths.set(el, c);
  wake();
}
/** Lying off to the side again, ready to come in. */
export function drapeAway(el: HTMLElement) {
  const c = all.get(el);
  if (!c) return;
  c.held = false;
  c.inHand = false;
  c.tw = null;
  c.flat();
  c.draw();
}
