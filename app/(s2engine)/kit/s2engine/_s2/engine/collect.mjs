#!/usr/bin/env node
/**
 * s2 engine: the collector. Reads every feed of the rules (data/updatr/s2.json)
 * and keeps the stories the rules would consider (not dropped, not too old)
 * in the store for the day's run, so a feed that only shows its last few
 * stories loses none between runs. The YouTube channels' uploads are kept the
 * same way (scripts/updatr/channels.mjs, readUploads): a busy channel's feed
 * shows its last 15, under a day of IGN's, and the day's run reads the week's
 * trailers and Shorts from what is kept. No model, no packages: it runs on a
 * bare runner every few hours (.github/workflows/updatr-s2.yml).
 *
 *   node scripts/updatr/s2/collect.mjs            read and keep
 *   node scripts/updatr/s2/collect.mjs --dry      read and say what would be kept
 */
import fs from "node:fs";
import { clip, readAll } from "./feeds.mjs";
import { classify, compile } from "./rules.mjs";
import { openStore } from "./store.mjs";
import { readUploads, uploadKey } from "../channels.mjs";

/** How much of a story's words the store keeps (the run reads a chosen story's page again when it has few). */
const KEEP_TEXT = 900;
/** An upload older than this is past any week's run. */
const KEEP_UPLOADS = 8 * 86400000;

const RAW = JSON.parse(fs.readFileSync(new URL("../../../data/updatr/s2.json", import.meta.url), "utf8"));
const R = compile(RAW);
const today = new Date(Date.now() - 6 * 3600000).toISOString().slice(0, 10);

const { candidates, health } = await readAll(RAW);
const now = Date.now();
const why = {};
const keep = candidates
  .filter((c) => {
    const v = classify(c, R, now);
    const old = c.published && now - Date.parse(c.published) > R.keepDays * 86400000;
    const reason = v.drop ?? (old ? "old" : null);
    if (reason) why[reason] = (why[reason] ?? 0) + 1;
    return !reason;
  })
  .map((c) => ({ ...c, text: clip(c.text, KEEP_TEXT) }));
console.log(`collect: ${candidates.length} read, ${keep.length} kept; dropped ${Object.entries(why).map(([k, n]) => `${k} ${n}`).join(", ") || "none"}`);
// The channels' uploads, as the store keeps a story: by key, marked as uploads so the stories' rules never see them.
const { uploads } = await readUploads({ log: console.log });
const recent = uploads.filter((u) => now - u.at <= KEEP_UPLOADS).map((u) => ({ ...u, key: uploadKey(u.vid), upload: true, text: clip(u.text, KEEP_TEXT) }));
console.log(`collect: ${uploads.length} uploads read from the channels, ${recent.length} of the last days kept`);

if (process.argv.includes("--dry")) process.exit(0);
const store = await openStore();
if (store.kind === "none") {
  console.log("collect: no store to keep them in (no run token, no UPDATR_S2_LOCAL)");
  process.exit(0);
}
const stored = keep.length ? await store.put(today, keep) : 0;
const kept = recent.length ? await store.put(today, recent).catch(() => 0) : 0;
const failed = Object.fromEntries(Object.entries(health).filter(([, v]) => typeof v === "string"));
await store.log({ kind: "collect", read: candidates.length, kept: stored, uploads: kept, failed }).catch(() => {});
console.log(`collect: ${stored} stories and ${kept} uploads kept in the ${store.kind} store for ${today}`);
