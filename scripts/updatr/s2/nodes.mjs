/**
 * s2 engine: the nodes (Marcos, 9 Dec: "Each article create 20 topic tags,
 * and let's create a node system to start to trickledown what tags a user
 * favors. The tags are not shown to the user."; then: "We need 20 tags per
 * game, not all free. You'll see some recurring matches. But if this is the
 * first time an article of Sydney Sweeney pops and the phrase feels like a
 * strong signal then we create a new node (metadata will help you out as back
 * bone, but we need to grow from there. A game may not bring the tag zombie,
 * or gore, but you can infer it when you are synthesizing the article, and you
 * may note that I don't favor too much gore into the games. Movies are another
 * beasts, so is each subject. But you may see some trends and links.").
 *
 * The graph (data/updatr/nodes.json) is a vocabulary, never a taste: a node
 * is a name, its kind, the subjects it lives in, its parents and the phrases
 * that find it. What the reader favors is worked out at each run from what
 * they did (reader.mjs, `ids`) and never written down.
 *
 *   backbone   the metadata every entry already has: its game, the game's
 *              genre, its kind, its magazine's beat, its lane
 *   matches    known nodes whose phrases its words carry: free, and the way
 *              a node found once is found again in every story after
 *   inferred   the tagger's (tag.mjs): what the article is about, said or
 *              not (zombie, gore), from the graph's names where one fits, a
 *              new node where it doesn't
 *
 * Up to 20 a story (`nodes`, ids, the most telling first). A new node is
 * born at once when the tagger marks it a strong signal (an article centred
 * on someone the graph has never met), else on its second sighting; until
 * then it waits in `pending`, and a month unseen lets it go.
 *
 * The trickle: a story the reader opened, liked or turned down counts for
 * each of its nodes, the first ones more, and half as much again for each
 * node's parents, so "roguelike deckbuilder" teaches "roguelike". Each node's
 * score is a rate, what the reader did with the stories it was on over how
 * many were in front of them, pulled toward its parent's rate while its own
 * evidence is thin; its lift is how far that rate sits above or below the
 * reader's usual. Older stories count less (half each three weeks). A
 * story's lift is its best nodes' and, against it, its worst one: a game with
 * gore in it loses what gore has lost.
 */
import fs from "node:fs";

const FILE = new URL("../../../data/updatr/nodes.json", import.meta.url);
/** A story carries at most this many. */
export const MAX = 20;
/** Days a pending node waits for its second sighting. */
const PENDING_DAYS = 30;
const DAY = 86400000;

/** The kinds a node can be. */
export const KINDS = ["subject", "game", "genre", "theme", "person", "group", "work", "format", "tone", "scene", "place", "brand", "beat"];

export const idOf = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");

const lower = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");

/* ---------- the graph ---------- */

export function loadNodes(file = FILE) {
  try {
    const g = JSON.parse(fs.readFileSync(file, "utf8"));
    g.nodes ??= {};
    g.pending ??= {};
    g.merged ??= {};
    return g;
  } catch {
    return { nodes: {}, pending: {}, merged: {} };
  }
}

/**
 * Where an id lives now: the node the audit merged it into, or null when the
 * audit let it go (`merged`, id → id or null). A story tagged before keeps
 * its ids and they are read through this.
 */
export function resolve(graph, id) {
  let x = id;
  for (let i = 0; i < 6 && x && Object.hasOwn(graph.merged ?? {}, x); i++) x = graph.merged[x];
  return x || null;
}

export function saveNodes(graph, file = FILE) {
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  const out = {
    about:
      "s2's nodes (scripts/updatr/s2/nodes.mjs): the topics its stories are tagged with, hidden from the reader. A vocabulary, never a taste: name, kind, the subjects it lives in, its parents, the nodes it runs with (related), the phrases that find it, when it was born and from what, and how many stories carried it. Grown by the runs (a strong first sighting, or a second one); tidied by the monthly audit (nodeaudit.mjs), whose merges and drops stay in `merged` (id → the node it went into, or null) so a story tagged before still reads.",
    nodes: sorted(graph.nodes),
    pending: sorted(graph.pending),
    ...(Object.keys(graph.merged ?? {}).length ? { merged: sorted(graph.merged) } : {}),
    ...(graph.audited ? { audited: graph.audited } : {}),
  };
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
}

/** Adds a node unless it is there; returns its id. */
export function ensure(graph, { name, kind = "theme", subject = null, parent = null, match = [], bare = true, date = null, by = "seed", from = null }) {
  const id = idOf(name);
  if (!id) return null;
  const n = graph.nodes[id];
  if (n) {
    if (subject && !n.subjects.includes(subject)) n.subjects.push(subject);
    const p = parent ? resolve(graph, idOf(parent)) : null;
    if (p && p !== id && !n.parents.includes(p) && n.parents.length < 3 && graph.nodes[p]) n.parents.push(p);
    return id;
  }
  const p = parent ? resolve(graph, idOf(parent)) : null;
  graph.nodes[id] = {
    name: String(name).trim().slice(0, 60),
    kind: KINDS.includes(kind) ? kind : "theme",
    subjects: subject ? [subject] : [],
    parents: p && p !== id && graph.nodes[p] ? [p] : [],
    // A name that is also a common word ("Action") is found by its phrases only.
    match: [...new Set([...(bare ? [lower(name).trim()] : []), ...match.map(lower)].filter((m) => m.length >= 3))],
    born: date,
    by,
    ...(from ? { from } : {}),
    n: 0,
  };
  return id;
}

/**
 * The backbone: what s2 already knows, as nodes. The subjects, the followed
 * games and their genres, the kinds of entry, the magazines' beats.
 */
export function seed(graph, { franchises = [], rules = {}, date = null } = {}) {
  for (const s of ["games", "film", "tv", "people", "style", "business", "culture", "design", "ideas", "art", "mind", "sport", "tech", "music"])
    ensure(graph, { name: s, kind: "subject", subject: s, date });
  ensure(graph, { name: "books", kind: "subject", subject: "books", date });
  // The followed games (the franchises with a genre: the others are lanes), each under its genre and its studio.
  for (const f of franchises) {
    if (!f.genre) continue;
    const word = !/\s/.test(f.genre) && f.genre.length > 3 && !/^[A-Z0-9]+$/.test(f.genre);
    ensure(graph, { name: f.genre, kind: "genre", subject: "games", parent: "games", date, bare: !word, match: word ? [`${f.genre} game`, `${f.genre} games`] : [] });
    if (f.studio && f.studio !== "—") ensure(graph, { name: f.studio, kind: "group", subject: "games", parent: "games", date });
    ensure(graph, { name: f.name, kind: "game", subject: "games", parent: f.genre, date });
    if (f.studio && f.studio !== "—") ensure(graph, { name: f.name, parent: f.studio });
  }
  for (const [name, parent] of [
    ["patch notes", "games"],
    ["season", "games"],
    ["trailer", null],
    ["collab", null],
    ["skins", "games"],
    ["new character", "games"],
    ["release date", null],
    ["photoshoot", "people"],
    ["interview", null],
    ["review", null],
  ])
    ensure(graph, { name, kind: "format", parent, date });
  for (const t of [...(rules.magz?.titles ?? []), ...(rules.magz?.channels ?? []).filter((c) => !c.off), ...(rules.shoots?.titles ?? [])]) if (t.beat) ensure(graph, { name: t.beat, kind: "beat", subject: lower(t.beat), date });
  return graph;
}

/**
 * The subject of an entry: its lane. A magazine piece that is mostly a set of
 * photos (six or more) is people's, as a shoot is; since every story keeps
 * its page's photos (s2/magz.mjs, withPagePhotos), a news story's are not.
 */
export function subjectOf(e) {
  if (e.kind === "shoot" || e.franchise === "shoots" || (e.franchise === "magz" && (e.photos?.length ?? 0) >= 6)) return "people";
  if (e.kind === "movie" || e.franchise === "film") return "film";
  if (e.kind === "tv" || e.franchise === "tv") return "tv";
  if (e.kind === "book" || e.franchise === "books") return "books";
  if (e.franchise === "magz") return lower(e.tags?.[0] ?? "culture");
  return "games";
}

const KIND_NODE = { collab: "collab", skin: "skins", character: "new-character", shoot: "photoshoot", movie: "film", tv: "tv" };

/** The backbone of an entry (or a candidate with its rules' reading `v`): ids. */
export function backboneOf(e, graph, { franchises = [], v = null } = {}) {
  const out = [];
  const add = (id) => id && graph.nodes[id] && !out.includes(id) && out.push(id);
  const game = v?.game ?? e.franchise;
  const f = franchises.find((x) => x.id === game);
  if (f) {
    add(idOf(f.name));
    add(idOf(f.genre));
  }
  add(KIND_NODE[v?.kind ?? e.kind]);
  if (e.franchise === "magz") add(idOf(e.tags?.[0]));
  add(subjectOf(e));
  return out;
}

/* ---------- matching ---------- */

const matchers = new WeakMap();
function matcherOf(graph) {
  let m = matchers.get(graph);
  if (m && m.size === Object.keys(graph.nodes).length) return m.fn;
  const phrases = [];
  for (const [id, n] of Object.entries(graph.nodes)) {
    // Subjects and beats are the lane's, never read from words ("art", "games").
    if (n.kind === "subject" || n.kind === "beat") continue;
    for (const p of n.match ?? []) if (p.length >= 4 || /\s/.test(p)) phrases.push([p, id]);
  }
  // The longest phrase first, so "sydney sweeney" is found before "sweeney".
  phrases.sort((a, b) => b[0].length - a[0].length);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const res = phrases.map(([p, id]) => [new RegExp(`(^|[^a-z0-9])${esc(p)}(s|es)?(?=$|[^a-z0-9])`), id]);
  const fn = (text) => {
    const hay = lower(text);
    const out = [];
    for (const [re, id] of res) if (!out.includes(id) && re.test(hay)) out.push(id);
    return out;
  };
  matchers.set(graph, { size: Object.keys(graph.nodes).length, fn });
  return fn;
}

/** Known nodes an entry's words name: its title first, then its first lines. */
export function matchIn(graph, title, text = "") {
  const m = matcherOf(graph);
  const a = m(title ?? "");
  return [...a, ...m(String(text ?? "").slice(0, 800)).filter((id) => !a.includes(id))];
}

/* ---------- growth ---------- */

/**
 * The tagger's tags for one entry, made ids: a known name is its node; a new
 * one is born when strong (`!`), or on its second sighting, else it waits.
 * Its id goes on the entry either way, so a node born later counts the
 * stories that waited for it.
 */
export function grow(graph, tags, { date, from, subject }) {
  const ids = [];
  for (const t of tags) {
    const raw = idOf(t.name);
    // A name the audit merged is its node's; one it let go is not taken again.
    if (!raw || (Object.hasOwn(graph.merged ?? {}, raw) && !resolve(graph, raw))) continue;
    const id = resolve(graph, raw);
    if (ids.includes(id)) continue;
    if (graph.nodes[id]) {
      ensure(graph, { name: graph.nodes[id].name, parent: t.parent, subject });
      ids.push(id);
      continue;
    }
    const p = graph.pending[id];
    if (t.strong || p) {
      const pid = t.parent ? resolve(graph, idOf(t.parent)) : null;
      if (pid && pid === idOf(t.parent) && !graph.nodes[pid]) ensure(graph, { name: t.parent, kind: "theme", subject, date, by: "model", from });
      ensure(graph, { name: t.name, kind: t.kind ?? p?.kind, subject, parent: t.parent ?? p?.parent, date, by: "model", from: p?.from ?? from });
      delete graph.pending[id];
    } else {
      graph.pending[id] = { name: String(t.name).trim().slice(0, 60), kind: t.kind ?? "theme", parent: t.parent ?? null, subject, first: date, from };
    }
    ids.push(id);
  }
  return ids;
}

/** Pending nodes a month unseen go. */
export function prune(graph, date) {
  const now = Date.parse(`${date}T12:00:00Z`);
  for (const [id, p] of Object.entries(graph.pending)) if (now - Date.parse(`${p.first}T12:00:00Z`) > PENDING_DAYS * DAY) delete graph.pending[id];
}

/**
 * An entry's nodes: the backbone, then the tagger's in its order, then what
 * its words name, up to MAX. Counts each node once for the entry.
 */
export function nodesFor(e, graph, { franchises = [], inferred = [] } = {}) {
  const out = [];
  for (const id of [...backboneOf(e, graph, { franchises }), ...inferred, ...matchIn(graph, e.title, [e.dek, ...(e.body ?? [])].join("\n"))]) {
    if (out.length >= MAX) break;
    if (id && !out.includes(id)) out.push(id);
  }
  for (const id of out) if (graph.nodes[id]) graph.nodes[id].n = (graph.nodes[id].n ?? 0) + 1;
  return out;
}

/** An older entry's nodes, without counting it: its own, or worked out again from its words. */
export function nodesOf(e, graph, franchises) {
  if (e.nodes?.length) return [...new Set(e.nodes.map((id) => resolve(graph, id)).filter((id) => id && (graph.nodes[id] || graph.pending[id])))];
  const out = [];
  for (const id of [...backboneOf(e, graph, { franchises }), ...matchIn(graph, e.title, [e.dek, ...(e.body ?? [])].join("\n"))]) if (!out.includes(id) && out.length < MAX) out.push(id);
  return out;
}

/* ---------- the trickle ---------- */

/** How much a story's n-th node counts: the first ones are what it is about. */
const salience = (i) => (i < 5 ? 1 : i < 10 ? 0.7 : 0.45);
/** What the reader's acts are worth (reader.mjs, `ids`): an opening by how much of it was taken in. */
const WORTH = { like: 1, follow: 0.6, seen: 0.25, dislike: -1.2 };
const openWorth = (share) => (2 / 3) * (1 + Math.min(1, Math.max(0, share || 0)));
/** Days for a story's weight to halve, and the window of stories counted. */
const HALF = 21;
const WINDOW = 42;
/** How many stories' worth of the parent's rate a node starts from. */
const PRIOR = 3;
/** A comment's full lean on a node, in stories' worth of acts on that node alone: said outright, it outweighs a like spread over a story's nodes. */
export const SAID = 3;

/**
 * What the reader favors, node by node, from what they did: `ids` (reader.mjs)
 * and the editions the run has (newest first), and from what they said:
 * `said`, their comments read as leans on nodes (comments.mjs). Never
 * written down.
 */
export function affinity({ graph, editions, ids, date, franchises = [], said = [] }) {
  const today = Date.parse(`${date}T12:00:00-06:00`);
  const byId = new Map();
  for (const ed of editions) for (const e of [...(ed.items ?? []), ...(ed.suggestions ?? [])]) if (!byId.has(e.id) && !e.mock) byId.set(e.id, { e, day: e.added ?? e.date ?? ed.date });
  const age = (d) => Math.max(0, (today - Date.parse(`${d ?? date}T12:00:00-06:00`)) / DAY);
  const decay = (d) => 0.5 ** (age(d) / HALF);

  // Each story's worth to the reader: its strongest act (a like and an opening do not add up twice).
  const worth = new Map();
  const put = (id, w) => {
    if (!byId.has(id)) return;
    const was = worth.get(id);
    worth.set(id, was === undefined ? w : w < 0 || was < 0 ? Math.min(was, w) : Math.max(was, w));
  };
  for (const id of ids?.seen ?? []) put(id, WORTH.seen);
  for (const o of ids?.opened ?? []) put(o.id, openWorth(o.share));
  for (const id of ids?.follows ?? []) put(id, WORTH.follow);
  for (const id of ids?.likes ?? []) put(id, WORTH.like);
  for (const id of ids?.dislikes ?? []) put(id, WORTH.dislike);

  // What was in front of them: the window's stories, and older ones they acted on.
  const pos = new Map();
  const neg = new Map();
  const exp = new Map();
  const add = (m, id, v) => m.set(id, (m.get(id) ?? 0) + v);
  let P = 0;
  let N = 0;
  let E = 0;
  for (const [id, { e, day }] of byId) {
    const w = worth.get(id);
    if (age(day) > WINDOW && w === undefined) continue;
    const d = decay(day);
    const nodes = nodesOf(e, graph, franchises);
    E += d;
    if (w > 0) P += w * d;
    if (w < 0) N += -w * d;
    nodes.forEach((n, i) => {
      const s = salience(i) * d;
      add(exp, n, s);
      if (w > 0) add(pos, n, w * s);
      if (w < 0) add(neg, n, -w * s);
    });
  }
  const base = E ? (P - N) / E : 0;
  // What the reader said in a comment (comments.mjs): a lean on a node, from
  // -1 (much less) to +1 (much more), counts as SAID stories' worth of acts on
  // that node alone, aged like the story it was said on. It moves the node
  // and, through it, its parents and links, never the reader's usual.
  for (const s of said) {
    if (!graph.nodes[s.node] || !Number.isFinite(s.lean) || !s.lean) continue;
    const d = decay(s.day);
    const v = Math.max(-1, Math.min(1, s.lean)) * SAID * d;
    add(exp, s.node, Math.abs(v));
    if (v > 0) add(pos, s.node, v);
    else add(neg, s.node, -v);
  }
  // Up: a node's evidence counts half for each of its parents, and a quarter
  // for theirs; sideways, a quarter for the nodes it runs with (the audit's links).
  const up = (m) => {
    const out = new Map(m);
    for (const [id, v] of m) {
      for (const p of graph.nodes[id]?.parents ?? []) {
        add(out, p, v / 2);
        for (const q of graph.nodes[p]?.parents ?? []) add(out, q, v / 4);
      }
      for (const r of graph.nodes[id]?.related ?? []) if (graph.nodes[r]) add(out, r, v / 4);
    }
    return out;
  };
  const [Pn, Nn, En] = [up(pos), up(neg), up(exp)];
  // Down: each node starts from its parent's rate (the reader's usual at the top), and its own evidence moves it.
  const rate = new Map();
  const rateOf = (id, depth = 0) => {
    if (rate.has(id)) return rate.get(id);
    const ps = depth < 4 ? (graph.nodes[id]?.parents ?? []).filter((p) => p !== id) : [];
    const prior = ps.length ? ps.reduce((a, p) => a + rateOf(p, depth + 1), 0) / ps.length : base;
    const r = ((Pn.get(id) ?? 0) - (Nn.get(id) ?? 0) + PRIOR * prior) / ((En.get(id) ?? 0) + PRIOR);
    rate.set(id, r);
    return r;
  };
  const lift = new Map();
  for (const id of new Set([...En.keys(), ...Object.keys(graph.nodes)])) lift.set(id, rateOf(id) - base);
  const evidence = En;
  const named = (id) => graph.nodes[id]?.name ?? graph.pending[id]?.name ?? id;
  const ranked = [...lift].filter(([id]) => (evidence.get(id) ?? 0) >= 1).sort((a, b) => b[1] - a[1]);
  return {
    base,
    acts: worth.size,
    lift,
    evidence,
    top: (n = 10) => ranked.slice(0, n).map(([id, l]) => ({ id, name: named(id), lift: l })),
    bottom: (n = 10) => ranked.slice(-n).reverse().map(([id, l]) => ({ id, name: named(id), lift: l })),
    /**
     * A story's lift: its three best nodes' (those with some evidence), and
     * against it its worst. In points for the rules (s2.json, nodes).
     */
    score(ids, { perLift = 10, most = 3 } = {}) {
      const ls = ids.filter((id) => (evidence.get(id) ?? 0) >= 0.5).map((id) => [id, lift.get(id) ?? 0]);
      if (!ls.length) return { points: 0, lift: 0, top: null };
      const good = ls.filter(([, l]) => l > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const worst = ls.reduce((a, b) => (b[1] < a[1] ? b : a));
      const l = (good.length ? good.reduce((a, [, v]) => a + v, 0) / good.length : 0) + Math.min(0, worst[1]);
      const points = Math.max(-most, Math.min(most, Math.round(l * perLift)));
      return { points, lift: l, top: good[0] ? named(good[0][0]) : null, worst: worst[1] < 0 ? named(worst[0]) : null };
    },
  };
}
