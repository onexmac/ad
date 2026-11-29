// Two photographs of a standard EX30, as cameras: the car's millimetres in, the photograph's pixels out.
//
// Their cameras were solved against the car's known dimensions (scripts/ex30/README.md), so an outline traced on
// the photograph in pixels can be laid on the model exactly where it sits on the car: looked at from that camera,
// the model's lamps, trims and panel lines fall on the photograph's. Both photographs show the car's right side;
// the left is its mirror image.
import { body } from './body.js';

function camera(c) {
  const cz = Math.cos(c.yaw), sz = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  const r = [-cz, -sz, 0], F = [sz * cp, -cz * cp, -sp];
  const u = [r[1] * F[2] - r[2] * F[1], r[2] * F[0] - r[0] * F[2], r[0] * F[1] - r[1] * F[0]];
  const R = [r[0] * cr + u[0] * sr, r[1] * cr + u[1] * sr, r[2] * cr + u[2] * sr], U = [-r[0] * sr + u[0] * cr, -r[1] * sr + u[1] * cr, -r[2] * sr + u[2] * cr];
  return {
    /** A point of the car, in the photograph: [u, v, millimetres to the pixel there]. */
    px(x, y, z, out = [0, 0, 0]) {
      const dx = x - c.cx, dy = y - c.cy, dz = z - c.cz, w = dx * F[0] + dy * F[1] + dz * F[2];
      if (w < 1) { out[0] = out[1] = 1e6; out[2] = 1; return out; }
      out[0] = c.px + (c.f * (dx * R[0] + dy * R[1] + dz * R[2])) / w; out[1] = c.py - (c.f * (dx * U[0] + dy * U[1] + dz * U[2])) / w; out[2] = w / c.f;
      return out;
    },
    /** The point of the car's skin seen at a pixel, or null where the photograph shows no car. */
    cast(pu, pv) {
      const a = (pu - c.px) / c.f, b = (pv - c.py) / c.f;
      let dx = F[0] + R[0] * a - U[0] * b, dy = F[1] + R[1] * a - U[1] * b, dz = F[2] + R[2] * a - U[2] * b; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      // walked, not leapt: the solid's own distance is only rough far from its skin, so a step is never trusted past 60 mm
      let t = 1500, lo = t, d = 1;
      for (let i = 0; i < 4000; i++) { d = body(c.cx + dx * t, c.cy + dy * t, c.cz + dz * t); if (d < 0) break; lo = t; t += d > 120 ? 60 : d > 2 ? d * 0.5 : 1; if (t > 13000) return null; }
      if (d >= 0) return null;
      let hi = t;
      for (let i = 0; i < 24; i++) { const m = 0.5 * (lo + hi); if (body(c.cx + dx * m, c.cy + dy * m, c.cz + dz * m) < 0) hi = m; else lo = m; }
      return [c.cx + dx * hi, c.cy + dy * hi, c.cz + dz * hi];
    },
  };
}

/** From ahead and to the right ("Volvo EX30 Plus – f 08032025.jpg", Wikimedia Commons), 1920 px wide. */
export const FRONT = camera({ cx: -4229.704, cy: 4503.459, cz: 1449.887, yaw: 0.8554659, pitch: 0.1209513, roll: -0.025283, f: 3408.238, px: 960, py: 524.5 });
/** From behind and to the right ("Volvo EX30 Plus – h 08032025.jpg"), 1920 px wide. */
export const REAR = camera({ cx: 6729.011, cy: 4275.612, cz: 1351.361, yaw: -0.8635921, pitch: 0.1044329, roll: 0.0159491, f: 3227.725, px: 960, py: 536.5 });
