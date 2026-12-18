# The Cubes: changelog

The Cubes lives at [/kit/axis-cube](https://magi0s.vercel.app/kit/axis-cube). It was called Axis Cube until 0.6.5.

## How versions are numbered

Every push to Vercel that changes the app gets an entry here. The first push was 0.1.0, and each version after it jumps by how big its push was:

| Jump | When |
| :--- | :--- |
| +0.0.1 | a small change |
| +0.0.2 or +0.0.3 | a bigger one |
| +0.0.5 | a big one |
| +0.1.0 | one too big for that (the last number goes back to 0) |
| +0.5.0 | only something massive |
| 1.0.0 | a milestone: the stopwatch and the leaderboard |
| 2.0.0 | a milestone: eight cubes |
| 2.5.0 | a version Marcos named: Cube OS |
| 3.0.0 | a version Marcos named: the remix's show and How to Play |
| 4.0.0 | a version Marcos named: Rush Mode |
| 4.6.0 | a version Marcos named: Playing in Easy Mode |

The second and third numbers are single digits and roll over like an odometer: 1.0.9 and a small change make 1.1.0, and 1.0.8 and a bigger one (+0.0.3) make 1.1.1. Only the first number can go past 9 (10.0.0). The versions before 1.0.0 were numbered before this was set, and go past 9; they are kept as they shipped.

Each entry gives the date and time in Costa Rica, the commit, and the pull request that took it to `main` (and so to magi0s). An entry that fixes a bug Marcos reported starts with it. Versions 0.1.0 to 0.3.7 came before the app first reached `main`: they were seen as artifacts and branch builds, and reached magi0s together in #64.

## Words

- **Flip**: the whole cube turning, from a slide on it (or beside it).
- **Clack**: a layer of the cube turning, one of its axes, from a slide on the rings.

## Bugs Marcos reported

The bugs Marcos reported come first in the version that fixed them: his words, the cause, and what not to do. In short:

- **0.1.6** Don't push an effect past what real light does.
- **0.1.16** Nothing rests on something soft without sinking in.
- **0.2.2** A new control doesn't take away a gesture that worked.
- **0.2.9** A swipe control's hit area runs the length of its swipe.
- **0.3.3** Controls follow the puzzle in hand.
- **0.3.6** A gesture that undoes something isn't reachable by an ordinary one; blacks stay black.
- **0.3.7** A portal link doesn't work before `main`; say so.
- **0.3.12** A puzzle turns about its own axes.
- **0.3.14** Dust shows only in the light, and is tiny.
- **0.4.10** Printed matter is real images, not drawn in code.
- **0.4.12** Focus goes where the eye should go, not by depth alone.
- **0.4.15** Line detail falls off with distance; a painted look comes from materials, not a filter.
- **0.5.0** Never resize a canvas between drawing and showing; check Safari's smoothness after each effect.
- **0.5.5** Bokeh near the lens stays small.
- **0.5.15** When an ask reads two ways, show both.
- **0.5.16** Look at every corner of an icon enlarged.
- **0.5.19** A kept copy mustn't hide a new version; test a cold first opening.
- **0.5.20** One animation per element, on its own wrapper.
- **0.6.7** No heavy sound on a frequent event.
- **0.6.10** No pitch slides; vary repeated sounds.
- **0.6.18** On iOS, no sound before a touch.
- **0.6.27** A known object's form isn't built from boxes.
- **0.6.30** Real objects are modelled from photographs, not memory.
- **0.6.35** Nothing on a loading screen waits for the app's scripts or a long task.
- **0.6.38** A real puzzle's geometry comes from photographs of it, not memory.
- **0.6.40** Match a defining trait in degree, not just in kind.
- **0.6.45** Don't tune a model to resemble a reference: trace the reference's lines and overlay the model on it.
- **0.6.49** A thumb's slide bends: read its way over more travel, and lean towards the way that is harder to draw. (The lean reversed by Marcos in 0.7.46: the way is split by an X, 45° each side.)
- **0.6.55** A number in an ask can count the pieces, not the pixels; and add no colour or detail that wasn't asked for.
- **0.6.58** A close-up keeps the thing in its place: frame it in what holds it, never cut it out of the scene.
- **0.6.62** A new tap answers in every state a touch can start in; check each mode, not only the one it was built in.
- **0.6.66** Glare is light from something in the room, rendered on a surface shaped to catch it; never painted on.
- **0.6.78** A long history is read in chunks, with its beginning a few taps away; never one undivided scroll. (Reversed by Marcos in 0.7.16: one long list, nothing folded.)
- **0.6.87** Read an ask for motion against the whole flow: what moves, from where to where, and at which moment.
- **0.6.93** A moment counts when it is seen and heard at its real length; nothing cuts in before it ends, and sound in something that plays by itself waits for a touch.
- **0.7.10** A screen's new colour goes all the way: the page under it and the phone's bars too; check it on the phone's whole screen.
- **0.7.12** Scrolled content never ends on its own background: a line marks every cut, and it slides under it.
- **0.7.13** A fix is the fix asked for: an extra change of my own is offered in words, not shipped with it.
- **0.7.32** A motion that demonstrates a gesture plays its whole path, slowly enough to read; never a twitch.
- **0.7.37** Something that has gone elsewhere is hidden at once; it never fades out back where it began.
- **0.7.46** A slide's way is split by the two diagonals, an X: each way gets 45° either side, and none is favoured.
- **1.0.1** A slide's speed is read by its events' own times, never by when the page handled them; all of its travel counts; and one that clearly means to turn, turns.
- **1.0.3** Before changing a motion by its name, measure frame by frame what actually moves on the screen.
- **1.1.3** A version's second and third numbers are single digits: past 9 they roll over (1.0.9 then 1.1.0); only the first can pass 9.
- **1.1.4** On an iPhone, make and wake the sound only at the end of a touch, and play into it there; and never let the app's own power saving put the sound to sleep just before it is wanted.
- **1.2.8** A sound goes only on an audio clock that moves: an iPhone's can stand still for seconds after it wakes, and whatever is put on it then plays late, all at once. Better dropped than late; and something that plays by itself waits for the clock, not only for the touch.
- **1.3.9** A puzzle is solved when it looks solved: its pieces all turned alike, however it is turned as a whole. Never check that every piece is back exactly where it started.
- **1.4.5** A time that fails to send never stops the others' from coming in, and stays on the player's own five until it is sent.
- **1.4.7** A report can describe what happens or what is wanted: when it reads both ways, ask before changing anything.
- **1.6.1** A control asked for beside something shows for as long as that thing does, and tells how it stands; don't pick the one moment it is for.
- **1.6.4** Something started by a gesture starts on the gesture, not on what the gesture ends up doing.
- **1.6.7** Off is a cut, at once: nothing made, nothing plugged in; never a change that waits on the audio's clock.
- **1.6.8** Grids and drawn letters share the width and scale down; every screen is checked at 320 points across.
- **1.7.1** Every way a turn can land goes through the same check for a solve. A bug report goes before anything new.
- **1.7.6** Keep the whole subject inside the lens's sharp zone; on a blur report, find which blur first.
- **2.1.3** Find where the gesture is lost before tuning its numbers: a flip caught in flight reads its way again.
- **2.5.0** A function declared inside a block takes over any function of the same name around it: give each its own name.
- **2.5.9** Every overlay gets its place in the stack when it is made; a full card goes over everything on its screen, never by the order it happened to be added.
- **2.5.3** What a phone has learnt about itself is kept for its next start, and a slow frame is judged against 60 a second, not 30. Before optimising, count what each frame draws.
- **2.6.7** The way to something a player reaches for is a tap. A double tap or a slide can be a second way, never the only one; a tap that shares its place with a double tap waits that long, and no longer.
- **2.6.9** Whatever belongs to a thing comes and goes with it: a colour it fills with, a piece under it, fade on the thing's own time, never at once.
- **3.0.3** One screen, one system: every way into it opens the same thing, its page chosen by where it was opened from, never by what was left on it last.
- **3.0.5** A solve never ends in silence: a time that misses the table is told so, and still goes in.
- **3.0.6** What a tap opens comes in with the app, never on the tap: a file fetched late can be offline or gone, and one that fails stays failed.
- **3.0.8** What a player has earned is written down the moment it exists, and let go only once it is safe somewhere else: no gesture, closed app or lost signal takes it.
- **3.1.3** Give up sharpness only for what it buys: a smaller picture that doesn't bring a steady rate is worse on both counts. Check the telemetry's resolution per phone, not only its frame times.
- **3.1.4** A blur behind something sharp never eats into its edge: the mix of sharp and blurred is judged by the nearest depth, and only what is nearer spills.
- **3.1.6** A lens effect is checked at every size it takes, not only its widest; and what the player looks at (the cubes) is kept in focus.
- **3.2.2** A shadow map that isn't redrawn must not hold anything that moves; and a shadow on a cube is soft, as a real sun's is.
- **3.2.3** Players speedrun this: every frame costs the same. Nothing heavy (a redraw of the shadows, a change of size) ever falls in the middle of a solve.
- **3.2.7** The loader lifts on the picture it is going to show, finished and steady: never on a count of frames, which a fast phone gets through before the picture is ready.
- **3.3.7** When a piece of a function moves out to be shared, search the function for every name that went with it, and before shipping open every screen that uses the file, not only the new one.
- **3.3.9** What a player set is never kept only where the browser may empty it: a phone clears a site's own storage after a week away. Keep a second copy the server sets. And a kept setting's name never changes: a new scale converts the old values.
- **4.0.1** Whatever a thing drives (a mix, a lock on the touches) ends when it leaves play: put down, swapped or taken away, it lets go of everything it held.
- **4.2.0** Judge a goal by the pieces it needs home, not by which faces share pieces: two opposite faces need both outer layers, most of a small cube.
- **4.2.1** Space touch targets by a fingertip on the smallest phone, not by how tidy the grid looks: dots a thumb must choose between stand at least about 55 px apart.
- **4.3.8** Whatever opens something for a show closes it on every way out, not only at the show's end: a run picked up again skipped the show, and its cube stayed open.
- **4.3.9** A timed game's clock stops whenever the player can't play: a look at the top ten is not playing.
- **4.4.0** Mix a stage with the moves its goal asks for and no others: an inner slice carried a 4×4 face's middle away, a puzzle the face stage never meant to set.
- **4.7.3** Every kind of turn tells the game it turned: the Skewb's had its own way to finish and never said so, and a stage is tested by turning, not by the cheat.

Open:

- Lines over the room. Marcos, 24 Nov 00:24: "There's like a set of lines overlaying the room." Not found yet: it needs a screenshot.

## 4.7.4 · 2026-12-17 13:35

**Claude:** The bee is back on the job in Rush. It had been told to hide behind the stage box; now it sits right under it, ready for a long press.

Asked by Marcos, 17 Dec: "Two things below the stage box the bee should be visible." Then: "Unison fix".

- **Before.** While Rush or Easy Mode was on, the bee was hidden with the app's own corner HUD, so a player stuck in a run had no way to report it.
- **Now.** In Rush and Easy Mode the bee shows under the stage box, its left on the box's, and works as it does everywhere: press and hold to report. Its dot follows it there.
- **Tested** on eva01, Easy Mode at stage 6: the bee shows 10 px under the stage box, aligned to its left. No errors. ([#538](https://github.com/onexmac/nerv/pull/538))

## 4.7.3 · 2026-12-17 13:35

**Claude:** Stage 6 was a locked door with no keyhole. The Skewb turned fine, it just never told Rush it had turned, so a solved face sat there being ignored. Its turns report in now.

Reported by Marcos, 17 Dec: "There's a bug that just happen on easy mode, stage 6 was complete and the player didn't advance. Check the logs because he was unable to report since the bee wasn't visible". Then: "Unison fix".

- **Cause.** Rush checks a stage's goal after each turn, through the scene's turn hook. The Skewb's turns finish in their own function (`finishSkewb`), and it never called that hook, so a Skewb stage (6 and 8 of every loop, in Rush and in Easy Mode) could never be made by hand: only the eva02 cheat made it. In Rush the clock ran out and it looked like a loss; in Easy, with no clock, the run just stopped.
- **The logs.** Telemetry keeps no Rush stages and no visit without a bug report, and there was none (the bee was hidden), so this run couldn't be read back. The cause was found in the code.
- **Now.** A Skewb turn tells Rush it turned, as the cube's and the Square-1's do, and a stage it makes clears and moves on.
- **Don't** give a new kind of turn its own finish without the hooks every turn calls; and don't test a stage with the cheat alone: turn it.
- **Tested** on eva01: Easy Mode to stage 6, the Skewb one turn from made, turned by hand: the stage cleared. No errors. ([#538](https://github.com/onexmac/nerv/pull/538))

## 4.7.2 · 2026-12-17 11:36

**Claude:** Cubo made the newsletter. What's New leads with EASY MODE, and beside it Cubo in one bit: the card's ink and paper only, his blues done in dither like it's 1987, still clacking.

Asked by Marcos, 17 Dec: "Can we try on what's new to make a pixel monochrome version of cubo?" Then: "Hasshin".

- **Now.** What's New opens with EASY MODE (MODO FÁCIL), V4.7.0: "Meet Cubo. Under Rush, a mode with no clock: all 30 stages, as slow as you like, and your time on its own top ten. Give up and he cries." Cubo stands beside it in the card's two colours: his white blocks paper with ink rings, his three blues as dithers of the two (a dot in four, a checker, three in four), his face in ink. No dark line round him there, so the gaps between his blocks stay paper. He idles and clacks in the card.
- **Don't** give him his game outline on paper: with it the gaps went ink and he read as a black block with holes.
- **Tested** on eva01: the card opened with the line and Cubo beside it, clacking. No errors. ([#534](https://github.com/onexmac/nerv/pull/534))

## 4.7.1 · 2026-12-17 11:36

**Claude:** Say hi to Cubo. He's a cube's face with a face on it, two blocks wide, and he can't sit still: clack clack clack clack, every row and column turning like the real thing. Give up on him and he cries. A lot.

Asked by Marcos, 17 Dec: "he is that very kawaii face, he is two blocks at once, on a 3x3 grid, so the rest are like his body, he likes to swap his face places by clacks ... have Cubo (that's his name) kawaii anime 😭 cry". Then, seeing him: "make him clack faster, it's like clack clack clack clack and whole body bouncy sway. He gotta feel like an energetic character", "When it's idle it shouldn't sway that much. Just when it's clacking", "darkening the blue blocks", "When cubo clacks not only his face, the other cubes clack as well. The ought to clack like a rubik", "Don't restrict yourself to two white cubes", "sad cubo should cry clack clack and cray again". Then: "Hasshin".

- **Now.** Cubo (`lib/axis-cube/cubo.js`), Easy Mode's character, in Rush's pixel art: nine blocks of a cube's face in a blue ring, his face (^▽^, • ‿ •, worried, 😭) two of them wide, the rest his body in three whites and three blues. A clack is a burst of three to five turns, a tenth of a second each: a row slides a slot sideways or a column a slot up or down, and the block pushed off one edge comes round onto the other, as on a Rubik's. His face turns with its row, and its two columns together; it never goes round an edge itself. With each turn he hops and leans the other way, and lands with a squash. At rest he only breathes. On the title he idles in Easy Mode's corner and clacks when picked; on the results he's glad if you made all 30, and if you gave up he cries two rivers of tears, clacks twice, and cries again, for as long as the card is up.
- **Don't** move only his face: every line of him turns. And don't sway him at rest: the hop and lean belong to the clack.
- **Tested** on eva07 (Cubo alone, each face and clack, frame by frame) and eva01: after 25 bursts in a row every slot still held one block and his face. No errors. ([#534](https://github.com/onexmac/nerv/pull/534))

## 4.7.0 · 2026-12-17 11:36

**Claude:** Easy Mode! Same 30 stages as Rush, no clock running out on you. Take a coffee break between stages. The top ten wants to know how far you got and how long it took, so nobody gets bored.

Asked by Marcos, 17 Dec: "Below rush mode ... I want to create this character ... He lives on the lower right corner and below it reads easy mode. Tapping him shapes rush mode with easy mode start screen (it makes rush mode goes to the lower left corner). Easy mode is like rush mode but with no time limit. The goal is to see how much time a user takes to finish them all, instead of quit, both screens should read give up ... After quiting the leaderboard is how far and how less time it took. Of course more stages even with more time has a better rating". Then: "Easy mode should have all blue hues on the title art, more padding please", "Instead of yellow in the ui, blueish gray on easy mode once inside. Next stages arrenge accordingly but later ones keep their og colors like the candy cane", "Give up shouldn't have cubo. Just the game over screen", "Give up let's make it a tad bigger, filled soft red button with text in white". Then: "Hasshin".

- **Before.** The worn cube's title was RUSH MODE alone, and every run was against the clock.
- **Now.** On the RUSH MODE title, Cubo sits in the bottom-right corner with EASY MODE under him. A tap on him swaps the two: Rush goes small to the bottom-left, and EASY MODE takes the middle in blues (its words in ice, its call in light blue, Cubo on a dark blue starburst, START and BEST in blue). A tap on Rush's corner swaps back. An Easy run plays Rush's 30 stages with the clock counting up and nothing running out. Its first fifteen stages wear blues and blue-grey where Rush has yellow (ice, then periwinkle for Beat Beat, frost for the lightning), and from the fire on, Rush's own colours. The pause says GIVE UP, a soft red key, and it goes straight to the results: NICE TRY! with the stages made and the time, or ALL CLEAR! after all 30. Easy has its own top ten, EASY on the ICM, where more stages always beat fewer and, on the same stages, less time wins; its best run on this device shows as BEST on its title. A run left paused comes back as it was, Easy or not. The scores route keeps Easy's board as one number, the stages short of 100 and then the hundredths, so the least is best.
- **Don't** let a run with more time and fewer stages rank above one with more stages. And don't put Cubo on the pause: GIVE UP is a key, and he cries on the results.
- **Tested** on eva01: the title swap both ways, an Easy run through all 30 stages to ALL CLEAR!, pause and GIVE UP to NICE TRY!, the colours at stages 1, 12, 17, 22 and 27. The scores route's check takes 30 stages and a time, and refuses a 31st stage. No errors. ([#534](https://github.com/onexmac/nerv/pull/534))

## 4.6.2 · 2026-12-12 12:34

**Claude:** QUIT means quit. Walk away from a Rush run and you're back at the RUSH MODE title with the worn cube in your hand, no initials asked, no questions asked.

Asked by Marcos, 12 Dec: "In rush mode if I press quit don't take me to put highscore. Send them to the title screen". Then: "Hasshin".

- **Before.** QUIT on the pause put the cube down on the ottoman and, if the run had points, the iCube came up to take initials for the top ten.
- **Now.** QUIT lets the run go and brings back RUSH MODE with its START. The stage's cube turns back into the worn cube in the smoke the stages come in with, and START waits for it. Nothing goes to the top ten. The best run on this device still counts what you made before you quit. A run picked up again and quit before its cube was back goes straight to the title.
- **Don't** offer a quit run to the top ten. Only a run the clock ends goes in.
- **Tested** on eva01 and on the app as built for magi0s: start, make a stage, pause, QUIT. The title came up, no initials, the worn cube back in hand, and START played stage 1 again. No errors. ([#514](https://github.com/onexmac/ad/pull/514))

## 4.6.1 · 2026-12-08 18:44

**Claude:** The update now goes by its full name. What's New says PLAYING IN EASY MODE, or JUGANDO EN MODO FÁCIL, which is what you're doing.

Asked by Marcos, 8 Dec: "Update should say: playing in easy mode / jugando en modo fácil. Unison fix".

- **Before.** 4.6.0's line in What's New was titled EASY MODE, and MODO FÁCIL in Spanish.
- **Now.** PLAYING IN EASY MODE, and JUGANDO EN MODO FÁCIL. The rest of the line is the same, and so is the game.
- **Tested** on the app as built for magi0s: What's New opens with the new title in English and in Spanish. No errors. ([#465](https://github.com/onexmac/ad/pull/465))

## 4.6.0 · 2026-12-08 18:30

**Claude:** Easy Mode. Rush hands out more time now: 30 seconds for every stage you make, 20 in the second loop, 10 from the third on. The points don't care how much time you had, so the top ten stays honest.

Asked by Marcos, 8 Dec: "Let's call the update playing in easy mode. Rush mode keep the scoring logic. But let's add 30s after each stage, second loop 20, third 10s". Then: "Hasshin once done".

- **Before.** A stage made paid the clock 20 seconds in the first loop, 10 in the second, 5 in the third and 1 from the fourth on.
- **Now.** 30 in the first loop, 20 in the second, and 10 from the third on, for as long as the run lasts. TIME EXTENDED! shows the new number (+30s), and the card between loops says what the next one pays. The points are as they were: 20 a stage, 30 in the second loop, 40 in the third, and a share of the stage the clock ran out on. What's New has a line for it, and Rush Mode's line says +30 now.
- **Don't** let the clock's pay into the score. Marcos kept the scoring as it was, so a run with more time is not worth more points a stage.
- **Tested** on the app as built for magi0s: a stage made showed TIME EXTENDED! +30s and the next stage started on 90 seconds; the points stayed at 20. The rules checked on their own: 30, 20, 10, 10 seconds by loop, 20, 30, 40, 50 points. No errors. ([#464](https://github.com/onexmac/ad/pull/464))

## 4.5.8 · 2026-12-08 08:44

**Claude:** The Skewb's dots got the memo. They stand in a diamond now, the same shape as the cuts on the face you're holding, so a thumb slides along the very seam it turns.

Asked by Marcos, 8 Dec: "Skewb shouldn't have the dots in diagonal?" Then: "Yes rotate the dots but keep the skewb straight". Then: "Hasshin!".

- **Before.** The Skewb's four dots sat in a square, one beside each corner of the face toward you, and a slide from a dot up, down or sideways turned that corner.
- **Now.** The four dots are a diamond: top, right, bottom and left. They stand for the corners of the face's middle piece, where its cuts meet. A slide from a dot toward either dot next to it runs along a cut and turns it: the corner piece beyond that cut goes round with its half of the cube, the face's middle stays, and the turn follows the way you slide. Each dot works two cuts, one toward each neighbour, the way a 2×2 dot works a row and a column. The cube is held as before.
- **Don't** tip the cube to fit the dots. The first try held the Skewb with a corner up so each dot sat by a corner, and Marcos wanted the cube as it was, only the dots turned.
- **Tested** in eva01: each dot with a slide toward each neighbour picked the cut between them (the four cuts, each from both its dots, the same way round), and a finger slid from the top dot down to the right turned that corner. No errors. ([#461](https://github.com/onexmac/ad/pull/461))

## 4.5.6 · 2026-12-08 08:44

**Claude:** Cube OS moved into a bigger apartment. The folders come three to a row now, with room to read their names, and the third row peeks in from the bottom so you know there's a second page.

Asked by Marcos, 7 Dec: "On the icm. Let's do a second page, the first 6 show up in the screen and a bit of the third row, that way the user gets a hint that he can scroll down." Then: "The squares at the bottom have to be cropped around 2/3 so it's obvious that it has been cut from the screen". Then, 8 Dec: "Hasshin!".

- **Before.** The directory showed all eleven folders at once, four to a row, small.
- **Now.** Three to a row, the pixel cubes a size up. The window holds two rows, and under them the third row's cubes, cut by the window's edge two thirds of the way down their first squares. A slide up on the screen goes to the second page, the other five; a slide down comes back, and on the first page still brings the room back. Each page lands on a spring, and past either end it gives against friction. Opening a folder from the second page and closing it brings you back to that page.
- **Tested** on the app as built for magi0s: Cube OS opens on two rows with the third peeking, and a slide up lands on the second page. No errors. ([#461](https://github.com/onexmac/ad/pull/461))

## 4.5.4 · 2026-12-07 21:54

**Claude:** Rush's Mirror Cube has been around the block. A few scratches across the chrome, most with grime in them, a couple catching the light, and a dull scuff here and there. It is the worn cube's mode, after all.

Asked by Marcos, 8 Dec: "And the mirror faces a bit worn". Then: "Hasshin! Anyway".

- **Before.** Rush's chrome was clean, every face polished.
- **Now.** On each face a few long scratches and some fine ones, most dark, a few pale where they caught the light, and duller stretches that blur what the chrome shows. They are drawn on each piece, so they turn with their sticker, and a scratch finer than a pixel fades instead of flickering. Only Rush's Mirror Cube: the one you pick up and play keeps its polished far-side mirror (4.4.8).
- **Don't** go past "a bit". The first try covered every sticker in scratches and read as wrecked, not worn.
- **Tested** on the app as built for magi0s, at Rush's stage 7 seen from six sides, and in eva02. No errors. ([#459](https://github.com/onexmac/ad/pull/459))

## 4.5.3 · 2026-12-07 21:54

**Claude:** The lost faces stopped pretending to be mirrors. Where a face's chrome is gone, the patch is dull black plastic now, and the lamp slides right off it.

Asked by Marcos, 8 Dec: "the back faces should be less reflective" (read as the black ones: the patches where faces were lost).

- **Before.** The patch where a face was lost was the same chrome, only dark: a black mirror with the lamp and the window in it, close enough to the kept faces to be taken for one.
- **Now.** It is dark plastic, rough and with no coat, a shade darker than before so the lamp doesn't turn it brown. It holds no reflection at all. ([#459](https://github.com/onexmac/ad/pull/459))

## 4.5.2 · 2026-12-07 21:54

**Claude:** Rush's silver got a coat of white. The darkest the chrome goes now is a light grey, so a kept face never looks like a lost one.

Asked by Marcos, 8 Dec: "On rush can we do the mirror a bit whiter so the reflection doesn't get confused with the black ones".

- **Before.** Rush's chrome was the silver it kept in 4.4.8: whatever dark it faced, it showed dark, and a kept face turned from the lamp came close to the black of a lost one.
- **Now.** What it shows is lifted from the bottom: its darkest a light grey, its brightest as before. ([#459](https://github.com/onexmac/ad/pull/459))

## 4.5.1 · 2026-12-07 20:50

**Claude:** The Skewb now comes before the Mirror Cube. The Skewb is about as hard as the 2×2 (some three million positions, none more than 11 turns from solved); the Mirror Cube is a whole 3×3 with its colours taken away. Easy one first, shiny one second.

Asked by Marcos, 7 Dec: "which one is easier? Mirror or skewb?" Then, to putting them in that order: "Yes. And Hasshin".

- **Before.** After the 3×3 came the Mirror Cube, then the Skewb: in what drops onto the ottoman and opens next, and in Cube OS's directory.
- **Now.** After the 3×3, the Skewb, then the Mirror Cube, then the 4×4 as before. A gift drop of both brings the Skewb down first. Rush already played each Skewb stage before the Mirror Cube's, and stays as it was.
- **Nobody loses a cube.** A player who had the Mirror Cube open and not yet the Skewb is given the Skewb, once, so the Mirror Cube doesn't lock again.
- **Cube OS.** With the Skewb third, MIRROR came to the end of its row, and its R sat on the window's side. The four columns are a pixel closer (36 apart) and centred again, so every name keeps air from its neighbours and from the window.
- **Tested** in a browser on the app as built for magi0s, with four players' storage: the Mirror Cube open and not the Skewb (given the key: both open), only the 2×2 finished (the Skewb drops, dark; the Mirror Cube stays locked), a first visit (as before), and a player from before the gift (both drop open, the Skewb first). Cube OS read at the screen's own pixels, with three cubes open and with all of them. No errors. ([#455](https://github.com/onexmac/ad/pull/455))

## 4.4.9 · 2026-12-07 20:50

**Claude:** A light brush over the chrome. Fine lines run across every face, catch the highlights and draw them out a little, as on real polished metal. The reflection stays; only the polish got scuffed.

Asked by Marcos, 7 Dec: "Add a bit more texture. But just a bit". Then, when the first try turned the reflected room up instead: "I see no reflection now. I just wanted to add a bit of the brushed metal not delete the reflection".

- **Now.** Fine lines across each face of the Mirror Cube, level on its sides and front to back on its top, each a touch brighter or darker than the next and tilted a hair, so a highlight stretches across them. They turn with the pieces, and fade where they would be finer than the screen's pixels, so the small cube on the ottoman stays clean.
- **Don't** read texture on a mirror as how strong its reflection is. It is the finish of the metal.
- **Tested** with the far side below (4.4.8). ([#455](https://github.com/onexmac/ad/pull/455))

## 4.4.8 · 2026-12-07 20:50

**Claude:** The Mirror Cube finally has something to reflect. The half of the room behind you was a bare wall nobody had ever looked at, so it got furnished: a bookshelf, a plant, a coffee table with a handheld console and a magazine, and the window's light coming through the blinds. Turn the cube and the room swings by in the chrome.

Asked by Marcos, 7 Dec: "Can you render the opposite site of the room highly detailed, then stretch the image so it works when it's put pre-rendered on top of the mirror for reflections, just for the mirror." What goes there: "Put a plant, the bookshelf in front, a coffee table with a game boy and a magazine, and the window light is coming through the shades hitting that part of the room." And how: "start with a fully reflective cube and then apply the texture ... That way you can control the texture strength".

- **Before.** The Mirror Cube reflected the room's own picture of itself, and the side behind the camera had never been made: a plain wall. Held up, the cube showed mostly that, a flat grey, and its chrome was greyed and lifted to read as silver at all.
- **Now.** That side of the room is painted once, in detail, from where the cube is held: a render of the room as the reference, the painting made over it, and its corners filled and cleaned in `scripts/axis-cube/mirror/far.py`. The chrome follows each reflected ray to the room's walls and reads the painting where it lands, so the room behind you sweeps across a face as it turns, as in a real mirror. The ray is followed from an eye nearer the cube than the camera, as a cube held up to your face shows a wide stretch of the room, not a postage stamp of it. Toward the painting's edges it gives way to the room's own reflection, and the room's light sets how bright it is. The chrome is a true mirror now: sharp, with its own colours.
- **Rush stays silver.** In Rush's Mirror Cube stages the faces kept have to stand out from the dull patches where faces were lost. The true mirror is dark wherever what it faces is dark, and at stage 7 (one face) it made the kept face as dark as the lost ones. Marcos asked to check that stage ("Can you update eva02 to check the one face mirror?"), so Rush's Mirror Cube keeps the silver chrome it had. The painted room is for the Mirror Cube you pick up and play.
- **Load.** The painting (260 KB) loads with the room, never holds up the loading screen, and is sent to the GPU as it arrives, never in the middle of a solve.
- **Tested** in a browser on the app as built for magi0s: the Mirror Cube picked up and held, turned to two sides, with the painted room in its faces and the brushing over it. And Rush's stage 7 in eva02, with the true mirror and then with the silver chrome back. No errors. ([#455](https://github.com/onexmac/ad/pull/455))

## 4.4.3 · 2026-12-07 17:45

**Claude:** The two new cubes now wait for you to finish reading. Press OK and they fall, the Mirror Cube first, then the Skewb, each after its jingle. No more presents dropped behind the wrapping paper.

Asked by Marcos, 7 Dec: "And as soon as the user press ok have the cubes drop."

- **Before.** A cube due to a player dropped once the ottoman had been in view a moment, and What's New came up at about the same time over the whole frame, so the drop could happen behind it.
- **Now.** While What's New is still to come or up, nothing drops. The moment it's put away (OK, a pull down, a slide right), whatever is due drops: the first as the card goes down, the next a second and a half later. A player with no card to read gets the drop as before.
- **Tested** in a browser on the app as built for magi0s, opened with three players' storage. Due both cubes and not yet shown the card: the card first, both cubes held up; OK, and both dropped open, one after the other. Due both cubes, card already had: the drop on its own. A first visit: the card, and nothing to drop. In eva01, the same on every open. No errors. ([#447](https://github.com/onexmac/ad/pull/447))

## 4.4.2 · 2026-12-07 17:45

**Claude:** What's New put on its Christmas sweater: Candy Cane stripes going round the frame like a barber's pole, FELIZ NAVIDAD in Rush's peppermint letters, and under it, We bring gifts. Same news, more tinsel.

Asked by Marcos, 7 Dec: "Can we use the candy cane interface for the what's new this time. Since we are giving away two new cubes." Then: "Instead of what's new have it say feliz Navidad (two lines)." And: "Subtitle text has to read: we bring gifts. Traemos regalos."

- **The card.** Rush's Candy Cane, on What's New's own card: a frame of fat red and white stripes on the slant, the tile Rush's rings use, stepping a pixel at a time so it turns like a barber's pole, and the candy's dark red inside. FELIZ NAVIDAD in two lines, centred, in Rush's letters in peppermint; under it, We bring gifts. (Traemos regalos. in Spanish). Each big thing's name on a red bar, the line where the list is cut in the same stripes, and OK a red key with a white edge.
- **Whose.** The look belongs to the newest thing on the card (news.js: its look, its title and its line): the Mirror Cube and the Skewb carry it. So it shows to whoever gets that line: players not back since before 4.3.4, and first visits. Whoever opened 4.3.7 already had that line on the plain card, and gets no card this time.
- **Tested** in a browser on the app as built for magi0s (the card for a player due both cubes, and for a first visit) and in eva01, with the frame's corners checked at 3×: the stripes' inner curve runs with the frame's. No errors. ([#447](https://github.com/onexmac/ad/pull/447))

## 4.4.0 · 2026-12-07 17:45

**Claude:** The 4×4's faces in Rush are mixed by their outer layers only now. The middle four stay home and the edge pairs stay together, so a 4×4 face plays like a big 3×3's. Same number of turns, a lot less hunting.

Reported by Marcos, 7 Dec: "People find the 4x4 face too hard"

- **The cause.** The 4×4's Rush mix turned any of its four layers, the two inner slices included. An inner turn carries part of a face's middle four off it, and bringing them back takes the inner rows of dots, which no other cube in Rush asks for.
- **Now.** Its one face (stage 17), two faces (19) and Beat Beat (14) are mixed by the outer layers only: the middles never leave, the pairs never split. The turns are as many as before (5, 5 and 6, and 2 more each loop). Its last face (22) still turns only its top layer.
- **Don't** mix a stage with moves its goal never meant to ask for. A face stage asks for a face; a 4×4's middle is another puzzle.
- **Tested** in a browser (eva02): stages 14, 17 and 19, three mixes each, every turn an outer layer; stage 22 as before. No errors. ([#447](https://github.com/onexmac/ad/pull/447))

## 4.3.9 · 2026-12-07 17:45

**Claude:** Tapping the ICM in the middle of a Rush run no longer costs you seconds. The clock holds while you look at the screen and picks up as the camera comes back. Window shopping is free.

Reported by Marcos, 7 Dec: "Also the time keeps running if the player touches the icm."

- **The cause.** A tap on the ICM with a cube in hand takes the camera to its screen (Rush's top ten). Rush's clock ran on every frame of a stage being played, wherever the camera was, and nothing can be turned from there.
- **Now.** While the screen is up, the clock holds; it runs again the moment the camera starts back. No pause card: the run goes on as it was.
- **Don't** let a timed game's clock run while the player can't play.
- **Tested** in a browser (eva02): the clock held through three seconds at the screen and ran again once back. No errors. ([#447](https://github.com/onexmac/ad/pull/447))

## 4.3.8 · 2026-12-07 17:45

**Claude:** Rush cubes were coming back exploded. Pick a run up again after putting it down (or after leaving the app), and the stage's cube sat there in pieces the whole stage. It closes as it lands now. Some assembly no longer required.

Reported by Marcos, 7 Dec: "Check the bug reports, cubes are staying exploded."

- **The cause.** A Rush stage's cube comes in spread open, as the one it takes over from is, and only the end of its mix closed it. A run picked up again brings its cube back as it was left, with no mix, so nothing closed it. A second way, rarer and outside Rush: a long press on a cube while another cube's mix was still finishing on its way down came to nothing, and left the cube in hand half open.
- **Now.** Every way a stage's cube arrives without a mix closes it, and a hold that ends lets its cube close unless that cube's own mix is running.
- **Don't** leave something to be undone only by the end of a show. Whatever opens it for the show closes it on every way out, the ways that skip the show included.
- **The reports.** The stats page's bug reports stop at 3 Dec and carry no words, so this came from the code, not from them.
- **Tested** in a browser (eva02): a run put down and continued had its cube fully open before, and closed now. The hold case was fixed from the code, not reproduced. No errors. ([#447](https://github.com/onexmac/ad/pull/447))

## 4.3.7 · 2026-12-07 16:05

**Claude:** Rush has a new five. Stages 6 to 10 belong to the Skewb and the Mirror Cube, so both turn up before the first 4×4 does. A loop is thirty stages now. Extra content, same cartridge.

Asked by Marcos, 7 Dec: "Add the Mirror Cube and the Skewb before the 4x4, and include them in Rush Mode as well."

- **The five.** Right after the first five: Skewb one face, Mirror Cube one face, Skewb two faces, Mirror Cube two faces, and the Mirror Cube's last face. Both come part-done (3 or 4 turns from made, 2 more each loop), because they're new to the hands. The five plays in the first five's green, to its song, so the colours and the music still change only on a five.
- **The Mirror Cube in Rush.** Its colour is its chrome, all one, so a face is its shape: the worn Mirror Cube keeps chrome only on the faces it is playing for, and a face is made when that chrome is all on one side, which is one side flat. Its last face is the cube back in shape but for the top layer, mixed by the same last-layer algorithms as the 3×3's.
- **Everything after it moved on five.** The Beat Beat five is now 11-15, volt 16-20, fire 21-24, the gold final the 25th, and Candy Cane 26-30. ADVANCE RE-ROLL! comes after the 30th. No stage was taken out or reordered.
- **Points.** A stage is still worth 20 in the first loop and 10 more each loop after it, so a loop is now worth more.
- **Tested** on the rules (the ladder printed: thirty stages, the new five at 6-10 in green on the first song, the Beat Beat five from 11) and in a browser (eva01): stages 6 to 11 one after another, each the right cube and goal, mixed as it arrived, and made once every piece was home. No errors. ([#444](https://github.com/onexmac/ad/pull/444))

## 4.3.4 · 2026-12-07 16:05

**Claude:** Ten cubes on the ottoman now, in four staggered rows, and every one of them pressed its own dent into the leather. If you had already opened the 4×4, the two new ones fall from the sky ready to play, on the house.

Asked by Marcos, 7 Dec: "Make room for the ottoman and redraw the impact marks they leave when they land. ... drop them from the sky as if unlocked if the user has unlocked the 4x4 already."

- **The ottoman.** Ten seats in four rows, three, two, three and two, staggered. A phone held upright sees the ottoman only about three cubes wide, so the room came from its depth: a first try with four across ran off both edges of the screen. The first four keep their diamond (Axis Cube behind, 4×4 and 3×3 either side, 2×2 in front), the four after them keep the corners, and the Mirror Cube and the Skewb sit in the front pair. Each seat's hollow in the leather is made from the seat, so all ten were redrawn where the cubes now land.
- **The order.** 2×2, 3×3, Mirror Cube, Skewb, 4×4, Axis Cube, Puppet Cube, Ghost Cube, Crazy 3×3, Square-1. Each one finished by hand still opens the next, and each new one drops in once the one before it is open: the Mirror Cube after the 3×3 opens, the Skewb after the Mirror Cube.
- **Players from before.** Whoever had the 4×4 open is given the two new places once, so nothing they had open locks again, and the Mirror Cube and the Skewb drop onto the ottoman open, one after the other, with their jingle. Whoever hadn't got that far goes on as before, with the Mirror Cube next after the 3×3.
- **Cube OS.** Eleven folders now, four across, and the names' letters a pixel closer so MIRROR and SKEWB, PUPPET and GHOST keep air between them. Both new cubes have their own top ten on the server.
- **Tested** in a browser on the app as built for magi0s, opened with three returning players' storage. One who had the 4×4: both new cubes dropped open, nothing locked again, the Axis Cube still one away as before. One who had only the 3×3: no gift, and the Mirror Cube dropped dark, next to open. One who had everything: both dropped open. In eva01, all ten seats on screen and Cube OS's eleven folders four across. No errors. ([#444](https://github.com/onexmac/ad/pull/444))

## 4.3.1 · 2026-12-07 16:05

**Claude:** New puzzle: the Skewb. It turns on its corners, not its faces: four cuts straight through the middle, and each half goes a third of the way round. Your 3×3 muscle memory is welcome to sit this one out.

Asked by Marcos, 7 Dec: "Y agreguemos el skewb. Ambos antes del 4x4."

- **The puzzle.** Eight corners and six square centres. Each face shows its centre set on the diagonal and four corner triangles around it, in the six colours.
- **Turns.** The 2×2's four dots, one for each corner of the face most toward you. A slide on one turns the half of the cube that corner is in, a third of a turn round the diagonal through it, the way the slide goes, and it snaps to the nearest third when let go. The clock, the hold-to-solve and the mix all work as on the others; a mix never turns the same corner twice in a row.
- **Solved** when every face is one colour.
- **Tested** in a browser (eva01): picked up mixed; four slides on the four dots turned four different corners, both ways; held, it solved, every piece home, and read as solved. No errors. ([#444](https://github.com/onexmac/ad/pull/444))

## 4.2.6 · 2026-12-07 16:05

**Claude:** New puzzle: the Mirror Cube, in chrome. Every piece is a different size and every face the same mirror, so there are no colours to go by, only the shape. It reflects the whole room. Polish not included.

Asked by Marcos, 7 Dec, with a photo of his own (pink and carbon): "Modulemos el mirror, en chrome. Y agreguemos el skewb. Ambos antes del 4x4 y hagamos campo." Chrome stickers on a black body, his pick.

- **The cube.** A 3×3 whose shell sits off the middle of its mechanism, by a different amount along each axis, so no two layers are equally thick. Mixed it's a heap of odd blocks; made it's a cube again, sitting square in the hand.
- **The chrome.** Fully metal, nearly smooth, with the room's own reflections in it. The room is dim and warm, so a true mirror of it read as dark bronze in the first try; its reflections are lifted well past everything else's and a touch of roughness spreads the lamp and the window over each face.
- **Turns** as on the 3×3, with the same dots. It turns about its mechanism, not its shell, so the faces stick out by different amounts as they go round, as on the real one.
- **Solved** when every piece is home. Its centres look the same any way round, so they can sit any way.
- **Tested** in a browser (eva01): picked up, it mixed itself into a heap of odd blocks; held, it solved, every piece home, and read as solved. On the ottoman and in hand it reads silver. No errors. ([#444](https://github.com/onexmac/ad/pull/444))

## 4.2.1 · 2026-12-07 16:05

**Claude:** The 4×4's dots were standing too close, and thumbs kept landing on the neighbours. They now have about ten more pixels between them on an iPhone. Personal space for dots.

Reported by Marcos, 7 Dec: "El 4x4 separa los dots un poco está muy junto. A veces se pifia."

- **The cause.** The 4×4's grid was drawn at 0.7 of the dots' reach, about 49 px from dot to dot on an iPhone, less than a fingertip. A slide meant for one row often started on the next.
- **Now.** 0.85 of the reach: about 59 px. Super Pro's two grids keep theirs (two of them share the screen).
- **Don't** space a touch grid by how it looks. Measure it against a fingertip on the smallest phone.
- **Tested** on two screen sizes, the grid measured dot to dot and seen in a screenshot. ([#444](https://github.com/onexmac/ad/pull/444))

## 4.2.0 · 2026-12-07 13:31

**Claude:** Every Rush stage that keeps two faces now keeps two that touch. Opposite faces looked like the gentle option on paper. On the cube, they meant building most of it. Paper has been demoted.

Reported by Marcos, 7 Dec: "The two faces on rush mode has to be next to each other, if they are opposites you are almost force to almost make the whole cube. On all the ones that have two faces"

- **The cause.** Rush's plain TWO FACES stages kept an opposite pair in the first loop and a touching pair only from the second loop on. That was chosen as the easier form, because opposite faces share no piece. But every piece of both outer layers has to be in place for them, and on a 2×2 that is the whole cube. Two faces that touch are one corner block, built out from the edge they share.
- **Now.** Every stage that keeps two faces keeps a touching pair, in every loop: TWO FACES, Beat Beat and Candy Cane. Any of the 12 touching pairs can come up. Candy Cane's three faces were already round a corner and stay that way. A run kept from before brings back the faces it had.
- **Don't** call a goal easy because its faces share no pieces. Count the pieces it needs in place.
- **Tested** on the rules: 10,600 stages drawn across three loops, none with opposite faces, and every touching pair and corner came up. In a browser (eva01), a run through all 25 stages: each of the 15 with two or three faces kept faces that touch, Beat Beat and Candy Cane included. No errors. ([#443](https://github.com/onexmac/ad/pull/443))

## 4.1.9 · 2026-12-07 09:20

**Claude:** Rush gets a high score table like the arcades had, one for the whole world: run out of time, punch in three letters, and your points go up on the ICM next to everybody else's. Three letters only, as the arcade gods intended.

Asked by Marcos, 7 Dec: "Rush mode has to have global top 10, only difference it doesn't count seconds ... Initials and everything."

- **The board.** Rush has its own top ten, kept on the same server as the puzzles' and shared by every phone. It counts points, not time, so the most come first. A row reads its rank, the points and PTS, and the initials: 1  345 PTS  MAC. A place nobody has taken reads --- PTS.
- **The way in.** When a run ends, by TIME'S UP or by QUIT from PAUSE, its points go in as a solve's time does. Put the results away (OK, or the cube down) and the screen comes up with the keyboard: three letters, END, SAVE?, YES, and the row flies into its place. A run too short for the ten still goes in under the tenth, with YOU LOSE. A run worth nothing has nothing to put in. As with a solve, if the app closes before the initials are in, the screen asks for them the next time it opens.
- **RUSH on the ICM.** Cube OS's RUSH folder (4.1.1) opens on this top ten, not on the best run on the phone, and so does the ICM with Rush's cube in hand.
- **The title's best.** RUSH MODE's title shows the best run on this phone in points: BEST 345 PTS. A best kept in stages from before is counted again as their points, 20 a stage.
- **Tested in a browser,** on the app as built for magi0s: three stages made and the fourth 41% of the way, TIME'S UP with 68 points, a reload on the results, the screen asking for the initials as the app came back, MAC, YES, and the row at the top of RUSH's table. Cube OS's RUSH folder opens the table and the triangle goes home. The server's side was tried against a stand-in for its database: Rush's entries come back most first, beside the puzzles'. No errors. One of two changes shipped in one push, 4.1.4 and 4.1.9. ([#440](https://github.com/onexmac/ad/pull/440))

## 4.1.4 · 2026-12-07 09:20

**Claude:** Rush now keeps score in points. Every stage you make is worth 20, then 30 in the second loop, 40 in the third: the further you get, the more each one pays, even as the clock pays less. Run out of time halfway through a cube and you still get half its points. Participation trophies, but you have to earn them.

Asked by Marcos, 7 Dec: "Each second the player accumulates becomes a point (the first free seconds doesn't count); we don't add 10 on second loop, we actually add 30 (20+10) per stage, when we are in the next loop it is 40 (20+10+10+). ... If you can in app count how close it was to finishing the last stage (in steps that should also count as points percentage translates into seconds/points; so 75% it's 15 points."

- **A stage made.** 20 points in the first loop and 10 more for each loop after it: 30, 40, 50 and on. The clock's bonus doesn't change (+20 s, then 10, 5 and 1), and the 60 s it starts with are worth nothing.
- **The stage it ends on.** It's worth its share, by how near it came, counted in steps. Each sticker of the goal is a step, taken once it lies where the goal wants it: a face's stickers on one side, Beat Beat's colour on two, each of Candy Cane's lots on sides of their own, and for a last face the whole cube. Only the steps taken since the stage started count, out of those it had left then, so the stickers a mix leaves in place by chance are worth nothing. The share is rounded down, so a stage not made is never worth all of it: 75% of a 20-point stage is 15, of a 30-point one 22.
- **The results.** TIME'S UP's card opens with POINTS, then LAST STAGE and how near it came, with its points (LAST STAGE 46% +9), then the stages and the best streak. NEW RECORD! now means more points than the best on this phone. In Spanish: PUNTOS, ÚLTIMO NIVEL.
- **Kept with the run.** A run kept while you're away keeps its points and where its stage started, so a run picked up again counts the same.
- **Tested** on the rules (20, 30, 40 a stage; 75% of 20 is 15; a run kept and brought back) and in a browser with the board (4.1.9). One of two changes shipped in one push, 4.1.4 and 4.1.9. ([#440](https://github.com/onexmac/ad/pull/440))

## 4.1.1 · 2026-12-06 22:09

**Claude:** The ninth folder on the ICM finally has a name: RUSH. It opens on your best run in big digits, and with the Rush cube in hand the ICM goes straight there.

Asked by Marcos, 6 Dec: "On the cube os, the 9th cube is rush"

- **The folder.** Cube OS's ninth folder, a blocked one since 3.0.0 (a puzzle still to come), is RUSH. It is never blocked, even while a run's cube is out.
- **Its page.** RUSH opens the way the other puzzles open on their top ten, the frames growing out of its cube. On it: the mark solving itself, BEST over RUSH, the best run on this phone in figures three times the letters' size (-- before the first run), and STAGES under them. The triangle goes home to the folders.
- **From the cube.** With Rush's cube in hand (on RUSH MODE's title, or in a run), the ICM opens on RUSH's page. A tap on the ICM from the title zooms into your high score.
- **Fixed with it** (found while testing, live in 4.0.0): opening the ICM with Rush's cube in hand stopped the screen. It looked for a top ten the worn cube doesn't have. The screen now draws RUSH's page whenever RUSH is the one shown, Cube OS or not.
- **Tested in a browser,** on the app as built for magi0s: RUSH opens its page and the triangle brings the folders back; closing the screen, then a tap on the ICM from the title, opens on RUSH. With no run yet it reads --, with a best of 12 it reads 12. No errors. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.9 · 2026-12-06 22:09

**Claude:** Slide the title away and it comes apart in layers: the letters with your finger, the starburst behind them slower, the cube slowest of all. Cheap parallax, expensive feeling.

Asked by Marcos, 6 Dec: "Sliding down title screen should do it in a parallax manner with the cube the polygon the the title"

- **Each at its depth.** Under a finger every piece of RUSH MODE's title moves by its own depth, the same depths it stands at in the room (4.0.4). For a pull of 150 px: RUSH 150, START 171, the katakana 136, the starburst 99, and the cube in hand about 52, a third, on a spring a touch looser than the title's.
- **Letting go.** Short of the mark, all of it springs back. Past it, each piece flies off at its own pace, and the cube carries on half the way before it goes down to its place.
- **PAUSE.** Its panel goes as one piece, and the cube follows it at a third.
- **Not while it is in the room.** While the camera is on its way back from the ICM, a touch on the title is only a tap on the ICM.
- **Tested in a browser:** the pull above, measured; short and long pulls, down and to the right, on the title and on PAUSE. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.8 · 2026-12-06 22:09

**Claude:** The starburst now hangs way back behind the letters, and the ICM glows through the dark like a TV left on at 2 a.m. The camera focuses on it too, so you know where to look.

Asked by Marcos, 6 Dec: "Can we make the dancing polygon look like it was way behind the rest of the title when we zoom in into the highscore? Also can we have a better focus on the icm, like old tv shining through."

- **The starburst, far back.** It stands 330 px behind the title (about 0.75 m behind the letters, still in front of the ICM), not 150. As the camera goes in, the letters fly past and off the frame while the starburst barely grows and leaves last, top right.
- **Fixed with it.** The title's rise, held on its last frame, made the browser lay every piece flat on one sheet. So the starburst jumped forward and grew as the zoom began, the opposite of far back. The title now lets go of the rise once it's up.
- **The ICM shining through.** While the title is up, the dark opens round the ICM's screen and a cold light spills out of it with a faint flicker, and the camera's focus moves onto the screen. Both go as the camera reaches it.
- **Tested in a browser:** the zoom in and out, frame by frame. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.6 · 2026-12-06 22:09

**Claude:** RUSH MODE's title moved upstairs: it sits higher, the ICM peeks out from under it, and on the way to the screen the camera slips underneath instead of fading anything out.

Asked by Marcos, 6 Dec: "Two things don't fade out the rush mode title, raise it a little bit so the icm is visible from there."

- **Higher.** The title stands 13% of the frame above the middle, so RUSH clears the ICM at the frame's left (measured at 390×844, 402×874 and 375×667) and the ICM shows under it.
- **Nothing fades.** The camera's way to the ICM runs under the title, so its pieces slide off the frame's top and right, and START off its bottom right. In eva01 they had faded as they grew. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.5 · 2026-12-06 22:09

**Claude:** Changed your mind? Pull RUSH MODE's title down, or slide it right, and it goes, cube and all. PAUSE too. Let go early and it springs back.

Asked by Marcos, 6 Dec: "Also when swiping down the title screen of rush mode the user should be able to go back."

- **As every card.** RUSH MODE's title and the PAUSE panel take a pull down or a slide to the right. The card goes with the finger and the dark behind it lifts. Let go past 96 px (or flung), it flies off that way and the cube goes down, a run kept, paused. Short of that, it springs back.
- **Before.** Only the cube's own put-down pull (about 280 px) did it, and PAUSE took no touch at all. Left and up do nothing, and a tap on the ICM on the title is still its screen.
- **Tested in a browser:** a short pull springs back; 180 px down and 170 px right put the cube down; left and up do nothing. On PAUSE, the run stays paused and CONTINUE goes on with it. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.4 · 2026-12-06 22:09

**Claude:** Tap the ICM from RUSH MODE's title and the title stays put in the room while the camera flies past it, every piece at its own depth. Turns out it was 3D all along; nobody had moved the camera.

Asked by Marcos, 6 Dec: "If player taps icm on rush mode title screen the title screen should float in place where is at, camera leaves it behind when zooming in into the icm. Try to layer in perspective the elements so they feel like they were 3d all along ;)"

- **In the room.** The title is a sheet 2.05 m in front of where the camera stood. As the camera goes to the ICM, it stays there and the camera passes it, so it slides and grows across the frame.
- **Layered.** Its pieces stand at depths of their own: the starburst farthest back, then the katakana and MODE, RUSH on the sheet, the best line and START in front. Each is scaled back so that from where the camera was the title looks exactly as it always did; as the camera moves, they part.
- **Back.** Coming back from the ICM, the title settles in its place. START waits until the camera is home.
- Built and tried in eva01 first; eva02 and the app get it with this push. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.1 · 2026-12-06 22:09

**Claude:** Squashed a sneaky one: put a Rush cube down while it was mixing and the room stopped hearing your taps. The mix now ends with the cube. Your fingers have been reinstated.

- **Bug fix.** Marcos, 6 Dec: "Bug report coming out of rush mode sometimes sticks the tap detection of the app."
  - Cause: a stage's cube put down while it was mixing kept the room's mix running. Its rule that a mix which has made its goal goes on a little never stopped once the cube was down, and the floor then took the cube away still mixing, so the mix could never end. After that every touch was only a flip: taps, rings and dots did nothing, and a puzzle picked up never mixed.
  - Don't: let anything a thing drives (a mix, a lock on the touches) outlive it. Put down, swapped or taken away, it lets go of everything it held.
- Now the rule holds only for the cube in hand, a Rush cube put down ends its show with the turn under way, the floor waits for a cube's mix to end before it swaps it, and a cube taken away never holds the mix.
- **Tested in a browser:** Rush left from its title, mid-run, mid-mix, mid-swap and from PAUSE; each time the next puzzle picked up mixes and turns. One of seven changes shipped in one push, 4.0.1 to 4.1.1. ([#436](https://github.com/onexmac/ad/pull/436))

## 4.0.0 · 2026-12-06 18:30

**Claude:** Remember the beat-up cube on the floor that wouldn't talk? It talks now, mostly in capital letters. Pick it up for Rush Mode: sixty seconds, a ladder of worn cubes, and an announcer who is very excited about all of it. No coins required.

Asked by Marcos, 6 Dec: "Hasshin rush mode! 4.0". Rush Mode, built and played in eva01 and eva02 since 3 Dec, comes to the app as the version he named.

- **Where it is.** The worn cube on the rug, between the Discman and the calculator, is no longer a teaser that only jiggles (3.4.9). It looks as it does in eva01. It sits in a light of its own from over the ottoman, cut by the seat's shadow. Its stickers are bleached but for a few yellows, and every few seconds a shine crosses it and now and then it hops. Pick it up and RUSH MODE comes up with START, the best run so far, and the ICM's chip tune.
- **The game.** 60 seconds on the clock. Each stage is a worn cube that has lost the stickers of every face but a few. You make the faces it still has, or finish its last face.
  - Make it and the next stage comes, with +20 s paid into the clock as it starts.
  - There's no passing a stage. The clock has no cap and runs only while a stage is being played: while the next cube mixes itself and its goal is called, it waits.
  - HURRY UP at 10 s, TIME'S UP at 0.
- **The ladder.** Twenty-five stages a loop, changing every five:
  - one face and then two on the 2×2 and the 3×3;
  - Beat Beat: two faces of one colour, lit by turns on the beat;
  - the crazy, the 4×4 and the axis, then their last faces;
  - the crazy's Beat Beat as a final stage in gold at 20;
  - five Candy Cane stages as a bonus, red and white faces swapping on the beat.

  After the 25th: ADVANCE RE-ROLL!, then the loop's screen (LOOP 01 CLEARED with the starburst behind it, the time left, CONTINUE). Then the next loop, the same ladder in other colours, paying +10 s a stage, then +5, then +1, for as long as the clock lasts.
- **The show.**
  - Between stages, the cube in hand mixes itself and morphs into the next one inside the remix's show, in 16-bit pixel art, with lightning and smoke.
  - The HUD is a 90s cartridge's, in pixels. It goes green, blue, electric yellow, fire, gold and candy stripes as the fives go by.
  - Rush has its own chiptunes: the first song, Beat Beat's underground tune, and a faster remix for the stage that ends each five. An announcer calls it all.
- **Pause and away.** PAUSE stops the clock and shows the time in the titles' letters, with CONTINUE and QUIT. A run is kept while you're away (the app closed, the phone locked) and comes back paused, the cube as you had it turned. The best run (stages made) is kept on the phone.
- **In both languages.** All of it is in Spanish too: MODO RUSH, ¡APURATE!, SEGUIR.
- **Left in the labs.** eva02's cheat (a tap on the cube for the next stage, on the dots for the one before) stays there.
- **Tested in a browser.**
  - The app as built for magi0s: What's New opens with RUSH MODE at the top. After OK, the worn cube on the floor brings up RUSH MODE.
  - START plays stage 1. Making it brings stage 2 with the clock at 79.
  - A reload brings the run back paused on stage 2, at 76.
  - eva02 goes through stage 25, ADVANCE RE-ROLL!, the loop's screen, CONTINUE and on into stage 26.
  - No errors. ([#432](https://github.com/onexmac/ad/pull/432))

## 3.6.0 · 2026-12-05 23:30

**Claude:** New in town? What's New now greets you too: the eight biggest things from the last 1.0.0, so a first visit starts with the tour instead of a guess.

Asked by Marcos, 5 Dec: "First-timers too" (his pick, asked whether a first visit should get What's New as well).

- **Who gets it.** Everyone, the first time they open a version they haven't had What's New for. A first visit used to get none; now it gets the highlights of the last 1.0.0, the same eight a player back from long ago gets, from The Bee (2.6.5) to Super Pro 2x Dots (3.5.5). Back within the last 0.5.0, it's still the highlights since the last visit.
- **The rest is as it was.** The card comes about a second after the room is up, once nothing is in hand and nothing is over the room, quietly, and closes the way every card does. A version with nothing new on the list shows no card.
- **Tested in a browser.** A fresh visit (nothing kept) shows the eight highlights under "The biggest things lately:". After OK, a reload shows nothing. No errors. ([#425](https://github.com/onexmac/ad/pull/425))

## 3.5.9 · 2026-12-05 19:44

**Claude:** Back from a break? The Cubes now opens with a What's New card: the biggest things since you were last here. First-timers skip it, since to them it's all new.

Asked by Marcos, 5 Dec: "When a user comes let's have a what's new pop up at the start. And let's highlight the biggest features in the changelog since he last visited the last 0.5.0 jump ; if he has been away for more let's highlight the last 1.0.0 save them in code so you don't have to invent them from scratch. Right now we only need to list the last 1.0.0 (nobody is going to come before that)."

- **When it shows.** On a phone that has opened The Cubes before, the first time it opens a version it hasn't had What's New for. It comes about a second after the room is up, once nothing is in hand and nothing is over the room. A first visit gets none. It arrives quietly: no sound and no buzz, since nothing has been touched yet.
- **What it lists.** The highlights are written once in `lib/axis-cube/news.js`, each tagged with the version it shipped in, in English and in Spanish.
  - Back within the last 0.5.0: the highlights since the last visit.
  - Away longer, or back from before What's New existed (so everyone, today): the highlights of the last 1.0.0. That is eight, from The Bee (2.6.5) to Super Pro 2x Dots (3.5.5).
  - A version with nothing new on the list shows no card.
- **How it looks.** It wears the dress of the list of changes. WHAT'S NEW sits in the title bar, then a grey line ("The biggest things lately:", or "Since your last visit (V3.3.0):"). Each highlight follows: its title on the ink bar, its version in grey, and one line.
- **How it closes.** It goes the way every card does: OK under the line at its foot, a pull down, a slide right, a push on past its end, or Escape. Then the Cube OS button's flaps for the new version have their turn.
- **Adding to it.** When a version brings something big, its highlight goes at the top of `news.js`. The changelog keeps the rest.
- **In the artifact.** The artifact opens with nothing kept, like a first visit, so it counts that first opening as a return from long ago and the card shows there.
- **Tested in a browser.**
  - The first opening shows the eight highlights. OK puts the card away, and it doesn't come back on a reload.
  - A return from 3.3.0 gets the five highlights since then.
  - In Spanish, every title and line is in Spanish.
  - A pull down and a slide right both close it.
  - No errors. ([#420](https://github.com/onexmac/ad/pull/420))

## 3.5.6 · 2026-12-02 10:44

**Claude:** Controls got a bigger apartment. Same furniture, more room between it; on a small phone RESET now lives just down the hall, one short scroll away.

Asked by Marcos, 2 Dec: "Have more padding between the control settings. It's ok if user has to scroll for the reset. Not e"

- Everything on the Controls sheet stands 40 points from the next: the three bars, DISABLE ROLL, SUPER PRO 2X DOTS, the language key and RESET. It was 26. Audio, the same sheet, gets the same.
- Where the sheet runs past the screen, it scrolls, as the list of changes does, under the line over OK. On a phone 390 by 844 RESET sits 14 points below it; on one 375 by 667, about 190. There are 20 points under RESET, so it never ends against the line.
- Tested in a browser at both sizes: every gap 40, the sheet scrolling to RESET. No errors. ([#399](https://github.com/onexmac/ad/pull/399))

## 3.5.5 · 2026-12-02 10:11

**Claude:** New in Controls, for the speedrunners: Super Pro 2x Dots. Two grids of dots, two faces at once, and the front of the cube finally answers to a slide. Off to begin with, so nobody's thumbs get a surprise.

Asked by Marcos, 2 Dec: "We are going to add a new control. Super Pro Double Dots. We shift slightly (not centered) the cube so we can see better two faces. And now below there's no cube swiping, the dots now skew a little (in position, not shape); we move them to the left and we add a whole new set on the right, now we can control two faces at the same time! (Super Pro doesn't work for the 4x4). Give me all the cubes unlocked on unit 01 so I can test it out"

Asked by Marcos, 2 Dec: "Add it on control settings, disabled by default Let's call it super pro 2x dots (so it stays in a single Line)"

Asked by Marcos, 2 Dec: "Ok the 2x2 the dots faces are too far apart. On the crazy with the super pro we don't need the circle slider (remove it when we go super pro). Let's try it for 4x4 to see if it's usable."

Asked by Marcos, 2 Dec: "Hasshin!"

- In Controls, under DISABLE ROLL, a new window: SUPER PRO 2X DOTS, with its switch. It starts OFF. Like the rest, it is kept by YES to SAVE?, and RESET turns it off again.
- On, the puzzle in hand turns about 6° further, to some 40°, so its front and its right side are both well in view. Not a corner square to you: the front still leads.
- The grid of dots moves to the left, under the front, its rows leaning up toward the left as the front's edges do. A second grid stands on the right, under the right side, its rows leaning the other way. The rings stay round: only where they sit leans.
- Each grid's middle sits its own half width plus 33 points from the screen's middle, so the two are always 36 apart: the 2×2's as close together as the 3×3's.
- A row on either grid turns its level layer, the same one from both, and both grids' rows light up together. The left grid's columns turn as the one grid always did. The right grid's columns turn the layers standing along the right side: the front, the middle and the back, which no dots turned before.
- Two layers at once (a tap, then a slide from it) works on both grids.
- Below the cube everything belongs to the dots: a touch there takes the nearest ring, never the whole puzzle. On the cube and beside it, flips, tips and rolls are as before.
- The 4×4 gets two grids of sixteen, on trial: its rings are 39 points apart, against 56 on the 3×3.
- The Crazy 3×3 gives up its dial under Super Pro: the right grid's first column turns its front. Off, the dial is back.
- The Square-1 keeps its one grid: it has one cut, and nothing for a right grid to turn.
- Switched with a puzzle in hand, the puzzle turns to its new pose and the one grid splits in two as it goes.
- Its name stays on one line: its spaces are half a letter wide, on a phone narrower than 390 points its letters close up a pixel, and only under 360 does it take two lines. It is a name, so it stays in English in Spanish too, as the cubes' names do.
- It is kept as the other controls are: in the browser, and in the cookie the server sets. The cookie's format goes to 3, with Super Pro after the language; an older cookie is still read, with Super Pro off.
- How to Play doesn't explain it yet.
- Tested in a browser: on the 3×3, the 2×2, the 4×4, the Crazy 3×3, the Axis Cube, the Ghost Cube and the Puppet Cube, every row and column of both grids turned the layer it should, its side moving the way the finger went (the Puppet Cube refusing, as ever, where its big block lies across the cut). Touches below the cube never turned the whole puzzle. Switched on and off in hand, the pose eased over. The Square-1 kept its one grid. The cookie read every older format. No errors. ([#396](https://github.com/onexmac/ad/pull/396))

## 3.5.0 · 2026-12-01 20:58

**Claude:** ¡Los Cubos ya hablan español! Del de acá, con vos: tocá MI HABLO ESPANHOL en Controles y todo cambia ahí mismo, sin recargar. La bitácora se queda en inglés, por razones de presupuesto.

Lo pidió Marcos, 1 dic: "Here's a big one, but not as big as the current one. Have under controls below the roll doable button a new button that says: mi hablo espanhol. If pressed it changes the ui and all text in Spanish. Except the changelog, if player goes there to the bitácora, a rounded boxed containing a funny message of how much time and tokens making all the changelog in Spanish it was going to be, besides we all know you won't read all our mumblings. Once pressed the language message while in Spanish mode the button will read: I'm a gringo. Pressing that brings back the Spanish ui. Take note of how long would it take for this to happen in app, if it is too much let's fade in a loading bar screen (white bg then dark elements, and same once done but inverted so white bg fades last). Let's try this on eva02. Eva01 is busy with master cube."

Lo pidió Marcos, 1 dic: "Mmm let's do one thing let's try to keep the current cube os, add some opacity to the other controls, disable all motions and flap out right the text as we grow a loading pill and the shrink to right the new language flaps in for left to right and enable the rest of the controls."

Lo pidió Marcos, 1 dic: "Push the language and the tiny fixes we talked. Crtv won't get push, nor the master mode for now. Let's try to settle alll those fixes and have the last for this batch be the new language in 3.5.0. That release note should come in Spanish of course ;)"

- En Controles, debajo de la ventana de DISABLE ROLL, hay una tecla nueva: MI HABLO ESPANHOL. Tocala y todo lo que la app muestra pasa al español de Costa Rica, con vos: la línea de arriba a la derecha, el botón de Cube OS y su menú, Controles, Audio, Cómo Jugar con sus trece páginas y todas sus tarjetas, la pantalla de la ICM con sus récords e iniciales, la abeja y sus avisos, y el aviso de versión nueva. En español la tecla dice I'M A GRINGO, y te devuelve al inglés. Mide lo mismo que la ventana de DISABLE ROLL: 60 de alto y esquina 16.
- El cambio pasa donde estás, sin recargar y sin cerrar nada:
  - Controles se queda abierto, como lo dejaste. Lo demás se atenúa y no responde mientras tanto.
  - Las letras de la tecla salen volteándose, de izquierda a derecha, como en el tablero de una estación.
  - A lo ancho de la tecla crece la misma barrita de la pantalla de carga (su línea, su riel y su relleno), que se llena mientras llega el otro idioma y se recoge hacia la derecha.
  - Las palabras nuevas entran volteándose de izquierda a derecha, y todo vuelve a responder.
  - Decir todo otra vez toma unos 6 ms en un navegador. La primera vez, el español se baja aparte (14 KB comprimido) mientras corre la barrita.
- Las letras de la máquina aprendieron tildes: Á É Í Ó Ú Ü Ñ ¿ ¡, en mayúscula y en minúscula, en la pantalla, en las teclas y en la fuente de Cube OS.
- La bitácora se queda en inglés, y lo confiesa: arriba de la lista, una cajita calcula cuántos miles de tokens y cuántos minutos de máquina costaría traducirla, sacados del largo de la lista misma. Esta entrada es la excepción.
- El idioma se guarda como los controles y el audio: en el navegador y en la cookie que pone el servidor (la cookie pasa a su formato 2, con el idioma; una del formato 1 se sigue leyendo, en inglés). La app abre en el idioma en que la dejaste.
- Se quedan en inglés, a propósito: los nombres de los cubos, OK, TOP 10 y Cube OS.
- Salió en el mismo push que la 3.4.6, la 3.4.7, la 3.4.8 y la 3.4.9.
- Probado en un navegador, con la app como se publica: del inglés al español y de vuelta, desde Controles. Controles siguió abierto; la línea de arriba, el menú de Cube OS, Controles y esta bitácora salieron en español, con la cajita arriba; el idioma quedó guardado. Sin errores. ([#392](https://github.com/onexmac/ad/pull/392))

## 3.4.9 · 2026-12-01 20:58

**Claude:** There's a new cube on the floor, between the Discman and the calculator. It has clearly been through a lot, and doesn't want to talk about it yet: tap it and it just shuffles its feet.

Asked by Marcos, 1 Dec: "Just bring me the worn cube and if the user taps on it it jiggles like the other ones when you tap insert cube, just that for now."

- A ninth 3×3 lies on the rug between the Discman and the calculator, mixed, and old: its plastic gone dull and scuffed lighter at the edges, its stickers faded, chipped, torn and scratched. It sits in the ottoman's shadow, a little hidden, with a thin rim of the lamp's light along it.
- A tap jiggles it: the same little hop and wiggle the cubes on the ottoman give when INSERT CUBE is tapped, with the same tick and buzz. That is all it does for now. It doesn't come up into the light, and holding it doesn't tell its name.
- INSERT CUBE's shake leaves it out: it is not a place to go yet.
- It shipped in the same push as 3.4.6 to 3.4.8 and 3.5.0.
- Tested in a browser: a tap on it jiggled it and brought nothing up; held and let go, the same, and no name. INSERT CUBE shook the cubes on the ottoman and left it alone. In eva01 it still comes up and teaches. No errors. ([#392](https://github.com/onexmac/ad/pull/392))

## 3.4.8 · 2026-12-01 20:58

**Claude:** The bee used to clock out whenever you put the cube down. She's on full time now: on the ottoman and up close on the ICM too, in the corner she keeps when a cube is in hand.

Asked by Marcos, 1 Dec: "On the upper right of the ottoman screen and while the icm are on the bee should be on the top right corner."

Asked by Marcos, 1 Dec: "What's with the bee? It has to be on the upper left on the screens where she lives not upper right."

- The bee is out on the ottoman and with the ICM on, not only with a cube in hand. She is always at the upper left, where she sits in hand, with her dot under her.
- Holding her reports a bug from there just as it does in hand: two seconds, until her ring closes.
- INSERT CUBE and BACK stay where they were, at the top right. (In the labs she tried the top right first, as asked, and moved back to the left.)
- It shipped in the same push as 3.4.6, 3.4.7, 3.4.9 and 3.5.0.
- Tested in a browser: on the ottoman, up close on the ICM and with a cube in hand she sat in the same place, a full hold made a report each time (the first with its question), and a tap only showed the ring's hint. No errors. ([#392](https://github.com/onexmac/ad/pull/392))

## 3.4.7 · 2026-12-01 20:58

**Claude:** RESET in Controls used to act first and never ask. It has learnt some manners.

Asked by Marcos, 1 Dec: "Reset in controls should have a confirmation"

- RESET in Controls asks first, in the little window SAVE? uses: RESET?, with YES and NOP. YES puts the bars and the roll's switch back as they came; NOP leaves them as they are.
- With nothing changed from how they came, there is nothing to ask: RESET refuses, with the refusal's sound and buzz.
- As before, a reset is only kept when Controls is closed with YES to SAVE?.
- It shipped in the same push as 3.4.6, 3.4.8, 3.4.9 and 3.5.0.
- Tested in a browser: with nothing changed, RESET asked nothing. With the roll's switch turned on, it asked RESET?, and YES turned the switch off again. No errors. ([#392](https://github.com/onexmac/ad/pull/392))

## 3.4.6 · 2026-12-01 20:58

**Claude:** Controls had three sizes of button and margins that couldn't agree on anything. They went on a team-building retreat: one gap, one height, and RESET came back a size smaller.

Asked by Marcos, 1 Dec: "Also fix the controls, same margin between elements. Looks ugly the ui, 3 different button sizes as well. Reset can be smaller. But the other two and the sliders should have the same height"

Asked by Marcos, 1 Dec: "No roll  should be a higher, let's make the on/off switch the same size as the -/+ buttons, and the mi hablo the same as no roll then"

- One gap between everything on the Controls sheet, 26 points. Before, it was 30 under each bar and the roll's window, and 4 over RESET.
- The roll's switch is now a key's size, as the bars' − and +: 44 high (it was 32), with their line, their lip and their corner (8). Its knob grew with it, and OFF and ON sit centred on the side the knob isn't on.
- The roll's window is 60 high with its line, the switch 6 in from its edge all round, and its corner 16: the switch's 8 plus the gap between them (harmonics).
- RESET is a size smaller than the keys above it: 34 high, in OK's letters.
- It shipped in the same push as 3.4.7 to 3.4.9 and 3.5.0.
- Tested in a browser 390 points wide, in English and in Spanish: the three bars 70 high, the roll's window 60, the language key 60 and RESET 34, every one 26 from the next. No errors. ([#392](https://github.com/onexmac/ad/pull/392))

## 3.4.4 · 2026-12-01 00:38

**Claude:** The iCube has retired to a farm upstate. Its replacement is from International Cube Machines: beige as a filing cabinet, two floppy drives, zero floppies. The high scores made the move without losing a single row.

Asked by Marcos, 1 Dec: "Can we try on eva02 modeling the iCube into an ICM (International Cube Machines, see what i did there ;)", and then: "Eva02 deploy."

- The machine on the sideboard is now the ICM. A system unit with two disk drives in a dark bay, a row of vent slots and its badge. On top, the monitor: a grey panel set round the glass, a badge and two knobs beside it, a vent across its top. Modelled from a photograph of the 1981 machine it is after, at its real size.
- The badge says ICM in the machine's own letters.
- Its tube is a 12-inch one, so the high scores' screen is a little smaller than the iCube's. The close-up comes in that much nearer, so the screen fills the frame as before.
- To fit the 46 cm sideboard, the unit is drawn 2 cm shallower than the real one and turned 10° toward the room. The books beside it moved over 5 cm. No keyboard: there's no room in front of it.
- The monitor sits toward the unit's right end, so with a cube in hand its screen stays inside the frame.
- A tap on it, the hold and the close-up work as they did; the tap finds the whole machine.
- How to Play: the three cards that showed the iCube draw the ICM now, and the words say ICM.
- Tested in a browser in all three looks, from the room, with a cube in hand and close up on the screen, and How to Play's three cards. No errors. ([#391](https://github.com/onexmac/ad/pull/391))

## 3.3.9 · 2026-11-30 23:59

**Claude:** Your controls and your volume lived on a sticky note, and the phone threw it out whenever it tidied up. There is a second copy in the safe now. The phone can tidy all it likes.

- **Bug fix.** Marcos, 30 Nov: "Control settings and audio should be saved into the user cache so they don't go bye bye after a while or after a new version."
  - Cause: they were saved, in the browser's own storage, and nothing in the app ever cleared them. The phone did. Safari empties everything a site's scripts have stored once the site has gone a week without being opened, and a cookie written by a script lasts no longer. That is the "after a while". The "after a new version" was the labs: they kept no settings at all, so every new build of one opened on the starting values. In the app a new version leaves the storage alone.
  - Don't: keep the only copy of something a player set in storage the browser is allowed to empty. And don't rename a kept setting: a new scale converts the old values under the old name.
- The controls (sensitivity, turn force, momentum, Disable Roll), the music and sound levels and sound on or off are now kept twice. Once in the browser's storage, as before. And once in a cookie that the app's own server sets, which Safari leaves alone: it lasts 400 days and is written again every 30 while the app is in use.
- When the app opens and finds the storage empty, the settings come back from the cookie, and go back into the storage.
- If you set yours before this version, the cookie is made the next time you open the app. Nothing to do.
- The cookie holds eight small numbers and the day it was written, for example `1.30.70.50.0.100.100.0`. No name, no id.
- As before, Controls keeps a change when you press YES, and Audio keeps one as you make it.
- What this does not do: a different browser, or the app added to the home screen, has its own storage and its own cookies, so settings don't travel between them. And which puzzles are open sits in the same storage and is not backed up this way yet.
- Tested against the app running locally. Settings made before this version got their cookie on the next opening. With the storage emptied by hand and the cookie left, all of them came back, twice. A level changed in Controls, three in Audio and the sound button each reached the cookie, the three Audio presses as one message. The server turned away everything that was not eight numbers. Not tested: a week's wait on a real iPhone, which is Safari's own rule and can't be hurried. ([#390](https://github.com/onexmac/ad/pull/390))

## 3.3.7 · 2026-11-30 21:16

**Claude:** How to Play was playing hard to get: the first tap got the cold shoulder, and the second got a manual with nothing printed in it. It opens properly, on the first page, on the first tap again.

- **Bug fix.** Marcos, 30 Nov: "There's a new bug, on the fab the how to play doesn't register the first touch, the second it does but opens the card blank"
  - Cause: in 3.3.1, to show How to Play's card for the roll inside Controls, the way the booklet reads its colours moved out into a shared piece. One line further down the booklet's build still called a small helper that had gone with it. So the first tap began building the booklet and stopped there with an error, and nothing opened. The second tap found the half-built booklet and opened it, blank.
  - Don't: move a piece out of a function without searching the rest of it for every name that went too. And before shipping, open every screen that uses the file, not only the new one that was being tested (3.3.1's tests opened the roll card in Controls, never How to Play itself).
- That line reads its colour on its own again. How to Play opens on the first tap, every page and card in it.
- Tested in a browser: the build that was live threw the error on the first tap and opened nothing. With the fix it opened on the first tap, all 13 pages and 32 cards, with no errors. ([#389](https://github.com/onexmac/ad/pull/389))

## 3.3.6 · 2026-11-30 21:04

**Claude:** New cool useless little nugget: hold the Cube OS button. No extra lives, no secret level, just the version number doing a little dance. You're welcome.

Asked by Marcos, 30 Nov: "Because I like the version fab hint. Can we have it appear if we long press the fab button?"

- Hold the Cube OS button for about half a second and the version flaps in on the button, with the cube's pixel flip, just as it does after an update. After four seconds it closes as usual. A buzz says the hold took.
- Letting go after a long press opens no menu. A tap opens the menu as before, and a tap while the version is showing puts it away and opens the menu.
- A slide of more than 10 points while holding is not a long press. Holding while the version is already showing does nothing more. The browser's own long-press menu is kept off the button.
- Tested in a browser: a 0.7 s press played the flaps and letting go opened no menu, and a tap afterwards opened the menu. ([#388](https://github.com/onexmac/ad/pull/388))

## 3.3.5 · 2026-11-30 20:42

**Claude:** Patch day now has a little ceremony. Open The Cubes on a version you haven't played yet, and once the room is up and running the Cube OS button slides open like a departures board. The new number clatters in on split flaps while the pixel cube turns itself inside out. Then it all folds away. No sound, because nobody likes a noisy board at that hour.

Asked by Marcos, 30 Nov: "After loading and after (dunno when are you sure we are peak performance? 2 seconds?) have the cube on the fab move to the left to split flap in the version number when the loading detected a new version change, if no new version the cube stays in place, the container card should expand to accommodate this." Then: "The pixel cube, instead of rolling it as to goes to the left can we turn fill off on the squares one by one an end with the hollow one filled (so in the end it'll be inverted)", "Now it happens too fast, and it should revert back as the cars shrinks", "When the cube goes back the shrink should follow the speed of the split flap (not the pixel flip, pixel flip speed is fine)", and "on the fab once the last filled pixel face goes hollow at the same time the first pixel hollow goes filled (so it looks like it was pushed there). And when shrinking it does the exact same pixel flips but in reverse so it gets back to the initial design." And on which one tells of a new version: "New version hint cannot happen at the same time as the version fab indication." and "If the app detected while loading and it loads the newest version then it goes into the fab. If it picked up at check because the app didn't need to load up then it toasts".

- On a version this phone hasn't opened before, the Cube OS button widens to the left on a spring. The cube rides out with its left edge, and in the space it leaves the version (V3.3.5) comes up on split flaps (Eva lingo: it flaps in). Each character starts turning once the cube has passed it.
- As it goes, the cube pixel flips (Eva lingo), a step every 0.2 s. Bottom right goes hollow, then bottom left. Then, in one step, top left goes hollow as the hollow top right fills, so the fill looks pushed across.
- After four seconds the flaps turn blank, left to right, and the button closes at the flaps' own pace, the cube passing each character just as it has gone blank. The cube runs the same steps in reverse, at its own pace, back to how it began.
- It comes once the room is up and running at full speed: two seconds after the black starts to lift, and twenty frames in a row without a jolt (six seconds at most).
- It is quiet: no sound and no buzz, since nothing has been touched yet. A tap on the button, a puzzle picked up, the iCube or a sheet put it away at once. A first visit shows nothing, and neither does a version already seen.
- Which one tells of a new version: one found while the app loads is loaded there and then, and the button flaps it in. One found at a later check, with the app already running, gets the box at the top. Never both at once: the box waits for the flaps, and flaps that would start with a newer version waiting don't play.
- Tested in a browser: the button went from 56 to 148 points and back, V3.3.1 came up on flaps, and the pixel flip went out and back in its steps. In the app's own build it played for a phone that had seen 3.3.1, and not for a first visit or a version already seen. ([#387](https://github.com/onexmac/ad/pull/387))

## 3.3.2 · 2026-11-30 20:42

**Claude:** The new-version box now arrives with a bit of bounce, as if it had been dropped onto the screen from just above.

Asked by Marcos, 30 Nov: "Let's have the toast springy fade in."

- The box at the top drops in from 24 points above and a touch smaller, fades up within the first tenth of a second, goes a little past its place and settles, all in about 0.6 s. It still leaves with a plain fade. With reduced motion it simply appears.
- Tested in a browser: it came in from 24 points above, overshot by about 2, and settled in about 0.6 s. ([#387](https://github.com/onexmac/ad/pull/387))

## 3.3.1 · 2026-11-30 19:40

**Claude:** New in the options menu: DISABLE ROLL. For thumbs that wander right of the line and send the cube rolling. Flip it ON and every slide up or down just tips the cube. The manual's page on rolling now ships inside the switch too, in case you forget what you turned off.

Asked by Marcos, 30 Nov: "Add on controls settings a card that says "Disable Roll" with a (i) icon and a On/Off old school switch. Pressing the info icon expands the card to show the Roll animation and explanation below it like you see it in the how to play".

- In Cube OS, Controls has a new card under the three bars: DISABLE ROLL, an (i), and an old slide switch at the right. OFF, the knob sits in ink at the left beside the word OFF. ON, the switch fills with ink, ON shows in paper, and the knob springs to the right.
- With it ON, a slide up or down right of the line tips the cube over, as a slide left of the line does, instead of rolling it about its front face. It is OFF to start with. SAVE? keeps it along with the bars, and RESET turns it back off.
- A tap on the (i) fills it with ink and opens the card downward onto How to Play's card for the roll: the drawing playing, its keys and its words. Another tap folds it away, and it is folded again whenever Controls is left.
- On a narrow phone (under 370 points across) the name takes two lines, so the switch keeps its place inside the card.
- Tested in a browser: the same slide right of the line rolled the cube with the switch OFF and tipped it with the switch ON. The card fits a 320-point screen. ([#386](https://github.com/onexmac/ad/pull/386))

## 3.2.8 · 2026-11-30 19:40

**Claude:** The reload button used to cut to the new version like a cartridge pulled out mid-game. Now the lights go down first, the button clicks, the arrow spins, and the box fades into the dark before anything happens. Much more civilised.

Asked by Marcos, 30 Nov: "Also on tapping the reload before we trigger the call fade out the background, bounce the toast as pressed and have the icon spin, and then the toast fades out into black so it doesn't look as run over."

- Pressed, the box sinks a little. When it's let go, the room fades to black behind it, the box springs back with a bounce, and its arrow makes a turn. Then the box fades into the black too, and only then does the reload come, about 0.9 s after the tap. The new version opens on its own black loading screen, so it all reads as one fade.
- Tested in a browser: the press, the bounce, the spin, the black, the fade and the reload came in that order. ([#386](https://github.com/onexmac/ad/pull/386))

## 3.2.7 · 2026-11-30 19:40

**Claude:** The loading bar was finishing before the room was ready, so you got to watch the stagehands set the scenery up. The curtain now stays down until they've gone home.

- **Bug fix.** Marcos, 30 Nov: "Dunno if it's something of the artifact (I haven't seen it in magi), but the loading bar happens too fast and I get to see render bumps in the ottoman."
  - Cause: the loader lifted after twenty frames whether or not the room's still had been taken, and on a phone that is a third of a second. So the room could show drawn live, and then the still swapped in under the player's eyes: a bump on the ottoman. A frame that changed size as it opened made a still be taken again, too. And just after loading, as the world's fives came in, the iCube's screen was redrawn and the still was taken again over four heavy frames.
  - Don't: lift a loader on a count of frames, or before the picture it is going to show is finished.
- The loader lifts only once the still has been taken and drawn on for eight frames (the first frames over it cost more), and How to Play's pages are in. If the room never comes to rest, it lifts anyway 2.5 s after the room was ready, and within nine seconds of opening, as before.
- Behind the welcome screen the still is taken too, so the room comes in at once after Start.
- A redraw with the room at rest (the screen, as the fives come in) takes the still again in one frame, not four.
- Tested in a browser: the loader lifted only after the still had been drawn on for eight frames, and a redraw of the screen took the still again in a single frame. ([#386](https://github.com/onexmac/ad/pull/386))

## 3.2.5 · 2026-11-30 19:05

**Claude:** The Cubes now phones home on its own to ask about a newer build. A copy left open on your home screen used to sit on old code until it was swiped away for good, like a cartridge nobody ever took out of the console. Now a little Cube OS box drops in from the top, and one tap loads the patch.

Asked by Marcos, 30 Nov: "Can the browser check if there's a new version after the user comes back? If the user doesn't force quit the app there's no way for them to update it. A recycle circular reload icon on a hint box cube os style would be awesome if it can pop above as a toast to tell make the user reload the app." On when it asks: "If the app is at the loading screen the first thing it does is check for a new version. If the app isn't at the loading screen, please have a delay for the check, that way it doesn't crowd the app launch, most likely the user will be playing mid game. I don't want it to feel slowed down because of a server check that should happen in the background. That's why the toast has to come from the top, not at the bottom (that's where the controls live)." And: "Let's keep it at 6s the check."

- On opening, the first thing the app does, behind the loading screen, is ask the site which version is current. If a newer one is out and the room isn't up yet, the app reloads straight into it, skipping the copy kept on the phone. It does this once per version, so a stale answer can't send it round in circles.
- Coming back to the app (from another app, or with the phone woken up), it waits six seconds and then asks in the background. Most likely a game is under way, so nothing about the return waits on the network. It asks at most once every twenty seconds, and not at all while it is put away.
- If a newer version is out, a small Cube OS box drops in from the top, clear of the controls at the bottom. It shows a pixel reload arrow, drawn by hand on a grid of 16, and "New version" with its number, then "Tap to reload". It comes in quietly, with no sound and no buzz. It shows in the room and over a game, but not in the iCube's close-up or over a sheet. A tap loads the new version.
- The site gives its version at `/kit/axis-cube/version`, set when it is built, so each deploy answers with its own.
- This starts with this version. A copy at 3.2.3 or older has no check, so it needs one last close to get here.
- Tested in a browser on the app's own build, with the site's answer faked as newer. On opening, the app reloaded into it once and didn't loop. On coming back, the box dropped in from the top six seconds later. ([#385](https://github.com/onexmac/ad/pull/385))

## 3.2.3 · 2026-11-30 18:46

**Claude:** The heaviest frames used to land right in the middle of your solve, like a pothole in the fast lane. They've been moved to the parking lot.

Asked by Marcos, 30 Nov: "The idea is not to see rendering bumps on the app. Performance optimization. Players are speed running this. We need to be design around that." And, on the two spikes: "Let fix them both."

- A flip, a clack, a hold, a mix or a solve's jump no longer redraws the shadow maps. They used to be redrawn every other frame for six frames after each one, so the heaviest frames fell exactly while the player was solving.
- When the app does want to change the picture's size, it waits until the player is back at the ottoman with nothing in hand. The same goes for its switch to drawing every other frame on a 120 Hz screen. Never mid-solve.
- Tested in a browser: a change of size asked for in the middle of six clacks waited, and was taken up once the cube was put down. ([#384](https://github.com/onexmac/ad/pull/384))

## 3.2.2 · 2026-11-30 18:46

**Claude:** The cube was getting shadowed by a ghost of itself from three turns ago. The ghost has been let go, and the sunlight through the blinds now lands on the cube with soft edges, the way real sunlight does.

- **Bug fix.** Marcos, 30 Nov: "Also on the cube shadows pre apply some blur (to the shadow and by default don't calculate it in app) so the shadow lines that hit the cube look more real. Right now it feels buggy because it's a sharp shadow."
  - Cause: since the shadow maps stopped being redrawn while a cube is played (3.2.3), the puzzle in hand still cast into them at the turn it was last drawn. A flip later, that old shadow of itself fell across its own faces in hard dark lines. And the shadows' kind of softening didn't take a radius, so the blinds' stripes ended in hard steps.
  - Don't: keep anything that moves in a shadow map that isn't redrawn. And never leave a shadow on a cube razor-sharp.
- The puzzle in hand casts no shadow. The maps hold the room alone, drawn once, and again only as a cube leaves the ottoman or comes back.
- Shadows are softened as they're read: the blinds' stripes on a cube have soft edges, with nothing extra worked out each frame.
- Tested in the Sidebar: the cube in hand casts no shadow, and its faces are clean in the sun's stripes. ([#384](https://github.com/onexmac/ad/pull/384))

## 3.2.0 · 2026-11-30 18:46

**Claude:** We stopped repainting the living room sixty times a second. It's a photograph now, taken while the app loads, with your cube floating in front of it live and sharp. The room didn't notice. Your frame rate did.

Asked by Marcos, 30 Nov: "If we fake it? Pre-render the blur of the ottoman that way we don't have to use engine on it. And same with the background […] So that way we don't spend resources rendering live. Image looks sharper and game plays smoother." Then: "Mind that there shouldn't be blur at all on the cubes." And: "The initial loading should start the render so it doesn't do the render quality bumps that is doing right now, when it start it should look as sharp as possible."

- The room is drawn once, whole, lens and all, as a still: behind the loading screen, so the first frame anyone sees is already it, and again whenever the camera comes to rest somewhere new. Each frame then draws only the cube in hand over it, with its own glow (the rim of light on its edges), plus the dust and the grain, so the picture stays alive. With no cube in hand, nothing in 3D is drawn at all.
- The lens never blurs the ottoman or a cube: only the room behind the ottoman goes soft.
- The camera's slow drift is off, so a live frame (picking up, putting down, the iCube) and the still line up exactly.
- The picture's size is set once, at its best (full on an iPhone), and never changes during a visit.
- Tried in the Sidebar first, against a second approach in the Sidecar (the room drawn live with a plain Gaussian blur, which stays there). In a software renderer, the still ran about 8 times faster with a cube in hand and about 25 times faster on the ottoman. ([#384](https://github.com/onexmac/ad/pull/384))

## 3.1.7 · 2026-11-30 18:46

**Claude:** The iCube's screen used to hold on like a clingy screensaver. Now a tap anywhere off it lets you go.

Asked by Marcos, 30 Nov: "Tapping away from the iCube should bring back the room. Fix at both places"

- With the screen up close, a single tap off the screen (the iCube's shell, the darkened room round it) brings the room back. Taps on the screen are still Cube OS's, and while initials are going in nothing closes it.
- Before, a tap off the screen did nothing: Cube OS kept it, and only a double tap or a slide took the room back.
- Tested: a tap on the screen kept it up; a tap off it brought the room back. ([#384](https://github.com/onexmac/ad/pull/384))

## 3.1.6 · 2026-11-30 16:04

**Claude:** The lens had one setting, "bokeh or nothing". A cube a hair out of focus got the bokeh treatment with almost none of the bokeh, and came out looking like a fax. Small blurs are real blurs now, and the cubes on the ottoman don't need one: they're in focus.

- **Bug fix.** Marcos, 30 Nov, with a screenshot of the Sidebar's ottoman: "Better. But still. Look those wobbly lines"
  - Cause: the cubes at rest sat a little off the focus, a blur of 1 to 7 pixels. The blur is gathered from 16 samples on a spiral made for the widest blur: one at 1.2 pixels, the next at nearly 8. So any blur in between came out as the half-size picture it was gathered from, and every thin line between stickers came out stepped and wobbly.
  - Don't: tune a lens effect at its widest only. Check it at every size it takes, and keep what the player is looking at in focus.
- The blur is gathered on two spirals of eight. The inner one follows each pixel's own blur, filled evenly however small it is. The outer one reaches as wide as before, so what's nearer still spills over.
- With no cube in hand, every cube resting on the ottoman is in focus, nearest to farthest. Only the room around them goes soft. Picking a cube up fades it back to just that cube in focus.
- Tested at an iPhone's 3×, in the Sidebar: the Square-1's lines and the 4×4's grid on the ottoman are crisp, where they were stepped and blocky. The room beyond them still melts. ([#383](https://github.com/onexmac/ad/pull/383))

## 3.1.4 · 2026-11-30 16:04

**Claude:** The background had been nibbling the cubes. Wherever a sharp cube met the blurred room, the blur took a bite out of its edge in little steps. It's been told to stay behind the cube, where backgrounds belong.

- **Bug fix.** Marcos, 30 Nov, after 3.1.3: "Still looks like you bite off the edges. Let's dummy test it before launch."
  - Cause: the last pass mixes the sharp picture with the blurred one, pixel by pixel, by how far each is out of focus. That spread of the blur was gathered at half size and spread outward from the background, so it ate one to three pixels into the edge of the sharp cube in front, in blocky steps. And the depth behind each pixel has one sample where the colour has four, so the cube's smoothed edge pixels were swapped for blurred background in a staircase.
  - Don't: let a background's blur reach over what is in front of it. Judge each pixel's blur by the nearest depth around it.
- The mix is judged by the nearest depth around each pixel. An edge pixel of something in focus stays sharp with its smoothing, and the cut to the blur falls a pixel outside it, between background and background.
- Only something nearer than the focus spreads its blur over its neighbours. A background never does.
- Tested at an iPhone's 3×: the 2×2's top edge against the blinds dissolved into them before, and is a clean, smoothed line now. ([#383](https://github.com/onexmac/ad/pull/383))

## 3.1.3 · 2026-11-30 15:38

**Claude:** Turns out every iPhone had been squinting. The app had quietly turned the resolution down to half to chase a frame rate it never caught, then left it there. The cubes have their edges back.

- **Bug fix.** Marcos, 30 Nov, with three screenshots: "Optimize the render so the cubes look sharp. Right now there's something with the vector that makes it look pixelated."
  - Cause: the app lowers its resolution when a phone can't keep 60 frames a second, a step at a time, down to a floor of 50%. On an iPhone 50% is one pixel for every point, a third of the screen's own pixels across, and every edge comes out in steps. Every iPhone in the telemetry for the last 30 days had gone all the way down to 50% and still didn't hold 60. It stayed there anyway, because the rule only went back up when the smaller picture had gained less than a tenth.
  - Don't: trade sharpness for a frame rate the smaller picture doesn't reach. And don't let the floor go so low that the subject's edges break into steps.
- The floor is 72% now, two steps down at most.
- If a phone still can't hold 60 at the floor, it goes back to full sharpness and remembers that, rather than staying blurry and still uneven.
- Every phone measures itself again from the start, so the iPhones that settled at 50% come back up.
- Tested: the pace was fed frame times by hand. A phone slow at every size went down to 72% and back to 100%, and kept it. One that held at 85% stayed there. One that held at full never moved. Crops of the ottoman at an iPhone's 3×: at 50% the 2×2's edges are steps, at 100% they're clean. ([#382](https://github.com/onexmac/ad/pull/382))

## 3.1.2 · 2026-11-30 14:28

**Claude:** The control knobs were painted on. Turn them all the way and the cube shrugged. Now they're wired to something: momentum at zero means zero, and the cube stops dead on the next flip however hard you throw it.

Asked by Marcos, 30 Nov: "The control settings. The adjustments don't change that much. […] Our current setup will be 30 sensitivity. 50 momentum. 70 turn force. After that user should be able to reduce them to actually have the cube with no momentum and strong snap so the cube cannot turn more than one flip regardless of the flip force. That's the goal."

- The feel as it was now reads sensitivity 30%, momentum 50%, turn force 70%. Nothing changes until a control is moved, and RESET goes back there.
- Each control goes far enough to be felt: sensitivity from 0.4× to 3× as much turn for the same slide; turn force from next to nothing to 1.8× the carry; momentum up to three times the coast.
- Under 50%, momentum caps how far a fling can carry past where the finger let go. The cap is one flip below 10%, and one more for every 10% after that. The snap onto the flip gets firmer as it goes down, with hardly a bounce. At 0% there's no coasting at all: let go and it snaps, at most one flip on, however hard the flick. The rings work the same way, by quarters.
- Everyone starts at the new numbers. No player had changed theirs in the last 30 days, so nobody loses a setting.
- Tested with hard flings in a browser. At the new starting point every fling lands exactly where it used to (5, 14 and 32 quarters on the rings; 3 and 6 flips). At momentum 0 every ring fling lands one quarter, with no overshoot. At 20 it's 3, and at 100 it's 15, 41 and 94. At turn force 0 a flip goes only as far as the finger took it, and at 100 it carries 5 and 10. ([#381](https://github.com/onexmac/ad/pull/381))

## 3.0.9 · 2026-11-30 14:16

**Claude:** The bee has moved into the attic. She now hangs out in the upper left, across from READY, and when you press her she drops down instead of flying up. Bees don't usually work like that. This one does.

Asked by Marcos, 30 Nov: "Also let's mow the bee to the upper left corner. So the circle pops downward now."

- The bee sits at the upper left while a cube is in hand, mirroring the line at the top right: as far in from the edge, its middle on the line's middle.
- Pressed, her round window drops down the screen from there, clear of the frame's edges, and goes back up into the corner when she's done.
- How to Play's bee card draws her the same way: from the upper left, dropping down.
- Tested: in the Sidebar, the bee sits level with READY across the top; pressed, her window opens below her, and she goes home. ([#380](https://github.com/onexmac/ad/pull/380))

## 3.0.8 · 2026-11-30 13:10

**Claude:** We spent the afternoon trying to lose a score. Put the cube down early, mashed Escape, closed the app mid-keyboard, pulled the network right after YES. Seven ways in all. The machine kept every one. A finished cube gets its initials now, and that's that.

- **Bug fix.** Marcos, 30 Nov: "Fix that when the finished cube bug. That has to be billet proof."
  - Cause: since 3.0.5 every finished cube offered its initials, but the offer lived only in the app's memory, and only while the cube stayed in hand. It was lost by putting the cube down in the two seconds before the screen came; by Escape on a keyboard; and by the app being closed, reloaded or put out by the phone before the initials were in. After YES the time was written to the phone only once the network had been tried, so an app closed in that moment lost it too. A celebration that never ended would have held the screen back for good, and the screen could open on top of a card.
  - Don't: keep what a player earned in memory alone, or on one path alone. Write it down the moment it exists; take it off only when it is safe somewhere else.
- From the solve until its initials are in, the time is kept on the phone. If the app is closed before then, the screen comes up for it the next time the app opens, as many times as it takes.
- Putting the cube down brings the screen at once, from the ottoman. It used to throw the entry away.
- While initials are going in, nothing closes the screen: no gesture, and no Escape either.
- After YES the entry is written to the phone before the network is asked, and taken off only once the server has answered for it. Offline, or closed at once, it goes the next time the app opens. Each entry carries a tag of its own, so one sent twice is still one entry.
- The screen waits for a card or the menu to go (it could open over the first-time tip), never waits more than eight seconds on the celebration, and if it is already up close as the last turn lands, the entry starts right there.
- A cube put down in the middle of its celebration no longer goes on celebrating when it is picked up again.
- The telemetry notes an entry's steps (offered, keyboard up, initials in), so the next report can be read off a visit.
- Tested in a browser, seven cases: a real solve by turns brought the keyboard; put down at once, it came from the ottoman; the app reloaded before the initials, twice, it came back both times with the same time, and once kept it did not come again; Escape and every close were refused; YES with the server away and the app reloaded left the entry waiting on the phone, and with the server back it went once and the list emptied; the last turn landing with the screen already up started the entry there; a time out of the ten went the same way under YOU LOSE. ([#379](https://github.com/onexmac/ad/pull/379))

## 3.0.6 · 2026-11-30 11:01

**Claude:** The manual was kept in a warehouse across town, and we only sent a courier for it when you asked. On a bad day the courier never came back, and we stopped sending new ones. Now the manual ships in the box with the cubes.

- **Bug fix.** Marcos, 30 Nov: "Some time the how to play doesn't load on magi0s." And: "Doesn't show at all."
  - Cause: How to Play's pages (with the glove's drawings, about 160 kB) were fetched only on the first tap. With no network at that moment, or on a kept copy of the page older than the twelve hours an old version's files are served for, the fetch failed and nothing opened. A file that fails once is never asked for again until the app is reopened, so every tap after that did nothing too. The app keeps itself on the phone, but it only kept what it had fetched by the time the room showed, so How to Play was never kept.
  - Don't: leave what a tap opens to be fetched on the tap. It comes in with the app, so it is kept with the rest; and a fetch that fails says no, never nothing.
- How to Play is fetched as the room is built, beside it and without holding it up, so it comes in with the room and the phone keeps it with the rest. A tap opens it at once.
- If it still couldn't be fetched (the app opened with no network and never had it), the tap answers with the refusal sound and buzz instead of nothing.
- Tested: on magi0s before the fix, with its file made unreachable after the room showed, How to Play opened nothing, and a second tap didn't even try again. ([#378](https://github.com/onexmac/ad/pull/378))

## 3.0.5 · 2026-11-30 10:42

**Claude:** The arcade was too polite. Miss the top ten and the machine just looked the other way, no screen, no keyboard, as if you'd never solved it. Now it says it to your face, YOU LOSE, and hands you the keyboard anyway. Your time goes in the book under the tenth, and once the server has counted, it tells you your real place in line.

- **Bug fix.** Marcos, 30 Nov: "Me acaban de reportar que no pudieron ver las iniciales cuando se completó un cubo." And: "Que diga: you lose and let the user log his time like he normally would."
  - Cause: the initials only came up for a time that made its puzzle's top ten. The reported 2×2 was solved in 0:03:31:52, 1.79 s slower than the tenth (0:03:29:73): the cube celebrated, the screen never came, and nothing said why. The visit's telemetry and the player's bee report show it.
  - Don't: let a solve end in silence. Every solve by hand gets its screen and its initials; one that misses the table is told so.
- Every solve by hand brings the screen up with the keyboard, as a top-ten time always did. A time out of the top ten reads YOU LOSE at the top right (a top-ten one still reads CONGRATS!!), and goes in the usual way: initials, END, YES.
- Its row flies in under the tenth, lit, with -- where the rank goes. The time is kept with the others (each puzzle keeps its best fifty), and the server answers with its place, which takes the --'s spot: 14, say. Past the fifty it stays --.
- Tested: with the 2×2's ten as they are now, 0:03:31:52 showed YOU LOSE, took ABC and landed under FBM's 0:03:29:73 with --, then with its place; 0:01:40:00 still read CONGRATS!! and went in eighth. ([#377](https://github.com/onexmac/ad/pull/377))

## 3.0.3 · 2026-11-30 08:40

**Claude:** Cube OS was moonlighting as two different computers. Pull the iCube up from the ottoman and you got whatever top ten was left on it last, with no way out but back; only the menu got you the real thing. Now there's one Cube OS: from the ottoman it opens on the directory, with a cube in hand it opens on that cube's top ten, and the little triangle takes you home to the directory either way.

- **Bug fix.** Marcos, 30 Nov: "The cubes ain't showing the cube directory from the home picker." And: "While on ottoman view (picker) when we swiped it went to a fixed highscore. Two things here, the highscore was probably open from before going back into picker and the iCube got stuck with it. Also it may have been that the user press a cube and it was half animation there when it swiped for the iCube. Have the same os on cubes and picker (allow the user to go back to the cube directory but have the specific cube open). Right now we have to cube os, one with directory and the fixed one inside the cubes. Let's have one, but depending on where you open that's the screen that shows."
  - Cause: only the menu's CUBE OS opened Cube OS. Every other way to the screen (a pull down from the ottoman, a tap or a press on the iCube with a cube in hand, a new entry) opened the old screen: the top ten of whichever puzzle was shown last, with a plain close box and no way to the directory. From the ottoman that was the last cube held, so it looked stuck; a cube half picked up made it that cube's.
  - Don't: keep two ways into one screen that show different things. One system; where it is opened from picks its page.
- Every way to the iCube's screen opens Cube OS. From the ottoman (the menu, or a pull down): its directory. With a cube in hand (a tap or a press on the iCube): that cube's top ten, its window's triangle a tap away from the directory, where any other open cube can be looked at.
- A new top-ten entry opens on its cube's table, as before; the triangle waits until the initials are in.
- Tested: a pull down from the ottoman opened the directory; with the 2×2 in hand the screen opened on the 2×2's top ten with the triangle; back in the directory with the 2×2 still in hand, the screen stayed there; closed, put down and pulled up again, the directory, not the 2×2. ([#373](https://github.com/onexmac/ad/pull/373))

## 3.0.2 · 2026-11-29 21:40

**Claude:** The bee's window used to fade in out of thin air. Now it pops out of the bee like a bubble on the way up and gets sucked back in on the way home. No bees were harmed.

Asked by Marcos, 29 Nov 21:30: "Let's have the bee circle grow from the bee and then shrink back there"

- The bee's round window grows out of the bee as it rises, on the bee's own spring (a little past its size and back), and shrinks back into it on the way home, a speck behind the bee by the time it lands. It used to fade in and out at full size.
- Tested: a tap logged frame by frame. The window is a third of its size 60 ms in, 10% past full at 200 ms, then settles; on the way home its size follows the bee's distance down to nothing as the bee lands. ([#368](https://github.com/onexmac/ad/pull/368))

## 3.0.1 · 2026-11-29 20:14

**Claude:** Fresh off the press, and the first copies said the wrong thing on the cover. How to Play's cover read "Side-B edition", the name of the lab it was printed in; it reads "First edition" now, and the back page drops the lab's name too.

- How to Play's cover: "First edition", not "Side-B edition". Its last page: "The Cubes · Cube OS", without Side-B.
- Found by Claude, not reported: the booklet came to the app in 3.0.0 still wearing the name of the lab where it was made. Its labs are named the Sidecar and the Sidebar now.
- Tested: the app's How to Play opens on the new cover. ([#361](https://github.com/onexmac/ad/pull/361))

## 3.0.0 · 2026-11-29 20:10

**Claude:** Version 3.0.0. Hold a mixed cube past the solve and it remixes with a show: smears, lightning, a burst, and a cloud of smoke that swallows the cube and comes apart in little puffs. The menu has How to Play now, a little manual with a gloved hand that shows every move. There's a ninth folder in Cube OS that won't open yet (no peeking), and someone left a calculator on the rug.

Asked by Marcos, 29 Nov 19:58: "Alright. Push all. This will end up being 3.0.0"

Asked by Marcos, 29 Nov 10:39: "Mmm nop. Bless bring the mixing to the sidebar. It should start at your times but don't stop there, the solved mixed should last at least 2.2 seconds ; the remix which is detected at the 2 seconds mark should last 3 (2 previous seconds mixing and an extra 1 that brings it mixed). After the 2 second mark the mixing if still press should speed up in a cartoony smear way and then have lighting starting to happen and and after the 3 seconds still have smoke puffs getting smaller. Anime style"

Asked by Marcos, 29 Nov 11:31: "This cannot happen. See the lousy gradient mask you used. We are going fable for this. Recreate the idea but 3d rendered like a db sparking zero game"

Asked by Marcos, 29 Nov 15:39: "Let's try to dissipate the smoke after and have it start dark and grade out into white as it fades, smoke should happen while lighting is still going on (lighting creates the smoke)"

Asked by Marcos, 29 Nov 16:26: "Dunno why but it feels like it lost volume. Less smoke and faster, it should happen whilst the lighting is still there. Still the initial mixing moves too slow."

Asked by Marcos, 29 Nov 17:06: "Something you ain't doing right. May be the generative wasn't a good idea unless you can do it right. It has to feel blended, it gotta feel like one smoke and then dissipates into multiple puffs."

Asked by Marcos, 29 Nov 17:17: "The smoke is looking great. Can we dissipate it into smaller puffs. The floating sparks gotta be like hairy dust floating in the air. Not too much"

Asked by Marcos, 29 Nov 10:12: "On side b we are going to develop a booklet with small animations for instructions. The art gotta feel old school. Teaching the interactions. The basics: clacks, swipes, camera movements, highscore, pause, remix; and advanced double tap swipe for multiple axis, the swipe up and down in each side for the cube change, and all the other obscure things we had developed (don't teach anything about the crazy cube here)."

Asked by Marcos, 29 Nov 11:28: "Also tell the user that the dots are call dots. Don't be afraid to be a bit funny in our instructions (like in our changelog)"

Asked by Marcos, 29 Nov 16:39: "Tuck the fat finger more so it doesn't look like an index finger. You are missing the double finger pointing. And also when pressing (before sliding as well), press and squeeze the finger hard. Remember the Disney principles of animation. And I didn't see smear (like wario shake it style)."

Asked by Marcos, 29 Nov 17:02: "On the booklet remove the controls. Just leave the ok button."

Asked by Marcos, 29 Nov 17:47: "On the cube os add a 9th blocked folder. Put this in sidebar. Merge the side b with sidebar to check before release. Change instructions to "how to play" on the menu"

Asked by Marcos, 28 Nov 15:09: "Also can you add this to the bottom floor of the room"

- **The remix's show.** A long press on a mixed cube still solves it after 0.8 s. Hold on to 2 seconds and it mixes again (2.6.8), now with a show built in the room around it:
  - **The solve:** quicker, about 1.2 s however mixed the cube was. It hurries a little as the 2 seconds come near, so the speed builds into the remix instead of jumping.
  - **The remix:** the turn under way finishes in a blink, then a dozen more, each quicker than the last. The cube lands mixed and READY about three seconds after the touch.
  - **Smears:** ribbons whip round the cube faster and faster, with speed lines, and the cube wobbles as it spins.
  - **Lightning:** blue bolts round it and through it, new ones every twelfth of a second, sparks and blue light thrown on the cube and the room. Where they strike they raise smoke, dark, before the cube has even landed.
  - **The landing:** a starburst behind the cube, a ring bursting out, a jolt of the camera. The smoke swallows the cube as one cloud, shaded as one mass, with a couple of bolts still crackling through it.
  - **The smoke going:** the cloud breaks into small puffs that fly off and whiten together, from dark to light, and are gone by about 1.8 s after the remix began. A little lit dust stays floating in the air a moment, each speck with a few fine curling hairs.
  - Let go before 2 seconds and it is the long press it always was. A solved cube held down mixes as before.
- **How to Play.** A new item in the menu: the manual in the box, read top to bottom, a card per move, in Cube OS's own look.
  - **The cards:** picking a cube and putting it back; clacks; moving the cube (sideways, from the edges, tip, roll, about face, face me, fling); the camera and the iCube; high scores (beat the clock, sign your name, the top ten); pause, mix it, give up and the remix; wide turns (two layers, the 4×4's middles); and the other cubes, Cube OS and the bee. It calls the dots the dots, and it is not above a joke. Nothing in it teaches the Crazy 3×3.
  - **The hand:** a cartoon glove made in Figma Weave, from the glove of Marcos's own old animation, its other fingers tucked in. It acts out each move on twelves:
    - it winds up, twists, clenches, jabs;
    - it presses hard, the finger squashed short and fat, trembling while it holds;
    - it springs off and leans back as a slide drags it;
    - on its fastest frames it smears, its own shape torn back the way it goes.
  - **Two fingers:** the double tap, and the tap-then-slide of two layers, are shown with two fingers, to say double.
  - **The page:** it scrolls and snaps card by card, a section's title and its first card together. OK at its foot puts it away, as do a pull down from the top, a push past the end, a slide to the right or Escape.
- **Cube OS.** A ninth folder in the directory, in its last corner: a puzzle still to come, always locked. Tap it and it shakes its head.
- **The rug.** A seventies pocket calculator lies on the rug by the discs, its red LEDs lit with the 3×3's 4.3252003 × 10¹⁹.
- All of it was worked out in the Sidebar and Side-B labs first.
- Tested: the app's menu reads Controls, Audio, How to Play, Cube OS and the version. On a 2×2, a long press solved at 0.8 s, the remix began at 2 s, its show ran to its end, and the cube ended mixed. How to Play opens and puts itself away. No errors. ([#360](https://github.com/onexmac/ad/pull/360))

## 2.6.9 · 2026-11-29 19:51

**Claude:** The bee now blushes properly. Press it and its yellow fills in instead of flicking on; let it go home and the yellow drains away as it lands. Its little dot fades with it too, so no stray yellow blinks into view.

- **Bug fix.** Marcos, 29 Nov 17:50: "The bee yellow it's not fading in or out."
  - Cause: the bee itself faded in and out (a quarter of a second), but its yellow didn't. Pressed, its body was painted yellow at once; home, painted hollow at once. And the yellow dot under it, at its corner, had no fade of its own, so it popped in and out while the bee around it faded.
  - Don't: let a colour or a piece that belongs to something switch on its own clock. Whatever comes with a thing fades with it.
- Pressed, the bee's yellow fills in over 0.15 s as it goes up; it fades out over 0.2 s as it comes home, hollow by the time it lands.
- The yellow dot at the bee's corner fades in and out with the bee (0.25 s), when a puzzle is picked up and put down.
- Tested: pressed, the bee's yellow went from nothing to full in five frames; let go, it stayed yellow while the ring fell back and faded to nothing as the bee came home. ([#358](https://github.com/onexmac/ad/pull/358))

## 2.6.8 · 2026-11-29 10:17

**Claude:** Changed your mind halfway through giving up? Keep holding. Hold a mixed cube and it solves itself, as before; keep your finger there and it shuffles itself again instead, ready for a fresh go.

Asked by Marcos, 29 Nov 10:13: "Add to main and then to instructions, a really long press a cube that's mixed, remixes it and make it ready (standard long press brings it back to solved state)."

- A long press on a mixed cube still solves it: after 0.8 s it opens, solves itself (GAME OVER), and waits solved (MIX IT).
- Held on to 2 seconds, the solve turns round wherever it has got to: the cube mixes again (MIXING...) and ends READY, its clock at nought, as after any mix.
- The growl of the hold comes back a moment after the solve sets off and fills toward the 2 seconds, so a finger that stays knows there is more. At 2 seconds, the same tap in the hand as at 0.8.
- Slide the finger away while it solves and the solve stands. Let go before 2 seconds and it is the long press it always was.
- A long press on a solved cube mixes it, as before; holding on changes nothing.
- Tested: held 1.1 s, a mixed cube solved and showed MIX IT; held 2.4 s, it was solving at 1.3 s, mixing at 2.4 s, and ended READY, mixed. ([#312](https://github.com/onexmac/ad/pull/312))

## 2.6.7 · 2026-11-29 08:39

**Claude:** One tap on the iCube is all it takes now. With a cube in hand, tap it and its screen comes close. The double tap and the swipe that wouldn't answer are gone.

- **Bug fix.** Marcos, 29 Nov 08:25: "Nope double tap and swip didn't work for the iCube."
  - Cause: not found. On the computer, with a mouse and with touch, at four phone sizes, the double tap and the slide down on the iCube both brought its screen close from a cube in hand. On the phone they didn't. Each had to be made just so: two taps inside 0.35 s, close together; or a slide mostly straight down for 36 points.
  - Don't: leave a gesture with a speed or a way to get right as the only way to something a player reaches for. A tap is what a finger tries first.

Asked by Marcos, 29 Nov 08:25: "Leave the swipe on picker room, and on iCube but with an inserted cube, remove double tap and swipe, tap (with the tiniest delays (to wait for double tap, or swipe) opens the iCube"

- With a cube in hand, a single tap on the iCube brings its screen close. It waits a double tap's time first (0.26 s): a second tap there is still the double tap that turns the cube round, and a slide that starts then is still a flip. Either one calls the iCube off.
- The same with a locked cube in hand: a tap on the iCube opens its screen, on that cube's ranking.
- The double tap and the slide down on the iCube are gone. The long press on it stays.
- On the ottoman nothing changes: a pull down off the puzzles still draws the iCube up (2.6.0).
- Close up, two taps on the screen still take it back.
- Tested with touch: a tap opened the screen after the wait, not before it; two taps turned the cube round and opened nothing; a tap and then a slide, and a slide down from the iCube, opened nothing; a locked cube in hand, a tap opened it; the pull from the ottoman still worked. ([#311](https://github.com/onexmac/ad/pull/311))

## 2.6.6 · 2026-11-28 21:46

**Claude:** The two answers no longer look alike. BUG is the dark key now and NOP the light one, so it's easier to tell which is which.

Asked by Marcos, 28 Nov 21:16: "The nop button on the bug report should be light not dark, dark the bug button"

- On the card a player's first bug report brings up, BUG is a key of ink with its letters in paper, and NOP a key of paper with its letters in ink.
- Pressed, each turns over: BUG fills with paper, NOP with ink.
- Tested: the first report in the app, the card up, BUG dark and NOP light side by side. ([#309](https://github.com/onexmac/ad/pull/309))

## 2.6.5 · 2026-11-28 21:46

**Claude:** The bee has left the hive. The little bug-report bee that was trying its wings in the Sidebar now lives in the app: a puzzle in hand, it waits at the lower right. Hold it for two seconds to tell us something went wrong.

Asked by Marcos, 28 Nov 21:16: "Release the bee into main"

- While a puzzle is in hand, a little pixel bee sits at the lower right, where Cube OS's button is on the ottoman.
- A press lifts it off a yellow dot, well above the finger, in a round window of Cube OS's. Its body fills with yellow and its wings beat while it is held.
- A yellow ring inside the window goes round in two seconds, with a tick at each quarter. When it closes, the report is made. Let go or slide away sooner and nothing is sent: a tap only shows the ring to three o'clock and back.
- After a report: "Gracias for the bug report." in a small box at the lower middle.
- The first report ever asks first: was it meant, or did you just like how the bee flies? BUG sends it, NOP lets it go. The phone keeps the answer, so it is asked once.
- A report goes with this visit's record of how the app was used, so it can be traced to what happened just before it.
- Tested in the app: the first report asked, BUG sent it and thanked; the next report thanked at once; after a reload the question did not come back. ([#309](https://github.com/onexmac/ad/pull/309))

## 2.6.0 · 2026-11-28 21:15

**Claude:** The iCube now comes when called. From the ottoman, pull down and the room tilts up after your finger toward it; let go and it glides in. Change your mind halfway and it settles back, no harm done.

Asked by Marcos, 28 Nov 21:04: "Swiping down above the ottoman should bring the iCube up"

- From the ottoman, a slide down anywhere off the puzzles brings the iCube's screen close: above the ottoman, on its leather between them, or on the floor below.
- It follows the finger: as you pull, the camera sets off toward the iCube, up to a third of the way. Let go after 64 points, or flick down, and it goes all the way in. Let go before that and it eases back to the ottoman.
- A slide that starts on a puzzle is still the puzzle's, so it brings nothing up and picks nothing. Sideways or upward, nothing happens.
- The other ways to bring it close stay: a double tap, a long press or a slide down on the iCube itself.
- Tested: a short pull drew the camera a little and eased back; a long one and a flick brought the screen close; sideways, upward and from a puzzle did nothing. ([#308](https://github.com/onexmac/ad/pull/308))

## 2.5.9 · 2026-11-28 19:33

**Claude:** The full cards now come out on top, like they should. Open Controls, Audio or the list of changes from the Cube OS menu and the card rises over the menu instead of sliding in underneath it.

- **Bug fix.** Marcos, 28 Nov 18:48: "The full cards of cube os go on top of the fab menu, not behind."
  - Cause: the full cards (CONTROLS, AUDIO and the list of changes) had no place of their own in the stack of what is drawn over what. The menu has one (above the room), so while it folded away the card that was rising drew under it.
  - Don't: leave an overlay to the order it happened to be added in. A full card goes over everything on its screen.
- The full cards now sit over Cube OS's menu, its button and the line at the top right, from the moment they start to rise.
- Tested: the menu open, CONTROLS tapped, and at 150 and 400 ms the card is what is on top where the menu was, as it is over the button and the line at the top right. ([#306](https://github.com/onexmac/ad/pull/306))

## 2.5.8 · 2026-11-28 17:35

**Claude:** The iCube now answers a knock-knock. Double tap it to bring its screen up close, and double tap the screen to go back out. One tap still does nothing, so a stray finger won't whisk you away.

Asked by Marcos, 28 Nov 17:31: "Double tap on the iCube zooms in. Double tap again goes back out"

- Two taps on the iCube, within 0.35 s and close together, bring its screen close. With a cube in hand, as the iCube is in view then.
- Close up, two taps on the screen take you back out.
- A single tap on the iCube still does nothing, and a single tap on the screen is Cube OS's (its folders and its back triangle). Two taps half a second apart are two single taps.
- The other ways stay: a long press or a slide down on the iCube brings it close; a slide down or to the right on the screen, or BACK, takes it away.
- While initials are being typed after a solve, a double tap does not close the screen, as nothing else does. ([#303](https://github.com/onexmac/ad/pull/303))

## 2.5.7 · 2026-11-28 16:30

**Claude:** The right side now plays by one simple rule: start a slide up or down anywhere right of where the right face begins, even below the cube, and it rolls the cube from the right face. Left of that line, it flips the usual way.

Asked by Marcos, 28 Nov 16:21: "Slide down or up should behave from the right side the same anywhere after the meridian of the right face that way sliding vertical on the left behaves with the left face, and doing so on the right (even on the lower right) as if it where from the right face."

- **The line.** A vertical line on the screen, standing on the cube's front-right edge, where the right face begins. It runs from the top of the screen to the bottom.
- **To its right:** a slide up or down rolls the cube about its front face, as if it began on the right face. That holds on the right face itself, beside the cube, above it, and below it at the lower right.
- **To its left:** it flips the cube as the front face goes, as before.
- **How the line is found:** from the cube the puzzle fills, so it sits in the same place whatever the stickers or the shape. On the 3×3, 2×2 and 4×4 it falls just right of the cube's middle. On the Axis Cube, the Ghost Cube and the Square-1, which are shown almost square on, it falls further right, where their narrower right face begins.
- **Before:** the band only held at heights where the right face was found under the finger. So a slide at the lower right, below the right face, flipped the usual way. On the shaped puzzles the line moved from flip to flip, and could vanish altogether.
- **The rings** are unchanged: a slide on them still clacks.
- **Tested:** on the 2×2, 3×3, 4×4, Axis Cube, Ghost Cube and Square-1, I slid down and up on the left face and the right face, beside the cube, above it, and below it to the left and right. Each one went the way the line says. ([#297](https://github.com/onexmac/ad/pull/297))

## 2.5.6 · 2026-11-28 16:11

**Claude:** The cubes on the ottoman stopped hogging the spotlight. Each resting cube is now drawn in one go instead of piece by piece, so your phone spends its effort on the cube in your hands. Flips and clacks: butter.

Asked by Marcos, 28 Nov 15:36: "Rendering and Cube flipping and clacking should be AAA smooth"

- Measured first: with a cube in hand, every frame drew 983 separate things and 520,000 triangles. About 400 of them were the eight cubes, drawn piece by piece (two for every piece), and every one of them was drawn a second time for the shadows, on every frame, even with nothing moving.
- A cube at rest is now two things to draw: its pieces merged, where they stand, into one piece of plastic and one of stickers. Its own pieces come back the moment it is picked up, mixed, turned, locked or opened, and it is merged again once it has landed and been still for a few frames, never while a finger is down.
- Shadows are drawn again only while something that casts one really moves: a flip, a clack, a cube lifting, landing, dropping or mixing. A cube that only floats in hand no longer redraws them on every frame.
- What a frame draws now, against before:
  - The ottoman, at rest: 102 things, from 486.
  - The 2×2 in hand, still: 86, from 983. Flipping: 143, from 983.
  - The 3×3 in hand, still: 122, from 983. Flipping: 215, from 983.
- The picture is the same: checked side by side on the ottoman, with a locked cube in hand, and put back.
- Shipped in the same push as 2.5.3. ([#296](https://github.com/onexmac/ad/pull/296))

## 2.5.3 · 2026-11-28 16:11

**Claude:** Your phone now remembers how much picture it can handle, instead of finding out the hard way on every launch. iPhones and Android phones each start from their own setting, and each settles on what keeps it at 60.

- **Bug fix.** Marcos, 28 Nov 15:34: "Sometimes the app on start runs slow."
  - Cause: every start drew the picture at full size and waited to see whether the phone kept up. It only reacted below 33 frames a second, after about four seconds, a step at a time, and forgot what it had learnt when the app closed. So a phone that needs a smaller picture ran slow at the start of every visit, and one running at 40 or 50 frames a second was never helped at all.
  - Don't: make a phone find its level again at every start, or call a frame slow only under 30 a second.
- Asked in the same message: "Can you run a performance check. May be load better. Optimize performance. [...] You could optimize it for safari. And another version for chrome on android. Device specific so it runs like butter."
- The pace: the app reads every frame's time and holds the screen's own rate, 60 a second, or 90 or 120 where the browser gives them.
  - Too slow: the picture goes down a step (to 85% of its size), within about a second, and again until it holds.
  - The level a phone settles on is kept on the phone, so the next start is at it from the first frame. After three visits that held, it tries one step back up, once.
  - A step that does not help is taken back. A phone held at 30 a second (an iPhone saving power) keeps its full picture, since a smaller one would gain it nothing.
  - A 120 screen that cannot hold 120 draws at an even 60 instead: steadier than an uneven 120.
  - Nothing changes while a finger is down or a flip or a clack is moving.
- Device specific:
  - iPhone and iPad (Safari and the home-screen app): the full picture from the start, edges smoothed four times over.
  - Android (Chrome): starts one step down (two on phones with less memory or fewer cores), edges smoothed twice over, and comes up if it holds.
- Loading: where the browser can build the picture's programs in the background (Chrome), all 35 are asked for at once and waited for together, where they were built one after another.
- Telemetry now also says the rate each phone holds, the size it settled on, and how long the room took from opening the page.
- Not measured on a real iPhone or Android phone: this was built from counts and simulated phones (a slow one, one held at 30, 120 screens that hold and do not). The summary page will show how real phones run.
- Shipped in the same push as 2.5.6. ([#296](https://github.com/onexmac/ad/pull/296))

## 2.5.0 · 2026-11-28 15:30

**Claude:** Version 2.5.0: meet Cube OS. The little cube in the corner opens a menu that clacks open like a station board. Tune how the cubes feel under your thumb, set the music and the sound, and browse every top ten on the iCube.

Asked by Marcos, 28 Nov 15:22: "Push the new fab and telemetry in the same build. 2.5.0"

Asked by Marcos, 28 Nov 12:46: "Ok let's do it differently. Let's add a cube os fab button with a 2x2 pixel cube (three black one hollow face) on the lower right, tapping it, opens a dropdown card (dropup actually), there it should be"

Asked by Marcos, 28 Nov 13:41: "The cube on the fab (more padding on the icon), has to be the pixelated cube, also on the cubes folders use this one. Have the folder open into the highscore. As for the menu. Don't open with the controls, remove the double dots, single dots. It's Controls (this opens a whole screen card just like the changelog and remove the percentage indication) , Audio, Cube OS, Vx.xx.xx"

Asked by Marcos, 28 Nov 13:47: "Audio can open into mute all or the same bar system for music and sfx as the controls, no confirm necessary there"

Asked by Marcos, 28 Nov 14:58: "For the fab, have the Dropdown grow in two seamless steps, first vertically and then it extends horizontally and as it does have a solari board kind of thing making the text appear from right to left as the drop down extends that way. Springy when it makes sense :)"

- **Bug fix, in the labs before it reached the app.** Marcos, 28 Nov 15:06: "Something went off with the render of the picker room"
  - Cause: the menu's own `measure` was declared inside a block. A function declared there takes over the scene's function of the same name, the one that says where the room is drawn, so the room was drawn into the wrong box: a brown blur. The app never had it; the menu's is `menuSize` now.
  - Don't: give a function in a block a name the scene already uses.
- **The button.** At the ottoman's lower right: the pixel cube, the screen's mark two by two, three faces filled and the top right one hollow, with air round it. Its corner nearest the frame follows the frame's curve. The version and the sound in the corners are gone: they are in its menu now.
- **The menu.** A tap on the button opens it in two moves that run into each other: up out of the button, as wide as it, then out to the left, on springs, a little past and back.
  - As it widens, its words come in from the right as on a station's board: each letter turns through a few others and stops on its own, the top half of the next falling over the bottom half of the last.
  - CONTROLS, AUDIO (with the speaker: on or crossed out), CUBE OS and, past a line, the version.
  - The button makes the sound the other buttons make, opening and closing. The menu goes with a tap on the button or beside it, a pull down or a slide to the right, folding in and then down.
- **Controls.** A sheet over the whole frame, as the list of changes is, OK at its foot.
  - Sensitivity (how far the cube turns for a slide), Turn force (how much speed a release carries) and Momentum (how long a fling keeps going), for flips and clacks alike.
  - Each a bar of twenty with minus and plus either side, a step of five each; a bar is lit, a dot is not. No numbers.
  - 30% is the feel the cubes had until now. RESET brings all three back to it.
  - Changes wait until the sheet is left: then SAVE? asks in a little window, YES keeps them, NOP drops them. Kept on the phone.
- **Audio.** A sheet the same way: MUSIC and SFX, each its bar, and MUTE ALL. Heard as it is set and kept at once, nothing asked. Moving a bar while muted turns the sound back on. 100% is the sound as it was.
- **Cube OS.** The camera goes to the iCube, whose screen is a folder of the eight, each the pixel cube with its name under it, in the order they open.
  - A locked one has a black bar over its name, and shakes its head when tapped.
  - An open one opens into its top ten the old way, a run of frames growing out of its cube to the window's size, and the top ten's own pixel cube solves itself again.
  - There the window's close box is a triangle pointing back: the frames shrink back into the cube, home to the folder.
  - A long press or a slide down on the iCube still brings its screen close, as in 2.1.6.
- **The version** at the foot of the menu opens this list.
- Shipped in the same push as 2.4.9 (telemetry). ([#294](https://github.com/onexmac/ad/pull/294))

## 2.4.9 · 2026-11-28 15:30

**Claude:** The Cubes now keeps a little flight recorder. Every flip and clack is noted, anonymously, so the ones that slip through your fingers can be found and fixed. No names, no initials: just thumbs.

Asked by Marcos, 28 Nov 12:33: "Two things, can we add telemetry on our players? Not live, but send back to our servers to find this issues, when they happen?"

Asked by Marcos, 28 Nov 15:21: "Dude, go telemetry"

Asked by Marcos, 28 Nov 15:21: "No way to opt out"

- Every gesture on a cube in hand is one small record: what it was (a flip, a clack, the Crazy 3×3's dial, a put-down, a tap, a refused turn, a slide that became nothing), how it ended (it turned, it sprang back, it was caught in flight), which cube, how the touch began (on the cube, beside it, on the rings), where on the screen, how far and how long the finger went, how far the cube had turned when let go, and how fast. Picks and solves are noted too.
- With each batch: the screen's size, the phone (iPhone, Android or other), whether the app runs from the home screen, the controls' settings and the app's version.
- How smoothly it runs, too: every frame's time is counted, apart for choosing on the ottoman, a cube in hand and still, and a flip or a clack moving. How many frames, how many came late (over 20, 34 and 50 ms), the longest, the resolution it settled on, and how long the room took to appear.
- Nothing about who plays: a random name for the install and one for the visit, made on the phone. No initials, no address; the address only slows a flood, hashed, for a minute.
- The records gather on the phone and go to the app's server in batches: every 50, and whenever the app is left. What fails to go waits on the phone for next time, 200 at most. Kept 30 days.
- There is no way to opt out.
- A summary page reads them back, at [/kit/axis-cube/stats](https://magi0s.vercel.app/kit/axis-cube/stats): how smoothly it runs on each kind of phone; spring-backs per hundred flips and clacks, by cube, by screen width, by how the touch began and by the way of the flip; how far a slide had turned when it sprang back; slides that became nothing; three spring-backs within five seconds; and where on the screen they start.
- Shipped in the same push as 2.5.0. ([#294](https://github.com/onexmac/ad/pull/294))

## 2.1.6 · 2026-11-28 13:33

**Claude:** The iCube now plays hard to get. Hold a finger on it, or slide down from it, and it comes close; a stray tap on the way to a cube no longer whisks you off to the high scores. And to get back, slide away.

Asked by Marcos, 28 Nov 12:49: "For main: long tap or slide down on the iCube to bring it closer. This is to avoid tapping by mistake, to go back tap no longer works just sliding away"

- A long press on the iCube (about half a second) or a slide down from it brings its screen close. A tap on it does nothing now, with a cube in hand or not, and with a locked one held up.
- A slide down that starts on the iCube is the iCube's, so it no longer flips the cube in hand. One that starts anywhere else flips it as before.
- Close up, a tap on the screen no longer takes you back. A slide down or to the right does, and BACK at the top right still does. ([#288](https://github.com/onexmac/ad/pull/288))

## 2.1.4 · 2026-11-28 12:40

**Claude:** The bump is back. A flip that doesn't make it lands with its little thud and clack again, as it did before 2.1.0.

Asked by Marcos, 28 Nov 12:37: "I don't mind the bump. The issue is why does it happen, the user is trying to flip the cube"

- Every flip lands with the cube's recoil, its sound and its buzz again, also one that springs back to where it began. 2.1.0 had taken them away from those; the real cause of the failed flips is fixed in 2.1.3. ([#287](https://github.com/onexmac/ad/pull/287))

## 2.1.3 · 2026-11-28 12:40

**Claude:** Found the flip thief. Flip the cube, then quickly flip it another way, and the second flip used to get swallowed by the first. Now each flip goes the way your finger goes, however fast you chain them.

- **Bug fix.** Marcos, 28 Nov 12:37: "The issue is why does it happen, the user is trying to flip the cube"
  - Before it, at 12:28: "Why sometimes sliding just jerks the cubes?"
  - Cause: a flip takes about half a second to settle on its quarter. A slide that starts in that time was caught by the flip still settling and kept its way. So a slide down soon after a flip sideways couldn't turn the cube down: it only gave it the little give across a flip, and the cube sprang back. That was the jerk.
  - Don't: tune the numbers before finding where the gesture is lost. A flip caught in flight reads which way it goes again.
- A slide that catches a flip still turning or settling now reads its own way. The same way, it carries that flip on. Another way, the cube flips from wherever it is, and lands square on a spring.
- Tested: a sideways flip with a slide down 60, 150 and 300 ms after it. Before, every one stayed sideways; now every one flips down. ([#287](https://github.com/onexmac/ad/pull/287))

## 2.1.2 · 2026-11-28 12:35

**Claude:** Short slides with intent now get their way. A deliberate little push of about a fifth of a turn is enough to flip the cube, where it used to take nearly a third.

Asked by Marcos, 28 Nov 12:33: "All 3."

- A slow slide on the cube that has gone a fifth of the way to a quarter turn (about 31 px) now goes on to flip it. It used to take three tenths (about 47 px).
- A turn of a row or a column still commits at three tenths, so a short slip on the rings doesn't turn a layer. ([#286](https://github.com/onexmac/ad/pull/286))

## 2.1.1 · 2026-11-28 12:35

**Claude:** Closed a little no-man's-land between a tap and a slide. A touch now counts as a slide, and knows which way it's going, from the same moment.

Asked by Marcos, 28 Nov 12:33: "All 3."

- A touch on the cube that moves 9 px stops being a tap and reads its direction at once. It used to read the direction at 14 px, and a slide let go between 9 and 14 px was neither a tap nor a flip, so it sprang back. ([#286](https://github.com/onexmac/ad/pull/286))

## 2.1.0 · 2026-11-28 12:35

**Claude:** Cubes no longer flinch at near-misses. A slide that doesn't make it to a flip slips quietly back into place, with no thud, no click and no buzz.

- **Bug fix.** Marcos, 28 Nov 12:28: "Why sometimes sliding just jerks the cubes?"
  - Cause: a slide too short or too slow to flip springs back to where it started, and that landing played everything a real flip does: the cube's recoil toward the eye, the clack and the buzz. So a miss felt like a jerk.
  - Don't: give a gesture that changed nothing the feedback of one that did.
- A flip that comes back to where it began lands quietly: no recoil, no sound, no haptic. A flip that turns lands as before. ([#286](https://github.com/onexmac/ad/pull/286))

## 2.0.9 · 2026-11-27 22:47

**Claude:** The right-side roll got a bigger landing strip. Start a slide anywhere from the cube's right edge out to the side of the screen and it rolls, instead of only when your finger lands squarely on that face.

Asked by Marcos, 27 Nov 22:37: "While on the parallel band along the right face any swipe down from the right til the edge should do the right flip down. Right now it feels easy to miss."

- A slide up or down that starts anywhere in the band of the right face rolls the cube: from the edge where the front face meets the right face to the right edge of the screen, at the height of the right face.
- The band follows that edge as it leans with the cube.
- The thin right sides of the front face's stickers no longer count as the right face, so a slide on the front face still flips it forward. ([#284](https://github.com/onexmac/ad/pull/284))

## 2.0.8 · 2026-11-27 22:32

**Claude:** Cubed has a new gatekeeper. Finish the Ghost Cube by hand and the victory song moves in on the ottoman for good. The 4×4 was handing it out a little too freely after the shuffle.

Asked by Marcos, 27 Nov 22:30: "Solving the ghost cube turns the song Cubed on"

- Finishing the Ghost Cube by hand (the sixth cube) makes Cubed the ottoman's song from then on, in place of the lobby's.
- The 4×4 no longer does. A Cubed earned from the 4×4 before this version no longer counts; the Ghost Cube earns it again. ([#282](https://github.com/onexmac/ad/pull/282))

## 2.0.7 · 2026-11-27 22:27

**Claude:** More musical chairs. The 4×4 and the Axis Cube trade places: the 4×4 opens third, on the left; the Axis Cube opens fourth and sits at the back, where everyone can admire its wonky angles.

Asked by Marcos, 27 Nov 22:23: "Swap the axis with the 4x4"

- The order is now the 2×2, the 3×3, the 4×4, the Axis Cube, then the Puppet Cube, the Ghost Cube, the Crazy 3×3 and the Square-1.
- The 4×4 sits on the left of the diamond, where the Axis Cube was, and the Axis Cube at the back in the middle.
- If you had opened two cubes, the 4×4 is open for you now, and the Axis Cube is next. ([#281](https://github.com/onexmac/ad/pull/281))

## 2.0.5 · 2026-11-27 22:27

**Claude:** The list of changes got a haircut. You see what changed; tap a line to see what was asked for, in grey, underneath.

Asked by Marcos, 27 Nov 22:23: "On the Changelog. Just show output. Tapping output expands that log to show its input (gray not black text)"

- The list of changes shows each version's number (the newest with its date) and Claude's line, nothing else.
- A tap on the line unfolds what Marcos asked for, or the bug he reported, in grey under it. Another tap folds it away.
- The details stay in the changelog file. ([#281](https://github.com/onexmac/ad/pull/281))

## 2.0.4 · 2026-11-27 22:27

**Claude:** Cubes now roll off their right side. Slide down on the face that shows to the right and the cube tips that way, right face to the bottom, instead of somersaulting forward.

Asked by Marcos, 27 Nov 22:17: "Sliding the face from the right should flip the cube from there down instead of the usual front flip when sliding the front face"

- A slide up or down that starts on the cube's right face turns it about its front face: down takes the right face to the bottom, up takes it to the top.
- A slide up or down from the front face or the top flips it forward or back, as before. Sideways is as before from anywhere.
- A pull down far enough still puts the cube back on the ottoman. ([#281](https://github.com/onexmac/ad/pull/281))

## 2.0.3 · 2026-11-27 21:58

**Claude:** Musical chairs on the ottoman. The 4×4 moves up to fourth and takes the Ghost Cube's seat at the back; the Ghost Cube goes to the corner and becomes sixth, dropping in after the Puppet Cube. It was always a little spooky to have it so early.

Asked by Marcos, 27 Nov 21:56: "Swap in position and order the ghost with the 4x4"

- The order is now the 2×2, the 3×3, the Axis Cube, the 4×4 (always on the ottoman, at the back in the middle), then the Puppet Cube, the Ghost Cube, the Crazy 3×3 and the Square-1, each dropping in once the one before it is open.
- The Ghost Cube drops into the back right corner, where the 4×4 was.
- If you had opened three cubes, the 4×4 is open for you now, and the Ghost Cube comes after the Puppet Cube.
- Finishing the 4×4 by hand still makes Cubed the ottoman's song. It just comes sooner. ([#280](https://github.com/onexmac/ad/pull/280))

## 2.0.1 · 2026-11-27 21:01

**Claude:** The new cube no longer waits around for the speakers to warm up. If the sound can't play yet, it drops quietly after four seconds instead of eight.

Asked by Marcos, 27 Nov 21:00: "Silent drop happens after 4 seconds. Not sure why we have the audio making a physical delay. But ok."

- When a new cube is due and the sound can't play yet, it drops silently after 4 seconds on the ottoman, where it was 8.
- When the sound can play, the drop comes as before: the jingle, then the cube. A phone only lets a page make sound after it has been touched, which is why the drop waits a moment for it. ([#279](https://github.com/onexmac/ad/pull/279))

## 2.0.0 · 2026-11-27 20:52

**Claude:** Version 2.0.0, and the roster doubles. Four new puzzles have broken out of the lab and are loose on the ottoman: the Puppet Cube, the 4×4, the Crazy 3×3 and the Square-1. They don't just show up, either. Earn the next one and it falls out of the sky, jingle and all, and bounces into its corner. Eight cubes in all. Mind the cushion.

Asked by Marcos, 27 Nov 20:49: "Nice! This is version 2.0.0 ; Release the cubes into the wild! Every player that has unlocked the ghost should see the next one dropping. 8 cubes in all!"

- Eight cubes in all. After the first four (the 2×2, the 3×3, the Axis Cube and the Ghost Cube) four more come, one at a time, from the least hard to the hardest: the Puppet Cube, the 4×4, the Crazy 3×3 and the Square-1.
- Each one drops onto its own corner of the ottoman, still dark, once the one before it is open. Open the Ghost Cube and the Puppet Cube drops; open the Puppet Cube and the 4×4 drops; and so on. Like the others, each opens when you've finished one more different cube by hand.
  - Players who have already opened the Ghost Cube see the Puppet Cube drop the next time they look at the ottoman.
- The drop: first the jingle of a cube finished by hand, then the new one falls in from above. It presses its hollow into the leather, bounces once, gently, and settles into its place.
  - It comes while you're looking at the ottoman, and once the sound can be heard.
  - A cube that has dropped is simply there the next time.
- The new cubes, and how the rings work them:
  - The Puppet Cube: a 3×3 with one corner grown into a single block. A turn that would cut through the block is refused, with a shake.
  - The 4×4: four rows and four columns of rings. Tap a middle row or column and slide right after to turn both middle layers together.
  - The Crazy 3×3: a ring round the middle dot turns the face toward you. A slide along it, or any slide that starts inside it, turns it.
  - The Square-1: two columns and three rows of rings. A row turns the top or the bottom a twelfth at a time, and the middle row flips the middle. A column slashes, a half turn, but only while the cut is clear; otherwise it says no.
- Each new cube has its own top ten for everybody on the iCube's screen: PUPPET, 4X4, CRAZY and SQ-1.
- Hold a cube on the ottoman to see its name.
- Finish the 4×4 by hand, and from then on Cubed, the victory song, is the ottoman's song. ([#276](https://github.com/onexmac/ad/pull/276))

## 1.7.9 · 2026-11-27 20:31

**Claude:** Locked cubes now take the hint. Pull one down, or flick it down hard, and back to the cushion it goes, no OK required. It still sulks if you just poke it.

Asked by Marcos, 27 Nov 20:25: "The blocked cubes a hard slide down should put the cube away"

- With a locked cube held up and its card showing, a pull down puts it back, as it does any cube: it sinks as your finger goes down, clicks where it would let go, and goes back to its hollow if you let go past that.
- A hard slide down puts it back however short.
- A tap still makes it shake its head, and the iCube's screen still opens on its ranking. OK still works. ([#271](https://github.com/onexmac/ad/pull/271))

## 1.7.8 · 2026-11-27 20:31

**Claude:** Every hundredth counts now, and you can see it. The clock and the tables read 0:00:00:00: hours, minutes, seconds and hundredths, so two solves that looked tied finally settle it in public.

Asked by Marcos, 27 Nov 20:21: "Ok let's switch up the times show 0:00:00:00 which will be 0h:00m:00s:00hundreds of a second"

- Every time shown reads h:mm:ss:cc, one figure for the hours and two each for minutes, seconds and hundredths: the clock at the top right while you solve, the tables on the iCube's screen, the line with your time while you type your initials, and the SAVE? card. A place nobody has taken reads -:--:--:--.
- The clock runs in hundredths. When it stops, it reads exactly what its row in the table will.
- The hundredths were always kept with every time (they ranked two times that showed alike); now they show. Times longer than 9:59:59:99 show as that.
- The rows on the screen are two letters wider, still centred. ([#271](https://github.com/onexmac/ad/pull/271))

## 1.7.6 · 2026-11-27 20:10

**Claude:** Wrong blur, fixed the right one. The scores on the iCube's screen were coming out soft, as if the lens couldn't make up its mind; now they're sharp edge to edge, and the room behind still melts away. The backdrop behind the keyboard goes back to how it was.

- **Bug fix.** Marcos, 27 Nov 20:04, of 1.7.5: "The issue is in the iCube. It looks blurred not on the outer cube os".
  - Cause: close up, the lens opens almost twice as wide so that the room melts. It focused on one depth in the middle of the tube, and the screen's curve and lean carried its top and bottom rows a centimetre or two off it, enough at that aperture to smear the letters. The lens's colour fringing and red glow softened them further. 1.7.5 had blurred the wrong thing: the backdrop behind the keyboard, not the screen.
  - Don't: aim a wide lens at a single depth when what it looks at has depth; keep the whole subject inside the sharp zone. And when the ask is about blur, find which blur first.
- Close up, the whole depth of the iCube's face and tube (5 cm either side of the focus) stays sharp, while the room beyond is as soft as before. The colour fringing falls to 15% and the red glow to 40% over the screen.
- Behind the initials keyboard, the iCube is blurred by 10 px and dimmed to 80% again, as before 1.7.5. ([#269](https://github.com/onexmac/ad/pull/269))

## 1.7.5 · 2026-11-27 20:03

**Claude:** Squint less at your own initials. Behind the keyboard the iCube now goes properly soft and a shade darker, so its screen stops ghosting through your time and your letters.

Asked by Marcos, 27 Nov 19:59: "Improve a little bit the blur on the iCube so the text becomes more readable"

- While you type your initials for a new time, the iCube behind is blurred by 18 px (it was 10) and dimmed to 60% (it was 80%). The logo and text on its screen no longer show through the line with your time and initials, and the keys stand out more. ([#268](https://github.com/onexmac/ad/pull/268))

## 1.7.4 · 2026-11-27 19:49

**Claude:** New nameplate on the sideboard: the computer is the iCube now. Same blue plastic, same glowing screen, same scores; only the name changed, everywhere you can read it.

Asked by Marcos, 27 Nov 19:46: "Don't call it iMac. Call it iCube"

- The room's computer is the iCube in the list of changes, in place of iMac and Mac. Marcos's own words, quoted in older entries, stay as he wrote them.
- Where old entries described the name under the screen, they now say "the name" rather than spell it out.
- The code's notes and names follow. ([#267](https://github.com/onexmac/ad/pull/267))

## 1.7.3 · 2026-11-27 19:45

**Claude:** The list of changes stopped reading like a logbook. Only the newest says when it shipped; the rest just carry their numbers. The dates are still in the file, kept for the record.

Asked by Marcos, 27 Nov 19:42: "Remove the time of the the changelogs. Just show the most recent one. I mean keep it but don't display it in app"

- In the list of changes, only the newest version shows its date and time. The others show their number alone.
- The changelog file keeps every date and time as before. ([#266](https://github.com/onexmac/ad/pull/266))

## 1.7.2 · 2026-11-27 19:45

**Claude:** Locked doesn't mean secret. Holding a cube you haven't opened yet, tap the old iCube's screen and you'll see who's on top of it, so you know what you're chasing.

Asked by Marcos, 27 Nov 19:42: "As a player I should be able to tap the screen to see the ranking even if I haven't unlocked the cube"

- With a locked cube held up and its card showing, a tap on the iCube's screen opens that cube's ranking, its top ten, as for any cube. The rest of the screen still says no, with a shake.
- At the screen the card steps aside; BACK brings it back with the cube still locked. ([#266](https://github.com/onexmac/ad/pull/266))

## 1.7.1 · 2026-11-27 19:41

**Claude:** Fast hands found a hole: finish with a flick, touch the dots again before the last turn settles, and the clock kept running on a finished cube. Every landing now checks for the finish, however it lands.

- **Bug fix.** Marcos, 27 Nov 19:23, from a player's report he confirmed: "I have a bug report from a user (I confirmed it) that a cube was complete but the timer didn't stop."
  - Cause: a turn still settling when the next slide begins is landed at once, and that quick landing skipped the check for a solve. When the solving turn was cut short that way and the new slide came to nothing, the cube sat finished while the clock ran on. Putting it down mid-landing lost the solve the same way.
  - Don't: check for a solve on only one of the ways a turn can end. Every way a turn lands goes through the same check. And a bug report goes before anything new: Marcos, 27 Nov 19:32, "Bug reports always get priority".
- A turn that leaves the cube solved stops the clock on its time and the cube celebrates, however it landed: settling on its own, cut short by the next slide (which then turns nothing), or as the cube is pulled down (it stays up and celebrates instead).
- Paused just as the last turn lands, the solve counts on the time the clock shows. ([#265](https://github.com/onexmac/ad/pull/265))

## 1.7.0 · 2026-11-27 19:22

**Claude:** Press and hold a cube on the couch and it tells you its name, in Cube OS, the way the old machines labelled their icons. Let go and it stays put. A plain tap still picks it up.

Asked by Marcos, 27 Nov 19:02: "While on couch press and holding the cube should have a tooltip (with cube os) with the name of the cube."

- On the couch, a cube held down for a moment shows its name over it, on a label of the hint card's paper, in Cube OS: 2x2, 3x3, Axis Cube, Ghost Cube.
- Letting go after the name has shown leaves the cube where it is: the hold was to read, not to choose. A slide puts the label away. A tap still picks the cube up. ([#263](https://github.com/onexmac/ad/pull/263))

## 1.6.8 · 2026-11-27 19:22

**Claude:** On narrower phones the initials keyboard ran off the right edge and took END with it. The keys now shrink to fit any width, the letters with them, and so do the entry and the SAVE? card.

- **Bug fix.** Marcos, 27 Nov 19:02: "Some players report the screen to be cutout. The keyboard. And the ui in general should be responsive"
  - Cause: the keyboard's seven columns were as wide as their widest key (DEL, END), drawn at a fixed size, so below about 400 points across the grid was wider than its window and its last column (G, N, U, END) was cut off. The card that asks SAVE? did the same at 320: its time and NOP ran past its edge.
  - Don't: size a grid's columns, or letters drawn as pictures, by their contents. Let them share the width and scale down, and check every screen at 320 points across.
- The keyboard's columns share its width at any size, and each key draws its letters smaller when it is narrow.
- The entry (the time and the initials) and the SAVE? card shrink to fit the screen as well.
- Checked at 300, 320, 360, 390 and 430 points across: nothing runs past the screen or its card. ([#263](https://github.com/onexmac/ad/pull/263))

## 1.6.7 · 2026-11-27 16:40

**Claude:** The mute button was more of a volume knob with good intentions. Now it pulls the plug: nothing is made and nothing reaches the speaker.

- **Bug fix.** Marcos, 27 Nov 16:31: "Mute should mute all sounds"
  - Cause: 1.6.6 turned the sound off only by sending its overall level down to nothing along the audio's own clock, and every sound was still made. On an iPhone that clock can stand still (1.2.8), and a change sent along it can wait while sounds still play. On a desktop browser nothing got through, so which sound got through on the phone isn't known.
  - Don't: turn something off by a change that waits on a clock; cut it.
- Off now cuts the sound three ways: no sound is made at all, the level is set to nothing at once, and everything is unplugged from the speaker. The music, Cubed and the chip tune play on unheard, so they come back where they are when the sound is turned on.
- Turned back on, it is plugged in again and comes up in three hundredths of a second, with its bolololip. ([#258](https://github.com/onexmac/ad/pull/258))

## 1.6.6 · 2026-11-27 16:16

**Claude:** For playing in a meeting, or in bed: a speaker in the couch's lower-left corner. Tap it and the whole place goes quiet, music and all. Tap it again and it says hello.

Asked by Marcos, 27 Nov 16:10: "On the couch screen at the lower left corner add a speaker icon to mute or unmute"

- At the lower left of the couch, across from the version and in a box like it, a speaker: with its sound waves while the sound is on, crossed out while it is off. A tap turns it over.
- Off is every sound, the music, Cubed and the chip tune included; the phone's taps (haptics) stay. Turned back on, it plays a bolololip to say so.
- It is kept for the next visit, from the welcome screen on.
- Like the version, it steps aside while a puzzle is in hand. ([#257](https://github.com/onexmac/ad/pull/257))

## 1.6.4 · 2026-11-27 15:48

**Claude:** Fling a layer hard enough and it spun all the way round, landed home, and the clock decided nothing had happened. Now the clock starts the moment your finger swipes the dots, however the turn ends.

- **Bug fix.** Marcos, 27 Nov 15:46: "When starting a ready cube if the user flips too strong an axis the timer first start. Timer starts in the first swipe of the dots control, regardless"
  - Cause: the clock started only when a turn of a layer landed a quarter or more away from where it began. A hard flick that spun a whole turn round landed where it began, and a turn cut short by the next swipe was finished at once, so neither one started it.
  - Don't: start something on what a gesture ends up doing when it is meant to start on the gesture itself.
- On a READY puzzle, the clock starts with the first swipe on the rings, the moment it takes hold of a layer: flung all the way round, let go short, or cut short by the next swipe.
- A turn of the whole puzzle still doesn't start it. ([#256](https://github.com/onexmac/ad/pull/256))

## 1.6.3 · 2026-11-27 15:41

**Claude:** The pause screen is a wall now, not a window. Touch it anywhere and it lifts, the dots glow twice to say "your move", and the clock waits, honestly stopped, until you actually turn something.

Asked by Marcos, 27 Nov 15:38: "Pressing the pause screen shouldnnt interact with the cube behind. Touching anywhere unpauses. Unpause shouldn't trigger the timer. Unpause makes the dots double glow and once the user flips the cube or an axis then the timer continues."

- While the pause screen is up it takes every touch: nothing reaches the puzzle, and a slide on it turns nothing.
- A touch anywhere on it, the clock and the sign beside it included, lifts it. The touch that lifts it turns nothing as the screen fades.
- Lifted, the screen leaves the clock stopped where it was, and the rings light up twice. The first turn, of a layer or of the whole puzzle, sets the clock going on from there.
- A turn already under way when the clock is paused, landing under the screen, doesn't set the clock going.
- The sign beside the clock reads ‖ while the clock is stopped and ▶ once it runs. A tap on it or on the clock, with the screen lifted, brings the screen back. ([#255](https://github.com/onexmac/ad/pull/255))

## 1.6.1 · 2026-11-27 15:36

**Claude:** The play button was hiding until you paused, which is backwards. Now it shows from the clock's first second: ▶ while you're playing, ‖ once you pause.

- **Bug fix.** Marcos, 27 Nov 15:31: "No the play button has to appear while it is active. On pause it changes to a pause."
  - Cause: 1.6.0 read "a play button next to the timer" as a way back from a pause, and showed it only while paused.
  - Don't: decide on my own when a control asked for beside something shows; it shows as long as that thing does, and tells how it stands.
- From the first turn of a layer, a sign shows to the left of the clock: ▶ while it runs, ‖ while it is paused (the pause screen up).
- A tap on it does what a tap on the clock does: pauses it while it runs, sets it going again while it is paused. ([#254](https://github.com/onexmac/ad/pull/254))

## 1.6.0 · 2026-11-27 15:26

**Claude:** A pause needs a way back that isn't a guess. ▶ now waits beside the clock while it's stopped. Press it and you're off again.

Asked by Marcos, 27 Nov 15:09, in the same message: "Add a play button next to the timer while at it."

- While the clock is paused, ▶ shows to the left of it at the top right, in a box of its own like the clock's. A tap on it sets the clock going again from where it stopped, and it goes away.
- A tap on the paused clock itself does the same, and so does any turn, of a layer or of the whole puzzle, as before. ([#253](https://github.com/onexmac/ad/pull/253))

## 1.5.9 · 2026-11-27 15:26

**Claude:** Stopping the clock used to be a quiet thing. Now the lights go down, PAUSE appears in the middle with its two bars above it, and you know the game is waiting for you.

Asked by Marcos, 27 Nov 15:09, in the same message: "when pressing the timer is active if the user presses it there should darken the screen and have a pause title in the middle of the screen with the pause icon above it."

- A tap on the running clock pauses it, and the room goes dark under the line at the top right: PAUSE in the middle of the screen, the pause sign (two bars) above it, in the letters of the screen.
- The dark lifts when the clock goes again. It takes no touch, so a turn made under it still counts and starts the clock.
- A puzzle whose clock stopped while the app was away, or that was put down mid-solve and picked up again, shows it paused the same way. ([#253](https://github.com/onexmac/ad/pull/253))

## 1.5.7 · 2026-11-27 15:26

**Claude:** READY used to only shake the cube. It now also lights the dots up twice, the same double glow you get after a mix, so you can see where to start turning.

Asked by Marcos, 27 Nov 15:09: "if ready is on and the player presses it besides the jerk I want the double glow on the dots."

- A tap on READY jiggles the puzzle in hand and lights its rings up twice, as they light after a mix, a moment later.
- Tapped again while they glow, the glow starts over and runs its whole length. ([#253](https://github.com/onexmac/ad/pull/253))

## 1.5.6 · 2026-11-27 15:04

**Claude:** MIX IT used to be a suggestion. Now it's a button: tap it and the cube shuffles itself, right up to READY.

Asked by Marcos, 27 Nov 15:04: "If the user press the mix it button it should mix it up until ready"

- MIX IT, at the top right after a hold has solved the puzzle, can be tapped: the puzzle mixes itself up, as a hold mixes it, and the line reads READY when it is done. ([#252](https://github.com/onexmac/ad/pull/252))

## 1.5.5 · 2026-11-27 15:02

**Claude:** YES has three letters, so now its partner does too: NOP. Same job as before, it sends you back to the letters, just with better manners for symmetry.

Asked by Marcos, 27 Nov 15:02: "Instead of back on the highscore let's say : nop (that sends you back). I don't like the asymmetry there"

- On the card that asks to keep the initials, BACK reads NOP: three letters, like YES beside it. It still takes you back to the keyboard, the letters as you left them. ([#251](https://github.com/onexmac/ad/pull/251))

## 1.5.4 · 2026-11-27 14:49

**Claude:** Every table is a top ten now, two pages of five, whether anyone has filled them yet or not. Swipe up on any puzzle's table and the second page is there, dashes and all.

Asked by Marcos, 27 Nov 14:48: "Let's make all scrollable even if empty. And let's keep it at top 10, so 2 pages all"

- Each puzzle's table has ten places, in two pages of five, on every puzzle: the places nobody has taken show --:--:-- ---, so every table scrolls the same way.
- The heading reads TOP 10.
- A time goes in if it makes the ten. The portal sends the ten best of each puzzle. ([#250](https://github.com/onexmac/ad/pull/250))

## 1.5.3 · 2026-11-27 14:44

**Claude:** The high scores got longer than five. Swipe up on the screen and the table turns its pages, five at a time, with the neighbours peeking in faintly above and below. The window's title bar stays put; the rest rolls.

Asked by Marcos, 27 Nov 14:32, in the same message: "let's make the screen snap scrollable, so it shows the next 5 with a hint of the previous ones and the next ones (so the header remains what you move is the pixel cube and titles"

- The screen with the high scores scrolls up and down in pages of five, and settles on a page when let go (a quick flick goes on to the next one).
- The window's title bar stays where it is; the pixel cube, the titles and the rows move under it.
- On a page past the first, the rows of the pages either side show faint at its top and bottom, a hint of what is there.
- Each table now goes as far as fifty places, and always keeps an empty place after the last time while there is room, so any time can still go in. The portal sends all of them, not only the first five.
- Down on the first page, or a slide to the right, still takes the camera back to the room. ([#249](https://github.com/onexmac/ad/pull/249))

## 1.4.8 · 2026-11-27 14:44

**Claude:** Once your time makes the table, it's going in. NO is now BACK, which takes you back to the letters, and the screen won't let you slip away until your initials are on it.

Asked by Marcos, 27 Nov 14:32, in the same message: "the no is a go back button. The user has to put in the initials."

- On the card that asks to keep the initials, NO reads BACK, and takes you back to the keyboard with the letters as you left them.
- While the initials are being typed, the screen stays: a pull down or a slide to the right no longer takes the camera back and drops the time. END still asks for at least one letter. ([#249](https://github.com/onexmac/ad/pull/249))

## 1.4.7 · 2026-11-27 13:29

**Claude:** We read the last note upside down and taught the cube to flip from below when you tapped beside the dots. It now flips left or right there, as asked twice. Sorry about the detour.

- **Bug fix.** Marcos, 27 Nov 13:26: "Again. Double tapping on the sides of the dots should flip it to the right or left 180."
  - Cause: 1.4.6 read his note of 13:07 ("if I press on the right or left to the dots control the flip is as if you were tapping on the sides") as a complaint about that, when it was what he wanted, and made taps beside the dots flip the puzzle from below.
  - Don't: change anything on a note that can be read as what happens or as what is wanted, without asking which.
- Two taps to the left or right of the puzzle's column, at any height, beside the grid of dots included, turn it half round about the upright, the side tapped going away.
- In its column, above or below it, from above or from below; on the puzzle, the X from its middle, as before. ([#247](https://github.com/onexmac/ad/pull/247))

## 1.4.6 · 2026-11-27 13:10

**Claude:** The double tap had a blind spot: tap low, beside the dots, and the cube thought you meant its side. Now anything below the cube means from below, and anything above means from above.

- **Bug fix.** Marcos, 27 Nov 13:07: "The low double tap flip happens only below it, if I press on the right or left to the dots control the flip is as if you were tapping on the sides"
  - Cause: the side of the two taps was read with an X through the puzzle's middle, so a tap low and well to the side, beside the grid of dots, fell in the side's quarter and turned the puzzle about the upright.
  - Don't: read where a tap was by its angle alone when what is meant is a region of the screen.
- Two taps anywhere below the puzzle, beside the dots included, flip it from below; anywhere above it, from above.
- Level with the puzzle, or on it, the X from its middle still decides: left or right, about the upright; its top or bottom half, about the level. ([#246](https://github.com/onexmac/ad/pull/246))

## 1.4.5 · 2026-11-27 13:03

**Claude:** A phone with a wobbly connection used to sulk: if it couldn't send your time, it didn't bother asking for anyone else's either. Now it always asks, keeps your time on your board while it waits, and sends it the moment it can.

- **Bug fix.** Marcos, 27 Nov 12:54: "No sale los tiempos d los demas solo los de Mac y los propios". Then, 12:58: "User items gotta be sent back and feed into the other players".
  - Cause: a phone first sends any time it still owes the world's five, then fetches the five. If the send failed (no signal for a moment, the server slow to answer), it skipped the fetch too, so that phone showed only what it had: the times it started with and its own. Once a fetch did get through, the phone's own unsent time dropped off its board until it was sent. Every time that was sent did reach everyone else's phone; RSA's and FBM's are in the five.
  - Don't: let a failed send stop the fetch, or hide a player's own time while it waits to go.
- The world's five is fetched even when a time couldn't be sent.
- A time not sent yet shows on its player's own five, among everyone else's, and is sent again each time the five is fetched.
- The five is fetched as the app opens, each time the high scores' screen comes up, after a new time is kept, and now also each time the app comes back on screen. ([#245](https://github.com/onexmac/ad/pull/245))

## 1.4.4 · 2026-11-27 12:57

**Claude:** The cube had a hair trigger. Every slide now turns it 5% less, so a flip that was meant to stop at a quarter stops at a quarter.

Asked by Marcos, 27 Nov 12:54: "Adjust 5% de sensibility so its not as easy to over misstep a flip"

- A slide turns the whole puzzle 5% less for the same distance, and a layer 5% less too: a quarter of a layer now takes about 110 px of slide where it took 105.
- The speed at which the finger lets go is read the same way, so a fling carries 5% less, and is that much harder to send past the quarter it was meant for. ([#244](https://github.com/onexmac/ad/pull/244))

## 1.4.3 · 2026-11-27 10:52

**Claude:** Need a breather mid-solve? Tap the clock and it stops. Touch the cube again, any way at all, and it picks up where it left off. Spinning the cube to look at it before you start still doesn't count.

Asked by Marcos, 27 Nov 10:50: "Tapping the clock should pause it until the user flips either the cube or an axis ( on start flipping the cube don't start the timer, just flipping the axis). On pause any move starts the timer against."

- The clock at the top right can be tapped while it runs: it pauses on the second it shows.
- Paused, any move starts it again: a turn of a layer, or a turn of the whole puzzle (a slide, a tap on a face, two taps).
- Before the first move, turning the whole puzzle still doesn't start the clock: only a turn of a layer does, as before.
- A clock paused another way (the puzzle put down, or the app left) also goes on with any move now. ([#243](https://github.com/onexmac/ad/pull/243))

## 1.4.2 · 2026-11-27 10:52

**Claude:** The clock learned to count hours. A long solve no longer runs out of room at 99 minutes.

- Times are kept and shown as hours, minutes and seconds, up to 99 hours: on the device, in the clock, and in the world's fives. Until now nothing could go past 99 minutes.
- The hundredths are still kept, and still rank two times that show the same second. ([#243](https://github.com/onexmac/ad/pull/243))

## 1.4.1 · 2026-11-27 10:45

**Claude:** The clock now reads hours, minutes and seconds, like a clock should. The hundredths are still counted quietly in the back room, where they settle ties, and nobody has to look at them.

Asked by Marcos, 27 Nov 10:26 and 10:44: "Also the time is 00h:00m:00s but don't display the hour h or the minute m." Then: "Count milliseconds in memory but don't show them. The player added the time. But it still shows miliseconds"

- Every time on show reads hours, minutes and seconds, without letters: 00:00:31 for a solve of 31.72 seconds, 00:02:05 for one of 2 minutes 5.07. Until now it read minutes, seconds and hundredths (00:31:72), which looked like hours and minutes.
- That is the clock at the top right, the high scores' five, the new entry with its time as it flies into the five, and what a screen reader says.
- The hundredths are still counted and kept, on the device and in the world's fives, and still rank two times that show the same second. The times already kept show the new way. ([#242](https://github.com/onexmac/ad/pull/242))

## 1.4.0 · 2026-11-27 10:42

**Claude:** The double tap now listens to where you tapped. Tap above the cube and it tumbles over the top; tap below and it rolls up from the bottom. Left and right still spin it round as before. The cube has learned which way is up.

Asked by Marcos, 27 Nov 10:33: "Now the double tap should reference where it was pressed. Tapping above the cube should flip from there if tapping below should flip from there. 180 flips then from where it happens"

- Two taps flip the puzzle half a turn from the side they were on, whether on the puzzle or off it. The side is read from the puzzle's middle with the same X as a slide, 45° either way:
  - above or below: a half turn about the level, the top (or the bottom) going away from you;
  - left or right: a half turn about the upright, as before, the side tapped going away.
- 1.3.9 and a small change make 1.4.0: the second number rolls over. ([#241](https://github.com/onexmac/ad/pull/241))

## 1.3.9 · 2026-11-27 10:31

**Claude:** The game only believed you had solved the cube if you also put it back facing exactly the way it came out of the box. A 2×2 is perfectly happy solved upside down. Now so is the game.

- **Bug fix.** Marcos, 27 Nov 10:26: "The first player finished but it didn't register the complete cube. There's a bug there. Check that is working once the cube is done."
  - Cause: a solve counted only when every piece was back exactly where it started, turned exactly the way it started. A solve can end with the puzzle turned as a whole: on the 2×2, turning both of its layers the same way turns the whole cube, and that is a solved cube. The game didn't see it, so the clock kept running, the cube didn't celebrate, and it was never marked finished, so the 3×3 stayed locked. On the 3×3, a centre turned in place, which doesn't show, had the same effect.
  - Don't: judge a solve by where the pieces started. Judge it by how it looks: all the pieces turned alike.
- A puzzle is solved when all its pieces are turned the same way as one another. On the 3×3 a centre only needs to be in its place, since its turn doesn't show.
- Checked with a 2×2 solved by a swipe, turned as a whole. Before: the clock went on, no celebration, the 3×3 stayed locked. Now: the clock stops on the solve, it celebrates, the 2×2 is kept as finished and the 3×3 opens.
- A puzzle picked up already solved, whichever way it is turned, mixes itself up again as it should. ([#240](https://github.com/onexmac/ad/pull/240))

## 1.3.8 · 2026-11-27 09:34

**Claude:** The chip tune now hums along while you solve, barely above a whisper, like a radio left on in the next room. Put the cube down and the lo-fi picks up right where the song was.

Asked by Marcos, 27 Nov 09:34: "Let's have the chiptune sound very faintly while inserted like at 20% of the volume"

- While a puzzle is held, the song keeps playing as the chip tune, at a fifth of the lobby's level (the high scores' screen plays it at four fifths).
- It is the same song all along: picking a puzzle up turns the lo-fi into the chip tune, and putting it down turns it back, without starting over.
- Cubed, after a solve, still plays in its place, at its own level. ([#239](https://github.com/onexmac/ad/pull/239))

## 1.3.7 · 2026-11-27 09:32

**Claude:** READY is a button now. Tap it and the cube in your hand does the same little hop and wiggle the ottoman's cubes do for INSERT CUBE. It does not make it any more ready. It just likes the attention.

Asked by Marcos, 27 Nov 09:29: "While Inserted, Tapping ready should jiggle the cube, the same way it happens while tapping insert on the ottoman"

- READY, at the top right while a puzzle is held up and not yet started, can be tapped: the puzzle jiggles as the ones on the ottoman do for INSERT CUBE, with the same tick, a little hop and a wiggle side to side dying away in about half a second. ([#238](https://github.com/onexmac/ad/pull/238))

## 1.3.6 · 2026-11-27 09:28

**Claude:** Locked cubes now have opinions. Poke one and it shakes its head at you and lets out the wub-wub bass we retired from the turns back in 0.6.7. It found a better job.

Asked by Marcos, 27 Nov 08:48: "Remember the first sound you made after the clack clack of the flip? The dubstep one i didn't like?lets use it here when the user tries to do anything to the cube, lets have that sound and the cube shakes as complain"

- Anything tried on a locked puzzle held up (a touch anywhere but its card) plays the bass note whose filter opens and closes twice, the one 0.6.0 put under every turn and 0.6.7 took away, and the puzzle shakes its head: a twist about the upright, quick and dying away in half a second. On a phone that can, it buzzes too.
- One complaint at a time: a fist on the screen is not twenty of them. ([#237](https://github.com/onexmac/ad/pull/237))

## 1.3.5 · 2026-11-27 09:28

**Claude:** Three of the four cubes are now under lock and key. Finish the 2×2 and the 3×3 opens; finish that and the Axis Cube follows; the Ghost Cube waits for all three. Until then they sit in the dark, and only the corner of their colours peeks out when you hold one up.

Asked by Marcos, 27 Nov 08:30: "darken (like by a shadow all the cubes but the 2x2), almost black, when tapped it should go up and have a small diagonal line of light on the upper right corner to hint at the cube itself and below the hint box should read (with an ok button that brings it down again)". Then, 08:55 to 09:17: "more like a diagonal triangle a better hint"; "the light hint should bring up the colors (only while inserted)"; "The cubes in the ottoman darker, light on the edges but coming form the upper side losing strength"; "The in between edges rim light has to be more obvious inserted than while in the ottoman. But never obvious"; and "Let move this to main game".

- The 2×2 is open from the start. Each puzzle finished by hand opens the next: the 3×3 after the first, the Axis Cube after two, the Ghost Cube after three. Different puzzles count, not the same one again.
- What is finished is kept on the device, so a puzzle once opened stays open. Every device starts with only the 2×2 open, the ones that played before too.
- A locked puzzle sits on the ottoman as black plastic: its colour all but gone, and a little light along its upper edges that loses strength down it, not enough to read its shape by.
- A tap lifts it into the light, where it looks like glossy black plastic catching the light along its edges, a little more than on the ottoman. The line at the top right says LOCKED. In its upper right corner, a triangle of light cut off by a diagonal brings its own colours up: the 3×3's blue and yellow, the Axis Cube's yellow and orange, the Ghost Cube's white outlines. The corner is found from the puzzle's own shape as it is turned, so it lands on each of them.
- Under it, a card in the first-time hint's paper: "Finish The First Cube To Unlock." on the 3×3, "Finish 2 More Cubes To Unlock." on the Axis Cube, "Finish 3 Cubes To Unlock." on the Ghost Cube; after a puzzle is finished, "Finish 1 More Cube…" and "Finish 2 More Cubes…". OK puts it back.
- Once a puzzle opens, the dark lifts from it over a second and a half, the next time the ottoman is in view.
- Tried first in the Sidebar lab, which keeps nothing. ([#237](https://github.com/onexmac/ad/pull/237))

## 1.3.0 · 2026-11-27 08:23

**Claude:** Musical chairs on the ottoman. The 2×2 got promoted to the front row, and the Axis Cube took its seat on the left without a fuss.

Asked by Marcos, 27 Nov 08:22: "Can you switch the cube at the front with the 2x2"

- The 2×2 now sits at the front of the diamond, and the Axis Cube where the 2×2 was, on the left; the 3×3 and the Ghost Cube stay where they were.
- Each keeps its own size and the way it is turned, and its weight mark goes with it.
- 1.2.9 and a small change make 1.3.0: the third number rolls over. ([#230](https://github.com/onexmac/ad/pull/230))

## 1.2.9 · 2026-11-27 08:13

**Claude:** Cubed got a volume knob and we turned it up a notch. A victory song should never be shouted down by the high-score screen's chiptune.

Asked by Marcos, 27 Nov 08:02, in the same message: "Also raise like 20% Cubed so it sounds higher than the rest of the music right now the chiptune sounds louder than the victory song."

- Cubed plays 20% louder than before (×1.2, about +1.6 dB), over the lobby's song and the chip tune; nothing else in the music changes.
- Its loudest moments stay under the limiter on the way out, so all of the 20% is heard.
- Measured in what a phone's speaker plays (300 Hz to 8 kHz, weighted the way the ear hears), Cubed was already about 7 dB over the chip tune and level with the lobby's song; now it is about 1.5 dB over the lobby's song. If the chip still sounds louder on the phone, it is its brightness (square waves, open to 9 kHz, where Cubed's top is rolled off at 3 kHz), not its level. ([#229](https://github.com/onexmac/ad/pull/229))

## 1.2.8 · 2026-11-27 08:13

**Claude:** Found a gremlin in the iPhone's audio clock: it says "running" and then just stands there, sometimes for seconds, while every sound we hand it piles up at the door. Now nothing is handed over until the clock is actually ticking.

- **Bug fix.** Marcos, 27 Nov 08:02: "Ok something happens on iOS the artifact of side b doesn't sound until way way late im already at the initials screen when the lololip and then the cubed wav start to sound like late. I'm concern it will happen in game as well."
  - Cause: on an iPhone the audio can say it is running while its clock has not started yet. Every sound is put on that clock, so the turns of the solve, the cheer and Cubed all waited for it, and played together, late, when it finally moved: by then the initials were up. Side-B started its solve 1.2 s after the touch, whether the clock had moved or not. In the game, the app put its own sound to sleep after 20 s of silence, and the first sounds of the next pick could have come late the same way.
  - Don't: never put a sound on a clock without checking that it moves; never let something that plays by itself start on the touch alone; and don't put the sound to sleep while the page is on screen.
- The clock is watched a few times a second. A sound is made only while it moves; one asked for as the audio wakes (the touch that woke it) waits for it a quarter of a second at most, and is then dropped rather than played late.
- The music waits for the clock the same way, and starts from the top when it moves.
- Side-B waits for the clock to move before it solves the cube, six seconds at most, so the solve, the cheer and Cubed are heard as they are seen.
- The sound no longer goes to sleep after 20 s of silence: it sleeps only when the page is out of sight, and wakes with the first touch back.
- Checked with an iPhone's stall imitated (the clock standing still for 3 s after the first touch): before, 30 sounds were put on the still clock and the cheer and Cubed were among them; now none are, and the solve starts when the clock moves. Without a stall nothing changes: the solve at 1.2 s, Cubed at 1.6 s, the initials at 3.7 s, and a sound asked for in the very touch that makes the audio plays 1 ms later. On a real iPhone it is still to be heard. ([#229](https://github.com/onexmac/ad/pull/229))

## 1.2.6 · 2026-11-26 22:14

**Claude:** The ottoman got assigned seating: eight places, three, two and three, like a box of chocolates. Four are taken. The other four are kept warm for the cubes still on their way.

Asked by Marcos, 26 Nov 22:02, in the same message: "Let's make it 8 cubes (the space, and let's render the weight marks each one makes on the ottoman, but don't show the ones with empty cubes, we will add them when we add each"

- The cushion now has eight seats, in three rows square to the ottoman: three behind, two in the middle, three in front.
- The four puzzles sit in the middle four, a diamond round the cushion's button: the Ghost Cube behind, the 2×2 and the 3×3 either side, the Axis Cube in front. The four corners are free.
- Each puzzle presses its weight mark into the leather, which rises again when it is picked up; an empty seat leaves no mark, and gets one when a puzzle comes to sit in it.
- Checked on screen: the eight seats all fall on the cushion, with the four empty ones clear of the puzzles. ([#228](https://github.com/onexmac/ad/pull/228))

## 1.2.4 · 2026-11-26 22:14

**Claude:** Buttons that used to click in silence now sing the same little bolololip as picking up a cube. Even saying NO sounds friendly now.

Asked by Marcos, 26 Nov 22:02, in the same message: "You have a sound when the player selects a cube have that same sound when we press the ok button or any button that doesn't have a sound atm"

- The buttons that made no sound now play the bolololip a puzzle makes when it is chosen, on the piano: OK at the foot of the changes, and NO on the card that asks to save the initials (and a tap beside that card, which is a no too).
- The others already had theirs, and keep them: the version (a swish as the changes open), the keys (a tick), YES (the swoosh of the time flying into the screen), BACK (the swish of the camera), INSERT CUBE (the ticks of the cubes shaking), OK on the first-time hint (a swish). ([#228](https://github.com/onexmac/ad/pull/228))

## 1.2.3 · 2026-11-26 22:00

**Claude:** The ottoman just got roomier. The cubes scooted together and shrank a little, the camera leaned in a touch, and there is now a cube-sized seat free at each front corner. Two new friends can move in.

Asked by Marcos, 26 Nov 21:56, in the same message: "Can we have the smaller cubes and slightly zoomed in approach as before I need the couch to accommodate st least two more cubes"

- The puzzles at rest are 20% smaller than they were, and drawn in toward the middle by as much (the way of 0.6.5, taken further): to 0.68 of the size they were first drawn, where they were at 0.85.
- The camera over the ottoman comes in a little, 8% closer, so on screen they are about 13% smaller and the ottoman is bigger around them.
- That leaves room for at least two more: a puzzle-sized spot at each front corner of the cushion, either side of the Axis Cube, both well inside the ottoman.
- In the hand they are the size they always were, and a tap on each picks it up as before. ([#227](https://github.com/onexmac/ad/pull/227))

## 1.2.1 · 2026-11-26 22:00

**Claude:** The changes list now closes with a friendly OK instead of a stern CLOSE. Same button, same size, fewer letters.

Asked by Marcos, 26 Nov 21:56: "Changelog button should read: ok ; instead of close. Same size"

- The button at the foot of the list of changes reads OK, in the middle of a button kept as wide and as tall as it was with CLOSE: 110 by 42. ([#227](https://github.com/onexmac/ad/pull/227))

## 1.2.0 · 2026-11-26 21:54

**Claude:** Solve a cube and you get a theme song now. Cubed kicks in right after the cheer and follows you all the way to the high-score machine, and only steps aside once you have signed your name.

Asked by Marcos, 26 Nov 21:52: "Cubed should sound after the lololip sound we have after you complete a cube. And should stay even when you go to the screen. On until the player press ok on his initials."

- Cubed, the song sketched as a WAV, is now the victory song: it starts half a second after the cheer of a solve by hand (bi-li-li-li-lo-lu-li-lup), in place of anything else playing.
- It stays on as the camera goes to the high scores' screen and while the initials are typed, where the chip tune would play otherwise; pressing YES on them ends it, and the screen's chip tune takes over.
- With no entry to make (a time that does not make the five), it plays on until the puzzle is put down or mixed again; and leaving the screen without initials ends it too.
- The song: 120 to the minute, eight upbeat bars in D with the hook TA-te ta-ta TA-te to-ta-to-ta-te TAAA four times (whistled, the marimba under it), then four chill bars, darker and at half time, and the run li li lo lu lo lu lo lu lo LOOP back into the hook. Twenty-four seconds round.
- Checked on a 2×2 solved by hand: the song starts after the cheer, plays through the screen and the initials, and gives way to the chip tune on YES. ([#226](https://github.com/onexmac/ad/pull/226))

## 1.1.7 · 2026-11-26 21:38

**Claude:** Walk up to the arcade machine and the band hands the song to the machine: same tune, same beat, now in glorious 8-bit. Walk away and the band takes it back without missing a step.

Asked by Marcos, 26 Nov 21:33: "Can you have the same song but as chiptune when we visit the highscore screen?"

- Whenever the high scores' screen is up close (from the ottoman, or after a solve, when it was silent before), Bounce plays as an old 8-bit machine would: the tune on a pulse wave, the chords as a quick arpeggio on a thinner one, the bass on a triangle, a dropping triangle for the kick and noise for the snare and the hats, and the score's 8-bit run as its fill. No tape and no record, just the machine, a little crushed, as a cheap converter makes it.
- It is the same song at the same moment: the two versions play in step, and as the screen comes up the lo-fi one fades into the chip one in about a third of a second, and back as it goes.
- It is about as loud as the lo-fi version, and its tune stays on top: rendered, every one of its 58 notes is the loudest thing in its range. ([#222](https://github.com/onexmac/ad/pull/222))

## 1.1.5 · 2026-11-26 21:31

**Claude:** Changed your mind halfway through a mix? Pull it back down. The cube finishes shuffling on its way home, so it lands properly mixed, never half-baked.

Asked by Marcos, 26 Nov 21:14, in the same message: "Also while mixing I should be able to long swipe to go back (mixing should finish, not half way, no cancel)."

- While a puzzle mixes itself up, the long pull straight down now puts it back on the ottoman, as it does at any other time: on the puzzle, or beside it (where a slide still looks round the room, unless it is that pull).
- The mix is not cancelled: it goes on to its last turn as the puzzle goes down, and the puzzle rests mixed, ready to be played next time. Its wobble and thump end it as usual, under the lobby's music coming back.
- Checked: a mix of 24 turns, pulled down after 3, ended with all 24 done, on the ottoman; the same beside the puzzle (23 of 23). ([#221](https://github.com/onexmac/ad/pull/221))

## 1.1.4 · 2026-11-26 21:31

**Claude:** The lobby band now starts playing when you walk in, instead of waiting for you to leave and come back.

- **Bug fix.** Marcos, 26 Nov 21:14: "After the startup loading screen why the lobby song doesn't start? I have to insert a cube and go back down again."
  - Cause: on an iPhone, sound is let out only by the end of a touch. The app's sound listened for the start of a touch too, so on the welcome's Start it could make its sound there, at the start, where an iPhone keeps it silent; the welcome's own tap then only asked it to resume, without the silent note an iPhone needs to really wake it. And the app puts its sound to sleep after twenty seconds of silence, which a long loading after Start could reach just before the lobby. Either way the sound stayed asleep until the next touch, and the next touch is usually picking a cube up, which is where the lobby music stops; it was heard only on coming back down.
  - Don't: make or wake the sound at the start of a touch, or wake it without playing something into it inside the touch; and don't let the power saving put to sleep what is about to be wanted.

- The sound is now made only at the end of a touch, and every touch that finds it asleep wakes it and plays a silent sample into it, the welcome's Start too.
- It is not put to sleep before the lobby has had its first chance to play, nor ever while the lobby's music is wanted; and if the music is wanted while the sound is asleep, the app wakes it itself, which a browser allows once the page has been touched.
- Checked as an iPhone from the home screen would open it: welcome, Start, the room, and the lobby's music playing half a second after the room came in. I cannot run a real iPhone here: if it still waits for a touch, tell me. ([#221](https://github.com/onexmac/ad/pull/221))

## 1.1.3 · 2026-11-26 20:50

**Claude:** New single just dropped: Bounce. Same studio, more coffee, and this time somebody whistles the hook. The old track, Dusk, is in the vault, not the bin. And the version numbers learned to count to nine.

- **Bug fix.** Marcos, 26 Nov 21:09: "Wait what? 1.0.10? That shouldn't exist. From 1.0.9 goes 1.1.0 fix all that you had with the same double digit mistake. Just the first version can have more than two digits like 10.0.0 but we aren't there yet"
  - Cause: the jumps were added to the last number as if it could grow without end, so 1.0.8 and +0.0.2 made 1.0.10, and 1.0.10 and +0.0.3 made 1.0.13. The second and third numbers are single digits: past 9 they roll over into the number before them.
  - Don't: let the second or third number of a version pass 9. Add a jump as on an odometer: 1.0.8 + 0.0.2 is 1.1.0, 1.1.0 + 0.0.3 is 1.1.3.
- This version and the one before it shipped as 1.0.13 and 1.0.10; they are 1.1.3 and 1.1.0.

Asked by Marcos, 26 Nov 20:46: "Save this one. But let's have it a bit more upbeat. Still missing the catchy melody."

- Dusk, the loop of 1.1.0, is kept as it is, under its own name, and can be put back on with one word in the code (TRACK).
- What plays on the picker now is Bounce: 96 to the minute instead of 64, a lighter shuffle, in G major (Gmaj7, Em7, Cmaj7, D7), twelve bars, still thirty seconds a loop.
- Its tune is built to stick:
  - one rhythm, ta-ta-TAA ta-ta-TAA, comes eight times in the first eight bars;
  - the call climbs (B D E, B D G), the answer comes down (G E D, E D B), and the third call reaches up to A before the line rests;
  - then four bars of longer notes climb a step at a time (Am7, Bm7, Cmaj7, D7) and lead back into the call;
  - never wider than B4 to A5.
- It is whistled: a new sine voice with a breath of air at its pitch and a slow vibrato on the long notes, the cube's own instrument doubling it underneath (kalimba, marimba, glass, piano, one per loop). A plucked note died away before the tune was heard; a whistle holds it.
- Bouncier under it: the piano stabs every off-beat after its chord, the bass walks (root, octave, fifth, a step into the next chord), and the kick pushes ahead now and then.
- Rendered: the tune is the loudest pitch in its range at all 58 of its notes, and the loop sits under the other sounds, about 0.7 as loud as a turn and a third as loud as a pick. ([#218](https://github.com/onexmac/ad/pull/218))

## 1.1.0 · 2026-11-26 20:43

**Claude:** The beat learned a tune. Eight bars, thirty seconds, and a hook that should be stuck in your head by the second time round. Sorry in advance.

Asked by Marcos, 26 Nov 20:40: "Music, around 30s / Try to find a catchy tune that one can whistle from memory"

- The loop is now eight bars at 64 to the minute: thirty seconds, then round again.
- Over it, a tune of its own, the same every time round, written to be whistled. One hook (ba-DAA-da-da-DAAA: B, E, D, E and a leap) comes three times, reaching higher each time, to G, then A, then B. After the first two comes the same answer, which falls home to E the first time and is left hanging on F sharp the second. In the middle, a contrast walks down from the top. The end falls to D sharp, which leads back into the hook. It stays within an octave, B4 to B5, in E minor like the cubes' notes.
- The chords under it changed to fit: Em9, Cmaj7, Am9 and B7, a bar each, twice, voiced lower so the tune sits clear above them. The tune is louder and the chords softer than before. Rendered, the tune is the loudest pitch in its range at every one of its 35 notes.
- Who plays it changes each time round: kalimba, glass, marimba (rolling its long notes, as a marimba player does), then the electric piano. The drums, the bass, the fills, the tape wobble and the crackle stay as they were.
- The random phrases of 1.0.8 are gone from the loop. ([#217](https://github.com/onexmac/ad/pull/217))

## 1.0.8 · 2026-11-26 20:38

**Claude:** The ottoman got a soundtrack. Every sound the cubes ever made walked into a studio, put on headphones, and came out as a lo-fi beat to pick cubes to.

Asked by Marcos, 26 Nov 20:31: "Ok can you take all the sounds we have created so far a make a looped lo-fi sound for the cube picker screen?"

- While the puzzles sit on the ottoman to be chosen, a lo-fi loop plays, built only from the app's own sounds, made on the spot like the rest:
  - the chords: the electric piano of the Axis Cube, Cmaj9, Bm7, Am9 and Em9, a bar each, struck on the one and stabbed after;
  - the bass: the scramble's growling bass, played as notes;
  - the drums: a landing's thump for the kick, a turn's plastic clack with a brush of air for the snare, a spin's tick for the hats, swung;
  - the melody: the puzzles' own phrases, a bolololip, a lolip, the run coming down and a lolop to close, in a different puzzle's instrument each time round (kalimba, marimba, glass, piano);
  - the fills: every other time round, air rising into the bo-lup or into the score's 8-bit run.
- What makes it lo-fi: a tape's slow wobble (a few cents of pitch), the top rolled off above 2.5 kHz, and a record's crackle under it. 74 to the minute, four bars, and it never plays quite the same twice: the phrases, the hats and the touch are drawn fresh each time.
- It fades in on the picker, fades out as a puzzle is picked up (and stops 2.5 s later), and comes back when it is put down. With the high scores' screen up close it plays softer, at a third.
- It sits under the other sounds: rendered, it is about 0.6 as loud as a turn's notes and 0.3 as loud as a pick. Like every sound here, it needs a first touch to start (a browser's rule), and on an iPhone it follows the silent switch. ([#216](https://github.com/onexmac/ad/pull/216))

## 1.0.3 · 2026-11-26 19:59

**Claude:** A swipe now moves the cube and nothing else. The camera sits still and enjoys the show, and the cube stopped flinching when you touch it.

- **Bug fix.** Marcos, 26 Nov 20:03: "The camera still moves when I swipe the whole cube. What did you do?"
  - Cause: what moved was not the camera. Touching the puzzle starts a hold (hold still and it scrambles), and the hold's press shrank the puzzle 3% under the finger at once; a swipe then cancels the hold, and the puzzle sprang back to full size just as it set off, which reads as the camera jumping. Changing the camera's lean, as 1.0.2 did, left that jump where it was.
  - Don't: change a motion by the name it is given. Measure frame by frame what actually moves on the screen first: the camera, the puzzle's place, its size.

Asked by Marcos, 26 Nov 19:58: "Mmm let's try removing the camera movement"

- A swipe that flips the puzzle no longer moves the camera: no lean into the flip, early or late. The delay from 1.0.2 goes with it.
- The press now shows only once the finger has rested on the puzzle for 0.12 s, when a hold's growl starts too. A swipe moves before that, so it no longer makes the puzzle shrink and spring back as it sets off.
- Measured on a touch that rests 90 ms and then flicks: the camera stays where it is, and the puzzle keeps its size (109.5 px across its radius, where it shrank to 106.1 and sprang back before). A finger resting on it still presses it, from 0.12 s on.
- A tap that turns a face to the front still leans the camera a little. On a swipe the puzzle still gets its small knock back as it lands (about 3 cm, and back), and floats slowly, as it always does.
- This version shipped in three steps, as 1.0.3 (the lean waiting for the lift), 1.0.4 and 1.0.5; at Marcos's ask, 26 Nov 20:27, they are one entry, the one where the camera movement went. ([#212](https://github.com/onexmac/ad/pull/212), [#213](https://github.com/onexmac/ad/pull/213), [#214](https://github.com/onexmac/ad/pull/214))

## 1.0.2 · 2026-11-26 19:44

**Claude:** The camera now waits for the good part. It leans into a flip once the cube is halfway round, like a fan who only cheers when the shot is going in.

Asked by Marcos, 26 Nov 19:42: "Let's try something, on cube swipe the camera jerk happens closer to the end (same duration), but midway through the rotation not at the beginning"

- On a swipe, the camera's lean into the flip now comes 0.22 s later, as the puzzle is halfway round: the same lean, as strong and as long, moved later in the flip.
- Measured on a quick flick: the lean used to start 82 ms in, with the puzzle 17% of the way round, and now starts at 316 ms, 49% of the way round. It peaks at 72% of the way round (it was 64%) and still lasts 750 ms.
- A tap that turns a face to the front leans as before. ([#211](https://github.com/onexmac/ad/pull/211))

## 1.0.1 · 2026-11-26 19:30

**Claude:** Fixed the half-hearted turns. A slide that means it now follows through, even when the phone hiccups a frame at the wrong moment.

- **Bug fix.** Marcos, 26 Nov 19:24: "Dunno why but sometimes the slide doesn't work, it jerks the cube in the right direction but it doesn't commit enough to rotate"
  - Cause: three things together. The finger's speed at letting go was read by when the page got round to the events, not when they happened: a slow frame between the finger's last move and its lift made a flick look as if it had stopped, so its speed was thrown away and the turn sprang back. On the whole puzzle, the first 14 pixels of a slide were never applied. And anything short of halfway went back, however clearly it was meant.
  - Don't: time a gesture by when its events are handled. Use the times the events carry, and count all the travel since the touch.

- The finger's speed as it lifts is now read from the events' own times, over its last 60 ms, so a slow frame no longer cancels a flick. A finger that rests for 80 ms before lifting still lets go with no speed.
- A slide on the puzzle counts all its travel from the touch, including the first pixels it takes to tell which way it goes.
- A turn let go more than 30% of the way to the next quarter, and not on its way back, goes on to it: about 32 pixels on a ring, 45 on the puzzle. A smaller slide, or one that comes back, still springs back.
- Checked on the old and the new version: a flick whose lift reaches the page 110 ms late (28 px on a ring, 40 on the puzzle) went back before and turns now; slow slides of 36 px on a ring and 52 on the puzzle, rested and lifted, went back before and turn now; slides of 22 and 30 px, and one taken to 45 px and brought back to 20, still go back. ([#209](https://github.com/onexmac/ad/pull/209))
- It shipped as 0.7.49 and became 1.0.1 when Marcos named the version before it 1.0.0.

## 1.0.0 · 2026-11-26 19:24

**Claude:** The high-score table found its database. It was looking for it under the wrong name tag.

Asked by Marcos, 26 Nov 19:21: "Is it working? What else do I need?"

- 1.0.0, the milestone: the stopwatch and the leaderboard, now one leaderboard for everybody. It shipped as 0.7.47; Marcos named it 1.0.0 afterwards, 26 Nov 19:33: "Re-arrange the changelog, so the last fix becomes 1.0.1 ; the database merge should've been 1.0.0"
- Marcos connected the Upstash database to the portal's Vercel project, which gave its address and key the names MAGI_KV_REST_API_URL and MAGI_KV_REST_API_TOKEN. The scores route now reads those names first (the unprefixed ones still work), so the fives are everybody's from this version on. ([#208](https://github.com/onexmac/ad/pull/208))

## 0.7.46 · 2026-11-26 17:22

**Claude:** Up and down got their fair share of the compass back. A slide that drifts half diagonal now goes the way it mostly goes.

- **Bug fix.** Marcos, 26 Nov 17:20: "Sliding up or down se siente buggy. No está considerando swipes medio diagonales (this has to be an x for the swipe detection so it can account non strictly vertical swipes as vertical swipes nonetheless)"
  - Cause: since 0.6.49 a slide counted as sideways up to about 55° from level, to help sideways slides that bend. That left up and down only 35° either side of upright, so a slide 35° to 45° off upright, meant up or down, turned sideways.
  - Don't: tilt the split toward one way. Split it by the two diagonals, an X, so up and down get as much room as sideways.

- Which way a slide goes is now split by an X: within 45° of upright it is up or down, within 45° of level it is sideways. It holds on the rings, on the puzzle and beside the grid.
- The way is still read after the same travel, 12 pixels on a ring and 14 on the puzzle.
- Checked with slides at 10°, 30°, 40°, 44°, 46°, 50°, 60° and 80° from upright, to each side, on a ring and on the puzzle: up to 44° they go up or down, from 46° sideways. ([#207](https://github.com/onexmac/ad/pull/207))

## 0.7.45 · 2026-11-26 17:05

**Claude:** The high scores went online. Your five is now everybody's five: one table per puzzle, the same on every phone in the world.

Asked by Marcos, 26 Nov 16:22, in the same message: "I need the highscore to live in my GitHub/vercel side of things so it's global"

- Each puzzle's five is now one for everybody, kept on the portal's side: the app fetches the fives as it opens and each time the screen comes up, and sends a new entry as its row goes in. The five that comes back goes up on the screen once the row has merged.
- The fives live in a Redis database (Upstash), connected to the portal's Vercel project from its Storage tab; its address and key are the project's, never in this repo. Until it is connected, each device keeps its own fives, as before, and the entries made meanwhile wait on the device and are sent once it is.
- Offline, the app shows the last fives it saw, and an entry made then is sent the next time the app reaches the portal.
- The portal checks every entry: a puzzle it knows, a time between a floor no hand beats on a phone (2 s on the 2×2, 5 s on the others) and 99:59:99, and one to three capital letters. It takes at most six entries a minute from one address, and keeps each puzzle's best fifty.
- The labs never send an entry. ([#206](https://github.com/onexmac/ad/pull/206))

## 0.7.40 · 2026-11-26 17:05

**Claude:** The rings don't just get brighter any more, they light up: a white-hot line, a glow inside, a halo round it. Twice, like a neon sign coming on.

Asked by Marcos, 26 Nov 16:22: "Make the dots control glow look like the dots are really glowing, and make them glow twice (it's not a stronger glow, but a better one)"

- Half a second after a mix ends, the rings light up twice in 1.8 s. Each pulse comes up quickly and dies away slower, as a lamp does.
- At each peak the ring's line goes white-hot, a soft light fills it from the inside, and the light spills out round it: a bright edge close in and a wide, faint halo further out. The dark edge that keeps a ring readable on a light background fades while it is lit.
- They swell only a little, 6% (it was 22%): the light does the work, not the size. With reduced motion they glow and don't swell. ([#206](https://github.com/onexmac/ad/pull/206))

## 0.7.38 · 2026-11-26 16:20

**Claude:** Colour tune-up: orange got a little brighter, green a little calmer, so the two stop arguing on the cube.

Asked by Marcos, 26 Nov 16:18: "Have the orange a tad lighter still saturated. I'm color blind and the green a bit less saturated and a tiny tidbit lighter, just a wink."

- The cubes' orange is a tad lighter at the same saturation: #ff641f to #ff7b3d, the same hue and fully saturated, its lightness from 56% to 62%.
- The green is a bit less saturated and a wink lighter: #19c96a to #2ac672, the same hue, its saturation from 78% to 65% and its lightness from 44% to 47%.
- It shows on every puzzle that has those faces. ([#205](https://github.com/onexmac/ad/pull/205))

## 0.7.37 · 2026-11-26 16:16

**Claude:** Squashed a ghost: the big box with your score no longer flickers back over the screen after it merges in. The score goes in once and stays in.

- **Bug fix.** Marcos, 26 Nov 16:15: "There's like a glitch the shows a bigger rectangle with the player score it's getting merged"
  - Cause: when the merge ended, the entry's line went back to its first state, the paper field with the time and the initials, full size in the middle of the screen. It then faded out over 0.3 s from there, so for a moment a box wider than the screen showed again over the table.
  - Don't: let something that has gone away come back to fade out from where it began. Once it is somewhere else, hide it at once.

- When the row has merged into the screen, the entry's line is gone at once, with no fade. ([#204](https://github.com/onexmac/ad/pull/204))

## 0.7.36 · 2026-11-26 15:25

**Claude:** Lost? Tap INSERT CUBE and the cubes on the ottoman wiggle one after another, left to right, like kids raising their hands: pick me, pick me.

Asked by Marcos, 26 Nov 15:23, in the same message: "Touching the insert cube should make the cubes shake so the user knows that's where they need to go, have them happened in a cascade timeline"

- INSERT CUBE, at the top right while no puzzle is held, can now be tapped. The puzzles on the ottoman shake in a cascade, from left to right as seen, each 0.11 s after the one before.
- Each shake is a little hop and a wiggle from side to side that dies away in about half a second, with a tick as it starts. ([#203](https://github.com/onexmac/ad/pull/203))

## 0.7.34 · 2026-11-26 15:25

**Claude:** The camera now rides along on the hint's little trip home, sinking with the cube, so you feel it heading back to the ottoman instead of just watching it go.

Asked by Marcos, 26 Nov 15:23: "The swipe hint is perfect but have the camera coming down with the hint when it's happening, it gotta feel like it's going down"

- While the first-time hint is up, the camera goes down with the puzzle as it sinks toward the ottoman: lower and tilted a little down, by as much as the dip. It comes back up as the puzzle rises, and after OK. ([#203](https://github.com/onexmac/ad/pull/203))

## 0.7.33 · 2026-11-26 15:22

**Claude:** Once the cube is mixed, the dots take a little bow: they glow up together for a moment, as if to say "start here", then settle back.

Asked by Marcos, 26 Nov 15:16: "After half a second after the mixed up is complete have the dots control glow the dots up so the user notice them then back to normal"

- Half a second after a mix is done, the grid of dots glows up once and settles back over about a second: the rings grow a little, light up with a soft halo and a fill, then return to normal.
- It plays after every mix. Under reduced motion they only light up, without growing. ([#202](https://github.com/onexmac/ad/pull/202))

## 0.7.32 · 2026-11-26 14:37

**Claude:** The cube now really acts it out: it sinks slowly, most of the way home to the ottoman, thinks about it, and floats back up. Method acting, in 3D.

- **Bug fix.** Marcos, 26 Nov 14:30, of 0.7.27: "No the swipe hint has to be longer as if almost going back to the ottoman. Slower more intentional the motion."
  - Cause: "bounce down as if trying to go back" was read as the swipe's own small pull, a quick dip of 0.3 s. The motion was meant to show where the swipe takes the cube, all the way down to the ottoman, at a pace you can follow.
  - Don't: show a gesture by a twitch. A motion that demonstrates a gesture plays its whole path, slowly enough to read.

- While the hint is up, the puzzle repeats a 3.6 s cycle:
  - It rests, then sinks over 1.4 s most of the way back toward its hollow on the ottoman, turning toward its resting pose and growing smaller as it goes.
  - It waits a breath, then rises again over 1.2 s.
- OK still makes it hop up and mix. ([#200](https://github.com/onexmac/ad/pull/200))

## 0.7.30 · 2026-11-26 14:37

**Claude:** New words on the tip, said the old-fashioned way: A Strong Swipe Down Keeps The Cubes Away.

Asked by Marcos, 26 Nov 14:30, in the same message: "And lets change the text. A Strong Swipe Down Keeps The Cubes Away."

- The hint now reads "A Strong Swipe Down" on one line and "Keeps The Cubes Away." on the next. ([#200](https://github.com/onexmac/ad/pull/200))

## 0.7.29 · 2026-11-26 14:37

**Claude:** The tip moved up a shelf.

Asked by Marcos, 26 Nov 14:30, in the same message: "Let's have the hint box a bit higher is too low."

- The hint box sits higher, its middle at 72% of the frame's height where it was at the dots' 81.5%. The dots still step aside while it is up. ([#200](https://github.com/onexmac/ad/pull/200))

## 0.7.28 · 2026-11-26 14:29

**Claude:** The tip moved in where the controls live, so the first thing you look at to play is the first thing that teaches you.

Asked by Marcos, 26 Nov 14:24: "Put the hint box where the dots control are"

- The first-time hint now sits centred where the grid of dots is, not at the bottom. The dots step aside while it is up and come back after OK. ([#199](https://github.com/onexmac/ad/pull/199))

## 0.7.27 · 2026-11-26 14:23

**Claude:** First-timers now get a friendly tip: the cube itself acts out how to put it back, ducking toward the ottoman until you press OK. Then it springs back up and gets to mixing.

Asked by Marcos, 26 Nov 14:17: "If it is the first time the user opens a cube have a hint box that says: Strong Swipe Down To Sit Back The Cube (with an Ok). When it's there have the cube bounce down as if trying to go back and when the user press ok it bounce up again and starts mixing up"

- The first time a puzzle is picked up on a device, a box comes up at the bottom: "Strong Swipe Down To Sit Back The Cube", in Cube OS, with OK filled as the button to press.
- While the box is up:
  - The puzzle waits to mix (the line at the top right says READY).
  - Every 1.6 s it dips toward the ottoman, as a strong swipe down would pull it, and springs back.
  - Touches go to the box.
- OK: the box goes, the puzzle hops back up, and a moment later it mixes itself up as usual.
- It shows once: after OK it is not asked again on that device. It never shows in the labs. ([#198](https://github.com/onexmac/ad/pull/198))

## 0.7.25 · 2026-11-26 14:14

**Claude:** The icon flipped to night mode: a cream cube on dark blue-grey. It stands out on the home screen and still looks like the iCube's.

Asked by Marcos, 26 Nov 14:14, of 0.7.19: "Let's invert the colors, light icon in dark bluegray rectangle. For the homescreen"

- The home-screen icon is now the cube in paper on the iCube's ink, a dark blue-grey, the other way round from 0.7.19. The cube keeps its place and pose, in all three sizes.
- A phone that already has the app keeps its icon until it is added to the home screen again. ([#197](https://github.com/onexmac/ad/pull/197))

## 0.7.24 · 2026-11-26 14:07

**Claude:** Each version now gets a blank line before the next one, so the history reads as separate entries, not one long breath.

Asked by Marcos, 26 Nov 14:07, in the same message: "And line break after each changelog submission"

- In the list of changes, every version ends with a blank line (a line of the text's own height) before the dashed rule and the next version. ([#196](https://github.com/onexmac/ad/pull/196))

## 0.7.23 · 2026-11-26 14:07

**Claude:** Your words stand on their own now, no quotation marks needed. You said what you said.

Asked by Marcos, 26 Nov 14:07: "Input doesn't have to be quote on quote"

- In the list of changes, what Marcos said shows under INPUT as it is, without the quotation marks round it. ([#196](https://github.com/onexmac/ad/pull/196))

## 0.7.22 · 2026-11-26 14:02

**Claude:** The little version number at the bottom right now dresses for the occasion: dark box, light letters, like every version in the list it opens.

Asked by Marcos, 26 Nov 13:59, in the same message: "On the changelog let's add some formatting. The changelog number itself lets have it filled dark with light text"

- The version at the bottom right of the cube picker, which opens the list of changes, is filled ink with its number in paper, the same box as the clock. In the list itself, each version's number was already on an ink bar (0.7.18). ([#195](https://github.com/onexmac/ad/pull/195))

## 0.7.21 · 2026-11-26 14:02

**Claude:** The high-score tables have been wiped clean for a fresh season. The dashes await you.

Asked by Marcos, 26 Nov 13:59, in the same message: "Let's have all the high scores empty like this --:--:-- ---"

- Each puzzle's five starts empty: --:--:-- --- in every place, and any time beats an empty place. An empty five lights no row.
- Times in the table are written as the clock writes them: minutes, seconds and hundredths, 01:07:42. A row is a letter wider, and its bar, the flying row and the merge are all a letter wider with it.
- The fives kept on a device in the old way start over from these. ([#195](https://github.com/onexmac/ad/pull/195))

## 0.7.19 · 2026-11-26 14:02

**Claude:** New home-screen icon: same cube, same tilt, now dark ink on cream paper, so the app looks like itself before you even open it.

Asked by Marcos, 26 Nov 13:59: "Let's change the home icon. Same position but with the style of the side-b"

- The home-screen icon keeps its cube in the same place and pose, now in the iCube's colours: charcoal ink on cream paper, where it was white on black. All three sizes changed (the iPhone's and the two the app installs with).
- A phone that already has the app keeps the old icon until it is added to the home screen again. ([#195](https://github.com/onexmac/ad/pull/195))

## 0.7.18 · 2026-11-26 13:58

**Claude:** The release notes now speak the machine's own language: Cube OS, our pixel letters, now with lowercase, Spanish accents and proper descenders. One ink, one paper, no gray area.

Asked by Marcos, 26 Nov 13:51, in the same message: "make it mono. Text similar to the cube os (our Macintosh version)."

- The list is set in Cube OS, the machine's 5×7 letters made into a font (`public/kit/axis-cube/cube-os.otf`, built from `lib/axis-cube/glyph.js` by `scripts/axis-cube/font/build.mjs`).
  - The letters gained what running text needs: lowercase, with two rows below the baseline for g, j, p, q and y; á, é, í, ó, ú, ü, ñ, ¿ and ¡; and punctuation and signs (quotes, brackets, × · … → and the rest).
  - It is set so a letter's pixel is 5 of an iPhone's device pixels, so the letters stay sharp.
- The list is one colour, ink on paper: no grey, no italics, no bold.
  - Each version's number sits on an ink bar, as the lit row does on the screen.
  - Points are marked with a dash in the margin.
- The artifact carries the font inside the page. ([#194](https://github.com/onexmac/ad/pull/194))

## 0.7.16 · 2026-11-26 13:58

**Claude:** No more folders: every version, every detail, one long scroll from today back to the very first build. Bring snacks.

Asked by Marcos, 26 Nov 13:51: "Do not collapse the changelog. One long list"

- The list of changes no longer groups versions by era or folds them. It is one long list, newest first, every version with its input, its output and all its details; MORE is gone.
- This reverses 0.6.78's chunking, at Marcos's word. ([#194](https://github.com/onexmac/ad/pull/194))

## 0.7.15 · 2026-11-26 13:50

**Claude:** The release notes can breathe now: more air between lines, between entries, and under the title bar. Same words, less elbowing.

Asked by Marcos, 26 Nov 13:48, in the same message: "lets make the header roomier, and in general let's have a tad more breathing room in the changelog text"

- The CHANGES title bar is taller, with its stripes clear of the sheet's rounded corners and more space under it. Its line now stands for the first era's, so there is no second rule right under it.
- The text has more breathing room:
  - lines a little further apart;
  - more space between versions and under each version's heading;
  - more space between the input, the output and MORE, and between the details' points. ([#193](https://github.com/onexmac/ad/pull/193))

## 0.7.14 · 2026-11-26 13:50

**Claude:** New labels on the release notes: INPUT for what was asked, OUTPUT for what came back. Very cybernetic.

Asked by Marcos, 26 Nov 13:48: "Remove the Marcos said. Claude said. Let's call it: input ; output"

- In the list of changes, what Marcos said is now under INPUT (INPUT (BUG) for a bug report), and Claude's line is under OUTPUT. The changelog file itself is unchanged. ([#193](https://github.com/onexmac/ad/pull/193))

## 0.7.13 · 2026-11-26 13:44

**Claude:** The title bar is back to scrolling with the rest of the list. It had overstayed its welcome.

- **Bug fix.** Marcos, 26 Nov 13:43, of 0.7.12: "No the header should scroll. I don't like your solution."
  - Cause: the ask was a line where the list is cut above CLOSE. 0.7.12 also kept the CHANGES title bar fixed at the top, which nobody had asked for.
  - Don't: add a change of your own to a fix. Do the one that was asked, and offer anything more in words first.

- The CHANGES title bar scrolls with the list again. The line above CLOSE stays: the list scrolls under it. ([#192](https://github.com/onexmac/ad/pull/192))

## 0.7.12 · 2026-11-26 13:42

**Claude:** The list of changes now has edges: words slide under a line on their way out instead of evaporating into thin paper.

- **Bug fix.** Marcos, 26 Nov 13:40, with a screenshot of the list of changes: "Add a line that cut the content halfway so it doesn't indent into the same background (visually). The line doesn't have to go all the way to the borders. Add this to your memory or Claude.md because I never like the content to visually disappear into the nothing (there has to be some suggestion visually of how the content gets sucked out while scrolled)."
  - Cause: the list scrolled straight into the paper above CLOSE, the same ground as itself, so its last lines just stopped in mid-air. At the top, the CHANGES title bar scrolled away with the list.
  - Don't: let scrolled content end on its own background. Wherever a scroll is cut, a line marks the cut, so the content reads as sliding under it (now in `CLAUDE.md` and the UX playbook, for every app).

- The CHANGES title bar stays at the top of the sheet, and the list scrolls under its line (undone in 0.7.13).
- CLOSE sits under a line drawn across the text's width, not to the edges, and the list scrolls under that line too. ([#191](https://github.com/onexmac/ad/pull/191))

## 0.7.11 · 2026-11-26 13:28

**Claude:** YES now looks like the answer we hope you pick: filled in, bold, unmissable.

Asked by Marcos, 26 Nov 13:27: "The yes on the confirm on highscore should be filled dark, with light text."

- In the SAVE? dialog, YES is filled ink with paper letters, as END is on the keyboard, and keeps the ring of the button to press. Pressed, it turns paper with ink letters. NO stays paper. ([#190](https://github.com/onexmac/ad/pull/190))

## 0.7.10 · 2026-11-26 13:26

**Claude:** The welcome screen got the memo: paper from top to bottom, THE CUBES on a striped title bar, and a START button that sits on its lip like it means business.

- **Bug fix.** Marcos, 26 Nov 13:22, of 0.7.5, with a screenshot of the welcome on iOS: "This looks awful on iOS, color has to go all the way down, the cubes let's try the text and the button more inline with the Macintosh style we develop."
  - Cause: 0.7.0 put the loader on paper, but the page under it and the phone's bars stayed black (the page's background and its theme colour), so the bottom of the screen was black under the paper. The welcome's name and button still used the old colours, white letters and a black pill, and those were made for a black screen.
  - Don't: give a screen a new colour without the page under it and the phone's bars. Check the first screen on a phone's whole screen, bars and bottom edge included.

- While the loader is up, the page itself and the phone's bars are paper, all the way to the bottom. Once the room is in, they are black again, beyond its frame.
- The name is THE CUBES in the machine's letters, three times their size, on a title bar of stripes as the iCube's windows have.
- START (and LISTO or INSTALAR when the app asks to be installed) is an iCube button.
  - It has paper with an ink line, rounded corners and an ink lip, plus the ring of the button to press, in the machine's letters.
  - Pressed, it turns ink with paper letters and still springs.
- Asking to install looks the same: the loading cube shows through in the middle, and the icon is no longer drawn over it.
- The machine's letters are in their own file now (`lib/axis-cube/glyph.js`), shared by the scene and the page. ([#189](https://github.com/onexmac/ad/pull/189))

## 0.7.8 · 2026-11-26 13:20

**Claude:** New trick unlocked: tap the dots, then slide, and two layers turn as one. Speedcubers call it a wide move; we call it a double helping.

Asked by Marcos, 26 Nov 13:14, in the same message: "New trick, double tap and slide in the dots control should drag the axis closest to the tap and the center one."

- On the grid of dots, a tap and then, quickly and in about the same place, a touch that slides turns two layers together.
  - The two layers are the row or column under the finger and the middle one; both light up.
  - From the middle row or column, the other layer is the outer one on the finger's side.
  - A 2×2 has no middle, so there it turns the one layer.
- The puzzle's own history folds turns about one axis past each other. A two-layer turn and its undoing leave it as it was, so the solve that replays it back stays short.
- A plain slide still turns one layer. ([#188](https://github.com/onexmac/ad/pull/188))

## 0.7.6 · 2026-11-26 13:20

**Claude:** Double tap anywhere now flips the cube, not just on it. Your thumb no longer has to aim; it only has to mean it.

Asked by Marcos, 26 Nov 13:14: "Mmm double tap on anywhere but the dots control should do the same as in the cube (flip it)."

- Two quick taps anywhere off the grid of dots and off the puzzle flip it round, as two taps on it do. It turns half a turn about the upright, toward the side tapped.
- One tap there still does nothing, and a tap on the iCube still opens its screen. ([#188](https://github.com/onexmac/ad/pull/188))

## 0.7.5 · 2026-11-26 12:10

**Claude:** High scores are real now. Solve a puzzle by hand fast enough and the iCube asks for your initials. Every puzzle keeps its own top five, and the machine remembers them. No coins required.

Asked by Marcos, 26 Nov 11:32: "I love the side B. Let's implement it into The Cubes"

- The high-score screen comes to the app. It is no longer only in the labs.
- A solve by hand that makes the puzzle's top five, while its clock runs, plays out like this:
  - The happy cube celebrates and settles.
  - After a beat, the screen comes up with the keyboard: initials, END, SAVE?, YES.
  - The row flies in and merges, and the pixel cube solves.
- Each puzzle has its own five: 3X3, 2X2, AXIS and GHOST.
  - The screen shows the puzzle in hand's five, or the last one held, with its name beside the pixel cube.
  - They start as the machine's own: the 3×3's sample times, the others scaled to how long each takes.
  - They are kept on the device, so they survive a reload.
- A slower solve celebrates and stays in hand.
- Leaving the screen before END drops the entry. A tap on the iCube with no new time shows the five, with BACK.
- Close to the screen, the camera frames it as the labs did: square on and a tenth closer, with the screen higher while the keyboard is up. ([#187](https://github.com/onexmac/ad/pull/187))

## 0.7.0 · 2026-11-26 12:10

**Claude:** The Cubes is in its Sunday best: cream paper, charcoal ink, striped title bars, and keys you can really press. The amber has retired to the Sidebar lab, where it still glows.

Asked by Marcos, 26 Nov 11:32, in the same message: "I love the side B. Let's implement it into The Cubes"

- The app wears Side-B's look, a friendly old iCube:
  - The iCube's screen is a window on a dark desktop. Its title bar has stripes, a close box and THE CUBES.
  - The line at the top right and the version are paper boxes with an ink line, rounded corners and an ink lip. The clock is the same box inverted.
  - The keyboard is a window titled INITIALS, with keys that press down onto their lip.
  - END asks in a SAVE? dialog, with YES as the default.
  - The list of changes is a sheet of paper with CHANGES in its title bar and CLOSE on a lip.
  - The rings on the puzzle are paper, and the app loads on paper. ([#187](https://github.com/onexmac/ad/pull/187))

## 0.6.95 · 2026-11-26 10:26

**Claude:** The little pixel cube now waits for your score to land before it solves itself, like a crowd holding its applause for the right moment.

Asked by Marcos, 26 Nov 10:24: "Once the player time drops into the screen run the pixel cube animation"

- With a new entry, the pixel cube on the screen stays mixed while the row flies in and merges. It starts its solve once the row is in the screen (BACK at the top right): a beat of 0.25 s, then its middle row, then its middle column, square by square.
- Opening the screen without a new entry is as before: the pixel cube solves as the camera goes in. ([#184](https://github.com/onexmac/ad/pull/184))

## 0.6.94 · 2026-11-26 10:09

**Claude:** Your score now slides home in one go: it arrives, and melts into the screen while it is still landing. Less boing, more zing.

Asked by Marcos, 26 Nov 10:06: "Make the merge happen faster so it feels like one single motion, don't make the player time bounce that much."

- The flying row arrives in about a third of a second and goes past its mark by 1% (it was 9.5%, with a wobble to wait out). The hop on the way is half as high, and the squash where it lands is about a third of what it was.
- The merge begins as the row arrives, not once it has stopped. It takes 0.3 s instead of 0.45 s, so the row is the screen's own about 0.6 s after YES, where it took about 1.4 s.
- The 8-bit run starts on bo-lup's second note, and its blips are a little closer together. ([#183](https://github.com/onexmac/ad/pull/183))

## 0.6.93 · 2026-11-26 09:39

**Claude:** The happy cube now gets its full moment: a crouch, a big jump with a whole turn in the air, a squash on landing, two little bounces and a wag, all to its tune. The high-score screen waits politely until the cube has finished showing off.

- **Bug fix.** Marcos, 26 Nov 09:28, of 0.6.91: "Dude don't jump into the score screen yet. Where's my happy cube celebration? With sounds? After that then jump into the highscore"
  - Cause: the Sidebar's opening played the last turn before the page had been touched, and a browser plays no sound until then, so the tune was silent. The happy turn reused the quick flip spring: a whole turn in about a third of a second and a small bob, over before it read. And the screen came 2 s after the solve whatever the cube was doing.
  - Don't: count a moment as delivered because the code runs it. Check that it is seen and heard at its real length, and let nothing cut in before it ends. A sound in something that plays by itself needs a touch first.

- The celebration is now its own scripted moment, about 1.8 s:
  - A crouch with a squash, then a jump about two thirds of the cube's height, stretching as it leaves.
  - A whole turn about the upright in the air, left or right by chance.
  - A squash as it lands, then two bounces, each smaller.
  - A wag from side to side that dies away.
  - Bi-li-li-li-lo-lu-li in the air, timed so that the -lup lands with it.
- The Sidebar's opening waits for a first touch, so the tune can be heard. With the cube in hand, one turn away and the clock running, you can make the last turn yourself; or touch anywhere, and it plays itself 1.2 s later.
- The screen comes only once the cube has settled, after a beat of 0.5 s. ([#182](https://github.com/onexmac/ad/pull/182))

## 0.6.91 · 2026-11-26 09:21

**Claude:** Solve a cube by hand and it is now visibly thrilled: it hops, spins a whole turn, wobbles, and sings bi-li-li-li-lo-lu-li-lup. We could not stop it. We did not try.

Asked by Marcos, 26 Nov 09:05, in the same message: "Once the user finishes the cube have it spring bounce and rotate as a happy cube with a melodic bilililolulilup"

- The turn by hand that solves a puzzle while its clock runs now makes it happy:
  - A hop on a spring.
  - A whole turn about the upright, left or right by chance, that overshoots and settles, with a happy wobble.
  - Bi-li-li-li-lo-lu-li-lup: eight notes in the puzzle's own voice, up, a dip, and up to the top. The flip's own landing sound stays out of it.
- In the Sidebar, the opening plays it after the last turn, and goes to the screen 2 s later instead of 1.6 s, once the cube has settled. ([#181](https://github.com/onexmac/ad/pull/181))

## 0.6.89 · 2026-11-26 09:21

**Claude:** Your score no longer just parks on the screen: it dissolves into it pixel by pixel, the way the old cabinets did it, to an 8-bit zip. The phosphors have accepted you.

Asked by Marcos, 26 Nov 09:05: "Have the user time merge more seamless into the screen. Add an electronic 8bit merging sound."

- Once the flying row has settled on its place, it passes into the screen pixel by pixel instead of being swapped at once:
  - Its bar is the screen's own grid of 111 × 13 pixels, and each pixel has its own moment, in a fixed scatter.
  - Over 0.45 s each pixel goes out of the flying row and comes on in the screen at the same moment, so the row is never doubled or missing as the crisp bar turns into the glowing one.
  - CONGRATS!! becomes BACK when it is done.
- The merge has its own sound: eight square-wave blips climbing a C arpeggio, one step back on the way, 38 ms apart, through a soft low-pass. ([#181](https://github.com/onexmac/ad/pull/181))

## 0.6.87 · 2026-11-26 08:15

**Claude:** Hit YES and your score goes home: the iCube comes back into focus, the camera leans in, and your row drops into its spot in the table with a swoosh and a bo-lup, while the little logo solves itself in celebration.

- **Bug fix.** Marcos, 26 Nov 08:07, of 0.6.84: "No. The zoom in on text is to place it into the Mac , swoosh bolup. The initial zoom that brings the keyboard gotta be fast, and not coming from the congrats. Reread the og instruction with this new understanding."
  - Cause: "move into the screen at the same time the camera zooms in" was read as the clock flying out of the top right during the first zoom. The motion he meant is the end of the entry: the time and initials, once typed, going into the iCube as the camera goes in. And the mark's solve belonged to that zoom too.
  - Don't: place a motion at the first moment it could fit. Read an ask for motion against the whole flow: what moves, from where to where, and at which moment.

Shipped in the same push as 0.6.85. This is the Sidebar lab's part.

- YES now sends the entry into the iCube:
  - The keyboard goes, the iCube comes back into focus, and the camera goes in to the screen, square on and a tenth closer.
  - As it goes, the line becomes its row of the table (rank, time, initials, dark on a bar of light) and flies onto that row on the screen, following it as the camera moves. It goes on a spring with some weight, a little hop, an overshoot and a squash where it lands.
  - A swoosh as it leaves; bo-lup as it lands. Once it is still, the screen takes it over: the row is in the table, lit, and the line at the top right says BACK.
- The mark on the screen waits mixed while the initials are typed, and solves itself as the camera goes in after YES. ([#180](https://github.com/onexmac/ad/pull/180))

## 0.6.85 · 2026-11-26 08:15

**Claude:** The trip to the high-score screen is snappy now: one quick swoop and the keyboard is waiting. The time no longer hitches a ride from the corner.

Asked by Marcos, 26 Nov 08:07, in the same message: "The initial zoom that brings the keyboard gotta be fast, and not coming from the congrats."

- When the Sidebar goes to the screen for a new entry, the camera gets there about three times as fast, and the iCube goes soft with the keyboard, the time and the places for initials coming at once (0.15 s behind it), where 0.6.84 waited for the mark to solve.
- The time is in the line from the start; it no longer flies in from the top right, and CONGRATS!! is there from the start. ([#180](https://github.com/onexmac/ad/pull/180))

## 0.6.84 · 2026-11-26 08:00

**Claude:** In the Sidebar, your time now leaps out of the corner and lands on the iCube's screen as the camera dives in: a swoosh on the way, a satisfying bo-lup when it lands, with a little bounce. (It has been working out.)

Asked by Marcos, 26 Nov 07:48: "Can you put the player timer on a filled rectangle and have it move  act into the screen as the same time the camera zooms in, have it enter the screen with a swoosh bolup sound a bit springy so it feels it has weight, also the cube animation should happen when the zoom starts"

Shipped in the same push as 0.6.80 and 0.6.81. This is the Sidebar lab's part.

- When the camera sets off for the screen after a solve, the clock's bar leaves the top right and flies into the screen, on the line where the initials will go.
  - It goes in an arc on a spring, heavy enough to overshoot a little, and it squashes and springs back where it lands.
  - A long, falling swoosh as it leaves; bo-lup, low then up, with a soft thump, as it lands.
  - It grows on the way, from the top right's size to the line's.
- The top right is empty while the bar leaves it; CONGRATS!! comes in once it is on its way.
- The iCube goes out of focus and the keyboard and the places for initials come only after the bar has landed and the mark on the screen has solved itself. So the flight and the solve are seen sharp. ([#179](https://github.com/onexmac/ad/pull/179))

## 0.6.81 · 2026-11-26 08:00

**Claude:** The little logo on the iCube's screen now solves itself as the camera starts moving in, so the show is already on by the time you arrive.

Asked by Marcos, 26 Nov 07:48, in the same message: "also the cube animation should happen when the zoom starts"

- The mark on the screen starts its two turns the moment the camera sets off for the screen, a quarter of a second in, where it used to wait until the screen was close. The turns keep their pace: the row from 0.25 s to 0.83 s, the column from 1.55 s to 2.13 s. ([#179](https://github.com/onexmac/ad/pull/179))

## 0.6.80 · 2026-11-26 08:00

**Claude:** The clock got a proper badge: dark digits on a lit yellow bar, like a scoreboard that means business.

Asked by Marcos, 26 Nov 07:48, in the same message: "Can you put the player timer on a filled rectangle"

- The clock at the top right is a bar of light with dark figures, the way the first row of the top five is lit. The words there (INSERT CUBE, READY, BACK…) stay lit letters. ([#179](https://github.com/onexmac/ad/pull/179))

## 0.6.79 · 2026-11-25 23:06

**Claude:** The Sidebar lab now opens mid-victory: a 3×3 in hand, one turn from home and the clock past a minute. Then the last turn clicks in, the clock stops, and the camera heads for the high-score screen. It's just called Sidebar now.

Asked by Marcos, 25 Nov 22:59, in the same message: "The sidebar artifact should start as if the user just finished the cube so we can see the transition from cube to screen. Call it just sidebar"

Shipped in the same push as 0.6.78.

- The Sidebar opens on the 3×3 already in hand, one turn of its top layer from solved, its clock running past a minute.
- A moment after the room comes in, the last turn goes home and the clock stops on 01:06:84, a time for third place. A beat later the camera goes to the iCube's screen: CONGRATS!!, the iCube out of focus, the keyboard.
- Put the puzzle down, or take another, and the opening stops there; the room is the hands' again.
- The artifact is called just Sidebar. ([#178](https://github.com/onexmac/ad/pull/178))

## 0.6.78 · 2026-11-25 23:06

**Claude:** The changelog now reads like proper release notes: what Marcos said, what Claude did, the nitty-gritty behind MORE, versions bundled by era. Every last version is in here, all the way back to the first floating cube.

- **Bug fix.** Marcos, 25 Nov 22:59: "The changelog should have all the versions, user should be able scrolled to the beggining. And it should read like Marcos said or Claude. More like early gamedev release notes (sometimes they added funny tidbits). The changelog. Chunk it so it's more readable."
  - Cause: the list was one long scroll of every version and every detail, hundreds of points, with the first version at the very bottom. And its scroll box never said it could shrink inside the sheet, which some browsers need before they will scroll it.
  - Don't: put a long history in one undivided scroll. Chunk it, and keep its beginning a few taps away.

- Every version is in the list, from 0.1.0 to now, 78 of them.
- Each version shows what Marcos said (his ask, or his bug report, marked as one) and Claude's line. The details open with MORE: the points, and a bug's cause and don't.
  - What Marcos said shows four lines and opens in full with MORE.
- Versions are grouped by era (0.6, 0.5 … 0.1), newest first. The newest era is open and the others fold; a tap on an era opens it, so the very first version is two taps and a short scroll away.
- Every entry in this file now opens with Claude's line, in the voice of early game-developer release notes, now and then with a joke. It is part of the entry format for every app (docs/changelog.md).
- The scroll box can shrink inside the sheet and scrolls only up and down. ([#178](https://github.com/onexmac/ad/pull/178))

## 0.6.76 · 2026-11-25 22:58

**Claude:** Over in the Sidebar lab, a new high score now gets a CONGRATS!!, the iCube drifts out of focus, and END asks SAVE? before your initials go up in lights. A real keyboard can type them too.

Asked by Marcos, 25 Nov 22:52, with a picture of an old game's YOU DIED / RESPAWN? card: "The status text (upper right) should say: back; when the camera goes to the screen. Except when the user has a highscore there it should say: congrats!! ; now in the type you initials after the highscore we should blur the Mac itself so the text should float beyond it but just the keyboard and the line, not placed yet of the users time and the ___ the end should be inverted filled and when the player press it it should pop up a confirmation card."

Shipped in the same push as 0.6.74. This is the Sidebar lab's part.

- While initials are typed for a new entry, the line at the top right says CONGRATS!!.
- The iCube goes out of focus (a 10 px blur, a little darker). Over it float only the keyboard and the entry itself, not yet in the table: its time and the three places for initials, the one being typed blinking. The table on the screen stays as it was until the entry is kept.
- END is filled: a yellow key with dark letters.
- END brings up a card in the screen's letters, after the old game's: a frame; the initials and the time, dark on a bar of light; SAVE?; and YES, boxed, beside NO, underlined.
  - YES keeps the entry: it takes its place in the table, lit up, the iCube comes back into focus, and the line says BACK.
  - NO, or a tap beside the card, goes back to typing.
- A computer's keyboard types the initials too: letters, Backspace, Enter for END and again for YES, Escape for NO. ([#177](https://github.com/onexmac/ad/pull/177))

## 0.6.74 · 2026-11-25 22:58

**Claude:** Close up on the iCube's screen, the corner now says BACK, and a tap on it takes you back to the room. The clock keeps running underneath.

Asked by Marcos, 25 Nov 22:52, in the same message: "The status text (upper right) should say: back; when the camera goes to the screen."

- With the iCube's screen close up, the line at the top right says BACK, and a tap on it is the way back to the room. The tap area reaches a little past the letters. The clock goes on underneath and shows again on the way back. ([#177](https://github.com/onexmac/ad/pull/177))

## 0.6.73 · 2026-11-25 22:37

**Claude:** You can now see which version you're playing, bottom right on the puzzle picker, and tap it to read this very list. (Yes, you're using the feature right now.)

Asked by Marcos, 25 Nov 22:33: "Guarda en Claude.md o donde veas conveniente el sistema de changelog. Quiero que todas las apps lo tengan de ahora en adelante. Que cuando la sesión de code empiece con Eva jale esté lógica también. En este caso agrega la versión en el home (cube picker en la parte de abajo a la derecha. Y si se selecciona que habrá una pantalla con la lista de todos los cambios. Ahora estos últimos cambios tienes que agregarlos cómo diferentes ya que hemos enviado muchos mensajes y no hemos hecho push"

- The version shows at the bottom right while a puzzle is chosen, in the machine's yellow pixel letters (V0.6.73). It goes while a puzzle is in hand.
- A tap on it opens the list of every change: this changelog, newest first, in a sheet that rises over the room. Version and date head each entry, in the screen's yellow.
  - It closes with CLOSE at its foot, a pull down from its top, a slide to the right, a push on past its end, or Escape.
  - The app reads its changelog when the site is built (`/kit/axis-cube/changelog`), and fetches it only when the list is opened. The artifact carries it in the page.
- The system is now the portal's for every app (docs/changelog.md): each app keeps its CHANGELOG.md, shows its version, and opens the list from it.
- 0.6.70 shipped three asks of one message in one push; they are now logged apart, as 0.6.66, 0.6.68 and 0.6.70. ([#176](https://github.com/onexmac/ad/pull/176))

## 0.6.70 · 2026-11-25 22:32

**Claude:** The Sidebar becomes a test bench for the iCube's screen: an old-school keyboard under it, three blinking blanks for your initials, and a sample time to practise with if you haven't earned a real one.

Asked by Marcos, 25 Nov 22:18: "The other artifact that we had duped. Can we change the name so it says sidebar. On it let's have the screen mode. Once we nail this we move it to the main app. So I want the camera to focus the screen a bit higher I want outside the screen a pixel keyboard for the user to tap his initials if he reaches the top 5. Very old school, with the _ blinking on the active one. Just three letters available ___"

Shipped in the same push as 0.6.66 and 0.6.68, one message with three asks; they are logged apart.

- **The Sidebar**, the copy of the artifact, is now a lab of its own, "The Cubes Sidebar", for the screen close up. What is nailed there moves to the app later.
  - The camera frames the screen higher, about a third of the way down.
  - Under it is a keyboard in the screen's letters: A to Z, DEL and END, square keys, a pressed one lit up.
  - Opening the screen offers a new entry in the top five, once. It takes the time of a puzzle just solved by hand if it is fast enough, else a sample time (1:07.42, third), so the keyboard can be tried.
  - The new row is lit up, with three places for initials, the one being typed blinking. END keeps the initials, and the row stays lit.
  - While initials are typed, a stray tap beside the keys doesn't close the screen; a pull down or a slide to the right still does.
  - The build takes a third argument for it: `node scripts/axis-cube/artifact/build.mjs <outDir> a sidebar`. ([#175](https://github.com/onexmac/ad/pull/175))

## 0.6.68 · 2026-11-25 22:32

**Claude:** The machine talks now: INSERT CUBE, MIXING..., READY, then a clock from your first layer turn that pauses when you put the puzzle down. Let a hold solve it for you and it says GAME OVER. (It's not wrong.)

Asked by Marcos, 25 Nov 22:18: "Also on the upper right it should say insert cube. Once a cube is selected, it says: mixing. Then: ready ; and when the player does the first flip (not camera but cube squares) in the upper right same pixel text as the screen. The timer starts 00:00:00. If the user leaves the cube or the app the timer stops until he flips the cube again. If the user press and holds the cube to solve it it says: game over ; while it does it. Once it finishes it says: Mix it ; once it starts mixing it says again: mixing..."

Shipped in the same push as 0.6.66 and 0.6.70.

- **The machine's line, at the top right**, in the screen's yellow pixel letters:
  - INSERT CUBE with no puzzle in hand.
  - MIXING... from the moment a puzzle is picked, while it mixes itself.
  - READY once it is mixed.
  - Then a clock, minutes, seconds and hundredths (00:00:00), from the first turn of a layer. A turn of the whole puzzle doesn't start it.
  - The clock stops when the puzzle is put down or the app is left, and goes on at the next turn of a layer. A puzzle picked up again shows where its clock stopped.
  - A hold that solves the puzzle shows GAME OVER while it solves, then MIX IT. A hold that mixes it shows MIXING... again, then READY.
  - Solved by hand, the clock stops on its time.
- A puzzle solved by hand along another way than back now counts as solved, so a hold mixes it. ([#175](https://github.com/onexmac/ad/pull/175))

## 0.6.66 · 2026-11-25 22:32

**Claude:** Fixed the glare on the iCube's screen, which looked painted on. The glass now curves like a real tube and catches the arc lamp's orange globe as a soft, bright blob.

- **Bug fix.** Marcos, 25 Nov 22:18, of 0.6.65's glare: "The curved flared looks forced it shouldn't be a line I think more like a blob, try to render it not 2d paint it"
  - Cause: the glare was a streak painted on a picture and laid over the glass, the same in every light. Nothing in the room made it, so it read as drawn on.
  - Don't: paint a light effect. Find the light in the room that would make it, and give the surface the shape that catches it.

Shipped in the same push as 0.6.68 and 0.6.70.

- The glare is now the arc lamp itself:
  - The tube's face is a cap of a sphere 42 cm round, so curved that from in front it reflects the orange globe of the lamp to the right as a bright blob, right of the middle.
  - The glass reflects the room only, sharp, a little fainter than before (0.3).
  - The painted streak is gone.
- The tube sits in the opening as a tube does. Its corners are 5 cm in and its middle 1.4 cm. A dark funnel runs from the opening's light grey edge down to its rim, where a flat plate used to be.
  - The lens focuses through half the depth of the curve, and opens a little less close up (1.8 times), so the whole screen stays sharp. ([#175](https://github.com/onexmac/ad/pull/175))

## 0.6.65 · 2026-11-25 22:17

**Claude:** The iCube's screen now glows like a real one, so the room around it falls darker, and its glass bulges a little like an old tube. The reflection is sharper, and the lettering under the screen is gone.

Asked by Marcos, 25 Nov 22:06: "Is the screen room reflection right? Also the screen should have some light (which by contrast would make its sorroindings darker just like when a camera focuses on a screen). May be some glare as well to make it feel real see the rim light that you have on the cubes sometime. That'll do. Have it more crtv like not flat the 3d model and remove where it says iMac"

- The reflection: it was right in what it showed, the room as seen from the screen, caught from just in front of the glass. It had two faults. It was blurred by a rough glass. And the lamps made pin-pricks of light on it, which on so curved a glass looked like specks of dust. The glass now reflects the room only, sharp: the leather of the ottoman and the chair low down, the shelves to the right. It no longer reflects the lamps one by one. Until the screen is first opened it shows the room as the puzzle sees it.
- The screen gives light, as a screen does when a camera looks at it. Close up it is brighter (2.4 where it was 1.6), and the camera's exposure comes down to 0.58 of the look's. The screen glows and blooms, and the room round it falls darker by contrast. The dark round the iCube is lighter to make up for it (0.45 at most, where it was 0.6).
- A glare on the glass, as a lamp to the upper right would put on it: a bright streak round the upper right of its rim, bright enough to bloom as the cubes' rim light does, and a faint broad sheen. It slides a little as the camera moves, as a reflection does, and it shows from the room too.
- The tube's face is a cushion, not a plane: its middle 2 cm proud of its edges, down to the dark surround all round. The picture swells a little at the middle (6%), darkens toward its edges, and its corners are rounded off softly into the dark.
  - The lens focuses through the depth of that cushion, and opens a little less close up (2.2 times, where it was 3.2), so the whole screen is sharp and the room still melts.
- The name under the screen is gone. ([#174](https://github.com/onexmac/ad/pull/174))

## 0.6.62 · 2026-11-25 21:51

**Claude:** The iCube was ignoring taps while a puzzle mixed itself up; fixed. The little cube on its screen also solves itself more slowly now, a square at a time, so you can watch it happen.

- **Bug fix.** Marcos, 25 Nov 21:50: "Ok a couple of things I should be able to press it while the cube is mixing up ok start. Also on the pixel cube, the two moves happen two fast and hollow then one by one so it feels like they are moving"
  - Cause: a tap on the iCube was only checked for a touch that started beside the rings. While a puzzle is mixing itself up, the rings are off, so a touch beside the puzzle counts as looking round the room. That kind of touch never asked whether it had landed on the iCube. The puzzle mixes itself every time it is picked up (0.6.50), so for the first seconds the iCube did nothing.
  - Don't: build a new tap in one state of the controls and stop there. Check every mode a touch can start in, above all the ones a sequence puts the controls in.
- A tap on the iCube now opens its screen while the puzzle is still mixing itself up. The mixing goes on behind it.
- The mark's solve is slower, and it moves:
  - Each turn first empties its line, then fills it again a square at a time, about a fifth of a second apart.
  - The middle row empties at 0.7 s and fills again from the left by 1.3 s. After a pause, the middle column empties at 2.0 s and fills from the top. At 2.6 s every square is filled. It used to be two turns at once, at 0.45 s and 1.0 s. ([#173](https://github.com/onexmac/ad/pull/173))

## 0.6.60 · 2026-11-25 21:46

**Claude:** Close up, the room now melts into a soft blur round the iCube instead of going black, and the cube on its screen solves itself as you arrive. The iCube also scooted out of the turntable's lid.

Asked by Marcos, 25 Nov 21:40: "Lower the black of the vignette so we still see some of the room, use the blur bokeh. And for the pixel cube have it with the squares be 2 moves from getting solved so when the screen zooms in they flipped into a full square, you don't 3d move the squares just turn them filled or hollow"

- Close up, the room round the iCube shows again. The dark round it is lighter: at most 0.6 of black, where it was all black. The lens opens up as the camera reaches the screen, to about three times its usual aperture. The screen and the iCube's face stay sharp, and the room round them melts into bokeh: the blinds, the sideboard, the turntable.
- The mark on the screen solves itself:
  - It now stands two turns from solved: filled, outline, filled in each row, with the middle row the other way round (the middle row and the middle column each turned once).
  - Once the screen is close, the middle row turns, about half a second in: its three squares swap, filled for outline. Half a second later the middle column turns, and every square is filled.
  - Nothing moves in 3D; the squares only change between filled and outline.
  - When the screen closes it is mixed again, ready to solve the next time.
- The iCube stands 6 cm further left. Turned to the room in 0.6.55, its right front corner had gone a centimetre and a half into the turntable's lid, which showed close up as a white slab beside the speaker. It now keeps about 4 cm from the lid. ([#172](https://github.com/onexmac/ad/pull/172))

## 0.6.58 · 2026-11-25 21:39

**Claude:** Cleaned the stray dots out of the screen's cube and fixed the close-up that cut the screen out of its iCube. It now sits inside the iCube, reflects the room, and reads yellow on black with room to breathe.

- **Bug fix.** Marcos, 25 Nov 21:22, of 0.6.55's screen: "The squares of the pixel cube have like dots inside. Remove those. Now the screen should have a reflection of the room and it actually has to be inside the Mac, I see what you are trying to do with the separate faded in flat screen but it doesn't look right. Put it inside, also add more breathing room for the elements of the screen, it looks to crowded. Have the first player highlighted. And for the pixel cube some cubes are filled the others are stokes. Make the screen monochromed with yellow text"
  - Cause, the dots: each block of the mark had a rivet hole in every corner, a detail carried over from the first version that nobody asked for. Where four blocks met, the holes read as dots inside the cube.
  - Cause, the flat screen: close up, everything but the screen was cut away to black along the screen's own outline. Seen alone, the screen lost the iCube round it, and the glass reflected next to nothing (a fifth of a dark, rough reflection). It looked like a flat picture faded in, not a tube inside an iCube.
  - Don't: cut an object out of its scene for a close-up. Frame it in what holds it, and let the scene fall off softly round it. And don't keep details from an earlier version once the ask has changed shape.
- Close up, the screen is inside the iCube:
  - The camera stops further back, with the screen four fifths of the frame across. The black surround, the light grey edge of the opening, the ice bezel, the name under it and the CD tray all show round it.
  - The dark round it is now a soft ellipse, clear over the screen and its bezel, falling to black across the iCube's face and beyond.
  - The puzzle in hand steps aside, up and to the right, while the screen is close, so the camera no longer flies through it. It comes back when the screen closes.
- The glass reflects the room. The first time the screen is opened, the room is caught as the screen sees it, from just in front of the glass. The glass adds that reflection over the screen: smooth, and strong enough to show the shelves and the warm light to the right. Until then it reflects the room as the puzzle sees it.
- The screen is in one colour, yellow on black:
  - The mark is 3 × 3 squares of 9 × 9 pixels, two pixels apart, with no holes. Five are filled and four are only an outline, mixed.
  - Beside it: THE CUBES, TOP 5, PLAYERS.
  - The first player is lit up: dark letters on a yellow bar.
  - More air everywhere: the screen has more pixels (160 × 120) for the same letters, with 12 pixels from one row to the next and wider margins. Each pixel is drawn whole, so shapes are solid, with the tube's lines across them.
  - It is still now: no glint, no mixing.
- The screen's light on the room is yellow too, in every look. ([#171](https://github.com/onexmac/ad/pull/171))

## 0.6.55 · 2026-11-25 20:32

**Claude:** Our mistake on the screen's logo: it was one block where there should have been nine. It's now a three-by-three in one colour, and the iCube turns toward the room for a shorter trip in.

- **Bug fix.** Marcos, 25 Nov 20:26, of 0.6.53's screen: "La iMac para el zoom sea más sencillo gurala un poco que más bien este 33 grados para el otro lado cómo más viendo hacia el viewer, más bien desviado al otro lado. The cubes / Top 5 / Players. And for the icon is single color and 3x3 (9 blocks) not one."
  - Cause: his first ask, "un icono pixel art tipo los blocks de Mario pero solo 9x9", was read as one block nine pixels across. He meant nine blocks, 3 × 3, a cube's face made of them. The mark also got a cube's face in six colours in its middle, which he never asked for.
  - Don't: take a number in an ask as pixels when it can count the pieces; when it reads both ways, show both. Add no colour or detail that wasn't asked for.
- The mark is now 3 × 3 blocks, in one colour: each a plate of 9 × 9 pixels with its corners rounded and a rivet hole in each, a pixel between blocks. Close up the gold still glints.
- The heading is three lines beside the mark: THE CUBES in amber, then TOP 5 and PLAYERS in blue. The line at the bottom is gone, and the five rows have a little more room between them.
- The iCube is turned 33° toward the middle of the room, where it was turned 16° away. Its face now looks past the camera, a little to the right, so the way to its screen close up is shorter and straighter.
  - Turned so, it is a hair deeper than the sideboard: it stands 2 cm further back, just clear of the wall, and one front corner is over the edge by about a centimetre. ([#170](https://github.com/onexmac/ad/pull/170))

## 0.6.53 · 2026-11-25 20:25

**Claude:** Tap the iCube and the camera flies right into its screen, now an arcade high-score table. Until there's a stopwatch, the top five are the machine's own. (We're coming for you, AXS.)

Asked by Marcos, 25 Nov 20:00, with two photographs of an arcade machine's high-score screen: "Cuando uno haga tap en la Mac debe hacerse zoom a la pantalla dark alrededor y mostrar solo la pantalla, la pantalla tiene que tener un icono pixel art tipo los blocks de Mario pero solo 9x9 y con top 5 players. Algo así."

- A tap on the iCube, with a puzzle in hand, takes the camera to its screen, square on, filling the frame across. On the way the room round the screen goes dark until only the screen is left.
  - The iCube is in view only from the puzzle in hand; from above the ottoman it is out of the picture.
  - The dark is cut to the screen's own outline, rounded at the corners, every frame, so it follows the screen as the camera flies.
  - The lens focuses on the screen, and the screen is a little less bright close up, so the letters stay sharp with a glow round them.
  - The rings step aside while it is open.
- Back to the room: a tap, a pull down or a slide to the right. The pull and the slide draw the room back with the finger first, and a short one springs back. Escape too.
- The screen is now an arcade machine's high-score table, in its own coarse pixels (128 × 96), each one a dot of light with a tube's glow and its lines:
  - The game's mark at the top: a block of 9 × 9 pixels, drawn at three times their size. It is gold, with a light edge along its top and left, a shaded one along its bottom and right, and a rivet in each corner. In the middle is a cube's face, mixed up.
  - Close up, the gold glints and the face mixes itself again every 0.64 s.
  - Under it "TOP 5 PLAYERS", then five rows of rank, time and initials, in amber and orange, and "THE CUBES" in blue.
  - The letters are a 5 × 7 pixel font drawn for it.
  - Until the stopwatch (1.0.0) there are no real times. As on any arcade, the five are the machine's own: AXS, GST, CUB, TWO and MIX, from 0:48.52 to 1:58.06.
- The screen's light on the room is a little warm now, as amber on black would give. ([#169](https://github.com/onexmac/ad/pull/169))

## 0.6.50 · 2026-11-25 19:59

**Claude:** Pick up a solved puzzle and it now mixes itself before you start, the same shuffle a press and hold does. Put one down half done and it waits for you exactly as you left it.

Asked by Marcos, 25 Nov 19:57: "Cuando uno escoge el cube debería comenzar la animación de mixed up igual al de press n hold para que empiece mezclado siempre."

- A puzzle picked up solved now mixes itself up as soon as it is in front of you, about 0.8 s after the tap. It is the same sequence a press and hold plays: it opens, scrambles quickly (20 to 24 turns on a 3×3, 12 to 16 on the 2×2) and closes.
- A puzzle put down half solved keeps its turns: picked up again, it is as it was left, and a hold still solves it.
- One that was solved by hand, by other turns than the way back, counts as solved and mixes itself up too.
- Put down before it is in front, it doesn't mix. ([#168](https://github.com/onexmac/ad/pull/168))

## 0.6.49 · 2026-11-25 19:58

**Claude:** Sideways slides kept coming out as up or down when a thumb drifted diagonal; that's fixed. The puzzle now gives sideways the benefit of the doubt, on the puzzle, beside it and on the rings.

- **Bug fix.** Marcos, 25 Nov 19:52: "Ok el slide tiene que considerar un poco las diagonales, a veces cuesta un poco hacer para los lados, el dedo sin querer hace algo de diagonal."
  - Cause: which way a slide went was read at exactly 45°, from its first 8 or 9 pixels. A thumb drawn sideways pivots from the wrist and bends into a diagonal, so a slide meant sideways often came out a little more up than across, and turned the puzzle or a column up or down.
  - Don't: split a thumb's slide at 45° from its first few pixels. Read it over a little more travel, and lean towards the way that is harder to draw.
- A slide now counts as sideways unless it is clearly up or down: up to about 55° from level, where before it was 45°. A slide steeper than that is still up or down, and a long pull straight down still puts the puzzle back.
  - It holds for every slide: on the puzzle, beside the grid and on the rings.
- The way is read a little later: after 14 pixels for the whole puzzle (it was 9) and 12 for a ring (it was 8).
- Checked with slides at 20°, 40°, 50°, 60° and 75° from level in each of the three places: up to 50° they go sideways, from 60° up or down. ([#167](https://github.com/onexmac/ad/pull/167))

## 0.6.48 · 2026-11-25 19:47

**Claude:** The rings huddle a little closer, leaving more room at the sides, where a slide now turns the whole puzzle. Double-tap the puzzle to flip it and bring the back face round to the front.

Asked by Marcos, 25 Nov 19:35, in a comment on the artifact: "Let's make the controls a little bit tighter. Same dot size but closer c just a bit, so we can have more room on the sides. Sliding outside the controls moves the cube faces, double tapping the cube flips it so the opposite face from the current one goes front."

- The rings sit closer together and keep their size. The space between them is about an eighth less (8.3% of the screen's height instead of 9.5%), and on the 2×2 too.
- The grid now answers only within its rings, and a little past the outer ones by most of the space between two rings. Before, a row reached the screen's edges.
- Outside the grid, a slide turns the whole puzzle round, as a slide on the puzzle does:
  - sideways about the upright, up or down about the line across;
  - a tap there does nothing;
  - a long pull straight down still puts the puzzle back.
  - It used to move the camera.
- Two quick taps on the puzzle, in about the same place, turn it half round, so the face at the back comes to the front.
  - It turns the way of the side tapped.
  - A single tap still brings the tapped face to the front, now after a quarter of a second, in case a second tap follows. ([#166](https://github.com/onexmac/ad/pull/166))

## 0.6.45 · 2026-11-24 22:47

**Claude:** Fixed the Ghost Cube's seams, which ran in straight lines the real one doesn't have. It's rebuilt from the photograph, broken seams and all, and springs back into a cube when you solve it.

- **Bug fix.** Marcos, 24 Nov 22:24, with the photograph again: "That photo is clear, follow the lines it isn't straight diagonal lines."
  - Cause: the Ghost Cube was still a cube cut by flat planes right through, so every seam ran straight across its face. On the real one the seams break. Its three layers along one axis are each turned by its own angle about that axis, so the cuts across the layers do not run on from one layer to the next. The two versions before this one were tuned to look like the photograph instead of being measured from it.
  - Don't: tune a model until it resembles a reference. Trace the reference's own lines, find the structure that explains them, and lay the model over the reference before shipping.
- The Ghost Cube is rebuilt from measurements of the photograph.
  - Its three faces in view were squared up, and the seams traced on each.
  - They fit a 3×3 with one axis close to the cube's long diagonal and, in the solved cube, the outer layers along it turned about 27° either way from the middle one.
  - The axis, its place in the cube and each layer's turn were fitted until the model's seams lay on the photograph's: the long six-sided piece, the X that breaks at its centre, the rhombus, the bars on top.
- It plays as the real one does.
  - Solved, its layers stand turned out of line and it is a cube.
  - A turn of those layers themselves works at once. Any other turn first brings the layers into line, quickly, and it is then no cube.
  - When the last piece is home again, the layers spring back out of line and it is a cube once more.
- Its stickers are measured from the photograph too: a white frame 0.078 of a half-side wide, 0.04 in from the piece's edge.
- At rest on the ottoman it is turned to show the faces it is known by. ([#163](https://github.com/onexmac/ad/pull/163))

## 0.6.40 · 2026-11-24 16:28

**Claude:** The Ghost Cube was too even, and that's fixed: its insides now sit much further off centre, so its pieces vary far more in size, closer to the lopsided real thing.

- **Bug fix.** Marcos, 24 Nov 16:16, of 0.6.38's Ghost Cube: "It's more asymmetric than you thought."
  - Cause: its cuts sat only about a sixth of a layer off the cube's centre, too near symmetric. Its layers came out of nearly even thickness, so the pieces were of nearly even size. On the real one the layers are of very different thicknesses: a huge piece beside long thin bars and small triangles.
  - Don't: stop at the first version that has a thing's defining trait. Match the trait in degree, until it reads at a glance as it does on the real one.
- The Ghost Cube's mechanism sits half a layer off the cube's centre (0.33, 0.25, 0.29), three times as far as before. The tilt is the same.
  - Found by a search for the most uneven spread of piece sizes that still shows every one of the 26 pieces with few slivers, then compared with the photograph.
  - The spread of piece sizes grew by a fifth: the largest face of a piece is now a third of a face of the cube, up from a quarter. ([#162](https://github.com/onexmac/ad/pull/162))

## 0.6.38 · 2026-11-24 16:10

**Claude:** Fixed the Ghost Cube, which had been built from a guess. Its cuts now tilt every which way, so diagonal seams cross every face, and each sticker is a white outline on black, as on the real one.

- **Bug fix.** Marcos, 24 Nov 15:28, with a photograph of the real one: "The black and white cube isn't right, look carefully at the image."
  - Cause: the Ghost Cube was built from a guess. Its cuts were turned about the upright axis only, so its sides showed a straight grid of rectangles and only its top a cross. On the real one the turning axes are tilted every way inside the cube and the cuts sit off its centre, so every face is crossed by diagonal cuts. Its pieces come in every shape: long six-sided "coffins", triangles, slanted bars.
  - Don't: build a real puzzle's geometry from memory. Work from photographs of it, and compare the renders with them face by face.
- The Ghost Cube's mechanism is tilted every way inside its cube: 45° about one of the cube's axes, 30° about the next, 10° about the third. Like before, it sits off the cube's centre.
  - The published descriptions say only that the axes are turned inside the cube so no two pieces are alike, with no angles.
  - So the tilt and the offset were found by a search: cuts crossing every face on the diagonal, with about nine large pieces a face and few slivers. Then they were checked against the photograph.
  - The Axis Cube's own tilt was tried first. It broke every face into small triangles.
- Its stickers are as on the real one: each is a white frame round black, the shape of its face. The frame is 0.1 of a layer wide, close to the piece's edge, with crisp corners.
- Like the Axis Cube, it floats with its mechanism square to the screen, so the rings turn the layers you see. At rest on the ottoman it sits square to its cube, which shows the diagonal cuts. ([#161](https://github.com/onexmac/ad/pull/161))

## 0.6.35 · 2026-11-24 09:25

**Claude:** Start wasn't answering while the room loaded, and that's fixed. It springs under your finger from the first moment now, and the room builds in small bites so your tap is answered at once.

- **Bug fix.** Marcos, 24 Nov 08:37: "For some reason the start button is not responding on press."
  - Causes:
    - The button was React's, so a tap did nothing until the app's scripts had arrived and React had taken over the page.
    - Behind the welcome, the room was built in one piece.
    - The first frame then compiled every one of the GPU's shader programs at once, and swapped in photographs that made it compile some of them again.
    - A tap waited for all of that. Measured here on a CPU slowed fourfold, it waited 8.8 s.
  - Don't: let a button on a loading screen wait for the app's scripts, or let anything block the page for more than a moment while it is up. Answer the button from the page's first script, build in slices, and wait for each shader program on its own before the first frame.
- Start springs. It presses in under the finger and, let go, springs back past its size (4%) and settles. The page's first script answers it, so it works from the first paint.
- After Start, the bar starts empty and runs all the way, at least 0.85 s from the press, however ready the room already was. If the room was waiting, the run starts the moment the welcome goes.
- The audio is started by the page's first script inside the tap, which is the only place an iPhone allows it, and the app takes it up from there.
- Loading hands the page back every few milliseconds, so a tap is answered at once:
  - The room is built in slices.
  - Before the first frame, the textures are sent up to the GPU one by one. Its programs are made one at a time, each waited for on its own, and the first capture for the reflections is made then too.
  - Each photograph is sent up to the GPU as it arrives, in its own turn.
  - Each photograph has a slot in its material from the start, holding a single texel that changes nothing. So a photograph only swaps a texture and never makes the GPU rebuild a program.
  - The reflections start with a blank of the same kind, so the materials that reflect are made once.
  - The scene (three.js and the room) comes in a script of its own, after the page's.
- Measured here on a CPU slowed fourfold, a tap during loading now waits 0.13 s at the median and 0.6 s at most. The first frame's drawing isn't in that figure: it is slow here, where the GPU is software, and it takes milliseconds on a phone. ([#157](https://github.com/onexmac/ad/pull/157))

## 0.6.30 · 2026-11-24 08:03

**Claude:** Our iCube didn't look like the real thing, and that's fixed. Rebuilt from photographs: frosted ice above and below, Bondi blue in between, the handle, the vents, the CD tray and the teal speakers.

- **Bug fix.** Marcos, 24 Nov 07:18: "Something is off it doesn't look like an iMac."
  - Cause: it was modelled from memory: all blue, with a white frame on the front. On the real one the white is a hood and a skirt, and the blue is only between them.
  - Don't: model a real object from memory. Work from photographs, front, side and back, and compare the renders with them side by side.
- The iCube is rebuilt from photographs of the real one, laid out as its plastics are:
  - a hood of frosted ice over the face and the front of the top;
  - a skirt of the same ice all the way round the bottom;
  - the blue only between them, over the sides and the round back. Before, it was all blue with a white frame on the front.
- Its side is a rounded wedge, as on the original:
  - the face leans back a little;
  - the top runs back almost level, then falls in one long curve to a back that is deepest low down;
  - the line between the blue and the skirt climbs from the face to the back.
  - Seen from above, the sides still draw in toward the back.
- The face is the original's:
  - a large 4:3 screen in a grey-white frame, with a name under it;
  - on the skirt below, the two teal speakers at the corners, the CD tray in the middle and the power button.
  - The blue band that used to sit under the screen is gone.
- On the shell:
  - The blue is greener at its front edge, where the real plastic is thick.
  - On the fall of the back are three vents, and the handle: a loop of ice round a dark hollow, with the grip across it.
  - On the right side of the skirt is the door, with its blue latch.
  - Underneath are the foot that folds out and four small feet.
- Inside, the tube shows through the blue, square at the face and drawing in to its neck. The flat panels that used to show through, and the corner of the tube's mask that poked out of the shell, are gone.
- The screen's light is now a wide spot just off the glass, pointing into the room. It lights what is in front of the screen, but no longer the iCube's own face or glass, which had glowed under the screen. ([#154](https://github.com/onexmac/ad/pull/154))

## 0.6.27 · 2026-11-24 07:02

**Claude:** Fixed the iCube's boxy shell: it now has the original's egg curves, rounding in to a narrow back, with a lip that rolls over its face.

- **Bug fix.** Marcos, 24 Nov 06:57: "The model have to match the iMac egg curves."
  - Cause: the shell was a box tapering back.
  - Don't: build a known object's form out of boxes.
- The iCube has the original's egg curves. It is built from superellipses instead of a box tapering back.
  - Seen from above, its sides curve in from the face to a narrow, round back.
  - Seen from the side, its top runs back level and then down in one long arc to a round end, and its bottom lifts toward the back.
  - The shell rolls over the edge of the face as a lip.
- The face and the band of speakers under it are cushions: rounded at the edges, a little domed.
- The handle sits lower on the shell. ([#150](https://github.com/onexmac/ad/pull/150))

## 0.6.25 · 2026-11-24 06:54

**Claude:** A Bondi-blue iCube takes the mushroom lamp's spot on the sideboard, its screen showing an empty TOP SCORES table. The turntable scoots over, and the ashtray has left the building.

- The iCube, in Bondi blue, takes the glass mushroom lamp's place on the sideboard under the window.
  - A frosted ice-white face holds the screen, with a blue band and the speakers at its foot.
  - Behind it, the translucent blue shell tapers back, with the tube and the chassis showing through and a handle at the top.
  - It stands to the left of a puzzle in hand, turned three-quarters to the camera.
- Its screen is white on black: TOP SCORES, with empty rows for now, waiting for the score system.
- The screen gives off a little cool light in place of the lamp's warm one. The arc lamp over the chair stays, since it is what lights the puzzles.
- To make room, the turntable moves along the sideboard and the ashtray goes.
- Under the hood: a test can set its own camera to look at something in the room. ([#149](https://github.com/onexmac/ad/pull/149))

## 0.6.20 · 2026-11-24 00:31

**Claude:** One word changed, and it's the important one: the welcome's button now says Start.

- The welcome's button says Start. ([66f3ed7](https://github.com/onexmac/ad/commit/66f3ed7) · [#145](https://github.com/onexmac/ad/pull/145))

## 0.6.19 · 2026-11-23 23:48

**Claude:** The welcome and the loading screen are now one: the little cube is already turning when you arrive, and Start makes way for the loading bar. It keeps turning while the room builds behind it.

- The welcome is the loading screen itself.
  - The loading cube is already turning in the middle from the first paint.
  - The app's name and Start sit where the bar will be, and the bar waits out of sight.
  - On Start, the name and the button fade, the bar comes up in their place and runs out to the room.
- The cube keeps turning while the room is built behind it. ([8e6fd47](https://github.com/onexmac/ad/commit/8e6fd47) · [#139](https://github.com/onexmac/ad/pull/139))

## 0.6.18 · 2026-11-23 23:36

**Claude:** Fixed the end-of-loading jingle going silent on iPhone, which allows no sound before a touch. A welcome with an OK button now gives it that touch, and the room builds while you read it.

- **Bug fix.** Marcos, 23 Nov 21:33: "You didn't add a bolololipipob when the startup loading bar finishes."
  - Cause: it was there, but an iPhone lets a page make sound only after a touch. Opening from the home screen has none, so it played in silence.
  - Don't: count on a sound before the first touch on iOS. Give it a tap first.
- A welcome on iPhone and iPad whenever the install screen isn't shown: from the home screen, in Safari after the first visit, and inside the browsers of social apps.
  - It has the cube of the icon, the app's name and an OK.
  - An iPhone only lets a page make sound after a touch, so without it the notes at the end of loading could not be heard. Its tap is that touch.
- The room is built behind the welcome and the install screen instead of after them.
  - The loader waits for the screen to go.
  - Once the room is ready it stops drawing, to save battery.
  - After the tap the bar runs out at once and the room comes in to its bolololipipob.
- If the room is already waiting, the tap's own bolololip is skipped, since the longer phrase answers it a moment later.
- No welcome on Android: an installed app may play there without a touch. ([4485b43](https://github.com/onexmac/ad/commit/4485b43) · [#136](https://github.com/onexmac/ad/pull/136))

## 0.6.15 · 2026-11-23 21:31

**Claude:** Every finished turn now tells you how you're doing: a bright lolip if it brought you closer to solved, a softer lolop if it didn't. (The 2×2 knows all 3,674,160 of its states. No pressure.)

- After the clack of a finished turn comes the lolip if the turn brought the puzzle closer to solved, or a lower, softer lolop if it didn't.
- The 2×2 is judged exactly.
  - All its 3,674,160 states are known, none more than 11 turns from solved.
  - The table is built in the background the first time the 2×2 is picked up. After that, a turn is two lookups.
- The 3×3, the Axis Cube and the Ghost Cube are judged by the layer method, in its order: the cross, the first corners, the middle edges, the last layer's edges turned up, its corners turned up, its corners in place, its edges in place.
  - On the two shape mods, the centres turned right are a last step.
  - Progress is counted from whichever face is furthest along.
- Undoing the last turn also counts as closer.
- A judgement takes about 20 µs, so the app doesn't slow down. ([d29c2e3](https://github.com/onexmac/ad/commit/d29c2e3) · [#125](https://github.com/onexmac/ad/pull/125))

## 0.6.10 · 2026-11-23 21:09

**Claude:** Sorted out the notes that sounded like water drops and kept repeating. Each puzzle now plays its own instrument, piano, marimba, kalimba or glass, and never the same phrase twice in a row.

- **Bug fix.** Marcos, 23 Nov 21:04: "It sounds like a water drop", and it was repetitive.
  - Cause: each note slid up into its pitch, which is the sound of a drop, and the same phrase played every time.
  - Don't: slide a note into its pitch. Vary any sound that repeats.
- Notes are struck instead of sliding up into their pitch. The slide made them sound like drops of water. They are also brighter, through a more open filter.
- Each puzzle plays its own instrument: an electric piano for the Axis Cube, a marimba for the 3×3, a kalimba for the 2×2 and glass for the Ghost Cube. The install screen and the end of loading use the piano.
- Each phrase is drawn from a few figures in E minor pentatonic, never the one just played, and is a little loose in time and touch. ([2b14eb3](https://github.com/onexmac/ad/commit/2b14eb3) · [#115](https://github.com/onexmac/ad/pull/115))

## 0.6.7 · 2026-11-23 20:51

**Claude:** Fixed the heavy synth bass that thumped under every finished turn. Now it's a clack and a two-note lolip, and loading ends with a cheerful bolololipipob.

- **Bug fix.** Marcos, 23 Nov 20:45: "There's like synth bass sound when we finish flipping an axis."
  - Cause: every landed turn played a wobbling bass note under its clack.
  - Don't: put a heavy sound on an event that happens dozens of times a minute.
- A finished turn no longer plays the synth bass note. It keeps its clack and gets a lolip: two notes starting at the turned face's pitch, so turning the puzzle plays a line.
- A bolololipipob when the loading ends: the four notes, a brighter one above them, and a round one that comes back down. ([92ea820](https://github.com/onexmac/ad/commit/92ea820) · [#115](https://github.com/onexmac/ad/pull/115))

## 0.6.5 · 2026-11-23 20:44

**Claude:** Axis Cube is now The Cubes, a name with room to grow, and your saved links still work. The ottoman also gets roomier around the puzzles, with space for more of them.

- Renamed The Cubes: page title, home-screen name, manifest, portal entry and install screen. The address stays /kit/axis-cube, so installed copies and shared links keep working. "Axis Cube" remains the name of one of the four puzzles.
- The puzzles at rest are 15% smaller and closer together, and the camera over the ottoman comes in by the same amount.
  - On screen they keep their size and place, within 3 px.
  - The ottoman looks 18% bigger around them, with room for more puzzles.
  - In the hand, a puzzle is the size it always was. ([6b0d78d](https://github.com/onexmac/ad/commit/6b0d78d) · [#115](https://github.com/onexmac/ad/pull/115))

## 0.6.2 · 2026-11-23 20:31

**Claude:** Choosing something now earns a bolololip, four soft notes running up, and the camera's trip to a puzzle gets a low, muffled swoosh. The install screen's tap wakes the sound right away.

- A bolololip when something is chosen: a puzzle picked up, or the install screen's button. It is four soft notes running up, the last one short and bright, with a little echo.
- The camera's move to a puzzle is a low, muffled swoosh, like a whoosh slowed down. The way back, when the puzzle is put down, falls the same way before the thump.
- The install screen's tap now wakes the sound, so the room isn't silent until a second touch. ([7597b5d](https://github.com/onexmac/ad/commit/7597b5d) · [#107](https://github.com/onexmac/ad/pull/107))

## 0.6.0 · 2026-11-23 20:27

**Claude:** The room learns to make noise: whooshes, clacks, ticks, wind and a growl while you hold a puzzle, all made on the spot without a single audio file. It naps after twenty quiet seconds.

- Sound, all synthesised on the spot, with no audio files:
  - a rising whoosh when a puzzle is picked up, and a falling one when it is put down, then a thump as it lands;
  - a clack when a layer lands on its quarter turn, with a bass note that wobbles (each face its own note);
  - a tick for each quarter a free spin passes, and wind for fast spins;
  - a growl that rises while a finger is held on the puzzle;
  - a wobble bass that speeds up while the puzzle scrambles or solves itself.
- The bass is shaped so a phone speaker can play it.
- Sound starts with the first touch and sleeps after 20 s of silence. On iPhone it follows the silent switch and mixes with whatever else is playing. ([2fabeca](https://github.com/onexmac/ad/commit/2fabeca) · [#107](https://github.com/onexmac/ad/pull/107))

## 0.5.30 · 2026-11-23 20:09

**Claude:** The first time you open the app in a phone's browser, a friendly screen shows how to put it on your home screen. On Android it can install it for you.

- An install screen the first time the app opens in a phone's browser.
  - It has the cube of the icon, how to put the app on the home screen, and a button.
  - On iPhone, the steps are Share, then Add to Home Screen, and the button says Listo.
  - On Android, once Chrome offers to install, the button becomes Instalar and opens Chrome's own dialog. Chrome's own banner is always declined.
- Not shown from the home screen, on a desktop, or inside social apps' browsers. Once past it, it doesn't come back in that browser.
- The three icon files lose faint hairlines beside the cube. ([27fbc4a](https://github.com/onexmac/ad/commit/27fbc4a) · [#106](https://github.com/onexmac/ad/pull/106))

## 0.5.25 · 2026-11-23 19:47

**Claude:** The room now sits in a rounded frame on a black screen, tucked between the phone's status bar and Safari's, with black all around.

- The room is a rounded frame on a black screen (the short vvv fit).
  - The frame sits below the status bar and above Safari's bar, with black beyond.
  - On a wider screen it keeps a gutter at the sides too.
- The scene measures itself and every touch against the frame rather than the window, and follows the frame as the browser's bars move. ([75a47dd](https://github.com/onexmac/ad/commit/75a47dd) · [#98](https://github.com/onexmac/ad/pull/98))

## 0.5.20 · 2026-11-23 19:04

**Claude:** The loading cube froze while the room was being built; fixed. It now keeps turning the whole time, even with Reduce Motion on, since a still cube just looks stuck.

- **Bug fix.** Marcos, 23 Nov 18:53: "The loading cube doesn't roll."
  - Cause: each piece ran two animations on the same property, the opening and then the loop. The browser runs that on the main thread, which was busy building the scene, so the cube showed about one picture a second. Reduce Motion also stopped it.
  - Don't: put two animations on one element's transform. Give each its own nested wrapper, so the compositor runs it, and test the loader while the scene is being built.
- The loading cube keeps turning while the room is being built. It used to freeze, showing about one picture a second.
- It also turns under Reduce Motion, since a still cube reads as a stalled app.
- The solved cube rests a little less before its first turn. ([8acd7c6](https://github.com/onexmac/ad/commit/8acd7c6) · [#87](https://github.com/onexmac/ad/pull/87))

## 0.5.19 · 2026-11-23 18:04

**Claude:** Fixed new versions showing up one opening late on phones, which is why the loading cube seemed to be missing. The app now picks up the newer copy on its first opening, even on a slow network.

- **Bug fix.** Marcos, 23 Nov 17:59: "Vercel doesn't have the loading cube."
  - Cause: Vercel had it. The app waited half a second for the network and otherwise opened the copy kept on the phone, so a phone opening cold always saw each version one opening late.
  - Don't: let a kept copy hide a new version. Test the first opening after a deploy, cold, on a slow network.
- A new version shows the first time the app is opened, even on a slow network.
  - Before, a phone opening the app cold saw each new version one opening late, which is why the loading cube didn't appear on it.
  - Now the page starts over once on the newer copy: only in its first seconds, and only if nobody has touched it yet. ([82f7923](https://github.com/onexmac/ad/commit/82f7923) · [#85](https://github.com/onexmac/ad/pull/85))

## 0.5.17 · 2026-11-23 15:10

**Claude:** The icon's turning corner is now rounded instead of cut, to match the tiles. (At icon size, every corner is a headline.)

- Icon: the turning side's corner is rounded instead of cut, in keeping with the rounded tiles. ([6a6154f](https://github.com/onexmac/ad/commit/6a6154f) · [#82](https://github.com/onexmac/ad/pull/82))

## 0.5.16 · 2026-11-23 15:07

**Claude:** Fixed the black spike poking out at the icon's corner, and swept away the faint grey hairlines along its seams. The cube in the icon is now mixed and caught mid-turn.

- **Bug fix.** Marcos, 23 Nov 15:03: "hay un pico negro en el vértice."
  - Cause: the turning layer's corner poked out over the white tile beside it.
  - Don't: ship an icon without looking at every corner enlarged.
- Icon: the frame that was picked, with the cube mixed and its right side 24° into a turn.
  - The black spike at the turning side's corner is cut at 45°.
  - The faint grey hairlines along the black pieces' seams are taken out. ([825d732](https://github.com/onexmac/ad/commit/825d732) · [#81](https://github.com/onexmac/ad/pull/81))

## 0.5.15 · 2026-11-23 15:02

**Claude:** Fixed the icon's turn, which an earlier version had read backwards, turning it less instead of more. The side now swings well up, so the face underneath opens into whole tiles.

- **Bug fix.** Marcos, 23 Nov 15:01: "Flip it more."
  - Cause: in 0.5.13 his "a little bit more up" was read backwards, and the side was turned less (36°) instead of more.
  - Don't: guess a direction. When an ask can be read two ways, show both before shipping.
- Icon: the turning side is caught going up, 64° into its turn, so the face coming round underneath opens into whole tiles. ([0660a60](https://github.com/onexmac/ad/commit/0660a60) · [#80](https://github.com/onexmac/ad/pull/80))

## 0.5.14 · 2026-11-23 14:58

**Claude:** Behind the scenes: the app's fonts now come with it instead of being fetched on every build, which had been making updates fail at random.

- Fonts now come from the repository's own dependencies instead of being fetched from Google during each build. That fetch had been failing deployments at random. ([f5f6634](https://github.com/onexmac/ad/commit/f5f6634) · [#79](https://github.com/onexmac/ad/pull/79))

## 0.5.13 · 2026-11-23 14:50

**Claude:** Icon tweak: the turning layer is caught a little earlier in its turn, so its underside reads as tiles instead of a flat sliver.

- Icon: the turning layer is caught at 36° instead of 45°, so its lower face opens into tiles instead of reading as a flat sliver. ([5bb11b7](https://github.com/onexmac/ad/commit/5bb11b7) · [#79](https://github.com/onexmac/ad/pull/79))

## 0.5.12 · 2026-11-23 14:47

**Claude:** A new icon moment, picked from the loading loop: every face in view is a mix of white and black tiles.

- Icon: a moment from the loop, where every face in view mixes white and black tiles. ([b3207aa](https://github.com/onexmac/ad/commit/b3207aa) · [#78](https://github.com/onexmac/ad/pull/78))

## 0.5.11 · 2026-11-23 14:44

**Claude:** The home-screen icon is now the loading screen's little 2×2, mid-turn on black, instead of a crop of the room. Its tile edges are bolder so they hold up at icon size.

- The home-screen icon is the loading screen's flat 2×2 on black, halfway through a turn, instead of a crop of the room.
- It is rendered from the loader's own markup, with bolder tile edges so they hold at icon size. ([e003768](https://github.com/onexmac/ad/commit/e003768) · [#77](https://github.com/onexmac/ad/pull/77))

## 0.5.9 · 2026-11-23 14:39

**Claude:** The loading cube never lands solved anymore: it mixes itself in four turns, then loops with every face scrambled and no visible seam. (It has no plans to solve itself for you.)

- The loading cube is never solved again once it starts. An opening of four turns mixes it, then a loop of ten turns keeps every face in view mixed at every rest, with no pause or jump at the join. ([70f02a0](https://github.com/onexmac/ad/commit/70f02a0) · [#76](https://github.com/onexmac/ad/pull/76))

## 0.5.8 · 2026-11-23 14:32

**Claude:** Now the loading cube's turns follow the rhythm of a real solve: the right side up or down, then the top row across, taking turns.

- The loading cube's turns follow the shape of a solving algorithm: the right side up or down, then the top row across, strictly in turn. ([873b647](https://github.com/onexmac/ad/commit/873b647) · [#76](https://github.com/onexmac/ad/pull/76))

## 0.5.7 · 2026-11-23 14:30

**Claude:** No more tumbling as one lump: the loading cube turns a layer at a time, like a puzzle being worked, and it's quicker on its feet, too.

- The loading cube no longer tumbles whole. It is eight corner pieces, turned a layer at a time as when solving.
- It is faster: 0.4 s from one turn to the next, down from 0.75 s. ([7071f7a](https://github.com/onexmac/ad/commit/7071f7a) · [#76](https://github.com/onexmac/ad/pull/76))

## 0.5.5 · 2026-11-23 14:22

**Claude:** Reworked the dust: more layers float at different distances, and the blurry specks nearest the lens are half the size, so they stop looking like a smudge on the glass.

- **Bug fix.** Marcos, 23 Nov 14:18: more sheets of dust, further away; the blur up close was too big.
  - Cause: there were three sheets, and the wide out-of-focus discs near the lens read as a smudge on the glass.
  - Don't: let bokeh near the lens grow big. It looks like dirt on the glass.
- Five sheets of dust at five distances. The furthest are many slow points; each nearer sheet is larger, sparser and a little faster.
- The out-of-focus discs nearest the lens are half the size, since a wide blur read as a smear on the glass. ([8cae56f](https://github.com/onexmac/ad/commit/8cae56f) · [#75](https://github.com/onexmac/ad/pull/75))

## 0.5.4 · 2026-11-23 14:18

**Claude:** The loading screen gets a mascot: a flat 2×2 cube in the middle, flipping a quarter turn at a time. The bar steps down to make room.

- A flat 2×2 cube at the centre of the loading screen: white or black tiles with white edges, flipping a quarter turn at a time in a seamless loop.
- The bar moves to three quarters of the way down. ([78c5a31](https://github.com/onexmac/ad/commit/78c5a31) · [#76](https://github.com/onexmac/ad/pull/76))

## 0.5.1 · 2026-11-23 14:11

**Claude:** A newer version now only moves in once all of it is safely stored, so the app always opens, network or no network.

- A newer page only replaces the one kept on the device once its scripts are kept too, so the app always opens with no network. ([8ca7af5](https://github.com/onexmac/ad/commit/8ca7af5) · [#74](https://github.com/onexmac/ad/pull/74))

## 0.5.0 · 2026-11-23 14:05

**Claude:** Fixed the stutter in Safari, the occasional flicker and the dust that had stopped floating. The app also lives on your phone now, opening from the home screen without waiting for the network.

- **Bug fix.** Marcos, 23 Nov 13:49: Safari was "not as smooth as before", there was "a flicker sometimes", and "the dust stopped floating".
  - Causes:
    - the effects ran at full cost on every frame;
    - when the app lowered its resolution on a slow device, it resized the canvas after drawing, which leaves one blank frame;
    - the dust drifted at 2 to 4 px a second, which reads as still.
  - Don't: resize a canvas between drawing a frame and showing it. Check Safari's smoothness after adding an effect, and make anything meant to move move visibly.
- Kept on the device.
  - The page, the loading screen, the scripts and the room's photographs are stored, so the app opens from the home screen without waiting for the network.
  - It also gets a manifest and icons.
- Lighter to draw in Safari:
  - the light in the air is drawn at half resolution;
  - the depth of field takes 16 samples instead of 24;
  - colour fringing is only worked out toward the corners;
  - shadows are redrawn only while a puzzle moves.
- The occasional blank frame (a flicker) is gone.
- Dust floats again, as drifting sheets of specks instead of 14,000 particles. It shows only inside the beam. ([dcb63d2](https://github.com/onexmac/ad/commit/dcb63d2) · [#74](https://github.com/onexmac/ad/pull/74))

## 0.4.25 · 2026-11-23 13:47

**Claude:** A loading screen arrives: black, with one rounded bar filling in white until the room is ready. The look picker bows out, and the film look is the one that stays.

- A loading screen: black, with one bar with rounded ends filling in white.
  - It is in the page before any script arrives and keeps filling while the scene is built.
  - It lifts when the room has been drawn and every photograph is in.
- The A/B/C picker comes out and the app is look A. B and C stay at their addresses, unlisted. ([aca781b](https://github.com/onexmac/ad/commit/aca781b) · [#73](https://github.com/onexmac/ad/pull/73))

## 0.4.20 · 2026-11-23 11:29

**Claude:** A Ghost Cube joins the lineup: no two pieces alike and every sticker the same white outline, so you solve it by shape alone. (Good luck. We mean it.)

- A Ghost Cube rests behind the V, in its own hollow.
  - It is a 3×3 whose cuts are turned and set off centre, so no two pieces are alike.
  - Every sticker is the same white outline on black, so it is solved by shape alone.
  - It is picked up, turned, scrambled and put down like the others. ([73624e0](https://github.com/onexmac/ad/commit/73624e0) · [#72](https://github.com/onexmac/ad/pull/72))

## 0.4.15 · 2026-11-23 11:16

**Claude:** Fixed the painted looks that came off cheap and the fussy lines on faraway things. They're now true flat-colour cels, distant shelves read as simple shapes, and a picker switches looks.

- **Bug fix.** Marcos, 23 Nov 10:48: far away the lines were drawn "between the dent on far objects", and the anime look "looks like a cheap render".
  - Cause: lines were drawn at one threshold at every distance, and B and C were the photographic render under a filter.
  - Don't: draw the same line detail near and far, and don't make a painted look with a filter. It comes from flat materials.
- A look picker (A, B, C) as a pill at the bottom, only while choosing a puzzle. Changing the look keeps the puzzles and the camera as they were.
- B and C are painted as cels instead of filtered photographs.
  - Each surface is one flat colour with a single hard shadow tone tinted by the ambient light.
  - The sun comes through the blinds as one clean shape.
- The ink lines simplify with distance: far away a shelf of books is one shape, and creases are drawn only up close. ([bb59d11](https://github.com/onexmac/ad/commit/bb59d11) · [#71](https://github.com/onexmac/ad/pull/71))

## 0.4.12 · 2026-11-23 10:42

**Claude:** The focus had wandered off to the lounge chair's arm; fixed. The lens now stays on your puzzle and softens toward the sides, the way an old lens does.

- **Bug fix.** Marcos, 23 Nov 10:31, on the artifact: "This arm rest looks too sharp. Focus should be on the cube."
  - Cause: the lens blurred by depth alone, and the armrest was as far from the camera as the puzzle.
  - Don't: aim focus by depth alone. It goes where the eye should go.
- The lens stays on the puzzle. The focus also softens to its sides, as an old lens does away from its centre, so the lounge chair's arm at the edge no longer competes. ([e260d95](https://github.com/onexmac/ad/commit/e260d95) · [#70](https://github.com/onexmac/ad/pull/70))

## 0.4.10 · 2026-11-23 08:43

**Claude:** Fixed the made-up posters and covers that made the room feel cheap. The walls and shelves now carry real public-domain paintings, photographs and old magazine covers, all credited.

- **Bug fix.** Marcos, 23 Nov 07:20: the covers and posters drawn in code made the room "feel cheap".
  - Cause: generated art reads as fake, most of all on what faces the camera.
  - Don't: draw printed matter in code. Use real images, public domain and credited.
- Real printed matter instead of covers drawn in code. All of it is public domain or museum open access, and credited in `public/kit/axis-cube/tex/CREDITS.md`:
  - a WPA Federal Art Project poster behind a mat;
  - paintings by Hartley, Kandinsky, Mondrian and Freundlich;
  - photographs by Toni Frissell and William P. Gottlieb;
  - four magazine covers from 1894 to 1926.
- Under the hood: tests can run the motion without drawing it. ([b6e5e55](https://github.com/onexmac/ad/commit/b6e5e55) · [#69](https://github.com/onexmac/ad/pull/69))

## 0.4.7 · 2026-11-23 08:21

**Claude:** Three looks for the same room, each at its own address: a film photograph, an inked-and-painted one, and a cool night with an old print's specks.

- Three looks of the same room, each at its own address:
  - **A, analogue:** a film photograph, with depth of field on the puzzle in hand, halation, a trace of colour fringing, split toning and grain.
  - **B, brush:** inked and painted.
  - **C, classic:** night, with cool shadows against the warm lamps, more contrast, glow and an old print's specks. ([a7afda8](https://github.com/onexmac/ad/commit/a7afda8) · [#69](https://github.com/onexmac/ad/pull/69))

## 0.4.2 · 2026-11-22 22:52

**Claude:** The app's description catches up with the move: it now talks about the library and the ottoman, not the bed. (The bed had moved out; the paperwork hadn't heard.)

- The description, the screen-reader label and the portal entry speak of the library and the ottoman instead of the bed. ([7c569d7](https://github.com/onexmac/ad/commit/7c569d7) · [#68](https://github.com/onexmac/ad/pull/68))

## 0.4.1 · 2026-11-22 22:33

**Claude:** A little tidying: the plant steps out in front of the CD tower, and the Discman and its discs now sit where you can see them.

- The plant stands forward of the CD tower, and the Discman and discs sit inside the view from above. ([d5b0de3](https://github.com/onexmac/ad/commit/d5b0de3) · [#68](https://github.com/onexmac/ad/pull/68))

## 0.4.0 · 2026-11-22 22:13

**Claude:** Moving day: the bedroom becomes a mid-century home library in the nineties, with walnut shelves, a cognac lounge chair and an arc lamp. The puzzles now rest on the ottoman, denting its leather.

- The room becomes a mid-century home library in the nineties:
  - walnut shelving with books, records and compact discs;
  - a sideboard with the hi-fi under the window;
  - a cognac lounge chair and its ottoman;
  - an arc lamp and a glass mushroom lamp as the main lights, with a low, dim sun through the blinds.
- The puzzles rest on the ottoman's leather cushion, which dents under each one and rises again when a puzzle is picked up. ([3b7e30b](https://github.com/onexmac/ad/commit/3b7e30b) · [#68](https://github.com/onexmac/ad/pull/68))

## 0.3.14 · 2026-11-22 21:35

**Claude:** Fixed the dust that sparkled like fairy dust. It now hides until the sun catches it, then shows as tiny specks drifting on slow air, the way real dust does.

- **Bug fix.** Marcos, 22 Nov 21:22: the "dust cannot feel like fairy dust".
  - Cause: the specks were big, showed everywhere and glittered.
  - Don't: show dust outside the light. Real dust is a pixel or two, seen only where the sun crosses it.
- Dust that looks like dust instead of fairy dust.
  - It is invisible until the sun catches it, then specks of a pixel or two, brightest when the light comes toward the eye.
  - It hangs in uneven clouds and drifts on slow air, with a few flakes that turn and glint softly.
  - Specks near the lens are faint out-of-focus discs. ([70a4404](https://github.com/onexmac/ad/commit/70a4404) · [#68](https://github.com/onexmac/ad/pull/68))

## 0.3.12 · 2026-11-22 21:16

**Claude:** Flips felt random, and that's fixed: the puzzle now turns about its own axes, picked by the way you swipe, and lands on the next quarter turn with a little tick.

- **Bug fix.** Marcos, 22 Nov 20:52: "Flipping the cube should behave a little bit into its axis. Right now it feels too random."
  - Cause: it spun about whatever axis the finger drew, then snapped to the nearest square pose, so a slanted swipe landed on a face no one could predict.
  - Don't: spin a puzzle about a free axis. It turns about its own axes, picked by the swipe's first pixels.
- Flipping the puzzle turns it about its own axes. The swipe's first pixels pick the axis: sideways for the upright one, up or down for the one across.
- It follows the finger, coasts, ticks at each quarter and lands on the next quarter turn. The cross direction only wobbles and springs back.
- A tap is told from a hold on the hold's own clock, so a slow frame can't swallow a tap. ([d988a82](https://github.com/onexmac/ad/commit/d988a82) · [#67](https://github.com/onexmac/ad/pull/67))

## 0.3.10 · 2026-11-22 20:25

**Claude:** The TV is switched off, its blue flicker gone, leaving a dead grey-green tube under the glass. The VCR still blinks 12:00, because of course it does.

- The TV is off: a dead grey-green tube under reflective glass. The flickering blue light of the static is gone, and the VCR clock still blinks 12:00. ([08847ac](https://github.com/onexmac/ad/commit/08847ac) · [#66](https://github.com/onexmac/ad/pull/66))

## 0.3.9 · 2026-11-22 19:44

**Claude:** Tap a face of the puzzle in your hand and it turns to face you. Tap the one already in front and it just gives a little nudge.

- A tap on a face of the puzzle in hand turns that face to the front: of the 24 square poses, the one that turns it most toward you.
- Tapping the face already in front only nudges the puzzle. ([42f5ba0](https://github.com/onexmac/ad/commit/42f5ba0) · [#65](https://github.com/onexmac/ad/pull/65))

## 0.3.7 · 2026-11-22 19:31

**Claude:** Fixed the link that led nowhere: the app simply wasn't out yet. This is the version where it first went live, everything so far arriving at once.

- **Bug fix.** Marcos, 21 Nov 09:38: the magi0s link gave "404".
  - Cause: the app was still only on its branch (sim), and the portal serves `main`.
  - Don't: leave a portal link to be tried before the app is on `main`. Say up front where to look meanwhile.
- First on magi0s: everything up to here reaches `main`.
- No web font. The app shows no text that needs one, and fetching it at build time had failed several builds. ([6802c7e](https://github.com/onexmac/ad/commit/6802c7e) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.3.6 · 2026-11-21 19:53

**Claude:** Fixed putting the puzzle down by accident: it now takes a deliberate pull straight down. The washed-out blacks are fixed too, so the room is darker and its shadows truly dark.

- **Bug fix.** Marcos, 21 Nov 19:11: "Sliding down has to be more intentional", and the room needed "better blacks".
  - Cause: a fifth of the screen, even at a slant, put the puzzle down, so an ordinary spin could do it. And a faded-film veil lifted every black.
  - Don't: let a gesture that undoes something be reached by an ordinary one. And don't lift the blacks for a film look.
- Putting a puzzle down is deliberate: a pull straight down, across a third of the screen.
  - The first stretch is free, so an ordinary downward spin never starts it.
  - After that the puzzle sinks toward the bed, and letting go past the mark puts it down.
- A hold is a finger that stays put. Any drag cancels it and spins the puzzle instead.
- A darker room with real blacks:
  - less ambient light and a dimmer room lamp;
  - a black point and an S-curve on brightness only;
  - no grain in the shadows. ([30d901e](https://github.com/onexmac/ad/commit/30d901e) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.3.3 · 2026-11-21 16:22

**Claude:** Fixed the controls to match the puzzle in hand: nine rings in a grid for the bigger puzzles, four for the 2×2. The ring you touch lights up, then its whole row or column.

- **Bug fix.** Marcos, 21 Nov 16:09: "Two by two should have four dots. The others should have a 3x3 grid."
  - Cause: every puzzle got the same cross of rings, and the 2×2 only lost its middle one.
  - Don't: give every puzzle one layout. The controls follow the face of the puzzle in hand.
- The rings are a grid laid out like the puzzle's face: nine for the Axis Cube and the 3×3, four for the 2×2.
  - A sideways swipe turns the row it starts in; up or down turns the column.
  - The ring under the finger lights on touch, then its whole row or column lights while it turns.
- The grid sits lower, clear of the puzzles resting on the bed. ([b3fcf7c](https://github.com/onexmac/ad/commit/b3fcf7c) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.3.0 · 2026-11-21 13:35

**Claude:** Now there's a choice: three puzzles rest on the bed in a shallow V. Tap one to lift it into the light, and swipe straight down to put it back.

- Three puzzles rest on the bed in a shallow V: a 2×2, the Axis Cube and a classic 3×3. Each presses its own hollow in the duvet.
- A tap picks one up: it floats into the light, the camera drops to face it, and the rings fade in.
- A long swipe straight down puts it back, and the camera rises to choose again.
- The rings become a cross of five, and the 2×2 has no middle ring. ([a71e966](https://github.com/onexmac/ad/commit/a71e966) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.2.10 · 2026-11-21 11:44

**Claude:** The bed steps away from the wall, and sneakers, comics on the floor and a model plane move in. (Every room needs a model plane.)

- The bed stands off the wall, clear of the sill. Sneakers, comics on the floor and a model plane come in. ([87a270d](https://github.com/onexmac/ad/commit/87a270d) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.2.9 · 2026-11-21 11:31

**Claude:** Fixed the rings that had to be hit right on the dot. Each one now owns its whole row or column, so a swipe can start well away from the ring and still catch it.

- **Bug fix.** Marcos, 21 Nov 11:25: the rings had to be hit on the dot; "it's easier to start dragging from afar from the point".
  - Cause: each ring answered only in a small circle around it.
  - Don't: size a swipe control's hit area by its drawing. It runs the length of its swipe, generously.
- Each ring's reach runs along the way it is swiped. A layer ring owns its whole row, edge to edge, and a slice ring owns a tall column, so a swipe can start far from the ring.
- Where a row crosses a column, the first pixels of the swipe decide. ([fd97821](https://github.com/onexmac/ad/commit/fd97821) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.2.7 · 2026-11-21 11:25

**Claude:** The room is rebuilt at real size, smaller and fuller: a single bed under the window, records, a desk, a dresser and a backpack. It runs lighter, too, and the camera stays inside the walls.

- The room rebuilt at real scale: a 3.6 × 4.2 m bedroom with a 2.6 m ceiling, smaller and fuller.
  - A single bed under the window, a nightstand with the lava lamp, a taller shelf with LPs, a desk with drawers, a dresser.
  - A chair with a denim jacket, a crate of records, a backpack, sneakers and boxes under the bed.
- Draw calls drop from 339 to 106.
- The cube sits higher on a phone screen, and the camera stays inside the walls. ([3dd2d84](https://github.com/onexmac/ad/commit/3dd2d84) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.2.2 · 2026-11-21 11:24

**Claude:** Swiping on the cube spins it again; the rings had swallowed that gesture, and that's fixed. It coasts and settles square to the screen.

- **Bug fix.** Marcos, 21 Nov 11:17: "I should be able to rotate the cube by swiping in it just like before."
  - Cause: the ring controls of 0.2.0 took over the touch, and the swipe on the cube was lost with them.
  - Don't: let a new control take away a gesture that already worked. Retest the old gestures after every change to input.
- A swipe on the cube spins it. It follows the finger, coasts, and settles on the nearest of the 24 poses square to the screen.
- The camera leans a little into the spin. ([f9a77b7](https://github.com/onexmac/ad/commit/f9a77b7) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.2.0 · 2026-11-21 10:56

**Claude:** Out go the buttons, in come the rings: drag one to turn a layer, and it snaps to a quarter turn with a spring. Hold the cube to scramble or solve it in one go.

- Ring controls replace the buttons: six stroked rings, one column turning the horizontal layers and one row turning the vertical slices.
  - A turn follows the finger, keeps its momentum and snaps onto the nearest quarter turn with a spring.
  - A strong flick can travel several quarters.
- Holding the cube opens it, then scrambles or solves it in one go.
- The cube faces the camera square, so the rings' layers are the ones you see. ([cd7c74c](https://github.com/onexmac/ad/commit/cd7c74c) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.16 · 2026-11-21 10:42

**Claude:** Fixed the floating pillow. The bed is now soft cloth, a quilted duvet in folds, and whatever rests on it sinks in a little, the record and its sleeve included.

- **Bug fix.** Marcos, 21 Nov 10:35: "la almohada parece que flota", and things set on the bed should press it down.
  - Cause: the bed was hard shapes, and things were set on top of them with no contact.
  - Don't: rest anything on something soft without sinking it in. Check every contact up close.
- The bed is rebuilt as cloth: one quilted duvet that wraps the mattress, hangs in folds and is turned back at the head.
- Things set on it press it down: the record and its sleeve settle into hollows, and the pillow no longer floats.
- The hanging plant by the window is gone. ([9a432c7](https://github.com/onexmac/ad/commit/9a432c7) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.14 · 2026-11-21 10:28

**Claude:** The room gets lived in: cream walls, old floorboards, sun striping through half-open blinds, plants, a record on the bed and a skateboard on the wall.

- A lived-in room, from new references.
  - Cream plaster walls and an old board floor.
  - Half-open venetian blinds let the sun in striped, with a soft tree outside.
- Things lying around: plants, album sleeves and a record on the bed, a skateboard on the wall, snapshots above the desk, headphones on the chair. ([26626fe](https://github.com/onexmac/ad/commit/26626fe) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.11 · 2026-11-21 10:15

**Claude:** It's always dusk now; the daytime look and its switch are gone. More little things turn up too: cassettes, a notebook and pencils, a braided rug.

- Dusk only: the day look and its toggle are gone.
- More of the room is modelled: a real pillow, finials on the headboard, cloth-bound books, cassettes, a notebook and pencils, a light switch, a braided rag rug. ([699df0f](https://github.com/onexmac/ad/commit/699df0f) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.9 · 2026-11-21 10:07

**Claude:** Real wood, wool, cotton and carpet from photographs, plus softer furniture edges, a blanket that falls in folds and a TV with a bulging glass face.

- Photo textures (Poly Haven, CC0): cedar, mahogany, wool, cotton and carpet.
- Finer modelling: chamfered furniture, a blanket that falls in folds, and a CRT with a bulging glass face. ([1a07eab](https://github.com/onexmac/ad/commit/1a07eab) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.6 · 2026-11-21 09:57

**Claude:** Toned down the sunbeam, which was too strong and too magical, and the dust in it sparkles a lot less.

- **Bug fix.** Marcos, 21 Nov 09:55: "Muy mágico se siente el rayo de sol, muy fuerte."
  - Cause: the shafts of light were dense, and the dust glittered in them.
  - Don't: push an effect past what real light does. Light in the air is faint, and dust doesn't sparkle.
- A quieter sunbeam, and fewer sparkles in the dust. ([b9a2993](https://github.com/onexmac/ad/commit/b9a2993) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.5 · 2026-11-20 21:46

**Claude:** The room fills up: wood paneling, a shelf of VHS tapes, a TV on a VCR, a lava lamp, a boombox and posters, all in the glow of a warm lamp.

- A fuller, more realistic room:
  - varnished paneling and crown moulding;
  - a shelf of VHS tapes with a globe;
  - a desk with the TV on a VCR, the lava lamp and a boombox;
  - posters and a polaroid.
- A warm lamp with shadows, ambient occlusion, and a warm grade. ([423b3e2](https://github.com/onexmac/ad/commit/423b3e2) · [#64](https://github.com/onexmac/ad/pull/64))

## 0.1.0 · 2026-11-20 21:30

**Claude:** Where it all began: a single Axis Cube floating in a room at dusk, the scene Marcos sent, given a home in the portal.

- First version, as Axis Cube: a floating Axis Cube in a dusk room. It is the scene Marcos sent, moved into the portal at /kit/axis-cube. ([7cef55c](https://github.com/onexmac/ad/commit/7cef55c) · [#64](https://github.com/onexmac/ad/pull/64))
