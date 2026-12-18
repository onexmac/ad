// Babychain's tests. Run: node scripts/babychain/test.mjs
//
// BLAKE3 is checked against the official test vectors' inputs (bytes i % 251 at the official lengths), with the
// expected outputs in test-vectors.json produced by @noble/hashes 1.5.0, an independently audited implementation
// that is itself tested against the official file; the empty-input values are the official ones.

import { test } from "node:test";
import assert from "node:assert/strict";
import vectors from "./test-vectors.json";
import { blake3, blake3Keyed, blake3Derive } from "./blake3";
import { Writer, Reader, Sealed, encodeValue, decodeValue, hex, concat, MAX_SIGNED } from "./bytes";
import * as merkle from "./merkle";
import { LtHash } from "./lthash";
import { Babychain, createSigner, verifyProof, eventFingerprint, leafOf, blockFingerprint, type Event } from "./ledger";
import { Vault } from "./vault";

const enc = new TextEncoder();
const input = (n: number) => new Uint8Array(n).map((_, i) => i % 251);

test("blake3: official inputs, hash (131-byte XOF), keyed and derive_key", () => {
  const key = enc.encode("whats the Elvish word for friend");
  const ctx = "BLAKE3 2019-12-27 16:29:52 test vectors context";
  for (const [n, h, k, d] of vectors as [number, string, string, string][]) {
    const x = input(n);
    assert.equal(hex(blake3(x, 131)), h, `hash ${n}`);
    assert.equal(hex(blake3(x)), h.slice(0, 64), `default length is the XOF's prefix (${n})`);
    assert.equal(hex(blake3Keyed(key, x)), k, `keyed ${n}`);
    assert.equal(hex(blake3Derive(ctx, x)), d, `derive_key ${n}`);
  }
  assert.equal(hex(blake3(new Uint8Array())), "af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262");
});

test("bytes: varints, zigzag and value trees round-trip, canonically", () => {
  for (const n of [0, 1, 127, 128, 255, 16383, 16384, 2 ** 31, 2 ** 32 + 7, Number.MAX_SAFE_INTEGER]) {
    assert.equal(new Reader(new Writer().uvar(n).done()).uvar(), n);
    const m = Math.min(n, MAX_SIGNED);
    assert.equal(new Reader(new Writer().svar(-m || 0).done()).svar(), -m || 0);
    assert.equal(new Reader(new Writer().svar(m).done()).svar(), m);
  }
  assert.throws(() => new Writer().svar(MAX_SIGNED + 1), /under 2\^52/);
  const v = { b: [1, -2, "tres", true, null, new Uint8Array([4, 5])], a: { z: 0, y: "ñ" }, s: new Sealed(new Uint8Array(16).fill(9)) };
  const back = decodeValue(encodeValue(v)) as typeof v;
  assert.deepEqual(back.b, v.b);
  assert.deepEqual(back.a, v.a);
  assert.deepEqual((back.s as Sealed).commitment, v.s.commitment);
  // same entries, different insertion order: same bytes
  assert.deepEqual(encodeValue({ x: 1, y: 2 }), encodeValue({ y: 2, x: 1 }));
  assert.throws(() => encodeValue(0.1 + 0.2), /integers/);
  assert.throws(() => new Writer().uvar(-1));
  assert.throws(() => new Writer().uvar(2 ** 53));
});

// RFC 6962's recursive definition, to check the bottom-up root against.
function mth(leaves: Uint8Array[]): Uint8Array {
  if (leaves.length === 0) return new Uint8Array(16);
  if (leaves.length === 1) return leaves[0];
  let k = 1;
  while (k * 2 < leaves.length) k *= 2;
  return merkle.node(mth(leaves.slice(0, k)), mth(leaves.slice(k)));
}

test("merkle: matches RFC 6962 for every size up to 70; every path verifies, wrong ones don't", () => {
  for (let n = 1; n <= 70; n++) {
    const leaves = Array.from({ length: n }, (_, i) => merkle.leaf(enc.encode("leaf " + i)));
    const r = merkle.root(leaves);
    assert.deepEqual(r, mth(leaves), `root of ${n}`);
    for (let i = 0; i < n; i++) {
      const p = merkle.path(leaves, i);
      assert.ok(p.length <= Math.ceil(Math.log2(n)) || n === 1);
      assert.ok(merkle.verifyPath(leaves[i], i, n, p, r), `path ${i}/${n}`);
      if (n > 1) {
        assert.ok(!merkle.verifyPath(leaves[(i + 1) % n], i, n, p, r), `wrong leaf ${i}/${n}`);
        const bent = p.map((s, j) => (j === 0 ? merkle.leaf(enc.encode("x")) : s));
        assert.ok(!merkle.verifyPath(leaves[i], i, n, bent, r), `bent path ${i}/${n}`);
      }
    }
  }
  // a leaf can't pass for a node: same bytes, different domains
  const a = merkle.leaf(enc.encode("a")), b = merkle.leaf(enc.encode("b"));
  assert.notDeepEqual(merkle.node(a, b), merkle.leaf(concat(a, b)));
});

test("lthash: order doesn't matter, removal undoes addition, updates equal a rebuild", () => {
  const els = Array.from({ length: 50 }, (_, i) => enc.encode("account " + i));
  const a = new LtHash(), b = new LtHash();
  els.forEach((e) => a.add(e));
  [...els].reverse().forEach((e) => b.add(e));
  assert.ok(a.equals(b));
  els.slice(10).forEach((e) => a.remove(e));
  const c = new LtHash();
  els.slice(0, 10).forEach((e) => c.add(e));
  assert.deepEqual(a.digest(), c.digest());
  els.slice(0, 10).forEach((e) => a.remove(e));
  assert.ok(a.equals(new LtHash()));
});

// A small world: a door, two devices, an order of rebar flowing requested -> approved -> bought -> received -> installed.
async function world() {
  let now = 1_766_000_000_000;
  const clock = () => (now += 7);
  const door = await createSigner();
  const chain = await Babychain.create("adelante", door, { clock });
  const ana = await createSigner();
  const beto = await createSigner();
  await chain.enroll(ana, "Ana's phone");
  await chain.enroll(beto, "Beto's phone");
  await chain.seal();
  const kg = (from: string, to: string, amount: number) => ({ from, to, amount, unit: "kg" });
  const req = await chain.append(ana, { stream: "order/0142", kind: "material.requested", body: { material: "varilla #3", obra: 7 }, moves: [kg("world/supplier", "transit/requested", 1200)] });
  const ok = await chain.append(beto, { stream: "order/0142", kind: "material.approved", moves: [kg("transit/requested", "transit/approved", 1200)], links: [req.event.fp] });
  await chain.seal();
  const bought = await chain.append(beto, { stream: "order/0142", kind: "material.bought", body: { price: 79_500_000 }, moves: [kg("transit/approved", "transit/bought", 1200), { from: "bank/bcr", to: "world/supplier", amount: 79_500_000, unit: "CRC" }], links: [ok.event.fp] });
  const got = await chain.append(ana, { stream: "order/0142", kind: "material.received", moves: [kg("transit/bought", "bodega/sabana", 1200)], links: [bought.event.fp] });
  const used = await chain.append(ana, { stream: "obra/7", kind: "material.installed", body: { where: "losa N1" }, moves: [kg("bodega/sabana", "obra/7", 700)], links: [got.event.fp] });
  await chain.seal();
  return { chain, door, ana, beto, req, ok, bought, got, used, clock };
}

test("ledger: appends, seals and verifies; double entry and clearing hold", async () => {
  const { chain, req, used } = await world();
  const report = await chain.verify();
  assert.deepEqual(report.breaks, []);
  assert.ok(report.ok);
  assert.equal(chain.blocks.length, 4); // genesis, keys, two of work
  assert.equal(chain.balance("obra/7", "kg"), 700);
  assert.equal(chain.balance("bodega/sabana", "kg"), 500);
  assert.equal(chain.balance("world/supplier", "kg"), -1200);
  assert.deepEqual(chain.openPipes(), []); // every pipe emptied: nothing missing
  assert.equal(chain.stream("order/0142").length, 4);
  assert.equal(chain.lineage(used.event.fp).length, 5);
  assert.equal(chain.dependents(req.event.fp).length, 4);
  assert.equal((await req.sealed).height, 2);
});

test("ledger: refuses what doesn't belong", async () => {
  const { chain, ana } = await world();
  const stranger = await createSigner();
  await assert.rejects(chain.append(stranger, { stream: "x", kind: "k" }), /not enrolled/);
  await assert.rejects(chain.append(ana, { stream: "x", kind: "k", links: [new Uint8Array(16)] }), /not in this chain/);
  await assert.rejects(chain.append(ana, { stream: "x", kind: "k", moves: [{ from: "a", to: "b", amount: 1.5, unit: "CRC" }] }), /whole number/);
  await assert.rejects(chain.append(ana, { stream: "x", kind: "k", moves: [{ from: "a", to: "a", amount: 1, unit: "CRC" }] }), /one account to another/);
  await assert.rejects(chain.append(ana, { stream: "order/0142", kind: "k", expect: 2 }), /is at 4, not 2/);
  await chain.append(ana, { stream: "x", kind: "k", body: { n: 1 } }); // and the chain still takes good events
  await chain.seal();
  assert.ok((await chain.verify()).ok);
});

test("ledger: a retry with the same idempotency key appends once", async () => {
  const { chain, ana } = await world();
  const draft = { stream: "order/0150", kind: "material.requested", moves: [{ from: "world/supplier", to: "transit/requested", amount: 50, unit: "kg" }], idempotencyKey: "req-7f3a" };
  const first = await chain.append(ana, draft);
  const again = await chain.append(ana, { ...draft, moves: draft.moves.map((m) => ({ ...m })) });
  assert.equal(again.event, first.event);
  assert.equal(chain.stream("order/0150").length, 1);
  assert.equal(chain.balance("transit/requested", "kg"), 50);
  await assert.rejects(chain.append(ana, { ...draft, moves: [{ ...draft.moves[0], amount: 51 }] }), /different event/);
});

test("ledger: an open pipe shows what's missing, with its age", async () => {
  const { chain, ana } = await world();
  await chain.append(ana, { stream: "order/0143", kind: "material.requested", moves: [{ from: "world/supplier", to: "transit/requested", amount: 300, unit: "kg" }] });
  const open = chain.openPipes();
  assert.equal(open.length, 1);
  assert.equal(open[0].account, "transit/requested");
  assert.equal(open[0].balance, 300);
  assert.ok(open[0].age > 0);
});

test("tamper by hand: the copy stops verifying from that block on", async () => {
  const { chain, bought } = await world();
  const anchor = new Map([[chain.blocks.length - 1, chain.head]]);
  (bought.event.body as { price: number }).price = 59_500_000; // someone edits the database
  const report = await chain.verify(anchor);
  assert.ok(!report.ok);
  assert.equal(report.breaks[0].height, 3);
  assert.match(report.breaks[0].what, /no longer match its fingerprint/);
});

test("tamper and rebuild: fingerprints redone, but the signatures and the anchor give it away", async () => {
  const { chain, bought } = await world();
  const anchor = new Map([[chain.blocks.length - 1, chain.head]]);
  const e = bought.event;
  e.moves[1].amount = 59_500_000;
  e.moves[1].to = "world/elsewhere";
  // The attacker recomputes everything they can: every fingerprint from here on, every prev, every root, every block.
  const after = (x: Event) => x.block > e.block || (x.block === e.block && x.index >= e.index);
  const streams = new Map<string, Event>();
  const renamed = new Map<string, Event>(chain.log.map((x) => [hex(x.fp), x]));
  for (const x of chain.log) {
    if (after(x)) {
      const before = streams.get(x.stream);
      if (before) x.prev = before.fp;
      x.links = x.links.map((l) => renamed.get(hex(l))!.fp);
      x.fp = eventFingerprint(x);
    }
    streams.set(x.stream, x);
  }
  for (const b of chain.blocks.slice(e.block)) {
    b.root = merkle.root(chain.log.filter((x) => x.block === b.height).map(leafOf));
    if (b.height > 0) b.prev = chain.blocks[b.height - 1].fp;
    b.fp = blockFingerprint(b);
  }
  const report = await chain.verify(anchor);
  assert.ok(!report.ok);
  const whats = report.breaks.map((b) => b.what).join(" | ");
  assert.match(whats, /signature doesn't match/); // device keys can't be lifted to re-sign
  assert.match(whats, /seal isn't the door's/); // nor the door's
  assert.match(whats, /different Babychain/); // and the head isn't the anchored one
});

test("pack: about a third of JSON's size, round-trips byte for byte and verifies", async () => {
  const { chain } = await world();
  const bytes = chain.pack();
  const copy = Babychain.unpack(bytes);
  assert.equal(copy.head, chain.head);
  assert.deepEqual(copy.pack(), bytes);
  assert.ok((await copy.verify()).ok);
  const json = JSON.stringify(chain.log, (_, v) => (v instanceof Uint8Array ? hex(v) : v)).length + JSON.stringify(chain.blocks, (_, v) => (v instanceof Uint8Array ? hex(v) : v)).length;
  assert.ok(bytes.length < json / 2.5, `${bytes.length} packed vs ${json} as JSON`);
  // a byte flipped anywhere in a packed copy: it no longer verifies, or no longer loads
  for (let i = 40; i < bytes.length; i += 97) {
    const bad = bytes.slice();
    bad[i] ^= 1;
    let broken = false;
    try {
      const c = Babychain.unpack(bad);
      broken = c.head !== chain.head || !(await c.verify()).ok;
    } catch {
      broken = true;
    }
    assert.ok(broken, `flip at ${i}`);
  }
});

test("proofs: one event proves itself offline; a changed one doesn't", async () => {
  const { chain, door, bought } = await world();
  const p = chain.prove(bought.event.fp);
  assert.ok((await verifyProof(p, door.publicKey)).ok);
  const forged = { ...p, event: { ...p.event, body: { price: 1 } } };
  const r = await verifyProof(forged, door.publicKey);
  assert.ok(!r.ok);
  assert.equal(r.steps[0].ok, false);
  const other = await createSigner();
  assert.ok(!(await verifyProof(p, other.publicKey)).ok);
});

test("vault: forgetting erases the value and the chain still verifies", async () => {
  const { chain, ana } = await world();
  const vault = new Vault();
  const name = vault.seal("María Rodríguez, cédula 1-0000-0000");
  const r = await chain.append(ana, { stream: "crew/14", kind: "worker.assigned", body: { worker: name, obra: 7 } });
  await chain.seal();
  assert.equal(vault.reveal(r.event.body.worker as Sealed), "María Rodríguez, cédula 1-0000-0000");
  assert.ok(vault.forget(name));
  assert.equal(vault.reveal(r.event.body.worker as Sealed), undefined);
  assert.ok((await chain.verify()).ok);
});

test("state print: the running LtHash equals one rebuilt from the balances", async () => {
  const { chain } = await world();
  const fresh = new LtHash();
  for (const { account, unit, balance } of chain.balances()) fresh.add(new Writer().str(account).str(unit).svar(balance).done());
  assert.deepEqual(chain.statePrint(), fresh.digest());
  assert.deepEqual(chain.blocks[chain.blocks.length - 1].state, fresh.digest());
});

test("blocks close by themselves, and a receipt resolves when its block is sealed", async () => {
  const door = await createSigner();
  const chain = await Babychain.create("timed", door, { blockEvery: 20 });
  const dev = await createSigner();
  await chain.enroll(dev, "phone");
  const r = await chain.append(dev, { stream: "s", kind: "k" });
  const block = await r.sealed;
  assert.equal(block.height, 1);
  assert.ok((await chain.verify()).ok);
});

// ---- found in review (PR #545 audit)

test("bytes: a key named __proto__ stays a key, and maps out of order are refused", () => {
  const body = JSON.parse('{"__proto__":1,"a":2}');
  const back = decodeValue(encodeValue(body)) as Record<string, unknown>;
  assert.deepEqual(Object.keys(back), ["__proto__", "a"]);
  assert.equal(Object.getPrototypeOf(back), Object.prototype);
  assert.deepEqual(encodeValue(back as never), encodeValue(body));
  // tag 7 (map), two entries, "b" then "a": a second way to write the same map is not canonical
  const unsorted = new Writer().u8(7).uvar(2).str("b").u8(0).str("a").u8(0).done();
  assert.throws(() => decodeValue(unsorted), /out of order/);
  const twice = new Writer().u8(7).uvar(2).str("a").u8(0).str("a").u8(0).done();
  assert.throws(() => decodeValue(twice), /out of order or repeated/);
});

test("ledger: a draft changed after append() doesn't change history", async () => {
  const door = await createSigner();
  const chain = await Babychain.create("drafts", door);
  const dev = await createSigner();
  await chain.enroll(dev, "phone");
  const moves = [{ from: "a", to: "b", amount: 100, unit: "kg" }];
  const body = { note: "first" };
  await chain.append(dev, { stream: "s", kind: "k", body, moves });
  moves[0].amount = 500; // a template reused for the next order
  body.note = "changed";
  await chain.append(dev, { stream: "s", kind: "k", body, moves });
  await chain.seal();
  assert.equal(chain.stream("s")[0].moves[0].amount, 100);
  assert.equal(chain.stream("s")[0].body.note, "first");
  assert.ok((await chain.verify()).ok);
});

test("proofs: the tree's size comes from the header, so a real leaf can't be moved", async () => {
  const { chain, door, used } = await world();
  const p = chain.prove(used.event.fp); // the last block holds three events; this is the third
  assert.equal(p.size, 3);
  assert.ok((await verifyProof(p, door.publicKey)).ok);
  // root = node(node(L0, L1), L2): with size 2 and index 1 the same sibling reaches the same root
  const moved = { ...p, index: 1, size: 2 };
  const r = await verifyProof(moved, door.publicKey);
  assert.ok(!r.ok);
  assert.equal(r.steps[2].ok, false);
});

test("verify: blocks that seal while it runs don't make a healthy chain look broken", async () => {
  const { chain, ana } = await world();
  const running = chain.verify();
  await chain.append(ana, { stream: "obra/7", kind: "note" });
  await chain.seal();
  const report = await running;
  assert.ok(report.ok, JSON.stringify(report.breaks));
  assert.equal(report.blocks, chain.blocks.length - 1);
  assert.ok((await chain.verify()).ok);
});
