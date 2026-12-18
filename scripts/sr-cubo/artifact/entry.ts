// Sr. Cubo's labs as one Claude artifact (Marcos, 18 Dec: "one artifact, abc toggle on top when we develop"): the
// tower (lib/sr-cubo/tower.ts) in the look the A B C switch at the top picks, laid again on each switch. The switch
// is a bench tool: it stays in the lab and never goes to the app. The look is kept in the address (#a, #b).
import { mountTower, type Skin } from "../../../lib/sr-cubo/tower";
import { mountCompare } from "./compare";

const SKINS: Skin[] = ["a", "b"];
const fromHash = (): Skin => (SKINS.includes(location.hash.slice(1) as Skin) ? (location.hash.slice(1) as Skin) : "a");
let skin = fromHash();
let tower = mountTower(document.body, skin);
// look B carries the bench strip: Marcos's block, read pixel by pixel, beside B's cube and Sr. Cubo
const compare = () => { if (skin === "b") mountCompare(document.body); };
compare();

document.documentElement.classList.add("sc-bench");
const bench = document.createElement("nav");
bench.className = "sc-abc";
bench.setAttribute("aria-label", "Look");
const keys = SKINS.map((s) => {
  const b = document.createElement("button");
  b.textContent = s.toUpperCase();
  b.setAttribute("aria-pressed", String(s === skin));
  b.addEventListener("click", () => go(s));
  bench.append(b);
  return b;
});
document.body.append(bench);

function go(s: Skin) {
  if (s === skin) return;
  skin = s;
  tower.stop();
  tower = mountTower(document.body, s);
  compare();
  keys.forEach((k, i) => k.setAttribute("aria-pressed", String(SKINS[i] === s)));
  bench.dataset.skin = s;
  if (location.hash.slice(1) !== s) history.replaceState(null, "", `#${s}`);
}
bench.dataset.skin = skin;
addEventListener("hashchange", () => go(fromHash()));
