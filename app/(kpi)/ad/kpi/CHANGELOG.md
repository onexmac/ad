# KPI changelog

KPI Adelante is the management board: the week's KPIs, the dispatch alerts with their slips and photos, and Sellos, the seals on the loads going out, read from a photo and checked with the camera. It lives at https://magi0s.vercel.app/ad/kpi.

Versions: +0.0.1 a small change, +0.0.2 or +0.0.3 a bigger one, +0.0.5 a big one, +0.1.0 one too big for that, +0.5.0 only something massive. The second and third numbers roll over like an odometer (0.1.9, then 0.2.0). The whole system: `docs/changelog.md`.

## Bugs Marcos reported

- **0.2.5** Seal detection is for a demo: real photos, not every edge case. Keep it fast and simple.
- **0.3.8** Seals printed on paper weren't found at all. The finder only looked for lime, and a printer turns the lime pale yellow or white and the black grey. Don't tie finding a seal to one exact colour: the dots' layout is what identifies the seal.
- **0.5.2** Sliding an order away did nothing on the iPhone. iOS Safari cancels the pointer as soon as a sideways drag inside a vertical scroller might be a scroll. Don't build a sideways gesture inside a scroller on pointer events alone, and don't trust a mouse test for it: use touch events, take the page with preventDefault once the touch leans sideways, and test with real touch events.
- **0.4.7** The camera key still opened the phone's own camera, after Marcos had asked for a custom camera screen that holds the user in place on a seal. Only the retake got it. When Marcos describes how a screen should behave, it applies to every path into that screen. Don't leave the main capture on the native camera: the file input is only the fallback where the browser gives no camera stream.

Open: none. (181 in Marcos's printed photo still doesn't read from the photo, but since 0.4.1 its row shows which seal it is and asks for a retake.)

## 0.5.7 · 2026-12-09 12:11

**Claude:** A passed card now starts over by itself. Same seals, back to Conecta, for as many demo laps as you like.

Asked by Marcos, 9 Dec: "Repite una el proceso una vez que se termine" (the same card starts over).

- When a card passes the check, its key turns volt with Adelante's mark, as before. About two and a half seconds later the same card goes back to Conecta.
- Its seals come back unlocked and unchecked, the check key goes quiet, and three orders unfold above the list. Any order slid away on the last lap is back.
- It's the same card changing in place: no new card, no new photo. ([#496](https://github.com/onexmac/ad/pull/496))

## 0.5.5 · 2026-12-09 12:11

**Claude:** Sliding an order away no longer pulls a new one in behind it. The card shows one fewer.

Asked by Marcos, 9 Dec: "Cuando le hago slide to dismiss no agregues otro pedido, queda en -1"

- An order slid off the card leaves and the gap closes. No other order takes its place: three become two, then one.
- The last order stays. The seals need somewhere to go.
- It holds after a reload: a card shows three orders, minus the ones slid away. ([#496](https://github.com/onexmac/ad/pull/496))

## 0.5.4 · 2026-12-09 10:08

**Claude:** Sellos 007 was a fossil from before Conecta, still dressed in the old screen. Cards that old now leave on their own.

Asked by Marcos, 9 Dec: "Delete sello 007. That old ui."

- A card saved before Conecta has no stage, or sits at the check with no seal locked to an order. It showed the old screen. Those cards are dropped when Sellos loads, and the phone's saved list forgets them, so 007 is gone for good.
- Cards made since Conecta stay as they are. ([#495](https://github.com/onexmac/ad/pull/495))

## 0.5.3 · 2026-12-09 09:49

**Claude:** An unread seal lost its checkbox in Conecta, so "¿Es un sello?" now reads in full.

Asked by Marcos, 9 Dec: "No check on the es un sello? So the text can be seen in full. Slide to dismiss should work"

- In Conecta an unread seal's row has no box: it can't be locked to an order until it's read. The room goes to its line, and "¿Es un sello?" no longer cuts off at "¿Es un se…".
- A tap on that row opens its retake, as its camera key does.
- Conecta finishes when every seal read is locked. An unread one goes on to the check with its retake, and the card passes once it's retaken and checked. ([#493](https://github.com/onexmac/ad/pull/493))

## 0.5.2 · 2026-12-09 09:49

**Claude:** Sliding an order away now works under a finger, not just under a mouse. My test only ever used a mouse.

- **Bug fix.** Marcos, 9 Dec: "No check on the es un sello? So the text can be seen in full. Slide to dismiss should work"
- Cause: the slide ran on pointer events. On the iPhone, a sideways drag inside the page's vertical scroll reads as the start of a scroll to Safari, so it cancelled the pointer a few pixels in, and the order sprang back. The 0.4.9 test drove a mouse, which never hits this.
- On a phone the slide now runs on touch events. Once the touch leans sideways, the slide takes the page and the order follows the finger. A drag that leans vertical stays a scroll, even when it starts on an order. A mouse or pen still uses pointer events.
- Don't build a sideways gesture inside a scroller on pointer events alone, and don't test it with a mouse. It's now tested with real touch events: a sideways swipe dismisses with no page scroll, and a vertical drag on an order scrolls the page 231 px and dismisses nothing. ([#493](https://github.com/onexmac/ad/pull/493))

## 0.5.1 · 2026-12-09 09:42

**Claude:** Every seal that didn't read cleanly now gets a camera key on its row. That covers seals that didn't read at all and ones read without their slashes and mark ("Sin confirmar").

Asked by Marcos, 9 Dec: "If there aren't any seals detected the camera should close. If a seal wasn't read properly, it should have a camera icon next to it so it can be retaken."

- An unread seal ("¿Es un sello?") and a seal read but unconfirmed both carry the camera key. It opens the retake camera with that seal's picture in its corner, as before.
- Retaking an unconfirmed seal accepts its own serial read again. Then the row is confirmed and the key goes. A different seal not on the list fills the row instead.
- The artifact, where the reader can't load, now shows the key on unread rows too.
- "Sin confirmar" moved from a pill beside the place down to the serial's line (red, before the serial). Beside the key, the pill was cutting "Valle Barani" to "Vall…".
- Limit: a seal misread with confidence (both slashes and the mark found, one digit wrong) still looks clean and gets no key. The photo of Marcos's stickers read 093 as 993 that way, through the phone's own camera. ([#492](https://github.com/onexmac/ad/pull/492))

## 0.5.0 · 2026-12-09 09:42

**Claude:** A shot with no seals in it no longer leaves an empty card behind. The camera says so and goes home.

Asked by Marcos, 9 Dec: "If there aren't any seals detected the camera should close. If a seal wasn't read properly, it should have a camera icon next to it so it can be retaken."

- In the camera, the shutter on a frame with nothing that looks like a seal buzzes and says "No veo sellos". Then the camera shrinks back into the bar's key, and no card is made.
- A picture from the phone's own camera (the artifact) with no seals shows "No encontré sellos" on its card for 2 s. Then the card shrinks out and the ones below close the gap. ([#492](https://github.com/onexmac/ad/pull/492))

## 0.4.9 · 2026-12-09 09:15

**Claude:** Conecta now deals three orders instead of two, and any of them can be slid off the card when it isn't going out with these seals. The next one in line takes its seat.

Asked by Marcos, 9 Dec: "When showing me the pending orders to be locked with the seals, show me three, and allow the user to tap to open the order, and slide to dismiss (sometimes a pending order is not going to be delivered with this set of seals (it may go on the next batch))"

- A card connecting shows the first three orders still waiting for seals. Cards saved with two get their third the next time they show.
- A tap anywhere on an order opens its dispatch slip with its seals on top. The lock is the only part that doesn't.
- Slide an order left or right: it follows the finger, while a vertical drag still scrolls the page. Past a third of its width, or flicked, it flies off that way. The next order waiting grows into its place. With none left, the gap closes. Less than that and it springs back. A slide never opens the slip.
- A dismissed order stays off this card only. It is still waiting, so the next set of seals offers it again.
- The last order on a card stays when nothing is waiting behind it, so its seals always have somewhere to go. ([#488](https://github.com/onexmac/ad/pull/488))

## 0.4.7 · 2026-12-09 09:10

**Claude:** The camera key finally opens our own camera. It grows into the whole screen and reads the seals as you aim, and the shutter waits on a seal it can't read yet. Snap, and it shrinks into the new card's check with the seals already listed. (The phone's camera app has been let go. It took it well.)

- **Bug fix.** Marcos, 9 Dec: "Why the camera still doesn't have custom ui? Have you read my instructions?"
- Cause: 0.4.1 built the custom camera, with its "¿Es un sello?" hold, only for retaking one seal. The camera key in the bar still opened the phone's own camera through a file input, so the first photo, the one that makes the card, had no hold.
- Don't fall back to the native camera for the main capture. The file input stays only where the browser gives no camera stream.
- One element: the bar's volt key grows into the full screen on the expand spring, its camera icon fading as the picture comes in. Its place in the bar stays empty until it comes back.
- Live reading: every seal read is outlined volt with its order number on it, and its order and place join a strip of chips above the shutter. A chip stays 1.5 s after its seal leaves the frame, so the strip doesn't flicker. A count of the seals read sits right of the shutter.
- The hold: anything that looks like a seal but isn't read yet is outlined amber. The line reads "¿Es un sello? Quedate quieto" and the shutter turns amber. A tap then buzzes and shakes it instead of taking the photo. A seal that still won't read after 5 s lets the shutter go ("No lo leo · tomala y retomalo después"), and its row on the card has the retake.
- The shot: the picture freezes on the frame whose seals were read, with their marks, and flashes. The new card grows in on top with those seals already listed, read ones first, an unread one with its own picture and its retake key. The camera shrinks into the card's check key on the way, turning white with the grey check, and the bar's key grows back in.
- × (bottom left, out of the frame's corner), Escape, a pull down or a slide right: it shrinks back into the bar's key.
- The shutter is a 72 px white ring with its disc drawn from it (radius 36 − ring 4 − gap 3 = 29). The keys sit in a row at the bottom, within thumb reach.
- Where there's no camera stream (the Claude artifact, or permission refused), the camera says "Tocá para fotografiar los sellos" and the shutter opens the phone's camera. From then on, the key opens it directly. ([#487](https://github.com/onexmac/ad/pull/487))

## 0.4.2 · 2026-12-09 08:45

**Claude:** The checkpoint now ends with a pass. Check the last seal and the camera closes by itself. The key comes back volt, with Adelante's mark in white as its check.

Asked by Marcos, 9 Dec: "Once all the seals have been check by the checkpoint guard close the camera and have a success check in #add010 with adelante filled colocho in white as check"

- When the live check crosses off the card's last seal, it waits 1.4 s so the strike-through can be seen. Then the camera folds back into its key, the phone buzzes twice, and the key turns #ADD010. The grey check gives way to Adelante's mark (the colocho), filled white, which pops in on a spring.
- The pass needs every seal on the card read and checked. A seal still unread keeps the card from passing until it is retaken.
- The pass stays on the card between visits. The key still opens the camera for another look. ([#485](https://github.com/onexmac/ad/pull/485))

## 0.4.1 · 2026-12-09 08:45

**Claude:** A seal the app finds but can't read is no longer a dead end. Its row shows that very seal and asks for a retake, and the camera holds you there until it reads it.

Asked by Marcos, 9 Dec: "When it doesn't detect a seal have the ui show which one it was and have the user retake then photo. See that's why the camera screen has to be custom, so it holds the user in place when something looks like a seal. Is this a seal? In Spanish. Retake this seal."

- An unread seal's row says "¿Es un sello?" (amber) and "Retomá este sello". It shows that seal's own picture, cut from the photo and straightened, with a camera key beside it.
- The camera key grows into the card's camera, the same square as the check. The seal's picture sits in the camera's corner as the one to aim at, and the row is tinted amber.
- Whatever looks like a seal but isn't read yet is outlined amber. The camera asks "¿Es un sello? Quedate quieto" and keeps that line up for a moment, so it doesn't flicker while the reader catches up. A seal already on the list says "El 175 ya está en la lista".
- When it reads a new seal: flash, buzz, "Listo · 181 Valle Barani". The camera folds back into its row, and the row becomes that seal, keeping the slip it was locked to.
- The live check uses the same amber hold for seals it sees but can't read.
- In the photo, unread seals are outlined amber with "¿Es un sello?".
- Cards saved before this cut the seal's picture from their photo the first time they show.
- In the artifact, where the reader can't load, the row still shows the seal's picture, but there is no retake key. ([#485](https://github.com/onexmac/ad/pull/485))

## 0.3.8 · 2026-12-09 08:30

**Claude:** Sellos learned to read seals printed on an office printer, white streak and all. Of the eight in the test photo it now finds all eight and reads seven.

- **Bug fix.** Marcos, 9 Dec: "Check the photos I took. The app is not detecting those seals" (a sheet of eight seals printed on paper).
- Cause: the finder looked only for lime pixels. On the print the lime came out pale yellow to nearly white, the black came out grey, and the photo found 0 seals.
- When no lime seal turns up, the finder now looks for bright dots on dark ground, whatever their colour. Each pixel is compared with the box around it, and white paper beside a seal's edge doesn't count. The rest of the finder (the lattice, slashes, left columns and mark) is unchanged, so the stickers read as before.
- Dots smeared a little by a shaking hand (about half again as tall as they are wide) now count as dots.
- Most of the printed seals have a white line running through the serial, which fused the digits together. When the characters don't separate, the reader finds that long straight streak and clears it, but only as thick as the streak itself, so digit strokes crossing it stay. This runs only when the first read fails, so the live camera keeps its pace.
- A seal counts as confirmed with one slash or the mark lost to glare or a fold, not both.
- The live check also matches a seal by its place and order number, so a middle digit read wrong in the photo or by the camera doesn't stop the check.
- Test photo: 8 of 8 found in 0.3 s; 7 of 8 read (175, 014, 132, 102, 104, 101, 105), all with the right order number; 181 still reads as "Sin leer". The sticker photos read as before. ([#484](https://github.com/onexmac/ad/pull/484))

## 0.3.5 · 2026-12-09 08:30

**Claude:** Seals already checked now wear green, so nobody scans the same one twice.

Asked by Marcos, 9 Dec: "Also I saw that you were able to map the seals so checked ones should have a green cover with a white check so the user knows that one has been scanned."

- In the live camera, every seal on the list that has been read is covered green with a white check in its middle. A seal not on the list is outlined red, and one not read yet is outlined white.
- The photo viewer shows the same: checked seals covered green with a white check, and the rest outlined with their order number. ([#484](https://github.com/onexmac/ad/pull/484))

## 0.3.4 · 2026-12-09 08:30

**Claude:** Conecta: a security checkpoint between the photo and the check. Every seal gets locked to its dispatch slip before the load is checked out.

Asked by Marcos, 9 Dec: "Tapping the seal should bring the linked order (fake it in the demo with the ui is sharing, urns under alertas. Above the order list add the detracted seals linked to this order (some times there are more seals to one order, so in the card view lets show first two pending orders and and it goes like this all the seals appear below (screen title says: conecta ; subtitle: sellos a la orden) so the user selects checkbox the seal (on the header of the order (which can be opened ) on its right corner we need to have a lock that attaches and locks the the selected seals to that order. Once all the seals have been locked the ui changes to the current card check view (this is a security checkpoint)."

- A new card starts in Conecta. The screen title becomes "Conecta", with "Sellos a la orden" below it (the same two lines, changed in place). It returns to "Sellos" once no card is left connecting.
- The card shows the first two orders waiting for seals: lot, place and who, and the slip's number. They sit in grey blocks with a radius of 18 (the card's 30 drawn in by its 12 px gap). Each block has a round lock key in its right corner. Below them, under "Sellos por conectar", every seal has a checkbox.
- Tick seals, and the locks turn volt. Tap an order's lock and it closes: the ticked seals land on the order as black chips with a padlock, and they leave the list. Two seconds later, that order makes way for the next one waiting, preferring one from a place still on the list. A lock tapped with nothing ticked shakes its head.
- Tapping an order opens its dispatch slip (the same screen as in Alertas, grown from the block, with the lot flying to the big number). A new "Sellos" section above Despacho lists every seal locked to that order.
- Once every seal is locked, the orders fold away, the list comes back in check style with each seal's slip in its grey line, and the check key wakes. Until then it is dimmed and does nothing.
- In the check view, tapping a seal opens its order's slip.
- The demo has six pending orders (0442 to 0447, across Barani, Ilios and Castilla). Once each has seals, they come around again.
- Fixed: the photos on a dispatch slip didn't load on the portal (their path lacked the app's base). ([#484](https://github.com/onexmac/ad/pull/484))

## 0.2.9 · 2026-12-09 08:30

**Claude:** Seals now show up one at a time as they're read, instead of all at once at the end.

Asked by Marcos, 9 Dec: "Also once the photo is taken add the seals as soon as it is detected."

- Once the seals are found, the list holds one skeleton row for each. Each skeleton becomes its seal the moment that seal is read, and pops in. The card's grey line counts "3 de 8 leídos" as it goes. A seal read twice drops out. ([#484](https://github.com/onexmac/ad/pull/484))

## 0.2.8 · 2026-12-09 08:30

**Claude:** The camera key now flies. Take the photo and the key itself climbs up into the new card's corner, turning from a volt camera into the grey check on the way.

Asked by Marcos, 9 Dec: "Can the camera button come from the same ui, that way we shrink it into the checkbox once we create the card withy he detected seals."

- When the card is created, the bar's camera key (58 × 50, volt, radius 16) flies to the card's corner on one spring. On the way it becomes the check key: 44 × 44, white with a grey border, radius 15. The camera fades out of it as the check grows in. A new camera key grows back into the bar behind it. ([#484](https://github.com/onexmac/ad/pull/484))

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
