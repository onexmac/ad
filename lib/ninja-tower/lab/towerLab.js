// eva01, the tower bench: the shaft from style frame 7 as a real 3D scene, climbed forever and drawn through the
// pixelizer at the title screen's pixel size (270 × 480). The camera looks up: flat at the bottom, converging at the
// top. Floating rocks past the canyon carry the endless parallax. The pikes sit on the play plane where the game puts
// them, projected through the same camera. Bench tools: climb speed, each rule on and off, the tilt, and frame 7 to
// flip against, our ninja to climb it (NINJA), and the same tower in 2D parallax (2D/3D, 17 Dec). Opens on the zones
// (zones.js, 17 Dec): Weave's plates changing as he climbs, with weather and the time of day; ZN skips to the next one.
// The view button runs PAINT → ZONE → 2D → 3D. PAINT (17 Dec, Marcos: "Let's go away from pixel art") opens it: the
// painted tower (paint.js) and the painted ninja, at the screen's own pixels on a canvas of their own (.tl-hd).
// Nothing here ships; the tower, the pixelizer and the palette are the pieces that will.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import { PIKE_SETS, PIKE_SIZES } from "../tower/pikes.js";
import { REAL_PIKES, REAL_PAL } from "../tower/realPikes.js";
import { makeNinja, CAM } from "./ninja.js";
import { makeFlatTower } from "../tower/flat.js";
import { makeZoneTower, ZONE_H } from "../tower/zones.js";
import { makePaintTower, PAINT_H } from "../tower/paint.js";
import heroUrl from "./paint/hero.png";
import HERO from "./paint/hero.json";
import { artSize, fitStage } from "./screen.js";
import ref7 from "./ref7.png";

let W = 270, H = 480;   // the art canvas: about 270 across, as tall as the screen allows (screen.js)
const INNER = 100, STEP = 40;   // a row every 40: the sets stand about 35 tall
const SPEEDS = [0, 0.5, 1, 2, 4, 8, 16, 32];
const TILTS = [30, 22, 38, 14];

function hash(i) { let t = Math.imul(i | 0, 0x9e3779b1); t ^= t >>> 16; t = Math.imul(t, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); t ^= t >>> 16; return (t >>> 0) / 4294967296; }

export function mountTowerLab(root) {
  ({ W, H } = artSize());
  root.innerHTML = `
  <div class="tl">
    <div class="tl-stage"><canvas class="tl-gl"></canvas><canvas class="tl-fx"></canvas><canvas class="tl-hd"></canvas><img class="tl-ref" alt=""></div>
    <div class="tl-hud"><i class="tl-hit"></i><i class="tl-z"></i><span class="tl-h">0</span><i>steps</i></div>
    <nav class="tl-bar">
      <button data-k="view" class="on">PAINT</button>
      <button data-k="zn">ZN</button>
      <button data-k="cheat">CHEAT</button>
      <button data-k="ninja" class="on">NINJA</button>
      <button data-k="spd">1×</button>
      <button data-k="pix" class="on">PIX</button>
      <button data-k="tex" class="on">TEX</button>
      <button data-k="waste" class="on">WASTE</button>
      <button data-k="edge" class="on">EDGE</button>
      <button data-k="clean" class="on">CLEAN</button>
      <button data-k="tilt">30°</button>
      <button data-k="time">DAY</button>
      <button data-k="spk">SPK 4</button>
      <button data-k="ref">7</button>
    </nav>
  </div>`;
  const css = document.createElement("style");
  css.textContent = `
  html,body{margin:0;background:#000;height:100%;overflow:hidden}
  .tl{position:fixed;inset:0;background:#000;color:#cde9f8;font:10px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em}
  .tl-stage{position:absolute;left:50%;top:0;overflow:hidden;transform:translateX(-50%);touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  .tl-stage canvas,.tl-stage img{position:absolute;left:0;top:0;image-rendering:pixelated;display:block}
  .tl-stage canvas.tl-hd{image-rendering:auto}
  .tl-ref{width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .12s}
  .tl-ref.on{opacity:1}
  .tl-hud{position:absolute;top:calc(env(safe-area-inset-top) + 18px);right:22px;display:flex;gap:8px;align-items:baseline;text-shadow:0 0 6px #000}
  .tl-hud span{font-size:15px;letter-spacing:.06em}
  .tl-hud i{font-style:normal;opacity:.6}
  .tl-z{margin-right:6px}
  .tl-hit{margin-right:6px;color:#ff8a6a;opacity:1!important}
  .tl-bar{position:absolute;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:10px 6px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #1b314f;background:rgba(1,5,16,.78)}
  .tl-bar button{font:inherit;letter-spacing:inherit;color:#538eba;background:none;border:1px solid #1b314f;border-radius:8px;padding:10px 6px;min-width:36px}
  .tl-bar button.on{color:#e1f6fe;border-color:#538eba}`;
  document.head.appendChild(css);

  const $ = (s) => root.querySelector(s);
  const stage = $(".tl-stage"), gl = $(".tl-gl"), fx = $(".tl-fx"), hd = $(".tl-hd"), refImg = $(".tl-ref"), hud = $(".tl-h"), zhud = $(".tl-z"), hithud = $(".tl-hit"), bar = $(".tl-bar");
  refImg.src = ref7;
  gl.style.visibility = "hidden";   // opens on 2D

  const pix = makePixelizer({ W, H, canvas: gl });
  const tower = makeTower({ W, H, INNER });
  // 2D (flat.js): the same tower drawn flat in parallax layers, to set against the 3D shaft. view is whichever is on:
  // the pikes, the ninja and the camera all go through it
  const flat = makeFlatTower({ W, H, INNER });
  const zones = makeZoneTower({ W, H, INNER });
  // PAINT: its own canvas at the screen's device pixels (dev of them to an art unit), drawn in art units
  const { s: dev } = fitStage(stage, [gl, fx, hd], W, H);
  hd.width = Math.ceil(W * dev); hd.height = Math.ceil(H * dev);
  const hg = hd.getContext("2d");
  const paint = makePaintTower({ W, H, INNER, dev });
  const VIEWS = ["PAINT", "ZONE", "2D", "3D"];
  let viewI = 0, flatOn = true;          // flatOn: any 2D view (paint, zones or flat), the pikes on the flat play plane
  const flatView = () => (viewI === 0 ? paint : viewI === 1 ? zones : flat);
  const view = {
    project: (x, y) => (flatOn ? flatView() : tower).project(x, y),
    get camera() { return (flatOn ? flatView() : tower).camera; },
    frame: (y, t) => (flatOn ? flatView().frame(y) : tower.frame(y, t)),
    playBand: (y) => (flatOn ? [y - 40, y + H / 0.9 + 40] : tower.playBand(y)),
  };
  // the time of day: one palette each, its sky and where its light comes from; the pikes take the same ramp
  const TIMES = [["DAY", RAMPS.canyon], ["SUNSET", RAMPS.sunset]];
  let timeI = 0, PAL = [], lightDir = -1;
  function setTime(i) {
    timeI = i;
    const p = TIMES[i][1];
    pix.setPalette(p); flat.setPalette(p);
    tower.uniforms.uSkyUp.value = p.skyUp ?? 1;
    PAL = [...p.ramp, ...p.accents.rust];
    lightDir = (p.skyUp ?? 1) > 0 ? -1 : 1;
  }
  setTime(0);
  fx.width = W; fx.height = H;
  let g = fx.getContext("2d");

  // whole-number scale in device pixels, so every art pixel is the same size on screen
  const fit = () => fitStage(stage, [gl, fx, hd], W, H);
  fit();
  window.addEventListener("resize", fit);

  // ---- the pikes, on the play plane: Marcos's kept sets, one picked at random per row, at the size cut nearest to
  // the scale the camera gives that height (so a set never re-rasterises: it only steps down a size as it rises) ----
  function drawPikes(side, wy, k) {
    const [ax0, ay0, sc] = view.project(side === 0 ? -INNER : INNER, wy);
    if (ay0 < -60 || ay0 > H + 60) return;
    let L = PIKE_SIZES.length - 1;
    for (let i = 0; i < PIKE_SIZES.length; i++) if (PIKE_SIZES[i] <= sc * 1.1) { L = i; break; }
    const spr = PIKE_SETS[k][L], ax = Math.round(ax0), ay = Math.round(ay0) - spr.ay, dir = side === 0 ? 1 : -1;
    // rim light: a pixel open toward the light (above by day, below at sunset) is lit three steps up the ramp, so dark
    // iron reads against dark walls the way frame 7's pikes do (rust stays rust; the steel tips are the lightest)
    spr.rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = row[i];
        if (c === ".") continue;
        let n = "0123456789abcdef".indexOf(c);
        const jn = j + lightDir, open = jn < 0 || jn >= spr.rows.length || spr.rows[jn][i] === ".";
        if (open && n < 13) n = Math.min(12, Math.max(n + 3, 7));
        g.fillStyle = PAL[n];
        g.fillRect(ax + dir * i, ay + j, 1, 1);
      }
    });
  }
  // ---- the real pikes (zones, 17 Dec): Marcos's sets at the new looks' size, in iron, on the walls where a climb meets
  // them: a cluster every so often, now this wall, now that, with gaps. They are real: his body in their lances is a
  // hit (he blinks, the count goes up). CHEAT takes them away, to see the tower bare ----
  const REAL_STEP = 150, REAL_USE = [0, 1, 2, 4, 5, 6, 7, 8];
  // in PAINT he climbs the wall's face (ninja.js, sink): the pikes are mounted on the face too, so their lances still cross his line
  const SINK = 14;
  let cheat = false, hits = 0, hitT = 0;
  function realRows(camY) {
    const out = [];
    for (let r = Math.max(3, Math.floor((camY - 80) / REAL_STEP)); r * REAL_STEP < camY + H / 0.9 + 80; r++) {
      if (hash(r * 7 + 3) < 0.3) continue;
      const side = hash(r + 71) < 0.5 ? 0 : 1, spr = REAL_PIKES[REAL_USE[Math.floor(hash(r * 13 + 5) * REAL_USE.length)]];
      const y = r * REAL_STEP + Math.round((hash(r * 3 + 1) - 0.5) * 50);
      const [ax1, ay] = view.project(side === 0 ? -INNER : INNER, y), dir = side === 0 ? 1 : -1;
      const ax = ax1 - (viewI === 0 ? SINK * dir : 0);
      const x0 = Math.round(ax) - (side === 0 ? 1 : 0), top = Math.round(ay) - spr.ay, w = spr.rows[0].length;
      // its harm: the lances' span, a little in from every edge
      const box = { x: dir > 0 ? x0 + 4 : x0 - w + 4, y: top + 4, w: w - 10, h: spr.rows.length - 8 };
      out.push({ spr, x0, top, dir, box });
    }
    return out;
  }
  function drawReal(rows) {
    for (const { spr, x0, top, dir } of rows) spr.rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = row[i]; if (c === ".") continue;
        g.fillStyle = REAL_PAL[parseInt(c, 16)];
        g.fillRect(x0 + dir * i, top + j, 1, 1);
      }
    });
  }
  function checkHit(rows, dt) {
    hitT = Math.max(0, hitT - dt);
    if (cheat || !ninjaOn || hitT > 0) return;
    const b = ninja.box(), m = 5;   // his body, not his outline
    for (const { box: p } of rows) {
      if (b.x + m < p.x + p.w && b.x + b.w - m > p.x && b.y + m < p.y + p.h && b.y + b.h - m > p.y) { hits++; hitT = 0.9; return; }
    }
  }
  // the pikes in PAINT: the same sets, each drawn once to a canvas four times its size, laid on the walls smoothly. They
  // are still the pixel sets underneath: a painted pass of them is the next thing to ask Weave for
  const HD = REAL_PIKES.map((spr) => {
    const c = document.createElement("canvas"), w = spr.rows[0].length, h = spr.rows.length, k = 4;
    c.width = w * k; c.height = h * k;
    const cg = c.getContext("2d");
    spr.rows.forEach((row, j) => { for (let i = 0; i < w; i++) { const ch = row[i]; if (ch === ".") continue; cg.fillStyle = REAL_PAL[parseInt(ch, 16)]; cg.fillRect(i * k, j * k, k, k); } });
    return c;
  });
  function drawRealHD(c, rows) {
    for (const { spr, x0, top, dir } of rows) {
      const im = HD[REAL_PIKES.indexOf(spr)], w = spr.rows[0].length, h = spr.rows.length;
      c.save(); c.translate(x0 + (dir > 0 ? 0 : 1), top); if (dir < 0) c.scale(-1, 1);
      c.drawImage(im, 0, 0, w, h); c.restore();
    }
  }
  // the old small pikes, for the 2D and 3D views
  function drawPikeRows(camY) {
    const [a, b] = view.playBand(camY);
    for (let i = Math.max(3, Math.floor(a / STEP) - 1); i <= Math.ceil(b / STEP) + 1; i++) {
      const h = hash(i);
      if (h < 0.4 && hash(i - 1) >= 0.4) continue;   // some rows are open, never two in a row: the shaft breathes
      drawPikes(hash(i + 9973) < 0.5 ? 0 : 1, i * STEP + STEP / 2, Math.floor(hash(i * 31 + 7) * PIKE_SETS.length));
    }
  }
  function drawFx(camY) {
    g.clearRect(0, 0, W, H);
    if (flatOn) flat.draw(g);
    drawPikeRows(camY);
  }

  // ---- our ninja (ninja.js, the jump bench's): with NINJA on, the camera holds his climb and a tap moves him (the far
  // side crosses, his own side jumps up); off, the tower climbs by itself at the bench's speed ----
  let ninjaOn = true;
  // two of him: the pixel one for the old views, the painted one for PAINT; the view button hands his climb across
  const pixNinja = makeNinja({ tower: view, INNER, H, flush: true });
  const paintNinja = makeNinja({ tower: view, INNER, H, flush: true, skin: { url: heroUrl, meta: HERO, scale: 1.4 }, sink: SINK });   // the paintings are big: he stands about 53 tall
  let ninja = paintNinja;
  g.imageSmoothingEnabled = false;
  stage.addEventListener("pointerdown", (e) => {
    if (!ninjaOn) return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    ninja.want(e.clientX - r.left > r.width / 2);
  });

  // ---- the climb ----
  let camY = 0, spd = 2, last = performance.now(), tiltI = 0, time = 0;
  for (let i = 0; i < 12; i++) { view.frame(camY, 0); camY = ninja.camGoal(camY, CAM); }   // start on him
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    const steps = Math.max(0, camY / STEP);
    if (ninjaOn) { ninja.tick(dt * 1000); camY += (ninja.camGoal(camY, CAM) - camY) * (1 - Math.pow(0.02, dt)); }
    else camY += (13 + 66 * (1 - Math.exp(-steps / 200))) * 1.6 * SPEEDS[spd] * dt;
    view.frame(camY, time);
    if (viewI === 0) {
      // PAINT: the painted tower behind; its walls, the pikes and the painted ninja; its weather in front
      hg.setTransform(dev, 0, 0, dev, 0, 0); hg.imageSmoothingEnabled = true; hg.imageSmoothingQuality = "high";
      paint.drawBack(hg);
      const rows = cheat ? [] : realRows(camY);
      checkHit(rows, dt);
      ninja.opts.hurt = hitT > 0.45;
      paint.drawFront(hg, dt, (c) => {
        drawRealHD(c, rows);
        if (ninjaOn && !(hitT > 0 && hitT <= 0.45 && Math.floor(hitT * 12) % 2)) ninja.draw(c);
      });
      hithud.textContent = cheat ? "CHEAT" : hits ? `HIT ${hits}` : "";
      zhud.textContent = paint.zones[paint.zone.i].name;
    } else if (viewI === 1) {
      // the zones: their plates behind; walls, the real pikes and the ninja drawn into their front layer to take the light
      const main = g;
      zones.drawBack(main);
      const rows = cheat ? [] : realRows(camY);
      checkHit(rows, dt);
      zones.drawFront(main, dt, (c) => {
        g = c; g.imageSmoothingEnabled = false;
        drawReal(rows);
        // a hit: he blinks for a moment, the old way
        if (ninjaOn && !(hitT > 0 && Math.floor(hitT * 12) % 2)) ninja.draw(g);
        g = main;
      });
      hithud.textContent = cheat ? "CHEAT" : hits ? `HIT ${hits}` : "";
      zhud.textContent = zones.zones[zones.zone.i].name;
    } else {
      if (!flatOn) pix.render(tower.scene, tower.camera, tower.near, tower.far);
      drawFx(Math.round(camY));
      if (ninjaOn) ninja.draw(g);
      zhud.textContent = ""; hithud.textContent = "";
    }
    hud.textContent = Math.floor(steps);
    requestAnimationFrame(frame);
  }

  const U = tower.uniforms, P = pix.uniforms;
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k, on = () => b.classList.toggle("on");
    if (k === "spd") { spd = (spd + 1) % SPEEDS.length; b.textContent = `${SPEEDS[spd]}×`; }
    if (k === "pix") P.uRaw.value = on() ? 0 : 1;
    if (k === "tex") U.uTex.value = +on();
    if (k === "waste") U.uWaste.value = +on();
    if (k === "edge") P.uEdge.value = +on();
    if (k === "clean") pix.u2.uClean.value = +on();
    if (k === "tilt") { tiltI = (tiltI + 1) % TILTS.length; tower.setTilt(TILTS[tiltI]); b.textContent = `${TILTS[tiltI]}°`; }
    if (k === "ref") { on(); refImg.classList.toggle("on"); }
    if (k === "cheat") { cheat = on(); hitT = 0; }
    if (k === "ninja") ninjaOn = on();
    if (k === "view") {
      viewI = (viewI + 1) % VIEWS.length; flatOn = viewI < 3; b.textContent = VIEWS[viewI]; b.classList.toggle("on", flatOn);
      gl.style.visibility = flatOn ? "hidden" : "visible";
      hd.style.visibility = viewI === 0 ? "visible" : "hidden"; fx.style.visibility = viewI === 0 ? "hidden" : "visible";
      const next = viewI === 0 ? paintNinja : pixNinja;
      if (next !== ninja) { Object.assign(next.hero, ninja.hero); ninja.opts.hurt = false; ninja = next; }
      view.frame(camY, time);
    }
    if (k === "zn") {
      // skip to just before the next zone's blend: the tower, the ninja and the camera all move up together
      const ZH = viewI === 0 ? PAINT_H : ZONE_H;
      const d = (Math.floor(camY / ZH) + 1) * ZH - 700 - camY + (camY % ZH > ZH - 700 ? ZH : 0);
      camY += d; ninja.hero.base += d;
    }
    if (k === "spk") { const m = (tower.spikes % 4) + 1; tower.setSpikes(m); b.textContent = `SPK ${m}`; }
    if (k === "time") { setTime((timeI + 1) % TIMES.length); b.textContent = TIMES[timeI][0]; }
  });
  $('[data-k="spd"]').textContent = `${SPEEDS[spd]}×`;

  // a way in for the bench's own checks: jump to a height, hold still
  window.__tower = { zones, paint, at(y) { const d = y - camY; camY = y; ninja.hero.base += d; }, hold() { spd = 0; ninjaOn = false; }, time(i) { setTime(i); }, spikes(m) { tower.setSpikes(m); }, cheat(v) { cheat = v; }, hits: () => hits, get ninja() { return ninja; }, cam: () => camY, walls(on) { tower.walls(on); } };
  fx.style.visibility = "hidden";
  Promise.all([pixNinja.ready, paintNinja.ready, zones.ready, paint.ready]).then(() => requestAnimationFrame(frame));
}
