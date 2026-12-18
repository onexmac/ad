// LtHash: one fingerprint for the whole present.
//
// The chain guards the past. LtHash guards the present: a 2 KiB fingerprint of an entire set (here, every
// account's balance) that is updated per change in constant time, by subtracting the old element's hash and adding
// the new one, lane by lane, mod 2^16. The order of changes doesn't matter, and the result is exactly what hashing
// the whole set from scratch would give. Meta runs it in production for the same job (Lewi, Kim, Maykov, Weis,
// "Securing Update Propagation with Homomorphic Hashing", ePrint 2019/227).
//
// Babychain keeps the state print in Redis (hot) and recomputes it from Postgres's tables (cold): if the two ever
// differ, or someone edits a table by hand, one comparison shows it. The known weakness, multiset collisions from
// adding the same element 2^16 times, doesn't arise: each element is a distinct account with its current balance.

import { deriver } from "./blake3";

export const LANES = 1024; // 1024 lanes of 16 bits: 2 KiB
const element = deriver("babychain 2026-12-18 lthash element");
const digestOf = deriver("babychain 2026-12-18 lthash digest");

export class LtHash {
  readonly lanes: Uint16Array;

  constructor(lanes?: Uint16Array) {
    this.lanes = lanes ? new Uint16Array(lanes) : new Uint16Array(LANES);
  }

  // Lanes are read and written little-endian explicitly, so the print is the same on every machine.
  private static lanesOf(bytes: Uint8Array): Uint16Array {
    const x = element(bytes, LANES * 2);
    const out = new Uint16Array(LANES);
    for (let i = 0; i < LANES; i++) out[i] = x[2 * i] | (x[2 * i + 1] << 8);
    return out;
  }

  bytes(): Uint8Array {
    const out = new Uint8Array(LANES * 2);
    for (let i = 0; i < LANES; i++) {
      out[2 * i] = this.lanes[i] & 0xff;
      out[2 * i + 1] = this.lanes[i] >>> 8;
    }
    return out;
  }

  add(bytes: Uint8Array) {
    const x = LtHash.lanesOf(bytes);
    for (let i = 0; i < LANES; i++) this.lanes[i] += x[i]; // Uint16Array wraps mod 2^16
    return this;
  }

  remove(bytes: Uint8Array) {
    const x = LtHash.lanesOf(bytes);
    for (let i = 0; i < LANES; i++) this.lanes[i] -= x[i];
    return this;
  }

  equals(other: LtHash) {
    for (let i = 0; i < LANES; i++) if (this.lanes[i] !== other.lanes[i]) return false;
    return true;
  }

  /** 16 bytes that stand for the 2 KiB state: what a block header commits to. */
  digest(): Uint8Array {
    return digestOf(this.bytes(), 16);
  }

  clone() {
    return new LtHash(this.lanes);
  }
}
