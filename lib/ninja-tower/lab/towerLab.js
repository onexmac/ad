// eva01, the tower bench: the shaft from style frame 7 as a real 3D scene, climbed forever and drawn through the
// pixelizer at the title screen's pixel size (270 × 480). The camera looks up: flat at the bottom, converging at the
// top. Floating rocks past the canyon carry the endless parallax. The pikes sit on the play plane where the game puts
// them, projected through the same camera. Bench tools: climb speed, each rule on and off, the tilt, and frame 7 to
// flip against, our ninja to climb it (NINJA), and the same tower in 2D parallax (2D/3D, 17 Dec). Nothing here ships; the tower, the pixelizer and the palette are the pieces that will.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import { PIKE_SETS, PIKE_SIZES } from "../tower/pikes.js";
import { WEAVE_FLOOR } from "../tower/weaveSpikes.js";
import { makeNinja, CAM } from "./ninja.js";
import { makeFlatTower } from "../tower/flat.js";
import ref7 from "./ref7.png";

const W = 270, H = 480, INNER = 100, STEP = 40;   // a row every 40: the sets stand about 35 tall
const SPEEDS = [0, 0.5, 1, 2, 4, 8, 16, 32];
const TILTS = [30, 22, 38, 14];

function hash(i) { let t = Math.imul(i | 0, 0x9e3779b1); t ^= t >>> 16; t = Math.imul(t, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); t ^= t >>> 16; return (t >>> 0) / 4294967296; }

export function mountTowerLab(root) {
  root.innerHTML = `
  <div class="tl">
    <div class="tl-stage"><canvas class="tl-gl"></canvas><canvas class="tl-fx"></canvas><img class="tl-ref" alt=""></div>
    <div class="tl-hud"><span class="tl-h">0</span><i>steps</i></div>
    <nav class="tl-bar">
      <button data-k="view" class="on">2D</button>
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
      <button data-k="floor" class="on">FLR</button>
      <button data-k="ref">7</button>
    </nav>
  </div>`;
  const css = document.createElement("style");
  css.textContent = `
  html,body{margin:0;background:#000;height:100%;overflow:hidden}
  .tl{position:fixed;inset:0;background:#000;color:#cde9f8;font:10px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em}
  .tl-stage{position:absolute;left:50%;top:0;overflow:hidden;transform:translateX(-50%);touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  .tl-stage canvas,.tl-stage img{position:absolute;left:0;top:0;image-rendering:pixelated;display:block}
  .tl-ref{width:100%;height:100%;opacity:0;transition:opacity .12s}
  .tl-ref.on{opacity:1}
  .tl-hud{position:absolute;top:calc(env(safe-area-inset-top) + 18px);right:22px;display:flex;gap:8px;align-items:baseline;text-shadow:0 0 6px #000}
  .tl-hud span{font-size:15px;letter-spacing:.06em}
  .tl-hud i{font-style:normal;opacity:.6}
  .tl-bar{position:absolute;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:10px 6px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #1b314f;background:#010510}
  .tl-bar button{font:inherit;letter-spacing:inherit;color:#538eba;background:none;border:1px solid #1b314f;border-radius:8px;padding:10px 6px;min-width:36px}
  .tl-bar button.on{color:#e1f6fe;border-color:#538eba}`;
  document.head.appendChild(css);

  const $ = (s) => root.querySelector(s);
  const stage = $(".tl-stage"), gl = $(".tl-gl"), fx = $(".tl-fx"), refImg = $(".tl-ref"), hud = $(".tl-h"), bar = $(".tl-bar");
  refImg.src = ref7;
  gl.style.visibility = "hidden";   // opens on 2D

  const pix = makePixelizer({ W, H, canvas: gl });
  const tower = makeTower({ W, H, INNER });
  // 2D (flat.js): the same tower drawn flat in parallax layers, to set against the 3D shaft. view is whichever is on:
  // the pikes, the ninja and the camera all go through it
  const flat = makeFlatTower({ W, H, INNER });
  let flatOn = true;
  const view = {
    project: (x, y) => (flatOn ? flat : tower).project(x, y),
    get camera() { return (flatOn ? flat : tower).camera; },
    frame: (y, t) => (flatOn ? flat.frame(y) : tower.frame(y, t)),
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
  const g = fx.getContext("2d");

  // whole-number scale in device pixels, so every art pixel is the same size on screen
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const room = window.innerHeight - bar.offsetHeight;
    const s = Math.max(1, Math.floor(Math.min((window.innerWidth * dpr) / W, (room * dpr) / H)));
    const cssPx = s / dpr;
    Object.assign(stage.style, { width: `${W * cssPx}px`, height: `${H * cssPx}px`, top: `${Math.max(0, (room - H * cssPx) / 2)}px` });
    for (const c of [gl, fx]) Object.assign(c.style, { width: `${W * cssPx}px`, height: `${H * cssPx}px` });
  }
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
  // ---- the bottom spikes: Weave's upright strip, its own asset, held along the bottom of the screen in front of
  // everything; it repeats sideways to fill the width, its chains running off the bottom edge ----
  let floorOn = true;
  const FLOOR_SINK = 34;   // rows of the strip below the screen's bottom edge
  function drawFloor() {
    const rows = WEAVE_FLOOR.rows, fw = rows[0].length, top = H + FLOOR_SINK - rows.length, x0 = Math.round((W - fw) / 2);
    for (let ox = x0 - fw * Math.ceil(x0 / fw); ox < W; ox += fw) rows.forEach((row, j) => {
      const y = top + j;
      if (y >= H) return;
      for (let i = 0; i < fw; i++) {
        const c = row[i];
        if (c === "." || ox + i < 0 || ox + i >= W) continue;
        g.fillStyle = PAL["0123456789abcdef".indexOf(c)];
        g.fillRect(ox + i, y, 1, 1);
      }
    });
  }
  function drawFx(camY) {
    g.clearRect(0, 0, W, H);
    if (flatOn) flat.draw(g);
    const [a, b] = view.playBand(camY);
    for (let i = Math.max(3, Math.floor(a / STEP) - 1); i <= Math.ceil(b / STEP) + 1; i++) {
      const h = hash(i);
      if (h < 0.4 && hash(i - 1) >= 0.4) continue;   // some rows are open, never two in a row: the shaft breathes
      drawPikes(hash(i + 9973) < 0.5 ? 0 : 1, i * STEP + STEP / 2, Math.floor(hash(i * 31 + 7) * PIKE_SETS.length));
    }
  }

  // ---- our ninja (ninja.js, the jump bench's): with NINJA on, the camera holds his climb and a tap moves him (the far
  // side crosses, his own side jumps up); off, the tower climbs by itself at the bench's speed ----
  let ninjaOn = true;
  const ninja = makeNinja({ tower: view, INNER, H });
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
    if (!flatOn) pix.render(tower.scene, tower.camera, tower.near, tower.far);
    drawFx(Math.round(camY));
    if (ninjaOn) ninja.draw(g);
    if (floorOn) drawFloor();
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
    if (k === "floor") floorOn = on();
    if (k === "ninja") ninjaOn = on();
    if (k === "view") { flatOn = on(); b.textContent = flatOn ? "2D" : "3D"; gl.style.visibility = flatOn ? "hidden" : "visible"; view.frame(camY, time); }
    if (k === "spk") { const m = (tower.spikes % 4) + 1; tower.setSpikes(m); b.textContent = `SPK ${m}`; }
    if (k === "time") { setTime((timeI + 1) % TIMES.length); b.textContent = TIMES[timeI][0]; }
  });
  $('[data-k="spd"]').textContent = `${SPEEDS[spd]}×`;

  // a way in for the bench's own checks: jump to a height, hold still
  window.__tower = { at(y) { camY = y; }, hold() { spd = 0; ninjaOn = false; }, time(i) { setTime(i); }, spikes(m) { tower.setSpikes(m); }, floor(v) { floorOn = v; }, ninja, cam: () => camY, walls(on) { tower.walls(on); } };
  ninja.ready.then(() => requestAnimationFrame(frame));
}
