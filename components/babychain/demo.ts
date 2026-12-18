// The live panel: a real Babychain, running in the page. Three enrolled devices move material through orders
// (requested, approved, bought, received, installed); blocks seal on their own; every few blocks the head is anchored.
// Tap a square to see the event and check its proof. "Edit a row" and "Rebuild the chain" attack a copy, made the
// only way anyone outside could get one (pack, then unpack), and show what verify() finds against the anchors.
import { Babychain, blockFingerprint, createSigner, eventFingerprint, hex, leafOf, merkle, verifyProof, type Block, type Event, type Signer, type Value } from "@/lib/babychain";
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

interface Order {
  no: number;
  mat: (typeof MATERIALS)[number];
  qty: number;
  site: number;
  step: number;
  last: Uint8Array | null;
  /** an order that will sit in a pipe for a while, so clearing has something to show */
  stall: number;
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
    <p class="bc-p">Not an animation: the library itself, in your browser. Three enrolled devices move material through orders, and every square is an event they signed. A block seals every 1.5 seconds (in production, every 100 ms), and every ${ANCHOR_EVERY} blocks the head is anchored (green). Tap a square to check its proof.</p>
    <div class="bc-strip"><div class="bc-cols"></div></div>
    <div class="bc-legend">
      <span><i style="background:var(--ink)"></i>Order</span>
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
      <div class="bc-read wide"><p class="bc-label">State print · every balance, in 16 bytes</p><p class="bc-read-v hex" data-r="state">…</p></div>
      <div class="bc-read"><p class="bc-label">Verified</p><p class="bc-read-v" data-r="ok">…</p></div>
      <div class="bc-read"><p class="bc-label">Open pipes</p><p class="bc-read-v" data-r="pipes">0</p></div>
      <div class="bc-read"><p class="bc-label">Packed</p><p class="bc-read-v" data-r="packed">…</p></div>
      <div class="bc-read"><p class="bc-label">As JSON</p><p class="bc-read-v" data-r="json">…</p></div>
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
    b.className = `bc-ev ${kindClass(e)}`;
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
      orders.push({ no: nextOrder++, mat, qty: Math.round(rand(mat.qty[0], mat.qty[1]) / 10) * 10, site: rand(3, 9), step: 0, last: null, stall: Math.random() < 0.3 ? rand(6, 14) : 0 });
    }
    const ready = orders.filter((o) => !(o.step === 3 && o.stall > 0 && o.stall--));
    const o = ready[rand(0, Math.max(0, ready.length - 1))];
    if (!o) return;
    const kind = STEPS[o.step];
    const u = o.mat.unit;
    const mv = (from: string, to: string, amount = o.qty, unit = u) => ({ from, to, amount, unit });
    const links = o.last ? [o.last] : [];
    const stream = kind === "installed" ? `site/${o.site}` : `order/0${o.no}`;
    const who = kind === "requested" || kind === "installed" ? devices.site : kind === "received" ? devices.store : devices.office;
    const moves =
      kind === "requested" ? [mv("world/supplier", "transit/requested")]
      : kind === "approved" ? [mv("transit/requested", "transit/approved")]
      : kind === "bought" ? [mv("transit/approved", "transit/bought"), mv("bank/main", "world/supplier", o.qty * o.mat.price * 100, "CRC")]
      : kind === "received" ? [mv("transit/bought", "store/1")]
      : [mv("store/1", `site/${o.site}`)];
    const body: { [k: string]: Value } = kind === "requested" ? { material: o.mat.name, site: o.site, order: o.no } : kind === "bought" ? { price: o.qty * o.mat.price * 100 } : kind === "installed" ? { order: o.no } : {};
    const g = gen;
    const r = await append(who, { stream, kind: `material.${kind}`, body, moves, links });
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
    read("state").textContent = hex(chain.statePrint());
    const pipes = chain.openPipes();
    const old = pipes.reduce((a, p) => Math.max(a, p.age), 0);
    const pv = read("pipes");
    pv.textContent = pipes.length ? `${pipes.length} · ${Math.round(old / 1000)} s` : "0";
    pv.className = "bc-read-v" + (pipes.length && old > 8000 ? " bad" : "");
    const sealedN = chain.log.length - chain.pending.length;
    if (sealedN) {
      const bytes = chain.pack().length;
      const json = JSON.stringify(chain.log, (_, v) => (v instanceof Uint8Array ? hex(v) : v)).length + JSON.stringify(chain.blocks, (_, v) => (v instanceof Uint8Array ? hex(v) : v)).length;
      read("packed").textContent = `${Math.round(bytes / sealedN)} B/ev`;
      read("json").textContent = `${Math.round(json / chain.log.length)} B/ev`;
    }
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
    if (verifyAgain) {
      verifyAgain = false;
      check();
    }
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
    const moves = e.moves.map((m) => `${fmt(m.unit === "CRC" ? m.amount / 100 : m.amount)} ${m.unit === "CRC" ? "CRC" : m.unit} · ${m.from} → ${m.to}`);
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
      `<dt>Signed</dt><dd>${esc(labels.get(e.actor) ?? e.actor)} · ${e.actor}</dd>` +
      `<dt>fp</dt><dd>${hex(e.fp)}</dd>` +
      `<dt>prev</dt><dd>${e.seq ? `${hex(e.prev)} (#${e.seq - 1})` : "none: first in its stream"}</dd>` +
      (e.links.length ? `<dt>links</dt><dd>${e.links.map(ref).map(esc).join(", ")}</dd>` : "") +
      (moves.length ? `<dt>moves</dt><dd>${moves.map(esc).join("<br>")}</dd>` : "") +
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
    // the first purchase under the anchor, else the first event with moves under it
    return copy.log.find((e) => e.kind === "material.bought" && e.block > 0 && e.block <= last) ?? copy.log.find((e) => e.moves.length && e.block > 0 && e.block <= last);
  }
  async function attack(rebuildAll: boolean) {
    haptic.select();
    const copy = Babychain.unpack(chain.pack());
    const e = target(copy);
    if (!e) return;
    const m = e.moves[e.moves.length - 1];
    const was = m.amount;
    m.amount = was + (m.unit === "CRC" ? 100_000_00 : 100);
    if (e.body.price !== undefined) e.body.price = m.amount;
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
    const amount = m.unit === "CRC" ? `${fmt(was / 100)} → ${fmt(m.amount / 100)} CRC` : `${fmt(was)} → ${fmt(m.amount)} ${m.unit}`;
    forkBox.innerHTML =
      `<p class="bc-label"><b>${rebuildAll ? "Edit, then rebuild every fingerprint" : "Edit one row by hand"}</b> · ${esc(e.stream)} #${e.seq}, ${amount}</p>` +
      `<p class="bc-fork-h">${rep.ok ? "Still verifies" : `A different Babychain from block #${fork}`}</p>` +
      `<ul class="bc-breaks">${items.join("")}</ul>` +
      `<dl class="bc-kv"><dt>copy</dt><dd>${short(copy.head, 24)}${copy.head === chain.head ? "<br>the same head, no longer earned: its rows don't give it" : ""}</dd><dt>original</dt><dd>${short(chain.head, 24)}<br>${orig.ok ? "verifies" : "broken"}</dd></dl>` +
      (rebuildAll ? `<p class="bc-more">Every fingerprint in the copy checks out against itself. What it can't redo is the devices' signatures, the door's seals and the anchored head.</p>` : `<p class="bc-more">The edited row no longer matches its fingerprint, so its block, and every block after, isn't this Babychain's.</p>`);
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
