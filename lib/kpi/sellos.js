// Sellos: the seals on the loads about to leave. The camera key grows into the camera, which reads the seals as it
// is aimed and holds the shot while one looks like a seal but isn't read; the shot becomes a card ("Sellos 001",
// newest on top) as the camera shrinks into its check key, its seals listed: the order (the serial's last three
// digits) beside its place, the rest of the serial small and grey below.
//
// Two steps on each card. Conecta first (a security checkpoint): the first two orders still waiting for seals sit
// above the list, each with a lock; the seals are ticked and locked to their order, and each order opens to its
// dispatch slip with its seals on top. Once every seal is locked, the card becomes the check: its key opens into the
// camera (one element: the key grows into a square across the card) and every row turns grey with a grey check at
// its left; whatever seal the camera sees is read on the phone and, when it is on the list, covered green, crossed
// out and moved below the ones still missing. No server: the seal reader runs on the device.
//
// mountSellos(ctx) → { snap, shown, escape, stop }. ctx carries the frame, KPI's motion helpers, the orders and the
// way to open one (app.js).
import { findSeals } from "./seal.js";
import { createReader } from "./ocr.js";

const KEY = "adelante-kpi-sellos-v1";
const KEEP = 8; // cards kept between visits
const THUMB = 1600; // the photo is kept this long on its long side
const GREEN = "rgba(43, 168, 102, .85)"; // the cover on a seal already checked
const HOLD = "#FFB020"; // a seal seen but not read yet: hold still
const HOLD_FILL = "rgba(255, 176, 32, .18)";
const READ = "#ADD010"; // a seal read by the camera, before the shot
const READ_FILL = "rgba(173, 208, 16, .16)";

const CHECK = `<svg class="sl-ck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.4l3.2 3.1L17 8.8"/></svg>`;
// Adelante's mark (the colocho), the check of a card whose every seal passed the checkpoint.
const MARK = `<svg class="sl-mark" viewBox="0 0 162.804 70.7845" aria-hidden="true"><path d="M0 0h45.645l42.2385 70.7845H41.4411z"/><path d="M72.5219 20.6455h45.8811l14.8 25.0695h29.601l-14.8 25.0695h-45.747z"/></svg>`;
const BOX = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 12.4l3.6 3.5 7.4-7.6"/></svg>`;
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
  return { img, k, thumb: t, photo: t.toDataURL("image/jpeg", 0.72), w: t.width, h: t.height };
}

// One seal cut out of the photo and laid straight (its quad's corners to a 3 : 1 frame), so a row can show which
// seal it is. `src` is the photo (canvas or image) the quad was measured on.
function cropOf(src, q) {
  const W = 240, H = 80;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const u = { x: q[1][0] - q[0][0], y: q[1][1] - q[0][1] }, v = { x: q[3][0] - q[0][0], y: q[3][1] - q[0][1] };
  const det = u.x * v.y - u.y * v.x;
  if (!det) return null;
  const a = (W * v.y) / det, cc = (-W * v.x) / det, b = (-H * u.y) / det, d = (H * u.x) / det;
  const g = c.getContext("2d");
  g.setTransform(a, b, cc, d, -(a * q[0][0] + cc * q[0][1]), -(b * q[0][0] + d * q[0][1]));
  g.drawImage(src, 0, 0);
  return c.toDataURL("image/jpeg", 0.7);
}

// A quad's middle and size, for the check drawn on a seal's cover.
const mid = (q) => [q.reduce((a, p) => a + p[0], 0) / q.length, q.reduce((a, p) => a + p[1], 0) / q.length];
const span = (q) => Math.min(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]));

export function mountSellos(ctx) {
  const { frame, M, REDUCED, anim, fade, popIn, springOpts, rect, rectFrame, VW, VH } = ctx;
  const ORDERS = ctx.orders ?? [];
  const box = frame.querySelector("#sl-cards");
  const h1 = frame.querySelector("#sl-h1");
  const sub = frame.querySelector("#sl-sub");
  const scroller = () => frame.querySelector("#s-sellos");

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
  // A card: { n, t, stage: 'connect' | 'check', rows, os (the two orders shown while connecting), photo, w, h }.
  // A row: { id, code, order, place, rest, confirmed, quad, link (an order's id), done }.
  let cards = [];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved)) cards = saved.filter((c) => c && c.n && Array.isArray(c.rows));
  } catch {}
  // Cards from before Conecta (no stage, or at the check with no seal locked to an order) show the old screen:
  // they go, and the phone forgets them.
  const old = (c) => !c.stage || (c.stage === "check" && !c.rows.some((r) => r.link));
  const stale = cards.some(old);
  cards = cards.filter((c) => !old(c));
  for (const c of cards) {
    c.os ??= [];
    c.skip ??= [];
    c.rows.forEach((r, k) => (r.id ??= `${c.n}-${k}`));
  }
  const sel = new Map(); // card n → the row ids ticked, while connecting
  const selOf = (c) => (sel.has(c.n) ? sel.get(c.n) : sel.set(c.n, new Set()).get(c.n));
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
  const order = (id) => ORDERS.find((o) => o.id === id);
  const rowById = (c, id) => c.rows.find((r) => r.id === id);

  // The next order waiting for seals: none locked to it yet and not shown on another card; once every order has
  // seals (the demo has six), any this card isn't showing. Where it can, one from a place still on the list.
  function nextOrder(c, showing) {
    const linked = new Set(cards.flatMap((x) => x.rows.map((r) => r.link)).filter(Boolean));
    const shown = new Set(cards.filter((x) => x !== c && x.stage === "connect").flatMap((x) => x.os));
    const mine = new Set(c.rows.map((r) => r.link).filter(Boolean));
    const skip = new Set(c.skip ?? []);
    const free = ORDERS.filter((o) => !showing.includes(o.id) && !mine.has(o.id) && !skip.has(o.id));
    const pool = free.filter((o) => !linked.has(o.id) && !shown.has(o.id));
    const list = pool.length ? pool : free;
    const places = new Set(c.rows.filter((r) => !r.link && r.place).map((r) => r.place));
    return list.find((o) => [...places].some((p) => p.endsWith(o.place))) ?? list[0] ?? null;
  }

  // A card connecting shows three orders waiting for seals, one fewer for each slid away (never below one).
  const SHOW = 3;
  function topUp(c) {
    while (c.os.length < Math.max(1, SHOW - (c.skip?.length ?? 0))) {
      const o = nextOrder(c, c.os);
      if (!o) break;
      c.os.push(o.id);
    }
  }
  for (const c of cards) if (c.stage === "connect") topUp(c); // cards from when it showed two
  if (stale) save();

  // Every seal on the card read and checked by the camera: the checkpoint passed.
  const passed = (c) => c.stage === "check" && c.rows.length > 0 && c.rows.every((r) => r.done);

  /* ---------- rendering ---------- */
  const subText = (c) => {
    if (c.reading) return "Leyendo sellos…";
    if (!c.rows.length) return `Sin sellos · ${clock(c.t)}`;
    const n = c.rows.length;
    if (c.stage === "connect") return `${c.rows.filter((r) => r.link).length} de ${n} conectados`;
    const read = c.rows.filter((r) => r.code);
    const done = read.filter((r) => r.done).length;
    return done ? `${done} de ${read.length} verificados · ${clock(c.t)}` : `${n} ${n === 1 ? "sello" : "sellos"} · ${clock(c.t)}`;
  };
  const linkText = (r) => {
    const o = r.link && order(r.link);
    return o ? ` · Boleta ${o.doc.no}` : "";
  };
  const rowHTML = (r, c) => {
    const connect = c.stage === "connect";
    // An unread seal can't be locked to an order: no box, so its line has the room ("¿Es un sello?"), only its retake.
    const lead = connect ? (r.code ? `<span class="sl-box">${BOX}</span>` : "") : `<span class="sl-tick">${CHECK}</span>`;
    const cls = `sl-row${r.done ? " done" : ""}${r.code ? "" : " unread"}${connect && selOf(c).has(r.id) ? " sel" : ""}${!connect && r.link ? " linked" : ""}`;
    return r.code
      ? `<li class="${cls}" data-id="${r.id}" data-code="${esc(r.code)}">${lead}
          <div class="sl-txt"><p class="sl-l1"><b class="sl-ord">${esc(r.order)}</b><span class="sl-place">${esc(r.place)}</span></p>
          <small class="sl-code">${r.confirmed || r.done ? "" : `<b class="sl-unsure">Sin confirmar</b> · `}${esc(r.rest)}${connect ? "" : linkText(r)}</small><i class="sl-strike" aria-hidden="true"></i></div>
          ${r.confirmed || r.done ? "" : RETAKE}</li>`
      : `<li class="${cls}" data-id="${r.id}">${lead}
          <div class="sl-txt"><p class="sl-l1"><b class="sl-ord">···</b><span class="sl-place">¿Es un sello?</span></p>
          <small class="sl-code">${c?.noReader ? "El lector no carga en esta vista" : "Retomá este sello"}${connect ? "" : linkText(r)}</small></div>
          <img class="sl-crop" alt="" ${r.crop ? `src="${r.crop}"` : ""}>
          ${RETAKE}</li>`;
  };
  // Every seal not read cleanly (unread, or read without its slashes and mark: "Sin confirmar") can be retaken.
  const RETAKE = `<button class="sl-key sl-retake" type="button" aria-label="Retomar este sello"><i class="ph ph-camera" aria-hidden="true"></i></button>`;
  const SK = `<li class="sl-row sk" aria-hidden="true"><div class="sl-txt"><i class="sk-b" style="width:64px;height:32px"></i><i class="sk-b" style="width:150px;height:14px;margin-top:8px"></i></div></li>`;
  const NONE = `<li class="sl-none">No encontré sellos en la foto. Acercate un poco y probá otra vez.</li>`;
  const rowsHTML = (c) => {
    if (c.reading) return SK.repeat(c.sk ?? 3);
    if (!c.rows.length) return NONE;
    const rows = c.stage === "connect" ? c.rows.filter((r) => !r.link) : c.rows;
    return rows.map((r) => rowHTML(r, c)).join("");
  };
  const chipHTML = (r) => `<span class="sl-chip" data-id="${r.id}"><i class="ph-fill ph-lock-simple" aria-hidden="true"></i>${esc(r.order ?? "···")}</span>`;
  const orderHTML = (c, o) => {
    const mine = c.rows.filter((r) => r.link === o.id);
    return `<div class="sl-o" data-o="${o.id}">
        <div class="sl-o-h">
          <button class="sl-o-open" type="button" aria-label="Abrir la boleta ${o.doc.no}">
            <span class="msg-lot">${esc(o.lot)}</span><span class="sl-o-who">${esc(o.place)} · ${esc(o.who)}</span><span class="sl-o-n">Boleta ${o.doc.no} · ${esc(o.doc.act)}</span>
          </button>
          <button class="sl-lock${mine.length ? " locked" : ""}" type="button" aria-label="Asegurar los sellos marcados a la boleta ${o.doc.no}"><i class="ph-bold ${mine.length ? "ph-lock-simple" : "ph-lock-simple-open"}" aria-hidden="true"></i></button>
        </div>
        <div class="sl-o-seals">${mine.map(chipHTML).join("")}</div>
      </div>`;
  };
  const connectHTML = (c) =>
    c.stage !== "connect"
      ? ""
      : `<div class="sl-orders">${c.os.map(order).filter(Boolean).map((o) => orderHTML(c, o)).join("")}</div><p class="sl-label">Sellos por conectar</p>`;
  const cardHTML = (c) => `<article class="msg sl-card${c.stage === "connect" ? " connect" : ""}" data-n="${c.n}">
      <div class="sl-h">
        <div class="sl-hl"><h2 class="sl-title">Sellos ${pad3(c.n)}</h2><p class="sl-when">${subText(c)}</p></div>
        <button class="sl-key sl-pic" type="button" aria-label="Ver la foto de Sellos ${pad3(c.n)}"${c.photo ? "" : " disabled"}><i class="ph ph-image" aria-hidden="true"></i></button>
      </div>
      <div class="sl-key sl-chk${c.stage === "connect" ? " off" : ""}${passed(c) ? " ok" : ""}" role="button" tabindex="0" aria-label="Verificar Sellos ${pad3(c.n)} con la cámara">
        <span class="sl-chk-ic">${CHECK}</span><span class="sl-chk-ok">${MARK}</span><span class="sl-chk-cam"><i class="ph-fill ph-camera" aria-hidden="true"></i></span>
        <div class="sl-cam" aria-hidden="true">
          <video playsinline muted autoplay></video><canvas class="sl-ov"></canvas><i class="sl-flash"></i><img class="sl-ref" alt="">
          <p class="sl-hint">Apuntá a los sellos</p>
          <button class="sl-x" type="button" aria-label="Cerrar la cámara">${X}</button>
        </div>
      </div>
      <div class="sl-stage"></div>
      ${connectHTML(c)}
      <ul class="sl-rows">${rowsHTML(c)}</ul>
    </article>`;
  // The screen's title says the step: Conecta while a card waits for its seals to be locked, Sellos otherwise.
  // The same two lines change, in place.
  function title(animate = true) {
    const connect = cards.some((c) => c.stage === "connect");
    const [t, s] = connect
      ? ["Conecta", "Sellos a la orden"]
      : ["Sellos", cards.length ? "Tocá ✓ para verificar los que salen" : "Tocá la cámara y fotografiá los sellos que salen"];
    if (h1.textContent === t && sub.textContent === s) return;
    const swap = h1.textContent !== t;
    h1.textContent = t;
    sub.textContent = s;
    if (animate && swap) popIn([h1, sub], 0, 60);
  }
  function render() {
    box.innerHTML = cards.map(cardHTML).join("");
    title(false);
    // Cards from before the seals kept their picture: cut it now from the card's photo.
    for (const c of cards) {
      const need = c.rows.filter((r) => (!r.code || !r.confirmed) && !r.crop && r.quad);
      if (!need.length || !c.photo) continue;
      const im = new Image();
      im.onload = () => {
        for (const r of need) {
          r.crop = cropOf(im, r.quad);
          const el = box.querySelector(`.sl-row[data-id="${r.id}"] .sl-crop`);
          if (el && r.crop) el.src = r.crop;
        }
        save();
      };
      im.src = c.photo;
    }
  }
  render();

  /* ---------- a new photo: a new card on top ---------- */
  // The camera key: it grows into the camera (below), where the browser gives a stream. Where it doesn't (the Claude
  // artifact's frame), the phone's own camera, through the file input.
  let noStream = !navigator.mediaDevices?.getUserMedia;
  function snap() {
    if (live?.mode === "shot") return;
    if (live) closeLive();
    if (noStream) return snapIn.click();
    openShot();
  }
  // A new card on top: it grows in and pushes the others down, its height and margin on one spring.
  function newCard(c) {
    cards.unshift(c);
    const sc = scroller();
    sc.scrollTop = 0;
    box.insertAdjacentHTML("afterbegin", cardHTML(c));
    title();
    const el = cardEl(c.n);
    const h = el.offsetHeight;
    el.animate(
      [
        { height: "0px", marginBottom: "0px", opacity: 0 },
        { height: h + "px", marginBottom: "12px", opacity: 1 },
      ],
      springOpts(M.pop),
    ).finished.then((a) => a.cancel());
    popIn([...el.querySelectorAll(".sl-o, .sl-label")], 160, 70);
    return el;
  }
  // A card with no seals leaves (it stays put 2 s to say why): it shrinks out and the ones below close the gap.
  function dropCard(c, el) {
    cards = cards.filter((x) => x !== c);
    save();
    el.style.overflow = "hidden";
    el.animate([{ height: el.offsetHeight + "px", marginBottom: "12px", opacity: 1, transform: "none" }, { height: "0px", marginBottom: "0px", opacity: 0, transform: "scale(.92)" }], springOpts(M.exit)).finished.then(() => {
      el.remove();
      title();
    });
  }
  // Conecta is done when every seal read is locked to an order. An unread one can't be locked; it goes on to the
  // check with its retake.
  const allLinked = (c) => c.rows.some((r) => r.code) && c.rows.every((r) => r.link || !r.code);
  const blankCard = (extra) => {
    const c = { n: cards.reduce((m, x) => Math.max(m, x.n), 0) + 1, t: Date.now(), stage: "connect", os: [], skip: [], rows: [], photo: null, ...extra };
    topUp(c);
    return c;
  };
  // A picture from the phone's own camera: the card first, its check key flying up from the bar, then each seal
  // listed the moment it is read.
  async function addPhoto(file) {
    const c = blankCard({ reading: true });
    const el = newCard(c);
    flyKey(el);
    try {
      await nextFrame();
      const [{ img, k, thumb, photo, w, h: ph }] = await Promise.all([decode(file), reader()]);
      Object.assign(c, { photo, w, h: ph });
      el.querySelector(".sl-pic").disabled = false;
      const seals = findSeals(img);
      const rd = await reader();
      c.noReader = !rd;
      // As many skeletons as seals found, then each becomes its seal the moment it is read.
      const list = el.querySelector(".sl-rows");
      await fit(list, () => (list.innerHTML = seals.length ? SK.repeat(seals.length) : ""));
      const seen = new Set();
      for (let i = 0; i < seals.length; i++) {
        const s = seals[i];
        const r = rd && (await rd.read(img, s).catch(() => null));
        const sk = list.querySelector(".sl-row.sk");
        if (r && seen.has(r.code)) {
          sk && shrinkOut(sk);
          continue;
        }
        if (r) seen.add(r.code);
        const row = { ...(r ?? {}), id: `${c.n}-${i}`, confirmed: s.confirmed, quad: s.quad.map(([x, y]) => [Math.round(x * k), Math.round(y * k)]) };
        // A seal found but not read keeps its own picture, so its row can show which one it is.
        if (!r || !s.confirmed) row.crop = cropOf(thumb, row.quad);
        c.rows.push(row);
        const li = rowEl(row, c);
        if (sk) sk.replaceWith(li);
        else list.append(li);
        popIn([li], 0);
        el.querySelector(".sl-when").textContent = `${c.rows.length} de ${seals.length} leídos`;
      }
      list.querySelectorAll(".sl-row.sk").forEach(shrinkOut);
      if (!seals.length) {
        await fit(list, () => (list.innerHTML = NONE));
        c.reading = false;
        return setTimeout(() => dropCard(c, el), REDUCED ? 0 : 2000);
      }
    } catch (err) {
      console.error(err);
      const list = el.querySelector(".sl-rows");
      await fit(list, () => (list.innerHTML = c.rows.length ? c.rows.map((r) => rowHTML(r, c)).join("") : NONE));
    }
    c.reading = false;
    save();
    el.querySelector(".sl-when").textContent = subText(c);
    if (allLinked(c)) finishConnect(c, el);
  }
  const rowEl = (r, c) => {
    const t = document.createElement("template");
    t.innerHTML = rowHTML(r, c).trim();
    return t.content.firstElementChild;
  };
  // A change to a list's content, its height carried on a spring from the old to the new.
  async function fit(el, change) {
    const before = el.offsetHeight;
    change();
    const after = el.offsetHeight;
    if (before !== after) await el.animate([{ height: before + "px" }, { height: after + "px" }], springOpts(M.pop)).finished.then((a) => a.cancel());
  }
  // A row leaves: it shrinks to nothing and the rows below it close the gap.
  function shrinkOut(el, delay = 0) {
    const cs = getComputedStyle(el);
    return el
      .animate(
        [
          { height: el.offsetHeight + "px", paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1, transform: "none" },
          { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0, transform: "scale(.6)" },
        ],
        springOpts(M.exit, delay),
      )
      .finished.then(() => el.remove());
  }

  // The camera key flies from the bar into the new card's corner and becomes its check key: the same key, its
  // volt and camera turning into the white box and grey check on the way. The bar's key grows back in behind it.
  function flyKey(el) {
    const key = el.querySelector(".sl-chk");
    const cam = frame.querySelector(".cam-key");
    if (!cam || REDUCED) return;
    const from = rect(cam), to = rect(key);
    if (!from.width || !to.width) return;
    const home = key.parentElement, next = key.nextSibling;
    key.classList.add("flying");
    frame.appendChild(key);
    Object.assign(key.style, { position: "fixed", left: to.left + "px", top: to.top + "px", right: "auto", width: to.width + "px", height: to.height + "px" });
    cam.style.visibility = "hidden";
    const o = springOpts(M.expand);
    const a = key.animate(
      [
        rectFrame(from, { borderRadius: "16px", backgroundColor: "#ADD010", borderColor: "#ADD010", color: "#0B0C0D" }),
        rectFrame(to, { borderRadius: "15px", backgroundColor: "#FFFFFF", borderColor: "#C9CED4", color: "#8E949B" }),
      ],
      o,
    );
    key.querySelector(".sl-chk-cam").animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.5)" }], { duration: 260, delay: 120, easing: "ease-out", fill: "both" });
    key.querySelector(".sl-chk-ic").animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], springOpts(M.pop, 200));
    // The bar's key grows back in its place once the flight is under way.
    setTimeout(() => {
      cam.style.visibility = "";
      cam.animate([{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 1 }], springOpts(M.pop));
    }, 360);
    a.finished.then(() => {
      key.getAnimations({ subtree: true }).forEach((x) => x.cancel());
      key.style.cssText = "";
      home.insertBefore(key, next);
      key.classList.remove("flying");
    });
  }

  /* ---------- Conecta: seals to their order ---------- */
  function toggle(c, el, li) {
    const id = li.dataset.id, s = selOf(c);
    s.has(id) ? s.delete(id) : s.add(id);
    li.classList.toggle("sel", s.has(id));
    li.querySelector(".sl-box").animate([{ transform: "scale(.7)" }, { transform: "none" }], springOpts(M.snap));
    el.querySelectorAll(".sl-lock").forEach((k) => k.classList.toggle("ready", s.size > 0));
  }
  const swaps = new Map(); // order block → its pending swap
  function lock(c, el, oEl) {
    const s = selOf(c);
    const k = oEl.querySelector(".sl-lock");
    if (!s.size) {
      // Nothing ticked: the lock shakes its head.
      k.animate([{ transform: "none" }, { transform: "rotate(-14deg)" }, { transform: "rotate(12deg)" }, { transform: "rotate(-6deg)" }, { transform: "none" }], { duration: 380, easing: "ease-out" });
      return;
    }
    const o = order(oEl.dataset.o);
    const rows = c.rows.filter((r) => s.has(r.id));
    rows.forEach((r) => (r.link = o.id));
    s.clear();
    save();
    try {
      navigator.vibrate?.(14);
    } catch {}
    // The lock closes, the seals land on the order as chips, and leave the list.
    el.querySelectorAll(".sl-lock").forEach((x) => x.classList.remove("ready"));
    k.classList.add("locked");
    k.querySelector("i").className = "ph-bold ph-lock-simple";
    k.animate([{ transform: "scale(.7)" }, { transform: "none" }], springOpts(M.snap));
    const seals = oEl.querySelector(".sl-o-seals");
    fit(seals, () => seals.insertAdjacentHTML("beforeend", rows.map(chipHTML).join("")));
    popIn([...seals.querySelectorAll(".sl-chip")].slice(-rows.length), 60, 50);
    rows.forEach((r, i) => {
      const li = el.querySelector(`.sl-row[data-id="${r.id}"]`);
      li && shrinkOut(li, 120 + i * 40);
    });
    el.querySelector(".sl-when").textContent = subText(c);
    if (!c.reading && allLinked(c)) return setTimeout(() => finishConnect(c, el), REDUCED ? 0 : 1100);
    // A moment to read it (zero jerks: it stays put 2 s), then the next order waiting takes its place.
    clearTimeout(swaps.get(oEl));
    swaps.set(
      oEl,
      setTimeout(() => swapOrder(c, el, oEl), REDUCED ? 0 : 2000),
    );
  }
  async function swapOrder(c, el, oEl) {
    swaps.delete(oEl);
    if (c.stage !== "connect" || !oEl.isConnected) return;
    const i = c.os.indexOf(oEl.dataset.o);
    const nx = nextOrder(c, c.os);
    if (!nx || i < 0) return;
    c.os[i] = nx.id;
    save();
    const full = { height: oEl.offsetHeight + "px", opacity: 1, transform: "none" };
    const none = { height: "0px", opacity: 0, transform: "scale(.8)" };
    oEl.style.overflow = "hidden";
    await oEl.animate([full, none], springOpts(M.exit)).finished;
    const t = document.createElement("template");
    t.innerHTML = orderHTML(c, nx).trim();
    const fresh = t.content.firstElementChild;
    fresh.querySelector(".sl-lock").classList.toggle("ready", selOf(c).size > 0);
    oEl.replaceWith(fresh);
    fresh.style.overflow = "hidden";
    const h = fresh.offsetHeight;
    await fresh.animate([none, { ...full, height: h + "px" }], springOpts(M.pop)).finished;
    fresh.style.overflow = "";
    fresh.getAnimations().forEach((a) => a.cancel());
  }
  // An order slid off the card: this set of seals isn't going with it (it may go with the next one). It flies off
  // the way it was slid and the gap closes: no other order takes its place, the card shows one fewer (0.5.5:
  // Marcos, "no agregues otro pedido, queda en -1"). It stays off this card only.
  async function dismissOrder(c, el, oEl, dx) {
    clearTimeout(swaps.get(oEl));
    swaps.delete(oEl);
    const id = oEl.dataset.o;
    const i = c.os.indexOf(id);
    if (i < 0) return;
    c.os.splice(i, 1);
    c.skip.push(id);
    save();
    try {
      navigator.vibrate?.(10);
    } catch {}
    const w = oEl.offsetWidth, dir = dx < 0 ? -1 : 1, h = oEl.offsetHeight;
    oEl.style.pointerEvents = "none";
    await oEl.animate([{ transform: `translateX(${dx}px)`, opacity: Math.max(0.3, 1 - Math.abs(dx) / w) }, { transform: `translateX(${dir * (w + 24)}px)`, opacity: 0 }], springOpts(M.exit)).finished;
    oEl.style.overflow = "hidden";
    await oEl.animate([{ height: h + "px", marginBottom: "0px", opacity: 0 }, { height: "0px", marginBottom: "-8px", opacity: 0 }], springOpts(M.exit)).finished;
    oEl.remove();
  }
  // The slide: an order follows the finger sideways (a vertical drag stays the page's scroll), and past a third of
  // its width, or flicked, it goes; less springs back. A slide never opens it. On a phone it runs on touch events:
  // iOS Safari reads a sideways drag inside a vertical scroller as the start of a scroll and cancels the pointer
  // (0.5.2: Marcos, "Slide to dismiss should work"), so the touch that leans sideways holds the page itself.
  let slid = 0, sl = null;
  function slideStart(oEl, x, y) {
    if (live) return;
    const card = oEl.closest(".sl-card"), c = card && byId(+card.dataset.n);
    if (!c || c.stage !== "connect") return;
    sl = { oEl, card, c, x, y, mode: null, dx: 0, vx: 0, lx: x, lt: performance.now() };
  }
  // True while the gesture is (or may still become) a slide: the page must not scroll for it.
  function slideMove(x, y) {
    const d = sl;
    if (!d) return false;
    const dx = x - d.x, dy = y - d.y;
    if (!d.mode) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return Math.abs(dx) > Math.abs(dy);
      d.mode = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (d.mode !== "x") return (sl = null), false;
    const now = performance.now();
    d.vx = (x - d.lx) / Math.max(1, now - d.lt);
    d.lx = x;
    d.lt = now;
    d.dx = dx;
    d.oEl.style.transform = `translateX(${dx}px)`;
    d.oEl.style.opacity = String(1 - Math.min(0.6, Math.abs(dx) / d.oEl.offsetWidth));
    return true;
  }
  function slideEnd() {
    const d = sl;
    sl = null;
    if (!d || d.mode !== "x") return;
    const { oEl, c, card, dx } = d;
    slid = performance.now();
    oEl.style.transform = "";
    oEl.style.opacity = "";
    const go = Math.abs(dx) > oEl.offsetWidth / 3 || (Math.abs(d.vx) > 0.6 && Math.sign(d.vx) === Math.sign(dx));
    // The last order stays: its seals need somewhere to go.
    const last = c.os.length === 1;
    if (go && !last) return dismissOrder(c, card, oEl, dx);
    oEl.animate([{ transform: `translateX(${dx}px)`, opacity: 1 - Math.min(0.6, Math.abs(dx) / oEl.offsetWidth) }, { transform: "none", opacity: 1 }], springOpts(M.snap));
  }
  box.addEventListener(
    "touchstart",
    (e) => {
      const oEl = e.touches.length === 1 && e.target.closest(".sl-o");
      sl = null;
      if (oEl) slideStart(oEl, e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true },
  );
  box.addEventListener("touchmove", (e) => sl && e.touches.length === 1 && slideMove(e.touches[0].clientX, e.touches[0].clientY) && e.preventDefault(), { passive: false });
  box.addEventListener("touchend", slideEnd);
  box.addEventListener("touchcancel", slideEnd);
  // A mouse or a pen.
  box.addEventListener("pointerdown", (e) => {
    const oEl = e.target.closest(".sl-o");
    if (!oEl || e.pointerType === "touch" || e.button > 0) return;
    slideStart(oEl, e.clientX, e.clientY);
    if (!sl) return;
    const move = (ev) => slideMove(ev.clientX, ev.clientY) && ev.preventDefault();
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      slideEnd();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  });
  // The click that ends a slide is not a tap.
  box.addEventListener("click", (e) => performance.now() - slid < 400 && e.target.closest(".sl-o") && (e.stopImmediatePropagation(), e.preventDefault()), true);

  // Every seal locked: the orders fold away, the list comes back whole in the check's dress, and the check key wakes.
  async function finishConnect(c, el) {
    if (c.stage !== "connect") return;
    c.stage = "check";
    sel.delete(c.n);
    save();
    const fold = [...el.querySelectorAll(".sl-orders, .sl-label")];
    await Promise.all(
      fold.map((f) => {
        const cs = getComputedStyle(f);
        return f.animate(
          [
            { height: f.offsetHeight + "px", marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1 },
            { height: "0px", marginTop: "0px", marginBottom: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0 },
          ],
          springOpts(M.exit),
        ).finished;
      }),
    );
    fold.forEach((f) => f.remove());
    el.classList.remove("connect");
    const list = el.querySelector(".sl-rows");
    await fit(list, () => (list.innerHTML = rowsHTML(c)));
    popIn([...list.children], 0, 55);
    el.querySelector(".sl-when").textContent = subText(c);
    const key = el.querySelector(".sl-chk");
    key.classList.remove("off");
    key.animate([{ transform: "scale(.8)" }, { transform: "none" }], springOpts(M.snap, 200));
    title();
  }

  // An order's seals, for the top of its dispatch slip: every seal locked to it, on any card.
  function sealsHTML(o) {
    const linked = cards.flatMap((c) => c.rows.filter((r) => r.link === o.id));
    const body = linked.length
      ? linked
          .map(
            (r) => `<div class="pd-seal${r.done ? " ok" : ""}"><b>${esc(r.order ?? "···")}</b>
              <div><span>${esc(r.place ?? "Sin leer")}</span><small>${esc(r.code ?? "Sello sin número")}</small></div>
              <i class="ph-fill ${r.done ? "ph-check-circle" : "ph-lock-simple"}" aria-label="${r.done ? "Verificado" : "Asegurado"}"></i></div>`,
          )
          .join("")
      : `<p class="pd-seal-none">Todavía sin sellos</p>`;
    const n = linked.length;
    const ok = linked.filter((r) => r.done).length;
    return `<div class="d-h"><h3>Sellos</h3><span>${n} ${n === 1 ? "conectado" : "conectados"}${ok ? ` · ${ok} verificados` : ""}</span></div><div class="pd-seals">${body}</div>`;
  }
  function openOrder(src, o, look) {
    if (o) ctx.openOrder?.(src, o, sealsHTML(o), look);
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
  // A seal already checked wears a green cover with a white check; the rest, an outline and their number.
  const sealSVG = (r) => {
    const pts = r.quad.map((p) => p.join(",")).join(" ");
    if (r.done) {
      const [x, y] = mid(r.quad), s = span(r.quad) * 0.16;
      return `<polygon points="${pts}" class="done"/><path class="ok" d="M${x - s} ${y + s * 0.05}l${s * 0.72} ${s * 0.7} ${s * 1.3}-${s * 1.36}" stroke-width="${s * 0.34}"/>`;
    }
    const [x, y] = r.quad[0];
    const fs = Math.max(18, Math.hypot(r.quad[1][0] - r.quad[0][0], r.quad[1][1] - r.quad[0][1]) * 0.09);
    const hold = r.code ? "" : ` class="hold"`;
    return `<polygon points="${pts}"${hold}/><text x="${x}" y="${y - fs * 0.35}" font-size="${fs}"${hold}>${esc(r.order ?? "¿Es un sello?")}</text>`;
  };
  function openPhoto(c, key) {
    if (vBusy || !c.photo) return;
    vBusy = true;
    viewKey = key;
    vImg.src = c.photo;
    vOv.setAttribute("viewBox", `0 0 ${c.w} ${c.h}`);
    vOv.innerHTML = c.rows.map(sealSVG).join("");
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

  /* ---------- the camera: the check, and a seal's retake ---------- */
  // One camera, two jobs. The check (the card's corner key) crosses off every seal on the list the camera reads. The
  // retake (an unread seal's key) looks for that one seal and fills its row. Either way, whatever looks like a seal
  // but isn't read yet is outlined amber, and the camera asks to be held still ("¿Es un sello?") until it reads.
  let live = null; // { c, el, key, mode, row, ph, stream, run, busy }
  async function openLive(c, el, retake = null) {
    if (live || c.reading) return;
    if (!retake && (c.stage !== "check" || !c.rows.some((r) => r.code))) return;
    const chk = el.querySelector(".sl-chk"), stage = el.querySelector(".sl-stage");
    let key = chk, ph = null;
    if (retake) {
      // The row's key leaves its place (a placeholder holds it) and takes the camera with it.
      key = retake.key;
      const at = rectIn(key, el);
      ph = document.createElement("span");
      ph.className = "sl-key-ph";
      key.replaceWith(ph);
      el.appendChild(key);
      key.classList.add("sl-chk");
      Object.assign(key.style, { left: at.left + "px", top: at.top + "px", right: "auto" });
      key.appendChild(chk.querySelector(".sl-cam"));
      const ref = key.querySelector(".sl-ref");
      ref.src = retake.row.crop || "";
      ref.hidden = !retake.row.crop;
    } else chk.querySelector(".sl-ref").hidden = true;
    const from = rectIn(key, el);
    const side = el.clientWidth - 24;
    live = { c, el, key, mode: retake ? "retake" : "check", row: retake?.row ?? null, ph, stream: null, run: true, busy: false, hint: "", hold: 0 };
    setHint(live, retake ? "Retomá este sello" : "Apuntá a los sellos");
    el.classList.add(retake ? "retaking" : "checking");
    // The card comes up to the top of the screen, so the camera and the list under it are in view.
    const sc = scroller();
    sc.firstElementChild.classList.add("live");
    sc.scrollTo({ top: Math.max(0, sc.scrollTop + rect(el).top - 12), behavior: REDUCED ? "auto" : "smooth" });
    // The key becomes the camera: it leaves its place and grows into a square across the card, on the same spring
    // as the room it opens below the title, so the list is pushed down as it grows.
    const top = stage.offsetTop;
    const to = { left: 12, top, width: side, height: side };
    key.classList.add("open");
    Object.assign(key.style, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", right: "auto" });
    stage.style.height = side + 12 + "px";
    const o = springOpts(M.expand);
    key.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", borderRadius: "15px" }, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", borderRadius: "18px" }], o);
    stage.animate([{ height: "0px" }, { height: side + 12 + "px" }], o);
    if (retake) {
      retake.li.classList.add("target");
    } else {
      // Every row greys, and a grey check grows at its left.
      const rows = [...el.querySelectorAll(".sl-row:not(.sk)")];
      rows.forEach((r, i) => r.querySelector(".sl-tick")?.animate([{ width: "0px", opacity: 0, transform: "scale(.4)" }, { width: "34px", opacity: 1, transform: "none" }], springOpts(M.pop, 120 + i * 40)));
    }
    reader();
    const video = key.querySelector("video");
    const rest = () => (live?.mode === "retake" ? "Retomá este sello" : "Apuntá a los sellos");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (!live || live.c !== c) return stream.getTracks().forEach((t) => t.stop());
      live.stream = stream;
      video.srcObject = stream;
      await video.play().catch(() => {});
      setHint(live, rest());
      loop();
    } catch {
      // No camera stream here (the artifact's frame refuses it): a tap on the square takes a picture instead.
      if (!live) return;
      key.classList.add("nostream");
      setHint(live, live.mode === "retake" ? "Tocá para fotografiar este sello" : "Tocá para fotografiar los sellos");
    }
  }
  // The line at the bottom of the camera. "¿Es un sello?" stays up a moment after the seal leaves the frame, so it
  // doesn't flicker while the reader catches up.
  function setHint(L, text, holdMs = 0) {
    const now = performance.now();
    if (!holdMs && now < L.hold) return;
    if (holdMs) L.hold = now + holdMs;
    if (L.hint === text) return;
    L.hint = text;
    L.key.querySelector(".sl-hint").textContent = text;
  }
  function closeLive() {
    if (!live) return;
    if (live.mode === "shot") return closeShot();
    const L = live;
    const { el, key, stream } = L;
    L.run = false;
    live = null;
    stream?.getTracks().forEach((t) => t.stop());
    const video = key.querySelector("video");
    video.srcObject = null;
    const stage = el.querySelector(".sl-stage");
    const from = rectIn(key, el);
    key.classList.remove("open", "nostream", "still");
    const o = springOpts(M.exit);
    if (L.mode === "retake") {
      // Back to its place in the row; the camera goes home to the check key.
      const to = rectIn(L.ph, el);
      key.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", borderRadius: "18px" }, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", borderRadius: "15px" }], o).finished.then(() => {
        key.getAnimations().forEach((a) => a.cancel());
        el.querySelector(".sl-chk:not(.sl-retake)")?.appendChild(key.querySelector(".sl-cam"));
        key.classList.remove("sl-chk");
        key.style.cssText = "";
        if (L.ph.isConnected) L.ph.replaceWith(key);
        else key.remove();
        el.querySelector(".sl-row.target")?.classList.remove("target");
        if (L.done) refill(L);
      });
      Object.assign(key.style, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px" });
    } else {
      key.style.cssText = "";
      const to = rectIn(key, el);
      key.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", borderRadius: "18px", right: "auto" }, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", borderRadius: "15px", right: "auto" }], o).finished.then((a) => a.cancel());
      el.querySelectorAll(".sl-row:not(.done) .sl-tick").forEach((t) => t.animate([{ width: "34px", opacity: 1 }, { width: "0px", opacity: 0, transform: "scale(.4)" }], o).finished.then((a) => a.cancel()));
    }
    stage.animate([{ height: stage.offsetHeight + "px" }, { height: "0px" }], o).finished.then((a) => a.cancel());
    stage.style.height = "";
    el.classList.remove("checking", "retaking");
    // The room the camera needed below the list goes once the page is back at the top.
    const sc = scroller();
    sc.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    setTimeout(() => !live && sc.firstElementChild.classList.remove("live"), REDUCED ? 0 : 700);
    key.querySelector(".sl-ov")?.getContext("2d").clearRect(0, 0, 1e4, 1e4);
    save();
  }
  const rectIn = (node, parent) => {
    const a = node.getBoundingClientRect(), b = parent.getBoundingClientRect();
    return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height };
  };

  // Frames from the camera, as fast as the reader keeps up: find the seals, draw them, read each one.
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
    if (L.mode === "shot") return scanShot(L, img);
    const seals = findSeals(img);
    const rd = await reader();
    const marks = [];
    let held = false, seen = null;
    for (const s of seals.slice(0, 8)) {
      if (!L.run) return;
      const r = rd && (await rd.read(img, s).catch(() => null));
      if (!r) {
        // Looks like a seal, not read yet: hold still.
        held = true;
        marks.push({ quad: s.quad, label: "?", tone: "hold" });
        continue;
      }
      const row = match(L.c.rows, r.code);
      if (L.mode === "retake") {
        // A seal not on the list, or this row's own (read again, now cleanly): it fills the row.
        const mine = !L.done && (!row || row === L.row);
        if (mine) fill(L, r);
        else if (row) seen = row;
        marks.push({ quad: s.quad, label: row?.order ?? r.order, tone: mine ? "done" : row ? "seen" : "off" });
        continue;
      }
      if (row && !row.done) check(L, row);
      // On the list: covered green, checked. Read but not on it: red.
      marks.push({ quad: s.quad, label: row?.order ?? r.order ?? "", tone: row ? "done" : "off" });
    }
    if (!L.run) return;
    drawMarks(L, img.width, img.height, marks);
    if (L.done) return;
    if (held) setHint(L, "¿Es un sello? Quedate quieto", 900);
    else if (seen && L.mode === "retake") setHint(L, `El ${seen.order} ya está en la lista`, 900);
    else setHint(L, L.mode === "retake" ? "Retomá este sello" : "Apuntá a los sellos");
  }
  // The retake read its seal: the number goes to the row, the camera says so, and folds back into the row.
  function fill(L, r) {
    L.done = r;
    try {
      navigator.vibrate?.(14);
    } catch {}
    L.key.querySelector(".sl-flash").animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: REDUCED ? 1 : 360, easing: "ease-out" });
    setHint(L, `Listo · ${r.order} ${r.place}`, 2000);
    setTimeout(() => live === L && closeLive(), REDUCED ? 0 : 900);
  }
  function refill(L) {
    const { c, el, row, done: r } = L;
    Object.assign(row, { code: r.code, order: r.order, place: r.place, rest: r.rest, confirmed: true });
    delete row.crop;
    save();
    const li = el.querySelector(`.sl-row[data-id="${row.id}"]`);
    if (li) {
      const fresh = rowEl(row, c);
      li.replaceWith(fresh);
      popIn([fresh], 0);
    }
    el.querySelector(".sl-when").textContent = subText(c);
  }
  // The row a read belongs to: the same serial; else the only one with the same place and order (a digit in the
  // middle read wrong, here or in the photo); else the only one a single character away.
  function match(rows, code) {
    const same = rows.find((x) => x.code === code);
    if (same) return same;
    const tail = rows.filter((x) => x.code && x.code[1] === code[1] && x.code.slice(-3) === code.slice(-3));
    if (tail.length === 1) return tail[0];
    const near = rows.filter((x) => x.code && x.code.length === code.length && [...code].filter((ch, i) => ch !== x.code[i]).length === 1);
    return near.length === 1 ? near[0] : null;
  }
  async function checkPhoto(file) {
    const L = live;
    if (!L) return;
    setHint(L, "Leyendo…");
    try {
      const { img } = await decode(file);
      const bmp = await createImageBitmap(new ImageData(img.data, img.width, img.height));
      L.still = bmp;
      L.key.classList.add("still");
      await scan(L, img);
    } catch (err) {
      console.error(err);
    }
    if (live === L && !L.done) setHint(L, "Tocá para otra foto");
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
    g.lineCap = "round";
    g.font = "italic 900 22px 'Barlow Condensed', sans-serif";
    for (const m of marks) {
      const q = m.quad.map(([x, y]) => [ox + x * s, oy + y * s]);
      g.beginPath();
      q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      if (m.tone === "done") {
        // Already scanned: a green cover and a white check, so it's plain which ones are done.
        g.fillStyle = GREEN;
        g.fill();
        const [cx, cy] = mid(q), k = Math.max(10, span(q) * 0.16);
        g.beginPath();
        g.moveTo(cx - k, cy + k * 0.05);
        g.lineTo(cx - k * 0.28, cy + k * 0.75);
        g.lineTo(cx + k, cy - k * 0.6);
        g.lineWidth = Math.max(4, k * 0.34);
        g.strokeStyle = "#FFFFFF";
        g.stroke();
        continue;
      }
      if (m.tone === "hold") g.fillStyle = HOLD_FILL, g.fill();
      if (m.tone === "read") g.fillStyle = READ_FILL, g.fill();
      g.lineWidth = 3;
      g.strokeStyle = m.tone === "off" ? "#FF6B5E" : m.tone === "hold" ? HOLD : m.tone === "read" ? READ : "rgba(255,255,255,.7)";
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
    const el = L.el.querySelector(`.sl-row[data-id="${row.id}"]`);
    try {
      navigator.vibrate?.(14);
    } catch {}
    L.key.querySelector(".sl-flash").animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: REDUCED ? 1 : 360, easing: "ease-out" });
    L.el.querySelector(".sl-when").textContent = subText(L.c);
    if (!el) return;
    el.classList.add("done");
    el.querySelector(".sl-strike")?.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], springOpts(M.snap));
    el.querySelector(".sl-tick").animate([{ transform: "scale(.6)" }, { transform: "none" }], springOpts(M.snap));
    // The list's order follows: missing on top, checked below (the newest checked first among them).
    const i = L.c.rows.indexOf(row);
    L.c.rows.splice(i, 1);
    const firstDone = L.c.rows.findIndex((r) => r.done);
    L.c.rows.splice(firstDone < 0 ? L.c.rows.length : firstDone, 0, row);
    save();
    setTimeout(() => moveRow(el), REDUCED ? 0 : 2000);
    // The last one: a moment to see it crossed out, then the camera closes and the key turns into the pass.
    if (passed(L.c)) setTimeout(() => live === L && pass(L), REDUCED ? 0 : 1400);
  }
  // The checkpoint passed: the camera folds back into its key, and the key comes back volt with Adelante's mark, white,
  // as its check.
  function pass(L) {
    const key = L.key;
    closeLive();
    try {
      navigator.vibrate?.([14, 60, 14]);
    } catch {}
    setTimeout(() => {
      key.classList.add("ok");
      key.animate([{ transform: "scale(.82)" }, { transform: "none" }], springOpts(M.snap));
      key.querySelector(".sl-mark").animate([{ opacity: 0, transform: "scale(.3) rotate(-12deg)" }, { opacity: 1, transform: "none" }], springOpts(M.pop, 80));
    }, REDUCED ? 0 : M.exit.duration * 0.6);
    setTimeout(() => restart(L.c), REDUCED ? 0 : M.exit.duration * 0.6 + 2600);
  }
  // After the pass has had its moment, the same card starts over (0.5.5: Marcos, "Repetí el proceso una vez que se
  // termine"): its seals come back unlocked and unchecked, the check key goes quiet, and three orders unfold above
  // them, as Conecta again. The same card changes in place.
  async function restart(c) {
    const el = cardEl(c.n);
    if (!el || !passed(c)) return;
    if (live) return setTimeout(() => restart(c), 1000);
    c.rows.forEach((r) => {
      delete r.link;
      delete r.done;
    });
    Object.assign(c, { stage: "connect", os: [], skip: [] });
    sel.delete(c.n);
    topUp(c);
    save();
    const key = el.querySelector(".sl-chk");
    key.classList.remove("ok");
    key.classList.add("off");
    key.animate([{ transform: "scale(.82)" }, { transform: "none" }], springOpts(M.snap));
    const list = el.querySelector(".sl-rows");
    await fit(el, () => {
      el.classList.add("connect");
      list.insertAdjacentHTML("beforebegin", connectHTML(c));
      list.innerHTML = rowsHTML(c);
    });
    popIn([...el.querySelectorAll(".sl-o, .sl-label"), ...list.children], 0, 60);
    el.querySelector(".sl-when").textContent = subText(c);
    title();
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

  /* ---------- the camera: a new card's picture ---------- */
  // The bar's camera key grows into the whole screen and reads the seals as it is aimed: a seal read is outlined volt
  // with its order on it, and its order joins the strip above the shutter; anything that looks like a seal but isn't
  // read yet is amber, the camera asks to be held still ("¿Es un sello?"), and the shutter waits for it. The shot
  // is the frame whose seals were read, so the new card opens with them listed, and the camera shrinks into its
  // check key. × or a pull down or a slide right: it shrinks back into the bar.
  const LET_GO = 5000; // a seal that won't read holds the shutter this long, then it can be retaken from its row
  const shot = document.createElement("div");
  shot.className = "detail sl-shot";
  shot.hidden = true;
  shot.setAttribute("role", "dialog");
  shot.setAttribute("aria-modal", "true");
  shot.setAttribute("aria-label", "Cámara de sellos");
  shot.innerHTML = `<span class="sl-shot-face" aria-hidden="true"><i class="ph-fill ph-camera"></i></span>
    <span class="sl-shot-chk" aria-hidden="true">${CHECK}</span>
    <div class="sl-shot-in">
      <video playsinline muted autoplay></video><canvas class="sl-ov"></canvas><i class="sl-flash"></i>
      <div class="sl-shot-bar">
        <div class="sl-shot-got" aria-live="polite"></div>
        <p class="sl-hint">Apuntá a los sellos</p>
        <div class="sl-shot-keys">
          <button class="sl-shot-x" type="button" aria-label="Cerrar la cámara">${X}</button>
          <button class="sl-shutter" type="button" aria-label="Tomar la foto"><i></i></button>
          <span class="sl-shot-n" aria-hidden="true"></span>
        </div>
      </div>
    </div>`;
  frame.appendChild(shot);
  const shotIn = shot.querySelector(".sl-shot-in"), shotFace = shot.querySelector(".sl-shot-face"), shotChk = shot.querySelector(".sl-shot-chk");
  const shutter = shot.querySelector(".sl-shutter"), gotEl = shot.querySelector(".sl-shot-got"), countEl = shot.querySelector(".sl-shot-n");
  let shotBusy = false;
  const full = () => ({ left: 0, top: 0, width: VW(), height: VH() });
  const camKey = () => frame.querySelector(".cam-key");
  const KEY_LOOK = { borderRadius: "16px", backgroundColor: "#ADD010", borderColor: "#ADD010" };
  const CAM_LOOK = { borderRadius: "0px", backgroundColor: "#000000", borderColor: "#000000" };

  async function openShot() {
    const cam = camKey();
    if (shotBusy || !cam) return;
    shotBusy = true;
    const L = { mode: "shot", key: shot, c: null, el: null, stream: null, run: true, busy: false, hint: "", hold: 0, last: null, got: new Map(), heldAt: 0, still: null };
    live = L;
    gotEl.innerHTML = "";
    countEl.textContent = "";
    shot.classList.remove("nostream", "held", "still");
    setHint(L, "Apuntá a los sellos");
    shot.querySelector(".sl-ov").getContext("2d").clearRect(0, 0, 1e4, 1e4);
    // One element: the key leaves the bar (its place stays empty) and grows into the screen, its camera fading as
    // the picture comes in.
    shot.hidden = false;
    cam.style.visibility = "hidden";
    shotIn.style.width = VW() + "px";
    shotIn.style.height = VH() + "px";
    const a = anim(shot, [rectFrame(rect(cam), KEY_LOOK), rectFrame(full(), CAM_LOOK)], M.expand);
    fade(shotFace, 1, 0, 160);
    fade(shotIn, 0, 1, 260, 120);
    popIn([...shot.querySelectorAll(".sl-shot-keys > *")], 220, 50);
    a.finished.then(() => {
      shotBusy = false;
      shutter.focus({ preventScroll: true });
    });
    reader();
    const video = shot.querySelector("video");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      if (live !== L) return stream.getTracks().forEach((t) => t.stop());
      L.stream = stream;
      video.muted = true;
      video.srcObject = stream;
      await video.play().catch(() => {});
      loop();
    } catch (err) {
      // No stream after all (refused, or no camera): from here on the key opens the phone's own camera, and this
      // time the shutter does.
      console.warn("camera:", err);
      noStream = true;
      if (live !== L) return;
      shot.classList.add("nostream");
      setHint(L, "Tocá para fotografiar los sellos");
    }
  }
  // Each frame read: the marks drawn, the strip of read seals kept (an order stays a moment after it leaves the
  // frame, so the strip doesn't flicker), and the shutter held while a seal is still unread.
  async function scanShot(L, img) {
    const seals = findSeals(img);
    const rd = await reader();
    L.rd = rd;
    const marks = [], reads = [];
    let held = false;
    for (const s of seals.slice(0, 8)) {
      if (!L.run) return;
      const r = rd && (await rd.read(img, s).catch(() => null));
      reads.push(r);
      if (r) marks.push({ quad: s.quad, label: r.order, tone: "read" });
      else if (rd) (held = true), marks.push({ quad: s.quad, label: "?", tone: "hold" });
      else marks.push({ quad: s.quad, label: "", tone: "seen" }); // no reader here: found, not read
    }
    if (!L.run || L.still) return;
    L.last = { img, seals: seals.slice(0, 8), reads };
    drawMarks(L, img.width, img.height, marks);
    const now = performance.now();
    for (const r of reads) if (r) gotChip(L, r, now);
    for (const [code, g] of L.got) if (now - g.at > 1500) L.got.delete(code), g.el && shrinkChip(g.el);
    const n = L.got.size;
    countEl.textContent = n ? String(n) : "";
    // Held: the shutter turns amber and waits. A seal that won't read lets go after a while: its row will have a
    // retake.
    if (held) L.heldAt ||= now;
    else L.heldAt = 0;
    const waiting = held && now - L.heldAt < LET_GO;
    shot.classList.toggle("held", waiting);
    if (waiting) setHint(L, "¿Es un sello? Quedate quieto", 900);
    else if (held) setHint(L, "No lo leo · tomala y retomalo después");
    else if (n) setHint(L, `${n} ${n === 1 ? "sello" : "sellos"} · tomá la foto`);
    else setHint(L, "Apuntá a los sellos");
  }
  function gotChip(L, r, now) {
    const g = L.got.get(r.code);
    if (g) return void (g.at = now);
    const el = document.createElement("span");
    el.className = "sl-shot-chip";
    el.innerHTML = `<b>${esc(r.order)}</b>${esc(r.place)}`;
    gotEl.append(el);
    popIn([el], 0);
    L.got.set(r.code, { r, at: now, el });
    try {
      navigator.vibrate?.(8);
    } catch {}
  }
  function shrinkChip(el) {
    el.animate([{ opacity: 1, transform: "none", width: el.offsetWidth + "px" }, { opacity: 0, transform: "scale(.5)", width: "0px", marginRight: "-6px" }], springOpts(M.exit)).finished.then(() => el.remove());
  }
  function takeShot() {
    const L = live;
    if (!L || L.mode !== "shot" || shotBusy) return;
    if (shot.classList.contains("nostream")) {
      // The phone's own camera; this one folds back into the bar while it's up.
      snapIn.click();
      return closeShot();
    }
    if (!L.last) return setHint(L, "Un momento…", 800);
    if (shot.classList.contains("held")) {
      // Not yet: the shutter shakes, the hint stays.
      try {
        navigator.vibrate?.([10, 40, 10]);
      } catch {}
      shutter.animate([{ transform: "none" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "none" }], { duration: REDUCED ? 1 : 320, easing: "ease-out" });
      setHint(L, "¿Es un sello? Quedate quieto", 1200);
      return;
    }
    const { img, seals, reads } = L.last;
    // Nothing that looks like a seal: no card. The camera says so and folds back into the bar.
    if (!seals.length) {
      try {
        navigator.vibrate?.([10, 40, 10]);
      } catch {}
      setHint(L, "No veo sellos", 1200);
      shotBusy = true;
      setTimeout(() => ((shotBusy = false), live === L && closeShot()), REDUCED ? 0 : 700);
      return;
    }
    // The picture freezes on the frame that was read, with its marks, and flashes.
    L.run = false;
    try {
      navigator.vibrate?.(14);
    } catch {}
    const pic = document.createElement("canvas");
    pic.width = img.width;
    pic.height = img.height;
    pic.getContext("2d").putImageData(img, 0, 0);
    L.still = pic;
    shot.classList.add("still");
    drawMarks(L, img.width, img.height, seals.map((s, i) => (reads[i] ? { quad: s.quad, label: reads[i].order, tone: "read" } : { quad: s.quad, label: "?", tone: "hold" })));
    shot.querySelector(".sl-flash").animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: REDUCED ? 1 : 380, easing: "ease-out" });
    // The card: its photo (the frame, kept at THUMB) and its seals, read ones first, each once.
    const k = Math.min(1, THUMB / Math.max(img.width, img.height));
    const t = document.createElement("canvas");
    t.width = Math.round(img.width * k);
    t.height = Math.round(img.height * k);
    t.getContext("2d").drawImage(pic, 0, 0, t.width, t.height);
    const c = blankCard({ photo: t.toDataURL("image/jpeg", 0.72), w: t.width, h: t.height, noReader: !L.rd });
    const seen = new Set();
    seals.forEach((s, i) => {
      const r = reads[i];
      if (r && seen.has(r.code)) return;
      if (r) seen.add(r.code);
      const row = { ...(r ?? {}), id: `${c.n}-${i}`, confirmed: s.confirmed, quad: s.quad.map(([x, y]) => [Math.round(x * k), Math.round(y * k)]) };
      if (!r || !s.confirmed) row.crop = cropOf(t, row.quad);
      c.rows.push(row);
    });
    c.rows.sort((a, b) => !!b.code - !!a.code);
    setTimeout(() => landShot(L, c), REDUCED ? 0 : 420);
  }
  // The camera shrinks into the new card's check key: the card grows in on top with its seals listed, and the
  // camera, on its way to the corner, turns into the white key with the grey check.
  function landShot(L, c) {
    const el = newCard(c);
    const key = el.querySelector(".sl-chk");
    key.style.visibility = "hidden";
    popIn([...el.querySelectorAll(".sl-row")], 200, 60);
    save();
    shotBusy = true;
    L.stream?.getTracks().forEach((t) => t.stop());
    const to = rect(key);
    fade(shotIn, 1, 0, 200, 60);
    fade(shotChk, 0, 1, 220, 200);
    anim(shot, [rectFrame(full(), CAM_LOOK), rectFrame(to, { borderRadius: "15px", backgroundColor: "#FFFFFF", borderColor: "#C9CED4" })], M.expand).finished.then(() => {
      key.style.visibility = "";
      endShot(L);
      // The bar's key grows back in its place.
      const cam = camKey();
      if (cam) {
        cam.style.visibility = "";
        cam.animate([{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 1 }], springOpts(M.pop));
      }
      if (allLinked(c)) finishConnect(c, el);
    });
  }
  // × or Escape: back into the bar, the camera fading in on the key as it lands.
  function closeShot() {
    const L = live;
    if (!L || L.mode !== "shot") return;
    L.run = false;
    L.stream?.getTracks().forEach((t) => t.stop());
    const cam = camKey();
    if (!cam || REDUCED) return endShot(L, true);
    shotBusy = true;
    fade(shotIn, 1, 0, 140);
    fade(shotFace, 0, 1, 200, 140);
    anim(shot, [rectFrame(full(), CAM_LOOK), rectFrame(rect(cam), KEY_LOOK)], M.exit).finished.then(() => endShot(L, true));
  }
  function endShot(L, home = false) {
    [shot, shotIn, shotFace, shotChk, ...gotEl.children].forEach((x) => x.getAnimations().forEach((a) => a.cancel()));
    shot.hidden = true;
    shot.style.transform = "";
    shot.querySelector("video").srcObject = null;
    gotEl.innerHTML = "";
    if (live === L) live = null;
    shotBusy = false;
    if (home) {
      const cam = camKey();
      if (cam) cam.style.visibility = "";
    }
  }
  shutter.addEventListener("click", takeShot);
  shot.querySelector(".sl-shot-x").addEventListener("click", closeShot);
  // Pull down or slide right: it follows the finger, and past a third it closes.
  dragAway(shot, () => live?.mode === "shot" && !shotBusy, () => {
    const L = live;
    if (!L) return;
    L.run = false;
    L.stream?.getTracks().forEach((t) => t.stop());
    endShot(L, true);
    camKey()?.animate([{ transform: "scale(0)", opacity: 0 }, { transform: "none", opacity: 1 }], springOpts(M.pop));
  });

  /* ---------- taps ---------- */
  box.addEventListener("click", (e) => {
    const card = e.target.closest(".sl-card");
    if (!card) return;
    const c = byId(+card.dataset.n);
    if (!c) return;
    if (e.target.closest(".sl-x")) return closeLive();
    if (e.target.closest(".sl-pic")) return openPhoto(c, e.target.closest(".sl-pic"));
    const oEl = e.target.closest(".sl-o");
    if (oEl) {
      if (e.target.closest(".sl-lock")) return lock(c, card, oEl);
      return openOrder(oEl, order(oEl.dataset.o), { radius: 18, bg: "#F4F6F8" });
    }
    const rk = e.target.closest(".sl-retake");
    if (rk) {
      if (live?.key === rk) return rk.classList.contains("nostream") && checkIn.click(); // it is the camera now
      const li = rk.closest(".sl-row"), row = li && rowById(c, li.dataset.id);
      if (!row) return;
      if (live) closeLive();
      return openLive(c, card, { key: rk, row, li });
    }
    const li = e.target.closest(".sl-row:not(.sk)");
    if (li && c.stage === "connect") {
      // An unread seal's row: a tap retakes it, as its key does.
      if (li.classList.contains("unread")) return li.querySelector(".sl-retake")?.click();
      return toggle(c, card, li);
    }
    if (li && !live) {
      const r = rowById(c, li.dataset.id);
      return r?.link && openOrder(li, order(r.link), { radius: 0, bg: "#FFFFFF" });
    }
    const chk = e.target.closest(".sl-chk");
    if (chk && live?.key === chk && chk.classList.contains("nostream")) return checkIn.click();
    if (!chk || c.stage !== "check") return;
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
