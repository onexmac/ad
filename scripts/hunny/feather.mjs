// A tonal plate (a halftone or a painting, not a line drawing) made to fade into the page instead of standing on it
// as a hard-edged block: its ink thins to nothing towards each edge, so whatever colour the page is (Paper, Night),
// the plate's own paper never shows as a rectangle. Line drawings don't need it: their paper is already gone.
//
//   node scripts/hunny/feather.mjs <in.webp> [out.webp] [--edge 0.1] [--quality 80]
//
// Run it on what ink.mjs made. --edge: the fade's width, as a share of the plate's shorter side. The fade is a
// smoothstep from each edge, and the corners take the product of the two sides, so they round off softly.
import fs from "node:fs";
import sharp from "sharp";

const [, , src, maybeOut, ...rest] = process.argv;
if (!src) {
  console.error("node scripts/hunny/feather.mjs <in.webp> [out.webp] [--edge 0.1] [--quality 80]");
  process.exit(1);
}
const args = maybeOut?.startsWith("--") ? [maybeOut, ...rest] : rest;
const out = maybeOut && !maybeOut.startsWith("--") ? maybeOut : src;
const opt = (name, d) => {
  const k = args.indexOf(`--${name}`);
  return k >= 0 ? +args[k + 1] : d;
};
const edge = opt("edge", 0.1);
const quality = opt("quality", 80);

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H, channels: C } = info;
const band = Math.max(1, Math.round(Math.min(W, H) * edge));
const ramp = (d) => {
  if (d >= band) return 1;
  const t = d / band;
  return t * t * (3 - 2 * t);
};
const rows = Float32Array.from({ length: H }, (_, y) => ramp(Math.min(y, H - 1 - y)));
const cols = Float32Array.from({ length: W }, (_, x) => ramp(Math.min(x, W - 1 - x)));
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * C + (C - 1);
    data[i] = Math.round(data[i] * rows[y] * cols[x]);
  }
}
const buf = await sharp(data, { raw: { width: W, height: H, channels: C } }).webp({ quality, alphaQuality: quality }).toBuffer();
fs.writeFileSync(out, buf);
console.log(`${out}: ${W}×${H}, faded over ${band} px, ${Math.round(buf.length / 1024)} KB`);
