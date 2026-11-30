# Pad 01: changelog

Pad 01 lives at [/ad/pad01](https://magi0s.vercel.app/ad/pad01): users on mobile, the green + opening into Nuevo usuario.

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

The second and third numbers roll over like an odometer: 0.1.9 then 0.2.0. This changelog began at 0.1.5; the
versions before it were counted from the pushes that changed the app.

## Bugs Marcos reported

None on record.

Open: none.

## 0.1.5 · 2026-11-29 21:45

**Claude:** The black expand key stopped wearing the same rounded corners as the card it lives in; it is a size smaller now, so the two curves run parallel.

Asked by Marcos, 29 Nov 21:31: "Check harmonics levels of all listed magi0s apps." Then: "Circle of pill are ok as long as the outer radius is bigger than the radius it should be. When is smaller is when it looks really off. [...] Fix the rest"

- The expand/collapse key is 8 px round (was 16). It sits 20 px in from its card's 16 px corner, where harmonics asks 8; with the card's own 16 it bulged at the corner.
- Shipped in the same push as harmonics fixes on the indices, the other pad, MAQ02 and Noticss. ([#369](https://github.com/onexmac/ad/pull/369))

## 0.1.4 · 2026-11-23 23:33

**Claude:** New address, same pad: it moved out of the Pads folder and straight into AD.

Asked by Marcos, 23 Nov: "All the pads should be a part of the ad directory"

- The app is at /ad/pad01 (was /ad/pads/pad01); the old link redirects here. ([#133](https://github.com/onexmac/ad/pull/133))

## 0.1.3 · 2026-11-23 21:43

**Claude:** The loading skeleton now looks like the screen it's standing in for: rounded blocks where the cards, lines and keys will be.

Asked by Marcos, 23 Nov: "Skeleton loading should have rounded rectangles, and have an idea of how the layout is so it doesn't feel random"

- The skeleton was drawn from the real first screen, measured at 393 px, and comes and goes in reading order. ([#127](https://github.com/onexmac/ad/pull/127))

## 0.1.2 · 2026-11-23 21:03

**Claude:** A loading skeleton springs in if the pad takes a moment, and steps aside as the pad fades in.

Asked by Marcos, 23 Nov: "if it doesn't have a loading system please add springy fade in skeleton loading to them"

- Skeleton loading added (a quick load skips it). ([#118](https://github.com/onexmac/ad/pull/118))

## 0.1.0 · 2026-11-23 17:48

**Claude:** First light: the pad lands in the portal.

- Brought into the portal with pad02, pad03 and KPI. ([#83](https://github.com/onexmac/ad/pull/83))
