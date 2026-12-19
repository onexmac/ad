// Babychain Mini, small enough to read in one sitting.
//
// It keeps the three ideas: hash, chain and block. Each event is fingerprinted with BLAKE3 over canonical bytes
// (./bytes.ts). Each stream chains its events, and links between streams make a mesh. Devices sign only key
// moments (an approval, a purchase, a hand-over): a signature on a key moment covers its fingerprint, which covers
// the one before it, and so on back, so one signature locks its whole stream up to that point. Routine events in
// between are vouched for by the next key moment, and until it comes, by the door's seal on their block. Every block seals what arrived under one Merkle root (./merkle.ts), the door signs it, and blocks chain to
// each other. verify() replays all of it, and checks it against anchors kept outside.

import { deriver } from "./blake3";
import { Value, Writer, hex, equal, concat, encodeValue, decodeValue, unhex } from "./bytes";
import { createSigner, idOf, verifySignature, type Signer } from "./keys";
import * as merkle from "./merkle";
import { FP } from "./merkle";

export type Fingerprint = Uint8Array;

/** What an app asks to append. */
export interface Draft {
  stream: string;
  kind: string;
  body?: { [key: string]: Value };
  /** Fingerprints of the events this one was built from: the mesh. They must already be in the chain. */
  links?: Fingerprint[];
  /** A key moment: the device signs it, and the signature vouches for everything before it in its stream. */
  sign?: boolean;
}

export interface Event {
  stream: string;
  seq: number;
  /** When, in milliseconds since the epoch, by the service's clock. */
  at: number;
  /** The id of the key that signed it. */
  actor: string;
  kind: string;
  v: number;
  body: { [key: string]: Value };
  links: Fingerprint[];
  /** The previous event in this stream; 16 zero bytes for a stream's first. */
  prev: Fingerprint;
  fp: Fingerprint;
  /** The device's ECDSA P-256 signature over `fp` on a key moment; empty (0 bytes) on a routine event. */
  sig: Uint8Array;
  /** The block it was sealed in, and its place there; -1 while its block is still open. */
  block: number;
  index: number;
}

export interface BlockHeader {
  height: number;
  at: number;
  prev: Fingerprint;
  root: Fingerprint;
  count: number;
  /** Always EMPTY_STATE in Mini. */
  state: Fingerprint;
}

export interface Block extends BlockHeader {
  fp: Fingerprint;
  /** The door's signature over `fp`. */
  seal: Uint8Array;
}

export interface Receipt {
  event: Event;
  /** Resolves once the event's block is sealed. */
  sealed: Promise<Block>;
}

export interface Proof {
  event: Omit<Event, "block" | "index">;
  /** The public key of the device that wrote it. */
  key: Uint8Array;
  index: number;
  size: number;
  siblings: Fingerprint[];
  block: Block;
  /**
   * For a routine event: the events after it in its stream, up to the key moment that signed for it, that signer's
   * public key, and where that key moment sits (its block, checked against the door's seal like the event's own).
   * Absent while no key moment has come after it.
   */
  vouch?: { events: Proof["event"][]; key: Uint8Array; placed: Placement };
  /**
   * When a device signed (the event, or the key moment that vouches for it): the door's enrolment of that key and
   * where it sits, sealed before the signature it backs. Absent when the door signed, or nothing was signed yet.
   */
  enrolled?: { event: Proof["event"]; placed: Placement };
}

/** Where an event sits: its block, its place among the block's leaves, and the path up to the block's root. */
export interface Placement {
  index: number;
  size: number;
  siblings: Fingerprint[];
  block: Block;
}

export interface Break {
  where: "event" | "block" | "anchor";
  /** The block height the break is in: the chain is a different Babychain from here on. */
  height: number;
  ref: string;
  what: string;
}

export interface Report {
  ok: boolean;
  head: string;
  events: number;
  blocks: number;
  signatures: number;
  /** Events signed by a device: key moments. */
  keyMoments: number;
  /** Routine events with no key moment after them yet in their stream: vouched for only by the door's seal. */
  unvouched: number;
  breaks: Break[];
}

/** A key moment carries a device's signature; a routine event carries none. */
export const isKeyMoment = (e: Pick<Event, "sig">) => e.sig.length > 0;

const ZERO = new Uint8Array(FP);
/** A reserved header field: Mini always writes this value. */
export const EMPTY_STATE = unhex("95399863381b9a56a5f1329b1dc6721d");
const eventHash = deriver("babychain 2026-12-18 event");
const blockHash = deriver("babychain 2026-12-18 block");

/** The canonical bytes an event's fingerprint is taken over (with one reserved, empty list). */
export function eventBytes(e: Pick<Event, "stream" | "seq" | "at" | "actor" | "kind" | "v" | "body" | "links" | "prev">): Uint8Array {
  const w = new Writer().str(e.stream).uvar(e.seq).uvar(e.at).str(e.actor).str(e.kind).uvar(e.v).value(e.body);
  w.uvar(0);
  w.uvar(e.links.length);
  for (const l of e.links) w.raw(l);
  return w.raw(e.prev).done();
}

export const eventFingerprint = (e: Parameters<typeof eventBytes>[0]) => eventHash(eventBytes(e), FP);
/** A block's leaf seals the event and its signature, if it has one, together. */
export const leafOf = (e: Pick<Event, "fp" | "sig">) => merkle.leaf(concat(e.fp, e.sig));

export function headerBytes(h: BlockHeader): Uint8Array {
  return new Writer().uvar(h.height).uvar(h.at).raw(h.prev).raw(h.root).uvar(h.count).raw(h.state).done();
}
export const blockFingerprint = (h: BlockHeader) => blockHash(headerBytes(h), FP);

export interface Options {
  /** The service's clock. Injected in tests. */
  clock?: () => number;
  /** A block closes this long after its first event, in ms. 0 means only by `seal()`. */
  blockEvery?: number;
}

export class Babychain {
  /** Every event, in the order it was appended. */
  readonly log: Event[] = [];
  readonly blocks: Block[] = [];
  private readonly streams = new Map<string, Event[]>();
  private readonly byFp = new Map<string, Event>();
  private readonly keys = new Map<string, Uint8Array>(); // enrolled key id -> public key
  private open: Event[] = [];
  private waiting: Array<(b: Block) => void> = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly clock: () => number;
  private readonly blockEvery: number;

  private constructor(
    private door: Signer,
    opts: Options,
  ) {
    this.clock = opts.clock ?? (() => Date.now());
    this.blockEvery = opts.blockEvery ?? 0;
  }

  /** A new chain: its genesis event records its name and the door's public key, sealed at once as block 0. */
  static async create(name: string, door: Signer, opts: Options = {}): Promise<Babychain> {
    const chain = new Babychain(door, opts);
    chain.keys.set(door.id, door.publicKey);
    await chain.writeDoor({ stream: "babychain", kind: "genesis", body: { name, door: door.publicKey } });
    await chain.seal();
    return chain;
  }

  /** Enrolls a device's key, so events it signs are accepted. The enrolment is an event the door signs. */
  async enroll(device: Signer, label: string): Promise<Receipt> {
    const held = this.keys.get(device.id);
    if (held && !equal(held, device.publicKey)) throw new Error(`babychain: key id ${device.id} is already another key's`);
    const r = await this.writeDoor({ stream: "keys", kind: "key.enrolled", body: { key: device.publicKey, label } });
    this.keys.set(device.id, device.publicKey);
    return r;
  }

  /** Appends an event from `device`, signed by it if the draft is a key moment. */
  append(device: Signer, draft: Draft): Promise<Receipt> {
    if (!this.keys.has(device.id)) return Promise.reject(new Error(`babychain: key ${device.id} is not enrolled`));
    // the chain's own streams and kinds are the door's: a device can't write a genesis or enroll a key
    if (RESERVED_STREAMS.has(draft.stream) || RESERVED_KINDS.has(draft.kind)) return Promise.reject(new Error(`babychain: ${draft.stream} / ${draft.kind} is written by the door only`));
    return this.write(device, draft);
  }

  /** The door's own events (genesis, enrolments) are always signed. */
  private writeDoor(d: Draft): Promise<Receipt> {
    return this.write(this.door, d, true);
  }

  private write(signer: Signer, d: Draft, sign = d.sign === true): Promise<Receipt> {
    const run = this.queue.then(() => this.writeNow(signer, d, sign));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async writeNow(signer: Signer, d: Draft, sign: boolean): Promise<Receipt> {
    // copies, not the caller's own objects: a draft changed after append() must not reach history
    const links = (d.links ?? []).map((l) => l.slice());
    const body = d.body ? (decodeValue(encodeValue(d.body)) as { [key: string]: Value }) : {};
    for (const l of links) if (!this.byFp.has(hex(l))) throw new Error(`babychain: link ${hex(l)} is not in this chain`);
    const stream = this.streams.get(d.stream) ?? [];
    const seq = stream.length;
    const draft = { stream: d.stream, seq, at: this.clock(), actor: signer.id, kind: d.kind, v: 1, body, links, prev: seq ? stream[seq - 1].fp : ZERO };
    const fp = eventFingerprint(draft);
    const sig = sign ? await signer.sign(fp) : new Uint8Array(0);
    if (sign && sig.length !== 64) throw new Error(`babychain: a signature is 64 bytes (P-256, r ‖ s), got ${sig.length}`);
    const event: Event = { ...draft, fp, sig, block: -1, index: this.open.length };
    stream.push(event);
    this.streams.set(d.stream, stream);
    this.byFp.set(hex(fp), event);
    this.log.push(event);
    this.open.push(event);
    const sealed = new Promise<Block>((res) => this.waiting.push(res));
    if (this.blockEvery > 0 && !this.timer) this.timer = setTimeout(() => void this.seal(), this.blockEvery);
    return { event, sealed };
  }

  /** Closes the open block, if it has anything in it. */
  seal(): Promise<Block | null> {
    const run = this.queue.then(() => this.sealNow());
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async sealNow(): Promise<Block | null> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.open.length) return null;
    const height = this.blocks.length;
    const header: BlockHeader = { height, at: this.clock(), prev: height ? this.blocks[height - 1].fp : ZERO, root: merkle.root(this.open.map(leafOf)), count: this.open.length, state: EMPTY_STATE };
    const fp = blockFingerprint(header);
    const seal = await this.door.sign(fp);
    if (seal.length !== 64) throw new Error(`babychain: a seal is 64 bytes (P-256, r ‖ s), got ${seal.length}`);
    const block: Block = { ...header, fp, seal };
    this.open.forEach((e, i) => {
      e.block = height;
      e.index = i;
    });
    this.blocks.push(block);
    this.open = [];
    const waiting = this.waiting;
    this.waiting = [];
    waiting.forEach((res) => res(block));
    return block;
  }

  // ---- reading

  /** The head: what this Babychain is. Two copies are the same Babychain only if their heads match. */
  get head(): string {
    const b = this.blocks[this.blocks.length - 1];
    return b ? hex(b.fp) : "";
  }

  get doorKey(): Uint8Array {
    return this.door.publicKey;
  }

  get pending(): readonly Event[] {
    return this.open;
  }

  get(fp: Fingerprint | string): Event | undefined {
    return this.byFp.get(typeof fp === "string" ? fp : hex(fp));
  }

  /** Everything an event was built from, all the way down. */
  lineage(fp: Fingerprint): Event[] {
    const seen = new Set<string>();
    const out: Event[] = [];
    const walk = (f: Fingerprint) => {
      const e = this.get(f);
      if (!e || seen.has(hex(f))) return;
      seen.add(hex(f));
      out.push(e);
      e.links.forEach(walk);
    };
    walk(fp);
    return out;
  }

  /** The key moment that vouches for an event: itself if it's signed, else the next signed one in its stream. */
  voucher(fp: Fingerprint): Event | undefined {
    const e = this.get(fp);
    if (!e) return undefined;
    return this.streams.get(e.stream)!.slice(e.seq).find(isKeyMoment);
  }

  /** What would stop matching if this event changed: what links to it, and what follows it in its stream. */
  dependents(fp: Fingerprint): Event[] {
    const start = this.get(fp);
    if (!start) return [];
    const hit = new Set<Event>([start]);
    for (const e of this.log) {
      if (hit.has(e)) continue;
      const prevHit = e.seq > 0 && hit.has(this.streams.get(e.stream)![e.seq - 1]);
      if (prevHit || e.links.some((l) => { const t = this.get(l); return t && hit.has(t); })) hit.add(e);
    }
    hit.delete(start);
    return [...hit];
  }

  /** A proof that an event is in its block, checkable offline with `verifyProof` and the door's public key. */
  prove(fp: Fingerprint): Proof {
    const e = this.get(fp);
    if (!e) throw new Error("babychain: no such event");
    if (e.block < 0) throw new Error("babychain: its block is still open");
    const groups = this.byBlock();
    const place = (x: Event): Placement => {
      const members = groups.get(x.block)!;
      return { index: x.index, size: members.length, siblings: merkle.path(members.map(leafOf), x.index), block: this.blocks[x.block] };
    };
    const proof: Proof = { event: bare(e), key: this.keys.get(e.actor)!, ...place(e) };
    let signer: Event | undefined = isKeyMoment(e) ? e : undefined;
    if (!signer) {
      const after = this.streams.get(e.stream)!.slice(e.seq + 1);
      const at = after.findIndex(isKeyMoment);
      // a key moment still in the open block can't vouch yet: it has no seal to show
      if (at >= 0 && after[at].block >= 0) {
        signer = after[at];
        proof.vouch = { events: after.slice(0, at + 1).map(bare), key: this.keys.get(signer.actor)!, placed: place(signer) };
      }
    }
    if (signer && signer.actor !== this.door.id) {
      const key = this.keys.get(signer.actor)!;
      const enrolment = this.streams.get("keys")?.find((k) => k.kind === "key.enrolled" && k.actor === this.door.id && k.body.key instanceof Uint8Array && equal(k.body.key, key));
      if (enrolment && enrolment.block >= 0) proof.enrolled = { event: bare(enrolment), placed: place(enrolment) };
    }
    return proof;
  }

  private byBlock(): Map<number, Event[]> {
    const out = new Map<number, Event[]>();
    for (const e of this.log) {
      if (e.block < 0) continue;
      let list = out.get(e.block);
      if (!list) out.set(e.block, (list = []));
      list.push(e);
    }
    return out;
  }

  /** A copy anyone with the database could take: every event and block, cloned, with nothing trusted. */
  copy(): Babychain {
    const c = new Babychain({ id: this.door.id, publicKey: this.door.publicKey, sign: () => Promise.reject(new Error("babychain: a copy can't seal")) }, {});
    const clone = (e: Event): Event => ({ ...e, body: decodeValue(encodeValue(e.body)) as Event["body"], links: e.links.map((l) => l.slice()), prev: e.prev.slice(), fp: e.fp.slice(), sig: e.sig.slice() });
    for (const e of this.log) {
      if (e.block < 0) continue;
      const x = clone(e);
      c.log.push(x);
      c.byFp.set(hex(x.fp), x);
      c.streams.set(x.stream, [...(c.streams.get(x.stream) ?? []), x]);
    }
    for (const b of this.blocks) c.blocks.push({ ...b, prev: b.prev.slice(), root: b.root.slice(), fp: b.fp.slice(), seal: b.seal.slice() });
    for (const [k, v] of this.keys) c.keys.set(k, v);
    return c;
  }

  // ---- auditing

  /**
   * Replays everything and checks it all: every fingerprint, every link back in its stream and across the mesh,
   * every signature against keys enrolled before it, every block's root, chain and seal. With `anchors` (height ->
   * block fingerprint, kept somewhere the operators don't control), it also says whether this is the Babychain
   * those anchors name.
   */
  async verify(anchors: Map<number, string> = new Map(), expectDoor?: Uint8Array): Promise<Report> {
    const breaks: Break[] = [];
    const keys = new Map<string, Uint8Array>();
    const last = new Map<string, Event>();
    const seen = new Set<string>();
    let signatures = 0;
    let keyMoments = 0;
    const tail = new Map<string, number>(); // stream -> routine events since its last key moment
    let doorKey: Uint8Array | null = null;
    // a snapshot: blocks keep sealing while signatures are checked
    const byBlock = this.byBlock();
    const blocks = this.blocks.slice();
    const head = this.head;
    const events = [...byBlock.values()].reduce((n, es) => n + es.length, 0);

    for (let h = 0; h < blocks.length; h++) {
      const b = blocks[h];
      const members = byBlock.get(h) ?? [];
      for (const e of members) {
        const ref = `${e.stream}#${e.seq}`;
        const fp = eventFingerprint(e);
        if (!equal(fp, e.fp)) breaks.push({ where: "event", height: h, ref, what: "its contents no longer match its fingerprint" });
        const before = last.get(e.stream);
        if (e.seq !== (before ? before.seq + 1 : 0)) breaks.push({ where: "event", height: h, ref, what: "its place in its stream is out of order" });
        if (!equal(e.prev, before ? before.fp : ZERO)) breaks.push({ where: "event", height: h, ref, what: "it doesn't link to the event before it" });
        for (const l of e.links) if (!seen.has(hex(l))) breaks.push({ where: "event", height: h, ref, what: "it links to something that isn't earlier in the chain" });
        // the genesis is the chain's first event and nowhere else: it names the door
        const first = h === 0 && e === members[0];
        if (first) {
          if (e.kind === "genesis" && e.stream === "babychain" && e.body.door instanceof Uint8Array) {
            doorKey = e.body.door;
            keys.set(idOf(doorKey), doorKey);
            if (expectDoor && !equal(doorKey, expectDoor)) breaks.push({ where: "event", height: h, ref, what: "its door isn't the one expected: this is a different Babychain" });
          } else breaks.push({ where: "event", height: h, ref, what: "the chain doesn't open with its genesis" });
        } else if (e.kind === "genesis") breaks.push({ where: "event", height: h, ref, what: "a second genesis" });
        const key = keys.get(e.actor);
        let signed = false;
        if (isKeyMoment(e)) {
          signatures++;
          keyMoments++;
          tail.set(e.stream, 0);
          // a key moment's fingerprint covers everything before it in its stream: an edit back there breaks this
          signed = !!key && (await verifySignature(key, fp, e.sig));
          if (!signed) breaks.push({ where: "event", height: h, ref, what: key ? "its signature doesn't match" : "it's signed by a key that wasn't enrolled" });
        } else {
          tail.set(e.stream, (tail.get(e.stream) ?? 0) + 1);
          if (!key) breaks.push({ where: "event", height: h, ref, what: "it names a key that wasn't enrolled" });
        }
        // only the door enrolls, and only with its signature; a key whose id another key already holds is refused
        const door = doorKey ? idOf(doorKey) : "";
        if (RESERVED_STREAMS.has(e.stream) || RESERVED_KINDS.has(e.kind)) {
          if (e.actor !== door) breaks.push({ where: "event", height: h, ref, what: "a device wrote where only the door writes" });
        }
        if (e.kind === "key.enrolled" && e.actor === door) {
          const k = e.body.key;
          if (!signed || e.stream !== "keys" || !(k instanceof Uint8Array)) breaks.push({ where: "event", height: h, ref, what: "an enrolment the door didn't sign" });
          else if (keys.has(idOf(k)) && !equal(keys.get(idOf(k))!, k)) breaks.push({ where: "event", height: h, ref, what: "it enrolls a key whose id another key already holds" });
          else keys.set(idOf(k), k);
        }
        last.set(e.stream, e);
        seen.add(hex(e.fp));
      }
      const root = merkle.root(members.map(leafOf));
      if (!equal(root, b.root) || members.length !== b.count) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "its events no longer match its root" });
      if (!equal(h ? blocks[h - 1].fp : ZERO, b.prev)) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "it doesn't link to the block before it" });
      if (!equal(blockFingerprint(b), b.fp)) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "its header no longer matches its fingerprint" });
      signatures++;
      if (!doorKey || !(await verifySignature(doorKey, b.fp, b.seal))) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "its seal isn't the door's" });
      const anchor = anchors.get(h);
      if (anchor && anchor !== hex(b.fp)) breaks.push({ where: "anchor", height: h, ref: `block ${h}`, what: "it isn't the block the anchor names: this is a different Babychain" });
    }
    for (const [h, a] of anchors) if (h >= blocks.length) breaks.push({ where: "anchor", height: h, ref: `block ${h}`, what: `the anchor names block ${h} (${a.slice(0, 8)}…), which this copy doesn't have` });
    breaks.sort((a, b) => a.height - b.height);
    const unvouched = [...tail.values()].reduce((a, b) => a + b, 0);
    return { ok: breaks.length === 0, head, events, blocks: blocks.length, signatures, keyMoments, unvouched, breaks };
  }
}

/** The chain's own streams and kinds: only the door writes them. */
const RESERVED_STREAMS = new Set(["babychain", "keys"]);
const RESERVED_KINDS = new Set(["genesis", "key.enrolled"]);

const bare = (e: Event): Proof["event"] => ({ stream: e.stream, seq: e.seq, at: e.at, actor: e.actor, kind: e.kind, v: e.v, body: e.body, links: e.links, prev: e.prev, fp: e.fp, sig: e.sig });

/** Whether a leaf climbs to its block's root from where `at` puts it. */
function climbs(fp: Fingerprint, sig: Uint8Array, at: Placement): boolean {
  // the tree's shape comes from the sealed header, not from the proof: a size the block didn't commit to could move
  // a real leaf to another place and still reach the root
  const placed = at.size === at.block.count && Number.isInteger(at.index) && at.index >= 0 && at.index < at.size;
  return placed && merkle.verifyPath(leafOf({ fp, sig }), at.index, at.size, at.siblings, at.block.root);
}
/** Whether a leaf sits where `at` says: on the path to its block's root, in a block the door sealed. */
async function sealedIn(fp: Fingerprint, sig: Uint8Array, at: Placement, doorKey: Uint8Array): Promise<boolean> {
  return climbs(fp, sig, at) && equal(blockFingerprint(at.block), at.block.fp) && (await verifySignature(doorKey, at.block.fp, at.block.seal));
}
const before = (a: Placement, b: Placement) => a.block.height < b.block.height || (a.block.height === b.block.height && a.index < b.index);

/**
 * Checks a proof offline: the event's fingerprint from its contents, who stands behind it (its own signature on a
 * key moment, or the key moment after it, itself sealed), that the door enrolled that signer's key before it
 * signed, its leaf, the path up to the block's root, the block's fingerprint from its header, and the door's seal
 * on it. `doorKey` is the door's public key, known from the chain's genesis or from wherever the anchors are kept.
 */
export async function verifyProof(p: Proof, doorKey: Uint8Array): Promise<{ ok: boolean; steps: { step: string; ok: boolean }[] }> {
  const fp = eventFingerprint(p.event);
  const here: Placement = { index: p.index, size: p.size, siblings: p.siblings, block: p.block };
  const steps = [{ step: "the event's contents give its fingerprint", ok: equal(fp, p.event.fp) }];
  // who signed for it, and where that signature sits
  let signer: { actor: string; key: Uint8Array; at: Placement } | null = null;
  if (isKeyMoment(p.event)) {
    steps.push({ step: "the device that signed it is the one it names", ok: idOf(p.key) === p.event.actor && (await verifySignature(p.key, fp, p.event.sig)) });
    signer = { actor: p.event.actor, key: p.key, at: here };
  } else if (!p.vouch?.events.length) {
    steps.push({ step: "no key moment after it yet: until one comes, the door's seal stands for it", ok: true });
  } else {
    // walk forward: each event names the one before it, up to the key moment, whose signature covers them all
    let prev = fp;
    let ok = true;
    for (const v of p.vouch.events) {
      const vf = eventFingerprint(v);
      ok &&= v.stream === p.event.stream && equal(v.prev, prev) && equal(vf, v.fp);
      prev = vf;
    }
    const last = p.vouch.events[p.vouch.events.length - 1];
    ok &&= isKeyMoment(last) && idOf(p.vouch.key) === last.actor && (await verifySignature(p.vouch.key, prev, last.sig));
    // and that key moment is in the chain: sealed by the door, after the event it vouches for
    ok &&= !!p.vouch.placed && before(here, p.vouch.placed) && (await sealedIn(prev, last.sig, p.vouch.placed, doorKey));
    steps.push({ step: `the key moment after it (#${last.seq}, ${last.kind}) signed for it and everything before it, and is sealed`, ok });
    signer = { actor: last.actor, key: p.vouch.key, at: p.vouch.placed };
  }
  // a device's signature counts only if the door enrolled its key, sealed before it signed
  if (signer && signer.actor === idOf(doorKey)) {
    steps.push({ step: "the door signed it itself", ok: equal(signer.key, doorKey) });
  } else if (signer) {
    const en = p.enrolled;
    let ok = !!en && !!signer.at;
    if (en && signer.at) {
      const ef = eventFingerprint(en.event);
      ok = equal(ef, en.event.fp) && en.event.stream === "keys" && en.event.kind === "key.enrolled" && en.event.actor === idOf(doorKey)
        && en.event.body.key instanceof Uint8Array && equal(en.event.body.key, signer.key)
        && isKeyMoment(en.event) && (await verifySignature(doorKey, ef, en.event.sig))
        && before(en.placed, signer.at) && (await sealedIn(ef, en.event.sig, en.placed, doorKey));
    }
    steps.push({ step: "the door enrolled that device's key before it signed", ok });
  }
  steps.push(
    { step: "its leaf climbs to the block's root", ok: climbs(fp, p.event.sig, here) },
    { step: "the block's header gives its fingerprint", ok: equal(blockFingerprint(p.block), p.block.fp) },
    { step: "the door sealed that block", ok: await verifySignature(doorKey, p.block.fp, p.block.seal) },
  );
  return { ok: steps.every((s) => s.ok), steps };
}

export { createSigner, type Signer };
