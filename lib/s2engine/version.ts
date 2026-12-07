import { readChangelog } from "@/lib/changelog";

/** s2 Engine's folder, and the version it is at, read from its changelog when the site is built. */
export const S2_DIR = "app/(s2engine)/kit/s2engine";
export const S2_VERSION = readChangelog(S2_DIR).version;
