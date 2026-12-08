// eva04, the jump bench: the ninja's wall jumps played over the tower, to judge the character alone. Two moves, both
// from Veo clips shot on flat colour and cut to the native grid (the cuts and the atlas: lab/jump/): the cross (leap,
// flip, land on the far wall, turn back in drawn frames) and the hop (kick up, backflip, re-grab the same wall
// higher). Every move starts from the same crouch and ends in it, so they chain without a cut: a move from the right
// wall is the same clip mirrored, joined crouch to crouch. The dust is its own track, laid on top: Marcos's jump
// dust (ring, side clouds, a plume) turned flat onto the wall at the push-off, a few puffs trailing the body, and a
// faded slide where he lands. Tap the far side to cross, your own side to hop. Bench tools: slow, frame step, dust,
// tower. Nothing here ships yet.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import atlasUrl from "./jump/atlas.png";
import ATLAS from "./jump/atlas.json";

const W = 270, H = 480, INNER = 100, FPS = 24;
const GAP = ATLAS.gap;                       // the wall gap in the clips, in native pixels (= 2 × INNER)
// frame numbers in each clip (24 fps): the crouch it starts from, the move, the cling it holds, the gather back into
// the crouch; when the feet leave the wall (lift dust), when he lands (land dust), the frames that trail dust
const CLIPS = {
  cross: { start: 8, move: [9, 47], idle: [48, 84], gather: [85, 89], lift: 12, land: 28, trail: [13, 27], crosses: true },
  hop: { start: 3, move: [4, 47], idle: [48, 84], gather: [85, 89], lift: 12, land: 40, trail: [20, 39], crosses: false },
};
const SPEED = { move: 1.35, gather: 2, idle: 0.5 };   // playback rates on the 24 fps clock
const CAM = 0.84;                              // where his middle sits on the screen, from the top
const LIFT_MS = 40, TRAIL_MS = 45, LAND_MS = [55, 60, 70, 85, 95, 110, 120];

export function mountJumpLab(root) {
  root.innerHTML = `
  <div class="jl">
    <div class="jl-stage"><canvas class="jl-gl"></canvas><canvas class="jl-fx"></canvas></div>
    <div class="jl-hud"><span class="jl-h">0</span><i>m</i></div>
    <div class="jl-cap"></div>
    <div class="jl-hint">tap the far side to cross · your side to hop</div>
    <nav class="jl-bar">
      <button data-k="slow">SLOW</button>
      <button data-k="step">FRAMES</button>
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

  const F = (clip, n) => ATLAS.f[`${clip}${n}`];
  const bottom = (clip, n) => F(clip, n).y + F(clip, n).r[3];

  // ---- the ninja: which clip, which frame, which way round, and how far up the clip's own frame sits ----
  const hero = { clip: "cross", mir: false, off: 0, phase: "rest", n: 1, t: 0, next: null, dir: 1 };
  hero.off = -bottom("cross", 1);
  let dust = [];       // live dust: { kind, i, t, x, y, rot, alpha }
  let slow = false, step = false, dustOn = true, bgOn = true, climbed = 0;

  // clip pixel (x from the left wall's face, y down, the move's offset already in) → the play plane (world x, y up)
  const world = (x, y) => [-INNER + x, -y];
  function frameBox(clip, n, mir, off) {
    const f = F(clip, n), w = f.r[2], h = f.r[3];
    const x = mir ? GAP - f.x - w : f.x;
    return { x, y: f.y + off, w, h };
  }

  function begin(kind) {
    // a move starts from the crouch the last one gathered into (or the first rest): place it so its crouch's feet
    // land exactly where the last crouch's feet are
    const rest = hero.phase === "rest";
    const prev = rest ? ["cross", 1] : [hero.clip, CLIPS[hero.clip].gather[1]];
    const c = CLIPS[kind];
    hero.off = hero.off + bottom(prev[0], prev[1]) - bottom(kind, c.start);
    // after a cross the ninja is on the clip's far wall: the next clip is read the other way round
    if (!rest && CLIPS[hero.clip].crosses) hero.mir = !hero.mir;
    hero.clip = kind; hero.n = c.move[0]; hero.phase = "move"; hero.t = 0; hero.next = null;
    hint.style.opacity = 0;
  }
  function wantMove(kind) {
    if (hero.phase === "rest") return begin(kind);
    if (hero.phase === "idle") { hero.phase = "gather"; hero.n = CLIPS[hero.clip].gather[0]; hero.t = 0; hero.next = kind; return; }
    hero.next = kind;    // queued: played as soon as this move lands
  }
  function onFrame() {
    const c = CLIPS[hero.clip];
    if (hero.phase === "move") {
      if (hero.n === c.lift) spawnLift();
      if (hero.n >= c.trail[0] && hero.n <= c.trail[1] && (hero.n - c.trail[0]) % 2 === 0) spawnTrail();
      if (hero.n === c.land) spawnLand();
    }
  }
  function advance() {
    const c = CLIPS[hero.clip];
    if (hero.phase === "rest") { hero.n = hero.n >= 8 ? 1 : hero.n + 1; return; }
    if (hero.phase === "move") {
      if (hero.n < c.move[1]) { hero.n++; onFrame(); return; }
      climbed += bottom(hero.clip, c.start) - bottom(hero.clip, c.move[1]);
      hud.textContent = (climbed / 40).toFixed(1);
      hero.phase = hero.next ? "gather" : "idle"; hero.n = hero.next ? c.gather[0] : c.idle[0]; hero.dir = 1;
      return;
    }
    if (hero.phase === "idle") {
      hero.n += hero.dir;
      if (hero.n >= c.idle[1] || hero.n <= c.idle[0]) hero.dir *= -1;
      return;
    }
    if (hero.phase === "gather") {
      if (hero.n < c.gather[1]) { hero.n++; return; }
      begin(hero.next ?? "cross");
    }
  }
  // the side the ninja is on now (0 left, 1 right), for reading a tap
  function side() {
    const c = CLIPS[hero.clip];
    const far = hero.phase !== "rest" && c.crosses && (hero.phase !== "move" || hero.n >= c.land);
    return (hero.mir ? 1 : 0) ^ (far ? 1 : 0);
  }
  const drawMir = () => hero.mir;

  // ---- dust: its own track, on the play plane, turned onto the wall it comes off ----
  function wallPoint(clip, n, mir, atRight, yFrac) {
    const b = frameBox(clip, n, mir, hero.off);
    return world(atRight ? GAP : 0, b.y + b.h * yFrac);
  }
  function spawnLift() {
    const c = CLIPS[hero.clip], m = drawMir();
    const right = m;                          // every clip starts on its left wall; mirrored, that is the right
    const [x, y] = wallPoint(hero.clip, c.start, m, right, 0.72);
    dust.push({ kind: "lift", i: 0, t: 0, x, y, rot: right ? -1 : 1, alpha: 1, n: 35, ms: () => LIFT_MS });
  }
  function spawnTrail() {
    const b = frameBox(hero.clip, hero.n, drawMir(), hero.off);
    const [x, y] = world(b.x + b.w / 2, b.y + b.h * 0.7);
    dust.push({ kind: "trail", i: 4, t: 0, x, y, rot: 0, alpha: 0.85, n: 20, ms: () => TRAIL_MS });
  }
  function spawnLand() {
    const c = CLIPS[hero.clip], m = drawMir();
    const right = c.crosses ? !m : m;
    const [x, y] = wallPoint(hero.clip, c.land, m, right, 0.55);
    dust.push({ kind: "land", i: 0, t: 0, x, y, rot: right ? -1 : 1, alpha: 0.7, n: 7, ms: (i) => LAND_MS[i] });
  }
  function tickDust(dt) {
    for (const d of dust) {
      d.t += dt;
      while (d.i < d.n && d.t >= d.ms(d.i)) { d.t -= d.ms(d.i); d.i++; if (d.kind === "trail") d.y += 0.4; }
    }
    dust = dust.filter((d) => d.i < d.n);
  }
  function drawDust() {
    for (const d of dust) {
      const f = ATLAS.f[`${d.kind}${d.i}`];
      if (!f) continue;
      const [sx, sy] = tower.project(d.x, d.y);
      g.save();
      g.globalAlpha = d.alpha;
      g.translate(Math.round(sx), Math.round(sy));
      // dust is drawn ground-up; on a wall its ground is the wall: a quarter turn, away from the wall
      if (d.rot) g.rotate((d.rot * Math.PI) / 2);
      // the lift dust's ground line sits at 60% of its cell; the others at their bottom
      const cellW = d.kind === "lift" ? 102 : d.kind === "trail" ? 28 : 74, groundY = d.kind === "lift" ? 46 : d.kind === "trail" ? 20 : 36;
      const dx = f.o[0] - cellW / 2, dy = f.o[1] - groundY;
      g.drawImage(atlas, f.r[0], f.r[1], f.r[2], f.r[3], Math.round(dx), Math.round(dy), f.r[2], f.r[3]);
      g.restore();
    }
  }

  // The walls narrow with the tower's perspective but the drawings never scale (pixel art is never resampled): a
  // frame touching a wall is pinned to that wall's face at its height, a frame in the air sits where its middle falls
  // between the two faces. Low on the screen, where he lives, a unit is close to a pixel, so the two hardly differ.
  function heroAt(b) {
    const cy = b.y + b.h / 2;
    const [lx, sy] = tower.project(-INNER, -cy), [rx] = tower.project(INNER, -cy);
    let x;
    if (b.x <= 1.5) x = lx;
    else if (b.x + b.w >= GAP - 1.5) x = rx - b.w;
    else x = lx + ((b.x + b.w / 2) / GAP) * (rx - lx) - b.w / 2;
    return [Math.round(x), Math.round(sy - b.h / 2)];
  }
  function drawHero() {
    const m = drawMir();
    const f = F(hero.clip, hero.n);
    const b = frameBox(hero.clip, hero.n, m, hero.off);
    const [sx, sy] = heroAt(b);
    g.save();
    if (m) { g.translate(sx + f.r[2], sy); g.scale(-1, 1); }
    else g.translate(sx, sy);
    g.drawImage(atlas, f.r[0], f.r[1], f.r[2], f.r[3], 0, 0, f.r[2], f.r[3]);
    g.restore();
  }

  // ---- the camera follows the ninja's middle, a little below the screen's middle ----
  let camY = 0;
  // where the camera should be for the ninja's middle to sit at 60% of the screen (one unit up moves him sc down)
  function camGoal() {
    const b = frameBox(hero.clip, hero.n, drawMir(), hero.off);
    const [, sy, sc] = tower.project(0, -(b.y + b.h / 2));
    return camY + (H * CAM - sy) / Math.max(0.2, sc);
  }
  for (let i = 0; i < 12; i++) { tower.frame(camY, 0); camY = camGoal(); }

  // ---- the clock ----
  let last = performance.now(), acc = 0, time = 0;
  function loop(now) {
    const dt = Math.min(60, now - last); last = now;
    const k = slow ? 0.25 : 1;
    time += (dt / 1000) * k;
    if (!step) {
      const rate = hero.phase === "move" ? SPEED.move : hero.phase === "gather" ? SPEED.gather : SPEED.idle;
      acc += (dt / 1000) * k * FPS * rate;
      while (acc >= 1) { acc -= 1; advance(); }
      tickDust(dt * k);
    }
    // the camera eases toward the ninja; whole units only (the tower snaps it anyway)
    const goal = camGoal();
    camY += (goal - camY) * (1 - Math.pow(0.03, (dt / 1000) * k));
    tower.frame(camY, time);
    if (bgOn) pix.render(tower.scene, tower.camera, tower.near, tower.far);
    g.clearRect(0, 0, W, H);
    if (!bgOn) { g.fillStyle = "#0c172b"; g.fillRect(0, 0, W, H); }
    if (dustOn) drawDust();
    drawHero();
    if (step) cap.textContent = `${hero.clip}${hero.mir ? " ←" : " →"}  ${hero.phase}\nframe ${String(hero.n).padStart(2, "0")} / 96`;
    requestAnimationFrame(loop);
  }

  stage.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (step) {
      if (hero.phase === "rest") begin("cross"); else advance();
      tickDust(1000 / FPS / SPEED.move);
      return;
    }
    const r = stage.getBoundingClientRect();
    const tapRight = e.clientX - r.left > r.width / 2;
    const s = side();
    wantMove(tapRight !== (s === 1) ? "cross" : "hop");
  });
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k, on = () => b.classList.toggle("on");
    if (k === "slow") slow = on();
    if (k === "step") { step = on(); cap.textContent = ""; }
    if (k === "dust") dustOn = on();
    if (k === "bg") { bgOn = on(); gl.style.visibility = bgOn ? "visible" : "hidden"; }
    if (k === "time") { setTime((timeI + 1) % TIMES.length); b.textContent = TIMES[timeI][0]; }
  });

  window.__jump = { hero, go: (k) => wantMove(k), dust: () => dust.length, cam: () => { const b = frameBox(hero.clip, hero.n, drawMir(), hero.off); return { camY, p: tower.project(0, -(b.y + b.h / 2)), wy: -(b.y + b.h / 2) }; } };
  atlas.onload = () => requestAnimationFrame(loop);
}
