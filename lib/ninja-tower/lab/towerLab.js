// eva01, the tower bench: the shaft from style frame 7 as a real 3D scene, climbed forever and drawn through the
// pixelizer at the title screen's pixel size (270 × 480). The camera looks up: flat at the bottom, converging at the
// top. Floating rocks past the canyon carry the endless parallax. The pikes sit on the play plane where the game puts
// them, projected through the same camera. Bench tools: climb speed, each rule on and off, the tilt, and frame 7 to
// flip against. Nothing here ships; the tower, the pixelizer and the palette are the pieces that will.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import ref7 from "./ref7.png";

const W = 270, H = 480, INNER = 100, STEP = 26;
const PIKES = [[-34, 20], [-17, 24], [0, 27], [17, 24], [34, 20]];   // angle from straight out (degrees), length
const INK = { iron: "#050b1d", mount: "#0c172b", wood: "#1b314f", woodHi: "#2b4e72", tip: "#a6d1ed", tipHi: "#e1f6fe" };
const SPEEDS = [0, 0.5, 1, 2, 4, 8, 16, 32];
const TILTS = [30, 22, 38, 14];

function hash(i) { let t = (i * 2654435761) >>> 0; t ^= t >>> 15; t = Math.imul(t, 2246822519) >>> 0; t ^= t >>> 13; return (t >>> 0) / 4294967296; }

export function mountTowerLab(root) {
  root.innerHTML = `
  <div class="tl">
    <div class="tl-stage"><canvas class="tl-gl"></canvas><canvas class="tl-fx"></canvas><img class="tl-ref" alt=""></div>
    <div class="tl-hud"><span class="tl-h">0</span><i>steps</i></div>
    <nav class="tl-bar">
      <button data-k="spd">1×</button>
      <button data-k="pix" class="on">PIX</button>
      <button data-k="tex" class="on">TEX</button>
      <button data-k="waste" class="on">WASTE</button>
      <button data-k="edge" class="on">EDGE</button>
      <button data-k="clean" class="on">CLEAN</button>
      <button data-k="tilt">30°</button>
      <button data-k="ref">7</button>
    </nav>
  </div>`;
  const css = document.createElement("style");
  css.textContent = `
  html,body{margin:0;background:#000;height:100%;overflow:hidden}
  .tl{position:fixed;inset:0;background:#000;color:#cde9f8;font:10px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em}
  .tl-stage{position:absolute;left:50%;top:0;overflow:hidden;transform:translateX(-50%)}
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

  const pix = makePixelizer({ W, H, canvas: gl });
  pix.setPalette(RAMPS.canyon);
  const tower = makeTower({ W, H, INNER });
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

  // ---- the pikes, on the play plane: the game's fans, projected, so they shrink up the shaft ----
  function drawPikes(side, wy) {
    const [ax0, ay0, k] = tower.project(side === 0 ? -INNER : INNER, wy), ay = Math.round(ay0);
    if (ay < -40 || ay > H + 40) return;
    // the fan is drawn at one of a few fixed sizes, so it never re-rasterises as it rises: it only steps down a size
    const ax = Math.round(ax0), dir = side === 0 ? 1 : -1, sc = [1, 0.75, 0.5, 0.35].find((z) => k >= z * 0.9) ?? 0.35;
    const thick = sc > 0.6;
    const pts = PIKES.map(([deg, len]) => {
      const r = (deg * Math.PI) / 180, n = Math.max(3, Math.round(len * sc)), out = [];
      for (let t = 0; t <= n; t++) out.push([Math.round(ax + dir * Math.cos(r) * t), Math.round(ay - Math.sin(r) * t * sc), t / n]);
      return out;
    });
    g.fillStyle = INK.iron;
    for (const pk of pts) for (const [x, y] of pk) g.fillRect(x - 1, y - 1, 3, thick ? 4 : 3);
    for (const pk of pts) for (const [x, y, q] of pk) {
      g.fillStyle = q < 0.7 ? INK.wood : q > 0.92 ? INK.tipHi : INK.tip;
      g.fillRect(x, y, 1, thick ? 2 : 1);
      if (q < 0.7 && thick) { g.fillStyle = INK.woodHi; g.fillRect(x, y, 1, 1); }
    }
    g.fillStyle = INK.mount;
    const mh = Math.max(3, Math.round(9 * sc));
    g.fillRect(side === 0 ? ax - 2 : ax - 1, Math.round(ay - mh / 2), 4, mh);
  }
  function drawFx(camY) {
    g.clearRect(0, 0, W, H);
    const [a, b] = tower.playBand(camY);
    for (let i = Math.max(3, Math.floor(a / STEP) - 1); i <= Math.ceil(b / STEP) + 1; i++) {
      const h = hash(i);
      if (h < 0.45) continue;            // most rows are open: the shaft breathes
      drawPikes(h < 0.72 ? 0 : 1, i * STEP + STEP / 2);
    }
  }

  // ---- the climb ----
  let camY = 0, spd = 2, last = performance.now(), tiltI = 0, time = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    const steps = Math.max(0, camY / STEP);
    camY += (13 + 66 * (1 - Math.exp(-steps / 200))) * 1.6 * SPEEDS[spd] * dt;
    tower.frame(camY, time);
    pix.render(tower.scene, tower.camera, tower.near, tower.far);
    drawFx(Math.round(camY));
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
  });
  $('[data-k="spd"]').textContent = `${SPEEDS[spd]}×`;

  // a way in for the bench's own checks: jump to a height, hold still
  window.__tower = { at(y) { camY = y; }, hold() { spd = 0; } };
  requestAnimationFrame(frame);
}
