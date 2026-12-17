# Red Queen: changelog

Red Queen lives at [/kit/red-queen](https://magi0s.vercel.app/kit/red-queen): a pocket chess puzzle on a small wooden
tray. Move the chessmen by chess rules and walk the pawn up from its pocket in the tray's ledge to the far rank, where
it is crowned the red queen. It grew as an artifact, then in its eva01 lab, where the board went live 3D; the first
push carried eva01 to the portal. The page is plain HTML and modules, in `public/kit/red-queen`, served at the app's
address by `route.ts`; the 3D scene's source and its build are in `scripts/red-queen`.

## How versions are numbered

Every push to Vercel that changes the app gets an entry here. The first push was 0.1.0, and each version after it
jumps by how big its push was:

| Jump | When |
| :--- | :--- |
| +0.0.1 | a small change |
| +0.0.2 or +0.0.3 | a bigger one |
| +0.0.5 | a big one |
| +0.1.0 | one too big for that (the last number goes back to 0) |
| +0.5.0 | only something massive |
| 1.0.0 | a milestone Marcos names |

The second and third numbers roll over like an odometer: 0.1.9 then 0.2.0. Each entry gives the date and time in
Costa Rica and what changed. An entry that fixes a bug Marcos reported starts with it: his words, the cause, and what
not to do.

## Bugs Marcos reported

- **0.1.1** The push shortcut moves only the line in front of the piece in hand: never gather every piece of yours that
  could make the same move from elsewhere on the board.

Open: none.

## 0.1.1 · 2026-12-17 11:43

**Claude:** The push shortcut minds its own row now. Lean a rook into the line in front of it and only that line moves; the rook across the board stays home and keeps its opinions to itself.

- **Bug fix.** Marcos, 17 Dec: "Is dragging another independent rook with the drag shortcut. Bug"
  - Cause: the push gathered every piece of yours that could make the same move, anywhere on the board, so in Rush
    Hour a rook in another file rode along.
  - Don't: build a push's crew from the whole board. It is the run of pieces directly ahead of the one in hand, in
    the push's direction, and it ends at the first square that isn't one of them.
- Shipped in the same push as 0.1.0. ([#535](https://github.com/onexmac/nerv/pull/535))

## 0.1.0 · 2026-12-17 11:43

**Claude:** First shipment of the pocket set. Boxwood chessmen on a tray you'll want to lick, lit by a window that leans as you tilt your phone, and a pawn with one ambition: wear red.

Asked by Marcos, 17 Dec: "Hasshin"

- The board is live 3D (three.js): the tray, the squares, the stones and every chessman are real models in one
  scene, lit by a window, with shadows falling on the rim, the stones and each other. The rim is its own object,
  in front of the squares.
- The tray is scanned wood (Poly Haven veneers, CC0), rendered in Blender in six light layers per theme (a room and
  five window positions), mixed live by the phone's tilt; a spring settles it, and on a computer the mouse leans it.
- Light theme in teak, cherry and rosewood; dark theme stained blue-black. A lifted piece's shadow grows a little,
  softens and fades as it rises, and stays close to where it rested.
- A black loading screen with the red queen and the portal's loading pill, which counts the real weight of what is
  loading. It lifts only on a board that is all there, and then the pieces fly in from outside to set the puzzle.
- Eight hand-made puzzles around themes, with and without black pieces. Black moves by engine (the pawn first,
  then material), evades threats and captures; the pawn follows chess rules, double first step and captures
  included.
- A push shortcut: hold a piece against the line in front of it and the line gives, with tension and no bounce;
  back off and it comes home.
- The bottom bar: the puzzle box, back one move, reset on a slide, next. A finished puzzle shows three stars for
  reaching the end, efficiency and material.
- The version sits at the end of the puzzle box's label; a tap opens this list.
- The icon: the queen's silhouette in white on a red gradient.
- First push. ([#535](https://github.com/onexmac/nerv/pull/535))
