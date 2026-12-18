# Babychain changelog

Babychain is a history that can only grow, where every record proves where it came from. This page explains how it works (Sr. Cubo opens the diagram) and runs a real one. It lives at https://magi0s.vercel.app/ad/babychain; the library is `lib/babychain`.

Versions: +0.0.1 a small change, +0.0.2 or +0.0.3 a bigger one, +0.0.5 a big one, +0.1.0 one too big for that, +0.5.0 only something massive. The second and third numbers roll over like an odometer (0.1.9, then 0.2.0). The whole system: `docs/changelog.md`.

## Bugs Marcos reported

None yet.

Open: none.

## 0.1.0 · 2026-12-17 22:27

**Claude:** First boot. Tap Sr. Cubo and he unfolds the whole machine: hash, chain, mesh, block, proof, seals and anchors. Below him a real Babychain runs, and you're welcome to try and fool it. It will tell on you.

Asked by Marcos, 17 Dec: "Ok can we build one Babychain? And a document explaining how it works, use the face of sr. Cubo, when tapped it expands to show the diagram of the mesh, chain, hash and all the Babychain logic. The document will be published into ad/babychain"

Asked by Marcos, 17 Dec: "Hasshin once done. Really do your homework here so I can share the repo with sr. Cubo as a Babychain. Build proper documentation and commit like a stripe sr. Developer"

- The library, `lib/babychain`: TypeScript, no dependencies, browsers and Node 20+. BLAKE3 fingerprints (16 bytes) over canonical bytes; one chain per record plus links across records (the mesh); blocks sealed on a timer under an RFC 6962 Merkle root and signed by the door; device signatures (ECDSA P-256, non-extractable); double entry with transit accounts that must clear; the LtHash state print; a vault for erasable personal data; offline proofs; packing at 86 bytes an event against 456 as JSON. 15 tests, BLAKE3's official vectors included. `README.md` explains it, `SPEC.md` fixes the format byte for byte, `postgres.sql` and `redis.lua` give the production stores' shapes.
- The page, a vvs in the portal's technical look:
  - Sr. Cubo, from The Cubes, on the first panel. A tap and he clacks and the panel grows into eleven figures (hash, chain and mesh, block, proof, blocks and anchors, three signatures, accounting, state print, erasure, hot and cold, tamper and fork), each rising in as the panel passes it. A tap on him, or the key at the foot, folds it back. The fingerprints in the figures are real ones, worked out by the library as the page loads.
  - A live Babychain: three enrolled devices move material through orders, a block seals every 1.5 s, every fourth block is anchored. Height, events, head, state print, verification, open pipes and packed size update as it runs. Tap a square for the event, what it rests on, what would break, and its proof checked offline in five steps.
  - Try to fool it: "Edit a row" and "Rebuild the chain" attack a copy and show where it forks off and why.
  - Why not a blockchain, the threat model (with what it doesn't catch), measured numbers, the files and a link to the code.
  - The version, bottom right of the last panel, opens this list. ([#545](https://github.com/onexmac/nerv/pull/545))
