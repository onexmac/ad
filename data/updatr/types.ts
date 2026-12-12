export type Kind = "game" | "collab" | "skin" | "character" | "movie" | "book" | "tv" | "article" | "shoot";

export type Status = "out" | "live" | "upcoming";

export type Franchise = {
  id: string;
  name: string;
  /** Short code for mono labels, e.g. "ZZZ". */
  code: string;
  studio: string;
  /** What I watch it for, one line. */
  watching: string;
  /** A game's genre ("Arena shooter"): For you's line says it for this one's entries. */
  genre?: string;
  /** Its app on Steam: where the cover's clip takes its trailer from (scripts/updatr/cover.mjs). */
  steam?: number;
  /** Its official YouTube channel: trailers, Shorts and skin reveals come from its uploads (scripts/updatr/channels.mjs). */
  youtube?: string;
};

/**
 * A story's video on YouTube, as YouTube answered for it when the edition was
 * written (scripts/updatr/video.mjs): a Short is the tall kind.
 */
export type Video = {
  id: string;
  kind: "video" | "short";
  title?: string;
  /** The channel. */
  by?: string;
  /** A still, on YouTube's image host. */
  thumb?: string;
};

/** A point of a picture, 0 to 1 of its width (x) and height (y). */
export type Focus = { x: number; y: number };

export type Item = {
  id: string;
  franchise: string;
  kind: Kind;
  status: Status;
  title: string;
  /** One-line dek for lists. */
  dek: string;
  /** Paragraphs for the detail view. */
  body: string[];
  /** Publish date of the source, ISO yyyy-mm-dd, or null when unknown. */
  date: string | null;
  /** Release or start date for upcoming items, ISO, when the source gives one. */
  when?: string;
  source: string;
  url?: string;
  image?: string;
  /** Its trailer, showcase or Short: played in the article, in the picture's place. */
  /** The same story's other pages (other outlets', videos it tells): the open article lists them under its own source. */
  also?: string[];
  video?: Video;
  /** True for placeholder entries invented for the prototype. */
  mock?: boolean;
  /** A trailer from one of the channels (scripts/updatr/channels.mjs): on the Trailers pages, outside the two halves. */
  reel?: boolean;
  /** A trailer's about (scripts/updatr/s2/about.mjs): what the game is and what is different, two or three sentences; main shows it under the trailer, the article opens on it. */
  about?: string;
  /** The standfirst a page with room shows under the title, two or three sentences (scripts/updatr/s2/write.mjs for news, s2/about.mjs for magazine pieces); without one, the dek. */
  summary?: string;
  /** 3 changes what the reader does this week, 2 worth knowing, 1 context. */
  importance?: number;
  tags?: string[];
  /** Its topics, node ids (scripts/updatr/s2/nodes.mjs): never shown, they teach s2 what the reader favors. */
  nodes?: string[];
  /** The game's genre, one or two words ("Extraction shooter"); without it, its franchise's (genreOf). */
  genre?: string;
  /** Random's: from any top source, on the topics the reader sees most (lib/updatr/mix.ts), not only from their sources. */
  random?: boolean;
  /**
   * A story's photos, the first the plate's: a photoshoot's, or any
   * article's, its page's own (scripts/updatr/s2/magz.mjs). Opened, a vertical gallery
   * (components/updatr/Detail.tsx).
   */
  photos?: string[];
  /**
   * A books piece's covers, each to the book's page on Amazon, by the
   * photo's address as `photos` has it (scripts/updatr/s2/magz.mjs,
   * bookLinks). Opened, a cover is its link (components/updatr/Detail.tsx).
   */
  buy?: Record<string, string>;
  /** The book on each of a books piece's covers, by the photo's address (scripts/updatr/s2/magz.mjs, bookShelf): its title and author. */
  shelf?: Record<string, { title: string; author?: string }>;
  /**
   * Where its picture is held when a box crops it (object-fit: cover), 0 to 1
   * of the picture's width and height: its faces' (scripts/updatr/faces.mjs),
   * or the top of a tall picture with none. Without it, a tall picture is
   * held from its top and any other is centred (lib/updatr/focus.ts).
   */
  focus?: Focus;
  /** A stand-in picture (scripts/updatr/standin.mjs): its page had none, so one of its topic's. */
  standin?: { from: string; topic: string; page?: string };
  /** The day a game's Steam post was filled from the press (scripts/updatr/s2/fill.mjs), found or not. */
  filled?: string;
  /** The day (Costa Rica) the run that brought it ran: a day's issue is that day's own (lib/updatr/editions.ts). */
  added?: string;
  /** Rotated out by the 1 pm refresh (the reader had seen it): out of the live issue until the 7 pm full edition (lib/updatr/editions.ts). */
  away?: string;
  /** Picked by the reader's taste from the suggestion pool or an earlier week. */
  suggested?: { reason: string | null; week?: number };
};

/**
 * The issue's cover clip (scripts/updatr/cover.mjs): a few seconds of a
 * followed game's newest trailer, slowed and swung forth and back, and the
 * frame the swing starts from. `item` is the entry it is of: that entry
 * leads the issue.
 */
export type Cover = {
  item: string;
  /** None when its entry had no footage to cut (scripts/updatr/cover.mjs): the cover is then the entry's own picture. */
  clip?: string;
  still?: string;
  /** The day it was made. */
  day?: string;
  /** Whose footage it is: the trailer's name, where it is from and its page. */
  name?: string;
  source?: string;
  url?: string;
  trailer?: number;
};

export const kindLabel: Record<Kind, string> = {
  game: "Games",
  collab: "Collabs",
  skin: "Skins",
  character: "Characters",
  movie: "Movies",
  book: "Books",
  tv: "TV",
  article: "Articles",
  shoot: "Photoshoots",
};

export const kindOrder: Kind[] = ["game", "collab", "skin", "character", "movie", "book", "tv", "article", "shoot"];

/**
 * What comes next for a followed game: its next season or major update, as
 * the sources give it. `at` is a date (YYYY-MM-DD, as announced) or, when a
 * source gives the time, an ISO instant in UTC. An estimate says so; nothing
 * is guessed: a game with nothing announced is `tba`, and `now` says what is
 * live meanwhile.
 */
export type NextUp = {
  franchise: string;
  /** "Season 2", "Version 3.5", "December update". */
  label: string;
  /** Its name, or what it brings, when known. */
  name?: string;
  /** dated: official; expected: an estimate; tba: not announced. */
  state: "dated" | "expected" | "tba";
  at?: string;
  /** For an estimate without a day: "Late January". */
  window?: string;
  /** What is live now. */
  now?: string;
  source: string;
  url?: string;
  image?: string;
  /** The last story it was told of (scripts/updatr/s2/dates.mjs). */
  asked?: string;
  /** The update's own video, when one names it (scripts/updatr/posters.mjs): its page plays it. */
  video?: Video;
  /** What else it rests on: its video's page, the story it was told of, the other pages its date was read from. */
  also?: string[];
  /** A card for an entry the reader follows (lib/updatr/watchCards.ts): the entry's id; a tap opens the entry itself. */
  item?: string;
  /** The day its date was last looked up (scripts/updatr/s2/dates.mjs, dateWatched). */
  checked?: string;
  /** Its window read by rule from the entry's own words (lib/updatr/window.mjs), not by a query. */
  rule?: boolean;
};

