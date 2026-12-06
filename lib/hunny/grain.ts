// The paper's grain: one small tile of tooth, made here in code and laid under the words of the light pages. It is the
// same tile in three places, so the paper never changes under the reader: the page's background at rest (CSS, as a
// picture of this canvas), the page as the turning sheet carries it (snap.ts paints the tile into the page's picture,
// pixel on pixel), and the back of that sheet (curl.ts repeats it in the shader).
//
// A tile px is a device px, so the grain is as fine as the screen: GRAIN is 128 CSS px on a 3x phone, 192 on a 2x one,
// whole numbers both, which keeps the browser from resampling it. It only ever darkens: flecks of shade in the sheet,
// black let through by its alpha, so one tile serves every paper colour. Nothing in it is larger than a few px, which
// is why the repeat does not show.

export const GRAIN = 384;

/** A small seeded generator: the same paper every time. */
function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Blur a field on itself, wrapping at the edges so the tile still joins. */
function soften(src: Float32Array, n: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) tmp[y * n + x] = (src[y * n + ((x + n - 1) % n)] + 2 * src[y * n + x] + src[y * n + ((x + 1) % n)]) / 4;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) out[y * n + x] = (tmp[((y + n - 1) % n) * n + x] + 2 * tmp[y * n + x] + tmp[((y + 1) % n) * n + x]) / 4;
  return out;
}

/** Bring a field to mean 0 and spread 1. */
function level(f: Float32Array) {
  let m = 0;
  for (let i = 0; i < f.length; i++) m += f[i];
  m /= f.length;
  let v = 0;
  for (let i = 0; i < f.length; i++) v += (f[i] - m) * (f[i] - m);
  const sd = Math.sqrt(v / f.length) || 1;
  for (let i = 0; i < f.length; i++) f[i] = (f[i] - m) / sd;
  return f;
}

/**
 * The tile for a grain of `strength`: the most a fleck darkens the paper, as a share of its light (0.06 is 6%). Most
 * of the sheet is touched far less: the mean is about a quarter of that.
 */
export function grainTile(strength: number): HTMLCanvasElement {
  const n = GRAIN;
  const cv = document.createElement("canvas");
  cv.width = cv.height = n;
  const ctx = cv.getContext("2d");
  if (!ctx) return cv;
  const r = rand(0x68756e79);
  const fine = new Float32Array(n * n);
  const tooth = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    fine[i] = r();
    tooth[i] = r();
  }
  // two sizes of it: the px-fine speckle, and a tooth of two or three px
  level(fine);
  const soft = level(soften(soften(tooth, n), n));
  const img = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = 0.5 + 0.2 * fine[i] + 0.3 * soft[i];
    // only what stands above the sheet's level shades it
    const a = Math.min(1, Math.max(0, (v - 0.36) / 0.64));
    img.data[i * 4 + 3] = Math.round(255 * strength * a);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
