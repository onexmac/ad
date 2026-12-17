// The ninja of the jump bench, as a piece any lab can carry: his two moves (the cross and the jump up) off the left
// wall, mirrored off the right, drawn from the jump atlas (lab/jump/) onto a 2D canvas over the tower, flush to the
// tower's walls at their height, his dust as its own track. Taps: the far side crosses, his own side jumps up.
//
// Responsive (16 Dec, Marcos: "He doesn't feel responsive when the user taps it mid flight"): a tap is never left
// waiting on the drawing. In the air it is taken at once: the rest of the flight plays at 55%, the landing holds a
// beat, the frames after it are dropped but for the turn (fast, so it never pops) and the next move leaves without
// its wind-up. A tap on the wall, before he has settled, does the same from where he is.
import atlasUrl from "./jump/atlas.png";
import ATLAS from "./jump/atlas.json";

const GAP_OF = (INNER) => 2 * INNER;
// each move, read off the left wall: how much it climbs, how far its path bows (ARC up for the cross, OUT from the wall
// for the jump up), and its frames: sprite, time held (ms), how far along (0..1), the wall it touches, whether it is
// drawn mirrored within the move, the dust it sets off, the landing (the frame he first touches the wall), and the
// tail after it: "skip" frames are dropped and "turn" frames hurried when the next tap is already waiting
const MOVES = {
  cross: {
    crosses: true, rise: 56, arc: 24,
    frames: [
      { s: "coil", ms: 70, u: 0, w: "L" },
      { s: "coil_sq", ms: 50, u: 0, w: "L", fx: "lift" },
      { s: "launch_s", ms: 33, u: 0.24, fx: "trail" },
      { s: "launch_m", ms: 33, u: 0.45, fx: "trail" },
      { s: "tuck_a", ms: 36, u: 0.61, fx: "trail" },
      { s: "tuck_b", ms: 36, u: 0.74 },
      { s: "tuck_c", ms: 38, u: 0.85, fx: "trail" },
      { s: "tuck_d", ms: 38, u: 0.94 },
      { s: "hands", ms: 30, u: 1, w: "R", fx: "land", land: true },
      { s: "hands_sq", ms: 50, u: 1, w: "R", tail: "skip" },
      { s: "swing", ms: 40, u: 1, w: "R", tail: "skip" },
      { s: "crouch", ms: 70, u: 1, w: "R", tail: "skip" },
      { s: "turn1", ms: 55, u: 1, w: "R", tail: "turn" },
      { s: "turn2", ms: 55, u: 1, w: "R", tail: "turn" },
      { s: "turn3", ms: 70, u: 1, w: "R", tail: "turn" },
    ],
  },
  hop: {
    crosses: false, rise: 64, out: 46,
    frames: [
      // quick (16 Dec, Marcos: "it feels like the user is waiting on the animation to finish"): 425 ms → 270
      { s: "coil", ms: 40, u: 0, w: "L" },
      { s: "coil_sq", ms: 30, u: 0, w: "L", fx: "lift" },
      { s: "spring_s", ms: 24, u: 0.18, fx: "trail" },
      { s: "spring_m", ms: 24, u: 0.36, fx: "trail" },
      { s: "flip_a", ms: 26, u: 0.52 },
      { s: "arch", ms: 30, u: 0.66, fx: "trail" },
      { s: "flip_b", ms: 26, u: 0.78 },
      { s: "flip_c", ms: 26, u: 0.9 },
      { s: "grab", ms: 44, u: 1, w: "L", fx: "land", land: true },
    ],
  },
};
const IDLE = [{ s: "cling", ms: 420 }, { s: "cling_b", ms: 420 }];
export const CAM = 0.72;                             // where the climb's middle sits on the screen, from the top
// each dust cell's width and where its ground line sits (the drawings are ground-up)
const DUST_CELL = { lift: [51, 23], trail: [14, 10], land: [37, 18] };
const LIFT_MS = 40, TRAIL_MS = 45, LAND_MS = [55, 60, 70, 85, 95, 110, 120];


// skin (eva01's PAINT view, 17 Dec, Marcos: "rework the character… Let's go away from pixel art"): the same moves drawn
// from a painted atlas (lab/paint/hero.png) instead of the pixel one. Its frames carry the same names; each is drawn at
// its size in art units (the atlas's pixels × meta.u), resampled smoothly and placed without rounding, so he glides
// rather than stepping a pixel at a time. The painted pass has no dust drawings, so the dust stays off with it.
export function makeNinja({ tower, INNER, H, onClimb = () => {}, onFirst = () => {}, flush = false, skin = null, sink = 0 }) {
  const GAP = GAP_OF(INNER);
  const SF = skin && Object.fromEntries(Object.entries(skin.meta.f).map(([n, f]) => {
    const [, , w, h] = f.r, u = skin.meta.u * (skin.scale || 1);
    return [n, { src: f.r, r: [0, 0, w * u, h * u], c: [(w * u) / 2, (h * u) / 2] }];
  }));
  const F = skin ? (n) => SF[n] : (n) => ATLAS.f[n];
  const snap = skin ? (v) => v : Math.round;
  const atlas = new Image();
  const ready = new Promise((res) => { atlas.onload = () => { if (flush) readContacts(); res(); }; });
  // flush (eva01, 17 Dec, Marcos: "The character has to be on the line of the border, it floats"): a frame on a wall
  // puts its body on the wall's edge, not its outstretched hand. For each frame, the nearest inked column on each side
  // over its lower half (feet, knees, hip); that column is set on the wall's line, the hand reaching past it into the corner
  const contact = {};
  function readContacts() {
    const c = document.createElement("canvas"); c.width = atlas.width; c.height = atlas.height;
    const g = c.getContext("2d"); g.drawImage(atlas, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    for (const n of Object.keys(skin ? SF : ATLAS.f)) {
      const f = F(n), [x0, y0, w, h] = f.src || f.r; let lo = w, hi = -1;
      for (let y = Math.floor(h * 0.5); y < h; y++) for (let x = 0; x < w; x++) {
        if (d[((y0 + y) * c.width + x0 + x) * 4 + 3] > 128) { if (x < lo) lo = x; if (x > hi) hi = x; }
      }
      const k = f.src ? f.r[2] / w : 1;   // a painted frame's columns, in art units
      contact[n] = hi < 0 ? [0, f.r[2] - 1] : [lo * k, hi * k];
    }
  }
  atlas.src = skin ? skin.url : atlasUrl;
  const opts = { smear: !skin, dust: !skin, hurt: false };

  // on the move's left wall at rest; mir reads every move the other way round
  const hero = { mir: false, base: 0, phase: "idle", move: "cross", i: 0, t: 0, queued: null, chain: false };
  let dust = [];       // live dust: { kind, i, t, x, y, rot, alpha }
  let climbed = 0;

  const world = (x, y) => [-INNER + x, y];         // move x (0 = the left face) → play-plane x; y is already up
  const sprite = (k) => (opts.smear || !F(`${k}_ns`) ? k : `${k}_ns`);
  const M = () => MOVES[hero.move];
  const air = (f) => !f.w;
  function cur() {
    if (hero.phase === "move") return M().frames[hero.i];
    return { s: IDLE[hero.i].s, u: 0, w: "L", rest: true };
  }
  // where the body's middle is, in move units. The cross runs between the two walls, bowed upward; the jump up leaves
  // the wall and comes back to it higher, bowed outward.
  function pathAt(u) {
    const m = M(), x0 = F("coil").r[2] / 2;
    if (m.crosses) {
      const x1 = GAP - F("hands").r[2] / 2;
      return [x0 + (x1 - x0) * u, hero.base + m.rise * u + m.arc * Math.sin(Math.PI * u)];
    }
    return [x0 + m.out * Math.sin(Math.PI * u), hero.base + m.rise * Math.sin((Math.PI / 2) * u)];
  }

  // chained: off a landing, straight into the push-off (the wind-up is the landing itself)
  function jump(kind, chained = false) {
    hero.move = kind; hero.phase = "move"; hero.i = chained ? 1 : 0; hero.t = 0; hero.chain = chained;
    onFirst();
    onFrame();
  }
  // the wall he is on, or will be on once this move lands (true = right)
  const onRight = () => hero.mir !== (hero.phase === "move" && M().crosses);
  function want(tapRight) {
    const kind = tapRight === onRight() ? "hop" : "cross";
    if (hero.phase === "idle") return jump(kind);
    hero.queued = kind;    // one waiting (the last tap wins), taken as soon as he can push off
    // already on the far wall, in the frames after the landing: drop what can go now
    while (hero.i < M().frames.length - 1 && M().frames[hero.i].tail === "skip") hero.i++;
  }
  function onFrame() {
    const f = M().frames[hero.i];
    if (f.fx === "lift") spawnLift();
    if (f.fx === "trail") spawnTrail();
    if (f.fx === "land") spawnLand();
  }
  function advance() {
    if (hero.phase === "idle") { hero.i = (hero.i + 1) % IDLE.length; return; }
    const fr = M().frames;
    let n = hero.i + 1;
    if (hero.queued) while (n < fr.length && fr[n].tail === "skip") n++;
    if (n < fr.length) { hero.i = n; onFrame(); return; }
    // landed; after a cross he clings to the far wall, so the next move reads the other way round
    hero.base += M().rise; climbed += M().rise;
    if (M().crosses) hero.mir = !hero.mir;
    onClimb(climbed);
    if (hero.queued) { const k = hero.queued; hero.queued = null; jump(k, true); return; }
    hero.phase = "idle"; hero.i = 0;
  }
  function holdMs() {
    if (hero.phase !== "move") return IDLE[hero.i].ms;
    const f = M().frames[hero.i];
    if (hero.chain && hero.i === 1) return 26;          // the push-off of a chained move
    if (!hero.queued) return f.ms;
    if (air(f)) return f.ms * 0.55;                     // a tap mid-flight: on to the wall
    if (f.land) return Math.min(f.ms, 34);
    if (f.tail === "turn") return 22;
    return f.ms;
  }
  function tick(dt) {
    hero.t += dt;
    while (hero.t >= holdMs()) { hero.t -= holdMs(); advance(); }
    tickDust(dt);
  }

  // ---- dust: its own track, on the play plane, turned onto the wall it comes off ----
  const mx = (x) => (hero.mir ? GAP - x : x);      // a move x → the shaft, mirrored when the move runs right to left
  function spawnLift() {
    const right = hero.mir;                       // every move starts on its left wall; mirrored, that is the right
    const [x, y] = world(right ? GAP : 0, hero.base - 8);
    dust.push({ kind: "lift", i: 0, t: 0, x, y, rot: right ? -1 : 1, alpha: 1, n: 35, ms: () => LIFT_MS });
  }
  function spawnTrail() {
    const [px, py] = pathAt(M().frames[hero.i].u);
    const [x, y] = world(mx(px), py - 10);
    dust.push({ kind: "trail", i: 4, t: 0, x, y, rot: 0, alpha: 0.85, n: 20, ms: () => TRAIL_MS });
  }
  function spawnLand() {
    const right = hero.mir !== M().crosses;
    const [x, y] = world(right ? GAP : 0, hero.base + M().rise - 4);
    dust.push({ kind: "land", i: 0, t: 0, x, y, rot: right ? -1 : 1, alpha: 0.7, n: 7, ms: (i) => LAND_MS[i] });
  }
  function tickDust(dt) {
    for (const d of dust) {
      d.t += dt;
      while (d.i < d.n && d.t >= d.ms(d.i)) { d.t -= d.ms(d.i); d.i++; if (d.kind === "trail") d.y -= 0.4; }
    }
    dust = dust.filter((d) => d.i < d.n);
  }
  function drawDust(g) {
    for (const d of dust) {
      const f = F(`${d.kind}${d.i}`);
      if (!f) continue;
      const [sx, sy] = tower.project(d.x, d.y);
      g.save();
      g.globalAlpha = d.alpha;
      g.translate(Math.round(sx), Math.round(sy));
      // dust is drawn ground-up; on a wall its ground is the wall: a quarter turn, away from the wall
      if (d.rot) g.rotate((d.rot * Math.PI) / 2);
      const [cellW, groundY] = DUST_CELL[d.kind];
      g.drawImage(atlas, f.r[0], f.r[1], f.r[2], f.r[3], Math.round(f.o[0] - cellW / 2), Math.round(f.o[1] - groundY), f.r[2], f.r[3]);
      g.restore();
    }
  }

  // The walls narrow with the tower's perspective but the drawings never scale (pixel art is never resampled): a
  // frame touching a wall sits flush on that wall's face at its height; a frame in the air sits where its middle
  // falls between the two faces.
  function heroBox() {
    const k = cur(), f = F(sprite(k.s)), w = f.r[2], h = f.r[3];
    const [px, py] = k.rest ? [0, hero.base] : pathAt(k.u);
    const flip = !!k.m !== hero.mir;                 // drawn mirrored: within the move, and the whole move
    const wall = k.w ? (hero.mir ? (k.w === "L" ? "R" : "L") : k.w) : null;
    // sink (eva01's PAINT, 17 Dec, Marcos marked it on the wall: "Character should sit here."): on the painted walls he
    // climbs the wall's face, not the air beside it. Each wall's line moves sink art units into the wall, for the wall
    // frames and for the flights between them alike, and a wall frame centres his body on that line
    const [lx0, sy] = tower.project(-INNER, py), [rx0] = tower.project(INNER, py), lx = lx0 - sink, rx = rx0 + sink;
    const cx = flip ? w - 1 - f.c[0] : f.c[0];
    let x;
    const ct = flush && contact[sprite(k.s)];
    // the side of the drawing that faces the wall, in drawn columns (mirrored when the frame is drawn flipped)
    const inL = ct ? (flip ? w - 1 - ct[1] : ct[0]) : 0, inR = ct ? (flip ? w - 1 - ct[0] : ct[1]) : w - 1;
    if (sink && wall) x = (wall === "L" ? lx : rx) - (inL + inR) / 2;
    else if (wall === "L") x = lx - inL;
    else if (wall === "R") x = rx - 1 - inR;
    else x = lx + (mx(px) / GAP) * (rx - lx) - cx;
    const y = k.w ? sy - h / 2 : sy - f.c[1];
    return { f, x: snap(x), y: snap(y), w, h, flip };
  }
  function drawHero(g) {
    let b = heroBox();
    // hurt (a painted skin's own frame): drawn on the same middle, facing the way he faced
    if (opts.hurt && skin && SF.hurt) {
      const f = SF.hurt, w = f.r[2], h = f.r[3];
      b = { f, x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h, flip: b.flip };
    }
    g.save();
    if (b.flip) { g.translate(b.x + b.w, b.y); g.scale(-1, 1); }
    else g.translate(b.x, b.y);
    const s = b.f.src || b.f.r;
    g.drawImage(atlas, s[0], s[1], s[2], s[3], 0, 0, b.w, b.h);
    g.restore();
  }

  function draw(g) {
    if (opts.dust) drawDust(g);
    drawHero(g);
  }
  // the camera's goal: the climb's middle at CAM of the screen's height from the top. Solved as a height above the
  // camera (k) from where the camera really is, so the goal depends on him alone, never on the camera's own rounding
  // (16 Dec, Marcos: "whole screen jitters": it did, a pixel back and forth at rest, chasing its own rounded self)
  function camGoal(camY, CAM) {
    const cy = tower.camera.position.y;
    let k = hero.base + 28 - camY;
    for (let n = 0; n < 6; n++) {
      const [, sy, sc] = tower.project(0, cy + k);
      k += (sy - H * CAM) / Math.max(0.2, sc);
    }
    const goal = hero.base + 28 - k;
    return Number.isFinite(goal) ? goal : camY;   // a view not yet placed: hold
  }
  return { hero, opts, ready, want, tick, draw, camGoal, advance, jump, onRight, cur, M, box: heroBox, dust: () => dust.length, tickDust };
}
