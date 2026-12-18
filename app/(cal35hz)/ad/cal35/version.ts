import { readChangelog } from "@/lib/changelog";

/** Cal35's folder, and the version it is at, read from its changelog when the site is built. */
export const HZ_DIR = "app/(cal35hz)/ad/cal35";
export const HZ_VERSION = readChangelog(HZ_DIR).version;
