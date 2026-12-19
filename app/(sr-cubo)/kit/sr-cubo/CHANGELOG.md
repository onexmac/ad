# Sr. Cubo: changelog

Sr. Cubo lives at [/kit/sr-cubo](https://magi0s.vercel.app/kit/sr-cubo): a pixel puzzle on black. A warehouse of little
cubes on conveyor belts turns like a flat Rubik's cube; hold Sr. Cubo, or a cube beside him, and he gathers the biggest
box of one colour round him into a cubo, and a cubo made grows the same way; load the cubos into the truck, flip to see it, and slide Ship to send it off
for points and time before the clock runs out. Every truck is a level: from truck 6 the driver holds up the colours
he wants, from 21 the bed comes with stencils, each its colour and size; every truck plays its own chiptune. It grew
in its eva01 lab as a Claude artifact; the first push carried eva01 to the portal. The game is plain DOM in
`lib/sr-cubo`, mounted by `components/sr-cubo/SrCubo.tsx`; the lab's artifact is built by
`scripts/sr-cubo/artifact/build.mjs` and the icon by `scripts/sr-cubo/icon.mjs`.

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

From the lab, before the first push:

- **0.1.0** The pixel is fitted fresh on every resize: the most the stage could hold, stepped down until it fits with
  its own bars. Never ask from the size it stood at: the bars grow with the pixel, and on some screens it flipped
  between two sizes every frame ("Artifact is shaking the screen").
- **0.1.0** The frame pads itself under the status bar: the page inside must not pad again, or the top bar drops twice
  as far (Marcos drew the time and score up where they belong).
- **0.1.0** Sr. Cubo is one piece two places wide and wraps whole: never half a Sr. Cubo at either end ("no half sr.
  Cubos").
- **0.1.0** This is our own game: never copy another one's look or rules ("I'm not replicating that other game").

- **0.4.1** A cubo takes in everything round it that squares up: the biggest box of its colour, never the one
  nearest the finger, and a cubo already made is never closed ("Anything surrounding a cubo has to get cubed if it
  forms a rectangle").

## 0.4.3 · 2026-12-19 08:38

**Claude:** Two lines at once, borrowed from The Cubes. Double tap and two rows step together; tap and drag and two columns ride along. Single taps now wait a blink to be sure you meant one.

Asked by Marcos, 19 Dec: "Can we add the double tap from the cubes to be able to move two rows or columns at the same time?"

- As in The Cubes: a tap, then a second touch close by (within 44 points) and soon after (0.26 s). If the second is a tap, two lines step toward the nearest edge, as one tap steps one; if it slides, two lines are in the hand.
- The two are the line under the finger and the next one on the finger's side of its place (above or below its middle for a row, left or right for a column); at the edge of the warehouse, the one on the other side. A Sr. Cubo or a cubo across lines still takes its lines along, so a double can be three.
- A single tap now waits those 0.26 s before its line steps, so it can still become a double, and no longer (The Cubes' 2.6.7 lesson). A drag, a hold and Cargo's tap to load don't wait.
- How to Play says it: Double tap, or tap and drag, for two lines.
- ([#560](https://github.com/onexmac/nerv/pull/560))

## 0.4.1 · 2026-12-19 08:36

**Claude:** Sr. Cubo stopped being shy. Hold him and he takes the whole box of a colour, not just the corner nearest your thumb; and a cubo you already made isn't done eating.

Marcos, 19 Dec: "When I merged it didn't grabbed the blocks above. Anything surrounding a cubo has to get cubed if it forms a rectangle." Earlier the same day: "Why it didn't merge the two cubes withy he rest of the yellow block?"

- Cause: the hold picked the box whose middle was nearest the finger, and took a bigger one only when its middle was nearly as near; a 2 × 4 reaching two places up lost to the 2 × 2 under the finger. And a cubo once made was closed: squares of its colour beside it could never join it.
- Don't: choose a cubo's size by the finger. The finger only picks the colour, when Sr. Cubo has more than one round him; of that colour the biggest box wins, the same size, the nearest.
- Now a hold makes the biggest box of one colour round Sr. Cubo that holds what the finger is on (no bigger than the truck, turned or not).
- A cubo already made grows: hold it, or a square of its colour beside it, and the squares, and the cubos of its colour lying wholly inside the box, fly into it as it grows. Points come only for the places newly squared.
- ([#559](https://github.com/onexmac/nerv/pull/559))

## 0.4.0 · 2026-12-19 08:12

**Claude:** The trucks have opinions now. From truck 6 the driver holds up the colours he wants; from 21 the bed comes with shapes drawn in it, and only the right cubo fits. Bring the right box or don't bother honking.

Asked by Marcos, 19 Dec: "Later levels could require certain colors to be fulfilled in the cargo (first by color squares above sr. Cubo) ; later by hue overlays in the cargo itself (there it actually has to match in size)."

- Then: "Anything goes 1-5 ; order slips 6-20 ; stencils 20+"; "On stencils every 10 levels it does one order slip and then 10 again"; "No order slip just count colors. 2. Yes" (a cubo may turn to fit a stencil).
- Every truck is a level, its number under the clock (TRUCK 7).
- Trucks 1 to 5 take anything, as before.
- Trucks 6 to 20 come with an order slip: little squares of colour over the driver's head, dim until a cubo of that colour is in, then lit with a pop. Any size, any number of it: the colour is what counts. One colour on trucks 6 to 10, two on 11 to 15, three on 16 to 20.
- From truck 21 the bed has stencils: boxes drawn in a colour, its edge solid and its inside a gentle pulsing wash, two to three places a side (now and then three by three), one to three of them. A cubo of that colour and that size goes into one, as it is or turned; any other cubo goes anywhere else in the bed, never over an open stencil. The rest of the bed always stays fillable round them, and crates never drop into one. Ten stencil trucks, then one slip truck (three colours), then ten more, and so on.
- Ship holds the truck back until it's met, and says why over the truck, as Flip does when the truck is empty: THE ORDER ISN'T IN (a cubo of each colour up there) or THE SHAPES AREN'T FILLED (each its colour, each its size). A stencil truck ships once its stencils are filled, full or not.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.3.0 · 2026-12-19 08:12

**Claude:** Sr. Cubo got a sound card. Every truck has its own chiptune, it gets nervous when he does, and in the last ten seconds it panics properly. Ship a truck and the jingle plays you out.

Asked by Marcos, 19 Dec: "Let's build a calm chiptune , it changes when he starts to get anxious, and then it goes frenzy (clock goes into a red box with white text) when is 10 seconds away. Chiptune changes for each cargo that gets shipped. Use the engine if it works from red queen, adapt it for sr. Cubo and let's make at least 100 songs with its three variants. Jingle for cargo sent too :)"

- Music made on the spot, nothing recorded, the way an old console did it: two pulse waves (the tune, and an arpeggio or an answer), a triangle for the bass, noise for the drums. From Red Queen's engine it keeps the bones: one clock read a little ahead in sixteenths, songs made from a seed, every note drawn from the chord of its bar.
- A song for every truck: truck 1 plays song 1, truck 2 song 2, and on; the title has its own. Each is 16 bars (A A' B A'), its own key, scale (mostly major, some mixolydian, dorian or minor), tempo (92 to 115 a minute), chords, tune, swing and colours. The first 120 checked: all different.
- Three moods of the same song, so it turns rather than changes:
  - calm: its own scale, the tune soft with an echo, the bass in long notes, a light hat;
  - anxious, from 25 seconds left (with the driver): the same tune in a darker scale (major goes minor), 12% faster, a ticking arpeggio, the bass in eighths, a snare on two and four;
  - frenzy, from 10 seconds left: 40% faster, everything in sixteenths, the kick on every beat, a fill every fourth bar.
  A mood comes in on the next beat; Ship's extra seconds can calm it again.
- The cargo-sent jingle on Ship: a coin's ching, up the major chord, a turn and a held top note over a crash; then the next truck's song from its first bar. It plays with the music off too, while the clacks are on.
- The clock's last ten seconds: in a red box, its figures white (no more blinking honey).
- Softer under a pop-up; off when time's up; the title's song from the first touch.
- Options: a Music switch beside Clacks.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.2.8 · 2026-12-19 08:12

**Claude:** The truck got a better parking spot. Behind the warehouse it's now three quarters size, and the warehouse scoots down to make room.

Asked by Marcos, 19 Dec: "Can we lower the warehouse a little bit that way the cargo (not sr. Cubo) be a bit bigger visually?"

- The truck behind the warehouse is drawn at 0.75 of its size (0.6 before), when the stage has the room, never smaller than before; the warehouse goes lower to make room.
- The driver keeps his size, standing at the truck's left foot.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.2.7 · 2026-12-19 08:12

**Claude:** The driver learned body language. He looks around with his whole face, squishes when he feels things, and hops when a cubo comes in. Method acting, in 34 pixels.

Asked by Marcos, 19 Dec: "The looking around, it has to be just the standard square eyes but face moving to the sides as implying to look around, make the sr. Cubo outside the cargo (not the face) squish a little when it makes sense to convey emotion, and the whole sr. Cubo can also jump or sway a little when it makes sense too"

- Anxious, his eyes stay the plain squares and his whole face slides about his front where he looks (left, up, right), his body leaning a pixel after it, a small squish each time it moves on.
- His cube squishes, never his face: a gulp going anxious, a flinch going tense, a clench every second while tense.
- All of him hops and sways: a crouch, a hop and a smaller one when a cubo comes in; a jump when Cargo wakes him; his body sways with the head shake on an empty Ship; a shiver when tense.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.2.5 · 2026-12-19 08:12

**Claude:** Bigger boards. The warehouse alone now decides how big a pixel is, so on most phones everything grew about a quarter.

Asked by Marcos, 18 Dec: "Remove abc. Make boards bigger, unnecessarily small."

- The pixel is set by the warehouse alone; the truck, with the driver beside it, shrinks to the stage when Flip brings it forward. Margins round the stage trimmed.
- On an iPhone 13 the warehouse went from 224 to 280 points wide.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.2.3 · 2026-12-19 08:12

**Claude:** Fat-finger friendly. The menus kept their looks but their keys got tall, with big letters, and a touch more room round everything.

Asked by Marcos, 18 Dec: "Nooo the menu more importen is the height bigger buttons. It's basically same design but a bit more margin, and blown up the buttons"

- The pop-ups' wide keys (Restart, Play again, Title screen and the rest) are tall, their labels in the big letters, centred.
- A little more room inside the cards and between them; otherwise the menus as they were.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.2.1 · 2026-12-19 08:12

**Claude:** Meet the driver. A square white cubo who naps by the truck until you need him, then wakes, cheers, frowns and sweats right along with you.

Asked by Marcos, 18 Dec: "Let's have a square cubo with a trucker hat (red with front white not the visor that one red), he is asleep with everything is going normal, when cargo is on he wakes up, gets happy when cubos get in, goes confused and shakes as in negative when user tries to ship empty, gets 😬 tense when time is running short, but before that it starts to look a bit anxious looking left up and right."

- Then: "Trucker cubo outside the cargo"; and, after the cap had been tried several ways, "Mmm let's remove the cap".
- A cubo two places by two in Sr. Cubo's white, standing outside the truck by its left, on its floor, front or back.
- Asleep (z's rising) while all goes well; awake with Cargo on, blinking now and then; happy when a cubo comes in; confused, shaking his head, when Ship or Flip finds the truck empty; anxious from 25 seconds left; tense, clenched teeth and a sweat drop, from 10.
- He moves on springs in whole pixels: his cube redrawn wider and shorter, never scaled.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.1.6 · 2026-12-19 08:12

**Claude:** New rule at the loading dock: nothing smaller than two by two. Crates now arrive in pairs, so the truck never gets a hole no cubo could fill.

Asked by Marcos, 18 Dec: "Player cannot cargo single cubos. 2x2 is the smaller possible match. Packages should drop minimum in two into the cargo or the odd whole likely it won't be matched."

- A cubo is two places by two at the least; Sr. Cubo alone no longer loads.
- Crates drop two at a time, side by side, only where the rest of the truck can still be filled with boxes two by two or bigger.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.1.4 · 2026-12-19 08:12

**Claude:** Fewer surprise guests. A fresh Sr. Cubo now shows up about a third of the time a load leaves room, and always when none are left.

Asked by Marcos, 18 Dec: "Oh nice you are making 1x2 cubos. The idea is to mostly be 2x1 . Let's call it a happy accident and have them pop not as often."

- A new Sr. Cubo comes in with a 30% chance when a load refills the warehouse (fewer than three on the floor), and always when none is left.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.1.3 · 2026-12-19 08:12

**Claude:** Ship's slider learned where to stop, and an empty truck finally says so instead of just sitting there looking empty.

Asked by Marcos, 18 Dec: "Ship slider only goes as far as the flip button. Also when cargo is empty and user tries to flip it should indicate on the cargo frame and espy message"

- Ship slides only as far as the Flip key.
- Flip with nothing in the truck: the truck stays put, its frame blinks honey and NOTHING TO SEE YET, LOAD A CUBO FIRST shows just above it.
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.1.1 · 2026-12-19 08:12

**Claude:** The truck got wider: six places across, always. Four deep, as before.

Asked by Marcos, 18 Dec: "Cargo has to be six slots wide. Always. You can mess with blocks remember with the 1x2 cubos by default you cannot make a unsolvable cubo solution"

- The truck is 6 × 4 places (5 × 4 before).
- Shipped in the same push as 0.1.1 to 0.4.0. ([#558](https://github.com/onexmac/nerv/pull/558))

## 0.1.0 · 2026-12-18 09:58

**Claude:** Sr. Cubo clocks in. Turn the belts, hold him to box up a colour, load the truck and slide it out the door before the timer eats your shift. Overtime is paid in seconds.

Asked by Marcos, 18 Dec: "Hasshin"

- The first push: eva01, the lab Sr. Cubo grew in as a Claude artifact, goes to the portal as the app.
- The warehouse: 6 × 8 places of cubes in six colours on conveyor belts, three Sr. Cubos among them, two places wide.
  A tap near an edge steps that row or column toward it; a drag slides it, and what goes off one end comes back on at
  the other. The belts' chevrons point the way the last slide set off.
- Cubos: hold Sr. Cubo, or a cube that could join him, for a moment and he gathers a box of one colour round him into
  a cubo (5 points × its area squared). With several boxes, the one whose middle is nearest the finger; when others
  are about as close, the biggest of them.
- Cargo, Flip and Ship at the foot, lit like lamps: Cargo on lights the cubos that fit the 5 × 4 truck (the ones that
  don't flash red) and a tap loads one (10 points a place); Flip brings the truck to the front; Ship goes on a slide,
  and sends the truck for points (more the fuller, 100 more when full) and 6 to 30 seconds. The truck sometimes comes
  with a crate or two, never where the rest can't be filled.
- 90 seconds on the clock, the best score kept; a title screen, How to play, Options (sound, haptics), and this list,
  opened from the version at the title's foot.
- Its icon: Sr. Cubo among the cubes, three by three.
- ([#540](https://github.com/onexmac/nerv/pull/540))
