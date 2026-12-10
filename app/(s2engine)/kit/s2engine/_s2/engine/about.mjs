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
function lastObject(text) {
  const end = text.lastIndexOf("}");
  for (let start = text.lastIndexOf("{", end); start >= 0; start = text.lastIndexOf("{", start - 1)) {
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {}
  }
  return null;
}

/** A usable about: plain text, a sentence or more, within its length. */
function aboutOf(v) {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  if (t.length < 40 || !/[.!?]$/.test(t)) return null;
  const words = t.split(" ");
  return words.length > WORDS + 10 ? null : t;
}

async function ask(client, date, list) {
  let messages = [{ role: "user", content: PROMPT(date, list) }];
  const used = [];
  // The server's search loop can pause; resume it as it is, twice at most.
  for (let turn = 0; turn < 3; turn++) {
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 6000,
        output_config: { effort: "low" },
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 4 }],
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
