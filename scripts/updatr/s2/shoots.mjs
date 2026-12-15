/**
 * s2 engine: the photoshoots (Marcos, 9 Dec: "Have one section of
 * photoshoots, when user opens, it displays the photos in a vertical
 * gallery. You could include gq Mexico, Marie Claire, Elle, Ella's Mexico,
 * of course maxim specially if they drop a Sydney Sweeney"), on the
 * Photoshoots pages (lib/updatr/issue.ts, shoots).
 *
 * A shoot is a piece whose page carries a set of large photos of its own:
 * `minPhotos` or more, each counted once (one picture is served at many
 * sizes and crops: `photoOf` knows each image service's way of naming one)
 * and taken at its largest. Titles rarely say "shoot", so the pages are
 * read: the newest of each magazine in the window, the ones the rules point
 * at first (`hints`: shoot, cover, editorial, the fashion and celebrity
 * sections), at most `reads` a magazine a run. A piece naming one of
 * `boost` (Sydney Sweeney) goes first, and needs only one photo.
 *
 * Like the magazines' (magz.mjs): never games news, nothing rewritten, each
 * keeps its magazine's own headline and first lines. Marked by their
 * franchise, shoots; their magazine is their `source`; their pictures in
 * `photos`, the first one the plate's.
 */
import { decode, pageText, parseFeed, plain } from "./feeds.mjs";

const HOUR = 3600000;
const CR = 6 * HOUR;
const crDay = (ms) => new Date(ms - CR).toISOString().slice(0, 10);
const UA = "Mozilla/5.0 (compatible; updatr-s2)";

/** One of the photoshoots, not a games story nor a magazine article (edition.mjs keeps them apart). */
export const isShoot = (e) => e.franchise === "shoots";

const slug = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");

const num = (s) => (s ? Number(s) : 0);

/**
 * One picture as the image services name it: `id`, the same for every size
 * and crop of it; `long`, the longer side this address serves (0 when the
 * address doesn't say); `url`, the address to keep (the service's large
 * size where it has one); `tall`, height over width where the address says
 * (its crop or its size), else 0. Null for what is not a photo (icons,
 * logos, trackers).
 */
export function photoOf(raw) {
  const u = decode(raw).replace(/\\\//g, "/");
  if (!/^https:\/\//.test(u)) return null;
  if (/logo|favicon|icon|sprite|avatar|placeholder|pixel|tracking|badge|twitter|facebook|pinterest|whatsapp|newsletter|header-web/i.test(u)) return null;
  if (/\.(svg|gif)(\?|$)/i.test(u)) return null;
  const ratio = (w, h) => (num(w) && num(h) ? num(h) / num(w) : 0);
  // A resizer in front of the picture (Maxim's): /cdn-cgi/image/<options>/<original>
  let m = u.match(/^https:\/\/([^/]+)\/cdn-cgi\/image\/([^/]+)\/(.+)$/);
  if (m) {
    const inner = photoOf(/^https?:/.test(m[3]) ? m[3] : `https://${m[1]}/${m[3]}`);
    if (!inner) return null;
    const w = m[2].match(/width=(\d+)/)?.[1];
    const h = m[2].match(/height=(\d+)/)?.[1];
    return { ...inner, long: Math.max(inner.long, num(w), num(h)), tall: inner.tall || ratio(w, h) };
  }
  // Grupo Expansión (ELLE México, Marie Claire México): dims4/…/crop/WxH…/resize/WxH/…?url=<original>
  m = u.match(/^https:\/\/cdn-\d\.expansion\.mx\/dims4\/.*?resize\/(\d+)x(\d*)!?\/.*?[?&]url=([^&]+)/);
  if (m) {
    const crop = u.match(/crop\/(\d+)x(\d+)/);
    return { id: decodeURIComponent(m[3]), long: Math.max(num(m[1]), num(m[2])), url: u, tall: ratio(m[1], m[2]) || (crop ? ratio(crop[1], crop[2]) : 0) };
  }
  // Hearst (ELLE): hips.hearstapps.com/<bucket>/images/<file>?crop=<w>xw:<h>xh…&resize=…
  m = u.match(/^(https:\/\/hips\.hearstapps\.com\/[^?]+\.(?:jpe?g|png|webp))(\?.*)?$/i);
  if (m) return { id: m[1], long: 1600, url: `${m[1]}?resize=1600:*`, tall: 0 };
  // Condé Nast (GQ México): media.<site>/photos/<id>/<ratio>/<transform>/<file>
  m = u.match(/^(https:\/\/media\.[^/]+\/photos\/[0-9a-f]+)\/([^/]+)\/([^/]+)\/([^/?]+)/i);
  if (m) {
    const r = m[2].match(/^(\d+):(\d+)$/);
    return { id: m[1], long: 1600, url: `${m[1]}/master/w_1600,c_limit/${m[4]}`, tall: r ? ratio(r[1], r[2]) : 0 };
  }
  // Future (Marie Claire): cdn.mos.cms.futurecdn.net/v2/t:…,cw:W,ch:H,…/<id>.<ext>, or /<id>[-<w>-80].<ext>
  m = u.match(/^https:\/\/cdn\.mos\.cms\.futurecdn\.net\/v2\/([^/]+)\/([A-Za-z0-9]+)\.(jpe?g|png|webp)/i);
  if (m) {
    const cw = m[1].match(/cw:(\d+)/)?.[1];
    const ch = m[1].match(/ch:(\d+)/)?.[1];
    return { id: m[2], long: 1600, url: `https://cdn.mos.cms.futurecdn.net/${m[2]}-1600-80.${m[3]}`, tall: ratio(cw, ch) };
  }
  m = u.match(/^https:\/\/cdn\.mos\.cms\.futurecdn\.net\/([A-Za-z0-9]+)(?:-(\d+)-\d+)?\.(jpe?g|png|webp)/i);
  if (m) return { id: m[1], long: 1600, url: `https://cdn.mos.cms.futurecdn.net/${m[1]}-1600-80.${m[3]}`, tall: 0 };
  // WordPress (Maxim): …/wp-content/uploads/…/<file>[-WxH].<ext> (the original without the size)
  m = u.match(/^(https:\/\/[^?]+\/wp-content\/uploads\/[^?]+?)(-scaled)?(?:-(\d+)x(\d+))?\.(jpe?g|png|webp)(\?.*)?$/i);
  if (m) {
    if (m[3] && Math.max(num(m[3]), num(m[4])) < 300) return null;
    return { id: m[1], long: 1600, url: `${m[1]}${m[2] ?? ""}.${m[5]}`, tall: ratio(m[3], m[4]) };
  }
  // Substack (a16z's): substackcdn.com/image/fetch/<options, w_N>/<the original, encoded>
  m = u.match(/^https:\/\/substackcdn\.com\/image\/fetch\/([^/]+)\/(https?%3A%2F%2F.+)$/i);
  if (m) return { id: decodeURIComponent(m[2]), long: num(m[1].match(/(?:^|,)w_(\d+)/)?.[1]), url: u, tall: 0 };
  // imgix (Bustle's: W Magazine): <host>/<path>.<ext>?w=…&h=…&fit=crop… (the whole picture, 1200 wide, as its feed gives it)
  m = u.match(/^(https:\/\/[^/?]*imgix[^/?]*\/[^?]+?\.(?:jpe?g|png|webp))(\?.*)?$/i);
  if (m) return { id: m[1], long: 1200, url: `${m[1]}?w=1200&fit=max`, tall: 0 };
  // YouTube's stills of one video (i.ytimg.com/vi/<id>/hqdefault.jpg, sddefault, maxresdefault, the webp
  // ones): one picture, each size its own name (Marcos, 15 Dec: "why do I still see so many repeated posts?",
  // Outbound's story had its video's still three times). The numbered frames (1.jpg…) are other pictures.
  m = u.match(/^https:\/\/i\d?\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\/([a-z0-9]+?)(?:_live)?\.(?:jpe?g|webp)(?:\?.*)?$/i);
  if (m) {
    const long = { maxresdefault: 1280, hq720: 1280, sddefault: 640, hqdefault: 480, mqdefault: 320, default: 120 }[m[2].toLowerCase()];
    return { id: long ? `https://i.ytimg.com/vi/${m[1]}` : `https://i.ytimg.com/vi/${m[1]}/${m[2]}`, long: long ?? 0, url: u, tall: 0 };
  }
  if (!/\.(jpe?g|png|webp)(\?|$)/i.test(u)) return null;
  // The rest: one picture whatever its host is called (www. or not, VGC names
  // it both ways on one page)...
  const bare = u.replace(/\?.*$/, "").replace(/^https:\/\/www\./i, "https://");
  // ...and WordPress's sized copies where its uploads folder is named
  // otherwise (Xbox Wire's /sites/2/…, VGC's /files/…): <file>-WxH.<ext> is
  // <file>.<ext> at that size, each size its own address in the page's
  // srcset (Marcos, 12 Dec, Forza Horizon 6's Racers Paradise: "Some posts
  // are repeating images a lot": two pictures, at six sizes each, made
  // twelve). Kept at the largest size the page names, never the original
  // blind: a press kit's original can be tens of megabytes.
  m = bare.match(/^(.+?)(-scaled)?-(\d{2,4})x(\d{2,4})(\.(?:jpe?g|png|webp))$/i);
  if (m) {
    if (Math.max(num(m[3]), num(m[4])) < 300) return null;
    return { id: `${m[1]}${m[5]}`, long: Math.max(num(m[3]), num(m[4])), url: u, tall: ratio(m[3], m[4]) };
  }
  m = u.match(/[?&](?:w|width)=(\d+)/);
  return { id: bare, long: num(m?.[1]), url: u, tall: 0 };
}

/**
 * A page's own photos, in their order, each once at its largest: from the
 * headline down (what comes before it is the site's header and menus),
 * named in the page's markup or its data. `common`: pictures the run saw on
 * another page of the same magazine (its rails), left out.
 */
export function photosIn(html, { common = new Set(), min = 800 } = {}) {
  const h1 = html.search(/<h1\b/i);
  const body = h1 > 0 ? html.slice(h1) : html;
  const og = html.match(/property=["']og:image["'][^>]*content=["']([^"']+)/i)?.[1] ?? html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i)?.[1];
  const seen = new Map();
  const order = [];
  const take = (raw, lead = false) => {
    const p = photoOf(raw);
    if (!p || common.has(p.id)) return;
    const had = seen.get(p.id);
    if (!had) {
      seen.set(p.id, { ...p, lead });
      order.push(p.id);
    } else {
      if (p.long > had.long) Object.assign(had, { long: p.long, url: p.url });
      if (!had.tall && p.tall) had.tall = p.tall;
    }
  };
  if (og) take(og, true);
  for (const m of body.matchAll(/https?:\\?\/\\?\/[^"'\s<>()]+?\.(?:jpe?g|png|webp)(?:\?[^"'\s<>)]*)?/gi)) take(m[0]);
  for (const m of body.matchAll(/https:\/\/cdn-\d\.expansion\.mx\/dims4\/[^"'\s<>]+/g)) take(m[0]);
  return order.map((id) => seen.get(id)).filter((p) => p.lead || !p.long || p.long >= min);
}

/**
 * A set of photos that reads as a shoot: people are shot upright, so most of
 * the ones whose shape the address gives are taller than wide; a shopping
 * page's square packshots and a watch's wide ones are not.
 */
export function shootLike(photos, { min = 5, upright = 0.6 } = {}) {
  if (photos.length < min) return false;
  const known = photos.filter((p) => p.tall);
  if (known.length < Math.min(3, photos.length)) return true;
  return known.filter((p) => p.tall >= 1.15).length / known.length >= upright;
}

async function get(url, ms = 15000) {
  return fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(ms) });
}
async function readMagazine(t) {
  const res = await get(t.url, 20000);
  if (!res.ok) throw new Error(`${res.status}`);
  return parseFeed(await res.text(), { id: t.id, name: t.name, part: "shoots" });
}
async function readPage(url) {
  try {
    const res = await get(url);
    return res.ok ? await res.text() : "";
  } catch {
    return "";
  }
}

/** Paragraphs of the piece's first words, up to three. */
function paragraphs(text, title) {
  return text
    .split("\n")
    .map((p) => p.trim())
    .filter((p) => p.length > 40 && p !== title)
    .slice(0, 3);
}
const firstSentence = (p) => {
  const m = p.match(/^(.{40,180}?[.!?])(\s|$)/);
  return (m ? m[1] : p.length > 140 ? `${p.slice(0, p.lastIndexOf(" ", 137))}…` : p).trim();
};

/**
 * The day's photoshoots: the ones the week keeps, plus up to `perRun` new
 * ones (`perDay` a day), never one the week or last week (`seen`) showed.
 */
export async function shootPieces({ rules, date, days, kept = [], seen = [], magazine = readMagazine, page = readPage, text = pageText, log = console.log }) {
  const S = rules.shoots;
  if (!S) return kept;
  const gone = new Set((S.titles ?? []).filter((t) => t.off).map((t) => t.name));
  kept = kept.filter((e) => !gone.has(e.source));
  const end = Date.parse(`${date}T23:59:59-06:00`);
  const start = Date.parse(`${date}T00:00:00-06:00`) - Math.max(days, S.days ?? 3) * 24 * HOUR;
  const today = kept.filter((e) => e.added === date).length;
  const room = Math.max(0, Math.min(S.perRun, (S.perDay ?? S.perRun) - today));
  const have = new Set([...kept, ...seen].map((e) => e.url));
  const hint = new RegExp(S.hints ?? "shoot|cover|editorial", "i");
  const skip = S.skip ? new RegExp(S.skip, "i") : null;
  const boost = (S.boost ?? []).map((b) => b.toLowerCase());
  const boosted = (a) => boost.some((b) => `${a.title} ${a.text}`.toLowerCase().includes(b));
  const titles = (S.titles ?? []).filter((t) => t.url && !t.off);
  const health = {};
  if (!room) {
    log(`shoots: today has its ${today}; none read`);
    return kept;
  }

  const shelves = await Promise.all(
    titles.map(async (t) => {
      try {
        const all = (await magazine(t)).filter((a) => a.published && Date.parse(a.published) >= start && Date.parse(a.published) <= end && !have.has(a.url) && !(skip && !boosted(a) && skip.test(`${a.title} ${a.url}`)));
        // The pieces to read: the boosted, then the hinted, then the rest, newest first in each.
        const rank = (a) => (boosted(a) ? 0 : hint.test(`${a.title} ${a.url}`) ? 1 : 2);
        const order = all.sort((a, b) => rank(a) - rank(b) || b.published.localeCompare(a.published)).slice(0, S.reads ?? 8);
        const pages = await Promise.all(order.map(async (a) => ({ a, html: await page(a.url) })));
        // A picture on two of the magazine's pages is its rails' or its furniture's, not a shoot's.
        const count = new Map();
        for (const p of pages) for (const ph of photosIn(p.html)) count.set(ph.id, (count.get(ph.id) ?? 0) + 1);
        const common = new Set([...count].filter(([, n]) => n > 1).map(([id]) => id));
        const shoots = pages
          .map(({ a, html }) => ({ a: { ...a, home: t }, photos: photosIn(html, { common, min: S.minSide ?? 800 }).slice(0, S.maxPhotos ?? 24), html }))
          .filter((s) => (boosted(s.a) ? s.photos.length >= 1 : shootLike(s.photos, { min: S.minPhotos ?? 5, upright: S.upright ?? 0.6 })));
        health[t.id] = `${shoots.length}/${pages.length}`;
        return shoots;
      } catch (err) {
        health[t.id] = `failed: ${err instanceof Error ? err.message : err}`;
        return [];
      }
    }),
  );

  // Boosted first; then in turn, one of each magazine, the newest magazine first.
  const picks = [];
  const all = shelves.flat();
  for (const s of all.filter((s) => boosted(s.a))) if (picks.length < room) picks.push(s);
  const per = Math.max(1, S.perTitle ?? 1);
  for (let round = 0; round < per && picks.length < room; round++) {
    const turn = shelves
      .map((sh) => sh.filter((s) => !picks.includes(s))[0])
      .filter(Boolean)
      .sort((a, b) => b.a.published.localeCompare(a.a.published));
    for (const s of turn) if (picks.length < room) picks.push(s);
  }

  const out = await Promise.all(
    picks.map(async ({ a, photos, html }) => {
      let words = a.text ?? "";
      if (words.length < 300) {
        const body = html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? html;
        const paras = [...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plain(m[1]).replace(/\n/g, " ")).filter((p) => p.length > 60);
        words = paras.join("\n") || (await text(a.url)) || words;
      }
      const body = paragraphs(words, a.title);
      return {
        id: `ps-${a.home.id}-${slug(a.title)}`,
        franchise: "shoots",
        kind: "shoot",
        status: "out",
        importance: boosted(a) ? 3 : 2,
        title: a.title,
        dek: body.length ? firstSentence(body[0]) : a.title,
        body: body.length ? body : [a.title],
        date: crDay(Date.parse(a.published)),
        added: date,
        tags: [a.home.beat, "photoshoot"].filter(Boolean),
        source: a.home.name,
        url: a.url,
        image: photos[0].url,
        photos: photos.map((p) => p.url),
      };
    }),
  );
  log(
    `shoots: ${Object.entries(health)
      .map(([k, n]) => `${k} ${n}`)
      .join(", ")}; ${out.length} added (${out.map((e) => `${e.source} ${e.photos.length}`).join(", ")}); ${kept.length + out.length} this week`,
  );
  return [...out, ...kept].slice(0, S.perWeek ?? 35);
}
