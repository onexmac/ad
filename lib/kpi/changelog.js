// The list of changes, read from the app's CHANGELOG.md (docs/changelog.md): newest first, each version's number and
// Claude's line; a tap on the line unfolds what Marcos said, in grey above it. A white card that rises from the
// bottom on KPI's pop spring; it closes by a pull down from its top, a slide right, a push on past its end, the ×,
// a tap on the dim beside it, or Escape.
//   changeLog(frame, { M, REDUCED, springOpts, popIn, changelog | logUrl }) → { open, close }

export function parseLog(text) {
  const out = [];
  const re = /^## (\d+\.\d+\.\d+) · ([^\n]+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm;
  let m;
  while ((m = re.exec(text))) {
    const body = m[3];
    const line = (/\*\*Claude:\*\*\s*([^\n]+)/.exec(body) || [])[1] || "";
    const said = [];
    for (const q of body.matchAll(/^(?:- \*\*(Bug fix)\.\*\* |Asked by )Marcos, ([^:]+): ("[^\n]+")/gm)) said.push({ bug: !!q[1], when: q[2], words: q[3] });
    out.push({ v: m[1], date: m[2], line, said });
  }
  return out;
}
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

export function changeLog(frame, { M, REDUCED, springOpts, popIn, changelog, logUrl }) {
  const box = document.createElement("div");
  box.className = "kl";
  box.hidden = true;
  box.innerHTML = `<div class="kl-dim"></div><div class="kl-sheet" role="dialog" aria-label="Cambios">
    <div class="kl-list"><h2 class="kl-h">Cambios</h2></div>
    <div class="kl-foot"><button class="x kl-x" type="button" aria-label="Cerrar"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="#0B0C0D" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></button></div>
  </div>`;
  frame.appendChild(box);
  const sheet = box.querySelector(".kl-sheet"), list = box.querySelector(".kl-list"), dim = box.querySelector(".kl-dim");
  let loaded = null, open = false;
  const fill = () =>
    (loaded ??= (async () => {
      let text = changelog || "";
      if (!text && logUrl) try { text = await (await fetch(logUrl)).text(); } catch { text = ""; }
      const items = parseLog(text);
      list.insertAdjacentHTML("beforeend", items.length ? items.map((it, i) => `
        <article class="kl-it">
          <p class="kl-v">${it.v}${i === 0 ? `<span>${esc(it.date)}</span>` : ""}</p>
          <div class="kl-in"><div>${it.said.map((q) => `<p><b>${q.bug ? "Bug · " : ""}Marcos, ${esc(q.when)}</b>${esc(q.words)}</p>`).join("")}</div></div>
          <button class="kl-out" type="button">${esc(it.line)}</button>
        </article>`).join("") : `<p class="kl-none">Sin cambios todavía.</p>`);
      list.querySelectorAll(".kl-out").forEach((b) => b.addEventListener("click", () => b.parentElement.classList.toggle("on")));
    })());
  async function show() {
    if (open) return;
    open = true;
    box.hidden = false;
    list.scrollTop = 0;
    sheet.style.transform = "";
    dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCED ? 1 : 240, fill: "both" });
    sheet.animate([{ transform: "translateY(105%)" }, { transform: "none" }], springOpts(M.pop)).finished.then((a) => a.cancel());
    await fill();
    popIn([...list.querySelectorAll(".kl-it")].slice(0, 8), 120, 45);
  }
  function hide(to = "translateY(105%)") {
    if (!open) return;
    open = false;
    const from = sheet.style.transform || "none";
    sheet.style.transform = "";
    dim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: REDUCED ? 1 : 220, fill: "both" });
    sheet.animate([{ transform: from }, { transform: to }], { ...springOpts(M.exit), fill: "forwards" }).finished.then(() => {
      if (open) return;
      box.hidden = true;
      sheet.getAnimations().forEach((a) => a.cancel());
      dim.getAnimations().forEach((a) => a.cancel());
    });
  }
  dim.addEventListener("click", () => hide());
  box.querySelector(".kl-x").addEventListener("click", () => hide());
  addEventListener("keydown", (ev) => { if (open && ev.key === "Escape") hide(); });
  // A pull down that starts at the top, a push up that starts at the end, or a slide right follows the finger.
  let t = null;
  sheet.addEventListener("touchstart", (ev) => {
    const p = ev.touches[0];
    t = { x: p.clientX, y: p.clientY, top: list.scrollTop <= 0, end: list.scrollTop + list.clientHeight >= list.scrollHeight - 1, mode: null, d: 0 };
  }, { passive: true });
  sheet.addEventListener("touchmove", (ev) => {
    if (!t) return;
    const p = ev.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
    if (!t.mode) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      t.mode = dx > Math.abs(dy) ? "x" : dy > 0 && t.top ? "down" : dy < 0 && t.end ? "up" : "scroll";
    }
    if (t.mode === "scroll") return;
    ev.preventDefault();
    sheet.style.transform = t.mode === "x" ? `translateX(${Math.max(0, dx)}px)` : t.mode === "down" ? `translateY(${Math.max(0, dy)}px)` : `translateY(${Math.min(0, dy) * 0.35}px)`;
    t.d = t.mode === "x" ? dx : t.mode === "down" ? dy : -dy;
  }, { passive: false });
  const end = () => {
    if (!t) return;
    const { mode, d } = t;
    t = null;
    if (!mode || mode === "scroll") return;
    if (d > 90) return hide(mode === "x" ? "translateX(110%)" : "translateY(105%)");
    const from = sheet.style.transform;
    sheet.style.transform = "";
    sheet.animate([{ transform: from }, { transform: "none" }], springOpts(M.pop)).finished.then((a) => a.cancel());
  };
  sheet.addEventListener("touchend", end);
  sheet.addEventListener("touchcancel", end);
  return { open: show, close: hide };
}
