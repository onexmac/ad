// Babychain: a history that can only grow, where every record proves where it came from.
// The why and the how: README.md. The format, normatively: SPEC.md.

export { Babychain, verifyProof, eventFingerprint, eventBytes, blockFingerprint, headerBytes, leafOf, isTransit, TRANSIT } from "./ledger";
export type { Draft, Event, Move, Block, BlockHeader, Receipt, Proof, Report, Break, Fingerprint, Options } from "./ledger";
export { createSigner, verifySignature, idOf, type Signer } from "./keys";
export { Vault } from "./vault";
export { LtHash } from "./lthash";
export { Sealed, Writer, Reader, hex, unhex, equal, encodeValue, decodeValue, type Value } from "./bytes";
export { blake3, blake3Keyed, blake3Derive } from "./blake3";
export * as merkle from "./merkle";
