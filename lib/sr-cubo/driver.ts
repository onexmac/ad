// The truck's driver (Marcos, 18 Dec: "he is asleep [when] everything is going normal, when cargo is on he wakes up,
// gets happy when cubos get in, goes confused and shakes as in negative when user tries to ship empty, gets 😬 tense
// when time is running short, but before that it starts to look a bit anxious looking left up and right"; then "Hat
// could be to one side and bounce, trucker cubi could also have small springy motion to be expressive and bounce a bit
// when it needs"). The game tells him how things stand (mind) and what just happened (cheer, nope); he picks his face
// and moves on springs (Marcos, 19 Dec: "make the sr. Cubo outside the cargo (not the face) squish a little when it
// makes sense to convey emotion, and the whole sr. Cubo can also jump or sway a little when it makes sense too"): his
// cube squashes and stretches in whole pixels (redrawn wider and shorter, never scaled; his face keeps its size), all
// of him hops and sways, and his face slides about his front to look; he's a honey cubo, orange when anxious, red and
// blipping lit when tense (./skins.ts); his cap is gone (Marcos, 19 Dec: "Mmm let's remove the cap"). Every frame is pixels of its own (./skins.ts, driverSvg); he stands in the truck's cab (./truck.ts).
import { el } from "./pix";
import { driverSvg, type DriverFace, type DriverTone } from "./skins";

export type Mind = "sleep" | "awake" | "anxious" | "tense";
// where he looks when anxious, a beat each: left, ahead, up, ahead, right, ahead; his face goes there (x right, y up)
const LOOKS: [number, number][] = [[-1, 0], [-1, 0], [-1, 0], [0, 0], [0, 1], [0, 1], [0, 1], [0, 0], [1, 0], [1, 0], [1, 0], [0, 0]];
const LOOK_X = 4, LOOK_Y = 1;                           // how far his face goes, pixels
type Spring = { x: number; v: number; to: number; k: number; c: number };
const spring = (k: number, c: number): Spring => ({ x: 0, v: 0, to: 0, k, c });

export function mountDriver(cab: HTMLElement) {
  const art = el("div", "sc-driver"), zz = el("div", "sc-zz");
  for (let k = 0; k < 3; k++) zz.append(el("i", "sc-z"));
  cab.append(zz, art);
  let mind: Mind = "sleep", now: null | "happy" | "nope" = null, nowT = 0, beat = 0, blinkAt = -9, shown = "";
  // his springs: squash (+ wide, − tall), hop (up) and sway (sideways) for all of him, lean and rise for his face
  const sq = spring(260, 9), hop = spring(240, 15), sway = spring(180, 10), lean = spring(200, 11), rise = spring(200, 11);
  const all = [sq, hop, sway, lean, rise];
  let raf = 0, last = 0, drawn = 0;
  const face = (): DriverFace => {
    if (now === "happy") return "happy";
    if (now === "nope") return "confused";
    if (mind === "sleep") return "sleep";
    if (mind === "tense") return "tense";
    if (mind === "anxious") return "anxious";
    return beat === blinkAt ? "blink" : "smile";
  };
  const show = () => {
    const f = face();
    // honey; orange once anxious; red when tense, lit two beats and out two, a blip as a cubo glows
    const tone: DriverTone = mind === "tense" ? "red" : mind === "anxious" ? "orange" : "gold";
    const pose = { face: f, squash: Math.round(sq.x), hop: Math.max(0, Math.round(hop.x)), sway: Math.round(sway.x),
      lean: Math.round(lean.x), rise: Math.round(rise.x), tone, glow: mind === "tense" && beat % 4 < 2 };
    const key = JSON.stringify(pose);
    if (key !== shown) { shown = key; art.innerHTML = driverSvg(pose); }
    cab.classList.toggle("sc-asleep", f === "sleep");
  };
  // the springs run while anything moves, drawn in steps of 33 ms as the cubes are
  const tick = (t: number) => {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    let moving = false;
    for (const s of all) {
      s.v += (-s.k * (s.x - s.to) - s.c * s.v) * dt; s.x += s.v * dt;
      if (Math.abs(s.v) > 0.05 || Math.abs(s.x - s.to) > 0.05) moving = true; else { s.x = s.to; s.v = 0; }
    }
    if (t - drawn >= 33) { drawn = t; show(); }
    raf = moving ? requestAnimationFrame(tick) : 0;
    if (!moving) show();
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const kick = (s: Spring, v: number) => { s.v += v; go(); };

  // a beat every 220 ms: he blinks now and then when awake, breathes when asleep; anxious, his face goes where he
  // looks, a little squish and his body after it each time it moves on; tense, he shivers and clenches
  const timer = window.setInterval(() => {
    beat++;
    if (mind === "awake" && beat > blinkAt + 2 && Math.random() < 0.08) blinkAt = beat + 1;
    if (mind === "sleep" && !now && beat % 8 === 0) kick(sq, 7);                          // a slow breath
    if (mind === "anxious" && !now) {
      const [x, y] = LOOKS[beat % LOOKS.length], [px, py] = LOOKS[(beat + LOOKS.length - 1) % LOOKS.length];
      lean.to = x * LOOK_X; rise.to = y * LOOK_Y; sway.to = x; go();
      if (x !== px || y !== py) kick(sq, 6);
    }
    if (mind === "tense" && !now) {
      sway.to = beat % 2 ? 1 : 0; go();                                                  // a shiver
      if (beat % 4 === 0) kick(sq, 10);                                                  // a clench
    }
    show();
  }, 220);
  const moment = (what: "happy" | "nope", ms: number) => {
    clearTimeout(nowT);
    now = what;
    if (what === "happy") {
      // a crouch, a hop, and a little one after it
      lean.to = 0; rise.to = 0; sway.to = 0;
      kick(sq, 18);
      window.setTimeout(() => { kick(hop, 70); kick(sq, -26); }, 90);
      window.setTimeout(() => { kick(sq, 10); kick(hop, 38); kick(sq, -12); }, 520);
    } else {
      // no: his face goes side to side, his body swaying a little with it
      lean.to = 0; rise.to = 0; sway.to = 0;
      let k = 0;
      const shake = () => { if (k < 4) { kick(lean, k % 2 ? 46 : -46); kick(sway, k % 2 ? 16 : -16); k++; window.setTimeout(shake, 130); } };
      shake(); kick(sq, -8);
    }
    show();
    nowT = window.setTimeout(() => { now = null; show(); }, ms);
  };
  show();
  return {
    /** How things stand: asleep while all is well, awake with Cargo on, anxious and then tense as time runs out. */
    mind(m: Mind) {
      if (m === mind) return;
      const was = mind;
      mind = m; beat = 0; lean.to = 0; rise.to = 0; sway.to = 0;
      if (was === "sleep" && m !== "sleep") { kick(sq, -22); kick(hop, 32); }           // waking with a start, a jump
      if (m === "anxious") kick(sq, 8);                                                // a gulp
      if (m === "tense") { kick(sq, 16); kick(sway, 12); }                             // a flinch
      if (m === "sleep") kick(sq, 10);                                                 // settling down
      show();
    },
    /** A cubo came in. */
    cheer() { moment("happy", 1100); },
    /** Ship (or Flip) with nothing in the truck: confused, and a shake of his head. */
    nope() { moment("nope", 1000); },
    stop() { clearInterval(timer); clearTimeout(nowT); cancelAnimationFrame(raf); },
  };
}
