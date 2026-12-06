/**
 * Which Updatr this is: the app itself, or one of its labs (Eva lingo, the
 * repo's CLAUDE.md), built as an artifact with `node scripts/updatr/artifact/
 * build.mjs <out> eva00|eva01|eva02`, which defines __UPDATR_LAB__.
 *
 * The app took eva01's look, `hyperion` (Marcos, 6 Dec: "Can we apply it to
 * the app?"), and now carries three cuts to choose from (CUTS, below). It was
 * `paper`, the light look, which the two older layouts (the grid and the
 * index) still wear and no issue does. The looks are all in one set of colours and no more (Marcos, 3 Dec:
 * "the blacks, whites, dark blue grays and the red accent we have") and all
 * read top to bottom, with nothing that scrolls sideways:
 * - eva00 · noir: the old issue's pages in heavy condensed capitals and flat
 *   blocks;
 * - the app and eva01 · hyperion: its own pages, noir's voice (heavy capitals,
 *   flat blocks of the accent) on a technical sheet's furniture (numbered
 *   tabs, rails, brackets), with the pictures leading (Marcos, 6 Dec: "a mix
 *   between 00 and 01 but more image heavy"). eva01 is the app plus the
 *   workshop's bench;
 * - eva02 · spine: its own pages, an editorial column (a band down the page,
 *   heavy condensed capitals running into a thin weight, tiles).
 *
 * A look is other values for the tokens and another face for the words
 * (globals.css and its looks/ folder). noir keeps the old issue's pages
 * (MagazineScreen); hyperion and spine bring their own
 * (components/updatr/looks/).
 */
declare const __UPDATR_LAB__: string | undefined;
declare const __UPDATR_PREVIEW__: boolean | undefined;

export type Lab = "app" | "eva00" | "eva01" | "eva02";
export type Look = "paper" | "noir" | "hyperion" | "spine" | "gloss" | "reel";
/** A page's tone: the look's own ground, its inverse, a second ground, or the accent as ground. */
export type Tone = "base" | "inverse" | "alt" | "accent";
/** How a picture and its title share a page. */
export type LeadKind = "scrim" | "panel" | "block" | "bar" | "plate";

export const LAB: Lab = typeof __UPDATR_LAB__ === "string" ? (__UPDATR_LAB__ as Lab) : "app";

/**
 * Built as a page for the chat (the artifact build defines it), a lab or the
 * app itself: there is no server behind it and a video can't play inside it,
 * so sync says it is off and a play key opens YouTube.
 */
export const PREVIEW = LAB !== "app" || typeof __UPDATR_PREVIEW__ !== "undefined";

/**
 * The app's three cuts, switched from the upper right of its first page
 * (Marcos, 6 Dec: "an abc on the upper right of the app"), each a look with
 * pages of its own, all in the one set of colours:
 * - A · gloss: the polished one, a glossy editorial magazine crossed with a
 *   mechanics monthly ("a more polish kinda vogue/ popular mechanic game
 *   editorial magazine (keeping this design soul)");
 * - B · hyperion: eva01's look set by the book ("one like this but using some
 *   skill of designers so we follow better principles");
 * - C · reel: the issue as a newsreel ("a fresh retake").
 * The reader's choice is kept on the device (components/updatr/CutSwitch.tsx).
 */
export const CUTS = [
  { id: "A", look: "gloss" },
  { id: "B", look: "hyperion" },
  { id: "C", look: "reel" },
] as const satisfies readonly { id: string; look: Look }[];
export type CutId = (typeof CUTS)[number]["id"];

export const firstLook: Look = LAB === "eva00" ? "noir" : LAB === "eva02" ? "spine" : CUTS[0].look;

/** The tones of the app's pages in each look that uses them, by page id; a page not listed is `base`. */
export const TONES: Record<Look, Record<string, Tone>> = {
  paper: { dossier: "inverse", "dossier-strip": "inverse", trailers: "inverse", "for-you": "inverse", briefs: "alt" },
  noir: {
    contents: "inverse",
    note: "accent",
    "feature-text": "inverse",
    dossier: "accent",
    "dossier-strip": "alt",
    latest: "inverse",
    "latest-index": "inverse",
    trailers: "alt",
    duo: "inverse",
    briefs: "inverse",
    calendar: "alt",
    archive: "inverse",
  },
  hyperion: {},
  spine: {},
  gloss: {},
  reel: {},
};

/** How each look sets the cover, the feature and the spotlight on the app's pages. */
export const LEADS: Record<Look, { cover: LeadKind; feature: LeadKind; spotlight: LeadKind }> = {
  paper: { cover: "scrim", feature: "scrim", spotlight: "panel" },
  noir: { cover: "block", feature: "bar", spotlight: "scrim" },
  hyperion: { cover: "scrim", feature: "scrim", spotlight: "panel" },
  spine: { cover: "scrim", feature: "scrim", spotlight: "panel" },
  gloss: { cover: "scrim", feature: "scrim", spotlight: "panel" },
  reel: { cover: "scrim", feature: "scrim", spotlight: "panel" },
};
