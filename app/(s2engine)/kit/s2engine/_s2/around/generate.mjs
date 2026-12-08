/**
 * Updatr: the model's part of an update. Two calls, as in Noticss:
 *
 *   1. research: web search, returns prose notes organised by story;
 *   2. structure: turns those notes into the brief (structured output).
 *
 * Keeping them apart keeps the search tool and the constrained output from
 * interacting, and the second call is cheap and deterministic. Nothing is
 * guessed: a date the sources do not give is null.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { Brief, FRANCHISES, GAMES, KINDS } from "./schema.mjs";
import { CHANNELS } from "./channels.mjs";
import { DEFAULT_MIX } from "./reader.mjs";

/** The model, overridable with the repository variable UPDATR_MODEL. */
const MODEL = process.env.UPDATR_MODEL || "claude-opus-5-5";
/**
 * The weekly audit (s2 engine, scripts/updatr/s2/): the same research, smaller.
 * What the feeds can't give: the followed games' news s2 missed, each game's
 * next season (the posters), Film, Books and TV. Sources and Random are s2's.
 * Its own model (UPDATR_AUDIT_MODEL), fewer searches, lower effort.
 */
const AUDIT_MODEL = process.env.UPDATR_AUDIT_MODEL || "claude-sonnet-5-5";
const AUDIT_MIX = { watched: 100, sources: 0, random: 0 };
/** What an audit may cost at most, held against the month's cap before it starts (a usual one is about half). */
export const AUDIT_BUDGET = 1.5;
const BETAS = ["server-side-fallback-2026-07-01"];

const followed = FRANCHISES.filter((f) => f.id !== "radar");

/** The reader's sources (data/updatr/channels.json): the only ones the new content comes from. */
const SOURCES = CHANNELS.map((c) => (c.sites?.length ? `${c.name} (${c.sites.join(", ")}, and its YouTube channel)` : `the ${c.name} YouTube channel`)).join("; ");

/**
 * The algorithm's mix (lib/updatr/mix.ts, read by scripts/updatr/reader.mjs):
 * how many stories each part asks for, at its points of a hundred. Sixteen to
 * twenty-eight at seventy, the new content's default share; Random asks for a
 * few at least whenever it has points, so the app has some to pick from.
 */
const mixOf = (taste) => taste?.mix ?? DEFAULT_MIX;
const range = (points, floor = [3, 5]) => (points > 0 ? [Math.max(floor[0], Math.round((16 * points) / 70)), Math.max(floor[1], Math.round((28 * points) / 70))] : [0, 0]);
/** What Random searches: the reader's topics, else the genres of the games they follow. */
const topicsOf = (taste) => (taste?.topics?.length ? taste.topics : [...new Set(followed.map((f) => f.genre).filter(Boolean))]);

/** What the reader did in the app (scripts/updatr/reader.mjs), as a paragraph of the brief. */
const LIST = (head, lines) => (lines.length ? `\n${head}:\n${lines.map((t) => `- ${t}`).join("\n")}` : "");
const TASTE = (taste) =>
  taste && (taste.more?.length || taste.less?.length || taste.opened?.length || taste.following?.length || taste.seen?.length)
    ? `What this reader did in the app, newest first.${LIST("More like these (they said so)", taste.more)}${LIST("Less like these (they said so)", taste.less)}${LIST("Opened, with how much of each they took in (read, or of its video watched)", taste.opened ?? [])}${LIST("Following (they want to hear when these move)", taste.following)}${LIST("Already seen (opened, expanded or judged): bring none of these again, from any outlet, unless the story moved (a new date, a delay, a launch, a patch, new numbers)", (taste.seen ?? []).slice(0, 30).map((e) => e.title))}\nWeigh these 30 : 20 : 20: what they said more or less of counts most; what they opened counts less; how much of a story they took in counts as much again at most, as a share of the story's own length (a long video counts no more than a short post). Use it to choose the NEW CONTENT (lean toward what they asked for more of and spent time on, away from what they turned down, and still bring a few things outside it) and to judge what matters to them. It never removes or shortens news about a followed game.\n\n`
    : "";

const NEW_CONTENT = (taste) => {
  const points = mixOf(taste).sources;
  if (!points) return "";
  const [a, b] = range(points);
  return `Separately, the NEW CONTENT, ${points} points of a hundred of the issue: ${a} to ${b} stories of video games news, ONLY from the reader's sources: ${SOURCES}. A story found elsewhere goes in only when one of these carries it, and then from that one. The week in games at large, on any platform, beyond this reader's list: games announced or revealed, release dates set or moved, launches, major updates and expansions, showcases and trailers, big demos and betas. Different games and studios rather than several stories on one. Not film, TV or books, nothing about a followed game (that goes above), and no business news unless it changes a release. Each sourced the same way.\n\n`;
};

const RANDOM = (taste) => {
  const points = mixOf(taste).random;
  if (!points) return "";
  const [a, b] = range(points, [2, 4]);
  return `And RANDOM, ${points} points of a hundred of the issue: ${a} to ${b} stories of video games news from ANY top source (the major games press, the studios' and publishers' own blogs and channels), not only the reader's, on the topics this reader sees most: ${topicsOf(taste).join(", ")}. Games beyond the reader's list, none of them a story of the new content; nothing about a followed game. The best of the week on those topics, each sourced the same way.\n\n`;
};

const RESEARCH = ({ date, label, days, known, bare = [], taste = null }) => `Today is ${date}. You are updating ${label} of Updatr, a magazine-style tracker for one reader. It follows these, each for something specific:
${followed.map((f) => `- ${f.name}${f.studio !== "—" ? ` (${f.studio})` : ""}: ${f.watching}.`).join("\n")}

Film, Books and TV are categories: there, look for notable releases close to the reader's games (science fiction, action, anime, video game adaptations), not everything that came out.

Search the last ${days} days. Prefer official sources (patch notes, studio and publisher blogs, official channels and store pages), then reputable games press. For each game: new or upcoming updates and seasons, collabs, skins and outfits, new characters or agents, events, and every release or start date you can source. Say explicitly when a game had nothing new.

${known.length ? `Already in the tracker (id, title, date):\n${known.map((k) => `- [${k.id}] ${k.title}${k.when ? ` (${k.when})` : ""}`).join("\n")}\nBring one of these back only if something changed (a new date, a reveal, a release), and say what changed.\n\n` : ""}Organise the notes BY STORY: one concrete thing (a season, a collab, a skin bundle, a release). For each: a specific working title, the franchise, the facts with their dates, the release or start date if any, the source (name and URL), the source's publish date, and up to three OTHER pages about the same story (other outlets, the official post, the store or video page): the magazine shows a picture for every story, taken from these pages, so prefer pages that carry the story's key art or a screenshot. If the story has a video on YouTube (its trailer, showcase or Short, from the studio's or publisher's own channel first, else a reputable outlet's upload of the official one), give its exact URL, only as a source or a search gave it: never build or guess one.

${bare.length ? `These stories are in the tracker without a picture (their page has none). For each, find up to three other pages about the same story (the official post, other outlets, the store or video page) that carry its key art or a screenshot:\n${bare.map((b) => `- [${b.id}] ${b.title} (${b.url})`).join("\n")}\n\n` : ""}For each followed GAME (not Film, Books or TV), its NEXT season or major update: its name and what it brings; whether its date is official (from the studio or publisher), an estimate (say whose) or not announced at all; the date, and the exact time it goes live with its time zone when a source gives it; and in a few words what is live now. Never estimate a date yourself: report another's estimate as one, or say it is not announced.

${TASTE(taste)}${NEW_CONTENT(taste)}${RANDOM(taste)}Rules: only what the sources support; every story needs the URL of the page it comes from (a story without one is not published); never estimate a date; if a value is missing, say so. Separate fact from opinion. For a story about one game outside the reader's list, note its genre as its store page or the press puts it. Return prose notes, organised by story. No JSON.`;

const SUGGESTIONS = (taste) => {
  const [a, b] = range(mixOf(taste).sources);
  return b
    ? `"suggestions": ${a} to ${b} stories of video games news from the new content, same format, each from one of the reader's sources (${SOURCES}): its "url" is that source's page or video. None repeats an item. Use franchise "radar" when it is not one of the followed ones.`
    : `"suggestions": [] (none asked for).`;
};
const RANDOM_LIST = (taste) => {
  const points = mixOf(taste).random;
  const [a, b] = range(points, [2, 4]);
  return points
    ? `"random": ${a} to ${b} stories from RANDOM, same format, from any top source, on the reader's topics. Franchise "radar". None repeats an item or a suggestion.`
    : `"random": [] (none asked for).`;
};

const STRUCTURE = ({ date, label, notes, known, bare = [], taste = null }) => `Turn these notes into ${label} of Updatr, as of ${date}.

NOTES:
${notes}

Rules:
- "items": 6 to 14 stories for the followed franchises. ONE ITEM IS ONE STORY.
- ${SUGGESTIONS(taste)}
- ${RANDOM_LIST(taste)}
- "id": short, lowercase, hyphenated, prefixed with the franchise's code in lowercase (for example "tf-season-9", "zzz-2-5-agents").${known.length ? ` If a story continues one already in the tracker, use exactly its id: ${known.map((k) => k.id).join(", ")}.` : ""}
- "franchise": one of ${FRANCHISES.map((f) => f.id).join(", ")}.
- "kind": one of ${KINDS.join(", ")}.
- "status": "upcoming" if it starts after ${date}, "live" if it is running now, "out" if released.
- "title": specific and short, never the franchise's name alone.
- "dek": one line, at most 140 characters: what it is and why it matters to this reader.
- "body": 2 or 3 short paragraphs (at most 600 characters each): the facts, the dates, what to watch.
- "date": the source's publish date (YYYY-MM-DD) or null. "when": the release or start date (YYYY-MM-DD) only if a source gives it, else null.
- "importance": 3 if it changes what the reader does this week (a release, a limited event), 2 worth knowing, 1 context.
- "tags": 1 to 3, lowercase.
- "genre": the game's genre in one or two words, as its store page or the press puts it ("Extraction shooter", "Action RPG", "Platformer"); null for anything that is not one game (a showcase, an award, a film, a book or a show) or when the notes don't say.
- "source": the outlet or channel's name. "url": the exact page the facts come from. REQUIRED: a story without a URL is dropped, so leave out any story you cannot link to a page.
- "also": up to 3 other pages from the notes about the same story (exact URLs, never invented), [] if none. The picture is looked for there when the source page has none.
- "video": the story's YouTube URL from the notes (a watch, youtu.be or shorts link), else null. Never invent one.
- "image": always null (photos are found later).
- "next": one per followed game (${GAMES.join(", ")}), its next season or major update. "label": short ("Season 2", "Version 3.5", or the update's name). "name": what it brings, short, or null. "state": "dated" if the studio or publisher gave the date, "expected" for someone else's estimate, "tba" if nothing is announced. "at": "YYYY-MM-DD" as announced, or an ISO instant in UTC ("2027-01-13T03:00:00Z") only when a source gives the time with its zone; null when there is no day. "window": for an estimate without a day ("Late January"), else null. "now": what is live now, at most 22 characters ("3.4 is live", "S1 Reloaded live"). "source", "url" (the page), "also" (up to 3 other pages about it, with key art if possible).
- "pictures": ${bare.length ? `for each of these ids that the notes found other pages for (${bare.map((b) => b.id).join(", ")}), {"id", "also": up to 3 exact URLs from the notes}` : "[]"}. Never invent a URL.
- English, plain register.`;

const text = (message) =>
  message.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

function check(message, label) {
  if (message.stop_reason === "refusal") throw new Error(`${label}: refused (${message.stop_details?.category ?? "no category"})`);
  if (message.stop_reason === "max_tokens") throw new Error(`${label}: ran out of tokens`);
  // Server-tool errors arrive as results, not throws.
  const failed = message.content
    .filter((b) => b.type === "web_search_tool_result" && !Array.isArray(b.content))
    .map((b) => b.content?.error_code ?? "unknown");
  if (failed.length) console.warn(`${label}: web search reported ${failed.join(", ")}`);
}

async function research(client, ctx) {
  const tools = [{ type: "web_search_20260209", name: "web_search", max_uses: ctx.audit ? 8 : 24 }];
  let messages = [{ role: "user", content: RESEARCH(ctx) }];
  // The server's search loop can pause; resume it as it is, a few times at most.
  for (let turn = 0; turn < 5; turn++) {
    const message = await client.beta.messages
      .stream({
        model: ctx.model,
        max_tokens: 64000,
        betas: BETAS,
        fallbacks: "default",
        output_config: { effort: ctx.audit ? "medium" : "high" },
        tools,
        messages,
      })
      .finalMessage();
    await ctx.charge?.(message, "research");
    check(message, "research");
    if (message.stop_reason !== "pause_turn") {
      const notes = text(message);
      if (!notes) throw new Error("research: no text returned");
      return notes;
    }
    messages = [messages[0], { role: "assistant", content: message.content }];
  }
  throw new Error("research: still paused after 5 turns");
}

async function structure(client, ctx, notes) {
  const message = await client.beta.messages
    .stream({
      model: ctx.model,
      max_tokens: 64000,
      betas: BETAS,
      fallbacks: "default",
      output_config: { effort: ctx.audit ? "low" : "medium", format: betaZodOutputFormat(Brief) },
      messages: [{ role: "user", content: STRUCTURE({ ...ctx, notes }) }],
    })
    .finalMessage();
  await ctx.charge?.(message, "structure");
  check(message, "structure");
  return Brief.parse(JSON.parse(text(message)));
}

/**
 * Researches and writes the brief: { items, suggestions, random, pictures, next }.
 * With `audit`, the weekly audit's (above). `charge(message, step)`, when
 * given, is told of each call, for the month's ledger (s2/store.mjs).
 */
export async function generate(ctx) {
  const client = new Anthropic();
  const run = ctx.audit
    ? { ...ctx, model: AUDIT_MODEL, taste: { ...(ctx.taste ?? { more: [], less: [], opened: [], following: [] }), mix: AUDIT_MIX } }
    : { ...ctx, model: MODEL };
  console.log(`${ctx.audit ? "auditing" : "researching"} ${ctx.label} (${ctx.date}, last ${ctx.days} days)…`);
  const notes = await research(client, run);
  console.log(`notes: ${notes.length} chars; structuring…`);
  return structure(client, run, notes);
}
