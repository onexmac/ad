// The live panel: a real Babychain, running in the page. Three enrolled devices move material through orders
// (requested, approved, bought, received, installed); blocks seal on their own; every few blocks the head is anchored.
// Tap a square to see the event and check its proof. "Edit a row" and "Rebuild the chain" attack a copy, the kind
// anyone with database access could take, and show what verify() finds against the anchors. It runs Babychain Mini.
import { Babychain, blockFingerprint, createSigner, eventFingerprint, hex, isKeyMoment, leafOf, merkle, verifyProof, type Block, type Event, type Signer, type Value } from "@/lib/babychain-mini";
import { haptic } from "@/lib/histok/haptic";

const BLOCK_MS = 1500;   // production seals every ~100 ms; slowed down here so a person can watch
const TICK_MS = 430;
const ANCHOR_EVERY = 4;  // production anchors once a day
const CAP = 420;         // events, then it rests: verify() replays everything, and this is a phone

const MATERIALS = [
  { name: "rebar #3", unit: "kg", qty: [600, 2400], price: 640 },
  { name: "cement", unit: "bag", qty: [40, 160], price: 7400 },
  { name: "block 15", unit: "pc", qty: [300, 1200], price: 520 },
];
const STEPS = ["requested", "approved", "bought", "received", "installed"] as const;
/** The steps that commit something: the device signs these, and each signature locks its stream up to it. */
const KEY_MOMENTS = new Set<string>(["approved", "bought", "installed"]);

interface Order {
  no: number;
  mat: (typeof MATERIALS)[number];
  qty: number;
  site: number;
  step: number;
  last: Uint8Array | null;
}

const ICON_OK = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5L5 9.5L10 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>`;
const ICON_NO = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3L9 9M9 3L3 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></svg>`;
const ICON_PLAY = `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1L9 5L2 9Z" fill="currentColor"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1H4V9H2ZM6 1H8V9H6Z" fill="currentColor"/></svg>`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const short = (b: Uint8Array | string, n = 12) => (typeof b === "string" ? b : hex(b)).slice(0, n) + "…";
const fmt = (x: number) => x.toLocaleString("en-US");
const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

export function mountDemo(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="bc-live-h"><span class="bc-label"><i class="bc-dot"></i><b>Live</b> · running in this page</span></div>
    <h2 class="bc-h2">A real Babychain</h2>
    <p class="bc-p">Not an animation: the library itself, in your browser. Three enrolled devices move material through orders, and every square is an event. The ones with a light centre are key moments (approved, bought, installed): the device signs those, and each signature locks its order up to that point. A block seals every 1.5 seconds (in production, every 100 ms), and every ${ANCHOR_EVERY} blocks the head is anchored (green). Tap a square to check its proof.</p>
    <div class="bc-strip"><div class="bc-cols"></div></div>
    <div class="bc-legend">
      <span><i style="background:var(--ink)"></i>Order</span>
      <span><i class="sig" style="background-color:var(--ink)"></i>Key moment</span>
      <span><i style="background:var(--signal);border-color:var(--signal-deep)"></i>Site</span>
      <span><i style="border-color:var(--ink-faint)"></i>Keys</span>
      <span><i style="border-color:var(--ink-faint);background:var(--hair)"></i>Genesis</span>
    </div>
    <div class="bc-keys">
      <button class="bc-key go" type="button" data-k="run"></button>
      <button class="bc-key" type="button" data-k="reset">Start over</button>
    </div>
    <div class="bc-reads">
      <div class="bc-read"><p class="bc-label">Height</p><p class="bc-read-v" data-r="height">0</p></div>
      <div class="bc-read"><p class="bc-label">Events</p><p class="bc-read-v" data-r="events">0</p></div>
      <div class="bc-read wide"><p class="bc-label">Head · what this Babychain is</p><p class="bc-read-v hex" data-r="head">…</p></div>
      <div class="bc-read"><p class="bc-label">Verified</p><p class="bc-read-v" data-r="ok">…</p></div>
      <div class="bc-read"><p class="bc-label">Anchors</p><p class="bc-read-v" data-r="anchors">0</p></div>
      <div class="bc-read"><p class="bc-label">Key moments</p><p class="bc-read-v" data-r="keys">0</p></div>
      <div class="bc-read"><p class="bc-label">Awaiting one</p><p class="bc-read-v" data-r="unvouched">0</p></div>
      <div class="bc-read wide"><p class="bc-label">Most built on · what would break if it changed</p><p class="bc-read-v" data-r="strong">…</p></div>
    </div>
    <div class="bc-box bc-insp" hidden></div>
    <h2 class="bc-h2" style="margin-top:26px">Try to fool it</h2>
    <p class="bc-p">Both attacks work on a copy, the way anyone with database access would get one. The original keeps running.</p>
    <div class="bc-keys">
      <button class="bc-key warn" type="button" data-k="edit" disabled>Edit a row</button>
      <button class="bc-key warn" type="button" data-k="rebuild" disabled>Rebuild the chain</button>
    </div>
    <div class="bc-box bc-fork" hidden></div>`;

  const $ = <T extends HTMLElement>(s: string) => root.querySelector(s) as T;
  const cols = $(".bc-cols"), strip = $(".bc-strip"), insp = $(".bc-insp"), forkBox = $(".bc-fork");
  const run = $<HTMLButtonElement>('[data-k="run"]'), edit = $<HTMLButtonElement>('[data-k="edit"]'), rebuild = $<HTMLButtonElement>('[data-k="rebuild"]');
  const read = (k: string) => $(`[data-r="${k}"]`);

  let chain: Babychain;
  let door: Signer;
  let devices: { site: Signer; store: Signer; office: Signer };
  const labels = new Map<string, string>();
  let orders: Order[] = [];
  let nextOrder = 142;
  let anchors = new Map<number, string>();
  let running = false;
  let gen = 0; // bumps on every start over, so stale callbacks of an old chain do nothing
  let tick: ReturnType<typeof setInterval> | null = null;
  let openCol: HTMLElement | null = null;
  const colsByHeight = new Map<number, HTMLElement>();
  const squares = new Map<string, HTMLButtonElement>();
  let selected: string | null = null;
  let verifying = false, verifyAgain = false;

  function column(): HTMLElement {
    if (openCol) return openCol;
    const c = document.createElement("div");
    c.className = "bc-col";
    c.innerHTML = `<span class="bc-col-n">…</span><span class="bc-col-cap"></span>`;
    cols.appendChild(c);
    openCol = c;
    return c;
  }
  function kindClass(e: Event) {
    if (e.stream.startsWith("order/")) return "k-order";
    if (e.stream.startsWith("site/")) return "k-site";
    if (e.stream === "keys") return "k-keys";
    return "k-chain";
  }
  function square(e: Event) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `bc-ev ${kindClass(e)}${isKeyMoment(e) && e.stream !== "keys" && e.stream !== "babychain" ? " sig" : ""}`;
    b.dataset.fp = hex(e.fp);
    b.setAttribute("aria-label", `${e.stream} #${e.seq}, ${e.kind}`);
    column().appendChild(b);
    squares.set(b.dataset.fp, b);
    const near = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 60;
    if (near) requestAnimationFrame(() => strip.scrollTo({ left: strip.scrollWidth, behavior: "smooth" }));
  }
  function sealed(b: Block, g: number) {
    if (g !== gen || colsByHeight.has(b.height)) return;
    const c = openCol ?? column();
    openCol = null;
    colsByHeight.set(b.height, c);
    c.classList.add("sealed");
    (c.querySelector(".bc-col-n") as HTMLElement).textContent = String(b.height);
    if (b.height > 0 && b.height % ANCHOR_EVERY === 0) {
      anchors.set(b.height, hex(b.fp));
      c.classList.add("anchored");
    }
    readouts();
    check();
    if (selected) inspect(selected, false);
  }
  async function append(device: Signer, d: Parameters<Babychain["append"]>[1]) {
    const g = gen;
    const r = await chain.append(device, d);
    if (g !== gen) return r;
    square(r.event);
    r.sealed.then((b) => sealed(b, g));
    readouts();
    return r;
  }

  async function start() {
    const g = ++gen;
    stop();
    cols.replaceChildren();
    colsByHeight.clear();
    squares.clear();
    openCol = null;
    selected = null;
    insp.hidden = true;
    forkBox.hidden = true;
    anchors = new Map();
    orders = [];
    nextOrder = 142;
    labels.clear();
    door = await createSigner();
    labels.set(door.id, "the door (the service)");
    chain = await Babychain.create("demo", door, { blockEvery: BLOCK_MS });
    if (g !== gen) return;
    for (const e of chain.log) square(e);
    sealed(chain.blocks[0], g);
    devices = { site: await createSigner(), store: await createSigner(), office: await createSigner() };
    const names = { site: "site phone", store: "warehouse tablet", office: "office laptop" };
    for (const k of ["site", "store", "office"] as const) {
      labels.set(devices[k].id, names[k]);
      if (g !== gen) return;
      await enroll(devices[k], names[k]);
    }
    if (g !== gen) return; // started over, or the page left, while the last key was being enrolled
    play(true);
  }

  /** A device's key is enrolled by an event the door signs (enroll), shown like any other. */
  async function enroll(device: Signer, label: string) {
    const g = gen;
    const r = await chain.enroll(device, label);
    if (g !== gen) return;
    square(r.event);
    r.sealed.then((b) => sealed(b, g));
    readouts();
  }

  async function step() {
    if (chain.log.length >= CAP) {
      play(false);
      run.disabled = true;
      run.innerHTML = `${ICON_PAUSE}Rests at ${CAP} events`;
      return;
    }
    if (orders.length < 3 || (orders.length < 5 && Math.random() < 0.15)) {
      const mat = MATERIALS[rand(0, MATERIALS.length - 1)];
      orders.push({ no: nextOrder++, mat, qty: Math.round(rand(mat.qty[0], mat.qty[1]) / 10) * 10, site: rand(3, 9), step: 0, last: null });
    }
    const o = orders[rand(0, Math.max(0, orders.length - 1))];
    if (!o) return;
    const kind = STEPS[o.step];
    const links = o.last ? [o.last] : [];
    const stream = kind === "installed" ? `site/${o.site}` : `order/0${o.no}`;
    const who = kind === "requested" || kind === "installed" ? devices.site : kind === "received" ? devices.store : devices.office;
    const body: { [k: string]: Value } =
      kind === "requested" ? { material: o.mat.name, qty: o.qty, unit: o.mat.unit, site: o.site, order: o.no }
      : kind === "bought" ? { price: o.qty * o.mat.price * 100 }
      : kind === "received" ? { qty: o.qty, unit: o.mat.unit }
      : kind === "installed" ? { order: o.no, qty: o.qty, unit: o.mat.unit }
      : {};
    const g = gen;
    const r = await append(who, { stream, kind: `material.${kind}`, body, links, sign: KEY_MOMENTS.has(kind) });
    if (g !== gen) return;
    o.last = r.event.fp;
    if (++o.step === STEPS.length) orders = orders.filter((x) => x !== o);
  }

  let busy = false;
  function play(on: boolean) {
    running = on;
    root.classList.toggle("running", on);
    run.innerHTML = on ? `${ICON_PAUSE}Pause` : `${ICON_PLAY}Run`;
    if (tick) clearInterval(tick);
    tick = null;
    if (on)
      tick = setInterval(() => {
        if (busy) return;
        busy = true;
        step().finally(() => (busy = false));
      }, TICK_MS);
  }
  function stop() {
    if (tick) clearInterval(tick);
    tick = null;
    running = false;
    run.disabled = false;
  }

  function readouts() {
    if (!chain) return;
    read("height").textContent = fmt(chain.blocks.length - 1);
    read("events").textContent = fmt(chain.log.length);
    read("head").textContent = chain.head;
    read("anchors").textContent = fmt(anchors.size);
    read("keys").textContent = fmt(chain.log.filter((e) => isKeyMoment(e) && e.stream.startsWith("order/") || isKeyMoment(e) && e.stream.startsWith("site/")).length);
    edit.disabled = rebuild.disabled = anchors.size === 0;
  }
  async function check() {
    if (verifying) return void (verifyAgain = true);
    verifying = true;
    const g = gen;
    const rep = await chain.verify(anchors);
    verifying = false;
    if (g !== gen) return;
    const v = read("ok");
    v.textContent = rep.ok ? `OK · ${fmt(rep.signatures)} sig` : "BROKEN";
    v.className = "bc-read-v " + (rep.ok ? "ok" : "bad");
    read("unvouched").textContent = fmt(rep.unvouched);
    strongest();
    if (verifyAgain) {
      verifyAgain = false;
      check();
    }
  }

  /** The record the most others rest on: the mesh making old records harder to change as the chain grows. */
  function strongest() {
    let best: Event | null = null;
    let most = 0;
    for (const e of chain.log) {
      if (!e.stream.startsWith("order/") && !e.stream.startsWith("site/")) continue;
      const n = chain.dependents(e.fp).length;
      if (n > most) [best, most] = [e, n];
    }
    read("strong").textContent = best ? `${best.stream} #${best.seq} · ${best.kind.replace("material.", "")} · ${fmt(most)} rest on it` : "…";
  }

  // ---- the inspector
  async function inspect(fp: string, fromTap = true) {
    const e = chain.get(fp);
    if (!e) return;
    if (fromTap) haptic.select();
    for (const b of squares.values()) b.classList.remove("on", "lin");
    selected = fp;
    squares.get(fp)?.classList.add("on");
    const lineage = chain.lineage(e.fp).slice(1);
    for (const l of lineage) squares.get(hex(l.fp))?.classList.add("lin");
    const deps = chain.dependents(e.fp);
    const ref = (f: Uint8Array) => {
      const t = chain.get(f);
      return t ? `${t.stream} #${t.seq}` : short(f);
    };
    const fields = Object.entries(e.body)
      .filter(([, v]) => typeof v === "number" || typeof v === "string")
      .map(([k, v]) => `${k} ${k === "price" ? `${fmt((v as number) / 100)} CRC` : typeof v === "number" ? fmt(v) : v}`);
    let proof = `<p class="bc-more">Its block is still open: it gets a proof once it's sealed, in under ${BLOCK_MS / 1000} s.</p>`;
    if (e.block >= 0) {
      const p = chain.prove(e.fp);
      const res = await verifyProof(p, chain.doorKey);
      if (selected !== fp) return;
      proof =
        `<p class="bc-label" style="margin-top:14px"><b>Proof</b> · ${p.siblings.length} sibling${p.siblings.length === 1 ? "" : "s"} for a block of ${p.size}, checked here, offline</p>` +
        `<ul class="bc-steps">${res.steps.map((s) => `<li class="${s.ok ? "ok" : "bad"}">${s.ok ? ICON_OK : ICON_NO}${esc(s.step)}</li>`).join("")}</ul>`;
    }
    insp.hidden = false;
    insp.innerHTML =
      `<p class="bc-label"><b>${esc(e.stream)} #${e.seq}</b> · ${esc(e.kind)}</p>` +
      `<dl class="bc-kv">` +
      (isKeyMoment(e)
        ? `<dt>Signed</dt><dd>${esc(labels.get(e.actor) ?? e.actor)} · ${e.actor} · a key moment: it locks everything before it in ${esc(e.stream)}</dd>`
        : `<dt>Sent by</dt><dd>${esc(labels.get(e.actor) ?? e.actor)} · not signed: routine</dd>` +
          `<dt>Vouched</dt><dd>${(() => {
            const v = chain.voucher(e.fp);
            return v ? `by the key moment after it, #${v.seq} ${esc(v.kind.replace("material.", ""))}` : "no key moment after it yet: the door's seal stands for it";
          })()}</dd>`) +
      `<dt>fp</dt><dd>${hex(e.fp)}</dd>` +
      `<dt>prev</dt><dd>${e.seq ? `${hex(e.prev)} (#${e.seq - 1})` : "none: first in its stream"}</dd>` +
      (e.links.length ? `<dt>links</dt><dd>${e.links.map(ref).map(esc).join(", ")}</dd>` : "") +
      (fields.length ? `<dt>body</dt><dd>${fields.map(esc).join("<br>")}</dd>` : "") +
      `<dt>block</dt><dd>${e.block >= 0 ? `#${e.block}, leaf ${e.index}` : "open"}</dd>` +
      `<dt>mesh</dt><dd>rests on ${lineage.length} (green) · ${deps.length} would break if it changed</dd>` +
      `</dl>` +
      proof;
  }
  cols.addEventListener("click", (ev) => {
    const b = (ev.target as HTMLElement).closest(".bc-ev") as HTMLButtonElement | null;
    if (b?.dataset.fp) inspect(b.dataset.fp);
  });

  // ---- the attacks, on a copy
  function target(copy: Babychain): Event | undefined {
    const last = Math.max(...anchors.keys());
    // a routine request under the anchor with a key moment after it, so the attack shows what that signature locks;
    // else the first purchase under the anchor
    const under = (e: Event) => e.block > 0 && e.block <= last;
    return (
      copy.log.find((e) => e.kind === "material.requested" && under(e) && copy.voucher(e.fp) && under(copy.voucher(e.fp)!)) ??
      copy.log.find((e) => e.kind === "material.bought" && under(e))
    );
  }
  async function attack(rebuildAll: boolean) {
    haptic.select();
    const copy = chain.copy();
    const e = target(copy);
    if (!e) return;
    const field = typeof e.body.price === "number" ? "price" : "qty";
    const was = e.body[field] as number;
    const now = was + (field === "price" ? 100_000_00 : 100);
    e.body[field] = now;
    if (rebuildAll) {
      // what an attacker with the database can do: recompute every fingerprint after the edit, every prev, every
      // link, every root, every block. Not the signatures: those need keys they don't have.
      const after = (x: Event) => x.block > e.block || (x.block === e.block && x.index >= e.index);
      const byFp = new Map(copy.log.map((x) => [hex(x.fp), x]));
      const heads = new Map<string, Event>();
      for (const x of copy.log) {
        if (after(x)) {
          const before = heads.get(x.stream);
          if (before) x.prev = before.fp;
          x.links = x.links.map((l) => byFp.get(hex(l))!.fp);
          x.fp = eventFingerprint(x);
        }
        heads.set(x.stream, x);
      }
      for (const b of copy.blocks.slice(e.block)) {
        b.root = merkle.root(copy.log.filter((x) => x.block === b.height).map(leafOf));
        if (b.height > 0) b.prev = copy.blocks[b.height - 1].fp;
        b.fp = blockFingerprint(b);
      }
    }
    const rep = await copy.verify(anchors);
    const orig = await chain.verify(anchors);
    haptic.error();
    // group the breaks by what broke
    const groups = new Map<string, { n: number; where: string; first: number }>();
    for (const b of rep.breaks) {
      const g = groups.get(b.what) ?? { n: 0, where: b.where, first: b.height };
      g.n++;
      groups.set(b.what, g);
    }
    const unit = (w: string, k: number) => (w === "event" ? (k === 1 ? "event" : "events") : k === 1 ? "block" : "blocks");
    const items = [...groups].map(([what, g]) => `<li><b>${g.n} ${unit(g.where, g.n)}</b> from #${g.first}: ${esc(what)}</li>`);
    const fork = rep.breaks.length ? Math.min(...rep.breaks.map((b) => b.height)) : -1;
    forkBox.hidden = false;
    forkBox.classList.toggle("clean", rep.ok);
    const amount = field === "price" ? `${fmt(was / 100)} → ${fmt(now / 100)} CRC` : `${fmt(was)} → ${fmt(now)} ${e.body.unit ?? ""}`;
    forkBox.innerHTML =
      `<p class="bc-label"><b>${rebuildAll ? "Edit, then rebuild every fingerprint" : "Edit one row by hand"}</b> · ${esc(e.stream)} #${e.seq}, ${amount}</p>` +
      `<p class="bc-fork-h">${rep.ok ? "Still verifies" : `A different Babychain from block #${fork}`}</p>` +
      `<ul class="bc-breaks">${items.join("")}</ul>` +
      `<dl class="bc-kv"><dt>copy</dt><dd>${short(copy.head, 24)}${copy.head === chain.head ? "<br>the same head, no longer earned: its rows don't give it" : ""}</dd><dt>original</dt><dd>${short(chain.head, 24)}<br>${orig.ok ? "verifies" : "broken"}</dd></dl>` +
      (rebuildAll
        ? `<p class="bc-more">Every fingerprint in the copy checks out against itself. What it can't redo are the signatures: ${isKeyMoment(e) ? "the device's on this event" : "this request was routine, but the key moment after it signed for everything before it"}, the door's seals and the anchored head.</p>`
        : `<p class="bc-more">The edited row no longer matches its fingerprint, so its block, and every block after, isn't this Babychain's.</p>`);
    requestAnimationFrame(() => forkBox.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  run.addEventListener("click", () => {
    haptic.select();
    play(!running);
  });
  $('[data-k="reset"]').addEventListener("click", () => {
    haptic.select();
    start();
  });
  edit.addEventListener("click", () => attack(false));
  rebuild.addEventListener("click", () => attack(true));

  start();
  // a page that isn't seen doesn't need to keep sealing
  const vis = () => {
    if (document.hidden && running) {
      play(false);
      root.dataset.resume = "1";
    } else if (!document.hidden && root.dataset.resume) {
      delete root.dataset.resume;
      play(true);
    }
  };
  document.addEventListener("visibilitychange", vis);
  return () => {
    gen++;
    stop();
    document.removeEventListener("visibilitychange", vis);
  };
}
