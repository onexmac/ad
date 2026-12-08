# Autobod changelog

Autobod (Beehive until 0.1.2) shows the devices Adelante designs, in 3D, as spec sheets: assemble them, explode them, turn them, and open the sketch each one came from. It lives at https://magi0s.vercel.app/ad/beehive.

Versions: +0.0.1 a small change, +0.0.2 or +0.0.3 a bigger one, +0.0.5 a big one, +0.1.0 one too big for that, +0.5.0 only something massive. The second and third numbers roll over like an odometer (0.1.9, then 0.2.0). The whole system: `docs/changelog.md`.

## Bugs Marcos reported

- **0.1.0** The Adelante mark on a plastic front is a 1 mm CNC-engraved dent with a floor, never a hole through the part.
- **0.1.0** Every app is a vvv, its artifact too: a page whose document scrolls shows white in the bounce in the Claude app's artifact viewer.
- **0.1.7** A nerve printed into a part is that part: same piece, same colour, never a separate part.
- **0.1.0** A correction to a motion goes both ways: the explosion and the assembly share their speed and ease.

Open: none.

## 0.1.9 · 2026-12-07 18:58

**Claude:** TARS's drawer works now. Tap it and it slides out; tap again and it slides home. The rest of the machine stays put.

Asked by Marcos, 7 Dec: "Tapping the drawer should only open the drawer."

- A tap on the drawer (DR·AD03), or on one of its plate's four screws, slides the drawer out 146 mm (two thirds of the tray) with its screws, or back in, in 0.7 s, easing out both ways. The machine doesn't explode or assemble. It works assembled or exploded, and the drawer's label follows it.
- A tap anywhere else on the machine, or on the round key, still explodes or assembles it. ([#449](https://github.com/onexmac/ad/pull/449))

## 0.1.8 · 2026-12-07 18:22

**Claude:** Hands off the camera unless you mean it. Grab a machine to turn it; slide anywhere else and the page just scrolls, like a page should.

Asked by Marcos, 7 Dec: "The machines should rotate only if they are touched directly have the rotation touch point have a little buffer, but if user slides on the bg mostly it would scroll not slide the camera."

- A drag turns a machine only when it starts on it: a ray through the touch, or through any of eight points 18 px around it, has to hit a part, so the silhouette has a small buffer. A touch on the model holds the gesture (the page doesn't move); a pinch that starts there zooms.
- Anywhere else on the stage a vertical slide scrolls the page and a sideways one does nothing. A tap on the background no longer explodes the machine; a tap on it, or the round key, still does.
- With a mouse, the wheel over a stage scrolls the page instead of zooming (a trackpad pinch on the machine still zooms), and the grab hand shows only over the machine. ([#448](https://github.com/onexmac/ad/pull/448))

## 0.1.7 · 2026-12-07 17:55

**Claude:** The nerve is part of the back now, printed right into the plate in the same green. Turn TARS round, pull the back off, and the ribs come with it.

- **Bug fix.** Marcos, 7 Dec: "I don't see a nerve inside the back plate?" Then: "Oh I see the issue. You are doing the ribs outside. No. 3d printed into the plate. Same green"
  - Cause: the nerve was built as a separate grey part that came off on its own when exploded, instead of ribs printed into the back panel.
  - Don't: model what is printed into a part as a separate part, or give it another colour.
- The back panel (BK·AD03) carries the nerve on its inside, in its own AD green: a 3 mm thickening behind the socket, three ribs 10 mm deep across the full width to the frame's back tubes, three running down through the bolts and the centre, and a 14 mm boss round each bolt. It explodes with the panel; the nuts sit on the bosses and move 70 mm in. ([#448](https://github.com/onexmac/ad/pull/448))

## 0.1.6 · 2026-12-07 17:48

**Claude:** The back got a spine: a 3D-printed nerve on the inside takes the battery's weight into the frame, and the outside stays as flat as ever. Shipped with 0.1.5 (reworked in 0.1.7).

Asked by Marcos, 7 Dec: "Plastic back needs a 3d printed nerve so it has more strength on the battery side (that's slide sometimes is strong for the plastic as a plate" Then: "In the inside so the outer layer stays flat"

- The nerve (RB·PETG), graphite 3D-printed PETG with its layer lines: a 3 mm backing plate behind the socket (92 × 118 mm), three ribs 10 mm deep across the whole width into the frame's two back tubes (through both bolt rows and the middle), three running down (through the bolts and the centre), and a 14 mm boss round each bolt. All on the inside: the back's outer face stays flat. The nuts sit on the bosses. Exploding, it moves 60 mm in; the nuts 120. ([#448](https://github.com/onexmac/ad/pull/448))

## 0.1.5 · 2026-12-07 17:48

**Claude:** The battery socket is aluminium now, bolted straight through the back with nuts on the inside. Metal on metal where the pack slides.

Asked by Marcos, 7 Dec: "The socket for the dewalt has to be metallic and yes bolted into the plastic back"

- The socket (SK·20V) in bead-blasted aluminium instead of AD plastic. Its four M5 bolts pass through holes in the back panel into hex nuts (NU·M5) on the inside. ([#448](https://github.com/onexmac/ad/pull/448))

## 0.1.4 · 2026-12-07 17:29

**Claude:** TARS runs on a drill battery now: a slide-on socket high on its back and a 20 V pack that drops onto it. Charge one, swap one, keep counting.

Asked by Marcos, 7 Dec: "In the back of Tars we need a slide socket thing where you plug a dewalt srewdriver battery. Add the batter also behind it (same deal exploded separated)." Then: "Higher, closer to the top, also has to look more like a dewalt battery."

- The socket (SK·20V), on the back panel near its top (its foot 118 mm up, its head 15 mm under the top): an 80 × 110 mm AD green base held by four screws, two L rails running up and down, and the terminal block with three pins at the foot.
- The pack (BA·20V), drawn after the 20 V slide-on tool batteries with no maker's marks: a black body in two steps (76 × 104 mm, 57 mm deep), grip ribs down both sides, a ribbed release button on its top end, and a yellow label panel with a three-light fuel gauge and its button on the broad face. It slides down onto the rails, its wings under their lips, and rests on the terminals.
- Exploding, the pack leaves first, up and out (50 mm up, 225 mm back), then the socket's screws, then the socket (150 mm back). The parameters list a new row, Energía, and 32 screws. ([#446](https://github.com/onexmac/ad/pull/446))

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
