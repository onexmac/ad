// Look B's interface (Marcos, 18 Dec, showing a pixel game's screens: "This it the ui I want to make. Play should be
// on black bg like the title screen. Pay attention to the text, sooo good. Pop up menus should look like this ui, but
// whiter, like light version colors of hunny app"). Our own, in that spirit, all on the tower's pixel:
// - A title screen on black: the name in big letters built as the cubes are (./font.ts, logo), Sr. Cubo at twice the
//   pixel, blinking, and a menu of bold capitals with a pointer blinking at the chosen one.
// - Play on black (Marcos, 18 Dec: "menu buttons go on top, big bottom buttons are, cargo, flip and ship"): the menu key,
//   the time and the score on top; the warehouse in its dark well, and the truck behind it, its top seen over the
//   warehouse; Flip brings it to the front and sends the warehouse back; three big keys at the foot, lit like lamps
//   when on: Cargo, Flip and Ship, which goes on a slide.
// - Pop-ups in Hunny's light colours (paper, honey, ink): a header with the name and a key to close, bold labels in
//   the accent, white cards with an ink line, honey keys lit along the top and shaded along the foot. Each opens out
//   of the key that called it in two moves of the same box (2xpop: out to its width, then up to its height, a touch
//   past and back), its content at full size from the start and uncovered; it closes the other way round, by its
//   key, a tap beside it, a pull down or a swipe right.
// Colours are tokens in tower.css (.sc-b); text takes a colour class.
import { harmonics } from "../harmonics";
import { logo, pixText } from "./font";
import { box, el, RADIUS } from "./pix";
import { buzz, feel } from "./prefs";
import { flipCuboSvg, glowKey, LOOK, photoCubeSvg, SHADES, type Mood, type Square } from "./skins";
import * as music from "./music";
import { api, botGame, keep, kept, me, rival, tag, tally, them as themOf, type Game as NetGame, type Mode } from "./net";
import { codeSvg, encode, QH, QW, readFrom, shareCode } from "./qrc";
import { bwip, clack, wake } from "./sound";

type Box4 = [number, number, number, number];
/** What the interface asks of the game. */
export type Game = {
  start(): void; restart(): void; quit(): void;
  tour(): void;                                           // the tutorial, from the top
  allows(k: "cargo" | "flip"): boolean;                   // (the tutorial: a key that isn't the step's does nothing)
  cargo(on: boolean): void; flip(on: boolean): void;
  ship(): void; canShip(): boolean;
  why(): "" | "empty" | "order" | "stencil";               // what holds the truck from shipping, if anything
  jump(n: number): void; level(): number;                 // (eva01's bench) straight to truck n; the truck on now
  refused(): void;                                        // Ship or Flip tried with nothing in the truck
  // two players (net.ts): a Match, an Async round; a Match's keys; Async's Done
  match(g: NetGame): void; asyncRound(g: NetGame, round: number): void;
  merge(): void; send(): void; done(): void;
};
export type RoundOver = { round: number; mine: number; theirs: number | null; me: number; they: number; done: boolean; next: boolean };
export type Chrome = {
  stage: HTMLElement; panel: HTMLElement; tower: HTMLElement; truck: HTMLElement; orderBox: HTMLElement;
  edge: { u: number; px: number };                        // what the panel adds round the tower on each side
  uiW: number;                                            // how many pixels across the interface needs
  fit(u: number, pad: number): void;                      // corners, once the pixel is known
  stop(): void;
  score(n: number): void; time(s: number): void;
  level(n: number, kind: "free" | "slip" | "stencil"): void;   // the truck's number under the clock
  lamp(which: "cargo" | "flip", on: boolean): void;       // (the game turning one off: Cargo, when the truck flips)
  full(on: boolean): void;                                // the truck full: Ship shines
  float(lines: string[], x: number, y: number): void;     // points, popping up over a place in the frame and rising
  busy(): boolean;                                        // the title or a pop-up is up: the clock stops
  over(score: number, best: number): void;
  // the tutorial: its bar of words on top in place of the clock, Ship turned Skip, a key glowing to call the finger,
  // and how it ends (the screen folds into a line, GOOD LUCK, the title; `reset` runs while the screen is black)
  tour(on: boolean): void;
  cargoKey(how: "in" | "off"): void;                      // (the tutorial: Cargo popping in, then dimmed once used)
  coach(big: string, small: string, how?: "ok" | "nudge"): void;
  beckon(which: "cargo" | "ship" | null): void;
  shipKey(label: "SKIP" | "SHIP"): void;
  outro(reset: () => void, word?: string): void;
  tvOn(): void;
  // two players: the screen for a Match or an Async round (null: back to the round's), the bar of how full each side
  // is, Merge and Ship lit when they'd do something, a merge's burst, a jolt when cubos land, an Async round's end
  mode(m: Mode | null, top?: string, sub?: string): void;
  tug(mine: number, theirs: number): void;
  matchKeys(merge: boolean, send: boolean): void;
  burst(x: number, y: number, w: number, h: number, kinds: Square[]): void;
  quake(): void;
  roundOver(r: RoundOver, next: () => void): void;
};
/** The truck stands whole above the warehouse at this size, a gap of GAP pixels between them (Marcos, 18 Dec: "The
 * whole cargo should be visible from above"), drawn bigger when the stage has the room, the warehouse going lower for
 * it (Marcos, 19 Dec: "lower the warehouse a little bit that way the cargo (not sr. Cubo) be a bit bigger visually").
 * Flip keeps both where they are, at their size, and lights the one in hand (Marcos, 19 Dec: "on flip the boards keep
 * their size"). */
export const BACK = 0.6, TRUCK_BACK = 1, GAP = 4;
const pad5 = (n: number) => String(n).padStart(5, "0");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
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

/** A cubo for a key: Flip (Marcos, 19 Dec: "instead of the flip button a cubo"), the game's own cubo at the game's
 * pixel, no key round it; it turns upside down while the truck is in front (tower.css, .sc-cubok). */
function cuboKey(aria: string) {
  const wrap = el("span", "sc-keyw sc-cubok"), key = el("button", "sc-key"), art = el("span", "sc-cubok-art");
  art.innerHTML = flipCuboSvg();
  key.append(art);
  key.setAttribute("aria-label", aria);
  wrap.append(key);
  return { wrap, key };
}
// (the pop-in is sc-popin, not sc-pop, which is the panels' own class; it comes off once it's played)
const pop = (e: HTMLElement) => {
  e.classList.remove("sc-popin"); void e.offsetWidth; e.classList.add("sc-popin");
  e.addEventListener("animationend", () => e.classList.remove("sc-popin"), { once: true });
};

/** The app's version, and how to get its list of changes (CHANGELOG.md: the portal serves it, an artifact carries it). */
export type Release = { version: string; log: () => Promise<string> };
type Entry = { version: string; date: string; line: string; said: string };
// the entries of CHANGELOG.md, newest first: each version, its date, Claude's line and what Marcos said (docs/changelog.md)
export function parseLog(text: string): Entry[] {
  const out: Entry[] = [];
  for (const part of text.split(/^## /m).slice(1)) {
    const head = part.match(/^(\d+\.\d+\.\d+) · (\S+)/);
    if (!head) continue;
    const line = part.match(/\*\*Claude:\*\*\s*(.+)/)?.[1] ?? "";
    const said = part.match(/^(?:Asked by Marcos[^\n]*|- \*\*Bug fix\.\*\* Marcos[^\n]*)/m)?.[0] ?? "";
    // (in the letters the game has: straight quotes and apostrophes)
    const plain = (x: string) => x.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—|–/g, "-").replace(/…/g, "...").trim();
    out.push({ version: head[1], date: head[2], line: plain(line), said: plain(said.replace(/\*\*/g, "").replace(/^- /, "")) });
  }
  return out;
}

export function cubeDesk(frame: HTMLElement, game: Game, release?: Release, lab: { bench?: boolean } = {}): Chrome {
  let u = 3, points = 0;
  const timers = new Set<number>();
  const later = (ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  const snap = (v: number) => Math.round(v / u) * u;
  // a fade in four steps of a frame of pixel art each
  const fade = (e: HTMLElement, from: number, to: number, done?: () => void) => {
    for (let k = 1; k <= 4; k++) later(33 * k, () => { e.style.opacity = String(from + ((to - from) * k) / 4); });
    if (done) later(33 * 4 + 1, done);
  };

  // ---- play, on black: the menu key, the time, the score
  const page = el("div", "sc-page"), hud = el("header", "sc-hud");
  const menuKey = honeyKey(pixText("‖", { cls: "sc-t-key", shadow: false }), "Menu", "sc-menu");
  const timeBox = el("div", "sc-time sc-box"), scoreBox = el("div", "sc-score");
  // the truck's number under the clock: the level, and by it the order slip's colours (./truck.ts)
  const clockCol = el("div", "sc-clockcol"), levelBox = el("div", "sc-level"), levelText = el("span", "sc-level-t"), orderBox = el("span", "sc-order");
  levelBox.append(levelText, orderBox);
  clockCol.append(timeBox, levelBox);
  // the tutorial's words, over the bar's middle while it runs (the bar's own pieces hidden under it)
  const coachBox = el("div", "sc-coach");
  hud.append(menuKey.wrap, clockCol, scoreBox);
  // the warehouse in its well, the truck over it (Flip lights one and dims the other); the driver who stood by the
  // truck is gone (Marcos, 19 Dec: "remove the cubo next to the truck")
  const stage = el("main", "sc-stage"), panel = el("div", "sc-panel sc-wh sc-box"), tower = el("div", "sc-tower");
  const truck = el("div", "sc-panel sc-truck sc-box");
  panel.append(tower); stage.append(panel, truck, coachBox);
  // ---- the foot: Cargo, Flip and Ship, big, lit like lamps when on
  const foot = el("footer", "sc-bar");
  const cargo = honeyKey("CARGO", "Cargo", "sc-lamp sc-key-l"), flip = cuboKey("Flip");
  const ship = honeyKey("SHIP", "Ship (slide left)", "sc-lamp sc-ship sc-key-r");
  const slot = el("span", "sc-slot"), track = el("div", "sc-track sc-box");
  track.append(pixText("◀ SLIDE", { cls: "sc-t-mute", bold: true }));
  slot.append(ship.wrap);
  // a Match's keys (Marcos, 19 Dec: "two buttons below one says merge the other says ship"), and Async's Done
  const mergeKey = honeyKey("MERGE", "Merge", "sc-lamp sc-key-l sc-mkey"), sendKey = honeyKey("SHIP", "Ship your cubos", "sc-lamp sc-key-r sc-mkey");
  const doneKey = honeyKey("DONE", "Done with this round", "sc-key-r sc-akey");
  foot.append(track, cargo.wrap, flip.wrap, slot, mergeKey.wrap, sendKey.wrap, doneKey.wrap);
  mergeKey.key.addEventListener("click", () => { wake(); buzz.select(); game.merge(); });
  sendKey.key.addEventListener("click", () => { wake(); buzz.select(); game.send(); });
  doneKey.key.addEventListener("click", () => { wake(); buzz.select(); clack(1.3, true); game.done(); });
  // the bar at a Match's foot (Marcos, 19 Dec: "a horizontal line that from the left shows how filled is your board,
  // from the right a bar that grows to indicate how much your opponent is; at certain point they will meet … at that
  // point the bar it's a percentage of comparison, it starts to glow blip if you are about to lose")
  const tugBar = el("div", "sc-tug sc-box"), tugMine = el("div", "sc-tug-mine"), tugTheirs = el("div", "sc-tug-theirs"), tugPct = el("div", "sc-tug-pct");
  tugBar.append(tugMine, tugTheirs, tugPct);
  stage.append(tugBar);
  page.append(hud, stage, foot);
  frame.append(page);
  // a lamp lit, and Ship ready, glow as a cubo does: their light drawn for the key's size, in pixels
  const lit = new Map<string, ReturnType<typeof glowKey>>();
  const cuts = new Map<HTMLElement, Box4>();               // each lamp's corners, as fit cut them
  const light = (k: { wrap: HTMLElement; key: HTMLElement }, wpx = k.key.offsetWidth) => {
    const W = Math.round(wpx / u), H = Math.round(k.key.offsetHeight / u), cut = cuts.get(k.wrap) ?? all(1);
    const id = `${W}x${H}:${cut.join(",")}`;
    if (W < 3 || H < 3) return;
    if (!lit.has(id)) lit.set(id, glowKey(W, H, SHADES.gold, cut));
    const g = lit.get(id)!;
    k.wrap.style.setProperty("--glow-fill", g.fill); k.wrap.style.setProperty("--glow-rings", g.rings);
  };
  const on = { cargo: false, flip: false };
  const lamp = (which: "cargo" | "flip", v: boolean) => {
    on[which] = v;
    (which === "cargo" ? cargo : flip).wrap.classList.toggle("sc-on", v);
    if (which === "flip") swapBoards(v);
  };
  // Flip swaps the boards, each at its own size (Marcos, 19 Dec: "Dude truck from behind like before! Shrink fade out
  // into the back of the warehouse and the warehouse up and fade in grow from below the warehouse"): the truck shrinks
  // and fades toward the warehouse, behind it; the warehouse slides to its new place; the truck grows in on its other
  // side, out of it. Back the same way round (both ways)
  let swapT: number[] = [], swapA: Animation[] = [];
  function swapBoards(v: boolean) {
    if (stage.classList.contains("sc-flipped") === v) return;
    swapT.forEach(clearTimeout); swapA.forEach((a) => a.cancel()); swapT = []; swapA = [];
    const toward = (v ? 1 : -1) * Math.round(truck.offsetHeight * 0.3);   // from where the truck is, to the warehouse
    truck.style.zIndex = "0";
    swapA.push(truck.animate([{ opacity: 1, scale: "1", translate: "0 0" }, { opacity: 0, scale: "0.6", translate: `0 ${toward}px` }],
      { duration: 200, easing: "steps(5, end)", fill: "forwards" }));
    swapT.push(window.setTimeout(() => {
      truck.style.transition = "none";
      stage.classList.toggle("sc-flipped", v);
      void truck.offsetWidth;
      truck.style.transition = "";
    }, 200));
    swapT.push(window.setTimeout(() => {
      swapA.forEach((a) => a.cancel());
      swapA = [truck.animate([
        { opacity: 0, scale: "0.6", translate: `0 ${-toward}px` },
        { opacity: 1, scale: "1.03", translate: "0 0", offset: 0.75 },
        { opacity: 1, scale: "1", translate: "0 0" },
      ], { duration: 300, easing: "steps(8, end)" })];
      swapT.push(window.setTimeout(() => { truck.style.zIndex = ""; }, 300));
    }, 200 + 300));
  }
  const refuse = () => { buzz.error(); clack(0.6, true); coachBox.classList.remove("sc-nudge"); void coachBox.offsetWidth; coachBox.classList.add("sc-nudge"); };
  cargo.key.addEventListener("click", () => { wake(); if (!game.allows("cargo")) { refuse(); return; } buzz.select(); clack(on.cargo ? 0.9 : 1.3, true); lamp("cargo", !on.cargo); game.cargo(on.cargo); });
  flip.key.addEventListener("click", () => {
    wake();
    if (!game.allows("flip")) { refuse(); return; }
    // (it flips with the truck empty too: Marcos, 19 Dec: "Flip ought to happen even if cargo is empty")
    buzz.select(); clack(on.flip ? 0.9 : 1.3, true); lamp("flip", !on.flip); game.flip(on.flip);
  });
  // Ship with nothing in the truck: the truck's frame blinks and says why (Marcos, 18 Dec: "when cargo is empty and
  // user tries to flip it should indicate on the cargo frame and [say a] message"; Flip itself goes on regardless since
  // 19 Dec); Ship held back by an order slip or a stencil says that instead
  let sayT = 0;
  const SAY = {
    empty: ["NOTHING TO SEE YET", "LOAD A CUBO FIRST"],
    order: ["THE ORDER ISN'T IN", "A CUBO OF EACH COLOUR UP THERE"],
    stencil: ["THE SHAPES AREN'T FILLED", "EACH ITS COLOUR, EACH ITS SIZE"],
  };
  function empty(why: "empty" | "order" | "stencil" = "empty") {
    buzz.error(); clack(0.6, true); game.refused();
    truck.classList.remove("sc-want"); void truck.offsetWidth; truck.classList.add("sc-want");
    frame.querySelector(".sc-say")?.remove(); clearTimeout(sayT);
    const say = el("div", "sc-say sc-box");
    say.append(pixText(SAY[why][0], { cls: "sc-t-honey", face: "big" }), pixText(SAY[why][1], { cls: "sc-t-white" }));
    box(say, all(1), u);
    frame.append(say);
    // (just over the truck, so the truck stays in sight; kept inside the frame)
    const fr = frame.getBoundingClientRect(), tr = truck.getBoundingClientRect(), hh = say.offsetHeight / 2;
    say.style.left = `${snap(tr.left - fr.left + tr.width / 2)}px`;
    say.style.top = `${snap(Math.max(hh + 2 * u, tr.top - fr.top - hh - 3 * u))}px`;
    sayT = later(1500, () => { say.classList.add("sc-out"); later(200, () => say.remove()); });
  }
  const score = (n: number) => {
    points = n;
    scoreBox.replaceChildren(pixText("SCORE", { cls: "sc-t-mute" }), pixText(pad5(n), { cls: "sc-t-white", bold: true }));
  };
  const time = (secs: number) => {
    // the last ten seconds: the clock in a red box, its figures white (Marcos, 19 Dec: "clock goes into a red box with
    // white text")
    timeBox.replaceChildren(pixText(clock(Math.max(0, Math.ceil(secs))), { cls: secs <= 10 ? "sc-t-onred" : "sc-t-white", bold: true }));
    timeBox.classList.toggle("sc-low", secs <= 10 && secs > 0);
  };

  // ---- Ship goes on a slide, as Red Queen's reset does (Marcos, 18 Dec: "Ship does the same trick as reset a puzzle on
  // red queen, tapping it hints that's a slider, sliding it confirms"): a tap pushes the key out a little and back, the
  // track showing under it; pulled left the key stretches along the track, ticking at each quarter, ready from half
  // way, where letting go ships; short of that it folds back. One element: the key itself grows.
  {
    const TAP = 4, NUDGE = 10, ARMED = 1600, TAPPED = 1100;
    let g: null | { id: number; x: number; s: number; tick: number } = null, K = 0, keyW = 0, foldT = 0;
    // it slides as far as Flip, Cargo kept clear (Marcos, 18 Dec: "Ship slider only goes as far as the flip button")
    const reach = () => Math.max(0, slot.getBoundingClientRect().right - flip.wrap.getBoundingClientRect().left - K);
    // SKIP slides too (Marcos, 19 Dec: "Skip on tap hints at a slide, skip has to slide left to skip"), and as Red
    // Queen's reset does it, a touch turns its words into the key ("we need to swap a button from it on tap like the
    // tap to reset from red queen"): the same element popping into its key, the track under it; the key slides as
    // Ship's does, and folded back it turns back into words
    const plain = () => ship.wrap.classList.contains("sc-plain");
    const isSkip = () => ship.key.getAttribute("aria-label") === "Skip";
    let skipW = 0;
    const words = (on: boolean) => {
      ship.wrap.classList.toggle("sc-plain", on);
      ship.key.replaceChildren(pixText("SKIP", on ? { cls: "sc-t-white", bold: true } : { cls: "sc-t-key", bold: true, shadow: false }));
      ship.wrap.style.width = "";
      if (!on) { pop(ship.wrap); light(ship); }
    };
    const unskip = () => { if (isSkip() && !plain() && !g) words(true); };
    const knob = (s: number, how: "drag" | "back" | "slam") => {
      const m = reach(), w = snap(K + Math.min(s, m));
      const ease = how === "drag" ? "none" : `${how === "slam" ? 0.18 : 0.3}s steps(${how === "slam" ? 3 : 6}, end)`;
      ship.wrap.style.transition = ease === "none" ? "none" : `width ${ease}`;
      ship.wrap.style.width = `${w}px`;
      if (s >= m * 0.5) light(ship, w);
      foot.classList.toggle("sc-ready", s >= m * 0.5);
    };
    const disarm = () => { clearTimeout(foldT); knob(0, "back"); foot.classList.remove("sc-ready"); later(320, () => { if (!g) { foot.classList.remove("sc-armed"); unskip(); } }); };
    ship.key.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || g) return;
      wake();
      if (plain()) { words(false); skipW = ship.wrap.offsetWidth; }
      if (!isSkip() && !game.canShip()) { const w = game.why(); if (w === "order" || w === "stencil") empty(w); else { buzz.error(); clack(0.6, true); game.refused(); } return; }
      e.preventDefault();
      clearTimeout(foldT);
      K = isSkip() ? skipW : (keyW ||= ship.wrap.offsetWidth);
      ship.key.setPointerCapture(e.pointerId);
      g = { id: e.pointerId, x: e.clientX, s: 0, tick: 0 };
      foot.classList.add("sc-armed");
      knob(0, "drag"); buzz.select();
    });
    ship.key.addEventListener("pointermove", (e) => {
      if (!g || e.pointerId !== g.id) return;
      g.s = Math.max(0, g.x - e.clientX);
      knob(g.s, "drag");
      const t = Math.floor(Math.min(1, g.s / Math.max(1, reach())) * 4);
      if (t !== g.tick && t > 0) { buzz.select(); clack(1 + t * 0.15, true); g.tick = t; }
    });
    const up = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return;
      const s = g.s;
      g = null;
      if (s < TAP) {
        // a tap: the hint, out and back, and the track stays a moment
        knob(NUDGE * u, "slam"); later(180, () => { if (!g) knob(0, "back"); });
        foldT = later(TAPPED, disarm);
      } else if (s >= reach() * 0.5) {
        knob(reach(), "slam"); buzz.select(); clack(1.6, true);
        later(300, () => { game.ship(); disarm(); });
      } else { knob(0, "back"); foot.classList.remove("sc-ready"); foldT = later(ARMED, disarm); }
    };
    ship.key.addEventListener("pointerup", up);
    ship.key.addEventListener("pointercancel", up);
    ship.key.addEventListener("click", (e) => {
      // (SKIP and Ship are both slid; a keyboard press does it at once)
      if (e.detail === 0 && (isSkip() || game.canShip())) game.ship();
    });   // (a keyboard press ships at once)
  }

  // ---- the title screen, over the play
  const title = el("div", "sc-titles");
  // the title screen in one colour, Sr. Cubo's own white: the name, the menu and its pointer (Marcos, 18 Dec: "Title
  // screen should be one color")
  const name = logo("SR.CUBO", [SHADES.cubo]);
  const hero = el("div", "sc-hero");
  const face = (m: Mood) => { hero.innerHTML = LOOK.cubo(m); };
  face("smile");
  const list = el("nav", "sc-list");
  // (Marcos, 19 Dec: "The items in main screen will be: options, match, async, solo (in that order)"; Match and Async
  // are keys only, for now; Solo is the game)
  const items: [string, (from: HTMLElement) => void][] = [["OPTIONS", (f) => options(f)], ["MATCH", (f) => pairing("match", f)], ["ASYNC", (f) => pairing("async", f)], ["SOLO", () => play()]];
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
  choose(3);
  title.append(name, hero, list);
  // the version, quiet at the foot of the title; a tap opens the list of changes
  if (release) {
    const ver = el("button", "sc-ver");
    ver.append(pixText(release.version, { cls: "sc-t-mute" }));
    ver.setAttribute("aria-label", `Version ${release.version}, what changed`);
    ver.addEventListener("click", () => { wake(); buzz.select(); changes(ver); });
    title.append(ver);
  }
  frame.append(title);
  const blinkPtr = () => { list.classList.toggle("sc-blink"); later(420, blinkPtr); };
  blinkPtr();
  const blinkHero = () => { face("blink"); later(150, () => face("smile")); later(1600 + Math.random() * 2400, blinkHero); };
  later(1800, blinkHero);

  function play() { channel([title], [page], () => { game.start(); title.hidden = true; }); }
  // (at once, when the set coming on is what brings it)
  // the set, pixel by pixel (Marcos, 19 Dec: "it has to grow the pixels of the screen as it grows … Pixel style"):
  // nothing is squashed. Coming on, a white line a pixel tall runs out from the middle a pixel at a time, then the
  // screen opens from it in rows of whole pixels, a bright pixel edge on each side of the opening and the picture
  // settling from bright; going off, the same steps backwards
  function tv(els: HTMLElement[], on: boolean, done?: () => void) {
    const W = frame.clientWidth, H = frame.clientHeight, cy = Math.round(H / 2 / u) * u;
    const LINE = 6, OPEN = 8, T = 48;
    const line = el("div", "sc-tvline"), top = el("div", "sc-tvedge"), bot = el("div", "sc-tvedge");
    const halfW = (k: number) => Math.max(u, Math.ceil(((W / 2 - 4 * u) * k) / u) * u);
    const half = (k: number) => Math.ceil(((cy + u) * (1 - (1 - k) * (1 - k))) / u) * u;
    const drawLine = (k: number) => { const w = halfW(k); line.style.left = `${W / 2 - w}px`; line.style.width = `${2 * w}px`; line.style.top = `${cy - u / 2}px`; };
    const drawOpen = (k: number) => {
      const h = half(k), clip = `inset(${Math.max(0, cy - h)}px 0 ${Math.max(0, H - cy - h)}px 0)`;
      for (const e of els) { e.style.clipPath = clip; e.style.filter = `brightness(${(1 + 1.4 * (1 - k)).toFixed(2)})`; }
      top.style.top = `${cy - h - u}px`; bot.style.top = `${cy + h}px`;
    };
    const clear = () => { for (const e of els) { e.style.clipPath = ""; e.style.filter = ""; } top.remove(); bot.remove(); };
    const lineSteps = (from: number, to: number, then: () => void) => {
      frame.append(line); clack(0.5, true);
      for (let i = 0; i <= LINE; i++) later(i * T, () => drawLine(from + ((to - from) * i) / LINE));
      later((LINE + 1) * T, then);
    };
    const openSteps = (from: number, to: number, then: () => void) => {
      frame.append(top, bot);
      for (let i = 0; i <= OPEN; i++) later(i * T, () => drawOpen(from + ((to - from) * i) / OPEN));
      later((OPEN + 1) * T, then);
    };
    if (on) {
      for (const e of els) e.style.visibility = "hidden";
      lineSteps(0, 1, () => {
        line.remove();
        for (const e of els) e.style.visibility = "";
        openSteps(0, 1, () => { clear(); done?.(); });
      });
    } else {
      openSteps(1, 0, () => {
        clear();
        for (const e of els) e.style.visibility = "hidden";
        lineSteps(1, 0, () => { line.remove(); done?.(); });
      });
    }
  }
  // an old set changing channel, cartoon style (Marcos, 19 Dec: "Can we try a pixelated old tv channel switch when
  // user press solo or when a mode starts"; "more cartoony … only distort the leaving elements into the upcoming
  // ones"; "it needs to heavy pixel noise and zigzag lines as a cartoon channel switch tv"; "noise pixel breakup only
  // between changing elements not in the black"; then "it should happen from below, it just switches"): nothing rolls.
  // The pieces on screen (pictures, words, keys) break up in heavy snow from the bottom up, blocks of three game pixels
  // with white zigzags rising through it, what's leaving wobbling sideways as it goes; covered, the screen switches;
  // then the snow clears off the new pieces from the bottom up, their wobble dying away. The black between pieces stays
  // black. A chip "bwip" over the snow's crackle. What leaves and what comes can be the same element (a new round's board)
  function channel(leaving: HTMLElement[], coming: HTMLElement[], swap: () => void) {
    const W = frame.clientWidth, H = frame.clientHeight, T = 45;
    const SKEW_OUT = [4, -6, 8, -9, 7], SKEW_IN = [-7, 5, -3, 2, -1, 0];
    const skew = (els: HTMLElement[], d: number) => { for (const e of els) e.style.transform = d ? `skewX(${d}deg)` : ""; };
    const px = 3 * u, cw = Math.ceil(W / px), ch = Math.ceil(H / px);
    const cv = el("canvas", "sc-static") as HTMLCanvasElement;
    cv.width = cw; cv.height = ch; cv.style.width = `${cw * px}px`; cv.style.height = `${ch * px}px`;
    const cx = cv.getContext("2d");
    const css = getComputedStyle(frame);
    const rgb = [0, 1, 2, 3].map((i) => { const h = css.getPropertyValue(`--snow-${i}`).trim(); return [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)); });
    const img = cx?.createImageData(cw, ch);
    const lines = [0.12, 0.38, 0.61, 0.86].map((y) => ({ y: y * ch, amp: 1 + Math.floor(Math.random() * 2), per: 3 + Math.floor(Math.random() * 3) }));
    // where the snow may fall: the boxes of the drawn pieces of what's on screen now, measured each step so they follow
    // the wobble; anything as big as the screen is a backdrop, left out
    const fr = frame.getBoundingClientRect(), mask = new Uint8Array(cw * ch);
    const measure = (els: HTMLElement[]) => {
      mask.fill(0);
      for (const root of els) for (const e of root.querySelectorAll<Element>("svg, canvas, img, .sc-tx, .sc-key")) {
        if (e.parentElement?.closest("svg, .sc-tx")) continue;
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height || r.width * r.height > W * H * 0.5) continue;
        const x0 = Math.max(0, Math.floor((r.left - fr.left) / px)), x1 = Math.min(cw, Math.ceil((r.right - fr.left) / px));
        const y0 = Math.max(0, Math.floor((r.top - fr.top) / px)), y1 = Math.min(ch, Math.ceil((r.bottom - fr.top) / px));
        for (let y = y0; y < y1; y++) mask.fill(1, y * cw + x0, y * cw + x1);
      }
    };
    // a step: the snow on the pieces of what's showing, from row `from` down to `to` (the rest of the picture left clear)
    const snow = (els: HTMLElement[], from: number, to: number, step: number) => {
      if (!cx || !img) return;
      measure(els);
      const d = img.data;
      const on = (x: number, y: number) => x >= 0 && y >= from && x < cw && y < to && y < ch && mask[y * cw + x];
      const set = (x: number, y: number, k: number) => {
        if (!on(x, y)) return;
        const i = (y * cw + x) * 4, c = rgb[k];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      };
      for (let i = 3; i < d.length; i += 4) d[i] = 0;
      for (let y = Math.max(0, from); y < Math.min(ch, to); y++) for (let x = 0; x < cw; x++) {
        if (Math.random() < 0.08) continue;
        const r = Math.random();
        set(x, y, r < 0.42 ? 0 : r < 0.66 ? 1 : r < 0.86 ? 2 : 3);
      }
      // the zigzags: white, two blocks thick, a grey edge under them, rising a step at a time
      for (const l of lines) {
        const y0 = Math.floor((((l.y - step * ch * 0.09) % ch) + ch) % ch);
        for (let x = 0; x < cw; x++) {
          const ph = (x + step) % (2 * l.per), tri = ph < l.per ? ph : 2 * l.per - ph;
          const y = y0 + Math.round((tri / l.per) * 2 * l.amp) - l.amp;
          set(x, y, 3); set(x, y + 1, 3); set(x, y + 2, 2);
        }
      }
      cx.putImageData(img, 0, 0);
    };
    const coming0 = coming.filter((e) => !leaving.includes(e));
    for (const e of coming0) e.style.visibility = "hidden";
    frame.append(cv); bwip();
    // going: the snow climbs from the foot to the top over what's leaving, which wobbles
    const N = SKEW_OUT.length;
    SKEW_OUT.forEach((k, i) => later(i * T, () => { skew(leaving, k); snow(leaving, Math.round(ch * (1 - (i + 1) / N)), ch, i); }));
    later(N * T, () => {
      skew(leaving, 0);
      swap();
      for (const e of coming0) e.style.visibility = "";
      // coming: the snow clears from the foot up off the new pieces, their wobble dying away
      const M = SKEW_IN.length;
      SKEW_IN.forEach((k, i) => later(i * T, () => { skew(coming, k); snow(coming, 0, Math.round(ch * (1 - (i + 1) / M)), N + i); }));
      later(M * T, () => { skew(coming, 0); cv.remove(); });
    });
  }
  const tvOn = (els: HTMLElement[], wait = 0) => { for (const e of els) e.style.visibility = "hidden"; later(wait, () => tv(els, true)); };
  const TV_OFF = 48 * (8 + 1 + 6 + 1);   // the screen closing to its line, and the line running in: tv()'s steps
  function toTitle(now = false) { game.quit(); title.hidden = false; title.style.opacity = now ? "1" : "0"; choose(3); if (!now) fade(title, 0, 1); }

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

  function openPanel(label: string, fill: (body: HTMLElement, W: number) => void, from: HTMLElement | null, onClose?: () => void) {
    shut?.(true);
    const back = el("div", "sc-back"), pop = el("div", "sc-pop sc-box"), inner = el("div", "sc-pop-in");
    const head = el("div", "sc-pop-head"), body = el("div", "sc-pop-body");
    const x = honeyKey(pixText("×", { cls: "sc-t-key", face: "big", shadow: false }), "Close", "sc-x");
    head.append(pixText(label, { cls: "sc-t-head", face: "big", bold: true }), x.wrap);
    const fw = frame.clientWidth, fh = frame.clientHeight;
    // (almost the screen's width, a little of the black either side; Marcos, 18 Dec: "menus are too small. More
    // padding for its elements and almost screen wide"; then the room went to the keys, blown up, tower.css)
    const W = Math.floor((fw - 10 * u) / u) * u;
    // the text inside a card: the box less its outline and padding, the card's outline and padding
    fill(body, Math.round(W / u) - 2 * (1 + 5) - 2 * (1 + 5));
    inner.append(head, body); pop.append(inner); layer.append(back, pop);
    inner.style.width = `${W}px`;
    box(pop, all(2), u); box(x.wrap, all(1), u);
    // the cards inside: a corner of their own, as harmonics has it for one 6 pixels in from a corner of 2
    const ck = Math.max(1, Math.round(harmonics(2 * u, 6 * u, u) / u));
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
      onClose?.();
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
  const wide = (t: string, act: () => void) => { const k = honeyKey(pixText(t, { cls: "sc-t-key", face: "big", bold: true, shadow: false }), t, "sc-wide"); k.key.addEventListener("click", () => { buzz.select(); act(); }); return k.wrap; };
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
      body.append(row(label("Score"), pixText(pad5(points), { cls: "sc-t-head", bold: true })));
      body.append(card(
        wide("Resume", () => shut?.()),
        ...(versus ? [] : [wide("Restart", () => { shut?.(); later(200, () => game.restart()); })]),
        wide("Options", () => options(menuKey.key)),
        wide("Title screen", () => { shut?.(); later(200, toTitle); }),
      ));
    }, from);
  }
  // the list of changes, newest first: each version, and Claude's line on it; a tap on the line unfolds what Marcos
  // said above it, in grey, and folds it again (docs/changelog.md, "The screen")
  function changes(from: HTMLElement) {
    release!.log().then((t) => {
      const all = parseLog(t), saids: HTMLElement[] = [];
      let list: HTMLElement | null = null;
      openPanel("What's new", (body, w) => {
        list = body;
        body.classList.add("sc-pop-scroll");
        body.style.maxHeight = `${Math.floor((frame.clientHeight - 60 * u) / u) * u}px`;
        all.forEach((e, i) => {
          body.append(row(label(e.version), pixText(i === 0 ? e.date : "", { cls: "sc-t-ink" })));
          const said = e.said ? pixText(e.said, { cls: "sc-t-grey", maxW: w }) : null;
          const c = card(...(said ? [said] : []), text(e.line, w));
          if (said) {
            saids.push(said); c.classList.add("sc-fold");
            c.addEventListener("click", () => { said.style.display = said.style.display === "none" ? "" : "none"; buzz.select(); });
          }
          body.append(c);
        });
      }, from);
      // the box is sized with every entry open, so one unfolding never outgrows it; then they fold
      const b = list as HTMLElement | null;
      if (b) b.style.height = `${b.offsetHeight}px`;
      for (const x of saids) x.style.display = "none";
    }).catch(() => {});
  }
  // eva01's bench: any song, in any of its three moods, to hear them all (never in the app)
  function jukebox(body: HTMLElement, w: number) {
    let n = Math.max(1, music.playingNow().n), m: music.Tension = music.playingNow().mood;
    const name = el("span", "sc-jb-name");
    const show = () => name.replaceChildren(text(`Song ${String(n).padStart(3, "0")}`, w - 60));
    const go = () => { show(); music.start(n, m); };
    const step = (d: number) => { const k = honeyKey(d < 0 ? "◀" : "▶", d < 0 ? "Song before" : "Next song", "sc-tog"); k.key.addEventListener("click", () => { n = Math.max(0, n + d); buzz.select(); go(); }); return k.wrap; };
    const keys = el("div", "sc-toggle");
    keys.append(step(-1), step(1));
    const moods = (["calm", "anxious", "frenzy"] as const).map((x) => {
      const k = honeyKey(x[0].toUpperCase() + x.slice(1), x, "sc-tog");
      k.key.addEventListener("click", () => { m = x; buzz.select(); lit(); go(); });
      return k;
    });
    const lit = () => moods.forEach((k, i) => k.wrap.classList.toggle("sc-dim", ["calm", "anxious", "frenzy"][i] !== m));
    const row3 = el("div", "sc-toggle"); row3.append(...moods.map((k) => k.wrap)); lit();
    // and straight to a truck, to try the order slips (6 on) and the stencils (21 on)
    let tn = game.level();
    const tname = el("span", "sc-jb-name");
    const tshow = () => tname.replaceChildren(text(`Truck ${tn}`, w - 60));
    const tstep = (d: number) => { const k = honeyKey(d < 0 ? (d < -1 ? "◀◀" : "◀") : d > 1 ? "▶▶" : "▶", `${d > 0 ? "+" : ""}${d} trucks`, "sc-tog"); k.key.addEventListener("click", () => { tn = Math.max(1, tn + d); buzz.select(); tshow(); }); return k.wrap; };
    const tkeys = el("div", "sc-toggle"); tkeys.append(tstep(-5), tstep(-1), tstep(1), tstep(5));
    const goT = honeyKey("Go", "Go to this truck", "sc-tog");
    goT.key.addEventListener("click", () => { buzz.select(); game.jump(tn); });
    const trow = el("div", "sc-toggle"); trow.append(goT.wrap);
    body.append(label("Jukebox"), card(row(name, keys), row3), label("Trucks"), card(row(tname, tkeys), trow));
    show(); tshow();
  }
  function options(from: HTMLElement) {
    openPanel("Options", (body, w) => {
      // how to play lives here (Marcos, 19 Dec): the tutorial, from the top
      body.append(card(wide("How to play", () => { shut?.(); later(220, () => game.tour()); })));
      body.append(label("Sound"));
      body.append(card(
        row(text("Clacks", w - 30), toggle(() => feel.sound, (v) => { feel.sound = v; })),
        row(text("Music", w - 30), toggle(() => feel.music, (v) => { feel.music = v; music.setOn(); })),
      ));
      if (lab.bench) jukebox(body, w);
      body.append(label("Haptics"));
      body.append(card(row(text("Taps", w - 30), toggle(() => feel.haptics, (v) => { feel.haptics = v; }))));
    }, from);
  }
  // time's up: the score and the best, again or back to the title (closing it is the title too)
  function over(n: number, best: number) {
    let chose = false;
    const close = openPanel("Time's up", (body) => {
      body.append(row(label("Score"), pixText(pad5(n), { cls: "sc-t-head", bold: true })));
      body.append(row(label("Best"), pixText(pad5(best), { cls: "sc-t-head", bold: true })));
      body.append(card(
        wide("Play again", () => { chose = true; shut?.(); later(200, () => game.restart()); }),
        wide("Title screen", () => { chose = true; shut?.(); later(200, toTitle); }),
      ));
    }, null, () => { if (!chose) later(200, toTitle); });
    return close;
  }
  menuKey.key.addEventListener("click", () => { wake(); pause(menuKey.wrap); });

  // ---- two players (Marcos, 19 Dec): Match and Async start the same way, a pop-up with my cube code on top (a hold on
  // it saves it as a picture and opens the phone's sharing) and Flip, a cubo, at its foot: a tap turns the cubo upside
  // down and turns the code over into the camera, looking for theirs; beside the cubo then, the photos cube, to bring
  // a picture of their code instead. Whoever reads the other's starts the game; the other, their code still up, is
  // asked into it. Async keeps its games on the phone, listed over the code, a round to play or theirs to wait for.
  let versus: Mode | null = null;
  function tug(mineF: number, theirsF: number) {
    const W = Math.max(0, tugBar.clientWidth - 2 * u), meet = mineF + theirsF > 1;
    const share = meet ? mineF / (mineF + theirsF) : 0;
    const a = meet ? share : Math.min(1, mineF), b = meet ? 1 - share : Math.min(1, theirsF);
    tugMine.style.width = `${snap(a * W)}px`; tugTheirs.style.width = `${snap(b * W)}px`;
    tugPct.replaceChildren(...(meet ? [pixText(`${Math.round(share * 100)}%`, { cls: "sc-t-white", bold: true })] : []));
    tugBar.classList.toggle("sc-meet", meet);
    tugBar.classList.toggle("sc-danger", mineF >= 0.7 || (meet && share >= 0.6));
  }
  function pairing(mode: Mode, from: HTMLElement) {
    const code = encode(me(), mode);
    let cam = false, stream: MediaStream | null = null, scanT = 0, pollT = 0, found = false, holdT = 0;
    const say = el("div", "sc-qsay");
    const tell = (t: string) => say.replaceChildren(pixText(t, { cls: "sc-t-ink", align: "center" }));
    const qbox = el("div", "sc-qrc"), art = el("div", "sc-qart"), camBox = el("div", "sc-qcam");
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.setAttribute("playsinline", "");
    art.innerHTML = codeSvg(code);
    camBox.append(video, el("div", "sc-qfinder"));
    camBox.hidden = true;
    qbox.append(art, camBox);
    const turn = cuboKey("Read their code");
    const photo = el("button", "sc-key sc-photo");
    photo.innerHTML = photoCubeSvg(); photo.setAttribute("aria-label", "A photo of their code");
    const file = document.createElement("input");
    file.type = "file"; file.accept = "image/*"; file.hidden = true;
    const qfoot = el("div", "sc-qfoot");
    qfoot.append(photo, turn.wrap, el("span"), file);
    const stopCam = () => { clearInterval(scanT); stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; };
    const startCam = () => {
      tell("POINT AT THEIR CODE");
      const md = navigator.mediaDevices;
      if (!md?.getUserMedia) { tell("NO CAMERA HERE: USE A PHOTO"); return; }
      md.getUserMedia({ video: { facingMode: "environment" }, audio: false }).then((s) => {
        if (!cam) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s; video.srcObject = s; void video.play();
        scanT = window.setInterval(() => {
          if (video.readyState < 2 || !video.videoWidth) return;
          const got = readFrom(video, video.videoWidth, video.videoHeight);
          if (got) meet(got.player);
        }, 280);
      }).catch(() => tell("NO CAMERA HERE: USE A PHOTO"));
    };
    turn.key.addEventListener("click", () => {
      wake(); buzz.select(); clack(cam ? 0.9 : 1.3, true);
      cam = !cam;
      turn.wrap.classList.toggle("sc-on", cam);
      turn.key.setAttribute("aria-label", cam ? "Show my code" : "Read their code");
      qbox.classList.remove("sc-qturn"); void qbox.offsetWidth; qbox.classList.add("sc-qturn");
      // the photos cube spins up on a spring as the cubo flips (Marcos, 19 Dec), and spins back down the same way
      photo.classList.remove("sc-shown", "sc-going"); void photo.offsetWidth;
      photo.classList.add(cam ? "sc-shown" : "sc-going");
      later(160, () => {
        art.hidden = cam; camBox.hidden = !cam;
        if (cam) startCam(); else { stopCam(); tell(mode === "match" ? "HOLD YOUR CODE TO SHARE IT" : "HOLD YOUR CODE TO SHARE IT"); }
      });
    });
    photo.addEventListener("animationend", () => photo.classList.remove("sc-going"));
    photo.addEventListener("click", () => { wake(); buzz.select(); file.click(); });
    file.addEventListener("change", () => {
      const f = file.files?.[0];
      file.value = "";
      if (!f) return;
      const img = new Image(), url = URL.createObjectURL(f);
      img.src = url;
      img.decode().then(() => {
        const got = readFrom(img, img.naturalWidth, img.naturalHeight);
        if (got) meet(got.player); else { tell("NO CODE IN THAT PHOTO"); buzz.error(); }
      }).catch(() => tell("NO CODE IN THAT PHOTO")).finally(() => URL.revokeObjectURL(url));
    });
    // a hold on my code: saved as a picture, the phone's sharing opened with it
    const unhold = () => clearTimeout(holdT);
    qbox.addEventListener("pointerdown", () => {
      if (cam) return;
      holdT = window.setTimeout(() => {
        buzz.select(); clack(1.6, true);
        pop(qbox);
        void shareCode(code).then((how) => tell(how === "saved" ? "SAVED AS A PICTURE" : how === "shared" ? "SENT!" : "COULDN'T MAKE THE PICTURE"));
      }, 550);
    });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) qbox.addEventListener(ev, unhold);
    qbox.addEventListener("contextmenu", (e) => e.preventDefault());
    // their code read: a game with them (or, with no server to ask, with the bot)
    const go = (g: NetGame) => {
      if (g.mode === "async") keep({ game: g, ...(g.bot ? { bot: { mine: [], theirs: [] } } : {}) });
      shut?.();
      later(240, () => channel([title], [page], () => { title.hidden = true; if (g.mode === "match") game.match(g); else game.asyncRound(g, 0); }));
    };
    function meet(player: number) {
      if (found) return;
      if (player === me()) { tell("THAT'S YOUR OWN CODE"); return; }
      found = true; stopCam();
      buzz.select(); clack(1.8, true); tell(`FOUND ${tag(player)}!`);
      void api.pair(player, mode).then((g) => go(g ?? botGame(mode, player)));
    }
    // and while my code is up, someone reading it asks me in
    const poll = () => { void api.invite().then((g) => { if (g && !found && g.mode === mode) { found = true; tell(`${tag(themOf(g))} READ YOUR CODE!`); later(700, () => go(g)); } }); };
    // Async: my games, the newest first, a round to play or theirs to wait for
    const list = el("div", "sc-qlist");
    const games = mode === "async" ? kept().filter((k) => k.game.mode === "async").slice(0, 3) : [];
    for (const k of games) {
      const status = el("span", "sc-qstat"), key = el("span", "sc-qkey");
      status.append(pixText("...", { cls: "sc-t-grey" }));
      list.append(row(label(`VS ${rival(k.game)}`), status, key));
      const show = (mineL: number[], theirsL: number[]) => {
        const t = tally(mineL, theirsL);
        status.replaceChildren(pixText(`${t.me} - ${t.they}`, { cls: "sc-t-head", bold: true }));
        if (t.done) key.replaceChildren(pixText(t.me > t.they ? "YOU WON" : "THEY WON", { cls: "sc-t-grey" }));
        else if (mineL.length > theirsL.length) key.replaceChildren(pixText("THEIR TURN", { cls: "sc-t-grey" }));
        else {
          const k2 = honeyKey(`ROUND ${mineL.length + 1}`, `Play round ${mineL.length + 1}`, "sc-tog");
          box(k2.wrap, all(1), u);
          k2.key.addEventListener("click", () => { buzz.select(); shut?.(); later(240, () => channel([title], [page], () => { title.hidden = true; game.asyncRound(k.game, mineL.length); })); });
          key.replaceChildren(k2.wrap);
        }
      };
      if (k.game.bot) show(k.bot?.mine ?? [], k.bot?.theirs ?? []);
      else void api.async(k.game.id).then((r) => show(r?.mine ?? [], r?.theirs ?? []));
    }
    openPanel(mode === "match" ? "Match" : "Async", (body, w) => {
      if (games.length) body.append(label("Your games"), card(list));
      // the code as big as the card holds, on whole pixels of the display, and kept to the screen's height
      const dpr = window.devicePixelRatio || 1, room = (w * u) * dpr, high = (frame.clientHeight - (games.length ? 150 : 90) * u - (lab.bench ? 26 * u : 0)) * dpr;
      const k = Math.max(1, Math.min(Math.floor(room / QW), Math.floor(high / QH))) / dpr;
      qbox.style.width = `${QW * k}px`; qbox.style.height = `${QH * k}px`;
      body.append(label(games.length ? "A new game" : mode === "match" ? "Play someone here" : "Play someone"), card(qbox, say, qfoot));
      tell("HOLD YOUR CODE TO SHARE IT");
      // (eva01's bench: no one to read here, so the bot)
      if (lab.bench) body.append(card(wide("Play the bot", () => { if (!found) { found = true; go(botGame(mode)); } })));
    }, from, () => { stopCam(); clearInterval(pollT); unhold(); });
    pollT = window.setInterval(poll, 2500);
    poll();
  }
  // Ship's words: SKIP through the tutorial, SHIP for its last step and the game (one key, its label changing)
  // SKIP is words, no key round them (Marcos, 19 Dec: "just the skip (but as text not a button)"); SHIP the key, and
  // the words turning into it pop as it takes its shape
  function setShip(t: "SKIP" | "SHIP") {
    if (ship.key.getAttribute("aria-label")?.startsWith(t === "SKIP" ? "Skip" : "Ship")) return;
    const was = ship.wrap.classList.contains("sc-plain");
    ship.wrap.classList.toggle("sc-plain", t === "SKIP");
    ship.key.replaceChildren(pixText(t, t === "SKIP" ? { cls: "sc-t-white", bold: true } : { cls: "sc-t-key", bold: true, shadow: false }));
    ship.key.setAttribute("aria-label", t === "SKIP" ? "Skip" : "Ship (slide left)");
    if (was && t === "SHIP") pop(ship.wrap);
    ship.wrap.style.width = ""; slot.style.width = `${ship.wrap.offsetWidth}px`; light(ship);
  }
  // a key calling the finger: its glow coming and going (Marcos: "light up with a glow that comes and goes")
  function beckon(which: "cargo" | "ship" | null) {
    cargo.wrap.classList.toggle("sc-beckon", which === "cargo");
    ship.wrap.classList.toggle("sc-beckon", which === "ship");
  }

  return {
    stage, panel, tower, truck, orderBox,
    edge: { u: 1, px: 0 },
    uiW: 70,
    fit(nu, pad) {
      u = nu;
      // the keys at the foot's ends sit in the frame's bottom corners: that corner's curve drawn in by their distance,
      // in stairs; the others keep their own; the wells hold the cubes' step and a rim
      const kb = Math.max(1, Math.round(harmonics(RADIUS, 4 * u, u) / u)), w = Math.round(1 + pad / u + 1);
      box(cargo.wrap, [1, 1, 1, kb], u); box(ship.wrap, [1, 1, kb, 1], u);
      cuts.set(cargo.wrap, [1, 1, 1, kb]); cuts.set(ship.wrap, [1, 1, kb, 1]);
      box(mergeKey.wrap, [1, 1, 1, kb], u); box(sendKey.wrap, [1, 1, kb, 1], u); box(doneKey.wrap, [1, 1, kb, 1], u);
      cuts.set(mergeKey.wrap, [1, 1, 1, kb]); cuts.set(sendKey.wrap, [1, 1, kb, 1]);
      box(tugBar, all(1), u);
      box(track, [1, 1, kb, kb], u);
      box(menuKey.wrap, all(1), u); box(timeBox, all(1), u);
      box(panel, all(w), u); box(truck, all(w), u);
      ship.wrap.style.width = "";
      slot.style.width = `${ship.wrap.offsetWidth}px`;
      track.style.left = `${snap(flip.wrap.getBoundingClientRect().left - foot.getBoundingClientRect().left)}px`;
      // the two panels' places: the truck over the warehouse, smaller, on a whole pixel, the pair in the middle of the
      // stage; Flip swaps their places, sizes kept (as big as TRUCK_BACK if the stage holds it, never smaller than BACK)
      const dpr = window.devicePixelRatio || 1, S = stage.clientHeight, G = GAP * u;
      const bs = Math.max(1, Math.floor(u * BACK * dpr)) / dpr / u;
      const TH = truck.offsetHeight, PH = panel.offsetHeight, roomT = (S - PH - G) / TH;
      const bt = Math.max(bs, Math.floor(u * Math.min(TRUCK_BACK, roomT) * dpr) / dpr / u);
      const top = snap(Math.max(0, (S - PH - G - TH * bt) / 2));
      truck.style.setProperty("--by", `${top}px`); truck.style.setProperty("--bs", String(bt));
      // (in the middle, over the warehouse's middle, gauge and all, its edge on a whole pixel: Marcos, 19 Dec, "And
      // center the truck with the warehouse"; it scales about its top middle)
      const L = stage.clientWidth / 2, TW = truck.offsetWidth;
      truck.style.setProperty("--bl", `${Math.round((L - (TW * bt) / 2) * dpr) / dpr - L - TW / 2 + (TW * bt) / 2}px`);
      panel.style.setProperty("--fy", `${snap(top + TH * bt + G)}px`);
      // (flipped: the warehouse up top, the truck below it)
      panel.style.setProperty("--fy2", `${top}px`); truck.style.setProperty("--by2", `${snap(top + PH + G)}px`);
      // (in the tutorial, with no truck, the warehouse alone in the middle of the stage)
      const ty = snap(Math.max(0, (S - panel.offsetHeight) / 2));
      panel.style.setProperty("--ty", `${ty}px`);
      // (and its words just over it: Marcos, 19 Dec, "On the tutorial, lower the text")
      coachBox.style.top = `${Math.max(0, ty - 8 * u)}px`;
      // the lamps' light, drawn for their size
      light(cargo); light(ship); light(mergeKey); light(sendKey);
    },
    score, time, lamp,
    mode(m, top, sub) {
      versus = m;
      page.classList.toggle("sc-matching", m === "match");
      page.classList.toggle("sc-asyncing", m === "async");
      if (m === "match" && top) timeBox.replaceChildren(pixText(top, { cls: "sc-t-white", bold: true }));
      if (m && sub) levelText.replaceChildren(pixText(m === "async" && top ? `${top} - ${sub}` : sub, { cls: "sc-t-mute" }));
      if (!m) tug(0, 0);
    },
    tug,
    matchKeys(m, s) { mergeKey.wrap.classList.toggle("sc-on", m); sendKey.wrap.classList.toggle("sc-on", s); },
    // a merge's crash: a white flash the cubo's size, a ring running out, and the two cubos' pixels flying apart
    burst(x, y, w, h, kinds) {
      const at = (e: HTMLElement, ww: number, hh: number) => { e.style.left = `${snap(x - ww / 2)}px`; e.style.top = `${snap(y - hh / 2)}px`; e.style.width = `${snap(ww)}px`; e.style.height = `${snap(hh)}px`; };
      const flash = el("div", "sc-flash"), ring = el("div", "sc-ring");
      at(flash, w, h); at(ring, w, h);
      tower.append(flash, ring);
      for (let i = 0; i < 18; i++) {
        const b = el("div", "sc-shard"), a = (i / 18) * Math.PI * 2 + Math.random() * 0.3, d = (0.6 + Math.random() * 0.7) * Math.max(w, h);
        const k = SHADES[kinds[i % kinds.length]], n = (2 + (i % 2)) * u;
        b.style.background = i % 3 ? k.M : k.L;
        at(b, n, n);
        b.style.setProperty("--dx", `${snap(Math.cos(a) * d)}px`); b.style.setProperty("--dy", `${snap(Math.sin(a) * d)}px`);
        tower.append(b);
        later(620, () => b.remove());
      }
      later(620, () => { flash.remove(); ring.remove(); });
    },
    quake() { panel.classList.remove("sc-quake"); void panel.offsetWidth; panel.classList.add("sc-quake"); },
    roundOver(r, next) {
      let chose = false;
      openPanel(`Round ${r.round + 1}`, (body, w) => {
        body.append(row(label("You"), pixText(pad5(r.mine), { cls: "sc-t-head", bold: true })));
        body.append(row(label("Them"), r.theirs === null ? text("STILL TO PLAY", w / 2) : pixText(pad5(r.theirs), { cls: "sc-t-head", bold: true })));
        body.append(row(label("Rounds"), pixText(`${r.me} - ${r.they}`, { cls: "sc-t-head", bold: true })));
        const say = r.done ? (r.me > r.they ? "YOU WIN THE GAME!" : "THEY WIN THE GAME") : r.next ? "THE NEXT ONE'S READY" : "YOUR TURN COMES WHEN THEY'VE PLAYED";
        body.append(card(text(say, w),
          ...(r.next ? [wide("Next round", () => { chose = true; shut?.(); later(200, () => channel([page], [page], next)); })] : []),
          wide("Title screen", () => { chose = true; shut?.(); later(200, toTitle); })));
      }, null, () => { if (!chose) later(200, toTitle); });
    },
    level(n) { levelText.replaceChildren(pixText(`TRUCK ${n}`, { cls: "sc-t-mute" })); },
    full(v) { ship.wrap.classList.toggle("sc-shine", v); },
    // points: in gold letters built as the cubes are, over the finger; they pop in past their size with a flash,
    // rise, and fade as they go (Marcos, 18 Dec: "Points should be flashier and above the touchpoint going up fading
    // out"); kept inside the frame
    float(lines, x, y) {
      const f = el("div", "sc-float");
      for (const t of lines) f.append(logo(t, [SHADES.gold], 2));
      frame.append(f);
      const hw = f.offsetWidth / 2, fw = frame.clientWidth;
      f.style.left = `${snap(Math.min(Math.max(x, hw + 2 * u), fw - hw - 2 * u))}px`;
      f.style.top = `${snap(y - 10 * u - f.offsetHeight)}px`;
      const STEPS: [number, number, number][] = [[0.4, 0, 1], [1.3, -1, 1], [1.15, -2, 1], [1, -3, 1], [1, -5, 1], [1, -7, 1],
        [1, -9, 1], [1, -11, 1], [1, -13, 1], [1, -15, 1], [1, -17, 1], [1, -19, 0.8], [1, -21, 0.6], [1, -23, 0.4],
        [1, -25, 0.2]];
      STEPS.forEach(([sc, dy, op], k) => later(50 * k, () => {
        f.style.transform = `translate(-50%, ${dy * u}px) scale(${sc})`;
        f.style.opacity = String(op);
        f.classList.toggle("sc-flash", k < 2);
      }));
      later(50 * STEPS.length, () => f.remove());
    },
    busy: () => !title.hidden || layer.classList.contains("sc-up"),
    tour(v) {
      page.classList.toggle("sc-touring", v);
      cargo.wrap.classList.toggle("sc-gone", v); cargo.wrap.classList.remove("sc-off");
      setShip(v ? "SKIP" : "SHIP");
      beckon(null);
      if (v) { title.hidden = true; title.style.opacity = "0"; } else coachBox.replaceChildren();
    },
    cargoKey(how) {
      if (how === "in") { cargo.wrap.classList.remove("sc-gone"); pop(cargo.wrap); }
      else { cargo.wrap.classList.add("sc-off"); beckon(null); }
    },
    coach(big, small, how) {
      if (how === "nudge") { refuse(); return; }
      const say = el("div", "sc-coach-in");
      say.append(pixText(big, { cls: "sc-t-honey", face: "big", bold: true }));
      if (small) say.append(pixText(small, { cls: "sc-t-white" }));
      coachBox.replaceChildren(say);
      coachBox.classList.toggle("sc-praise", how === "ok");
      if (how === "ok") { buzz.select(); clack(1.5, true); }
    },
    beckon,
    shipKey: setShip,
    outro(reset, word = "GOOD LUCK") {
      shut?.(true);
      // the page folds down into a line, the line runs in to nothing, and on the black: GOOD LUCK (or, a Match over,
      // who won)
      tv([page], false);
      later(TV_OFF, () => {
        const luck = el("div", "sc-luck"), big = el("div");
        big.style.setProperty("--u", `${u * 2}px`);
        big.append(pixText(word, { cls: "sc-t-white", face: "big", bold: true }));
        luck.append(big); frame.append(luck);
        // then the set comes on, the way it went off backwards: a white line runs out from nothing, and the page
        // unfolds from it onto the title (Marcos, 19 Dec: "The same tv off interaction you did for the tutorial inverse
        // it to bring up the title screen")
        later(1700, () => fade(luck, 1, 0, () => {
          luck.remove();
          reset();
          toTitle(true);
          tvOn([page, title]);
        }));
      });
    },
    // the tutorial starts the same way: the set comes on (Marcos, 19 Dec: "Tutorial starts with tv on intro")
    tvOn() { shut?.(true); tvOn([page], 320); },
    over,
    stop() { for (const t of timers) clearTimeout(t); timers.clear(); shut?.(true); },
  };
}
