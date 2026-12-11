/**
 * s2's layout: which page each story gets, and the order the pages run in
 * (Marcos, 10 Dec: "Be bold. If we have plenty of variety of layouts. If we
 * treat it as a system, then you can use different ones depending on the
 * stories you are dealt with. Try to make it algorithmic so s2 does the
 * distribution, most deliberate, some random").
 *
 * The issue is dealt as cards, each in a pool (a trailer, a film's trailer, a
 * Short, a story, a magazine's piece, a look, a shoot, the briefs). The
 * planner lays the run a page at a time: every layout that can take what the
 * pools still hold is scored, and the best is laid. The score is mostly
 * deliberate:
 *
 * - the pools take turns in proportion, so no kind runs as a block (Marcos,
 *   10 Dec: "Mix a bit more the topics that way you don't get all the
 *   trailers grouped together"): a pool behind its share of the run is due;
 * - a page never repeats the one before it, and leans away from its weight
 *   (picture, video, type, text, list) and from a layout seen lately;
 * - a layout is laid where its stories fit it (a long piece is told in full,
 *   a story with a name takes the name page, words take the column);
 * - a long read stands a few pages from the last;
 * - and a mirrored layout faces the other way from the page before, else the
 *   way it didn't face last time (Marcos, 10 Dec: "This two pages have the
 *   exact same ui, could we right orient one").
 *
 * Some of it is chance: a small jitter, seeded by the edition, so each issue
 * lays out its own way and the same issue always lays out the same.
 *
 * Shared, plain JS with no Node, as tells.mjs is: s2's copy sits with the
 * engine (scripts/s2engine/mirror.mjs), and the app lays the reader's issue
 * with it (components/updatr/looks/folio.tsx), so the reader's taste, which
 * decides the cards, decides the plan.
 */

/** The knobs: how much each rule weighs. Chance is JITTER, the rest is deliberate. */
export const RULES = {
  /** A pool behind its share of the run, per share behind. */
  due: 6,
  /** The page before had this weight. */
  sameWeight: 1.6,
  /** The page before was of this pool (topics take turns). */
  samePool: 2.2,
  /** Seen this many pages ago (1 is the page before, which is never laid again). */
  recent: [0, 0, 1.4, 0.8, 0.4],
  /** Each time a layout has been laid already. */
  worn: 0.22,
  /** How well the stories fit it (0 to 1). */
  fit: 1.8,
  /** A long read within this many pages of the last one. */
  longGap: 3,
  longNear: 3.2,
  /** The run opens on a video (it warms as the cover comes up). */
  opener: 2.5,
  /** Chance: up to this much, seeded by the edition. */
  jitter: 1.1,
  /** A part (a bead on the circle menu's line) runs at least this many pages and at most that many. */
  part: [5, 8],
};

/**
 * The layouts: which pools each takes, how many cards, its weight, and
 * whether it can face the other way. `fit` scores the cards it would take;
 * `cap`, if any, is the most pages of it an issue has.
 * @typedef {{ id: string, pool: string, words?: number, image?: boolean, video?: boolean, name?: string, long?: boolean, rich?: boolean, group?: string }} Card
 * @typedef {{ pools: string[], n: [number, number], weight: string, mirror?: boolean, side?: "left" | "right", long?: boolean, need?: (c: Card) => boolean, fit?: (cs: Card[]) => number, even?: boolean, cap?: number }} Layout
 * @type {Record<string, Layout>}
 */
export const LAYOUTS = {
  // One video and what it is about.
  reel: {
    pools: ["video", "screen"],
    n: [1, 1],
    weight: "video",
    fit: (cs) => (cs[0].words ? 1 : 0.4),
  },
  // Video previews and nothing else, one with more room; the others give it room (Marcos, 10 Dec: "Some ought to have
  // more room, and smaller ... No text just the video preview").
  mosaic: {
    pools: ["video", "screen"],
    n: [5, 6],
    weight: "video",
    mirror: true,
    side: "left",
    fit: (cs) => cs.length / 6,
  },
  // A playlist as papers, picture left and right in turn.
  papers: {
    pools: ["video", "screen"],
    n: [2, 4],
    weight: "list",
    fit: (cs) => (cs.length >= 3 ? 0.6 : 0.2),
  },
  // Shorts, tall, side by side.
  shorts: {
    pools: ["short"],
    n: [2, 4],
    weight: "video",
    even: true,
    fit: () => 0.8,
  },
  // Looks and shoots, tall, side by side.
  rack: {
    pools: ["look", "shoot"],
    n: [1, 4],
    weight: "picture",
    even: true,
    fit: (cs) => (cs.length > 1 ? 0.8 : 0.4),
  },
  // A sheet of plates around the open one.
  plates: {
    pools: ["story", "mag"],
    n: [3, 4],
    weight: "picture",
    need: (c) => !!c.image,
    fit: (cs) => cs.length / 4,
  },
  // Bands across the page, one over the other, each its own height.
  bands: {
    pools: ["story", "mag"],
    n: [2, 3],
    weight: "picture",
    need: (c) => !!c.image,
    fit: () => 0.7,
  },
  // Two columns, offset, under a big word.
  masonry: {
    pools: ["story", "mag"],
    n: [4, 4],
    weight: "picture",
    mirror: true,
    side: "left",
    need: (c) => !!c.image,
    fit: () => 0.8,
  },
  // One picture off the edge, its place in the run large.
  single: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "picture",
    mirror: true,
    side: "right",
    need: (c) => !!c.image,
    fit: (cs) => (cs[0].rich ? 0.3 : 0.7),
  },
  // A tall picture beside a justified column in capitals.
  caps: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "text",
    mirror: true,
    side: "left",
    need: (c) => !!c.image && (c.words ?? 0) >= 280,
    fit: (cs) => ((cs[0].words ?? 0) >= 500 && !cs[0].long ? 1 : 0.6),
  },
  // A name cut into its syllables, set as large as the page takes, with its picture and its figure.
  split: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "type",
    mirror: true,
    side: "right",
    need: (c) => !!c.image && !!c.name,
    fit: () => 0.8,
  },
  // The compact page: three in a numbered list (two, when two are left).
  list: {
    pools: ["story", "mag"],
    n: [2, 3],
    weight: "list",
    fit: (cs) => (cs.some((c) => c.rich) ? 0.3 : 0.7),
  },
  // A piece in full on a page or two.
  article: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "text",
    long: true,
    need: (c) => !!c.rich && !c.long,
    fit: () => 1,
  },
  // A long piece: a spread, then all of it.
  spread: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "picture",
    long: true,
    need: (c) => !!c.long && !!c.image,
    fit: () => 1,
  },
  // A long piece: a title page, then all of it.
  title: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "type",
    long: true,
    need: (c) => !!c.long,
    fit: () => 1,
  },
  // What has no picture, together.
  briefs: { pools: ["brief"], n: [1, 99], weight: "list", fit: () => 0.5 },
};

/** In the quiet cut, a piece with more to say than this (characters) is laid on two pages (folio.tsx, screensOf). */
export const QUIET_TWO = 900;
/** In the quiet cut, a piece with at least this much to say may have a page of its own. */
const QUIET_ONE = 600;

/**
 * The quiet cut (eva01, begun in eva02; Marcos, 11 Dec: "way more minimal, always
 * contemporary editorial ... no more than 2 posts per page. 3 on rare
 * occasions"): the same planner over fewer, emptier layouts. A page holds one
 * piece or two; three only on a trio, two pages an issue at most.
 * @type {Record<string, Layout>}
 */
export const QUIET_LAYOUTS = {
  reel: LAYOUTS.reel,
  // Two trailers as papers, picture left and right in turn.
  duo: {
    pools: ["video", "screen"],
    n: [2, 2],
    weight: "list",
    fit: () => 0.6,
  },
  // One story, its picture set off-centre on the paper, its words under a hairline.
  plate: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "picture",
    mirror: true,
    side: "left",
    need: (c) => !!c.image,
    fit: (cs) => (cs[0].rich ? 0.5 : 0.8),
  },
  single: LAYOUTS.single,
  // A piece long enough for two pages goes to them, not into a column of capitals.
  caps: { ...LAYOUTS.caps, fit: (cs) => ((cs[0].words ?? 0) > QUIET_TWO ? 0.3 : (cs[0].words ?? 0) >= 500 ? 1 : 0.6) },
  split: LAYOUTS.split,
  // Two stories, one picture left and one right (an editor's picks).
  pair: {
    pools: ["story", "mag"],
    n: [2, 2],
    weight: "list",
    mirror: true,
    side: "left",
    need: (c) => !!c.image,
    fit: () => 0.75,
  },
  // Shorts, looks and shoots: one tall, or two side by side.
  shorts: { ...LAYOUTS.shorts, n: [1, 2] },
  rack: {
    ...LAYOUTS.rack,
    n: [1, 2],
    fit: (cs) => (cs.length > 1 ? 0.8 : 0.5),
  },
  // Three, rarely: two pages an issue at most.
  trio: {
    pools: ["look", "shoot", "short"],
    n: [3, 3],
    weight: "picture",
    cap: 2,
    fit: () => 0.5,
  },
  // What has no picture, two to a page.
  notes: {
    pools: ["brief"],
    n: [1, 2],
    weight: "list",
    even: true,
    fit: () => 0.5,
  },
  // A piece in full on two pages (Marcos, 11 Dec: "Where are the two page
  // articles? It makes even more sense in this type of approach ... More
  // breathing room tho"): one with more to say than its summary holds, its
  // small picture above the text.
  article: { ...LAYOUTS.article, need: (c) => !!c.rich && !c.long && (c.words ?? 0) > QUIET_TWO },
  // A piece a little shorter on a page of its own, sometimes, its picture
  // beside the text (Marcos, 11 Dec: "the side image approach, that one keep
  // it for single page sometimes"); most go to the pages that show a summary.
  aside: {
    pools: ["story", "mag"],
    n: [1, 1],
    weight: "text",
    cap: 3,
    need: (c) => !!c.rich && !c.long && (c.words ?? 0) >= QUIET_ONE && (c.words ?? 0) <= QUIET_TWO,
    fit: () => 0.9,
  },
  spread: LAYOUTS.spread,
  title: LAYOUTS.title,
};

/** A number from a string: FNV-1a. */
function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A seeded run of numbers in [0, 1): mulberry32. */
export function chance(seed) {
  let a = hash(String(seed));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How many a page of an even layout takes: the pool shared evenly into pages
 * of at most `max`, so the last page is never one alone.
 */
const evenly = (left, max) => Math.ceil(left / Math.ceil(left / max));

/**
 * What a layout would take from its pool now: up to its most, the cards it
 * can take, in the pool's order (the reader's), skipping what it can't; a
 * one-card layout takes the card it fits best among the next few. Two cards
 * of one group (one game, one magazine) share a page only when nothing else
 * is near. A long piece is kept for a layout that tells it in full: another
 * takes it only when nothing else is left.
 */
function takeFor(layout, queue) {
  const [min, max] = layout.n;
  const fits = queue.filter((c) => !layout.need || layout.need(c));
  const can = layout.long
    ? fits
    : [...fits.filter((c) => !c.long), ...fits.filter((c) => c.long)];
  if (can.length < min) return null;
  if (max === 1) {
    const near = can.slice(0, 4);
    const fitOf = (c) =>
      (layout.fit ? layout.fit([c]) : 0.5) - near.indexOf(c) * 0.08;
    return [near.reduce((a, b) => (fitOf(b) > fitOf(a) ? b : a))];
  }
  const want = layout.even
    ? evenly(can.length, max)
    : Math.min(max, can.length);
  // Never leave fewer than its least behind for a page of its own kind.
  const n =
    can.length - want > 0 && can.length - want < min && can.length <= max
      ? can.length
      : want;
  const out = [];
  const groups = new Set();
  for (const c of can.slice(0, n * 2)) {
    if (out.length >= n) break;
    if (c.group && groups.has(c.group)) continue;
    out.push(c);
    if (c.group) groups.add(c.group);
  }
  for (const c of can) {
    if (out.length >= n) break;
    if (!out.includes(c)) out.push(c);
  }
  return out.length >= min ? out : null;
}

/**
 * The plan: the pages in order, each a layout and the ids it lays, whether it
 * faces the other way, the part it is in and whether it opens it.
 * @param {Record<string, Card[]>} pools the cards, each pool in the reader's order
 * `layouts` is the set it deals from (LAYOUTS, or QUIET_LAYOUTS), `most` the
 * most a page takes when nothing else will.
 * @param {{ seed: string | number, rules?: Partial<typeof RULES>, layouts?: Record<string, Layout>, most?: number }} opts
 * @returns {{ layout: string, pool: string, ids: string[], mirror: boolean, part: number, opens: boolean }[]}
 */
export function plan(
  pools,
  { seed, rules = {}, layouts = LAYOUTS, most = 3 } = {},
) {
  const R = { ...RULES, ...rules };
  const rand = chance(seed);
  const queues = Object.fromEntries(
    Object.entries(pools).map(([k, v]) => [k, [...v]]),
  );
  const total = Object.fromEntries(
    Object.entries(queues).map(([k, v]) => [k, v.length]),
  );
  const all = Object.values(total).reduce((a, b) => a + b, 0);
  const used = {};
  const pages = [];
  let laid = 0;
  let lastLong = -99;
  let part = 0;
  let partStart = 0;
  let lastSide = null;
  // Each mirrored layout's first face: chance, once per issue.
  const flip = Object.fromEntries(
    Object.keys(layouts).map((k) => [k, rand() < 0.5]),
  );
  for (let guard = 0; guard < 400; guard++) {
    const left = Object.values(queues).reduce((a, q) => a + q.length, 0);
    if (!left) break;
    const progress = laid / Math.max(1, all);
    const before = pages[pages.length - 1];
    let best = null;
    // Twice at most: the second time a layout may follow itself, when what is left fits nothing else.
    for (let pass = 0; pass < 2 && !best; pass++)
      for (const [name, layout] of Object.entries(layouts)) {
        if (layout.cap !== undefined && (used[name] ?? 0) >= layout.cap)
          continue;
        for (const pool of layout.pools) {
          const queue = queues[pool];
          if (!queue?.length) continue;
          const cards = takeFor(layout, queue);
          if (!cards) continue;
          if (!pass && before && before.layout === name) continue;
          const share = (total[pool] - queue.length) / total[pool];
          let score = R.due * (progress - share);
          if (before) {
            if (layouts[before.layout].weight === layout.weight)
              score -= R.sameWeight;
            if (before.pool === pool) score -= R.samePool;
          }
          for (let back = 2; back < R.recent.length; back++)
            if (pages[pages.length - back]?.layout === name)
              score -= R.recent[back];
          score -= R.worn * (used[name] ?? 0);
          score += R.fit * (layout.fit ? layout.fit(cards) : 0.5);
          if (layout.long && pages.length - lastLong <= R.longGap)
            score -= R.longNear;
          if (!pages.length && layout.weight === "video" && pool !== "short")
            score += R.opener;
          score += rand() * R.jitter;
          if (!best || score > best.score) best = { score, name, pool, cards };
        }
      }
    // Nothing takes what is left (too few of a kind for any layout): a list takes it, or what of the set can.
    if (!best) {
      const pool = Object.keys(queues).find((k) => queues[k].length);
      const own = pool === "brief" ? "briefs" : "list";
      const name = layouts[own]
        ? own
        : (Object.keys(layouts).find(
            (k) => layouts[k].pools.includes(pool) && !layouts[k].long,
          ) ?? Object.keys(layouts)[0]);
      best = { name, pool, cards: queues[pool].slice(0, most) };
    }
    const layout = layouts[best.name];
    for (const c of best.cards)
      queues[best.pool].splice(queues[best.pool].indexOf(c), 1);
    laid += best.cards.length;
    used[best.name] = (used[best.name] ?? 0) + 1;
    if (layout.long) lastLong = pages.length;
    // Facing: away from the page before when it faced the same way, else the other way from last time.
    let mirror = false;
    if (layout.mirror) {
      mirror =
        (flip[best.name] ? 1 : 0) ^ ((used[best.name] - 1) % 2) ? true : false;
      const side = mirror
        ? layout.side === "left"
          ? "right"
          : "left"
        : layout.side;
      if (side === lastSide) mirror = !mirror;
    }
    lastSide = layout.mirror
      ? mirror
        ? layout.side === "left"
          ? "right"
          : "left"
        : layout.side
      : null;
    // A new part: on a page that opens well, once the part has run its least; always at its most.
    const run = pages.length - partStart;
    const strong =
      layout.weight === "video" || layout.weight === "type" || layout.long;
    const opens =
      !pages.length || (run >= R.part[0] && strong) || run >= R.part[1];
    if (opens && pages.length) {
      part++;
      partStart = pages.length;
    }
    pages.push({
      layout: best.name,
      pool: best.pool,
      ids: best.cards.map((c) => c.id),
      mirror,
      part,
      opens,
    });
  }
  return pages;
}

/** Roman numerals, for the parts. */
export function roman(n) {
  const table = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let out = "";
  for (const [v, s] of table)
    while (n >= v) {
      out += s;
      n -= v;
    }
  return out;
}
