# Hello World: changelog

Hello World lives at [/kit/hello-world](https://magi0s.vercel.app/kit/hello-world): one panel that says hello world,
the first app built through the NERV pipeline (a plan, a build, a check and a release, each by its own hand), to test
the pipeline from start to finish. It stays on the portal after the test.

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

## 0.1.0 · 2026-12-15 15:22

**Claude:** First sortie for the new crew: one panel, two words, and the version tucked in the corner. It took four of us to say hello, which is about three more than usual.

Asked by Marcos, 15 Dec: "Ok can we at last have out hello world app?"

Asked by Marcos, 15 Dec: "Let's show it so we can see the results."

- The page is one light panel in a vvs on a black screen: a 28 px frame, a 6 px gutter and a 22 px panel, as on the portal's indices. Nothing scrolls, and everything beyond the frame is black.
- The words hello world sit on the panel's core: their centre 1.5% of the panel's height above its middle, in Inter at 40 px.
- The version sits at the panel's bottom right, in mono with its number in Chakra Petch, read from this file when the site is built. A tap opens this list in a sheet that closes by a pull down, a slide right, a push past its end, Escape or its Cerrar key.
- Listed on /kit as "Prueba del pipeline NERV".
- First push. ([#529](https://github.com/onexmac/nerv/pull/529))
