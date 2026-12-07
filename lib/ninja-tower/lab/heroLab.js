// eva01, the hero bench: the hero's drawings played at their real timing, big enough to judge every pixel. Two
// stages (the breathing idle and the wall jump), the timing strip under each, and the bench tools: speed and a
// frame-by-frame step. Nothing here ships with the game; it only reads the same drawings the game will use.
import { HERO_PAL, HERO_IDLE, HERO_JUMP } from "../hero.js";

const FPS = 24;
// where each jump drawing sits on its way across: x of the sprite's left edge, y of its top, from the left wall
const PATH = [[8, 0], [8, 0], [14, -6], [30, -16], [40, -20], [48, -21], [56, -19], [62, -14], [72, -16], [72, -16]];

function paint(g, rows, x, y, flip) {
  const w = rows[0].length;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      g.fillStyle = HERO_PAL[ch];
      g.fillRect(x + (flip ? w - 1 - c : c), y + r, 1, 1);
    }
  }
}

function timeline(seq) {
  const at = [];
  let total = 0;
  for (const d of seq) { at.push(total); total += d.t; }
  return { at, total, pick: (f) => { const k = ((f % total) + total) % total; let i = 0; while (i + 1 < seq.length && at[i + 1] <= k) i++; return i; } };
}

export function mountHeroLab(root) {
  root.innerHTML = `
  <div class="lab">
    <header><b>NINJA TOWER</b><span>eva01 · the hero</span></header>
    <section><h2>Idle <i>heavy breathing · on threes, a hold of six at the top and the bottom</i></h2>
      <canvas id="idle"></canvas><div class="strip" id="idleStrip"></div></section>
    <section><h2>Wall jump <i>on threes · holds on the crouch and the landing</i></h2>
      <canvas id="jump"></canvas><div class="strip" id="jumpStrip"></div></section>
    <nav>
      <button data-s="1" class="on">1×</button><button data-s="0.5">½×</button><button data-s="0.25">¼×</button>
      <button id="step">step ›</button><button id="play">pause</button>
    </nav>
  </div>`;
  const css = document.createElement("style");
  css.textContent = `
  html,body{overflow:auto!important;height:auto!important;position:static!important;overscroll-behavior:auto!important;touch-action:auto!important}
  .lab{min-height:100dvh;background:#1c1b1e;color:#d8d4cf;font:12px/1.4 ui-monospace,Menlo,monospace;padding:18px 14px 90px;box-sizing:border-box}
  .lab header{display:flex;justify-content:space-between;letter-spacing:.12em;margin-bottom:14px;color:#9a96a0}
  .lab header b{color:#e2ded9}
  .lab h2{font:600 12px ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;margin:18px 0 8px}
  .lab h2 i{display:block;font-style:normal;font-weight:400;text-transform:none;letter-spacing:0;color:#8a8690;margin-top:2px}
  .lab canvas{display:block;width:100%;margin:0 auto;image-rendering:pixelated;border-radius:14px;background:#bdb8b1}
  .lab #jump{width:auto;height:min(56vh,440px);max-width:100%}
  .lab .strip{display:flex;gap:4px;overflow-x:auto;margin-top:8px;padding-bottom:4px}
  .lab .strip div{flex:none;background:#2a292d;border-radius:8px;padding:4px 4px 2px;text-align:center;color:#8a8690;border:1px solid transparent}
  .lab .strip div.on{border-color:#e2ded9;color:#e2ded9}
  .lab .strip canvas{width:auto;height:60px;background:#bdb8b1;border-radius:4px}
  .lab nav{position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;justify-content:center;padding:12px 12px calc(12px + env(safe-area-inset-bottom));background:#141316;border-top:1px solid #2e2d32}
  .lab nav button{font:12px ui-monospace,Menlo,monospace;color:#d8d4cf;background:#2a292d;border:0;border-radius:10px;padding:10px 12px}
  .lab nav button.on{background:#e2ded9;color:#141316}`;
  document.head.appendChild(css);

  // the stages, drawn at the art's own resolution and scaled up by whole pixels
  const idleC = root.querySelector("#idle"), jumpC = root.querySelector("#jump");
  idleC.width = 64; idleC.height = 48;
  jumpC.width = 100; jumpC.height = 112;
  const gi = idleC.getContext("2d"), gj = jumpC.getContext("2d");

  function strip(el, seq, flipAll) {
    const cells = seq.map((d) => {
      const cell = document.createElement("div");
      const c = document.createElement("canvas");
      c.width = d.rows[0].length; c.height = d.rows.length;
      paint(c.getContext("2d"), d.rows, 0, 0, flipAll);
      cell.appendChild(c);
      cell.appendChild(document.createTextNode(d.t + "f"));
      el.appendChild(cell);
      return cell;
    });
    return (i) => cells.forEach((c, k) => c.classList.toggle("on", k === i));
  }
  const markIdle = strip(root.querySelector("#idleStrip"), HERO_IDLE);
  const markJump = strip(root.querySelector("#jumpStrip"), HERO_JUMP);
  const tI = timeline(HERO_IDLE), tJ = timeline(HERO_JUMP);

  function drawIdle(f) {
    const i = tI.pick(f);
    gi.fillStyle = "#bdb8b1"; gi.fillRect(0, 0, 64, 48);
    gi.fillStyle = "#a9a39b"; gi.fillRect(0, 42, 64, 6);
    gi.fillStyle = "#9a948c"; gi.fillRect(22, 42, 20, 1);
    paint(gi, HERO_IDLE[i].rows, 21, 5, false);
    markIdle(i);
  }
  function drawJump(f) {
    // two passes, left to right then right to left, each a step higher; then it starts again
    const pass = Math.floor(f / tJ.total) % 2, i = tJ.pick(f);
    const [px, py] = PATH[i];
    const base = 70 - pass * 16;
    gj.fillStyle = "#bdb8b1"; gj.fillRect(0, 0, 100, 112);
    for (const wx of [0, 92]) {
      gj.fillStyle = "#4a4650"; gj.fillRect(wx, 0, 8, 112);
      gj.fillStyle = "#3c3942";
      for (let y = 0; y < 112; y += 6) gj.fillRect(wx, y, 8, 1);
      gj.fillStyle = "#5c5862"; gj.fillRect(wx === 0 ? 7 : 92, 0, 1, 112);
    }
    // a pass from the right wall is the same drawings mirrored
    const x = pass === 0 ? px : 100 - px - 20;
    paint(gj, HERO_JUMP[i].rows, x, base + py, pass === 1);
    markJump(i);
  }

  let speed = 1, playing = true, frame = 0, acc = 0, last = performance.now(), raf = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    if (playing) { acc += dt * FPS * speed; while (acc >= 1) { acc -= 1; frame++; } }
    drawIdle(frame); drawJump(frame);
  }
  raf = requestAnimationFrame(loop);
  root.querySelectorAll("nav [data-s]").forEach((b) => b.addEventListener("click", () => {
    speed = Number(b.dataset.s);
    root.querySelectorAll("nav [data-s]").forEach((x) => x.classList.toggle("on", x === b));
  }));
  const playB = root.querySelector("#play");
  playB.addEventListener("click", () => { playing = !playing; playB.textContent = playing ? "pause" : "play"; });
  // step: to the next drawing of the jump, not the next frame, since the drawings are what is being judged
  root.querySelector("#step").addEventListener("click", () => {
    playing = false; playB.textContent = "play";
    const k = frame % tJ.total, i = tJ.pick(frame);
    frame += (i + 1 < HERO_JUMP.length ? tJ.at[i + 1] : tJ.total) - k;
  });
  return { destroy() { cancelAnimationFrame(raf); css.remove(); root.innerHTML = ""; } };
}
