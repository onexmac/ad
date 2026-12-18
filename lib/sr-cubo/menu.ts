// Look B's interface (Marcos, 18 Dec, showing a pixel game's screens: "This it the ui I want to make. Play should be
// on black bg like the title screen. Pay attention to the text, sooo good. Pop up menus should look like this ui, but
// whiter, like light version colors of hunny app"). Our own, in that spirit, all on the tower's pixel:
// - A title screen on black: the name in big letters built as the cubes are (./font.ts, logo), Sr. Cubo at twice the
//   pixel, blinking, and a menu of bold capitals with a pointer blinking at the chosen one.
// - Play on black: a key for the menu and the count of moves on top, the tower in its dark well, Mix and Reset below.
// - Pop-ups in Hunny's light colours (paper, honey, ink): a header with the name and a key to close, bold labels in
//   the accent, white cards with an ink line, honey keys lit along the top and shaded along the foot. Each opens out
//   of the key that called it in two moves of the same box (2xpop: out to its width, then up to its height, a touch
//   past and back), its content at full size from the start and uncovered; it closes the other way round, by its
//   key, a tap beside it, a pull down or a swipe right.
// Colours are tokens in tower.css (.sc-b); text takes a colour class.
import { harmonics } from "../harmonics";
import { logo, pixText } from "./font";
import { box, el, RADIUS, three, type Chrome } from "./pix";
import { buzz, feel } from "./prefs";
import { LOOK, SHADES, type Mood } from "./skins";
import { clack, wake } from "./sound";

type Box4 = [number, number, number, number];
type Rect = { x: number; y: number; w: number; h: number };
const all = (k: number): Box4 => [k, k, k, k];

/** A key in honey, its label in bold ink. */
function honeyKey(label: string | HTMLElement, aria: string, cls = "") {
  const wrap = el("span", `sc-keyw sc-hk ${cls}`.trim()), key = el("button", "sc-key sc-box");
  key.append(typeof label === "string" ? pixText(label, { cls: "sc-t-key", bold: true, shadow: false }) : label);
  key.setAttribute("aria-label", aria);
  wrap.append(key);
  return { wrap, key };
}

export function cubeDesk(frame: HTMLElement): Chrome {
  let u = 3, n = 0;
  const timers = new Set<number>();
  const later = (ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  const snap = (v: number) => Math.round(v / u) * u;
  // a fade in four steps of a frame of pixel art each
  const fade = (e: HTMLElement, from: number, to: number, done?: () => void) => {
    for (let k = 1; k <= 4; k++) later(33 * k, () => { e.style.opacity = String(from + ((to - from) * k) / 4); });
    if (done) later(33 * 4 + 1, done);
  };

  // ---- play, on black
  const page = el("div", "sc-page"), hud = el("header", "sc-hud");
  const menuKey = honeyKey(pixText("‖", { cls: "sc-t-key", shadow: false }), "Menu", "sc-menu");
  const moves = el("div", "sc-moves");
  hud.append(menuKey.wrap, moves);
  const stage = el("main", "sc-stage"), panel = el("div", "sc-panel sc-box"), tower = el("div", "sc-tower");
  panel.append(tower); stage.append(panel);
  const foot = el("footer", "sc-bar");
  const mix = honeyKey("Mix", "Mix", "sc-key-l"), reset = honeyKey("Reset", "Reset", "sc-key-r");
  foot.append(mix.wrap, reset.wrap);
  page.append(hud, stage, foot);
  frame.append(page);
  const count = (k: number) => {
    n = k;
    moves.replaceChildren(pixText("Moves", { cls: "sc-t-mute" }), pixText(three(k), { cls: "sc-t-white", bold: true }));
  };

  // ---- the title screen, over the play
  const title = el("div", "sc-titles");
  // the title screen in one colour, Sr. Cubo's own white: the name, the menu and its pointer (Marcos, 18 Dec: "Title
  // screen should be one color")
  const name = logo("SR.CUBO", [SHADES.cubo]);
  const hero = el("div", "sc-hero");
  const face = (m: Mood) => { hero.innerHTML = LOOK.cubo(m); };
  face("smile");
  const list = el("nav", "sc-list");
  const items: [string, (from: HTMLElement) => void][] = [["PLAY", () => play()], ["HOW TO PLAY", (f) => how(f)], ["OPTIONS", (f) => options(f)]];
  const rows = items.map(([label, act], i) => {
    const b = el("button", "sc-item"), ptr = pixText("▶", { cls: "sc-t-white", face: "big" });
    ptr.classList.add("sc-ptr");
    b.append(ptr, pixText(label, { cls: "sc-t-white", face: "big", bold: true }));
    b.setAttribute("aria-label", label);
    b.addEventListener("click", () => { wake(); buzz.select(); clack(1.3, true); choose(i); later(140, () => act(b)); });
    list.append(b);
    return b;
  });
  const choose = (i: number) => rows.forEach((b, k) => b.classList.toggle("sc-on", k === i));
  choose(0);
  title.append(name, hero, list);
  frame.append(title);
  const blinkPtr = () => { list.classList.toggle("sc-blink"); later(420, blinkPtr); };
  blinkPtr();
  const blinkHero = () => { face("blink"); later(150, () => face("smile")); later(1600 + Math.random() * 2400, blinkHero); };
  later(1800, blinkHero);

  function play() { fade(title, 1, 0, () => { title.hidden = true; }); }
  function toTitle() { title.hidden = false; title.style.opacity = "0"; choose(0); fade(title, 0, 1); }

  // ---- pop-ups
  const layer = el("div", "sc-layer");
  frame.append(layer);
  let shut: null | ((now?: boolean) => void) = null;

  // one box carried between two rects: across first, then down (or the other way round going home), on springs, its
  // picture changing every 33 ms on whole pixels; what it holds stays where it will be, uncovered as the box grows
  function fly(pop: HTMLElement, inner: HTMLElement, a: Rect, b: Rect, home: boolean, done?: () => void) {
    const S = { x: { x: a.x, v: 0 }, w: { x: a.w, v: 0 }, y: { x: a.y, v: 0 }, h: { x: a.h, v: 0 } };
    // across, on a firm spring; up to its height a touch past and back; going home, down to its key first, no bounce
    const SLIDE = [520, 40], POP = [380, 17], FOLD = [600, 50];
    const t0 = performance.now();
    let last = t0, drawn = 0, raf = 0;
    const write = () => {
      pop.style.left = `${snap(S.x.x)}px`; pop.style.top = `${snap(S.y.x)}px`;
      pop.style.width = `${Math.max(u * 3, snap(S.w.x))}px`; pop.style.height = `${Math.max(u * 3, snap(S.h.x))}px`;
      // what it holds rides the box's top, and stays put across: the header shows as soon as it's out
      const at = home ? a : b;
      inner.style.transform = `translate(${at.x - snap(S.x.x)}px, 0)`;
    };
    const step = (now: number) => {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const first = home ? ["y", "h"] : ["x", "w"], second = home ? ["x", "w"] : ["y", "h"];
      const go = (k: "x" | "w" | "y" | "h", [K, D]: number[], to: number, h: number) => {
        const s = S[k]; s.v += (K * (to - s.x) - D * s.v) * h; s.x += s.v * h;
      };
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240); dt -= h;
        for (const k of first) go(k as "x", home ? FOLD : SLIDE, b[k as "x"], h);
        if (now - t0 > 180) for (const k of second) go(k as "x", home ? SLIDE : POP, b[k as "x"], h);
      }
      if (now - drawn >= 33) { drawn = now; write(); }
      const still = now - t0 > 250 && (["x", "w", "y", "h"] as const).every((k) => Math.abs(S[k].x - b[k]) < 0.5 && Math.abs(S[k].v) < 4);
      if (still) { for (const k of ["x", "w", "y", "h"] as const) S[k].x = b[k]; write(); done?.(); return; }
      raf = requestAnimationFrame(step);
    };
    write();
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }

  function openPanel(label: string, fill: (body: HTMLElement, W: number) => void, from: HTMLElement | null) {
    shut?.(true);
    const back = el("div", "sc-back"), pop = el("div", "sc-pop sc-box"), inner = el("div", "sc-pop-in");
    const head = el("div", "sc-pop-head"), body = el("div", "sc-pop-body");
    const x = honeyKey(pixText("×", { cls: "sc-t-key", face: "big", shadow: false }), "Close", "sc-x");
    head.append(pixText(label, { cls: "sc-t-head", face: "big", bold: true }), x.wrap);
    const fw = frame.clientWidth, fh = frame.clientHeight;
    const W = Math.floor(Math.min(fw - 12 * u, 92 * u) / u) * u;
    // the text inside a card: the box less its outline and padding, the card's outline and padding
    fill(body, Math.round(W / u) - 2 * (1 + 4) - 2 * (1 + 3));
    inner.append(head, body); pop.append(inner); layer.append(back, pop);
    inner.style.width = `${W}px`;
    box(pop, all(2), u); box(x.wrap, all(1), u);
    // the cards inside: a corner of their own, as harmonics has it for one 4 pixels in from a corner of 2
    const ck = Math.max(1, Math.round(harmonics(2 * u, 4 * u, u) / u));
    for (const c of body.querySelectorAll<HTMLElement>(".sc-card")) box(c, all(ck), u);
    for (const k of body.querySelectorAll<HTMLElement>(".sc-keyw")) box(k, all(1), u);
    const H = Math.ceil(inner.offsetHeight / u) * u;
    const to: Rect = { x: snap((fw - W) / 2), y: snap((fh - H) / 2), w: W, h: H };
    const fr = frame.getBoundingClientRect(), r = from?.getBoundingClientRect();
    const start: Rect = r ? { x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height } : { x: fw / 2 - 5 * u, y: fh / 2 - 5 * u, w: 10 * u, h: 10 * u };
    back.style.opacity = "0";
    fade(back, 0, 1);
    let stopFly = fly(pop, inner, start, to, false);
    layer.classList.add("sc-up");
    buzz.select(); clack(1.6, true);
    const close = (now = false) => {
      if (shut !== close) return;
      shut = null;
      stopFly();
      if (now) { back.remove(); pop.remove(); if (!shut) layer.classList.remove("sc-up"); return; }
      clack(1.1, true);
      fade(back, 1, 0);
      stopFly = fly(pop, inner, to, start, true, () => { back.remove(); pop.remove(); if (!shut) layer.classList.remove("sc-up"); });
    };
    shut = close;
    x.key.addEventListener("click", () => { buzz.select(); close(); });
    back.addEventListener("click", () => close());
    // a pull down or a swipe right closes it too
    let g: null | { x: number; y: number; id: number } = null;
    pop.addEventListener("pointerdown", (e) => { g = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    pop.addEventListener("pointerup", (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      g = null;
      if ((dy > 48 && dy > Math.abs(dx)) || (dx > 48 && dx > Math.abs(dy))) close();
    });
    return close;
  }

  // the pieces a pop-up is made of
  const label = (t: string) => pixText(t, { cls: "sc-t-accent", bold: true });
  const card = (...kids: HTMLElement[]) => { const c = el("div", "sc-card sc-box"); c.append(...kids); return c; };
  const text = (t: string, maxW: number) => pixText(t, { cls: "sc-t-ink", maxW });
  const row = (...kids: HTMLElement[]) => { const r = el("div", "sc-row"); r.append(...kids); return r; };
  const wide = (t: string, act: () => void) => { const k = honeyKey(t, t, "sc-wide"); k.key.addEventListener("click", () => { buzz.select(); act(); }); return k.wrap; };
  // two keys, one lit: On and Off
  function toggle(get: () => boolean, set: (on: boolean) => void) {
    const keys = el("div", "sc-toggle");
    const on = honeyKey("On", "On", "sc-tog"), off = honeyKey("Off", "Off", "sc-tog");
    const show = () => { on.wrap.classList.toggle("sc-dim", !get()); off.wrap.classList.toggle("sc-dim", get()); };
    on.key.addEventListener("click", () => { set(true); show(); buzz.select(); clack(1.2, true); });
    off.key.addEventListener("click", () => { set(false); show(); buzz.select(); });
    show();
    keys.append(on.wrap, off.wrap);
    return keys;
  }

  function pause(from: HTMLElement) {
    openPanel("Paused", (body) => {
      body.append(row(label("Moves"), pixText(three(n), { cls: "sc-t-head", bold: true })));
      body.append(card(
        wide("Resume", () => shut?.()),
        wide("How to play", () => how(menuKey.key)),
        wide("Options", () => options(menuKey.key)),
        wide("Title screen", () => { shut?.(); later(200, toTitle); }),
      ));
    }, from);
  }
  function how(from: HTMLElement) {
    openPanel("How to play", (body, w) => {
      body.append(label("Turning"));
      body.append(card(text("Tap near an edge: that line moves a step toward it. Drag a line to slide it as far as you like.", w)));
      body.append(label("Sr. Cubo"));
      body.append(card(text("Two wide, never split. Sideways he moves two steps at once; up and down he goes round whole.", w)));
    }, from);
  }
  function options(from: HTMLElement) {
    openPanel("Options", (body, w) => {
      body.append(label("Sound"));
      body.append(card(row(text("Clacks", w - 30), toggle(() => feel.sound, (v) => { feel.sound = v; }))));
      body.append(label("Haptics"));
      body.append(card(row(text("Taps", w - 30), toggle(() => feel.haptics, (v) => { feel.haptics = v; }))));
      body.append(label("Tower"));
      body.append(card(text("A fresh mix, from where it stands.", w), wide("Mix", () => { shut?.(); later(220, () => mix.key.click()); })));
    }, from);
  }
  menuKey.key.addEventListener("click", () => { wake(); pause(menuKey.wrap); });

  return {
    stage, panel, tower, mix: mix.key, reset: reset.key, count,
    edge: { u: 1, px: 0 },
    uiW: 70,
    fit(nu, pad) {
      u = nu;
      // the keys at the foot sit in the frame's bottom corners: that corner's curve drawn in by their distance, in
      // stairs; the menu key under the frame's straight top keeps its own; the well holds the cubes' step and a rim
      const kb = Math.max(1, Math.round(harmonics(RADIUS, 4 * u, u) / u)), w = Math.round(1 + pad / u + 1);
      box(mix.wrap, [1, 1, 1, kb], u); box(reset.wrap, [1, 1, kb, 1], u);
      box(menuKey.wrap, all(1), u);
      box(panel, all(w), u);
    },
    stop() { for (const t of timers) clearTimeout(t); timers.clear(); shut?.(true); },
  };
}
