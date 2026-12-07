// The spikes the tower wears back in the depth, drawn once as pixel art, one hand per distance, never a shrunk copy.
// The rules come from the Weave sheet Marcos approved (7 Dec): up close the sets are full detail; a step back a
// lance is a 1 px shaft with a pale diamond tip and the chains turn to dotted swags; further, short ticks with a pale
// tip over a ragged edge of teeth; in the haze, only pairs of pale dashes. A sprite is rows of palette steps
// ("0".."c" the ramp, "d".."f" rust, "." empty), pointing right, its wall at column 0, ay the row it hangs from.
//
// Two families:
//   rack  a cluster of lances off one bracket line, with its chains: the sheet's strips, cut into pieces
//   zip   one lance, set at an even rhythm up every wall edge: the Weave tower's columns of pale tips
// Tier 0 is the nearest of the far ones (about 570 to 850 from the camera), tier 3 the haze (past 1500).

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function grid(w, h) {
  const g = Array.from({ length: h }, () => Array(w).fill("."));
  return {
    set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
    get(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? g[y][x] : "."; },
    rows() {
      // trim empty columns on the right and empty rows top and bottom, keep column 0 (the wall)
      let r = g.map((row) => row.join(""));
      let top = 0, bot = r.length - 1;
      while (top < bot && !/[^.]/.test(r[top])) top++;
      while (bot > top && !/[^.]/.test(r[bot])) bot--;
      r = r.slice(top, bot + 1);
      const right = Math.max(...r.map((row) => row.replace(/\.+$/, "").length));
      return { rows: r.map((row) => row.slice(0, right)), top };
    },
  };
}

// one lance pointing right from the wall at row y: bracket, shaft, tip; by tier
function lance(G, y, L, tier, q) {
  if (tier === 0) {
    G.set(0, y, q() < 0.5 ? "e" : "1"); G.set(1, y, "1");              // bracket, sometimes rusted
    for (let x = 2; x < L - 4; x++) G.set(x, y, "2");                   // iron shaft
    if (q() < 0.5) G.set(Math.floor(L * 0.55), y, "d");                // a ring
    G.set(L - 4, y, "9"); G.set(L - 3, y, "b"); G.set(L - 2, y, "c"); G.set(L - 1, y, "a");   // the leaf tip
    G.set(L - 3, y - 1, "9"); G.set(L - 3, y + 1, "7");
  } else if (tier === 1) {
    G.set(0, y, "1");
    for (let x = 1; x < L - 2; x++) G.set(x, y, "2");
    G.set(L - 2, y, "b"); G.set(L - 1, y, "a");
  } else if (tier === 2) {
    for (let x = 0; x < L - 2; x++) G.set(x, y, "3");
    G.set(L - 2, y, "a"); G.set(L - 1, y, "9");
  } else {
    G.set(0, y, "5"); G.set(1, y, "5"); G.set(3, y, "9"); G.set(4, y, "8");   // a dash and a pale dash
  }
}

// a chain, dotted: a swag hanging between two points, or a straight run; dots every other step
function chain(G, x0, y0, x1, y1, droop, c) {
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i += 2) {
    const t = i / n;
    G.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + droop * 4 * t * (1 - t)), c);
  }
}

const RACK = [
  { k: [3, 5], gap: [4, 6], L: [12, 17] },
  { k: [4, 7], gap: [3, 4], L: [7, 10] },
  { k: [5, 8], gap: [3, 3], L: [4, 6] },
  { k: [5, 9], gap: [3, 4], L: [5, 5] },
];

function rack(tier, q) {
  const R = RACK[tier], I = (a, b) => a + Math.floor(q() * (b - a + 1));
  const k = I(...R.k), ys = [];
  let y = 2;
  for (let j = 0; j < k; j++) { ys.push(y); y += I(...R.gap); }
  const Ls = ys.map(() => I(...R.L));
  const G = grid(Math.max(...Ls) + 2, y + 8);
  // the far ones stand over a ragged edge of the wall: teeth between the lances, the sheet's third strip
  if (tier === 2) for (let j = 0; j < k - 1; j++) { const ty = ys[j] + 1, tl = I(1, 3); for (let x = 0; x < tl; x++) G.set(x, ty, "4"); }
  ys.forEach((yy, j) => lance(G, yy, Ls[j], tier, q));
  // chains, many kinds: a swag under the rack, a loop between two lances, a diagonal run back to the wall
  if (tier < 2) {
    const kind = q(), c = tier === 0 ? "4" : "3", reach = Math.floor(Math.min(...Ls) * 0.6);
    if (kind < 0.35) chain(G, 1, ys[k - 1] + 1, reach, ys[k - 1] + 1, tier === 0 ? 3 : 2, c);
    else if (kind < 0.6 && k > 2) { const a = I(0, k - 2); chain(G, reach, ys[a] + 1, reach, ys[a + 1] - 1, 0, c); chain(G, 2, ys[a] + 1, reach - 1, ys[a + 1], 1, c); }
    else if (kind < 0.85) chain(G, 1, ys[k - 1] + 2, reach, ys[0] + 1, 0, c);
    // else: bare
  }
  const { rows, top } = G.rows();
  return { rows, ay: ys[0] - top };
}

function zip(tier, q) {
  const G = grid(16, 5), L = [9, 7, 4, 5][tier] + Math.floor(q() * 2);
  lance(G, 2, L, tier, q);
  const { rows, top } = G.rows();
  return { rows, ay: 2 - top };
}

export const FAR_TIERS = [850, 1150, 1500];   // distance from the camera where each tier hands over to the next
export function farTier(dist) { let t = 0; while (t < FAR_TIERS.length && dist >= FAR_TIERS[t]) t++; return t; }
export const ZIP_STEP = [9, 7, 6, 5];         // the rhythm of a zip column, in screen pixels, per tier

export function makeFarSpikes(seed = 7) {
  const q = rng(seed);
  return {
    rack: [0, 1, 2, 3].map((t) => Array.from({ length: 10 }, () => rack(t, q))),
    zip: [0, 1, 2, 3].map((t) => Array.from({ length: 3 }, () => zip(t, q))),
  };
}
