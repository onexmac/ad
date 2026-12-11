/**
 * Which Updatr this is: the app itself, or one of its labs (Eva lingo, the
 * repo's CLAUDE.md), built as an artifact with `node scripts/updatr/artifact/
 * build.mjs <out> eva00|eva01|eva02|eva05|eva07`, which defines __UPDATR_LAB__.
 *
 * The app took eva01's look, `hyperion` (Marcos, 6 Dec: "Can we apply it to
 * the app?"), set by the book: of three cuts tried side by side (a glossy, this
 * one, a newsreel) Marcos kept this one ("B."); the other two are in git at
 * 5f417e4 (components/updatr/looks/gloss.tsx and reel.tsx). It was
 * `paper`, the light look, which the two older layouts (the grid and the
 * index) still wear and no issue does. The looks are all in one set of colours and no more (Marcos, 3 Dec:
 * "the blacks, whites, dark blue grays and the red accent we have") and all
 * read top to bottom, with nothing that scrolls sideways:
 * - eva00 · noir: the old issue's pages in heavy condensed capitals and flat
 *   blocks;
 * - eva05 · hyperion bare: its own pages, noir's voice (heavy capitals, flat
 *   blocks of the accent) on a technical sheet's furniture (numbered tabs,
 *   rails, brackets), with the pictures leading (Marcos, 6 Dec: "a mix
 *   between 00 and 01 but more image heavy"), plus the workshop's bench. It
 *   was the app's look and eva01 until folio took both (Marcos, 10 Dec: "Save
 *   01 somewhere over the repo and as for the artifacts eva01 is now eva05");
 * - the app, eva01, eva02 and eva07 · hyperion in the folio paint (PAINT,
 *   below): hyperion's pages, every motion and gesture theirs, in another
 *   coat: a literary magazine's (Marcos, 9 Dec: "Contemporary Literary
 *   Editorial Minimalism. With influence of fine art and Noema's typography
 *   treatment … a very bold coat of paint"), with folio's own pages, dealt by
 *   s2's layout (lib/updatr/layout.mjs). The app, eva01 and eva02 are the
 *   quiet cut (CUT, below), live since 11 Dec (Marcos: "Hasshin"); eva01
 *   with the workshop's bench, eva02 the next release as the app plays it;
 *   eva07 is folio as eva01 was before the quiet cut came over, with the
 *   bench, parked (Marcos, 11 Dec: "let's move this to eva01; previous one
 *   goes to eva07"). folio's first look, spine (an editorial column,
 *   components/updatr/looks/spine.tsx), is still in the tree and no lab
 *   wears it.
 *
 * A look is other values for the tokens and another face for the words
 * (globals.css and its looks/ folder). noir keeps the old issue's pages
 * (MagazineScreen); hyperion and spine bring their own
 * (components/updatr/looks/).
 */
declare const __UPDATR_LAB__: string | undefined;
declare const __UPDATR_PREVIEW__: boolean | undefined;

export type Lab = "app" | "eva00" | "eva01" | "eva02" | "eva05" | "eva07";
export type Look = "paper" | "noir" | "hyperion" | "spine";
/**
 * A paint: another coat over a look's own pages, in CSS alone, so whatever
 * moves on them moves the same (app/(updatr)/kit/updatr/looks/folio.css).
 * It rides on the root as `data-paint`, beside the look's `data-theme`.
 */
export type Paint = "folio";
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

export const firstLook: Look = LAB === "eva00" ? "noir" : "hyperion";

/** The app, eva01, eva02 and eva07 wear hyperion in the folio paint; eva00 and eva05 wear their look bare. */
export const PAINT: Paint | undefined = LAB === "eva00" || LAB === "eva05" ? undefined : "folio";

/**
 * A cut: another set of pages in the same paint. The quiet one is the app's,
 * eva01's and eva02's, all but eva07 in the folio paint; begun in eva02, moved
 * to the workshop the same day and sent live from it (Marcos, 11 Dec:
 * "let's move this to eva01"; first: "Let's rethink eva02, way more minimal, always
 * contemporary editorial. Remove the header, cleaner less repetitive ui, no
 * more than 2 posts per page. 3 on rare occasions"): no rail heading a page
 * (the round key carries its number); one piece a page or two, three only
 * rarely (lib/updatr/layout.mjs, QUIET_LAYOUTS; components/updatr/looks/
 * quiet.tsx). It rides on the root as `data-cut`.
 */
export const CUT: "quiet" | undefined = PAINT === "folio" && LAB !== "eva07" ? "quiet" : undefined;

/** The workshop's bench (made-up dates, more posters, a new edition, the colophon): eva01, and eva05 and eva07 kept with it. */
export const BENCH = LAB === "eva01" || LAB === "eva05" || LAB === "eva07";

/**
 * A picture at rest and lifted (components/updatr/HoldImage.tsx): the looks
 * keep their pictures black and white until a hold lifts one into colour.
 * The folio paint prints them analog on the issue's pages (Marcos, 10 Dec:
 * "a less saturated filter with noise and higher contrast to make videos and
 * images on main more analog (inside posts revert back to the ogs)"): half
 * the colour, more contrast, a warm cast, under the page's grain (folio.css);
 * lifted, or away in its post, a picture is its own again.
 */
export const PICTURE =
  PAINT === "folio"
    ? { rest: "saturate(0.5) contrast(1.2) sepia(0.08) brightness(1.02)", lit: "saturate(1) contrast(1) sepia(0) brightness(1)" }
    : { rest: "grayscale(1) contrast(1.06)", lit: "grayscale(0) contrast(1)" };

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
  // The shell's back matter is type, so it reads on the light ground (components/updatr/looks/hyperion.tsx).
  hyperion: { watching: "inverse", archive: "inverse", colophon: "inverse" },
  spine: {},
};

/** How each look sets the cover and the feature on the app's pages. */
export const LEADS: Record<Look, { cover: LeadKind; feature: LeadKind }> = {
  paper: { cover: "scrim", feature: "scrim" },
  noir: { cover: "block", feature: "bar" },
  hyperion: { cover: "scrim", feature: "scrim" },
  spine: { cover: "scrim", feature: "scrim" },
};
