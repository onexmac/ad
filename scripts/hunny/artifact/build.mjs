// Hunny as a Claude artifact, built from the app's own code: the reader bundled with esbuild, its stylesheet, the
// shelf parsed with lib/hunny/book.ts, the drawings as files beside the page.
//
//   node scripts/hunny/artifact/build.mjs <outDir> [hunnyDir]
//
// hunnyDir: a folder with hunny.md and miel.md (The Book of Hunny as it stands in Marcos's private repo, which may
// be ahead of the copy in data/hunny). Without it the artifact carries Winnie-the-Pooh alone.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import { parseBook, withPictures } from "../../../lib/hunny/book.ts";
import { shelfPopular } from "../../../lib/hunny/popular.ts";

const root = process.cwd();
const out = process.argv[2] || "out-hunny";
const hunnyDir = process.argv[3];
const data = path.join(root, "data/hunny");
const pics = JSON.parse(fs.readFileSync(path.join(data, "pictures.json"), "utf8"));
const books = [];
const add = (id, lang, file, meta) => {
  if (!fs.existsSync(file)) return;
  books.push(withPictures(parseBook(id, lang, fs.readFileSync(file, "utf8"), meta), pics));
};
if (hunnyDir) {
  add("hunny", "en", path.join(hunnyDir, "hunny.md"), { subtitle: "with The Lay of Fangorn", author: "M. Navarro", publisher: "Adelante Libros", year: "2026" });
  add("hunny", "es", path.join(hunnyDir, "miel.md"), { subtitle: "con El Cantar de Fangorn", author: "M. Navarro", publisher: "Adelante Libros", year: "2026" });
}
add("pooh", "en", path.join(data, "pooh.en.md"), { subtitle: "Decorations by E. H. Shepard", author: "A. A. Milne", publisher: "Methuen & Co. Ltd.", place: "London", year: "1926" });
add("pooh", "es", path.join(data, "pooh.es.md"), { subtitle: "Dibujos de E. H. Shepard", author: "A. A. Milne", publisher: "Methuen & Co. Ltd.", place: "Londres", year: "1926" });

const bundle = await esbuild.build({
  stdin: {
    contents: `import { mountHunny } from "./lib/hunny/reader.ts";\nmountHunny(document.getElementById("hunny"), window.HUNNY);`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "iife",
  target: "es2020",
  minify: true,
});
const js = bundle.outputFiles[0].text;
const css = fs.readFileSync(path.join(root, "app/(hunny)/kit/hunny/hunny.css"), "utf8");
const layout = fs.readFileSync(path.join(root, "app/(hunny)/kit/hunny/layout.tsx"), "utf8");
const fonts = /const FONTS =\s*"([^"]+)"/.exec(layout)[1];

// only the drawings the shelf uses travel with it
const used = new Set(["illus61", "illus62"]);
for (const b of books) for (const u of b.units) for (const bl of u.blocks) if (bl.k === "img") used.add(bl.src);
used.add("h-cover"); // the cover of The Book of Hunny, which is not a picture in the text
fs.mkdirSync(path.join(out, "img"), { recursive: true });
for (const s of used) fs.copyFileSync(path.join(root, "public/kit/hunny/img", `${s}.webp`), path.join(out, "img", `${s}.webp`));

// the popular quotes, placed in the books as the site places them (lib/hunny/load.ts)
const popFile = path.join(data, "popular.json");
const popular = fs.existsSync(popFile) ? shelfPopular(books, { hunny: JSON.parse(fs.readFileSync(popFile, "utf8")).quotes }) : {};

// the app's changelog rides in the page, so its version opens the same list as on the site
const changelog = fs.readFileSync("app/(hunny)/kit/hunny/CHANGELOG.md", "utf8");
const version = /^## (\d+\.\d+\.\d+) ·/m.exec(changelog)?.[1] ?? "";
// the lab says it is the lab, beside the version, so it is never taken for the site
const payload = JSON.stringify({ books, popular, base: "img/", version: version && `${version} · eva01`, changelog }).replace(/</g, "\\u003c");
const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000"><title>Hunny</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fonts}">
<style>${css}</style></head><body><div id="hunny"></div>
<script>window.HUNNY=${payload};</script>
<script>${js}</script>
</body></html>`;
fs.writeFileSync(path.join(out, "hunny.html"), html);
console.log(path.join(out, "hunny.html"), (html.length / 1024).toFixed(0) + " KB,", used.size, "drawings,", books.map((b) => `${b.id}/${b.lang}`).join(" "));
