/**
 * Which Updatr this is: the app itself, or one of its labs (Eva lingo, the
 * repo's CLAUDE.md), built as an artifact with `node scripts/updatr/artifact/
 * build.mjs <out> eva00|eva01|eva02`, which defines __UPDATR_LAB__.
 * - eva00: the posters in each game's own look (the first take, kept);
 * - eva01: the workshop, four remixes and demo dates on a bench;
 * - eva02: the next release, black and white with red accents.
 */
declare const __UPDATR_LAB__: string | undefined;

export type Lab = "app" | "eva00" | "eva01" | "eva02";

export const LAB: Lab = typeof __UPDATR_LAB__ === "string" ? (__UPDATR_LAB__ as Lab) : "app";
