# Eukaryote: changelog

Eukaryote lives at [/kit/eukaryote](https://magi0s.vercel.app/kit/eukaryote): Marcos's essay, in the form of a
journal offprint, on where the Fermi filter sits ("Análisis probabilístico de la capacidad de los organismos para
atravesar el filtro ferminológico mediante la eucariogénesis"), with its interactive timeline. It began as his
artifact, written on a walk on 2 Dec 2026. Its only name is Eukaryote: the artifact's old title appears nowhere.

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

- **0.1.1** The app is Eukaryote: never bring back the artifact's old title (tab, metadata, listing, artifact or
  this file), nor a paraphrase of it.

Open: none.

## 0.1.1 · 2026-12-02 13:42

**Claude:** New name on the spine: the paper answers only to Eukaryote now, in the tab, the listing and the offprint alike.

- **Bug fix.** Marcos, 2 Dec: "No quiero que diga en ningún lugar [el título viejo del artifact]"
  - His words, with the old title left out, as he asked.
  - Cause: the port kept the artifact's own title for the page's title, the artifact's title and the changelog's first lines, and the portal listing paraphrased it.
  - Don't: carry an artifact's title into the app when Marcos names the app something else.

- The page's title (the browser tab and the home-screen name) is Eukaryote; the artifact build's title too.
- The Kit listing reads "Ensayo: la eucariogénesis como el filtro de Fermi, con una línea de tiempo del Big Bang a hoy".
- The head of this file no longer quotes the old title. ([#402](https://github.com/onexmac/ad/pull/402))

## 0.1.0 · 2026-12-02 13:33

**Claude:** The paper is out of the walk and into print: the whole essay, its tables and its scrubbable timeline of everything since the Big Bang. Peer review: one Border Collie.

Asked by Marcos, 2 Dec: "this on magi0s as Eukaryote"

- The artifact moved into the portal as it stood: the same text, tables, references and both figures, in Source Serif 4 and Instrument Sans, dark by default.
- Figure 1 (the timeline: drag, pinch, Ctrl + wheel, double tap, the zoom meter, the seven spans and Play) runs from `lib/eukaryote/figure.js`; its Cube OS letters now load from The Cubes' font file instead of a copy inside the page.
- The version sits at the foot, next to the byline; a tap opens this list in a Cube OS sheet that closes by a pull down, a slide right, a push past its end or its key. ([#401](https://github.com/onexmac/ad/pull/401))
