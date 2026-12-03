#!/usr/bin/env node
/**
 * Noticss: sends editions to the store, so they are live without a deploy (1.2.8).
 *
 *   node scripts/noticss/publish.mjs data/noticss/2026-12-03-manana.json …   these editions
 *   node scripts/noticss/publish.mjs --all                                  every edition on disk
 *
 * It posts them to the portal (app/(noticss)/kit/noticss/store/route.ts), which
 * keeps them in Upstash and marks its pages out of date, then asks for the
 * pages once so the first reader finds them made. Only from the workflow
 * (.github/workflows/noticss.yml) on main: the portal checks the token GitHub
 * gives that run (lib/noticss/oidc.ts), so there is no key to keep anywhere.
 * Exits 1 when the store did not take them; the workflow then has Vercel
 * build the commit (`[deploy]`), so the edition still reaches readers.
 */
import path from "node:path";
import { onDisk } from "./disk.mjs";

const PORTAL = (process.env.NOTICSS_PORTAL || "https://magi0s.vercel.app").replace(/\/$/, "");
const AUDIENCE = "magi0s-noticss";
/** Under Vercel's 4.5 MB for a request's body. */
const BATCH_BYTES = 3_000_000;

async function token() {
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const bearer = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!url || !bearer) throw new Error("no GitHub token: this runs in the workflow, which needs `id-token: write`");
  const res = await fetch(`${url}&audience=${AUDIENCE}`, { headers: { authorization: `bearer ${bearer}` } });
  if (!res.ok) throw new Error(`GitHub token: ${res.status}`);
  return (await res.json()).value;
}

async function post(editions) {
  for (let i = 1; ; i++) {
    // A fresh token each try: they last minutes.
    const res = await fetch(`${PORTAL}/kit/noticss/store`, {
      method: "POST",
      headers: { authorization: `Bearer ${await token()}`, "content-type": "application/json" },
      body: JSON.stringify({ editions }),
    }).catch((err) => ({ ok: false, status: 0, text: async () => String(err) }));
    if (res.ok) return res.json();
    const why = `${res.status} ${(await res.text()).slice(0, 200)}`;
    if (i >= 3 || (res.status >= 400 && res.status < 500)) throw new Error(`store: ${why}`);
    console.warn(`store: ${why}; again in ${i * 10} s`);
    await new Promise((r) => setTimeout(r, i * 10_000));
  }
}

async function main() {
  const all = process.argv.includes("--all");
  const wanted = new Set(process.argv.slice(2).filter((a) => !a.startsWith("--")).map((f) => path.basename(f)));
  const list = (await onDisk()).filter((e) => all || wanted.has(e.file));
  if (!list.length) {
    console.log("publish: nothing to send");
    return;
  }
  const items = list.map((e) => ({ key: e.file.replace(/\.json$/, ""), number: e.number, raw: e.raw }));
  // Oldest first, a few MB at a time.
  const batches = [[]];
  let size = 0;
  for (const it of items) {
    const n = JSON.stringify(it).length;
    if (size + n > BATCH_BYTES && batches.at(-1).length) {
      batches.push([]);
      size = 0;
    }
    batches.at(-1).push(it);
    size += n;
  }
  for (const b of batches) {
    const out = await post(b);
    console.log(`publish: ${out.published.join(", ")} (the store has ${out.editions})`);
  }
  // Made once now, not by the first reader.
  const newest = items.at(-1).key;
  for (const p of ["/kit/noticss", "/kit/noticss/a", `/kit/noticss/editions/${newest}`]) {
    const res = await fetch(`${PORTAL}${p}`).catch(() => null);
    console.log(`warm: ${p} ${res?.status ?? "failed"}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
