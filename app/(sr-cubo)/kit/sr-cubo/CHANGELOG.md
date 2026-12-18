# Sr. Cubo: changelog

Sr. Cubo lives at [/kit/sr-cubo](https://magi0s.vercel.app/kit/sr-cubo): a pixel puzzle on black. A warehouse of little
cubes on conveyor belts turns like a flat Rubik's cube; hold Sr. Cubo, or a cube beside him, and he gathers the biggest
box of one colour round him into a cubo; load the cubos into the truck, flip to see it, and slide Ship to send it off
for points and time before the clock runs out. It grew in its eva01 lab as a Claude artifact; the first push carried
eva01 to the portal. The game is plain DOM in `lib/sr-cubo`, mounted by `components/sr-cubo/SrCubo.tsx`; the lab's
artifact is built by `scripts/sr-cubo/artifact/build.mjs` and the icon by `scripts/sr-cubo/icon.mjs`.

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

Open: none.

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
