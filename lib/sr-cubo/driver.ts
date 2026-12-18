// The truck's driver (Marcos, 18 Dec: "he is asleep [when] everything is going normal, when cargo is on he wakes up,
// gets happy when cubos get in, goes confused and shakes as in negative when user tries to ship empty, gets 😬 tense
// when time is running short, but before that it starts to look a bit anxious looking left up and right"; then "Hat
// could be to one side and bounce, trucker cubi could also have small springy motion to be expressive and bounce a bit
// when it needs"). The game tells him how things stand (mind) and what just happened (cheer, nope); he picks his face
// and moves on springs: he squashes and stretches in whole pixels (his cube redrawn wider and shorter, never scaled),
// hops, leans, and his cap rides his top on a spring of its own, lifting off and tipping a beat behind him. Every frame
// is pixels of its own (./skins.ts, driverSvg); he stands in the truck's cab (./truck.ts).
import { el } from "./pix";
import { driverSvg, type Cap, type DriverFace } from "./skins";

export type Mind = "sleep" | "awake" | "anxious" | "tense";
// where his eyes go when anxious, a beat each: left, ahead, up, ahead, right, ahead
const LOOKS: [number, number][] = [[-1, 0], [-1, 0], [-1, 0], [0, 0], [0, -1], [0, -1], [0, -1], [0, 0], [1, 0], [1, 0], [1, 0], [0, 0]];
type Spring = { x: number; v: number; to: number; k: number; c: number };
const spring = (k: number, c: number): Spring => ({ x: 0, v: 0, to: 0, k, c });

// the cap he wears: A, B or C (eva01 tries them; the app keeps A)
let wearing: Cap = "a";
const wearers = new Set<() => void>();
export function setCap(c: Cap) { wearing = c; for (const f of wearers) f(); }

export function mountDriver(cab: HTMLElement) {
  const art = el("div", "sc-driver"), zz = el("div", "sc-zz");
  for (let k = 0; k < 3; k++) zz.append(el("i", "sc-z"));
  cab.append(zz, art);
  let mind: Mind = "sleep", now: null | "happy" | "nope" = null, nowT = 0, beat = 0, blinkAt = -9, shown = "";
  // his springs: squash (+ wide, − tall), hop (up), lean (sideways); the cap's lift and roll, softer, behind him
  const sq = spring(260, 9), hop = spring(240, 15), lean = spring(200, 11), lift = spring(150, 7), roll = spring(120, 6);
  const all = [sq, hop, lean, lift, roll];
  let raf = 0, last = 0, drawn = 0;
  const face = (): { f: DriverFace; look: [number, number] } => {
    if (now === "happy") return { f: "happy", look: [0, 0] };
    if (now === "nope") return { f: "confused", look: [0, 0] };
    if (mind === "sleep") return { f: "sleep", look: [0, 0] };
    if (mind === "tense") return { f: "tense", look: [0, 0] };
    if (mind === "anxious") return { f: "anxious", look: LOOKS[beat % LOOKS.length] };
    return { f: beat === blinkAt ? "blink" : "smile", look: [0, 0] };
  };
  const show = () => {
    const { f, look } = face();
    const pose = { cap: wearing, face: f, look, squash: Math.round(sq.x), hop: Math.max(0, Math.round(hop.x)), lean: Math.round(lean.x),
      capLift: Math.max(0, Math.round(lift.x)), capRoll: roll.x };
    const key = JSON.stringify({ ...pose, capRoll: Math.round(roll.x / 3) });
    if (key !== shown) { shown = key; art.innerHTML = driverSvg(pose); }
    cab.classList.toggle("sc-asleep", f === "sleep");
  };
  wearers.add(show);
  // the springs run while anything moves, drawn in steps of 33 ms as the cubes are
  const tick = (t: number) => {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    let moving = false;
    for (const s of all) {
      s.v += (-s.k * (s.x - s.to) - s.c * s.v) * dt; s.x += s.v * dt;
      if (Math.abs(s.v) > 0.05 || Math.abs(s.x - s.to) > 0.05) moving = true; else { s.x = s.to; s.v = 0; }
    }
    // the cap is thrown up as he leaves the floor, and tipped as he leans
    if (hop.v > 8) lift.v += hop.v * 0.06;
    roll.v -= lean.v * 0.35;
    if (t - drawn >= 33) { drawn = t; show(); }
    raf = moving ? requestAnimationFrame(tick) : 0;
    if (!moving) show();
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const kick = (s: Spring, v: number) => { s.v += v; go(); };

  // a beat every 220 ms: his eyes move on when anxious, he blinks now and then when awake, breathes when asleep, and
  // shivers when tense
  const timer = window.setInterval(() => {
    beat++;
    if (mind === "awake" && beat > blinkAt + 2 && Math.random() < 0.08) blinkAt = beat + 1;
    if (mind === "sleep" && !now && beat % 8 === 0) kick(sq, 7);                          // a slow breath
    if (mind === "anxious" && !now) { lean.to = LOOKS[beat % LOOKS.length][0]; go(); }   // he leans where he looks
    if (mind === "tense" && !now) { lean.to = beat % 2 ? 1 : 0; go(); }                  // a shiver
    show();
  }, 220);
  const moment = (what: "happy" | "nope", ms: number) => {
    clearTimeout(nowT);
    now = what;
    if (what === "happy") {
      // a crouch, a hop, the cap flying up a beat behind and landing tipped
      kick(sq, 18);
      window.setTimeout(() => { kick(hop, 70); kick(sq, -26); kick(roll, 60); }, 90);
    } else {
      // no: his head goes side to side, the cap swinging against it
      lean.to = 0;
      let k = 0;
      const shake = () => { if (k < 4) { kick(lean, k % 2 ? 46 : -46); k++; window.setTimeout(shake, 130); } };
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
      mind = m; beat = 0; lean.to = 0;
      if (was === "sleep" && m !== "sleep") { kick(sq, -22); kick(lift, 10); }          // waking with a start
      if (m === "sleep") kick(sq, 10);                                                 // settling down
      show();
    },
    /** A cubo came in. */
    cheer() { moment("happy", 1100); },
    /** Ship (or Flip) with nothing in the truck: confused, and a shake of his head. */
    nope() { moment("nope", 1000); },
    stop() { clearInterval(timer); clearTimeout(nowT); cancelAnimationFrame(raf); wearers.delete(show); },
  };
}
