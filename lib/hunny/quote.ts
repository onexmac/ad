// A highlighted passage as a picture to share: the page as a rounded panel on black (the portal's vignette), an
// accent opening mark, the words in the reader's own face, sized to fit, and under a hairline where they come from.

export type QuoteTheme = { bg: string; ink: string; mute: string; accent: string };
export type QuoteSpec = {
  text: string;
  book: string; // "The Book of Hunny"
  where: string; // "Chapter Two · In Which we meet the cub"
  author: string;
  face: string; // CSS family of the reader's body face
  display: string; // CSS family of the titles
  ui: string; // CSS family of the labels
  theme: QuoteTheme;
  shape: "wide" | "square";
};

const SIZES = { wide: [1600, 900], square: [1080, 1080] } as const;

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function wrap(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (c.measureText(t).width > width && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderQuote(q: QuoteSpec): Promise<HTMLCanvasElement> {
  const [W, H] = SIZES[q.shape];
  const scale = 1; // the sizes are already print-sharp for a phone
  const cv = document.createElement("canvas");
  cv.width = W * scale;
  cv.height = H * scale;
  const c = cv.getContext("2d")!;
  c.scale(scale, scale);
  try {
    await Promise.all([
      document.fonts.load(`italic 400 48px ${q.face}`, q.text),
      document.fonts.load(`400 48px ${q.face}`, q.text),
      document.fonts.load(`400 200px ${q.display}`, "“"),
      document.fonts.load(`600 22px ${q.ui}`, q.book),
    ]);
  } catch {
    /* draws with what is there */
  }

  // black beyond, the page as a rounded panel on it (24 px gutter, 56 px corners)
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, H);
  const g = q.shape === "wide" ? 28 : 24;
  const R = 64;
  rr(c, g, g, W - 2 * g, H - 2 * g, R);
  c.fillStyle = q.theme.bg;
  c.fill();

  const pad = q.shape === "wide" ? 120 : 96;
  const left = g + pad;
  const width = W - 2 * (g + pad);
  const top = g + pad * 0.9;
  const footH = 120;
  const room = H - top - footH - g - pad * 0.55;

  // the words, the biggest that fit
  // a passage cut mid-sentence ends on an ellipsis, not a stray comma
  const text = q.text.replace(/\s+/g, " ").trim().replace(/[,;:—–-]+$/, "…");
  let size = q.shape === "wide" ? 58 : 60;
  let lines: string[] = [];
  let lh = 0;
  const textTop = top + 120;
  for (; size >= 26; size -= 2) {
    c.font = `400 ${size}px ${q.face}`;
    lh = size * 1.32;
    lines = wrap(c, text, width);
    if (lines.length * lh <= room - 120) break;
  }
  const maxLines = Math.max(1, Math.floor((room - 120) / lh));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (c.measureText(last + "…").width > width && last.includes(" ")) last = last.slice(0, last.lastIndexOf(" "));
    lines[maxLines - 1] = last.replace(/[,;:.\s]+$/, "") + "…";
  }
  // the block of words sits in the middle of the room it has, the opening mark hung above its first line
  const blockH = lines.length * lh;
  const markH = q.shape === "wide" ? 120 : 140;
  const y0 = textTop - 120 + Math.max(markH, (room - blockH + markH) / 2);
  c.fillStyle = q.theme.accent;
  c.font = `400 ${markH * 2.6}px ${q.display}`;
  c.textBaseline = "alphabetic";
  c.fillText("\u201C", left - markH * 0.1, y0 - 18 + markH * 2.6 * 0.45);
  c.fillStyle = q.theme.ink;
  c.font = `400 ${size}px ${q.face}`;
  lines.forEach((l, n) => c.fillText(l, left, y0 + size + n * lh));

  // where it comes from: a hairline, the book in spaced capitals, the chapter in italics
  const fy = H - g - pad * 0.7 - 46;
  c.fillStyle = q.theme.accent;
  c.fillRect(left, fy - 8, 72, 3);
  c.fillStyle = q.theme.ink;
  c.font = `600 22px ${q.ui}`;
  const label = q.book.toUpperCase();
  let x = left + 96;
  for (const ch of label) {
    c.fillText(ch, x, fy);
    x += c.measureText(ch).width + 3.2;
  }
  c.fillStyle = q.theme.mute;
  c.font = `italic 400 28px ${q.face}`;
  const where = q.where + (q.author ? ` · ${q.author}` : "");
  let w = where;
  while (c.measureText(w).width > width && w.length > 8) w = w.slice(0, -2);
  c.fillText(w === where ? w : w + "…", left, fy + 46);
  return cv;
}
