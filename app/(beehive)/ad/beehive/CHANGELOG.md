# Autobod changelog

Autobod (Beehive until 0.1.2) shows the devices Adelante designs, in 3D, as spec sheets: assemble them, explode them, turn them, and open the sketch each one came from. It lives at https://magi0s.vercel.app/ad/beehive.

Versions: +0.0.1 a small change, +0.0.2 or +0.0.3 a bigger one, +0.0.5 a big one, +0.1.0 one too big for that, +0.5.0 only something massive. The second and third numbers roll over like an odometer (0.1.9, then 0.2.0). The whole system: `docs/changelog.md`.

## Bugs Marcos reported

- **0.1.0** The Adelante mark on a plastic front is a 1 mm CNC-engraved dent with a floor, never a hole through the part.
- **0.1.0** Every app is a vvv, its artifact too: a page whose document scrolls shows white in the bounce in the Claude app's artifact viewer.
- **0.1.0** A correction to a motion goes both ways: the explosion and the assembly share their speed and ease.

Open: none.

## 0.1.3 · 2026-12-07 17:21

**Claude:** TARS's drawer got a clean white floor, so the pieces it counts stand out. Flip it over and it's still AD green underneath.

Asked by Marcos, 7 Dec: "Can you have the floor (on the top side of the drawer be white. Bottom stays as green."

- TARS's drawer floor: its top face is white plastic (#ECEEE9, the same moulded finish), a 0.6 mm skin between the walls; the underside and the walls stay AD green. ([#446](https://github.com/onexmac/ad/pull/446))

## 0.1.2 · 2026-12-07 17:18

**Claude:** New name on the door: Beehive is now Autobod. Same machines, same bench, same screws.

Asked by Marcos, 7 Dec: "Change the title from beehive to autobod"

- The title reads Autobod: the big title, the config block (`/* AUTOBOD */`), the browser tab, the home-screen name and the portal's list. The address stays /ad/beehive. ([#446](https://github.com/onexmac/ad/pull/446))

## 0.1.1 · 2026-12-07 17:08

**Claude:** Beehive has a face of its own now: the Adelante mark in deep green on AD green, for your home screen.

Asked by Marcos, 7 Dec: "Use the filled colocho in ad dark green and a ad green in background. For the icon"

- The app's icon: the mark filled in the logo's second green, #91AB25, on AD green, #ADD010, centred on its core (between its box and its ink's centre), a touch above the middle; 600 of 1024 px wide. As `icon.svg`, `icon.png` (512 px) and `apple-icon.png` (180 px). ([#446](https://github.com/onexmac/ad/pull/446))

## 0.1.0 · 2026-12-07 17:01

**Claude:** Two machines on the bench: Bee1 and TARS, screwed together in 3D. Tap to blow them apart, tap again to put them back; the sketches they came from are behind the folder key. No screws were lost in testing.

Asked by Marcos, 7 Dec: "It is going to live at ad/beehive . I want the ui to feel very minimal, like this but dark gray, black text with white accents and #add010 accents. Is to show the design of devices we are making at the company so the Adelante logo (mono filled) should be there. Also use that svg to engrave it on the plastic front of the machines."

- **Bug fix.** Marcos, 7 Dec: "Adelante logo is not a hole, but a cnc engraved dent"
  - Cause: the engraving's floor sat behind the part's face, so the mark read as cut through.
  - Don't: cut the mark through a part; mill it 1 mm deep with its own floor.
- **Bug fix.** Marcos, 7 Dec: "see the white bar on top when i scroll, fix it at the bottom as well"
  - Cause: the page scrolled its document, and the bounce showed the viewer behind it.
  - Don't: ship a page whose document scrolls; the page is a vvt frame on a black ground.
- **Bug fix.** Marcos, 7 Dec: "Implosion has to have the same speed"
  - Cause: only the explosion was sped up and eased out.
  - Don't: apply a motion correction one way only.
- The page: the Adelante mark, a config block, the Beehive title and one section per device, on dark grey (#55585C) with black type, white hairlines and AD green (#ADD010), in a vvt frame (28 px bottom corners on black).
- Bee1 (300 × 208 × 110 mm, 29 parts): two aluminium sides with a quarter-circle cut at each bottom corner, an aluminium spine, two AD plastic trays (the rear one as tall as the front), twelve M5 wafer-head screws over washers. The mark is engraved 1 mm into the front tray.
- TARS (246 × 226 × 278 mm): a 15 mm aluminium tube frame with 3 mm corner plates, six AD plastic panels held by 28 screws 26 mm in from the edges, a drawer with a bar handle, a top with a handle and a drop slot, a ramp with 13 bumps under it, and a Raspberry Pi with its camera and ribbon cable.
- The engravings are painted in the logo's second green, #91AB25.
- The studio: a grey cove under a soft key light with real shadows and ambient occlusion; bead-blasted aluminium, moulded plastic, turned screw heads.
- Tap a device or its round key to explode or assemble it: 1.5 s both ways, each part leaving at speed and settling, screws turning as they drive. The key's icon morphs with the parts: a hollow square when exploded, four dots when assembled. Drag to turn, pinch to zoom; labels and hairlines follow the parts.
- The folder key opens the original whiteboard sketches: the photo flies out of the key with round corners, a tap shows the next one, and it closes by a tap beside it, a pull down, a right swipe or the × key.
- The version sits in the footer; a tap on it opens this list. ([#445](https://github.com/onexmac/ad/pull/445))
