# Babychain Mini

The public core of Babychain: a history that can only grow, where every record proves where it came from. It runs the live chain on [magi0s.vercel.app/ad/babychain](https://magi0s.vercel.app/ad/babychain).

- **Hash.** Every event is BLAKE3 over canonical bytes (`bytes.ts`), cut to 16 bytes, under its own derivation context.
- **Chain and mesh.** One chain per stream: each event names the fingerprint of the one before it. An event built from others links to them, so change one and everything built on it stops matching.
- **Block.** A timer, not a puzzle: what arrived goes under one RFC 6962 Merkle root (`merkle.ts`), the door signs the header, and blocks chain to each other. The last block's fingerprint, the head, is what the chain *is*.
- **Key moments.** Devices sign only the events that commit something (`sign: true`: an approval, a purchase, an install), with a key that can't leave the device (ECDSA P-256, non-extractable, `keys.ts`). A signature covers the event's fingerprint, which names the one before it, so one key moment locks its whole stream up to that point. Routine events cost no signature: the next key moment vouches for them, and until it comes, the door's seal does (`verify()` counts them as `unvouched`). The keyring is itself in the chain.
- **Stronger over time.** Every record built on an old one names it, every key moment after it signs for it, every block and anchor after it covers it: an old, much-used record is the hardest one to change.
- **Proofs and anchors.** One event proves it's in its block with one sibling per tree level, checked offline (`verifyProof`); a routine event's proof also carries the events up to the key moment that signed for it. `verify(anchors)` replays everything and says whether this is the chain the anchors name.

```ts
import { Babychain, createSigner, verifyProof } from "@/lib/babychain-mini";

const door = await createSigner();
const chain = await Babychain.create("obra-7", door);
const phone = await createSigner();
await chain.enroll(phone, "site phone");
const r = await chain.append(phone, { stream: "order/0142", kind: "material.requested", body: { qty: 1200 } });
await chain.append(phone, { stream: "order/0142", kind: "material.approved", links: [r.event.fp], sign: true });
await chain.seal();
await verifyProof(chain.prove(r.event.fp), chain.doorKey); // { ok: true, steps: [...] }: vouched by the approval
await chain.verify();                                      // replays and checks everything
```

Tests: `npm i --no-save esbuild@0.24.2 && node scripts/babychain/test.mjs`.

## Mini and the full Babychain

Mini writes the same bytes as the full Babychain, which is private: its events, blocks and proofs verify there unchanged. Mini leaves out double entry with clearing accounts, the state print, erasable personal data, packing, retries and the production stores. That's why a Mini block header always carries `EMPTY_STATE`, the full one's state print of no balances.
