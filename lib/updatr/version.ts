import { readChangelog } from "@/lib/changelog";

/** Updatr's folder, and the version it is at, read from its changelog when the site is built (docs/changelog.md). Server only. */
export const UPDATR_DIR = "app/(updatr)/kit/updatr";
export const UPDATR_VERSION = readChangelog(UPDATR_DIR).version;
