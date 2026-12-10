/**
 * Updatr: an entry's video. The model gives a YouTube URL from its notes; it
 * is kept only if YouTube itself answers for it (oEmbed: the video exists and
 * may be embedded), with the title and channel YouTube gives, whether it is a
 * Short (taller than wide) and a still that exists. Nothing is guessed: a URL
 * that does not check out is dropped. oEmbed answers even for a video that
 * won't play in another site's player (F1's, an age-restricted one: SYRN's
 * lingerie collection), so its embed page is asked too, as the app's player
 * asks it (playsEmbedded).
 */

const ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id in a YouTube URL (watch, youtu.be, shorts, embed, live), and whether the URL says Short. */
export function parseYouTube(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    let id = null;
    let short = false;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const [, a, b] = u.pathname.split("/");
      if (a === "watch") id = u.searchParams.get("v");
      else if (a === "shorts" || a === "embed" || a === "live" || a === "v") {
        id = b;
        short = a === "shorts";
      }
    }
    return id && ID.test(id) ? { id, short } : null;
  } catch {
    return null;
  }
}

const get = (url, init) => fetch(url, { signal: AbortSignal.timeout(12000), ...init });

async function oembed(pageUrl) {
  try {
    const res = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(pageUrl)}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function exists(url) {
  try {
    const res = await get(url, { method: "HEAD" });
    return res.ok && (res.headers.get("content-type") || "").startsWith("image/");
  } catch {
    return false;
  }
}

/**
 * Whether YouTube plays the video in another site's player: its embed page,
 * asked as the app's player asks it (from the portal), says UNPLAYABLE for
 * one whose owner turned embedding off and for an age-restricted one ("Sorry,
 * this content is age-restricted"), OK for one that plays. When the page
 * can't tell (no answer, a sign-in wall), it counts as playing: the oEmbed
 * check has passed.
 */
export async function playsEmbedded(id) {
  try {
    const res = await get(`https://www.youtube.com/embed/${id}`, { headers: { Referer: "https://magi0s.vercel.app/", "Accept-Language": "en" } });
    if (!res.ok) return true;
    const m = (await res.text()).match(/previewPlayabilityStatus\\?":\{\\?"status\\?":\\?"([A-Z_]+)\\?"(?:,\\?"reason\\?":\\?"([^"\\]*))?/);
    if (!m) return true;
    return !(m[1] === "UNPLAYABLE" || /age-restricted|confirm your age/i.test(m[2] ?? ""));
  } catch {
    return true;
  }
}

/** The stored video for a URL, or null when YouTube does not answer for it, or won't play it embedded. */
export async function checkVideo(url) {
  const parsed = parseYouTube(url);
  if (!parsed) return null;
  const { id } = parsed;
  const [watch, asShort] = await Promise.all([oembed(`https://www.youtube.com/watch?v=${id}`), oembed(`https://www.youtube.com/shorts/${id}`)]);
  const meta = watch ?? asShort;
  if (!meta || !(await playsEmbedded(id))) return null;
  // A Short is taller than wide; YouTube says so when asked for it as one.
  const short = asShort ? asShort.height > asShort.width : parsed.short;
  const stills = short ? ["oar2", "hqdefault"] : ["maxresdefault", "hqdefault"];
  let thumb = null;
  for (const s of stills) {
    const candidate = `https://i.ytimg.com/vi/${id}/${s}.jpg`;
    if (await exists(candidate)) {
      thumb = candidate;
      break;
    }
  }
  const out = { id, kind: short ? "short" : "video" };
  if (meta.title) out.title = String(meta.title).slice(0, 140);
  if (meta.author_name) out.by = String(meta.author_name).slice(0, 60);
  if (thumb) out.thumb = thumb;
  return out;
}
