// BLAKE3, in plain TypeScript, with no dependencies.
//
// Babychain fingerprints everything with BLAKE3: it is a real cryptographic hash (so nothing has to migrate the
// day an auditor asks), and it is fast enough that hashing is never the slow part of an append. This file follows
// the reference implementation in the BLAKE3 paper (https://github.com/BLAKE3-team/BLAKE3-specs) line for line:
// 1 KiB chunks of 64-byte blocks, chaining values merged on a stack as chunks complete, and an extendable output
// (XOF) read from the root node with an incrementing counter. LtHash (./lthash.ts) uses the XOF for its 2 KiB lanes.
//
// It is checked against the official test vectors in lib/babychain/babychain.test.ts.

const IV = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
const PERM = [2, 6, 3, 10, 7, 0, 4, 13, 1, 11, 12, 5, 9, 14, 15, 8];

const CHUNK_START = 1;
const CHUNK_END = 2;
const PARENT = 4;
const ROOT = 8;
const KEYED_HASH = 16;
const DERIVE_KEY_CONTEXT = 32;
const DERIVE_KEY_MATERIAL = 64;

const BLOCK_LEN = 64;
const CHUNK_LEN = 1024;

// Scratch space for the message schedule, reused by every call (JavaScript runs one compression at a time).
const W = new Uint32Array(16);
const T = new Uint32Array(16);

// The compression function. Writes the 16-word state into `out`.
function compress(cv: Uint32Array, m: Uint32Array, counter: number, blockLen: number, flags: number, out: Uint32Array) {
  let s0 = cv[0], s1 = cv[1], s2 = cv[2], s3 = cv[3], s4 = cv[4], s5 = cv[5], s6 = cv[6], s7 = cv[7];
  let s8 = IV[0], s9 = IV[1], s10 = IV[2], s11 = IV[3];
  let s12 = counter >>> 0, s13 = Math.floor(counter / 0x100000000) >>> 0, s14 = blockLen, s15 = flags;
  const w = W;
  const t = T;
  w.set(m);
  for (let round = 0; round < 7; round++) {
    // G on the columns, then on the diagonals; rotations 16, 12, 8, 7.
    let a: number, b: number, c: number, d: number;
    // column 0
    a = s0; b = s4; c = s8; d = s12;
    a = (a + b + w[0]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[1]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s0 = a; s4 = b; s8 = c; s12 = d;
    // column 1
    a = s1; b = s5; c = s9; d = s13;
    a = (a + b + w[2]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[3]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s1 = a; s5 = b; s9 = c; s13 = d;
    // column 2
    a = s2; b = s6; c = s10; d = s14;
    a = (a + b + w[4]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[5]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s2 = a; s6 = b; s10 = c; s14 = d;
    // column 3
    a = s3; b = s7; c = s11; d = s15;
    a = (a + b + w[6]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[7]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s3 = a; s7 = b; s11 = c; s15 = d;
    // diagonal 0
    a = s0; b = s5; c = s10; d = s15;
    a = (a + b + w[8]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[9]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s0 = a; s5 = b; s10 = c; s15 = d;
    // diagonal 1
    a = s1; b = s6; c = s11; d = s12;
    a = (a + b + w[10]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[11]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s1 = a; s6 = b; s11 = c; s12 = d;
    // diagonal 2
    a = s2; b = s7; c = s8; d = s13;
    a = (a + b + w[12]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[13]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s2 = a; s7 = b; s8 = c; s13 = d;
    // diagonal 3
    a = s3; b = s4; c = s9; d = s14;
    a = (a + b + w[14]) | 0; d ^= a; d = (d >>> 16) | (d << 16); c = (c + d) | 0; b ^= c; b = (b >>> 12) | (b << 20);
    a = (a + b + w[15]) | 0; d ^= a; d = (d >>> 8) | (d << 24); c = (c + d) | 0; b ^= c; b = (b >>> 7) | (b << 25);
    s3 = a; s4 = b; s9 = c; s14 = d;
    if (round < 6) {
      for (let i = 0; i < 16; i++) t[i] = w[PERM[i]];
      w.set(t);
    }
  }
  out[0] = s0 ^ s8; out[1] = s1 ^ s9; out[2] = s2 ^ s10; out[3] = s3 ^ s11;
  out[4] = s4 ^ s12; out[5] = s5 ^ s13; out[6] = s6 ^ s14; out[7] = s7 ^ s15;
  out[8] = s8 ^ cv[0]; out[9] = s9 ^ cv[1]; out[10] = s10 ^ cv[2]; out[11] = s11 ^ cv[3];
  out[12] = s12 ^ cv[4]; out[13] = s13 ^ cv[5]; out[14] = s14 ^ cv[6]; out[15] = s15 ^ cv[7];
}

// Little-endian words from a block of up to 64 bytes (zero-padded).
function words(bytes: Uint8Array, at: number, len: number, out: Uint32Array) {
  out.fill(0);
  for (let i = 0; i < len; i++) out[i >> 2] |= bytes[at + i] << (8 * (i & 3));
}

/** A node of the tree, ready to be compressed: either a chunk's last block or a parent of two chaining values. */
type Output = { cv: Uint32Array; block: Uint32Array; counter: number; blockLen: number; flags: number };

function chainingValue(o: Output): Uint32Array {
  const out = new Uint32Array(16);
  compress(o.cv, o.block, o.counter, o.blockLen, o.flags, out);
  return out.slice(0, 8);
}

function rootBytes(o: Output, outLen: number): Uint8Array {
  const out = new Uint8Array(outLen);
  const st = new Uint32Array(16);
  let pos = 0;
  for (let n = 0; pos < outLen; n++) {
    compress(o.cv, o.block, n, o.blockLen, o.flags | ROOT, st);
    for (let i = 0; i < 16 && pos < outLen; i++) {
      const word = st[i];
      for (let b = 0; b < 4 && pos < outLen; b++) out[pos++] = (word >>> (8 * b)) & 0xff;
    }
  }
  return out;
}

function parent(left: Uint32Array, right: Uint32Array, key: Uint32Array, flags: number): Output {
  const block = new Uint32Array(16);
  block.set(left, 0);
  block.set(right, 8);
  return { cv: key, block, counter: 0, blockLen: BLOCK_LEN, flags: flags | PARENT };
}

/** The chunk at `chunk` (index) of `input`, compressed up to its last block, which is returned uncompressed. */
function chunkOutput(input: Uint8Array, at: number, len: number, chunk: number, key: Uint32Array, flags: number): Output {
  let cv = key;
  const block = new Uint32Array(16);
  const st = new Uint32Array(16);
  const blocks = Math.max(1, Math.ceil(len / BLOCK_LEN));
  for (let i = 0; i < blocks - 1; i++) {
    words(input, at + i * BLOCK_LEN, BLOCK_LEN, block);
    compress(cv, block, chunk, BLOCK_LEN, flags | (i === 0 ? CHUNK_START : 0), st);
    cv = st.slice(0, 8);
  }
  const lastLen = len - (blocks - 1) * BLOCK_LEN;
  const last = new Uint32Array(16);
  words(input, at + (blocks - 1) * BLOCK_LEN, lastLen, last);
  return { cv, block: last, counter: chunk, blockLen: lastLen, flags: flags | (blocks === 1 ? CHUNK_START : 0) | CHUNK_END };
}

function run(input: Uint8Array, key: Uint32Array, flags: number, outLen: number): Uint8Array {
  const chunks = Math.max(1, Math.ceil(input.length / CHUNK_LEN));
  const stack: Uint32Array[] = [];
  for (let c = 0; c < chunks; c++) {
    const at = c * CHUNK_LEN;
    const out = chunkOutput(input, at, Math.min(CHUNK_LEN, input.length - at), c, key, flags);
    if (c === chunks - 1) {
      // The last chunk: fold the stack into it from the right, and the root is whatever is left.
      let o = out;
      while (stack.length) o = parent(stack.pop()!, chainingValue(o), key, flags);
      return rootBytes(o, outLen);
    }
    // A completed chunk: merge as many subtrees as the chunk count's trailing zero bits say are now complete.
    let cv = chainingValue(out);
    let total = c + 1;
    while ((total & 1) === 0) {
      cv = chainingValue(parent(stack.pop()!, cv, key, flags));
      total >>= 1;
    }
    stack.push(cv);
  }
  throw new Error("unreachable");
}

const keyWords = (key: Uint8Array) => {
  if (key.length !== 32) throw new Error("blake3: a key is 32 bytes");
  const k = new Uint32Array(8);
  for (let i = 0; i < 32; i++) k[i >> 2] |= key[i] << (8 * (i & 3));
  return k;
};

/** BLAKE3 of `input`, `outLen` bytes long (32 by default; any length, from the XOF). */
export function blake3(input: Uint8Array, outLen = 32): Uint8Array {
  return run(input, IV, 0, outLen);
}

/** Keyed BLAKE3: a MAC under a 32-byte key. */
export function blake3Keyed(key: Uint8Array, input: Uint8Array, outLen = 32): Uint8Array {
  return run(input, keyWords(key), KEYED_HASH, outLen);
}

/**
 * BLAKE3's key derivation: a hash bound to a fixed context string. Babychain derives one key per kind of thing it
 * hashes (events, leaves, blocks, commitments), so a fingerprint of one kind can never pass for another.
 */
export function blake3Derive(context: string, input: Uint8Array, outLen = 32): Uint8Array {
  const ctxKey = run(new TextEncoder().encode(context), IV, DERIVE_KEY_CONTEXT, 32);
  return run(input, keyWords(ctxKey), DERIVE_KEY_MATERIAL, outLen);
}

/** A hasher bound to a derivation context, with the context key worked out once. */
export function deriver(context: string) {
  const key = keyWords(run(new TextEncoder().encode(context), IV, DERIVE_KEY_CONTEXT, 32));
  return (input: Uint8Array, outLen = 32) => run(input, key, DERIVE_KEY_MATERIAL, outLen);
}
