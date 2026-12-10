/*
 * How loud a picture is, for the folio paint's analog print (lib/updatr/lab.ts,
 * PICTURE). Marcos, 10 Dec: "When the photo has too bright colors and deviate
 * too much from earthy tones increase the desaturation, and even colorize it a
 * little bit." A picture is read once, from a small copy of it: each pixel's
 * colour counts by how strong it is, and more the further its hue is round
 * the wheel from the earth's (the reds, ochres and olives, 10°–75°). Loud
 * pictures are printed with less colour and more of the warm cast, so they sit
 * on the page with the others; earthy ones keep the paint's usual print.
 */

/** The earth's hues, in degrees. */
const EARTH: [number, number] = [10, 75];
/** The copy it is read from, a side in pixels. */
const SIDE = 24;
/** Below this mean it is quiet; this much above it, as loud as it gets. */
const QUIET = 0.07;
const SPAN = 0.2;

const read = new Map<string, number>();

const around = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** 0 earthy or quiet, 1 loud; null where the picture can't be read (another origin's, not loaded). */
export function loudness(img: HTMLImageElement): number | null {
  const key = img.currentSrc || img.src;
  const known = read.get(key);
  if (known !== undefined) return known;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = SIDE;
    canvas.height = SIDE;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    if (!g || !img.naturalWidth) return null;
    g.drawImage(img, 0, 0, SIDE, SIDE);
    const d = g.getImageData(0, 0, SIDE, SIDE).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255;
      const gr = d[i + 1] / 255;
      const b = d[i + 2] / 255;
      const max = Math.max(r, gr, b);
      const chroma = max - Math.min(r, gr, b);
      if (chroma < 0.04) continue;
      let h = max === r ? ((gr - b) / chroma) % 6 : max === gr ? (b - r) / chroma + 2 : (r - gr) / chroma + 4;
      h = (h * 60 + 360) % 360;
      const off = h >= EARTH[0] && h <= EARTH[1] ? 0 : Math.min(1, Math.min(around(h, EARTH[0]), around(h, EARTH[1])) / 90);
      sum += chroma * (0.35 + 0.65 * off);
    }
    const loud = Math.max(0, Math.min(1, (sum / (SIDE * SIDE) - QUIET) / SPAN));
    read.set(key, loud);
    return loud;
  } catch {
    return null;
  }
}

/** The analog print for a picture this loud: less colour and more of the warm cast the louder it is (the same filters as PICTURE.lit, so they tween). */
export const printFor = (loud: number) =>
  `saturate(${(0.5 - 0.34 * loud).toFixed(3)}) contrast(${(1.2 - 0.06 * loud).toFixed(3)}) sepia(${(0.08 + 0.34 * loud).toFixed(3)}) brightness(1.02)`;
