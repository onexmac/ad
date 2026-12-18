// The Merkle tree that seals a block.
//
// Same shape as Certificate Transparency's logs (RFC 6962, §2.1): the tree over n leaves splits at the largest
// power of two below n, so any n works without padding, and leaves and inner nodes are hashed under different
// domains so a leaf can never be passed off as a node (the second-preimage attack on naive trees). What it buys:
//
// - a block commits to every event in it with one 16-byte root, and
// - any single event can be proven part of its block with about log2(n) fingerprints (a 1,000-event block: 10
//   of them, 160 bytes), checked offline by anyone who holds the block's header. That is how a number in Cal35 can
//   carry its own proof.

import { deriver } from "./blake3";
import { concat, equal } from "./bytes";

export const FP = 16; // every fingerprint is BLAKE3 cut to 16 bytes (128 bits)

const leafHash = deriver("babychain 2026-12-18 merkle leaf");
const nodeHash = deriver("babychain 2026-12-18 merkle node");

export const leaf = (data: Uint8Array) => leafHash(data, FP);
export const node = (left: Uint8Array, right: Uint8Array) => nodeHash(concat(left, right), FP);

/** The root over already-hashed leaves. The root of no leaves is 16 zero bytes. */
export function root(leaves: Uint8Array[]): Uint8Array {
  if (leaves.length === 0) return new Uint8Array(FP);
  let level = leaves;
  // Bottom-up, pairing neighbours and carrying an odd one up unchanged. For RFC 6962's split this gives the same
  // root as the recursive definition, because the largest-power-of-two split always leaves the odd one at the end.
  while (level.length > 1) {
    const next: Uint8Array[] = [];
    for (let i = 0; i + 1 < level.length; i += 2) next.push(node(level[i], level[i + 1]));
    if (level.length % 2) next.push(level[level.length - 1]);
    level = next;
  }
  return level[0];
}

/** The audit path for leaf `index`: the siblings from the bottom up. */
export function path(leaves: Uint8Array[], index: number): Uint8Array[] {
  if (index < 0 || index >= leaves.length) throw new Error("babychain: no such leaf");
  const out: Uint8Array[] = [];
  let level = leaves;
  let i = index;
  while (level.length > 1) {
    const sib = i ^ 1;
    if (sib < level.length) out.push(level[sib]);
    const next: Uint8Array[] = [];
    for (let j = 0; j + 1 < level.length; j += 2) next.push(node(level[j], level[j + 1]));
    if (level.length % 2) next.push(level[level.length - 1]);
    level = next;
    i >>= 1;
  }
  return out;
}

/** Checks that `leafFp` sits at `index` of a tree of `size` leaves whose root is `expected`. */
export function verifyPath(leafFp: Uint8Array, index: number, size: number, siblings: Uint8Array[], expected: Uint8Array): boolean {
  if (index < 0 || index >= size) return false;
  let h = leafFp;
  let i = index;
  let n = size;
  let k = 0;
  while (n > 1) {
    const sib = i ^ 1;
    if (sib < n) {
      const s = siblings[k++];
      if (!s) return false;
      h = i & 1 ? node(s, h) : node(h, s);
    }
    // an odd one at the end rides up unchanged
    i >>= 1;
    n = Math.ceil(n / 2);
  }
  return k === siblings.length && equal(h, expected);
}
