"use client";

import { makeWatching } from "@/lib/updatr/watch";

/**
 * Topics followed in Noticss: a storyline's id (the same subject id carries
 * a story from one edition to the next). Kept on this device; the reader's
 * devices share it (lib/noticss/sync.ts, 1.3.0).
 */
export const useFollowing = makeWatching("noticss.following.v1", []);
