// Sr. Cubo's pixel pieces: boxes cut in stairs.
export const el = (tag: string, cls = "", text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

// a pixel box: each corner cut in stairs of u (tl, tr, br, bl: how many), as a clip path
export function stairs(k: number | [number, number, number, number], u: number) {
  const [a, b, c, d] = typeof k === "number" ? [k, k, k, k] : k;
  // a corner's steps, from the left edge up to the top edge, in the top-left corner's terms
  const tl = (n: number) => { const p: [number, number][] = [[0, n * u]]; for (let i = 1; i <= n; i++) p.push([i * u, (n - i + 1) * u], [i * u, (n - i) * u]); return p; };
  const px = (v: number) => `${v}px`, fromR = (v: number) => `calc(100% - ${v}px)`;
  const pts = [
    ...tl(a).map(([x, y]) => `${px(x)} ${px(y)}`),
    ...tl(b).map(([x, y]) => `${fromR(y)} ${px(x)}`),
    ...tl(c).map(([x, y]) => `${fromR(x)} ${fromR(y)}`),
    ...tl(d).map(([x, y]) => `${px(y)} ${fromR(x)}`),
  ];
  return `polygon(${pts.join(",")})`;
}

// a line a pixel wide d pixels in from a box's edge, its corners cut in k stairs, as a clip path (the box's outline and
// the line's inside, one polygon, even-odd)
export function ring(k: number, d: number, u: number) {
  const loop = (o: number, n: number) => {
    const tl = (m: number) => { const p: [number, number][] = [[0, m * u]]; for (let i = 1; i <= m; i++) p.push([i * u, (m - i + 1) * u], [i * u, (m - i) * u]); return p; };
    const px = (v: number) => `${v + o}px`, fromR = (v: number) => `calc(100% - ${v + o}px)`;
    const pts = [
      ...tl(n).map(([x, y]) => `${px(x)} ${px(y)}`),
      ...tl(n).map(([x, y]) => `${fromR(y)} ${px(x)}`),
      ...tl(n).map(([x, y]) => `${fromR(x)} ${fromR(y)}`),
      ...tl(n).map(([x, y]) => `${px(y)} ${fromR(x)}`),
    ];
    return [...pts, pts[0]];
  };
  return `polygon(evenodd, ${[...loop(d * u, k), ...loop((d + 1) * u, Math.max(0, k - 1))].join(",")})`;
}

export const RADIUS = 28;

// a box drawn in pixels: an outline a pixel wide in stairs, its fill inside (tower.css: .sc-box, --out, --in; set on a
// wrapper, the box inside it and its shadow both read them)
export const box = (e: HTMLElement, out: [number, number, number, number], u: number) => {
  e.style.setProperty("--out", stairs(out, u));
  e.style.setProperty("--in", stairs(out.map((k) => Math.max(0, k - 1)) as [number, number, number, number], u));
};
