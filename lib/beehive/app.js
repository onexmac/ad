// Beehive: Adelante's devices, one sheet each, down the page. The app and its artifact both mount this.
// mountBeehive(root, { sketchBase: url-of-the-photo-folder, version }) builds the page; each device is a 3D stage in
// the studio (studio.js) with its parts lettered as in Marcos's sketch, a spec block, and a round folder key that
// opens the sketches the device was drawn from.
import { mountVvv } from "../../components/vvv/plain";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createStudio } from "./studio.js";
import { buildBee1, BEE1 } from "./bee1.js";
import { buildTars, TARS } from "./tars.js";

const MARK_PATH = "M0 0H45.645L87.8835 70.7845H41.4411L0 0ZM72.5219 20.6455H118.403L133.203 45.715H162.804L148.004 70.7845H102.257L72.5219 20.6455Z";
const mark = (cls) => `<svg class="${cls}" viewBox="0 0 162.804 70.7845" role="img" aria-label="Adelante"><path fill="currentColor" fill-rule="evenodd" d="${MARK_PATH}"/></svg>`;
const FOLDER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8.8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M3.5 10h17" stroke="currentColor" stroke-width="1.5"/></svg>`;

// Every device on the page, in order. A second one goes under Bee1.
const DEVICES = [
  {
    ...BEE1,
    no: "01",
    build: buildBee1,
    sketches: ["bee1-sketch.jpg"],
    spec: [
      ["Piezas", "29", "parts"],
      ["Aluminio", "A B C ×3", "aluminium"],
      ["Plástico AD", "E F ×2", "AD plastic"],
      ["Tornillo", "G ×12", "M5 wafer"],
      ["Arandela", "H ×12", "washer"],
      ["Sockets", "B → I · E → J", "fit"],
    ],
  },
  {
    ...TARS,
    no: "02",
    build: buildTars,
    sketches: ["tars-sketch.jpg", "tars-slide.jpg"],
    spec: [
      ["Estructura", "FR ×1", "aluminium tube 15"],
      ["Paneles AD", "×6", "AD plastic"],
      ["Gaveta", "DR ×1", "drawer"],
      ["Rampa", "SL · 13 topes", "slide, bumps"],
      ["Visión", "RPi + cámara", "piece count"],
      ["Energía", "SK + BA 20V", "slide-on pack"],
      ["Tornillo", "G ×32", "M5 wafer"],
    ],
  },
];

export function mountBeehive(root, opts = {}) {
  const base = opts.sketchBase ?? "/ad/beehive/";
  root.innerHTML = `
  <div class="bh">
    <header class="bh-head">
      <div class="bh-top">
        ${mark("bh-mark")}
        <pre class="bh-config">[CONFIG.LAB] /* AUTOBOD */ = {
DISEÑO: 'ADELANTE' // DESIGN
SERIE: 'BEE' // DEVICES
EN BANCO: ${DEVICES.length} // ON THE BENCH</pre>
      </div>
      <h1 class="bh-title">Autobod</h1>
      <p class="bh-sub">DISPOSITIVOS ADELANTE [VOL.1] | ${DEVICES.map((d) => `<span class="bh-box">${d.name.toUpperCase()}</span>`).join(" ")}</p>
    </header>
    <main class="bh-list"></main>
    <footer class="bh-foot">${mark("bh-mark-s")}<span>Diseñado por <b>Adelante</b></span>${opts.version ? `<button class="bh-ver" type="button" aria-label="Versión ${opts.version}: ver los cambios">${opts.version}</button>` : ""}</footer>
  </div>
  <div class="bh-photo" hidden>
    <div class="bh-photo-dim"></div>
    <img class="bh-photo-img" alt="" draggable="false">
    <p class="bh-photo-cap"></p>
    <button class="bh-photo-x" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
  </div>`;
  // vvt: the page scrolls inside a frame on a black ground that runs to the screen's top, so nothing of what's
  // behind (white, in the Claude app's artifact viewer) shows in the bounce, at the top or the bottom.
  const vvt = mountVvv(root, { fit: "tall", radius: 28, gutter: 6, className: "bh-frame" });
  vvt.frame.appendChild(root.querySelector(".bh"));
  const list = root.querySelector(".bh-list");
  const photo = photoViewer(root.querySelector(".bh-photo"));
  const verKey = root.querySelector(".bh-ver");
  if (verKey) {
    const log = changeLog(root, opts);
    verKey.addEventListener("click", () => log.open());
  }
  const stops = DEVICES.map((d) => {
    const sec = document.createElement("section");
    sec.className = "bh-dev";
    sec.innerHTML = `
      <div class="bh-label"><span class="bh-no">${d.no}</span><span>${d.name.toUpperCase()}</span><span class="bh-dim">${d.size.join(" × ")} mm</span></div>
      <div class="bh-stage" aria-label="Modelo 3D de ${d.name}. Tocá para ensamblar o explotar; arrastrá para girar.">
        <svg class="bh-lines" aria-hidden="true"></svg>
        <div class="bh-tags" aria-hidden="true"></div>
        <pre class="bh-hub">${d.name.toUpperCase()} }\nNO.${d.no}</pre>
        <p class="bh-state" aria-live="polite">EXPLOTADO</p>
        <button class="bh-go" type="button" aria-label="Ensamblar"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3"/></svg></button>
        <button class="bh-folder" type="button" aria-label="Ver el boceto original">${FOLDER}</button>
        <p class="bh-msg">Cargando modelo 3D…</p>
      </div>
      <div class="bh-spec">
        <p class="bh-brace">{</p>
        <p class="bh-k">[PARÁMETROS]</p>
        <p class="bh-big"><span class="bh-eq">MEDIDAS =</span> ${d.size.map((n) => `<b>${n}</b>`).join('<i>×</i>')} <span class="bh-unit">// MM</span></p>
        <dl>${d.spec.map(([k, v, en]) => `<div><dt>${k}</dt><dd>= ${v} <span>// ${en.toUpperCase()}</span></dd></div>`).join("")}</dl>
        <p class="bh-brace">}</p>
      </div>`;
    list.append(sec);
    const folder = sec.querySelector(".bh-folder");
    folder.addEventListener("click", () => photo.open(d.sketches.map((f) => base + f), folder, d.name));
    try {
      return device(sec.querySelector(".bh-stage"), d);
    } catch (err) {
      console.error(err);
      sec.querySelector(".bh-msg").textContent = "Este dispositivo no pudo abrir el visor 3D (WebGL).";
      return null;
    }
  });
  return () => {
    stops.forEach((s) => s?.());
    vvt.stop();
  };
}

/* ---------- one device on its stage ---------- */
function device(stage, d) {
  const S = createStudio(stage);
  const { scene, camera, renderer } = S;
  const model = d.build();
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 260;
  controls.maxDistance = 2600;
  const TARGET = new THREE.Vector3(...model.target);
  controls.target.copy(TARGET);

  const parts = model.DEF.map((p) => {
    const g = new THREE.Group();
    const first = p.mesh[0][0];
    first.computeBoundingBox();
    const base = first.boundingBox.getCenter(new THREE.Vector3());
    p.etchMat = p.mesh.find(([, m]) => m && m.userData?.etch)?.[1];
    for (const [geo, mat] of p.mesh) {
      geo.translate(-base.x, -base.y, -base.z);
      geo.computeBoundingBox();
      const m = new THREE.Mesh(geo, mat);
      // the engraving's floor sits half a millimetre down: a shadow map can't resolve that, it only steps
      m.castShadow = m.receiveShadow = mat !== p.etchMat;
      g.add(m);
    }
    g.position.copy(base);
    scene.add(g);
    const guide = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([base.clone(), base.clone()]),
      new THREE.LineDashedMaterial({ color: 0xe9ecef, dashSize: 5, gapSize: 4, transparent: true, opacity: 0.5, depthWrite: false }),
    );
    scene.add(guide);
    return { ...p, g, base, v: new THREE.Vector3(...p.v), open: p.open && new THREE.Vector3(...p.open), guide, a: -1, o: 0 };
  });
  for (const p of parts) for (const ch of p.g.children) ch.userData.part = p;
  const byKey = Object.fromEntries(parts.filter((p) => p.key).map((p) => [p.key, p]));

  // callouts: a square on the part, a code beside it, a hairline to the hub in the corner (the poster's way)
  const tagsEl = stage.querySelector(".bh-tags"), lines = stage.querySelector(".bh-lines");
  const NS = "http://www.w3.org/2000/svg";
  const mk = (key, at, label, sock) => {
    const p = byKey[sock ? "C" : key];
    const el = document.createElement("div");
    el.className = "bh-tag" + (p.acc ? " acc" : "") + (sock ? " sk" : "");
    el.innerHTML = `<i></i><span>${sock ? key : label || p.code}</span>`;
    tagsEl.append(el);
    const ln = document.createElementNS(NS, "line");
    if (p.acc) ln.setAttribute("class", "acc");
    if (!sock) lines.append(ln);
    return { el, ln: sock ? null : ln, p, at: new THREE.Vector3(...at) };
  };
  const TAGS = [...model.TAGS.map(([k, at, label]) => mk(k, at, label)), ...model.SOCKETS.map(([k, at]) => mk(k, at, null, true))];

  const PTS = [[], []];
  for (const p of parts)
    for (const ch of p.g.children) {
      const b = ch.geometry.boundingBox;
      for (const s of [0, 1]) for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) PTS[s].push(new THREE.Vector3(x, y, z).add(p.base).addScaledVector(p.v, s));
    }

  let e = 1, goal = 1, dirty = true, moved = false, dFit = [600, 900];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const DIR = new THREE.Vector3(0.6, 0.42, 0.68).normalize();
  function measure() {
    const f = DIR.clone().negate(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.97, th = tv * camera.aspect * 0.98;
    dFit = PTS.map((set, s) => {
      let dd = 0;
      for (const p of set) { const q = p.clone().sub(TARGET); dd = Math.max(dd, Math.abs(q.dot(r)) / th - q.dot(f), Math.abs(q.dot(u) + 6) / tv - q.dot(f)); }
      return dd * (s ? 1 : 1.12);
    });
  }
  function fit() {
    const dd = dFit[0] + (dFit[1] - dFit[0]) * ease(e);
    controls.target.copy(TARGET);
    camera.position.copy(TARGET).addScaledVector(DIR, dd);
    camera.lookAt(TARGET);
    controls.update();
    dirty = true;
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    S.setSize(w, h);
    lines.setAttribute("viewBox", `0 0 ${w} ${h}`);
    measure();
    if (!moved) fit();
    dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  controls.addEventListener("start", () => { moved = true; });
  controls.addEventListener("change", () => { dirty = true; });

  const stateEl = stage.querySelector(".bh-state"), go = stage.querySelector(".bh-go");
  // Both ways alike: 1.5 s, each part setting off at speed and easing out, exploding and assembling (Marcos, 7 Dec:
  // "Explosion faster and ease out", then "Implosion has to have the same speed"). Each part runs its own clock
  // from where it was when the key was pressed, so turning back midway never jumps.
  const DUR = 1.5, SPAN = 0.6;
  const outQ = (t) => 1 - (1 - t) ** 4;
  let clock = 0, e0 = e, run = 0;
  // The key's icon follows the device: a rounded hollow square when exploded, four dots when assembled, morphing
  // with the parts. One rect: four dashes centred on its corners, as long as a quarter of the outline (a closed
  // square) or nothing (round caps alone: dots), the stroke thickening as they shrink.
  const icon = go.querySelector("rect"), RQ = (4 * (12 - 6) + 2 * Math.PI * 3) / 4, C1 = 6 + (Math.PI * 3) / 4;
  function morph(t) {
    const L = Math.max(0.001, RQ * t);
    icon.setAttribute("stroke-dasharray", `${L} ${Math.max(0.001, RQ - L)}`);
    icon.setAttribute("stroke-dashoffset", `${L / 2 - C1}`);
    icon.setAttribute("stroke-width", `${4.8 - 2.8 * t}`);
  }
  function partAt(p) {
    if (p.from === undefined) return ease(Math.min(1, Math.max(0, (e - p.k * SPAN) / (1 - SPAN))));
    const D = DUR, dist = Math.max(0.15, Math.abs(goal - e0));
    const delay = (goal ? p.k * SPAN : SPAN * (1 - p.k)) * D * dist, dur = (1 - SPAN) * D * dist;
    const t = Math.min(1, Math.max(0, (clock - delay) / dur));
    return p.from + (goal - p.from) * outQ(t);
  }
  function apply() {
    for (const p of parts) {
      const a = partAt(p), o = p.open ? dA : 0;
      if (a === p.a && o === p.o) continue;
      p.a = a; p.o = o;
      p.g.position.copy(p.base).addScaledVector(p.v, a);
      if (p.open) p.g.position.addScaledVector(p.open, o);
      if (p.spin) p.g.rotation.x = p.spin * a * Math.PI * 6; // screws turn as they drive in
      if (p.axis) p.g.quaternion.setFromAxisAngle(p.axis, a * Math.PI * 6);
      const pos = p.guide.geometry.attributes.position;
      pos.setXYZ(1, p.g.position.x, p.g.position.y, p.g.position.z);
      pos.needsUpdate = true;
      p.guide.computeLineDistances();
      p.guide.material.opacity = 0.5 * a;
      p.guide.visible = a > 0.02;
    }
    stateEl.textContent = e === 0 ? "ENSAMBLADO" : e === 1 ? "EXPLOTADO" : goal < e ? "ENSAMBLANDO…" : goal > e ? "EXPLOTANDO…" : "PARCIAL";
    go.setAttribute("aria-label", goal === 0 || (goal === e && e < 0.5) ? "Explotar" : "Ensamblar");
    morph(ease(e));
    if (!moved) fit();
    S.shadowsDirty();
    dirty = true;
  }
  const toggle = () => {
    goal = goal === 0 || (goal === e && e < 0.5) ? 1 : 0;
    for (const p of parts) p.from = p.a ?? e;
    clock = 0; e0 = e; run = DUR * Math.max(0.15, Math.abs(goal - e0));
    apply();
  };
  go.addEventListener("click", toggle);
  // A drawer opens on its own (Marcos, 7 Dec: "Tapping the drawer should only open the drawer"): a tap on it, or on
  // the screws of its plate, slides it out or back in 0.7 s, easing out both ways; the rest of the machine stays.
  const DDUR = 0.7;
  let dA = 0, dGoal = 0, dFrom = 0, dClock = 0;
  const slide = () => { dGoal = dGoal ? 0 : 1; dFrom = dA; dClock = 0; };
  // The machine turns only when the touch lands on it (Marcos, 7 Dec: "The machines should rotate only if they are
  // touched directly ... but if user slides on the bg mostly it would scroll not slide the camera"). A touch counts
  // as on the model when a ray through it, or through any of eight points GRAB px around it, hits a part: a little
  // buffer round the silhouette. Anywhere else the stage lets the page scroll (touch-action: pan-y) and the
  // controls sit the gesture out; a mouse wheel over the stage scrolls the page too (a trackpad pinch still zooms).
  const cv = renderer.domElement, ptrs = new Set();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), GRAB = 18;
  const meshes = parts.flatMap((p) => p.g.children);
  function onModel(x, y) {
    const r = cv.getBoundingClientRect();
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 2, d = i ? GRAB : 0;
      ndc.set(((x + Math.cos(a) * d - r.left) / r.width) * 2 - 1, -((y + Math.sin(a) * d - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (ray.intersectObjects(meshes, false).length) return true;
    }
    return false;
  }
  function partOn(x, y) { // the part right under a point, if any
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    return ray.intersectObjects(meshes, false)[0]?.object.userData.part;
  }
  let grab = false;
  stage.addEventListener("pointerdown", (ev) => {
    if (ev.target !== cv) return;
    if (ptrs.size === 0) grab = onModel(ev.clientX, ev.clientY);
    controls.enabled = grab;
  }, { capture: true });
  cv.style.touchAction = "pan-y"; // OrbitControls sets none; the page keeps its vertical scroll
  const hold = (ev) => { if (grab) ev.preventDefault(); }; // a touch on the model is the model's, not the page's
  cv.addEventListener("touchstart", hold, { passive: false });
  cv.addEventListener("touchmove", hold, { passive: false });
  let hoverAt = 0; // the hand shows only over the machine
  cv.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse" || ev.buttons || performance.now() - hoverAt < 60) return;
    hoverAt = performance.now();
    stage.classList.toggle("over", onModel(ev.clientX, ev.clientY));
  });
  cv.addEventListener("pointerleave", () => { if (!ptrs.size) stage.classList.remove("over"); });
  stage.addEventListener("wheel", (ev) => {
    if (ev.target !== cv || (ev.ctrlKey && onModel(ev.clientX, ev.clientY))) return;
    ev.stopPropagation(); // the page scrolls; the camera doesn't zoom
  }, { capture: true });
  // a tap on the model (not a drag, not a pinch) toggles too
  let down = null;
  cv.addEventListener("pointerdown", (ev) => { ptrs.add(ev.pointerId); down = ptrs.size === 1 && grab ? { x: ev.clientX, y: ev.clientY, t: performance.now() } : null; });
  const up = (ev) => {
    ptrs.delete(ev.pointerId);
    if (down && ev.type === "pointerup") {
      const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
      if (dx * dx + dy * dy < 81 && performance.now() - down.t < 450) (partOn(ev.clientX, ev.clientY)?.open ? slide : toggle)();
    }
    down = null;
    if (!ptrs.size) controls.enabled = true;
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("dblclick", () => { moved = false; fit(); });

  const tmp = new THREE.Vector3();
  function placeTags() {
    const w = stage.clientWidth, h = stage.clientHeight, hx = w - 18, hy = 46;
    for (const t of TAGS) {
      const p = t.p;
      tmp.copy(t.at).add(p.g.position).sub(p.base).project(camera);
      const vis = (t.ln ? p.a > 0.02 : p.a > 0.02) && tmp.z < 1;
      const op = vis ? Math.min(1, p.a * 1.4) : 0;
      const x = ((tmp.x + 1) / 2) * w, y = ((1 - tmp.y) / 2) * h;
      t.el.style.opacity = op;
      if (vis) t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      if (t.ln) {
        t.ln.style.opacity = op;
        t.ln.setAttribute("x1", x.toFixed(1)); t.ln.setAttribute("y1", y.toFixed(1));
        t.ln.setAttribute("x2", hx); t.ln.setAttribute("y2", hy);
      }
    }
  }

  resize();
  apply();
  let last = performance.now(), raf = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (e !== goal) {
      clock = reduce ? run : clock + dt;
      e = clock >= run ? goal : e0 + (goal - e0) * (clock / run);
      apply();
    }
    if (dA !== dGoal) {
      dClock = reduce ? DDUR : dClock + dt;
      dA = dClock >= DDUR ? dGoal : dFrom + (dGoal - dFrom) * outQ(dClock / DDUR);
      apply();
    }
    if (controls.update()) dirty = true;
    if (dirty) { S.render(); placeTags(); dirty = false; }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  stage.querySelector(".bh-msg").remove();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); S.dispose(); };
}

/* ---------- the sketches: fly out of the folder key as a rounded photo. A tap on the photo turns to the next one
   when there are several; a tap beside it, a pull down, a slide right or the round key closes. ---------- */
function photoViewer(box) {
  const img = box.querySelector(".bh-photo-img"), cap = box.querySelector(".bh-photo-cap"), x = box.querySelector(".bh-photo-x");
  let from = null, open = false, list = [], at = 0, name = "";
  // the photo's resting box: fitted in the screen above the close key
  function rest() {
    const vw = innerWidth, vh = innerHeight, m = 16, top = 54, bottom = 112;
    const ar = (img.naturalWidth || 3) / (img.naturalHeight || 4);
    let w = vw - m * 2, h = w / ar;
    if (h > vh - top - bottom) { h = vh - top - bottom; w = h * ar; }
    return { x: (vw - w) / 2, y: top + (vh - top - bottom - h) / 2, w, h };
  }
  // the transform and clip that put the photo, at rest, inside the key's circle
  function inKey(r) {
    const k = from.getBoundingClientRect(), d = Math.min(r.w, r.h), s = k.width / d;
    const tx = k.left + k.width / 2 - (r.x + r.w / 2), ty = k.top + k.height / 2 - (r.y + r.h / 2);
    const iy = (r.h - d) / 2, ix = (r.w - d) / 2;
    return { t: `translate(${tx}px,${ty}px) scale(${s})`, c: `inset(${iy}px ${ix}px round ${d / 2}px)` };
  }
  function place(r) { Object.assign(img.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" }); }
  const label = () => (list.length > 1 ? `${name} · boceto ${at + 1}/${list.length}` : `${name} · boceto original`);
  function load(src, then) {
    if (img.getAttribute("src") === src && img.complete) return then();
    img.onload = () => { img.onload = null; then(); };
    img.src = src;
  }
  function show(srcs, key, title) {
    from = key; list = srcs; at = 0; name = title;
    cap.textContent = label();
    box.hidden = false;
    load(list[0], () => {
      const r = rest(), k = inKey(r);
      place(r);
      box.classList.remove("on");
      img.style.transition = "none";
      img.style.opacity = "1";
      img.style.transform = k.t;
      img.style.clipPath = k.c;
      img.getBoundingClientRect();
      requestAnimationFrame(() => {
        box.classList.add("on");
        img.style.transition = "";
        img.style.transform = "none";
        img.style.clipPath = "inset(0 round 20px)";
        open = true;
      });
    });
  }
  // the next sketch: the photo dips out, changes, and comes back in its own box
  function next() {
    at = (at + 1) % list.length;
    cap.textContent = label();
    img.style.opacity = "0";
    setTimeout(() => load(list[at], () => { place(rest()); img.style.opacity = "1"; }), 170);
  }
  function hide() {
    if (!open) return;
    open = false;
    const r = rest(), k = inKey(r);
    img.style.transition = "";
    box.classList.remove("on");
    img.style.transform = k.t;
    img.style.clipPath = k.c;
    setTimeout(() => { if (!open) box.hidden = true; }, 520);
  }
  // drag: follows the finger; let go past 90 px down or right and it closes, otherwise it springs back
  let drag = null;
  box.addEventListener("pointerdown", (ev) => { if (!open || x.contains(ev.target)) return; drag = { x: ev.clientX, y: ev.clientY, moved: false, on: ev.target === img }; img.style.transition = "none"; box.setPointerCapture(ev.pointerId); });
  box.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    const dx = Math.max(0, ev.clientX - drag.x), dy = Math.max(0, ev.clientY - drag.y);
    if (Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y) > 6) drag.moved = true;
    const s = 1 - Math.min(0.25, (dx + dy) / 1600);
    img.style.transform = `translate(${dx}px,${dy}px) scale(${s})`;
    box.style.setProperty("--dim", String(Math.max(0.2, 1 - (dx + dy) / 400)));
  });
  const end = (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y, { moved, on } = drag;
    drag = null;
    box.style.removeProperty("--dim");
    img.style.transition = "";
    if (dx > 90 || dy > 90) return hide();
    img.style.transform = "none";
    if (!moved) {
      if (on && list.length > 1) next();
      else hide();
    }
  };
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);
  x.addEventListener("click", hide);
  addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") hide();
    else if (open && ev.key === "ArrowRight" && list.length > 1) next();
  });
  return { open: show, close: hide };
}

/* ---------- the list of changes, read from the app's CHANGELOG.md ---------- */
// Release notes, newest first: each version's number and Claude's line; a tap on the line unfolds what Marcos said,
// in grey above it. The sheet rises from the bottom and closes by a pull down from its top, a right swipe, a push
// on past its end, the × key, a tap beside it, or Escape.
function parseLog(text) {
  const out = [];
  const re = /^## (\d+\.\d+\.\d+) · ([^\n]+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm;
  let m;
  while ((m = re.exec(text))) {
    const body = m[3];
    const line = (/\*\*Claude:\*\*\s*([^\n]+)/.exec(body) || [])[1] || "";
    const said = [];
    for (const q of body.matchAll(/^(?:- \*\*(Bug fix)\.\*\* |Asked by )Marcos, ([^:]+): ("[^\n]+")/gm)) said.push({ bug: !!q[1], when: q[2], words: q[3] });
    out.push({ v: m[1], date: m[2], line, said });
  }
  return out;
}
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
function changeLog(root, opts) {
  const box = document.createElement("div");
  box.className = "bh-log";
  box.hidden = true;
  box.innerHTML = `<div class="bh-log-dim"></div><div class="bh-log-sheet" role="dialog" aria-label="Cambios"><div class="bh-log-list"><p class="bh-log-h">CHANGELOG }</p></div><button class="bh-log-x" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>`;
  root.appendChild(box);
  const sheet = box.querySelector(".bh-log-sheet"), list = box.querySelector(".bh-log-list");
  let loaded = false, open = false;
  async function fill() {
    if (loaded) return;
    loaded = true;
    let text = opts.changelog || "";
    if (!text && opts.logUrl) try { text = await (await fetch(opts.logUrl)).text(); } catch { text = ""; }
    const items = parseLog(text);
    list.insertAdjacentHTML("beforeend", items.length ? items.map((it, i) => `
      <article class="bh-log-it">
        <p class="bh-log-v">${it.v}${i === 0 ? `<span>${esc(it.date)}</span>` : ""}</p>
        <div class="bh-log-in">${it.said.map((q) => `<p><b>${q.bug ? "BUG · " : ""}MARCOS, ${esc(q.when).toUpperCase()}</b>${esc(q.words)}</p>`).join("")}</div>
        <button class="bh-log-out" type="button"><b>OUTPUT</b>${esc(it.line)}</button>
      </article>`).join("") : `<p class="bh-log-none">Sin cambios todavía.</p>`);
    list.querySelectorAll(".bh-log-out").forEach((b) => b.addEventListener("click", () => b.parentElement.classList.toggle("on")));
  }
  function show() {
    fill();
    box.hidden = false;
    list.scrollTop = 0;
    sheet.style.transform = "";
    requestAnimationFrame(() => requestAnimationFrame(() => { open = true; box.classList.add("on"); }));
  }
  function hide() {
    if (!open) return;
    open = false;
    sheet.style.transition = "";
    sheet.style.transform = "";
    box.classList.remove("on");
    setTimeout(() => { if (!open) box.hidden = true; }, 480);
  }
  box.querySelector(".bh-log-dim").addEventListener("click", hide);
  box.querySelector(".bh-log-x").addEventListener("click", hide);
  addEventListener("keydown", (ev) => { if (open && ev.key === "Escape") hide(); });
  // touch: a pull down that starts at the top, a push up that starts at the end, or a slide right follows the finger
  let t = null;
  sheet.addEventListener("touchstart", (ev) => {
    const p = ev.touches[0];
    t = { x: p.clientX, y: p.clientY, top: list.scrollTop <= 0, end: list.scrollTop + list.clientHeight >= list.scrollHeight - 1, mode: null };
  }, { passive: true });
  sheet.addEventListener("touchmove", (ev) => {
    if (!t) return;
    const p = ev.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
    if (!t.mode) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      t.mode = dx > Math.abs(dy) ? "x" : dy > 0 && t.top ? "down" : dy < 0 && t.end ? "up" : "scroll";
    }
    if (t.mode === "scroll") return;
    ev.preventDefault();
    sheet.style.transition = "none";
    const k = t.mode === "x" ? `translateX(${Math.max(0, dx)}px)` : t.mode === "down" ? `translateY(${Math.max(0, dy)}px)` : `translateY(${Math.min(0, dy) * 0.35}px)`;
    sheet.style.transform = k;
    t.d = t.mode === "x" ? dx : t.mode === "down" ? dy : -dy;
  }, { passive: false });
  const end = () => {
    if (!t) return;
    const { mode, d = 0 } = t;
    t = null;
    if (!mode || mode === "scroll") return;
    sheet.style.transition = "";
    if (d > 90) {
      if (mode === "x") { sheet.style.transform = "translateX(110%)"; open = false; box.classList.remove("on"); setTimeout(() => { if (!open) { box.hidden = true; sheet.style.transform = ""; } }, 480); }
      else hide();
    } else sheet.style.transform = "";
  };
  sheet.addEventListener("touchend", end);
  sheet.addEventListener("touchcancel", end);
  return { open: show, close: hide };
}
