# Babychain

A history that can only grow, where every record proves where it came from.

Babychain takes the three ideas that make a blockchain trustworthy (the hash, the chain, the block) and rebuilds
them for an organisation that is the only author of its own books. It drops the expensive part, agreement among
strangers, because there are no strangers. What's left is small, fast and still hard to fool: change anything
written in the past and the copy stops verifying, so it is no longer *this* Babychain. It's a fork, a new element.

- **Live explainer:** https://magi0s.vercel.app/ad/babychain
- **Format, normatively:** [`SPEC.md`](./SPEC.md)
- **Code:** this folder. TypeScript, no dependencies, runs in browsers and in Node 20+.
- **Tests:** `npm i --no-save esbuild@0.24.2 && node scripts/babychain/test.mjs`

```ts
import { Babychain, createSigner, verifyProof } from "@/lib/babychain";

const door = await createSigner();                 // the service's key (an HSM in production)
const chain = await Babychain.create("adelante", door, { blockEvery: 100 });

const phone = await createSigner();                // a device key; its private half never leaves the device
await chain.enroll(phone, "Ana's phone");

const { event, sealed } = await chain.append(phone, {
  stream: "order/0142",
  kind: "material.requested",
  body: { material: "varilla #3", obra: 7 },
  moves: [{ from: "world/supplier", to: "transit/requested", amount: 1200, unit: "kg" }],
  idempotencyKey: "req-7f3a",                      // a retry won't append twice
});
await sealed;                                      // confirm to the user only now: it's in a sealed block

const proof = chain.prove(event.fp);               // ~10 fingerprints for a 1,000-event block
await verifyProof(proof, chain.doorKey);           // offline, anywhere: { ok: true, steps: [...] }
await chain.verify();                              // replays and checks everything
```

## Why not a blockchain

A blockchain's one real job is letting parties who don't trust each other agree on a single history with no
referee. Hashes, chains and blocks serve that; consensus (proof of work, proof of stake) is what makes rewriting
the past *impossible* rather than merely *visible*, and it is where almost all the cost lives. With one owner,
consensus is theatre: the owner could still rewrite everything, so you'd have a slow database. That's why most
enterprise blockchains died (IBM and Maersk shut TradeLens down in 2022–23).

Babychain keeps the half that's useful to one owner and makes it cheap:

| Blockchain | Babychain |
|---|---|
| One global chain; every write waits for the last | One chain per record (stream); streams append in parallel |
| A block is a puzzle strangers race to solve | A block is a timer: whatever arrived in the last ~100 ms, sealed under one Merkle root |
| Consensus makes rewriting impossible | Signatures, seals and external anchors make rewriting *visible*; clearing makes omissions visible |
| Everything public, replicated, forever | Personal data beside the chain, erasable; the chain stays intact |
| Integrity from hashes | Integrity from hashes **and** from accounting (double entry, clearing) |

## How it works

### 1. Hash

Every fingerprint is BLAKE3, cut to 16 bytes (128 bits), taken over canonical bytes. BLAKE3 is a real
cryptographic hash and runs at about a million 100-byte events per second in plain JavaScript, so a weak hash
would save nothing; a strong one means nothing has to migrate the day an auditor asks. Each kind of thing hashed
(event, leaf, node, block, key id, commitment, state element) has its own derivation context, so a fingerprint of
one kind can never be passed off as another. The bytes are canonical (`bytes.ts`): the same event always encodes
the same way, on any machine. JSON can't promise that, and floats are refused outright: money is whole céntimos.

### 2. Chain, and the mesh

Each record is a **stream** (`order/0142`, `obra/7`, `crew/14`). Every event carries its stream's sequence number
and the fingerprint of the event before it in that stream. Change one and every later fingerprint in the stream
stops matching. One global chain would make every write wait for the previous fingerprint; per-record chains
append in parallel and each only has to agree with itself (in Redis, one compare-and-set on the stream's head).

An event built from others names their fingerprints (`links`). That turns streams into a **mesh**: a received
load links to its purchase, which links to its approval, which links to its request. Change the request and
everything built on it stops matching, all the way down (`dependents()`); ask for any number's ancestry and you
get the whole tree it rests on (`lineage()`). Git works the same way, each commit naming its parents.

### 3. Block

A block isn't mined; it's sealed. Every ~100 ms (or on `seal()`), everything appended since the last block goes
under one **Merkle root** (RFC 6962's tree, the one Certificate Transparency's public logs use). The header holds
the height, the time, the previous block's fingerprint, the root, the count and the **state print**; its
fingerprint is signed by the **door** (the Babychain service's key). Blocks chain to each other, about ten links a
second: the global integrity of a blockchain without a global bottleneck.

The block is also the unit of durability: in production it is written to Postgres in one transaction, one disk
sync for a hundred writes instead of a hundred. A write is confirmed to the user only when its block is sealed and
committed (`receipt.sealed`).

### 4. Proofs: a number that proves itself

With a Merkle tree, one event proves it belongs to its block with about log2(n) sibling fingerprints: ten for a
1,000-event block, 160 bytes. A proof (`prove()`) carries the event, the signer's public key, the path and the
block header; `verifyProof()` checks the event's fingerprint, the device's signature, the climb to the root, the
header's fingerprint and the door's seal, offline. So a number in a calculator (Cal35) can carry its value, its
history and its proof in a few hundred bytes, and anyone can check it without downloading the chain.

### 5. Signatures: who, and through which door

- **Who.** Every event is signed (ECDSA P-256) by the key of the person's device. WebCrypto creates it
  non-extractable: no one, not even whoever runs the servers, can lift it and sign as that person. With passkeys
  it lives in the phone's secure chip and signs with Face ID.
- **Which door.** A web app can't hold a key of its own (anything shipped in its code is public), so the
  Babychain service seals each block with its key. In production that key lives in a hardware security module
  (Azure Key Vault Managed HSM); the service asks it to sign and never sees it, and every use is logged.
- **Keys are history too.** The genesis event records the door's public key; each device key is enrolled by an
  event the door signs. Keys can't be swapped silently, because the keyring is in the chain.

### 6. Accounting as integrity

Borrowed from Stripe's Ledger ("an immutable and auditable log", about five billion events a day): its integrity
comes less from hashing than from accounting.

- **Double entry.** Things move between accounts (`moves`), so every unit's balances sum to zero. A block where
  they don't is rejected before it is even hashed: the books are the first checksum, and it's free.
- **Clearing.** In-between accounts are pipes (`transit/…`); whatever flows in must flow out. Rebar goes
  requested → approved → bought → received → installed, and each pipe must empty. A pipe that doesn't
  (`openPipes()`, with its age) is something missing, late or wrong, found by one query. **Hashes prove nothing
  was changed; clearing proves nothing is missing.** You need both.

### 7. The state print

The chain guards the past; **LtHash** guards the present. Every balance together has one 2 KiB fingerprint,
updated per change in constant time by subtracting the old balance's hash and adding the new one (Meta runs the
same construction in production). Each block header commits to its 16-byte digest. In production Redis keeps the
running print and Postgres's tables recompute it: if they ever differ, or someone edits a table by hand, one
comparison shows it.

### 8. Erasure

An event never holds personal data, only a salted commitment to it (`Vault.seal()`). The vault keeps the salt
and the value. `forget()` deletes them: the value is gone for good, every fingerprint still matches, and nothing
can be checked against the commitment without the salt (crypto-shredding). That's how "never erase" and the
right to deletion (Costa Rica's Ley 8968, GDPR) can both hold.

### 9. Packing

`pack()` writes the chain without anything that can be worked out again: no fingerprints, prevs, sequence
numbers, roots or counts (all recomputed and checked on load), strings once in a table, times as deltas, links as
(block, index) instead of 16 bytes. Measured on 5,000 events: **86 to 101 bytes per event**, depending on how much
the bodies hold, against 456 as JSON. 64 of those are the device's signature, the price of knowing who.

## Identity, forks and anchors

What a Babychain *is*, is its **head**: its last block's fingerprint. Any change to any past byte changes the head,
so a tampered copy is simply a different Babychain.

One caveat matters more than any other: whoever controls the database could rebuild the whole chain from the
tampered point on, and every fingerprint in the fake would match itself. Two things stop that:

1. **Signatures.** The rebuilder can redo fingerprints but not device signatures (keys can't be lifted) nor the
   door's seals (the key is in an HSM). `verify()` reports both.
2. **Anchors.** Once a day the head goes somewhere the operators don't control alone: an auditor's inbox, or free
   public timestamping such as OpenTimestamps. `verify(anchors)` checks the chain against them. Without an
   anchor the fake becomes the original; with one, the rule holds.

The tests do exactly this attack (`tamper and rebuild`): the fingerprints check out, and the signatures, the seals
and the anchor give it away.

## Threat model, honestly

| Threat | Caught by |
|---|---|
| A row edited by hand in the database | Fingerprints: `verify()` breaks at that block |
| The chain rebuilt after an edit | Device signatures, door seals, external anchors |
| An event deleted or never recorded | Stream sequence gaps, clearing (pipes that never empty), the daily anchor's count |
| Redis and Postgres drifting apart, or a projection edited | The state print |
| A personal-data deletion request | The vault: forget, and the chain still verifies |
| A real user signing something false | Not caught. The signature proves who said it, not that it's true; it makes them accountable |
| A dishonest operator of the running service signing false events going forward | Not stopped. Narrowed by clearing and by key-use logs reviewed outside the platform team |

Against its own people, the realistic goal is that no one can tamper *silently*, not that no one can tamper at
all. That comes from separating roles as much as from cryptography: whoever writes the system shouldn't be the
only one who can verify it.

## Production shape (the dev stack)

This folder is the reference implementation and runs in memory. In production the same format sits on two stores:

| Layer | Holds | Why |
|---|---|---|
| **Redis** (hot) | each stream's head (seq + fingerprint), current balances, the running state print, the open block, idempotency keys (24 h) | Small, fast; memory holds only keys and what's open |
| **Postgres** (cold) | events (append-only, partitioned by month, update and delete refused by trigger), blocks, snapshots, the tables apps read | The permanent record; queries; backups |
| **Outside** | the day's last head | The only thing that makes tampering visible to someone outside the platform team |

The append path: the service checks the person's Entra session, the device signature and the expected sequence
(one atomic Lua script on the stream's head: [`redis.lua`](./redis.lua)), and buffers the event in the open
block. The sealer closes the block every ~100 ms, builds the root, asks the HSM to sign, writes the block and its
events to Postgres in one transaction ([`postgres.sql`](./postgres.sql)), and only then resolves the receipts.

Two rules that matter:

1. **Redis is never the only copy of a confirmed fact.** In its usual setting it can lose up to a second of writes
   in a crash. A write is confirmed only after its block is committed to Postgres: at most ~100 ms of waiting.
2. **One sealer, supervised.** A single process builds blocks. If it dies, writes wait until it's back. Simple,
   and fine at this scale.

## Ideas not built yet

- **Compression as prediction.** Store each event as the difference from what the organisation habitually does
  (the 400th standard rebar request as "template 17, quantity 12, obra 3"). Routine would cost a few bytes, and
  bytes per event would measure surprise: a spike flags an anomaly for free. Speculative; needs a prototype.
- **Hot set = what hasn't cleared.** Once a flow clears to zero, fold its in-between events into one sealed
  summary and evict them from Redis. Memory would scale with work in progress, not with history.
- **Fewer signature bytes.** Signatures are three quarters of a packed event. Signing only at commit points
  (approve, freeze, close) with passkeys, or aggregating them, would shrink that.

## Files

| File | What it is |
|---|---|
| `index.ts` | The public surface |
| `ledger.ts` | Streams, blocks, mesh, moves, clearing, verify, proofs, packing |
| `blake3.ts` | BLAKE3, with keyed and derive_key modes and the XOF |
| `bytes.ts` | Canonical encoding, hex helpers |
| `merkle.ts` | RFC 6962 tree, audit paths |
| `lthash.ts` | LtHash16, the state print |
| `keys.ts` | ECDSA P-256 signers (WebCrypto, non-extractable) |
| `vault.ts` | Salted commitments and erasure |
| `babychain.test.ts`, `test-vectors.json` | The tests and BLAKE3's vectors |
| `SPEC.md` | The format, byte for byte |
| `postgres.sql`, `redis.lua` | The production stores' reference shapes (not deployed from here) |

## References

- BLAKE3 specification and test vectors: https://github.com/BLAKE3-team/BLAKE3-specs
- RFC 6962, Certificate Transparency (Merkle tree hash and audit paths): https://www.rfc-editor.org/rfc/rfc6962
- Lewi, Kim, Maykov, Weis, *Securing Update Propagation with Homomorphic Hashing* (LtHash), ePrint 2019/227:
  https://eprint.iacr.org/2019/227
- Stripe, *Ledger: Stripe's system for tracking and validating money movement* (2024):
  https://stripe.dev/blog/ledger-stripe-system-for-tracking-and-validating-money-movement
- Stripe's idempotency keys: https://docs.stripe.com/api/idempotent_requests
