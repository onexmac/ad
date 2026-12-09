// The drawings, kept. Marcos, 4 Dec: "images sometimes take a lot to load on hunny… Can we have memory not just
// cache? And if loading is required fade in the image, don't blast it at once."
// (A book's words are fetched through the same store: `text`, below.)
//
// A drawing is fetched once and then held by the reader itself, not left to the browser's cache:
//
//   in hand     its bytes as a blob in this page's memory, drawn from a blob: address. Nothing is asked of the
//               network or of the cache again for as long as the page lives.
//   on device   the same bytes in Cache Storage, so the next visit reads them from the device. Only where every
//               address carries its drawing's version (the site: `?v=<hash of the file>`, lib/hunny/load.ts), so a
//               drawing redrawn is a new address and the old one is thrown out. An artifact's addresses carry no
//               version, and there the drawings are kept in hand only.
//
// Where a blob cannot be had or drawn (no fetch to the page's own files, `blob:` shut out by a content policy) the
// drawing goes by its address, as it always did, and the browser's own cache is what there is.
//
// The page turn paints its pages into a canvas (snap.ts) and needs a drawing decoded, as an Image: `picture()`
// makes one from what is in hand. Decoded, a book's drawings can come to 390 MB (The Wizard of Oz), so only those
// near the reader's place are decoded (reader.ts `warmBook`); the rest wait as bytes.

const SHELF = "hunny-pictures-v1";

type Kept = { url: string; im?: HTMLImageElement; ready?: Promise<HTMLImageElement | null> };
const kept = new Map<string, Kept>();
const coming = new Map<string, Promise<string>>();
let device: Promise<Cache | null> | null = null;
/** Can a blob be drawn here? Found out once, with the first: where it will not load as a picture (a content policy
 *  that shuts `blob:` out), none will, and every drawing goes by its address. */
let drawable: Promise<boolean> | null = null;

/** The device's store is a help, never a wait: an answer that does not come in a moment (or fails) is `or`. */
const soon = <T, U>(p: Promise<T>, or: U, ms = 1500) =>
  new Promise<T | U>((done) => {
    const t = setTimeout(() => done(or), ms);
    p.then(
      (v) => (clearTimeout(t), done(v)),
      () => (clearTimeout(t), done(or)),
    );
  });

let wiped: Promise<void> | null = null;
/** Clear what Hunny keeps on the device (its drawings, every version of the store): a reload starts clean. */
export function wipeDevice(): Promise<void> {
  if (typeof caches === "undefined") return Promise.resolve();
  device = null;
  wiped = caches
    .keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("hunny")).map((k) => caches.delete(k))))
    .then(
      () => undefined,
      () => undefined,
    );
  return wiped;
}

/** Keep what is fetched on the device too. */
export function keepOnDevice() {
  if (device) return;
  try {
    if (typeof caches === "undefined") return;
    device = soon((wiped ?? Promise.resolve()).then(() => caches.open(SHELF)), null);
  } catch {
    // a private window, a frame without storage
  }
}
/** `live`: every address the shelf uses now; whatever else is stored on the device goes. The reader says so once
 *  it knows them all (a book's drawings are named in its head, which comes after the page: reader.ts). */
export function onlyOnDevice(live: string[]) {
  if (!device) return;
  const want = new Set(live.map((a) => new URL(a, location.href).href));
  void device
    .then(async (c) => {
      if (!c) return;
      for (const req of await c.keys()) if (!want.has(req.url)) void c.delete(req);
    })
    .catch(() => undefined);
}

// ---------- packed ----------
// An artifact holds at most 512 files, and the shelf's drawings alone come to more (693 on 6 Dec). There a book's
// drawings travel packed, end to end in a few files (scripts/hunny/artifact/build.mjs), and a drawing is its slice
// of its pack: the pack is fetched once, with the first drawing wanted from it, and kept as one blob.
type Slice = [pack: string, at: number, n: number];
const packed = new Map<string, Slice>();
const packs = new Map<string, Promise<Blob>>();
/** The packs' table: each drawing's address → its pack's address, where its bytes start in it and how many. */
export function usePacks(table: Record<string, Slice>) {
  for (const [a, s] of Object.entries(table)) packed.set(a, s);
}
function sliceOf([pack, at, n]: Slice): Promise<Blob> {
  let p = packs.get(pack);
  if (!p) {
    p = fetch(pack).then((res) => {
      if (!res.ok) throw new Error(`${res.status}`);
      return res.blob();
    });
    p.catch(() => packs.delete(pack)); // asked again next time
    packs.set(pack, p);
  }
  return p.then((b) => b.slice(at, at + n, "image/webp"));
}
/** A packed drawing has no address of its own to fall back on: where a blob cannot be drawn it goes as data. */
const asData = (b: Blob) =>
  new Promise<string>((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(r.result as string);
    r.onerror = () => fail(r.error);
    r.readAsDataURL(b);
  });

/** `fresh`: ask the server whether the file has changed, whatever the browser has kept of it (an address with no
 *  version in it may name a newer file than the one kept). */
async function bytes(addr: string, fresh = false): Promise<Blob> {
  const slice = packed.get(addr);
  if (slice) return sliceOf(slice);
  const c = device ? await device : null;
  const hit = c ? await soon(c.match(addr), undefined) : undefined;
  if (hit) return hit.blob();
  const res = await fetch(addr, fresh ? { cache: "no-cache" } : undefined);
  if (!res.ok) throw new Error(`${res.status}`);
  // a full device is not the reader's trouble: the drawing is in hand all the same
  if (c) void c.put(addr, res.clone()).catch(() => undefined);
  return res.blob();
}

/** A book's words come the same way (reader.ts, "the books, in parts"): read from the device where they are kept
 *  there, else fetched, and kept. Unlike a drawing they have no other way in: this fails when they cannot be had. */
export const text = (addr: string, fresh = false) => bytes(addr, fresh).then((b) => b.text());

const loaded = (src: string) =>
  new Promise<HTMLImageElement | null>((done) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = src;
  });

async function fetched(addr: string): Promise<Kept> {
  if (!drawable || (await drawable)) {
    try {
      const url = URL.createObjectURL(await bytes(addr));
      drawable ??= loaded(url).then((im) => !!im);
      if (await drawable) return { url };
      URL.revokeObjectURL(url);
    } catch {
      // not to be had as bytes (offline, or no fetch here): by its address, below
    }
  }
  if (packed.has(addr)) {
    try {
      const url = await asData(await bytes(addr));
      const im = await loaded(url);
      if (im) return { url, im };
    } catch {
      // its pack could not be had: nothing to draw
    }
  }
  const im = await loaded(addr);
  return im ? { url: addr, im } : { url: addr };
}

/** The address to draw a drawing from, if it is in hand: a blob's, or its own where blobs cannot be drawn. */
export const inHand = (addr: string) => kept.get(addr)?.url ?? null;

/** Take a drawing in hand, now, and say what to draw it from. Never fails: at worst that is its own address. */
export function hold(addr: string): Promise<string> {
  const got = kept.get(addr);
  if (got) return Promise.resolve(got.url);
  let p = coming.get(addr);
  if (!p) {
    p = fetched(addr).then((k) => {
      kept.set(addr, k);
      coming.delete(addr);
      return k.url;
    });
    coming.set(addr, p);
  }
  return p;
}

// ---------- ahead of the reading ----------
// The rest of the shelf comes in behind whatever is on screen, two at a time, so a drawing that is wanted now is
// never kept waiting by one that may be wanted later.
const line: string[] = [];
let busy = 0;
function next() {
  while (busy < 2 && line.length) {
    const a = line.shift()!;
    if (kept.has(a)) continue;
    busy++;
    void hold(a).then(() => {
      busy--;
      next();
    });
  }
}
/** Take these in hand when there is a moment, in this order. */
export function ahead(addrs: string[]) {
  for (const a of addrs) if (a && !kept.has(a) && !coming.has(a) && !line.includes(a)) line.push(a);
  next();
}

// ---------- decoded, for the page turn ----------
/** A drawing as a decoded picture, for a canvas: null where it could not be had. */
export function picture(addr: string): Promise<HTMLImageElement | null> {
  return hold(addr).then(() => {
    const k = kept.get(addr)!;
    k.ready ??= (k.im ? Promise.resolve(k.im) : loaded(k.url)).then(async (im) => {
      if (!im) return null;
      await im.decode().catch(() => undefined);
      k.im = im;
      return im;
    });
    return k.ready;
  });
}
/** The decoded picture, if there is one now. */
export function pictureNow(addr: string): HTMLImageElement | null {
  const im = kept.get(addr)?.im;
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
/** Let go of the decoded pictures that are not among these (a book was opened: the others' are not needed).
 *  Their bytes stay in hand. */
export function onlyDecoded(addrs: Set<string>) {
  for (const [a, k] of kept) {
    if (addrs.has(a) || !k.ready) continue;
    k.ready = undefined;
    if (k.url !== a) k.im = undefined;
  }
}
