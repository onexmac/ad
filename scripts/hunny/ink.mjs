// A scanned drawing (dark ink on paper) made into what the reader draws with: a webp whose alpha is the ink.
// The reader paints the ink in whatever colour the page's ink is (sepia, night), and in foil on a cover, so a
// drawing carries no colour and no paper of its own.
//
//   node scripts/hunny/ink.mjs <scan> <out.webp> [--white 235] [--black 45] [--max 2000] [--pad 12]
//
// --white: the grey at and above which it is paper (alpha 0). --black: at and below which it is full ink.
// A foxed or grey scan wants a lower --white; a faint one a higher --black. The picture is cut to its ink plus
// --pad px and its long side brought down to --max. It prints the line for the book's pictures.json.
import path from "node:path";
import sharp from "sharp";

const [, , src, out, ...rest] = process.argv;
if (!src || !out) {
  console.error("node scripts/hunny/ink.mjs <scan> <out.webp> [--white 235] [--black 45] [--max 2000] [--pad 12]");
  process.exit(1);
}
const opt = (name, d) => {
  const k = rest.indexOf(`--${name}`);
  return k >= 0 ? +rest[k + 1] : d;
};
const white = opt("white", 235);
const black = opt("black", 45);
const max = opt("max", 2000);
const pad = opt("pad", 12);

const { data, info } = await sharp(src).flatten({ background: "#ffffff" }).greyscale().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const rgba = Buffer.alloc(W * H * 4);
let x0 = W;
let y0 = H;
let x1 = -1;
let y1 = -1;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const a = Math.round(Math.min(1, Math.max(0, (white - data[y * W + x]) / (white - black))) * 255);
    rgba[(y * W + x) * 4 + 3] = a;
    if (a > 24) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
}
if (x1 < 0) {
  console.error("no ink found: is --white too low for this scan?");
  process.exit(1);
}
const left = Math.max(0, x0 - pad);
const top = Math.max(0, y0 - pad);
const width = Math.min(W, x1 + pad + 1) - left;
const height = Math.min(H, y1 + pad + 1) - top;
const made = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
  .extract({ left, top, width, height })
  .resize({ width: max, height: max, fit: "inside", withoutEnlargement: true })
  .webp({ quality: 84, alphaQuality: 90, effort: 6 })
  .toFile(out);
console.log(`${out}: ${made.width}×${made.height}, ${(made.size / 1024).toFixed(0)} KB`);
console.log(`{"unit":"?","at":0,"src":"${path.basename(out, ".webp")}","w":${made.width},"h":${made.height}}`);
