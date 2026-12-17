/**
 * s2 engine: the magazines (Marcos, 8 Dec: "How about adding edge magazine,
 * gq, fastco, inc. vox, fortune, vogue, maxim, variety, popular mechanic,
 * dwell, wallpaper*, psychologies, the New Yorker, cultured, f1 (yt
 * channel)"; 9 Dec, The Atlantic: "Can you add it"), on the Featured pages (lib/updatr/issue.ts, featured), below
 * the wardrobe. Not games news: they never go through the games' rules
 * (rules.mjs drops business, lists and the rest), the reader's mix or the
 * writer. Each article keeps its magazine's own headline and first lines,
 * as features do; nothing is rewritten, so nothing is spent.
 *
 * Chosen by rule (data/updatr/s2.json, magz): the newest of each magazine in
 * turn, the one shown least these two weeks first, so a site that writes all
 * day never crowds out one that writes twice, at most `perTitle` of one a
 * run, `perRun` a run, `perDay` a day (each day's Featured is that day's
 * own), `perWeek` kept in the week's file, each with its picture. The video
 * channels (Anthropic's and Linear's, Marcos, 9 Dec: "Add linear and
 * anthropic yt channels", then "Shorts too"; then "Yt Channels to add
 * Harvard business review, google deep mind, a16z, the verge, wired, big
 * think, financial times") give their most watched long video of the
 * window, `perChannel` a run, and their most watched Short,
 * `shortsPerChannel` a run, for the Shorts pages beside the games' (a Short
 * takes no Featured place). A channel marked `only: "her shoots"` gives only
 * its women's photoshoots (herShoot: Esquire's). Across channels the one doing best for its own
 * channel goes first (its views over the channel's usual, so a small
 * channel's hit beats a big one's routine), at most `videosPerDay` of a
 * day's Featured, more only when the magazines come up short. The Shorts
 * have no limit: the Shorts pages run to as many as they take (Marcos, 9
 * Dec: "if it paginates then it paginates"). `perWeek` counts Featured's
 * pieces only.
 * Thinking has its own places (Marcos, 10 Dec: "We are missing stories about
 * thinking, big think, vox (written), Atlantic, let's add 10 more stories per
 * edition. 6 could be of this type"): the titles of the `ideas` beats leave
 * the turn above and take `ideas.perDay` places of their own a day, beside
 * Featured's, in the same turn, at most `ideas.perTitle` of one a run.
 * Books go first (Marcos, 10 Dec: "Book articles like this should have a
 * high priority in your filtering s2 engine"): a piece about books (`books.
 * words` in its headline or first lines; a books site's are all about books)
 * is taken before the turn, a magazine writing about books before a books
 * site, at most `books.perDay` a day, and first in its own magazine's shelf.
 * Favourites go first (Marcos, 16 Dec: "Why I don't see anything from
 * Anthropic?", then "I don't see much from the verge"): a magazine marked
 * `first: N` gives its N newest a day before the books and the turn, and a
 * channel marked `first: N` its N most watched long videos of the window a
 * run, all of them in places of their own, beside perDay and videosPerDay.
 * Their pieces carry the tag `favourite`, and they lead Featured (issue.ts).
 * A magazine that turns automated readers away (403), or a channel whose
 * videos won't play embedded (F1's), is `off`, with why, and never read
 * another way.
 *
 * Marked by their franchise, magz; their magazine is their `source`.
 */
import { blurb, cleanTitle, parseFeed as parseChannel, shortTitle } from "../channels.mjs";
import { checkVideo } from "../video.mjs";
import { canonical, clip, decode, keyOf, parseFeed, plain, steamPostPhotos, textIn } from "./feeds.mjs";
import { photoOf } from "./shoots.mjs";
import { isbnLink } from "../../../lib/updatr/isbn.mjs";

export { isbnLink };

const HOUR = 3600000;
const CR = 6 * HOUR;
const crDay = (ms) => new Date(ms - CR).toISOString().slice(0, 10);
const UA = "Mozilla/5.0 (compatible; updatr-s2)";
/** A story with fewer words than this has its page read for more (as s2's own, index.mjs). */
const THIN = 300;

/** One of the magazines' articles or videos, not a games story (edition.mjs keeps them apart). */
export const isMagz = (e) => e.franchise === "magz";
/** A channel's Short among them: the Shorts pages', not Featured's. */
export const isMagzShort = (e) => isMagz(e) && e.video?.kind === "short";

const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");

/** Paragraphs of an article's first words: up to three, the first its dek. */
function paragraphs(text, title) {
  const paras = text
    .split("\n")
    .map((p) => p.trim())
    .filter((p) => p.length > 40 && p !== title);
  return paras.slice(0, 3);
}
const firstSentence = (p) => {
  const m = p.match(/^(.{40,180}?[.!?])(\s|$)/);
  return (m ? m[1] : p.length > 140 ? `${p.slice(0, p.lastIndexOf(" ", 137))}…` : p).trim();
};

async function readMagazine(m) {
  const res = await fetch(m.url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status}`);
  const body = await res.text();
  return m.list ? parseList(body, m) : parseFeed(body, { id: m.id, name: m.name, part: "magz" });
}

const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
/**
 * A site with no feed whose own page lists its pieces, each with its date
 * (Pentagram's news, Marcos, 9 Dec: "Add pentagram site"), read as a feed:
 * `list` is the class every entry on that page carries (a pattern, for a
 * site whose build renames its classes' prefix: Anthropic's). Only the site's own
 * pages; a piece's picture and words come from its page (`picture`). A day
 * without an hour is taken at noon, Costa Rica.
 */
export function parseList(html, m) {
  const host = new URL(m.url).host;
  const marks = [...html.matchAll(new RegExp(`<[a-z]+\\b[^>]*class="(?:[^"]*\\s)?${m.list}(?=[\\s"])`, "gi"))].map((x) => x.index);
  const out = [];
  const have = new Set();
  marks.forEach((at, i) => {
    const b = html.slice(at, marks[i + 1] ?? at + 20000);
    const head = b.match(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i);
    // The entry's first link; with `link: "headline"`, the one that holds the
    // headline (Anthropic's tiles open on a category link and an icon's first).
    const links = m.link === "headline" ? [...b.slice(0, head?.index ?? b.length).matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)] : [];
    let url;
    try {
      url = new URL(decode(links.at(-1)?.[1] ?? b.match(/href="([^"]+)"/i)?.[1] ?? ""), m.url);
    } catch {
      return;
    }
    const title = plain(head?.[1] ?? "").replace(/\n/g, " ");
    const d = plain(b).match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{1,2}),? (\d{4})\b/);
    if (url.host !== host || !title || !d || have.has(url.href)) return;
    have.add(url.href);
    const published = new Date(Date.UTC(Number(d[3]), MONTHS.indexOf(d[1]) / 3, Number(d[2]), 18)).toISOString();
    out.push({ key: keyOf(url.href), url: canonical(url.href), title, text: "", image: null, video: null, published, source: m.name, feed: m.id, part: "magz", official: false, franchise: null });
  });
  return out;
}

/**
 * A page's picture and dek, for a site whose feed gives none (`picture`):
 * its og:image, or, `first`, the first picture in its body, for a site whose
 * share card prints the headline on the picture (Works in Progress's).
 */
export function pictureIn(html, base, how = "og") {
  const meta = (name) =>
    decode(html.match(new RegExp(`<meta[^>]+(?:property|name)="${name}"[^>]*content="([^"]+)"`, "i"))?.[1] ?? html.match(new RegExp(`<meta[^>]+content="([^"]+)"[^>]*(?:property|name)="${name}"`, "i"))?.[1] ?? "");
  let src = "";
  if (how === "first")
    for (const x of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)) {
      let s = decode(x[1]);
      const inner = s.match(/[?&]url=([^&]+)/);
      if (inner) s = decodeURIComponent(inner[1]);
      if (/\.(svg|gif)\b|logo|scorecardresearch|pixel/i.test(s)) continue;
      src = s;
      break;
    }
  src ||= meta("og:image") || meta("twitter:image");
  let image = null;
  try {
    const u = new URL(src, base);
    if (src && u.protocol === "https:") image = u.href;
  } catch {
    image = null;
  }
  return { image, dek: clip(meta("og:description") || meta("description")) };
}
/**
 * An article's photos, every article's, not only a gallery's (Marcos, 10 Dec:
 * "on main it was ok to have jus tone picture, but when I opened this is the
 * sort of post I want to see the many photos it has without a third
 * interaction of opening the source website"; then, the same day: "When I go
 * to the post after main I should be able to see all photos of the articles,
 * same with tv show featurette articles or games. Don't make me go to the
 * source"). Its `photos` are the plate's picture, then its page's own in
 * their order (pagePhotos), at most `max`, when that makes at least `least`;
 * main still shows the one, the open article all of them, one under the
 * other (components/updatr/Detail.tsx). Each passes the same photo check as
 * any picture (photocheck.mjs). Rules: data/updatr/s2.json, magz.gallery;
 * these are the defaults. The news stories get theirs the same way
 * (edition.mjs, withPagePhotos).
 */
export const GALLERY = {
  least: 2,
  max: 12,
};
/** A picture whose address says it is smaller than this (on its longer side) is a thumbnail, not the story's. */
const GALLERY_SIDE = 600;
/** Where an article's own words and pictures end: the heading of the page's rails after it. */
const RAIL =
  />\s*(?:You(?:'|’|&#x27;|&#39;|&rsquo;)ll (?:Also )?(?:Like|Love|Enjoy)|Related(?: Stories| Articles| Content| Posts| Reading| Coverage)?|More (?:From|Stories|to Read|Like This)\b[^<]{0,40}|Read (?:More|Next)|Up Next|Recommended(?: for You| Stories| Reading)?|Trending(?: Now| Stories)?|Most Popular|Popular Now|Don(?:'|’|&#x27;|&#39;)t Miss)\s*</i;

/** The `<name …>` still open at `at` in `s` (its index), or -1. */
function openAt(s, at, name) {
  const close = s.lastIndexOf(`</${name}>`, at);
  for (let i = s.lastIndexOf(`<${name}`, at); i > close && i >= 0; i = i > 0 ? s.lastIndexOf(`<${name}`, i - 1) : -1) {
    if (/[\s>]/.test(s[i + name.length + 1] ?? "")) return i;
  }
  return -1;
}

/** The addresses an <img> or <source> names: its src (and lazy kinds) and its srcset's, each with the width it says. */
function sourcesOf(tag) {
  const out = [];
  for (const m of tag.matchAll(/\b(?:data-(?:lazy-)?)?(src|srcset|original|orig-file|large-file|full-src)="([^"]+)"/gi)) {
    const v = decode(m[2]);
    if (m[1].toLowerCase() !== "srcset") out.push([v.trim(), 0]);
    else
      for (const part of v.split(/,\s+|,(?=https?:|\/)/)) {
        const [u, d] = part.trim().split(/\s+/);
        if (u) out.push([u, /^\d+w$/.test(d ?? "") ? Number(d.slice(0, -1)) : 0]);
      }
  }
  return out;
}

/** An article's own part of its page: from its headline to its end, or to the first of its rails. */
function articleOf(html) {
  const h1 = html.search(/<h1\b/i);
  const body = h1 >= 0 ? html.slice(h1) : html;
  const ends = [body.search(/<\/article>/i), body.search(RAIL), body.search(/<footer\b/i)].filter((i) => i > 0);
  return ends.length ? body.slice(0, Math.min(...ends)) : body;
}

/**
 * A page's own photos, in their order, each once at its largest: from its
 * headline to its article's end (or the first of its rails), only in its
 * markup (never its data, where the next stories' pictures are), never one
 * that links to another page (a related story's, a shop's), sits in an
 * aside, or is the page's furniture (a logo, an author's face, an icon).
 */
export function pagePhotos(html, base) {
  const body = articleOf(html);
  let page = "";
  try {
    page = canonical(base);
  } catch {}
  const seen = new Map();
  for (const t of body.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    const tag = t[0];
    if (/\b(?:class|id)="[^"]*(?:avatar|author|byline|headshot|logo|icon|sponsor|advert|promo)/i.test(tag)) continue;
    const sides = [...tag.matchAll(/\b(?:width|height)="(\d+)"/gi)].map((m) => Number(m[1]));
    if (sides.length && Math.max(...sides) < 200) continue;
    if (openAt(body, t.index, "aside") >= 0) continue;
    const a = openAt(body, t.index, "a");
    if (a >= 0) {
      const href = decode(body.slice(a, body.indexOf(">", a)).match(/\bhref="([^"]+)"/i)?.[1] ?? "");
      if (href && !href.startsWith("#") && !/\.(jpe?g|png|webp)(\?|$)/i.test(href)) {
        let to = "";
        try {
          to = canonical(new URL(href, base).href);
        } catch {}
        if (to && to !== page) continue;
      }
    }
    for (const [raw, said] of sourcesOf(tag)) {
      let url;
      try {
        url = new URL(raw, base);
      } catch {
        continue;
      }
      if (url.protocol !== "https:") continue;
      const p = photoOf(url.href);
      if (!p) continue;
      const long = Math.max(p.long, said);
      const had = seen.get(p.id);
      if (!had) seen.set(p.id, { ...p, long });
      else if (long > had.long) Object.assign(had, { long, url: p.url });
    }
  }
  return [...seen.values()].filter((p) => !p.long || p.long >= GALLERY_SIDE);
}

/** A piece's photos (above), the plate's picture first; null when its page has none of its own. */
export function galleryOf(a, html, rules = {}) {
  const g = { ...GALLERY, ...rules };
  const own = pagePhotos(html, a.url);
  const lead = a.image ? photoOf(a.image) : null;
  const photos = [...new Set([a.image, ...own.filter((p) => p.id !== lead?.id).map((p) => p.url)].filter(Boolean))].slice(0, g.max);
  return photos.length >= Math.max(2, g.least) ? photos : null;
}

/**
 * Where the books a books piece shows can be had (Marcos, 11 Dec: "when we
 * bring a book article the cover images of the books featured in it (on the
 * post page) have the Amazon link to it"): for each of its photos, Amazon's
 * page for the book on it, keyed by the photo's address as `photos` has it.
 * A page names it between a cover and the next: a link to Amazon, or a shop
 * link through a redirect that carries Amazon's product number (its /dp/
 * part, Cosmopolitan's), or a link wrapped round the cover itself; each
 * comes back as the plain /dp/ page, nobody's tag on it. Failing that, the
 * ISBN the cover's file is named by gives the book's own page, and failing
 * that, the book's line ("Title by Author", a heading or a bold line, before
 * or after its cover, or the cover's own alt text) is searched for among
 * Amazon's books. A photo with none of these (the piece's own picture, a
 * collage) has none; null when none has.
 */
export function bookLinks(html, base, photos = []) {
  return bookShelf(html, base, photos).buy;
}

/**
 * A books piece's shelf (Marcos, 12 Dec, Editor's Picks as the model: "Can
 * we have the book covers be smaller? Like this"): each cover's link
 * (`buy`, bookLinks above) and the book on it (`shelf`): its title and
 * author, from the page's own list of books (its JSON-LD, The New Yorker's)
 * by the cover's file, else from its book's line or its alt text, the same
 * line its link was found by. Either null when no cover has one.
 */
export function bookShelf(html, base, photos = []) {
  const body = articleOf(html);
  const listed = booksListed(html);
  const names = {};
  const want = new Map();
  for (const u of photos) {
    const id = photoOf(u)?.id;
    if (id && !want.has(id)) want.set(id, u);
  }
  // Where each photo first stands in the page's own part.
  const covers = [];
  const placed = new Set();
  for (const t of body.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    for (const [raw] of sourcesOf(t[0])) {
      let id;
      try {
        id = photoOf(new URL(raw, base).href)?.id;
      } catch {}
      const u = id ? want.get(id) : undefined;
      if (!u || placed.has(u)) continue;
      placed.add(u);
      covers.push({ pos: t.index, u, tag: t[0] });
      break;
    }
  }
  const shops = [...body.matchAll(TAG_A)].map((m) => ({ pos: m.index, url: amazonOf(m[0]), words: decode(m[0]).toLowerCase() })).filter((s) => s.url);
  const lines = [];
  for (const m of body.matchAll(/<(h[2-4]|strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const book = bookLine(m[2]);
    if (book) lines.push({ pos: m.index, ...book });
  }
  const nearest = (list, pos) => list.reduce((a, b) => (!a || Math.abs(b.pos - pos) < Math.abs(a.pos - pos) ? b : a), null);
  const search = (book) => `https://www.amazon.com/s?${new URLSearchParams({ k: `${book.title} ${book.author}`, i: "stripbooks" })}`;
  const out = {};
  covers.forEach((c, i) => {
    // A link wrapped round the cover is its own.
    const wrap = openAt(body, c.pos, "a");
    const own = wrap >= 0 ? amazonOf(body.slice(wrap).match(TAG_A)?.[0] ?? "") : null;
    if (own) return void (out[c.u] = own);
    // What the cover says of itself: the ISBN its file is named by (The New Yorker's), else its words, "The book cover of “Title” by Author".
    const isbn = isbnLink(c.u);
    const alt = bookLine(decode(c.tag.match(/\balt="([^"]*)"/i)?.[1] ?? "").replace(COVER_OF, ""));
    const named = listed.get(photoOf(c.u)?.id) ?? listed.get(isbnOf(c.u));
    if (named) names[c.u] = named;
    // Its book's line: the nearest one that is nearer to it than to any other photo (a collage has none).
    const line = nearest(
      lines.filter((l) => nearest(covers, l.pos) === c),
      c.pos,
    );
    if (!line) {
      // A page with no lines to go by: the first link after it, before the next photo. Where books have lines, one without is no book, unless it says it is.
      const after = covers[i + 1]?.pos ?? body.length;
      const next = lines.length ? null : shops.find((s) => s.pos > c.pos && s.pos < after);
      const said = next?.url ?? isbn ?? (alt ? search(alt) : null);
      if (said) out[c.u] = said;
      if (!names[c.u] && alt && said) names[c.u] = { title: alt.title, author: alt.author };
      return;
    }
    // Its book's link: one that names the title, else the nearest one that is nearer to this line than to any other.
    const same = lines.filter((l) => l.title.toLowerCase() === line.title.toLowerCase());
    const gap = (s) => Math.min(...same.map((l) => Math.abs(s.pos - l.pos)));
    const said = shops.filter((s) => line.words.some((w) => s.words.includes(w)) && gap(s) < 12000);
    const theirs = shops.filter((s) => same.includes(nearest(lines, s.pos)));
    const shop = [...(said.length ? said : theirs)].sort((a, b) => gap(a) - gap(b))[0];
    out[c.u] = shop?.url ?? isbn ?? search(line);
    if (!names[c.u]) names[c.u] = { title: line.title, author: line.author };
  });
  return { buy: Object.keys(out).length ? out : null, shelf: Object.keys(names).length ? names : null };
}

/** The ISBN-13 a cover's file is named by, or undefined. */
const isbnOf = (url) => {
  try {
    return new URL(url).pathname.split("/").pop()?.match(/(?<!\d)(97[89]\d{10})(?!\d)/)?.[1];
  } catch {
    return undefined;
  }
};

/**
 * The books a page lists in its own data (JSON-LD, schema.org's Book: The
 * New Yorker's best books, each with its name, its author and its cover),
 * by the cover's photo id and by the ISBN its file is named by.
 */
export function booksListed(html) {
  const out = new Map();
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch {
      continue;
    }
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== "object") return;
      const kind = [o["@type"]].flat();
      const image = [o.image].flat()[0];
      const url = typeof image === "string" ? image : image?.url;
      if (kind.includes("Book") && typeof o.name === "string" && url) {
        const author = [o.author].flat().map((a) => (typeof a === "string" ? a : a?.name)).filter(Boolean).join(", ");
        const book = { title: decode(o.name).trim(), ...(author ? { author: decode(author).trim() } : {}) };
        const id = photoOf(url)?.id;
        if (id && !out.has(id)) out.set(id, book);
        const isbn = isbnOf(url);
        if (isbn && !out.has(isbn)) out.set(isbn, book);
      }
      Object.values(o).forEach(walk);
    };
    walk(data);
  }
  return out;
}

/** "The book cover of", "Cover for" and the like, ahead of a book's line in a cover's alt text. */
const COVER_OF = /^\s*(?:an?\s+|the\s+)?(?:book\s+|front\s+)?(?:cover|jacket)(?:\s+art)?\s+(?:of|for)\s+/i;

/** An <a> tag whole, even with a ">" inside a quoted attribute (Cosmopolitan's aria-labels hold "&lt;em>"). */
const TAG_A = /<a\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

/** Amazon's product number in a page's address: /dp/, /gp/product/ and the older forms. */
const ASIN = /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/asin)\/([A-Z0-9]{10})(?![A-Z0-9])/i;

/** Amazon's page an <a> tag leads to (its own, or a shop redirect carrying the product number), or null. */
export function amazonOf(tag) {
  const attr = (name) => decode(tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] ?? "");
  const said = attr("data-aps-asin") || attr("data-asin");
  if (/^[A-Z0-9]{10}$/i.test(said)) return `https://www.amazon.com/dp/${said.toUpperCase()}`;
  for (const href of [attr("href"), attr("data-href"), attr("data-offer-url")]) {
    let url;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    const host = url.hostname.toLowerCase();
    const amazon = /(^|\.)amazon\.[a-z.]+$/.test(host);
    const asin = url.pathname.match(ASIN)?.[1];
    if (asin && (amazon || /amazon/i.test(tag))) return `https://www.amazon.com/dp/${asin.toUpperCase()}`;
    // Amazon's own short link: where it goes is only known by following it.
    if (/(^|\.)amzn\.(to|eu)$/.test(host)) return url.href;
  }
  return null;
}

/** A book's line, "Title by Author" (or "Title, by Author"): its title, its author and its title's longer words; null when it is not one. */
export function bookLine(inner) {
  const text = decode(inner.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  const m = text.match(/^(?:\d{1,3}[.)]\s+)?[“"']?(.{2,140}?)[”"']?,?\s+by\s+(.{2,80}?)[.:]?$/i);
  if (!m || /^(photo|photograph|illustration|image|courtesy|written|edited)\b/i.test(m[1])) return null;
  const title = m[1].trim();
  const words = (title.toLowerCase().match(/\p{L}{5,}/gu) ?? []).filter((w) => !/^(about|after|novel|their|there|these|those|where|which|while)$/.test(w));
  return { title, author: m[2].trim(), words };
}

/**
 * The news stories' photos (games, film and TV): each of `list`'s stories
 * that `which` names and has none yet gets its page's own, as a magazine
 * piece does (galleryOf), its page read once; a game's update post on Steam,
 * the post's own from Steam's news (feeds.mjs). A trailer or Short is its
 * video, a shoot has its own, and a page that says no keeps its one picture.
 */
export async function withPagePhotos(list, { which = () => true, page = readPage, rules = {}, log = console.log } = {}) {
  const wants = (e) =>
    which(e) && !e.mock && e.url && e.image && (e.photos?.length ?? 0) < 2 && e.franchise !== "shoots" && e.kind !== "trailer" && !/(^|\.)(youtube\.com|youtu\.be)$/i.test(hostOf(e.url));
  const todo = list.filter(wants);
  const found = new Map();
  const steam = new Map();
  const g = { ...GALLERY, ...rules };
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(6, todo.length) }, async () => {
      while (next < todo.length) {
        const e = todo[next++];
        // A game's own update post on Steam: its pictures from Steam's news, the page holds none.
        const posted = await steamPostPhotos(e.url, steam);
        if (posted) {
          const photos = [...new Set([e.image, ...posted].filter(Boolean))].slice(0, g.max);
          if (photos.length >= 2) found.set(e.id, photos);
          continue;
        }
        const html = await page(e.url);
        const photos = html ? galleryOf({ url: e.url, image: e.image }, html, rules) : null;
        if (photos) found.set(e.id, photos);
      }
    }),
  );
  if (todo.length) log(`page photos: ${found.size} of ${todo.length} stories have more than their one picture`);
  return list.map((e) => (found.has(e.id) ? { ...e, photos: found.get(e.id) } : e));
}
const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

/** A piece's own page, read once when it is picked (its words, its photos); "" when the site says no. */
export async function readPage(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    return res.ok ? await res.text() : "";
  } catch {
    return "";
  }
}

async function pagePicture(url, how) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(15000) });
    return res.ok ? pictureIn(await res.text(), url, how) : null;
  } catch {
    return null;
  }
}
async function readChannel(c) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${c.id}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseChannel(await res.text(), c);
}

/**
 * What a title or channel put in the week before it was turned off (`off`)
 * leaves with it, in every run; unless the same name is still on as the
 * other (WIRED's site is off, its channel on: its videos stay).
 */
export function stillOn(rules, kept) {
  const M = rules.magz ?? {};
  const all = [...(M.titles ?? []), ...(M.channels ?? [])];
  const on = new Set(all.filter((t) => !t.off).map((t) => t.name));
  const gone = new Set(all.filter((t) => t.off && !on.has(t.name)).map((t) => t.name));
  return kept.filter((e) => !gone.has(e.source));
}

/**
 * The week's magazine pieces: the ones the week keeps, plus at most `perRun`
 * new ones (up to `perDay` today), `perWeek` in all, newest first. `seen`:
 * last week's, so a Monday never shows Sunday's again.
 */
export async function magzArticles({ rules, date, days, kept = [], seen = [], magazine = readMagazine, picture = pagePicture, channel = readChannel, check = checkVideo, page = readPage, score = null, summarize = null, standfirst = null, log = console.log }) {
  const M = rules.magz;
  if (!M) return kept;
  kept = stillOn(rules, kept);
  const end = Date.parse(`${date}T23:59:59-06:00`);
  const start = Date.parse(`${date}T00:00:00-06:00`) - Math.max(days, 2) * 24 * HOUR;
  // Each day's Featured is that day's own pieces (Stored.added): a day's
  // runs together bring up to perDay, never one an earlier day showed.
  const I = M.ideas ?? {};
  const B = M.books ?? {};
  const G = M.games ?? {};
  const ideaBeats = new Set(I.beats ?? []);
  const isIdea = (e) => ideaBeats.has(e.tags?.[0]) && !e.video;
  // An explainer (below) is in a place of its own, outside the day's perDay.
  const explains = (e) => !!e.tags?.includes("explainer");
  // A favourite's pieces are in places of their own, outside perDay and videosPerDay.
  const favourite = (e) => !!e.tags?.includes("favourite");
  const today = kept.filter((e) => e.added === date && !isMagzShort(e) && !isIdea(e) && !explains(e) && !favourite(e)).length;
  let room = Math.max(0, Math.min(M.perRun, (M.perDay ?? M.perRun) - today));
  const ideasToday = kept.filter((e) => e.added === date && isIdea(e)).length;
  const ideasRoom = Math.max(0, Math.min(I.perRun ?? I.perDay ?? 0, (I.perDay ?? 0) - ideasToday));
  const booksWords = B.words ? new RegExp(B.words, "i") : null;
  // How much a piece is about books: a magazine writing about them (2) before a books site's own (1).
  const bookish = (a) => (a.home.beat === "books" ? 1 : booksWords?.test(`${a.title} ${(a.text ?? "").slice(0, 400)}`) ? 2 : 0);
  const booksToday = kept.filter((e) => e.added === date && !e.video && (e.tags?.[0] === "books" || booksWords?.test(e.title))).length;
  // A magazine writing about video games (`games.words` in its headline or first lines) has places of its own, beside
  // the day's perDay, `games.perDay` a day (Marcos, 15 Dec: "Gq article about video games should've been picked up by
  // updatr": GQ's "The 15 Video Games That Deserve a Remake ASAP" lost GQ's two places to its style pieces).
  const gamesWords = G.words ? new RegExp(G.words, "i") : null;
  const gamey = (a) => !a.video && !!gamesWords?.test(`${a.title} ${(a.text ?? "").slice(0, 400)}`);
  const gamesToday = kept.filter((e) => e.added === date && e.tags?.includes("games")).length;
  const gamesRoom = Math.max(0, (G.perDay ?? 0) - gamesToday);
  const have = new Set([...kept, ...seen].map((e) => e.url));
  const titles = (M.titles ?? []).filter((t) => t.url && !t.off);
  const channels = (M.channels ?? []).filter((c) => !c.off);
  const health = {};
  const per = Math.max(1, M.perTitle ?? 2);

  // The magazines, each its newest first, then taken in turn.
  const shelves = await Promise.all(
    titles.map(async (t) => {
      try {
        const all = await magazine(t);
        let fresh = all
          .filter((a) => (a.image || t.picture) && a.published && Date.parse(a.published) >= start && Date.parse(a.published) <= end && !have.has(a.url))
          .sort((a, b) => b.published.localeCompare(a.published));
        // What the reader favors first (nodes.mjs), then the newest; a fresh piece of a favored kind beats a merely newer one.
        if (score) {
          const pts = new Map(fresh.map((a) => [a, score({ ...a, home: t })]));
          fresh.sort((a, b) => pts.get(b) - pts.get(a) || b.published.localeCompare(a.published));
        }
        // Books first in their own magazine's shelf, then video games (stable: the reader's favor, then the newest, after).
        if (booksWords || gamesWords) {
          const b = new Map(fresh.map((a) => [a, (bookish({ ...a, home: t }) ? 2 : 0) + (gamey(a) ? 1 : 0)]));
          fresh.sort((x, y) => b.get(y) - b.get(x));
        }
        // A site whose feed gives no picture: its page's, for the few the turn can take (and its dek, if longer).
        if (t.picture) {
          const got = [];
          for (const a of fresh.slice(0, 2 * (per + 1))) {
            if (got.length > per) break;
            const p = a.image ? { image: a.image, dek: "" } : await picture(a.url, t.picture);
            if (p?.image) got.push({ ...a, image: p.image, text: p.dek.length > a.text.length ? p.dek : a.text });
          }
          fresh = got;
        }
        health[t.id] = fresh.length;
        return fresh.map((a) => ({ ...a, home: t }));
      } catch (err) {
        health[t.id] = `failed: ${err instanceof Error ? err.message : err}`;
        return [];
      }
    }),
  );
  // Each channel's most watched of the window: its long videos for Featured, its Shorts for the Shorts pages.
  // `lift`: its views over the channel's usual (the median of its feed's, long and Shorts apart).
  // An explainer (Marcos, 10 Dec, of WIRED's "History Professor Debunks The
  // Biggest Capitalism Myths": "This sort of post, I want more of this ...
  // with a summary below it"): an expert's long video that explains, debunks
  // or answers (`explainers.title`), taken before the channel's other long
  // ones, `explainers.perChannel` of a channel and `explainers.perDay` a day,
  // in places of their own; each opens on a summary of what it says (summarize).
  // A channel of nothing else (`explains`: Big Think's talks) has every long
  // video one. They keep: one from the last `explainers.days` still comes in.
  const E = M.explainers ?? {};
  const X = E.title ? new RegExp(E.title, "i") : null;
  const isExplainer = (u, c) => !u.short && (c.explains === true || (!!X && X.test(u.title ?? "")));
  const explainStart = Date.parse(`${date}T00:00:00-06:00`) - Math.max(days, E.days ?? 0) * 24 * HOUR;
  const feeds = [];
  const urlOf = (u) => (u.short ? `https://www.youtube.com/shorts/${u.vid}` : `https://www.youtube.com/watch?v=${u.vid}`);
  const byViews = (a, b) => b.views - a.views || a.vid.localeCompare(b.vid);
  const byLift = (a, b) => b.lift - a.lift || byViews(a, b);
  const uploads = await Promise.all(
    channels.map(async (c) => {
      try {
        const feed = await channel(c);
        feeds.push(feed);
        const usual = (short) => Math.max(1, median(feed.filter((u) => !!u.short === short).map((u) => u.views)));
        const [longs, shorts] = [usual(false), usual(true)];
        const fresh = (u, from) => u.at >= from && u.at <= end && !have.has(urlOf(u)) && (c.only !== "her shoots" || herShoot(u));
        const ups = feed.filter((u) => fresh(u, start));
        const explainers = feed.filter((u) => isExplainer(u, c) && fresh(u, explainStart));
        health[c.id] = ups.length;
        const of = (u) => ({ ...u, home: c, lift: u.views / (u.short ? shorts : longs), explainer: isExplainer(u, c) });
        const longs_ = ups.filter((u) => !u.short && !isExplainer(u, c)).sort(byViews);
        return {
          long: [
            ...explainers.sort(byViews).slice(0, E.perChannel ?? 0),
            ...longs_.slice(0, Math.max(M.perChannel ?? 1, c.first ?? 0)),
          ].map(of),
          short: ups.filter((u) => u.short).sort(byViews).slice(0, M.shortsPerChannel ?? 0).map(of),
        };
      } catch (err) {
        health[c.id] = `failed: ${err instanceof Error ? err.message : err}`;
        return { long: [], short: [] };
      }
    }),
  );
  const videos = uploads.map((u) => u.long);

  // The videos first, the best doing for their channel, up to the day's videosPerDay; then the
  // magazines in turn: one of each, the one shown least this week and last first (then the
  // newest), then the next round; then, if they came up short, more videos.
  const picks = [];
  const shown = new Map();
  for (const e of [...kept, ...seen]) if (isMagz(e) && !e.video) shown.set(e.source, (shown.get(e.source) ?? 0) + 1);
  const least = (a, b) => (shown.get(a.home.name) ?? 0) - (shown.get(b.home.name) ?? 0) || b.published.localeCompare(a.published);
  const todayVideos = kept.filter((e) => e.added === date && e.video && !isMagzShort(e) && !explains(e) && !favourite(e)).length;
  const videoRoom = Math.max(0, Math.min(room, (M.videosPerDay ?? room) - todayVideos));
  // The explainers first, in their own places: the best doing for their channel first.
  const explainerRoom = Math.max(0, (E.perDay ?? 0) - kept.filter((e) => e.added === date && explains(e)).length);
  for (const u of videos.flat().filter((u) => u.explainer).sort(byLift)) {
    if (picks.length >= explainerRoom) break;
    const video = await check(`https://www.youtube.com/watch?v=${u.vid}`);
    if (video && video.kind !== "short") picks.push({ v: u, video });
  }
  // The favourite channels' videos, in places of their own: their most watched first, `first` of each a run.
  const firstOf = new Map();
  for (const u of videos.flat().filter((u) => !u.explainer && u.home.first).sort(byViews)) {
    if ((firstOf.get(u.home.id) ?? 0) >= u.home.first) continue;
    const video = await check(`https://www.youtube.com/watch?v=${u.vid}`);
    if (!video || video.kind === "short") continue;
    picks.push({ v: u, video });
    u.taken = true;
    firstOf.set(u.home.id, (firstOf.get(u.home.id) ?? 0) + 1);
  }
  room += picks.length;
  const vids = videos.flat().filter((u) => !u.explainer && !u.taken).sort(byLift);
  let next = 0;
  const takeVideos = async (upTo) => {
    for (; next < vids.length && picks.length < upTo; next++) {
      const video = await check(`https://www.youtube.com/watch?v=${vids[next].vid}`);
      if (video) picks.push({ v: vids[next], video });
    }
  };
  await takeVideos(Math.min(room, picks.length + videoRoom));
  // A channel's Shorts take no Featured place: only one YouTube plays as a Short. No limit: the Shorts pages run on.
  const shorts = [];
  for (const s of uploads.flatMap((u) => u.short).sort(byLift)) {
    const video = await check(urlOf(s));
    if (video?.kind === "short") shorts.push({ v: s, video, short: true });
  }
  const regular = shelves.filter((s) => s.length && !ideaBeats.has(s[0].home.beat));
  const ideas = shelves.filter((s) => s.length && ideaBeats.has(s[0].home.beat));
  const taken = new Set();
  const take = (a, games = false, first = false) => {
    taken.add(a.url);
    picks.push({ a, ...(games ? { games } : {}), ...(first ? { first } : {}) });
  };
  // A favourite's own places don't count against its perTitle.
  const ofTitle = (id) => picks.filter((p) => p.a?.home.id === id && !p.first).length;
  // The favourite magazines before the books, in places of their own: each its `first` newest a day.
  for (const s of shelves.filter((s) => s.length && s[0].home.first)) {
    const t = s[0].home;
    const had = kept.filter((e) => e.added === date && e.source === t.name && !e.video && e.tags?.includes("favourite")).length;
    for (const a of s.slice(0, Math.max(0, t.first - had))) {
      take(a, false, true);
      room++;
    }
  }
  // Books before the turn: a magazine writing about them first, then the books sites, the newest first.
  const bookRoom = Math.max(0, Math.min(room - picks.length, (B.perDay ?? 0) - booksToday));
  const books = regular
    .flatMap((s) => s.slice(0, per))
    .map((a) => ({ a, b: bookish(a) }))
    .filter((x) => x.b > 0)
    .sort((x, y) => y.b - x.b || least(x.a, y.a));
  let booksTaken = 0;
  for (const { a } of books) {
    if (picks.length >= room || booksTaken >= bookRoom) break;
    if (taken.has(a.url) || ofTitle(a.home.id) >= per) continue;
    take(a);
    booksTaken++;
  }
  // Then the turn: each magazine's next piece not yet taken, the one shown least first.
  for (let round = 0; round < per && picks.length < room; round++) {
    const turn = regular
      .filter((s) => ofTitle(s[0].home.id) < per)
      .map((s) => s.find((a) => !taken.has(a.url)))
      .filter(Boolean)
      .sort(least);
    for (const a of turn) {
      if (picks.length >= room) break;
      take(a);
    }
  }
  await takeVideos(room);
  // Thinking's own places: the ideas titles in the same turn, their own perTitle.
  const perIdea = Math.max(1, I.perTitle ?? per);
  let ideasTaken = 0;
  for (let round = 0; round < perIdea && ideasTaken < ideasRoom; round++) {
    const turn = ideas
      .map((s) => s[round])
      .filter((a) => a && !taken.has(a.url))
      .sort((a, b) => bookish(b) - bookish(a) || least(a, b));
    for (const a of turn) {
      if (ideasTaken >= ideasRoom) break;
      take(a);
      ideasTaken++;
    }
  }

  // Video games' own places: any magazine's piece about them not taken yet, the one shown least first.
  let gamesTaken = 0;
  for (const a of shelves.flat().filter(gamey).sort(least)) {
    if (gamesTaken >= gamesRoom) break;
    if (taken.has(a.url)) continue;
    take(a, true);
    gamesTaken++;
  }

  // Each piece's own page, read once now: its paragraphs when its feed gave a
  // line or two, all its photos (galleryOf). A site that
  // says no keeps its feed's words and its one picture.
  let galleries = 0;
  await Promise.all(
    picks
      .filter((p) => p.a)
      .map(async (p) => {
        const html = await page(p.a.url);
        if (!html) return;
        if (p.a.text.length < THIN) {
          const more = textIn(html);
          if (more.length > p.a.text.length) p.a = { ...p.a, text: more };
        }
        // A books piece: every book's cover (`books.photos` at most), each with its Amazon page (bookLinks).
        const books = bookish(p.a) > 0;
        const photos = galleryOf(p.a, html, books ? { ...M.gallery, max: Math.max(M.gallery?.max ?? GALLERY.max, B.photos ?? 30) } : M.gallery);
        if (photos) {
          galleries++;
          const { buy, shelf } = books ? bookShelf(html, p.a.url, photos) : { buy: null, shelf: null };
          p.a = { ...p.a, photos, ...(buy ? { buy } : {}), ...(shelf ? { shelf } : {}) };
        }
      }),
  );

  const out = [...picks, ...shorts].map((p) => {
    if (p.a) {
      const a = p.a;
      const body = paragraphs(a.text, a.title);
      return {
        id: `mag-${a.home.id}-${slug(a.title)}`,
        franchise: "magz",
        kind: "article",
        status: "out",
        importance: 2,
        title: a.title,
        dek: body.length ? firstSentence(body[0]) : a.title,
        body: body.length ? body : [a.title],
        date: crDay(Date.parse(a.published)),
        added: date,
        tags: [a.home.beat, "magazine", ...(p.games || gamey(a) ? ["games"] : []), ...(a.home.first ? ["favourite"] : [])].filter(Boolean),
        source: a.home.name,
        url: a.url,
        image: a.image,
        ...(a.photos ? { photos: a.photos } : {}),
        ...(a.buy ? { buy: a.buy } : {}),
        ...(a.shelf ? { shelf: a.shelf } : {}),
      };
    }
    const { v, video } = p;
    if (p.short) {
      const words = blurb(v.text.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, " "));
      const entry = {
        id: `mag-${v.home.slug ?? "yt"}-${v.vid.toLowerCase()}`,
        franchise: "magz",
        kind: "article",
        status: "out",
        importance: 1,
        title: shortTitle(v.title),
        dek: `Short from ${v.home.name}'s channel.`,
        body: [...words, `From ${v.home.name}'s channel.`],
        date: crDay(v.at),
        added: date,
        tags: [v.home.beat, "short"].filter(Boolean),
        source: v.home.name,
        url: urlOf(v),
        video,
      };
      if (video.thumb) entry.image = video.thumb;
      return entry;
    }
    const words = blurb(v.text);
    const entry = {
      id: `mag-${v.home.slug ?? "yt"}-${v.vid.toLowerCase()}`,
      franchise: "magz",
      kind: "article",
      status: "out",
      importance: v.views >= 1_000_000 ? 3 : 2,
      title: cleanTitle(v.title),
      dek: `From ${v.home.name}'s channel.`,
      body: [...words, words.length ? `That is ${v.home.name}'s own description of the video.` : `From ${v.home.name}'s channel.`],
      date: crDay(v.at),
      added: date,
      tags: [v.home.beat, "video", v.explainer ? "explainer" : null, v.home.first ? "favourite" : null].filter(Boolean),
      source: v.home.name,
      url: `https://www.youtube.com/watch?v=${v.vid}`,
      video,
    };
    if (video.thumb) entry.image = video.thumb;
    return entry;
  });
  log(
    `magz: ${Object.entries(health)
      .map(([k, n]) => `${k} ${n}`)
      .join(", ")}; ${out.length} added (${ideasTaken} thinking, ${booksTaken} books, ${gamesTaken} video games, ${out.filter((e) => e.video && !isMagzShort(e)).length} videos, ${out.filter(isMagzShort).length} Shorts, ${galleries} galleries); ${kept.length + out.length} this week`,
  );
  // What each of today's long videos says, under it (about.mjs, aboutVideos): from its channel's
  // own description and chapters, read now from the channel's feed; the day's earlier ones too.
  let all = [...out, ...kept];
  if (summarize) {
    const textOf = new Map(feeds.flat().map((u) => [u.vid, u.text]));
    const due = all.filter((e) => e.added === date && e.video && e.video.kind !== "short" && !e.about && textOf.get(e.video.id));
    if (due.length) {
      const told = await summarize(due.map((e) => ({ id: e.id, title: e.title, channel: e.source, text: textOf.get(e.video.id), url: e.url })));
      // Main's line is the summary's first sentence, not whose upload it is.
      const dekOf = (e, about) => (/^(From|Short from) .+ channel\.$/.test(e.dek ?? "") ? firstSentence(about) : e.dek);
      if (told?.size) all = all.map((e) => (told.has(e.id) ? { ...e, about: told.get(e.id), dek: dekOf(e, told.get(e.id)) } : e));
    }
  }
  // perWeek counts Featured's pieces; the Shorts, one a channel a run, aren't counted.
  const featured = new Set(all.filter((e) => !isMagzShort(e)).slice(0, M.perWeek).map((e) => e.id));
  // A standfirst for each of today's new pieces that stays (about.mjs, aboutPieces): its dek is its own first sentence.
  if (standfirst) {
    const due = all.filter((e) => featured.has(e.id) && e.added === date && !e.video && !e.summary && e.body.join(" ").length > 240);
    if (due.length) {
      const told = await standfirst(due.map((e) => ({ id: e.id, title: e.title, source: e.source, text: e.body.join("\n") })));
      if (told?.size) all = all.map((e) => (told.has(e.id) ? { ...e, summary: told.get(e.id) } : e));
    }
  }
  return all.filter((e) => isMagzShort(e) || featured.has(e.id));
}
/**
 * A channel kept to its women's photoshoots (`only: "her shoots"`: Esquire's,
 * Marcos, 9 Dec: "esquire but (just female photoshoots)"): an upload whose
 * title or own description (the channel's boilerplate cut off) says a shoot,
 * and says she more than he. Read from its words alone, so a shoot whose
 * words name no one passes nothing: it errs on leaving one out.
 */
const SHOOT = /\b(photo ?shoots?|shoots?|cover (star|shoot|story|art)|covers?|behind[- ]the[- ]scenes|bts|on set|editorial|pictorial|lingerie|swim(suit|wear)|bikini|suits? up|sexiest woman( alive)?|look ?book|campaign)\b/i;
const SHE = /\b(she|her|hers|herself|woman|women|actress|girls?|lady|ladies|queen|wife|mother|daughter|sister|bride)\b/gi;
const HE = /\b(he|him|his|himself|man|men|actor|guys?|gentlem[ae]n|king|husband|father|dad|son|brother|groom)\b/gi;
export function herShoot(u) {
  const own = (u.text ?? "").split(/\b(SUBSCRIBE|Watch more|ESQUIRE SHOWS|ABOUT ESQUIRE|Follow Esquire)\b/i)[0];
  const words = `${u.title ?? ""}\n${own}`;
  const she = (words.match(SHE) ?? []).length;
  return SHOOT.test(words) && she > 0 && she > (words.match(HE) ?? []).length;
}
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};
