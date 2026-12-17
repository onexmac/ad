// The tower in zones (17 Dec): Marcos kept 01 Fog and 06 Fusion from the six Weave looks, with our ninja, and asked
// for the backdrop to change as he climbs, through those two and a few like them, with weather and the time of day
// moving. Six zones, one after another up the tower, then round again:
//
//   FOG shore by day → DRIZZLE in the ruins → golden HAZE in the afternoon → EMBER dusk → MOON night → DAWN over the clouds
//
// Each zone is a far plate (sky and the distance, nearly still) and a mid plate (nearer ruins, sliding at a third of
// the climb), both cut from Weave's plates by scripts/ninja-tower/zones/cut.py; the play walls wear one of two Weave
// faces (concrete, stone) that change with the zone at a height in the tower, as a real tower's would. Between
// zones the plates cross by an ordered dither, a pixel at a time, never a blend. The weather and the light are drawn
// here: fog banks, rain, wind, dust, embers, light shafts, a flash in the drizzle, and a grade on everything in front
// (walls, pikes, the ninja) so they stand in each zone's light. The weather also moves by itself over time: the rain
// comes and goes, the wind turns, the fog thickens and thins.
import far1 from "./zones/far1.png";
import far2 from "./zones/far2.png";
import far3 from "./zones/far3.png";
import far4 from "./zones/far4.png";
import far5 from "./zones/far5.png";
import far6 from "./zones/far6.png";
import mid1 from "./zones/mid1.png";
import mid2 from "./zones/mid2.png";
import mid3 from "./zones/mid3.png";
import mid4 from "./zones/mid4.png";
import mid5 from "./zones/mid5.png";
import mid6 from "./zones/mid6.png";
import wallA from "./zones/wallA.png";
import wallB from "./zones/wallB.png";

export const ZONE_H = 2000;     // world units a zone lasts (about 33 moves)
const BLEND = 640;              // the last stretch of a zone, where the next one dithers in
const MID_F = 0.32;             // the mid plate's share of the climb
const FAR_RUN = 0.022;          // the far plate's
const WALL_TILE = 160;          // wall rows per tile; a tile takes its face from the zone its bottom is in

// grade: what the walls, pikes and ninja lean toward (colour, how far) and how much darker they go
// fog: banks of mist (colour, amount); rain: base amount; wet: how much the weather swings over time
// motes: dust | embers | none; shafts: sun beams; birds; flash: lightning now and then; stars: twinkles
export const ZONES = [
  { name: "FOG", far: far1, mid: mid1, wall: 0, tint: [196, 218, 210], tintA: 0.22, dark: 0, fog: [214, 228, 222], fogA: 0.42, rain: 0, wet: 0.35, motes: null, shafts: 0, birds: 1 },
  { name: "DRIZZLE", far: far2, mid: mid2, wall: 0, tint: [132, 150, 156], tintA: 0.26, dark: 0.12, fog: [150, 166, 170], fogA: 0.5, rain: 0.7, wet: 0.6, motes: "debris", shafts: 0, flash: 1 },
  { name: "HAZE", far: far3, mid: mid3, wall: 1, tint: [255, 214, 150], tintA: 0.14, dark: 0.04, fog: [176, 190, 214], fogA: 0.24, rain: 0, wet: 0.15, motes: "dust", shafts: 1 },
  { name: "EMBER", far: far4, mid: mid4, wall: 1, tint: [236, 112, 70], tintA: 0.2, dark: 0.18, fog: [98, 96, 120], fogA: 0.22, rain: 0, wet: 0.1, motes: "embers", shafts: 0 },
  { name: "MOON", far: far5, mid: mid5, wall: 1, tint: [40, 60, 112], tintA: 0.42, dark: 0.3, fog: [44, 58, 92], fogA: 0.3, rain: 0, wet: 0.4, motes: null, shafts: 0, stars: 1 },
  { name: "DAWN", far: far6, mid: mid6, wall: 0, tint: [250, 196, 184], tintA: 0.2, dark: 0, fog: [250, 220, 210], fogA: 0.3, rain: 0, wet: 0.1, motes: null, shafts: 0, birds: 1 },
];

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const mixC = (a, b, t) => a.map((v, i) => Math.round(mix(v, b[i], t)));
function loadImg(src) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; }); }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function makeZoneTower({ W, H, INNER, S = 0.9 }) {
  const EDGE = Math.round(INNER * S);          // the play walls' inner edges, pixels from the middle
  const camera = { position: { y: 0 } };
  let off = 0, camY = 0, lastCam = 0;
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return [c, g]; };

  // ---- the art, loaded once; the walls as a seamless strip (the face, then the face upside down) ----
  let art = null;
  const ready = Promise.all(ZONES.flatMap((z) => [loadImg(z.far), loadImg(z.mid)]).concat([loadImg(wallA), loadImg(wallB)])).then((ims) => {
    const walls = ims.slice(12).map((im) => {
      const [c, g] = mk(im.width, im.height * 2);
      g.drawImage(im, 0, 0); g.save(); g.translate(0, im.height * 2); g.scale(1, -1); g.drawImage(im, 0, 0); g.restore();
      return c;
    });
    // each mid plate fades out at its own top and bottom by the same dither, so its repeats meet in thin air
    const mids = ZONES.map((_, i) => {
      const im = ims[i * 2 + 1], [c, g] = mk(im.width, im.height);
      g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, im.width, im.height), F = 34;
      for (let y = 0; y < im.height; y++) {
        const e = Math.min(y, im.height - 1 - y); if (e >= F) continue;
        for (let x = 0; x < im.width; x++) if (BAYER[y & 3][x & 3] / 16 >= e / F) d.data[(y * im.width + x) * 4 + 3] = 0;
      }
      g.putImageData(d, 0, 0);
      return c;
    });
    art = { fars: ZONES.map((_, i) => ims[i * 2]), mids, walls };
  });

  // ---- the dither masks: level k lets through the pixels whose Bayer step is below k of 16 ----
  const masks = [];
  for (let k = 0; k <= 16; k++) {
    const [c, g] = mk(W, H); const d = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (BAYER[y & 3][x & 3] < k) d.data[(y * W + x) * 4 + 3] = 255;
    g.putImageData(d, 0, 0); masks.push(c);
  }
  const [lay, lg] = mk(W, H);     // a scratch layer, for whatever has to go through a mask
  const [fg, fgg] = mk(W, H);     // what stands in front (walls, pikes, ninja), drawn here to be graded

  // where we are: this zone, the next, how far into the blend; and the zone of any height in the tower
  const zoneOf = (y) => ((Math.floor(y / ZONE_H) % ZONES.length) + ZONES.length) % ZONES.length;
  function where(y) {
    const i = zoneOf(y), into = y - Math.floor(y / ZONE_H) * ZONE_H;
    return { i, j: (i + 1) % ZONES.length, b: smooth(Math.max(0, Math.min(1, (into - (ZONE_H - BLEND)) / BLEND))), into };
  }

  // ---- back to front ----
  function drawFar(g, k, into, alphaMask) {
    const im = art.fars[k], slack = Math.max(0, im.height - H);
    const y = H - im.height + Math.max(0, Math.min(slack, Math.round(into * S * FAR_RUN)));      // sinks as he climbs, from bottom-aligned
    const x = Math.round((W - im.width) / 2);
    if (alphaMask == null) { g.drawImage(im, x, y); return; }
    lg.globalCompositeOperation = "copy"; lg.drawImage(im, x, y);
    lg.globalCompositeOperation = "destination-in"; lg.drawImage(alphaMask, 0, 0);
    lg.globalCompositeOperation = "source-over"; g.drawImage(lay, 0, 0);
  }
  function drawMid(g, k, mask, keep) {
    const im = art.mids[k], h = im.height, o = Math.round(off * MID_F), x = Math.round((W - im.width) / 2);
    lg.globalCompositeOperation = "source-over"; lg.clearRect(0, 0, W, H);
    for (let t = Math.floor(o / h); t <= Math.floor((o + H) / h); t++) {
      // every other repeat mirrored sideways, so the same ruin never stands straight above itself
      if (t & 1) { lg.save(); lg.translate(W, 0); lg.scale(-1, 1); lg.drawImage(im, W - x - im.width, H - (t + 1) * h + o); lg.restore(); }
      else lg.drawImage(im, x, H - (t + 1) * h + o);
    }
    if (mask) { lg.globalCompositeOperation = keep ? "destination-in" : "destination-out"; lg.drawImage(mask, 0, 0); lg.globalCompositeOperation = "source-over"; }
    g.drawImage(lay, 0, 0);
  }
  function drawWalls(g) {
    // tiles of WALL_TILE rows, fixed to the tower: tile n covers climb pixels [n·T, n·T+T)
    const T = WALL_TILE, wl = Math.floor(W / 2) - EDGE, xr = Math.floor(W / 2) + EDGE;
    for (let n = Math.floor(off / T); n <= Math.floor((off + H) / T); n++) {
      const face = art.walls[ZONES[zoneOf((n * T) / S)].wall], ph = face.height;
      const sy = (((n * T) % ph) + ph) % ph, top = H - (n + 1) * T + off;
      const part = (dy, srcY, h) => {
        g.drawImage(face, face.width - wl, srcY, wl, h, 0, top + dy, wl, h);              // left wall: the face's right side
        g.drawImage(face, 0, srcY, W - xr, h, xr, top + dy, W - xr, h);                   // right wall: its left side
      };
      // the tile's rows of the strip, read bottom up so the tower climbs through the face: wrap at the strip's end
      const src = ph - sy - T;
      if (src >= 0) part(0, src, T); else { part(0, ph + src, -src); part(-src, 0, T + src); }
      // a ledge where the face changes: the tower is built of something else from here up
      const below = ZONES[zoneOf(((n - 1) * T) / S)].wall, here = ZONES[zoneOf((n * T) / S)].wall;
      if (below !== here) {
        g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, top + T - 3, wl, 3); g.fillRect(xr, top + T - 3, W - xr, 3);
        g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, top + T - 4, wl, 1); g.fillRect(xr, top + T - 4, W - xr, 1);
      }
    }
    // the inner edges: a lit rim on the corner, then the face turning away into shade
    g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(wl - 1, 0, 1, H); g.fillRect(xr, 0, 1, H);
    for (let d = 0; d < 5; d++) {
      g.fillStyle = `rgba(0,0,0,${0.32 - d * 0.06})`;
      g.fillRect(wl - 2 - d, 0, 1, H); g.fillRect(xr + 1 + d, 0, 1, H);
    }
  }

  // ---- the weather: particles in screen space, with the climb added so they stay in the world ----
  const R = rng(17);
  const drops = Array.from({ length: 220 }, () => ({ x: R() * W, y: R() * H, v: 300 + R() * 160, l: 5 + R() * 6, on: R() }));
  const motes = Array.from({ length: 60 }, () => ({ x: R() * W, y: R() * H, p: R() * 6.28, s: 0.5 + R(), on: R() }));
  const birds = Array.from({ length: 7 }, (_, k) => ({ x: R() * W, y: 40 + R() * H * 0.4, v: 8 + R() * 10, p: R() * 6.28, k }));
  const banks = Array.from({ length: 5 }, (_, k) => ({ y: (k / 5) * 900, x: R() * 400, h: 26 + R() * 40, v: 3 + R() * 6 }));
  let time = 0, flash = 0, nextFlash = 6;
  const wx = (t) => Math.sin(t * 0.13) * 0.6 + Math.sin(t * 0.031 + 1) * 0.4;          // the wind: −1 … 1
  const front = (t) => 0.5 + 0.35 * Math.sin(t * 0.045) + 0.15 * Math.sin(t * 0.17 + 2);  // the weather's swing: 0 … 1

  // the current zone's settings, blended into the next's
  function now() {
    const { i, j, b } = where(camY), A = ZONES[i], B = ZONES[j], f = front(time);
    const v = (k) => mix(A[k] || 0, B[k] || 0, b);
    const wet = v("wet");
    return {
      A, B, b, i, j,
      tint: mixC(A.tint, B.tint, b), tintA: v("tintA"), dark: v("dark"),
      fog: mixC(A.fog, B.fog, b), fogA: v("fogA") * (1 - wet * 0.5 + wet * f),
      rain: Math.max(0, v("rain") * (0.5 + f) + (wet > 0.3 ? Math.max(0, f - 0.78) * 2.5 * wet : 0)),   // a shower now and then
      dust: (A.motes === "dust" ? 1 - b : 0) + (B.motes === "dust" ? b : 0),
      embers: (A.motes === "embers" ? 1 - b : 0) + (B.motes === "embers" ? b : 0),
      debris: (A.motes === "debris" ? 1 - b : 0) + (B.motes === "debris" ? b : 0),
      shafts: v("shafts"), birds: v("birds"), stars: v("stars"), flashy: v("flash"), wind: wx(time),
    };
  }

  return {
    camera, ready, zones: ZONES,
    get zone() { return where(camY); },
    setPalette() {},
    frame(y) { camY = y; off = Math.round(y * S); camera.position.y = off / S; },
    project(x, y) { return [W / 2 + x * S, H - (y * S - off), S]; },

    // behind everything: the zone's far and mid plates, the next zone's dithering in over them
    drawBack(g) {
      if (!art) { g.fillStyle = "#cfe0da"; g.fillRect(0, 0, W, H); return; }
      const { i, j, b, into } = where(camY), k = Math.round(b * 16);
      drawFar(g, i, into);
      if (k > 0) drawFar(g, j, into - ZONE_H, masks[k]);
      // the fog banks behind the ruins: the far distance never quite clear
      const n = now();
      drawBanks(g, n, 0.6, 0.55);
      if (k < 16) drawMid(g, i, k > 0 ? masks[k] : null, false);
      if (k > 0) drawMid(g, j, masks[k], true);
      // and the air between the ruins and the walls: the mid plates sit back in the zone's own mist
      g.fillStyle = `rgba(${n.fog},${(0.16 + n.fogA * 0.3).toFixed(3)})`; g.fillRect(0, 0, W, H);
    },

    // the front: walls, then whatever the lab draws in front (pikes, the ninja, the floor) through draw(fgg), graded
    // to the zone's light, then the weather over it all
    drawFront(g, dt, drawMore) {
      if (!art) return;
      time += dt;
      const n = now();
      fgg.clearRect(0, 0, W, H);
      drawWalls(fgg);
      drawMore(fgg);
      fgg.globalCompositeOperation = "source-atop";
      fgg.fillStyle = `rgba(${n.tint},${n.tintA.toFixed(3)})`; fgg.fillRect(0, 0, W, H);
      if (n.dark > 0) { fgg.fillStyle = `rgba(4,6,14,${n.dark.toFixed(3)})`; fgg.fillRect(0, 0, W, H); }
      fgg.globalCompositeOperation = "source-over";
      g.drawImage(fg, 0, 0);
      drawWeather(g, n, dt);
    },
  };

  function drawBanks(g, n, depth, amt) {
    const o = off * depth;
    for (const bk of banks) {
      bk.x += (bk.v + n.wind * 10) * 0.016;
      let y = Math.round(H - ((bk.y - o) % 900 + 900) % 900 + 200);
      if (y < -bk.h || y > H + bk.h) continue;
      for (let r = 0; r < bk.h; r++) {
        const e = 1 - Math.abs(r - bk.h / 2) / (bk.h / 2);
        const a = n.fogA * amt * e * (0.7 + 0.3 * Math.sin((bk.x + r * 7) * 0.02));
        if (a < 0.01) continue;
        g.fillStyle = `rgba(${n.fog},${a.toFixed(3)})`; g.fillRect(0, y + r - Math.round(bk.h / 2), W, 1);
      }
    }
  }

  function drawWeather(g, n, dt) {
    const climb = (off - lastCam); lastCam = off;   // pixels the walls moved this frame: particles ride the world
    // the mist in front, low and thin
    drawBanks(g, n, 1.25, 0.35);
    // light shafts: two slanting beams breathing slowly (the haze)
    if (n.shafts > 0.02) {
      g.save(); g.globalCompositeOperation = "lighter";
      for (let s = 0; s < 3; s++) {
        const a = n.shafts * (0.035 + 0.025 * Math.sin(time * 0.4 + s * 2));
        g.fillStyle = `rgba(255,214,150,${a.toFixed(3)})`;
        const x = -40 + s * 70 + Math.sin(time * 0.05 + s) * 10;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26 + s * 6, 0); g.lineTo(x + 150 + s * 20, H); g.lineTo(x + 90, H); g.fill();
      }
      g.restore();
    }
    // rain: thin slanted streaks, faster than the climb
    if (n.rain > 0.02) {
      const N = Math.min(drops.length, Math.round(drops.length * Math.min(1, n.rain)));
      const sl = n.wind * 0.35;
      g.fillStyle = `rgba(220,232,240,${(0.35 + 0.25 * Math.min(1, n.rain)).toFixed(2)})`;
      for (let k = 0; k < N; k++) {
        const d = drops[k];
        d.y += d.v * dt + climb; d.x += d.v * sl * dt;
        if (d.y > H + 12) { d.y = -12 - Math.random() * 40; d.x = Math.random() * (W + 60) - 30; }
        if (d.x < -20) d.x += W + 40; if (d.x > W + 20) d.x -= W + 40;
        for (let s = 0; s < d.l; s++) g.fillRect(Math.round(d.x - sl * s), Math.round(d.y - s), 1, 1);
      }
    }
    // dust in the light (drifting, catching the sun), embers (rising, flickering), debris (blown across)
    for (const m of motes) {
      if (n.dust > 0.02 && m.on < n.dust) {
        m.x += (Math.sin(time * 0.3 + m.p) * 4 + n.wind * 6) * dt; m.y += (Math.cos(time * 0.2 + m.p) * 3) * dt + climb * 0.6;
        const a = 0.35 + 0.35 * Math.sin(time * 1.5 + m.p);
        g.fillStyle = `rgba(255,226,170,${a.toFixed(2)})`; g.fillRect(Math.round(wrapX(m)), Math.round(wrapY(m)), 1, 1);
      }
      if (n.embers > 0.02 && m.on < n.embers) {
        m.y -= (14 + m.s * 16) * dt - climb; m.x += (Math.sin(time * 1.3 + m.p) * 10 + n.wind * 8) * dt;
        const a = 0.5 + 0.5 * Math.sin(time * 6 + m.p * 3);
        g.fillStyle = a > 0.6 ? "#ffd27a" : "#e2582e"; g.fillRect(Math.round(wrapX(m)), Math.round(wrapY(m)), 1, 1);
      }
      if (n.debris > 0.02 && m.on < n.debris * 0.5) {
        m.x += (40 + m.s * 40) * (n.wind >= 0 ? 1 : -1) * Math.max(0.3, Math.abs(n.wind)) * dt;
        m.y += (Math.sin(time * 2 + m.p) * 18 + 6) * dt + climb;
        g.fillStyle = "rgba(70,78,74,.8)"; g.fillRect(Math.round(wrapX(m)), Math.round(wrapY(m)), Math.sin(time * 5 + m.p) > 0 ? 2 : 1, 1);
      }
    }
    // birds far off: a flapping tick, crossing slowly
    if (n.birds > 0.02) for (const b of birds) {
      if (b.k / birds.length > n.birds) continue;
      b.x += b.v * dt * (n.wind >= 0 ? 1 : -1); b.y += climb * 0.1;
      if (b.x > W + 10) b.x = -10; if (b.x < -10) b.x = W + 10; if (b.y > H) b.y -= H * 0.5;
      const up = Math.sin(time * 9 + b.p) > 0, x = Math.round(b.x), y = Math.round(b.y);
      g.fillStyle = "rgba(48,60,62,.75)";
      g.fillRect(x, y, 1, 1); g.fillRect(x - 1, y - (up ? 1 : 0), 1, 1); g.fillRect(x + 1, y - (up ? 1 : 0), 1, 1);
      g.fillRect(x - 2, y - (up ? 2 : 0), 1, 1); g.fillRect(x + 2, y - (up ? 2 : 0), 1, 1);
    }
    // a few stars that twinkle (the night)
    if (n.stars > 0.02) for (let k = 0; k < 14; k++) {
      const x = Math.floor((k * 97.3) % W), y = Math.floor((k * 53.7) % (H * 0.4));
      if (Math.sin(time * (1 + k * 0.3) + k) > 0.6) { g.fillStyle = `rgba(220,228,255,${(0.8 * n.stars).toFixed(2)})`; g.fillRect(x, y, 1, 1); }
    }
    // lightning in the drizzle, now and then: a white flash, a second one right after
    if (n.flashy > 0.3) {
      nextFlash -= dt;
      if (nextFlash <= 0) { flash = 1; nextFlash = 9 + Math.random() * 14; }
    }
    if (flash > 0) {
      const a = flash > 0.7 ? 0.32 : flash > 0.45 ? 0 : flash > 0.3 ? 0.22 : 0.06;
      if (a) { g.fillStyle = `rgba(236,244,255,${a})`; g.fillRect(0, 0, W, H); }
      flash -= dt * 2.2;
    }
  }
  function wrapX(m) { m.x = ((m.x % (W + 4)) + W + 4) % (W + 4); return m.x - 2; }
  function wrapY(m) { m.y = ((m.y % (H + 4)) + H + 4) % (H + 4); return m.y - 2; }
}
