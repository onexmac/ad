// A spring on one number, driven by requestAnimationFrame. A finger can hold it at any point (`jump`), and every
// release hands it a velocity (`to(…, { velocity })`), so a gesture never ends in a jump. Retargeting mid-flight
// carries on from where it is.

export type SpringOpts = { stiffness?: number; damping?: number; mass?: number; velocity?: number; rest?: number };

// Calm by rule (Marcos, 3 Dec: "muy bouncy"): the damping ratio, damping / (2·√stiffness), stays at 0.8 to 0.9, so
// things arrive and stop. Two things are asked to have life: the gauge's box when it is tapped open (Marcos, 3 Dec:
// "a box springy grows"), 0.59, one overshoot and home; and the ribbon, which is cloth and has its own springs
// (ribbon.ts).
export const SPRINGS = {
  snappy: { stiffness: 440, damping: 36 },
  soft: { stiffness: 220, damping: 26 },
  lively: { stiffness: 380, damping: 33 },
  settle: { stiffness: 160, damping: 22 },
  box: { stiffness: 320, damping: 21 },
  fold: { stiffness: 260, damping: 23 },
  flip: { stiffness: 170, damping: 23 },
} as const;

export class Spring {
  x: number;
  v = 0;
  target: number;
  private k = 300;
  private c = 26;
  private m = 1;
  private rest = 0.01;
  private raf = 0;
  private last = 0;
  private done?: () => void;
  constructor(
    x: number,
    private cb: (x: number) => void,
  ) {
    this.x = x;
    this.target = x;
  }
  get moving() {
    return this.raf !== 0;
  }
  jump(x: number) {
    this.stop();
    this.x = this.target = x;
    this.v = 0;
    this.cb(x);
  }
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  to(target: number, o: SpringOpts = {}, done?: () => void) {
    this.target = target;
    this.k = o.stiffness ?? 300;
    this.c = o.damping ?? 26;
    this.m = o.mass ?? 1;
    this.rest = o.rest ?? 0.01;
    if (o.velocity !== undefined) this.v = o.velocity;
    this.done = done;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.jump(target);
      done?.();
      return this;
    }
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
    return this;
  }
  private tick = (now: number) => {
    let dt = Math.min(0.064, (now - this.last) / 1000);
    this.last = now;
    const h = 1 / 240;
    while (dt > 0) {
      const s = Math.min(h, dt);
      const a = (-this.k * (this.x - this.target) - this.c * this.v) / this.m;
      this.v += a * s;
      this.x += this.v * s;
      dt -= s;
    }
    if (Math.abs(this.x - this.target) < this.rest && Math.abs(this.v) < this.rest * 10) {
      this.x = this.target;
      this.v = 0;
      this.raf = 0;
      this.cb(this.x);
      const d = this.done;
      this.done = undefined;
      d?.();
      return;
    }
    this.cb(this.x);
    this.raf = requestAnimationFrame(this.tick);
  };
}

/** A clock on one number, 0 to 1 and back, run at an even pace over a set time: the thread a choreographed
 *  movement is hung on, each of its parts eased on its own stretch of it (reader.ts, "a book opens"). Same face as a
 *  Spring: `jump` holds it, `to` runs it there over `ms`. With motion reduced it is there at once. */
export class Clock {
  x: number;
  target: number;
  private raf = 0;
  private last = 0;
  private rate = 0;
  private done?: () => void;
  constructor(
    x: number,
    private cb: (x: number) => void,
  ) {
    this.x = x;
    this.target = x;
  }
  get moving() {
    return this.raf !== 0;
  }
  jump(x: number) {
    this.stop();
    this.x = this.target = x;
    this.cb(x);
  }
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  to(target: number, ms: number, done?: () => void) {
    this.target = target;
    this.rate = 1 / Math.max(1, ms);
    this.done = done;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.jump(target);
      done?.();
      return this;
    }
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
    return this;
  }
  private tick = (now: number) => {
    const dt = Math.min(48, now - this.last);
    this.last = now;
    const step = dt * this.rate;
    this.x = Math.abs(this.target - this.x) <= step ? this.target : this.x + Math.sign(this.target - this.x) * step;
    this.cb(this.x);
    if (this.x === this.target) {
      this.raf = 0;
      const d = this.done;
      this.done = undefined;
      d?.();
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  };
}

/** Velocity from a finger's recent samples, in px/ms. A finger that rested more than 80 ms has none. */
export class Tracker {
  private s: { t: number; x: number; y: number }[] = [];
  add(x: number, y: number) {
    const t = performance.now();
    this.s.push({ t, x, y });
    while (this.s.length > 2 && t - this.s[0].t > 100) this.s.shift();
  }
  velocity() {
    const n = this.s.length;
    if (n < 2) return { x: 0, y: 0 };
    const a = this.s[0];
    const b = this.s[n - 1];
    if (performance.now() - b.t > 80) return { x: 0, y: 0 };
    const dt = Math.max(1, b.t - a.t);
    return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
  }
  reset() {
    this.s = [];
  }
}

/** Friction past an edge: the further the pull, the less it gives. */
export const rubber = (d: number, max = 160) => max * (1 - Math.exp((-0.6 * d) / max));
