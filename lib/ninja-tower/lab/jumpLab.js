// eva04, the jump bench: the ninja's wall jump played over the tower, to judge the character alone. Nine key poses of
// 76 at frame 7's scale (a Weave sheet cut to the native grid), with the in-betweens and smears built from them
// (lab/jump/): coil, launch smear, a clockwise tuck spin, an inverted hands-first landing on the far wall, the legs
// swinging over to plant, righting himself, and the turn back to the cling in drawn frames, never a flipped one. The
// crossing is a swoosh: about a quarter second in the air, most of the distance in the first frames. A jump off the
// right wall is the same move mirrored. The dust is its own track: Marcos's jump dust turned flat onto the wall at the
// push-off, puffs trailing the body, a faded slide where he lands. Tap anywhere to jump; taps queue the next one.
// Bench tools: slow, frame step, smear, dust, tower. Nothing here ships yet.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import atlasUrl from "./jump/atlas.png";
import ATLAS from "./jump/atlas.json";

const W = 270, H = 480, INNER = 100, GAP = 2 * INNER;
const RISE = 56, ARC = 24;                  // each jump climbs RISE units; the path bows ARC above the straight line
// the cross, read left wall → right wall: sprite, time held (ms), how far across (0..1), the wall it touches, whether
// it is drawn mirrored within the move, and the dust it sets off
const CROSS = [
  { s: "coil", ms: 70, u: 0, w: "L" },
  { s: "coil_sq", ms: 50, u: 0, w: "L", fx: "lift" },
  { s: "launch_s", ms: 33, u: 0.24, fx: "trail" },
  { s: "launch_m", ms: 33, u: 0.45, fx: "trail" },
  { s: "tuck_a", ms: 36, u: 0.61, fx: "trail" },
  { s: "tuck_b", ms: 36, u: 0.74 },
  { s: "tuck_c", ms: 38, u: 0.85, fx: "trail" },
  { s: "tuck_d", ms: 38, u: 0.94 },
  { s: "hands_fl", ms: 30, u: 1, w: "R", fx: "land" },
  { s: "hands_sq", ms: 60, u: 1, w: "R" },
  { s: "hands", ms: 50, u: 1, w: "R" },
  { s: "swing", ms: 45, u: 1, w: "R" },
  { s: "right", ms: 90, u: 1, w: "R" },
  { s: "turn", ms: 70, u: 1, w: "R" },
  { s: "cling2", ms: 90, u: 1, w: "R", m: true },
];
const IDLE = [{ s: "cling", ms: 420 }, { s: "cling_b", ms: 420 }];
const CAM = 0.72;                             // where the climb's middle sits on the screen, from the top
// each dust cell's width and where its ground line sits (the drawings are ground-up)
const DUST_CELL = { lift: [51, 23], trail: [14, 10], land: [37, 18] };
const LIFT_MS = 40, TRAIL_MS = 45, LAND_MS = [55, 60, 70, 85, 95, 110, 120];

export function mountJumpLab(root) {
  root.innerHTML = `
  <div class="jl">
    <div class="jl-stage"><canvas class="jl-gl"></canvas><canvas class="jl-fx"></canvas></div>
    <div class="jl-hud"><span class="jl-h">0</span><i>m</i></div>
    <div class="jl-cap"></div>
    <div class="jl-hint">tap to jump</div>
    <nav class="jl-bar">
      <button data-k="slow">SLOW</button>
      <button data-k="step">FRAMES</button>
      <button data-k="smear" class="on">SMEAR</button>
      <button data-k="dust" class="on">DUST</button>
      <button data-k="bg" class="on">TOWER</button>
      <button data-k="time">DAY</button>
    </nav>
  </div>`;
  const css = document.createElement("style");
  css.textContent = `
  html,body{margin:0;background:#000;height:100%;overflow:hidden;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
  .jl{position:fixed;inset:0;background:#000;color:#cde9f8;font:10px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em}
  .jl-stage{position:absolute;left:50%;top:0;overflow:hidden;transform:translateX(-50%);touch-action:manipulation}
  .jl-stage canvas{position:absolute;left:0;top:0;image-rendering:pixelated;display:block}
  .jl-hud{position:absolute;top:calc(env(safe-area-inset-top) + 18px);right:22px;display:flex;gap:6px;align-items:baseline;text-shadow:0 0 6px #000;pointer-events:none}
  .jl-hud span{font-size:15px;letter-spacing:.06em}
  .jl-hud i{font-style:normal;opacity:.6}
  .jl-hint{position:absolute;left:0;right:0;text-align:center;color:#76add2;text-shadow:0 0 6px #000;pointer-events:none;transition:opacity .4s}
  .jl-cap{position:absolute;left:12px;top:calc(env(safe-area-inset-top) + 16px);color:#e1f6fe;text-shadow:0 0 6px #000;pointer-events:none;line-height:1.5;white-space:pre}
  .jl-bar{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;gap:4px;padding:10px 6px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #1b314f;background:#010510}
  .jl-bar button{font:inherit;letter-spacing:inherit;color:#538eba;background:none;border:1px solid #1b314f;border-radius:8px;padding:10px 8px;min-width:44px}
  .jl-bar button.on{color:#e1f6fe;border-color:#538eba}`;
  document.head.appendChild(css);

  const $ = (s) => root.querySelector(s);
  const stage = $(".jl-stage"), gl = $(".jl-gl"), fx = $(".jl-fx"), hud = $(".jl-h"), bar = $(".jl-bar"), cap = $(".jl-cap"), hint = $(".jl-hint");
  const pix = makePixelizer({ W, H, canvas: gl });
  const tower = makeTower({ W, H, INNER });
  const TIMES = [["DAY", RAMPS.canyon], ["SUNSET", RAMPS.sunset]];
  let timeI = 0;
  function setTime(i) {
    timeI = i;
    const p = TIMES[i][1];
    pix.setPalette(p);
    tower.uniforms.uSkyUp.value = p.skyUp ?? 1;
  }
  setTime(0);
  fx.width = W; fx.height = H;
  const g = fx.getContext("2d");
  g.imageSmoothingEnabled = false;
  const atlas = new Image();
  atlas.src = atlasUrl;

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const room = window.innerHeight - bar.offsetHeight;
    const s = Math.max(1, Math.floor(Math.min((window.innerWidth * dpr) / W, (room * dpr) / H)));
    const cssPx = s / dpr;
    const top = Math.max(0, (room - H * cssPx) / 2);
    Object.assign(stage.style, { width: `${W * cssPx}px`, height: `${H * cssPx}px`, top: `${top}px` });
    for (const c of [gl, fx]) Object.assign(c.style, { width: `${W * cssPx}px`, height: `${H * cssPx}px` });
    hint.style.top = `${top + H * cssPx - 34}px`;
  }
  fit();
  window.addEventListener("resize", fit);

  const F = (n) => ATLAS.f[n];

  // ---- the ninja: on the move's left wall at rest; mir reads every move the other way round ----
  const hero = { mir: false, base: 0, phase: "idle", i: 0, t: 0, queued: 0 };
  let dust = [];       // live dust: { kind, i, t, x, y, rot, alpha }
  let slow = false, step = false, smearOn = true, dustOn = true, bgOn = true, jumps = 0;

  const world = (x, y) => [-INNER + x, y];         // move x (0 = the left face) → play-plane x; y is already up
  const sprite = (k) => (smearOn || !F(`${k}_ns`) ? k : `${k}_ns`);
  function cur() {
    if (hero.phase === "move") return CROSS[hero.i];
    return { s: IDLE[hero.i].s, u: 0, w: "L", rest: true };
  }
  // where the body's middle is, in move units: on the path between the two walls, bowed upward
  function pathAt(u) {
    const a = F("coil"), b = F("hands");
    const x0 = a.r[2] / 2, x1 = GAP - b.r[2] / 2;
    return [x0 + (x1 - x0) * u, hero.base + RISE * u + ARC * Math.sin(Math.PI * u)];
  }

  function jump() {
    hero.phase = "move"; hero.i = 0; hero.t = 0;
    hint.style.opacity = 0;
    onFrame();
  }
  function want() {
    if (hero.phase === "idle") return jump();
    hero.queued = 1;    // one queued: played the moment this one lands
  }
  function onFrame() {
    const f = CROSS[hero.i];
    if (f.fx === "lift") spawnLift();
    if (f.fx === "trail") spawnTrail();
    if (f.fx === "land") spawnLand();
  }
  function advance() {
    if (hero.phase === "idle") { hero.i = (hero.i + 1) % IDLE.length; return; }
    if (hero.i < CROSS.length - 1) { hero.i++; onFrame(); return; }
    // landed: he clings to the far wall now, so the next move reads the other way round
    hero.base += RISE; hero.mir = !hero.mir; jumps++;
    hud.textContent = ((jumps * RISE) / 40).toFixed(1);
    if (hero.queued) { hero.queued = 0; jump(); return; }
    hero.phase = "idle"; hero.i = 0;
  }
  const holdMs = () => (hero.phase === "move" ? CROSS[hero.i].ms : IDLE[hero.i].ms);

  // ---- dust: its own track, on the play plane, turned onto the wall it comes off ----
  const mx = (x) => (hero.mir ? GAP - x : x);      // a move x → the shaft, mirrored when the move runs right to left
  function spawnLift() {
    const right = hero.mir;                       // every move starts on its left wall; mirrored, that is the right
    const [x, y] = world(right ? GAP : 0, hero.base - 8);
    dust.push({ kind: "lift", i: 0, t: 0, x, y, rot: right ? -1 : 1, alpha: 1, n: 35, ms: () => LIFT_MS });
  }
  function spawnTrail() {
    const [px, py] = pathAt(CROSS[hero.i].u);
    const [x, y] = world(mx(px), py - 10);
    dust.push({ kind: "trail", i: 4, t: 0, x, y, rot: 0, alpha: 0.85, n: 20, ms: () => TRAIL_MS });
  }
  function spawnLand() {
    const right = !hero.mir;
    const [x, y] = world(right ? GAP : 0, hero.base + RISE - 4);
    dust.push({ kind: "land", i: 0, t: 0, x, y, rot: right ? -1 : 1, alpha: 0.7, n: 7, ms: (i) => LAND_MS[i] });
  }
  function tickDust(dt) {
    for (const d of dust) {
      d.t += dt;
      while (d.i < d.n && d.t >= d.ms(d.i)) { d.t -= d.ms(d.i); d.i++; if (d.kind === "trail") d.y -= 0.4; }
    }
    dust = dust.filter((d) => d.i < d.n);
  }
  function drawDust() {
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
    const [lx, sy] = tower.project(-INNER, py), [rx] = tower.project(INNER, py);
    const cx = flip ? w - 1 - f.c[0] : f.c[0];
    let x;
    if (wall === "L") x = lx;
    else if (wall === "R") x = rx - w;
    else x = lx + (mx(px) / GAP) * (rx - lx) - cx;
    const y = k.w ? sy - h / 2 : sy - f.c[1];
    return { f, x: Math.round(x), y: Math.round(y), w, h, flip };
  }
  function drawHero() {
    const b = heroBox();
    g.save();
    if (b.flip) { g.translate(b.x + b.w, b.y); g.scale(-1, 1); }
    else g.translate(b.x, b.y);
    g.drawImage(atlas, b.f.r[0], b.f.r[1], b.w, b.h, 0, 0, b.w, b.h);
    g.restore();
  }

  // ---- the camera holds the middle of the climb, a little below the screen's middle ----
  let camY = 0;
  function camGoal() {
    const [, sy, sc] = tower.project(0, hero.base + RISE / 2);
    return camY + (H * CAM - sy) / Math.max(0.2, sc);
  }
  for (let i = 0; i < 12; i++) { tower.frame(camY, 0); camY = camGoal(); }

  // ---- the clock ----
  let last = performance.now(), time = 0;
  function loop(now) {
    const dt = Math.min(60, now - last); last = now;
    const k = slow ? 0.25 : 1;
    time += (dt / 1000) * k;
    if (!step) {
      hero.t += dt * k;
      while (hero.t >= holdMs()) { hero.t -= holdMs(); advance(); }
      tickDust(dt * k);
    }
    camY += (camGoal() - camY) * (1 - Math.pow(0.02, (dt / 1000) * k));
    tower.frame(camY, time);
    if (bgOn) pix.render(tower.scene, tower.camera, tower.near, tower.far);
    g.clearRect(0, 0, W, H);
    if (!bgOn) { g.fillStyle = "#0c172b"; g.fillRect(0, 0, W, H); }
    if (dustOn) drawDust();
    drawHero();
    if (step) cap.textContent = `${hero.mir ? "← " : "→ "}${hero.phase}\n${cur().s}  ${hero.phase === "move" ? `${hero.i + 1}/${CROSS.length}` : ""}`;
    requestAnimationFrame(loop);
  }

  stage.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (step) {
      if (hero.phase === "idle") jump(); else advance();
      tickDust(40);
      return;
    }
    want();
  });
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k, on = () => b.classList.toggle("on");
    if (k === "slow") slow = on();
    if (k === "step") { step = on(); cap.textContent = ""; }
    if (k === "smear") smearOn = on();
    if (k === "dust") dustOn = on();
    if (k === "bg") { bgOn = on(); gl.style.visibility = bgOn ? "visible" : "hidden"; }
    if (k === "time") { setTime((timeI + 1) % TIMES.length); b.textContent = TIMES[timeI][0]; }
  });

  window.__jump = { hero, go: want, dust: () => dust.length, box: heroBox, cam: () => camY };
  atlas.onload = () => requestAnimationFrame(loop);
}
