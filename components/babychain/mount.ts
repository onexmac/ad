// Babychain's page, in plain DOM so the portal and the Claude artifact run the same code: a vvs frame, Sr. Cubo on
// the first panel (a tap opens the diagram of how it works, the same panel growing), the live chain, the documents,
// and the code. Words come from lib/babychain/README.md, shortened; the README stays the full account.
import { animate } from "motion";
import { makeCubo } from "@/lib/axis-cube/cubo.js";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import { mountVvv } from "@/components/vvv/plain";
import { figures } from "./figures";
import { mountDemo } from "./demo";
import { changeLog } from "./log";

const CODE = "https://github.com/onexmac/nerv/tree/main/lib/babychain";
const ARROW = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9L9 3M4 3H9V8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;
const FOLD = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 8L6 4L10 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const WHY: [string, string][] = [
  ["One global chain; every write waits for the last", "One chain per record; records append in parallel"],
  ["A block is a puzzle strangers race to solve", "A block is a timer: what arrived in the last 100 ms, under one root"],
  ["Consensus makes rewriting impossible", "Signatures, seals and anchors make rewriting visible"],
  ["Everything public, replicated, forever", "Personal data beside the chain, erasable"],
  ["Integrity from hashes", "Integrity from hashes and from accounting"],
];
const THREATS: [string, string, boolean?][] = [
  ["A row edited by hand in the database", "Fingerprints: verify() breaks at that block"],
  ["The chain rebuilt after an edit", "Device signatures, door seals, the anchor"],
  ["An event deleted, or never recorded", "Sequence gaps; pipes that never clear; the anchor's count"],
  ["The hot copy and the tables drifting apart", "The state print"],
  ["A request to delete personal data", "The vault: forget, and the chain still verifies"],
  ["A real person signing something false", "Not caught: the signature makes them accountable, not right", true],
  ["A dishonest operator signing false events from now on", "Not stopped: narrowed by clearing and key-use logs read outside the team", true],
];
const NUMBERS: [string, string, string][] = [
  ["86–101", "B / event", "packed, by how much the bodies hold; JSON takes 456. 64 bytes are the signature"],
  ["1.07M", "hashes / s", "BLAKE3 on 100-byte events, plain JavaScript, one core"],
  ["4.5–5.6k", "appends / s", "each one signed by its device and checked, one core"],
  ["1.1–1.25", "s", "to replay and verify 5,000 events, every signature included"],
  ["10", "siblings", "prove one event in a 1,000-event block: 160 bytes"],
  ["16", "bytes", "for a fingerprint, and for the state of every balance"],
];
const FILES: [string, string][] = [
  ["ledger.ts", "Streams, blocks, the mesh, moves, clearing, verify, proofs, packing"],
  ["blake3.ts", "BLAKE3, with keyed and derive_key modes"],
  ["bytes.ts", "Canonical encoding"],
  ["merkle.ts", "RFC 6962 tree and audit paths"],
  ["lthash.ts", "LtHash16, the state print"],
  ["keys.ts", "ECDSA P-256 signers, non-extractable"],
  ["vault.ts", "Salted commitments and erasure"],
  ["SPEC.md", "The format, byte for byte"],
  ["README.md", "How it works, the threat model, production"],
  ["postgres.sql · redis.lua", "The stores' reference shapes"],
];

export interface Options {
  version?: string;
  /** The changelog's text (the artifact carries it), or where to fetch it (the portal). */
  changelog?: string;
  logUrl?: string;
}

export function mountBabychain(host: HTMLElement, opts: Options = {}): () => void {
  const { frame, stop: stopVvv } = mountVvv(host, { fit: "short", radius: 28, gutter: 6, className: "bc-frame" });
  const page = document.createElement("main");
  page.className = "bc";
  frame.appendChild(page);
  const figs = figures();

  page.innerHTML = `
    <section class="bc-panel bc-hero">
      <div class="bc-hero-top"><p class="bc-label"><b>AD</b> · Babychain</p><p class="bc-label">BLAKE3 · P-256 · RFC 6962</p></div>
      <div class="bc-face">
        <button class="bc-cubo" type="button" aria-expanded="false" aria-controls="bc-dia" aria-label="Sr. Cubo: show how it works"></button>
        <h1 class="bc-title">Babychain</h1>
        <p class="bc-line">A history that can only grow, where every record proves where it came from.</p>
        <p class="bc-label bc-hint"><i></i><span>Tap Sr. Cubo for the diagram</span></p>
      </div>
      <div class="bc-dia" id="bc-dia" hidden><div class="bc-dia-in">
        ${figs
          .map(
            (f) => `<figure class="bc-fig bc-up">
          <div class="bc-fig-h"><span class="bc-fig-n">${f.n}</span><span class="bc-fig-t">${f.title}</span></div>
          ${f.svg}
          <figcaption>${f.text}</figcaption>
        </figure>`,
          )
          .join("")}
        <button class="bc-fold bc-up" type="button">${FOLD}Fold the diagram</button>
      </div></div>
    </section>

    <section class="bc-panel bc-live"></section>

    <section class="bc-panel">
      <p class="bc-label"><b>Why</b> · not a blockchain</p>
      <h2 class="bc-h2">The useful half, made cheap</h2>
      <p class="bc-p">A blockchain's one real job is letting parties who don't trust each other agree on one history with no referee. Consensus is what makes rewriting the past impossible rather than merely visible, and it's where almost all the cost lives. With one owner, consensus is theatre: the owner could still rewrite everything, and you'd have a slow database.</p>
      <p class="bc-p">Babychain keeps the hash, the chain and the block, drops the consensus, and adds what one owner actually needs: <b>signatures</b> for who, <b>accounting</b> for what's missing, and an <b>anchor</b> outside for when.</p>
      <div class="bc-rows">
        <div class="bc-row head"><span>Blockchain</span><span>Babychain</span></div>
        ${WHY.map(([a, b]) => `<div class="bc-row"><span>${a}</span><span>${b}</span></div>`).join("")}
      </div>
    </section>

    <section class="bc-panel">
      <p class="bc-label"><b>Threat model</b> · honestly</p>
      <h2 class="bc-h2">No one tampers silently</h2>
      <p class="bc-p">Against its own people the realistic goal isn't that no one <i>can</i> tamper, but that no one can do it <b>silently</b>. That comes from separating roles as much as from cryptography: whoever writes the system shouldn't be the only one who can verify it.</p>
      <div class="bc-rows">
        <div class="bc-row head"><span>Threat</span><span>Caught by</span></div>
        ${THREATS.map(([a, b, no]) => `<div class="bc-row"><span>${a}</span><span${no ? ' class="no"' : ""}>${b}</span></div>`).join("")}
      </div>
    </section>

    <section class="bc-panel">
      <p class="bc-label"><b>Numbers</b> · measured, not promised</p>
      <div class="bc-reads" style="margin-top:12px">
        ${NUMBERS.map(([v, u, what]) => `<div class="bc-read"><p class="bc-read-v">${v} <span class="bc-label">${u}</span></p><p class="bc-p" style="font-size:12px;margin-top:6px">${what}</p></div>`).join("")}
      </div>
    </section>

    <section class="bc-panel bc-src">
      <p class="bc-label"><b>Code</b> · lib/babychain</p>
      <h2 class="bc-h2">TypeScript, no dependencies</h2>
      <p class="bc-p">Runs in browsers and in Node 20+. In production the same format sits on Redis (hot: heads, balances, the open block) and Postgres (cold: every event and block, append-only), sealed by a key in a hardware module.</p>
      <div class="bc-code">${FILES.map(([f, w]) => `<div class="bc-file"><code>${f}</code><span>${w}</span></div>`).join("")}</div>
      <div class="bc-cmd">npm i --no-save esbuild@0.24.2
node scripts/babychain/test.mjs</div>
      <a class="bc-link" href="${CODE}" target="_blank" rel="noopener">Read the code ${ARROW}</a>
      <div class="bc-foot"><p class="bc-label">magi0s · ad/babychain</p><button class="bc-ver" type="button" aria-label="Changes">${opts.version ? `v${opts.version}` : ""}</button></div>
    </section>`;

  // ---- Sr. Cubo, and the diagram he opens
  const hero = page.querySelector(".bc-hero") as HTMLElement;
  const btn = page.querySelector(".bc-cubo") as HTMLButtonElement;
  const dia = page.querySelector(".bc-dia") as HTMLElement;
  const hint = page.querySelector(".bc-hint span") as HTMLElement;
  const ups = [...dia.querySelectorAll<HTMLElement>(".bc-up")];
  const cubo = makeCubo(document, { u: 4 });
  btn.appendChild(cubo.el);
  cubo.idle(true);
  let open = false;
  let anim: { stop: () => void } | null = null;

  function openDiagram() {
    open = true;
    hero.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-label", "Sr. Cubo: fold the diagram");
    hint.textContent = "Tap Sr. Cubo again to fold it";
    cubo.clack(3, "happy");
    haptic.select();
    dia.hidden = false;
    ups.forEach((u) => {
      u.classList.remove("on", "off");
      u.style.transitionDelay = "";
    });
    const h = dia.scrollHeight;
    anim?.stop();
    dia.style.height = "0px";
    anim = animate(dia, { height: [0, h] }, { ...springs.settling, onComplete: () => (dia.style.height = "") });
    // upr: down the page, one piece after another, as the panel grows past them
    ups.forEach((u, i) => {
      u.style.transitionDelay = `${80 + Math.min(i, 3) * 90 + Math.max(0, i - 3) * 40}ms`;
      requestAnimationFrame(() => requestAnimationFrame(() => u.classList.add("on")));
    });
  }
  function foldDiagram() {
    open = false;
    hero.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Sr. Cubo: show how it works");
    hint.textContent = "Tap Sr. Cubo for the diagram";
    cubo.clack(2, "smile");
    haptic.select();
    ups.forEach((u) => u.classList.add("off"));
    // the fold starts from wherever the reader is: the page glides back to Sr. Cubo as the panel closes
    if (frame.scrollTop > 0) frame.scrollTo({ top: 0, behavior: "smooth" });
    const h = dia.getBoundingClientRect().height;
    anim?.stop();
    anim = animate(dia, { height: [h, 0] }, {
      ...springs.shrinking,
      delay: 0.12,
      onComplete: () => {
        if (open) return;
        dia.hidden = true;
        dia.style.height = "";
        ups.forEach((u) => u.classList.remove("on", "off"));
      },
    });
  }
  btn.addEventListener("click", () => (open ? foldDiagram() : openDiagram()));
  page.querySelector(".bc-fold")!.addEventListener("click", foldDiagram);

  // ---- the live chain
  const stopDemo = mountDemo(page.querySelector(".bc-live") as HTMLElement);

  // ---- the version, and the list of changes
  const log = changeLog(host, { changelog: opts.changelog, logUrl: opts.logUrl });
  page.querySelector(".bc-ver")!.addEventListener("click", () => {
    haptic.select();
    log.open();
  });

  return () => {
    anim?.stop();
    stopDemo();
    cubo.dispose();
    log.dispose();
    stopVvv();
    host.replaceChildren();
  };
}
