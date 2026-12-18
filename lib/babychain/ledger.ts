// The Babychain: a history that can only grow, where every record proves where it came from.
//
// Three ideas from blockchains, each rethought for one owner who wants it light:
//
// - Hash. BLAKE3 cut to 16 bytes, over canonical bytes (./bytes.ts), under a separate derivation context for
//   each kind of thing hashed, so an event's fingerprint can never pass for a block's.
// - Chain. One chain per record (a stream: an order, an account, an obra), not one global line: each event names
//   the fingerprint of the one before it in its stream, and streams append in parallel. An event built from
//   others names their fingerprints too (links), so records form a mesh: change one and everything built on it
//   stops matching, all the way down.
// - Block. Not a puzzle strangers race to solve: a timer. Everything appended since the last block is sealed under
//   one Merkle root (./merkle.ts) and one header, signed by the door (the Babychain service), and blocks chain to
//   each other. In production a block closes every ~100 ms and is the unit shipped to Postgres in one transaction.
//
// On top: money and materials move between accounts by double entry, so every block sums to zero (a free
// checksum) and in-between accounts must empty out (clearing, which proves nothing went missing); the whole
// present state has one fingerprint (./lthash.ts) committed in every block header; personal data is sealed by
// commitment and can be erased without breaking anything (./vault.ts).
//
// What a Babychain is, is its head: the fingerprint of its last block. A copy whose history differs anywhere
// doesn't verify to that head, so it isn't this Babychain: it's a fork, a new element.

import { deriver } from "./blake3";
import { Value, Writer, Reader, hex, equal, concat, encodeValue, decodeValue } from "./bytes";
import { createSigner, idOf, verifySignature, type Signer } from "./keys";
import { LtHash } from "./lthash";
import * as merkle from "./merkle";
import { FP } from "./merkle";

export type Fingerprint = Uint8Array;

/** Something moving between two accounts: money in céntimos, rebar in kilograms, anything countable. */
export interface Move {
  from: string;
  to: string;
  /** A positive whole number in `unit`'s smallest denomination. */
  amount: number;
  unit: string;
}

/** What an app asks to append. */
export interface Draft {
  stream: string;
  kind: string;
  body?: { [key: string]: Value };
  moves?: Move[];
  /** Fingerprints of the events this one was built from: the mesh. They must already be in the chain. */
  links?: Fingerprint[];
  /** The sequence number the writer expects this event to get (optimistic concurrency). Omit to take the next. */
  expect?: number;
  /** The schema version of `kind`'s body. Defaults to 1. */
  v?: number;
  /**
   * Makes a retry safe: the same key with the same draft returns the first receipt instead of appending twice; the
   * same key with a different draft is refused. Transport, not history: it isn't part of the event. (In production
   * the keys live in Redis for 24 hours.)
   */
  idempotencyKey?: string;
}

export interface Event {
  stream: string;
  seq: number;
  /** When, in milliseconds since the epoch, by the service's clock. Order comes from seq and position, not time. */
  at: number;
  /** The id of the key that signed it. */
  actor: string;
  kind: string;
  v: number;
  body: { [key: string]: Value };
  moves: Move[];
  links: Fingerprint[];
  /** The previous event in this stream; 16 zero bytes for a stream's first. */
  prev: Fingerprint;
  fp: Fingerprint;
  /** The device's ECDSA P-256 signature over `fp`. */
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
  /** The LtHash digest of every balance after this block. */
  state: Fingerprint;
}

export interface Block extends BlockHeader {
  fp: Fingerprint;
  /** The door's signature over `fp`. */
  seal: Uint8Array;
}

export interface Receipt {
  event: Event;
  /** Resolves once the event's block is sealed: an app confirms a write to the user only then. */
  sealed: Promise<Block>;
}

export interface Proof {
  event: Omit<Event, "block" | "index">;
  /** The public key of the device that signed it (its enrolment is an event of its own, provable the same way). */
  key: Uint8Array;
  index: number;
  size: number;
  siblings: Fingerprint[];
  block: Block;
}

export interface Break {
  where: "event" | "block" | "anchor" | "state";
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
  breaks: Break[];
}

const ZERO = new Uint8Array(FP);
const eventHash = deriver("babychain 2026-12-18 event");
const blockHash = deriver("babychain 2026-12-18 block");
const stateElement = (account: string, unit: string, balance: number) => new Writer().str(account).str(unit).svar(balance).done();

/** Accounts whose name starts with this are pipes: whatever flows through them must come out. */
export const TRANSIT = "transit/";
export const isTransit = (account: string) => account.startsWith(TRANSIT);

/** The canonical bytes an event's fingerprint is taken over. */
export function eventBytes(e: Pick<Event, "stream" | "seq" | "at" | "actor" | "kind" | "v" | "body" | "moves" | "links" | "prev">): Uint8Array {
  const w = new Writer().str(e.stream).uvar(e.seq).uvar(e.at).str(e.actor).str(e.kind).uvar(e.v).value(e.body);
  w.uvar(e.moves.length);
  for (const m of e.moves) w.str(m.from).str(m.to).uvar(m.amount).str(m.unit);
  w.uvar(e.links.length);
  for (const l of e.links) w.raw(l);
  return w.raw(e.prev).done();
}

export const eventFingerprint = (e: Parameters<typeof eventBytes>[0]) => eventHash(eventBytes(e), FP);
/** A block's leaf seals the event and its signature together. */
export const leafOf = (e: Pick<Event, "fp" | "sig">) => merkle.leaf(concat(e.fp, e.sig));

export function headerBytes(h: BlockHeader): Uint8Array {
  return new Writer().uvar(h.height).uvar(h.at).raw(h.prev).raw(h.root).uvar(h.count).raw(h.state).done();
}
export const blockFingerprint = (h: BlockHeader) => blockHash(headerBytes(h), FP);

function checkMove(m: Move) {
  if (!m.from || !m.to || m.from === m.to) throw new Error("babychain: a move goes from one account to another");
  if (!Number.isSafeInteger(m.amount) || m.amount <= 0) throw new Error(`babychain: a move's amount is a positive whole number, got ${m.amount}`);
  if (!m.unit) throw new Error("babychain: a move names its unit");
}

/** Balances, their state print and the age of every open pipe: the projection apps read. */
class Books {
  balances = new Map<string, number>(); // "account\u0000unit" -> balance
  print = new LtHash();
  openSince = new Map<string, number>(); // transit "account\u0000unit" -> when it last left zero

  /** Applies every move or none: balances are checked for overflow before anything changes. */
  apply(moves: Move[], at: number) {
    const next = new Map<string, number>();
    for (const m of moves)
      for (const [account, delta] of [[m.from, -m.amount], [m.to, m.amount]] as const) {
        const k = account + "\u0000" + m.unit;
        const after = (next.get(k) ?? this.balances.get(k) ?? 0) + delta;
        if (!Number.isSafeInteger(after)) throw new Error("babychain: a balance would overflow");
        next.set(k, after);
      }
    for (const m of moves) {
      this.shift(m.from, m.unit, -m.amount, at);
      this.shift(m.to, m.unit, m.amount, at);
    }
  }

  private shift(account: string, unit: string, delta: number, at: number) {
    const k = account + "\u0000" + unit;
    const before = this.balances.get(k) ?? 0;
    const after = before + delta;
    if (before !== 0) this.print.remove(stateElement(account, unit, before));
    if (after !== 0) this.print.add(stateElement(account, unit, after));
    if (after === 0) this.balances.delete(k);
    else this.balances.set(k, after);
    if (isTransit(account)) {
      if (after === 0) this.openSince.delete(k);
      else if (before === 0) this.openSince.set(k, at);
    }
  }

  /** Every unit's balances add up to zero: double entry's checksum. */
  balanced(): boolean {
    const sums = new Map<string, number>();
    for (const [k, b] of this.balances) {
      const unit = k.slice(k.indexOf("\u0000") + 1);
      sums.set(unit, (sums.get(unit) ?? 0) + b);
    }
    for (const s of sums.values()) if (s !== 0) return false;
    return true;
  }
}

export interface Options {
  /** The service's clock. Injected in tests. */
  clock?: () => number;
  /** A block closes this long after its first event, in ms. Production: ~100. 0 means only by `seal()`. */
  blockEvery?: number;
}

export class Babychain {
  /** Every event, in the order it was appended. */
  readonly log: Event[] = [];
  readonly blocks: Block[] = [];
  private readonly streams = new Map<string, Event[]>();
  private readonly byFp = new Map<string, Event>();
  private readonly keys = new Map<string, Uint8Array>(); // enrolled key id -> public key
  private books = new Books();
  private open: Event[] = [];
  private waiting: Array<(b: Block) => void> = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly retries = new Map<string, { draft: string; receipt: Receipt }>();
  private readonly clock: () => number;
  private readonly blockEvery: number;

  private constructor(
    private chainName: string,
    private door: Signer,
    opts: Options,
  ) {
    this.clock = opts.clock ?? (() => Date.now());
    this.blockEvery = opts.blockEvery ?? 0;
  }

  /**
   * A new Babychain. Its genesis event records its name and the door's public key, signed by the door, and is
   * sealed at once as block 0: from then on, the door's key is the root every seal is checked against.
   */
  static async create(name: string, door: Signer, opts: Options = {}): Promise<Babychain> {
    const chain = new Babychain(name, door, opts);
    chain.keys.set(door.id, door.publicKey);
    await chain.write(door, { stream: "babychain", kind: "genesis", body: { name, door: door.publicKey } });
    await chain.seal();
    return chain;
  }

  /** Enrolls a device's key, so events it signs are accepted. The enrolment itself is an event the door signs. */
  async enroll(device: Signer, label: string): Promise<Receipt> {
    const r = await this.write(this.door, { stream: "keys", kind: "key.enrolled", body: { key: device.publicKey, label } });
    this.keys.set(device.id, device.publicKey);
    return r;
  }

  /** Appends an event signed by `device`. Appends are serialized; streams don't wait on each other's blocks. */
  append(device: Signer, draft: Draft): Promise<Receipt> {
    if (!this.keys.has(device.id)) return Promise.reject(new Error(`babychain: key ${device.id} is not enrolled`));
    return this.write(device, draft);
  }

  private write(signer: Signer, d: Draft): Promise<Receipt> {
    const run = this.queue.then(() => this.writeNow(signer, d));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async writeNow(signer: Signer, d: Draft): Promise<Receipt> {
    const asked = d.idempotencyKey ? hex(eventHash(new Writer().str(signer.id).str(d.stream).str(d.kind).value(d.body ?? {}).value((d.moves ?? []).map((m) => [m.from, m.to, m.amount, m.unit])).value(d.links ?? []).done(), FP)) : "";
    if (d.idempotencyKey) {
      const seen = this.retries.get(d.idempotencyKey);
      if (seen && seen.draft === asked) return seen.receipt;
      if (seen) throw new Error(`babychain: idempotency key ${d.idempotencyKey} was used for a different event`);
    }
    // copies, not the caller's own objects: a draft reused or changed after append() must not reach history
    const moves = (d.moves ?? []).map((m) => ({ from: m.from, to: m.to, amount: m.amount, unit: m.unit }));
    moves.forEach(checkMove);
    const links = (d.links ?? []).map((l) => l.slice());
    const body = d.body ? (decodeValue(encodeValue(d.body)) as { [key: string]: Value }) : {};
    for (const l of links) if (!this.byFp.has(hex(l))) throw new Error(`babychain: link ${hex(l)} is not in this chain`);
    const stream = this.streams.get(d.stream) ?? [];
    const seq = stream.length;
    if (d.expect !== undefined && d.expect !== seq) throw new Error(`babychain: ${d.stream} is at ${seq}, not ${d.expect}`);
    const draft = {
      stream: d.stream,
      seq,
      at: this.clock(),
      actor: signer.id,
      kind: d.kind,
      v: d.v ?? 1,
      body,
      moves,
      links,
      prev: seq ? stream[seq - 1].fp : ZERO,
    };
    eventBytes(draft); // throws on anything that can't be encoded, before anything changes
    const fp = eventFingerprint(draft);
    const sig = await signer.sign(fp);
    const event: Event = { ...draft, fp, sig, block: -1, index: this.open.length };
    this.books.apply(moves, event.at);
    stream.push(event);
    this.streams.set(d.stream, stream);
    this.byFp.set(hex(fp), event);
    this.log.push(event);
    this.open.push(event);
    const sealed = new Promise<Block>((res) => this.waiting.push(res));
    if (this.blockEvery > 0 && !this.timer) this.timer = setTimeout(() => void this.seal(), this.blockEvery);
    const receipt = { event, sealed };
    if (d.idempotencyKey) this.retries.set(d.idempotencyKey, { draft: asked, receipt });
    return receipt;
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
    const header: BlockHeader = {
      height,
      at: this.clock(),
      prev: height ? this.blocks[height - 1].fp : ZERO,
      root: merkle.root(this.open.map(leafOf)),
      count: this.open.length,
      state: this.books.print.digest(),
    };
    const fp = blockFingerprint(header);
    const block: Block = { ...header, fp, seal: await this.door.sign(fp) };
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

  get name(): string {
    return this.chainName;
  }

  get doorKey(): Uint8Array {
    return this.door.publicKey;
  }

  get pending(): readonly Event[] {
    return this.open;
  }

  stream(name: string): readonly Event[] {
    return this.streams.get(name) ?? [];
  }

  streamNames(): string[] {
    return [...this.streams.keys()];
  }

  get(fp: Fingerprint | string): Event | undefined {
    return this.byFp.get(typeof fp === "string" ? fp : hex(fp));
  }

  balance(account: string, unit: string): number {
    return this.books.balances.get(account + "\u0000" + unit) ?? 0;
  }

  balances(): { account: string; unit: string; balance: number }[] {
    return [...this.books.balances].map(([k, balance]) => {
      const [account, unit] = k.split("\u0000");
      return { account, unit, balance };
    });
  }

  /** Pipes that haven't emptied: each one is something missing, late or wrong, with how long it has been open. */
  openPipes(now = this.clock()): { account: string; unit: string; balance: number; age: number }[] {
    return [...this.books.openSince].map(([k, since]) => {
      const [account, unit] = k.split("\u0000");
      return { account, unit, balance: this.balance(account, unit), age: now - since };
    });
  }

  /** The 16-byte fingerprint of every balance right now. */
  statePrint(): Fingerprint {
    return this.books.print.digest();
  }

  /** Everything an event was built from, all the way down: the part of the mesh its value depends on. */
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

  /** What would stop matching if this event changed: everything that links to it, and what follows it in its stream. */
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
    const members = this.byBlock().get(e.block)!;
    const event: Proof["event"] = { stream: e.stream, seq: e.seq, at: e.at, actor: e.actor, kind: e.kind, v: e.v, body: e.body, moves: e.moves, links: e.links, prev: e.prev, fp: e.fp, sig: e.sig };
    return { event, key: this.keys.get(e.actor)!, index: e.index, size: members.length, siblings: merkle.path(members.map(leafOf), e.index), block: this.blocks[e.block] };
  }

  /** Sealed events grouped by block, in leaf order. */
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

  // ---- auditing

  /**
   * Replays everything from scratch and checks it all: every fingerprint, every link back in its stream, every
   * link in the mesh, every signature against keys enrolled before it, every block's root, chain and seal, double
   * entry and the state print after every block. With `anchors` (height -> block fingerprint, kept somewhere this
   * chain's operators don't control), it also says whether this is the Babychain those anchors name.
   */
  async verify(anchors: Map<number, string> = new Map()): Promise<Report> {
    const breaks: Break[] = [];
    const keys = new Map<string, Uint8Array>();
    const last = new Map<string, Event>();
    const seen = new Set<string>();
    const books = new Books();
    let signatures = 0;
    let doorKey: Uint8Array | null = null;
    // a snapshot: blocks keep sealing while the signatures are checked (each one awaits), and the replay must see
    // the chain as it was when it started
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
        if (e.kind === "genesis" && h === 0 && e.body.door instanceof Uint8Array) {
          doorKey = e.body.door;
          keys.set(idOf(doorKey), doorKey);
        }
        const key = keys.get(e.actor);
        signatures++;
        if (!key || !(await verifySignature(key, fp, e.sig))) breaks.push({ where: "event", height: h, ref, what: key ? "its signature doesn't match" : "it's signed by a key that wasn't enrolled" });
        if (e.kind === "key.enrolled" && doorKey && e.actor === idOf(doorKey) && e.body.key instanceof Uint8Array) keys.set(idOf(e.body.key), e.body.key);
        try {
          e.moves.forEach(checkMove);
          books.apply(e.moves, e.at);
        } catch (err) {
          breaks.push({ where: "event", height: h, ref, what: (err as Error).message });
        }
        last.set(e.stream, e);
        seen.add(hex(e.fp));
      }
      const header: BlockHeader = { ...b, root: merkle.root(members.map(leafOf)), count: members.length, prev: h ? blocks[h - 1].fp : ZERO, state: books.print.digest() };
      if (!equal(header.root, b.root) || header.count !== b.count) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "its events no longer match its root" });
      if (!equal(header.prev, b.prev)) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "it doesn't link to the block before it" });
      if (!equal(header.state, b.state)) breaks.push({ where: "state", height: h, ref: `block ${h}`, what: "the balances after it don't match the state print it committed to" });
      if (!books.balanced()) breaks.push({ where: "state", height: h, ref: `block ${h}`, what: "debits and credits don't sum to zero" });
      const fp = blockFingerprint(b);
      if (!equal(fp, b.fp)) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "its header no longer matches its fingerprint" });
      signatures++;
      if (!doorKey || !(await verifySignature(doorKey, b.fp, b.seal))) breaks.push({ where: "block", height: h, ref: `block ${h}`, what: "its seal isn't the door's" });
      const anchor = anchors.get(h);
      if (anchor && anchor !== hex(b.fp)) breaks.push({ where: "anchor", height: h, ref: `block ${h}`, what: "it isn't the block the anchor names: this is a different Babychain" });
    }
    for (const [h, a] of anchors) if (h >= blocks.length) breaks.push({ where: "anchor", height: h, ref: `block ${h}`, what: `the anchor names block ${h} (${a.slice(0, 8)}…), which this copy doesn't have` });
    breaks.sort((a, b) => a.height - b.height);
    return { ok: breaks.length === 0, head, events, blocks: blocks.length, signatures, breaks };
  }

  // ---- packing: the whole chain as bytes, without what can be worked out again

  /**
   * The chain as one compact file. Left out because they can be recomputed: every fingerprint, every prev, every
   * sequence number, every block's root and count (all checked on load). Strings are written once, in a table;
   * times as deltas; links as (block, index) instead of 16 bytes. Signatures can't be recomputed: they are most of
   * the bytes, and the price of knowing who.
   */
  pack(): Uint8Array {
    const table = new Map<string, number>();
    const strs: string[] = [];
    const s = (x: string) => {
      let i = table.get(x);
      if (i === undefined) {
        i = strs.length;
        table.set(x, i);
        strs.push(x);
      }
      return i;
    };
    // (The name and the door's key are not written apart: they are in the genesis event, where they are sealed.)
    const body = new Writer();
    body.uvar(this.blocks.length);
    let t = 0;
    const byBlock = this.byBlock();
    for (const b of this.blocks) {
      const members = byBlock.get(b.height) ?? [];
      body.svar(b.at - t).uvar(members.length).raw(b.state).raw(b.seal);
      t = b.at;
      for (const e of members) {
        body.uvar(s(e.stream)).svar(e.at - t).uvar(s(e.actor)).uvar(s(e.kind)).uvar(e.v).value(e.body);
        t = e.at;
        body.uvar(e.moves.length);
        for (const m of e.moves) body.uvar(s(m.from)).uvar(s(m.to)).uvar(m.amount).uvar(s(m.unit));
        body.uvar(e.links.length);
        for (const l of e.links) {
          const target = this.get(l)!;
          body.uvar(b.height - target.block).uvar(target.index);
        }
        body.raw(e.sig);
      }
    }
    const head = new Writer().raw(new TextEncoder().encode("BBC1")).uvar(strs.length);
    for (const x of strs) head.str(x);
    return concat(head.done(), body.done());
  }

  /** Rebuilds a chain from `pack()`'s bytes. Nothing is trusted: call `verify()` to check it. */
  static unpack(bytes: Uint8Array): Babychain {
    const r = new Reader(bytes);
    if (new TextDecoder().decode(r.raw(4)) !== "BBC1") throw new Error("babychain: not a packed Babychain");
    const strs: string[] = [];
    for (let i = r.uvar(); i > 0; i--) strs.push(r.str());
    const sealOnly = (publicKey: Uint8Array): Signer => ({ id: idOf(publicKey), publicKey, sign: () => Promise.reject(new Error("babychain: an unpacked copy can't seal")) });
    const chain = new Babychain("", sealOnly(new Uint8Array(65)), {});
    const placed = new Map<string, Event>(); // "block:index" -> event, to resolve links
    const nBlocks = r.uvar();
    let t = 0;
    for (let h = 0; h < nBlocks; h++) {
      const at = t + r.svar();
      t = at;
      const count = r.uvar();
      const state = r.raw(FP);
      const seal = r.raw(64);
      const members: Event[] = [];
      for (let i = 0; i < count; i++) {
        const stream = strs[r.uvar()];
        const eAt = t + r.svar();
        t = eAt;
        const actor = strs[r.uvar()];
        const kind = strs[r.uvar()];
        const v = r.uvar();
        const body = r.value() as Event["body"];
        const moves: Move[] = [];
        for (let m = r.uvar(); m > 0; m--) moves.push({ from: strs[r.uvar()], to: strs[r.uvar()], amount: r.uvar(), unit: strs[r.uvar()] });
        const links: Fingerprint[] = [];
        for (let l = r.uvar(); l > 0; l--) {
          const back = r.uvar();
          const idx = r.uvar();
          const target = placed.get(`${h - back}:${idx}`);
          if (!target) throw new Error("babychain: a link points nowhere");
          links.push(target.fp);
        }
        const sig = r.raw(64);
        const prior = chain.streams.get(stream) ?? [];
        const draft = { stream, seq: prior.length, at: eAt, actor, kind, v, body, moves, links, prev: prior.length ? prior[prior.length - 1].fp : ZERO };
        const e: Event = { ...draft, fp: eventFingerprint(draft), sig, block: h, index: i };
        prior.push(e);
        chain.streams.set(stream, prior);
        chain.byFp.set(hex(e.fp), e);
        chain.log.push(e);
        members.push(e);
        placed.set(`${h}:${i}`, e);
        chain.books.apply(moves, eAt);
        if (kind === "genesis" && h === 0 && i === 0 && body.door instanceof Uint8Array) {
          chain.door = sealOnly(body.door);
          chain.chainName = typeof body.name === "string" ? body.name : "";
          chain.keys.set(chain.door.id, body.door);
        }
        if (kind === "key.enrolled" && body.key instanceof Uint8Array) chain.keys.set(idOf(body.key), body.key);
      }
      const header: BlockHeader = { height: h, at, prev: h ? chain.blocks[h - 1].fp : ZERO, root: merkle.root(members.map(leafOf)), count, state };
      chain.blocks.push({ ...header, fp: blockFingerprint(header), seal });
    }
    if (!r.done) throw new Error("babychain: trailing bytes");
    return chain;
  }
}

/**
 * Checks a proof offline: the event's fingerprint from its contents, its leaf, the path up to the block's root,
 * the block's fingerprint from its header, and the door's seal on it. `doorKey` is the door's public key, known
 * from the chain's genesis or from wherever the anchors are kept.
 */
export async function verifyProof(p: Proof, doorKey: Uint8Array): Promise<{ ok: boolean; steps: { step: string; ok: boolean }[] }> {
  const fp = eventFingerprint(p.event);
  // the tree's shape comes from the sealed header, not from the proof: a size the block didn't commit to could move
  // a real leaf to another place and still reach the root
  const placed = p.size === p.block.count && Number.isInteger(p.index) && p.index >= 0 && p.index < p.size;
  const steps = [
    { step: "the event's contents give its fingerprint", ok: equal(fp, p.event.fp) },
    { step: "the device that signed it is the one it names", ok: idOf(p.key) === p.event.actor && (await verifySignature(p.key, fp, p.event.sig)) },
    { step: "its leaf climbs to the block's root", ok: placed && merkle.verifyPath(leafOf({ fp, sig: p.event.sig }), p.index, p.size, p.siblings, p.block.root) },
    { step: "the block's header gives its fingerprint", ok: equal(blockFingerprint(p.block), p.block.fp) },
    { step: "the door sealed that block", ok: await verifySignature(doorKey, p.block.fp, p.block.seal) },
  ];
  return { ok: steps.every((s) => s.ok), steps };
}

export { createSigner, type Signer };
