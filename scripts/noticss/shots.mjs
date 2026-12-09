/**
 * Noticss: a photo for every storyline and every note.
 *
 * First the one the source page offers for sharing (og:image or
 * twitter:image), credited to the outlet. Where a storyline or a note has
 * none, a matching photo is searched for: freely licensed ones, through
 * Openverse (which gathers Wikimedia Commons, Flickr and others) and then
 * Wikimedia Commons itself, with the storyline's `imageQuery` (a few English
 * words the brief writes for it), then its tags, then its lens. Those are
 * marked as archive photos and credited to their author, source and licence.
 * One search gives a storyline its photo and its notes theirs, all different.
 *
 * Photos are linked, not copied: the repository is public and editions arrive
 * twice a day, so copying them would make it grow without end. Each link is
 * checked to answer with an image before it is kept.
 *
 * At the size a phone shows (1.2.7): a WordPress site's share image is often
 * the original upload (a phone's 2 MB photo), so its own smaller rendition is
 * linked instead, the widest up to 1280 px that the article page lists; when
 * the page lists none, the sizes WordPress makes of every upload (1024 and
 * 768 px), named from the original's own width and height.
 */

const UA = "Mozilla/5.0 (compatible; Noticss/1.0; +https://magi0s.vercel.app/kit/noticss)";

async function get(url, init = {}) {
  return fetch(url, { redirect: "follow", signal: AbortSignal.timeout(12000), ...init, headers: { "user-agent": UA, ...(init.headers || {}) } });
}

const META = /<meta\s[^>]*>/gi;
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[2] ?? m[3]) : null;
};
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/").replace(/&#47;/g, "/");

/** The share image a page declares, as an absolute URL, or null. */
export async function shareImage(pageUrl) {
  try {
    const res = await get(pageUrl, { headers: { accept: "text/html" } });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 400_000);
    let found = null;
    for (const tag of html.match(META) ?? []) {
      const key = (attr(tag, "property") || attr(tag, "name") || "").toLowerCase();
      const content = attr(tag, "content");
      if (!content) continue;
      if (key === "og:image" || key === "og:image:secure_url") {
        found = content;
        break;
      }
      if (!found && (key === "twitter:image" || key === "twitter:image:src")) found = content;
    }
    if (!found) return null;
    const abs = new URL(decode(found.trim()), res.url || pageUrl).href;
    if (!abs.startsWith("https://")) return null;
    const small = wpRendition(abs, html);
    if (small && (await isImage(small))) return small;
    if (!(await isImage(abs))) return null;
    return (await wpSized(abs)) ?? abs;
  } catch {
    return null;
  }
}

/* ---------- the size a phone shows ---------- */

/** The widest a photo needs to be (a phone's screen is about 1200 px across), and the narrowest worth taking. */
const MAX_W = 1280;
const MIN_W = 640;
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True for a WordPress upload as uploaded (not one of its renditions, <name>-<w>x<h>.<ext>). */
const wpOriginal = (url) => /\/wp-content\/uploads\//.test(url) && !/-\d+x\d+\.(jpe?g|png|webp|gif)(\.webp)?(\?.*)?$/i.test(url);

/**
 * WordPress keeps smaller renditions of every upload, named
 * <name>-<width>x<height>.<ext>, and an article page lists them (srcset). The
 * widest of them up to MAX_W, or null.
 */
export function wpRendition(url, html) {
  if (!wpOriginal(url)) return null;
  const clean = url.split(/[?#]/)[0];
  const m = clean.match(/^(.*\/wp-content\/uploads\/(?:.*\/)?)([^/]+?)(-scaled)?(\.(?:jpe?g|png|webp|gif))(\.webp)?$/i);
  if (!m) return null;
  const [, dir, name, , ext] = m;
  let best = null;
  for (const x of html.matchAll(new RegExp(`${esc(name)}-(\\d+)x(\\d+)${esc(ext)}(\\.webp)?`, "gi"))) {
    const w = Number(x[1]);
    if (w >= MIN_W && w <= MAX_W && (!best || w > best.w)) best = { w, h: Number(x[2]), webp: x[3] ?? "" };
  }
  return best ? `${dir}${name}-${best.w}x${best.h}${ext}${best.webp}` : null;
}

/**
 * When the page lists no rendition: WordPress makes the same sizes of every
 * upload, "large" (to fit 1024 × 1024) and "medium_large" (768 wide), named
 * from the original's width and height, which its first bytes give. Each
 * guess is checked to answer with an image; rounding may differ by a pixel.
 */
export async function wpSized(url) {
  if (!wpOriginal(url)) return null;
  const m = url.split(/[?#]/)[0].match(/^(.*\/wp-content\/uploads\/(?:.*\/)?[^/]+?)(-scaled)?(\.(?:jpe?g|png|webp|gif))(\.webp)?$/i);
  if (!m) return null;
  const [, base, , ext, webp = ""] = m;
  const size = await dimensions(url);
  if (!size) return null;
  const { w, h } = size;
  const fits = [];
  const large = Math.min(1, 1024 / w, 1024 / h);
  if (large < 1) fits.push([Math.round(w * large), Math.round(h * large)]);
  if (w > 768) fits.push([768, Math.round((h * 768) / w)]);
  for (const [fw, fh] of fits) {
    if (fw < MIN_W && fh < MIN_W) continue;
    for (const d of [0, -1, 1]) {
      const wide = w >= h;
      const cw = wide ? fw : fw + d;
      const ch = wide ? fh + d : fh;
      const guess = `${base}-${cw}x${ch}${ext}${webp}`;
      if (await isImage(guess)) return guess;
    }
  }
  return null;
}

/** A photo's width and height, read from its first 256 KB (a phone's JPEG can carry that much before its size), or null. */
async function dimensions(url) {
  try {
    const res = await get(url, { headers: { range: "bytes=0-262143" } });
    if (!res.ok && res.status !== 206) return null;
    const reader = res.body.getReader();
    const parts = [];
    let got = 0;
    while (got < 262144) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
    }
    reader.cancel().catch(() => {});
    return sizeOf(Buffer.concat(parts));
  } catch {
    return null;
  }
}

export function sizeOf(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length > 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") {
      const n = b.readUInt32LE(21);
      return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 };
    }
    if (kind === "VP8X") return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
    return null;
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1];
      if (marker === 0xff) {
        i++;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

/**
 * For editions already made: each WordPress original swapped for its rendition
 * (read again from the page it came from: a note's own, or for a storyline's
 * photo, each of its notes' pages until one lists it).
 */
export async function shrinkShots(subjects) {
  const pages = new Map();
  const htmlOf = async (u) => {
    if (!pages.has(u))
      pages.set(
        u,
        get(u, { headers: { accept: "text/html" } })
          .then((r) => (r.ok ? r.text() : ""))
          .then((t) => t.slice(0, 600_000))
          .catch(() => ""),
      );
    return pages.get(u);
  };
  let shrunk = 0;
  const smaller = async (img, urls) => {
    if (!img?.url || !wpOriginal(img.url)) return img;
    for (const u of urls) {
      if (!u) continue;
      const small = wpRendition(img.url, await htmlOf(u));
      if (small && (await isImage(small))) {
        shrunk++;
        return { ...img, url: small, color: img.color === img.url ? small : img.color };
      }
    }
    const sized = await wpSized(img.url);
    if (!sized) return img;
    shrunk++;
    return { ...img, url: sized, color: img.color === img.url ? sized : img.color };
  };
  const out = await pool(subjects, 4, async (s) => {
    const urls = s.snippets.map((n) => n.source?.url);
    const image = await smaller(s.image, urls);
    const snippets = [];
    for (const n of s.snippets) snippets.push({ ...n, image: await smaller(n.image, [n.source?.url]) });
    return { ...s, image, snippets };
  });
  return { subjects: out, shrunk };
}

async function isImage(url) {
  try {
    let res = await get(url, { method: "HEAD" });
    if (!res.ok || !res.headers.get("content-type")) res = await get(url, { headers: { range: "bytes=0-1023" } });
    const type = res.headers.get("content-type") || "";
    return (res.ok || res.status === 206) && type.startsWith("image/") && !type.includes("svg");
  } catch {
    return false;
  }
}

/** Runs `fn` over `items`, `n` at a time. */
async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

const picture = (url, alt, outlet) => ({ url, color: url, alt, credit: outlet || null });

/* ---------- searched photos ---------- */

const LICENSES = {
  by: "CC BY",
  "by-sa": "CC BY-SA",
  "by-nd": "CC BY-ND",
  "by-nc": "CC BY-NC",
  "by-nc-sa": "CC BY-NC-SA",
  "by-nc-nd": "CC BY-NC-ND",
  cc0: "CC0",
  pdm: "dominio público",
};

/** A lens's own scenes, the last queries when nothing closer matches (several, so its notes differ). */
const LENS_QUERY = {
  negocios: ["San Jose Costa Rica city", "business meeting office", "shopping street shops", "cargo port containers"],
  mundo: ["stock exchange trading floor", "Frankfurt skyline banks", "Wall Street New York", "corporate office towers"],
  politica: ["Costa Rica Legislative Assembly", "parliament chamber session", "San Jose Costa Rica government", "ballot box voting"],
  economia: ["Costa Rica colon banknotes", "central bank building", "coins money", "market stall prices"],
  geopolitica: ["United Nations General Assembly", "world leaders summit", "national flags", "European Parliament Strasbourg"],
  construccion: ["building construction site", "concrete formwork", "construction crane city", "housing construction workers"],
  tecnologia: ["data center servers", "smartphone in hand", "circuit board chip", "laptop computer desk"],
  buenas: ["Costa Rica rainforest", "sea turtle beach", "scientist laboratory", "children school classroom"],
};

/** A shorter, broader version of a query: its last two words ("Spanish general election ballot box" gives "ballot box"). */
const broader = (q) => {
  const words = (q || "").trim().split(/\s+/);
  return words.length > 2 ? words.slice(-2).join(" ") : null;
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Wikimedia's own 1280 px rendition rather than a 4000 px original. */
function rendition(url, width) {
  const clean = url.split(/[?#]/)[0];
  const m = clean.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/);
  if (m && width > 1280 && /\.(jpe?g|png)$/i.test(m[3])) return `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${m[3]}/1280px-${m[3]}`;
  return clean;
}

const strip = (html) => (html || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

/** Openverse: freely licensed photos from Wikimedia Commons, Flickr and others. */
async function openverse(query, n) {
  try {
    const u = new URL("https://api.openverse.org/v1/images/");
    u.searchParams.set("q", query);
    u.searchParams.set("page_size", String(n));
    u.searchParams.set("mature", "false");
    const res = await get(u.href, { headers: { accept: "application/json" } });
    if (!res.ok) {
      console.warn(`photos: openverse ${res.status} for "${query}"`);
      return [];
    }
    const data = await res.json();
    return (data.results ?? [])
      .filter((r) => r.url && (r.width == null || r.width >= 640) && (r.height == null || r.height >= 400) && r.filetype !== "svg" && !/\.svg$/i.test(r.url))
      .map((r) => ({
        url: rendition(r.url, r.width),
        w: r.width ?? null,
        credit: [strip(r.creator), r.provider === "wikimedia" ? "Wikimedia Commons" : r.source || r.provider, LICENSES[r.license] ?? String(r.license || "").toUpperCase()]
          .filter(Boolean)
          .join(" · "),
      }));
  } catch {
    return [];
  }
}

/** Wikimedia Commons' own search, when Openverse has nothing. */
async function commons(query, n) {
  try {
    const u = new URL("https://commons.wikimedia.org/w/api.php");
    for (const [k, v] of Object.entries({ action: "query", format: "json", generator: "search", gsrsearch: `${query} filetype:bitmap`, gsrnamespace: "6", gsrlimit: String(n), prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280" }))
      u.searchParams.set(k, v);
    const res = await get(u.href, { headers: { accept: "application/json" } });
    if (!res.ok) {
      console.warn(`photos: commons ${res.status} for "${query}"`);
      return [];
    }
    const pages = Object.values((await res.json()).query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    return pages
      .map((p) => p.imageinfo?.[0])
      .filter((i) => i && /^image\/(jpeg|png|webp)$/.test(i.mime) && i.width >= 640 && i.height >= 400)
      .map((i) => ({
        url: i.thumburl || i.url,
        w: i.width,
        credit: [strip(i.extmetadata?.Artist?.value), "Wikimedia Commons", strip(i.extmetadata?.LicenseShortName?.value)].filter(Boolean).join(" · "),
      }));
  } catch {
    return [];
  }
}

/** Photos matching a query: Openverse, and Wikimedia Commons too when that is not enough. HD ones (1200 px
 * across or more, where the size is known) first, in random order, so the same story doesn't always get the
 * same photo (Marcos, 9 Dec: "randomly select an HD photo"). */
async function search(query, n) {
  await pause(350); // gentle on the free APIs
  const found = await openverse(query, n);
  const all = found.length >= n / 2 ? found : [...found, ...(await commons(query, n))];
  const hd = all.filter((h) => h.w == null || h.w >= 1200);
  return [...shuffle(hd), ...shuffle(all.filter((h) => !hd.includes(h)))];
}
const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/**
 * Topics with a photo of their own, searched before anything else when a story has no photo of its own (Marcos,
 * 9 Dec: "Talks about ai? Put an envidia thing. Talks about tesla out elon, new article about the finals, put a
 * finals game image."). Tested on the storyline's title, synopsis, tags and headlines.
 */
const TOPICS = [
  {
    name: "ai",
    test: (t) => /\b(IA|AI|LLMs?|GPUs?)\b/.test(t) || /inteligencia artificial|artificial intelligence|OpenAI|ChatGPT|Anthropic|\bClaude\b|\bGemini\b|\bchatbots?\b|\bNvidia\b/i.test(t),
    queries: ["NVIDIA GPU", "NVIDIA graphics card", "Jensen Huang NVIDIA", "NVIDIA headquarters Santa Clara", "NVIDIA DGX"],
  },
  { name: "tesla", test: (t) => /\bTesla\b|\bMusk\b/.test(t), queries: ["Elon Musk", "Elon Musk Tesla"] },
  { name: "finals", test: (t) => /THE FINALS|Embark Studios|\bThe Finals\b[^.]*\b(juego|videojuego|shooter|game|temporada|season|Embark)\b/i.test(t), steam: 2073850, credit: "Embark Studios · Steam" },
];
const topicsOf = (s) => {
  const text = [s.title, s.synopsis, ...(s.snippets ?? []).flatMap((n) => [n.headline, ...(n.tags ?? [])])].filter(Boolean).join(" · ");
  return TOPICS.filter((t) => t.test(text));
};

/** A game's own screenshots on its Steam page (1920 px across), for a story about it. */
const steamCache = new Map();
async function steam(app, credit) {
  if (!steamCache.has(app))
    steamCache.set(
      app,
      get(`https://store.steampowered.com/api/appdetails?appids=${app}&l=english`, { headers: { accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => (d?.[app]?.data?.screenshots ?? []).map((x) => ({ url: x.path_full.split("?")[0], w: 1920, credit })))
        .catch(() => []),
    );
  return shuffle(await steamCache.get(app));
}
/** The photos a topic offers: its game's screenshots, or its queries' search. */
async function topicHits(topic, n) {
  if (topic.steam) return steam(topic.steam, topic.credit);
  const out = [];
  for (const q of shuffle(topic.queries)) {
    if (out.length >= n) break;
    out.push(...(await search(q, Math.min(20, n + 6))));
  }
  return out;
}

const archive = (hit, alt) => ({ url: hit.url, color: hit.url, alt, credit: `Archivo · ${hit.credit}`, stock: true });

/**
 * Searched photos for whatever is still without one: the storyline first,
 * then each of its notes, every photo different within the edition.
 */
async function fillSearched(subjects, used) {
  let searched = 0;
  const out = [];
  for (const s of subjects) {
    // A photo for every picture still missing one, and a stand-in for every outlet's photo (it may stop loading
    // later: the app swaps to it). Archive photos already found are steady and get none.
    const lacking = (s.image ? 0 : 1) + s.snippets.filter((n) => !n.image).length;
    const spare = [s.image, ...s.snippets.map((n) => n.image)].filter((im) => im && !im.stock && !im.backup).length;
    const want = lacking + spare;
    if (!want) {
      out.push(s);
      continue;
    }
    const tags = [...new Set(s.snippets.flatMap((n) => n.tags ?? []))].slice(0, 4).join(" ");
    const queries = [s.imageQuery, broader(s.imageQuery), tags, ...(LENS_QUERY[s.category] ?? [])].filter((q) => q && q.trim());
    const hits = [];
    const take = async (list) => {
      for (const h of list) {
        if (hits.length >= want) break;
        if (used.has(h.url) || hits.some((x) => x.url === h.url)) continue;
        if (await isImage(h.url)) hits.push(h);
      }
    };
    // The story's topic first (AI, Tesla, THE FINALS), then its own query, then broader ones.
    for (const t of topicsOf(s)) if (hits.length < want) await take(await topicHits(t, want));
    for (const q of queries) {
      if (hits.length >= want) break;
      await take(await search(q, Math.min(20, want + 10)));
    }
    hits.forEach((h) => used.add(h.url));
    searched += hits.length;
    let k = 0;
    const next = () => hits[k++] ?? null;
    const fill = (im, alt) => {
      if (!im) {
        const h = next();
        return h ? archive(h, alt) : null;
      }
      if (im.stock || im.backup) return im;
      const h = next();
      return h ? { ...im, backup: { url: h.url, credit: archive(h, alt).credit } } : im;
    };
    // Missing pictures are served first, stand-ins after.
    const image = s.image ? s.image : fill(null, s.title);
    const notes = s.snippets.map((n) => (n.image ? n : { ...n, image: fill(null, n.headline) }));
    out.push({ ...s, image: fill(image, s.title), snippets: notes.map((n) => ({ ...n, image: fill(n.image, n.headline) })) });
  }
  return { subjects: out, searched };
}

/**
 * Fills `image` on every storyline (from the first of its notes whose page has
 * one) and on the notes whose own page shows a different photo.
 */
export async function attachShots(subjects) {
  const pages = new Map();
  for (const s of subjects) for (const n of s.snippets) if (n.source.url) pages.set(n.source.url, null);
  const urls = [...pages.keys()];
  const images = await pool(urls, 6, shareImage);
  // A site's default share card (its logo on a colour) is not a photo: drop an
  // image that three or more pages share, or whose name says what it is.
  const uses = new Map();
  for (const im of images) if (im) uses.set(im, (uses.get(im) ?? 0) + 1);
  const generic = (im) => !im || uses.get(im) >= 3 || /logo|favicon|placeholder|default[-_]?(share|image|og)|\/shares?\//i.test(im);
  urls.forEach((u, i) => pages.set(u, generic(images[i]) ? null : images[i]));
  let found = 0;
  const withShares = subjects.map((s) => {
    const own = s.snippets.find((n) => n.source.url && pages.get(n.source.url));
    const lead = own ? picture(pages.get(own.source.url), s.title, own.source.name) : null;
    if (lead) found++;
    return {
      ...s,
      image: s.image ?? lead,
      snippets: s.snippets.map((n) => {
        const img = n.source.url ? pages.get(n.source.url) : null;
        return { ...n, image: n.image ?? (img && img !== lead?.url ? picture(img, n.headline, n.source.name) : null) };
      }),
    };
  });
  // Then a matching photo for every storyline and note still without one.
  const used = new Set([...pages.values()].filter(Boolean));
  const { subjects: out, searched } = await fillSearched(withShares, used);
  const notes = out.reduce((n, s) => n + s.snippets.length, 0);
  const pictured = out.reduce((n, s) => n + s.snippets.filter((x) => x.image).length, 0);
  console.log(
    `photos: ${found} of ${subjects.length} storylines from their sources, ${searched} searched; ` +
      `${out.filter((s) => s.image).length} of ${subjects.length} storylines and ${pictured} of ${notes} notes have one; ${urls.length} pages read`,
  );
  return out;
}

/** For editions already made: searched photos for what is still without one (nothing is read again from the sources). */
export async function fillMissing(subjects) {
  const used = new Set(subjects.flatMap((s) => [s.image?.url, ...s.snippets.map((n) => n.image?.url)]).filter(Boolean));
  return fillSearched(subjects, used);
}
