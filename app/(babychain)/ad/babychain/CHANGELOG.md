# Babychain changelog

Babychain is a history that can only grow, where every record proves where it came from. This page explains how it works (Sr. Cubo's diagram, open on arrival) and runs a real one on Babychain Mini, `lib/babychain-mini`, the public core. The full Babychain is private. It lives at https://magi0s.vercel.app/ad/babychain.

Versions: +0.0.1 a small change, +0.0.2 or +0.0.3 a bigger one, +0.0.5 a big one, +0.1.0 one too big for that, +0.5.0 only something massive. The second and third numbers roll over like an odometer (0.1.9, then 0.2.0). The whole system: `docs/changelog.md`.

## Bugs Marcos reported

None yet. Found in the code review of 0.1.0 (0.1.1), so the next change doesn't repeat them:

- **0.1.1** Copy what a caller hands in before it becomes history: an object they still hold can change it afterwards.
- **0.1.1** A proof's shape comes from what the block sealed (its count), never from the proof itself.
- **0.1.1** Anything that awaits while reading the chain reads a snapshot: blocks keep sealing meanwhile.
- **0.1.1** Decode maps by defining keys, not assigning them (`__proto__`), and refuse any second way to write the same bytes.
- **0.1.1** Cache keys by the whole key, not by a short id two keys can share.
- **0.1.2** Every async step of a restartable flow checks it still belongs to the current run before it starts anything.

- **0.1.5** What's private stays private: a public page runs the public core, Babychain Mini, never a copy of the full library.

Open: none.

## 0.1.5 · 2026-12-18 08:16

**Claude:** Babychain went to the vault, and its little sibling came back out to show the trick. Sr. Cubo now greets you with the diagram already open.

Asked by Marcos, 18 Dec: "Can we have a small Babychain that reads into ad.riana from Nerv to make ad/babychain ; I don’t want to public expose all of Babychain"

- The full Babychain moved to a private repository on 18 Dec, and the page came off the portal ([#547](https://github.com/onexmac/nerv/pull/547), [#548](https://github.com/onexmac/nerv/pull/548)). It's back on Babychain Mini, `lib/babychain-mini`: the hash, the chain and the mesh, blocks under a Merkle root, device signatures, the door's seal, offline proofs and anchors. 11 tests, BLAKE3's official vectors included (`node scripts/babychain/test.mjs`).
- Mini writes the same bytes as the full Babychain: its events, blocks and proofs verify under the private library unchanged, checked before this push. A Mini block header carries the full one's state print of no balances, since Mini keeps none.
- Left out, and private: double entry with clearing accounts, the state print, erasable personal data, packing, retries, the spec and the production stores. The diagram is down from eleven figures to seven, and the live chain drops open pipes, the state print and the packed size. Its attacks now edit a price or a quantity in the event's body.
- The page arrives with Sr. Cubo's diagram open, built piece by piece as the page loads; a tap on him folds it.

## 0.1.2 · 2026-12-17 22:45

**Claude:** Starting over mid-boot no longer leaves a ghost chain ticking in the background. And the numbers panel now shows ranges, measured again, instead of one flattering run.

Asked by Marcos, 17 Dec: "Once you finish review the code. Audit. And Hasshin."

Shipped in the same push as 0.1.1.

- "Start over" (or leaving the page) while the last device key was being enrolled let the old run start its clock anyway: it kept appending with the old devices into the new strip, and on a page that had gone it ran on until 420 events. The run now checks it is still the current one before it starts.
- The changelog sheet read "Marcos, 25 Nov 21:50: …" wrong. The time's colon cut the date short, so his words dropped out of any entry with a time in it. It reads the date up to the colon before the quote now, and the Spanish marks ("Lo pidió Marcos", "Bicho arreglado") too.
- The numbers, measured again on 5,000 events, old code against new: 4.5k to 5.6k appends a second and 1.1 to 1.25 s to verify, depending on the machine's load; 86 to 101 bytes an event, depending on how much the bodies hold. The panel and the README show the ranges. ([#546](https://github.com/onexmac/nerv/pull/546))

## 0.1.1 · 2026-12-17 22:45

**Claude:** A code review went through the library line by line and found five ways a perfectly honest chain could look tampered, or a forged proof could look fine. All five are fixed, each with a test that fails on the old code.

Asked by Marcos, 17 Dec: "Once you finish review the code. Audit. And Hasshin."

Shipped in the same push as 0.1.2.

- **Proofs.** A proof brought its own tree size, and nothing checked it against the block. In a block of three, the third event could claim to be the second (size 2, index 1) and still reach the root. The size must now equal the count the block sealed, and the index must fall inside it. SPEC §8 says so.
- **Drafts.** append() kept the caller's own body, moves and links objects. An app that reused a draft as a template for the next order rewrote the first event after the fact, and the chain stopped verifying with no attacker involved. They are copied now.
- **verify() while sealing.** verify() awaits each signature check, and a block that sealed in the meantime was checked with no events, so a healthy chain read BROKEN. In the demo that could happen on "Edit a row"; in production, sealing every 100 ms, on almost every verify. It now replays a snapshot taken when it starts.
- **Decoding.** A body with a key named `__proto__` (JSON.parse makes one) lost that key when a packed copy was read back, so an untouched chain looked tampered. Map keys are now defined rather than assigned, and maps whose keys are out of order or repeated are refused, as SPEC §1.3 requires.
- **The key cache.** Imported public keys were cached by their 8-byte id, and two keys sharing an id (about 2³² tries to find) would have been checked against each other. The cache now uses the whole key.
- Tests: 19, all passing; the 4 new ones fail on 0.1.0's code. ([#546](https://github.com/onexmac/nerv/pull/546))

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
