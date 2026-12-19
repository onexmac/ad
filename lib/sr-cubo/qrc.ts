// Sr. Cubo's cube code, the QRC (quick response cube; Marcos, 19 Dec): a warehouse of six by six squares in the game's
// six colours that carries a player, as a QR code does. Two phones meet by one reading the other's: from its screen
// with the camera, or from a picture of it brought from the photos (a hold on a code saves it as a picture and opens
// the phone's sharing). There are no links.
//
// The code: the four corners are fixed (pink top left, yellow top right, blue bottom right, green bottom left), so a
// code read turned or upside down reads right; the other 32 squares are base-6 digits, a colour each: the player's
// number (16 digits), the mode (1), a fill drawn from the number so every code looks its own (11), and a check (4).
import { LOOK, SHADES, type Square } from "./skins";
import type { Mode } from "./net";

export const QN = 6;
const COLOURS: Square[] = ["red", "orange", "yellow", "green", "blue", "pink"];
const CORNER = { tl: 5, tr: 2, br: 4, bl: 3 };
const CORNERS = [0, QN - 1, QN * QN - 1, QN * (QN - 1)];
const DATA = Array.from({ length: QN * QN }, (_, i) => i).filter((i) => !CORNERS.includes(i));

function check(d: number[]) {
  let h = 17;
  d.forEach((x, i) => { h = (h * 31 + x * 7 + i) % 1296; });
  return [Math.floor(h / 216), Math.floor(h / 36) % 6, Math.floor(h / 6) % 6, h % 6];
}

/** A player's code: 36 colours, row by row. */
export function encode(player: number, mode: Mode): Square[] {
  const d: number[] = [];
  let n = player;
  for (let i = 0; i < 16; i++) { d.unshift(n % 6); n = Math.floor(n / 6); }
  d.push(mode === "async" ? 1 : 0);
  let s = player % 2147483647 || 1;
  for (let i = 0; i < 11; i++) { s = (s * 48271) % 2147483647; d.push(s % 6); }
  d.push(...check(d));
  const g = Array<number>(QN * QN);
  g[0] = CORNER.tl; g[QN - 1] = CORNER.tr; g[QN * QN - 1] = CORNER.br; g[QN * (QN - 1)] = CORNER.bl;
  DATA.forEach((at, i) => { g[at] = d[i]; });
  return g.map((x) => COLOURS[x]);
}

/** What a grid of 36 colour numbers (row by row, −1 unknown) carries, turned whichever way; null if not a code. */
export function decode(g: number[]): { player: number; mode: Mode } | null {
  let cur = g.slice();
  for (let turn = 0; turn < 4; turn++) {
    if (cur[0] === CORNER.tl && cur[QN - 1] === CORNER.tr && cur[QN * QN - 1] === CORNER.br && cur[QN * (QN - 1)] === CORNER.bl) {
      const d = DATA.map((at) => cur[at]);
      if (d.every((x) => x >= 0) && check(d.slice(0, 28)).every((x, i) => x === d[28 + i])) {
        let player = 0;
        for (let i = 0; i < 16; i++) player = player * 6 + d[i];
        return { player, mode: d[16] === 1 ? "async" : "match" };
      }
    }
    // a quarter turn
    const next = Array<number>(QN * QN);
    for (let r = 0; r < QN; r++) for (let c = 0; c < QN; c++) next[c * QN + (QN - 1 - r)] = cur[r * QN + c];
    cur = next;
  }
  return null;
}

// ---- drawn: the squares on their dark well, as the warehouse draws them
export const QW = QN * 16 + (QN - 1) * 2 + 4, QH = QN * 18 + (QN - 1) * 2 + 4;
export function codeSvg(code: Square[], margin = 0, standalone = false) {
  const W = QW + 2 * margin, H = QH + 2 * margin;
  let body = standalone ? `<rect width="${W}" height="${H}" fill="#000"/>` : "";
  body += `<rect x="${margin}" y="${margin}" width="${QW}" height="${QH}" fill="#15161c"/>`;
  code.forEach((k, i) => {
    const x = margin + 2 + (i % QN) * 18, y = margin + 2 + Math.floor(i / QN) * 20;
    body += LOOK.square(k).replace("<svg ", `<svg x="${x}" y="${y}" width="16" height="18" `);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${body}</svg>`;
}

/** The code as a picture, big and sharp, and the phone's sharing opened with it (or, where there's none, saved). */
export async function shareCode(code: Square[], name = "sr-cubo-code.png") {
  const M = 12, S = 10, svg = codeSvg(code, M, true);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = (QW + 2 * M) * S; cv.height = (QH + 2 * M) * S;
  const cx = cv.getContext("2d")!;
  cx.imageSmoothingEnabled = false;
  cx.drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/png"));
  if (!blob) return "failed";
  const file = new File([blob], name, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try {
    if (nav.share && nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: "Sr. Cubo" }); return "shared"; }
  } catch { /* (cancelled, or not allowed here: saved instead) */ }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "saved";
}

// ---- read: from a picture's pixels (a camera's frame, or a photo)
const hueOf = (hex: string) => hsv(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16))[0];
const HUES = COLOURS.map((k) => hueOf(SHADES[k].M));
function hsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255];
}
const hueDist = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

/** A code found in a picture's pixels, or null. The code should fill most of what's given, square on. */
export function read(img: ImageData): { player: number; mode: Mode } | null {
  const { width: W, height: H, data } = img;
  const on = new Uint8Array(W * H), hue = new Float32Array(W * H);
  const cols = new Float32Array(W), rows = new Float32Array(H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, [h, s, v] = hsv(data[i], data[i + 1], data[i + 2]);
    if (s > 0.38 && v > 0.42) { on[y * W + x] = 1; hue[y * W + x] = h; cols[x]++; rows[y]++; }
  }
  const span = (a: Float32Array) => {
    const mx = Math.max(...a), lim = mx * 0.25;
    let i0 = 0, i1 = a.length - 1;
    while (i0 < a.length && a[i0] < lim) i0++;
    while (i1 > i0 && a[i1] < lim) i1--;
    return [i0, i1 + 1];
  };
  const [x0, x1] = span(cols), [y0, y1] = span(rows);
  const cw = (x1 - x0) / QN, ch = (y1 - y0) / QN;
  if (cw < 3 || ch < 3 || cw / ch > 1.6 || ch / cw > 1.6) return null;
  // each square's colour: the mean hue of its middle's coloured pixels
  const cell: number[] = [];
  for (let r = 0; r < QN; r++) for (let c = 0; c < QN; c++) {
    let sx = 0, sy = 0, n = 0;
    const mx = x0 + (c + 0.5) * cw, my = y0 + (r + 0.5) * ch;
    for (let y = Math.round(my - ch * 0.3); y <= my + ch * 0.3; y++) for (let x = Math.round(mx - cw * 0.3); x <= mx + cw * 0.3; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H || !on[y * W + x]) continue;
      const a = (hue[y * W + x] * Math.PI) / 180;
      sx += Math.cos(a); sy += Math.sin(a); n++;
    }
    cell.push(n > 2 ? ((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360 : -1);
  }
  // a camera shifts every colour a little: each way the code could be turned, its corners say by how much, and the
  // squares are read with that taken off
  const at = (i: number, turn: number) => {
    let r = Math.floor(i / QN), c = i % QN;
    for (let t = 0; t < turn; t++) [r, c] = [QN - 1 - c, r];
    return r * QN + c;
  };
  for (let turn = 0; turn < 4; turn++) {
    let sx = 0, sy = 0;
    const want: [number, number][] = [[0, CORNER.tl], [QN - 1, CORNER.tr], [QN * QN - 1, CORNER.br], [QN * (QN - 1), CORNER.bl]];
    let seen = true;
    for (const [i, k] of want) {
      const h = cell[at(i, turn)];
      if (h < 0) { seen = false; break; }
      const d = (((h - HUES[k]) * Math.PI) / 180);
      sx += Math.cos(d); sy += Math.sin(d);
    }
    if (!seen) continue;
    const shift = (Math.atan2(sy, sx) * 180) / Math.PI;
    if (Math.abs(shift) > 40) continue;
    const g = Array.from({ length: QN * QN }, (_, i) => {
      const h0 = cell[at(i, turn)];
      if (h0 < 0) return -1;
      const h = (h0 - shift + 360) % 360;
      let best = 0;
      for (let k = 1; k < 6; k++) if (hueDist(h, HUES[k]) < hueDist(h, HUES[best])) best = k;
      return hueDist(h, HUES[best]) < 26 ? best : -1;
    });
    const got = decode(g);
    if (got) return got;
  }
  return null;
}

/** Read from an image element or a video frame: the whole of it, then its middle, then its middle square. */
export function readFrom(src: CanvasImageSource, w: number, h: number, crop = false): { player: number; mode: Mode } | null {
  const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true })!;
  const tries: [number, number, number, number][] = crop ? [] : [[0, 0, w, h]];
  const m = Math.min(w, h);
  tries.push([(w - m * 0.8) / 2, (h - m * 0.8) / 2, m * 0.8, m * 0.8], [(w - m * 0.6) / 2, (h - m * 0.6) / 2, m * 0.6, m * 0.6]);
  for (const [sx, sy, sw, sh] of tries) {
    const k = Math.min(1, 260 / Math.max(sw, sh));
    cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
    cx.drawImage(src, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    const got = read(cx.getImageData(0, 0, cv.width, cv.height));
    if (got) return got;
  }
  return null;
}
