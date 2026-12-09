/**
 * s2 engine: the tagger. Each of the run's new entries read once by a small
 * model, which names up to 20 topics for it (nodes.mjs): who and what it is
 * about, its genre, its themes and content, said or not (a game page that
 * never says "gore" can still be gory), its format, its tone, its scene.
 * From the graph's names where one fits; a new name where none does, marked
 * strong when the story is centred on it (Marcos, 9 Dec: "if this is the
 * first time an article of Sydney Sweeney pops and the phrase feels like a
 * strong signal then we create a new node").
 *
 * One call a run, for every lane (stories, trailers, the magazines, the
 * shoots), at low effort, within the month's cap (store.mjs): a run that
 * would pass it, a store that can't count, no key, or a failed call, and the
 * entries keep their backbone and what their words name. The model is the
 * repository variable UPDATR_TAG_MODEL, else the default below.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { costOf } from "./store.mjs";
import { KINDS, MAX, backboneOf, grow, nodesFor, prune, subjectOf } from "./nodes.mjs";

const MODEL = process.env.UPDATR_TAG_MODEL || "claude-haiku-5-5";
/** What a run of the tagger may cost at most, held against the cap before it starts (a usual one is about a tenth of this). */
export const TAGGER_BUDGET = 0.05;
/** Entries read in one call, at most; a run with more tags the first ones. */
const PER_CALL = 60;
/** The graph's names offered to the model, the most used first. */
const OFFERED = 400;

const Tagged = z.object({
  entries: z.array(
    z.object({
      key: z.string(),
      tags: z.array(z.string()),
    }),
  ),
});

const PROMPT = (vocabulary, entries) => `You tag stories for Updatr, a magazine for one reader: video games news, game trailers, film and TV trailers, magazine features (business, culture, style, design, ideas) and photoshoots. The tags are never shown; they teach the magazine what the reader favors and what they avoid.

For each entry, give up to ${MAX} tags, the most telling first. Cover what applies:
- who and what: the game, film, show, franchise, studio, brand, people (by name)
- genre, and subgenre
- themes and content, said or not: what the story is about and what is in it (zombies, gore, horror, romance, war, heists, space, survival, mechs, anime style, nudity, satire). Infer from what the text describes, even when it never names it.
- format: patch notes, season launch, release date, trailer, collab, skins, new character, esports, interview, review, profile, photoshoot, business news, opinion
- tone: dark, grim, comedic, wholesome, cozy, tense, glamorous
- scene: competitive, co-op, single-player, free-to-play, mobile, PC, console, indie, AAA
Never filler: no "gaming", "video games", "news", "update", "article", "new", or the outlet's name.

Use a known name, exactly as written, whenever one fits:
${vocabulary}

When none fits, write a new one as: +Name (kind) > Parent
- kind: one of ${KINDS.filter((k) => k !== "subject" && k !== "beat").join(", ")}
- Parent: the broader known (or new) name it belongs under, when there is one, e.g. "+Sydney Sweeney (person) > actors", "+roguelike deckbuilder (genre) > roguelike".
- End it with " !" only when the entry is centred on it, a strong signal a reader could follow or avoid on its own (a person the shoot is of, the film the trailer is for). Otherwise no mark.

ENTRIES:
${entries
  .map(
    (e) => `
[${e.key}] ${e.lane}; ${e.source}${e.backbone.length ? `; known: ${e.backbone.join(", ")}` : ""}
TITLE: ${e.title}
TEXT: ${e.text || "(none)"}`,
  )
  .join("\n")}`;

/** One tag as the model wrote it: a known name, or a new node with its kind, parent and strength. */
export function parseTag(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  const m = s.match(/^\+\s*(.+?)\s*(?:\(\s*([a-z]+)\s*\))?\s*(?:>\s*(.+?))?\s*(!)?\s*$/i);
  if (s.startsWith("+") && m) return { name: m[1].trim(), kind: m[2]?.toLowerCase() ?? null, parent: m[3]?.trim() || null, strong: !!m[4], fresh: true };
  return { name: s.replace(/\s*!$/, "").trim(), kind: null, parent: null, strong: false, fresh: false };
}

const lane = (e) => {
  const s = subjectOf(e);
  if (e.reel) return s === "film" || s === "tv" ? `${s} trailer` : "game trailer";
  if (e.franchise === "magz") return `magazine feature (${e.tags?.[0] ?? "culture"})`;
  if (s === "people") return "photoshoot";
  return "games news";
};

/**
 * The model's tags for `entries` (each with `backbone`, the names its
 * metadata gives): a Map of entry id → parsed tags. Empty without the model.
 */
export async function tagWithModel(entries, { graph, store, cap, log = console.log }) {
  const out = new Map();
  if (!entries.length) return { tags: out, cost: 0, used: false, why: "nothing to tag" };
  const skip = (why) => {
    log(`tagger: ${why}; the entries keep their backbone and what their words name`);
    return { tags: out, cost: 0, used: false, why };
  };
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return skip("no key");
  if (!store || store.kind === "none") return skip("no ledger to count against");
  let spent;
  try {
    spent = await store.spent();
  } catch (err) {
    return skip(`ledger not reachable (${err instanceof Error ? err.message : err})`);
  }
  if (spent + TAGGER_BUDGET > cap) return skip(`month at $${spent.toFixed(2)} of $${cap}`);

  const vocabulary = Object.values(graph.nodes)
    .filter((n) => n.kind !== "subject")
    .sort((a, b) => (b.n ?? 0) - (a.n ?? 0) || a.name.localeCompare(b.name))
    .slice(0, OFFERED)
    .map((n) => n.name)
    .join("; ");
  const batch = entries.slice(0, PER_CALL).map((e, i) => ({
    key: `e${i + 1}`,
    id: e.id,
    lane: lane(e),
    source: e.source ?? "",
    backbone: e.backbone ?? [],
    title: e.title,
    text: [e.dek, ...(e.body ?? [])].filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 700),
  }));
  try {
    const client = new Anthropic();
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 16000,
        output_config: { effort: "low", format: betaZodOutputFormat(Tagged) },
        messages: [{ role: "user", content: PROMPT(vocabulary, batch) }],
      })
      .finalMessage();
    const cost = costOf(message.model ?? MODEL, message.usage);
    const total = await store.charge(cost, "tagger").catch(() => spent + cost);
    if (message.stop_reason !== "end_turn") return { ...skip(`stopped (${message.stop_reason})`), cost };
    const text = message.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    const byKey = new Map(batch.map((b) => [b.key, b.id]));
    for (const t of Tagged.parse(JSON.parse(text)).entries) {
      const id = byKey.get(t.key);
      if (!id) continue;
      out.set(
        id,
        t.tags
          .map(parseTag)
          .filter((x) => x && !/^(gaming|video games?|news|update|article|new)$/i.test(x.name))
          .slice(0, MAX),
      );
    }
    log(`tagger: ${out.size} of ${entries.length} entries tagged; $${cost.toFixed(4)} (month $${total.toFixed(2)} of $${cap})`);
    return { tags: out, cost, used: true };
  } catch (err) {
    return skip(`failed (${err instanceof Error ? err.message : err})`);
  }
}

/**
 * The run's entries given their nodes (`nodes`, ids): those an earlier run
 * tagged keep theirs (`prior`, by id); the rest are read by the model, once,
 * and the graph grows from what it names. Changes the entries and the graph.
 */
export async function tagEntries(entries, { graph, date, store, cap, franchises = [], prior = new Map(), log = console.log }) {
  const fresh = [];
  for (const e of entries) {
    const had = e.nodes?.length ? e.nodes : prior.get(e.id);
    if (had?.length) e.nodes = had;
    else fresh.push(e);
  }
  const size = Object.keys(graph.nodes).length;
  const pending = Object.keys(graph.pending).length;
  const asked = fresh.map((e) => ({ ...e, backbone: backboneOf(e, graph, { franchises }).map((id) => graph.nodes[id].name) }));
  const { tags } = await tagWithModel(asked, { graph, store, cap, log });
  const born = [];
  for (const e of fresh) {
    const had = new Set(Object.keys(graph.nodes));
    const inferred = grow(graph, tags.get(e.id) ?? [], { date, from: e.id, subject: subjectOf(e) });
    for (const id of Object.keys(graph.nodes)) if (!had.has(id)) born.push(graph.nodes[id].name);
    e.nodes = nodesFor(e, graph, { franchises, inferred });
  }
  prune(graph, date);
  const avg = fresh.length ? fresh.reduce((a, e) => a + e.nodes.length, 0) / fresh.length : 0;
  log(
    `nodes: ${fresh.length} entries tagged (${avg.toFixed(1)} nodes each), ${entries.length - fresh.length} kept theirs; ` +
      `${born.length} born${born.length ? ` (${born.slice(0, 12).join(", ")}${born.length > 12 ? ", …" : ""})` : ""}, ` +
      `${Object.keys(graph.pending).length} waiting (was ${pending}); the graph ${size} → ${Object.keys(graph.nodes).length}`,
  );
  return { tagged: fresh.length, born };
}
