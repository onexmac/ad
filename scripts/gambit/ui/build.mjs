// Gambit UI options: one core (pieces, rules, bot, view) and four layouts, each built as a single artifact page.
// node scripts/gambit/ui/build.mjs <outDir>  ->  gambit-a.html … gambit-d.html, and gambit.html: all four under one page, picked top right
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || join(here, "out");
mkdirSync(out, { recursive: true });
const read = (f) => readFileSync(join(here, f), "utf8");
const css = read("core.css"), defs = read("defs.svg"), js = read("core.js");
const names = { a: "Table", b: "Duel", c: "Focus", d: "Score" };
const pages = {};

for (const [v, name] of Object.entries(names)) {
  const layout = read(`${v}.html`);
  const i = layout.indexOf("</style>") + "</style>".length;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gambit ${v.toUpperCase()} · ${name}</title>
<style>
${css}</style>
${layout.slice(0, i)}
</head>
<body>
${defs}${layout.slice(i).trim()}
<script>
{
${js}}
</script>
</body>
</html>
`;
  pages[v] = html;
  const file = join(out, `gambit-${v}.html`);
  writeFileSync(file, html);
  console.log(file);
}

// One page, one picker: each layout runs in its own frame (they share element ids), made on first pick and kept, so a game survives a switch.
const keys = Object.keys(names);
const all = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Gambit</title>
<style>
${read("picker.css")}</style>
</head>
<body>
<header class="top">
  <span class="nm" id="nm">${names.a}</span>
  <nav class="pick" id="pick" role="tablist" aria-label="Layout"><i class="thumb" id="thumb"></i>${keys
    .map((v) => `<button type="button" role="tab" data-v="${v}" aria-label="${names[v]}">${v.toUpperCase()}</button>`)
    .join("")}</nav>
</header>
<main class="stage" id="stage"></main>
<script>
{
const PAGES=${JSON.stringify(pages).replace(/<\//g, "<\\/")};
const NAMES=${JSON.stringify(names)};
${read("picker.js")}}
</script>
</body>
</html>
`;
writeFileSync(join(out, "gambit.html"), all);
console.log(join(out, "gambit.html"));
