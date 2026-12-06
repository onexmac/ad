/**
 * Noticss: the editions on disk (data/noticss/<date>-<slot>.json), the archive
 * in git that scripts/noticss/edition.mjs writes and publish.mjs sends to the store.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DATA = path.join(ROOT, "data/noticss");

export const FILE = /^(\d{4}-\d{2}-\d{2})(?:-(manana|tarde))?\.json$/;
const order = (slot) => (slot === "tarde" ? 2 : slot === "manana" ? 1 : 0);

/** Every edition on disk, oldest first, with the number each one carries or is given. */
export async function onDisk() {
  const files = (await fs.readdir(DATA)).filter((f) => FILE.test(f));
  const list = await Promise.all(
    files.map(async (file) => {
      const [, date, slot] = file.match(FILE);
      const raw = JSON.parse(await fs.readFile(path.join(DATA, file), "utf8"));
      return { file, date, slot: slot ?? null, raw };
    }),
  );
  list.sort((a, b) => a.date.localeCompare(b.date) || order(a.slot) - order(b.slot));
  let n = 0;
  for (const e of list) e.number = n = typeof e.raw.number === "number" ? e.raw.number : n + 1;
  return list;
}
