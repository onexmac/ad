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
not to do. Each entry opens with Claude's line in the voice of early game-dev release notes, as funny as
The Cubes' (Marcos, 18 Dec: "Our changelog has to be funny like the cubes"): what changed, said plainly, then the joke.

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

- **0.4.9** Going between the box and a puzzle, the chrome of one screen crossfades into the other's: never swap it in one
  frame. A finished puzzle is never saved half-way: it reopens from the start.
- **0.4.9** A piece's grab shadow eases into its lifted shape; it never snaps there in one frame.
- **0.5.1** Whatever stands behind the tray's rim is hidden by it: the rim is drawn into depth with a solid, invisible
  material in the pass over the pieces. The tray's own shadow-catching material draws after the pieces and hides
  nothing, so never count on it to cover them.
- **0.5.2** The box's header rides the scroll natively: it docks into the scrolling page while a finger or wheel is on
  it. Never move it from scroll events in script, which runs a frame behind iOS's bounce and stutters.
- **0.5.4** Material is points (pawn 1, knight and bishop 3, rook 5, queen 9): what you end with over the most the
  puzzle's best line could have. Never count pieces: a pawn is not worth what a rook is.

- **0.7.1** A move's after-tune is a jingle: a figure that asks, answers or closes, steps and leaps, sometimes a quote of
  the song's tune. Never a staircase down from the move's note, and never a figure that climbs into the shrill top.
- **0.7.2** Nothing in the game selects as text: a long press or a sweep never selects the whole screen.
- **0.7.5** The songs are andante (74 to 88 beats a minute, a little faster as you play): never a march.

- **1.0.3** Eva's key (the hint) lives only in the labs: never on magi0s. A bench tool is marked as the lab's, never
  carried by the page the app serves.
- **0.8.2** vvt: the box scrolls on under the status bar and off the screen's top. Never start a vvt page's scroller
  below the status bar's padding: it reads as a mask at the top.

Open:
- vvv on the iPhone home screen: every screenshot so far shows iOS's own black bar above the page. Needs a look from an
  icon added after 0.2.5.

## 1.0.3 · 2026-12-19 07:11

**Claude:** Eva has left the building. She was never meant to be on stage: she is the workshop's helper, and she stays in the workshop now. The puzzles are yours alone again. No peeking.

- **Bug fix.** Marcos, 19 Dec: "Remove the Eva button! That one lives only on eva01. Never on magi0s"
  - Cause: Eva's key was part of the page itself, so the app carried it from the lab when eva01 went live.
  - Don't: ship a lab's bench tool in the page the app serves; mark it as the lab's and let the app leave it out.
- Eva's key shows only in a lab: a lab's build marks its page (`data-lab`) and the app's page has no such mark, so the
  key is gone from magi0s and stays in eva01.

## 1.0.2 · 2026-12-19 07:06

**Claude:** Black studies faster now, and does its homework ahead. Its defence book for the next puzzle is written while you play this one, so it is usually waiting at the door. The thickest books still take a few seconds the first time. Black reads slowly; we are working on it.

Came with 1.0.0's 200 puzzles: the biggest of them made black think for up to ten seconds before its first answer.

- Black's table (the whole game solved backwards, which it defends from) is worked out by distance instead of sweeping
  every position once per move: the same answers, and no longer the slow part.
- The next puzzle's table is built in the background while the current one is played, by a second worker; a builder
  still on a puzzle you left is stopped, and only this puzzle's table and the next one's are kept in memory.
- Opening a big puzzle cold (straight from the box, not from the one before it) can still make black wait a few
  seconds on your first move, longer on a phone.

## 1.0.0 · 2026-12-19 07:06

**Claude:** Two hundred puzzles. Ten chapters. Kinder has crayons, Grandmaster has a black queen behind a wall of stones. Every single one proved winnable against black's best, by a solver that does not get tired or bored, unlike the one writing this. (1.0.0 is where the count landed, not a milestone anyone named. Yet.)

Asked by Marcos, 18 Dec: "Let's make 200 puzzles first sections are kinder. School. University. Then each section is by theme. And again it mixed up every 20 puzzles into a similar difficulty of a different variation. And then it bumps difficulty and add 4 more variants of similar difficulty."

- 200 puzzles in ten chapters of twenty: Kinder, School, University, Pairs, Intrigue, Pressure, Crowds, Hunters,
  Gridlock and Grandmaster. Each chapter is four themes of four puzzles, easiest first, and closes on a Mix of the four;
  each chapter brings four new themes.
- Every puzzle is a forced win (white wins whatever black does) with every white piece needed, proved on the whole game
  from its start. They are made and laid out by `scripts/red-queen/puzzles` (`themes.mjs`, `gen.mjs`, `assemble.mjs`);
  the nine made by hand on 17 Dec keep their places in their themes.
- Difficulty is the moves the win takes and how narrow its way is. The chapters climb (medians 10.8, 15.5, 19.0, 21.6,
  22.1, 23.1, 23.5, 25.6, 27.2), except Grandmaster, at 26.4 a little under Gridlock: its themes found the fewest
  winnable setups.
- The box shows each chapter's number and name, each theme's name over its row, and three-digit puzzle numbers; the
  names have their Spanish.
- Saved progress starts over (a new save): the old numbers don't fit the new puzzles.

## 0.9.3 · 2026-12-19 07:06

**Claude:** The band learned three new pieces: a minuet, a gavotte and a barcarolle, all in G, all with their own ending. Four times the songs to draw from. The flute player asked for a raise.

Asked by Marcos, 18 Dec: "Let's quadruple the pool it can choose from."

- Three new base pieces (minuet, gavotte, barcarolle), each with its A, B and ending sections. A puzzle's song picks a
  base piece, a section from it, one from any of the four and an ending of its own piece: four times the songs there were.

## 0.9.0 · 2026-12-19 07:06

**Claude:** Once the pawn is crowned, the band exhales. The tune comes back slower, sunnier and sung longer, with a little celesta on the beats. She made it. The song knows. The black pieces are not invited to the reprise.

Asked by Marcos, 18 Dec: "Also mood should feel calmer, slower joyful version of the main puzzle melody after we have a red queen."

- With the red queen on the board, the tempo eases to four fifths of the song's over a few seconds, never a jump.
- The left hand keeps its gait but never gets busy: no shaker, no pizzicato.
- No wandering and no minor, even with black about: the tune is held longer, a touch softer, and the celesta rings its
  beats an octave up. The fanfare plays as before when she reaches the red square.

## 0.8.8 · 2026-12-19 07:06

**Claude:** The music now watches the board. Stay on the pawn's road and the tune plays straight. Wander off and so does the tune. Let black eye the road, or a block get ready to pop, and a small cloud rolls over the song. Mild suspense. Nobody faints.

Asked by Marcos, 18 Dec: "Song. Main tune lives on the pawn path, we should mixed it up when action happens on other squares, when a black threatens a square for the pawn or a block is about to burst the tune should switch up a little bit into a slightly tense melody (not too much, more like mild suspense)."

- The pawn's path is the column ahead of it (the queen's, the way to the red square). A move off it makes the tune
  wander a third higher over the same chords, its notes on the beat pulled to the chord.
- A black piece attacking a square of the path, or a block rising on the next move, turns the song to its minor: the
  third and sixth of the key go down a half step, the leading tone stays. The tune plays a little softer over a quiet
  timpani heartbeat, and the celesta rests.
- Each change comes in on the next beat, and only while a puzzle is played.

## 0.8.6 · 2026-12-19 07:06

**Claude:** These notes were too polite. Every one has been rewritten by someone who has read The Cubes' changelog. Twice. Including this one, recursively.

Asked by Marcos, 18 Dec: "Our changelog has to be funny like the cubes."

- Every entry's opening line rewritten in the voice of early game-dev release notes, the joke after the plain fact; the
  rule is written into this file's head.

## 0.8.5 · 2026-12-19 07:06

**Claude:** Next is gold now. Not orange. Gold. We checked with the jeweller.

Asked by Marcos, 18 Dec: "Next has to be the accent color, what is it an orange?"

- The Next key wears the accent: gold (#C08A24 in light, #E2B04A in dark), with its text in the colour that sits on gold.

## 0.8.4 · 2026-12-19 07:06

**Claude:** Changing the language now flips every word like a station board. Out right to left, in left to right. Quietly: we asked the flaps not to clack.

Asked by Marcos, 18 Dec: "And the change language should flap out the text right to left"

- On a language change each word flaps out from its last letter to its first, then the new one flaps in from its
  first; turning letters keep to their own kind (capitals, small letters, figures) so none spills over its neighbour.
- The menu's keys refit their widths once the new words have landed.

## 0.8.3 · 2026-12-19 07:06

**Claude:** Losing still sighs, but now in time. It waits for the next beat and walks down in the puzzle's own left-hand gait: a waltz sighs in three. Very dignified, for a loss.

Asked by Marcos, 18 Dec: "The losing jingle should match the rythm of each puzzle."

- The losing figure starts on the next beat, at the song's tempo, its notes spaced in the gait of the puzzle's left
  hand (waltz, broken chord, Alberti or chorale): a falling line from a chord tone, with a soft piano root under its
  last note.

## 0.8.2 · 2026-12-19 07:06

**Claude:** The box no longer stops at an invisible ceiling. The puzzles scroll up under the clock and off the top of the glass, the way a tall frame should. The ceiling has been fired.

- **Bug fix.** Marcos, 18 Dec, on an iPhone screenshot: "No mask frame on top, content just flushes away from the screen"
  - Cause: the frame runs to the screen's top (vvt) and keeps the status bar's height as padding, and the box scrolled
    inside that padding, so the puzzles were cut by a flat band under the status bar.
  - Don't: let a vvt page's scroller start below the status bar's padding; it reads as a mask at the top.
- The box reaches up through the padding and pads its own content back down, so it scrolls on under the status bar and
  off the screen's edge.

## 0.8.1 · 2026-12-18 09:15

**Claude:** The win screen learned to take a bow. The move count and the back key step aside, politely, without elbowing; Reset stretches into Repeat; Next rolls in from the right edge like it heard its name called. Both arrows do a little spin on the way. Nobody asked them to. They insisted.

Asked by Marcos, 18 Dec: "Once a puzzle is done the repeat transforms into the same on the complete screen fade out shrink pushing (no overlap) the other elements on its left and spring fade in grow the next button (like a pill form right to left). Let's add a little spring spin flair to the rating arrows"

- When a puzzle is solved, the move count and the back key fade and shrink out on the left, pushing each other
  instead of overlapping, while the reset key grows on a spring into Repeat: the same key, not a new one.
- Next grows in from the right edge as a pill, fades in on a spring and widens into a full key beside Repeat; the
  labels open once the keys have settled.
- The arrows spin: Repeat's ↻ turns once with a spring overshoot, Next's → swings in from facing backwards.
- Going back mirrors it: the labels go at once, Next fades before it shrinks, and the count and back key return only
  once there is room for them.
- ([#549](https://github.com/onexmac/nerv/pull/549))

## 0.7.8 · 2026-12-18 09:15

**Claude:** Knocking a piece off the board is a drum solo now. Clack goes the wood, tukutootoo goes the flute, and the poor piece tumbles down the stairs on the beat, a step at a time, a little faster each bounce. Black pieces were not consulted.

Asked by Marcos, 18 Dec: "Almost perfect. Defeated piece percussion wood on wood clack and swoosh should also add to the tune"

- A capture plays a fill on the beat grid: a wood clack at the hit, the flute's tukutootoo, then clacks that tumble down
  the chord tones closer and closer together, with pitched swooshes between them.
- The clack is a new voice: a struck block with a quick pitch drop, a ringing overtone and a short click of air.
- ([#549](https://github.com/onexmac/nerv/pull/549))

## 0.7.6 · 2026-12-18 09:15

**Claude:** Your move's note got a microphone. It plays about twice as loud as the tune it starts, so you always know which note was you. The rest of the band was told to stop showing off.

Asked by Marcos, 18 Dec: "The move tapping note should be a tad louder than the rest of the melody so it's clear it was that sound"

- The move's own note plays at about twice the level of the figure that follows it, so it reads as yours while still
  belonging to the line.
- ([#549](https://github.com/onexmac/nerv/pull/549))

## 0.7.5 · 2026-12-18 09:15

**Claude:** The band took the tempo down to andante and learned to share. White asks, black answers in the same bar, and a little bell rings over the reply so the two sound like one sentence. Move fast and your next jingle jumps into the one still playing instead of starting a second song on top. Too many cooks, one kitchen.

Asked by Marcos, 18 Dec: "Slower tempo the songs, too upbeat. And let's redo it with your new learnings, step move should be a jingle that can jump into it if player moves fast, know that the melody has to work with black pieces immediate reply"

- **Bug:** "too upbeat". The songs ran at 94 to 112 beats a minute; now the box plays at 84 and each puzzle between 74
  and 88, leaning only a little faster as you play.
- Both sides write into one melody line. A fast move jumps into the jingle still playing instead of starting over.
- Black's reply answers in the same bar: white's figure gives way, black moves against it and lands on the chord's root,
  and a bell rings a chord note over it.
- ([#549](https://github.com/onexmac/nerv/pull/549))

## 0.7.2 · 2026-12-18 09:15

**Claude:** The board is no longer a Word document. A long press or a sweep used to select the whole screen, ready to copy and paste into nowhere. Selection is off everywhere in the game now. Your clipboard can relax.

Asked by Marcos, 18 Dec: "Text selection should be disabled in game. By mistake players ends up Selecting the whole screen for copy n paste"

- **Bug:** a long press or a sweep selected the whole screen. Nothing in the game selects as text now, images and the
  board can't be dragged out, and iOS's press-and-hold menu stays away.
- ([#549](https://github.com/onexmac/nerv/pull/549))

## 0.7.1 · 2026-12-18 09:15

**Claude:** The pieces stopped walking downstairs after every move. Each one plays a little jingle now: a question, an answer, or a full stop, with leaps and chord tones and, every now and then, a quote of the theme song. If you hear the tune humming itself back to you, that's intentional.

Asked by Marcos, 18 Dec: "No, the tunes it makes don't sound as melodic, the after tune always seems to just go down after a move no melody in its downturn, not always straight to down. Jingle more"

- **Bug:** the after-tune only ever stepped down from the move's note. Now a move plays a figure: one that asks, one that
  answers or one that closes on a cadence, with steps, leaps and chord tones, and now and then a quote of the song's
  own tune.
- Figures balance their register: high up they answer downwards, low down they ask upwards, so the line never climbs
  into the shrill top. A celesta bell rings on the beat.
- ([#549](https://github.com/onexmac/nerv/pull/549))

## 0.6.8 · 2026-12-17 22:10

**Claude:** Every puzzle cut its own record. Nine keys, four left hands (Alberti, waltz, arpeggio, chorale), flutes that breathe at their own pace, a piano that's sometimes a little out of tune on purpose. The box still hums the original, like a lobby with good taste.

Asked by Marcos, 17 Dec: "Mm melodic ok, but after a piece sounds that instrument doesn't down again trying to make a melody? Also each puzzle tries to make its own song, slightly different flutes and blips, and pianos."

- A move is a line now, not a dot: after its note the same instrument carries on down the scale on the beat, softer
  each step (two notes in quarters when calm, up to four in eighths when busy), until the next move takes over. Every
  eighth move closes its phrase on the chord's root with a longer line. Black answers with one or two lower notes. The
  tune steps back until the line is done.
- Every puzzle plays its own song, made from the box's by a seed:
  - its own key (each puzzle a different one from its neighbours), and a home tempo between 94 and 112 that still
    leans faster as you play;
  - its own left hand, in turn: the Alberti figure, an oom-pah waltz, an arpeggio up and down, or a chorale on the beat;
  - its own tune: the box's turned over (mirrored, read backwards, moved up the scale) and laid on other chords,
    always ending at home;
  - its own instruments: the flute's vibrato, breath and octave (now and then a piccolo), the piano's brightness,
    ring and a touch out of tune for a parlour upright, the blip's wave and how fast it closes.
- The board's sounds, the fanfare and the keys play in the puzzle's key and colours. Opening a puzzle, its song starts
  from the top on the next beat; going home, the box's comes back.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.6.5 · 2026-12-17 22:10

**Claude:** Installed a conductor. He watches your hands: play fast and the band picks up the pace, stop to think and they drift back to noodling. He does not take requests. He does take hints.

Asked by Marcos, 17 Dec: "Mmm I see, the notes a piece makes has to change a bit the pitch but same instrument in a ruthmic way when you move a piece, otherwise it feels like a single move not part of the symphony, the louder and different tone is the move, but it's part of a whole composition, then it calms down if the user doesn't move anything, if they keep moving the app tries to make the song work with it, swoosh also has to be more melodic and try to carry on with different smaller shooshes, can we develop an engine that tries to do this with rythm, it has to be adaptive somehow."

- Your moves are the melody: each one is the next note of a phrase on the same instrument (a piano note with its
  octave plucked over it), a step from the last, always on the chord sounding. "Ba-dam" is a light note above, then
  the move's note, louder and brighter, on the beat. Picking a piece up plays a soft lead-in; putting it back where
  it was doesn't step the phrase on; undo walks it back. A few seconds without a move and the next starts a new phrase.
- Energy: every pick, move, kick and block lifts it, and it drains on its own over about six seconds. Calm plays held
  chords and only the tune's long notes; moving brings in the left hand's eighths; busy doubles them into sixteenths
  with a pizzicato on two and four, a light shaker and the celesta doubling the tune. The tempo leans with it.
- While a move's note sounds, the tune steps back, so the move takes the tune's place in the piece.
- The wooshes are notes: each is a run of small shushes, breath through a narrow band at a pitch. Holding a piece is
  three rising up the chord; dragging plays one on every beat, climbing as the piece goes up the board and falling as
  it comes back, louder and denser the faster; a kicked piece's shushes fall away after its tukutootoo.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.6.2 · 2026-12-17 22:10

**Claude:** The board learned music. A flute, a piano, a celesta and a timpani play along with every lift, slide and landing, and none of it is a recording: it's all sine waves and a little noise, assembled live. No MIDI files were harmed.

Asked by Marcos, 17 Dec: "Look into losa flotante to see what else can we bring as for the ui behavior. Now on sound. Let's  make a beatbox of sort but for classic music, happier like the cubes, flute, piano, and the board should sound like they are part of the same song, picking sound, woosh when you hold it, badam when you put it down, shhh when you slide, tukutootoo woosh when a piece gets kicked, piano bilibilibiluu when the pawn promotes, tinkerbell magic fanfare when the red square gets reached. Same for buttons. The game has to feel like you are making a symphony"

- A little allegretto in G for flute and piano runs under the game: a bass on the bar, the left hand's figure, the tune
  on the piano in the box and on the flute in a puzzle. Every other sound is drawn from the chord of the bar it falls
  in and lands on the beat.
- The board: a pluck to pick a piece, a woosh to hold it, a shhh as it slides, ba-dam to put it down (lower and darker
  for black), tukutootoo and a woosh for a piece knocked off, the piano's bilibilibiluu up the chord as the pawn spins
  into the queen, and for the red square a celesta sparkle, then ta-ta-ta TAAA with a rolled chord and a timpani, the
  piece starting over from its top. Blocks rise on a timpani roll; a dead end gets the flute sighing down.
- The keys: a note or two of the chord, up to open, down to close; the switches and the language key their own;
  the reset slider's notches climb the chord and its slam lands a chord.
- Settings: a Music switch beside Sound, so the board can play without the piece under it.
- From Histok's Losa Flotante playbook: haptics on every commit point (pick, hold, put down, the keys), through the
  iPhone's switch trick; the settings card follows the finger, one to one shutting it, against a rubber band pushing
  it up, folding past a third or on a flick and springing back short of it; a swipe right slides it the same way; no
  long-press callout on the card.
- A limiter on the master, so the final chord never cracks the phone's speaker. On the iPhone, sound follows the silent
  switch.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.5.7 · 2026-12-17 22:10

**Claude:** The burger is real. Tap it and the bar grows into a card with the switches on it: sound, music, tilt, the changelog, and a key that turns the whole game Spanish if you ask nicely. Hold the fries.

Asked by Marcos, 17 Dec: "On menu, the right corner on the footer remove the puzzle ui, and have a burger menu that expands the footer as a card. With sound, changelog , language (same button text as the cubes) and whatever other setting we came up with"

- On the puzzle box, the bar's right corner is a burger in place of undo and reset. A tap grows the bar itself into a
  card, a touch past its height and back, and the burger turns into its close.
- Rows: Sound, Tilt (the light following the phone), Changelog with the app's version, and the language key in The
  Cubes' words, "MI HABLO ESPANHOL" and back with "I'M A GRINGO".
- The whole game in Spanish: the box, the puzzles' names, the tally, the win card, the hints.
- A tap outside folds it without pressing what's under it; so do a pull down, a swipe right, Escape, and leaving the box.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.5.4 · 2026-12-17 22:10

**Claude:** Fired the old accountant. He counted every piece as one coin, so a pawn and a rook were worth the same to him. Material is points now (pawn 1, knight and bishop 3, rook 5, queen 9). The new accountant has a calculator.

Reported by Marcos, 17 Dec: "There was some material lost here due to the blocks"
Reported by Marcos, 17 Dec: "No, material is how much it could have how much it end up having, those pieces aren't worth 2 points"

- Cause: material counted pieces, not their worth, and missed pieces lost to rising blocks.
- Material is points now: pawn 1, knight and bishop 3, rook 5, queen 9. The result shows what you end with over the
  most the puzzle's best line could have (each puzzle carries that number), and stars and efficiency use the same.
- It shows on every puzzle where pieces can be lost: one with black pieces, rising blocks, or a capture either way.
- Not to do: count pieces as material.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.5.2 · 2026-12-17 22:10

**Claude:** The header and the scroll used to argue about who moved first, and on an iPhone the header always lost by a frame. Now it just rides along with the page. Couples therapy works.

Reported by Marcos, 17 Dec: "When swiping down on the menu the upper most header text stutters"

- Cause: the header followed the scroll from script, a frame behind iOS's bounce.
- While a finger or the wheel is on the box, the header docks into the scrolling page and moves with it natively; it
  undocks in place when they leave and eases back.
- Not to do: move fixed chrome from scroll events.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.5.1 · 2026-12-17 22:10

**Claude:** The tray's rim finally does what wood does: hides what's behind it. A block standing on the ledge used to show its feet through the rail like a ghost in socks. No more ghosts.

Reported by Marcos, 17 Dec: "Block looks off here with the wooden frame"

- Cause: the tray draws as a see-through shadow catcher after the pieces, so its rim covered nothing, and a block's
  foot showed through the ledge.
- The rim is drawn into depth with a solid, invisible material in the pass over the pieces, so the ledge covers a
  block or piece behind it.
- Not to do: rely on the shadow-catching material to hide anything.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.5.0 · 2026-12-17 22:10

**Claude:** The knight refuses to stand at attention. Every one lands a little turned, 12 to 35 degrees off true, like a real one set down by a real hand. A knight in perfect alignment looks like a stock photo.

Asked by Marcos, 17 Dec: "Can we create some sort of natural grab for the horse, so when we grab him he never lands straight, always at A random angle"

- Every knight on the board keeps its own turn, 12 to 35 degrees either way. In the hand it eases toward a new angle and
  lands already turned, and keeps it.
- The hand's sway eases in and out, so the knight never jumps as it's let go.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.4.9 · 2026-12-17 22:10

**Claude:** Swept under the rug and found a lot under there. Shaders compile backstage before the curtain rises, the canvas stopped redrawing its shadow every single frame, and nothing blinks on its way in or out. Same game, less sweating.

Reported by Marcos, 17 Dec: "First thing to do when webapp loads is to trigger the accelerometer. When coming back and forth the menu the ui flickers into the other one. Looks bad. Fade it, if user completes a puzzle and goes to main it stays red, it should go back to the beginning. Don't save mid states. There's a tiny flicker between pawn and queen. Also when the queen reaches the red square make the tiles grow more cascaded so we can notice the red growing. Grabbing a piece the shadow snaps at once into grabbed mode, it flickers. Some animations are stuttering. Can we do a performance sweep to make the app be snappier."

- Tilt is asked for at the first touch, so the light follows the phone from the start.
- Between the box and a puzzle, the chrome of one crossfades into the other's instead of swapping in a frame.
- A finished puzzle reopens from the start, never red or half-way.
- The pawn turns into the queen in the middle of its spin, with no flicker between them; the red spreads square by
  square more slowly, so it reads as growing.
- A grabbed piece's shadow eases into its lifted shape.
- Performance: the tray's drop is a still blurred layer, not a filter on the 3D canvas redone every frame; every shader
  (each wood, see-through, the hand's shadow, the tipped tray, the glare) compiles behind the loading screen; the
  tray's renders go to the GPU as they load; redraws from tilt alone are capped at 30 a second.
- Not to do: swap one screen's chrome for another's in a frame, or snap a shadow into a new shape.
- ([#541](https://github.com/onexmac/nerv/pull/541))

## 0.4.6 · 2026-12-17 19:25

**Claude:** The icon got a rug. Its red takes a faint felt nap at the foot, the same cloth the board sits on, so the home screen knows we have a carpet. It's subtle. You'll have to squint, and then you'll never unsee it.

Asked by Marcos, 17 Dec: "Can we try adding a bit of felp noise texture in the bottom part of the red icon bottom gradient. Subtle."
Asked by Marcos, 17 Dec: "No. On the homescreen icon, the red background"

- The home-screen icon's red background (`icon.svg`, `icon-180.png`) takes a fine felt grain over its lower half,
  fading in from the middle, at about a third of its strength. An icon already on the home screen shows it once added
  again.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.5 · 2026-12-17 19:25

**Claude:** The board learned to land. A tile in the box is the tray seen from straight above; tap it and the board tips down from overhead to the angle you play at, on a spring, a touch past and back. Sticking the landing, every time.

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

**Claude:** The puzzle box boards went on a diet and now match the tray's shape, rim and ledge included. The flight into 3D has less to explain on the way.

Asked by Marcos, 17 Dec: "Make the boards on the menu a bit shorter so the transform looks more seamless into the 3d board"

- The tiles' boards take the tray's proportions (shorter than before), with its rim and its ledge, so the drawing
  and the 3D board match in the hand-off.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.1 · 2026-12-17 19:25

**Claude:** Turned the grain down. The wood still reads as wood, it just stopped shouting about it. (In English it's called the grain. In Spanish it's la veta. In the code it's a contrast slider.)

Asked by Marcos, 17 Dec: "The veta wood is too visible, how do you call that in English? Less visible on the board."

- The grain's contrast is halved on the tray's renders and on the blocks, its average colour kept. (In English:
  the grain, or the figure of the wood.)
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.4.0 · 2026-12-17 19:25

**Claude:** A piece a block knocks off the board now rolls away and fades as it goes, instead of vanishing like a magician's dove. Exit, pursued by a block.

Asked by Marcos, 17 Dec: "After a block hits a piece hip, it fades as well as roll, you disappear it in a snap, it looked bad."

- The kicked piece tumbles off and fades over its fall; nothing vanishes in a snap.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.3.9 · 2026-12-17 19:25

**Claude:** The knight is woven. Modelled from photographs of the old Soviet set, carved round, belly and all, in the set's own woods: boxwood for yours, ebony for theirs. No more cookie cutter. A chess maker would nod. Slowly.

Asked by Marcos, 17 Dec: "You gotta understand, the knight is the most important piece for a chess maker"

- A new 3D knight, made from the set's photographs and fitted to the set: same height, footprint and facing as the
  other pieces, the set's woods and finish. The fitting script rebuilds the shading the model came without.
- The flat knight pictures shown while the 3D scene loads are still the old knight.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.3.4 · 2026-12-17 19:25

**Claude:** The red square is a lamp now, not a sticker. Win, and the whole tray is rendered red, frame and all, with the square as a real light that spills over the rails and lights the queen from her feet. Mood lighting, chess edition.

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

**Claude:** Crowning got choreography. The pawn spins into a blur and comes out a red queen; reach the red square and the board floods red a square at a time, the square lights up, and she hops, spins and wiggles. She's earned it.

Asked by Marcos, 17 Dec: "Ok Red queen transformation should spin blur into a red queen. Also Once it reaches the red square it should fade in grow by square flap flap flap a red hue to cover the whole board in red, the og red square becomes light that shines into the red queen, she should also do a spin wiggle hop as celebration."

- The crowning: the pawn spins up into a motion blur and slows out of it as the red queen.
- The win: from the red square the red flaps in square by square, in rings, over the whole board; the square
  turns to light under her; she hops, spins and wiggles.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.9 · 2026-12-17 19:25

**Claude:** The far rail now has a red ribbon over the square where the pawn gets its crown, so first-timers know where they're headed. Just the bar above the square. Just the bar.

Asked by Marcos, 17 Dec: "This part ought to be red so player knows that's where the pawn needs to go. At lest let's put it on the first few puzzles once they learn it the rest won't need them"
Asked by Marcos, 17 Dec: "Dude just the bar above the block"
Asked by Marcos, 17 Dec: "And the whole, like a ribbon from the side to the top"

- On the first four puzzles, the rail above the square where the pawn is crowned wears a red ribbon, over its side
  and top and down to the square. The puzzle box's tiles show it too. It goes once the board turns red.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.8 · 2026-12-17 19:25

**Claude:** New hazard: blocks that rise. Outlined squares crack and glow, then push a block up on their turn and kick whatever stood there off the board. A new puzzle, Closing time, is built around them. Mind the gap.

Asked by Marcos, 17 Dec: "Now let me see the timed blocks in game. Give me a puzzle"
Asked by Marcos, 17 Dec: "Don't clap it, the crack is off, it turns on the turn before it pops. No numbering."

- A rising block's square is outlined; its seam stays dark until the move before it rises, then lights up; no
  numbers. When it rises it knocks off whatever stands there.
- Puzzle 09, Closing time, fewest 8 moves.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.5 · 2026-12-17 19:25

**Claude:** Took another swing at the iPhone home screen. The page now carries a proper web-app manifest (standalone, black, Red Queen's own icon) beside Apple's tags. If your icon is older than this, delete it and add it again: iPhones hold grudges.

- **Bug fix.** Marcos, 17 Dec: "vvv isn't working on iOS"
  - Likely cause (not yet seen on a phone): the home-screen icon keeps the setting it was saved with, from before the page had its web-app tags (0.1.3).
  - Don't: judge a change to the web-app tags or manifest on an icon saved before it.
- The manifest is `manifest.webmanifest`, linked from the page: name, start and scope at /kit/red-queen, display
  standalone, black background and theme, the icon.
- Marcos's screenshots all show iOS's own solid black bar above the page, with the page starting under it: the icon
  keeps the status bar it was saved with. Delete the icon and add it again from Safari.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.4 · 2026-12-17 19:25

**Claude:** A lifted piece's shadow no longer gets clipped into a neat square when it lands a few squares away. The lamp behind it opened its beam. Shadows are free to roam the tray.

- **Bug fix.** Marcos, 17 Dec, on a screenshot: "Also the shadow of the queen locks cropped here"
  - Cause: the lamp's cone was narrow, so a shadow that fell a couple of squares off was cut square at its edge.
  - Don't: narrow that cone to sharpen the shadow; give it more resolution instead.
- The lamp that casts a lifted piece's shadow has a wider cone, covering the whole tray, and a sharper shadow map.
- ([#537](https://github.com/onexmac/nerv/pull/537))

## 0.2.3 · 2026-12-17 19:25

**Claude:** No more blinking pieces. A piece put down, landed on or crowned stays solid the whole way through, no flicker, no wink. Pieces are not allowed to flirt.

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

**Claude:** Shadows went on a diet. In the sun they're lighter and take a little of the sky's blue, as real ones do; at night they ease off too. Your pieces look less like they're standing in a pit.

Asked by Marcos, 17 Dec: "Shadows are too strong"

- The live shadows of the pieces and blocks: light theme 50% → 32%, tinted sky blue; dark theme 55% → 42%. The dark
  ring under each piece's foot is lighter too (55% → 40%).
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.2.1 · 2026-12-17 12:58

**Claude:** The blocks are cut from the same plank as the tray now, and the plank grew bigger trees: the grain is half again as large, so it reads as wood from arm's length. One forest, one set.

Asked by Marcos, 17 Dec: "Also the wooden block should match the color of the board. Make the wooden veta bigger on both."

- The blocks' colour is measured against the tray's rim in both themes and matches it (light 208,154,113 on both;
  dark 79,85,100 on both).
- The grain is bigger on the tray, its squares and the blocks: the scans are laid at about 0.65 of their old scale
  (frame and light squares 0.62 → 0.40, dark squares 0.36 → 0.24, blocks 0.95 → 0.40). The tray is rendered again
  in both themes.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.2.0 · 2026-12-17 12:58

**Claude:** We opened the curtains. The light theme plays outdoors now: a white sun high on the left, an open blue sky filling the shadows. It used to be a lamp at dusk. Vitamin D included.

Asked by Marcos, 17 Dec: "Can we improve the lighting a little bit? It feels too sunset, kinda dark, like we are playing straight into a lamp. I want it to feel for the light version more like in the sun"

- The tray is rendered again in Blender for the light theme with a sun (a sun lamp, white, 2.5° wide, so shadows
  are crisp but not hard) in place of the warm window, a blue sky for the room, and a cooler, softer sheen on the
  coat. Every tilt layer is rendered again, so the phone's tilt still swings it.
- The live pieces take the same light: a white sun, a hemisphere of blue sky over warm wood bounce, and a new
  panorama of the sunlit room for their reflections (`room-sun.hdr`), without the sun's disc, which the live sun
  already draws; doubled, it glared. The dark theme keeps its own room.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.8 · 2026-12-17 12:58

**Claude:** The loading screen stood up straight. The queen and her progress pill are one group, dead centre, instead of two strangers sharing an elevator.

Asked by Marcos, 17 Dec: "Can you center the assets of the loading screen"

- The mark sat centred and the pill three quarters down; now the two are stacked as one group and centred, a touch
  above the middle, where the eye puts it.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.7 · 2026-12-17 12:58

**Claude:** Smoothed the flight between the box and the board. The heavy lifting happens on the ground now, before take-off, so the first frames don't stumble on the runway.

Asked by Marcos, 17 Dec: "Transition ought to be smoother. Between screens."

- The puzzle is built and the pieces shelved before the board moves, and the flight waits two frames for that to
  paint.
- A longer, softer ease (640 ms), the same both ways, and the board and its tile cross-fade for longer.
- The 3D canvases keep their own size while the board flies, so they are scaled, never reallocated, every frame.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.6 · 2026-12-17 12:58

**Claude:** The board and its tile are one thing now. Going home, the board shrinks and lands in its tile; opening a puzzle, it grows out of it, empty, and the pieces fly in as it settles. Some assembly required, all of it automatic.

Asked by Marcos, 17 Dec: "When going back home the board should convert itself into the flat one that represents it and go into it. When coming back or opening the puzzle the pieces fly into the board"

- Home key, back from the first puzzle and a tile in the box all fly. The box scrolls its tile into view first.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.4 · 2026-12-17 12:58

**Claude:** The puzzle box title stopped hiding behind a fake indented mask. Title, squiggle and puzzles scroll as one page now. The mask has been returned to the costume shop.

Asked by Marcos, 17 Dec: "Also the whole title should move with the puzzles, this fake indented mask under the squiggle line looks awful."

- The box scrolls as a page; the header goes with it and comes back when you leave.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.3 · 2026-12-17 12:58

**Claude:** Fixed the frame on the iPhone home screen. Saved there, the app runs edge to edge with the status bar over it and the frame's top corners round. We are, indeed, too old for this.

- **Bug fix.** Marcos, 17 Dec, on an iPhone home-screen screenshot: "Aren't we too old for this type of vvv errors?"
  - Cause: the page had no Apple web-app tags, so iOS gave the saved app a black status bar and laid the frame below
    it with square top corners.
  - Don't: ship a page without `apple-mobile-web-app-capable` and `apple-mobile-web-app-status-bar-style`
    `black-translucent`. An icon already on the home screen may need to be added again.
- ([#536](https://github.com/onexmac/nerv/pull/536))

## 0.1.2 · 2026-12-17 12:58

**Claude:** Swept the stripes off the desktop. The shadows use a plainer method now, and the dark bar along the tray's left wall left with them. Zebras were never part of the set.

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

**Claude:** First shipment of the pocket set. Boxwood chessmen on a tray you'll want to lick, lit by a window that leans as you tilt your phone, and a pawn with exactly one ambition: wear red.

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
