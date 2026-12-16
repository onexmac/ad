// eva04, the jump bench: the ninja's wall jumps played over the tower, to judge the character alone. Key poses of 76
// at frame 7's scale (two Weave sheets cut to the native grid), with the in-betweens and smears built from them
// (lab/jump/). Two moves, both from the crouch on a wall:
// - the cross: coil, launch smear, a clockwise tuck spin, an inverted hands-first landing on the far wall, the legs
//   swinging over to plant, then the turnaround in drawn frames (facing the wall, three-quarter, facing us, facing out),
//   never a flipped frame. About a quarter second in the air, most of the distance in the first frames;
// - the jump up: a backflip up the same wall (spring, arch, tuck, feet swinging back in, grab).
// A move off the right wall is the same move mirrored. The dust is its own track: Marcos's jump dust turned flat onto
// the wall at the push-off, puffs trailing the body, a faded slide where he lands. Tap the far side to cross, your own
// side to jump up; a tap mid-move is taken at once (ninja.js). Bench tools: slow, frame step, smear, dust, tower. Nothing here
// ships yet.
import { makeTower } from "../tower/scene.js";
import { makePixelizer } from "../tower/pixelizer.js";
import { RAMPS } from "../tower/palette.js";
import { makeNinja, CAM } from "./ninja.js";

const W = 270, H = 480, INNER = 100;

export function mountJumpLab(root) {
  root.innerHTML = `
  <div class="jl">
    <div class="jl-stage"><canvas class="jl-gl"></canvas><canvas class="jl-fx"></canvas></div>
    <div class="jl-hud"><span class="jl-h">0</span><i>m</i></div>
    <div class="jl-cap"></div>
    <div class="jl-hint">tap the far side to cross · your side to jump up</div>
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

  // ---- the ninja (ninja.js), and the camera holding the middle of his climb ----
  let slow = false, step = false, bgOn = true;
  const ninja = makeNinja({ tower, INNER, H, onClimb: (c) => { hud.textContent = (c / 40).toFixed(1); }, onFirst: () => { hint.style.opacity = 0; } });
  const hero = ninja.hero;
  let camY = 0;
  const camGoal = () => ninja.camGoal(camY, CAM);
  for (let i = 0; i < 12; i++) { tower.frame(camY, 0); camY = camGoal(); }

  // ---- the clock ----
  let last = performance.now(), time = 0;
  function loop(now) {
    const dt = Math.min(60, now - last); last = now;
    const k = slow ? 0.25 : 1;
    time += (dt / 1000) * k;
    if (!step) ninja.tick(dt * k);
    camY += (camGoal() - camY) * (1 - Math.pow(0.02, (dt / 1000) * k));
    tower.frame(camY, time);
    if (bgOn) pix.render(tower.scene, tower.camera, tower.near, tower.far);
    g.clearRect(0, 0, W, H);
    if (!bgOn) { g.fillStyle = "#0c172b"; g.fillRect(0, 0, W, H); }
    ninja.draw(g);
    if (step) cap.textContent = `${hero.mir ? "← " : "→ "}${hero.phase}\n${hero.phase === "move" ? hero.move : ""} ${ninja.cur().s}  ${hero.phase === "move" ? `${hero.i + 1}/${ninja.M().frames.length}` : ""}`;
    requestAnimationFrame(loop);
  }

  const tapRight = (e) => { const r = stage.getBoundingClientRect(); return e.clientX - r.left > r.width / 2; };
  stage.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (step) {
      if (hero.phase === "idle") ninja.jump(tapRight(e) === ninja.onRight() ? "hop" : "cross"); else ninja.advance();
      ninja.tickDust(40);
      return;
    }
    ninja.want(tapRight(e));
  });
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k, on = () => b.classList.toggle("on");
    if (k === "slow") slow = on();
    if (k === "step") { step = on(); cap.textContent = ""; }
    if (k === "smear") ninja.opts.smear = on();
    if (k === "dust") ninja.opts.dust = on();
    if (k === "bg") { bgOn = on(); gl.style.visibility = bgOn ? "visible" : "hidden"; }
    if (k === "time") { setTime((timeI + 1) % TIMES.length); b.textContent = TIMES[timeI][0]; }
  });

  window.__jump = { hero, go: ninja.want, dust: ninja.dust, box: ninja.box, cam: () => camY };
  ninja.ready.then(() => requestAnimationFrame(loop));
}
