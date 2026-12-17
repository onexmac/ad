import fs from "node:fs";
import path from "node:path";
import { readChangelog } from "@/lib/changelog";

// Red Queen is a plain page, not React: its files live in public/kit/red-queen and this serves its index.html at the
// app's own address, made once when the site is built. Two things go in on the way: a <base> so the page's own paths
// (game.js, the tray's pictures, the models) resolve inside its folder, and the version, read from CHANGELOG.md, on
// <html data-version>, where changes.js finds it for the tag at the end of the puzzle box's label.
export const dynamic = "force-static";

const RQ_DIR = "app/(red-queen)/kit/red-queen";

export function GET() {
  const html = fs.readFileSync(path.join(process.cwd(), "public/kit/red-queen/index.html"), "utf8");
  const { version } = readChangelog(RQ_DIR);
  const out = html
    .replace("<html lang=\"en\">", `<html lang="en" data-version="${version}">`)
    .replace("<head>", "<head><base href=\"/kit/red-queen/\">");
  return new Response(out, { headers: { "content-type": "text/html; charset=utf-8" } });
}
