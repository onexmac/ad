// eva01, the tower bench: the shaft from style frame 7 as a real 3D scene, climbed forever and drawn through the
// pixelizer at the title screen's pixel size (270 × 480). The pikes sit on the play plane exactly where the game
// puts them. Bench tools: play, climb speed, each pixelizer rule on and off, the vanishing point, and frame 7 itself
// to flip against. Nothing here ships; the tower, the pixelizer and the palette are the pieces that will.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import ref7 from "./ref7.png";

const W = 270, H = 480, INNER = 100, STEP = 26;
const PIKES = [[-34, 20], [-17, 24], [0, 27], [17, 24], [34, 20]];   // angle from straight out (degrees), length
const INK = { iron: "#050b1d", mount: "#0c172b", wood: "#1b314f", woodHi: "#2b4e72", tip: "#a6d1ed", tipHi: "#e1f6fe" };
const SPEEDS = [0, 0.5, 1, 2, 4, 8, 16, 32];

function hash(i) { let t = (i * 2654435761) >>> 0; t ^= t >>> 15; t = Math.imul(t, 2246822519) >>> 0; t ^= t >>> 13; return (t >>> 0) / 4294967296; }

export function mountTowerLab(root) {
  root.innerHTML = `
  <div class="tl">
    <div class="tl-stage"><canvas class="tl-gl"></canvas><canvas class="tl-fx"></canvas><img class="tl-ref" alt=""></div>
    <div class="tl-hud"><span class="tl-h">0</span><i>steps</i></div>
    <nav class="tl-bar">
      <button data-k="spd">1×</button>
      <button data-k="pix" class="on">PIX</button>
      <button data-k="edge" class="on">EDGE</button>
      <button data-k="clean" class="on">CLEAN</button>
      <button data-k="dith" class="on">DITH</button>
      <button data-k="vp">VP</button>
      <button data-k="ref">7</button>
    </nav>
  </div>`;
  const css = document.createElement("style");
  css.textContent = `
  html,body{margin:0;background:#000;height:100%;overflow:hidden}
  .tl{position:fixed;inset:0;background:#000;color:#cde9f8;font:11px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em}
  .tl-stage{position:absolute;left:50%;top:0;overflow:hidden;transform:translateX(-50%)}
  .tl-stage canvas,.tl-stage img{position:absolute;left:0;image-rendering:pixelated;display:block}
  .tl-ref{top:0;width:100%;height:100%;opacity:0;transition:opacity .12s}
  .tl-ref.on{opacity:1}
  .tl-hud{position:absolute;top:calc(env(safe-area-inset-top) + 18px);right:22px;display:flex;gap:8px;align-items:baseline;text-shadow:0 0 6px #000}
  .tl-hud span{font-size:15px;letter-spacing:.06em}
  .tl-hud i{font-style:normal;opacity:.6}
  .tl-bar{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;gap:4px;padding:10px 8px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #1b314f;background:#010510}
  .tl-bar button{font:inherit;letter-spacing:inherit;color:#538eba;background:none;border:1px solid #1b314f;border-radius:8px;padding:10px 8px;min-width:38px}
  .tl-bar button.on{color:#e1f6fe;border-color:#538eba}`;
  document.head.appendChild(css);

  const $ = (s) => root.querySelector(s);
  const stage = $(".tl-stage"), gl = $(".tl-gl"), fx = $(".tl-fx"), refImg = $(".tl-ref"), hud = $(".tl-h"), bar = $(".tl-bar");
  refImg.src = ref7;

  const pix = makePixelizer({ W, H, canvas: gl });
  pix.setPalette(RAMPS.canyon);
  const tower = makeTower({ W, H, INNER });
  const rows = pix.rows;
  fx.width = W; fx.height = rows;
  const g = fx.getContext("2d");

  // whole-number scale in device pixels, so every art pixel is the same size on screen
  let s = 1, cssPx = 1;
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const room = window.innerHeight - bar.offsetHeight;
    s = Math.max(1, Math.floor(Math.min((window.innerWidth * dpr) / W, (room * dpr) / H)));
    cssPx = s / dpr;
    Object.assign(stage.style, { width: `${W * cssPx}px`, height: `${H * cssPx}px`, top: `${Math.max(0, (room - H * cssPx) / 2)}px` });
    for (const c of [gl, fx]) Object.assign(c.style, { width: `${W * cssPx}px`, height: `${rows * cssPx}px` });
  }
  fit();
  window.addEventListener("resize", fit);

  // ---- the pikes, on the play plane: the same fans the game draws, at this size ----
  function drawPikes(side, wy, bottom) {
    const ax = side === 0 ? W / 2 - INNER : W / 2 + INNER - 1, ay = rows - 1 - (wy - bottom), dir = side === 0 ? 1 : -1;
    const pts = PIKES.map(([deg, len]) => {
      const r = (deg * Math.PI) / 180, out = [];
      for (let t = 0; t <= len; t++) out.push([Math.round(ax + dir * Math.cos(r) * t), Math.round(ay - Math.sin(r) * t), t / len]);
      return out;
    });
    // two pixels thick: a dark body under a lit top edge, the tip steel
    g.fillStyle = INK.iron;
    for (const pk of pts) for (const [x, y] of pk) g.fillRect(x - 1, y - 1, 3, 4);
    for (const pk of pts) for (const [x, y, k] of pk) {
      g.fillStyle = k < 0.7 ? INK.wood : k > 0.92 ? INK.tipHi : INK.tip;
      g.fillRect(x, y, 1, 2);
      if (k < 0.7) { g.fillStyle = INK.woodHi; g.fillRect(x, y, 1, 1); }
    }
    g.fillStyle = INK.mount;
    g.fillRect(side === 0 ? ax - 2 : ax - 1, ay - 4, 4, 9);
  }
  function drawFx(bottom) {
    g.clearRect(0, 0, W, rows);
    const i0 = Math.floor(bottom / STEP) - 1, i1 = Math.ceil((bottom + rows) / STEP) + 1;
    for (let i = Math.max(3, i0); i <= i1; i++) {
      const h = hash(i);
      if (h < 0.45) continue;            // most rows are open: the shaft breathes
      drawPikes(h < 0.72 ? 0 : 1, i * STEP + STEP / 2, bottom);
    }
  }

  // ---- the climb ----
  let camY = -40, spd = 2, last = performance.now(), vpI = 0;
  const VPS = [0.94, 0.8, 0.62, 0.5];
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const steps = Math.max(0, camY / STEP);
    camY += (13 + 66 * (1 - Math.exp(-steps / 200))) * 1.6 * SPEEDS[spd] * dt;
    const bottom = Math.floor(camY), frac = camY - bottom;
    tower.frame(bottom, rows);
    pix.render(tower.scene, tower.camera, tower.near, tower.far);
    drawFx(bottom);
    // the spare row: render one row tall, slide by the fraction, so the climb is smooth and the grid stays whole
    const y = (-1 + frac) * cssPx;
    gl.style.top = fx.style.top = `${y}px`;
    hud.textContent = Math.floor(steps);
    requestAnimationFrame(frame);
  }

  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k;
    const flip = () => b.classList.toggle("on");
    if (k === "spd") { spd = (spd + 1) % SPEEDS.length; b.textContent = `${SPEEDS[spd]}×`; }
    if (k === "pix") { flip(); pix.uniforms.uRaw.value = b.classList.contains("on") ? 0 : 1; }
    if (k === "edge") { flip(); pix.uniforms.uEdge.value = +b.classList.contains("on"); }
    if (k === "clean") { flip(); pix.u2.uClean.value = +b.classList.contains("on"); }
    if (k === "dith") { flip(); pix.uniforms.uDither.value = +b.classList.contains("on"); }
    if (k === "vp") { vpI = (vpI + 1) % VPS.length; tower.setVp(VPS[vpI]); b.textContent = `VP ${Math.round(VPS[vpI] * 100)}`; }
    if (k === "ref") { flip(); refImg.classList.toggle("on"); }
  });
  $('[data-k="spd"]').textContent = `${SPEEDS[spd]}×`;
  $('[data-k="vp"]').textContent = `VP ${Math.round(VPS[0] * 100)}`;

  // a way in for the bench's own checks: jump to a height, hold still
  window.__tower = { at(y) { camY = y; }, hold() { spd = 0; } };
  requestAnimationFrame(frame);
}
