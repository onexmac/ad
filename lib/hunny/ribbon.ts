// The ribbon: a strip of cloth in one flat colour, hung from the page's top edge, in three dimensions (Marcos, 3 Dec:
// "let's make it start to appear and get dropped as a fabric bookmark, use 3d instead of the flat approach you had
// before"; and: "plain orange good, no showdown good"). No shade, no sheen, no darker back: the depth is all in how
// it moves.
//
// It is kept rolled up behind the top edge, and it unrolls down the page (Marcos, 3 Dec: "I wish it sort of uncurl
// itself into the page, not just drop"). It is one strip cut into short lengths, each hinged to the one above (nested
// elements, each turned about its own top edge; hunny.css gives the strip its perspective). Rolled, every joint is
// bent, tighter toward the foot, which is the roll's heart. Unrolling is a front that runs down the strip from the
// edge: a joint the front has passed opens flat on its own spring, so the roll comes over the edge, runs down the
// page laying the cloth behind it and getting smaller, and the foot turns over last and lands (a joint cannot open
// past flat, into the paper: it bounces off it a little). Taken back, it rolls up from the foot and goes over the edge.
//
// It drops quickly, and bounces (Marcos, 4 Dec: "the book mark drops a bit faster and it bounces a little and swings
// before settling into position"): when the cloth runs out at the foot it springs back up a few px, rolling the foot
// part way up again, and falls back with a smaller bounce; the jolt of that landing is what sets it swinging.
//
// And it swings (Marcos, 4 Dec: "should have a little sideways movement, like curl and swing"). Let go, it is pushed
// a little to one side, the landing pushes it further, and it hangs from the edge as a pendulum. Pushed hard and held
// hard (Marcos, 4 Dec: "increase the force at the same time we increase the friction so we keep most of the initial
// swing but it doesn't sway after the first few swings"): the first swing is as wide as it was, the next is under
// half of it, and by the third it is still. Cloth, not a rod:
// each length follows the one above it a moment late, so the strip bends into a soft S as it goes across and the
// foot arrives last. Only what has been laid flat bends this way; the roll rides the end of it whole.
//
// The cloth carries on over the edge it hangs from (hunny.css, .hb-rib > .rb::before): a strip that ended at the edge
// showed its cut end, tilted, every time it swung (Marcos, 4 Dec: "there's the end of the bookmark visible at the
// top that's a bug").
//
// And it feels the phone (Marcos, 4 Dec: "it gotta behave like a fabric bookmark on a 45 angle book where there's
// some small movement but not much based on the accelerometer of the phone"). A ribbon lying on a page held at a
// slant is pulled down the page, and held by the paper: roll the phone and it leans a little toward the low side,
// a quarter of the way and never far; flat on a table nothing pulls it across at all; a shake sets it swinging a
// few px. It moves only when the pull has changed enough to shift cloth on paper, so a hand's tremor leaves it be.

const UNIT = 4; // px, a length of the strip: hunny.css's .rb
const FOOT = 8; // px, the last one, with the V cut out of it: .rb.foot
const N = 11; // ten lengths and the foot
const L = (N - 1) * UNIT + FOOT;
const LEN = Array.from({ length: N }, (_, i) => (i === N - 1 ? FOOT : UNIT));
const AT = LEN.map((_, i) => i * UNIT); // where each length starts, along the strip
const CORE = 3.4; // px: the roll's radius at its heart
const PLY = 2.2; // how fast the roll thickens with what is wound on it: what makes it shrink as it pays out
const EYE = 52; // px: hunny.css's perspective on .hb-rib. Close, so the roll stands wider than the strip it lays: all that shows it is a roll, in one flat colour
const PEEK = 0.26; // of a finger's push: the roll coming over the edge, before any of it unrolls
const HELD = 0.5; // how much of the strip a finger can unroll, or roll back up, before letting go does the rest
const DROP = 900; // px a second, each second: how hard it falls once over the edge (the whole length in a fifth of a second)
const DROP_V = 140; // px a second: the push it is let go with
const BOUNCE = 0.4; // of its speed, back up, when the cloth runs out: the foot rolls back up about four px, then lands
const SWING = 150; // the pendulum it hangs as: its pull back to plumb (a swing takes half a second)
const SWING_C = 6.4; // and what the paper takes from it: each swing under half the one before, still by the third
const KICK = 50; // degrees a second: the push across when it is let go
const JOLT = 205; // degrees a second: the push across the landing gives it, the same way (about seven px at the foot)
const GIVE = 0.26; // of the way to straight down, when the phone is rolled: the paper holds the rest
const LEAN = 7; // degrees: the most it leans, however the phone is held
const STICK = 0.3; // degrees: what the pull must change by before cloth shifts on paper
const FLAT = 0.12; // of the earth's pull, lying in the page: under this the phone is flat and nothing pulls across
const G = 9.81;
/** An iPhone or an iPad (which calls itself a Mac, with a touch screen). */
const APPLE = typeof navigator !== "undefined" && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
const FOLLOW = 46; // a second: how closely a length follows the one above
const RAD = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Each joint's bend while it is rolled, in degrees: a length over the roll's radius there. */
const CURL = AT.map((s, i) => Math.min(100, (i === N - 1 ? (UNIT + FOOT) / 2 : UNIT) / Math.sqrt(CORE * CORE + ((L - s) * PLY) / Math.PI) / RAD));

/** How far below its top the strip shows, in px on the screen, with these bends and the eye level with `eye` px
 *  down it. */
function low(b: number[], eye: number) {
  let y = 0;
  let z = 0;
  let at = 0;
  let most = 0;
  for (let i = 0; i < N; i++) {
    at += b[i] * RAD;
    y += LEN[i] * Math.cos(at);
    z += LEN[i] * Math.sin(at);
    most = Math.max(most, eye + ((y - eye) * EYE) / (EYE - Math.min(z, EYE - 1)));
  }
  return most;
}
const HIDE = low(CURL, 0) + 2; // px up, behind the edge, where the whole roll is out of sight

export class Ribbon {
  /** Is it hanging (or on its way to)? */
  on = false;
  private segs: HTMLElement[] = [];
  private b = CURL.slice(); // each joint's bend, degrees: flat at 0
  private v = new Array<number>(N).fill(0);
  private u = 0; // how much of the strip is unrolled, px from the edge
  private uV = 0;
  private lift = 1; // how far behind the edge the roll still is, 1 to 0
  private liftV = 0;
  private sway = 0; // the swing across where it hangs from the edge, degrees
  private swayV = 0;
  private z = new Array<number>(N).fill(0); // each length's lean across, degrees: the one above's, a moment late
  private held = false; // a finger has it: the roll is where the finger puts it
  private landed = false; // the cloth has run out once since it was let go: the jolt is given once
  private plumb = 0; // where it hangs to, degrees across: straight down the page until the phone says otherwise
  private feeling = false; // listening to the phone
  private asked = false;
  private gx = 0; // the pull in the page, smoothed: across, and down
  private gy = G;
  private raf = 0;
  private last = 0;
  private flip = 1;

  constructor(
    private el: HTMLElement,
    private still: () => boolean,
  ) {
    let at: HTMLElement = el;
    for (let i = 0; i < N; i++) {
      const s = document.createElement("i");
      s.className = i === N - 1 ? "rb foot" : "rb";
      at.appendChild(s);
      this.segs.push(s);
      at = s;
    }
    this.paint();
    // it listens from the start: where a page need not ask leave, the phone is felt at once
    this.listen();
  }

  /** Under a finger that keeps pushing: `r` (0 to 1) of the way to where letting go changes it. Not hanging, the
   *  roll comes over the edge and starts down the page; hanging, it rolls up from the foot. */
  pull(r: number) {
    this.held = true;
    if (this.on) {
      this.lift = 0;
      this.u = L * (1 - r * HELD);
    } else {
      this.lift = 1 - clamp01(r / PEEK);
      this.u = L * HELD * clamp01((r - PEEK) / (1 - PEEK));
    }
    this.uV = this.liftV = 0;
    this.run();
  }

  /** Let it unroll to hang (true), or roll it up and take it back over the edge (false). */
  show(on: boolean, instant = false) {
    this.on = on;
    this.held = false;
    if (instant || this.still()) return this.rest();
    if (on && this.u < L) {
      // let go: a push down, and a little one across as it runs
      this.uV = Math.max(this.uV, DROP_V);
      this.landed = false;
      this.flip = -this.flip;
      this.swayV += this.flip * KICK;
    } else if (!on && this.u > 0) {
      // taken back: it sways the other way as it is wound up
      this.flip = -this.flip;
      this.swayV += this.flip * KICK * 0.45;
    }
    this.run();
  }

  /** Listen for the phone's motion. Where a page must ask leave first, nothing arrives until `feel` has asked. */
  private listen() {
    if (this.still() || typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") return;
    window.removeEventListener("devicemotion", this.onMotion);
    window.addEventListener("devicemotion", this.onMotion);
    this.feeling = true;
  }

  /** Ask leave to feel the phone's motion, where a page must (iOS; it asks the reader once). Call it from a tap: a
   *  page may ask only then. Nothing happens where there is no sensor, or the reader wants things still. */
  feel() {
    if (this.asked || this.still() || typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") return;
    this.asked = true;
    const ask = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (typeof ask !== "function") return;
    ask
      .call(DeviceMotionEvent)
      .then((r) => r === "granted" && this.listen())
      .catch(() => {});
  }

  /** Stop listening (the reader is going away). */
  quiet() {
    if (this.feeling) window.removeEventListener("devicemotion", this.onMotion);
    this.feeling = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private onMotion = (e: DeviceMotionEvent) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null || a.y == null) return;
    // the pull on the cloth, in the phone's own axes (x to its right, y up its screen). The standard reports what
    // holds the phone up against the pull; iPhones and iPads report the pull itself. (Not told apart by who asks
    // leave: Chromium has that call as well.)
    const k = APPLE ? 1 : -1;
    let x = a.x * k;
    let y = a.y * k;
    // the page turned on the phone: the same pull, in the page's axes
    const turn = ((screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0) + 360) % 360;
    if (turn === 90) [x, y] = [-y, x];
    else if (turn === 180) [x, y] = [-x, -y];
    else if (turn === 270) [x, y] = [y, -x];
    // smoothed: a sensor's own noise is not movement
    const w = Math.min(1, (e.interval > 0 ? (e.interval > 1 ? e.interval / 1000 : e.interval) : 1 / 60) / 0.07);
    this.gx += (x - this.gx) * w;
    this.gy += (-y - this.gy) * w;
    // how much of the pull lies in the page (none, flat on a table; 0.7 of it at 45 degrees), and which way
    const m = Math.hypot(this.gx, this.gy) / G;
    const down = Math.atan2(this.gx, this.gy) / RAD; // from straight down the page, toward its right
    const to = -Math.max(-LEAN, Math.min(LEAN, down * GIVE)) * clamp01((m - FLAT) / 0.3);
    if (Math.abs(to - this.plumb) < STICK) return;
    this.plumb = to;
    if (this.on && !this.held) this.run();
  };

  /** Where it ends up, at once. */
  private rest() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.u = this.on ? L : 0;
    this.lift = this.on ? 0 : 1;
    this.uV = this.liftV = this.swayV = 0;
    this.sway = this.on ? this.plumb : 0;
    for (let i = 0; i < N; i++) this.b[i] = this.target(i);
    this.v.fill(0);
    this.z.fill(this.sway);
    this.paint();
  }

  /** A joint's rest: rolled while the front is above it, flat once the front has run its length. */
  private target(i: number) {
    return CURL[i] * clamp01((AT[i] - this.u) / LEN[i] + 1);
  }

  private run() {
    if (this.still()) {
      for (let i = 0; i < N; i++) this.b[i] = this.target(i);
      return this.paint();
    }
    if (this.raf) return;
    this.last = performance.now();
    const tick = (now: number) => {
      let dt = Math.min(0.064, (now - this.last) / 1000);
      this.last = now;
      let busy = this.held;
      while (dt > 0) {
        const s = Math.min(1 / 240, dt);
        dt -= s;
        if (!this.held) {
          let liftTo = 0;
          if (this.on) {
            // unrolling is a fall: once it is over the edge the roll runs down the page, gathering speed
            if (this.lift < 0.45 && (this.u < L || this.uV < 0)) {
              this.uV += (DROP - 1.2 * this.uV) * s;
              this.u = Math.min(L, this.u + this.uV * s);
              if (this.u >= L) {
                // the cloth runs out: it springs back up a little and falls again, and the first landing jolts it
                // across, the way it was already going
                if (!this.landed) this.swayV += this.flip * JOLT;
                this.landed = true;
                this.uV = this.uV > 40 ? -this.uV * BOUNCE : 0;
              }
            }
          } else {
            // rolling it back up is a pull; with all of it wound, it goes over the edge
            this.uV += (-330 * this.u - 34 * this.uV) * s;
            this.u = Math.max(0, this.u + this.uV * s);
            if (this.u < UNIT) liftTo = 1;
          }
          this.liftV += (-900 * (this.lift - liftTo) - 58 * this.liftV) * s;
          this.lift += this.liftV * s;
        }
        for (let i = 0; i < N; i++) {
          // the lower a joint, the slower it answers: the foot is the last to turn over
          const k = 3200 - 200 * i;
          const c = 2 * (0.4 + 0.03 * i) * Math.sqrt(k);
          this.v[i] += (-k * (this.b[i] - this.target(i)) - c * this.v[i]) * s;
          this.b[i] += this.v[i] * s;
          // the page is in the way
          if (this.b[i] < 0) {
            this.b[i] = 0;
            this.v[i] = -this.v[i] * 0.3;
          }
        }
        this.swayV += (-SWING * (this.sway - this.plumb) - SWING_C * this.swayV) * s;
        this.sway += this.swayV * s;
        // the cloth follows down its length, each a moment after the one above
        for (let i = 0; i < N; i++) this.z[i] += (FOLLOW * ((i ? this.z[i - 1] : this.sway) - this.z[i])) * s;
      }
      const uTo = this.on ? L : 0;
      const liftTo = this.on ? 0 : 1;
      if (!this.held && (Math.abs(this.u - uTo) > 0.05 || Math.abs(this.lift - liftTo) > 0.004 || Math.abs(this.liftV) > 0.02)) busy = true;
      if (Math.abs(this.sway - this.plumb) > 0.05 || Math.abs(this.swayV) > 0.5 || Math.abs(this.z[N - 1] - this.sway) > 0.05) busy = true;
      for (let i = 0; i < N; i++) if (Math.abs(this.b[i] - this.target(i)) > 0.08 || Math.abs(this.v[i]) > 1) busy = true;
      if (busy) {
        this.paint();
        this.raf = requestAnimationFrame(tick);
      } else this.rest();
    };
    this.raf = requestAnimationFrame(tick);
  }

  private paint() {
    const up = clamp01(this.lift);
    this.el.style.visibility = up >= 0.995 ? "hidden" : "visible";
    // the eye stays level with the roll, so the roll swells where it is instead of sliding down the page
    this.el.style.perspectiveOrigin = `50% ${(this.u - up * HIDE).toFixed(1)}px`;
    this.segs.forEach((s, i) => {
      const bend = `rotateX(${this.b[i].toFixed(2)}deg)`;
      // where it hangs from, the whole strip leans; below, a length leans past the one above only once it lies flat
      const lean = i ? (this.z[i] - this.z[i - 1]) * (1 - clamp01(this.b[i] / CURL[i])) : this.z[0];
      const across = Math.abs(lean) > 0.004 ? `rotateZ(${lean.toFixed(2)}deg) ` : "";
      s.style.transform = i ? across + bend : `translate3d(0,${(-up * HIDE).toFixed(2)}px,0) ${across}${bend}`;
    });
  }

  /** How far below the top edge the strip shows, in px, as it is drawn now (for whoever inspects it). */
  get reach() {
    return Math.max(0, low(this.b, this.u) - clamp01(this.lift) * HIDE);
  }
}
