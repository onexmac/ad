/**
 * s2 engine: the one thing a model still does every day. The rules chose the
 * stories (rules.mjs); the writer puts each into the magazine's words, from
 * the source's own text only, in one short call at low effort, and says which
 * ones are not news after all. It never chooses, searches or adds a story, and
 * the links, pictures and ids stay the rules'.
 *
 * Within the month's cap (store.mjs, the ledger): a run that would pass it,
 * a store that can't count, no key, or a failed call, and the stories keep the
 * feed's own lines (rules.mjs, entryOf). The model is the repository variable
 * UPDATR_S2_MODEL, else the default below.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { KINDS, STATUSES } from "../schema.mjs";
import { costOf } from "./store.mjs";

const MODEL = process.env.UPDATR_S2_MODEL || "claude-sonnet-5-5";
/** What a run of the writer may cost at most, held against the cap before it starts (a usual one is about a tenth of this). */
export const WRITER_BUDGET = 0.4;

const Written = z.object({
  stories: z.array(
    z.object({
      key: z.string(),
      keep: z.boolean(),
      title: z.string(),
      dek: z.string(),
      summary: z.string(),
      body: z.array(z.string()),
      kind: z.enum(KINDS),
      status: z.enum(STATUSES),
      when: z.string().nullable(),
      importance: z.number().int(),
      tags: z.array(z.string()),
      genre: z.string().nullable(),
    }),
  ),
});

const PART = { watched: "a game the reader follows", sources: "one of the reader's own sources", random: "any top source, on a topic the reader reads most" };

const PROMPT = (date, stories) => `Today is ${date}. You write for Updatr, a magazine-style tracker of video games news for one reader. These stories were chosen by rule from news feeds. For each, write the card from its source text ONLY.

For each story return:
- "key": as given.
- "keep": false only if it is not news after all (a deal, a guide, an opinion piece, a list, a community post, promotion with nothing new), or, where the story says what the reader already saw, if it tells them nothing new over it (the same news from another outlet); else true.
- "title": specific and short, plain English, never the game's name alone.
- "dek": one line, at most 140 characters: what it is and why it matters.
- "summary": the standfirst a page shows under the title when it has room, 2 or 3 sentences, at most 320 characters, in the voice of a good magazine: what happened, the concrete detail that makes it this story (a date, a number, a name, a price, a platform), and why it matters to someone who plays it. It doesn't repeat the title or the dek; it adds to them.
- "body": 2 or 3 short paragraphs, at most 500 characters each: the facts and dates in the text, what to watch. Your own words, never copied sentences; nothing the text doesn't say.
- In the summary and the body, what the text doesn't give is left out, never written about: no "no date was given", "the post doesn't say", "check the full post".
- "kind": one of ${KINDS.join(", ")}: "collab" for a collaboration or crossover, "skin" for new skins, outfits, cosmetics or bundles, "character" for new characters, agents, heroes or operators, even inside a bigger update when they are its news; else "game".
- "status": "upcoming" if it starts after ${date}, "live" if running now, "out" if released.
- "when": the release or start date (YYYY-MM-DD) only if the text gives it, else null. Never estimate.
- "importance": 3 if it changes what the reader does this week, 2 worth knowing, 1 context.
- "tags": 1 to 3, lowercase.
- "genre": the game's genre in one or two words when the text says it, else null.

STORIES:
${stories
  .map(
    (s) => `
[${s.key}] from ${s.source}, ${PART[s.part]}${s.game ? ` (${s.game})` : ""}, published ${s.date ?? "unknown"}; the rules read it as ${s.kind}, ${s.status}${s.when ? `, dated ${s.when}` : ""}
TITLE: ${s.title}${s.saw ? `\nTHE READER ALREADY SAW: ${s.saw}` : ""}
TEXT: ${s.text || "(none)"}`,
  )
  .join("\n")}`;

const clean = (s, max) => s.replace(/\s+/g, " ").trim().slice(0, max);

/**
 * The picks put into words: entries (from rules.mjs, entryOf) with the
 * writer's title, dek, body and reading; those it says are not news are left
 * out. Without the model, the entries as they came. `store` and `cap` are the
 * ledger's (store.mjs).
 */
export async function write(entries, picks, { date, store, cap, log = console.log }) {
  const skip = (why) => {
    log(`writer: ${why}; the stories keep the feeds' own lines`);
    return { entries, cost: 0, used: false, why };
  };
  if (!entries.length) return { entries, cost: 0, used: false, why: "nothing to write" };
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return skip("no key");
  if (store.kind === "none") return skip("no ledger to count against");
  let spent;
  try {
    spent = await store.spent();
  } catch (err) {
    return skip(`ledger not reachable (${err instanceof Error ? err.message : err})`);
  }
  if (spent + WRITER_BUDGET > cap) return skip(`month at $${spent.toFixed(2)} of $${cap}`);

  // `saw`: the story the reader already saw on this topic (rules.mjs, pick): this one goes on only if it moved.
  // A headline isn't asked: the rules already found it moved, and every outlet telling it is the news (12 Dec:
  // the KOTOR Remake's reveal, after the reader saw its leak, was likely turned away as the same news).
  const stories = picks.map((p, i) => ({ ...entries[i], key: p.c.key, part: p.v.part, game: p.v.game, text: p.c.text, saw: p.headline ? undefined : p.update?.of }));
  try {
    const client = new Anthropic();
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 24000,
        output_config: { effort: "low", format: betaZodOutputFormat(Written) },
        messages: [{ role: "user", content: PROMPT(date, stories) }],
      })
      .finalMessage();
    const cost = costOf(message.model ?? MODEL, message.usage);
    const total = await store.charge(cost, "writer").catch(() => spent + cost);
    if (message.stop_reason !== "end_turn") return { ...skip(`stopped (${message.stop_reason})`), cost };
    const text = message.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    const byKey = new Map(Written.parse(JSON.parse(text)).stories.map((w) => [w.key, w]));
    let dropped = 0;
    const out = [];
    stories.forEach((s, i) => {
      const w = byKey.get(s.key);
      if (!w) return out.push(entries[i]);
      if (!w.keep) return dropped++;
      const body = w.body.map((p) => clean(p, 600)).filter(Boolean).slice(0, 3);
      out.push({
        ...entries[i],
        title: clean(w.title, 120) || entries[i].title,
        dek: clean(w.dek, 140) || entries[i].dek,
        ...(clean(w.summary, 360) ? { summary: clean(w.summary, 360) } : {}),
        body: body.length ? body : entries[i].body,
        kind: w.kind,
        status: w.status,
        when: w.when && /^\d{4}-\d{2}-\d{2}$/.test(w.when) ? w.when : entries[i].when,
        importance: Math.max(1, Math.min(3, w.importance)),
        tags: w.tags.length ? w.tags : entries[i].tags,
        genre: entries[i].genre ?? w.genre,
      });
    });
    log(`writer: ${out.length} written, ${dropped} not news; $${cost.toFixed(3)} (month $${total.toFixed(2)} of $${cap})`);
    return { entries: out, cost, used: true, dropped };
  } catch (err) {
    return skip(`failed (${err instanceof Error ? err.message : err})`);
  }
}
