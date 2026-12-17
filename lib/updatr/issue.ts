import type { Franchise, Item } from "@/data/updatr/types";
import { daysFrom } from "./format";
import { SUGGESTED_SHARE } from "./taste";

/**
 * Lays a set of entries out as one magazine issue. Every module takes stories
 * the earlier modules haven't used, so no story appears twice in the
 * composition (the calendar and the archive are indexes, not stories).
 *
 * Pictures lead. Every entry with a picture goes to a module that shows it
 * (the cover, the feature, the dossier, the wardrobe, Latest, the duo, the
 * mosaic, or the reader's own strip); briefs are only what has no picture,
 * four at most. The rest is in the archive.
 *
 * Trailers is an index too (in the looks that keep it): every story with a video, shown by the video's
 * still (another picture than its own, so nothing repeats). A story whose
 * only picture is that still is shown there and nowhere else. The week's
 * trailers from the channels (`reels`: IGN, Xbox, Nintendo, PlayStation and
 * the rest of data/updatr/channels.json, each trailer once;
 * scripts/updatr/channels.mjs) are shown there too and only
 * there: they are not stories, so they sit outside the two halves. Their
 * Shorts (the followed games' own, and an outlet's on one of them) have
 * pages of their own (`shorts`), with the magazines' channels' Shorts
 * (Anthropic's, Linear's) in turn among them; a reveal among them or the trailers (an
 * outfit, a set, a collab, a new character: Marcos, 8 Dec, "those should be
 * under wardrobe") is the wardrobe's.
 */
export type Issue = {
  /** The 7 pm full edition: its sections run to more pages (FULL). */
  full?: boolean;
  cover?: Item;
  feature?: Item;
  dossier?: { franchise: Franchise; items: Item[] };
  /** Every new collab, skin and character with a picture (Marcos, 8 Dec), the reader's own first, then the games' own reveals: all of them, on as many pages as they take. */
  wardrobe: Item[];
  grid: Item[];
  /** Two big landscape pictures on a page. */
  duo: Item[];
  /** One tall picture and two squares. */
  mosaic: Item[];
  /** Stories with a video (a trailer or a Short), shown by the video's still. */
  trailers: Item[];
  /** The rest of the other half (plain video games the reader's taste picked), on a strip of big cards. */
  forYou: Item[];
  /**
   * The week as one run, for a look that has no pages of picks: every pictured
   * story the leads left (the grid, the duo, the mosaic, the picks), the
   * reader's own and the other half in their shares (braid, SUGGESTED_SHARE).
   */
  week: Item[];
  /**
   * What is only a video, for a look where a story's video plays from the
   * story itself: the channels' trailers, and a story whose one picture is its
   * video's still. (`trailers` is the index of every video.)
   */
  reels: Item[];
  /** The week's Shorts, tall: the channels' (the games' and the magazines' channels', in turn), and a story's whose one picture is its Short's still. */
  shorts: Item[];
  /**
   * Film and TV trailers (scripts/updatr/s2/screen.mjs), on pages of their
   * own, where the dates were (Marcos, 8 Dec: "remove the dates section and
   * have a trailers section (movies and tv shows)"). Never among the games'.
   */
  screen: Item[];
  /**
   * The magazines' pieces (scripts/updatr/s2/magz.mjs), on the Featured pages
   * below the wardrobe (Marcos, 8 Dec: "featured has to have more articles
   * more like the other sections and move it below wardrobe"). Never a
   * games story, never among them.
   */
  featured: Item[];
  /**
   * The magazines' photoshoots (scripts/updatr/s2/shoots.mjs), on the
   * Photoshoots pages below Featured (Marcos, 9 Dec: "Have one section of
   * photoshoots, when user opens, it displays the photos in a vertical
   * gallery"). Each opens as its photos, one under the other.
   */
  shoots: Item[];
  next?: Item;
  coming: Item[];
  briefs: Item[];
  all: Item[];
};

const byNewest = (a: Item, b: Item) => (b.date ?? "").localeCompare(a.date ?? "");
const MAX_BRIEFS = 4;
/**
 * The wardrobe's most: none. It runs to as many pages as it has plates
 * (Marcos, 9 Dec: "Why shorts have limited? Same with wardrobe and watched posters (if it paginates then it paginates)"); it was three pages, the third when there was enough (8 Dec).
 */
const WARDROBE = Infinity;
/**
 * The sections run to what the day brought (Marcos, 16 Dec: "Feel free to
 * make some sections bigger if they have more content. (Manage it cuz we have
 * some slow days too)"): Trailers, Featured and Photoshoots have no most of
 * their own any more, so a full day runs on to more pages and a slow one
 * keeps to fewer, never padded. What a day can bring is the run's to manage
 * (data/updatr/s2.json: perDay, videosPerDay and the rest; channels.mjs,
 * TRAILERS). They were 19 trailers, 15 of them the channels', 16 pieces and
 * 9 shoots, and a busy day lost up to 4 pieces and 9 trailers to them.
 */
const MAX_TRAILERS = Infinity;
/** How many of those are the channels' (the week keeps them: TRAILERS, scripts/updatr/channels.mjs), in playlists of five. */
const MAX_REELS = Infinity;
/** The Shorts' most: none, as many pages of four as the week brings (SHORTS, scripts/updatr/channels.mjs; Marcos, 9 Dec: "Why shorts have limited? Same with wardrobe and watched posters (if it paginates then it paginates)"). */
const MAX_SHORTS = Infinity;
/** The other half's stories' videos only fill the pages up to here: they are stories elsewhere. */
const MIN_TRAILERS = 8;
/**
 * The 7 pm full edition: half as many pages again in every section, the last
 * page when there is enough for it (Marcos, 8 Dec: "The full edition would
 * have more pages per section"). FULL in scripts/updatr/edition.mjs gives it
 * as much more to fill them with.
 */
export const FULL = 1.5;

/** A trailer from one of the channels, not a story. */
export const isReel = (i: Item) => i.reel === true;
/** A film's or TV show's trailer, not a game's (scripts/updatr/s2/screen.mjs). */
export const isScreen = (i: Item) => i.reel === true && (i.franchise === "film" || i.franchise === "tv");
/** Film & TV's most: none, as many playlists of five as the week keeps (perWeek in data/updatr/s2.json; Marcos, 9 Dec: "Why shorts have limited? Same with wardrobe and watched posters (if it paginates then it paginates)"). */
const MAX_SCREEN = Infinity;
/** One of the magazines' pieces (scripts/updatr/s2/magz.mjs), not games news. */
export const isMagz = (i: Item) => i.franchise === "magz";
/** One of the magazines' photoshoots (scripts/updatr/s2/shoots.mjs). */
export const isShoot = (i: Item) => i.franchise === "shoots";
/** The Photoshoots' most: none (above); a day brings nine (perDay in data/updatr/s2.json; Marcos, 10 Dec: "4 more of photo shoots"). */
const MAX_SHOOTS = Infinity;
/**
 * Featured's most: none (above). A day brings ten, thinking's six (magz perDay
 * and ideas.perDay in data/updatr/s2.json; Marcos, 10 Dec: "let's add 10 more
 * stories per edition. 6 could be of this type"), the games' three, the
 * explainers' four and the favourites'.
 */
const MAX_FEATURED = Infinity;
/** Featured's favourites (magz.mjs `first`): each one's newest this many lead it. */
const FAVOURITE_ROUNDS = 3;

/** The picture a story is shown by on the Trailers page: its video's still, else its own. */
export const stillOf = (i: Item) => i.video?.thumb ?? i.image;

/**
 * Two lists as one run, each in its share: `share` of the run from `theirs`,
 * the rest from `mine`, spread evenly (at seven in ten: mine, theirs, theirs,
 * theirs, mine, theirs, theirs, ...). Mine leads; when one runs out the other
 * fills.
 */
export function braid<T>(mine: T[], theirs: T[], share = SUGGESTED_SHARE): T[] {
  const out: T[] = [];
  let a = 0;
  let b = 0;
  while (a < mine.length || b < theirs.length) {
    const mineDue = a < (1 - share) * (a + b + 1);
    if (a < mine.length && (mineDue || b >= theirs.length)) out.push(mine[a++]);
    else out.push(theirs[b++]);
  }
  return out;
}

/**
 * `reserved`: pictures already on the page elsewhere (the posters at the top), so no entry repeats one.
 * `reels`: the channels' trailers of the week, for the Trailers pages only.
 * `lead`: the entry the issue's cover clip is of (scripts/updatr/cover.mjs), which leads then.
 * `parts`, the algorithm's (lib/updatr/mix.ts). `share`: of the stories, the
 * part that is not the reader's own. `benched`: entries of the reader's own
 * the mix leaves out of the stories this time; they keep their dates on the
 * calendar, which is an index. `magz`: the magazines' pieces, for Featured.
 * `feature`: false for a look whose Featured pages stand where the feature
 * did; that story then stays in the run.
 */
export function buildIssue(
  items: Item[],
  franchises: Franchise[],
  reserved: string[] = [],
  reels: Item[] = [],
  lead?: string,
  parts: { share?: number; benched?: ReadonlySet<string>; full?: boolean; magz?: Item[]; shoots?: Item[]; feature?: boolean } = {},
): Issue {
  // Each section's most, in pages of its own size: half as many pages again in the full edition.
  const most = (n: number, page = 1) => (parts.full ? Math.ceil((n / page) * FULL) * page : n);
  const [maxBriefs, wardrobeMax, maxTrailers, maxReels, maxShorts, minTrailers, maxScreen, maxFeatured] = [most(MAX_BRIEFS), most(WARDROBE, 4), most(MAX_TRAILERS), most(MAX_REELS, 5), most(MAX_SHORTS, 4), most(MIN_TRAILERS), most(MAX_SCREEN, 5), most(MAX_FEATURED)];
  // Film and TV have their own pages; the games' pages never take them.
  const films = reels.filter(isScreen);
  reels = reels.filter((r) => !isScreen(r));
  const all = [...items].sort(byNewest);
  const share = parts.share ?? SUGGESTED_SHARE;
  const benched = parts.benched;
  const pool = benched?.size ? all.filter((i) => !benched.has(i.id)) : all;
  const used = new Set<string>();
  // Pictures already on a page: sources often share one share image (a
  // studio's news pages, say), and the issue never shows a picture twice.
  const shown = new Set<string>(reserved);
  const take = (i?: Item) => {
    if (i) {
      used.add(i.id);
      if (i.image) shown.add(i.image);
    }
    return i;
  };
  const free = (pred: (i: Item) => boolean = () => true) =>
    pool.filter((i) => !used.has(i.id) && pred(i));
  const pictured = (i: Item) => !!i.image && !i.mock && !shown.has(i.image);
  /** Up to n entries, none sharing a picture with another or with the issue so far (not taken yet). */
  const pick = (pred: (i: Item) => boolean, n: number) => {
    const seen = new Set<string>();
    const out: Item[] = [];
    for (const i of free(pred)) {
      if (out.length >= n) break;
      if (i.image && seen.has(i.image)) continue;
      if (i.image) seen.add(i.image);
      out.push(i);
    }
    return out;
  };
  // The issue is two parts (lib/updatr/taste.ts): what the reader follows,
  // and new games news their taste picked (`suggested`: from their sources,
  // and Random's), in the algorithm's shares (lib/updatr/mix.ts; three to
  // seven by default). What they follow leads: the cover and the dossier are
  // never a suggestion's. The other part has a lead of its own (the feature),
  // shares the pages of pictures in its share, and fills the For you strip
  // with the rest.
  const leading = (i: Item) => pictured(i) && !i.suggested;
  const own = (i: Item) => pictured(i) && !i.suggested;
  const other = (i: Item) => pictured(i) && !!i.suggested;
  /** Up to n entries, the reader's own and the other part braided in their shares; when one runs out the other fills. */
  const mix = (n: number) => {
    const seen = new Set<string>();
    const out: Item[] = [];
    for (const i of braid(pick(own, n), pick(other, n), share)) {
      if (out.length >= n) break;
      if (i.image && seen.has(i.image)) continue;
      if (i.image) seen.add(i.image);
      out.push(i);
    }
    return out;
  };

  // The cover: the entry its clip is of, else the newest of the reader's own with a picture.
  // The cover's entry can be any watched one, a story from the reader's sources on what they marked to watch too (Marcos, 11 Dec: "Cover can be any noteworthy watched item, not only games").
  const cover = take((lead ? pool.find((i) => i.id === lead && !i.mock) : undefined) ?? free(leading)[0]);

  // The wardrobe (Marcos, 8 Dec: "New collabs, new skins, new characters go
  // into wardrobe"): every one with a picture, the reader's own first, then
  // the other half's, newest first. It comes before the dossier and the
  // feature, so a collab is the wardrobe's before it is theirs.
  const dressed = (i: Item) => i.kind === "collab" || i.kind === "skin" || i.kind === "character";
  const wardrobe = pick((i) => dressed(i) && own(i), wardrobeMax);
  wardrobe.forEach(take);
  // The channels' reveals (a game's own Short of an outfit, a set's video), shown by their still: after the reader's own stories.
  const reveals: Item[] = [];
  for (const i of [...reels].sort(byNewest)) {
    if (wardrobe.length + reveals.length >= wardrobeMax) break;
    const still = stillOf(i);
    if (!dressed(i) || !i.video || i.mock || !still || shown.has(still)) continue;
    reveals.push(i);
    used.add(i.id);
    shown.add(still);
  }
  wardrobe.push(...reveals);
  const dressedTheirs = pick((i) => dressed(i) && other(i), wardrobeMax - wardrobe.length);
  dressedTheirs.forEach(take);
  wardrobe.push(...dressedTheirs);

  // Dossier: the franchise with the most collabs the wardrobe left gets a whole spread.
  const collabCount = new Map<string, number>();
  for (const i of free()) if (i.kind === "collab" && !i.suggested) collabCount.set(i.franchise, (collabCount.get(i.franchise) ?? 0) + 1);
  const dossierId = [...collabCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const dossierFranchise = franchises.find((f) => f.id === dossierId);
  const dossierItems = dossierId ? pick((i) => i.franchise === dossierId && leading(i), 8) : [];
  // A dossier of one is not a spread.
  const dossierOk = dossierItems.length >= 2;
  if (dossierOk) dossierItems.forEach(take);

  // Feature: the other half's lead, its most important story (the newest of
  // those). With no other half: the newest collab outside the dossier, else
  // the newest story left.
  const feature = parts.feature === false ? undefined : take(
    [...free(other)].sort((a, b) => (b.importance ?? 1) - (a.importance ?? 1))[0] ??
      free((i) => i.kind === "collab" && leading(i))[0] ??
      free(leading)[0],
  );

  // Featured: the magazines' pieces, the newest to arrive first (the day the
  // issue took it, then its own date: a video posted Thursday and taken
  // Sunday is Sunday's), one magazine after another so no two in a row are
  // the same one's when it can be helped, each with a picture the issue
  // hasn't shown. The favourites lead (tag `favourite`, magz.mjs; Marcos, 16
  // Dec: "Why I don't see anything from Anthropic?", then "I don't see much
  // from the verge"): their FAVOURITE_ROUNDS newest each, before the rest's
  // turn. A channel's Shorts go to the Shorts pages.
  const tall = (i: Item) => i.video?.kind === "short";
  const byArrival = (a: Item, b: Item) => (b.added ?? b.date ?? "").localeCompare(a.added ?? a.date ?? "") || byNewest(a, b);
  const fav = (i: Item) => !!i.tags?.includes("favourite");
  const shelf = new Map<string, Item[]>();
  for (const i of [...(parts.magz ?? [])].filter((i) => !tall(i)).sort(byArrival)) {
    const by = i.source ?? "";
    if (!shelf.has(by)) shelf.set(by, []);
    shelf.get(by)!.push(i);
  }
  const featured: Item[] = [];
  const place = (i: Item) => {
    const still = stillOf(i);
    if (i.mock || !still || shown.has(still)) return;
    featured.push(i);
    shown.add(still);
  };
  const favourites = [...shelf.values()].flatMap((l) => l.filter(fav).slice(0, FAVOURITE_ROUNDS));
  for (const i of favourites.sort(byArrival)) {
    if (featured.length >= maxFeatured) break;
    place(i);
  }
  const led = new Set(favourites);
  for (const [by, l] of shelf) shelf.set(by, l.filter((i) => !led.has(i)));
  for (let round = 0; featured.length < maxFeatured && [...shelf.values()].some((l) => l.length > round); round++) {
    for (const i of [...shelf.values()].map((l) => l[round]).filter(Boolean).sort(byArrival)) {
      if (featured.length >= maxFeatured) break;
      place(i);
    }
  }

  // Photoshoots: the Sydney Sweeneys first (importance 3, shoots.mjs boost), then newest; each its own cover photo.
  const shoots: Item[] = [];
  for (const i of [...(parts.shoots ?? [])].sort((a, b) => (b.importance ?? 1) - (a.importance ?? 1) || byNewest(a, b))) {
    if (shoots.length >= most(MAX_SHOOTS)) break;
    const still = stillOf(i);
    if (i.mock || !still || !i.photos?.length || shown.has(still)) continue;
    shoots.push(i);
    shown.add(still);
  }

  // Film & TV: each by its still, newest first.
  const screen: Item[] = [];
  for (const i of [...films].sort(byNewest)) {
    if (screen.length >= maxScreen) break;
    const still = stillOf(i);
    if (!i.video || i.mock || !still || shown.has(still)) continue;
    screen.push(i);
    used.add(i.id);
    shown.add(still);
  }

  // Trailers: every story with a video and a still to show it by, the week's
  // own first, then the channels' trailers, then the other half's stories.
  // The still is a picture on the page, so it counts as shown; a story with no
  // other picture is taken here, so it never repeats it.
  const trailers: Item[] = [];
  const carried = new Set(pool.map((x) => x.video?.id).filter(Boolean));
  const fromChannels = reels.filter((x) => !!x.video && x.video.kind !== "short" && !used.has(x.id) && !carried.has(x.video.id)).slice(0, maxReels);
  for (const i of [...pool.filter((x) => !!x.video && !x.suggested), ...fromChannels, ...pool.filter((x) => !!x.video && !!x.suggested)]) {
    if (trailers.length >= (i.suggested ? minTrailers : maxTrailers)) break;
    const still = stillOf(i);
    if (i.mock || !still || shown.has(still)) continue;
    trailers.push(i);
    shown.add(still);
    if (!isReel(i) && !used.has(i.id) && (!i.image || i.image === still)) take(i);
  }

  // The Shorts: the channels', each by its still, not a story's video and not
  // a reveal the wardrobe has. The magazines' channels' (Anthropic's, Linear's)
  // take every other place while they last, so the games' keep the page.
  const games = reels.filter(tall);
  const theirs = (parts.magz ?? []).filter(tall).sort(byNewest);
  const turns = Array.from({ length: Math.max(games.length, theirs.length) }, (_, n) => [games[n], theirs[n]]).flat().filter((i): i is Item => !!i);
  const channelShorts: Item[] = [];
  for (const i of turns) {
    if (channelShorts.length >= maxShorts) break;
    const still = stillOf(i);
    if (!i.video || i.video.kind !== "short" || used.has(i.id) || carried.has(i.video.id) || i.mock || !still || shown.has(still)) continue;
    channelShorts.push(i);
    shown.add(still);
  }

  // The pages of pictures are shared, one of each half in turn.
  const grid = mix(6);
  grid.forEach(take);

  const duo = mix(2);
  if (duo.length === 2) duo.forEach(take);

  const mosaic = mix(3);
  if (mosaic.length === 3) mosaic.forEach(take);

  // The strip: the rest of the other half, then anything pictured still left
  // rather than sending it to the briefs. All of them: the day's edition is
  // its size in stories (Marcos, 9 Dec: "Let's go 36 and 64 per edition";
  // perRun in data/updatr/s2.json), and each has its place; the pages of the
  // week run on as far as it goes.
  const forYou = pick(other, Infinity);
  forYou.forEach(take);
  const leftover = pick(pictured, Infinity);
  forYou.push(...leftover);
  leftover.forEach(take);

  const coming = all
    .filter((i) => i.when && i.status !== "out")
    .sort((a, b) => (a.when ?? "").localeCompare(b.when ?? ""));
  const next = coming.find((i) => daysFrom(i.when!) > 0);

  // Briefs: only what has no picture of its own (none, or one already shown),
  // the most important first.
  const briefs = free((i) => !pictured(i))
    .sort((a, b) => (b.importance ?? 1) - (a.importance ?? 1))
    .slice(0, maxBriefs);

  // The run: what the pages of pictures and the strip hold, as one list, the
  // reader's own and the other part braided in their shares.
  const run = [...grid, ...(duo.length === 2 ? duo : []), ...(mosaic.length === 3 ? mosaic : []), ...forYou];
  const week = braid(
    run.filter((i) => !i.suggested),
    run.filter((i) => !!i.suggested),
    share,
  );

  // Only a video: not a story with a page of its own.
  const placed = new Set([cover, feature, ...(dossierOk ? dossierItems : []), ...wardrobe, ...week].filter(Boolean).map((i) => i!.id));
  const onlyVideo = trailers.filter((i) => isReel(i) || !placed.has(i.id));

  return {
    cover,
    feature,
    dossier: dossierFranchise && dossierOk ? { franchise: dossierFranchise, items: dossierItems } : undefined,
    wardrobe,
    grid,
    duo: duo.length === 2 ? duo : [],
    mosaic: mosaic.length === 3 ? mosaic : [],
    trailers,
    forYou,
    week,
    reels: onlyVideo.filter((i) => !tall(i)),
    shorts: [...onlyVideo.filter(tall), ...channelShorts].slice(0, maxShorts),
    screen,
    featured,
    shoots,
    next,
    coming,
    briefs,
    all,
    full: !!parts.full,
  };
}
