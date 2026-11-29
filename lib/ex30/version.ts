import { readChangelog } from "@/lib/changelog";

/** EX30's folder, and the version it is at, read from its changelog when the site is built. */
export const EX30_DIR = "app/(ex30)/kit/ex30";
export const EX30_VERSION = readChangelog(EX30_DIR).version;
