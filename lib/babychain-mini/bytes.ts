// Canonical binary encoding.
//
// A fingerprint is only as good as the bytes under it: the same event must always encode to the same bytes, on
// any machine, in any language. JSON can't promise that (key order, spacing, number formatting, floats), so
// Babychain writes its own small format. The rules:
//
// - Unsigned integers are LEB128 varints, up to 2^53 − 1; signed ones are zigzag first, so their magnitude stays
//   under 2^52 (4.5 × 10^15: 45 trillion colones in céntimos). Money is whole céntimos, never a float, and a float
//   anywhere is refused.
// - Strings are UTF-8 with a varint length; byte strings the same.
// - A value tree (an event's body) is tagged: null, false, true, int, string, bytes, list, map, sealed. Map keys
//   are written sorted by their UTF-8 bytes, so two maps with the same entries always encode alike.

export type Value = null | boolean | number | string | Uint8Array | Value[] | { [key: string]: Value } | Sealed;

/** A commitment to a value kept elsewhere, so the value can be erased without breaking the chain. */
export class Sealed {
  constructor(readonly commitment: Uint8Array) {
    if (commitment.length !== 16) throw new Error("babychain: a sealed value commits with 16 bytes");
  }
}

const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

/** The largest magnitude a signed integer can have, so its zigzag form is still a safe integer. */
export const MAX_SIGNED = Math.floor(Number.MAX_SAFE_INTEGER / 2);

const TAG = { null: 0, false: 1, true: 2, int: 3, str: 4, bytes: 5, list: 6, map: 7, sealed: 8 } as const;

function safe(n: number, what: string) {
  if (!Number.isSafeInteger(n)) throw new Error(`babychain: ${what} must be a safe integer, got ${n}`);
}

/** Bytewise comparison, the order map keys are written in. */
export function compareBytes(a: Uint8Array, b: Uint8Array): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

export class Writer {
  private buf = new Uint8Array(256);
  private len = 0;

  private room(n: number) {
    if (this.len + n <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.len + n) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buf.subarray(0, this.len));
    this.buf = next;
  }

  u8(n: number) {
    this.room(1);
    this.buf[this.len++] = n & 0xff;
    return this;
  }

  /** LEB128. Arithmetic rather than bit operators, so it is exact up to 2^53. */
  uvar(n: number) {
    safe(n, "an unsigned integer");
    if (n < 0) throw new Error("babychain: an unsigned integer can't be negative");
    this.room(8);
    while (n >= 0x80) {
      this.buf[this.len++] = (n % 0x80) | 0x80;
      n = Math.floor(n / 0x80);
    }
    this.buf[this.len++] = n;
    return this;
  }

  /** Zigzag, then LEB128: small magnitudes stay small whatever their sign. */
  svar(n: number) {
    safe(n, "an integer");
    if (Math.abs(n) > MAX_SIGNED) throw new Error(`babychain: a signed integer's magnitude stays under 2^52, got ${n}`);
    return this.uvar(n >= 0 ? n * 2 : -n * 2 - 1);
  }

  raw(b: Uint8Array) {
    this.room(b.length);
    this.buf.set(b, this.len);
    this.len += b.length;
    return this;
  }

  bytes(b: Uint8Array) {
    return this.uvar(b.length).raw(b);
  }

  str(s: string) {
    return this.bytes(enc.encode(s));
  }

  value(v: Value): this {
    if (v === null) return this.u8(TAG.null);
    if (v === false) return this.u8(TAG.false);
    if (v === true) return this.u8(TAG.true);
    if (typeof v === "number") {
      if (!Number.isSafeInteger(v)) throw new Error(`babychain: numbers are integers (céntimos, grams, units); got ${v}`);
      return this.u8(TAG.int).svar(v);
    }
    if (typeof v === "string") return this.u8(TAG.str).str(v);
    if (v instanceof Uint8Array) return this.u8(TAG.bytes).bytes(v);
    if (v instanceof Sealed) return this.u8(TAG.sealed).raw(v.commitment);
    if (Array.isArray(v)) {
      this.u8(TAG.list).uvar(v.length);
      for (const x of v) this.value(x);
      return this;
    }
    const keys = Object.keys(v)
      .map((k) => [enc.encode(k), k] as const)
      .sort((a, b) => compareBytes(a[0], b[0]));
    this.u8(TAG.map).uvar(keys.length);
    for (const [kb, k] of keys) this.bytes(kb).value(v[k]);
    return this;
  }

  get length() {
    return this.len;
  }

  done(): Uint8Array {
    return this.buf.slice(0, this.len);
  }
}

export class Reader {
  private at = 0;
  constructor(private readonly buf: Uint8Array) {}

  private need(n: number) {
    if (this.at + n > this.buf.length) throw new Error("babychain: truncated input");
  }

  u8() {
    this.need(1);
    return this.buf[this.at++];
  }

  uvar() {
    let n = 0;
    let scale = 1;
    for (let i = 0; i < 8; i++) {
      const b = this.u8();
      n += (b & 0x7f) * scale;
      if (b < 0x80) {
        // one way to write each number: a final zero byte after the first would be a longer spelling of the same one
        if (b === 0 && i > 0) throw new Error("babychain: a varint written longer than it needs to be");
        safe(n, "an unsigned integer");
        return n;
      }
      scale *= 0x80;
    }
    throw new Error("babychain: varint too long");
  }

  svar() {
    const z = this.uvar();
    const n = z % 2 === 0 ? z / 2 : -(z + 1) / 2;
    if (Math.abs(n) > MAX_SIGNED) throw new Error(`babychain: a signed integer's magnitude stays under 2^52, got ${n}`);
    return n;
  }

  raw(n: number) {
    this.need(n);
    const out = this.buf.slice(this.at, this.at + n);
    this.at += n;
    return out;
  }

  bytes() {
    return this.raw(this.uvar());
  }

  str() {
    return dec.decode(this.bytes());
  }

  value(): Value {
    const tag = this.u8();
    switch (tag) {
      case TAG.null:
        return null;
      case TAG.false:
        return false;
      case TAG.true:
        return true;
      case TAG.int:
        return this.svar();
      case TAG.str:
        return this.str();
      case TAG.bytes:
        return this.bytes();
      case TAG.sealed:
        return new Sealed(this.raw(16));
      case TAG.list: {
        const n = this.uvar();
        const out: Value[] = [];
        for (let i = 0; i < n; i++) out.push(this.value());
        return out;
      }
      case TAG.map: {
        const n = this.uvar();
        const out: { [k: string]: Value } = {};
        let last: Uint8Array | null = null;
        for (let i = 0; i < n; i++) {
          const k = this.str();
          // canonical means one way to write a map: keys strictly increasing by their UTF-8 bytes
          const kb = enc.encode(k);
          if (last && compareBytes(last, kb) >= 0) throw new Error("babychain: map keys out of order or repeated");
          last = kb;
          // defined, not assigned: a key named __proto__ must stay a key, not reach the prototype's setter
          Object.defineProperty(out, k, { value: this.value(), enumerable: true, writable: true, configurable: true });
        }
        return out;
      }
      default:
        throw new Error(`babychain: unknown value tag ${tag}`);
    }
  }

  get done() {
    return this.at === this.buf.length;
  }
}

export const encodeValue = (v: Value) => new Writer().value(v).done();
export const decodeValue = (b: Uint8Array) => new Reader(b).value();

export function hex(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, "0");
  return s;
}

export function unhex(s: string): Uint8Array {
  if (s.length % 2 || /[^0-9a-f]/i.test(s)) throw new Error("babychain: not hex");
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(2 * i, 2 * i + 2), 16);
  return out;
}

export function equal(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
