// Sellos: the seals on the loads about to leave. A photo from the camera key becomes a card ("Sellos 001", newest on
// top) listing every seal found in it: the order (the serial's last three digits) beside its place, the rest of the
// serial small and grey below. Two keys on each card: the photo it came from, and in the corner the check. The check
// key opens into the camera itself (one element: the key grows into a square across the card) and every row turns
// grey with a grey check at its left; whatever seal the camera sees is read on the phone and, when it is on the
// list, crossed out and moved below the ones still missing. No server: the seal reader runs on the device.
//
// mountSellos(ctx) → { snap, shown, escape, stop }. ctx carries the frame and KPI's motion helpers (app.js).
import { findSeals } from "./seal.js";
import { createReader } from "./ocr.js";

const KEY = "adelante-kpi-sellos-v1";
const KEEP = 8; // cards kept between visits
const THUMB = 1600; // the photo is kept this long on its long side

const CHECK = `<svg class="sl-ck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.4l3.2 3.1L17 8.8"/></svg>`;
const X = `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pad3 = (n) => String(n).padStart(3, "0");
const clock = (t) => new Date(t).toLocaleTimeString("es-CR", { hour: "2-digit", minute: "2-digit", hour12: false });
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

// The picture as pixels: decoded upright (EXIF), at its full size, and a smaller copy to keep.
async function decode(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const c = document.createElement("canvas");
  c.width = bmp.width;
  c.height = bmp.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height);
  const k = Math.min(1, THUMB / Math.max(c.width, c.height));
  const t = document.createElement("canvas");
  t.width = Math.round(c.width * k);
  t.height = Math.round(c.height * k);
  t.getContext("2d").drawImage(bmp, 0, 0, t.width, t.height);
  bmp.close?.();
  return { img, k, photo: t.toDataURL("image/jpeg", 0.72), w: t.width, h: t.height };
}

export function mountSellos(ctx) {
  const { frame, M, REDUCED, anim, fade, popIn, springOpts, rect, rectFrame, VW, VH } = ctx;
  const box = frame.querySelector("#sl-cards");
  const sub = frame.querySelector("#sl-sub");

  // The camera key's picture; a second input for the live check where the browser gives no camera stream.
  const fileIn = (onFile) => {
    const i = document.createElement("input");
    i.type = "file";
    i.accept = "image/*";
    i.setAttribute("capture", "environment");
    i.hidden = true;
    i.addEventListener("change", () => {
      const f = i.files?.[0];
      i.value = "";
      if (f) onFile(f);
    });
    frame.appendChild(i);
    return i;
  };
  const snapIn = fileIn((f) => addPhoto(f));
  const checkIn = fileIn((f) => live && checkPhoto(f));

  // The reader (Tesseract in its worker) loads once, when Sellos first shows. Where it can't load (the Claude
  // artifact can't fetch its language file), it resolves to null: the seals are still found and outlined, unread.
  let readerP = null;
  const reader = () =>
    (readerP ??= import("tesseract.js")
      .then(async (T) => {
        const r = createReader(T.default ?? T, { base: ctx.ocrBase });
        await Promise.race([r.warm(), new Promise((_, no) => setTimeout(() => no(new Error("ocr timeout")), 30000))]);
        return r;
      })
      .catch((err) => (console.warn("ocr unavailable:", err), null)));

  /* ---------- state ---------- */
  let cards = [];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved)) cards = saved.filter((c) => c && c.n && Array.isArray(c.rows));
  } catch {}
  const save = () => {
    const keep = cards.filter((c) => !c.reading).slice(0, KEEP);
    for (let drop = keep.length; drop >= 0; drop--) {
      try {
        // Out of room: the oldest photos go first, their lists stay.
        localStorage.setItem(KEY, JSON.stringify(keep.map((c, i) => (i < drop ? c : { ...c, photo: null }))));
        return;
      } catch {}
    }
  };
  const byId = (n) => cards.find((c) => c.n === n);
  const cardEl = (n) => box.querySelector(`.sl-card[data-n="${n}"]`);

  /* ---------- rendering ---------- */
  const subText = (c) => {
    if (c.reading) return "Leyendo sellos…";
    const read = c.rows.filter((r) => r.code);
    if (!c.rows.length) return `Sin sellos · ${clock(c.t)}`;
    const done = read.filter((r) => r.done).length;
    const n = `${c.rows.length} ${c.rows.length === 1 ? "sello" : "sellos"}`;
    return done ? `${done} de ${read.length} verificados · ${clock(c.t)}` : `${n} · ${clock(c.t)}`;
  };
  const rowHTML = (r, c) =>
    r.code
      ? `<li class="sl-row${r.done ? " done" : ""}" data-code="${esc(r.code)}">
          <span class="sl-tick">${CHECK}</span>
          <div class="sl-txt"><p class="sl-l1"><b class="sl-ord">${esc(r.order)}</b><span class="sl-place">${esc(r.place)}</span>${r.confirmed ? "" : `<span class="sl-warn">Sin confirmar</span>`}</p>
          <small class="sl-code">${esc(r.rest)}</small><i class="sl-strike" aria-hidden="true"></i></div></li>`
      : `<li class="sl-row unread"><span class="sl-tick">${CHECK}</span>
          <div class="sl-txt"><p class="sl-l1"><b class="sl-ord">···</b><span class="sl-place">Sin leer</span></p>
          <small class="sl-code">${c?.noReader ? "El lector no carga en esta vista" : "Encontré el sello pero no su número"}</small></div></li>`;
  const SK = `<li class="sl-row sk" aria-hidden="true"><div class="sl-txt"><i class="sk-b" style="width:64px;height:32px"></i><i class="sk-b" style="width:150px;height:14px;margin-top:8px"></i></div></li>`;
  const rowsHTML = (c) =>
    c.reading ? SK.repeat(3) : c.rows.length ? c.rows.map((r) => rowHTML(r, c)).join("") : `<li class="sl-none">No encontré sellos en la foto. Acercate un poco y probá otra vez.</li>`;
  const cardHTML = (c) => `<article class="msg sl-card" data-n="${c.n}">
      <div class="sl-h">
        <div class="sl-hl"><h2 class="sl-title">Sellos ${pad3(c.n)}</h2><p class="sl-when">${subText(c)}</p></div>
        <button class="sl-key sl-pic" type="button" aria-label="Ver la foto de Sellos ${pad3(c.n)}"${c.photo ? "" : " disabled"}><i class="ph ph-image" aria-hidden="true"></i></button>
      </div>
      <div class="sl-key sl-chk" role="button" tabindex="0" aria-label="Verificar Sellos ${pad3(c.n)} con la cámara">
        <span class="sl-chk-ic">${CHECK}</span>
        <div class="sl-cam" aria-hidden="true">
          <video playsinline muted autoplay></video><canvas class="sl-ov"></canvas><i class="sl-flash"></i>
          <p class="sl-hint">Apuntá a los sellos</p>
          <button class="sl-x" type="button" aria-label="Cerrar la cámara">${X}</button>
        </div>
      </div>
      <div class="sl-stage"></div>
      <ul class="sl-rows">${rowsHTML(c)}</ul>
    </article>`;
  function render() {
    box.innerHTML = cards.map(cardHTML).join("");
    sub.textContent = cards.length ? "Tocá ✓ para verificar los que salen" : "Tocá la cámara y fotografiá los sellos que salen";
  }
  render();

  /* ---------- a new photo: a new card on top ---------- */
  function snap() {
    if (live) closeLive();
    snapIn.click();
  }
  async function addPhoto(file) {
    const c = { n: cards.reduce((m, x) => Math.max(m, x.n), 0) + 1, t: Date.now(), rows: [], reading: true, photo: null };
    cards.unshift(c);
    frame.querySelector("#s-sellos").scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    box.insertAdjacentHTML("afterbegin", cardHTML(c));
    sub.textContent = "Tocá ✓ para verificar los que salen";
    const el = cardEl(c.n);
    // It grows in at the top and pushes the others down: its height, margin and content on one spring.
    const h = el.offsetHeight;
    el.animate(
      [
        { height: "0px", marginBottom: "0px", opacity: 0, transform: "scale(.9)" },
        { height: h + "px", marginBottom: "12px", opacity: 1, transform: "none" },
      ],
      springOpts(M.pop),
    ).finished.then((a) => a.cancel());
    try {
      await nextFrame();
      const [{ img, k, photo, w, h: ph }] = await Promise.all([decode(file), reader()]);
      const seals = findSeals(img);
      const rd = await reader();
      c.noReader = !rd;
      const seen = new Set();
      for (const s of seals) {
        const r = rd && (await rd.read(img, s).catch(() => null));
        if (r && seen.has(r.code)) continue;
        if (r) seen.add(r.code);
        c.rows.push({ ...(r ?? {}), confirmed: s.confirmed, quad: s.quad.map(([x, y]) => [Math.round(x * k), Math.round(y * k)]) });
      }
      Object.assign(c, { photo, w, h: ph });
    } catch (err) {
      console.error(err);
    }
    c.reading = false;
    save();
    // Skeletons out, rows in: pop, pop, pop.
    const list = el.querySelector(".sl-rows");
    await Promise.all([...list.children].map((r) => r.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.96)" }], { duration: REDUCED ? 1 : 140, fill: "forwards" }).finished));
    const before = list.offsetHeight;
    list.innerHTML = rowsHTML(c);
    const after = list.offsetHeight;
    list.animate([{ height: before + "px" }, { height: after + "px" }], springOpts(M.pop)).finished.then((a) => a.cancel());
    el.querySelector(".sl-when").textContent = subText(c);
    el.querySelector(".sl-pic").disabled = !c.photo;
    popIn([...list.children], 0, 55);
  }

  /* ---------- the photo ---------- */
  const viewer = document.createElement("div");
  viewer.className = "detail sl-photo";
  viewer.hidden = true;
  viewer.setAttribute("role", "dialog");
  viewer.setAttribute("aria-modal", "true");
  viewer.innerHTML = `<div class="sl-ph-in"><div class="sl-ph-img"><img alt=""><svg class="sl-ph-ov" aria-hidden="true"></svg></div><p class="sl-ph-cap"></p></div>
    <button class="back pd-back" type="button" aria-label="Volver a los sellos"><i class="ph-bold ph-caret-left" aria-hidden="true"></i>Volver</button>`;
  frame.appendChild(viewer);
  const vIn = viewer.querySelector(".sl-ph-in"), vImg = viewer.querySelector("img"), vOv = viewer.querySelector(".sl-ph-ov");
  const vBack = viewer.querySelector(".back");
  let viewKey = null, vBusy = false;
  function openPhoto(c, key) {
    if (vBusy || !c.photo) return;
    vBusy = true;
    viewKey = key;
    vImg.src = c.photo;
    vOv.setAttribute("viewBox", `0 0 ${c.w} ${c.h}`);
    vOv.innerHTML = c.rows
      .map((r) => {
        const pts = r.quad.map((p) => p.join(",")).join(" ");
        const [x, y] = r.quad[0];
        const fs = Math.max(18, Math.hypot(r.quad[1][0] - r.quad[0][0], r.quad[1][1] - r.quad[0][1]) * 0.09);
        return `<polygon points="${pts}" class="${r.done ? "done" : ""}"/><text x="${x}" y="${y - fs * 0.35}" font-size="${fs}">${esc(r.order ?? "···")}</text>`;
      })
      .join("");
    viewer.querySelector(".sl-ph-cap").textContent = `Sellos ${pad3(c.n)} · ${subText(c)}`;
    const from = rect(key), to = { left: 0, top: 0, width: VW(), height: VH() };
    viewer.hidden = false;
    key.style.visibility = "hidden";
    const a = anim(viewer, [rectFrame(from, { borderRadius: "15px", backgroundColor: "#FFFFFF" }), rectFrame(to, { borderRadius: "0px", backgroundColor: "#111315" })], M.expand);
    vIn.style.width = to.width + "px";
    vIn.style.height = to.height + "px";
    fade(vIn, 0, 1, 260, 80);
    popIn([vBack], 260);
    a.finished.then(() => {
      vBusy = false;
      vBack.focus({ preventScroll: true });
    });
  }
  function closePhoto() {
    if (vBusy || viewer.hidden) return;
    vBusy = true;
    const from = { left: 0, top: 0, width: VW(), height: VH() }, to = rect(viewKey);
    fade(vIn, 1, 0, 140);
    fade(vBack, 1, 0, 120);
    anim(viewer, [rectFrame(from, { borderRadius: "0px", backgroundColor: "#111315" }), rectFrame(to, { borderRadius: "15px", backgroundColor: "#FFFFFF" })], M.exit).finished.then(finishPhoto);
  }
  function finishPhoto() {
    [viewer, vIn, vBack].forEach((el) => el.getAnimations().forEach((x) => x.cancel()));
    viewer.hidden = true;
    viewer.style.transform = "";
    viewer.style.opacity = "";
    if (viewKey) viewKey.style.visibility = "";
    vBusy = false;
  }
  vBack.addEventListener("click", closePhoto);
  // Pull down or slide right: it follows the finger, and past a third it closes.
  dragAway(viewer, () => !viewer.hidden && !vBusy, () => {
    viewKey && (viewKey.style.visibility = "");
    finishPhoto();
  });

  /* ---------- the live check ---------- */
  let live = null; // { c, el, key, stream, run }
  async function openLive(c, el) {
    if (live || c.reading || !c.rows.some((r) => r.code)) return;
    const key = el.querySelector(".sl-chk"), stage = el.querySelector(".sl-stage");
    const from = rectIn(key, el);
    const side = el.clientWidth - 24;
    live = { c, el, key, stream: null, run: true, busy: false };
    el.classList.add("checking");
    // The card comes up to the top of the screen, so the camera and the list under it are in view.
    const sc = frame.querySelector("#s-sellos");
    sc.firstElementChild.classList.add("live");
    sc.scrollTo({ top: Math.max(0, sc.scrollTop + rect(el).top - 12), behavior: REDUCED ? "auto" : "smooth" });
    // The key becomes the camera: it leaves the corner and grows into a square across the card, on the same spring
    // as the room it opens below the title, so the list is pushed down as it grows.
    const top = stage.offsetTop;
    const to = { left: 12, top, width: side, height: side };
    key.classList.add("open");
    Object.assign(key.style, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", right: "auto" });
    stage.style.height = side + 12 + "px";
    const o = springOpts(M.expand);
    key.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", borderRadius: "15px" }, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", borderRadius: "18px" }], o);
    stage.animate([{ height: "0px" }, { height: side + 12 + "px" }], o);
    // Every row greys, and a grey check grows at its left.
    const rows = [...el.querySelectorAll(".sl-row:not(.sk)")];
    rows.forEach((r, i) => r.querySelector(".sl-tick").animate([{ width: "0px", opacity: 0, transform: "scale(.4)" }, { width: "34px", opacity: 1, transform: "none" }], springOpts(M.pop, 120 + i * 40)));
    reader();
    const video = key.querySelector("video");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (!live || live.c !== c) return stream.getTracks().forEach((t) => t.stop());
      live.stream = stream;
      video.srcObject = stream;
      await video.play().catch(() => {});
      key.querySelector(".sl-hint").textContent = "Apuntá a los sellos";
      loop();
    } catch {
      // No camera stream here (the artifact's frame refuses it): a tap on the square takes a picture instead.
      if (!live) return;
      key.classList.add("nostream");
      key.querySelector(".sl-hint").textContent = "Tocá para fotografiar los sellos";
    }
  }
  function closeLive() {
    if (!live) return;
    const { el, key, stream } = live;
    live.run = false;
    live = null;
    stream?.getTracks().forEach((t) => t.stop());
    const video = key.querySelector("video");
    video.srcObject = null;
    const stage = el.querySelector(".sl-stage");
    const from = rectIn(key, el);
    key.classList.remove("open", "nostream", "still");
    key.style.cssText = "";
    const to = rectIn(key, el);
    const o = springOpts(M.exit);
    key.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", borderRadius: "18px", right: "auto" }, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", borderRadius: "15px", right: "auto" }], o).finished.then((a) => a.cancel());
    stage.animate([{ height: stage.offsetHeight + "px" }, { height: "0px" }], o).finished.then((a) => a.cancel());
    stage.style.height = "";
    el.querySelectorAll(".sl-row:not(.done) .sl-tick").forEach((t) => t.animate([{ width: "34px", opacity: 1 }, { width: "0px", opacity: 0, transform: "scale(.4)" }], o).finished.then((a) => a.cancel()));
    el.classList.remove("checking");
    // The room the camera needed below the list goes once the page is back at the top.
    const sc = frame.querySelector("#s-sellos");
    sc.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    setTimeout(() => !live && sc.firstElementChild.classList.remove("live"), REDUCED ? 0 : 700);
    key.querySelector(".sl-ov").getContext("2d").clearRect(0, 0, 1e4, 1e4);
    save();
  }
  const rectIn = (node, parent) => {
    const a = node.getBoundingClientRect(), b = parent.getBoundingClientRect();
    return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height };
  };

  // Frames from the camera, as fast as the reader keeps up: find the seals, draw them, read each one not yet read
  // here. A seal on the list is checked the moment its number is read.
  const grab = document.createElement("canvas");
  const grabG = grab.getContext("2d", { willReadFrequently: true });
  async function loop() {
    const L = live;
    if (!L || !L.run) return;
    const video = L.key.querySelector("video");
    if (!L.busy && video.readyState >= 2 && video.videoWidth) {
      L.busy = true;
      try {
        grab.width = video.videoWidth;
        grab.height = video.videoHeight;
        grabG.drawImage(video, 0, 0);
        const img = grabG.getImageData(0, 0, grab.width, grab.height);
        await scan(L, img);
      } catch (err) {
        console.error(err);
      }
      L.busy = false;
    }
    if (L.run) requestAnimationFrame(loop);
  }
  async function scan(L, img) {
    const seals = findSeals(img);
    const rd = await reader();
    const marks = [];
    for (const s of seals.slice(0, 8)) {
      if (!L.run) return;
      const r = rd && (await rd.read(img, s).catch(() => null));
      const row = r && match(L.c.rows, r.code);
      marks.push({ quad: s.quad, label: row?.order ?? r?.order ?? "", tone: row ? "on" : r ? "off" : "" });
      if (row && !row.done) check(L, row);
    }
    if (L.run) drawMarks(L, img.width, img.height, marks);
  }
  // The row a read belongs to: the same serial, or, the only one a single character away
  // (a frame read a little wrong; the next one would get it anyway).
  function match(rows, code) {
    const same = rows.find((x) => x.code === code);
    if (same) return same;
    const near = rows.filter((x) => x.code && x.code.length === code.length && [...code].filter((ch, i) => ch !== x.code[i]).length === 1);
    return near.length === 1 ? near[0] : null;
  }
  async function checkPhoto(file) {
    const L = live;
    if (!L) return;
    L.key.querySelector(".sl-hint").textContent = "Leyendo…";
    try {
      const { img } = await decode(file);
      const bmp = await createImageBitmap(new ImageData(img.data, img.width, img.height));
      L.still = bmp;
      L.key.classList.add("still");
      await scan(L, img);
    } catch (err) {
      console.error(err);
    }
    if (live === L) L.key.querySelector(".sl-hint").textContent = "Tocá para otra foto";
  }
  // The seals the camera sees, over the picture as it is shown (cover).
  function drawMarks(L, w, h, marks) {
    const ov = L.key.querySelector(".sl-ov");
    const W = ov.clientWidth, H = ov.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (ov.width !== Math.round(W * dpr)) ov.width = Math.round(W * dpr);
    if (ov.height !== Math.round(H * dpr)) ov.height = Math.round(H * dpr);
    const g = ov.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const s = Math.max(W / w, H / h), ox = (W - w * s) / 2, oy = (H - h * s) / 2;
    if (L.still) g.drawImage(L.still, ox, oy, w * s, h * s);
    g.lineJoin = "round";
    g.font = "italic 900 22px 'Barlow Condensed', sans-serif";
    for (const m of marks) {
      const q = m.quad.map(([x, y]) => [ox + x * s, oy + y * s]);
      g.beginPath();
      q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.lineWidth = 3;
      g.strokeStyle = m.tone === "on" ? "#ADD010" : m.tone === "off" ? "#FF6B5E" : "rgba(255,255,255,.7)";
      g.stroke();
      if (m.label) {
        g.fillStyle = g.strokeStyle;
        g.fillText(m.label, q[0][0], q[0][1] - 6);
      }
    }
  }
  // A seal on the list was seen: the square flashes, the row's check fills, a line crosses it out, and after a
  // moment to read it (zero jerks: it stays put 2 s) it shrinks out and grows back in below the missing ones.
  function check(L, row) {
    row.done = true;
    const el = L.el.querySelector(`.sl-row[data-code="${CSS.escape(row.code)}"]`);
    try {
      navigator.vibrate?.(14);
    } catch {}
    L.key.querySelector(".sl-flash").animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: REDUCED ? 1 : 360, easing: "ease-out" });
    L.el.querySelector(".sl-when").textContent = subText(L.c);
    if (!el) return;
    el.classList.add("done");
    el.querySelector(".sl-strike").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], springOpts(M.snap));
    el.querySelector(".sl-tick").animate([{ transform: "scale(.6)" }, { transform: "none" }], springOpts(M.snap));
    // The list's order follows: missing on top, checked below (the newest checked first among them).
    const i = L.c.rows.indexOf(row);
    L.c.rows.splice(i, 1);
    const firstDone = L.c.rows.findIndex((r) => r.done);
    L.c.rows.splice(firstDone < 0 ? L.c.rows.length : firstDone, 0, row);
    save();
    setTimeout(() => moveRow(el), REDUCED ? 0 : 2000);
  }
  async function moveRow(el) {
    const list = el.parentElement;
    if (!list) return;
    const missing = [...list.querySelectorAll(".sl-row:not(.done):not(.sk)")];
    const after = missing[missing.length - 1];
    // Already where it goes (nothing missing below it): it stays.
    const target = after ? after.nextElementSibling : list.firstElementChild;
    if (target === el) return;
    const full = { height: el.offsetHeight + "px", opacity: 1, transform: "none" };
    const none = { height: "0px", opacity: 0, transform: "scale(.6)" };
    await el.animate([full, none], springOpts(M.exit)).finished;
    if (after) after.after(el);
    else list.prepend(el);
    await el.animate([none, full], springOpts(M.pop)).finished;
    el.getAnimations().forEach((a) => a.cancel());
  }

  /* ---------- taps ---------- */
  box.addEventListener("click", (e) => {
    const card = e.target.closest(".sl-card");
    if (!card) return;
    const c = byId(+card.dataset.n);
    if (!c) return;
    if (e.target.closest(".sl-x")) return closeLive();
    if (e.target.closest(".sl-pic")) return openPhoto(c, e.target.closest(".sl-pic"));
    const chk = e.target.closest(".sl-chk");
    if (!chk) return;
    if (live && live.c === c) {
      if (chk.classList.contains("nostream")) checkIn.click();
      return;
    }
    if (live) closeLive();
    openLive(c, card);
  });
  box.addEventListener("keydown", (e) => {
    const chk = e.target.closest(".sl-chk");
    if (chk && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      chk.click();
    }
  });

  return {
    snap,
    shown() {
      reader();
    },
    escape() {
      if (!viewer.hidden) return closePhoto(), true;
      if (live) return closeLive(), true;
      return false;
    },
    stop() {
      if (live) closeLive();
    },
  };
}

// An overlay that follows a pull down or a slide right and closes past a third of the way; less springs back.
function dragAway(el, can, done) {
  let d = null;
  el.addEventListener("pointerdown", (e) => {
    if (!can() || e.button > 0 || e.target.closest("button")) return;
    d = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: null, k: 0 };
  });
  el.addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.mode) {
      if (Math.abs(dx) + Math.abs(dy) < 10) return;
      d.mode = dx > Math.abs(dy) ? "x" : dy > Math.abs(dx) ? "y" : "none";
      if (d.mode !== "none") el.setPointerCapture?.(e.pointerId);
    }
    if (d.mode === "none") return;
    d.k = Math.max(0, d.mode === "x" ? dx : dy);
    el.style.transform = d.mode === "x" ? `translateX(${d.k}px)` : `translateY(${d.k}px) scale(${1 - Math.min(d.k, 400) / 4000})`;
  });
  const end = () => {
    if (!d) return;
    const D = d;
    d = null;
    if (!D.mode || D.mode === "none") return;
    const size = D.mode === "x" ? el.offsetWidth : el.offsetHeight;
    const go = D.k > size / 3;
    const to = go ? (D.mode === "x" ? `translateX(${size}px)` : `translateY(${size}px)`) : "none";
    const a = el.animate([{ transform: el.style.transform }, { transform: to }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
    a.finished.then(() => {
      a.cancel();
      el.style.transform = "";
      if (go) done();
    });
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}
