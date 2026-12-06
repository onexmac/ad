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

  /** Each letter turns to blank, left to right. The places stay held until `wipe`. With `after` (a letter's wait,
   *  in ms), the letters leave in the order it gives, each turning through a letter or two on its way out: the
   *  flap in played backwards (Marcos, 6 Dec: "Lifting the slide page hint should flap out the text in reverse"). */
  clear(after?: (cell: HTMLElement) => number) {
    if (!this.text || this.out >= 0) return;
    if (this.still()) return;
    if (!this.cells.length) this.build(this.text, () => true);
    this.out = performance.now();
    this.cells.forEach((c, i) => {
      if (!after) {
        c.spins = [];
        c.at = this.out + i * OUT_STEP;
        return;
      }
      const pool = DIGITS.includes(c.ch) ? DIGITS : FLAPS;
      c.spins = Array.from({ length: 1 + Math.floor(Math.random() * 2) }, () => pool[Math.floor(Math.random() * pool.length)]);
      c.at = this.out + Math.max(0, after(c.el));
    });
    this.run();
  }

  /** The left edge of the leftmost letter still showing, from the board's positioned parent; Infinity when none is. */
  leftmost(): number {
    let x = Infinity;
    for (const c of this.cells) if (c.face.textContent) x = Math.min(x, c.el.offsetLeft);
    return x;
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
        for (const c of this.cells) {
          if (now < c.at) {
            left = true;
            continue;
          }
          const k = Math.floor((now - c.at) / TURN);
          if (k < c.spins.length) {
            c.face.textContent = c.ch === c.ch.toUpperCase() ? c.spins[k].toUpperCase() : c.spins[k];
            left = true;
          } else c.face.textContent = "";
        }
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

/**
 * Words that give way at their right edge (Marcos, 4 Dec: "slide (fades flap out the text) to show a copy and a
 * remove button"): a neighbour takes room from the right, and each letter standing in that room turns to blank,
 * through one other letter, as a board's does; when the room is given back the letters turn in again. Nothing
 * moves and nothing wraps again: the words keep their places, and only what no longer fits is gone.
 *
 * The words that room can reach are cut into the board's cells when it is first taken, and are plain text again
 * once all of it is back.
 */
export class FlapEdge {
  private cells: { face: HTMLElement; ch: string; gap: number; out: boolean; at: number; spin: string }[] = [];
  private plain: string | null = null;
  private raf = 0;
  private taken = 0;
  /** `reach`: the most room that will ever be taken, in px. */
  constructor(
    private el: HTMLElement,
    private still: () => boolean,
    private reach = Infinity,
  ) {}

  /** Take `w` px from the element's right edge (0 gives it all back). */
  take(w: number) {
    this.taken = Math.max(0, w);
    if (!this.cells.length) {
      if (!this.taken) return;
      this.build();
    }
    const now = performance.now();
    let busy = false;
    for (const c of this.cells) {
      const out = c.gap < this.taken;
      if (out !== c.out) {
        c.out = out;
        c.at = now;
        c.spin = FLAPS[Math.floor(Math.random() * FLAPS.length)];
      }
      if (c.at >= 0) busy = true;
    }
    if (busy) this.run();
    else if (!this.taken) this.rest();
  }

  /** Plain text again, at once. */
  rest() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.taken = 0;
    if (this.plain !== null) this.el.innerHTML = this.plain;
    this.plain = null;
    this.cells = [];
  }

  /** Cut the words within `reach` of the right edge into cells, and nothing else: the lines are broken where
   *  they broke as plain text and kept from wrapping again, and every word the room cannot touch stays the text
   *  it was, so not a letter of it moves when the cut is made (cells lose the kerning between them). */
  private build() {
    this.plain = this.el.innerHTML;
    const right = this.el.getBoundingClientRect().right;
    const texts: Text[] = [];
    const w = document.createTreeWalker(this.el, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = w.nextNode())) texts.push(n as Text);
    const made: { el: HTMLElement; face: HTMLElement; ch: string }[] = [];
    const rg = document.createRange();
    for (const t of texts) {
      // where each word stands as plain text
      const parts = (t.data ?? "").split(/(\s+)/);
      const at: ({ top: number; right: number } | null)[] = [];
      let off = 0;
      for (const part of parts) {
        if (part && !/^\s+$/.test(part)) {
          rg.setStart(t, off);
          rg.setEnd(t, off + part.length);
          const r = rg.getClientRects()[0] ?? rg.getBoundingClientRect();
          at.push({ top: r.top, right: rg.getBoundingClientRect().right });
        } else at.push(null);
        off += part.length;
      }
      const line = document.createElement("span");
      line.className = "fl-l";
      let buf = "";
      const flush = () => {
        if (buf) line.appendChild(document.createTextNode(buf));
        buf = "";
      };
      let top: number | null = null;
      parts.forEach((part, k) => {
        if (!part) return;
        const here = at[k];
        if (!here) {
          // the space a line was broken at is that break, said outright
          const next = at[k + 1];
          if (top !== null && next && next.top > top + 2) {
            flush();
            line.appendChild(document.createElement("br"));
          } else buf += part;
          return;
        }
        top = here.top;
        if (right - here.right > this.reach) return void (buf += part);
        flush();
        const run = document.createElement("span");
        run.className = "fl-w";
        for (const ch of part) {
          const el = document.createElement("span");
          el.className = "fl";
          const hold = document.createElement("span");
          hold.textContent = ch;
          const face = document.createElement("i");
          face.textContent = ch;
          el.append(hold, face);
          run.appendChild(el);
          made.push({ el, face, ch });
        }
        line.appendChild(run);
      });
      flush();
      t.replaceWith(line);
    }
    this.cells = made.map((m) => ({ face: m.face, ch: m.ch, gap: right - m.el.getBoundingClientRect().right, out: false, at: -1, spin: "" }));
  }

  private run() {
    if (this.raf) return;
    const step = (now: number) => {
      this.raf = 0;
      let busy = false;
      for (const c of this.cells) {
        if (c.at < 0) continue;
        if (this.still() || now - c.at >= TURN) {
          c.face.textContent = c.out ? "" : c.ch;
          c.at = -1;
        } else {
          c.face.textContent = c.ch === c.ch.toUpperCase() ? c.spin.toUpperCase() : c.spin;
          busy = true;
        }
      }
      if (busy) this.raf = requestAnimationFrame(step);
      else if (!this.taken) this.rest();
    };
    this.raf = requestAnimationFrame(step);
  }
}
