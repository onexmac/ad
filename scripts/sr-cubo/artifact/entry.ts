// Sr. Cubo's eva01 as one Claude artifact, built from the repo's own code: the tower (lib/sr-cubo/tower.ts) and its
// interface, as the app will play it. (The A B C switch that sat on top left with look A, Marcos, 18 Dec: "Remove abc.
// Let's keep working only on b as eva01".)
import { mountTower } from "../../../lib/sr-cubo/tower";

// the app's changelog, carried in the page by build.mjs: its version on the title, its list a tap away
const log = (window as unknown as { SC_CHANGELOG?: string }).SC_CHANGELOG ?? "";
const version = log.match(/^## (\d+\.\d+\.\d+) · /m)?.[1];
mountTower(document.body, version ? { version, log: () => Promise.resolve(log) } : undefined);

// bench tool, eva01 only: an A B C switch for the driver's cap (Marcos, 18 Dec: "Let's weave the hat options"), down
// the left side by the truck, where nothing of the game is. A: cocked to a side; B: straight; C: on backwards.
import { setCap } from "../../../lib/sr-cubo/driver";
{
  const css = document.createElement("style");
  css.textContent = `.sc-abc{position:fixed;left:8px;top:30%;z-index:50;display:flex;flex-direction:column;gap:6px}
.sc-abc button{width:30px;height:30px;border-radius:15px;border:2px solid #f6c453;background:#15161c;color:#f6c453;
font:700 13px ui-monospace,monospace;padding:0}.sc-abc button[aria-pressed=true]{background:#f6c453;color:#15161c}`;
  document.head.append(css);
  const bar = document.createElement("div");
  bar.className = "sc-abc";
  const keys = (["a", "b", "c"] as const).map((c) => {
    const b = document.createElement("button");
    b.textContent = c.toUpperCase(); b.setAttribute("aria-label", `Cap ${c.toUpperCase()}`);
    b.setAttribute("aria-pressed", String(c === "a"));
    b.addEventListener("click", () => { setCap(c); for (const k of keys) k.setAttribute("aria-pressed", String(k === b)); });
    return b;
  });
  bar.append(...keys);
  document.body.append(bar);
  // (out of the way while a menu is up)
  window.setInterval(() => { bar.style.visibility = document.querySelector(".sc-layer.sc-up") ? "hidden" : ""; }, 150);
}
