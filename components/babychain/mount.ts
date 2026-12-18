// Babychain's page, in plain DOM so the portal and the Claude artifact run the same code: a vvs frame, Sr. Cubo on
// the first panel with the diagram of how it works already open (a tap on him folds it, the same panel shrinking),
// the live chain, the documents, and the code. It runs Babychain Mini (lib/babychain-mini); the full Babychain is
// private.
import { animate } from "motion";
import { makeCubo } from "@/lib/axis-cube/cubo.js";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import { mountVvv } from "@/components/vvv/plain";
import { figures } from "./figures";
import { mountDemo } from "./demo";
import { changeLog } from "./log";

const CODE = "https://github.com/onexmac/nerv/tree/main/lib/babychain-mini";
const ARROW = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9L9 3M4 3H9V8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;
const FOLD = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 8L6 4L10 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const WHY: [string, string][] = [
  ["One global chain; every write waits for the last", "One chain per record; records append in parallel"],
  ["A block is a puzzle strangers race to solve", "A block is a timer: what arrived in the last 100 ms, under one root"],
  ["Consensus makes rewriting impossible", "Signatures, seals and anchors make rewriting visible"],
];
/** [what it does, what it's for, where it runs: Mini on this page, or the private full Babychain] */
const FEATURES: [string, string, "Mini" | "Full"][] = [
  ["Tamper evidence: edit a row and its block stops verifying", "No one changes history silently, not even whoever runs the database", "Mini"],
  ["Key moments: devices sign approvals, purchases, installs", "Who committed what, with one signature locking everything before it; routine writes pay nothing", "Mini"],
  ["Provable order, in every stream and across blocks", "Show the approval came before the purchase, not after", "Mini"],
  ["Since when: every record sealed in a timed block, held by the next anchor", "Know when a record or a whole new feature began; backfilled data shows when it was really written", "Mini"],
  ["One record, its own proof: a few hundred bytes, checked offline", "Show a bank, BANHVI or a buyer one record without opening the database", "Mini"],
  ["The mesh: records name what they were built from", "Trace any number to its sources; old records get harder to change over time", "Mini"],
  ["Missing records show: gaps in a stream's numbering", "A deleted event can't hide", "Mini"],
  ["Double entry with transit accounts that must clear", "Materials and money reconcile themselves; a pipe that won't empty says what's missing or late", "Full"],
  ["State print: every balance in 16 bytes", "Two copies compared in one step: run Business Central and the new system side by side", "Full"],
  ["The vault: personal data beside the chain, erasable", "The right to deletion (Ley 8968) without breaking the history", "Full"],
  ["Retries: the same request twice is recorded once", "No double posting when a phone loses signal mid-save", "Full"],
  ["Packing: 61 bytes an event with key moments, against 456 as JSON", "Years of history in little space, verified on load", "Full"],
];
const THREATS: [string, string, boolean?][] = [
  ["A row edited by hand in the database", "Fingerprints: verify() breaks at that block"],
  ["The chain rebuilt after an edit", "The key moments after it, the door's seals, the anchor"],
  ["An event deleted from the database", "Sequence gaps; its block's root; the anchor"],
  ["A real person signing something false", "Not caught: the signature makes them accountable, not right", true],
  ["A dishonest operator signing false events from now on", "Not stopped: narrowed by key-use logs read outside the team", true],
];
const NUMBERS: [string, string, string][] = [
  ["1.07M", "hashes / s", "BLAKE3 on 100-byte events, plain JavaScript, one core"],
  ["10", "siblings", "prove one event in a 1,000-event block: 160 bytes"],
  ["16", "bytes", "for a fingerprint: an event's, a block's, the head's"],
  ["3 of 5", "signed", "in an order's five steps: each key moment locks everything before it"],
];
const FILES: [string, string][] = [
  ["chain.ts", "Streams, the mesh, blocks, verify, proofs, anchors"],
  ["blake3.ts", "BLAKE3, with keyed and derive_key modes"],
  ["bytes.ts", "Canonical encoding"],
  ["merkle.ts", "RFC 6962 tree and audit paths"],
  ["keys.ts", "ECDSA P-256 signers, non-extractable"],
  ["mini.test.ts", "The tests, with BLAKE3's official vectors"],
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
        <button class="bc-cubo" type="button" aria-expanded="true" aria-controls="bc-dia" aria-label="Sr. Cubo: fold the diagram"></button>
        <h1 class="bc-title">Babychain</h1>
        <p class="bc-line">A history that can only grow, where every record proves where it came from.</p>
        <p class="bc-label bc-hint"><i></i><span>Tap Sr. Cubo to fold the diagram</span></p>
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
      <p class="bc-label"><b>Features</b> · and what they're for</p>
      <h2 class="bc-h2">What it gives a company</h2>
      <p class="bc-p">Four things an ordinary database doesn't: <b>no silent edits</b>, even by whoever runs it; <b>who committed what</b>, signed at the moments that matter; <b>since when</b>, for every record and every new feature; and <b>proof you can hand over</b>, one record at a time, without opening the books. For leaving Business Central, two more: history imported with the date it happened and the date it was recorded, and two systems compared in one step.</p>
      <div class="bc-rows bc-feats">
        <div class="bc-row head"><span>Feature</span><span>What it's for</span></div>
        ${FEATURES.map(([a, b, where]) => `<div class="bc-row"><span>${a}<i class="bc-tag${where === "Full" ? " full" : ""}">${where === "Mini" ? "Mini · live here" : "Full · private"}</i></span><span>${b}</span></div>`).join("")}
      </div>
    </section>

    <section class="bc-panel">
      <p class="bc-label"><b>The mesh</b> · stronger over time</p>
      <h2 class="bc-h2">Old records get harder to change, not easier</h2>
      <p class="bc-p">In most databases an old record is the weakest one: no one looks at it, so a quiet edit goes unseen for years. In Babychain it's the strongest, and it keeps getting stronger. Four things pile up on it:</p>
      <div class="bc-rows">
        <div class="bc-row"><span>Links</span><span>Every record built on it names its fingerprint, and the records built on those name theirs</span></div>
        <div class="bc-row"><span>Its stream</span><span>Every event after it in its stream names the one before</span></div>
        <div class="bc-row"><span>Key moments</span><span>Every signature after it in its stream covers it</span></div>
        <div class="bc-row"><span>Blocks and anchors</span><span>Every block chains to the last, and every day's head goes outside</span></div>
      </div>
      <p class="bc-p">Changing a record means breaking everything that has piled up on it since. A purchase from last year has a year of receipts, installs, payments and anchors resting on it. The more a record is used, the more it's protected: what matters most ends up the best guarded. In the live chain above, <i>Most built on</i> shows the record holding up the most, and it grows as the chain runs.</p>
    </section>

    <section class="bc-panel">
      <p class="bc-label"><b>Why</b> · not a blockchain</p>
      <h2 class="bc-h2">The useful half, made cheap</h2>
      <p class="bc-p">A blockchain's one real job is letting parties who don't trust each other agree on one history with no referee. Consensus is what makes rewriting the past impossible rather than merely visible, and it's where almost all the cost lives. With one owner, consensus is theatre: the owner could still rewrite everything, and you'd have a slow database.</p>
      <p class="bc-p">Babychain keeps the hash, the chain and the block, drops the consensus, and adds what one owner actually needs: <b>signatures</b> for who, and an <b>anchor</b> outside for when.</p>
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
      <p class="bc-label"><b>Code</b> · lib/babychain-mini</p>
      <h2 class="bc-h2">Babychain Mini, in the open</h2>
      <p class="bc-p">This page runs <b>Babychain Mini</b>: the hash, the chain and the mesh, the block, key-moment signatures, proofs and anchors. TypeScript, no dependencies, browsers and Node 20+. It writes the same bytes as the full Babychain, so a Mini chain verifies there unchanged. The full one, with its accounting, the state print, erasable personal data, packing and the production stores, is private.</p>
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

  function openDiagram(fromTap = true) {
    open = true;
    hero.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-label", "Sr. Cubo: fold the diagram");
    hint.textContent = "Tap Sr. Cubo to fold the diagram";
    cubo.clack(3, "happy");
    if (fromTap) haptic.select();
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
  // the page arrives with the diagram open: Sr. Cubo opens it as the page builds
  openDiagram(false);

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
