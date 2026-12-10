/**
 * s2 engine: reading the feeds (data/updatr/s2.json). RSS and Atom pages and
 * Steam's news for the followed games, read with plain fetch and taken apart
 * with a few patterns: no packages, so the collector runs without installing
 * anything. Every story comes out in one shape, a candidate:
 *
 *   { key, url, title, text, image, video, published, source, feed, part,
 *     official, franchise }
 *
 * `text` is the story's own words (its first paragraphs, up to TEXT), what
 * the writer rewrites; `key` is its address without the dressing (query,
 * fragment, trailing slash), hashed, so the same page is one candidate.
 */
import crypto from "node:crypto";

/** How much of a story's words a candidate keeps. */
export const TEXT = 1400;
/** Who is asking: plain, as a feed reader says it (some sites turn away a longer one). */
const UA = "Mozilla/5.0 (compatible; updatr-s2)";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
export const decode = (s = "") =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

/** HTML as plain paragraphs: block ends become breaks, tags go, spaces fold. */
export function plain(html = "") {
  return decode(
    decode(html)
      .replace(/<(script|style|figure|figcaption|aside|iframe|noscript)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|li|h\d|section|blockquote)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 1)
    .join("\n");
}

/** The first paragraphs, up to `max` characters, never cutting a word. */
export function clip(text, max = TEXT) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)).trim() + "…";
}

/** An address without what does not change the page. */
export function canonical(url) {
  try {
    const u = new URL(url);
    u.hash = "";
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|source$|cmp|ito$|icid$)/i.test(k)) u.searchParams.delete(k);
    u.hostname = u.hostname.replace(/^www\./, "");
    return u.toString().replace(/\/$/, "");
  } catch {
    return url;
  }
}
export const keyOf = (url) => crypto.createHash("sha1").update(canonical(url)).digest("hex").slice(0, 16);

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? m[1].trim() : "";
};
const attr = (xml, name, a) => {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*\\b${a}=["']([^"']+)["']`, "i"));
  return m ? decode(m[1]) : "";
};
const firstImg = (html) => {
  const m = decode(html).match(/<img\b[^>]*\bsrc=["'](https:[^"']+)["']/i);
  return m ? m[1] : "";
};
const youtubeIn = (html) => {
  const m = decode(html).match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/i);
  return m ? `https://www.youtube.com/watch?v=${m[1]}` : null;
};

/** An RSS or Atom page's stories, as candidates of `feed`. */
export function parseFeed(xml, feed) {
  const blocks = [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  const out = [];
  for (const b of blocks) {
    const title = plain(tag(b, "title")).replace(/\n/g, " ");
    let url = decode(tag(b, "link"));
    if (!/^https?:/.test(url)) url = attr(b, "link", "href");
    if (!title || !/^https?:/.test(url)) continue;
    const body = tag(b, "content:encoded") || tag(b, "content") || "";
    const summary = tag(b, "description") || tag(b, "summary") || "";
    const words = plain(body).length > plain(summary).length ? plain(body) : plain(summary);
    const when = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date");
    const published = Number.isNaN(Date.parse(decode(when))) ? null : new Date(decode(when)).toISOString();
    const image =
      attr(b, "media:content", "url") || attr(b, "media:thumbnail", "url") || (/image/i.test(attr(b, "enclosure", "type")) ? attr(b, "enclosure", "url") : "") || firstImg(body) || firstImg(summary);
    out.push({
      key: keyOf(url),
      url: canonical(url),
      title,
      text: clip(words),
      image: /^https:/.test(image) ? image : null,
      video: youtubeIn(body),
      published,
      source: feed.name,
      feed: feed.id,
      part: feed.part,
      official: !!feed.official,
      franchise: null,
    });
  }
  return out;
}

/** Every picture of a Steam post, in its order, once: Steam writes one as [img src="…"] or [img]…[/img], its own ones under {STEAM_CLAN_IMAGE}. */
export function steamPhotos(contents = "") {
  const out = [];
  for (const m of contents.matchAll(/\{STEAM_CLAN_IMAGE\}\/([^\s"'\[\]]+\.(?:png|jpe?g|gif|webp))|\[img(?:\s+src=["']|\])(https:[^"'\[\]\s]+)/gi))
    out.push(m[1] ? `https://clan.akamai.steamstatic.com/images/${m[1]}` : m[2]);
  return [...new Set(out)];
}

/**
 * A Steam post's photos, from Steam's own news (the store's page of a post
 * is drawn by script, so it holds none): the game's latest posts read once a
 * run, `seen` keeping them. Null when the post is not among them.
 */
export async function steamPostPhotos(url, seen = new Map()) {
  const m = url.match(/store\.steampowered\.com\/news\/app\/(\d+)\/view\/(\d+)/);
  if (!m) return null;
  const [, appid, gid] = m;
  if (!seen.has(appid))
    seen.set(
      appid,
      get(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appid}&count=24&format=json`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    );
  const post = ((await seen.get(appid))?.appnews?.newsitems ?? []).find((n) => n.gid === gid);
  return post ? steamPhotos(post.contents) : null;
}

/** Steam's BBCode as plain paragraphs, and the first picture and video in it. */
function steamText(contents = "") {
  const all = steamPhotos(contents);
  const image = all.find((u) => u.startsWith("https://clan.akamai.steamstatic.com/")) ?? all[0];
  const yt = contents.match(/\[previewyoutube=([\w-]{11})/i);
  const text = plain(
    contents
      .replace(/\[previewyoutube=[^\]]*\][\s\S]*?\[\/previewyoutube\]/gi, " ")
      .replace(/\[img\][\s\S]*?\[\/img\]/gi, " ")
      .replace(/\[\/?(p|h\d|list|olist|\*)\]/gi, "\n")
      .replace(/\[[^\]]+\]/g, " "),
  );
  return {
    text,
    image: image ?? null,
    video: yt ? `https://www.youtube.com/watch?v=${yt[1]}` : null,
  };
}

/** A followed game's official announcements on Steam (its studio's own posts, nobody else's). */
export function parseSteam(json, franchise, appid) {
  const items = json?.appnews?.newsitems ?? [];
  return items
    .filter((n) => n.feedname === "steam_community_announcements" && n.title)
    .map((n) => {
      const url = `https://store.steampowered.com/news/app/${appid}/view/${n.gid}`;
      const { text, image, video } = steamText(n.contents);
      return {
        key: keyOf(url),
        url,
        title: plain(n.title).replace(/\n/g, " "),
        text: clip(text),
        image,
        video,
        published: new Date(n.date * 1000).toISOString(),
        source: "Steam",
        feed: `steam-${franchise}`,
        part: "watched",
        official: true,
        franchise,
      };
    });
}

const get = (url, ms = 20000) => fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(ms) });

/**
 * Every feed of the rules, read at once; one that fails is reported and
 * skipped. A feed marked `off` is not asked: a site that turns readers away
 * (403) stays turned away, never asked again another way.
 */
export async function readAll(rules, { log = console.log } = {}) {
  const feeds = rules.feeds.filter((f) => f.url && !f.off);
  const jobs = [
    ...feeds.map((feed) => async () => {
      const res = await get(feed.url);
      if (!res.ok) throw new Error(`${res.status}`);
      return parseFeed(await res.text(), feed);
    }),
    ...Object.entries(rules.games)
      .filter(([, g]) => g && g.steam)
      .map(([franchise, g]) => async () => {
        const res = await get(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${g.steam}&count=12&format=json`);
        if (!res.ok) throw new Error(`${res.status}`);
        return parseSteam(await res.json(), franchise, g.steam);
      }),
  ];
  const names = [...feeds.map((f) => f.id), ...Object.entries(rules.games).filter(([, g]) => g && g.steam).map(([f]) => `steam-${f}`)];
  const settled = await Promise.allSettled(jobs.map((j) => j()));
  const health = {};
  const all = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") {
      health[names[i]] = r.value.length;
      all.push(...r.value);
    } else health[names[i]] = `failed: ${r.reason instanceof Error ? r.reason.message : r.reason}`;
  });
  log(`feeds: ${Object.entries(health).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  return { candidates: all, health };
}

/** A page's own words, for a story whose feed gave only a line (read once, when it is chosen). */
export async function pageText(url) {
  try {
    const res = await get(url, 12000);
    if (!res.ok) return "";
    return textIn(await res.text());
  } catch {
    return "";
  }
}

/** The paragraphs of a page already read: its article's, else the page's. */
export function textIn(html) {
  const body = html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? html;
  const paras = [...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plain(m[1]).replace(/\n/g, " ")).filter((p) => p.length > 60);
  return clip(paras.join("\n"));
}
