/**
 * Stand-in pictures (Marcos, 9 Dec: "If a news doesn't have a photo or
 * cannot fetch look into that topic and randomly select an HD photo to put
 * in place. Talks about ai? Put an envidia thing. Talks about tesla out
 * elon, new article about the finals, put a finals game image.").
 *
 * For an entry whose page gave no picture (edition.mjs, attachShots), or
 * whose picture failed the check (photocheck.mjs), in this order:
 * 1. a followed game's, when it is that game's story or names it: one of the
 *    game's Steam screenshots, at 1920×1080;
 * 2. a topic's (data/updatr/s2.json, standins.topics: AI → Nvidia, Tesla →
 *    Elon Musk, a console → that console): a photo from the topic's
 *    Wikipedia articles, through Wikimedia's own API, at most one call an
 *    article a run, and nothing when it says no (a rate limit is a no);
 * 3. a game the title names, found on Steam's store search (its name must
 *    stand in the title): one of its screenshots;
 * 4. for any other games story (a magazine's piece only when it is about
 *    games), the topic marked `last`'s photos.
 * Each is taken at random among the ones the issue isn't showing yet, and
 * marked as a stand-in (Stored.standin), with where it is from: the open
 * article says so. Never worth failing the run for.
 */
const UA = "updatr-s2/1.0 (https://magi0s.vercel.app/kit/updatr)";

const norm = (s) =>
  ` ${String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

async function json(url, ms = 15000) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

/** A Steam app's screenshots, full size. */
async function steamShots(app) {
  const d = await json(`https://store.steampowered.com/api/appdetails?appids=${app}&filters=screenshots`);
  return (d?.[app]?.data?.screenshots ?? []).map((s) => s.path_full).filter(Boolean);
}

/** A game the title names, on Steam's store search: its app, or null. */
async function steamGame(title) {
  const t = norm(title);
  // The game is usually what comes before the news: "X launches …", "X: the update", "X's season".
  const lead = String(title)
    .split(/\s[–—-]\s|:\s|\s(?:launches|coming|announced|announces|gets|is|has|adds|reveals|confirmed|confirms|now|update|trailer|dlc|for|on|in|with)\s|[’']s\s/i)[0]
    .trim();
  for (const q of [...new Set([lead, title])].filter((q) => q && q.length >= 4).slice(0, 2)) {
    const d = await json(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&cc=us&l=en`).catch(() => null);
    const hit = (d?.items ?? []).find((i) => i.type === "app" && norm(i.name).trim().length >= 4 && t.includes(norm(i.name)));
    if (hit) return { app: hit.id, name: hit.name };
  }
  return null;
}

/** A Wikipedia article's photos (not its logos, maps or diagrams), large. */
async function wikiPhotos(page) {
  const d = await json(`https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(page)}`);
  return (d?.items ?? [])
    .filter((i) => i.type === "image" && /\.(jpe?g)$/i.test(i.title ?? "") && !/logo|map|diagram|chart|icon|flag|seal|signature/i.test(i.title ?? ""))
    .map((i) => {
      const best = [...(i.srcset ?? [])].sort((a, b) => parseFloat(b.scale) - parseFloat(a.scale))[0]?.src;
      return best ? (best.startsWith("//") ? `https:${best}` : best).replace("//thumb.wikimedia.org/", "//upload.wikimedia.org/") : null;
    })
    .filter(Boolean)
    .map((u) => u.replace(/\/(\d+)px-/, (m, w) => (Number(w) < 1280 ? "/1280px-" : m)));
}

/**
 * The entries, those without a picture given a stand-in where one is found.
 * `franchises`: the followed games (each with its `steam` app). `rules`:
 * s2's (standins.topics). The order and length are kept.
 */
export async function standIns(entries, { franchises, rules, log = console.log }) {
  const S = rules.standins ?? {};
  const topics = (S.topics ?? []).filter((t) => !t.last && t.match).map((t) => ({ ...t, re: new RegExp(t.match, "i") }));
  const last = (S.topics ?? []).find((t) => t.last);
  const fromWiki = async (topic) => {
    const pages = await Promise.all((topic.wiki ?? []).map((p) => once(`wiki:${p}`, () => wikiPhotos(p))));
    const photos = fresh(pages.flat());
    return photos.length ? { image: pickOne(photos), standin: { from: "Wikipedia", topic: topic.topic }, n: "topic" } : null;
  };
  const inUse = new Set(entries.map((e) => e.image).filter(Boolean));
  const games = franchises.filter((f) => f.steam);
  const cache = new Map();
  const once = (key, load) => {
    if (!cache.has(key)) cache.set(key, load().catch((err) => (log(`standin: ${key} gave nothing (${err instanceof Error ? err.message : err})`), [])));
    return cache.get(key);
  };
  const fresh = (list) => list.filter((u) => !inUse.has(u));
  const tally = { steam: 0, topic: 0, search: 0, none: 0 };
  const out = [];
  for (const e of entries) {
    if (e.image || e.mock || e.reel || e.franchise === "shoots") {
      out.push(e);
      continue;
    }
    const text = `${e.title} ${e.dek ?? ""}`;
    let got = null;
    // 1. A followed game's.
    const game = games.find((f) => f.id === e.franchise) ?? games.find((f) => norm(text).includes(norm(f.name)));
    if (game) {
      const shots = fresh(await once(`steam:${game.steam}`, () => steamShots(game.steam)));
      if (shots.length) got = { image: pickOne(shots), standin: { from: "Steam", topic: game.name }, n: "steam" };
    }
    // 2. A topic's.
    if (!got) {
      const topic = topics.find((t) => t.re.test(text));
      if (topic) got = await fromWiki(topic);
    }
    // 3. A game the title names.
    if (!got && e.franchise === "radar") {
      const hit = await once(`search:${e.title}`, async () => [await steamGame(e.title)]);
      if (hit[0]) {
        const shots = fresh(await once(`steam:${hit[0].app}`, () => steamShots(hit[0].app)));
        if (shots.length) got = { image: pickOne(shots), standin: { from: "Steam", topic: hit[0].name }, n: "search" };
      }
    }
    // 4. Any other games story: the games' own. A magazine's piece only when it is about games.
    const games4 = e.franchise === "magz" ? /\b(video ?games?|gaming|gamers?)\b/i.test(text) : e.franchise !== "film" && e.franchise !== "tv";
    if (!got && last && games4) got = await fromWiki(last);
    if (!got) {
      tally.none++;
      out.push(e);
      continue;
    }
    tally[got.n]++;
    inUse.add(got.image);
    out.push({ ...e, image: got.image, standin: got.standin });
  }
  const placed = tally.steam + tally.topic + tally.search;
  if (placed || tally.none) log(`standin: ${placed} pictures in place (${tally.steam} followed games', ${tally.topic} topics', ${tally.search} found on Steam), ${tally.none} still without`);
  return out;
}
