// Costanera: the hands and the feet.
//
// The wheel (bottom left): a tap left of its centre yanks the car a little left, right of it a little right; holding
// there keeps leaning, a little more the longer you hold. Slide the finger sideways and the wheel turns with it, as far
// as you take it. Let go and it centres itself.
//
// The pedals (bottom right, brake and gas): a touch is the pedal to the metal. A finger that travels past a small
// threshold means it wants to slide, not stamp: from then on the pedal follows the finger's height, empty at its foot,
// full at its top (and above it), so easing off or squeezing on is a slide up or down. Lift and it is released.
//
// Keys too, for a desk: arrows or WASD.
import { harmonics } from "../harmonics";
import { drawText } from "./hud.js";

const SLIDE = 12; // px a finger travels before a press becomes a slide
const NUDGE = 0.24; // how far a tap or a press yanks the wheel
const NUDGE_HOLD = 0.62; // where holding a press leans to
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function pixelCanvas(el, w, h) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  cv.className = "cs-px";
  el.appendChild(cv);
  return cv.getContext("2d");
}

export function createControls(host, { frameRadius = 28, inset = 12 } = {}) {
  const el = document.createElement("div");
  el.className = "cs-ctl";
  el.innerHTML = `<div class="cs-wheel" aria-label="Volante"></div><div class="cs-pedals"><div class="cs-pedal cs-brake" aria-label="Freno"></div><div class="cs-pedal cs-gas" aria-label="Acelerador"></div></div>`;
  host.appendChild(el);
  const wheelEl = el.querySelector(".cs-wheel");
  const brakeEl = el.querySelector(".cs-brake");
  const gasEl = el.querySelector(".cs-gas");
  // harmonics: the gas pedal sits in the frame's bottom-right corner, so that corner is the frame's curve drawn in by
  // the inset; its other corners keep their own radius
  const own = 10;
  const corner = harmonics(frameRadius, inset, own);
  gasEl.style.borderRadius = `${own}px ${own}px ${corner}px ${own}px`;
  brakeEl.style.borderRadius = `${own}px`;

  const state = { steer: 0, gas: 0, brake: 0, any: false };
  const wheelG = pixelCanvas(wheelEl, 48, 48);
  const brakeG = pixelCanvas(brakeEl, 22, 34);
  const gasG = pixelCanvas(gasEl, 18, 46);

  // ——— the wheel ———
  const W = { id: null, mode: "", side: 0, x0: 0, y0: 0, xs: 0, base: 0, t0: 0, target: 0, kickUntil: 0, held: 0 };
  wheelEl.addEventListener("pointerdown", (e) => {
    if (W.id !== null) return;
    e.preventDefault();
    wheelEl.setPointerCapture(e.pointerId);
    const r = wheelEl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    W.id = e.pointerId;
    W.mode = "press";
    W.x0 = e.clientX;
    W.y0 = e.clientY;
    W.t0 = performance.now();
    W.held = 0;
    W.side = Math.abs(e.clientX - cx) < r.width * 0.06 ? 0 : Math.sign(e.clientX - cx);
    W.radius = r.width / 2;
    W.target = W.side * NUDGE;
    state.any = true;
  });
  wheelEl.addEventListener("pointermove", (e) => {
    if (e.pointerId !== W.id) return;
    if (W.mode === "press" && Math.hypot(e.clientX - W.x0, e.clientY - W.y0) > SLIDE) {
      W.mode = "slide";
      W.xs = e.clientX;
      W.base = state.steer;
    }
    if (W.mode === "slide") W.target = clamp(W.base + (e.clientX - W.xs) / (W.radius * 0.95), -1, 1);
  });
  const wheelUp = (e) => {
    if (e.pointerId !== W.id) return;
    const now = performance.now();
    // a quick tap still gets its full yank, held for a beat
    if (W.mode === "press" && now - W.t0 < 260) W.kickUntil = Math.max(W.t0 + 220, now + 150);
    else W.kickUntil = 0;
    W.id = null;
    W.mode = "";
    if (!W.kickUntil) W.target = 0;
  };
  wheelEl.addEventListener("pointerup", wheelUp);
  wheelEl.addEventListener("pointercancel", wheelUp);

  // ——— the pedals ———
  const pedal = (elp, key) => {
    const P = { id: null, mode: "", y0: 0, x0: 0 };
    elp.addEventListener("pointerdown", (e) => {
      if (P.id !== null) return;
      e.preventDefault();
      elp.setPointerCapture(e.pointerId);
      P.id = e.pointerId;
      P.mode = "press";
      P.x0 = e.clientX;
      P.y0 = e.clientY;
      state[key] = 1;
      state.any = true;
      elp.classList.add("on");
    });
    elp.addEventListener("pointermove", (e) => {
      if (e.pointerId !== P.id) return;
      if (P.mode === "press" && Math.hypot(e.clientX - P.x0, e.clientY - P.y0) > SLIDE) P.mode = "slide";
      if (P.mode === "slide") {
        const r = elp.getBoundingClientRect();
        state[key] = clamp((r.bottom - e.clientY - r.height * 0.08) / (r.height * 0.84), 0, 1);
      }
    });
    const up = (e) => {
      if (e.pointerId !== P.id) return;
      P.id = null;
      P.mode = "";
      state[key] = 0;
      elp.classList.remove("on");
    };
    elp.addEventListener("pointerup", up);
    elp.addEventListener("pointercancel", up);
  };
  pedal(brakeEl, "brake");
  pedal(gasEl, "gas");

  // ——— keys ———
  const keys = new Set();
  const kd = (e) => {
    const k = e.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s"].includes(k)) {
      keys.add(k);
      state.any = true;
      e.preventDefault();
    }
  };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);
  let keySteer = 0;

  // ——— drawing ———
  let lastAngle = NaN;
  const drawWheel = (steer) => {
    const ang = steer * 2.1; // the wheel turns about 120° each way
    const q = Math.round(ang * 40) / 40;
    if (q === lastAngle) return;
    lastAngle = q;
    const g = wheelG;
    g.clearRect(0, 0, 48, 48);
    const c = 23.5;
    // rim: a thick ring, light on top, dark below, pixel by pixel so it stays on the grid as it turns
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 48; x++) {
        const dx = x - c, dy = y - c;
        const r = Math.hypot(dx, dy);
        if (r > 23 || r < 17) continue;
        const a = Math.atan2(dy, dx) - ang;
        const lit = -Math.sin(a) * 0.5 + 0.5;
        g.fillStyle = r > 22 || r < 18 ? "#05070c" : lit > 0.72 ? "#5d6675" : lit > 0.4 ? "#3a414d" : "#262b34";
        g.fillRect(x, y, 1, 1);
      }
    // spokes: left, right and down, and the hub
    const spoke = (a0, w) => {
      for (let t = 6; t < 18; t += 0.5) {
        const px = c + Math.cos(a0 + ang) * t, py = c + Math.sin(a0 + ang) * t;
        g.fillStyle = "#05070c";
        g.fillRect(Math.round(px - w / 2 - 1), Math.round(py - w / 2 - 1), w + 2, w + 2);
      }
      for (let t = 6; t < 18; t += 0.5) {
        const px = c + Math.cos(a0 + ang) * t, py = c + Math.sin(a0 + ang) * t;
        g.fillStyle = "#4a525f";
        g.fillRect(Math.round(px - w / 2), Math.round(py - w / 2), w, w);
      }
    };
    spoke(0, 3);
    spoke(Math.PI, 3);
    spoke(Math.PI / 2, 3);
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        const r = Math.hypot(x, y);
        if (r > 7.2) continue;
        g.fillStyle = r > 6.2 ? "#05070c" : r < 3 ? "#ff3a24" : "#2c323c";
        g.fillRect(Math.round(c + x), Math.round(c + y), 1, 1);
      }
    // the top mark, so you can see how far it's turned
    const mx = c + Math.cos(-Math.PI / 2 + ang) * 20, my = c + Math.sin(-Math.PI / 2 + ang) * 20;
    g.fillStyle = "#ffd23a";
    g.fillRect(Math.round(mx - 1.5), Math.round(my - 1.5), 3, 3);
  };
  const drawPedal = (g, w, h, value, color, label) => {
    g.clearRect(0, 0, w, h);
    const fill = Math.round(value * (h - 4));
    g.fillStyle = color;
    g.fillRect(1, h - 1 - fill, w - 2, fill);
    // the ribs of a metal pedal
    g.fillStyle = value > 0 ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.18)";
    for (let y = 6; y < h - 3; y += 4) g.fillRect(3, y, w - 6, 1);
    drawText(g, label, w / 2, 1 + (h - 9) / 2 - 10, { color: "#ffffff", outline: "#05070c", align: "center" });
  };
  let lastPed = "";

  return {
    el,
    state,
    update(dt) {
      const now = performance.now();
      // keys steer with a ramp, like a thumb would
      const kl = keys.has("arrowleft") || keys.has("a");
      const kr = keys.has("arrowright") || keys.has("d");
      const kTarget = kl === kr ? 0 : kl ? -1 : 1;
      keySteer += clamp(kTarget - keySteer, -dt * 2.6, dt * 2.6) * (kTarget === 0 ? 2 : 1);
      if (Math.abs(keySteer) < 0.01 && kTarget === 0) keySteer = 0;
      const keyGas = keys.has("arrowup") || keys.has("w") ? 1 : 0;
      const keyBrake = keys.has("arrowdown") || keys.has("s") ? 1 : 0;

      if (W.mode === "press") {
        W.held += dt;
        W.target = W.side * (NUDGE + (NUDGE_HOLD - NUDGE) * clamp((W.held - 0.18) / 0.6, 0, 1));
      }
      if (W.kickUntil && now > W.kickUntil) {
        W.kickUntil = 0;
        W.target = 0;
      }
      let s = state.steer;
      if (W.mode === "slide") s = W.target;
      else if (W.mode === "press" || W.kickUntil) s += clamp(W.target - s, -dt * 7, dt * 7);
      else if (W.id === null && !keys.size) s += clamp(0 - s, -dt * 6, dt * 6); // self-centring
      if (keySteer !== 0 || kl || kr) s = keySteer;
      state.steer = clamp(s, -1, 1);
      state.gasIn = Math.max(state.gas, keyGas);
      state.brakeIn = Math.max(state.brake, keyBrake);
      drawWheel(state.steer);
      const k = `${state.gasIn.toFixed(2)}|${state.brakeIn.toFixed(2)}`;
      if (k !== lastPed) {
        lastPed = k;
        drawPedal(brakeG, 22, 34, state.brakeIn, "#ff3a24", "BRK");
        drawPedal(gasG, 18, 46, state.gasIn, "#7cdc2c", "GAS");
      }
      return { steer: state.steer, gas: state.gasIn, brake: state.brakeIn };
    },
    stop() {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      el.remove();
    },
  };
}
