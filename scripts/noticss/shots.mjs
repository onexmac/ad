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
 */

const UA = "Mozilla/5.0 (compatible; Noticss/1.0; +https://magi0s.vercel.app/kit/noticss)";

async function get(url, init = {}) {
  return fetch(url, { redirect: "follow", signal: AbortSignal.timeout(12000), headers: { "user-agent": UA, ...(init.headers || {}) }, ...init });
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
    return (await isImage(abs)) ? abs : null;
  } catch {
    return null;
  }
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
        credit: [strip(i.extmetadata?.Artist?.value), "Wikimedia Commons", strip(i.extmetadata?.LicenseShortName?.value)].filter(Boolean).join(" · "),
      }));
  } catch {
    return [];
  }
}

/** Photos matching a query: Openverse, and Wikimedia Commons too when that is not enough. */
async function search(query, n) {
  await pause(350); // gentle on the free APIs
  const found = await openverse(query, n);
  return found.length >= n / 2 ? found : [...found, ...(await commons(query, n))];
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
    const want = (s.image ? 0 : 1) + s.snippets.filter((n) => !n.image).length;
    if (!want) {
      out.push(s);
      continue;
    }
    const tags = [...new Set(s.snippets.flatMap((n) => n.tags ?? []))].slice(0, 4).join(" ");
    const queries = [s.imageQuery, broader(s.imageQuery), tags, ...(LENS_QUERY[s.category] ?? [])].filter((q) => q && q.trim());
    const hits = [];
    for (const q of queries) {
      if (hits.length >= want) break;
      for (const h of await search(q, Math.min(20, want + 10))) {
        if (hits.length >= want) break;
        if (used.has(h.url) || hits.some((x) => x.url === h.url)) continue;
        if (await isImage(h.url)) hits.push(h);
      }
    }
    hits.forEach((h) => used.add(h.url));
    searched += hits.length;
    let k = 0;
    const image = s.image ?? (hits[k] ? archive(hits[k++], s.title) : null);
    out.push({ ...s, image, snippets: s.snippets.map((n) => (n.image || !hits[k] ? n : { ...n, image: archive(hits[k++], n.headline) })) });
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
