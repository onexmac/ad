// Who signed it: device keys and the door's key.
//
// Every key moment is signed by the key of the person's device. The browser makes that key with WebCrypto and can't
// export it (`extractable: false`), so nobody, not even whoever runs the servers, can lift it and sign as that
// person; with a passkey it lives in the phone's secure chip. A web app can't hold a key of its own (anything in
// its code is public), so "which door it came through" is the Babychain service's key, which seals every block;
// in production that key lives in a hardware module (Azure Key Vault Managed HSM) and the service only asks it to
// sign. ECDSA on P-256 with SHA-256: the curve every browser, iOS's Secure Enclave and every HSM speak.

import { deriver } from "./blake3";
import { hex } from "./bytes";

const keyId = deriver("babychain 2026-12-18 key id");

export interface Signer {
  /** 16 hex characters: the fingerprint of the public key. Events name their actor by it. */
  readonly id: string;
  /** The public key, uncompressed (65 bytes): what the chain records when a key is enrolled. */
  readonly publicKey: Uint8Array;
  sign(message: Uint8Array): Promise<Uint8Array>;
}

const ALG = { name: "ECDSA", namedCurve: "P-256" } as const;
const SIG = { name: "ECDSA", hash: "SHA-256" } as const;

function subtle(): SubtleCrypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c?.subtle) throw new Error("babychain: WebCrypto is not available here (it needs a secure context)");
  return c.subtle;
}

export const idOf = (publicKey: Uint8Array) => hex(keyId(publicKey, 8));

/** A new key pair whose private half can never leave this runtime. */
export async function createSigner(): Promise<Signer> {
  const pair = await subtle().generateKey(ALG, false, ["sign", "verify"]);
  const publicKey = new Uint8Array(await subtle().exportKey("raw", pair.publicKey));
  return {
    id: idOf(publicKey),
    publicKey,
    sign: async (message) => new Uint8Array(await subtle().sign(SIG, pair.privateKey, message as BufferSource)),
  };
}

const imported = new Map<string, Promise<CryptoKey>>();

/** Checks a signature against a raw public key. Imported keys are cached by the whole key, never by its short id: two keys can share an id. */
export async function verifySignature(publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): Promise<boolean> {
  const id = hex(publicKey);
  let key = imported.get(id);
  if (!key) {
    key = subtle().importKey("raw", publicKey as BufferSource, ALG, false, ["verify"]);
    imported.set(id, key);
  }
  try {
    return await subtle().verify(SIG, await key, signature as BufferSource, message as BufferSource);
  } catch {
    return false;
  }
}
