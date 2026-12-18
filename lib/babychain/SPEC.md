# Babychain format, version 1

This is the normative description of Babychain's bytes. Any implementation that follows it produces the same
fingerprints, the same blocks and the same packed files as `lib/babychain`. Where this document and the code
disagree, it's a bug in one of them; the tests (`babychain.test.ts`) are the tiebreaker until it's fixed.

The words MUST, MUST NOT and SHOULD are used as in RFC 2119.

## 1. Primitives

### 1.1 Hash

BLAKE3 in `derive_key` mode, one context string per purpose. `H(ctx, bytes, n)` means the first `n` bytes of
BLAKE3's derive_key output for context `ctx` over `bytes`. A **fingerprint** is `H(ctx, bytes, 16)`.

| Purpose | Context string |
|---|---|
| Event fingerprint | `babychain 2026-12-18 event` |
| Block fingerprint | `babychain 2026-12-18 block` |
| Merkle leaf | `babychain 2026-12-18 merkle leaf` |
| Merkle node | `babychain 2026-12-18 merkle node` |
| LtHash element (2048 bytes of XOF) | `babychain 2026-12-18 lthash element` |
| LtHash digest | `babychain 2026-12-18 lthash digest` |
| Key id (8 bytes) | `babychain 2026-12-18 key id` |
| Vault commitment | `babychain 2026-12-18 vault commitment` |

### 1.2 Integers and strings

- `uvar(n)`: unsigned LEB128, `0 ≤ n ≤ 2^53 − 1`. Seven bits per byte, least significant group first, high bit set
  on every byte but the last. Encoders MUST use the shortest form.
- `svar(n)`: zigzag (`n ≥ 0 → 2n`, `n < 0 → −2n − 1`) then `uvar`. `|n| ≤ ⌊(2^53 − 1) / 2⌋`.
- `bytes(b)`: `uvar(len(b))` then `b`.
- `str(s)`: `bytes(UTF-8(s))`.
- `raw(b)`: `b` with no length (fixed-size fields: fingerprints, signatures).

### 1.3 Value trees

An event body is a value tree, written as a tag byte then its payload:

| Tag | Type | Payload |
|---|---|---|
| 0 | null | none |
| 1 | false | none |
| 2 | true | none |
| 3 | integer | `svar(n)` |
| 4 | string | `str(s)` |
| 5 | byte string | `bytes(b)` |
| 6 | list | `uvar(count)`, then each value |
| 7 | map | `uvar(count)`, then for each entry `str(key)` and the value, keys sorted by their UTF-8 bytes, no duplicates |
| 8 | sealed | `raw(commitment)`, 16 bytes (§6) |

There are no floats. Amounts are integers in a unit's smallest denomination (céntimos, grams).

### 1.4 Signatures and keys

ECDSA on P-256 with SHA-256, signatures as the 64-byte `r ‖ s` (IEEE P1363, what WebCrypto produces). Public keys
are the 65-byte uncompressed point. A key's **id** is the lowercase hex of `H("…key id", publicKey, 8)`: 16
characters.

## 2. Events

### 2.1 Fields

| Field | Type | Meaning |
|---|---|---|
| `stream` | string | The record this event belongs to, e.g. `order/0142` |
| `seq` | uint | Its place in the stream, from 0, no gaps |
| `at` | uint | Milliseconds since the Unix epoch, by the service's clock |
| `actor` | string | The id of the key that signed it |
| `kind` | string | What happened, e.g. `material.received` |
| `v` | uint | The schema version of `kind`'s body |
| `body` | map | The event's data (§1.3) |
| `moves` | list of moves | Quantities moving between accounts (§4) |
| `links` | list of fingerprints | Events this one was built from; each MUST be earlier in the chain |
| `prev` | fingerprint | The fingerprint of the event at `seq − 1` in the same stream, or 16 zero bytes when `seq = 0` |

A move is `(from: string, to: string, amount: uint > 0, unit: string)` with `from ≠ to`.

### 2.2 Fingerprint

```
eventBytes = str(stream) uvar(seq) uvar(at) str(actor) str(kind) uvar(v) value(body)
             uvar(len(moves)) { str(from) str(to) uvar(amount) str(unit) }*
             uvar(len(links)) { raw(link) }*
             raw(prev)
fp = H("…event", eventBytes, 16)
```

### 2.3 Signature

`sig = ECDSA-Sign(actor's private key, fp)`. The actor MUST be enrolled (§5) before the event.

## 3. Blocks

### 3.1 Leaves and root

Each event's leaf is `H("…merkle leaf", fp ‖ sig, 16)`, so a block seals signatures as well as contents.

The root over leaves `L[0..n)` follows RFC 6962 §2.1 with Babychain's hashes:

```
root([])      = 16 zero bytes
root([x])     = x
root(L), n>1  = node(root(L[0..k)), root(L[k..n)))   where k is the largest power of two < n
node(a, b)    = H("…merkle node", a ‖ b, 16)
```

An audit path for index `i` lists, bottom up, the sibling at each level where one exists (an odd node at the end of
a level rises unchanged and contributes nothing).

### 3.2 Header

| Field | Type | Meaning |
|---|---|---|
| `height` | uint | 0 for genesis, then +1 |
| `at` | uint | When it was sealed |
| `prev` | fingerprint | The previous block's fingerprint, or 16 zero bytes at height 0 |
| `root` | fingerprint | §3.1 over this block's leaves, in append order |
| `count` | uint | How many events |
| `state` | fingerprint | The state print's digest after this block (§4.3) |

```
headerBytes = uvar(height) uvar(at) raw(prev) raw(root) uvar(count) raw(state)
blockFp     = H("…block", headerBytes, 16)
seal        = ECDSA-Sign(door's private key, blockFp)
```

The chain's **head** is the last block's fingerprint. Two copies are the same Babychain if and only if one's
blocks are a prefix of the other's.

## 4. Accounts

### 4.1 Balances

Applying a move subtracts `amount` from `(from, unit)` and adds it to `(to, unit)`. Balances are signed integers;
an absent balance is 0. After every block, for every unit, the balances MUST sum to 0.

### 4.2 Transit accounts

An account whose name starts with `transit/` is a pipe. At steady state every pipe's balance is 0; a pipe that
stays non-zero marks something missing, late or wrong. Its age is measured from the event that last moved it away
from 0.

### 4.3 State print

LtHash16 over the set of non-zero balances. For a balance, its element is
`E = str(account) str(unit) svar(balance)`, and its lanes are the 1024 little-endian 16-bit words of
`H("…lthash element", E, 2048)`. The print is the lane-wise sum, mod 2^16, of every element's lanes. Changing a
balance from `a` to `b` subtracts `a`'s lanes (if `a ≠ 0`) and adds `b`'s (if `b ≠ 0`). The digest is
`H("…lthash digest", lanes as 2048 little-endian bytes, 16)`.

## 5. Genesis and keys

- The first event of block 0 MUST be: `stream = "babychain"`, `seq = 0`, `kind = "genesis"`, `body = { name: str,
  door: bytes(65) }`, signed by the door's key, with `actor` its id. The door's key is the one that seals every block.
- A device key is accepted from the event after its enrolment: `stream = "keys"`, `kind = "key.enrolled"`,
  `body = { key: bytes(65), label: str }`, signed by the door.

## 6. Vault commitments

`commitment = H("…vault commitment", salt ‖ value(v), 16)` with a fresh random 16-byte `salt`. The salt and the
value are stored outside the chain; erasing them erases the value. A body holds the commitment as tag 8.

## 7. Verification

A copy verifies when all of these hold, replayed in order:

1. Every event's `fp` equals §2.2 over its fields.
2. Every stream's `seq` runs 0, 1, 2… and each `prev` is the fingerprint before it.
3. Every link names an event earlier in the chain.
4. Every event's signature verifies under a key enrolled before it (the door's for genesis and enrolments).
5. Every move is well formed, and every block leaves each unit's balances summing to 0.
6. Every block's `root` and `count` match its events, its `prev` the previous block, its `state` the print after it,
   its fingerprint its header, and its seal the door's key.
7. Every anchor `(height, blockFp)` held outside matches.

Any failure at height `h` means the copy is a different Babychain from block `h` on.

## 8. Proofs

A proof is `(event fields, fp, sig, signer's public key, index, size, siblings, block header, blockFp, seal)`.
It verifies when: §2.2 gives `fp`; the key's id is `actor` and `sig` verifies; `size` equals the header's `count`
and `0 ≤ index < size`, then the leaf climbs by the siblings to `root` (§3.1); §3.2 gives `blockFp`; and `seal`
verifies under the door's key. `size` MUST come from the header: a size the block didn't commit to can place a real
leaf at another index and still reach the root.

## 9. Packed file

Everything recomputable is left out and recomputed on load: fingerprints, `prev`, `seq`, roots, counts, block
fingerprints. Name and door key are read from the genesis event.

```
file   = "BBC1" uvar(nStrings) { str(s) }* uvar(nBlocks) block*
block  = svar(at − t) uvar(count) raw(state) raw(seal) event*          t ← at
event  = uvar(stream#) svar(at − t) uvar(actor#) uvar(kind#) uvar(v) value(body)       t ← at
         uvar(nMoves) { uvar(from#) uvar(to#) uvar(amount) uvar(unit#) }*
         uvar(nLinks) { uvar(blocksBack) uvar(index) }*
         raw(sig)
```

`x#` is an index into the string table; `t` starts at 0 and carries the last time written; a link is the target's
block, counted back from this block (0 = this block), and its index there. Files MUST end exactly after the last
block.

## 10. Production profile (informative)

Blocks close about every 100 ms. A write is confirmed only after its block is committed to durable storage.
Idempotency keys are kept 24 hours and are not part of events. The day's last head is anchored outside the
operators' control. See `README.md`, `postgres.sql` and `redis.lua`.
