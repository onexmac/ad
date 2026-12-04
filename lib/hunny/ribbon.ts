// The ribbon: a strip of cloth in one flat colour, hung from the page's top edge, in three dimensions (Marcos, 3 Dec:
// "let's make it start to appear and get dropped as a fabric bookmark, use 3d instead of the flat approach you had
// before"; and: "plain orange good, no showdown good"). No shade, no sheen, no darker back: the depth is all in how
// it moves.
//
// It is one strip cut into a few lengths, each hinged to the one above (nested elements, each turned about its own
// top edge; hunny.css gives the strip its perspective). It lies behind the top edge and is fed over it: what has come
// over leans out toward the reader, drooping more the longer it gets, as cloth does. Let fall, the rest pays out and
// every length swings down on its own spring, the lower ones slower, so a wave runs down it; it lands on the page (a
// length cannot swing into the paper: it bounces off it a little) and sways to rest. Taken back, it lifts off the
// page and is drawn up over the edge.

const N = 6; // lengths
const H = 8; // px each: hunny.css's .rb
const L = N * H;
const LEAN = 64; // degrees out from the page, where the strip comes over the edge
const HELD = 0.62; // how much of it a finger can draw over before it is let fall
const RAD = Math.PI / 180;

export class Ribbon {
  /** Is it hanging (or on its way to)? */
  on = false;
  private segs: HTMLElement[] = [];
  private a = new Array<number>(N).fill(0); // each length's angle out from the page, degrees
  private v = new Array<number>(N).fill(0);
  private feed = 0; // how much of the strip is over the edge, 0 to 1
  private feedV = 0;
  private feedTo = 0;
  private lean = 0; // how much of LEAN the part over the edge is asked to keep
  private sway = 0; // a little swing across, degrees
  private swayV = 0;
  private held = false; // a finger has it: the feed is the finger's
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
  }

  /** Under a finger that keeps pushing: `r` (0 to 1) of the way to where letting go changes it. Not hanging, it
   *  comes over the edge, leaning out; hanging, it lifts off the page and starts back up. */
  pull(r: number) {
    this.held = true;
    this.feed = this.feedTo = this.on ? 1 - r * (1 - HELD) : r * HELD;
    this.feedV = 0;
    this.lean = this.on ? Math.min(1, r * 1.6) : r > 0 ? 1 : 0;
    this.run();
  }

  /** Let it fall to hang (true), or take it back over the edge (false). */
  show(on: boolean, instant = false) {
    const from = this.feed;
    this.on = on;
    this.held = false;
    this.feedTo = on ? 1 : 0;
    this.lean = on ? 0 : 1;
    if (instant || this.still()) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.feed = this.feedTo;
      this.feedV = this.sway = this.swayV = 0;
      this.a.fill(0);
      this.v.fill(0);
      return this.paint();
    }
    if (on) {
      // dropped from behind the edge with nothing in hand: it comes over leaning, as if tossed
      if (from < 0.02) this.a.fill(LEAN);
      this.flip = -this.flip;
      this.swayV += this.flip * 70;
    }
    this.run();
  }

  /** Each length's rest, for where the strip is: straight while it is still behind the edge, leaning once over it,
   *  less the further down the strip it is. */
  private target(i: number) {
    const out = Math.min(1, Math.max(0, ((i + 1) * H - (1 - this.feed) * L) / H));
    return this.lean * LEAN * out * (1 - 0.55 * (i / (N - 1)));
  }

  private run() {
    if (this.still()) {
      for (let i = 0; i < N; i++) this.a[i] = this.target(i);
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
          // paying out is a fall; drawing back up is a pull
          const k = this.feedTo ? 150 : 420;
          const c = this.feedTo ? 21 : 36;
          this.feedV += (-k * (this.feed - this.feedTo) - c * this.feedV) * s;
          this.feed += this.feedV * s;
        }
        for (let i = 0; i < N; i++) {
          // the lower a length, the slower it answers: the wave down the cloth
          const k = 210 - 26 * i;
          const c = 2 * 0.3 * Math.sqrt(k);
          this.v[i] += (-k * (this.a[i] - this.target(i)) - c * this.v[i]) * s;
          this.a[i] += this.v[i] * s;
          // the page is in the way
          if (this.a[i] < 0) {
            this.a[i] = 0;
            this.v[i] = -this.v[i] * 0.35;
          }
        }
        this.swayV += (-80 * this.sway - 5 * this.swayV) * s;
        this.sway += this.swayV * s;
      }
      if (Math.abs(this.feed - this.feedTo) > 0.002 || Math.abs(this.feedV) > 0.02 || Math.abs(this.sway) > 0.05 || Math.abs(this.swayV) > 0.5) busy = true;
      for (let i = 0; i < N; i++) if (Math.abs(this.a[i] - this.target(i)) > 0.08 || Math.abs(this.v[i]) > 1) busy = true;
      if (!busy) {
        this.feed = this.feedTo;
        this.feedV = this.sway = this.swayV = 0;
        for (let i = 0; i < N; i++) {
          this.a[i] = this.target(i);
          this.v[i] = 0;
        }
      }
      this.paint();
      this.raf = busy ? requestAnimationFrame(tick) : 0;
    };
    this.raf = requestAnimationFrame(tick);
  }

  private paint() {
    const f = Math.min(1.02, Math.max(0, this.feed));
    this.el.style.visibility = f <= 0.001 ? "hidden" : "visible";
    this.segs.forEach((s, i) => {
      const bend = `rotateX(${(this.a[i] - (i ? this.a[i - 1] : 0)).toFixed(2)}deg)`;
      s.style.transform = i ? bend : `translate3d(0,${(-(1 - f) * L).toFixed(2)}px,0) rotateZ(${this.sway.toFixed(2)}deg) ${bend}`;
    });
  }

  /** How far below the top edge the strip's foot shows, in px, as it is drawn now (for whoever inspects it). */
  get reach() {
    let y = -(1 - Math.min(1, Math.max(0, this.feed))) * L;
    for (let i = 0; i < N; i++) y += H * Math.cos(this.a[i] * RAD);
    return y;
  }
}
