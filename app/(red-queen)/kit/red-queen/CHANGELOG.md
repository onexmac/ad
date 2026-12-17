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
- **0.1.2** Shadows are PCF: never the variance shadow map (VSM), which draws stripes and a dark bar on desktop GPUs.
- **0.1.3** The page carries Apple's web-app tags (status bar black-translucent): without them an app saved to the
  iPhone's home screen gets a black status bar and the vvv frame's top corners come out square.

Open: none.

## 0.2.2 · 2026-12-17 12:58

**Claude:** Shadows went on a diet. In the sun they are lighter and take the sky's blue, as real ones do; at night they ease off too, and a piece's footprint on the wood is softer.

Asked by Marcos, 17 Dec: "Shadows are too strong"

- The live shadows of the pieces and blocks: light theme 50% → 32%, tinted sky blue; dark theme 55% → 42%. The dark
  ring under each piece's foot is lighter too (55% → 40%).
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.2.1 · 2026-12-17 12:58

**Claude:** The blocks are cut from the same plank as the tray now, and the plank got bigger trees. The grain is about half again as large, so it reads as wood from arm's length.

Asked by Marcos, 17 Dec: "Also the wooden block should match the color of the board. Make the wooden veta bigger on both."

- The blocks' colour is measured against the tray's rim in both themes and matches it (light 208,154,113 on both;
  dark 79,85,100 on both).
- The grain is bigger on the tray, its squares and the blocks: the scans are laid at about 0.65 of their old scale
  (frame and light squares 0.62 → 0.40, dark squares 0.36 → 0.24, blocks 0.95 → 0.40). The tray is rendered again
  in both themes.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.2.0 · 2026-12-17 12:58

**Claude:** We opened the curtains. The light theme now plays outdoors: a white sun high on the left and an open blue sky filling the shadows, where it used to be a warm window at dusk.

Asked by Marcos, 17 Dec: "Can we improve the lighting a little bit? It feels too sunset, kinda dark, like we are playing straight into a lamp. I want it to feel for the light version more like in the sun"

- The tray is rendered again in Blender for the light theme with a sun (a sun lamp, white, 2.5° wide, so shadows
  are crisp but not hard) in place of the warm window, a blue sky for the room, and a cooler, softer sheen on the
  coat. Every tilt layer is rendered again, so the phone's tilt still swings it.
- The live pieces take the same light: a white sun, a hemisphere of blue sky over warm wood bounce, and a new
  panorama of the sunlit room for their reflections (`room-sun.hdr`), without the sun's disc, which the live sun
  already draws; doubled, it glared. The dark theme keeps its own room.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.8 · 2026-12-17 12:58

**Claude:** The loading screen stood up straight. The queen and her pill are one group in the middle of the screen.

Asked by Marcos, 17 Dec: "Can you center the assets of the loading screen"

- The mark sat centred and the pill three quarters down; now the two are stacked as one group and centred, a touch
  above the middle, where the eye puts it.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.7 · 2026-12-17 12:58

**Claude:** Smoothed the flight between the box and the board. The heavy lifting happens before take-off now, so the first frames don't stumble.

Asked by Marcos, 17 Dec: "Transition ought to be smoother. Between screens."

- The puzzle is built and the pieces shelved before the board moves, and the flight waits two frames for that to
  paint.
- A longer, softer ease (640 ms), the same both ways, and the board and its tile cross-fade for longer.
- The 3D canvases keep their own size while the board flies, so they are scaled, never reallocated, every frame.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.6 · 2026-12-17 12:58

**Claude:** The board and its tile are one thing now. Going home, the board shrinks and lands in its tile; opening a puzzle, it grows out of the tile, empty, and the pieces fly in as it settles.

Asked by Marcos, 17 Dec: "When going back home the board should convert itself into the flat one that represents it and go into it. When coming back or opening the puzzle the pieces fly into the board"

- Home key, back from the first puzzle and a tile in the box all fly. The box scrolls its tile into view first.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.4 · 2026-12-17 12:58

**Claude:** The puzzle box scrolls as one piece: the title and its squiggle ride up with the puzzles instead of sitting on a fake indented mask.

Asked by Marcos, 17 Dec: "Also the whole title should move with the puzzles, this fake indented mask under the squiggle line looks awful."

- The box scrolls as a page; the header goes with it and comes back when you leave.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.3 · 2026-12-17 12:58

**Claude:** Fixed the frame on the home screen. Saved to an iPhone, the app now runs edge to edge with the status bar over it and the frame's top corners round.

- **Bug fix.** Marcos, 17 Dec, on an iPhone home-screen screenshot: "Aren't we too old for this type of vvv errors?"
  - Cause: the page had no Apple web-app tags, so iOS gave the saved app a black status bar and laid the frame below
    it with square top corners.
  - Don't: ship a page without `apple-mobile-web-app-capable` and `apple-mobile-web-app-status-bar-style`
    `black-translucent`. An icon already on the home screen may need to be added again.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.2 · 2026-12-17 12:58

**Claude:** Swept the stripes off the desktop. The shadows use a plainer method now, and the dark bar along the tray's left wall is gone with them.

- **Bug fix.** Marcos, 17 Dec, on the dark theme on a computer: "There's a rendering bug on desktop"
  - Cause: the variance shadow map (VSM) darkened a strip of the tray's floor by the left wall and laid a fine hatch
    over the empty squares, worst on real GPUs.
  - Don't: use VSM here. PCF keeps the soft edges and the lifted piece's blur.
- ([#536](https://github.com/onexmac/nerv/pull/536))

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
