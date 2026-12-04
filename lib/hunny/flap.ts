// Flap in (Eva lingo; docs/ux-playbook.md, "Patterns"): words come up as a station's split-flap board shows them.
// Each letter turns through a few others and lands on its own, and starts only once whatever covered its place has
// moved past it (`gate`). Leaving, each turns to blank, left to right. Quiet: no sound per flap.
//
// A letter keeps its own width while it turns (the one it lands on holds the place, the turning one is drawn over
// it and cut at its sides, as on a board), so nothing around it shifts, and words break only between them (a "\n"
// in the words is a line break, for a board styled `white-space: pre-line`). At rest the board is plain text. The rhythm is Noticss's (components/noticss/b/Flap.tsx).

const FLAPS = "abcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const TURN = 40; // a flap's turn, in ms
const STEP = 16; // between one letter and the next, where nothing covers them
const OUT_STEP = 14;
const GAP = /^[ \n]$/; // between words: a space, or a line break where the board is set in lines

type Cell = { el: HTMLElement; face: HTMLElement; ch: string; spins: string[]; at: number; done: boolean };

export class Flap {
  /** What the board shows, or is turning to. */
  text = "";
  private cells: Cell[] = [];
  private raf = 0;
  private gate: ((cell: HTMLElement) => boolean) | null = null;
  private out = -1; // when the letters began to leave
  constructor(
    private el: HTMLElement,
    private still: () => boolean,
  ) {}

  /** Turn the board to `to`. A letter already showing in its place stays; the others turn in. With a `gate`, a
   *  letter waits until the gate says its place is in sight. */
  set(to: string, gate: ((cell: HTMLElement) => boolean) | null = null) {
    if (to === this.text && this.out < 0) return;
    // what stands landed in each place now: all of it at rest, the landed letters mid-turn, nothing while leaving
    let was: string[] = [];
    if (this.out < 0) {
      let n = 0;
      was = [...this.text].map((ch) => (GAP.test(ch) ? ch : !this.cells.length || this.cells[n++]?.done ? ch : ""));
    }
    this.out = -1;
    this.text = to;
    this.gate = gate;
    if (this.still() || !to) return this.rest();
    this.build(to, (ch, i) => was[i] === ch);
    const now = performance.now();
    let n = 0;
    for (const c of this.cells) {
      if (c.done) continue;
      const turns = 2 + Math.floor(Math.random() * 3);
      const pool = DIGITS.includes(c.ch) ? DIGITS : FLAPS;
      c.spins = Array.from({ length: turns }, () => pool[Math.floor(Math.random() * pool.length)]);
      c.at = gate ? -1 : now + n++ * STEP;
    }
    this.run();
  }

  /** Each letter turns to blank, left to right. The places stay held until `wipe`. */
  clear() {
    if (!this.text || this.out >= 0) return;
    if (this.still()) return;
    if (!this.cells.length) this.build(this.text, () => true);
    this.out = performance.now();
    this.run();
  }

  /** Empty, at once. */
  wipe() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cells = [];
    this.out = -1;
    this.text = "";
    this.el.textContent = "";
  }

  private rest() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cells = [];
    this.el.textContent = this.text;
  }

  private build(words: string, landed: (ch: string, i: number) => boolean) {
    this.cells = [];
    const frag = document.createDocumentFragment();
    let i = 0;
    // words, and the space or line break after each
    words.split(/( |\n)/).forEach((word) => {
      if (GAP.test(word)) {
        frag.appendChild(document.createTextNode(word));
        return void i++;
      }
      if (!word) return;
      const run = document.createElement("span");
      run.className = "fl-w";
      for (const ch of word) {
        const el = document.createElement("span");
        el.className = "fl";
        const hold = document.createElement("span");
        hold.textContent = ch;
        const face = document.createElement("i");
        const done = landed(ch, i);
        face.textContent = done ? ch : "";
        el.append(hold, face);
        run.appendChild(el);
        this.cells.push({ el, face, ch, spins: [], at: -1, done });
        i++;
      }
      frag.appendChild(run);
    });
    this.el.replaceChildren(frag);
  }

  private run() {
    if (this.raf) return;
    const step = (now: number) => {
      this.raf = 0;
      if (this.out >= 0) {
        let left = false;
        this.cells.forEach((c, i) => {
          if (now >= this.out + i * OUT_STEP) c.face.textContent = "";
          else left = true;
        });
        if (left) this.raf = requestAnimationFrame(step);
        return;
      }
      let busy = false;
      for (const c of this.cells) {
        if (c.done) continue;
        busy = true;
        if (c.at < 0) {
          if (this.gate && !this.gate(c.el)) continue;
          c.at = now;
        }
        const k = Math.floor((now - c.at) / TURN);
        if (k < 0) continue;
        if (k >= c.spins.length) {
          c.face.textContent = c.ch;
          c.done = true;
        } else c.face.textContent = c.ch === c.ch.toUpperCase() ? c.spins[k].toUpperCase() : c.spins[k];
      }
      if (busy) this.raf = requestAnimationFrame(step);
      else this.rest();
    };
    this.raf = requestAnimationFrame(step);
  }
}
