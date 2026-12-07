// Ninja Tower's title screen: the moving house the heroes travel in, parked and still on an empty plain under a low
// red sun. Everything is drawn into the game's low-resolution canvas, pixel by pixel, in one small palette. The art
// direction lives in Figma Weave ("Ninja Tower: art direction"); this follows it.
import { drawText } from "./font.js";

const C = {
  sky0: "#e4ded2", sky1: "#cfc7b8", sky2: "#c2b8a6",
  sun: "#d9483b", sunLo: "#b93c31",
  far: "#a39a8c", far2: "#8a8174", ink: "#1d1a1e",
  ground: "#b6a88f", groundLt: "#c8bba2", groundDk: "#9a8c75", shadow: "#7f7362",
  hull: "#cdc1a7", hullHi: "#e2d8c0", hullSh: "#a3977f", hullDk: "#6c6355", line: "#2a2520",
  orange: "#df7530", orangeHi: "#f09a5a", orangeSh: "#b2541c",
  tire: "#2d2926", tireHi: "#4a443e",
  plank: "#8b7b66", plankDk: "#6c5e4d", roof: "#5a524b", roofHi: "#77706a",
  warm: "#ffcf86", teal: "#62f4e8", red: "#ff4f4f", white: "#f4f0e6",
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function makeTitle() {
  let cache = null, key = "";
  const smoke = [];
  let smokeT = 0;

  // the still part, drawn once per size
  function bake(W, H) {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const hz = Math.round(H * 0.64);

    // sky: three bands of bone, dithered into each other
    const bands = [C.sky0, C.sky1, C.sky2];
    for (let y = 0; y < hz; y++) {
      const t = (y / hz) * 2;
      const i = Math.min(1, Math.floor(t)), f = t - i;
      for (let x = 0; x < W; x++) r(x, y, 1, 1, (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < f ? bands[i + 1] : bands[i]);
    }
    // the sun, low and huge, its lower half cut by scanlines
    const sx = Math.round(W * 0.3), sy = hz - 24, R = Math.round(W * 0.2);
    for (let y = -R; y <= R; y++) {
      const yy = sy + y;
      if (yy >= hz) break;
      if (y > 2 && (y % 4 === 3 || (y > R * 0.5 && y % 4 === 1))) continue;
      const half = Math.floor(Math.sqrt(R * R - y * y));
      r(sx - half, yy, half * 2 + 1, 1, y > R * 0.35 ? C.sunLo : C.sun);
    }
    // one cloud bank, flat, far off
    for (const [cx, cy, w] of [[W * 0.78, hz - 46, 30], [W * 0.84, hz - 50, 18], [W * 0.12, hz - 66, 22]]) {
      r(cx - w / 2, cy, w, 2, C.sky0);
      r(cx - w / 2 + 4, cy - 2, w - 10, 2, C.sky0);
    }

    // the horizon: a long low ridge, poles and a wire, and the tower, very far
    for (let x = 0; x < W; x++) {
      const h = Math.round(2 + 2 * Math.sin(x * 0.07) + Math.sin(x * 0.23));
      r(x, hz - h, 1, h, C.far);
    }
    const tx = Math.round(W * 0.86);
    r(tx, hz - 34, 2, 34, C.far2); r(tx - 1, hz - 36, 4, 2, C.far2); r(tx + 2, hz - 30, 1, 1, C.far2);
    r(tx - 2, hz - 24, 6, 1, C.far2); r(tx, hz - 39, 1, 3, C.far2);
    const poles = [0.04, 0.17, 0.62, 0.73];
    for (const p of poles) r(Math.round(W * p), hz - 9, 1, 9, C.far2);
    for (let i = 0; i < poles.length - 1; i++) {
      const x0 = Math.round(W * poles[i]), x1 = Math.round(W * poles[i + 1]);
      if (x1 - x0 > W * 0.3) continue;
      for (let x = x0; x <= x1; x++) { const k = (x - x0) / (x1 - x0); r(x, hz - 9 + Math.round(3 * 4 * k * (1 - k)), 1, 1, C.far2); }
    }

    // the plain: flat, with long streaks and a few stones
    r(0, hz, W, H - hz, C.ground);
    r(0, hz, W, 1, C.groundDk);
    for (let y = hz + 2; y < H; y++) {
      const k = (y - hz) / (H - hz);
      for (let x = 0; x < W; x++) {
        const n = Math.sin(x * 0.11 + y * 1.7) + Math.sin(x * 0.031 - y * 0.9);
        if (n > 1.55 - k * 0.3) r(x, y, 1, 1, C.groundLt);
        else if (n < -1.6) r(x, y, 1, 1, C.groundDk);
      }
    }
    const stones = [[0.08, 0.80, 3], [0.9, 0.74, 2], [0.22, 0.92, 4], [0.66, 0.86, 2], [0.48, 0.97, 3], [0.94, 0.9, 3]];
    for (const [px, py, s] of stones) {
      const x = Math.round(W * px), y = Math.round(H * py);
      r(x, y, s * 2, s, C.hullSh); r(x + 1, y - 1, s * 2 - 2, 1, C.hullSh); r(x, y, s, 1, C.hull); r(x, y + s, s * 2 + 1, 1, C.shadow);
    }
    // a post in the foreground with a bird on it
    const bx = Math.round(W * 0.14), by = Math.round(H * 0.86);
    r(bx, by - 12, 3, 13, C.ink); r(bx - 1, by + 1, 5, 1, C.shadow);
    r(bx, by - 15, 3, 2, C.white); r(bx + 1, by - 16, 2, 1, C.white); r(bx + 3, by - 15, 1, 1, C.orange);

    drawHouse(g, r, Math.round(W / 2 - 40), hz + 18);
    return c;
  }

  // The tractor house, facing right. (ox, oy) is the left end of where its wheels meet the ground.
  function drawHouse(g, r, ox, oy) {
    const X = (x) => ox + x, Y = (y) => oy - y;
    // its shadow on the plain
    for (let x = -6; x < 92; x++) {
      const k = Math.abs((x - 43) / 49);
      const h = k < 0.8 ? 3 : k < 0.95 ? 2 : 1;
      r(X(x), Y(0), 1, h, C.shadow);
    }

    // rear exhausts, stacked
    for (const [y, h, l] of [[37, 4, 10], [31, 4, 12], [26, 3, 8]]) {
      r(X(-l), Y(y), l + 4, h, C.line);
      r(X(-l + 1), Y(y) + 1, l + 2, h - 2, C.hullSh);
      r(X(-l + 1), Y(y) + 1, l + 2, 1, C.hull);
      r(X(-l), Y(y), 1, h, C.ink);
    }

    // chassis and running gear
    r(X(4), Y(17), 78, 8, C.line);
    r(X(5), Y(16), 76, 6, C.hullDk);
    for (let x = 9; x < 80; x += 7) r(X(x), Y(15), 3, 3, C.line);
    // wheels
    for (const cx of [13, 28, 57, 72]) {
      const cy = 8;
      for (let y = -8; y <= 8; y++) {
        const w = Math.floor(Math.sqrt(64.5 - y * y));
        r(X(cx - w), Y(cy + y), w * 2 + 1, 1, C.line);
      }
      for (let y = -7; y <= 7; y++) {
        const w = Math.floor(Math.sqrt(49.5 - y * y));
        r(X(cx - w), Y(cy + y), w * 2 + 1, 1, C.tire);
      }
      for (let a = 0; a < 12; a++) {
        const t = (a / 12) * Math.PI * 2;
        r(X(cx + Math.round(Math.cos(t) * 7)), Y(cy + Math.round(Math.sin(t) * 7)), 1, 1, C.tireHi);
      }
      for (let y = -3; y <= 3; y++) { const w = Math.floor(Math.sqrt(9.5 - y * y)); r(X(cx - w), Y(cy + y), w * 2 + 1, 1, C.hullSh); }
      r(X(cx - 1), Y(cy + 1), 2, 2, C.hullHi);
      r(X(cx), Y(cy), 1, 1, C.line);
    }

    // the hull: outline, body, light along the top, shade under
    const hull = (inset, col) => {
      r(X(2 + inset), Y(41 - inset), 62 - inset * 2, 22 - inset * 2, col);   // main body
      r(X(62 - inset), Y(45 - inset), 20 - inset, 27 - inset * 2, col);     // the cab block, taller
      r(X(82 - inset), Y(42 - inset), 3, 21 - inset * 2, col);              // chamfered nose
    };
    hull(-1, C.line);
    hull(0, C.hull);
    r(X(2), Y(41), 60, 1, C.hullHi);
    r(X(62), Y(45), 20, 1, C.hullHi);
    r(X(2), Y(22), 80, 3, C.hullSh);
    r(X(2), Y(20), 83, 1, C.hullDk);
    // the cab's chamfers (cut corners)
    for (let i = 0; i < 3; i++) { r(X(81 + i), Y(45 - i), 3 - i, 1, C.line); r(X(84), Y(42 - i), 1, 1, C.line); }
    // the front vent: an octagon, dark, red inside
    r(X(69), Y(41), 11, 16, C.line);
    r(X(70), Y(40), 9, 14, C.ink);
    r(X(69), Y(41), 1, 1, C.hull); r(X(79), Y(41), 1, 1, C.hull); r(X(69), Y(26), 1, 1, C.hull); r(X(79), Y(26), 1, 1, C.hull);
    for (let y = 38; y > 27; y -= 3) { r(X(71), Y(y), 7, 1, C.sunLo); r(X(71), Y(y - 1), 7, 1, C.line); }
    // the orange section
    r(X(16), Y(39), 40, 16, C.orange);
    r(X(16), Y(39), 40, 1, C.orangeHi);
    r(X(16), Y(26), 40, 3, C.orangeSh);
    for (const x of [29, 42]) r(X(x), Y(38), 1, 12, C.orangeSh);
    r(X(15), Y(39), 1, 16, C.line); r(X(56), Y(39), 1, 16, C.line);
    // stencils: a barcode, a warning triangle, a teal light
    r(X(58), Y(36), 9, 6, C.white);
    for (const x of [59, 61, 62, 64, 66]) r(X(x), Y(35), 1, 4, C.line);
    r(X(63), Y(30), 1, 1, C.red); r(X(62), Y(29), 3, 1, C.red); r(X(61), Y(28), 5, 1, C.red);
    r(X(5), Y(35), 1, 4, C.teal);
    // panel seams and rivets
    r(X(8), Y(40), 1, 18, C.hullSh);
    for (let x = 4; x < 62; x += 6) r(X(x), Y(24), 1, 1, C.hullDk);

    // ---- the house on the roof ----
    // deck
    r(X(4), Y(43), 78, 2, C.line);
    r(X(5), Y(42), 76, 1, C.hullDk);
    // the shack
    r(X(19), Y(59), 28, 16, C.line);
    r(X(20), Y(58), 26, 15, C.plank);
    for (let y = 56; y > 43; y -= 3) r(X(20), Y(y), 26, 1, C.plankDk);
    r(X(33), Y(58), 1, 15, C.plankDk);
    // a patch
    r(X(22), Y(49), 6, 4, C.hullSh); r(X(22), Y(49), 6, 1, C.hull);
    // window, lit
    r(X(24), Y(56), 7, 6, C.line);
    r(X(25), Y(55), 5, 4, C.warm);
    r(X(27), Y(55), 1, 4, C.plankDk);
    // door
    r(X(36), Y(56), 6, 13, C.line);
    r(X(37), Y(55), 4, 12, C.plankDk);
    r(X(40), Y(50), 1, 1, C.warm);
    // roof, slanted, corrugated
    for (let x = 0; x < 34; x++) {
      const top = 64 - Math.floor(x / 7);
      r(X(16 + x), Y(top), 1, top - 58 + 1, x % 3 === 0 ? C.roofHi : C.roof);
      r(X(16 + x), Y(top) - 1, 1, 1, C.line);
    }
    r(X(16), Y(58) + 1, 34, 1, C.line);
    // stovepipe and its cap
    r(X(43), Y(71), 3, 12, C.line);
    r(X(44), Y(70), 1, 11, C.hullDk);
    r(X(42), Y(72), 5, 1, C.line);
    // water tank
    r(X(50), Y(52), 9, 10, C.line);
    r(X(51), Y(51), 7, 8, C.hullSh);
    r(X(51), Y(51), 2, 8, C.hull);
    r(X(51), Y(47), 7, 1, C.hullDk);
    // front deck railing
    r(X(62), Y(50), 19, 1, C.line);
    for (const x of [62, 68, 74, 80]) r(X(x), Y(50), 1, 6, C.line);
    // the mast, the lantern, the laundry line with the red scarf
    r(X(76), Y(96), 1, 51, C.line);
    r(X(72), Y(88), 9, 1, C.line);
    r(X(72), Y(87), 1, 3, C.line);
    r(X(71), Y(84), 3, 4, C.line); r(X(72), Y(83), 1, 2, C.teal);
    r(X(10), Y(72), 1, 29, C.line); r(X(9), Y(72), 3, 1, C.line);
    let px = 45, py = 70;
    const ex = 76, ey = 78;
    for (let i = 0; i <= ex - px; i++) {
      const k = i / (ex - px);
      r(X(px + i), Y(Math.round(py + (ey - py) * k - 4 * 4 * k * (1 - k))), 1, 1, C.line);
    }
    // cloths
    const sag = (x) => { const k = (x - px) / (ex - px); return Math.round(py + (ey - py) * k - 4 * 4 * k * (1 - k)); };
    r(X(52), Y(sag(52)) + 1, 2, 7, C.red); r(X(54), Y(sag(54)) + 1, 1, 5, C.red); r(X(53), Y(sag(52)) + 8, 1, 2, C.red);
    r(X(60), Y(sag(60)) + 1, 5, 5, C.hullHi); r(X(60), Y(sag(60)) + 6, 2, 1, C.hullHi);
    r(X(68), Y(sag(68)) + 1, 3, 4, C.far2);
    // ladder down the side
    r(X(6), Y(42), 1, 22, C.line); r(X(9), Y(42), 1, 22, C.line);
    for (let y = 40; y > 21; y -= 3) r(X(6), Y(y), 4, 1, C.line);
    // so later code can find the stovepipe and lantern
    return { pipe: [X(44), Y(73)], lantern: [X(72), Y(83)] };
  }

  return {
    /** Draws the title scene. `t` is the clock in seconds, `best` the best score. */
    draw(g, W, H, t, dt, best) {
      if (key !== W + "x" + H) { cache = bake(W, H); key = W + "x" + H; smoke.length = 0; }
      g.drawImage(cache, 0, 0);
      const hz = Math.round(H * 0.64), ox = Math.round(W / 2 - 40), oy = hz + 18;
      // a thread of smoke from the stovepipe, drifting off
      smokeT -= dt;
      if (smokeT <= 0) { smokeT = 0.55; smoke.push({ x: ox + 44, y: oy - 73, a: 0 }); }
      for (const s of smoke) { s.a += dt; s.y -= dt * 5; s.x += dt * (2 + s.a * 1.6); }
      while (smoke.length && smoke[0].a > 7) smoke.shift();
      for (const s of smoke) {
        const sz = 1 + Math.floor(s.a / 2.2);
        g.globalAlpha = Math.max(0, 0.55 - s.a * 0.08);
        g.fillStyle = C.far;
        g.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
      }
      g.globalAlpha = 1;
      // the lantern breathes
      if (Math.sin(t * 2.1) + Math.sin(t * 5.3) * 0.3 > -0.6) { g.fillStyle = C.teal; g.fillRect(ox + 72, oy - 83, 1, 2); }
      else { g.fillStyle = C.line; g.fillRect(ox + 72, oy - 83, 1, 2); }
      // the title in the empty sky
      const ty = Math.round(H * 0.11);
      drawText(g, "NINJA", W / 2, ty, 4, C.ink, "center");
      drawText(g, "TOWER", W / 2, ty + 24, 4, C.ink, "center");
      g.fillStyle = C.sun;
      g.fillRect(Math.round(W / 2 - 10), ty + 47, 20, 1);
      if (Math.floor(t * 1.4) % 2 === 0) drawText(g, "TAP TO BEGIN", W / 2, Math.round(H * 0.93), 1, C.line, "center");
      if (best > 0) drawText(g, "BEST " + best, W / 2, ty + 54, 1, C.hullDk, "center");
    },
  };
}
