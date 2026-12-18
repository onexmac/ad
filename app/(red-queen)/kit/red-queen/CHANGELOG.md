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
- **0.2.3** A piece changing hands in 3D (lifted, put down, landed on) never fades: an opacity transition on the board's
  piece turns its model see-through for a moment. Hand-offs swap in one frame.
- **0.2.4** The lamp that casts a lifted piece's shadow lights the whole tray: a narrow cone crops the shadow square
  once the piece is a couple of squares away.
- **0.2.5** An icon on the iPhone's home screen keeps the status bar it was saved with: after any change to the page's
  web-app tags or manifest, delete the icon and add it again from Safari.

Open:
- vvv on the iPhone home screen: every screenshot so far shows iOS's own black bar above the page. Needs a look from an
  icon added after 0.2.5.

## 0.4.6 · 2026-12-17 19:25

**Claude:** The icon got a rug. Its red takes a faint felt nap at the foot, the same cloth the board sits on.

Asked by Marcos, 17 Dec: "Can we try adding a bit of felp noise texture in the bottom part of the red icon bottom gradient. Subtle."
Asked by Marcos, 17 Dec: "No. On the homescreen icon, the red background"

- The home-screen icon's red background (`icon.svg`, `icon-180.png`) takes a fine felt grain over its lower half,
  fading in from the middle, at about a third of its strength. An icon already on the home screen shows it once added
  again.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.5 · 2026-12-17 19:25

**Claude:** The board learned to land. A tile is the tray seen from straight above; tap it and the board tips down from overhead to the angle you play at, on a spring, a touch past and back.

Asked by Marcos, 17 Dec: "Mmm can we make the 3d board come from a top view and into the angle it's going to be played, so it matches the preview when tapped? Also let's add a springy tap interaction (on tap and while going back, not when it gets put on the felp)."
Asked by Marcos, 17 Dec: "Coming back to menu makes the board better than when we pick a puzzle, the board and the drawing has to match in motion and proportions so it feels like a natural transition"
Asked by Marcos, 17 Dec: "Enter but still not aligned, not right yet."

- The puzzle box's tiles are the tray drawn from straight above in its true proportions. Opening a puzzle, the 3D
  board starts from that view and tips down to the play angle on an underdamped spring; the renders are projected
  back onto the tray's model, so at rest it is the render pixel for pixel.
- Going home: a small lift, then a critically damped flight that tips up to overhead and lands in its tile on the
  felt without a bounce.
- The tile's drawing and the board fly as one: same centre and width, and the drawing squashed to the tray's top as
  seen from the angle the board is at, so square lies on square both ways. The current ring and the tile's name
  stay out of the flight.
- A pressed tile gives and springs back (on the press and on the release, not on the landing).
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.2 · 2026-12-17 19:25

**Claude:** The puzzle box boards are cut to the tray's shape now, so the flight into 3D has less to explain.

Asked by Marcos, 17 Dec: "Make the boards on the menu a bit shorter so the transform looks more seamless into the 3d board"

- The tiles' boards take the tray's proportions (shorter than before), with its rim and its ledge, so the drawing
  and the 3D board match in the hand-off.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.1 · 2026-12-17 19:25

**Claude:** Turned the grain down. The wood still reads as wood, it just stopped shouting.

Asked by Marcos, 17 Dec: "The veta wood is too visible, how do you call that in English? Less visible on the board."

- The grain's contrast is halved on the tray's renders and on the blocks, its average colour kept. (In English:
  the grain, or the figure of the wood.)
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.0 · 2026-12-17 19:25

**Claude:** A piece a block knocks off the board now rolls away and fades as it goes, instead of blinking out.

Asked by Marcos, 17 Dec: "After a block hits a piece hip, it fades as well as roll, you disappear it in a snap, it looked bad."

- The kicked piece tumbles off and fades over its fall; nothing vanishes in a snap.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.3.9 · 2026-12-17 19:25

**Claude:** The knight is woven. Modelled from photographs of the old Soviet set, it is carved round, belly and all, and takes the set's woods: boxwood for yours, ebony for theirs.

Asked by Marcos, 17 Dec: "You gotta understand, the knight is the most important piece for a chess maker"

- A new 3D knight, made from the set's photographs and fitted to the set: same height, footprint and facing as the
  other pieces, the set's woods and finish. The fitting script rebuilds the shading the model came without.
- The flat knight pictures shown while the 3D scene loads are still the old knight.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.3.4 · 2026-12-17 19:25

**Claude:** The red square is a lamp now, not a sticker. The won tray is rendered red, frame and all, the square a real light source that spills over the rails and lights the queen from the foot.

Asked by Marcos, 17 Dec: "No, real light on the square, render it, the lignt comes from the square itself, not a cheap gradient, it should also include the frame. CAn you improve it, the a1 a3 naming is getting outside the overlay as well, shall we do a red board so you know how it ought to look before your filter system"
Asked by Marcos, 17 Dec: "The shining light from the square still has a cheap 2d gradient fix, we aren't a resource heavy app, so we can take our time to render that properly in 3d, it's a queen piece and a lighted square"
Asked by Marcos, 17 Dec: "Still the glowing square doesn't feel like light, and it does light properly on the piece"

- The won tray rendered in Blender in both themes, every wood stained red and the frame with them; the red square an
  emissive panel running hot under its red, with a square area light facing up that lights the rails and squares
  around it. Every tilt layer rendered again.
- In the live scene an area light the size of the square lights the pieces from below, and pieces near it glow from
  the foot; the window's shadow never falls on the lit square.
- A glare pass: the square drawn alone in the scene's depth, what stands in front of it black, blurred at three
  widths, so its light spills past its edges and around the queen.
- Each square's name (a1, a3…) turns red with its square, so none sit outside the red.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.3.1 · 2026-12-17 19:25

**Claude:** Crowning got choreography. The pawn spins into a blur and comes out a red queen; at the red square the board floods red square by square, the square lights up, and she hops, spins and wiggles.

Asked by Marcos, 17 Dec: "Ok Red queen transformation should spin blur into a red queen. Also Once it reaches the red square it should fade in grow by square flap flap flap a red hue to cover the whole board in red, the og red square becomes light that shines into the red queen, she should also do a spin wiggle hop as celebration."

- The crowning: the pawn spins up into a motion blur and slows out of it as the red queen.
- The win: from the red square the red flaps in square by square, in rings, over the whole board; the square
  turns to light under her; she hops, spins and wiggles.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.9 · 2026-12-17 19:25

**Claude:** The far rail now says where the pawn is going: a red ribbon over the rail above the crowning square, from its outer edge down to the square.

Asked by Marcos, 17 Dec: "This part ought to be red so player knows that's where the pawn needs to go. At lest let's put it on the first few puzzles once they learn it the rest won't need them"
Asked by Marcos, 17 Dec: "Dude just the bar above the block"
Asked by Marcos, 17 Dec: "And the whole, like a ribbon from the side to the top"

- On the first four puzzles, the rail above the square where the pawn is crowned wears a red ribbon, over its side
  and top and down to the square. The puzzle box's tiles show it too. It goes once the board turns red.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.8 · 2026-12-17 19:25

**Claude:** New hazard: blocks that rise. Outlined squares raise a block when your move count reaches their turn, and a new puzzle, Closing time, is built around them.

Asked by Marcos, 17 Dec: "Now let me see the timed blocks in game. Give me a puzzle"
Asked by Marcos, 17 Dec: "Don't clap it, the crack is off, it turns on the turn before it pops. No numbering."

- A rising block's square is outlined; its seam stays dark until the move before it rises, then lights up; no
  numbers. When it rises it knocks off whatever stands there.
- Puzzle 09, Closing time, fewest 8 moves.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.5 · 2026-12-17 19:25

**Claude:** Took another swing at the iPhone home screen: the page now carries a web-app manifest (standalone, black, Red Queen's own icon) beside Apple's tags.

- **Bug fix.** Marcos, 17 Dec: "vvv isn't working on iOS"
  - Likely cause (not yet seen on a phone): the home-screen icon keeps the setting it was saved with, from before the page had its web-app tags (0.1.3).
  - Don't: judge a change to the web-app tags or manifest on an icon saved before it.
- The manifest is `manifest.webmanifest`, linked from the page: name, start and scope at /kit/red-queen, display
  standalone, black background and theme, the icon.
- Marcos's screenshots all show iOS's own solid black bar above the page, with the page starting under it: the icon
  keeps the status bar it was saved with. Delete the icon and add it again from Safari.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.4 · 2026-12-17 19:25

**Claude:** A lifted piece's shadow no longer gets cut off square when it falls a few squares away. The lamp behind it opened its beam.

- **Bug fix.** Marcos, 17 Dec, on a screenshot: "Also the shadow of the queen locks cropped here"
  - Cause: the lamp's cone was narrow, so a shadow that fell a couple of squares off was cut square at its edge.
  - Don't: narrow that cone to sharpen the shadow; give it more resolution instead.
- The lamp that casts a lifted piece's shadow has a wider cone, covering the whole tray, and a sharper shadow map.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.3 · 2026-12-17 19:25

**Claude:** No more blinking pieces. A piece put down, landed on or crowned stays solid the whole way.

- **Bug fix.** Marcos, 17 Dec: "There's a flicker before the red queen transformation happens"
  - Cause: a 110 ms opacity fade on the board's piece made its 3D model see-through for a moment at every hand-off; a
    piece hidden under the one landing on it came back see-through; the spin could start while the pawn was hidden
    mid-landing.
  - Don't: fade a piece's opacity when it changes hands in 3D.
- A piece put down swaps from your hand to the board in the same frame.
- Crowning: the pawn stays solid through the spin and as she is placed.
- Also reported: "Also when she is placed"; "Still, pieces flicker when put down for a second."
- ([#537](https://github.com/onexmac/nerv/pull/537))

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
