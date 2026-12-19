// Red Queen as a Claude artifact, from this repo's own files: node scripts/red-queen/artifact/build.mjs <out> [app|eva01|eva02]
// Copies public/kit/red-queen into <out>. The app build carries its version on <html data-version> and the changelog
// in the page (window.RQ_CHANGELOG, escaped to plain ASCII), as /kit/red-queen does through route.ts and its
// changelog page. A lab has no version of its own (docs/changelog.md), but the settings card in the menu is a piece of
// the app, and there the version and the list are the app's (the exception the doc names, as Cube OS's menu): so a lab
// carries them too. A lab may open on the puzzle being tried, its own start, which never leaves it:
// build.mjs <out> eva01 <puzzle number, from 1>.
import fs from "node:fs";
import path from "node:path";

const [out, kind = "app", start] = process.argv.slice(2);
if (!out) throw new Error("usage: build.mjs <out> [app|eva01|eva02]");
const src = "public/kit/red-queen", dir = "app/(red-queen)/kit/red-queen";
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
let html = fs.readFileSync(path.join(src, "index.html"), "utf8");
{
  const log = fs.readFileSync(path.join(dir, "CHANGELOG.md"), "utf8");
  const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(log) || [])[1] || "";
  const ascii = JSON.stringify(log).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")).replace(/<\//g, "<\\/");
  html = html
    .replace('<html lang="en">', `<html lang="en" data-version="${version}">`)
    .replace("<head>", `<head><script>window.RQ_CHANGELOG=${ascii}</script>`);
}
if (kind !== "app") {
  html = html.replace("<title>Red Queen</title>", `<title>Red Queen · ${kind}</title>`);
  html = html.replace('<html lang="en"', '<html lang="en" data-lab');   // Eva's key shows only in a lab (style.css)
  if (start) html = html.replace("<head>", `<head><script>window.RQ_START=${(+start - 1) | 0}</script>`);
}
fs.writeFileSync(path.join(out, "index.html"), html);
// eva02 (19 Dec) is not the game but its puzzle maker on the tall tray: the game's files under it, its own page, script,
// tray and the sprites the game does not have yet over them (scripts/red-queen/eva02; prep.py cuts the renders)
if (kind === "eva02") {
  const lab = "scripts/red-queen/eva02";
  for (const f of fs.readdirSync(lab)) if (!/\.(py|md)$/.test(f)) fs.cpSync(path.join(lab, f), path.join(out, f), { recursive: true });
}
console.log(`${kind} → ${out}`);
