import { readChangelog } from "@/lib/changelog";

/** Hello World's folder, and the version it is at, read from its changelog when the site is built. */
export const HW_DIR = "app/(hello-world)/kit/hello-world";
export const HW_VERSION = readChangelog(HW_DIR).version;
