// Babychain Mini's tests. Run: node scripts/babychain/test.mjs
//
// BLAKE3 is checked against the official test vectors' inputs (bytes i % 251 at the official lengths), with the
// expected outputs in test-vectors.json produced by @noble/hashes 1.5.0, an independently audited implementation
// that is itself tested against the official file; the empty-input values are the official ones.

import { test } from "node:test";
import assert from "node:assert/strict";
import vectors from "./test-vectors.json";
import { blake3, blake3Keyed, blake3Derive } from "./blake3";
import { Writer, Reader, encodeValue, decodeValue, hex, concat, MAX_SIGNED } from "./bytes";
import * as merkle from "./merkle";
import { Babychain, createSigner, verifyProof, eventFingerprint, leafOf, blockFingerprint, isKeyMoment, type Event, type Signer } from "./chain";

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
  const v = { b: [1, -2, "tres", true, null, new Uint8Array([4, 5])], a: { z: 0, y: "ñ" } };
  assert.deepEqual(decodeValue(encodeValue(v)), v);
  assert.deepEqual(encodeValue({ x: 1, y: 2 }), encodeValue({ y: 2, x: 1 }));
  assert.throws(() => encodeValue(0.1 + 0.2), /integers/);
  const unsorted = new Writer().u8(7).uvar(2).str("b").u8(0).str("a").u8(0).done();
  assert.throws(() => decodeValue(unsorted), /out of order/);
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


// ---- the chain: two orders and a site. Requests are routine; approvals, purchases and installs are key moments.

async function world() {
  const door = await createSigner();
  const chain = await Babychain.create("test", door);
  const ana: Signer = await createSigner();
  await chain.enroll(ana, "site phone");
  await chain.seal();
  const req = await chain.append(ana, { stream: "order/0142", kind: "material.requested", body: { material: "rebar #3", qty: 1200 } });
  await chain.seal();
  const bought = await chain.append(ana, { stream: "order/0142", kind: "material.bought", body: { price: 79_500_000 }, links: [req.event.fp], sign: true });
  await chain.seal();
  const other = await chain.append(ana, { stream: "order/0143", kind: "material.requested", body: { material: "cement", qty: 80 } });
  await chain.append(ana, { stream: "order/0143", kind: "material.approved", links: [other.event.fp], sign: true });
  const used = await chain.append(ana, { stream: "site/7", kind: "material.installed", links: [bought.event.fp], sign: true });
  await chain.seal();
  const late = await chain.append(ana, { stream: "order/0143", kind: "material.note", body: { qty: 80 } });
  await chain.seal();
  return { chain, door, ana, req, other, bought, used, late };
}

test("chain: appends, seals and verifies; lineage and dependents follow the mesh", async () => {
  const { chain, req, bought, used } = await world();
  const r = await chain.verify();
  assert.ok(r.ok, JSON.stringify(r.breaks));
  assert.equal(r.blocks, 6);
  assert.equal(r.events, 8);
  assert.equal(r.keyMoments, 5); // genesis, the enrolment, and three key moments
  assert.equal(r.unvouched, 1); // the note after order/0143's approval
  assert.deepEqual(chain.lineage(used.event.fp).map((e) => e.kind), ["material.installed", "material.bought", "material.requested"]);
  assert.deepEqual(chain.dependents(req.event.fp).map((e) => hex(e.fp)).sort(), [bought.event.fp, used.event.fp].map(hex).sort());
});

test("chain: refuses a key that isn't enrolled, and a link to nothing", async () => {
  const { chain, ana } = await world();
  await assert.rejects(chain.append(await createSigner(), { stream: "s", kind: "k" }), /not enrolled/);
  await assert.rejects(chain.append(ana, { stream: "s", kind: "k", links: [new Uint8Array(16)] }), /not in this chain/);
});

test("tamper by hand: the copy stops verifying from that block on", async () => {
  const { chain } = await world();
  const anchor = new Map([[chain.blocks.length - 1, chain.head]]);
  const copy = chain.copy();
  const e = copy.log.find((x) => x.kind === "material.bought")!;
  (e.body as { price: number }).price = 59_500_000; // someone edits the database
  const report = await copy.verify(anchor);
  assert.ok(!report.ok);
  assert.equal(report.breaks[0].height, 3);
  assert.match(report.breaks[0].what, /no longer match its fingerprint/);
  assert.ok((await chain.verify(anchor)).ok, "the original is untouched");
});

test("tamper and rebuild: fingerprints redone, but the signatures and the anchor give it away", async () => {
  const { chain } = await world();
  const anchor = new Map([[chain.blocks.length - 1, chain.head]]);
  const copy = chain.copy();
  const e = copy.log.find((x) => x.kind === "material.bought")!;
  (e.body as { price: number }).price = 59_500_000;
  const after = (x: Event) => x.block > e.block || (x.block === e.block && x.index >= e.index);
  const heads = new Map<string, Event>();
  const byFp = new Map<string, Event>(copy.log.map((x) => [hex(x.fp), x]));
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
  const whats = (await copy.verify(anchor)).breaks.map((b) => b.what).join(" | ");
  assert.doesNotMatch(whats, /no longer match its fingerprint/);
  assert.match(whats, /signature doesn't match/);
  assert.match(whats, /seal isn't the door's/);
  assert.match(whats, /different Babychain/);
});

test("proofs: one event proves itself offline; a changed one, another door or a moved leaf don't", async () => {
  const { chain, door, bought, used } = await world();
  const p = chain.prove(bought.event.fp);
  assert.ok((await verifyProof(p, door.publicKey)).ok);
  const forged = { ...p, event: { ...p.event, body: { price: 1 } } };
  assert.equal((await verifyProof(forged, door.publicKey)).steps[0].ok, false);
  assert.ok(!(await verifyProof(p, (await createSigner()).publicKey)).ok);
  const q = chain.prove(used.event.fp); // third of three: with size 2, index 1 the same sibling reaches the root
  assert.equal(q.size, 3);
  assert.equal((await verifyProof({ ...q, index: 1, size: 2 }, door.publicKey)).steps.find((s) => s.step.startsWith("its leaf climbs"))!.ok, false);
});

test("blocks close by themselves, and a receipt resolves when its block is sealed", async () => {
  const chain = await Babychain.create("timed", await createSigner(), { blockEvery: 20 });
  const dev = await createSigner();
  await chain.enroll(dev, "phone");
  const r = await chain.append(dev, { stream: "s", kind: "k" });
  assert.equal((await r.sealed).height, 1);
  assert.ok((await chain.verify()).ok);
});

test("a draft changed after append() doesn't change history", async () => {
  const chain = await Babychain.create("drafts", await createSigner());
  const dev = await createSigner();
  await chain.enroll(dev, "phone");
  const body = { note: "first" };
  const r = await chain.append(dev, { stream: "s", kind: "k", body });
  body.note = "changed";
  await chain.seal();
  assert.equal(r.event.body.note, "first");
  assert.ok((await chain.verify()).ok);
});

test("verify: blocks that seal while it runs don't make a healthy chain look broken", async () => {
  const { chain, ana } = await world();
  const running = chain.verify();
  await chain.append(ana, { stream: "obra/7", kind: "note" });
  await chain.seal();
  const report = await running;
  assert.ok(report.ok, JSON.stringify(report.breaks));
  assert.equal(report.blocks, chain.blocks.length - 1);
});

// ---- key moments

test("key moments: only they carry a signature, and a routine event's leaf is its fingerprint alone", async () => {
  const { chain, req, bought } = await world();
  assert.equal(req.event.sig.length, 0);
  assert.equal(bought.event.sig.length, 64);
  assert.ok(isKeyMoment(bought.event) && !isKeyMoment(req.event));
  assert.equal(hex(chain.voucher(req.event.fp)!.fp), hex(bought.event.fp));
});

test("key moments lock their stream: a routine event edited and rebuilt breaks the key moment after it", async () => {
  const { chain } = await world();
  const copy = chain.copy();
  const e = copy.log.find((x) => x.kind === "material.requested" && x.stream === "order/0142")!;
  (e.body as { qty: number }).qty = 9_999;
  const heads = new Map<string, Event>();
  const byFp = new Map<string, Event>(copy.log.map((x) => [hex(x.fp), x]));
  for (const x of copy.log) {
    const before = heads.get(x.stream);
    if (before) x.prev = before.fp;
    x.links = x.links.map((l) => byFp.get(hex(l))!.fp);
    x.fp = eventFingerprint(x);
    heads.set(x.stream, x);
  }
  for (const b of copy.blocks) {
    b.root = merkle.root(copy.log.filter((x) => x.block === b.height).map(leafOf));
    if (b.height > 0) b.prev = copy.blocks[b.height - 1].fp;
    b.fp = blockFingerprint(b);
  }
  const breaks = (await copy.verify()).breaks;
  // the request itself carries no signature to fail: the purchase that signed for it does, and the install built on it
  assert.ok(breaks.some((b) => b.ref === "order/0142#1" && /signature doesn't match/.test(b.what)));
  assert.ok(breaks.some((b) => b.ref === "site/7#0" && /signature doesn't match/.test(b.what)));
  assert.ok(!breaks.some((b) => b.ref === "order/0142#0" && /signature/.test(b.what)));
});

test("proofs: a routine event proves itself through the key moment after it; with none yet, the seal stands", async () => {
  const { chain, door, req, late } = await world();
  const p = chain.prove(req.event.fp);
  assert.equal(p.vouch!.events.length, 1);
  const ok = await verifyProof(p, door.publicKey);
  assert.ok(ok.ok, JSON.stringify(ok.steps));
  assert.match(ok.steps[1].step, /key moment after it/);
  const bent = { ...p, vouch: { ...p.vouch!, events: [{ ...p.vouch!.events[0], body: { price: 1 } }] } };
  assert.equal((await verifyProof(bent, door.publicKey)).steps[1].ok, false);
  const q = chain.prove(late.event.fp);
  assert.equal(q.vouch, undefined);
  const r = await verifyProof(q, door.publicKey);
  assert.ok(r.ok);
  assert.match(r.steps[1].step, /door's seal stands for it/);
});

// ---- found in the 18 Dec audit: each of these failed on the code before it

test("proofs: a vouch needs its key moment sealed, by a key the door enrolled first", async () => {
  const { chain, door, ana, late } = await world();
  // `late` has no key moment after it; a stranger signs one and attaches it as the vouch
  const mallory = await createSigner();
  const p = chain.prove(late.event.fp);
  const fake = { stream: late.event.stream, seq: late.event.seq + 1, at: late.event.at + 1, actor: mallory.id, kind: "material.approved", v: 1, body: {}, links: [], prev: late.event.fp };
  const fakeFp = eventFingerprint(fake);
  const forged = { ...p, vouch: { events: [{ ...fake, fp: fakeFp, sig: await mallory.sign(fakeFp) }], key: mallory.publicKey, placed: { index: p.index, size: p.size, siblings: p.siblings, block: p.block } } };
  assert.equal((await verifyProof(forged, door.publicKey)).ok, false, "an unsealed key moment by an unenrolled key vouches for nothing");
  await chain.append(ana, { stream: "order/0143", kind: "order.closed", sign: true });
  await chain.seal();
  const real = chain.prove(late.event.fp);
  assert.ok(real.vouch?.placed && real.enrolled);
  assert.ok((await verifyProof(real, door.publicKey)).ok);
  assert.equal((await verifyProof({ ...real, enrolled: undefined }, door.publicKey)).ok, false, "not without the door's enrolment");
  const en = await chain.enroll(await createSigner(), "second phone");
  await chain.seal();
  const gen = chain.prove(en.event.fp);
  assert.ok(!gen.enrolled && (await verifyProof(gen, door.publicKey)).ok, "the door's own events need no enrolment");
});

test("verify: a pinned door; devices can't write the chain's own streams; one spelling per number", async () => {
  const { chain, door, ana } = await world();
  assert.ok((await chain.verify(new Map(), door.publicKey)).ok);
  const rebuilt = await Babychain.create("test", await createSigner());
  assert.ok((await rebuilt.verify()).ok);
  assert.ok(!(await rebuilt.verify(new Map(), door.publicKey)).ok, "a chain rebuilt under another door fails against the pinned one");
  await assert.rejects(chain.append(ana, { stream: "keys", kind: "key.enrolled", body: { key: ana.publicKey } }), /door only/);
  await assert.rejects(chain.enroll({ ...(await createSigner()), id: ana.id }, "impostor"), /already another key's/);
  assert.throws(() => new Reader(new Uint8Array([0x81, 0x00])).uvar(), /longer than it needs/);
  assert.throws(() => new Reader(new Writer().uvar(2 * MAX_SIGNED + 1).done()).svar(), /under 2\^52/);
});
