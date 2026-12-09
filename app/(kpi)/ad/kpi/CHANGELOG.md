# KPI changelog

KPI Adelante is the management board: the week's KPIs, the dispatch alerts with their slips and photos, and Sellos, the seals on the loads going out, read from a photo and checked with the camera. It lives at https://magi0s.vercel.app/ad/kpi.

Versions: +0.0.1 a small change, +0.0.2 or +0.0.3 a bigger one, +0.0.5 a big one, +0.1.0 one too big for that, +0.5.0 only something massive. The second and third numbers roll over like an odometer (0.1.9, then 0.2.0). The whole system: `docs/changelog.md`.

## Bugs Marcos reported

- **0.2.5** Seal detection is for a demo: real photos, not every edge case. Keep it fast and simple.

Open: none.

## 0.2.6 · 2026-12-09 07:20

**Claude:** Where the seal reader can't load, Sellos says so in plain words instead of waiting forever. The seals still get found and outlined.

- If the reader's files can't be fetched (as in the Claude artifact's viewer), loading gives up at once instead of hanging. Each seal still found shows as "Sin leer · El lector no carga en esta vista", and the photo still outlines every seal. On magi0s the reader loads from the portal and reads as before.
- The screens no longer show a scrollbar on a desktop browser. ([#481](https://github.com/onexmac/ad/pull/481))

## 0.2.5 · 2026-12-09 07:05

**Claude:** Every card gets a check now. Tap it and it opens into a camera. Point it at the loads and each seal on the list crosses itself off. No shutter button needed.

Asked by Marcos, 9 Dec: "Move the picture icon and create a new one on the right of it so this new one lives in the corner it'll be a grayed check (gray stroke rounded box containing a gray circle with a white check). Pressing in opens the box to become a camera and grows as a pip (not this but you get the idea) on the card, camera view grows to fill the card as a square, below it all the detected seals list will be gray out (a gray check grows on the left of it), only the number stays black 283, this camera view doesn't need the user to press snap, it's wired with the tesseract system to snap and check the seal orders listed below, once detected it it line crosses the order and puts the missing ones on top, checks ones below."

- The card's corner holds a check key: a grey-stroked rounded square (radius 15, the card's 30 drawn in by its 24 px gap) with a grey circle and a white check. The photo key moved to its left.
- A tap turns the key into the camera. The same element leaves the corner and grows into a square as wide as the card (radius 18). The space below the title opens on the same spring, so the list slides down as the square grows. The × in the square's corner closes it the same way back.
- While it is open, every row turns grey except its order number, and a grey check grows at its left.
- The camera reads every frame on the phone, as fast as the reader keeps up. No servers, no shutter. Each seal it sees is outlined: volt when it is on the list, red when it is not. A seal on the list is checked when its number is read. The square flashes, the check fills volt and a line crosses out the order. Two seconds later the row shrinks out and grows back in below the ones still missing.
- Where the browser gives no camera stream (the Claude artifact), a tap on the square takes a photo instead, and it is checked the same way.
- The cards, their lists and what was checked are kept on the phone between visits: eight cards, with their photos while there is room. ([#480](https://github.com/onexmac/ad/pull/480))

## 0.2.0 · 2026-12-09 07:05

**Claude:** Personal handed its spot to a camera. Snap the seals on the loads going out and every one is listed by order and place. The phone reads them itself, and it doesn't need a second cup of coffee.

Asked by Marcos, 9 Dec: "Take magi0s kpi and the personal middle icon change it for a rounded ad green box with a camera icon (slightly raised out of the footer line). When I tap it bring the camera. And allow the user to take a photo. Here's what's going to happen, it's going to look for this exact sticker seal and between the dots in the right look for a serial number (the photos will have many seals it's going to use the last 3 numbers to show the order number (the rest of the code gets display at the bottom in gray smaller letters), the code could be: VB572848822 ; VI5728447283 ; VC8295838103 . So the the first letters will indicate the destination VB (Valle Barani), vi (Valle Ilios), vc (Valle Castilla). That'll be next to the last thre digits so it'll look like 283 Valle Ilios (for example). Once capture display them all in a list on the screen with similar ui as you see in the kpi app with all our springy smooth fade in whistles, and on the upper of the card that will have the list of detected codes have as title: Sellos 001 . And next to it a photo icon on a rounded square button (gray strokes for both), tapping it opens the photo we just took. Taking a new photo adds a new card above it 002. We need to bring a library so the number detection is crazy fast. Look at the sello the right side has dots and slashes for anchoring, the adelante logo and the dots on the left could work as seal of confirmation that the dots weren't forged."

- The middle tab is now a volt key with a camera, 58 × 50, raised 20 px above the bar's top line. A tap opens Sellos and the phone's camera together.
- Each photo becomes a card at the top, "Sellos 001", then 002, and so on. It grows in and pushes the older cards down. Skeleton rows show while the seals are read, then the rows pop in.
- Each row shows the order (the serial's last three digits) large, the place beside it (VB Valle Barani, VI Valle Ilios, VC Valle Castilla), and the rest of the serial small and grey below.
- The seal is found by its dots. The lattice on the right anchors it and straightens the serial. The two left columns, the four slashes and the Adelante mark confirm it, and a seal missing any of them is tagged "Sin confirmar".
- Tesseract (WebAssembly, in its own worker, on the phone) reads the serial character by character. On a desktop, finding the seals takes about 130 ms on a 12 MP photo and reading takes about 40 ms per seal. Not yet timed on a phone.
- The photo key (grey stroke, rounded square) opens the photo full screen, growing out of the key, with every seal outlined and labelled by its order. It closes with Volver, a pull down or a slide right. ([#480](https://github.com/onexmac/ad/pull/480))

## 0.1.5 · 2026-12-09 07:05

**Claude:** KPI moved into the portal. Same board, same alerts, same springs, now in a vvs frame on black. Its old home stays up but won't see new work.

- The app is the same page, moved from its own repo (onexmac/Kpi) into the portal. Its layers (picker, KPI detail, chat, dispatch detail) open inside the frame instead of over the window.
- vvs: the frame starts below the status bar, with 28 px corners and a 6 px gutter, on black. The black also shows in the bounce.
- The version is at the bottom of Inicio. A tap opens this list. ([#480](https://github.com/onexmac/ad/pull/480))

## 0.1.0 · 2026-10-29 11:47

**Claude:** First light. Eight tiles, five areas, twelve weeks of sample data, and alerts that open into dispatch slips with their photos.

- The first version, in its own repo and project (adelante-kpi.vercel.app): Inicio, the board of KPIs to pick and arrange, and Alertas, chats per site and warehouse whose messages open into the dispatch slip, its trail and its photos.
