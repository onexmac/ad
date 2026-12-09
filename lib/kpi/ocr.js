// The serial reader: Tesseract (WebAssembly, in its own worker) on the characters findSeals straightens and
// glyphs() cuts out. The place letter by its shape (or the recogniser, as a pair with the V); the digits as one
// evenly spaced line among the digits only, each symbol kept to the cell it sits in. Cutting the characters ourselves is what makes it
// exact: a recogniser reading the whole line doubles a digit now and then.
//
// createReader(Tesseract, { base }) → { warm(), read(img, seal) }. `base` is where the worker, its cores and the
// English data live (public/ad/kpi/ocr/ on the portal); none, and they come from jsDelivr (the artifact).
import { sampleBand, glyphs, lineOf, parseSerial, topo, letterOf, fixDigit, holesSay } from "./seal.js";

const toCanvas = (im) => {
  const c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  c.getContext("2d").putImageData(new ImageData(im.data, im.width, im.height), 0, 0);
  return c;
};

export function createReader(Tesseract, { base }) {
  let ready = null;
  let mode = "";
  const warm = () =>
    (ready ??= new Promise((resolve, reject) => {
      // No base: Tesseract's own files on jsDelivr, the same versions (the artifact, which can't carry them).
      // A file that can't be fetched fails the load at once, rather than leaving it waiting.
      const abs = base && new URL(base, location.href).href.replace(/\/?$/, "/");
      Tesseract.createWorker("eng", 1, {
        ...(abs ? { workerPath: abs + "worker.min.js", corePath: abs, langPath: abs + "lang" } : {}),
        gzip: true,
        errorHandler: (e) => (console.warn("ocr:", e), reject(e)),
      }).then(resolve, reject);
    }));
  const as = async (worker, next) => {
    if (mode === next) return;
    mode = next;
    await worker.setParameters(
      next === "letter"
        ? { tessedit_pageseg_mode: "7", tessedit_char_whitelist: "VBIC" }
        : next === "digit"
          ? { tessedit_pageseg_mode: "8", tessedit_char_whitelist: "0123456789" }
          : { tessedit_pageseg_mode: "7", tessedit_char_whitelist: "0123456789" },
    );
  };

  /** Reads one seal's serial: { code, order, place, rest } or null when nothing legible is printed there. */
  async function read(img, seal) {
    const worker = await warm();
    let band = sampleBand(img, seal);
    let boxes = band ? glyphs(band) : [];
    const fits = () => boxes.length >= 9 && boxes.length <= 16;
    // The characters don't come apart: a streak may run through them (some prints carry a white line). Again, without it.
    if (!fits()) {
      band = sampleBand(img, seal, 44, { clean: true });
      boxes = band ? glyphs(band) : [];
    }
    if (!band || !fits()) return null;
    // V, the place letter, then the digits. The letter by its shape; the recogniser only when the shape can't say.
    let letter = letterOf(topo(band, boxes[1]));
    if (!letter) {
      await as(worker, "letter");
      // As a pair (V and its letter): alone, one letter is often read as nothing.
      const pair = (await worker.recognize(toCanvas(lineOf(band, boxes.slice(0, 2))))).data.text.replace(/[^VBIC]/g, "");
      letter = pair.length === 2 ? pair[1] : pair.replace(/^V/, "").slice(0, 1);
    }
    const digitsBoxes = boxes.slice(2);
    // The digits as one evenly spaced line; each symbol the recogniser finds goes to the cell it sits in, and a cell
    // keeps its surest one, so a doubled digit can't add a character.
    await as(worker, "line");
    const line = lineOf(band, digitsBoxes);
    const res = await worker.recognize(toCanvas(line), {}, { text: true, blocks: true });
    const best = line.cells.map(() => null);
    for (const b of res.data.blocks ?? [])
      for (const p of b.paragraphs)
        for (const l of p.lines)
          for (const w of l.words)
            for (const sy of w.symbols) {
              if (!/^\d$/.test(sy.text)) continue;
              const cx = (sy.bbox.x0 + sy.bbox.x1) / 2;
              const n = line.cells.findIndex(([a0, a1]) => cx >= a0 && cx < a1);
              if (n >= 0 && (!best[n] || sy.confidence > best[n].confidence)) best[n] = sy;
            }
    let digits = best.map((sy) => sy?.text ?? "?");
    // A cell left empty: its holes, if they say; else the character alone.
    for (let n = 0; n < digits.length; n++) {
      if (digits[n] !== "?") continue;
      const t = holesSay(topo(band, digitsBoxes[n]));
      if (t) {
        digits[n] = t[0];
        continue;
      }
      await as(worker, "digit");
      digits[n] = (await worker.recognize(toCanvas(lineOf(band, [digitsBoxes[n]])))).data.text.replace(/\D/g, "").slice(0, 1) || "?";
    }
    if (digits.includes("?")) return null;
    // 0, 6, 8 and 9 by their holes, where those are clear.
    digits = digits.map((d, n) => fixDigit(d, topo(band, digitsBoxes[n]))).join("");
    return parseSerial(`V${letter}${digits}`);
  }
  return { warm, read };
}
