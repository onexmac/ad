/**
 * Which Updatr this is: the app itself, or one of its labs (Eva lingo, the
 * repo's CLAUDE.md), built as an artifact with `node scripts/updatr/artifact/
 * build.mjs <out> eva00|eva01|eva02`, which defines __UPDATR_LAB__.
 *
 * A lab is the whole app in another look. A look is the same pages and the
 * same gestures with other values for the tokens, another face for the words
 * that carry a look (globals.css, "u-" classes), other tones for the pages,
 * and its own way of setting a picture with a title (`Lead` in
 * MagazineScreen):
 * - eva00 · paper: the app's own look, technical minimalism;
 * - eva02 · noir: black, white and one red;
 * - eva01, the workshop, tries two from its bench: polymer (white, squared
 *   capitals, no colour) and hyperion (near black, one signal green).
 */
declare const __UPDATR_LAB__: string | undefined;

export type Lab = "app" | "eva00" | "eva01" | "eva02";
export type Look = "paper" | "noir" | "polymer" | "hyperion";
/** A page's tone: the look's own ground, its inverse, a second ground, or the accent as ground. */
export type Tone = "base" | "inverse" | "alt" | "accent";
/** How a picture and its title share a page. */
export type LeadKind = "scrim" | "panel" | "block" | "bar" | "plate";

export const LAB: Lab = typeof __UPDATR_LAB__ === "string" ? (__UPDATR_LAB__ as Lab) : "app";

/** eva01's bench: the looks it tries. */
export const BENCH: { look: Look; label: string }[] = [
  { look: "polymer", label: "A Polymer" },
  { look: "hyperion", label: "B Hyperion" },
];

export const firstLook: Look = LAB === "eva02" ? "noir" : LAB === "eva01" ? BENCH[0].look : "paper";

/** Each look's tones, by page id; a page not listed is `base`. */
export const TONES: Record<Look, Record<string, Tone>> = {
  paper: { dossier: "inverse", "dossier-strip": "inverse", trailers: "inverse", "for-you": "inverse", briefs: "alt" },
  noir: {
    contents: "inverse",
    note: "accent",
    "feature-text": "inverse",
    dossier: "accent",
    latest: "inverse",
    "latest-index": "inverse",
    duo: "inverse",
    briefs: "inverse",
    calendar: "inverse",
    archive: "inverse",
  },
  polymer: { note: "alt", dossier: "inverse", "for-you": "alt", briefs: "alt", countdown: "inverse" },
  hyperion: { contents: "alt", "feature-text": "alt", dossier: "inverse", "for-you": "alt", briefs: "inverse", countdown: "accent" },
};

/** How each look sets the cover, the feature and the spotlight. */
export const LEADS: Record<Look, { cover: LeadKind; feature: LeadKind; spotlight: LeadKind }> = {
  paper: { cover: "scrim", feature: "scrim", spotlight: "panel" },
  noir: { cover: "block", feature: "bar", spotlight: "scrim" },
  polymer: { cover: "plate", feature: "plate", spotlight: "plate" },
  hyperion: { cover: "scrim", feature: "scrim", spotlight: "panel" },
};
