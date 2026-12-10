/**
 * No photo, no place (Marcos, 9 Dec: "I saw some posts without photo. S2
 * cannot feed articles without photos onto the edition").
 *
 * Every picture the run hands the issue is fetched as the app will fetch it
 * and has to be a picture: an image type, decodable dimensions, at least
 * MIN_SIDE on its longer side. One that fails is mended where it can be (a
 * YouTube page given as the picture becomes that video's still; a WordPress
 * thumbnail asked at 300 px is asked at 1280), else it is cleared, so the
 * stand-ins (standin.mjs) can put one in its place. What is still without a
 * picture after that does not go into the edition (edition.mjs).
 * Never worth failing the run for: a check that cannot run keeps the picture.
 *
 * With `keep`, each picture that passes stays on disk for the run, so the
 * faces in it are found from the same bytes (faces.mjs), never fetched twice.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const UA = "updatr-s2/1.0 (https://magi0s.vercel.app/kit/updatr)";
/** A picture's longer side, at least: a site's thumbnail is not the story's photo. */
const MIN_SIDE = 480;
const MIN_BYTES = 6000;

/** Width and height from the first bytes of a JPEG, PNG, GIF or WebP; null when unknown. */
export function sizeOf(b) {
  if (b.length < 24) return null;
  // PNG
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  // GIF
  if (b[0] === 0x47 && b[1] === 0x49) return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  // WebP
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16);
    if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (kind === "VP8L") {
      const n = b.readUInt32LE(21);
      return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 };
    }
    if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    return null;
  }
  // JPEG: walk the markers to a start-of-frame.
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const m = b[i + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7) || m === 0xff) {
        i += m === 0xff ? 1 : 2;
        continue;
      }
      const len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
    return null;
  }
  // AVIF and the rest: an image, its size unknown.
  return null;
}

const ytId = (u) => {
  const m = String(u).match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=|shorts\/|v\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
};

/** Better addresses for a picture that failed, in the order worth trying. */
export function mends(url) {
  const out = [];
  const yt = ytId(url);
  if (yt) out.push(`https://i.ytimg.com/vi/${yt}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`);
  try {
    const u = new URL(url);
    for (const k of ["w", "width"]) {
      const v = Number(u.searchParams.get(k) ?? "");
      if (v && v < 1280) {
        const big = new URL(u);
        big.searchParams.set(k, "1280");
        out.push(big.toString());
        const bare = new URL(u);
        bare.searchParams.delete(k);
        out.push(bare.toString());
      }
    }
    // WordPress's sized copies: name-300x169.jpg → name.jpg
    const sized = u.pathname.match(/^(.*)-(\d{2,4})x(\d{2,4})(\.\w+)$/);
    if (sized && Math.max(+sized[2], +sized[3]) < MIN_SIDE) out.push(`${u.origin}${sized[1]}${sized[4]}${u.search}`);
  } catch {}
  return [...new Set(out)].filter((u) => u !== url);
}

/**
 * A checker with its own memory: the same address is fetched once a run.
 * `keep`: each picture that passes is written to a folder of the run's own
 * (`known(url)` gives what the check found, its `file` among it; `clear()`
 * removes the folder).
 */
export function photoChecker({ ms = 15000, keep = false } = {}) {
  const seen = new Map();
  let dir = null;
  const save = (url, b) => {
    try {
      dir ??= fs.mkdtempSync(path.join(os.tmpdir(), "updatr-photos-"));
      const f = path.join(dir, crypto.createHash("sha1").update(url).digest("hex").slice(0, 20));
      fs.writeFileSync(f, b);
      return f;
    } catch {
      return null;
    }
  };
  const check = (url) => {
    if (!url) return Promise.resolve({ ok: false, why: "none" });
    if (!seen.has(url))
      seen.set(
        url,
        (async () => {
          let res;
          try {
            res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*" }, signal: AbortSignal.timeout(ms), redirect: "follow" });
          } catch (err) {
            // The check could not run (the network, not the picture): keep it.
            return { ok: true, why: `unchecked (${err?.cause?.code ?? err?.name ?? "fetch"})` };
          }
          if (!res.ok) return { ok: false, why: `${res.status}` };
          const type = (res.headers.get("content-type") ?? "").toLowerCase();
          if (!type.startsWith("image/") || type.includes("svg")) return { ok: false, why: type || "no type" };
          const b = Buffer.from(await res.arrayBuffer());
          if (b.length < MIN_BYTES) return { ok: false, why: `${b.length} bytes` };
          const s = sizeOf(b);
          if (s && Math.max(s.w, s.h) < MIN_SIDE) return { ok: false, why: `${s.w}×${s.h}` };
          return { ok: true, size: s, file: keep ? save(url, b) : null };
        })(),
      );
    return seen.get(url);
  };
  /** The picture to use: the given one, a mended one, or null. */
  const best = async (url) => {
    if (!url) return null;
    if ((await check(url)).ok) return url;
    for (const m of mends(url)) if ((await check(m)).ok) return m;
    return null;
  };
  /** What the check found for a picture it already fetched this run ({ ok, size, file }), never fetching; else null. */
  const known = async (url) => (url && seen.has(url) ? await seen.get(url) : null);
  const clear = () => {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
    dir = null;
  };
  return { check, best, known, clear };
}

async function pool(list, n, fn) {
  const out = new Array(list.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, list.length) }, async () => {
      while (next < list.length) {
        const i = next++;
        out[i] = await fn(list[i], i);
      }
    }),
  );
  return out;
}

/** An entry without the focus found for its old picture (faces.mjs): a new picture is looked at anew. */
const unfocused = (e) => {
  const { focus, ...rest } = e;
  void focus;
  return rest;
};

/**
 * The entries with their pictures checked: each kept, mended or cleared
 * (image null). `which(e)`: the ones to check (the run's own; older days'
 * are not shown). A shoot's photos are checked one by one, the failing ones
 * left out, its picture the first that stands.
 */
export async function checkPhotos(entries, { checker = photoChecker(), which = () => true, log = console.log } = {}) {
  const tally = { kept: 0, mended: 0, cleared: 0 };
  const out = await pool(entries, 8, async (e) => {
    if (!which(e) || e.mock) return e;
    if (Array.isArray(e.photos) && e.photos.length) {
      const good = (await pool(e.photos, 4, (p) => checker.best(p))).filter(Boolean);
      const photos = [...new Set(good)];
      if (!photos.length) {
        tally.cleared++;
        return { ...unfocused(e), image: null, photos: [] };
      }
      if (photos[0] === e.image) tally.kept++;
      else tally.mended++;
      return photos[0] === e.image ? { ...e, photos } : { ...unfocused(e), image: photos[0], photos };
    }
    const got = await checker.best(e.image);
    if (got === e.image && got) tally.kept++;
    else if (got) tally.mended++;
    else if (e.image) tally.cleared++;
    return got === e.image ? e : { ...unfocused(e), image: got ?? null };
  });
  log(`photocheck: ${tally.kept} kept, ${tally.mended} mended, ${tally.cleared} cleared`);
  return out;
}
