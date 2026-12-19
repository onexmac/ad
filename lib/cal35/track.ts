/**
 * A finger's recent path, from every sample the screen took. On a ProMotion iPhone the screen reads a finger about
 * 240 times a second, but a web page gets its events at 60 Hz, each carrying about four readings
 * (getCoalescedEvents; measured on Marcos's phone by the 120 Hz probe, /ad/cal35: 59 events and 233 samples a second).
 * Velocity is the least-squares slope over the last 60 ms of those samples, so a release hands its spring the finger's
 * real speed, not the jitter of two events. A finger that rested before letting go has none.
 */
type Native = PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };

export type Track = {
  /** Every sample a pointer event carries (or the event itself where the browser gives none). */
  add: (e: PointerEvent | { nativeEvent: PointerEvent }) => void;
  /** px/ms on each axis at `now` (the release's timeStamp). */
  velocity: (now?: number) => { x: number; y: number };
};

const SPAN = 60; // ms of path the slope is fitted to
const REST = 45; // ms without a sample before the release: the finger had stopped
const KEEP = 32;

export function track(): Track {
  const t: number[] = [], x: number[] = [], y: number[] = [];
  const push = (ts: number, px: number, py: number) => {
    if (t.length && ts < t[t.length - 1]) return;
    t.push(ts); x.push(px); y.push(py);
    if (t.length > KEEP) { t.shift(); x.shift(); y.shift(); }
  };
  return {
    add(e) {
      const n = ("nativeEvent" in e ? e.nativeEvent : e) as Native;
      const list = n.getCoalescedEvents?.();
      if (list && list.length) for (const c of list) push(c.timeStamp, c.clientX, c.clientY);
      else push(n.timeStamp, n.clientX, n.clientY);
    },
    velocity(now) {
      const end = t.length - 1;
      if (end < 1 || (now !== undefined && now - t[end] > REST)) return { x: 0, y: 0 };
      let i = end;
      while (i > 0 && t[end] - t[i - 1] <= SPAN) i--;
      const n = end - i + 1;
      if (n < 2) return { x: 0, y: 0 };
      let mt = 0, mx = 0, my = 0;
      for (let k = i; k <= end; k++) { mt += t[k]; mx += x[k]; my += y[k]; }
      mt /= n; mx /= n; my /= n;
      let st = 0, sx = 0, sy = 0;
      for (let k = i; k <= end; k++) { const d = t[k] - mt; st += d * d; sx += d * (x[k] - mx); sy += d * (y[k] - my); }
      return st > 0 ? { x: sx / st, y: sy / st } : { x: 0, y: 0 };
    },
  };
}
