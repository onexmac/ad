/**
 * s2 engine: what a trailer is about (Marcos, 10 Dec, of a trailer's page that
 * said only whose upload it was: "This looks like metadata. Have a summary of
 * what the game is about ... This form of trailer presentation would be very
 * useful if the text below tells what the game is about. What's different").
 *
 * A channel's trailer (channels.mjs) comes with its uploader's description and
 * a line on whose upload it is; neither says what the game is. Each new
 * trailer without an `about` gets one: two or three plain sentences that
 * open on what it is and what it is about (Marcos, 10 Dec: "Game or movie or
 * tv show about. For the video summary": "A game about …", "A movie about
 * …", "A TV show about …"), then what is different (what this trailer shows
 * that is new, or what sets it apart). One small
 * call for the run's new trailers together: Sonnet, a few web searches at
 * most, held against the month's cap before it starts and charged to the
 * ledger after, as the writer is; at the cap, without a key or a ledger,
 * nothing is asked and the trailer shows its channel's own words.
 *
 * A trailer keeps its about through the week (channels.mjs spreads the kept
 * entry), so each is asked once. Nothing is made up: what the sources don't
 * say, the about doesn't either.
 */
import Anthropic from "@anthropic-ai/sdk";
import { costOf } from "./store.mjs";

const MODEL = process.env.UPDATR_S2_MODEL || "claude-sonnet-5-5";
/** What one call may cost at most, held against the cap before it starts. */
export const ABOUT_BUDGET = 0.15;
/** Trailers in one call, the newest first; the rest wait for the next run. */
const AT_ONCE = 12;
/** An about's length, in words, at most. */
const WORDS = 60;

const PROMPT = (date, list) => `Today is ${date}. Updatr, a video games and culture magazine, shows each trailer with a short text under it. The text must tell the reader what the game (or show, or film) is about, and what is different: what this trailer shows that is new, or what sets it apart. Not who uploaded it, not hype.

For each trailer below, write that text: two or three plain sentences, ${WORDS} words at most, in the voice of a good magazine's caption. Open with what it is and what it is about, in this form: "A game about …", "A movie about …", "A TV show about …" (an anime is "An anime TV show about …"); for an update to a game, the game first, then the update. Then what is different, and who makes it where that matters. When the sources don't say what it is about, open with what it is ("An isometric action game from …") and say the trailer keeps its story back. Use the uploader's description and what the studio, publisher or a credible games outlet says; search when you are not sure, a few searches in all. Never invent: what the sources don't say, leave out. When you cannot tell what it is, give null.

${list
  .map(
    (e, i) => `${i + 1}. id: ${e.id}
   title: ${e.title}
   channel: ${e.video?.by ?? e.source}
   uploader's description: ${(e.body.slice(0, -1).join(" ") || "(none)").slice(0, 900)}
   ${e.url ?? ""}`,
  )
  .join("\n\n")}

Answer with one JSON object and nothing else, each id to its text or null:
{"<id>": "…", …}`;

/** The last JSON object in a text. */
export function lastObject(text) {
  const end = text.lastIndexOf("}");
  for (let start = text.lastIndexOf("{", end); start >= 0; start = text.lastIndexOf("{", start - 1)) {
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {}
  }
  return null;
}

/** A usable about: plain text, a sentence or more, within its length. */
function aboutOf(v, most = WORDS) {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  if (t.length < 40 || !/[.!?]$/.test(t)) return null;
  const words = t.split(" ");
  return words.length > most + 10 ? null : t;
}

/** One call with a few web searches, its search loop resumed when it pauses; the last JSON object of its answer. */
export async function ask(client, date, list, prompt = PROMPT, uses = 4) {
  let messages = [{ role: "user", content: prompt(date, list) }];
  const used = [];
  // The server's search loop can pause; resume it as it is, twice at most.
  for (let turn = 0; turn < 3; turn++) {
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 6000,
        output_config: { effort: "low" },
        ...(uses ? { tools: [{ type: "web_search_20260318", name: "web_search", max_uses: uses }] } : {}),
        messages,
      })
      .finalMessage();
    used.push(message);
    if (message.stop_reason !== "pause_turn") {
      const text = message.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      return { raw: message.stop_reason === "end_turn" ? lastObject(text) : null, used };
    }
    messages = [messages[0], { role: "assistant", content: message.content }];
  }
  return { raw: null, used };
}

/**
 * The entries with an about on each new trailer that has none: `entries` the
 * run's (stories, trailers, Shorts), returned in the same order, the same
 * entries but for the abouts.
 */
export async function aboutTrailers({ entries, date, store, cap, log = console.log }) {
  const due = entries
    .filter((e) => e.reel && e.video?.kind !== "short" && !e.about)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, AT_ONCE);
  if (!due.length) return entries;
  if (!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) || !store || store.kind === "none") {
    log(`about: ${due.length} trailers without one; no key or ledger, skipped`);
    return entries;
  }
  try {
    const spent = await store.spent();
    if (spent + ABOUT_BUDGET > cap) {
      log(`about: month at $${spent.toFixed(2)} of $${cap}, not asked`);
      return entries;
    }
    const { raw, used } = await ask(new Anthropic(), date, due);
    const cost = used.reduce((sum, m) => sum + costOf(m.model ?? MODEL, m.usage), 0);
    await store.charge(cost, "about").catch(() => {});
    const got = new Map(due.map((e) => [e.id, aboutOf(raw?.[e.id])]).filter(([, a]) => a));
    log(`about: ${got.size} of ${due.length} trailers told; $${cost.toFixed(3)}`);
    return entries.map((e) => (got.has(e.id) ? { ...e, about: got.get(e.id) } : e));
  } catch (err) {
    log(`about: failed (${err instanceof Error ? err.message : err})`);
    return entries;
  }
}

/**
 * What a magazine's video says (Marcos, 10 Dec, of WIRED's "History Professor
 * Debunks The Biggest Capitalism Myths": "This sort of post, I want more of
 * this ... with a summary below it. That'll be super useful"): a few plain
 * sentences under the video, its argument and its main points or answers, so
 * the reader knows what it teaches before pressing play. From its channel's
 * own description and chapters (magz.mjs reads them from the feed), a few
 * searches when they say too little; nothing made up. One small call for the
 * day's new videos, within the cap, as the trailers' (above).
 */
const VIDEO_WORDS = 90;
export const VIDEO_BUDGET = 0.15;

/** A description as the prompt takes it: no links, no blank runs, its first 1800 characters. */
const described = (text) =>
  (text || "(none)")
    .split("\n")
    .filter((l) => !/https?:/i.test(l))
    .join("\n")
    .replace(/\n{2,}/g, "\n")
    .slice(0, 1800);

const VIDEO_PROMPT = (date, list) => `Today is ${date}. Updatr, a magazine for one reader, shows videos from magazines' YouTube channels (WIRED, Big Think, the Financial Times, Harvard Business Review and others), each with a short summary under it. The summary tells the reader what the video says: its argument, and its main points or answers, in plain words, so they know what they will learn before pressing play. Not who made it, not hype, not "In this video".

For each video below, write that summary: three to five plain sentences, ${VIDEO_WORDS} words at most, in the voice of a good magazine. Open on the subject and who speaks (an economic historian, a marine biologist) when the description names them, then what they say. Use the channel's description and its chapter titles; when they say too little, search the web for the video or the speaker's argument, a few searches in all. Never invent: what the sources don't say, leave out. When you cannot tell what the video says, give null.

${list
  .map(
    (v, i) => `${i + 1}. id: ${v.id}
   title: ${v.title}
   channel: ${v.channel}
   description and chapters: ${described(v.text)}
   ${v.url ?? ""}`,
  )
  .join("\n\n")}

Answer with one JSON object and nothing else, each id to its summary or null:
{"<id>": "…", …}`;

/**
 * What a magazine's piece says, as the standfirst a page with room shows under
 * its title (Marcos, 11 Dec, of eva02's quiet pages: "we may need to have
 * better summaries (since we are going to have more room for them)"): a
 * piece's dek is its own first sentence, which opens the story rather than
 * telling it. From the piece's own text, no searching; one small call for the
 * day's new pieces, within the cap.
 */
const PIECE_WORDS = 55;
export const PIECE_BUDGET = 0.08;

const PIECE_PROMPT = (date, list) => `Today is ${date}. Updatr, a magazine for one reader, shows pieces from other magazines and studios (Fast Company, Wallpaper*, Noema, Works in Progress, Variety, design studios and others) as pages with a short standfirst under the title. The standfirst tells the reader what the piece says or shows: its news or its argument, and the one detail that makes it worth opening, in plain words. Not hype, not "In this article", not the piece's opening line copied.

For each piece below, write that standfirst: two or three plain sentences, ${PIECE_WORDS} words at most, in the voice of a good magazine, from its text only. Never invent: what the text doesn't say, leave out, and never write that it is missing. When you cannot tell what the piece says, give null.

${list
  .map(
    (a, i) => `${i + 1}. id: ${a.id}
   title: ${a.title}
   from: ${a.source}
   text: ${a.text.replace(/\s+/g, " ").slice(0, 2400)}`,
  )
  .join("\n\n")}

Answer with one JSON object and nothing else, each id to its standfirst or null:
{"<id>": "…", …}`;

/** Standfirsts for the day's new magazine pieces (magz.mjs, standfirst): `list` of { id, title, source, text }; a Map of id to standfirst. */
export async function aboutPieces({ list, date, store, cap, client = null, log = console.log }) {
  const due = list.slice(0, 16);
  if (!due.length) return new Map();
  if (!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) || !store || store.kind === "none") {
    log(`about: ${due.length} pieces without a standfirst; no key or ledger, skipped`);
    return new Map();
  }
  try {
    const spent = await store.spent();
    if (spent + PIECE_BUDGET > cap) {
      log(`about: month at $${spent.toFixed(2)} of $${cap}, pieces not summed up`);
      return new Map();
    }
    const { raw, used } = await ask(client ?? new Anthropic(), date, due, PIECE_PROMPT, 0);
    const cost = used.reduce((sum, m) => sum + costOf(m.model ?? MODEL, m.usage), 0);
    await store.charge(cost, "about").catch(() => {});
    const got = new Map(due.map((a) => [a.id, aboutOf(raw?.[a.id], PIECE_WORDS)]).filter(([, s]) => s));
    log(`about: ${got.size} of ${due.length} pieces summed up; $${cost.toFixed(3)}`);
    return got;
  } catch (err) {
    log(`about: pieces failed (${err instanceof Error ? err.message : err})`);
    return new Map();
  }
}

/** Summaries for the day's new videos (magz.mjs, summarize): `list` of { id, title, channel, text, url }; a Map of id to summary. */
export async function aboutVideos({ list, date, store, cap, client = null, log = console.log }) {
  const due = list.slice(0, AT_ONCE);
  if (!due.length) return new Map();
  if (!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) || !store || store.kind === "none") {
    log(`about: ${due.length} videos without a summary; no key or ledger, skipped`);
    return new Map();
  }
  try {
    const spent = await store.spent();
    if (spent + VIDEO_BUDGET > cap) {
      log(`about: month at $${spent.toFixed(2)} of $${cap}, videos not summed up`);
      return new Map();
    }
    const { raw, used } = await ask(client ?? new Anthropic(), date, due, VIDEO_PROMPT);
    const cost = used.reduce((sum, m) => sum + costOf(m.model ?? MODEL, m.usage), 0);
    await store.charge(cost, "about").catch(() => {});
    const got = new Map(due.map((v) => [v.id, aboutOf(raw?.[v.id], VIDEO_WORDS)]).filter(([, a]) => a));
    log(`about: ${got.size} of ${due.length} videos summed up; $${cost.toFixed(3)}`);
    return got;
  } catch (err) {
    log(`about: videos failed (${err instanceof Error ? err.message : err})`);
    return new Map();
  }
}
