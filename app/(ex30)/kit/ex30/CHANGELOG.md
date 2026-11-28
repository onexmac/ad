# EX30: changelog

EX30 lives at [/kit/ex30](https://magi0s.vercel.app/kit/ex30): Marcos's Volvo EX30 in 3D, traced from photographs, as
the base for designing a livery for it. How the body is traced: `scripts/ex30/README.md`.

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
Costa Rica and what changed, and opens with Claude's line and what Marcos said. An entry that fixes a bug Marcos
reported starts with it: his words, the cause, and what not to do.

## Bugs Marcos reported

None yet.

Open (seen in QA, not reported):

- Wheels: the 19-inch five-spoke is built; which wheel Marcos's car has is still to come (he will send a photo).
- Ride height comes from the published figures and stock photographs, not from Marcos's own car.
- Not yet tried on a real iPhone: how smoothly it turns, how long it takes to build, where the frame sits.
- The edge of each wheel-arch flare is softer than the real car's crease (eased over 50 mm so it renders clean).
- The bonnet's edge along the wing has lost the small step it has near the door on the real car.
- On Onyx Black the headlamp's dark lens shows only by its reflections, as a patch, from some angles.

## 0.1.5 · 2026-11-28 16:02

**Claude:** The version now sits at the top right of the stage. Tap it for these very notes: what changed, and who asked. (You are reading the feature it describes. Spooky.)

- The version, small and grey, at the stage's top right. A tap opens a sheet with every release, newest first: its
  number and Claude's line; a tap on a line unfolds what Marcos said, above it in grey.
- The sheet closes by a pull down from its top, a slide to the right, a push on past its end, Escape, or the key at
  its foot.
- It is the portal's rule for every app (`docs/changelog.md`), read from this same file. Shipped in the same push as
  0.1.3 and 0.1.4. ([#PRNUM](https://github.com/onexmac/ad/pull/PRNUM))

## 0.1.4 · 2026-11-28 16:02

**Claude:** Small parts, big difference: tyres stand on the floor with no ragged patch, the mirror glass sits in its shell, the lamps are dark glass with their lights on top, and the bonnet's edge has stopped wandering.

Asked by Marcos, 28 Nov: "Can you fix it."

- Tyres: the lowest 72 mm of each is pressed into 60, so it meets the floor without dipping under it. Before, it was
  cut off flat at the floor, which left a ragged dark patch where the tread's grooves met the cut. The grooves are
  drawn as troughs with sloped walls now, and the tyre is rounder (96 steps, was 72).
- Mirrors: the glass is set into the shell's rear face. It stood proud of it at the corners.
- Lamps: each lens is dark glass in its own right (near black at the front, deep red at the tail) with the lit bars
  on it. Before, a see-through lens over a housing read as a flat grey patch on black paint.
- The bonnet's edge along each wing is one smooth line that holds its distance from the centre line. It was traced by
  height on a steep surface, so it zigzagged.
- Door glass: the black strip under it is one width, 12 mm, all along, and carries on as a frame round the rear
  door's glass where that rises into the body colour.
- Wheel arches: the lip turns in 26 mm at the opening, and the liner starts behind it.
- Tail: the lower lamps end just under the shoulder's crease (they ran onto it), and the black line above the
  tailgate's panel moved down with them.
- Bonnet: its ridges run further out at the nose (600 mm from the centre line, was 520), so the corner over each
  lamp is flatter. Shipped in the same push as 0.1.3 and 0.1.5. ([#PRNUM](https://github.com/onexmac/ad/pull/PRNUM))

## 0.1.3 · 2026-11-28 16:02

**Claude:** Black paint tells the truth now. The wheel-arch flares, the windscreen pillars and the tailgate's top edge reflect the studio in clean lines, not a sawtooth, and the car builds faster than it did.

Asked by Marcos, 28 Nov: "Can you fix it."

- What was wrong, seen close on Onyx Black: a sawtooth in the reflections round every wheel arch, up the windscreen
  pillars and along the tailgate's top edge. 0.1.0 had listed two of these as small; they were not.
  - Cause: the mesh was an even grid, and where it crossed a tight curve at a slant its points fell alternately
    either side of the curve. The points added along the edges of parts were also set on straight lines, not on the
    skin. Black paint mirroring a sharp-edged light shows an error of one degree as a block.
  - Don't: judge the mesh in a soft-lit preview or on a pale colour. Look at black paint under the studio's own
    lights, close, before shipping.
- The grid starts coarser (rows 16 mm apart, 220 points round, was 12 and 260) and is made finer wherever the skin
  bends, up to four times over, until what shading makes up between two points is within about a degree of the
  skin's own normal. Every added point is set on the true skin.
- The mesh is split along the edges of parts only where an edge crosses them (it was padded 14 mm either side).
- The edge of each arch's flare is eased over 50 mm (was 28: a 9 mm radius, tighter than any mesh shows cleanly), and
  the crease under the windows over 30 (was 18).
- The paint's clear coat is a touch softer (0.06, was 0.035), which hides what is left.
- 419,000 triangles (were 451,000), built in 2.5 s on the build machine (was 3.3). Shipped in the same push as 0.1.4
  and 0.1.5. ([#PRNUM](https://github.com/onexmac/ad/pull/PRNUM))

## 0.1.0 · 2026-11-25 14:46

**Claude:** First light: an EX30 traced from photographs and built in the browser from nothing but numbers. Turn it, repaint it in the six factory colours, switch the lamps on.

Asked by Marcos, 25 Nov: "Super highly detailed 3d model of the Volvo ex30. I'm going to be designing a new livery for my car so I need a ver detailed view of it, and then render it with lighting (but that comes later)"

- **The car.** A Volvo EX30 (standard body, not the Cross Country), built in the browser from traced lines, about
  450,000 triangles:
  - The body is one solid: the sides, the top (bonnet, windscreen, roof), the nose, the tail and the floor, each a
    surface traced from photographs, meeting in rounded edges. Its box is Volvo's: 4233 × 1836 × 1549 mm, 2650
    between the axles.
  - The skin is cut into its parts along traced outlines: paint, the gloss-black roof, pillars and mirror caps, the
    glass (windscreen, door glass with the quarter light's bar, rear window), the black cladding (sills, arch lips,
    lower nose and tail), the lamp lenses, the gloss band across the nose and the black lines either side of the
    tailgate's body-colour panel.
  - Panel lines: the doors, the bonnet's edge with its step down the wing, the bumpers, the tailgate, the charging
    flap on the left rear wing.
  - Bolted on: the roof spoiler over the rear window, the mirrors, the flush door handles, the iron mark on the nose,
    the lettering on the tailgate, blank Costa Rican-size plates, wheel-arch liners.
  - Lamps: the "Thor's hammer" daytime lights (the blade's bar in segments and the stack down the corner), the tail
    lamps (the bars up the pillars beside the rear window and round the lower corners), each behind a lens over a
    dark housing.
  - The 19-inch five-spoke aero wheel and its 245/45 R19 tyre: bright paddles, gloss-black blades, the pockets
    behind them, the hub cap, the brake disc behind.
  - A plain cabin seen through the glass: dashboard, the tall centre screen, steering wheel on the left, seats,
    console, load cover.
- **How it was traced.** Three photographs' cameras were solved against the car's known dimensions (one square side
  view from its hubs, two three-quarter views from the ellipses of their wheel rims), so lines could be read off them
  in millimetres; the model was then laid back over each photograph to check its outlines.
- **The viewer.** The car in a studio, in a vvs frame (technical minimalism): the stage on top, the controls below.
  - Drag to turn the car, pinch or scroll to come closer, two fingers to slide; a double tap goes back to the opening
    view.
  - Paint: the six factory colours, Onyx Black by default (Marcos's). Matched by eye to photographs, not Volvo's own
    values.
  - Views: 3/4, front, side, rear three-quarters, top, each flown to round the car. A key turns the lamps on and off.
  - A loading screen whose bar follows the build. ([#165](https://github.com/onexmac/ad/pull/165))
