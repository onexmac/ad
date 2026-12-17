// eva07 (Marcos, 17 Dec: "I want to see cubo. Show me cubo on a eva07"): Cubo alone, as lib/axis-cube/cubo.js draws
// him, on Easy Mode's sky, in a vvs frame. A tap on him, a clack; the keys at the foot put on each of his faces, and
// CRY is the give up. Below him, the sizes he has in eva01: the title's corner and the pause's.
import { makeCubo } from "../../../lib/axis-cube/cubo.js";
import { mountVvv } from "../../../components/vvv/plain.ts";

const host = document.getElementById("root");
const { frame } = mountVvv(document.body, { fit: "short", className: "axis e7" });
frame.append(host);

const stage = document.createElement("div"); stage.className = "e7-stage";
const big = makeCubo(document, { u: 7 });
big.el.classList.add("e7-big"); big.el.setAttribute("role", "button"); big.el.setAttribute("aria-label", "Cubo");
const name = document.createElement("div"); name.className = "e7-name"; name.textContent = "CUBO";
const tag = document.createElement("div"); tag.className = "e7-tag"; tag.textContent = "EASY MODE";
stage.append(big.el, name, tag);

const sizes = document.createElement("div"); sizes.className = "e7-sizes";
const small = [];
for (const [u, label] of [[2, "TITLE"], [1.5, "PAUSE"]]) {
  const c = makeCubo(document, { u }); small.push(c);
  const box = document.createElement("div"); box.className = "e7-size";
  const l = document.createElement("div"); l.className = "e7-small"; l.textContent = label;
  box.append(c.el, l); sizes.append(box);
}
stage.append(sizes);

const bar = document.createElement("div"); bar.className = "e7-bar";
let idling = true, crying = false;
const all = [big, ...small];
const keys = {};
function set(k) { for (const [n, b] of Object.entries(keys)) b.classList.toggle("on", n === k); }
function face(m) {
  if (crying) { crying = false; all.forEach((c) => c.cry(false)); }
  all.forEach((c) => { c.idle(m === "idle"); if (m !== "idle") c.mood(m); });
  idling = m === "idle"; set(m);
}
const ACT = {
  idle: () => face("idle"),
  happy: () => face("happy"),
  worried: () => face("worried"),
  clack: () => { if (crying) face("idle"); all.forEach((c) => c.clack()); },
  cry: () => { crying = !crying; all.forEach((c) => c.cry(crying)); if (crying) set("cry"); else face("idle"); },
};
for (const [k, label] of [["idle", "IDLE"], ["happy", "HAPPY"], ["clack", "CLACK"], ["worried", "WORRIED"], ["cry", "GIVE UP"]]) {
  const b = document.createElement("button"); b.className = "e7-key"; b.textContent = label;
  b.addEventListener("click", ACT[k]); keys[k] = b; bar.append(b);
}
big.el.addEventListener("click", ACT.clack);
host.append(stage, bar);
face("idle");
