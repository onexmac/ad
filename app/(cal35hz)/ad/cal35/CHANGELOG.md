# Cal35: changelog

Cal35 lives at [/ad/cal35](https://magi0s.vercel.app/ad/cal35). For now it is a probe: it measures how many frames
an iPhone gives a web page (JavaScript per frame, the compositor, a finger's events, a native scroll), so we know
whether Cal35, the canvas calculator in the manner of Tydlig, can run at 120 Hz from the web. Cal35 itself is still
in its labs; it takes this place when it ships.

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

Open: none.

## 0.1.1 · 2026-12-17 21:40

**Claude:** The probe now phones home: every reading lands where Claude can read it, so nobody has to copy numbers off a screen. Shipped in the same push as 0.1.0.

Asked by Marcos, 17 Dec: "Hasshin so we can test it. It has telemetry for you right?"

- On the portal, every result goes to /ad/cal35/results a beat after it changes: the four rates, where it ran, the screen, the pixel ratio and the browser's user agent (for the iOS version). Nothing else. Kept in the portal's Upstash, the newest 300 reports; a GET gives the last report of each of the newest 60 visits.
- In the artifact, results still go to the artifact's own database, as in 0.1.0. ([#543](https://github.com/onexmac/nerv/pull/543))

## 0.1.0 · 2026-12-17 21:20

**Claude:** Before the calculator moves in, a speedometer: four little tests that ask the phone how fast it will really go. Safari says sixty. We brought a stopwatch anyway.

Asked by Marcos, 17 Dec: "Can we do the rust web assembly 120hz from a webapp on iOS?"

Asked by Marcos, 17 Dec: "Ok let's built a ad/cal35 just for the 129hz test"

- 01 rAF: the frames JavaScript gets per second, from the median gap between requestAnimationFrame callbacks, shown four times a second with the milliseconds per frame. A bar sweeps its track at 420 px/s, moved by rAF.
- 02 compositor: the same bar, the same speed and the same phase, run by the compositor (a Web Animation started at the rAF bar's start time). JavaScript can't count its frames, so it is for the eye, or for a slow-motion video.
- 03 touch: drag a finger on the pad; on release it shows the pointer events per second (median gap) and the samples they carry per second (getCoalescedEvents).
- 04 scroll: slide the ruler sideways; when it rests it shows the scroll events per second, the page's rendering rate during a native scroll.
- Where it runs, at the top: Safari, the app on the home screen, embedded, a WebView, or Claude's artifact; with the screen size and pixel ratio.
- The result, as one line to copy, with how to read it: 60 is Safari's default cap, 120 is ProMotion, and where Safari's flag is to try 120.
- The panels scroll inside a still vvt frame (28 px, a 6 px gutter, 22 px panels); the version sits at the bottom right of the last panel and opens this list.
- First push. ([#543](https://github.com/onexmac/nerv/pull/543))
