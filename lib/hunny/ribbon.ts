// The ribbon: a strip of cloth in one flat colour, hung from the page's top edge, in three dimensions (Marcos, 3 Dec:
// "let's make it start to appear and get dropped as a fabric bookmark, use 3d instead of the flat approach you had
// before"; and: "plain orange good, no showdown good"). No shade, no sheen, no darker back: the depth is all in how
// it moves.
//
// It is fastened at the page's top edge, and it is paid out over that edge foot first (Marcos, 3 Dec: "I wish it sort
// of uncurl itself into the page, not just drop"). It is one strip cut into short lengths, each hinged to the one
// above (nested elements, each turned about its own top edge; hunny.css gives the strip its perspective). What has
// not come over the edge yet is not drawn at all: a length is as tall as what of it is out, so the strip grows out
// of the edge, and its lower half comes curled toward the reader, the way cloth lies that has been rolled. As the
// cloth runs out the curl opens onto the page, the foot last (a joint cannot open past flat, into the paper: it
// bounces off it a little). Taken back, it is drawn up into the edge and its foot curls again.
//
// Its top never moves and nothing of it is ever above the edge. Marcos, 4 Dec: "there's the end of the bookmark
// visible at the top that's a bug"; the mend then was cloth carried on above the edge, hidden by the page's frame,
// and it did not hold: "I still see a bit of the end rectangle of the bookmark when it drops", "on the top the
// rectangle from where it came overshoot itself". It was a roll kept above the edge and brought down over it, with
// ten px of cloth above the hinge: all of it out of sight only for as long as the frame cut it off. So now there is
// nothing up there to cut off: no roll waiting above, no cloth past the hinge, nothing slid down from behind the
// edge. The strip begins at the edge and is only ever drawn below it.
//
// It drops quickly, and bounces (Marcos, 4 Dec: "the book mark drops a bit faster and it bounces a little and swings
// before settling into position"): when the cloth runs out it is caught by the edge, springs back up a few px, its
// foot curling a little again, and falls back with a smaller bounce; the jolt of that landing sets it swinging.
//
// And it swings (Marcos, 4 Dec: "should have a little sideways movement, like curl and swing"). Let go, it is pushed
// a little to one side, the landing pushes it further, and it hangs from the edge as a pendulum. Pushed hard and held
// hard (Marcos, 4 Dec: "increase the force at the same time we increase the friction so we keep most of the initial
// swing but it doesn't sway after the first few swings"): the first swing is as wide as it was, the next is under
// half of it, and by the third it is still. Cloth, not a rod:
// each length follows the one above it a moment late, so the strip bends into a soft S as it goes across and the
// foot arrives last. Only what lies flat bends this way; what is still curled rides the end of it whole.
//
// It is fastened, not pinned: the length at the edge hangs straight, and the swing comes into the cloth over the
// first few lengths below it (RAMP), the way a ribbon glued into a book's spine bends away from it. So its top end
// is never tilted, and there is no cut end to show.
//
// Under a finger it is hollow, its outline alone, and it fills fast (most of the way in a tenth of a second) once
// letting go would mark the page (Marcos, 5 Dec: "The bookmark should be hollow and fade in fill fast to let the user
// know when he passes the threshold for the bookmark trigger"). Lifting a mark off, it is full and empties at that
// point. Back under it, it goes back. Hanging, it is always full.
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
const RAMP = 12; // px below the edge over which the swing comes into the cloth: at the edge it hangs straight
const EYE = 52; // px: hunny.css's perspective on .hb-rib. Close, so the curled foot stands wider than the strip above it: all that shows it is curled, in one flat colour
const HELD = 0.5; // how much of the strip a finger can bring over the edge, or draw back up, before letting go does the rest
const OPEN = 0.45; // of the strip: the last of it to come over the edge, in which the curl opens
const DROP = 900; // px a second, each second: how hard it falls once over the edge (the whole length in a fifth of a second)
const DROP_V = 140; // px a second: the push it is let go with
const BOUNCE = 0.4; // of its speed, back up, when the cloth runs out: it hops back about four px, then lands
const SWING = 150; // the pendulum it hangs as: its pull back to plumb (a swing takes half a second)
const SWING_C = 6.4; // and what the paper takes from it: each swing under half the one before, still by the third
const KICK = 58; // degrees a second: the push across when it is let go
const JOLT = 236; // degrees a second: the push across the landing gives it, the same way (about seven px at the foot)
const GIVE = 0.26; // of the way to straight down, when the phone is rolled: the paper holds the rest
const LEAN = 7; // degrees: the most it leans, however the phone is held
const STICK = 0.3; // degrees: what the pull must change by before cloth shifts on paper
const FLAT = 0.12; // of the earth's pull, lying in the page: under this the phone is flat and nothing pulls across
const G = 9.81;
/** An iPhone or an iPad (which calls itself a Mac, with a touch screen). */
const APPLE = typeof navigator !== "undefined" && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
const FOLLOW = 46; // a second: how closely a length follows the one above
const FILL_T = 0.035; // s: how fast it fills or empties at the threshold (most of the way in a tenth of a second)
const RAD = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Each joint's bend while the strip is kept, in degrees: none in its upper half, more toward the foot, fifty in
 *  all. Past sixty or so the foot is seen end on and its V is gone: the end would be a plain edge again. */
const CURL = [0, 0, 0, 0, 0, 4, 6, 8, 9, 10, 13];

/** How far below the edge the strip shows, in px on the screen: these bends, these lengths out, and the eye level
 *  with `eye` px down it. */
function low(b: number[], len: number[], eye: number) {
  let y = 0;
  let z = 0;
  let at = 0;
  let most = 0;
  for (let i = 0; i < N; i++) {
    at += b[i] * RAD;
    y += len[i] * Math.cos(at);
    z += len[i] * Math.sin(at);
    most = Math.max(most, eye + ((y - eye) * EYE) / (EYE - Math.min(z, EYE - 1)));
  }
  return most;
}

export class Ribbon {
  /** Is it hanging (or on its way to)? */
  on = false;
  private segs: HTMLElement[] = [];
  private b = CURL.slice(); // each joint's bend, degrees: flat at 0
  private hid = new Array<boolean>(N).fill(false); // which lengths are not painted: not over the edge yet
  private v = new Array<number>(N).fill(0);
  private u = 0; // how much of the strip has come over the edge, px
  private uV = 0;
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
  private fill = 1; // how full the cloth is drawn: 0 its outline alone (hunny.css's --rf)
  private fillTo = 1;
  private fillShown = -1;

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
   *  foot comes over the edge and down the page; hanging, it is drawn back up. */
  pull(r: number) {
    // hollow under the finger, full once letting go would mark the page; on a marked page it is full until letting go
    // would take the mark off, and empties there. A new pull starts as it should look, without a fade.
    const past = r >= 1;
    this.fillTo = this.on ? (past ? 0 : 1) : past ? 1 : 0;
    if (!this.held) this.fill = this.fillTo;
    this.held = true;
    this.u = this.on ? L * (1 - r * HELD) : L * HELD * clamp01(r);
    this.uV = 0;
    this.run();
  }

  /** Let it drop to hang (true), or draw it back up over the edge (false). */
  show(on: boolean, instant = false) {
    this.on = on;
    this.held = false;
    // hanging, it is full; one that comes down by itself (a marked page come to) is full from the start. Drawn back
    // up, it stays as it was: hollow after a pull that let it go, full when its page is left.
    if (on) {
      this.fillTo = 1;
      if (this.u <= 0.05) this.fill = 1;
    }
    if (instant || this.still()) return this.rest();
    if (on && this.u < L) {
      // let go: a push down, and a little one across as it runs
      this.uV = Math.max(this.uV, DROP_V);
      this.landed = false;
      this.flip = -this.flip;
      this.swayV += this.flip * KICK;
    } else if (!on && this.u > 0) {
      // taken back: it sways the other way as it is drawn up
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
    this.uV = this.swayV = 0;
    this.fill = this.fillTo;
    this.sway = this.on ? this.plumb : 0;
    for (let i = 0; i < N; i++) this.b[i] = this.target(i);
    this.v.fill(0);
    this.z.fill(this.sway);
    this.paint();
  }

  /** A joint's rest: curled while the strip is still coming over the edge, flat once all of it has. */
  private target(i: number) {
    return CURL[i] * clamp01((L - this.u) / (L * OPEN));
  }

  private run() {
    if (this.still()) {
      for (let i = 0; i < N; i++) this.b[i] = this.target(i);
      this.fill = this.fillTo;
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
          if (this.on) {
            // dropping is a fall: over the edge it runs down the page, gathering speed
            if (this.u < L || this.uV < 0) {
              this.uV += (DROP - 1.2 * this.uV) * s;
              this.u = Math.min(L, this.u + this.uV * s);
              if (this.u >= L) {
                // the cloth runs out: the edge catches it, it springs back up a little and falls again, and the
                // first landing jolts it across, the way it was already going
                if (!this.landed) this.swayV += this.flip * JOLT;
                this.landed = true;
                this.uV = this.uV > 40 ? -this.uV * BOUNCE : 0;
              }
            }
          } else {
            // taking it back is a pull, up over the edge
            this.uV += (-330 * this.u - 34 * this.uV) * s;
            this.u = Math.max(0, this.u + this.uV * s);
          }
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
        this.fill += (this.fillTo - this.fill) * (1 - Math.exp(-s / FILL_T));
        this.swayV += (-SWING * (this.sway - this.plumb) - SWING_C * this.swayV) * s;
        this.sway += this.swayV * s;
        // the cloth follows down its length, each a moment after the one above
        for (let i = 0; i < N; i++) this.z[i] += (FOLLOW * ((i ? this.z[i - 1] : this.sway) - this.z[i])) * s;
      }
      const uTo = this.on ? L : 0;
      if (!this.held && (Math.abs(this.u - uTo) > 0.05 || Math.abs(this.uV) > 2)) busy = true;
      if (Math.abs(this.sway - this.plumb) > 0.05 || Math.abs(this.swayV) > 0.5 || Math.abs(this.z[N - 1] - this.sway) > 0.05) busy = true;
      for (let i = 0; i < N; i++) if (Math.abs(this.b[i] - this.target(i)) > 0.08 || Math.abs(this.v[i]) > 1) busy = true;
      if (Math.abs(this.fill - this.fillTo) > 0.004) busy = true;
      if (busy) {
        this.paint();
        this.raf = requestAnimationFrame(tick);
      } else this.rest();
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** What of each length has come over the edge, in px: the foot first, the length at the edge last. */
  private out() {
    const up = L - this.u; // px of the strip that has not come over the edge
    return LEN.map((len, i) => Math.min(len, Math.max(0, AT[i] + len - up)));
  }

  /** How far down the page the foot's tip is, with these lengths out. */
  private tip(len: number[]) {
    let at = 0;
    let y = 0;
    for (let i = 0; i < N; i++) {
      at += this.b[i] * RAD;
      y += len[i] * Math.cos(at);
    }
    return y;
  }

  private paint() {
    const up = L - this.u;
    const len = this.out();
    this.el.style.visibility = this.u <= 0.05 ? "hidden" : "visible";
    const f = Math.round(this.fill * 1000) / 1000;
    if (f !== this.fillShown) this.el.style.setProperty("--rf", String((this.fillShown = f)));
    // the eye stays level with the foot, so the curl swells where it is instead of reaching down the page
    this.el.style.perspectiveOrigin = `50% ${this.tip(len).toFixed(1)}px`;
    let above = 0; // the lean of the length above, degrees
    this.segs.forEach((s, i) => {
      // a length is as tall as what of it is out (and the px it laps under the one above: hunny.css); one that
      // has not come over the edge at all is not painted, or the ten of them would be a line along the edge
      s.style.height = `${(len[i] + 1).toFixed(2)}px`;
      const hid = len[i] <= 0;
      if (hid !== this.hid[i]) s.classList.toggle("off", (this.hid[i] = hid));
      // at the edge the cloth hangs straight; the swing comes into it over the first lengths below. And a length
      // leans past the one above only once it lies flat
      const lean = this.z[i] * clamp01((AT[i] - up) / RAMP);
      const kink = (lean - above) * (1 - clamp01(CURL[i] ? this.b[i] / CURL[i] : 0));
      above += kink;
      const across = Math.abs(kink) > 0.004 ? `rotateZ(${kink.toFixed(2)}deg) ` : "";
      const bend = Math.abs(this.b[i]) > 0.004 ? `rotateX(${this.b[i].toFixed(2)}deg)` : "";
      s.style.transform = across + bend || "none";
    });
  }

  /** How far below the top edge the strip shows, in px, as it is drawn now (for whoever inspects it). */
  get reach() {
    const len = this.out();
    return Math.max(0, low(this.b, len, this.tip(len)));
  }
}
