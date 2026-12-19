@AGENTS.md

# MAGI portal — working rules

- This repo is **public**; `onexmac/seele` is the private one. Never commit
  secrets, tokens, `.env` files, or content copied from `onexmac/seele` without
  Marcos's explicit yes on the exact diff. App code from the legacy repos
  (`onexmac/root` and the per-app repos) belongs here: move it in without asking.
  Renamed 15 Dec: `onexmac/magi` is now `onexmac/seele`, and this repo, once
  `onexmac/ad`, is `onexmac/nerv`; the portal is still magi0s.
- All apps live in this repo under `app/<section>/<slug>/`, listed in
  `lib/apps.json`. Sections are `kit` (personal) and `ad` (Adelante). Do not
  create or suggest new repositories for apps.
- Deploys happen through Vercel's GitHub integration on push to `main`. Do not
  deploy with the Vercel CLI or a token.
- Publishing mode: only two, `dummy` or `unison` (Eva lingo; they replaced
  `sim` and the old `launch` mode). Before the first build of a session that works on an app, if
  Marcos hasn't said, ask him once, in one go, the mode and the fit: dummy or
  unison, and vvs or vvt (below)? Suggest `dummy` for a new
  app and `unison` for one already live, more so when the session comes from
  desktop (`get_session` origin `desktop_app`); keep the fit an app already has.
  - `dummy` (the Dummy System: the Eva runs on a recorded pilot, the real one
    stays out): every iteration is shown in the chat as Claude artifacts
    (Artifact tool): the app's labs, eva01 and eva02, built from the
    branch as it stands, or the app itself when it has no labs. Nothing
    reaches magi0s until he says `unison` or `Hasshin!` (below).
  - `unison` (the two pilots in perfect sync, episode 9): both at once. Every
    iteration ships to `main` (branch → PR → merge, without waiting to be
    asked) and is shown as an artifact built from the same commit; he gets the
    portal link, `https://magi0s.vercel.app/<section>/<slug>`, and the
    artifact's.
  - Links at the end: what Marcos gets closes the message, with nothing after
    it; the active Evas' one-liners go just above. An artifact is given as its
    card (the Artifact publish call, last in the turn), never as a typed link.
    The full rule is in `onexmac/seele`'s `CLAUDE.md` ("Links al final").
  - Changelog (an Eva rule): every app keeps a `CHANGELOG.md` in its folder
    (The Cubes: `app/(axis-cube)/kit/axis-cube/CHANGELOG.md`). Its first push
    to Vercel is 0.1.0; every push after it that changes the app adds an entry
    in that same commit: the version, the date and time (Costa Rica) and what
    changed, in detail. The jump says how big the push was: +0.0.1 small,
    +0.0.2 or +0.0.3 bigger, +0.0.5 big, +0.1.0 too big for that (the last
    number back to 0), +0.5.0 only for something massive. The second and
    third numbers are single digits that roll over like an odometer (1.0.9
    then 1.1.0; 1.0.8 + 0.0.3 is 1.1.1); only the first can pass 9. 1.0.0 is
    a milestone Marcos may name, but the changelog never holds up a push:
    without one, the count rolls on through it (Marcos: "I don't care. Don't
    stop the push for the changelog."). An app without one starts it at its
    next push, counted from its first push to Vercel. Bugs Marcos reports come first in
    the entry of the push that fixes them: his words, the cause, and what not
    to do. The changelog keeps a short list of those lessons at the top, and
    the bugs still open, so the next change doesn't repeat them. Each change
    gets its own entry, even when several ship in one push, and opens with
    Claude's line in the voice of early game-dev release notes (now and then
    a funny tidbit), shown beside what Marcos said. Every app shows
    its version in a quiet place and opens the list of changes from it, read
    from the same file. The whole system, with the shared reader
    (`lib/changelog.ts`) and how an app shows it: `docs/changelog.md`.
  - **Hasshin!** (also **launch** or **push**; Marcos, 1 Dec): not a mode or
    a rule but his command, a one-time push of a lab to live. He names the Eva to release (`Hasshin!
    eva01`), or, when the conversation makes it obvious, says just Hasshin!,
    launch or push. That lab's state goes to `main` (branch → PR → merge,
    with its changelog entries), the app's artifact is rebuilt from the same
    commit, and he gets both links. The mode stays as it was afterwards.
  - **unison fix** (Marcos, 8 Dec): a one-time `unison` for the fix he asks
    for in that message, then back to `dummy`. No lab goes live, only that
    fix. The full rule is in `onexmac/seele`'s `CLAUDE.md` ("Publicar").
  - He can set it in his first message (`eva dummy …`, `eva unison …`) and
    switch any time by typing the word; `unison` mid-session also ships what
    is there now.
  - Never a Vercel branch preview (it sits behind a Vercel login), never
    screenshots instead of the artifact or the link. The only stop before
    `main` is the first rule above: secrets or content from `seele`.
  - The artifact is built from this repo's own code, not a copy. For Updatr:
    `npm i --no-save esbuild@0.24.2`, then
    `node scripts/updatr/artifact/build.mjs <outDir>`, and publish `updatr.html`
    with its `img/` files, and its `covers/` ones when an issue has a cover clip.
- **Checklist** (Marcos, 18 Dec, dogma): `docs/checklist.md` before anything
  else in a session that touches an app, and its preflight before a build
  reaches him. Gates hold Claude to it (`scripts/eva/gate.mjs`): app code
  can't be written until the checklist was read, and an app's artifact can't
  go out until that file passed `node scripts/eva/preflight.mjs <slug> <file>`.
  The hooks load from the session's settings, not this repo's (sessions run
  from the folder above both repos): `node scripts/eva/install-hooks.mjs` puts
  them there; `/magi0s` runs it at boot.
- New app? Read `docs/ux-playbook.md` first: the UX learnings from Updatr
  (principles, patterns with their code and values, iOS traps, QA).
- **Canvas** (Marcos, 18 Dec): where things are placed freely, they snap to a
  grid and never overlap (one that grows pushes its neighbour; one let go
  takes the nearest free place), and there is one focus, so one caret on
  screen (playbook, Principles 10 and 11; Cal35 is the worked case).
- **harmonics** (Eva lingo: the sync between pilot and Eva, the most
  important thing). The first check on any UI, and the mistake Claude makes
  most: every corner that sits inside another corner is drawn from it, never
  on its own, and never the same radius as the outer one.
  1. Share the centre: inner radius = outer radius − the gap (12 − 4 = 8).
  2. Count the border: the gap is everything between the two edges, the
     outer border plus the padding (12 − 1 − 8 = 3).
  3. The exception: never below half the outer radius, then back up to the
     element's own radius, reached when the gap is twice the outer radius;
     past that the element is far enough away to keep its own.
  A circle or pill is fine when its radius is at least what harmonics asks;
  only a smaller one looks off (Marcos, 29 Nov): move it, make it taller, or
  solve for the outer, R = own + gap. Code: `harmonics(R, gap, own)` in
  `lib/harmonics.ts`; inside a vvv frame, `useVvvCorner`. Check every
  nesting, in a 3× screenshot and with `scripts/harmonics/audit.mjs`,
  before shipping (playbook, Principles 9).
- Mobile first, native feel: navigation lives at the bottom (tab bar or bottom
  bar), never a top nav bar. Every overlay closes by pull-down and by a
  right swipe (Histok's back-swipe), and a scrolling one also by pushing on past
  its end against friction (a fresh gesture that starts at the end, released
  past the mark). Pages rubber-band at their top and bottom
  (`components/updatr/useEdgeSquish.ts`). Every horizontal strip lands on a
  card on a spring, and images open and close by flying from and to their place
  in the layout. One image element per picture, carried between places, never a
  second copy for an effect (black and white is a filter on that element).
  Taps open on the native click, so a touch that stops a scroll opens nothing.
  Springs and haptics: `lib/histok/springs.ts`, `lib/histok/haptic.ts`;
  Updatr's gesture pieces: `lib/updatr/flight.ts`, `lib/updatr/carrier.ts`,
  `components/updatr/` (`Detail`, `HoldImage`, `SnapStrip`, `BottomBar`).
- **One thing, one element** (Marcos, 1 Dec: "you keep cheating making two
  elements when there's ought to be one"): whatever turns into something else
  (a box into a dialog, a hint into the next one, a list growing) is the same
  element changing: changed lines flap out, it takes its new shape on a
  spring, what it keeps is carried to its new place, the new lines flap in.
  Never a second element laid over it to fake the change. A neighbour that
  needs room pushes it and it gives up what no longer fits (playbook,
  Principles 5; The Cubes' Master Mode box is the worked case, kept in
  `main` at 3.5.6, `af5a97e`, the last build with Master Mode).
- **vvv** = vintage vignette viewport: the page as a rounded frame on a black
  screen, scrolling inside itself, black beyond (status bar, Safari's bar,
  corners, bounce). Use `components/vvv/Vvv.tsx`; how-to and don'ts in
  `docs/ux-playbook.md` ("vvv"). When Marcos says vvv, this is it. Two fits:
  **vvs** (short: the frame starts below the status bar and hides the Dynamic
  Island) and **vvt** (tall: no top curve, the frame runs to the screen's top
  and the Dynamic Island shows). Anything near one of the frame's corners
  rounds that corner as the frame's curve drawn inward by its distance from
  each edge (`useVvvCorner`), never the frame's radius itself. Every app is a
  vvv, vvs or vvt, and so is its artifact: a page whose document scrolls shows
  what's behind it in the bounce, white in the Claude app's artifact viewer
  (Marcos, 7 Dec, Beehive). A page that isn't React lays it with `mountVvv`
  (`components/vvv/plain.ts`). A keyboard never moves, shrinks or cuts the frame: it
  goes over the frame's foot and the frame stays put (`holdVvv`; Marcos, 14
  Dec), and it never flickers it: a low tap scrolls its line up before the
  keyboard comes (`calmTaps`; Marcos, 18 Dec; playbook, "vvv").
- **flap in** (Eva lingo; Marcos, 1 Dec): words arrive as a station's split-flap
  board shows them. Each character turns through a few others and lands on its
  own, starting once whatever covered its place has moved past it; leaving, each
  turns to blank, left to right. Quiet: no sound per flap. The Cubes' Cube OS
  menu and its button are the worked case (playbook, "Patterns", Flap in).
- **pixel flip** (Eva lingo; Marcos, 1 Dec): a pixel icon turns inside out a
  square at a time, each square switching between filled and hollow with no
  fade, so it ends inverted; the last filled square empties as the hollow one
  fills, in one step, so the fill looks pushed. Going back, the same steps in
  reverse. The Cube OS
  button's cube as a new version flaps in is the worked case (playbook,
  "Patterns", Pixel flip).
- **2xpop** (Eva lingo; Marcos, 7 Dec, first called slide and pop): a button
  that opens into a panel does it in two moves of the same element. It slides
  out to its width, then pops up to its height, a touch past and back, the pop
  starting about 0.18 s into the slide; it folds the other way round. What the
  panel holds is at full size from the start and the pop uncovers it; the pass
  past its height shows its top section's colour, never the ground; the key
  that closes it grows in where the button was. Updatr's square and Adelante's
  control usuarios sheet are the worked cases (playbook, "Patterns", 2xpop).
- **upr** (Eva lingo; Marcos, 7 Dec: "the transition with the springy grow
  fade"): a page builds as it arrives, the portal's tile entrance applied to a
  page. Piece by piece, down the page row by row, right to left in a row, each
  rises into its place from a smaller size out of a fade, a touch past and
  back; leaving, they rise on and shrink into a fade. A group with a selection
  builds on its last one and moves to its first as the last pieces come in,
  not after they settle, on a slower spring, so build and hand-off are one
  motion. Updatr's pages are the worked case (playbook, "Patterns", Upr).
- **core** (Eva lingo): centre a shape on its core, not its box. The eye
  centres on the main volume, so a flourish (curl, tail, swash, shadow,
  pointer) is left out, but a heavy stroke growing out of one is core; the
  centre lies between the box's middle and the
  ink's centre of mass, set a touch above the frame's middle. When Marcos says
  core, this is it (playbook, Principles 8; Noticss's icon is the worked case).
- **LCL** (Eva lingo: Liquid Center Link; Marcos, 18 Dec: "it is volume that
  centers"). Centring is by volume: the ink's, and the space it makes around
  it, weighed by area on every side, never by the box or by equal distances.
  A shape inside a container sits on the container's area centre (`lcl()` in
  `lib/lcl.ts`), then is checked by eye. core weighs the ink; LCL is the whole
  rule. Cal35's delete key is the worked case (playbook, Principles 8).
- **eva01** and **eva02** (Eva lingo; once the Sidecar and the Sidebar,
  Marcos, 1 Dec): an app's labs, builds for trying things before they reach
  the app. Each is shown as an artifact (the `dummy` way, whatever the mode),
  never on magi0s, and a change that touches only a lab gets no changelog
  entry. Build one lab an iteration, the one the work is in, never both for
  nothing. More labs, when an app needs them: eva00, eva04, eva08 (Mari's).
  - **eva01**: the workshop. New work starts here, with whatever bench tools
    it needs to be tried, and those tools never leave it.
  - **eva02**: the next release, played as the app plays it, so what is
    ready can be checked before it ships. Its own start (a shortcut to the
    thing being checked) stays in it.
  - **dock**: eva01 → eva02. What is ready moves over.
  - **Hasshin!**: a lab → the app (above), usually eva02, or whichever Eva
    he names. Bench tools and a lab's own start stay behind.
  - The Cubes is the worked case (Side-B, then the Sidecar, were eva01's
    old names):
    `node scripts/axis-cube/artifact/build.mjs <out> a eva01|eva02|eva04`.
    They open as the app does, on the ottoman with nothing up (no How to
    Play, no high score), with every puzzle open. In eva01 the worn
    cube on the floor is Rush Mode (4 Dec; Master Mode, which it was, left
    the tree then); eva02 (5 Dec) is eva01 with Rush's cheat: a tap on
    the cube, the next stage; on the dots, the one before. eva04 (the old
    eva02, parked with the CRT trial since 1 Dec) is shown only when
    Marcos asks.
- **dogma** (Eva lingo; Central Dogma, where NERV keeps what matters): when
  Marcos writes dogma as an order (alone, or opening or closing a message)
  with a new rule, guideline, lesson or system to put in place, or about what
  he just said, Claude
  picks where it lives and writes it there without asking; the word is the
  yes. In this repo: a rule for every app → this file, short, with its detail
  in `docs/ux-playbook.md` or the doc it belongs to; one app's lesson → that
  app's `CHANGELOG.md` (lessons at the top) or its doc; never content from
  `onexmac/seele`. How Claude works with Marcos, or anything about MAGI, goes
  to `onexmac/seele`, whose `CLAUDE.md` holds the full map. Then one line
  back: what went where.
- Look: technical minimalism is the starting point for a new app, not a
  mandate: an app can take its own look when Marcos wants one. It is what the
  portal's own pages (`/`, `/ad`, `/kit`) wear:
  `components/tech-index/` (`TechIndex.tsx`, `tech.css`, `lib/tech-fonts.ts`),
  black beyond a vvs frame, light panels on a 6 px gutter, mono labels,
  Chakra Petch numerals, signal green `#86AD00`. Whatever the look, each app
  keeps its colours as tokens in its own layout's stylesheet and reuses them;
  no inline colours.
- Scrolling content never vanishes into its own background: wherever a scroll
  is cut (a footer with a button, a fixed bar), a line marks the cut,
  so the content reads as sliding under it. It need not reach the edges
  (playbook, "Layout and chrome").
- **Strips** (Marcos, 18 Dec: "Don't mask scrolls like that. Look how I like
  to do it on other apps"): whatever scrolls sideways runs to the edges of the
  surface it sits on (the card, the frame, the screen), with its first item on
  the layout's gutter by padding inside the scroller, so it slides off under
  that edge. Never a strip boxed in mid-layout, cut by a line, a fade or a
  mask; the line above is for chrome, not for strips. If a strip can't reach
  the edges where it is, it gets its own row. Preflight checks it (playbook,
  "Layout and chrome"; KPI's chips and Cal35's version tags).
- Outlines and zoom: a key's ring or drop shadow sits outside its box, so an
  `overflow: hidden` ancestor clips it into an uneven stroke; give the wrapper
  a padded rim, taken back with a negative margin. Check edges and corners in
  3× screenshots, cropped and enlarged, before shipping (playbook, "Layout and
  chrome" and "How Marcos works").
- **Both ways** (Marcos, 7 Dec: "One interaction has to go both ways when I
  ask the correction"): a correction to a motion (its speed, its ease, its
  timing) applies to the way back too, unless he names one direction. Beehive:
  he asked the explosion faster and eased out, and the assembly had to match.
- **Zero jerks** (Eva lingo; Marcos, 4 Dec): nothing on screen jumps. A row
  whose status sends it to another section gets one-tap keys (both off is
  undecided), never a dropdown. It stays put for 2 s showing its new state, then shrinks out on a
  spring and grows in at its new place. The screen never jumps: the element at
  the middle of the viewport is the anchor, held on every frame and after
  every re-render, whatever moves above or below it; a row that opens holds
  itself and grows down. When Marcos says zero jerks, this is it (playbook,
  "Patterns", Zero jerks).
- Motion across a screen change: a motion value reaches the element a frame
  late, but a scroll jump paints at once, so hide anything before the jump
  and write its transform straight to the element; bound `layout` animations
  with `layoutDependency`. Check transitions frame by frame in a recording
  (playbook, "Images and motion"; the top bar peek in "Patterns").
