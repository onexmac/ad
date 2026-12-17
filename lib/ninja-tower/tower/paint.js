// The painted tower (eva01's PAINT view, 17 Dec). Marcos: "rework the character, and add a tad more color to those 4
// backgrounds. More like this. Let's go away from pixel art." Weave repainted looks 15–18 (Snow, Market, Windmills,
// Shrine) as flat cel-shaded illustration: ink lines, flat colour, a hard shadow tone, much more colour. No palette and
// no pixel grid: the canvas runs at the screen's own pixels and everything is drawn in art units on a scaled context.
//
// Each painting gives two layers. The middle is the far plate: drawn to cover the screen, a little larger than the
// shaft, it slides from its bottom to its top as he climbs the zone (he looks up as he goes). The side strips are the
// walls: cut just inside the painting's own wall edge, set on the game's wall line, stacked up the climb at 1:1 with a
// soft overlap where one strip meets the next, so the stone runs on without a seam. Zones follow Marcos's loop:
// Snow → Market → Windmills → Shrine → Snow. Where one meets the next, the next zone's sky comes down from the top
// and its walls take over a strip at a time (each strip's top fades out over the one above). The drawn transitions
// he asked for (snow → thaw → market…) are still to be painted; these soft hand-offs hold their place.
import snow from "../lab/paint/snow.jpg";
import market from "../lab/paint/market.jpg";
import windmill from "../lab/paint/windmill.jpg";
import shrine from "../lab/paint/shrine.jpg";

export const PAINT_H = 2000;          // world units a zone lasts
const BLEND = 700;                    // the last stretch of a zone, where the next comes in
const EDGE = 0.175;                   // where each strip is cut, as a share of the painting's width (its walls end ~0.18)
const OVER = 0.16;                    // how much of a strip the next one above overlaps, fading in
export const PAINT_ZONES = [
  { name: "SNOW", src: snow, ink: "#25303f", w: { snow: 1 } },
  { name: "MARKET", src: market, ink: "#2d2430", w: { rain: 1, steam: 1 } },
  { name: "WINDMILLS", src: windmill, ink: "#24313a", w: { paper: 1, birds: 1 } },
  { name: "SHRINE", src: shrine, ink: "#263127", w: { leaves: 1, shafts: 1 } },
];

const smooth = (t) => t * t * (3 - 2 * t);
function hash(i) { let t = Math.imul(i | 0, 0x9e3779b1); t ^= t >>> 16; t = Math.imul(t, 0x85ebca6b); t ^= t >>> 13; return (t >>> 0) / 4294967296; }
function loadImg(src) { return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = src; }); }

export function makePaintTower({ W, H, INNER, S = 0.9, dev = 1 }) {
  const camera = { position: { y: 0 } };
  let off = 0, camY = 0, lastOff = 0, t = 0;
  const lx = W / 2 - INNER * S, rx = W / 2 + INNER * S;   // the walls' lines on screen
  const art = [];
  // one scratch canvas, the screen's size in device pixels, for the next zone's sky coming down under a soft edge
  const tmp = document.createElement("canvas"); tmp.width = Math.ceil(W * dev); tmp.height = Math.ceil(H * dev);
  const tg = tmp.getContext("2d");

  // a wall strip, ready to stack: the painting's side, its top OVER faded to clear so it lays over the strip above
  function strip(im, right) {
    const sw = Math.round(im.width * EDGE), c = document.createElement("canvas");
    c.width = sw; c.height = im.height;
    const g = c.getContext("2d");
    g.drawImage(im, right ? im.width - sw : 0, 0, sw, im.height, 0, 0, sw, im.height);
    g.globalCompositeOperation = "destination-in";
    // one fill over the whole strip: destination-in clears whatever a fill leaves out
    const gr = g.createLinearGradient(0, 0, 0, im.height);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(OVER, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = gr; g.fillRect(0, 0, sw, im.height);
    return c;
  }
  const ready = Promise.all(PAINT_ZONES.map((z) => loadImg(z.src))).then((ims) => {
    ims.forEach((im, i) => art.push({ im, L: strip(im, false), R: strip(im, true) }));
  });

  function zone() {
    const n = Math.max(0, camY) / PAINT_H, i = Math.floor(n) % PAINT_ZONES.length, into = (Math.max(0, camY) % PAINT_H);
    return { i, j: (i + 1) % PAINT_ZONES.length, b: smooth(Math.max(0, Math.min(1, (into - (PAINT_H - BLEND)) / BLEND))), into };
  }

  // ---- the far plate: covers the screen and the shaft with room to slide; bottom at the zone's start, top at its end
  function farRect(im, into) {
    const k = Math.max((H * 1.12) / im.height, (2 * INNER * S + 120) / (im.width * (1 - 2 * EDGE)), W / im.width);
    const w = im.width * k, h = im.height * k, slack = h - H;
    return [W / 2 - w / 2, -slack + slack * Math.min(1, Math.max(0, into / PAINT_H)), w, h];
  }
  function drawBack(g) {
    const z = zone();
    const a = art[z.i], [x, y, w, h] = farRect(a.im, z.into);
    g.drawImage(a.im, x, y, w, h);
    if (z.b > 0) {
      // the next sky comes down from the top under a soft, tall edge
      const n = art[z.j], [nx, ny, nw, nh] = farRect(n.im, 0);
      tg.setTransform(dev, 0, 0, dev, 0, 0);
      tg.globalCompositeOperation = "source-over";
      tg.clearRect(0, 0, W, H);
      tg.drawImage(n.im, nx, ny, nw, nh);
      tg.globalCompositeOperation = "destination-in";
      const e = -0.45 * H + z.b * 1.9 * H, gr = tg.createLinearGradient(0, e - 0.45 * H, 0, e + 0.45 * H);
      gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tmp, 0, 0); g.restore();
    }
  }

  // ---- the walls: strips stacked from the bottom of the screen up, each zone's where its height falls ----
  function drawWalls(g) {
    const im0 = art[0].im, sw0 = Math.round(im0.width * EDGE);
    const k = Math.max(W / im0.width, (lx + 2) / sw0);          // strip pixels → art units
    const sh = im0.height * k, step = sh * (1 - OVER);
    const base = off;                                              // world height of the screen's bottom, in art units
    const n0 = Math.floor((base - sh) / step), n1 = Math.ceil((base + H) / step);
    // top down: each strip's faded top lays over the bottom of the one above it
    for (let n = n1; n >= n0; n--) {
      const y0 = n * step;                                         // its bottom, art units up from the climb's start
      const zi = Math.floor(Math.max(0, (y0 + sh * 0.5) / S) / PAINT_H) % PAINT_ZONES.length;
      const a = art[zi], top = H - (y0 + sh - base);
      g.drawImage(a.L, lx - a.L.width * k, top, a.L.width * k, sh);
      g.drawImage(a.R, rx, top, a.R.width * k, sh);
    }
    // the walls' own edge: the ink line the painting drew, which the cut left behind, and a little shade on the face
    const z = zone(), ink = PAINT_ZONES[z.i].ink;
    g.fillStyle = "rgba(10,14,24,.18)";
    g.fillRect(lx - 3, 0, 3, H); g.fillRect(rx, 0, 3, H);
    g.fillStyle = ink;
    g.fillRect(lx - 0.9, 0, 0.9, H); g.fillRect(rx, 0, 0.9, H);
  }

  // ---- weather, soft and round: each zone its own, mixed by the hand-off ----
  const P = [];
  for (let i = 0; i < 140; i++) P.push({ x: hash(i * 3 + 1) * W, y: hash(i * 7 + 2) * H, s: hash(i * 11 + 3), p: hash(i * 13 + 4) * 6.28 });
  function mix(key) {
    const z = zone(), a = PAINT_ZONES[z.i].w[key] || 0, b = PAINT_ZONES[z.j].w[key] || 0;
    return a * (1 - z.b) + b * z.b;
  }
  function weather(g, dt) {
    t += dt;
    const climb = off - lastOff; lastOff = off;
    const sn = mix("snow"), rn = mix("rain"), st = mix("steam"), pa = mix("paper"), bi = mix("birds"), le = mix("leaves"), sh = mix("shafts");
    // particles ride the world as he climbs, at their own depth
    for (const q of P) {
      const d = 0.4 + q.s * 0.8;
      q.y += climb * d;
      if (q.y > H + 10) { q.y -= H + 20; q.x = Math.random() * W; }
      if (q.y < -10) q.y += H + 20;
    }
    g.save();
    if (sh > 0) {
      // morning shafts through the shrine: wide soft beams, screened over everything behind
      g.globalCompositeOperation = "screen";
      for (let i = 0; i < 3; i++) {
        const x = W * (0.25 + i * 0.28) + Math.sin(t * 0.2 + i) * 8, gr = g.createLinearGradient(x, 0, x - 90, H);
        gr.addColorStop(0, `rgba(255,236,190,${0.16 * sh})`); gr.addColorStop(1, "rgba(255,236,190,0)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x + 14, 0); g.lineTo(x - 70, H); g.lineTo(x - 120, H); g.fill();
      }
      g.globalCompositeOperation = "source-over";
    }
    P.forEach((q, i) => {
      if (sn > 0 && i < 120) {
        q.y += (10 + q.s * 18) * dt; q.x += Math.sin(t * 0.9 + q.p) * 6 * dt + 3 * dt;
        g.globalAlpha = sn * (0.55 + q.s * 0.45); g.fillStyle = "#ffffff";
        g.beginPath(); g.arc(q.x % W, q.y, 0.5 + q.s * 1.3, 0, 6.28); g.fill();
      }
      if (rn > 0 && i < 70) {
        // a sunlit shower: thin warm streaks, slanting
        q.y += (220 + q.s * 120) * dt; q.x -= 40 * dt; if (q.x < 0) q.x += W;
        g.globalAlpha = rn * (0.25 + q.s * 0.3); g.strokeStyle = "#fff3dc"; g.lineWidth = 0.6;
        g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 2, q.y - 8 - q.s * 5); g.stroke();
      }
      if (le > 0 && i < 26) {
        q.y += (14 + q.s * 12) * dt; q.x += (Math.sin(t * 1.3 + q.p) * 18 + 6) * dt; if (q.x > W) q.x -= W;
        g.globalAlpha = le; g.fillStyle = i % 3 ? "#e98a3a" : "#7fb34a";
        g.save(); g.translate(q.x, q.y); g.rotate(t * 2 + q.p); g.beginPath(); g.ellipse(0, 0, 2.2, 1.1, 0, 0, 6.28); g.fill(); g.restore();
      }
      if (pa > 0 && i < 14) {
        // loose paper and leaves on the wind, across the shaft
        q.x += (60 + q.s * 50) * dt; q.y += Math.sin(t * 2 + q.p) * 12 * dt; if (q.x > W + 6) { q.x = -6; q.y = Math.random() * H; }
        g.globalAlpha = pa; g.fillStyle = i % 4 ? "#f6efdc" : "#9cc35a"; g.strokeStyle = "rgba(40,40,50,.6)"; g.lineWidth = 0.4;
        g.save(); g.translate(q.x, q.y); g.rotate(Math.sin(t * 3 + q.p) * 1.2); g.scale(1, Math.abs(Math.sin(t * 4 + q.p)) * 0.8 + 0.2);
        g.fillRect(-2.5, -1.8, 5, 3.6); g.strokeRect(-2.5, -1.8, 5, 3.6); g.restore();
      }
    });
    if (st > 0) {
      // steam off the market's stalls, rising on the walls' feet
      for (let i = 0; i < 5; i++) {
        const x = lx + 14 + (i * 37) % (rx - lx - 28), ph = (t * 0.25 + i * 0.37) % 1, y = H * (0.95 - ph * 0.5);
        g.globalAlpha = st * 0.22 * Math.sin(ph * 3.14); g.fillStyle = "#fff6ea";
        g.beginPath(); g.arc(x + Math.sin(t + i) * 4, y, 5 + ph * 12, 0, 6.28); g.fill();
      }
    }
    if (bi > 0) {
      g.globalAlpha = bi * 0.8; g.strokeStyle = "#2b3440"; g.lineWidth = 0.7;
      for (let i = 0; i < 6; i++) {
        const x = ((t * 14 + i * 47) % (W + 40)) - 20, y = H * 0.22 + Math.sin(i * 2.1) * 30 + Math.sin(t + i) * 3, f = Math.sin(t * 9 + i) * 1.6;
        g.beginPath(); g.moveTo(x - 3, y - f); g.quadraticCurveTo(x - 1, y - 0.5, x, y); g.quadraticCurveTo(x + 1, y - 0.5, x + 3, y - f); g.stroke();
      }
    }
    g.restore();
  }

  return {
    camera, ready, zones: PAINT_ZONES,
    get zone() { return zone(); },
    setPalette() {},
    frame(y) { camY = y; off = y * S; camera.position.y = y; },
    project(x, y) { return [W / 2 + x * S, H - (y * S - off), S]; },
    drawBack,
    // walls, then whatever the lab puts on them (the pikes, the ninja), then the weather in front
    drawFront(g, dt, drawMore) { drawWalls(g); drawMore(g); weather(g, dt); },
  };
}
