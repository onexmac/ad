// The vault: personal data beside the chain, never in it.
//
// "Never erase" and the right to have personal data deleted (Costa Rica's Ley 8968, Europe's GDPR) can both hold
// if the chain never carries the data itself. An event holds a commitment instead: BLAKE3 of a random salt and the
// value. The vault keeps salt and value. Forget them and the value is gone for good (crypto-shredding): the
// commitment stays, every fingerprint still matches, and nothing, not even a guess of the value, can be checked
// against it without the salt.

import { deriver } from "./blake3";
import { Sealed, Value, encodeValue, concat, hex, equal } from "./bytes";

const commit = deriver("babychain 2026-12-18 vault commitment");

function salt(): Uint8Array {
  const s = new Uint8Array(16);
  (globalThis as { crypto: Crypto }).crypto.getRandomValues(s);
  return s;
}

export class Vault {
  private readonly kept = new Map<string, { salt: Uint8Array; value: Value }>();

  /** A commitment to put in an event's body in place of `value`. */
  seal(value: Value): Sealed {
    const s = salt();
    const c = commit(concat(s, encodeValue(value)), 16);
    this.kept.set(hex(c), { salt: s, value });
    return new Sealed(c);
  }

  /** The value behind a commitment, checked against it; undefined once forgotten. */
  reveal(sealed: Sealed): Value | undefined {
    const k = this.kept.get(hex(sealed.commitment));
    if (!k) return undefined;
    return equal(commit(concat(k.salt, encodeValue(k.value)), 16), sealed.commitment) ? k.value : undefined;
  }

  /** Erases the value for good. The chain is untouched and still verifies. */
  forget(sealed: Sealed): boolean {
    return this.kept.delete(hex(sealed.commitment));
  }

  get size() {
    return this.kept.size;
  }
}
