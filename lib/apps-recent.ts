import fs from "node:fs";
import path from "node:path";
import type { PortalApp } from "./apps";

/**
 * When an app last changed: the date of the newest dated entry in its CHANGELOG.md (every push that changes an app
 * adds one; docs/changelog.md), read when the site is built. A folder counts as its newest app. "" when it has none.
 * Server only: it reads the files.
 */
export function updatedAt(app: PortalApp): string {
  if (app.apps) return app.apps.map(updatedAt).sort().at(-1) ?? "";
  if (!app.code || /^https?:/.test(app.code)) return "";
  try {
    const text = fs.readFileSync(path.join(process.cwd(), app.code, "CHANGELOG.md"), "utf8");
    const dates = [...text.matchAll(/^## \d+\.\d+\.\d+ · (\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?)/gm)].map((m) => m[1]);
    return dates.sort().at(-1) ?? "";
  } catch {
    return "";
  }
}

/** The apps with the most recently updated first; ties, and apps with no changelog yet, keep the registry's order. */
export function byRecent(apps: PortalApp[]): PortalApp[] {
  return apps
    .map((app, i) => ({ app, i, t: updatedAt(app) }))
    .sort((a, b) => (a.t === b.t ? a.i - b.i : a.t < b.t ? 1 : -1))
    .map((x) => x.app);
}
