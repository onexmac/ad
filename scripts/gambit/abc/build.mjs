// Gambit abc: three looks for the chess app, built as artifacts from one page.
// node scripts/gambit/abc/build.mjs <outDir>  ->  gambit-a.html, gambit-b.html, gambit-c.html
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || join(here, "out");
mkdirSync(out, { recursive: true });
const src = readFileSync(join(here, "gambit.html"), "utf8");
const looks = { a: "Frost", b: "Facet", c: "Poster" };

for (const [v, name] of Object.entries(looks)) {
  const html = src.replace(
    "<title>Gambit</title>",
    `<title>Gambit ${v.toUpperCase()} · ${name}</title><script>window.GAMBIT_V="${v}"</script>`,
  );
  const file = join(out, `gambit-${v}.html`);
  writeFileSync(file, html);
  console.log(file);
}
