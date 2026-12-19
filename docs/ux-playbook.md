# UX playbook: what Updatr taught us

Read this before building a new app in the portal. It distils the interaction
work done on Updatr (`/kit/updatr`) into rules, the reasons behind them, the
values that feel right, and where the code lives so it can be lifted rather
than reinvented. Histok (`/kit/histok`) is the older reference that Updatr
matched; when they differ, Updatr is the newer and better-tested one.

- **Live:** https://magi0s.vercel.app/kit/updatr
- **The working session** (every decision, the bugs and why they were bugs):
  https://claude.ai/code/session_01RJyUnajPcXxUHpDcQy6UBm. It is also filed
  under MAGI.
- **History:** pull requests #2–#16 in this repo; each description says what
  changed and how it was checked.

## How Marcos works (process)

- **Ask once at the start: `dummy` or `unison`** (rules in `CLAUDE.md`).
  - `dummy`: each iteration goes to the chat as artifacts (the app's labs, or
    the app itself when it has none); nothing reaches magi0s.
  - `unison`: each iteration goes straight to `main` and to the chat as an
    artifact, and the reply carries both links. A mode, not a one-time thing.
  - Besides the two modes, Marcos's command `Hasshin!` (or launch, or push),
    with the Eva to release (`Hasshin! eva01`) unless it is obvious: a one-time
    push of that lab to live.
  - Either way, the app's only home is `https://magi0s.vercel.app/<section>/<slug>`.
    Never send a Vercel branch preview (it sits behind a login).
- **The artifact is built from the repo's own code** (see
  `scripts/updatr/artifact/`):
  - esbuild bundles the screen components.
  - A `next/link` shim routes with the URL hash.
  - Images are downloaded and resized, because the artifact's content policy
    blocks hotlinks.
  - The artifact page has no viewport meta tag. To test it locally, wrap it in
    one, or the page lays out at 980px wide.
- **Feedback arrives as artifact comments** anchored to an element, and as
  phone screenshots. Read a screenshot for what is actually wrong: the "white
  background" bug turned out to be the Claude app's own frame bouncing.
- **QA is part of the work, not a phase.** Every change gets Playwright checks
  on a production build (`next build && next start`; the dev overlay
  intercepts taps). Use the iPhone 13 profile with CDP touch events
  (`Input.dispatchTouchEvent`). For anything with real risk, run an
  independent review, then a skeptic pass that tries to refute each finding.
  This caught about 40 real bugs that the author's own tests missed.
- **Say what was not tested.** Chromium emulation is not iOS Safari. Name what
  needs a real-phone check.
- **Zoom in the way Marcos does.** He enlarges his phone screenshots and sees
  a stroke that is 1 px thinner on one side. Before shipping anything with
  outlines, curves or nested corners, take the screenshot at
  `deviceScaleFactor: 3`, crop the edges and corners and enlarge them
  (nearest-neighbour). Read his screenshots the same way: crop the area he
  points at from the full-size file and enlarge it before you guess the cause.
  Puncheo's corner keys looked fine at 1× and were visibly broken at 3×.

## Principles

1. **Mobile first, native feel.**
   - Navigation sits at the bottom, never in a top bar.
   - Everything answers the thumb.
   - Haptics on every commit (`lib/histok/haptic.ts`: `select` for a step,
     `complete` for a commit, `drag` when a drag locks).
2. **Physics, not timelines.**
   - Motion runs on springs (`lib/histok/springs.ts`) driven by motion values
     that a finger can hold at any point.
   - Every gesture hands off to a spring carrying the release velocity.
   - Interrupting a spring continues from where it is, never jumps.
3. **Every overlay leaves the way it came, and more.**
   - A right swipe from anywhere closes it (Histok's back-swipe).
   - So does a pull-down at its top.
   - A scrolling overlay also closes on a push past its end, against friction.
   - Escape and a visible button always work too.
4. **Edges do things, with friction to confirm intent.**
   - Only a fresh gesture that starts at the edge counts. A scroll that merely
     arrives there (momentum included) never triggers anything.
   - The pull resists and arms past a mark (accent plus a haptic tick), and
     release past the mark commits.
   - In Updatr: the top of the issue pulls down the calendar of past editions,
     and the bottom pulls the next issue.
5. **One thing, one element** (it began as one picture, one element; Marcos,
   1 Dec: "you keep cheating making two elements when there's ought to be
   one").
   - An image is a single `<img>`. Black and white is a CSS filter on that same
     element.
   - Opening, lifting and closing carry the live element between its tile, a
     flight layer and the article (`lib/updatr/carrier.ts`).
   - Never cross-fade two copies for an effect: it glitches on any size
     change. That was the first complaint, and the reason for this design.
   - The same goes for anything that turns into something else: a card that
     grows into a dialog, a hint that becomes the next hint, a key that
     becomes a bar. It is one element changing, never a second one shown on
     top, shrunk into the first and swapped out at the end. The change, in
     order: the lines that change flap out (a line that stays put stays put),
     the element takes its new shape (FLIP: measure, apply, animate width and
     height from the old rect on a spring, `overflow: hidden` while it
     moves), what it keeps (a face, an icon) is carried from its old place
     and size to its new ones with a transform, and the new lines flap in.
   - A neighbour that needs its room pushes it: the element narrows, gives up
     what no longer fits (flap out) and keeps the essentials, then takes them
     back when the room is free. Its height is held while its words go, so it
     never grows taller on the way to getting smaller.
   - A list that grows does it as one piece too: its rows are as wide as the
     list at every frame (a lit row grows with it, padding on both sides),
     never full-size rows uncovered by a mask, which crops them.
   - Worked case: The Cubes' Master Mode box (`morph`, `spec`, `apply` and the
     list's `pickFrame` in `lib/axis-cube/scene.js` as it stood in `main` at
     3.5.6, `af5a97e`; Master Mode left the tree on 4 Dec): small beside the card,
     big for the first-time card and each lesson's brief, narrowed by the
     list of lessons. In the keys' tour the list pushes nothing and shows at
     a fifth (its names at a tenth), so the box explaining it reads through.
6. **Taps open on the native click.**
   - Never open on pointerup. A touch that only stops a fling sends
     pointerdown/up but no click, so pointerup-based opening fires on every
     scroll-stop.
   - Hold behaviours (press and hold to lift) cancel the click explicitly.
7. **Technical minimalism.**
   - Forced light mode, one ground colour, one ink, hairlines, one accent.
   - Mono uppercase labels; type sizes do the hierarchy.
   - Roomy padding, three-digit counters, folios (P.04), Nº numbers.
   - Draw arrows and icons as SVG hairlines with square caps and mitred joins.
     Characters like ↘ ↗ turn into colour emoji on iOS.
   - The house arrow is a diagonal shaft with a right-angle head
     (`components/updatr/Arrow.tsx`).
   - Nested corners follow harmonics (Principles 9).
8. **core: centre a shape on its core, not on its box** (Eva lingo; when
   Marcos says core, this is it).
   - The eye centres a shape on its main volume. A flourish (a curl, a tail, a
     swash, a drop shadow, a pointer) hangs off the core and is left out of
     the centring, even when it makes the box lopsided.
   - Sort flourish from core by weight, not by where a stroke ends: a hairline
     swash is flourish; a heavy stroke that grows out of it is core. Noticss's
     N: the curl's bowl is flourish, but the diagonal's thick head, which rises
     above the serifs where the bowl flows into it, is core. 0.8.4 left the
     head out and the N sat high ("Lower it a little bit").
   - Find the core's centre: take the shape without its flourishes, then go
     between its box's middle and its ink's centre of mass. A top-heavy shape
     (serifs, a heavy diagonal) sits higher than its box says; start halfway
     and look at it.
   - Put that centre a touch above the frame's geometric middle (about 1.5% of
     the frame's height): the exact middle reads low.
   - Same idea in small: a play triangle moves toward its point, an arrow in a
     round button toward its tail.
   - Worked case: Noticss's icon (`scripts/noticss/icon.mjs`, `N_BODY` in
     `lib/noticss/wordmark.ts`). The N's body sits on the card's optical
     middle; the curl is left out and runs two thirds of its width off the
     card, white on the black.
   - **LCL: the volume centres** (Eva lingo: Liquid Center Link; Marcos, 18
     Dec: "The proper way a human brain centers things is by volume both in
     the centered elements as in the white space they create … they know it
     doesn't look right but they cannot understand why if it is software
     centered"). core weighs the ink; LCL is the whole rule. The eye balances
     two volumes: the ink, and the space it leaves on each side. Software
     centres the box and counts a shape's empty corners as filled; equal
     distances can still hold unequal space, and that is the "something's
     off" nobody can name.
   - A shape inside a container (a cross in a key cap, a triangle in a circle,
     an icon in a squircle) sits on the container's area centre, not its box's
     middle: `lcl(points)` in `lib/lcl.ts`. Then look at it.
   - Worked case: Cal35's delete key. The cap's flat body runs 8–21 and its
     point reaches 3, so its box middle is 12 and its body's 14.5; the cross
     first sat at 14.5 and read right ("Move the x a little to the left, it
     doesn't feel centered there"). The cap's area centre is 13.2, and that is
     where the cross went.
9. **harmonics: a corner inside a corner is drawn from it** (Eva lingo: the
   sync between pilot and Eva; when Marcos says harmonics, this is it). The
   first thing to check on any UI. Marcos, 29 Nov: "It's gotta be strong and
   you cannot miss it when you are building UIs."
   - **Share the centre.** Near the corner the two arcs are concentric:
     inner = outer − gap. A 12 px card with 4 px padding holds an 8 px corner.
   - **Count the border.** The gap is everything between the two edges: the
     outer border plus the padding. 12 − 1 − 8 = 3.
   - **The exception.** Concentric alone drives the corner to 0 once the gap
     reaches the outer radius, and a square corner under a round one reads as
     broken. So the corner never drops below half the outer radius (6 for a
     12), climbs back to the element's own radius as the gap grows, reaches it
     at twice the outer radius (24 for a 12), and keeps its own past that: a
     button far from the card's corner owes the card nothing.
   - **A shape that can't change** (a round button, a pill): solve for the
     outer instead, R = own + gap.
   - **Never the same radius twice.** One radius on the card and on what it
     holds is the classic miss: the inner corner bulges and the gap swells
     at the corner.
   - **Circles and pills.** A shape that is already as round as it gets (a
     circle, a pill) is fine when its radius is at least what harmonics asks:
     rounder reads well. Only a smaller radius looks off, and then move it
     further from the corner, make it taller, or solve for the outer:
     R = own + gap. Marcos, 29 Nov: "Circle of pill are ok as long as the
     outer radius is bigger than the radius it should be. When is smaller is
     when it looks really off."
   - Code: `harmonics(R, gap, own)` in `lib/harmonics.ts` (own defaults to
     R / 2). Inside a vvv frame, `useVvvCorner(dx, dy, own)` applies it on
     each axis.
   - Check: list every nesting on the screen (frame → panel → card → key →
     icon plate) and run each through it. Look at the corners in a 3×
     screenshot, cropped and enlarged. `node scripts/harmonics/audit.mjs`
     measures every listed app on magi0s (or `audit.mjs <base> <paths…>`, a
     local build), first screen and four screens down, and prints a level per
     app and every miss; it exits non-zero on a miss.

| Gap (outer 12, own 12) | 0 | 4 | 6 | 9 | 15 | 20 | 24 | 30 |
|---|---|---|---|---|---|---|---|---|
| Inner radius | 12 | 8 | 6 | 6 | 6 | 9.3 | 12 | 12 |

10. **A canvas: places, not coordinates** (Marcos, 18 Dec, on Cal35: "numbers
    cannot overlap like your screen, they need to snap into place").
    - Where things are placed freely (Cal35's lines), they sit on a grid: rows
      a line's pitch apart, left edges on columns. A label sits in the gap
      above its row, so a row lines up with or without one.
    - Nothing overlaps. One that grows into its neighbour pushes it on (down a
      row) and the push carries on down. One let go, dropped or newly placed
      takes the nearest free place, on a spring, never where it was dropped
      if that place is taken.
    - Code: `freeRow`, `arrange` and `land` in `components/cal35/Cal35.tsx`;
      the layout pass runs after every render, the line being written placed
      first.
11. **One focus** (Marcos, 18 Dec: "I got like three blinking texts at once").
    - One caret on screen, ever: only the thing being written shows one. An
      empty thing that loses focus goes, whatever took the focus away.
    - Most stray carets came from taps on pointerup (Principles 6): every
      touch that stopped a scroll started a line.

## Patterns and where they live

| Pattern | What it does | Code | Values that felt right |
|---|---|---|---|
| Carrier flight | Moves the live element between places along a spring. The target can be a function, re-read every frame, so it tracks a moving tile. The flight starts on the next frame, so a heavy render doesn't eat the first frame. Clips under chrome, and keeps a dimmed ancestor's opacity. | `lib/updatr/carrier.ts`, `lib/updatr/flight.ts` | open `{120, 18}`, close `{150, 22}`, cancel `{210, 26}` (stiffness, damping) |
| Detail (article) | Sheet with a hero slot. Closes by right swipe, pull-down at top, push past the end, Back or Escape. A closing picture flies home if its tile is on screen, otherwise the sheet is flung away. | `components/updatr/Detail.tsx` | back-swipe commits at 34% of width or 520 px/s; pull commits at 110 px; end lift `200·(1−e^(−0.6d/200))`, commits at 130 px |
| Press and hold | After 260 ms the picture lifts to the centre at its own proportions, in colour, with the page blurred behind. Slide up and release to open. | `components/updatr/HoldImage.tsx` | hold 260 ms; move-cancel 10 px; open at −70 px |
| Lock and swipe | A picture tied to an entry (`like`), held 1.6 s from the first touch, stays up: a hairline under the hint fills while it charges. Locked, the verdict keys sit fixed at its resting bottom corners, above it (Less left, More right). Swiping it sideways tilts it under the key it heads for, which grows and warms; past the mark, the verdict, and it goes home. Down, Escape or a tap beside it: home. Up or a tap on it: open. The holding finger can carry on into the swipe. | `components/updatr/HoldImage.tsx` (`LockFace`, `LockKeys`), `lib/updatr/carrier.ts` (`nudge` takes x and a tilt) | lock 1.6 s; swipe 30% of width (≥ 80 px) or 0.5 px/ms; down 110 px; tilt 0.07°/px, ≤ 14° |
| Pages (snap) | Every section of the magazine one screen tall (`100svh`), mandatory snap on the document, so a flick lands on a page with native momentum and everything scroll-driven keeps working. Long sections are `tall` and carry their own stops a screen apart. Blocks grow with their page's arrival (`usePageProgress`), not with a line on the screen. Animated jumps turn snapping off while they run. | `components/updatr/Pages.tsx`, `Grow.tsx`, `MagazineScreen.tsx` | page `100svh`; grow from 30% to 86% of the page's arrival, +7% / +4% per lag step |
| Press for the fan | A text entry (a brief) held 0.42 s pops the like fan at the finger, kept on screen. Slide and let go to pick, or let go and tap. | `components/updatr/PressLike.tsx` (with `Choice` from `LikeFan.tsx`) | hold 420 ms; centre kept 82 px from the sides and 140 px from the top |
| Snap strip | Our own spring carousel, not CSS snap. Axis lock, rubber-banded ends, momentum projection. Always lands on a card. The whole viewport takes the gesture. | `components/updatr/SnapStrip.tsx` | advance at 18% of a card or 320 px/s; project 0.22 s; rubber 0.32 |
| Home square | Bottom navigation folded into a 60 px corner square. Its ink grows with reading progress. A tap opens it by 2xpop (below): the bar (Top, Watch, Archive and a close key), then the index above it. Pull it down or right to fold. | `components/updatr/BottomBar.tsx` | chrome spring `{280, 30}`; tabs live at 90% open and after 320 ms |
| Grow from the bottom | Blocks grow slightly into place as they enter from the bottom edge, and shrink back on the way out. Scroll-linked and spring-smoothed. | `components/updatr/Grow.tsx` | 0.92–0.95 → 1; spring `{240, 19, mass 0.6}` |
| Edge squish | Rubber band at the page's top and bottom, on top of the native bounce. Turned off on edges that pull. | `components/updatr/useEdgeSquish.ts` | up to 5% over 300 px |
| Edge pulls | Fresh-gesture-only pull at either edge, with friction, arming and commit. Touch and wheel. | `useEdgePull` in `components/updatr/Reload.tsx` | lift `160·(1−e^(−0.6d/160))`, commits at 140 px |
| Loading screen | Technical fetch screen: three-digit percent, a hairline, the server's steps logging in, elapsed seconds. Rises from where the pull left off. Slide down, scroll up or Escape cancels. | `ReloadScreen` in `components/updatr/Reload.tsx` | demo 3 s; eases toward 96% until the server answers |
| Calendar picker | Roomy month blocks; a row is an ISO week. The item in view is ink, today has an accent dot, unavailable weeks are faint. | `components/updatr/Editions.tsx` | rows 52 px; 56 px gutter |
| Follow (bookmark) | Toggle in the article's controls, with a short confirmation note. Date-first list of followed items. | `lib/updatr/watch.ts`, `components/updatr/Watching.tsx`, `Bookmark.tsx` | stored on the device until the server exists |
| Opener | One article at a time. A closing one gives way to a new tap. | `components/updatr/useOpener.ts` | — |
| Flap in | Words come up as a station's split-flap board shows them. Each character turns through a few random others, its new top half over the old bottom half for half a turn, and lands on its own. A character starts only once whatever covered its place has moved past it: the menu's left edge as the card widens, the cube as the Cube OS button widens for a new version. Leaving, each turns once to blank, left to right, before the container closes. No sound per flap, ever (a board's worth of clicks is noise). Reduced motion: the words are just there. | `flapLabel`, `menuFrame` and the version on the button (`verFrame`) in `lib/axis-cube/scene.js`; in React, over the page's own type, `FlapText` in `components/noticss/b/Flap.tsx` (each letter in a cell of its own width, so nothing shifts) | a turn 40 ms; 2–4 turns before its own; starts 2 px past the edge; out 50 ms apart; the button's widening spring `{240, 20}`; closing at the flaps' pace, a cell's width (14 px) every 0.05 s, the cube passing each cell just as it has gone blank |
| Pixel flip | A pixel icon turns inside out a square at a time: each square switches between filled and hollow, at once, never a fade, until the icon is inverted. On the Cube OS button, as it widens for a new version: bottom right goes hollow, then bottom left, then in one step top left goes hollow as the hollow top right fills, so the fill looks pushed across. As the button closes (at the flaps' pace, faster) it runs the same steps in reverse, at its own pace, back to how it began. | `pixCube` (its `fills`) and the version on the button (`verFrame`, `sq`) in `lib/axis-cube/scene.js` | a step every 0.2 s from 0.1 s, out and back |
| Top bar peek | On a screen change (walk ↔ search, a filter, a jump to a room), if the top bar was out of sight it drops in from above the frame, as if it had been waiting there, even when the new screen starts at the top. Only the bar, never the cards under it. Fully opaque, no fade. Its overshoot carries the whole page down with it at the same rhythm, and its fill (not its labels) stretches up to the frame's top so no gap opens. Sticky only while peeking; the next touch or wheel outside it sends it back up, and at the very top it is just in its place. A room jump lands just under where the bar will sit. | `PunchApp.tsx` (`reveal`, `park`, `PEEK_SPRING`), `Header.tsx` (`HeadPeek`), `RoomScroll.tsx` (`onArrive`) in `components/puncheo/` | spring `visualDuration 0.42, bounce 0.4`; starts bar height + 8 px above; hides on `{420, 40}` |
| Zero jerks (moving between lists) | Nothing on screen jumps. An item whose status sends it to another section (shelved, archived, done) is set by keys on its own row, one tap each, lit when on; both off means undecided, and a lit key tapped again turns off. Never a dropdown: it costs a second tap. After a tap the row stays where it is for 2 s showing its new state; another tap restarts the wait, and one back to where it was cancels the move. Then it fades and shrinks while its height closes on a spring, so its neighbours glide in, and it fades and grows in at its new place. Each row keeps its own wait, so several changes leave one by one. The screen never jumps: the element at the middle of the viewport is the anchor, its top put back on every frame of the animation and after every re-render, whatever moves above or below it (`overflow-anchor: none` on the list, so the browser doesn't correct too). A row that opens holds itself still and grows downward. Marcos, 4 Dec: "the anchor should be in the middle of the screen. Anything that happens above or below doesn't move the screen position". | Hunny's shelf-picks page (an artifact, not in this repo): `restatus`, `leave`, `arrive`, `pickAnchor`, `holdAnchor` | wait 2 s; leave `{220, 26}`, opacity q², scale 0.92 → 1, height to 0; arrive `{260, 20}`, scale 0.96 → 1; open `{300, 24}` (about 2% overshoot), close `{420, 38}` |
| 2xpop | One element opens into a panel in two moves (Marcos, 7 Dec: "grow from the box, grow in two steps"). **Slide**: it widens to the panel's width. **Pop**: about 0.18 s later the same element grows up to its height, a touch past and back. It folds the other way round: down first, near critical, then it slides back in. What the panel holds is laid out at its full size from the start and the pop uncovers it, never scaled. Its words flap in once the pop is halfway up and its rows take taps from then; the keys only once 90% in and 320 ms after opening, so a double tap chooses nothing. The pass past its height shows the colour of the panel's top section, whose ground runs on above it, clipped by the panel; never the ground behind (Marcos, 7 Dec: "it should bleed the same color as the upper section red"). The key that closes it grows in with the pop where the button was, pushing its neighbours over, and shrinks as it folds. A pull down folds the pop first, then the slide; let go past 72% or faster than 450 px/s and it folds, otherwise it settles open. It also closes by a right swipe, a tap outside (that tap only dismisses), Escape, or a choice (its key fills, the page goes, then it folds). Corners come from the frame (harmonics), the last key's drawn across the close key. From Adelante's sheet: corners stay rounded until the surface has grown; animate literal colours and pixel heights (motion can't interpolate `var()` colours or across units); no motion `drag` on the morphing surface, hand-roll the gesture. | `components/updatr/BottomBar.tsx` (`setOpen`, `grow`, `KEY`), `HyIndex` in `components/updatr/looks/hyperion.tsx` (the head's `::before` carries the bleed); Adelante: `components/pads/movil/nuevo-usuario-sheet.tsx` | slide `{280, 30}`; pop `{340, 26}` after 0.18 s (about 4% past, 609 → 587 px); fold `{300, 34}`, the slide back after 0.12 s; pull 220 px for the pop, then 160 px; Adelante: morph `{380, 32, mass 0.9}`, height +0.18 s, corners +0.26 s, shrink `{260, 34}`, width back after 0.12 s |
| Upr | A page builds itself as it arrives, a piece at a time: the portal's tile entrance, applied to a page (Marcos, 7 Dec: "construct itself from right to left. Piece by piece ... like Tetris cascade fade in sort of like magi0s"). Pieces come down the page row by row, right to left in a row (a rail from what it carries back to its ring). Each rises into its place, grows out of a fade from well under its size and pops a touch past and back on the tiles' spring; hairlines are drawn from their right end. Nothing comes from the side ("the idea was vertical, you are popping content from the side. Grow fade in pop slide up"). The scroll says when a piece may come (once some of it shows), a clock keeps them one at a time on a flick, and two pieces level with each other never share a turn. Leaving, the pieces rise on and shrink into a fade, the upper and left ones first, faster. The page on screen when the issue comes builds the same way; pages nobody sees are simply there. A page on another ground bleeds it into the next, fading as that page's pieces come over it; a picture's shade is part of the picture's piece, never shown ahead of it on a bled ground. **Last move**: a group with a selection (a sheet's open plate, a stack's unfolded paper) builds on its last one and, as the last pieces come in (each 90% risen, not settled), moves to its first on a slower, smoother spring with no pass beyond, so build and hand-off overlap into one motion (Marcos, 7 Dec: "a little sooner, some overlap with the upr motion so it looks like a seamless interaction"). It goes back to its last only while its page is off the screen. A place can be a last move too: the Spotlight's block builds under the rail, then settles at the lower left so the picture's top shows. **Own entrance**: a piece may play its own and still take its turn; the rail's ring turns up whole at the line's right end and rolls home once the page is mostly in, the line coming out of its middle, the name flapping in as it passes each letter, its dashes opening as it slows; the last move may start once it is most of the way home. Mistakes (each happened): pieces sliding in from the side; a shade showing on a bled ground ahead of its picture; waiting for springs to report rest (a dead half second before the hand-off); a hand-off that waited for everything, the ring included, to settle (a seam); clipping a hairline to draw it, which clipped its square too (let the clip run past it). Reduced motion: every piece is simply there. | `PieceStage`, `Piece`, `usePiece` (`own`), `useUpr`, `SETTLE` in `components/updatr/looks/kit.tsx`; `Rail`, `SpotBlock`, `Sheet` in `components/updatr/looks/hyperion.tsx`; the bleed in `components/updatr/Pages.tsx`; the portal's tiles in `components/tech-index/tiles.tsx` and `lib/tiles.ts` | rise 32 px; from 0.7; fade over the first 40% of the rise; tiles' spring `{360, 21, mass 0.9}`; turns from 14% to 84% of the page's arrival, no more than 9% apart, about 360 ms a page (leaving 200 ms); last move once each piece is 90% in, on `{70, 16}`; ring 0.9 s, ease `[0.55, 0, 0.2, 1]`, from 85% in, the last move from 60% home |

## iOS Safari traps (each cost a round)

- **`preventDefault` must come early.** Call it on the first `touchmove`, with
  a non-passive listener, or iOS commits to its own scroll. If an event isn't
  cancelable, iOS already owns the scroll: give the gesture back.
- **A reparented element's touches no longer bubble through its old parent.**
  When the touch target moves to another container, block the page scroll at
  the document (capture phase), not on the original button.
- **Nothing transparent fixed at a screen edge.** Safari tints its toolbar
  from fixed edge elements. Mount edge readouts only while in use, give them
  the ground colour, and remove flight layers when empty.
- **Contain overscroll.** Use `overscroll-behavior-y: contain` on html and
  body. Inside the Claude app's artifact viewer, the host frame otherwise
  bounces white around the page.
- **Left-edge guard while an overlay is open.** Call `preventDefault` on
  `touchstart` within 30 px of the left edge, but not on buttons or links.
  Otherwise Safari's history swipe leaves the app. Don't use
  `history.pushState` for overlays: Safari animates into the duplicate
  history entry.
- **Body scroll lock shifts desktop layouts.** Use
  `scrollbar-gutter: stable` on html.
- **Discard stale fling velocity.** Velocity from a finger that rested more
  than 80 ms before release is not a fling (`freshVelocity` in `flight.ts`).
- **Multi-touch.** One finger drives a gesture. A second finger settles it;
  it must never leave UI stuck half-way.
- **A button on a loading screen answers on its own.** While a page builds a
  3D scene, a tap waits for whatever task is running: React taking over the
  page, the build, the GPU compiling shaders at the first frame. Answer the
  button from an inline script that is in the page from the first paint, and
  start its audio there, inside the tap (iOS allows it nowhere else). Build in
  slices that hand the page back every few milliseconds, and wait for each
  shader program alone before the first frame. The Cubes,
  `lib/axis-cube/gate.ts` and `warm()` in `lib/axis-cube/scene.js`.

## Don'ts (each one happened; most errors came from here)

### Process
- **Don't send a Vercel branch preview, or any `<project>.vercel.app` link.**
  Branch previews sit behind a Vercel login. The only link is the magi0s
  portal URL.
- **Don't push a build in `dummy` mode, and don't send screenshots instead of
  the artifact or the link.**
- **Don't build the artifact from a copy.** It comes from the repo's code via
  the build script, and it is published at the same file path so its URL
  stays the same.
- **Don't attach repos or answer setup questions from memory.** Check what is
  already attached, and read the CLAUDE.md files first.
- **Don't reformat files you didn't change.** A Prettier run once rewrote 400
  lines of a file in a repo that doesn't use Prettier.
- **Don't force-push or rebase a branch after its pull request was squash
  merged.** Merge `origin/main` into the branch with `-X ours` (the branch
  already holds the content), then push.
- **Don't trust a test against a stale server.**
  - Rebuild, and kill the old `next-server` by pid; it survives `pkill` of
    its parent.
  - Don't test with Playwright against `next dev`: its overlay swallows taps.
  - Don't test the artifact without a viewport meta tag, or it lays out at
    980 px wide.
- **Don't report a test-harness artifact as a bug, or a bug as an artifact.**
  The coarse-step "jump" checks are noisy. Look at the frames before
  deciding.
- **Don't claim it works on iOS from Chromium emulation.** Say what still
  needs a real phone.

### Images and motion
- **Don't render two images for one picture.** No black-and-white copy
  cross-fading over a colour copy, and no shared `layoutId` duplicates. Both
  glitch the moment sizes change. Use one element and a filter.
- **Don't use motion's `layoutId` projection for elements inside a
  transformed container** (a sheet being pulled or swiped). It measures the
  untransformed box and the image jumps on close. Use our own rect-based
  flights.
- **Don't start a flight's spring in the same frame as a heavy render**, or
  its first visible frame skips ahead. Start it on the next frame
  (`Carrier.fly` does).
- **Don't fly to a rect measured once if the target can move.** Pass a
  function. The page may scroll, or a strip may settle, mid-flight.
- **Don't let a flying picture draw over chrome it should pass under**, and
  don't let it ignore its ancestor's opacity. Clip it and carry the opacity.
- **Don't use CSS scroll-snap for strips that should feel physical.** Use the
  spring strip. Its ends rubber-band and it always lands on a card.
- **Don't rely on a motion value to hide something across a scroll jump.**
  Motion writes a motion value to the element on its next frame, but a
  scroll jump (`scrollTo`) is painted at once. Puncheo's top bar showed in
  its place for one frame after the jump to the top, then vanished and
  dropped in: a flicker Marcos caught. Hide it before the jump (it is out of
  sight then anyway) and write the transform to the element straight away
  (`el.style.transform`) as well as setting the value (`park` in
  `components/puncheo/PunchApp.tsx`). Check it frame by frame: record the
  transition (Playwright `recordVideo`, then `ffmpeg -vf fps=25`) or log the
  element's position on every `requestAnimationFrame`.
- **Don't leave a `layout` animation listening to every render.** An element
  with `layout` re-animates whenever anything re-renders and moves it. When
  the header dropped in, the Planos key vanished and trailed behind it, which
  read as the header fading. Give it `layoutDependency` (the state that
  really reshapes it) so only that sets it off.
- **Don't take "it fades" at face value.** Twice the "fade" Marcos saw was
  something else: a child lagging on a layout animation, and the content
  under the bar fading in. Record it and look before changing the spring.

### Touch and gestures
- **Don't open on pointerup.** Open on the native click: a touch that stops a
  fling has no click.
- **Don't add passive touchmove listeners where you might need to take the
  gesture.** Call `preventDefault` on the first move, before iOS commits to
  its own scroll.
- **Don't stop a spring on pointerdown unless you re-settle it on every way a
  gesture can end:** pointerup, pointercancel, a vertical scroll, a held
  child that swallows the release, or a second finger. Otherwise strips and
  sheets park half-way.
- **Don't let a second finger break a drag.** Track one pointer id and settle
  on any other.
- **Don't trust velocity at release.** A finger that rested more than 80 ms
  has none.
- **Don't let React events from a carried element reach its old parents.**
  The picture inside the article still bubbles, through React, to the tile
  and strip it came from. Check `currentTarget.contains(target)`.
- **Don't let invisible controls take taps.**
  - Tabs fading in are not tappable yet: double taps went to Archive.
  - Sliding indicators (layoutId pills) need `pointer-events-none`.
- **Don't make a dismissing tap also act.** A tap outside an open bar closes
  it and nothing else, as in iOS menus.
- **Don't trigger edge actions from a scroll that merely arrives at the
  edge.** Fresh gestures only, with friction and a mark.
- **Don't use `history.pushState` to make an overlay "back-able".** Safari's
  edge swipe animates into the duplicate history entry. Guard the left edge
  instead.
- **Don't treat `touchcancel` as a release.** The system took the touch, so
  settle back.
- **Don't let the click that ends a long press act.** The browser sends it
  to whatever is under the finger when it lifts, which by then can be a key
  that appeared under it (the fan's centre, a verdict key) or the page beside
  a lifted picture. Act only on a press that started on the control, or ignore
  clicks for 400 ms after the hold ends.
- **Don't let a swiped card carry its target off screen.** Keys that a swipe
  aims at stay fixed where the card rests; the card slides under them.
- **Don't animate `scrollTo` frame by frame under mandatory snap.** Each
  frame is snapped to the nearest page. Turn snapping off for the jump and
  land on a page's top.
- **Don't tie scroll-linked growth to a line on the screen inside snapped
  pages.** A block low on a page never passes the line once the page has
  landed and stays half grown. Tie it to the page's arrival.
- **Don't let a text-only module be the overflow.** Updatr's briefs took
  every entry the picture modules hadn't used, pictured or not, and became
  three pages of text with their pictures unseen. Pictured entries go to
  picture modules; text-only ones are capped.
- **Don't put `block` next to `line-clamp-*`.** It overrides the clamp's
  `display`, and the text runs on and is cut mid-line.
- **Don't test snapping with `Input.synthesizeScrollGesture`.** In headless
  Chrome it did not scroll a snapped page at all. Dispatch real touch moves
  and read where it settles.
- **Sideways on a locked picture is the verdict, not the back swipe.** Marcos
  asked for it the way cards are swiped. That overlay closes by sliding down,
  a tap beside it or Escape.

### Layout and chrome
- **Don't let a clipping ancestor eat an outline.** An outline drawn as an
  outer ring or drop shadow (`box-shadow: 0 0 0 1px …, 0 1px 1px …`, every
  Leia key) sits *outside* the element's box. Any ancestor with
  `overflow: hidden` (a wrapper that folds a key away, a collapsing panel)
  cuts it off at the box, so the ring disappears on straight edges and
  survives only where a rounded corner leaves room inside the box: a stroke of
  uneven width. Fix: give the wrapper a rim of padding (3 px covers a 1 px
  ring and its shadow) and take it back with a negative margin so nothing
  moves; if the wrapper collapses to nothing, fade it out at the end so the
  rim doesn't leave a sliver. Before shipping, check every outlined key for an
  `overflow: hidden` ancestor. (Puncheo's bar, `components/puncheo/Footer.tsx`,
  `RIM`.)
- **Don't break harmonics.** A 17 px radius button tucked into the corner of
  a 12 px card reads as broken: raise the card to own + gap, or move the
  button away. The same radius on a card and on what it holds bulges at the
  corner. (Principles 9.)
- **Don't let scrolled content vanish into its own background.** Wherever a
  scroll is cut, there has to be some sign of where the content goes as it
  scrolls out. A fixed bar or footer is drawn on the same ground as the list,
  so the text would just stop in mid-air. Draw a line at the cut so the content
  reads as sliding under it; it needn't reach the edges (the text's width is
  enough). Marcos, 26 Nov, on The Cubes' list of changes: "I never like the
  content to visually disappear into the nothing". (The Cubes:
  `.log-foot`, the line above CLOSE. Its title bar scrolls with the list: a
  header that stays put was not asked for, and Marcos turned it down.)
- **Don't box a strip.** Whatever scrolls sideways runs to the edges of the
  surface that clips it (a card, the frame, the screen) and slides off under
  that edge; the layout's gutter is padding inside the scroller, so the first
  item lines up with everything above it at rest and the strip still bleeds.
  Never a strip that stops in mid-layout, cut by a hairline, a fade or a mask
  (the line for a cut scroll is for chrome on the same ground, not for
  strips). A strip that can't reach the edges where it sits gets its own row.
  Safari drops a scroller's end padding: close it with a `::after` as wide as
  the gutter less the gap. Marcos, 18 Dec, on Cal35's version tags boxed
  beside the name, cut by a line: "Don't mask scrolls like that. Look how I
  like to do it on other apps." (KPI: `.chips`, `.chipbar-in`; Cal35:
  `.cal-strip`.) Preflight finds them: `STRIPS` in
  `scripts/harmonics/audit.mjs`, in every state.
- **Don't put a navigation bar at the top.** And don't leave a full-width
  transparent wrapper fixed at the bottom either: Safari tints its toolbar
  from it.
- **Don't leave fixed layers mounted when idle** (flight layers, pull
  readouts).
- **Don't track the current section with IntersectionObserver.** After a jump
  it reports the wrong section. Read scroll positions on scroll frames
  instead.
- **Don't lock body scroll without `scrollbar-gutter: stable`.**
- **Don't keep re-rendering on every scroll percent.** Write labels directly,
  or quantise the value.
- **Don't measure a "visible" tile against the whole viewport** when chrome
  covers part of it. Use the open area. Mark chrome with
  `data-updatr-chrome` (`top`, `bottom` or `corner`).

### Look
- **Don't type arrows or symbols that iOS can turn into emoji** (↘ ↗ ← →).
  Draw them as SVG.
- **Don't add ©/® or other decoration to wordmarks** unless asked.
- **Don't add inline colours.** Use the tokens.
- **Don't centre an odd shape by its bounding box.** Centre it on its core,
  with the space around it balanced by area (Principles 8, core and LCL): the
  N with a curl first sat off to the right; Cal35's delete cross, read right.
- **Don't fill empty states with nothing.** Say what to do, and use the real
  icon.

## What Noticss B added (`/kit/noticss`, where Noticss opens; A is at `/kit/noticss/a`)

The Paper / Push Pop Press grammar, built on the pieces above. Code in
`components/noticss/PaperB.tsx` and `components/noticss/b/`.

| Pattern | What it does | Code | Values that felt right |
|---|---|---|---|
| Cards are the pages | A tray card is the full page drawn at full size and scaled down (k = 0.4 to 1). Its corner radius lives in page pixels, so it scales with the card. | `RowCard` in `PaperB.tsx` | gap 14 page px (5.6 on the tray); radius 44 page px |
| Grab point stays put | Lifting keeps the grabbed point under the finger: openness = −dy / ((1 − fy)·H·(1 − k₀) − bottom). The card drifts sideways with the finger too. | `travel()` in `PaperB.tsx` | minimum travel 170 px |
| The thread (cascade) | Every card has its own openness. The lifted one leads; each other card chases its neighbour on a stiff spring, so they come up in a cascade. Going down, no card is ever more open than the one before it. | `Tray.pi` / `step` in `b/model.ts` | link response 0.22 s, damping 0.86 |
| Overrides over jumps | A page that arrives from elsewhere (from below, out of a row of notes) is a visual override, drawn on top of a jump the row has already made underneath. The override is released once it is covered. Transitions can always be finished at once (`Tray.begin` / `settle`). | `presentFrom`, `commitNext` in `PaperB.tsx` | pop: response 0.46 s, damping 0.8 |
| Momentum, then a card | A fling glides on with exponential deceleration (iOS), aimed to stop exactly on a card, starting at the release velocity. | `Tray.glide` in `b/model.ts` | travel = 0.5 s of speed |
| Springs in the value's units | Springs are given as response and damping ratio. Every spring gets an explicit start velocity (an instant jump must not leave one). Rest tolerance follows the unit: fractions and cards settle finely, pixels at half a pixel. | `spring()` and `Tray.run` in `b/model.ts` | expand 0.5 / 0.86, page 0.4 / 1 |
| The top of the screen | B is a vvt: the page itself runs up behind the clock (cover, photo or paper). In Safari that needs a scrolled document, so on an iPhone in the browser B is 80 px taller than the screen and pins the document scrolled by 80, with nothing fixed at the top edge. Once an open page scrolls past its photo, a band in its own paper keeps the words below the cut. | `bleed` in `PaperB.tsx`, `b/TopFill.tsx` | bleed 80 px |
| Under Safari's bottom bar | The frame ends above the bar (`useVvvInset`); black beyond it, from a fixed layer at the bottom edge that Safari tints its bar from. | `PaperB.tsx` | gutter 6 px |
| Titulares (headlines) is the front page, in highlights | When Marcos says headlines, it is this section (its id is still `hoy`; it was labelled Hoy before 0.8.8). It carries the storylines the edition marks as the day's headlines (`headline`, 4 to 7, any lens: what an informed reader in Costa Rica must know today, so a decisive election abroad is there even if it never touches construction), most important first, each as its synopsis and its single most important note (its page says how many more notes are in its section), then the day's figures. Editions from before the marks take the most important storyline of each lens. The rest of those storylines' notes stay in their own sections: nothing is shown twice, nothing is lost. | `sectionsOf` in `b/model.ts` | 4–7 marked storylines, one note each (`HOY_NOTES`) |
| Titulares' edition switch, one chip | Titulares shows one chip, the edition on screen. A tap opens the list of editions as Cube OS's menu opens (The Cubes): two moves that run into each other, down out of the chip as wide as it (spring 300/22), then out to the right once the first is 85% there (240/20), a little past and back, the rows uncovered as it widens; it folds in and then up (900/60). The list is drawn in the frame's own layer (a portal into `[data-vvv]`), so it runs over the tray instead of being clipped by the cover's column. A tap anywhere else only closes it; so do a slide right, a pull down, Escape and a pick (the list folds first, then the edition turns). | `b/EditionPicker.tsx` | handoff 0.85; room to 96 px above the frame's foot |
| The rain always shows on Titulares | The 24-hour rain strip never hides. Below 800 px of height it sits beside the temperature, under its words, its bars 26 px (18 px below 600 px); below 700 px the "Nº · día · franja" line gives its room (the chip says the same), and below 640 px so does the long date. Checked at 568, 600, 659, 700 and 740 px tall. | the weather grid in `b/Cover.tsx`, `barsClassName` on `RainStrip` | 44 / 26 / 18 px bars |
| Stacks: a storyline is one pile, read as one scroll | A storyline's cards (its page and its notes) are one stack: one slot in the tray, its first card in front and up to two behind peeking 6 px each above it, 5% narrower each (deeper ones wait out of sight). The first card carries the whole storyline: open, its page and its notes run on in one native scroll, each its own card with the frame's corners (44 px) where it meets the black, 120 px of black between two, and in the black a hollow button home (48 px, a hairline circle in night ink, it folds the storyline back into the tray). Nothing overlaps and nothing needs a pull inside a storyline (Marcos, 30 Nov: "No overlap between the same topic cards. It's a different interaction than the slide for next."); only past its last card does the end pull (120 px) bring the next storyline up. A note picked from the storyline's list scrolls down to it. The card in view (across the middle of the screen) is the one the count, the like, the bookmark and Fuente speak for, and the stack's mark: folded back, the storyline rewinds to the top of that card as it shrinks, so the pile shows it, and opens there again. Sideways goes storyline to storyline. `Tray.stacks`, `slotOf`, `slotAt` (the cursor in cards, placed in stacks: inside a stack it stays put, so a sideways move first sits on the stack's edge card facing it), `carrierOf`, `nextOf`, `markOf` / `setMark`. | `stacksOf` in `b/model.ts`; `StackFlow`, `StackGap` and `Peek` in `b/Pages.tsx`; `pageStack`, `onAt` and `RowCard` in `PaperB.tsx` | pile 6 px, 0.05; gap 120 px (`STACK_GAP`); corners 44 px; end pull 120 px |
| Section titles near the wordmark | The covers' section titles (and the overview's tiles) are set in Gloock, a condensed, upright, high-contrast Didone: the nearest free cut to the wordmark's letters (tight, narrow, hairline serifs), where they were Newsreader italic. A one-word title stays one word, as the wordmark does: never broken by a hyphen, it is set smaller just enough to fit ("Construcción", "Geopolítica"); two words wrap between them. Compared at the wordmark's cap height against Bodoni Moda, Libre Bodoni, Playfair, DM Serif Display, Abril Fatface, Prata and Yeseva One. | `SectionTitle` in `b/Cover.tsx`; `--display` / `font-display` in the layout's stylesheet | 19vw, 98 px max |
| A picture's place is a skeleton | Until a photo is in, and for good if it never comes, its place shows the wordmark's N, white, on blue-grey (`--shot`), centred on its core, with a soft sheen running across while it loads; the photo then fades in over it (300 ms; at once if it was already there). Pages put the N in the middle of their photo, a storyline's page in the open top third (its words cover the lower half), a cover just above its label. A photo can be lifted into the gallery only once it is in. | `Shot.tsx` (`useShot`, `ShotGround`) in `components/noticss/b/`; Media and Peek in `b/Pages.tsx`, `CoverPhoto` in `b/Cover.tsx` | N 22% of the shorter side (96 px max), sheen 1.4 s |
| A section's end: a double slide | Past a section's last card its scroll goes on into a screen of black (the card ends with the frame's corners, 44 px): the next section hinted in it ("Siguiente sección", or "Fin de la edición" past the last; its name in the titles' face, its lead story, a hollow ring with an arrow down, "Sigue bajando"). The first slide is only the scroll, letting the article go into the black; the second is a fresh push on past the end (120 px), the pill saying "Sigue hacia …" then "Suelta para ir a …", and letting go folds the page into its tray as the paper moves on to that section; a tap on the ring does the same. The black holds still while pulled (nothing rises to cover it). Marcos, 2 Dec: "require a double slide one to release the article and into a black screen that suggest and hints the next section". | `SectionEnd` in `b/Pages.tsx`; `ends`, `goNextSection` and the end pull's `toSection` in `PaperB.tsx` | black: one page height; pull 120 px |
| The ring of sections: the black between the last section and Titulares | The sections are a ring with no end (Marcos, 2 Dec: "Esto es un carrusel ... No tiene fin"): last section, one stop of black, Titulares, round again, either way. The black is a stop like a section, there before anyone reaches it, with its hint set (from the last section: "Fin de la edición", Titulares, its top story, an arrow right; from Titulares: "Última sección", the last section's name and lead, an arrow left). It reads the finger's way at every moment, on its neighbours and on itself ("si voy de un lado e inmediatamente me devuelvo debería notarlo"): when the way turns, the same hint changes in place, changed words flapping out and in (Flap in), the ring's arrow turning round. Content laid out vertically, everything else sideways (1.1.9 ran it vertically: don't). The edge that faces the black takes the frame's corners, the top ones at the screen's top (below any bleed). Going round past the black, a stand-in of the section beyond rides in and the real one takes its place in the same frame. A tap on the ring goes the way it points. Titles and the lead never hyphenate. Before 1.2.5 it was a mode laid over the paper (`rv`): don't. | `place`, `wrapping`, `way` / `followWay`, `goSection`, the stand-ins (`slot`) and `face` / `cut` on `SectionScreen` in `PaperB.tsx`; `RingBlack` in `b/Ring.tsx`; `FlapText` in `b/Flap.tsx`; `SectionTitle` in `b/Cover.tsx` | one step per swipe, as a section's (a third of the width, or a flick); the black drawn 44 px wider each side, under its neighbours; the way turns on 3 px of travel over the last few samples |
| Sections overview (press and hold a section's title) | A press and hold (450 ms) on any section's title on its cover opens every section as a card on a dark sheet (`--night` tokens), two columns sized to fit without scrolling, each card its lead photo, name and count, jiggling like a home screen in edit mode (CSS `nx-jiggle`, 250 ms alternate ±1.1°, each card off phase). Dragging a card moves it: the slot under its centre takes it and the others spring aside, with a tick. A tap goes to that section. Titulares stays first ("fija"). "Orden original" undoes the reader's order. It closes by a pull down, a slide to the right, Listo at the bottom or Escape. The order lives in this browser (`lib/noticss/order.ts`, localStorage); a section it does not know yet keeps its default place. A short tap on the title still opens the section's first page. Facebook Paper had a similar view. | `b/Sections.tsx`, `SectionLabel` in `b/Cover.tsx`, `SECTIONS_HOLD_MS` in `PaperB.tsx` | hold 450 ms; close past 100 px |
| Mundo, and translated notes | Mundo is business and the economy of Europe and the United States, told by their own outlets (FT, The Economist, Bloomberg, WSJ, Reuters, CNBC, Handelsblatt, Les Echos, Expansión) and translated by the brief; Negocios is Costa Rica's. Tecnología reads The Verge, Ars Technica, TechCrunch, Wired and MIT Technology Review, plus Costa Rica's own. A note from a source in another language says so: "trad. del inglés" in a page's list of notes, "Traducido del inglés por Noticss" under its source. | `translatedFrom` in `data/noticss/types.ts`, `SourceLine` in `Article.tsx` | `source.lang`, ISO 639-1 |
| Buenas noticias closes the paper | The seventh lens, good news about the world and Costa Rica (science and health, conservation, less poverty, communities, Costa Rican achievements), sourced like everything else. Its section is the last one, after Siguiendo: the paper ends on it. | `sectionsOf` in `b/model.ts`; the lens in `scripts/noticss/generate.mjs` | 1–2 storylines a day when there are any |
| On past the tray's ends | Pushing on past the last card of a tray pulls the next section in from the right against friction, with a pill ("Sigue a Política"); back past the first card pulls the previous one in from the left ("Vuelve a Titulares"), already showing its last cards. Past the mark the pill reads "Suelta: …" and letting go goes there, carried by the finger's speed; short of it, it springs back. The sideways twin of the open page's "Sigue para la siguiente". Past the last section the paper goes round: the cover swipe and the tray's pull ("Sigue a Titulares") bring Titulares in from the right, a stand-in drawn just past the last section (`slot`), and the real one takes its place at the front the frame it lands; a touch meanwhile waits for it. An open page does the same past its section's last article: a long swipe left slides the whole section aside, the next one's cover comes in with the pill, and past the mark (120 px, or a fast flick) the page folds back into its card as the paper lands on the next section; short of it, it springs back to the article. | tray `x` in `move()` / `end()`, `PaperB.tsx` | the page's end-pull friction and mark (commit at 120 px); the section moves 0.6 of the lift |
| Like: Path's fan, Pinterest's press | Next to the bookmark. The choices (Me gusta, Menos así) spin out of the button along an arc on a spring that overshoots and settles, like first and dislike close behind; each label rides its circle, its spin a beat behind and fading in late; the button's heart spins into a cross. A tap opens them, tap one; or press and slide, and let go on one. **Gravity**: while the finger slides, the nearest choice leans toward it, more the closer it gets, and slides under the finger within reach, so the pick takes less travel than it looks. It is caught judged where gravity has drawn it. The choice turns red as the finger nears, so it shows red before the finger hides it. Picking the same verdict again takes it back. The control keeps its own finger (`data-own-gesture`). | `b/LikeFan.tsx` | out: stiffness 520, damping 16, spin −220°; like first, dislike 150 ms after; each label turns about its circle's centre (it orbits with it) but its spin trails by 60 ms on a calmer spring (260 / 30) and it fades in from 240 ms; labels are light text on a dark tag; back in, labels go first; the nearest choice warms to red from 120 px and is full red by 72 px, before the finger covers it (circle, mark and tag); pull 0.9·(1 − d/140)^1.5, at most 34 px; catch 40 px; hold 240 ms |
| Taste, learned on the device | Every story is a bag of features (section, CR or world, tags, outlet, kind of note, title stems). A like is a positive example, a dislike a negative; following a topic (0.6) and reading a page for 20 s (0.3) are weaker ones. A logistic regression is retrained from the whole log on each change, so a verdict taken back is forgotten exactly. | `lib/noticss/taste.ts` | 12 passes, rate 0.35, L2 0.004 |
| 30% suggested | Each section mixes in storylines the taste ranks highest (the edition's suggestion pool, then earlier editions), until they are 30% of its cards, spread evenly after its lead. Score = chance of a like + 0.22 × novelty (features it has not seen) + a touch of importance, minus age and minus what was already opened; disliked ones never come back. Each is marked "Sugerida", with the reason when the model has one. The taste is frozen per edition and visit, so cards never reshuffle under the finger. | `sectionsOf` in `b/model.ts` | share 0.3; 2 notes per suggestion |

More traps found here:

- **React routes events through a carried element's old parents.** A gallery
  that holds a page's own `<img>` must listen natively, not through React
  props.
- **A touch that only stops motion must not act.** Check velocities (and a
  recent native scroll) before stopping anything.
- **Every way a gesture ends must put back what its touch stopped**: the
  section, the tray and the page. Do it before any early return.
- **`MotionValue.set()` leaves a velocity that `animate()` picks up.** Use
  `jump()`, or pass `velocity` explicitly.
- **Don't promote a layer for a motion that changes scale.** Chromium keeps
  the small raster and blurs the text.

## Weight: what a page carries (Noticss 1.2.6 to 1.2.8)

Measured on an emulated iPhone before and after; the numbers are in Noticss's
changelog.

- **A page carries what its first screen needs.** Data for other views (older
  editions, other layouts) is fetched when asked for, from a route made once
  and kept (`revalidate`, a cache tag). Never import a data folder into a
  client component: the bundler puts all of it in a script. A `Link` to a
  heavy page gets `prefetch={false}`.
- **Photos at the size shown, from the host's own renditions.** Flickr's
  letter sizes, Commons' `thumb/<w>px-`, WordPress's `-<w>x<h>` files (the
  article's srcset, or the sizes WordPress always makes). The small one on a
  card, the large one on the same `<img>` when it opens (the browser keeps the
  old one up until the new one is in). Nothing copied into the repo.
  `lib/noticss/photo.ts`, `scripts/noticss/shots.mjs`.
- **Content that arrives on a schedule doesn't need a deploy.** It goes to the
  portal's Upstash database through a route that marks the pages out of date
  (`revalidateTag(tag, { expire: 0 })`), the files in git stay the archive and
  the fallback, and a commit that only touches them skips the build
  (`scripts/vercel-ignore.sh`). A GitHub workflow proves itself with GitHub's
  own signed token (`lib/noticss/oidc.ts`): no secret to keep.

## A reader across devices (Noticss 1.3.0)

- **Local first, synced behind.** Every store keeps working from
  localStorage, instantly; a sync module trades one document with the portal
  in the background (on arrival, on coming back into view, 1.5 s after a
  change). `lib/noticss/sync.ts`, `lib/noticss/reader.ts`.
- **Merge item by item, latest wins, removals kept as marks.** Keep the last
  agreed copy (the shadow) to tell a removal made here from an item that
  arrived from elsewhere. Unit-test the merge (symmetric, idempotent).
- **No accounts for one reader's devices.** A random id in an httpOnly
  cookie, and a short code (an alphabet with no look-alikes, ten minutes, one
  use, rate-limited) that hands the id to the next device. The box that does
  it is the worked case of one element with flapping lines:
  `components/noticss/b/Devices.tsx`.

## When the page reloads by itself (Noticss 1.3.2)

- **The browser did it, not the app.** iOS ends a tab's process when it uses
  too much memory, in view or not, and Safari opens the page again. No event
  fires, so nothing can be sent as it goes.
- **Keep a note the next load can read.** A heartbeat in sessionStorage (it
  outlives the process): in view or not, elements, photos and their decoded
  memory (width × height × 4), crumbs of what the reader did. `pagehide` marks
  it clean; a load that finds it not clean reports "killed".
  `lib/noticss/telemetry.ts`, posted to `/kit/noticss/telemetry`, read only by
  the app's workflow with its GitHub token (`report: yes`).
- **Count photo pixels, not bytes.** A 138 KB JPEG of 1280 × 960 is 5 MB
  decoded; twenty of them mounted at once is what iOS weighs. Emulation shows
  the count but not the kill: test the limit on a real phone.
- **Ask for the size each place needs** (Noticss 1.3.4). News sites give
  photos at full size; the portal makes them the size they are shown at, about
  2× the points of their place, once, kept by the CDN
  (`app/(noticss)/kit/noticss/photo/route.ts`, sharp). It only takes links the
  server signed (`lib/noticss/sign.ts`), so it is no open proxy. A header with
  a character outside Latin-1 (an arrow) makes `new Response` throw: keep
  headers ASCII.

## vvv: the vintage vignette viewport (`/`, `/ad`, `/kit`)

**vvv** (vintage vignette viewport) is what Marcos calls the page as a rounded
frame on a black screen. It works like an old screen's vignette: the page
lives inside the frame, and beyond its edge everything is black. That covers
under the status bar, under Safari's bottom bar, past the four corners and
in the bounce. When he says "vvv", this is what he means.

Code: `components/vvv/Vvv.tsx`. First used on a Pads index that has since
been folded into `/ad` (the pads are AD apps now, at `/ad/pad01` and so on;
the old `/ad/pads/…` paths redirect). Its look (technical minimalism) is a
component of its own, `components/tech-index/TechIndex.tsx`, with its
stylesheet `tech.css` and its faces in `lib/tech-fonts.ts`. The portal's own
pages (`/`, `/ad`, `/kit`; `app/(index)/`, `PortalHome`, `SectionHome`) wear it
in a vvs.

### Two fits: vvs and vvt

| | vvs (short), the default | vvt (tall) |
|---|---|---|
| Top of the frame | below the status bar, plus a gutter | the top of the screen |
| Top corners | rounded | none: the phone's own corners round it |
| Dynamic Island | hidden in the black | shows, with the page around it |
| Content start and snap stops | the frame's top | below the status bar (`padding-top` and `scroll-padding-top` = safe-area top); it scrolls on up under the island |
| Bottom | above Safari's bar, rounded | same |
| Code | `<Vvs>` or `<Vvv fit="short">` | `<Vvt>` or `<Vvv fit="tall">` |

The portal's indices use vvs. Noticss B (`/kit/noticss`) uses vvt: like The Cubes it lays
its own frame (`useVvvInset`), and an open page fills that frame, its top
corners going square as it opens and its bottom ones the frame's (44 px, the
same as a card's).

### How it's made

1. **Beyond the frame is always black.** That is what makes it vvv. The
   layout sets `html, body` background black, `themeColor: "#000000"` and
   `viewportFit: "cover"`, so Safari's own bars and the overscroll are black
   too. The frame's own surface (its gutters) can be another colour, given
   through `<Vvv className>`. The indices use `#191C22`, with its darkest plates in
   true black on it, so the frame reads against the black around it.
2. **Wrap the page in `<Vvv>`.** It is a fixed, black, `100lvh` surface. On
   it sits the frame: a scroller with `border-radius` **and**
   `clip-path: inset(0 round r)`.
3. **The document doesn't scroll.** `Vvv` locks `html`/`body` (overflow
   hidden, overscroll none). The frame scrolls inside itself, and iOS gives
   it its native bounce, clipped by the frame.
4. **Where the frame sits:**
   - Top: the status bar (`env(safe-area-inset-top)`) plus a gutter.
   - Bottom: whatever the browser keeps there, plus a gutter. Safari's bar
     is the largest of `100lvh − 100svh`, `100lvh − 100dvh` and
     `100lvh − visualViewport.height`. Use the home indicator
     (`env(safe-area-inset-bottom)`) when there is no bar.
   - Re-measure on `resize` and on the visual viewport's `resize`
     (`useVvvInset`).
   - **A keyboard never moves, shrinks or cuts it** (Marcos, 14 Dec: "the
     keyboard shrinking the vignette should be something that cannot happen
     on vvv"). A keyboard is not a bar: the visual viewport's shortfall counts
     as Safari's bar only while nothing is being typed in and only up to
     `BAR_MAX` (150 px). The phone also slides the page up under the status
     bar to show the line being typed; in a page of its own, `holdVvv` puts
     the ground back down by exactly that much (`visualViewport.offsetTop`,
     as a `translate`), so the frame stays where it was and the keyboard goes
     over its foot. It reports the keyboard's height (`--vvv-kb` on the
     ground, and the frame's `scroll-padding-bottom`): whatever scrolls makes
     room under its last line as tall as the keyboard, and keeps the line
     being typed above it (Hunny's `keepCaret`). Never chase the slide with a
     clip: in 3.2.4 to 3.2.8 Hunny cut its frame down below the status bar
     for it, and on the iPhone the cut came out far too deep, black to the
     middle of the screen.
   - **And it never flickers** (Marcos, 18 Dec: "Pulling up the keyboard
     makes the vvv flicker. It's not the first time"). Three things made it
     jump. The slide was put back only while typing, but a keyboard going
     down lets go of the typing first and slides back after: `holdVvv` now
     puts back any slide (a page not pinched in is never slid otherwise) and
     reads it every frame while a keyboard is near. A keyboard on its way up
     or down passes through bar-sized heights: none of it counts as a bar
     until `KB_SETTLE` (1.2 s) after a field takes or loses the focus
     (`keyboardNear`). And a slide put back is still a frame late, so the
     slide is avoided: `calmTaps(area, scroller, room)` takes a tap on words
     that can be typed in, low enough for the keyboard to cover, sets the
     caret where the finger landed, scrolls that line up to under halfway to
     where the keyboard will reach, makes room under the words (`room`) and
     focuses them without a scroll, so the phone finds the line in sight and
     slides nothing. Holds, drags, high taps and taps while typing stay the
     phone's own. A page of its own is never cut (`watchVvvCut` gives 0).
   - In a page framed in another (Claude's artifact viewer), the host slides
     the whole frame and the page can't hold it; there, while it is slid,
     the frame draws its top again below what went out of sight: a gutter of
     black, then its own curve (vvt's too). `watchVvvCut` reads it from what
     of the frame the screen still shows (an IntersectionObserver), and
     `vvvClip` is the clip path. `<Vvv>` and `mountVvv` do all of it
     themselves; a page that lays its own frame (Hunny's reader) calls
     `holdVvv`, `watchVvvCut` and `vvvClip`, and `calmTaps` where words can
     be typed in.
5. **Everything that reads scroll reads the frame, not the window.**
   - Snap: `<Vvv snap>`, with children marked `snap-start` / `snap-end`.
     Their `scroll-margin` is the gutter.
   - Reveals: `VvvGrow`, which is Noticss A's Grow with
     `useScroll({ container })`.
   - Anything else: `useVvvScroller()` gives you the scroller.
6. **Radii nest by harmonics** (Principles 9). A panel in one of the frame's
   corners takes the frame's radius minus the gutter, or, when every panel
   keeps one radius, the frame is that radius plus the gutter: the indices'
   22 px panels on a 6 px gutter sit in a 28 px frame (it was 32 until 29 Nov,
   which broke it).
7. **Corners near the frame's corners follow its curve.** Anything that sits
   close to one of the frame's corners (a key at the end of a bottom bar, a
   card pressed against the top) rounds *that one corner* as the frame's own
   curve drawn inward by its distance from each edge, as if it were a stroke
   inside the frame's line. The rest of its corners keep their own radius.
   - The corner is harmonics on each axis: `frame radius − distance from the
     side` across and `frame radius − distance from the top or bottom` up,
     never below half the frame's radius: an elliptical corner, because the
     two distances are rarely equal.
   - Code: `useVvvCorner(dx, dy, own)` inside the frame (it reads the frame's
     radius), or `vvvCorner(radius, dx, dy, own)`. `own` is the element's
     other corners; far from the corner it goes back to them.
   - vvt has no top curve: only its bottom corners pass the curve on.
   - When the element that sits in the corner changes (a key folds away and
     the next one slides in), the newcomer takes the curve with a short
     `border-radius` transition.

| Value | Puncheo (`/ad/puncheo`, vvs) |
|---|---|
| Frame radius | 28 px |
| Bar keys | 44 px tall in a 60 px bar, 12 px from the sides (8 px from the bottom) |
| Corner keys' outer corner | 16 × 20 px (28 − 12, 28 − 8) |
| Their other corners | 6 px |
| Which keys | left: the rooms key, or the close key while searching; right: Cerrar ficha, or the open search field |

| Value | The indices |
|---|---|
| Frame radius | 28 px (22 + 6) |
| Gutter (frame to bars, panel to panel) | 6 px |
| Panel radius | 22 px |
| Beyond the frame | `#000`, always |
| Frame surface (gutters) | `#191C22` (plates in `#000` on it) |
| Snap | mandatory, a stop per block |
| Grow | from 0.94, 18 px, opacity 0.35, `GROW_SPRING` |

### A page that doesn't scroll (The Cubes, `/kit/axis-cube`)

A canvas has nothing to scroll, so it doesn't take the `Vvv` scroller. It lays
the same two boxes in its own stylesheet (a black ground `100lvh` tall, and
the frame on it) and asks `useVvvInset` where the frame sits. That hook is in
`components/vvv/inset.ts`, a file with no other dependencies, so the page
doesn't load the scroller or its animation library. Two things to carry over:

- **The canvas takes the radius itself** (`border-radius: inherit`). It is a
  layer of its own, and the frame's `overflow` won't round it everywhere.
- **Measure against the canvas's box, not the window**: its size, and every
  touch (`getBoundingClientRect`). Watch the box with a `ResizeObserver`; the
  frame moves when the browser's bars do, with no `resize` on the window.

### A page that isn't React (Beehive, `/ad/beehive`)

`mountVvv(host, { fit, radius, gutter, className })` in
`components/vvv/plain.ts` lays the same ground and frame with plain DOM, locks
the document the same way and measures with the same code
(`components/vvv/measure.ts`, which `useVvvInset` wraps too). It returns
`{ frame, stop }`: put the page in `frame`, and keep overlays (Beehive's photo
viewer) outside it, on the host, so the frame's clip doesn't cut them. Beehive's
artifact runs the same `mountBeehive`, so the artifact is a vvt as well.

| Value | Beehive (vvt) |
|---|---|
| Frame radius | 28 px (bottom only) |
| Gutter | 6 px |
| Frame surface | `--ground` `#55585c`; `html, body` and `themeColor` black |

### What not to do (each one happened)

- **Don't ship an app, or its artifact, whose document scrolls.** Every app is
  a vvv (vvs or vvt). In the Claude app's artifact viewer a scrolling document
  bounces onto white, at the top and at the bottom: Marcos, 7 Dec, Beehive:
  "see the white bar on top when i scroll, fix it at the bottom as well". The
  fix was the frame, not a background colour.

- **Don't fake the frame with corner masks over a scrolling document.** The
  first version pinned black quarter-rounds to the screen's corners. The
  corners looked right, but the page went on showing under the status bar,
  under Safari's bar and beside the masks. The frame has to clip; masks only
  cover.
- **Don't let the document scroll.** If it does, Safari draws the page under
  its translucent bars and the frame is a lie.
- **Don't rely on `border-radius` + `overflow` alone to round the
  scroller.** Safari doesn't clip composited children (anything animating a
  transform, like Grow) to it. Add the `clip-path`. Noticss B learned the
  same thing.
- **Don't put the frame's bottom at `100lvh`.** It ends under Safari's bar,
  and the content shows through the glass. Measure the bar.
- **Don't leave window-based scroll pieces on a vvv page.** They read a
  window that never moves: `useEdgeSquish`, Updatr's `Grow`, `useScroll()`
  without a container, `scroll-snap-type` on `html`. Point them at the
  frame.
- **Don't give a corner key the frame's radius, or leave it at its own.**
  The frame's full radius on a key inset from it bulges past the frame's
  line; the key's small radius leaves a square corner under a round one.
  Draw the frame's curve inward (rule 7).
- **Don't clip a corner key's outline.** A key's dark ring and the shadow
  under it sit just outside the key. If its wrapper clips (a fold-away
  wrapper with `overflow: hidden`), the ring vanishes on the straight edges
  and survives only along the big corner curve, where the box leaves room:
  a stroke of uneven width. Give the wrapper a few px of padding around the
  key and take them back with a negative margin (Puncheo's Footer: 3 px).
- **Don't make beyond the frame anything but black.** Marcos: "vvv se queda
  en negro". A dark grey there once lost the vignette. Colour the frame's
  surface instead, and keep `themeColor` and the `html` background black, or
  a band shows at the bars and in the bounce.
- **Not yet tested on a real iPhone:** where the frame's bottom edge lands
  under iOS 26 Safari's floating bar. If it sits behind the bar or leaves too
  much black, adjust `useVvvInset`, not the page.

## Coming and going: tiles and skeletons

How the portal moves between pages. Code: `components/tech-index/tiles.tsx`
(the indices) and `components/loading/` (the apps).

### Leaving an index (`/`, `/ad`, `/kit`)

Every square of a technical-minimalism index is a `Tile`; every link on it is
a `TileLink`. A tap empties the page before it goes:

1. The squares inside the frame shrink to 0.78 and fade, on a spring that dips
   past its mark, one by one in a **random** order, spread over about 280 ms.
2. The squares of the tapped entry (its column and its plate) go **last**,
   80 ms after the others.
3. When the tapped one has faded, the page leaves: by the router inside the
   index shell (`/`, `/ad`, `/kit` share a root layout, so nothing reloads),
   and by a plain navigation anywhere else. About 550 ms from tap to leaving.

Squares below the fold vanish at once, so a bounce shows nothing behind.
Modified clicks (new tab) go straight through. Reduced motion skips it.

### Arriving at an index

The squares are hidden in the HTML (`[data-tile]` in `tech.css`) and spring in
when the page is ready: the ones in the frame one by one at random (0.86 to 1
with a little overshoot, 45 ms apart), the rest at once. It plays again when
Safari brings the page back from its cache (`pageshow`, `persisted`), because
the page was left empty.

### Arriving at an app: a bar or a skeleton

An app with no loading of its own gets a gate beside its content in its
`page.tsx` (`components/loading/`; each app's in `apps.tsx`). Which one
depends on how long the wait is, measured on a slow phone network
(1.6 Mbps, 150 ms):

| App | Ready after | Loading |
|---|---|---|
| Updatr, Noticss | 9 to 10 s (big scripts, a large cover) | bar |
| Histok | about 3 s | bar |
| Puncheo, pad01, pad02, pad03 | about 2 s | skeleton |
| The Cubes | its own loading screen | (its own) |

Both hold the app hidden until it is ready: hydrated, fonts in, and the
pictures of its first screen loaded (capped: 2.5 s for a skeleton, 6 s for a
bar). Neither shows for the first 140 ms, so a quick load (a second visit)
just fades the app in. Both are plain markup and CSS until they hydrate
(springs as CSS `linear()` easings), so they are there from the first paint,
and the page shows itself anyway if the script never runs (6 s for a
skeleton, 20 s for a bar; at once with scripting off).

**Bar** (`BarGate`, The Cubes' loader in the app's colours): the app's own
ground, its mark at the centre, and three quarters down a stroked bar
(radius 6 = fill 2.5 + gap 2 + stroke 1.5). The fill tells the truth:

1. Before any script, it creeps on a CSS curve.
2. An inline script, run as the page is parsed, fills it as the app's
   scripts arrive (the resource timings of its `<script src>`), up to 80%,
   with a creep between arrivals so it never stands still.
3. Hydrated: 85%, then fonts and first-screen pictures to 100%.
4. Full, the mark and the bar spring out and the app fades in.

An app whose page changes colour as it wakes (Noticss turns its page black
for its frame) passes `ground`: the bar gets an opaque ground of its own from
the first paint, so the mark never sits on the new colour. Going out, the
mark and the bar fade first (300 ms) on that ground, then the ground fades
(420 ms) over the app, already there under it (Marcos, 30 Nov: "the loading
should fade out the elements before the black background").

**Skeleton** (`SkeletonGate`, `Bone`): the first screen as rounded
rectangles, placed where the real cards, lines, keys and bars are (measured
from the real screen at 393 px and overlaid on it to check), in the app's
own tokens, each bone with the radius of what it stands for. Bones are
numbered in reading order, a card then what is in it: they spring in in that
order and spring out in the same order while the app fades in where they
were. A bone that showed stays at least 380 ms. A skeleton on an opaque
surface (Puncheo's frame) marks it `.skel-shell` and the gate `shell`: the
app shows at once underneath and the shell fades over it, so there is no dip
in the cross-fade.

New app: give it a skeleton if it is ready in about 2 s on a slow network, a
bar if it takes longer, and nothing if it brings its own loading. Measure the
real screen for the bones; don't guess them.

## Starting a new app

1. Register it in `lib/apps.json` and create `app/<section>/<slug>/`. Give it
   its own route-group layout if it needs its own fonts or tokens (Updatr:
   `app/(updatr)/kit/updatr/`).
2. Ask `dummy` or `unison`.
3. Import the gesture pieces instead of copying them where you can:
   - Springs and haptics come from `lib/histok/`.
   - Flights from `lib/updatr/carrier.ts` and `flight.ts`.
   - Strips, Grow, edge pulls and squish come from `components/updatr/`.
   - If a piece needs changing for the new app, lift it into a shared place
     rather than forking it.
4. Write the Playwright checks alongside the feature. The scripts from the
   Updatr session (touch, single-image continuity, edge pulls, home square)
   show the shape: they track the element frame by frame and flag jumps.
5. Ship in small pull requests with a QA section, and keep a "not tested on a
   real phone" line honest.
