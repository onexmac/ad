// The list of changes, read from the app's CHANGELOG.md (docs/changelog.md): newest first, each version's number
// and Claude's line; a tap on the line unfolds what Marcos said above it. The sheet rises from the bottom and closes
// by a pull down from its top, a right swipe, a push on past its end, the close key, a tap beside it, or Escape.
// Beehive's sheet (lib/beehive/app.js), in this page's look.

interface Item {
  v: string;
  date: string;
  line: string;
  said: { bug: boolean; when: string; words: string }[];
}

export function parseLog(text: string): Item[] {
  const out: Item[] = [];
  const re = /^## (\d+\.\d+\.\d+) · ([^\n]+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const body = m[3];
    const line = (/\*\*Claude:\*\*\s*([^\n]+)/.exec(body) || [])[1] || "";
    // "Marcos, 25 Nov 21:50: …": the date may carry a time, so it ends at the first colon followed by a quote; an
    // entry in Spanish marks the same lines in its own words (docs/changelog.md)
    const said = [...body.matchAll(/^(?:- \*\*(Bug fix|Bicho arreglado)\.\*\* |(?:Asked by|Lo pidió) )Marcos,? (.*?): ("[^\n]+")/gm)].map((q) => ({ bug: !!q[1], when: q[2], words: q[3] }));
    out.push({ v: m[1], date: m[2], line, said });
  }
  return out;
}

const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
const md = (t: string) => esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "$1");

export function changeLog(host: HTMLElement, opts: { changelog?: string; logUrl?: string }) {
  const box = document.createElement("div");
  box.className = "bc-log";
  box.hidden = true;
  box.innerHTML = `<div class="bc-log-dim"></div><div class="bc-log-sheet" role="dialog" aria-label="Changes"><div class="bc-log-list"><p class="bc-label bc-log-h"><b>Changelog</b> · Babychain</p></div><button class="bc-log-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg></button></div>`;
  host.appendChild(box);
  const sheet = box.querySelector(".bc-log-sheet") as HTMLElement, list = box.querySelector(".bc-log-list") as HTMLElement;
  let loaded = false, open = false;
  async function fill() {
    if (loaded) return;
    loaded = true;
    let text = opts.changelog || "";
    if (!text && opts.logUrl)
      try {
        text = await (await fetch(opts.logUrl)).text();
      } catch {
        text = "";
      }
    const items = parseLog(text);
    list.insertAdjacentHTML(
      "beforeend",
      items.length
        ? items
            .map(
              (it, i) => `
      <article class="bc-log-it">
        <p class="bc-log-v">${it.v}${i === 0 ? `<span>${esc(it.date)}</span>` : ""}</p>
        <div class="bc-log-in"><div>${it.said.map((q) => `<p><b>${q.bug ? "BUG · " : ""}MARCOS, ${esc(q.when).toUpperCase()}</b>${esc(q.words)}</p>`).join("")}</div></div>
        <button class="bc-log-out" type="button"><b>CLAUDE</b>${md(it.line)}</button>
      </article>`,
            )
            .join("")
        : `<p class="bc-log-none">No changes yet.</p>`,
    );
    list.querySelectorAll(".bc-log-out").forEach((b) => b.addEventListener("click", () => b.parentElement!.classList.toggle("on")));
  }
  function show() {
    fill();
    box.hidden = false;
    list.scrollTop = 0;
    sheet.style.transform = "";
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        open = true;
        box.classList.add("on");
      }),
    );
  }
  function hide() {
    if (!open) return;
    open = false;
    sheet.style.transition = "";
    sheet.style.transform = "";
    box.classList.remove("on");
    setTimeout(() => {
      if (!open) box.hidden = true;
    }, 480);
  }
  box.querySelector(".bc-log-dim")!.addEventListener("click", hide);
  box.querySelector(".bc-log-x")!.addEventListener("click", hide);
  const esc2 = (ev: KeyboardEvent) => {
    if (open && ev.key === "Escape") hide();
  };
  addEventListener("keydown", esc2);
  // touch: a pull down that starts at the top, a push up that starts at the end, or a slide right follows the finger
  let t: { x: number; y: number; top: boolean; end: boolean; mode: null | "x" | "down" | "up" | "scroll"; d?: number } | null = null;
  sheet.addEventListener(
    "touchstart",
    (ev) => {
      const p = ev.touches[0];
      t = { x: p.clientX, y: p.clientY, top: list.scrollTop <= 0, end: list.scrollTop + list.clientHeight >= list.scrollHeight - 1, mode: null };
    },
    { passive: true },
  );
  sheet.addEventListener(
    "touchmove",
    (ev) => {
      if (!t) return;
      const p = ev.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
      if (!t.mode) {
        if (Math.abs(dx) + Math.abs(dy) < 8) return;
        t.mode = dx > Math.abs(dy) ? "x" : dy > 0 && t.top ? "down" : dy < 0 && t.end ? "up" : "scroll";
      }
      if (t.mode === "scroll") return;
      ev.preventDefault();
      sheet.style.transition = "none";
      sheet.style.transform = t.mode === "x" ? `translateX(${Math.max(0, dx)}px)` : t.mode === "down" ? `translateY(${Math.max(0, dy)}px)` : `translateY(${Math.min(0, dy) * 0.35}px)`;
      t.d = t.mode === "x" ? dx : t.mode === "down" ? dy : -dy;
    },
    { passive: false },
  );
  const end = () => {
    if (!t) return;
    const { mode, d = 0 } = t;
    t = null;
    if (!mode || mode === "scroll") return;
    sheet.style.transition = "";
    if (d > 90) {
      if (mode === "x") {
        sheet.style.transform = "translateX(110%)";
        open = false;
        box.classList.remove("on");
        setTimeout(() => {
          if (!open) {
            box.hidden = true;
            sheet.style.transform = "";
          }
        }, 480);
      } else hide();
    } else sheet.style.transform = "";
  };
  sheet.addEventListener("touchend", end);
  sheet.addEventListener("touchcancel", end);
  return {
    open: show,
    close: hide,
    dispose: () => {
      removeEventListener("keydown", esc2);
      box.remove();
    },
  };
}
