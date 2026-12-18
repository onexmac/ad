// The truck's driver (Marcos, 18 Dec: "he is asleep [when] everything is going normal, when cargo is on he wakes up,
// gets happy when cubos get in, goes confused and shakes as in negative when user tries to ship empty, gets 😬 tense
// when time is running short, but before that it starts to look a bit anxious looking left up and right"). The game
// tells him how things stand (mind) and what just happened (cheer, nope); he picks his face. His picture is
// ./skins.ts (driverSvg); he stands in the truck's cab (./truck.ts).
import { el } from "./pix";
import { driverSvg, type DriverFace } from "./skins";

export type Mind = "sleep" | "awake" | "anxious" | "tense";
// where his eyes go when anxious, a beat each: left, ahead, up, ahead, right, ahead
const LOOKS: [number, number][] = [[-1, 0], [-1, 0], [0, 0], [0, -1], [0, -1], [0, 0], [1, 0], [1, 0], [0, 0], [0, 0]];

export function mountDriver(cab: HTMLElement) {
  const art = el("div", "sc-driver"), zz = el("div", "sc-zz");
  for (let k = 0; k < 3; k++) zz.append(el("i", "sc-z"));
  cab.append(zz, art);
  let mind: Mind = "sleep", now: null | "happy" | "nope" = null, nowT = 0, beat = 0, blinkAt = 0, shown = "";
  const show = () => {
    let f: DriverFace, look: [number, number] = [0, 0];
    if (now === "happy") f = "happy";
    else if (now === "nope") f = "confused";
    else if (mind === "sleep") f = "sleep";
    else if (mind === "tense") f = "tense";
    else if (mind === "anxious") { f = "anxious"; look = LOOKS[beat % LOOKS.length]; }
    else f = beat === blinkAt ? "blink" : "smile";
    const key = f + look.join();
    if (key !== shown) { shown = key; art.innerHTML = driverSvg(f, look); }
    cab.classList.toggle("sc-asleep", f === "sleep");
    cab.classList.toggle("sc-tense", f === "tense");
  };
  // a beat every 220 ms: his eyes move on when anxious, and now and then he blinks when awake
  const timer = window.setInterval(() => {
    beat++;
    if (mind === "awake" && beat > blinkAt + 1 && Math.random() < 0.08) blinkAt = beat + 1;
    show();
  }, 220);
  const moment = (what: "happy" | "nope", ms: number) => {
    clearTimeout(nowT);
    now = what;
    art.classList.remove("sc-hop", "sc-no"); void art.offsetWidth;
    art.classList.add(what === "happy" ? "sc-hop" : "sc-no");
    show();
    nowT = window.setTimeout(() => { now = null; show(); }, ms);
  };
  show();
  return {
    /** How things stand: asleep while all is well, awake with Cargo on, anxious and then tense as time runs out. */
    mind(m: Mind) { if (m !== mind) { mind = m; beat = 0; show(); } },
    /** A cubo came in. */
    cheer() { moment("happy", 1100); },
    /** Ship (or Flip) with nothing in the truck: confused, and a shake of his head. */
    nope() { moment("nope", 1000); },
    stop() { clearInterval(timer); clearTimeout(nowT); },
  };
}
