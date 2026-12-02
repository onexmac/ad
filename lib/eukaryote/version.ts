import { readChangelog } from "@/lib/changelog";

/** Eukaryote's folder, and the version it is at, read from its changelog when the site is built. */
export const EUK_DIR = "app/(eukaryote)/kit/eukaryote";
export const EUK_VERSION = readChangelog(EUK_DIR).version;
