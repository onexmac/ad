// Costanera's interface, built on The Cubes' Rush Mode (Marcos, 14 Dec: "use the cubes rush mode as basis for the
// ui"): the same cartridge pieces, in the same pixels. A word is Jersey 10 at whole pixels in sunset bands cut by
// scanlines, slanted a pixel at a time, a dark line round it, its call in green katakana over it; a big word stands on
// a square-halftone starburst that changes between two sprite frames; panels and keys have corners in steps and a ring
// a pixel wide; everything moves in steps. The pieces and their CSS are Rush's own (lib/axis-cube/rush-ui.js, its
// rush.css, imported as it is); this file lays them out for a race:
//
//   the title        コスタネラ, COSTANERA on its starburst, the course's line, START
//   the HUD          top left: the map and your place (POS on its tag); top right: the speed, the revs, the clock
//                    (KM/H on its tag); the look key under it
//   the calls        3, 2, 1, GO!, CRASH!, TAKEDOWN!, WRONG WAY, FINISH or YOU WIN!, each popped on its starburst
//   the results      a poster panel, RESULTS on its tag, the order with the times, RACE AGAIN
//
// It keeps nothing and makes no sound; app.js says what is on.

const P = 4; // a shape's pixel, in points
const EM = 1400 / 75; // Jersey 10: its font size for a pixel of one point
const OWN = 20; // a panel's, a card's and a key's own corner (rows in of 12, 4, 4)

// ——— Rush's pieces (lib/axis-cube/rush-ui.js) ————————————————————————————————————————————————————————————————

const shapes = new Map();
function stairs(w, h, f, name) {
  const id = name + w + "x" + h;
  let s = shapes.get(id);
  if (s) return s;
  const cx = w / 2, R = [], L = [];
  for (let y = 0; y < h - 0.5; y += P) {
    const d = Math.min(P, h - y), hw = Math.round((f((y + d / 2) / h) * w) / P) * P;
    R.push(`${cx + hw}px ${y}px`, `${cx + hw}px ${y + d}px`);
    L.unshift(`${cx - hw}px ${y + d}px`, `${cx - hw}px ${y}px`);
  }
  s = "polygon(" + R.concat(L).join(",") + ")";
  shapes.set(id, s);
  return s;
}
const DIA = (v) => 0.5 - Math.abs(v - 0.5);
const diamond = (s) => stairs(s, s, DIA, "dia");
const ROUND = (v) => Math.sqrt(Math.max(0, 0.25 - (v - 0.5) * (v - 0.5)));
export const roundStairs = (s) => stairs(s, s, ROUND, "round");
function corner(rx, ry = rx) {
  const out = [];
  for (let yc = P / 2; yc < ry; yc += P) {
    const v = (ry - yc) / ry, x = Math.round((rx * (1 - Math.sqrt(Math.max(0, 1 - v * v)))) / P) * P;
    if (x <= 0) break;
    out.push(x);
  }
  return out;
}
function loop(c, t) {
  const A = (v) => t + v + "px", B = (v) => "calc(100% - " + (t + v) + "px)", pts = [], [tl, tr, br, bl] = c;
  pts.push([A(0), A(tl.length * P)]);
  for (let i = tl.length - 1; i >= 0; i--) pts.push([A(tl[i]), A((i + 1) * P)], [A(tl[i]), A(i * P)]);
  for (let i = 0; i < tr.length; i++) pts.push([B(tr[i]), A(i * P)], [B(tr[i]), A((i + 1) * P)]);
  pts.push([B(0), A(tr.length * P)], [B(0), B(br.length * P)]);
  for (let i = br.length - 1; i >= 0; i--) pts.push([B(br[i]), B((i + 1) * P)], [B(br[i]), B(i * P)]);
  for (let i = 0; i < bl.length; i++) pts.push([A(bl[i]), B(i * P)], [A(bl[i]), B((i + 1) * P)]);
  pts.push([A(0), B(bl.length * P)]);
  return pts.map((q) => q.join(" "));
}
const fillPath = (c, t = 0) => "polygon(" + loop(c, t).join(",") + ")";
const ringPath = (o, i, to = 0, ti = P) => {
  const a = loop(o, to), b = loop(i, ti);
  return "polygon(evenodd," + a.join(",") + "," + a[0] + "," + b.join(",") + "," + b[0] + ")";
};

// each call's katakana (decoration: the word under it says the same)
export const KANA = {
  COSTANERA: "コスタネラ",
  "GO!": "ゴー!",
  "CRASH!": "クラッシュ!",
  "TAKEDOWN!": "テイクダウン!",
  "CRASH TAKEDOWN!": "テイクダウン!",
  "WRONG WAY": "ぎゃくそう!",
  FINISH: "フィニッシュ!",
  "YOU WIN!": "ゆうしょう!",
  RESULTS: "リザルト",
  START: "スタート",
};

/**
 * The race's interface in `host` (the frame's stage). `onStart` is START; `onAgain` RACE AGAIN; `onLook` the look key.
 */
export function makeRushHud(host, course, { onStart, onAgain, onLook, onGarage } = {}) {
  const doc = host.ownerDocument || document;
  const div = (cls, into) => {
    const e = doc.createElement("div");
    if (cls) e.className = cls;
    if (into) into.append(e);
    return e;
  };
  const root = div("cs-rush rush-root rush-on", host);
  const probe = div("rush-probe", root);
  const hud = div("cs-hud-dom", root);
  const fx = div("rush-fx", root);
  if (doc.fonts && doc.fonts.load) for (const [f, t] of [['37px "Rush Jersey"', "A"], ['16px "Rush Silk"', "A"], ['16px "Cs Kana"', "コ"]]) doc.fonts.load(f, t).catch(() => {});

  const pen = doc.createElement("canvas").getContext("2d");
  function wide(text, p) {
    const fs = p * EM;
    if (!pen) return text.length * fs * 0.45 + 4 * p;
    pen.font = `${fs}px "Rush Jersey", monospace`;
    return pen.measureText(text).width + 4 * p;
  }
  function word(text, p, { hot = false, shine = true } = {}) {
    const el = div("rush-w" + (shine ? " rush-shine" : "")), sp = div("rush-sp", el), ex = div("rush-ex", sp), spans = [];
    const span = (into, cls) => {
      const t = doc.createElement("span");
      t.className = "rush-t" + (cls ? " " + cls : "");
      into.append(t);
      spans.push(t);
    };
    span(ex, "rush-gh");
    for (const s of ["rush-s1", "rush-s2", "rush-s3"]) span(div("rush-sl " + s, ex));
    for (const t of spans.slice(1)) t.setAttribute("aria-hidden", "true");
    const w = {
      el,
      text: null,
      p: 0,
      hot: null,
      set(tx = w.text, q = w.p, h = w.hot) {
        if (tx !== w.text) {
          for (const t of spans) t.textContent = tx;
          w.text = tx;
        }
        if (q !== w.p) {
          el.style.fontSize = q * EM + "px";
          el.style.setProperty("--p", q + "px");
          w.p = q;
        }
        if (h !== w.hot) {
          el.classList.toggle("rush-hot", !!h);
          w.hot = h;
        }
        return w;
      },
    };
    return w.set(text, p, !!hot);
  }
  const kana = (text, size, hot) => {
    const e = div("rush-kana cs-kana" + (hot ? " rush-hot" : ""));
    e.textContent = text;
    e.style.fontSize = size + "px";
    e.style.setProperty("--q", Math.max(1, Math.round(size / 16)) + "px");
    e.setAttribute("aria-hidden", "true");
    return e;
  };
  function burst(size, tone) {
    const s = Math.max(16, Math.round(size / 8) * 8), b = div("rush-burst" + (tone ? " rush-" + tone : ""));
    const i = Math.round((s * 0.22) / P) * P, j = Math.round((s * 0.05) / P) * P;
    const sprite = (cls, sq, d) => {
      const f = div("rush-sprite-" + cls, b), a = div("rush-ht", f), c = div("rush-ht", f);
      a.style.inset = sq + "px";
      c.style.inset = d + "px";
      c.style.clipPath = diamond(s - 2 * d);
      return f;
    };
    sprite("a", i, 0);
    sprite("b", Math.max(0, i - 2 * j), j);
    b.style.width = b.style.height = s + "px";
    b.style.margin = -s / 2 + "px 0 0 " + -s / 2 + "px";
    b.setAttribute("aria-hidden", "true");
    return b;
  }
  // a frame: a fill inside a ring a pixel wide, both in steps, and a checker glow a pixel outside. Corners named in
  // `near` sit in the frame's own corner and are drawn from it (harmonics), never less than their own.
  const frames = new Set();
  let vvv = 0;
  function frame(el, near) {
    el.classList.add("rush-frame");
    const f = { el, near, glow: div("rush-lay rush-glow"), fill: div("rush-lay rush-fill"), ring: div("rush-lay rush-ring"), key: "" };
    el.prepend(f.glow, f.fill, f.ring);
    frames.add(f);
    shape(f);
    return el;
  }
  function shape(f) {
    const r = (k) => {
      const g = f.near && f.near[k];
      if (!g || !vvv) return [OWN, OWN];
      return [Math.max(OWN, vvv - g[0]), Math.max(OWN, vvv - g[1])];
    };
    const rr = [r("tl"), r("tr"), r("br"), r("bl")], key = rr.join();
    if (key === f.key) return;
    f.key = key;
    const o = rr.map(([x, y]) => corner(x, y)), i = rr.map(([x, y]) => corner(x - P, y - P)), g = rr.map(([x, y]) => corner(x + P, y + P));
    f.fill.style.clipPath = fillPath(i, P);
    f.ring.style.clipPath = ringPath(o, i);
    f.glow.style.clipPath = ringPath(g, o, 0, P);
  }
  const tag = (text, into) => {
    const t = div("rush-tag rush-small cs-tag", into);
    t.textContent = text;
    return t;
  };
  function key(cls, text, fn, p = 3) {
    const b = doc.createElement("button");
    b.type = "button";
    b.className = "rush-key " + cls;
    b.setAttribute("aria-label", text);
    frame(b);
    div("rush-tri rush-blink-slow", b);
    b.append(word(text, p).el);
    b.addEventListener("click", fn);
    return b;
  }
  function block(text, { k, p, hot = false, tone, bg = true, kSize }) {
    const el = div("rush-block"), col = div("rush-lines", el);
    if (k) col.append(kana(k, kSize || (p >= 5 ? 32 : p >= 4 ? 24 : 16), hot));
    const w = word(text, p, { hot });
    col.append(w.el);
    if (bg) {
      const tall = 14 * p + (k ? 20 : 0), long = wide(text, p);
      el.prepend(burst(Math.min(W - 40, Math.max(128, tall * 1.55, long * 0.62)), tone || (hot ? "hot" : "")));
    }
    return { el, w };
  }
  const fitP = (text, maxW, sizes) => sizes.find((p) => wide(text, p) <= maxW) ?? sizes[sizes.length - 1];

  // ——— the frame's size ———
  let W = 378, H = 800;
  function measure() {
    W = host.clientWidth || 378;
    H = host.clientHeight || 800;
    const v = probe.offsetWidth;
    if (v !== vvv) {
      vvv = v;
      for (const f of frames) shape(f);
    }
  }
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
  if (ro) ro.observe(host);

  // ——— the HUD ———
  const SIDE = 16, TOP = 28;
  const left = frame(div("cs-panel cs-panel-l", hud), { tl: [SIDE, TOP] });
  tag("POS", left);
  const mapCv = doc.createElement("canvas");
  mapCv.className = "cs-map cs-px";
  mapCv.width = 22;
  mapCv.height = 34;
  left.append(mapCv);
  const mg = mapCv.getContext("2d");
  const posCol = div("cs-pos", left);
  const posRow = div("cs-pos-row", posCol);
  const posW = word("6", 4, { shine: false });
  posRow.append(posW.el);
  const posSide = div("cs-pos-side", posRow);
  const ordEl = div("rush-small cs-gold", posSide);
  const ofEl = div("rush-small rush-plain", posSide);
  const kmEl = div("rush-small rush-plain cs-km", posCol);

  const right = frame(div("cs-panel cs-panel-r", hud), { tr: [SIDE, TOP] });
  tag("KM/H", right);
  const spdW = word("0", 3, { shine: false });
  spdW.el.classList.add("cs-speed");
  right.append(spdW.el);
  const revEl = div("cs-rev", right);
  const REV = 14;
  const revs = [];
  for (let k = 0; k < REV; k++) {
    const b = div("cs-rev-b", revEl);
    b.style.height = 4 + Math.round((k / (REV - 1)) ** 2 * 3) * 4 + "px";
    b.dataset.tone = k / (REV - 1) < 0.6 ? "g" : k / (REV - 1) < 0.85 ? "y" : "r";
    revs.push(b);
  }
  const lineEl = div("cs-line", right);
  const clockEl = div("rush-small rush-plain cs-clock", lineEl);
  const gearEl = div("rush-pill rush-small cs-gear", lineEl);

  const lookKey = doc.createElement("button");
  lookKey.type = "button";
  lookKey.className = "rush-pill rush-small cs-lookkey";
  lookKey.addEventListener("click", () => onLook && onLook());
  hud.append(lookKey);

  // the course as a map, fit into the little canvas (two-point pixels)
  const map = (() => {
    const pts = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < course.N; i += 10) {
      const x = course.X[i], z = course.Z[i];
      pts.push([x, z]);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    const bw = 18, bh = 30;
    const s = Math.min(bw / Math.max(1, maxX - minX), bh / Math.max(1, maxZ - minZ));
    const ox = 2 + (bw - (maxX - minX) * s) / 2, oz = 2 + (bh - (maxZ - minZ) * s) / 2;
    // −x on the right (the course's left is +x): mirror so the map reads as you drive; the start at the bottom
    const at = (x, z) => [Math.round(ox + (maxX - x) * s), Math.round(oz + (maxZ - z) * s)];
    return { pts, at };
  })();
  let blink = 0;
  function drawMap(st) {
    mg.clearRect(0, 0, 22, 34);
    mg.fillStyle = "#f2e6c0";
    for (const [x, z] of map.pts) {
      const [px, py] = map.at(x, z);
      mg.fillRect(px, py, 1, 1);
    }
    for (const r of st.rivals) {
      const [rx, ry] = map.at(r.x, r.z);
      mg.fillStyle = r.paint;
      mg.fillRect(rx - 1, ry - 1, 2, 2);
    }
    const [px, py] = map.at(st.x, st.z);
    mg.fillStyle = blink % 0.5 < 0.3 ? "#ff1a4a" : "#ffd23a";
    mg.fillRect(px - 1, py - 1, 3, 3);
  }

  // ——— the calls: one at a time, popped on its starburst ———
  let cur = null;
  function leave(el) {
    if (!el) return;
    const inner = el.querySelector(".rush-pop, .rush-rise") || el;
    inner.classList.add("rush-leave");
    setTimeout(() => el.remove(), 190);
  }
  function call(text, { k = KANA[text], hot = false, tone, cy = 0.36, sizes = [6, 5, 4, 3] } = {}) {
    if (cur && cur.text === text) return;
    if (cur) leave(cur.at);
    cur = null;
    if (!text) return;
    const p = fitP(text, W - 40, sizes);
    const b = block(text, { k, p, hot, tone });
    const at = div("rush-at rush-across cs-call", fx), mv = div("rush-pop", at);
    mv.append(b.el);
    at.style.width = W + "px";
    at.style.top = Math.round(H * cy - (14 * p + (k ? 20 : 0)) / 2) + "px";
    cur = { text, at };
  }

  // ——— the title and the results: a sheet over the race ———
  let sheet = null, sheetKind = "";
  function dropSheet() {
    if (!sheet) return;
    const s = sheet;
    sheet = null;
    sheetKind = "";
    for (const f of [...frames]) if (s.contains(f.el)) frames.delete(f);
    leave(s);
  }
  function title() {
    if (sheetKind === "title") return;
    dropSheet();
    sheetKind = "title";
    sheet = div("cs-sheet cs-title", fx);
    const mv = div("rush-pop", sheet);
    const p = fitP("COSTANERA", W - 48, [5, 4, 3]);
    mv.append(block("COSTANERA", { k: KANA.COSTANERA, p, kSize: 32 }).el);
    const sub = div("rush-small rush-plain cs-sub", mv);
    sub.textContent = "8 KM OF COAST - 6 CARS";
    const go = key("rush-key-go cs-start", "START", () => onStart && onStart());
    mv.append(go);
    const hint = div("rush-small cs-gold cs-hint", mv);
    hint.textContent = "OR HOLD THE GAS";
    const gar = doc.createElement("button");
    gar.type = "button";
    gar.className = "rush-pill rush-small cs-garage-key";
    gar.textContent = "GARAGE";
    gar.addEventListener("click", () => onGarage && onGarage(1));
    mv.append(gar);
  }
  // the garage: the car's name on its starburst, ◀ ▶ through the cast, BACK to the title
  const NAMES = { coupe: ["YOURS", "ハッチクーペ"], sports: ["SOL", "ミッドシップ"], notch: ["LILA", "クーペ"], gt: ["AZUL", "ジーティー"], sedan: ["SEDAN", "セダン"], hatch: ["HATCH", "ハッチ"], van: ["VAN", "バン"], pickup: ["PICKUP", "ピックアップ"], truck: ["TRUCK", "トラック"], bus: ["BUS", "バス"] };
  let garageShown = null;
  function garage(kind) {
    if (garageShown === kind && sheetKind === "garage") return;
    dropSheet();
    sheetKind = "garage";
    garageShown = kind;
    sheet = div("cs-sheet cs-garage", fx);
    const mv = div("rush-pop", sheet);
    const [name, k] = NAMES[kind] || [kind.toUpperCase(), ""];
    mv.append(block(name, { k, p: fitP(name, W - 64, [5, 4, 3]), kSize: 24 }).el);
    const row = div("cs-garage-row", mv);
    row.append(key("cs-gk cs-gk-l", "PREVIOUS", () => onGarage && onGarage(-1), 3), key("cs-gk", "NEXT", () => onGarage && onGarage(1), 3));
    const back = doc.createElement("button");
    back.type = "button";
    back.className = "rush-pill rush-small cs-garage-key";
    back.textContent = "BACK";
    back.addEventListener("click", () => onGarage && onGarage(0));
    mv.append(back);
  }
  function results(rows) {
    if (sheetKind === "results") return;
    dropSheet();
    sheetKind = "results";
    sheet = div("cs-sheet cs-results", fx);
    const mv = div("rush-rise", sheet);
    const card = frame(div("rush-card cs-card", mv));
    tag("RESULTS", card);
    for (const r of rows) {
      const row = div("cs-row" + (r.me ? " cs-me" : ""), card);
      div("rush-small cs-rpos", row).textContent = r.pos;
      const nm = div("rush-small cs-rname", row);
      nm.textContent = r.name;
      if (!r.me) nm.style.color = r.paint;
      div("cs-lead", row);
      div("rush-small rush-plain cs-rtime", row).textContent = r.time;
    }
    card.append(key("rush-key-ok cs-again", "RACE AGAIN", () => onAgain && onAgain(), 2));
  }

  // ——— each frame ———
  let last = {};
  function update(st, dt) {
    blink += dt;
    measure();
    root.classList.toggle("cs-hud-on", st.phase !== "grid" && !st.board);
    if (st.phase === "grid" && st.garage) garage(st.garage);
    else if (st.phase === "grid") title();
    else if (st.phase === "finish" && st.board) results(st.board);
    else if (sheetKind) dropSheet();
    // the call
    if (st.call) call(st.call.text, st.call);
    else call(null);
    if (st.phase === "grid") return;
    const pos = String(st.pos);
    if (last.pos !== pos) {
      posW.set(pos);
      ordEl.textContent = st.ord;
      ofEl.textContent = "/" + st.total;
      last.pos = pos;
    }
    const km = (Math.max(0, st.left) / 1000).toFixed(1) + " KM";
    if (last.km !== km) kmEl.textContent = last.km = km;
    const kmh = String(Math.round(st.kmh));
    if (last.kmh !== kmh) {
      spdW.set(kmh.padStart(3, " "));
      last.kmh = kmh;
    }
    const lit = Math.round(st.rev * REV);
    if (last.lit !== lit) {
      revs.forEach((b, k) => b.classList.toggle("on", k < lit));
      last.lit = lit;
    }
    const red = st.rev > 0.92;
    if (last.red !== red) {
      root.classList.toggle("cs-redline", red);
      last.red = red;
    }
    const ck = st.clock;
    if (last.ck !== ck) clockEl.textContent = last.ck = ck;
    const gr = "G" + st.gear;
    if (last.gr !== gr) gearEl.textContent = last.gr = gr;
    drawMap(st);
  }
  function setLook(name) {
    lookKey.textContent = name.toUpperCase();
  }
  return {
    update,
    setLook,
    frame,
    stop() {
      if (ro) ro.disconnect();
      root.remove();
    },
  };
}
