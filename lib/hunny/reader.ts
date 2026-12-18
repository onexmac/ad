// Hunny, the reader. Plain DOM and our own springs, so every motion can be held by a finger and handed back on
// release. Mounted by the app's page and by the artifact build alike.
//
//   library  ─ tap a book ─▶  reader (its cover swings open; a right swipe takes it back). One of each book, in
//            the language set; the app's own words follow the device's language. The books come in parts: the page
//            has only their list (below, "the books, in parts").
//   reader:  one unit (a note, a chapter, a part) at a time; push past its end for the next, pull past its top for the
//            one before.
//   dock:    the footer of both screens, one element: its bar grows into Contents, Settings and Share in a book, and
//            into the shelf's books, bookmarks and highlights on the shelf.
//   ribbon:  a bookmark hangs from the top of the page while its paragraph is on screen: cloth, dropped and drawn back.
//   select:  native selection, then Highlight / Quote / Copy. A quote becomes a picture to share.

import { FRONT, inline, type Block, type Book, type Lang, type Unit } from "./book";
import { BAR_MAX, KB_SETTLE, calmTaps, holdVvv, keyboardNear, watchVvvCut } from "../../components/vvv/measure";
import { drawings, join, partial, type Head, type Rest, type ShelfBook } from "./parts";
import type { Pop } from "./popular";
import { Clock, rubber, Spring, SPRINGS, Tracker } from "./spring";
import { Flap, FlapEdge } from "./flap";
import { Ribbon } from "./ribbon";
import { shelfDrag } from "./shelf";
import { renderQuote } from "./quote";
import { foldAt, foldY, PageCurl, pulled, rgb, solveU, type Paper } from "./curl";
import { paintPage, picturesReady, preloadPictures, warmPictures } from "./snap";
import { covers } from "./cover";
import type { Flight, Shelf3D } from "./book3d";
import { BASE_MS, Faces, planOf, shown as sheetShown, type Master, type Plan } from "./sheets";
import { ahead, hold, inHand, keepOnDevice, onlyDecoded, onlyOnDevice, picture, text, usePacks, wipeDevice } from "./pictures";
import { GRAIN, grainTile } from "./grain";

/** `shelf`: the catalogue, the books' list and where each edition's two parts are fetched from (parts.ts); the page
 *  carries none of their words. `base`: where the drawings are.
 *  `keep`: every address given here says which file it is (the site's carry a hash of the file, `?v=`), so what is
 *  fetched is kept on the device too (pictures.ts); without it, as in an artifact, in hand only.
 *  `changelog` rides in the page in an artifact; on the site it is fetched from `logUrl` when the list is opened.
 *  `paceUrl` is where reading speeds are sent (pace/route.ts); without it, as in an artifact, they stay on the device. */
// `bench`: the lab's (eva01) bench tools are on (the turntable, book3d.ts); never on the site
// `start`: Bookish, a lab page of its own: this book goes up onto the turntable once it is drawn in depth
// `replay`: a lab's own start (eva01, eva02): a tap on the shelf away from any book lets the books on screen arrive
// again. `slow`: eva01's bench: as they do, the network is acted out as a slow one, so an arrival is seen held while
// a book's inside comes in (`inside`)
// `fresh`: eva01 keeps nothing on the device, and every visit opens as a new reader's would (Marcos, 8 Dec: "eva01
// should not have cache memory, always open as default view")
export type HunnyData = { shelf: ShelfBook[]; base: string; fonts?: string; keep?: boolean; version?: string; changelog?: string; logUrl?: string; paceUrl?: string; bench?: boolean; start?: string; replay?: boolean; slow?: boolean; fresh?: boolean; /** a lab shows the gold reload key from the start, to be seen */ newer?: boolean; /** and the start's veil, as a returning reader sees it */ veil?: boolean; place?: Record<string, { u: string; i: number }>; packs?: Record<string, [string, number, number]>;
  /** A reader whose words can be changed (a book of one's own, in a page of its own): where its place is kept, when it is
   *  not Hunny's (`key`); the words changed so far, as the books are written (markdown), by "id:lang:unit:block",
   *  each with the words it replaced, so a change lands only on the block it was made on (`edits`); where a change goes (`edit`, and with it the Edit key on a selection); and where the store goes
   *  each time it is kept (`onStore`, so a place can follow the reader to another device). */
  /** its name over the shelf (`name`, Hunny's when not said) */
  name?: string; key?: string; edits?: Record<string, { md: string; was: string }>; edit?: (e: Edit) => void; onStore?: (json: string) => void };
/** A change to a block's words: its book, language, unit and block, its words now and before, as markdown. */
export type Edit = { book: string; lang: Lang; u: string; i: number; k: string; md: string; was: string };

type FaceId = "news" | "garamond" | "literata" | "inter";
type ThemeId = "paper" | "hunny" | "wood" | "night";
type Mode = "scroll" | "snap" | "pages";
/** `picked`: the reading mode was chosen by hand, and under which default (PICKED). Until it is, the mode is the
 *  default, whatever was stored. `pop`: the book's popular quotes are underlined (popular.ts). `lang`: the language
 *  the books are read in, a setting like the typeface (Marcos, 4 Dec: "Can we have the language as a Aa feature
 *  instead of different book"); until it is chosen it is the device's. The app's own words stay in the device's. */
type Settings = {
  size: number;
  face: FaceId;
  lead: number;
  theme: ThemeId;
  /** the way of reading now: the book in hand's own (`modes`) or else the one picked for every book (`home`) */
  mode: Mode;
  /** the way of reading picked for every book */
  home?: Mode;
  /** a book with a way of its own (a book whose words can be changed: Scroll unless another is picked in it) */
  modes?: Record<string, Mode>;
  picked?: number;
  pop: boolean;
  lang?: Lang;
};
const PICKED = 2; // 1: chosen while Snap was the default
/** A place: a unit, a block in it and how far into the block (0 to 1). In pages, also the letter the page begins
 *  on (`c`, counted in the block's text), so a page kept through a change of type starts on the same words. `c`
 *  belongs to one edition: it is never saved. */
type Pos = { u: string; i: number; f: number; c?: number };
/** A bookmark is a place in a book, whatever language it is read in: the editions run paragraph for paragraph
 *  (`lang` is what older stores kept, and is not read). A highlight is of words, so it stays with its language. */
type Mark = { id: string; book: string; lang?: Lang; u: string; i: number; t: number; /** laid by the reader where it was left, one a book (a book whose words can be changed) */ auto?: true };
type High = { id: string; book: string; lang: Lang; u: string; a: { i: number; o: number }; b: { i: number; o: number }; text: string; t: number };
/** `pos` and `open` go by book ("hunny"): a book has one place, kept when its language changes. `v` 3 says so (in
 *  2 they went by edition, "hunny:es", every edition being its own book on the shelf; before that by book, in the
 *  one language the app was in). `speed`: the words read and the time they took, by language (the reading speed).
 *  `id`: this install's random name, sent with its reading speeds and with nothing else. `seen`: what has been
 *  shown once and is not shown again (`rows`: how a kept row gives up its keys). */
/** One of the reader's own sections of the shelf. `hand`: its books lie as the reader put them; until then the one
 *  opened last lies first. The first of them is "My bookshelf"; a book in none of them is in the library. */
type Shelf = { id: string; name?: string; books: string[]; hand?: boolean };
type Store = { v?: number; s: Settings; pos: Record<string, Pos>; marks: Mark[]; highs: High[]; open?: string; speed?: Record<string, { w: number; ms: number }>; id?: string; seen?: { rows?: boolean }; shelves?: Shelf[]; lib?: string[]; libOf?: string; started?: boolean; startLaid?: string[]; laidAs?: number; done?: Record<string, true>; bed?: string; bedOnce?: true; view?: "grid" | "list" };
/** An edition's name where things go by edition (the popular quotes): the book and its language. */
const edKey = (b: { id: string; lang: Lang }) => `${b.id}:${b.lang}`;
/** A language in its own name, as the language setting shows it. */
const OWN: Record<Lang, string> = { en: "English", es: "Español" };

const KEY = "hunny:v1";
const LEADS = [1.42, 1.6, 1.82];
// words to a printed page ("the printed page", below): the 1926 Winnie-the-Pooh's 158 pages hold about 148 each
const WPP = 148;
const FACES: { id: FaceId; name: string; css: string }[] = [
  { id: "news", name: "Newsreader", css: '"Newsreader"' },
  { id: "garamond", name: "Garamond", css: '"EB Garamond"' },
  { id: "literata", name: "Literata", css: '"Literata"' },
  { id: "inter", name: "Inter", css: '"Inter"' },
];
// their colours are tokens in hunny.css (--sw-paper …), not here
const THEMES: ThemeId[] = ["paper", "hunny", "wood", "night"];

const T = {
  en: {
    contents: "Contents", settings: "Settings", share: "Share a quote",
    marks: "Bookmarks", highs: "Highlights", library: "Library", size: "Size", face: "Typeface", lead: "Spacing",
    theme: "Page", map: "The Map", noMarks: "No bookmarks yet. The ribbon key keeps your place, and the ribbon shows when you come back to it.",
    noHighs: "Nothing highlighted yet. Hold a word and drag, then choose Highlight.", update: "A new Hunny is out: load it", end: "The End",
    back: "Back to the library",
    highlight: "Highlight", quote: "Quote", copy: "Copy", remove: "Remove", copied: "Copied", marked: "Bookmarked", unmarked: "Bookmark removed",
    wide: "Wide", square: "Square", shareBtn: "Share", save: "Save", hold: "Or hold the picture to keep it.", left: "min left", end2: "Read",
    themes: { paper: "Paper", hunny: "Hunny", wood: "Wood", night: "Night" }, pagesN: (n: number) => `${n} pages`, toList: "Show the books as a list", toGrid: "Show the books' covers",
    pages: "Chapter", start: "Start", lay: "Bound after it", tapMap: "Pinch or double-tap to look closer",
    langs: { en: "English", es: "Spanish" }, markKey: "Bookmark", popHigh: "Popular highlight",
    noMarksLib: "No bookmarks yet. In a book, the ribbon key keeps your place.", noHighsLib: "Nothing highlighted yet. In a book, hold a word and drag, then choose Highlight.",
    changes: "Changes", close: "Close", asked: "Marcos", bug: "Marcos, a bug",
    mode: "Reading", mScroll: "Scroll", mSnap: "Snap", mPages: "Pages", pop: "Popular quotes", lang: "Language",
    page: "Page", leftCh: (n: number) => `${n} min left`, doneCh: "End of the chapter", turnHint: "Swipe up\nto turn the page", front: "Title page", by: "by", where: "Where you are",
    firstPub: (y: string, who: string) => `First published in ${y} by ${who}`,
    bed: "Bedside", noneBed: "The book you are reading lies here.", mine: "My bookshelf", theLib: "The library", newShelf: "A new shelf", nameIt: "Name this shelf",
    noneMine: "The books you open come to lie here.", noneLib: "Every book is on your shelves.", noneOwn: "Nothing on this shelf.",
    coming: "This book is on its way", noBook: "This book could not be fetched. Try again in a moment.",
    noRest: "The rest of this book did not arrive. Tap here to ask for it again.",
    revert: "Revert", saved: "Saved",
  },
  es: {
    contents: "Índice", settings: "Ajustes", share: "Compartir una cita",
    marks: "Marcadores", highs: "Subrayados", library: "Biblioteca", size: "Tamaño", face: "Letra", lead: "Interlineado",
    theme: "Página", map: "El Mapa", noMarks: "Todavía no hay marcadores. La tecla de la cinta guarda tu lugar, y la cinta aparece cuando volvés a él.",
    noHighs: "Todavía no hay nada subrayado. Mantené el dedo en una palabra y arrastrá, después elegí Subrayar.", update: "Hay un Hunny nuevo: cargalo", end: "Fin",
    back: "Volver a la biblioteca",
    highlight: "Subrayar", quote: "Citar", copy: "Copiar", remove: "Quitar", copied: "Copiado", marked: "Marcado", unmarked: "Marcador quitado",
    wide: "Ancha", square: "Cuadrada", shareBtn: "Compartir", save: "Guardar", hold: "O mantené el dedo en la imagen para guardarla.", left: "min", end2: "Leído",
    themes: { paper: "Papel", hunny: "Hunny", wood: "Bosque", night: "Noche" }, pagesN: (n: number) => `${n} páginas`, toList: "Ver los libros en lista", toGrid: "Ver las portadas de los libros",
    pages: "Capítulo", start: "Inicio", lay: "Encuadernado después", tapMap: "Pellizcá o tocá dos veces para acercarte",
    langs: { en: "Inglés", es: "Español" }, markKey: "Marcador", popHigh: "Subrayado popular",
    noMarksLib: "Todavía no hay marcadores. En un libro, la tecla de la cinta guarda tu lugar.", noHighsLib: "Todavía no hay nada subrayado. En un libro, mantené el dedo en una palabra y arrastrá, después elegí Subrayar.",
    changes: "Cambios", close: "Cerrar", asked: "Marcos", bug: "Marcos, un bicho",
    mode: "Lectura", mScroll: "Continuo", mSnap: "Pantallas", mPages: "Páginas", pop: "Citas populares", lang: "Idioma",
    page: "Página", leftCh: (n: number) => `faltan ${n} min`, doneCh: "Fin del capítulo", turnHint: "Deslizá hacia arriba\npara pasar la página", front: "Portada", by: "por", where: "Dónde vas",
    firstPub: (y: string, who: string) => `Publicado por primera vez en ${y} por ${who}`,
    bed: "Mesita de noche", noneBed: "Aquí queda el libro que estás leyendo.", mine: "Mi estante", theLib: "La biblioteca", newShelf: "Un estante nuevo", nameIt: "Ponele nombre",
    noneMine: "Los libros que abrís vienen a quedar acá.", noneLib: "Todos los libros están en tus estantes.", noneOwn: "Nada en este estante.",
    coming: "Este libro está en camino", noBook: "No se pudo traer este libro. Probá de nuevo en un momento.",
    noRest: "El resto del libro no llegó. Tocá acá para pedirlo de nuevo.",
    revert: "Revertir", saved: "Guardado",
  },
};

// ---------- small things ----------

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", html = ""): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html) el.innerHTML = html;
  return el;
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const uid = () => Math.random().toString(36).slice(2, 10);

const ICON = {
  // Revert (a turn back) and Save (a tick): the keys of a reader whose words can be changed
  undo: `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.8L5.8 7 9 10.2"/><path d="M6.2 7H13a5 5 0 0 1 0 10H8.5"/></svg>`,
  tick: `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 11.6l3.9 3.9 7.7-8.8"/></svg>`,
  toc: `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M3.5 6.5h15M9.5 11h9M3.5 15.5h15"/></svg>`,
  aa: `<svg width="24" height="22" viewBox="0 0 24 22" fill="currentColor" style="font-variation-settings:'opsz' 6"><text x="0" y="17" font-family="Bodoni Moda, Georgia, serif" font-weight="600" font-size="13">A</text><text x="9" y="17" font-family="Bodoni Moda, Georgia, serif" font-weight="600" font-size="19">A</text></svg>`,
  mark: `<svg width="18" height="22" viewBox="0 0 18 22" fill="none"><path d="M3.75 2.75h10.5v16.5L9 15.2l-5.25 4.05z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter"/><path class="bm-fill" d="M3.75 2.75h10.5v16.5L9 15.2l-5.25 4.05z" stroke-width="1.5"/></svg>`,
  back: `<svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><path d="M7.5 1.5L2.5 7l5 5.5"/></svg>`,
  // the way back to the shelf: a small cottage with a round door (Marcos, 3 Dec: "Cute home icon here")
  home: `<svg width="22" height="22" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2.4 8.6L9 2.6l6.6 6"/><path d="M4.4 7.4v8.1h9.2V7.4"/><path d="M7.6 15.5v-3.1a1.4 1.4 0 0 1 2.8 0v3.1"/><path d="M12.7 5.8V3.5"/></svg>`,
  x: `<svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"><path d="M2 2l8 8M10 2l-8 8"/></svg>`,
  // a newer Hunny is out: a turn of an arrow, in gold (Marcos, 8 Dec: "a golden reload icon next to the list icon")
  reload: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.6 9.6a5.7 5.7 0 1 1-1.7-4.6"/><path d="M13.6 2.2v3.4h-3.4"/></svg>`,
  hi: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 13h10" stroke-linecap="square"/><path d="M5 10.5l1.2-3.6L11 2.1l2.4 2.4-4.8 4.8z" stroke-linejoin="miter"/></svg>`,
  qt: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2 12.5V9.2C2 6.1 3.4 4.2 6.3 3.5l.5 1.2C5.2 5.3 4.5 6.4 4.5 8H7v4.5zm7 0V9.2c0-3.1 1.4-5 4.3-5.7l.5 1.2c-1.6.6-2.3 1.7-2.3 3.3H14v4.5z"/></svg>`,
  cp: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5.5" y="5.5" width="8" height="8"/><path d="M10.5 3.5v-1h-8v8h1" stroke-linecap="square"/></svg>`,
  bin: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.6 9h6.8l.6-9M6.6 7v4M9.4 7v4" stroke-linecap="square"/></svg>`,
  lead: (n: number) =>
    `<svg width="18" height="14" viewBox="0 0 18 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="square">${[0, 1, 2]
      .map((k) => `<path d="M2 ${7 + (k - 1) * (2.5 + n * 1.6)}h14"/>`)
      .join("")}</svg>`,
  ribbon: `<svg width="18" height="24" viewBox="0 0 18 24" fill="currentColor"><path d="M3 1h12v21l-6-4.6L3 22z"/></svg>`,
};

// iOS has no vibration: a hidden switch gives its tick (lib/histok/haptic.ts, inlined so the page needs nothing else)
let sw: HTMLLabelElement | null = null;
function tick() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(6);
    } catch {}
    return;
  }
  if (!sw) {
    sw = document.createElement("label");
    const i = document.createElement("input");
    i.type = "checkbox";
    i.setAttribute("switch", "");
    i.tabIndex = -1;
    sw.appendChild(i);
    sw.setAttribute("aria-hidden", "true");
    sw.style.cssText = "position:fixed;left:-100px;top:-100px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    document.body.appendChild(sw);
  }
  sw.click();
}
const haptic = { select: tick, complete: () => (tick(), setTimeout(tick, 90)) };

/** The app speaks the device's language (Marcos, 4 Dec: "Have the ui same as the users device (if non detected go
 *  with English)"): the first of the device's languages that is one of ours, and English when none is. */
function deviceLang(): Lang {
  const said = typeof navigator === "undefined" ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const l of said) {
    const two = (l || "").slice(0, 2).toLowerCase();
    if (two === "en" || two === "es") return two;
  }
  return "en";
}

function loadStore(fresh = false, key = KEY): Store {
  const def: Store = { v: 3, s: { size: 19, face: "news", lead: 1, theme: "paper", mode: "pages", pop: true }, pos: {}, marks: [], highs: [] };
  if (fresh) return def;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return def;
    const st = JSON.parse(raw) as Store;
    const s = { ...def.s, ...st.s };
    // Pages is where a reader starts (Marcos, 3 Dec: "pagination by default"). A way of reading stored before that
    // was chosen against another default, or never chosen: it starts over from this one, once.
    if (s.picked !== PICKED) {
      s.mode = def.s.mode;
      delete s.home;
    }
    // the reader starts on the shelf, in the way of reading every book has; a book of its own puts on its own as it
    // opens (`modeFor`)
    s.home = s.home ?? s.mode;
    s.mode = s.home;
    const out: Store = { ...def, ...st, s, v: 3 };
    const v = st.v ?? 1;
    if (v < 3) {
      // A store from before the language was a setting. Its places went by edition (v 2: every edition was a book
      // of its own on the shelf) or by book, in the one language the app was in (before that). Now a book has one
      // place, and the language is the one that was being read: the app's (before v 2), else the open book's, else
      // the one with more places kept, else the device's.
      const was = s as Settings & { said?: boolean };
      delete was.said;
      const isLang = (x: unknown): x is Lang => x === "en" || x === "es";
      const places = Object.entries(st.pos ?? {});
      const kept = (l: Lang) => places.filter(([k]) => k.endsWith(`:${l}`)).length;
      const openLang = st.open?.split(":")[1];
      let lang: Lang | undefined = v < 2 ? (isLang(s.lang) ? s.lang : undefined) : isLang(openLang) ? openLang : undefined;
      if (!lang && kept("en") !== kept("es")) lang = kept("en") > kept("es") ? "en" : "es";
      s.lang = lang ??= deviceLang();
      out.pos = {};
      for (const [k, at] of places) {
        const [id, l] = k.split(":");
        if (!l || l === lang || !(id in out.pos)) out.pos[id] = at;
      }
      out.open = st.open?.split(":")[0];
      // a bookmark kept in both languages at the same paragraph is one bookmark
      const seen = new Set<string>();
      out.marks = (st.marks ?? []).filter((m) => {
        const k = `${m.book}|${m.u}|${m.i}`;
        return !seen.has(k) && !!seen.add(k);
      });
      // a highlight is of one language's words; one from before v 2 was made in the language the app was in
      out.highs = (st.highs ?? []).map((m) => ({ ...m, lang: m.lang ?? lang! }));
    }
    return out;
  } catch {
    return def;
  }
}

// ---------- the frame (vvs), measured as components/vvv/inset.ts does ----------

// A keyboard is not a bar (Marcos, 14 Dec, typing in Hobbitaciones: "There's this bug when I open the keyboard with
// vvv"): the visual viewport shrinks for it, the frame shrank with it, and the phone slid the page as well, so the
// frame was cut twice, down to a strip of paper with the page laid again inside it. While words are being typed, or
// whenever the visual viewport is short by more than a bar could be, the frame stays whole and the keyboard goes over
// its foot; the phone slides the page to the caret, and the frame's top is drawn again below the cut (watchVvvCut).
// (BAR_MAX and keyboardNear: components/vvv/measure.ts, shared by every vvv)

function frameInsets(root: HTMLElement, gutter = 6, onSat?: (sat: number) => void) {
  const probe = h("div");
  probe.style.cssText = "position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  const vh = ["100lvh", "100svh", "100dvh"].map((v) => {
    const el = h("div");
    el.style.cssText = `position:fixed;left:0;top:0;width:0;height:${v};visibility:hidden;pointer-events:none`;
    document.body.appendChild(el);
    return el;
  });
  document.body.appendChild(probe);
  const measure = () => {
    const cs = getComputedStyle(probe);
    const sat = parseFloat(cs.paddingTop) || 0;
    const sab = parseFloat(cs.paddingBottom) || 0;
    const L = vh[0].getBoundingClientRect().height;
    const seen = window.visualViewport?.height ?? window.innerHeight;
    const short = L - seen;
    // (a keyboard on its way up or down passes through bar-sized heights: none of them is a bar, `keyboardNear`)
    const bar = Math.max(0, L - vh[1].getBoundingClientRect().height, L - vh[2].getBoundingClientRect().height, short <= BAR_MAX && !keyboardNear() ? short : 0);
    root.style.setProperty("--ft", `${Math.round(sat + gutter)}px`);
    root.style.setProperty("--fb", `${Math.round(Math.max(bar, sab) + gutter)}px`);
    onSat?.(sat);
  };
  measure();
  // the keyboard going down sends its last resize before the focus has gone: measure again once it has settled
  let later = 0;
  let settled = 0;
  const onFocus = () => {
    clearTimeout(later);
    clearTimeout(settled);
    measure();
    later = window.setTimeout(measure, 450);
    settled = window.setTimeout(measure, KB_SETTLE + 50);
  };
  window.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("resize", measure);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  return () => {
    clearTimeout(later);
    clearTimeout(settled);
    window.removeEventListener("resize", measure);
    window.visualViewport?.removeEventListener("resize", measure);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("focusout", onFocus);
    [probe, ...vh].forEach((e) => e.remove());
  };
}

// ---------- segmented control with a sliding pill ----------

function segmented(items: { v: string; html: string }[], value: string, on: (v: string) => void) {
  const el = h("div", "seg");
  const pill = h("i", "pill");
  el.appendChild(pill);
  const btns = items.map((it) => {
    const b = h("button", "", it.html);
    b.type = "button";
    b.onclick = () => {
      if (cur === it.v) return;
      set(it.v, true);
      haptic.select();
      on(it.v);
    };
    el.appendChild(b);
    return b;
  });
  let cur = value;
  const sx = new Spring(0, (x) => (pill.style.transform = `translateX(${x}px)`));
  const sw = new Spring(0, (w) => (pill.style.width = `${w}px`));
  const place = (anim: boolean) => {
    const i = items.findIndex((x) => x.v === cur);
    const b = btns[i];
    if (!b || !b.offsetWidth) return;
    const x = b.offsetLeft - 3;
    if (anim) {
      sx.to(x, SPRINGS.lively);
      sw.to(b.offsetWidth, SPRINGS.lively);
    } else {
      sx.jump(x);
      sw.jump(b.offsetWidth);
    }
    btns.forEach((bb, k) => bb.classList.toggle("on", k === i));
  };
  pill.style.left = "3px";
  const set = (v: string, anim = false) => {
    cur = v;
    place(anim);
  };
  return { el, set, place: () => place(false) };
}

// ---------- a switch: on or off, its knob on a spring ----------

function switcher(on: boolean, label: string, change: (on: boolean) => void, cls = "") {
  const el = h("button", `tog${cls ? ` ${cls}` : ""}`, "<i></i>");
  el.type = "button";
  el.setAttribute("role", "switch");
  el.setAttribute("aria-label", label);
  const knob = el.firstElementChild as HTMLElement;
  // the knob's run: the track's width less the knob and the rim either side of it (hunny.css, .tog)
  const x = new Spring(on ? 1 : 0, (v) => (knob.style.transform = `translateX(${(v * 18).toFixed(2)}px)`));
  const paint = () => {
    el.classList.toggle("on", on);
    el.setAttribute("aria-checked", `${on}`);
  };
  paint();
  x.jump(on ? 1 : 0);
  el.onclick = () => {
    on = !on;
    paint();
    x.to(on ? 1 : 0, SPRINGS.lively);
    haptic.select();
    change(on);
  };
  return el;
}

// ---------- the reader ----------

/** Bumped, the site's Hunny starts clean once on its next load: its store and what it keeps on the device go (Marcos,
 *  9 Dec: "clean up the cache of the magi0s instances on reload"). Not in an artifact (no `logUrl`). */
const WIPE = "1";

export function mountHunny(host: HTMLElement, data: HunnyData): () => void {
  if (data.logUrl && !data.fresh) {
    try {
      if (localStorage.getItem(`${KEY}:wiped`) !== WIPE) {
        localStorage.removeItem(KEY);
        localStorage.setItem(`${KEY}:wiped`, WIPE);
        void wipeDevice();
      }
    } catch {
      // a private window
    }
  }
  // a reader who has been here before starts behind the veil (below): Sanders in gold on the felt
  let cached = !!data.veil;
  try {
    cached ||= !data.fresh && !!localStorage.getItem(data.key ?? KEY);
  } catch {
    // a private window
  }
  const store = loadStore(!!data.fresh, data.key ?? KEY);
  if (data.packs) usePacks(data.packs); // an artifact's drawings come packed (pictures.ts, "packed")
  // a lab's own start (eva01, eva02): a book with no place yet, or one still at its front, lies open where the thing
  // being checked shows, so its first opening passes its pages (Marcos, 5 Dec: "You didn't do the multiple page flip
  // when the book is halfway": the lab had kept no place past the front, and a book there opens at its start)
  for (const [id, at] of Object.entries(data.place ?? {})) {
    const was = store.pos[id];
    if (!was || was.u === FRONT || was.u === "note") store.pos[id] = { u: at.u, i: at.i, f: 0 };
  }
  let saveT = 0;
  const saveNow = () => {
    clearTimeout(saveT);
    if (data.fresh) return;
    const json = JSON.stringify(store);
    try {
      localStorage.setItem(data.key ?? KEY, json);
    } catch {}
    data.onStore?.(json);
  };
  const save = () => {
    clearTimeout(saveT);
    saveT = window.setTimeout(saveNow, 250);
  };
  const S = store.s;
  // the app's own words are in the device's language; a book's pages are in the book's (`tb`)
  const UI = deviceLang();
  const t = () => T[UI];
  const tb = () => T[book?.lang ?? UI];
  const ids = data.shelf.map((b) => b.id);
  const partsOf = (id: string, lang?: Lang) => (lang ? data.shelf.find((b) => b.id === id)?.eds[lang] : undefined);
  // the languages there are books in, the device's first; the one they are read in is a setting (the Aa sheet)
  const langs = ([UI, UI === "en" ? "es" : "en"] as Lang[]).filter((l) => data.shelf.some((b) => b.eds[l]));
  if (!S.lang || !langs.includes(S.lang)) S.lang = langs[0];

  // ---------- the books, in parts ----------
  // Marcos, 4 Dec: "the books cannot be download at once, cascade load the covers (have leather bound plain
  // placeholders), and the first few pages, so if the user picks the book we start downloading the rest in the
  // background". The page comes with the list of the books and none of their words (parts.ts). Each edition is
  // fetched in two parts:
  //   its head   when the shelf is shown, one book after another, My bookshelf first and then the library
  //              (`bringBooks`, below). Until it is in, the book lies on the shelf plainly bound. With it the book has
  //              its cloth, its stamping, its contents and its first pages, and can be opened.
  //   its rest   when the book is picked (`openBook`). A chapter whose words have not arrived shows its heading
  //              and waits (`buildUnit`); they come in under it (`wordsIn`).
  // A part that could not be fetched is asked for again when it is next wanted; nothing here throws.
  const have = new Map<string, Book>(); // the editions in hand, by edKey: whole, or their first pages with the rest to come
  const pops = new Map<string, Pop[]>(); // their popular passages, as far as they have arrived
  const stamps: Record<string, string> = {}; // each drawing's version, by its name ("pooh/c1"), as the heads give them
  const heads = new Map<string, Promise<Book | null>>(); // on their way
  const rests = new Map<string, Promise<boolean>>();
  const part = <P>(at: string): Promise<P> => text(at, !data.keep).then((json) => JSON.parse(json) as P);
  // a block's words as the books are written (markdown) and back: verse keeps its lines, a heading its own words
  const toHtml = (md: string, k: string) => (k === "v" ? md.split("\n").map(inline).join("<br>") : inline(md));
  const toMd = (html: string) =>
    html
      .replace(/<br>/g, "\n")
      .replace(/<\/?(strong|b)>/g, "**")
      .replace(/<\/?(em|i)>/g, "*")
      .replace(/<\/?s>/g, "~~")
      .replace(/<[^>]+>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&nbsp;|\u00a0/g, " ")
      .replace(/&amp;/g, "&");
  /** The words changed in a reader whose words can be changed (`data.edits`) go into a unit's blocks as they arrive. */
  function changed(id: string, lang: Lang, u: string, blocks: Block[]) {
    if (!data.edits) return;
    const same = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
    const pre = `${id}:${lang}:${u}:`;
    const lost: { md: string; was: string }[] = [];
    for (const b of blocks) {
      const e = b.i === undefined ? undefined : data.edits[`${pre}${b.i}`];
      // a change is kept with the words it replaced: if the book has moved on under it, it stays out
      if (!e) continue;
      if (same(toMd(b.html ?? ""), e.was)) b.html = toHtml(e.md, b.k);
      else lost.push(e);
    }
    // A change whose block moved (words added above it in a new Hunny) is found by the words it replaced, anywhere in
    // the unit (Marcos, 14 Dec: "when you push changes to hunny is overwriting the edits I've made of hobbitaciones").
    // One the book has since taken in has no block with those words left, and rests.
    for (const e of lost) {
      if (same(e.md, e.was)) continue;
      moved(e);
    }
    for (const [k, e] of Object.entries(data.edits)) if (k.startsWith(pre) && !blocks.some((b) => `${pre}${b.i}` === k)) moved(e);
    // laid on the block where its words are now, and kept under that block too, so the next change to it is sent
    // with the words the book had
    function moved(e: { md: string; was: string }) {
      const b = blocks.find((x) => x.html !== undefined && x.i !== undefined && same(toMd(x.html), e.was));
      if (!b) return;
      const k = `${pre}${b.i}`;
      const later = data.edits![k];
      // a change made since on top of this one, under the block's new place: it is the one shown
      const md = later && same(later.was, e.md) ? later.md : e.md;
      b.html = toHtml(md, b.k);
      data.edits![k] = { md, was: e.was };
    }
  }
  /** The language a book is read in now: the one set, or, when the book has no edition in it, the one it has. */
  const langOf = (id: string): Lang | undefined => (partsOf(id, S.lang) ? S.lang : (["en", "es"] as Lang[]).find((l) => partsOf(id, l)));
  /** A book as it is read now, once it is in hand: its edition in the language set, or, when it has none, in the
   *  one it has. */
  const ed = (id: string) => have.get(`${id}:${langOf(id)}`);
  /** An edition's head: in hand, or fetched now. Null when it could not be had. */
  function needHead(id: string, lang = langOf(id)): Promise<Book | null> {
    const key = `${id}:${lang}`;
    const got = have.get(key);
    const at = partsOf(id, lang);
    if (got || !at) return Promise.resolve(got ?? null);
    let p = heads.get(key);
    if (!p) {
      p = part<Head>(at.head).then(
        (hd) => {
          heads.delete(key);
          if (!Array.isArray(hd?.book?.units)) return null; // not a head: as good as not had
          Object.assign(stamps, hd.stamps);
          for (const u of hd.book.units) if (!u.late) changed(hd.book.id, hd.book.lang, u.id, u.blocks);
          pops.set(key, hd.pop ?? []);
          have.set(key, hd.book);
          headIn(hd.book);
          return hd.book;
        },
        () => {
          heads.delete(key);
          return null;
        },
      );
      heads.set(key, p);
    }
    return p;
  }
  /** The rest of an edition: in hand, or fetched now. Says whether the book is whole. */
  function needRest(b: Book): Promise<boolean> {
    const key = edKey(b);
    const at = partsOf(b.id, b.lang);
    if (!partial(b) || !at) return Promise.resolve(!partial(b));
    let p = rests.get(key);
    if (!p) {
      p = part<Rest>(at.rest).then(
        (r) => {
          rests.delete(key);
          if (r?.units) {
            for (const [u, blocks] of Object.entries(r.units)) changed(b.id, b.lang, u, blocks);
            join(b, r);
            pops.set(key, [...(pops.get(key) ?? []), ...(r.pop ?? [])]);
          }
          if (partial(b)) restOut(b);
          else restIn(b);
          return !partial(b);
        },
        () => {
          rests.delete(key);
          restOut(b);
          return false;
        },
      );
      rests.set(key, p);
    }
    return p;
  }
  /** Where a drawing is fetched from: its file, and its version where its book's head gave one. */
  const addr = (src: string) => `${data.base}${src}.webp${stamps[src] ? `?v=${stamps[src]}` : ""}`;
  /** A unit's drawings' addresses, in order: known from the book's head, before its words are in. */
  const addrsIn = (u: Unit) => drawings(u).map((x) => addr(x.src!));
  /** A book's drawings, in reading order (its cover's first). The editions of a book share them. */
  const addrsOf = (b: Book) => [...(b.cover.art ? [addr(b.cover.art.src)] : []), ...(b.cover.frontis ? [addr(b.cover.frontis.src)] : []), ...b.units.flatMap(addrsIn)];
  /** A book's editions in hand, the one being read first. */
  const edsOf = (id: string) => [ed(id), ...langs.map((l) => have.get(`${id}:${l}`)).filter((b) => b !== ed(id))].filter((b): b is Book => !!b);
  // the line under "Library" in the dock: the language the shelf is in, in its own name
  const shelfSub = () => OWN[S.lang ?? UI];

  const root = h("div", "hb");
  root.dataset.theme = S.theme;
  root.dataset.face = S.face;
  if (!["scroll", "snap", "pages"].includes(S.mode)) S.mode = "snap";
  S.home = S.home ?? S.mode; // (a store made fresh has no way picked for every book yet: the one it starts in)
  root.dataset.mode = S.mode;
  root.dataset.pop = S.pop ? "1" : "0";
  root.style.setProperty("--fs", `${S.size}px`);
  root.style.setProperty("--lh", `${LEADS[S.lead]}`);
  host.appendChild(root);
  const cleanups: (() => void)[] = [];
  // the status bar's height: a frame slid up by a keyboard is drawn again below it, as a vvs frame starts below it
  let satNow = 0;
  cleanups.push(frameInsets(root, 6, (sat) => (satNow = sat)));
  document.documentElement.lang = UI;

  const frame = h("div", "hb-frame");
  root.appendChild(frame);
  // vvv under a keyboard (components/vvv/measure.ts, watchVvvCut): the frame's top, slid out of sight, is drawn again
  // below the cut, a gutter of black under it and the frame's own curve, so it never shows cropped flat
  const GUTTER = 6;
  let cutNow = 0;
  let cutSeen = false;
  cleanups.push(
    watchVvvCut(frame, (cut) => {
      cutNow = cut;
      if (cut > 0) cutSeen = true;
      frame.style.setProperty("--cut", cut > 0 ? `${cut + satNow + GUTTER}px` : "0px");
      if (data.edit) placeKeys();
    }),
  );
  // A keyboard never moves, shrinks or cuts the frame (components/vvv/measure.ts, holdVvv; Marcos, 14 Dec: "the
  // keyboard shrinking the vignette should be something that cannot happen on vvv"): it goes over the frame's foot,
  // the words make room under them as tall as it is (`--kb`), and the line being typed is kept above it (`keepCaret`).
  let kbNow = 0;
  cleanups.push(
    holdVvv(root, (kb) => {
      if (kb === kbNow) return;
      kbNow = kb;
      root.style.setProperty("--kb", `${kb}px`);
      if (data.edit) {
        placeKeys();
        keepCaret();
      }
    }),
  );

  // ---------- the veil ----------
  // Hunny starting, or a new Hunny coming in: the screen goes to the shelf's felt with Sanders in gold on it and a line
  // under him filling as it loads; it lifts, Sanders and his line first, the felt a moment after (Marcos, 9 Dec: "fade
  // sanders a bit sooner than the felp cover"; "as well as starup screen when there's a state cached").
  const VEIL = "hunny:veil";
  /** `s`: Sanders already in gold, as a picture (one brought across a reload, below), shown as it is */
  function veil(full: boolean, s?: string) {
    const v = h("div", "hb-veil");
    v.dataset.foil = "gold";
    const sanders = s ? `<img class="hb-veil-img" alt="" src="${s}">` : `<span class="ink" data-src="${addr("hunny/cover")}"></span>`;
    v.innerHTML = `<span class="hb-veil-s">${sanders}</span><i class="hb-veil-bar"><i></i></i>`;
    if (full) v.classList.add("on", "full");
    frame.appendChild(v);
    drawInks(v);
    return v;
  }
  const unveil = (v: HTMLElement) => {
    v.classList.add("off");
    window.setTimeout(() => v.remove(), 1100);
  };
  /** The veil as it is, to be laid again on the reloaded page's first frame (veil0.ts): where its frame, Sanders and
   *  his line are, and Sanders in gold as a finished picture, made here from the drawing in hand. */
  async function carry(v: HTMLElement) {
    const at = (el: Element) => {
      const r = el.getBoundingClientRect();
      return [r.left, r.top, r.width, r.height].map((x) => Math.round(x * 10) / 10);
    };
    const sp = v.querySelector(".hb-veil-s")!;
    const st = getComputedStyle(v);
    const out = { f: at(v), r: st.borderRadius || "0", bg: st.backgroundColor, k: at(sp), b: at(v.querySelector(".hb-veil-bar")!), gold: st.getPropertyValue("--foil").trim(), s: "" };
    try {
      const im = await Promise.race([picture(addr("hunny/cover")), new Promise<null>((r) => setTimeout(() => r(null), 800))]);
      if (im) {
        const k = 2;
        const [, , w, hh] = out.k;
        const c = document.createElement("canvas");
        c.width = Math.round(w * k);
        c.height = Math.round(hh * k);
        const x = c.getContext("2d")!;
        const sc = Math.min(c.width / im.naturalWidth, c.height / im.naturalHeight);
        x.drawImage(im, (c.width - im.naturalWidth * sc) / 2, (c.height - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
        // the gold as the stylesheet lays it on him (hunny.css, .hb-veil-s .ink: 160deg, hi, foil 45%, lo 70%, hi)
        const a = (160 * Math.PI) / 180;
        const dx = Math.sin(a);
        const dy = -Math.cos(a);
        const L = Math.abs(c.width * dx) + Math.abs(c.height * dy);
        const g = x.createLinearGradient(c.width / 2 - (dx * L) / 2, c.height / 2 - (dy * L) / 2, c.width / 2 + (dx * L) / 2, c.height / 2 + (dy * L) / 2);
        const hi = st.getPropertyValue("--foil-hi").trim();
        g.addColorStop(0, hi);
        g.addColorStop(0.45, out.gold);
        g.addColorStop(0.7, st.getPropertyValue("--foil-lo").trim());
        g.addColorStop(1, hi);
        x.globalCompositeOperation = "source-in";
        x.fillStyle = g;
        x.fillRect(0, 0, c.width, c.height);
        out.s = c.toDataURL("image/png");
      }
    } catch {
      // without him, the frame and the line still carry over
    }
    try {
      sessionStorage.setItem(VEIL, JSON.stringify(out));
    } catch {
      try {
        sessionStorage.setItem(VEIL, JSON.stringify({ ...out, s: "" }));
      } catch {}
    }
  }
  {
    let back = false;
    let s: string | undefined;
    try {
      const raw = sessionStorage.getItem(VEIL);
      back = !!raw;
      if (raw) s = (JSON.parse(raw) as { s?: string }).s || undefined;
      sessionStorage.removeItem(VEIL);
    } catch {
      // no session storage in this frame
    }
    if (back || cached) {
      const v = veil(true, s);
      // the first frame's veil (veil0.ts) gives way once this one is painted over it
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("hb-veil0")?.remove()));
      const bar = v.querySelector<HTMLElement>(".hb-veil-bar i")!;
      // a new version already loaded its line full; a start fills it as the shelf comes in
      if (back) bar.style.width = "100%";
      else {
        bar.style.width = "8%";
        requestAnimationFrame(() => requestAnimationFrame(() => (bar.style.width = "64%")));
      }
      // it lifts on a shelf already whole: the books in view in their own cloth and done arriving, so there is no
      // arrival to see. If that takes too long, it lifts anyway, and the books arrive as they always do (Marcos,
      // 9 Dec: "We try to avoid doing the magical reveal if we can get the images before that")
      const t0 = performance.now();
      const MIN = back ? 500 : 900;
      const TOO_LONG = 3500;
      let fonts = false;
      void (document.fonts?.ready ?? Promise.resolve()).then(
        () => (fonts = true),
        () => (fonts = true),
      );
      const whole = () => {
        const fr = lib.getBoundingClientRect();
        let seen = 0;
        for (const card of lib.querySelectorAll<HTMLElement>(".lib-card")) {
          const r = card.getBoundingClientRect();
          if (!r.height || r.bottom < fr.top || r.top > fr.bottom) continue;
          seen++;
          if (card.classList.contains("plain") || card.classList.contains("due") || card.classList.contains("struck")) return false;
        }
        return seen > 0;
      };
      const watch = window.setInterval(() => {
        const t = performance.now() - t0;
        if (t < MIN || (!(fonts && whole()) && t < TOO_LONG)) return;
        clearInterval(watch);
        bar.style.width = "100%";
        window.setTimeout(() => unveil(v), 420);
      }, 120);
      cleanups.push(() => clearInterval(watch));
    }
  }
  const lib = h("div", "hb-screen hb-lib");
  const shade = h("div", "hb-shade");
  const read = h("div", "hb-screen hb-read");
  const fly = h("div", "hb-fly");
  const toast = h("div", "hb-toast");
  // where a book's cover is carried while it opens: over the reader, seen in depth
  // (the reader's page is the book's top leaf: the body of the book is carried under it, its front board over it)
  const lift = h("div", "hb-lift");
  const liftUnder = h("div", "hb-lift under");
  frame.append(lib, shade, liftUnder, read, lift, fly, toast);
  const W = () => frame.clientWidth;
  const stillPlease = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // the books' covers, painted (cover.ts): one canvas a book, lit as one surface, its stamping in the cloth
  const fronts = covers(root, data.fonts);
  cleanups.push(fronts.drop);
  // the books in depth (book3d.ts), once they have come: see "the books in depth", at the start
  let deep: Shelf3D | null = null;
  /** The book read to its end that is being read again (`openBook`): it stops being read once past its front pages. */
  let rereading = "";

  // ---------- toast ----------
  const toastY = new Spring(-80, (y) => (toast.style.transform = `translate(-50%, ${y}px)`));
  let toastT = 0;
  /** Typing in the words (data.edit): the reader's own keys stand aside. */
  const isEd = (el: EventTarget | null) => el instanceof HTMLElement && el.isContentEditable;
  /** the blocks changed on the page and not yet kept, each with its words before and whose they are (`keepEdits`) */
  const dirty = new Map<HTMLElement, { was: string; b: Book; u: Unit }>();
  let edT = 0;
  const say = (s: string) => {
    toast.textContent = s;
    toastY.to(16, SPRINGS.lively);
    clearTimeout(toastT);
    toastT = window.setTimeout(() => toastY.to(-80, SPRINGS.snappy), 1400);
  };

  // ---------- library ----------
  // The shelf is in sections (Marcos, 4 Dec: "The ui will have two sections (no longer languages, remember?) up is:
  // my bookshelf ; below: the library ; opening a book sends it to my bookshelf, I can long press to drag and drop
  // between sections, by default the most recent goes on top unless the user dragged them, we can drag it into a new
  // section"). The reader's sections are kept in the store, My bookshelf first; the library is every book that is in
  // none of them, in the order the books came in unless the reader has laid them otherwise.
  const shelves = () => {
    const all = (store.shelves ??= [{ id: "mine", books: [] }]);
    if (!all.length) all.push({ id: "mine", books: [] });
    return all;
  };
  if (!store.shelves) {
    // a reader from before the sections: the books they have a place in are theirs, the open one first
    shelves()[0].books = ids.filter((id) => store.pos[id]).sort((x, y) => +(y === store.open) - +(x === store.open));
  }
  const known = (list: string[]) => [...new Set(list)].filter((id) => ids.includes(id));
  // Over the sections, the bedside (Marcos, 6 Dec: "top most section, only the current book goes there and let's
  // make it bigger, let's try 50% bigger so you only get a hint of more books at the bottom"): the book being read,
  // alone. Opening another puts that one there and the one it replaces at the top of My bookshelf (`shelve`).
  const bed = () => (store.bed && ids.includes(store.bed) ? store.bed : undefined);
  const shelved = () => new Set([...shelves().flatMap((sh) => sh.books), ...(bed() ? [bed()!] : [])]);
  /** A book lying in the library: only its cover is brought, until it is taken from there (`fetchBook`). */
  const inLib = (id: string) => !shelved().has(id);
  // The books that start on My bookshelf (book.json `start`; Marcos, 6 Dec: "Only the two Pooh books start in the
  // shelf. Mine first by default (it can be moved of course, it just starts there)"), in the shelf's order, laid
  // there once for each reader: one moved away stays away, and a reader who had books there keeps theirs first.
  // A book given `start` later is laid there once too, for a reader whose shelf was laid before it (Peter and Wendy;
  // Marcos, 6 Dec: "Move Peter Pan to the bookshelf"): `startLaid` keeps which have been, and a reader from before
  // it had the two that started then.
  // The shelf as a new reader finds it, laid once more for every reader when it changes (LAID): the first book that
  // starts on the shelf at the bedside, the rest of them on My bookshelf, every other book in the library. Places in
  // the books, and shelves the reader named, are kept (Marcos, 8 Dec, of eva01's fresh shelf: "What you see on
  // eva01. Push that to magi0s").
  const LAID = 2;
  if (store.started && (store.laidAs ?? 1) < LAID) {
    const starts = data.shelf.filter((b) => b.start).map((b) => b.id);
    store.bed = starts[0];
    store.bedOnce = true;
    const mine = shelves()[0];
    mine.books = starts.slice(1);
    for (const sh of shelves().slice(1)) sh.books = sh.books.filter((x) => !starts.includes(x));
    delete store.lib;
    delete store.libOf;
    store.startLaid = starts;
    store.laidAs = LAID;
    save();
  }
  store.laidAs = LAID;
  {
    const laid = new Set(store.startLaid ?? (store.started ? ["hunny", "pooh"] : []));
    const fresh = data.shelf.filter((b) => b.start && !laid.has(b.id)).map((b) => b.id);
    const on = shelved();
    shelves()[0].books.push(...fresh.filter((id) => !on.has(id)));
    if (fresh.length || !store.startLaid) {
      store.started = true;
      store.startLaid = [...laid, ...fresh];
      save(); // kept now, or a book moved off the shelf before anything else is saved would come back
    }
  }
  if (!store.bedOnce) {
    // the first time: the book open, or else the first on My bookshelf, goes to the bedside
    store.bedOnce = true;
    const first = store.open && ids.includes(store.open) ? store.open : known(shelves()[0].books)[0];
    if (first) {
      store.bed = first;
      for (const sh of shelves()) sh.books = sh.books.filter((x) => x !== first);
    }
  }
  // The library stands in the shelf's own order (book.json `order`, the order Marcos keeps on Bookshelf), or in the
  // one the reader dragged it into, but only while the shelf's order is still the one it was dragged against
  // (`libOf`): when the shelf's order changes, the library takes it (Marcos, 6 Dec: "Why the books don't have the
  // order of the bookshelf?" A library dragged before 2.7.1 had kept the old order on his phone).
  const libIds = () => {
    const on = shelved();
    const rest = ids.filter((id) => !on.has(id));
    if (store.lib && store.libOf !== ids.join()) {
      delete store.lib;
      delete store.libOf;
    }
    const laid = known(store.lib ?? []).filter((id) => !on.has(id));
    return [...laid, ...rest.filter((id) => !laid.includes(id))];
  };
  /** A book has been opened: it goes to the bedside, from wherever it lay, and the book that was there goes to the
   *  top of My bookshelf. Says whether the shelf changed. */
  function shelve(id: string) {
    const was = bed();
    if (was === id) return false;
    const all = shelves();
    for (const sh of all) sh.books = sh.books.filter((x) => x !== id);
    store.bed = id;
    if (was) all[0].books = [was, ...all[0].books.filter((x) => x !== was)];
    return true;
  }
  let shelfStale = false; // the shelf's books are not where the store says: put right while a book covers it
  const tidyShelf = () => {
    if (!shelfStale) return;
    shelfStale = false;
    renderLibrary();
  };

  /** A book as a thing on the shelf: its boards, the pages between them, a cloth cover stamped with its title; under
   *  it, your place. A book whose head has not arrived lies there plainly bound, in calf with nothing stamped on it:
   *  the same book, which takes its cloth and its stamping when it comes (`bind`). */
  function cardOf(id: string) {
    const card = h("button", "lib-card");
    card.type = "button";
    card.dataset.book = id;
    // (each face of it is its own plane: hunny.css, "THE BOOK")
    card.innerHTML = `<div class="bk"><i class="bk-sh"></i>
      <div class="bk-body"><i class="bk-head"></i><i class="bk-back"></i><i class="bk-back-r"></i><i class="bk-back-b"></i><i class="bk-pg-t"></i><i class="bk-pg-l"></i><i class="bk-pg-r"></i><i class="bk-pg-b"></i></div>
      <div class="bk-leaf"><i class="bk-in"></i><i class="bk-bd-l"></i><i class="bk-bd-r"></i><i class="bk-bd-b"></i><div class="bk-cover"><div class="bk-plate"></div></div></div></div>
      <div class="lib-go"><div class="lib-book">&nbsp;</div><div class="lib-auth"></div><div class="lib-where">&nbsp;</div><i class="lib-prog"><i></i></i></div>`;
    card.onclick = () => pick(id, card);
    const b = ed(id);
    if (b) bind(card, b);
    else {
      card.classList.add("plain");
      card.dataset.cloth = "calf";
      card.setAttribute("aria-busy", "true");
      card.setAttribute("aria-label", t().coming);
    }
    fronts.lay(card); // its cover, painted (cover.ts): the book's one canvas, which comes to this card
    return card;
  }
  /** The card is this book: its cloth and foil, what is stamped on its cover, and under it your place. */
  function bind(card: HTMLElement, b: Book) {
    const id = b.id;
    card.dataset.lang = b.lang;
    // its binding: the cloth and the foil it names, whose colours are the stylesheet's (hunny.css, "the binder's cloths")
    card.dataset.cloth = b.cover.cloth;
    card.dataset.foil = b.cover.foil;
    if (b.cover.words || b.cover.by) card.dataset.words = b.cover.words ?? b.cover.by;
    else delete card.dataset.words;
    // leather of its cloth's colours (book.ts, `Cover.leather`)
    if (b.cover.leather) card.dataset.leather = "1";
    else delete card.dataset.leather;
    // a crest: the darker cloth at the head (book.ts, `Cover.crest`)
    if (b.cover.crest) {
      card.dataset.crest = b.cover.crest.tone;
      card.dataset.crestH = String(b.cover.crest.h);
    } else {
      delete card.dataset.crest;
      delete card.dataset.crestH;
    }
    card.removeAttribute("aria-busy");
    card.removeAttribute("aria-label");
    const pos = store.pos[id];
    const u = pos ? b.units.find((x) => x.id === pos.u) : undefined;
    const ui = u ? b.units.indexOf(u) : -1;
    // the drawing stamped on the cover is the book's own (book.json, `cover.art`), and need not be a picture in
    // its text: The Book of Hunny's is Sanders walking with Mica, from their sheet (Marcos, 3 Dec: "sanders not
    // Winnie", then "Use this one")
    const art = b.cover.art;
    // the title is in the edition's own language. No button: the book is what is tapped (Marcos, 4 Dec: "on main
    // remove the continue button")
    card.querySelector<HTMLElement>(".bk")!.lang = b.lang;
    // words in a foil of their own wear it on the page too (cover.ts strikes them in it)
    const wf = b.cover.words ? ` data-foil="${b.cover.words}"` : "";
    // the author and year alone in a foil of their own (book.ts, `Cover.by`)
    const bf = b.cover.words || b.cover.by ? ` data-foil="${b.cover.words ?? b.cover.by}"` : "";
    const plate = card.querySelector<HTMLElement>(".bk-plate")!;
    plate.classList.toggle("fill", !!art?.fill && !b.cover.script);
    plate.classList.toggle("script", !!b.cover.script);
    // a script cover is its title and nothing else (book.ts, `Cover.script`)
    if (b.cover.script) plate.innerHTML = `<h2 class="lib-title"${wf}>${b.title}</h2>`;
    else plate.innerHTML = `
        <div class="lib-art"${art?.size && !art.fill ? ` style="height:${art.size}cqi"` : ""}>${art ? `<span class="ink" data-src="${addr(art.src)}"${art.fade ? ` data-fade="${art.fade}"` : ""}${art.baked ? " data-baked" : ""} style="aspect-ratio:${art.w}/${art.h}"></span>` : ""}</div>
        <h2 class="lib-title"${wf}>${b.title}</h2>
        ${b.subtitle ? `<i class="lib-orn"${wf}></i><p class="lib-sub"${wf}>${b.subtitle}</p>` : art?.fill ? `<i class="lib-orn"${wf}></i>` : ""}
        <div class="lib-by"${bf}><span>${b.cover.author ?? b.author}</span><span>${b.cover.year ?? b.year}</span></div>`;
    // under the book its name, in its edition's language, and then your place in it (Marcos, 5 Dec: "Name of the book
    // has to be below the book then progress")
    const name = card.querySelector<HTMLElement>(".lib-book")!;
    name.textContent = b.title;
    name.lang = b.lang;
    // a book read to its end says so, its bar full, until it is begun again (Marcos, 6 Dec: "After I finished the
    // book yes display the bar as full")
    const done = !!store.done?.[id];
    // in the list, beside the book: its author under its name, and how far in, with how many printed pages it has
    card.querySelector(".lib-auth")!.textContent = b.cover.author ?? b.author;
    const pp = `<span class="lib-pp">${t().pagesN(Math.max(1, Math.ceil(b.units.reduce((n, x) => n + (x.words || 0), 0) / WPP)))}</span>`;
    card.querySelector(".lib-where")!.innerHTML = (done ? `<b>100%</b> <span class="lib-ch">${t().end2}</span>` : u ? `<b>${Math.round((ui / b.units.length) * 100)}%</b> <span class="lib-ch">${u.kicker || u.title}</span>` : `<span class="lib-ch">&nbsp;</span>`) + pp; // nothing read yet: no number, the room kept (Marcos, 9 Dec)
    card.querySelector<HTMLElement>(".lib-prog i")!.style.width = `${done ? 100 : u ? ((ui + 0.5) / b.units.length) * 100 : 0}%`;
    drawInks(card);
  }
  /** A book is tapped. One in the library is taken from there (`fetchBook`). One that is in hand opens. One that
   *  has not arrived is asked for now, ahead of the others, and opens when it comes if the reader is still there
   *  and has not turned to something else. */
  let wanted = "";
  function pick(id: string, card: HTMLElement) {
    if (inLib(id)) return fetchBook(id, card);
    if (ed(id)) {
      wanted = "";
      // a book still lying in calf opens as itself
      dueOut(card, false);
      return openBook(id, false, card);
    }
    haptic.select();
    wanted = id;
    void needHead(id).then((b) => {
      if (wanted !== id) return;
      wanted = "";
      if (!b) return say(t().noBook);
      const now = lib.querySelector<HTMLElement>(`.lib-card[data-book="${id}"]`);
      if (now && shelf && !paneId && !opening && !logOpen) openBook(id, false, now);
    });
  }
  /** A book is taken from the library (Marcos, 6 Dec: "if user taps them that moves them to my library to have the
   *  rest download it, a newer magical reveal happens (without changing the cover of course, just passing the
   *  magical line as it loads the rest of the book"). It is carried to the top of My bookshelf, the books there
   *  making room, and while its words and drawings come in it arrives again in its own cloth, only the line of
   *  light passing over it (book3d.ts `fetch`). A tap on it there opens it. */
  function fetchBook(id: string, card: HTMLElement) {
    haptic.select();
    const mine = shelves()[0];
    mine.books = [id, ...mine.books.filter((x) => x !== id)];
    save();
    const to = lib.querySelector<HTMLElement>('.lib-sec[data-sec="mine"] .lib-shelf');
    if (!to) return renderLibrary();
    glide(() => {
      const from = card.parentElement;
      to.insertBefore(card, to.querySelector(".lib-card"));
      to.classList.remove("none");
      from?.classList.toggle("none", !from.querySelector(".lib-card"));
    }, card);
    const b = ed(id);
    // a book whose cover had not come yet arrives as any book on the shelf does, its arrival waiting on its inside
    if (!b) return void needHead(id);
    void bringInside(b).then(aheadSoon);
    if (!listView() && deep?.fetch(card)) return;
    // painted (or small, in the list): it shivers in its place as the rest comes in (hunny.css, "A BOOK ARRIVES")
    card.classList.add("struck");
    window.setTimeout(() => card.classList.remove("struck"), 1600);
  }
  /** Whatever `run` moves on the shelf, everything there glides from where it was drawn to where it now lies, on a
   *  spring, each the one element, carried. The book at the middle of the screen holds still (zero jerks); one
   *  carried (`follow`) out of sight is gone after, the screen easing to where it lands. */
  function glide(run: () => void, follow?: HTMLElement) {
    const sel = ".lib-card, .lib-sh, .lib-none, .lib-new, .lib-note";
    const before = new Map([...lib.querySelectorAll<HTMLElement>(sel)].map((el) => [el, el.getBoundingClientRect()]));
    const fr = lib.getBoundingClientRect();
    const mid = fr.top + fr.height / 2;
    let anchor: HTMLElement | null = null;
    let best = Infinity;
    for (const [el, r] of before) {
      if (el === follow || !el.classList.contains("lib-card") || r.bottom < fr.top || r.top > fr.bottom) continue;
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < best) [best, anchor] = [d, el];
    }
    run();
    for (const el of before.keys()) el.style.translate = "";
    if (anchor?.isConnected) lib.scrollTop += anchor.getBoundingClientRect().top - before.get(anchor)!.top;
    if (stillPlease()) return;
    for (const el of lib.querySelectorAll<HTMLElement>(sel)) {
      const a = before.get(el);
      if (!a || (!a.width && !a.height)) continue;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      new Spring(1, (k) => (el.style.translate = Math.abs(k) > 0.002 ? `${(dx * k).toFixed(1)}px ${(dy * k).toFixed(1)}px` : "")).to(0, SPRINGS.lively);
    }
    if (!follow) return;
    const r = follow.getBoundingClientRect();
    const want = r.top < fr.top + 40 ? r.top - fr.top - 90 : r.bottom > fr.bottom - 100 ? r.bottom - fr.bottom + 140 : 0;
    if (want) new Spring(lib.scrollTop, (y) => (lib.scrollTop = y)).to(Math.max(0, lib.scrollTop + want), SPRINGS.settle);
  }
  /** A head has arrived. On the shelf its book is bound (its cloth, its plate) but keeps lying in calf until it
   *  arrives whole (`dueOut`). */
  function headIn(b: Book) {
    if (ed(b.id) === b) {
      const card = lib.querySelector<HTMLElement>(`.lib-card.plain:not(.due)[data-book="${b.id}"]`);
      if (card) {
        bind(card, b);
        card.classList.add("due");
        fronts.lay(card);
        if (!bringing) footNote();
      }
      // and once it is in, the pages its opening passes are made ("made ahead"); of a book in the library only the
      // cover is had, until it is taken from there (`fetchBook`)
      if (!inLib(b.id)) void bringInside(b).then(aheadSoon);
    }
    keptAgain(b);
  }
  // ---------- a book's inside, before it arrives ----------
  // Marcos, 5 Dec: "the book magical reveal should work as a loading indication (75% of the animation is actually
  // 100% so when that reaches the book finish revealing. That includes HD cover, and the inner pages so that doesn't
  // load on tap." What a tap on a book shows is brought with it, behind its head: the rest of its words and the
  // drawings of the chapter it opens at (and of the first chapter's opening, which its opening passes). Its arrival
  // waits on them: drawn in depth, it is held short of three quarters of the way until they are in (book3d.ts,
  // "a book arrives"); painted, it lies in calf until they are. One book's inside after another's, in the shelf's
  // order. What could not be had is not waited on: the book arrives, and asks for it again when it is opened.
  const insides = new Map<string, Promise<void>>(); // by edKey
  const restMissed = new Set<string>(); // editions whose rest did not come this time
  let insideQ: Promise<unknown> = Promise.resolve();
  /** A unit's drawings that stand before its first words (a map, the picture over its heading). */
  const leadOf = (u: Unit): Block[] => {
    if (u.late) return (u.pics ?? []).slice(0, u.lead ?? 0);
    const out: Block[] = [];
    for (const x of u.blocks) {
      if (x.k !== "img") break;
      out.push(x);
    }
    return out;
  };
  /** The drawings a tap on this book shows: at its place, those that stand before the chapter's first words, or all
   *  the chapter's when the place is further in; and the first chapter's opening when its opening passes it. */
  function innerAddrs(b: Book) {
    const pos = store.pos[b.id];
    const ui = Math.max(0, pos ? b.units.findIndex((x) => x.id === pos.u) : 0);
    const u = b.units[ui];
    const ci = b.units.findIndex((x, i) => i > 0 && !!x.kicker);
    const into = !!pos && pos.u === u.id && pos.i > 0;
    const here = into ? drawings(u) : leadOf(u);
    const passed = ci > 0 && (ui > ci || (ui === ci && into)) ? leadOf(b.units[ci]) : [];
    return [...new Set([...here, ...passed].map((x) => addr(x.src!)))];
  }
  // A book on the reader's shelves is brought whole; one in the library only as far as its cover (Marcos, 6 Dec:
  // "books on the library only load the cover, if user taps them that moves them to my library to have the rest
  // download it"): eighteen books' words would be megabytes, for books not begun.
  const restAhead = (b: Book) => !inLib(b.id);
  function bringInside(b: Book): Promise<void> {
    const key = edKey(b);
    let p = insides.get(key);
    if (!p) {
      p = insideQ.then(() =>
        Promise.all([
          restAhead(b)
            ? needRest(b).then((whole) => {
                if (!whole) restMissed.add(key);
              })
            : null,
          ...innerAddrs(b).map((a) => hold(a)),
        ]).then(() => {}),
      );
      insideQ = p;
      insides.set(key, p);
    }
    return p;
  }
  // eva01's bench (`data.slow`): a book arriving again is given a slow inside, its three parts coming in over 2.6 s
  // from when it begins to arrive (it is first asked then: book3d.ts asks only once a book is arriving)
  const slowAt = new Map<HTMLElement, number>();
  const SLOW = [700, 1500, 2600];
  /** How much of what a tap on this card's book shows is in hand, 0 to 1. */
  function inside(card: HTMLElement): number {
    let t0 = slowAt.get(card);
    if (t0 === -1) slowAt.set(card, (t0 = performance.now()));
    if (t0 !== undefined) {
      const n = SLOW.filter((ms) => performance.now() - t0 >= ms).length;
      if (n < SLOW.length) return n / SLOW.length;
      slowAt.delete(card);
    }
    const b = ed(card.dataset.book ?? "");
    if (!b) return 0;
    if (inLib(b.id)) return 1; // its cover is all a book in the library brings
    void bringFonts();
    // and what its opening is made of, so that once it is down a tap has nothing to wait on: the pages it passes,
    // painted (`aheadOf`, counted as the parts of them that are done), and the faces its words are set in
    const got = [!partial(b) || !restAhead(b) || restMissed.has(edKey(b)), ...innerAddrs(b).map((a) => !!inHand(a)), fontsIn];
    return (got.filter(Boolean).length + aheadOf(b)) / (got.length + 1);
  }
  /** Once this card's book's inside is in hand, its pages made ahead and its faces in (at once if they are, or the
   *  book is not). */
  function afterInside(card: HTMLElement, go: () => void) {
    const b = ed(card.dataset.book ?? "");
    if (!b) return go();
    const t0 = performance.now();
    const made = () => (aheadOf(b) >= 1 || performance.now() - t0 > 9000 ? go() : void window.setTimeout(made, 120));
    void Promise.all([bringInside(b), bringFonts()]).then(made);
  }
  // Marcos, 5 Dec: "everything that needs to load smooth and sharp should happen at the reveal". The reading faces
  // come from Google's fonts and each is fetched the first time words are set in it, which on the shelf is never:
  // the first page opened would be laid out in a stand-in and laid out again when its face came. They are asked for
  // as the first book arrives, the one being read in and the titles' (`--display`), and the arrival waits on them.
  let fontsIn = false;
  let fontsAsked: Promise<void> | null = null;
  function bringFonts(): Promise<void> {
    if (!fontsAsked) {
      const css = getComputedStyle(root);
      const face = css.getPropertyValue("--face").trim() || '"Newsreader"';
      const display = css.getPropertyValue("--display").trim() || '"Bodoni Moda"';
      const want = [`400 19px ${face}`, `italic 400 19px ${face}`, `600 19px ${face}`, `400 40px ${display}`];
      fontsAsked = Promise.all(want.map((f) => document.fonts?.load(f).catch(() => []))).then(() => {
        fontsIn = true;
      });
    }
    return fontsAsked;
  }
  // ---------- a book arrives whole ----------
  // Marcos, 5 Dec: "Book placeholder stays until the book fully loads, right now the cover looks pixelated. Once it
  // loads the book shakes in its place to have the new cover." It was struck as soon as its head came, before the
  // stamping's own cuts and its drawing were in (so struck again as each came: the words moved, the drawing popped
  // in). Now a book whose head is in stays in calf, `due`, until it is whole (cover.ts: the cuts are in, or will not
  // come, and its drawing is in hand), and then it arrives, once: it shivers in its place and comes out of it in its
  // own cloth, its stamping coming up (Marcos: "I want to see the shake to change cover. Magical (no sparks)").
  // Where the books are drawn in depth, the rendered book comes in as the calf and arrives (book3d.ts, "a book
  // arrives"), and the painted face is made the same underneath it, unseen; where they are not (no WebGL 2, or the
  // book in depth is late), the painted one is struck and shivers (hunny.css, "A BOOK ARRIVES"). The same book,
  // never another laid over it.
  const LATE = 4000; // how long a whole book waits for its depth before it is painted
  const lates = new Map<HTMLElement, number>();
  const replays = new Set<HTMLElement>(); // painted books laid back in calf to arrive again (eva02, below)
  // Only a card on the shelf is let out. A card the shelf was laid again without (a book closed, the language
  // changed) is not the book any more, and the one laid in its place looks after itself: letting the old one out
  // took the book's one canvas, painted and in depth, off the shelf with it (Marcos, 5 Dec, coming back to the shelf
  // from the book the app had opened on, both books there in bare cloth: "Once the covers are loaded they should
  // exists in memory").
  function dueOut(card: HTMLElement, painted: boolean) {
    clearTimeout(lates.get(card));
    lates.delete(card);
    if (!card.isConnected || !card.classList.contains("due")) return;
    card.classList.remove("due", "plain");
    card.classList.add("struck");
    fronts.lay(card, painted);
    window.setTimeout(() => card.classList.remove("struck"), 1600);
  }
  // Marcos, 5 Dec: "cascade the books so no book loads at the same time", overlapped on 6 Dec: "once the first one
  // starts after a 0.6s start the next one". Painted, as in depth (book3d.ts `lineUp`), each book is struck 0.6 s
  // after the one before it was (hunny.css, hb-arrive), so several shiver at once, each a step behind.
  const STRIKE = 600;
  let strikeFree = 0;
  function strikeOut(card: HTMLElement) {
    if (!card.isConnected) return; // (and holds up no other book's turn: `dueOut`)
    const now = performance.now();
    const at = Math.max(now, strikeFree);
    strikeFree = at + STRIKE;
    window.setTimeout(() => dueOut(card, true), at - now);
  }
  /** Will the books be drawn in depth? (until it is known they will not) */
  let deepNone = false;
  const deepComing = () => !deepNone;
  cleanups.push(
    fronts.watch(
      (i) => {
        const card = i.card;
        if (!i.whole || !card.classList.contains("due") || lates.has(card) || replays.has(card)) return;
        if (!deepComing()) return afterInside(card, () => strikeOut(card));
        // (a book already lying in depth arrives in its line, however long that takes)
        lates.set(
          card,
          window.setTimeout(() => {
            if (!card.classList.contains("b3on")) afterInside(card, () => strikeOut(card));
          }, LATE),
        );
      },
      () => {},
    ),
    () => lates.forEach((t) => clearTimeout(t)),
  );
  // a lab's own start, eva02's first and now eva01's too (Marcos, 5 Dec: "tap away from the book to trigger the
  // loading to see how it looks"; in eva01 the network is acted out as a slow one, `slowAt`): a tap on
  // the shelf away from any book lays the books on screen back in calf, and after the moment a page takes to come,
  // they arrive again one after another, as they do when it comes (book3d.ts `again`; painted, struck again)
  if (data.replay) {
    const again = (e: MouseEvent) => {
      if (!shelf || paneId || opening || logOpen) return;
      if ((e.target as HTMLElement).closest(".lib-card, button, a, input, label")) return;
      const fr = lib.getBoundingClientRect();
      for (const card of lib.querySelectorAll<HTMLElement>(".lib-card")) {
        const r = card.getBoundingClientRect();
        if (r.bottom < fr.top || r.top > fr.bottom || card.classList.contains("due") || card.classList.contains("plain") || replays.has(card)) continue;
        const wait = 900;
        if (data.slow) slowAt.set(card, -1);
        // in depth they go into its line and come one after another (book3d.ts `again`)
        if (deep?.again(card, wait)) continue;
        if (data.slow) slowAt.delete(card);
        replays.add(card);
        card.classList.add("plain", "due");
        fronts.lay(card);
        window.setTimeout(() => {
          replays.delete(card);
          strikeOut(card);
        }, wait);
      }
    };
    lib.addEventListener("click", again);
    cleanups.push(() => lib.removeEventListener("click", again));
  }
  /** The book in depth has taken over this card: a due book is let out under it, unseen, once it is all there
   *  (hunny.css: .b3 fades in over .35 s). */
  function deepShown(card: HTMLElement) {
    if (!card.classList.contains("due")) return;
    clearTimeout(lates.get(card));
    lates.set(
      card,
      window.setTimeout(() => dueOut(card, false), 400),
    );
  }
  /** The books will not be drawn in depth: every book waiting for it is painted now, as it is whole. */
  function noDeep() {
    deepNone = true;
    for (const card of lib.querySelectorAll<HTMLElement>(".lib-card.due")) {
      if (lates.has(card)) afterInside(card, () => strikeOut(card));
      else fronts.lay(card);
    }
  }
  /** The shelf's books come one after another, in the order they lie: the bedside, My bookshelf and the reader's
   *  other sections, then the library. With each head its cover's drawing is fetched (`bind`), then its first pages'.
   *  No more of a book is fetched until it is picked; `warmBook` does the rest. */
  let bringing = false;
  async function bringBooks() {
    if (bringing) return;
    bringing = true;
    const missed = new Set<string>();
    for (;;) {
      const id = [...(bed() ? [bed()!] : []), ...shelves().flatMap((sh) => known(sh.books)), ...libIds()].find((x) => !ed(x) && !missed.has(x));
      if (!id) break;
      const b = await needHead(id);
      if (!b) missed.add(id);
      else if (!inLib(id)) ahead(b.units.filter((u) => !u.late).flatMap(addrsIn));
    }
    bringing = false;
    footNote();
    // every book is in hand, so every drawing's address is known: what else the device keeps is of books and
    // drawings that are no longer these, and goes
    if (!missed.size && data.keep) onlyOnDevice([...data.shelf.flatMap((x) => Object.values(x.eds).flatMap((e) => [e.head, e.rest])), ...ids.flatMap((id) => (ed(id) ? addrsOf(ed(id)!) : []))]);
  }
  // a book that could not be fetched is tried again when the network is back
  const onOnline = () => {
    void bringBooks();
    if (book && partial(book)) void needRest(book);
  };
  window.addEventListener("online", onOnline);
  cleanups.push(() => window.removeEventListener("online", onOnline));
  /** A section: its name, a wave to the edge, and its books. `own`: one the reader made, whose name is theirs to
   *  write. A section with no books says what comes to lie in it. */
  function secOf(key: string, name: string, books: string[], none: string, own?: Shelf) {
    const sec = h("section", "lib-sec");
    sec.dataset.sec = key;
    const head = h("div", "lib-sh");
    if (own) {
      // the name is written where it is read: the field is as wide as its words (the span under it is their measure)
      const lab = h("label", "lib-name");
      const size = h("span");
      const field = h("input");
      field.type = "text";
      field.maxLength = 32;
      field.placeholder = t().nameIt;
      field.setAttribute("aria-label", t().nameIt);
      field.enterKeyHint = "done";
      field.value = name;
      const fit = () => (size.textContent = field.value || field.placeholder);
      fit();
      field.oninput = fit;
      field.onchange = () => {
        own.name = field.value.trim() || undefined;
        save();
      };
      field.onkeydown = (e) => {
        if (e.key === "Enter") field.blur();
      };
      lab.append(size, field);
      head.appendChild(lab);
    } else head.appendChild(h("span", "", name));
    head.appendChild(h("i"));
    const shelfEl = h("div", "lib-shelf");
    shelfEl.appendChild(h("p", "lib-none", none));
    for (const id of books) shelfEl.appendChild(cardOf(id));
    shelfEl.classList.toggle("none", !books.length);
    sec.append(head, shelfEl);
    return sec;
  }
  // The shelf as covers or as a list (Marcos, 6 Dec: "instead of a book count a 3line icon (lists) that when pressed
  // it goes 4 squares (current book view), list puts a small cover of the book on the left then to the right in two
  // lines title autor, progress and number of printed pages"). The key at the top right shows the view a tap gives:
  // three lines over the covers, four squares over the list, its four marks the same four moving between the two.
  const listView = () => store.view === "list";
  // A newer Hunny on the site (a new book, a new feature: every one is a version in the changelog): the shelf's top
  // shows a gold key beside the view key, and a tap loads it (Marcos, 8 Dec: "new versions have an golden reload
  // icon next to the list icon on the top if there's an update, that goes both for new books and features"). Asked
  // of the changelog as the site now serves it, when the shelf opens, when the app comes back to the front, and
  // every ten minutes. An artifact has no `logUrl`, and asks nothing.
  let newer = !!data.newer;
  function reloadKey() {
    const k = h("button", "lib-reload", ICON.reload);
    k.type = "button";
    k.setAttribute("aria-label", t().update);
    k.onclick = () => {
      if (k.classList.contains("roll")) return;
      haptic.select();
      // the key rolls, the veil comes over the shelf and its line fills as the new Hunny is fetched
      k.classList.add("roll");
      const v = veil(false);
      const bar = v.querySelector<HTMLElement>(".hb-veil-bar i")!;
      requestAnimationFrame(() => requestAnimationFrame(() => v.classList.add("on")));
      const to = (p: number) => void (bar.style.width = `${p}%`);
      const t0 = performance.now();
      void (async () => {
        to(10);
        // what it kept on the device goes first: the new Hunny fetches its own
        await wipeDevice();
        to(35);
        try {
          await fetch(location.href, { cache: "reload" });
        } catch {}
        to(72);
        try {
          if (data.logUrl) await fetch(data.logUrl, { cache: "reload" });
        } catch {}
        to(100);
        // the line is seen to fill, however fast the network was
        await new Promise((r) => setTimeout(r, Math.max(500, 1500 - (performance.now() - t0))));
        await carry(v);
        location.reload();
      })();
    };
    return k;
  }
  // one ask at a time: coming back fires visibilitychange, pageshow and focus together, and each answer put up its
  // own key (Marcos, 9 Dec: "There are two reload buttons")
  let asking = false;
  async function askNewer() {
    if (newer || asking || !data.logUrl || !data.version || document.visibilityState !== "visible") return;
    asking = true;
    try {
      const text = await (await fetch(data.logUrl, { cache: "no-store" })).text();
      const v = /^## (\d+\.\d+\.\d+)/m.exec(text)?.[1];
      if (!v || v === data.version.split(" ")[0]) return;
      newer = true;
      const keys = lib.querySelector(".lib-keys");
      if (keys && !keys.querySelector(".lib-reload")) keys.prepend(reloadKey());
    } catch {
    } finally {
      asking = false;
    }
  }
  if (data.logUrl) {
    window.setTimeout(askNewer, 4000);
    // an app on the home screen coming back can skip one of these (WebKit), so all three ask
    const onSeen = () => void askNewer();
    document.addEventListener("visibilitychange", onSeen);
    window.addEventListener("pageshow", onSeen);
    window.addEventListener("focus", onSeen);
    const every = window.setInterval(askNewer, 600000);
    cleanups.push(() => {
      document.removeEventListener("visibilitychange", onSeen);
      window.removeEventListener("pageshow", onSeen);
      window.removeEventListener("focus", onSeen);
      clearInterval(every);
    });
  }
  function viewKey() {
    const k = h("button", "lib-view", "<i></i><i></i><i></i><i></i>");
    k.type = "button";
    const say = () => k.setAttribute("aria-label", listView() ? t().toGrid : t().toList);
    say();
    k.onclick = () => {
      haptic.select();
      setView(listView() ? "grid" : "list");
      say();
    };
    return k;
  }
  /** Lay the shelf as covers or as a list. Each book is carried from where it was to where it lies, its painted
   *  face growing or shrinking on the way (the books in depth are put away for it and come back once it is down). */
  function setView(v: "grid" | "list") {
    if ((store.view ?? "grid") === v) return;
    store.view = v;
    save();
    const books = [...lib.querySelectorAll<HTMLElement>(".lib-card")];
    const was = new Map(books.map((c) => [c, c.querySelector<HTMLElement>(".bk")!.getBoundingClientRect()]));
    lib.classList.add("morph");
    glide(() => lib.classList.toggle("list", v === "list"));
    if (stillPlease()) return void lib.classList.remove("morph");
    // the book itself grows or shrinks from its old size to its new (the card it lies on glides: `glide`)
    let left = books.length;
    for (const c of books) {
      const bk = c.querySelector<HTMLElement>(".bk")!;
      const a = was.get(c)!;
      const b = bk.getBoundingClientRect();
      const s0 = b.width ? a.width / b.width : 1;
      bk.style.transformOrigin = "0 0";
      new Spring(1, (k) => {
        const s = 1 + (s0 - 1) * k;
        bk.style.scale = Math.abs(s - 1) > 0.001 ? `${s.toFixed(4)}` : "";
      }).to(0, SPRINGS.lively, () => {
        bk.style.transformOrigin = "";
        if (--left === 0) lib.classList.remove("morph");
      });
    }
    if (!books.length) lib.classList.remove("morph");
  }
  function renderLibrary() {
    const y = lib.scrollTop;
    lib.innerHTML = "";
    lib.classList.toggle("list", listView());
    const inner = h("div", "lib-in");
    const top = h("div", "lib-top");
    const keys = h("div", "lib-keys");
    keys.append(...(newer ? [reloadKey()] : []), viewKey());
    top.append(h("span", "lib-mark", data.name ?? "Hunny"), keys);
    inner.appendChild(top);
    // the book being read, alone and larger, over the rest (`bed`)
    const b0 = bed();
    inner.appendChild(secOf("bed", t().bed, b0 ? [b0] : [], t().noneBed));
    // one of each book, in the language the books are read in (Marcos, 4 Dec: "Can we have the language as a Aa
    // feature instead of different book"); a book that has no edition in it lies there in the one it has
    shelves().forEach((sh, i) => {
      inner.appendChild(secOf(sh.id, i ? (sh.name ?? "") : t().mine, known(sh.books), i ? t().noneOwn : t().noneMine, i ? sh : undefined));
    });
    // between the reader's sections and the library: where a book is let go to start a section of its own. It is
    // always there, so nothing moves when a book is lifted; it only shows then.
    inner.appendChild(h("div", "lib-new", `<span>${t().newShelf}</span>`));
    inner.appendChild(secOf("lib", t().theLib, libIds(), t().noneLib));
    // at the foot: what the books on the shelf say of themselves (whose drawings, whose translation), each once
    const note = h("p", "lib-note", "<span></span>");
    if (data.version) {
      // the version, quiet, at the foot; a tap opens the list of changes
      const ver = h("button", "lib-ver", `v${data.version}`);
      ver.type = "button";
      ver.onclick = openLog;
      note.appendChild(ver);
    }
    inner.appendChild(note);
    lib.appendChild(inner);
    footNote(true);
    lib.scrollTop = y;
    aheadSoon();
  }
  /** The foot's line says what the books in hand say of themselves. It is written when the shelf is laid, and once
   *  more when the books have come (not at each one: the line would grow under the reader's eye), fading in. */
  function footNote(laid = false) {
    const said = lib.querySelector<HTMLElement>(".lib-note span");
    const now = [...new Set(ids.map((id) => ed(id)?.note).filter(Boolean))].join(" ");
    if (!said || said.textContent === now) return;
    said.textContent = now;
    if (!laid && !stillPlease()) said.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
  }
  // A book is held, lifted, and let go somewhere else (shelf.ts). The books are moved where they stand, and the
  // order is written down from the shelf as it then is.
  cleanups.push(
    shelfDrag({
      scroller: lib,
      card: ".lib-card",
      section: ".lib-shelf",
      zone: ".lib-sec",
      fresh: ".lib-new",
      also: ".lib-sh, .lib-none, .lib-new, .lib-note",
      inset: { bottom: 84 }, // the dock
      can: () => shelf && !paneId && !opening,
      onLift: () => {
        wanted = ""; // a book that was tapped before it had arrived is not opened under a held one
        haptic.select();
      },
      onHover(gap) {
        lib.querySelectorAll(".over").forEach((el) => el.classList.remove("over"));
        if (gap?.kind === "new") lib.querySelector(".lib-new")?.classList.add("over");
        else if (gap) gap.section.classList.add("over");
        if (gap) haptic.select();
      },
      onDrop(card, gap) {
        const id = card.dataset.book!;
        const from = card.closest<HTMLElement>(".lib-sec");
        let to: HTMLElement;
        if (gap.kind === "new") {
          // the only book of a section the reader made, let go on the strip: it has its section already
          if (from && from.dataset.sec !== "mine" && from.dataset.sec !== "lib" && from.querySelectorAll(".lib-card").length === 1) return;
          const sh: Shelf = { id: `s${Date.now().toString(36)}`, books: [id], hand: true };
          shelves().push(sh);
          to = secOf(sh.id, "", [], t().noneOwn, sh);
          to.classList.add("fresh");
          lib.querySelector(".lib-new")!.before(to);
          to.querySelector(".lib-shelf")!.appendChild(card);
        } else {
          to = gap.section.closest<HTMLElement>(".lib-sec")!;
          const rest = [...gap.section.querySelectorAll<HTMLElement>(".lib-card")].filter((c) => c !== card);
          gap.section.insertBefore(card, rest[gap.index] ?? null);
        }
        // the bedside holds one book: one let go there sends the book it finds to the top of My bookshelf
        if (to.dataset.sec === "bed") {
          const other = [...to.querySelectorAll<HTMLElement>(".lib-card")].find((c) => c !== card);
          const mineShelf = lib.querySelector<HTMLElement>('.lib-sec[data-sec="mine"] .lib-shelf');
          if (other && mineShelf) mineShelf.insertBefore(other, mineShelf.querySelector(".lib-card"));
        }
        // the order, read off the shelf: the section it was let go in is now as the reader laid it
        const all = shelves();
        for (const sec of lib.querySelectorAll<HTMLElement>(".lib-sec")) {
          const books = [...sec.querySelectorAll<HTMLElement>(".lib-card")].map((c) => c.dataset.book!);
          sec.querySelector(".lib-shelf")!.classList.toggle("none", !books.length);
          const key = sec.dataset.sec!;
          if (key === "bed") {
            store.bed = books[0];
            continue;
          }
          if (key === "lib") {
            if (sec === to) {
              store.lib = books;
              store.libOf = ids.join();
            }
            continue;
          }
          const sh = all.find((x) => x.id === key);
          if (!sh) continue;
          // (a book the shelf has no edition of stays written where it was)
          sh.books = [...books, ...sh.books.filter((x) => !ids.includes(x))];
          if (sec === to) sh.hand = true;
          // a section the reader made, with nothing left in it, goes
          if (key !== "mine" && !books.length) {
            all.splice(all.indexOf(sh), 1);
            sec.remove();
          }
        }
        save();
        // a book carried out of the library onto a shelf of the reader's is brought whole now
        const b = ed(id);
        if (b && !inLib(id)) void bringInside(b).then(aheadSoon);
      },
    }),
  );

  // ---------- reader structure ----------
  const scroller = h("div", "hb-scroll");
  const page = h("div", "hb-page");
  scroller.appendChild(page);
  // the chapter next door, on the card it comes in on: a column like the reader's own, laid out as it will lie
  const card = h("div", "hb-card");
  const cardScroll = h("div", "hb-scroll");
  const cardPage = h("div", "hb-page");
  cardScroll.appendChild(cardPage);
  card.appendChild(cardScroll);
  const rib = h("div", "hb-rib");
  const dock = h("div", "hb-dock");
  const panel = h("div", "hb-panel");
  const cut = h("div", "hb-cut");
  const bar = h("div", "hb-bar");
  const kToc = h("button", "key burger", ICON.toc);
  const mid = h("div", "bar-mid", `<div class="bar-t"></div><div class="bar-s"></div>`);
  const kAa = h("button", "key", ICON.aa);
  const kMark = h("button", "key", ICON.mark);
  [kToc, kAa, kMark].forEach((k) => (k.type = "button"));
  // the title at the left, then the three keys together (Marcos, 3 Dec: "Mueve el título del footer hacia la
  // izquierda y la Aa next to the bookmark"): Aa, the bookmark, the burger
  bar.append(mid, kAa, kMark, kToc);
  dock.append(panel, cut, bar);
  const sel = h("div", "hb-sel");
  // how far through the chapter, as a short upright line at the page's lower right (Marcos, 3 Dec: "put it vertically
  // on the page on the lower right"); it opens into a box with the printed page, the time left in the chapter and,
  // on a book's first page, which way a page turns
  const gauge = h("button", "hb-gauge", `<span class="gg-t"><span><b></b><small></small><em></em></span></span><span class="gg-bar"><i></i></span>`);
  gauge.type = "button";
  // for reading a colour token as the browser resolves it (the turning sheet's paper, curl.ts)
  const probe = h("i", "pg-probe");
  read.append(scroller, probe, card, gauge, rib, sel);
  // The dock belongs to the frame, not to the reader: it is the shelf's footer too (Marcos, 4 Dec: "On main have the
  // same footer as the reading screen"), the same element, staying where it is while the screens change under it.
  frame.insertBefore(dock, fly);
  const barT = mid.querySelector(".bar-t") as HTMLElement;
  const barS = mid.querySelector(".bar-s") as HTMLElement;
  const fBarT = new Flap(barT, stillPlease);
  const fBarS = new Flap(barS, stillPlease);
  // which screen the dock is the footer of: the shelf, or a book
  let shelf = true;
  const ggFill = gauge.querySelector(".gg-bar i") as HTMLElement;
  const ggText = gauge.querySelector(".gg-t") as HTMLElement;
  const ggPage = gauge.querySelector("b") as HTMLElement;
  const ggLeft = gauge.querySelector("small") as HTMLElement;
  const ggTip = gauge.querySelector("em") as HTMLElement;
  const ggIn = ggText.firstElementChild as HTMLElement;

  let book: Book | null = null;
  let unit: Unit | null = null;
  let blockEls: HTMLElement[] = [];

  // ---------- screens: library ⇄ reader ----------
  // The book comes in from the right over the shelf, which draws back a little under it; opened from the list it
  // comes up from below like a card, the shelf staying put (Marcos, 6 Dec: "Opening animation simply bring the book
  // from below the ui like a card, no fancy animation besides the usual springy"). Either way back is the same
  // spring; a swipe back from the left edge turns it to the side (the two meet at 0, where the book is the screen).
  let readAxis: "x" | "y" = "x";
  const readX = new Spring(1, (x) => {
    if (readAxis === "y") {
      read.style.transform = `translate3d(0,${x * frame.clientHeight}px,0)`;
      lib.style.transform = "";
    } else {
      const w = W();
      read.style.transform = `translate3d(${x * w}px,0,0)`;
      lib.style.transform = `translate3d(${(x - 1) * w * 0.28}px,0,0)`;
    }
    shade.style.opacity = `${(1 - x) * 0.28}`;
    read.style.visibility = x >= 0.999 ? "hidden" : "visible";
  });

  /** Open an edition ("hunny:es") where it was left, or at `to`: one of its bookmarks or highlights. */
  /** Open a book (by its id) in the language set. `keep`: leave the sheet that is up where it is (the language
   *  changing under the Aa sheet). */
  function openBook(id: string, instant = false, from?: HTMLElement, to?: { u: string; i: number }, keep = false) {
    const b = ed(id);
    if (opening || !b) return;
    if (!keep) closePane();
    if (book && book !== b && !shelf) savePos();
    book = b;
    root.dataset.book = b.id;
    root.dataset.cloth = b.cover.cloth; // the cloth it is bound in colours the reader's accent
    wearMode(modeFor(b.id));
    store.open = id;
    if (shelve(id)) shelfStale = true;
    save();
    atShelf(false);
    // A book read to its end opens at its beginning again (Marcos, 6 Dec: "if opened again it should start from the
    // beggining"); brought back as it was left (the app opened again on it, the language changed) it stays where it
    // was. It is still read, its bar full on the shelf, until the reader goes past its front pages (`showUnit`).
    const again = !keep && (!instant || !!to) && !!store.done?.[id];
    if (again) rereading = id;
    const pos = to ? { u: to.u, ...landAt(to.i) } : again ? null : store.pos[id];
    const u = (pos && book.units.find((x) => x.id === pos.u)) || book.units[0];
    const at = pos && pos.u === u.id ? { i: pos.i, f: pos.f } : null;
    showUnit(u, at, 0);
    if (at) document.fonts?.ready.then(() => unit?.id === u.id && !u.late && relayout({ u: u.id, ...at }));
    // picked: the rest of it starts on its way, behind the page (the books, in parts)
    void needRest(b);
    warmBook(book, u);
    if (!keep) haptic.select();
    let wait = 320;
    // from the list it comes up from below; from the covers, the book opening, as long as it takes to come to the
    // place (the sheets it passes on the way)
    readAxis = from && listView() && !instant ? "y" : "x";
    readX.jump(readX.x);
    const ms = instant || !from || stillPlease() || readAxis === "y" ? 0 : openCover(from, u, at);
    if (instant) {
      readX.jump(0);
      tidyShelf();
    } else if (ms) wait = ms - 500;
    else {
      readX.to(0, SPRINGS.settle, tidyShelf);
      wait = 520;
    }
    // opened at a bookmark or a highlight: its paragraph shows itself once the page is the screen (and its words
    // are in: `wordsIn`)
    if (to) flashSoon(to.u, to.i, wait);
  }

  // ---------- a book opens ----------
  // Marcos, 3 Dec: "the user picks a book it should open up 3d animated into the first page". The book comes up off
  // the shelf toward the reader and its cover flips up on its hinge at the top, as a notepad's does (Marcos, 4 Dec:
  // "have the books open like a notepad so it hints at how the pages fold"): toward the reader, past the edge-on and
  // over the top, showing its lining, the way a page turns in Pages.
  // It is the shelf's own book that is carried, every face of it (Marcos, 4 Dec: "a better 3d render of the book ...
  // That way when it opens the animation looks waaay more polished"). The reader's page is its top leaf, turned and
  // tipped with it: so the book is in two layers about the page, its body under and its front board over. The board
  // darkens as it goes edge-on and its shadow draws back up the page.
  // It is told as a storybook opens in a picture house (Marcos, 5 Dec: "can we be more Disney book when opening it?
  // More flair in its movmement, may be moving the top part up first then start to rotate it as we open the cover,
  // and pass the first blank page curling away as we get closer to the open book ui view"), and in one motion
  // (Marcos, 5 Dec: "it gotta be a single fluid motion, right now it looks robotic up down flip, clear steps"):
  // nothing waits for anything else. Every part has its own stretch of the one clock, eased in and out of it, and the
  // stretches overlap (`beats`):
  //   the book   rises off the shelf and comes toward the reader in one arc, its head tipping up as it lifts and its
  //              foot coming round as it turns a little to the side and back, and comes up square to be the screen
  //              as the last of the rest lands;
  //   the cover  swings over the top while it travels;
  //   the leaf   the blank leaf under it curls up from its corner and rolls away over the top;
  //   the sheets a book opened past its start passes its pages on the way to the place (Marcos, 5 Dec: "if the book is
  //              halfway pass more pages to get to where we are"; sheets.ts): the title page and the first chapter's
  //              opening turn slowly enough to be read for a moment, then the rest riffle by, more the further in.
  // Shutting runs the plain opening back, quicker. The parts are put back on the shelf after.
  let opening = false;
  let relayLater = false;
  const DEPTH = 1500; // .hb-lift's perspective, which the page is given by hand: it is not in that layer
  const SHUT_MS = 1150;
  /** What a book passes on its way open: the timings, the pages on its sheets, and which of those each sheet carries
   *  (by its place in `masters`; null, plain paper). */
  type Pass = { plan: Plan; masters: Master[]; face: (number | null)[] };
  type Op = {
    x: number;
    y: number;
    w: number;
    h: number;
    W: number;
    H: number;
    lids: HTMLElement[];
    leaf: HTMLElement;
    fly: HTMLElement;
    fl: Flight | null;
    plan: Plan;
    /** the sheets, painted (hunny.css `.bk-sheet`), top first; their pages; and the frames the clock has drawn */
    sheets: HTMLElement[];
    face: (number | null)[];
    faces: Faces | null;
    n: number;
    /** opening (not shutting) */
    open: boolean;
  };
  let op: Op | null = null;
  const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
  const easeSine = (u: number) => (1 - Math.cos(Math.PI * u)) / 2;
  /** Up and back down again over 0 to 1, starting and ending at rest. */
  const hump = (u: number) => Math.sin(Math.PI * easeSine(u));
  /** Where each part of the book is at `t` of the clock (`P`, when each moves, in ms). */
  function beats(t: number, P: Plan) {
    const e = clamp(t, 0, 1) * P.ms;
    const T = P.ms;
    const span = (w: [number, number]) => easeSine(seg(e, w[0], w[1]));
    return {
      e,
      // from its place on the shelf to the screen, the whole time; with sheets to pass, most of the way while the first
      // of them turn, so they are seen
      travel: easeSine(clamp(t, 0, 1) ** P.k),
      // risen off the shelf and a little larger, on the way
      up: hump(seg(e, 0, Math.min(T, 1150))),
      // the head up toward the reader as it rises, then the foot round toward the reader as it opens, then level
      tip: -7 * hump(seg(e, 0, 640)) + 13 * hump(seg(e, 220, T)),
      // and a turn to the side and back while the cover goes over
      yaw: -11 * hump(seg(e, 60, T)),
      deg: 176 * span(P.cover),
      curl: span(P.fly),
      sheets: P.sheets.map(span),
      shade: 0.28 * easeSine(seg(e, 0, 0.6 * T)),
      gauge: seg(e, T - 220, T),
    };
  }
  const openS = new Clock(0, (k) => {
    const o = op;
    if (!o) return;
    const t = clamp(k, 0, 1);
    const B = beats(t, o.plan);
    // where the page is: from the book's place on the shelf to the screen, risen and a little larger on the way
    const bw = o.w + (o.W - o.w) * B.travel;
    const bh = o.h + (o.H - o.h) * B.travel;
    const g = 1 + 0.1 * B.up;
    const w = bw * g;
    const hh = bh * g;
    const x = o.x * (1 - B.travel) - (w - bw) / 2;
    const y = o.y * (1 - B.travel) - (hh - bh) / 2 - 28 * B.up;
    // the page: scaled to cover the book, and cut to it
    const sc = Math.max(w / o.W, hh / o.H);
    const cutX = Math.max(0, (o.W * sc - w) / 2 / sc);
    const cutB = Math.max(0, (o.H * sc - hh) / sc);
    const { tip, yaw, deg, curl } = B;
    const cx = x + w / 2;
    const cy = y + hh / 2;
    const turn = `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0) rotateX(${tip.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) translate3d(${(-cx).toFixed(2)}px,${(-cy).toFixed(2)}px,0)`;
    const px = o.W / 2;
    const py = o.H * 0.45;
    read.style.transform = `translate3d(${px}px,${py}px,0) perspective(${DEPTH}px) translate3d(${-px}px,${-py}px,0) ${turn} translate3d(${(x - cutX * sc).toFixed(2)}px,${y.toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
    read.style.clipPath = `inset(0 ${cutX.toFixed(2)}px ${cutB.toFixed(2)}px ${cutX.toFixed(2)}px round ${(3 / sc).toFixed(2)}px)`;
    shade.style.opacity = B.shade.toFixed(3);
    // it is a page of the book until it is nearly the screen: the reader's gauge comes in last
    gauge.style.opacity = B.gauge.toFixed(3);
    // the book: where the page is, as deep as it has grown
    const sx = w / o.w;
    const sy = hh / o.h;
    const body = `${turn} translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale3d(${sx.toFixed(4)},${sy.toFixed(4)},${sy.toFixed(4)})`;
    for (const lid of o.lids) {
      lid.style.transform = body;
      lid.style.setProperty("--up", t.toFixed(3));
    }
    const rad = (deg * Math.PI) / 180;
    o.leaf.style.transform = `rotateX(${deg.toFixed(2)}deg)`;
    // the blank leaf, painted: it goes over flat (the book in depth curls it), to lie on the lining just short of it
    o.fly.style.transform = `translateZ(calc(.2px - var(--b))) rotateX(${(175 * curl).toFixed(2)}deg)`;
    o.fly.style.setProperty("--dim", Math.sin(Math.PI * curl).toFixed(3));
    const lid = o.lids[1];
    // edge-on to the light it is dark, on either face; and its shadow is all of the page until it rises off it
    lid.style.setProperty("--dim", Math.abs(Math.sin(rad)).toFixed(3));
    lid.style.setProperty("--cast", (Math.max(0, Math.cos(rad)) * clamp(deg / 6, 0, 1)).toFixed(3));
    lid.style.setProperty("--reach", Math.max(0.05, Math.cos(rad)).toFixed(3));
    // the sheets' pages are painted while it travels, one a frame, after the first few frames (book3d.ts judges by
    // those whether this machine draws the flight in depth)
    if (++o.n > 8) o.faces?.step(B.e);
    if (o.sheets.length) sheetsAt(o, B.sheets, curl, sc / sx, sc / sy, cutX, cutB);
    // the book in depth, where its parts would be (book3d.ts): the same pose, drawn about the page
    o.fl?.frame({ ms: B.e, x, y, w, h: hh, ow: o.w, oh: o.h, W: o.W, H: o.H, tip, yaw, deg, curl, sheets: B.sheets });
  });
  /** The painted sheets as the book turns them (`s`, how far each is over; `over`, the blank leaf over them), each with
   *  its page on its face as the page itself shows it: `kx`, `ky` the page's scale in the book's, `cx`, `cb` where it is
   *  cut (hunny.css `.bk-sheet`). */
  function sheetsAt(o: Op, s: number[], over: number, kx: number, ky: number, cx: number, cb: number) {
    const lid = o.lids[1];
    lid.style.setProperty("--kx", kx.toFixed(5));
    lid.style.setProperty("--ky", ky.toFixed(5));
    lid.style.setProperty("--cx", cx.toFixed(2));
    lid.style.setProperty("--cb", cb.toFixed(2));
    // the painted flight is the one seen: its sheets' pages are made into pictures for it, each as soon as it is
    // painted, so it is in hand by the time its sheet shows
    const seen = !lift.classList.contains("b3fly");
    o.sheets.forEach((el, j) => {
      const m = o.face[j];
      if (seen && m !== null && !el.dataset.face) {
        const url = o.faces?.url(m);
        if (url) {
          (el.firstElementChild as HTMLElement).style.backgroundImage = `url("${url}")`;
          el.dataset.face = "1";
        }
      }
      const on = sheetShown(s, j, over);
      el.style.visibility = on ? "visible" : "hidden";
      if (!on) return;
      const v = s[j];
      // lying, each under the one before; gone over, each over it, and a touch less far, so they fan on the lining
      const dz = (v < 0.5 ? -0.08 : 0.08) * (j + 1);
      el.style.transform = `translateZ(calc(.2px - var(--b) + ${dz.toFixed(2)}px)) rotateX(${(v * (174.5 - 0.3 * j)).toFixed(2)}deg)`;
      el.style.setProperty("--dim", Math.sin(Math.PI * v).toFixed(3));
    });
  }
  /** What a book passes on its way open to `u` (at `at`): from its title page on, unless that is where it opens. */
  function passing(u: Unit, at: { i: number; f: number } | null): Pass {
    const b = book!;
    const ui = b.units.indexOf(u);
    if (ui < 1) return { plan: planOf(0, 0), masters: [], face: [] };
    // painted at the screen's own density (Marcos, 5 Dec, at 3×: "choppy"): the title page and the first chapter's
    // opening are read as they turn; the rest riffle by, and are painted at 2×
    const dpr = window.devicePixelRatio || 1;
    const sharp = Math.min(3, dpr);
    const pages: { fill: (p: HTMLElement) => void; dpr: number }[] = [];
    // the title page, alone on its sheet
    pages.push({
      dpr: sharp,
      fill: (p) => {
        buildFront(p);
        for (const el of [...p.children]) if (!el.classList.contains("tp")) el.remove();
      },
    });
    // the first chapter's opening, when the place is past it or further into it
    const ci = b.units.findIndex((x, i) => i > 0 && !!x.kicker);
    const c1 = ci > 0 && !b.units[ci].late ? b.units[ci] : null;
    if (c1 && (ui > ci || (ui === ci && (at?.i ?? 0) > 0))) pages.push({ dpr: sharp, fill: (p) => buildSlice(c1, 0, p) });
    const real = pages.length;
    // then the rest, riffled: more of them the further in the place is
    const frac = at && u.blocks.length ? clamp(at.i / u.blocks.length, 0, 1) : 0;
    const R = ui >= 2 ? Math.min(14, Math.round(3 + (11 * (ui + frac)) / Math.max(1, b.units.length - 1))) : 0;
    // with a few pages on them, over again, from what lies between the last sheet read and the place, in the book's
    // order (what has not arrived yet is not there); or, where nothing does, from what is nearest
    const along: { u: Unit; i: number }[] = [];
    const gather = (upTo: boolean) => {
      for (let k = real > 1 ? ci : 1; k <= ui; k++) {
        const x = b.units[k];
        if (x.late) continue;
        const to = k < ui || !upTo ? x.blocks.length : Math.min(x.blocks.length, at?.i ?? 0);
        for (let i = x === c1 && real > 1 ? 2 : 1; i < to; i++) if (x.blocks[i].k === "p") along.push({ u: x, i });
      }
    };
    gather(true);
    if (!along.length) gather(false);
    const M = Math.min(4, R, along.length);
    for (let m = 0; m < M; m++) {
      const { u: x, i } = along[Math.floor(((m + 0.5) * along.length) / M)];
      pages.push({ dpr: Math.min(2, dpr), fill: (p) => buildSlice(x, i, p) });
    }
    const plan = planOf(real, R);
    const face = plan.sheets.map((_, j) => (j < real ? j : M ? real + ((j - real) % M) : null));
    // each page is wanted when its sheet first shows: when what lies over it begins to lift
    const due = (m: number) => Math.min(...face.map((f, j) => (f === m ? (j ? plan.sheets[j - 1][0] : plan.fly[0]) : Infinity)));
    return { plan, masters: pages.map((p, m) => ({ ...p, due: due(m) })), face };
  }
  /** Take a card's book up off the shelf into the two layers it is carried in, about the page: its body under,
   *  its front board over, and between the board and the page the blank leaf and whatever sheets it passes (`pass`).
   *  Says how to put it back, or nothing where it cannot be taken. `made`: its pages, painted ahead ("made ahead"). */
  function takeUp(cardEl: HTMLElement, pass: Pass | null, open = true, made: Faces | null = null): (() => void) | null {
    const bk = cardEl.querySelector<HTMLElement>(".bk");
    const body = bk?.querySelector<HTMLElement>(".bk-body");
    const leaf = bk?.querySelector<HTMLElement>(".bk-leaf");
    const cover = leaf?.querySelector<HTMLElement>(".bk-cover");
    if (!bk || !body || !leaf || !cover) return null;
    const fr = frame.getBoundingClientRect();
    const r = cover.getBoundingClientRect();
    if (!r.width || !fr.width) return null;
    const size = `width:${leaf.offsetWidth}px;height:${leaf.offsetHeight}px`;
    const lidOf = (layer: HTMLElement, ...parts: HTMLElement[]) => {
      const lid = h("div", "bk-lid");
      lid.style.cssText = size;
      lid.lang = cardEl.dataset.lang ?? "";
      lid.append(...parts);
      layer.dataset.book = cardEl.dataset.book ?? "";
      layer.dataset.cloth = cardEl.dataset.cloth ?? "";
      layer.dataset.foil = cardEl.dataset.foil ?? "";
      if (cardEl.dataset.words) layer.dataset.words = cardEl.dataset.words;
      if (cardEl.dataset.crest) layer.dataset.crest = cardEl.dataset.crest;
      if (cardEl.dataset.leather) layer.dataset.leather = cardEl.dataset.leather;
      layer.appendChild(lid);
      return lid;
    };
    // the blank leaf the cover lies on, over the first page until it curls away; under it the sheets, top first
    const fly = h("i", "bk-flyleaf");
    const face = pass?.face ?? [];
    const sheets = face.map(() => h("i", "bk-sheet", "<i></i>"));
    const lids = [lidOf(liftUnder, body), lidOf(lift, h("i", "bk-cast"), ...[...sheets].reverse(), fly, leaf)];
    // (the pictures on the sheets are of the whole screen's page)
    lids[1].style.setProperty("--fw", `${fr.width}`);
    lids[1].style.setProperty("--fh", `${fr.height}`);
    bk.classList.add("up");
    // their pages, painted as the reader's are, on its paper
    const bg = getComputedStyle(read).backgroundColor;
    const faces = made ?? (pass?.masters.length ? new Faces(frame, read.style.getPropertyValue("--page-h"), pass.masters, { bg, grain, foot: PAD_B }, !open) : null);
    // a book rendered in depth is carried rendered: its painted parts go along unseen (hunny.css `.hb-lift.b3fly`)
    const pages = sheets.length ? { n: sheets.length, paper: bg, face: (j: number) => (face[j] === null || !faces ? null : faces.canvas(face[j]!)) } : undefined;
    const fl = deep?.fly(cardEl, liftUnder, lift, pages) ?? null;
    if (fl) for (const l of [liftUnder, lift]) l.classList.add("b3fly");
    op = { x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height, W: fr.width, H: fr.height, lids, leaf, fly, fl, plan: pass?.plan ?? planOf(0, 0), sheets, face, faces, n: 0, open };
    read.style.transformOrigin = "0 0";
    read.style.visibility = "visible";
    return () => {
      bk.append(body, leaf);
      bk.classList.remove("up");
      leaf.style.transform = "";
      for (const lid of lids) lid.remove();
      fl?.end();
      faces?.drop();
      for (const l of [liftUnder, lift]) l.classList.remove("b3fly");
      op = null;
      read.style.transformOrigin = read.style.clipPath = gauge.style.opacity = "";
    };
  }
  /** Open the book off its card to the place it is opening at (`u`, `at`). Says how long that takes, or 0 where it
   *  cannot be taken up. */
  function openCover(cardEl: HTMLElement, u: Unit, at: { i: number; f: number } | null): number {
    const made = takeAhead(book!, u, at);
    const pass = made?.pass ?? passing(u, at);
    const back = takeUp(cardEl, pass, true, made?.faces);
    if (!back) {
      made?.faces.drop();
      return 0;
    }
    opening = true;
    openS.jump(0);
    openS.to(1, pass.plan.ms, () => {
      back();
      readX.jump(0);
      opening = false;
      tidyShelf(); // the book is the screen: the shelf under it is laid as it now is
      if (relayLater) relayout();
      else queueSnap();
      relayLater = false;
      syncRibbon();
    });
    return pass.plan.ms;
  }
  // And it closes the way it opened (Marcos, 4 Dec: "When pressing the home button the book should close itself
  // back into place"): the opening run back, a little quicker. The page draws down to the book's size where the book
  // lies on the shelf, the sheets it passed opening are turned back over it, the same ones (Marcos, 5 Dec: "When it
  // goes down doesn't flip the same amount of pages"), its front board comes over the top and shuts on it, and the
  // book lies down as it lay. A book that is not in sight on the shelf is brought into sight first, behind the page.
  function closeCover(cardEl: HTMLElement, done: () => void): boolean {
    // the shelf, where it lies when no book is open: the open reader holds it a little aside
    lib.style.transform = "translate3d(0,0,0)";
    const fr = lib.getBoundingClientRect();
    const cr = cardEl.getBoundingClientRect();
    if (cr.top < fr.top + 12) lib.scrollTop += cr.top - fr.top - 12;
    else if (cr.bottom > fr.bottom - 84) lib.scrollTop += cr.bottom - (fr.bottom - 84); // the dock is the shelf's foot
    // what it passes is what it would pass opening at this place
    const p = book && unit && !unit.late ? capture() : null;
    const pass = book && unit ? passing(unit, p && p.u === unit.id ? { i: p.i, f: p.f } : null) : null;
    const back = takeUp(cardEl, pass, false);
    if (!back) {
      readX.jump(readX.x);
      return false;
    }
    opening = true;
    openS.jump(1);
    openS.to(0, pass ? Math.round((pass.plan.ms * SHUT_MS) / BASE_MS) : SHUT_MS, () => {
      back();
      readX.jump(1);
      opening = false;
      relayLater = false;
      done();
    });
    return true;
  }

  // ---------- a book's opening, made ahead ----------
  // Marcos, 5 Dec: "Once it loads everything has to be smooth and crystal clear." The pages a book passes as it opens
  // (`passing`) are made while it lies on the shelf, one an idle moment, at the screen's own density: a tap only
  // carries them, and nothing is laid out or painted while the book is in flight. For one book, the one likeliest to
  // be opened (the first on the shelf read past its start), once its inside is in; made again when what they would
  // show changes (the place, the settings, the screen), and taken by the opening only if they are still that.
  type Ahead = { key: string; id: string; pass: Pass; faces: Faces; tries: number; waits: number };
  let primed: Ahead | null = null;
  // Marcos, 5 Dec: "everything that needs to load smooth and sharp should happen at the reveal so the user once it
  // downloads the book it feels snappy". They are made while it arrives, as it hovers waiting on them (book3d.ts
  // `still`: nothing else is moving, and it hardly is), and its arrival waits on them (`inside`).
  const aheadNone = new Set<string>(); // books whose opening has nothing to make ahead, or it could not be made: not waited on
  /** The card of the book whose opening is made ahead: the first on the shelf read past its start. */
  const aheadCard = () =>
    [...lib.querySelectorAll<HTMLElement>(".lib-card[data-book]")].find((c) => {
      const b = ed(c.dataset.book!);
      return !!b && placeOf(b).u !== b.units[0];
    });
  /** How far this book's opening is made ahead, 0 to 1 (1: it is not the one made ahead, or has nothing to make). */
  function aheadOf(b: Book): number {
    if (aheadNone.has(b.id) || aheadCard()?.dataset.book !== b.id) return 1;
    const a = primed;
    if (!a || a.id !== b.id) return 0;
    return a.faces.done ? 1 : a.faces.painted / Math.max(1, a.faces.count);
  }
  /** Work that costs a frame may be done now for this card's book: nothing on the shelf is moving but it, waiting. */
  const stillFor = (card: HTMLElement | undefined) =>
    deep ? !!card && deep.still(card) : !lib.querySelector(".lib-card.struck");
  let soonT = 0;
  const later = (f: () => void) => {
    const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    return idle ? idle(f, { timeout: 400 }) : window.setTimeout(f, 60);
  };
  /** Where a tap on this book opens it (as `openBook`). */
  function placeOf(b: Book) {
    const pos = store.done?.[b.id] ? undefined : store.pos[b.id];
    const u = (pos && b.units.find((x) => x.id === pos.u)) || b.units[0];
    return { u, at: pos && pos.u === u.id ? { i: pos.i, f: pos.f } : null };
  }
  function aheadKey(b: Book, u: Unit, at: { i: number } | null) {
    sizeLeaves();
    return [edKey(b), partial(b) ? "part" : "whole", u.id, at?.i ?? -1, JSON.stringify(store.s), grain ? 1 : 0, frame.clientWidth, frame.clientHeight, window.devicePixelRatio || 1, read.style.getPropertyValue("--page-h")].join("|");
  }
  function dropAhead() {
    clearTimeout(soonT);
    primed?.faces.drop();
    primed = null;
  }
  /** Soon, in an idle moment: the shelf has changed, or a book's inside has come. */
  function aheadSoon() {
    clearTimeout(soonT);
    soonT = window.setTimeout(() => later(makeAhead), 500);
  }
  /** The book likely to be opened next: the one whose opening is made ahead, else the first on the shelf. Only it is
   *  made ready to open in depth (book3d.ts `prime`). */
  const likelyCard = () => aheadCard() ?? lib.querySelector<HTMLElement>(".lib-card[data-book]");
  function makeAhead() {
    if (!shelf || opening || paneId || stillPlease()) return;
    deep?.prime(likelyCard());
    const card = aheadCard();
    const b = card ? ed(card.dataset.book!) : null;
    if (!b) return dropAhead();
    const { u, at } = placeOf(b);
    const m0 = S.mode;
    S.mode = modeFor(b.id); // made in the way the book will be read
    const key = aheadKey(b, u, at);
    S.mode = m0;
    if (primed?.key !== key) {
      // its columns are laid out as they are made: not while anything moves but it, waiting (again in a while)
      if (!stillFor(card)) return void later(makeAhead);
      dropAhead();
      // built as the opening builds them, as though the book were open (`book`, its accent), and given back
      const was = book;
      const cloth = root.dataset.cloth;
      const mode = S.mode;
      try {
        book = b;
        root.dataset.cloth = b.cover.cloth;
        S.mode = modeFor(b.id);
        const accent = getComputedStyle(root).getPropertyValue("--accent").trim();
        const pass = passing(u, at);
        if (!pass.masters.length) return void aheadNone.add(b.id);
        aheadNone.delete(b.id);
        const bg = getComputedStyle(read).backgroundColor;
        primed = { key, id: b.id, pass, tries: 0, waits: 0, faces: new Faces(frame, read.style.getPropertyValue("--page-h"), pass.masters, { bg, grain, foot: PAD_B }, false, accent) };
      } finally {
        book = was;
        S.mode = mode;
        if (cloth === undefined) delete root.dataset.cloth;
        else root.dataset.cloth = cloth;
      }
    }
    // a page an idle moment, and none while a book on the shelf is moving (arriving, turning) unless it is this one
    // hovering as it waits on them: one whose drawings will not come is painted without them after a while
    const a = primed!;
    const step = () => {
      if (primed !== a || a.faces.done || opening || !shelf) return;
      if (!stillFor(card)) {
        if (++a.waits < 600) later(step);
        else aheadNone.add(a.id);
        return;
      }
      if (a.faces.ahead(++a.tries > 40)) later(step);
    };
    if (!a.faces.done) later(step);
  }
  /** The pages made ahead for this book at this place, if they are still what its opening would make: the opening's
   *  to keep from here. */
  function takeAhead(b: Book, u: Unit, at: { i: number } | null): Ahead | null {
    const a = primed;
    clearTimeout(soonT);
    if (!a) return null;
    primed = null;
    if (a.key === aheadKey(b, u, at)) return a;
    a.faces.drop();
    return null;
  }
  cleanups.push(dropAhead);

  // ---------- the drawings, ahead of the reading ----------
  // Marcos, 3 Dec: "Preload images please"; 4 Dec: "find a way to preload the images onto the books. Can we have
  // memory not just cache? And if loading is required fade in the image, don't blast it at once". The drawings are
  // the reader's to keep (pictures.ts): fetched once, held in the page's memory and, on the site, on the device.
  //   on the shelf   each book's cover, then its first pages, as its head arrives (`bringBooks`). The rest of a book
  //                  waits until it is picked.
  //   in a book      the drawings of the chapter being read decoded for the page turn, and of the chapters either
  //                  side of it, a chapter every little while so the page being read is never kept waiting. The
  //                  rest wait as bytes: decoded, The Wizard of Oz's drawings alone come to 390 MB, Little Women's
  //                  to 330 (Marcos, 6 Dec, on an iPhone: the app gone when a book read to its end was opened
  //                  again). As the reader goes on, the window goes with them (`showUnit`).
  /** Put each drawing in its place: at once when it is in hand; when it has to be fetched its place stays empty
   *  and it comes up gently when it is there. */
  function drawInks(within: ParentNode) {
    within.querySelectorAll<HTMLElement>(".ink[data-src]").forEach((ink) => {
      const a = ink.dataset.src!;
      const url = inHand(a);
      if (url) return void ink.style.setProperty("--src", `url("${url}")`);
      ink.classList.add("wait");
      void hold(a).then((u) => {
        ink.style.setProperty("--src", `url("${u}")`);
        ink.classList.remove("wait");
        ink.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
      });
    });
  }
  let warmT = 0;
  function warmBook(b: Book, from: Unit) {
    clearTimeout(warmT);
    const at = b.units.indexOf(from);
    const near = [at, at + 1, at - 1].map((i) => b.units[i]).filter((u): u is Unit => !!u);
    // what is decoded and not near the place is let go (another book's, chapters left behind); its bytes stay
    onlyDecoded(new Set(near.flatMap(addrsIn)));
    let k = 0;
    const step = () => {
      if (book !== b || k >= near.length) return;
      warmUnit(near[k++]);
      warmT = window.setTimeout(step, 150);
    };
    step();
  }
  cleanups.push(() => clearTimeout(warmT));
  /** Back to the shelf. The book closes into its place there; `slide`: the page is going off to the side under a
   *  finger, and carries on that way. */
  function closeBook(velocity = 0, slide = false) {
    if (opening) return;
    keepEdits(false); // words changed and not yet kept go with the book, kept
    closePane();
    hideSel();
    showGauge(false);
    const id = book?.id;
    store.open = undefined;
    save();
    renderLibrary();
    void bringBooks(); // (the language may have changed under the book: the shelf's books in it are asked for)
    atShelf(true);
    const gone = () => {
      book = null;
      wearMode(S.home ?? S.mode);
      aheadSoon();
    };
    const cardEl = !slide && id && !stillPlease() && !listView() ? lib.querySelector<HTMLElement>(`.lib-card[data-book="${id}"]`) : null;
    if (cardEl && closeCover(cardEl, gone)) return;
    readX.to(1, { ...SPRINGS.settle, velocity }, gone);
  }

  // ---------- rendering a unit ----------
  function blockHtml(b: Block, first: boolean, head: boolean): HTMLElement {
    if (b.k === "img") {
      const f = h("figure", `ill${head ? " head" : ""}${b.map ? " map" : ""}${b.orn ? " orn" : ""}`);
      const maxW = b.map ? 2000 : Math.round((b.w ?? 400) / 1.35);
      // every drawing but a map is held to one height (--ill-h), so a tall one sits as large as a wide one and the
      // chapter's first lines still show beside it (Marcos, 6 Dec: the cub's drawing was too tall)
      const tall = b.map ? "" : `,calc(var(--ill-h) * ${b.w} / ${b.h})`;
      f.innerHTML = `<div class="box" style="aspect-ratio:${b.w}/${b.h};width:min(100%,${maxW}px${tall})"><span class="ink" data-src="${addr(b.src!)}"></span></div>`;
      drawInks(f);
      f.dataset.w = `${b.w}`;
      f.dataset.h = `${b.h}`;
      if (b.map) f.dataset.map = "1";
      return f;
    }
    if (b.k === "hr") return h("div", "hr", "<i></i><i></i><i></i>");
    const tag = b.k === "p" ? "p" : "div";
    // a drop cap never splits a number: a diary's day ("24 de Rethe") read as a big 2 and a small 4 (Marcos, 14 Dec:
    // "the 2 next to the 4 should have the same size"). A first paragraph that opens on a figure keeps its line flush
    // and its figures in one size.
    const num = first && b.k === "p" && /^\d/.test((b.html ?? "").replace(/<[^>]*>/g, "").trimStart());
    const el = h(tag as "div", b.k === "p" ? (num ? "first-n" : first ? "first" : "") : b.k, b.html ?? "");
    el.dataset.i = `${b.i}`;
    return el;
  }

  /** A unit's column of words and drawings, built into `page`: the reader's own, or the card a chapter comes in on.
   *  A unit whose words have not arrived (the books, in parts) is built as far as it is known, and as it will be:
   *  what stands above its heading, the heading, the drawings that stand before its first words, and where those
   *  words begin three dots that wait, keeping the room of its first lines. Its words come in there when they
   *  arrive (`wordsIn`), so nothing that is on the page moves, and in Pages nothing changes its page. */
  function buildUnit(u: Unit, page: HTMLElement) {
    page.innerHTML = "";
    if (u.id === FRONT) return buildFront(page);
    // what stands before the first words: of a unit still to come, the head says which drawings those are
    const top = u.late ? (u.pics ?? []).slice(0, u.lead ?? 0) : u.blocks;
    const used = buildHead(u, top, page);
    const text = h("div", "pg-text");
    text.lang = book!.lang;
    text.dataset.from = `${used}`;
    page.appendChild(text);
    if (!u.late) return fillUnit(u, page, text);
    text.classList.add("late");
    for (const b of top.slice(used)) text.appendChild(blockHtml(b, false, false));
    text.dataset.from = `${top.length}`;
    waiting(text, true);
    void needRest(book!);
  }
  /** What stands above a unit's first words, into `page`: a map that is its frontispiece, its head drawing, its
   *  heading. `top`: the blocks it starts with. Says how many of them it took. */
  function buildHead(u: Unit, top: Block[], page: HTMLElement): number {
    let used = 0;
    // a map at the very start is the frontispiece: before the heading
    if (top[used]?.k === "img" && top[used].map) page.appendChild(blockHtml(top[used++], false, false));
    const head = h("header", "pg-head");
    let headPic: HTMLElement | null = null;
    if (top[used]?.k === "img") headPic = blockHtml(top[used++], false, true);
    if (headPic) page.appendChild(headPic);
    // a short title is the headline under its kicker; a long one ("In Which We Are Introduced to…") reads as a
    // lead-in under "Chapter One"
    const long = !!u.kicker && u.title.length > 44;
    if (long) head.classList.add("long");
    head.innerHTML = long
      ? `<h1 class="pg-title">${u.kicker}</h1><p class="pg-lead">${u.title}</p>`
      : `${u.kicker ? `<div class="pg-kicker">${u.kicker}</div>` : ""}<h1 class="pg-title">${u.title}</h1>`;
    page.appendChild(head);
    return used;
  }
  /** A page's worth of a unit from its block `from`, for a sheet the book passes as it opens (sheets.ts): with its
   *  heading when that is where it starts. */
  function buildSlice(u: Unit, from: number, page: HTMLElement) {
    const at = from || buildHead(u, u.blocks, page);
    const text = h("div", "pg-text");
    text.lang = book!.lang;
    page.appendChild(text);
    let firstDone = from > 0;
    for (const b of u.blocks.slice(at, at + 14)) {
      const first = !firstDone && b.k === "p";
      if (first) firstDone = true;
      text.appendChild(blockHtml(b, first, false));
    }
  }
  const WAITS = ":scope > .wait, :scope > .wait-no";
  /** The place of words that are on their way: three dots, breathing; or, when they could not be fetched, a line
   *  that says so and asks again when it is tapped. Either keeps the room the chapter's first lines will take (the
   *  lines beside its drop cap, which a page never parts: `pieces`), so a page laid out while it waits is the page
   *  the words come to. */
  function waiting(text: HTMLElement, coming: boolean) {
    text.querySelector(WAITS)?.remove();
    const room = (el: HTMLElement) => {
      text.appendChild(el);
      // measured off a paragraph set as the first one is, and kept in ems so it follows the type's size
      const probe = h("p", "first", "Xx xx xxx xxxx xx xxx xxxxx xx xxxx xxx xx xxxxx xxx xx xxxx xxx xxxxx xx xxx xxxx xx xxx xxxxx xx xxxx xxx xx xxxxx xxx xx xxxx");
      probe.style.visibility = "hidden";
      text.appendChild(probe);
      const box = probe.getBoundingClientRect();
      // (a page drawn small, as while its book opens, measures small: `k` is by how much)
      const k = probe.offsetHeight ? box.height / probe.offsetHeight : 0;
      const fs = (parseFloat(getComputedStyle(probe).fontSize) || 19) * k;
      const range = document.createRange();
      range.selectNodeContents(probe);
      let foot = box.top;
      for (const r of Array.from(range.getClientRects())) if (r.width > 0 && r.height > 0 && r.top < box.top + fs * 3.1) foot = Math.max(foot, r.bottom);
      probe.remove();
      if (fs && foot > box.top) el.style.minHeight = `${((foot - box.top) / fs).toFixed(3)}em`;
    };
    if (coming) return room(h("div", "hr wait", "<i></i><i></i><i></i>"));
    const no = h("div", "n wait-no", tb().noRest);
    no.setAttribute("role", "button");
    no.onclick = (e) => {
      e.stopPropagation();
      if (!book) return;
      haptic.select();
      waiting(text, true);
      void needRest(book);
    };
    room(no);
  }
  /** A unit's words and drawings into its column, after the heading, and under them what comes next. */
  function fillUnit(u: Unit, page: HTMLElement, text: HTMLElement) {
    // (a column that was waiting has its first drawings in it already: they stay, the dots go)
    text.classList.remove("late");
    text.querySelector(WAITS)?.remove();
    let firstDone = false;
    for (const b of u.blocks.slice(+(text.dataset.from ?? 0))) {
      const first = !firstDone && b.k === "p";
      if (first) firstDone = true;
      text.appendChild(blockHtml(b, first, false));
    }
    // the book's end says so; a chapter's end says nothing of the next (Marcos, 9 Dec: "Remove all the Nexts you
    // have above the titles", "No next": its title is on the page that follows)
    if (book!.units.indexOf(u) === book!.units.length - 1) {
      const end = h("div", "pg-end");
      end.innerHTML = `<small>${tb().end}</small><b>${book!.title}</b><span>${tb().back}</span>`;
      end.onclick = () => closeBook();
      page.appendChild(end);
    }
    const els = [...text.querySelectorAll<HTMLElement>("[data-i]")];
    popsIn(u, els);
    highsIn(u, els);
  }
  // ---------- words that arrive after their page ----------
  // The chapter on the page was built before its words came. `lateAt`: where in it the reader was going (their
  // place, a bookmark), kept until there are words to find it by; `lateDir`: it was come to from the chapter after,
  // so its end is where to be.
  let lateAt: { i: number; f: number } | null = null;
  let lateDir = 0;
  let lateT = 0;
  let lateDip = false;
  let flashAt: { u: string; i: number } | null = null;
  let flashT = 0;
  /** A paragraph shows itself (it was gone to by name) once the page has landed, `ms` on, and its words are in. */
  function flashSoon(u: string, i: number, ms: number) {
    clearTimeout(flashT);
    flashAt = { u, i };
    flashT = window.setTimeout(() => {
      const f = flashAt;
      if (!f || unit?.id !== f.u || unit.late) return; // not there yet: `wordsIn` shows it
      flashAt = null;
      flash(blockEls.find((e) => +e.dataset.i! === f.i));
    }, ms);
  }
  /** The rest of a book has arrived. If the chapter on the page was waiting for its words, they come in under its
   *  heading, which stays where it is. A reader who was going to a place further into it (their own, a bookmark)
   *  is taken there: the page dips first, and comes back at the place, so nothing is seen to jump. Not under a page
   *  that is turning or a chapter on its way: once that has landed. A book opening takes them in on its way, under
   *  the sheets it turns, so it lands on the words and not on the dots before them (only once it is well under way:
   *  book3d.ts judges by its first frames whether this machine can draw it in depth). */
  function wordsIn() {
    clearTimeout(lateT);
    const text = page.querySelector<HTMLElement>(":scope > .pg-text.late");
    const undip = () => {
      if (!lateDip) return;
      lateDip = false;
      requestAnimationFrame(() => page.classList.remove("swap"));
    };
    if (!book || !unit || unit.late || !text) return undip();
    const under = opening && !!op?.open && op.n > 8;
    if (flip || going || pulling || (opening && !under)) return void (lateT = window.setTimeout(wordsIn, 140));
    if (!under && !lateDip && !stillPlease() && (lateDir < 0 || (lateAt && (lateAt.i > 0 || lateAt.f > -2)))) {
      lateDip = true;
      page.classList.add("swap");
      return void (lateT = window.setTimeout(wordsIn, 160));
    }
    const dipped = lateDip;
    const u = unit;
    const had = text.children.length - 1; // its first drawings, which are there already
    fillUnit(u, page, text);
    blockEls = [...page.querySelectorAll<HTMLElement>(".pg-text [data-i]")];
    editable();
    const at = lateAt;
    const dir = lateDir;
    lateAt = null;
    lateDir = 0;
    mark = null; // (the reading speed's stretch: these words were not read)
    relayout(at ? { u: u.id, ...at } : null);
    if (!at && dir < 0) {
      if (S.mode === "pages") setPage(lastWords());
      else scroller.scrollTop = scroller.scrollHeight;
    }
    lastY = scroller.scrollTop;
    lastBar = "";
    updateBar();
    syncRibbon(true);
    void preloadPictures(page);
    undip();
    // the words come up where the dots were (those in sight: the first of them)
    if (!dipped && !stillPlease()) for (const el of Array.from(text.children).slice(had, had + 16)) el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
    const f = flashAt;
    if (f && f.u === u.id) {
      flashAt = null;
      clearTimeout(flashT);
      flashT = window.setTimeout(() => unit === u && flash(blockEls.find((e) => +e.dataset.i! === f.i)), 460);
    }
  }
  /** The rest of `b` is in. */
  function restIn(b: Book) {
    if (book === b) wordsIn();
    keptAgain(b);
  }
  /** The rest of `b` could not be fetched: a page waiting for it says so, quietly, where its words would be. */
  function restOut(b: Book) {
    if (book !== b) return;
    for (const text of read.querySelectorAll<HTMLElement>(".pg-text.late")) waiting(text, false);
    if (S.mode === "pages" && unit?.late && !flip && !going && !opening) relayout(null);
  }
  cleanups.push(() => {
    clearTimeout(lateT);
    clearTimeout(flashT);
  });
  /** A book's front pages (Marcos, 3 Dec: "Milne has more pages before the illustrations I want that too for my
   *  book"): the half-title, the title page with its publisher and year, the imprint, a dedication where the book has
   *  one, and the contents with the page each chapter begins on. Each is a leaf: a page to itself in Pages. */
  function buildFront(page: HTMLElement) {
    const b = book!;
    const leaf = (cls: string, html: string) => page.appendChild(h("section", `leaf ${cls}`, html));
    leaf("half", `<div class="lf-half">${b.title}</div>`);
    // the frontispiece: a page to itself, facing the title page, the drawing in the colour its file is in
    const fr = b.cover.frontis;
    if (fr) leaf("fr", `<img class="lf-fr" alt="" src="${addr(fr.src)}" data-src="${addr(fr.src)}" width="${fr.w}" height="${fr.h}" style="--fr-w:${fr.w};--fr-h:${fr.h}">`);
    // a title is set no wider than the page's measure: its longest word sets how small it goes (Marcos, 14 Dec, on
    // Hobbitaciones running from edge to edge: "can we make the title smaller on the first page")
    const longest = Math.max(...b.title.replace(/<[^>]*>/g, "").split(/[\s-]+/).map((w) => w.length));
    leaf(
      "tp",
      `<div><h1 class="pg-title lf-title" style="--tw:${longest}">${b.title}</h1><p class="lf-sub">${b.subtitle}</p><p class="lf-by"><small>${tb().by}</small>${b.author}</p></div>
       <div class="lf-imp"><b>${b.publisher}</b><span>${[b.place, b.year].filter(Boolean).join(" · ")}</span></div>`,
    );
    const who = [b.publisher, b.place].filter(Boolean).join(", ");
    // the imprint: a book still in copyright says its name and whose it is; any book says where it was first
    // published, and what its manifest notes of the edition (whose drawings, whose translation)
    leaf(
      "imp",
      [b.copyright ? `${b.title}${b.subtitle ? `<br><em>${b.subtitle}</em>` : ""}` : "", b.first ?? tb().firstPub(b.year, who), b.note ?? "", b.copyright ?? ""]
        .filter(Boolean)
        .map((x) => `<p>${x}</p>`)
        .join(""),
    );
    const ded = b.dedication;
    if (ded) leaf("ded", `<div class="lf-ded"><b>${ded.to}</b>${ded.lines.map((l) => `<span>${l}</span>`).join("")}</div>`);
    // a line of thanks, before the contents, and who signs it
    const th = b.thanks;
    if (th) leaf("ack", `<div class="lf-ack"><p>${th.text}</p><span>${th.sign}</span></div>`);
    const toc = leaf("toc", `<h2 class="lf-h">${tb().contents}</h2>`);
    let grp = "book";
    for (const u of b.units) {
      if (u.id === FRONT) continue;
      if (u.group !== grp) {
        grp = u.group;
        if (u.group === "lay") toc.appendChild(h("div", "lf-g", tb().lay));
      }
      const r = h("button", "lf-row", `<span class="tt">${u.kicker ? `<small>${u.kicker}</small>` : ""}${u.title}</span><span class="n">${printedOf(u, 0)}</span>`);
      r.type = "button";
      r.onclick = (e) => {
        e.stopPropagation();
        jumpTo(u, null);
      };
      toc.appendChild(r);
    }
  }
  /** Show a unit in the reader's column: built now, or handed over already built (`from`: the card it came in on,
   *  whose very words and drawings become the page). */
  function renderUnit(u: Unit, from?: HTMLElement) {
    keepEdits(false); // words changed on the page that is going: kept, never lost
    if (from) page.replaceChildren(...Array.from(from.childNodes));
    else buildUnit(u, page);
    // (a card built while its chapter's words were still on their way, which have come since)
    const late = page.querySelector<HTMLElement>(":scope > .pg-text.late");
    if (late && !u.late) fillUnit(u, page, late);
    blockEls = [...page.querySelectorAll<HTMLElement>(".pg-text [data-i]")];
    editable();
  }

  // ---------- anchoring: the line you are reading stays put while the type changes ----------
  // measured from the column's own top, so the slide it is on while a chapter arrives moves nothing
  const pageTop = () => page.getBoundingClientRect().top - page.offsetTop;
  const topOf = (el: Element) => el.getBoundingClientRect().top - pageTop();
  /** Where the reading is: a block and how far into it (0 to 1). Above the first block, -1 to -2: how far up the lead-in. */
  function capture(): Pos | null {
    // (while a book is opening the page is drawn small, and a place read off it then would be another place)
    if (!unit || opening) return null;
    const y = S.mode === "pages" ? (pg[pn]?.S ?? 0) + 2 : scroller.scrollTop + 4;
    for (const el of blockEls) {
      const top = topOf(el);
      const hh = el.offsetHeight || 1;
      if (top + hh <= y) continue;
      if (el === blockEls[0] && y < top) return { u: unit.id, i: +el.dataset.i!, f: -1 - clamp((top - y) / Math.max(1, top), 0, 1) };
      const at: Pos = { u: unit.id, i: +el.dataset.i!, f: clamp((y - top) / hh, -0.9, 1) };
      if (S.mode === "pages") {
        const c = letterAt(el, y - 4);
        if (c !== null) at.c = c;
      }
      return at;
    }
    return null;
  }
  // a block's letters: its text nodes, and a letter's box by its count in the block's text
  const letters = (el: Element) => {
    const out: Text[] = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n as Text);
    return out;
  };
  const letterBox = (nodes: Text[], c: number): DOMRect | null => {
    for (const n of nodes) {
      if (c < n.length) {
        const r = document.createRange();
        r.setStart(n, c);
        r.setEnd(n, c + 1);
        return Array.from(r.getClientRects()).find((x) => x.height > 0) ?? null;
      }
      c -= n.length;
    }
    return null;
  };
  /** The first letter of a block that sits on the line at `y` or below it (the column's coordinates). */
  function letterAt(el: Element, y: number): number | null {
    const nodes = letters(el);
    const n = nodes.reduce((t, x) => t + x.length, 0);
    if (!n) return null;
    const base = pageTop();
    let lo = 0;
    let hi = n - 1;
    const topAt = (c: number) => {
      // a space where a line breaks has no box of its own: the letter after it stands for it
      for (let k = c; k < n; k++) {
        const r = letterBox(nodes, k);
        if (r) return r.top - base;
      }
      return Infinity;
    };
    if (topAt(hi) < y) return null;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (topAt(mid) < y) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  const yOf = (p: Pos): number | null => {
    const el = blockEls.find((e) => +e.dataset.i! === p.i);
    if (!el) return null;
    if (p.c !== undefined && p.u === unit?.id) {
      const r = letterBox(letters(el), p.c);
      if (r) return r.top - pageTop();
    }
    const top = topOf(el);
    return p.f < -1 ? top * (1 - clamp(-1 - p.f, 0, 1)) : top + p.f * el.offsetHeight;
  };
  /** Back to a captured place. Whoever changed the layout re-lays the pages or the rests first (`relayout`). */
  function restore(p: Pos | null, smooth = false) {
    if (!p) return;
    const y = yOf(p);
    if (y === null) return;
    if (S.mode === "pages") return setPage(pageAt(y));
    const top = S.mode === "snap" && snapOn ? snapAt(y) : y - 4;
    if (smooth) scroller.scrollTo({ top, behavior: "smooth" });
    else scroller.scrollTop = top;
  }

  // ---------- three ways through a chapter: scroll, snap, pages ----------
  // Scroll is the plain one. Snap is the same scroll coming to rest a screen at a time. Pages lays the chapter out in
  // pages and turns them as a writing pad's: each one peels from its foot and goes over the top.
  //
  // All three read the same column of text. `pieces()` measures what must never be cut: each line of each paragraph,
  // each drawing, the heading. A rest in Snap is a piece's top. A page is a run of whole pieces, shown by scrolling
  // the column to it and clipping the column to just that run: the page being read is always the real text, so
  // highlights, selection, bookmarks and the drawings' flight need nothing of their own.
  type Piece = { t: number; b: number; keep?: boolean; brk?: boolean };
  type PageBox = { S: number; A: number; B: number }; // its first line's top, and where the column is cut above and below
  const PAD_T = 56; // a page's top margin: .hb-page's top padding in pages
  const PAD_B = 72; // and its foot: the dock's own height, so the bar never sits on words
  let pg: PageBox[] = [];
  let pn = 0;
  let snapPos: number[] = [];
  let snapOn = true;
  let snapT = 0;
  const snapBox = h("div", "snap-marks");

  function pieces(): Piece[] {
    const out: Piece[] = [];
    const base = pageTop();
    const whole = (el: Element, o: Partial<Piece> = {}) => {
      const r = el.getBoundingClientRect();
      if (r.height) out.push({ t: r.top - base, b: r.bottom - base, ...o });
    };
    const range = document.createRange();
    for (const el of Array.from(page.children)) {
      if (el === snapBox) continue;
      if (el.classList.contains("leaf")) {
        // a front page is a page to itself; the contents run on, a row at a time, for as many pages as they need
        if (!el.classList.contains("toc")) whole(el, { brk: true });
        else Array.from(el.children).forEach((r, k) => whole(r, k ? {} : { brk: true, keep: true }));
        continue;
      }
      if (el.classList.contains("pg-end")) whole(el, { brk: true });
      else if (el.classList.contains("pg-head")) whole(el, { keep: true });
      else if (!el.classList.contains("pg-text")) whole(el);
      else
        for (const b of Array.from(el.children)) {
          if (b.classList.contains("ill") || b.classList.contains("hr")) whole(b);
          else if (b.classList.contains("h")) whole(b, { keep: true });
          else {
            // its lines: the boxes of its text, gathered by line (a drop cap holds the lines beside it)
            range.selectNodeContents(b);
            const rs = Array.from(range.getClientRects())
              .filter((r) => r.width > 0 && r.height > 0)
              .sort((x, y) => x.top - y.top);
            const cap = b.classList.contains("first") ? b.getBoundingClientRect().top + parseFloat(getComputedStyle(b).fontSize) * 3.1 : -1e9;
            let cur: Piece | null = null;
            for (const r of rs) {
              const t = r.top - base;
              const bt = r.bottom - base;
              if (cur && (r.top < cap || Math.min(cur.b, bt) - Math.max(cur.t, t) > 0.5 * Math.min(r.height, cur.b - cur.t))) {
                cur.t = Math.min(cur.t, t);
                cur.b = Math.max(cur.b, bt);
              } else {
                cur = { t, b: bt };
                out.push(cur);
              }
            }
          }
        }
    }
    return out;
  }

  // -- snap: rests a screen apart, less two lines kept from the screen before; each on a line's or a drawing's top
  function layoutSnap() {
    snapBox.innerHTML = "";
    snapPos = [];
    if (S.mode !== "snap" || !unit) return snapBox.remove();
    if (snapBox.parentNode !== page) page.appendChild(snapBox);
    const H = scroller.clientHeight;
    const max = Math.max(0, scroller.scrollHeight - H);
    const ps = pieces();
    const keep = (parseFloat(getComputedStyle(page).lineHeight) || 30) * 2;
    const AIR = 22; // above the line a rest starts on (the top edge veils its first 10 to 20 px: hunny.css)
    let P = 0;
    snapPos.push(0);
    while (P < max - 8) {
      const want = P + H - keep;
      let N = want;
      for (let k = ps.length - 1; k >= 0; k--)
        if (ps[k].t - AIR <= want) {
          if (ps[k].t - AIR > P + H * 0.3) N = ps[k].t - AIR;
          break;
        }
      P = Math.min(max, Math.round(N));
      snapPos.push(P);
    }
    snapBox.innerHTML = snapPos.map((y) => `<i style="top:${y}px"></i>`).join("");
  }
  const snapAt = (y: number) => {
    let r = 0;
    for (const p of snapPos) if (p <= y + 2) r = p;
    return r;
  };
  /** While the type is changing the rests are stale: let the scroll run free, then lay them again and settle on one. */
  function snapSoon() {
    if (S.mode !== "snap") return;
    snapOn = false;
    scroller.style.scrollSnapType = "none";
    clearTimeout(snapT);
    snapT = window.setTimeout(() => {
      const a = capture();
      layoutSnap();
      snapOn = true;
      scroller.style.scrollSnapType = "";
      restore(a, true);
    }, 280);
  }

  // -- pages
  /** A front page is as tall as a page of words: the screen less a page's margins. */
  const sizeLeaves = () => read.style.setProperty("--page-h", `${Math.max(240, scroller.clientHeight - PAD_T - PAD_B)}px`);
  /** Lays the chapter out in pages, from its top. Given `at` (the top of the line a page is to begin on, the column's
   *  coordinates: a place held by its letter, `Pos.c`), the page being read keeps that line at its top: the pages
   *  from it on are laid from it, and the page before it ends short, as at a break. So a change of type or of the frame never carries the words
   *  being read to another page (Marcos, 10 Dec: "cuando uno cambia el tamaño de la tipografía la interface comienza
   *  a brincar por momentos"), and the chapter's opening page stays as it is laid. */
  function paginate(at?: number | null) {
    const ps = pieces();
    const avail = scroller.clientHeight - PAD_T - PAD_B;
    const runs: [number, number][] = [];
    const forward = (from: number) => {
      let a = from;
      while (a < ps.length) {
        let c = a;
        while (c + 1 < ps.length && !ps[c + 1].brk && ps[c + 1].b - ps[a].t <= avail) c++;
        // a heading goes over with what it heads, when the two fit on a page together; one that heads a drawing too
        // tall to share a page (the Lay's map) stays with what stands above it, where going over would leave it alone
        while (c > a && ps[c].keep && c + 1 < ps.length && ps[c + 1].b - ps[c].t <= avail) c--;
        runs.push([a, c]);
        a = c + 1;
      }
    };
    forward(0);
    if (at != null && runs.length > 1) {
      let k = ps.findIndex((x) => x.b > at + 2);
      const on = runs.findIndex(([a, c]) => k >= a && k <= c);
      // a heading just above the line goes over with it, as a heading never ends a page
      while (on >= 0 && k > runs[on][0] && ps[k - 1].keep) k--;
      if (on >= 0 && k > runs[on][0]) {
        const a0 = runs[on][0];
        runs.length = on;
        runs.push([a0, k - 1]);
        forward(k);
      }
    }
    const out = runs.map(([a, c]): PageBox => ({ S: ps[a].t, A: a ? (ps[a - 1].b + ps[a].t) / 2 : 0, B: c + 1 < ps.length ? (ps[c].b + ps[c + 1].t) / 2 : ps[c].b + 60 }));
    pg = out.length ? out : [{ S: PAD_T, A: 0, B: 1e6 }];
    pn = clamp(pn, 0, pg.length - 1);
  }
  const clipOf = (n: number) => `inset(${pg[n].A.toFixed(1)}px -40px ${Math.max(0, page.offsetHeight - pg[n].B).toFixed(1)}px -40px)`;
  const pageAt = (y: number) => {
    for (let n = pg.length - 1; n > 0; n--) if (pg[n].A <= y + 1) return n;
    return 0;
  };
  /** The last page of words: the end card, where there is one, has the very last page to itself. */
  const lastWords = () => Math.max(0, pg.length - (page.querySelector(".pg-end") ? 2 : 1));
  function setPage(n: number) {
    pn = clamp(n, 0, pg.length - 1);
    page.style.clipPath = clipOf(pn);
    scroller.scrollTop = Math.max(0, pg[pn].S - PAD_T);
    scroller.dataset.page = `${pn + 1} / ${pg.length}`; // the page of the chapter, for whoever inspects the reader
  }
  /** After anything that moved the words (type, face, language, the window, a late font): lay out again, same place. */
  function relayout(a: Pos | null = capture()) {
    if (!unit) return;
    // While a book is opening its page is drawn small and turned, and nothing on it can be measured as it is drawn.
    // Given the place to keep (a font come in as the book flies), it is laid out at once, the page taken out of its
    // flight for the moment and put back before anything is drawn: so the book lands on the page as it will be
    // read, where the page used to shift and gain a line as it landed. Without one, it waits for the landing.
    if (opening && !a) return void (relayLater = true);
    const flight = opening ? read.style.transform : null;
    if (flight !== null) read.style.transform = "none";
    finishFlip();
    sizeLeaves();
    if (S.mode === "pages") paginate(a && a.u === unit.id && a.c !== undefined ? yOf(a) : null);
    else page.style.clipPath = "";
    layoutSnap();
    // the front pages have no words to hold a place by: the page they were on stays
    if (a) restore(a);
    else if (S.mode === "pages") setPage(pn);
    staleSnaps();
    if (gaugeOpen) fillGauge(); // the column's margins may have moved: what the box needs of it follows
    if (flight !== null) read.style.transform = flight;
  }
  // Going to another way of reading and back must land where it began. A rest in Snap starts up to a screen above
  // the line a page began on, so reading the place off the screen at every change walked it back a page: while the
  // reader has not moved since the last change, the place is the one that change carried.
  let modeHold: { pos: Pos; top: number; pn: number } | null = null;
  /** A book with a way of reading of its own: one whose words can be changed reads in Scroll unless another is picked
   *  in it (Marcos, 14 Dec: "let's have the endless scroll default for hobbitaciones, that'll fix the do we scroll or
   *  change page problem"). Every other book reads in the way picked for all. */
  function ownMode(id: string) {
    return !!data.shelf.find((x) => x.id === id)?.edit;
  }
  function modeFor(id: string): Mode {
    return ownMode(id) ? (S.modes?.[id] ?? "scroll") : (S.home ?? S.mode);
  }
  /** Puts on a way of reading as a book comes to hand or goes, before its words are laid (no place to carry) */
  function wearMode(m: Mode) {
    if (S.mode === m) return;
    held = null;
    finishFlip();
    clearTimeout(snapT);
    snapOn = true;
    scroller.style.scrollSnapType = "";
    S.mode = m;
    root.dataset.mode = m;
    modeHold = null;
  }
  function setMode(m: Mode) {
    if (S.mode === m) return;
    if (!shelf && book && ownMode(book.id)) S.modes = { ...S.modes, [book.id]: m };
    else S.home = m;
    if (shelf) {
      S.mode = m;
      S.picked = PICKED;
      root.dataset.mode = m;
      return save();
    }
    held = null;
    finishFlip();
    const h0 = modeHold;
    const still = !!h0 && !!unit && h0.pos.u === unit.id && Math.abs(scroller.scrollTop - h0.top) < 2 && (S.mode !== "pages" || pn === h0.pn);
    const a = still ? h0!.pos : capture();
    clearTimeout(snapT);
    snapOn = true;
    scroller.style.scrollSnapType = "";
    S.mode = m;
    S.picked = PICKED;
    root.dataset.mode = m;
    save();
    relayout(a);
    modeHold = a ? { pos: a, top: scroller.scrollTop, pn } : null;
    lastY = scroller.scrollTop;
    updateBar();
    syncRibbon(true);
  }

  // the turn. The page being left is painted once into a picture (snap.ts) and carried on a sheet of WebGL (curl.ts)
  // while the real text is already the page underneath. The sheet bends as paper does: everything past a fold line
  // is wrapped round a small cylinder, so the lines of text bend with it, go over the top and lie on the back. `u` is
  // how far the turn has gone: 0 the sheet lying flat, 1 the whole of it gone over the binding at the top.
  //
  // The pictures are made when a page comes to rest, not when a finger lands: this page (to turn on) and the one
  // before (to turn back to), so the first frame of a turn costs nothing.
  const EDGE_BACK = 28; // the strip at the left that belongs to the swipe back to the shelf, not to a page
  const curlR = () => clamp(scroller.clientHeight * 0.2, 110, 180); // a wide bend: the whole lifted page curves, not its tip
  let curl: PageCurl | null = null;
  let tilt = 0.14; // the fold's lean at the start, in radians: the foot's corner nearer the finger lifts first
  // `under` and `back` are a turn across two chapters (edgeFlip): the picture lying beneath the sheet, and where the
  // turn began, to go back to if it is let fall
  // `as`: how far aside the column stood in the sheet's picture (the gauge's box was open), to come back from if the
  // turn is let fall
  let flip: { dir: 1 | -1; from: number; to: number; key: string; commit?: boolean; under?: string; back?: { unit: Unit; pn: number }; as?: number } | null = null;
  let keepSnaps: string[] = []; // the pictures a turn in hand is made of: not to be dropped with the rest
  let paper: Paper | null = null;
  let snapGen = 0;
  let snapBg = "";
  let curlT = 0;
  const scratch = typeof document !== "undefined" ? document.createElement("canvas") : null;
  /** Is there a sheet to turn? Without WebGL, or for a reader who asked for less motion, a page changes with a slide. */
  function curlOn() {
    if (stillPlease()) return false;
    if (!curl) {
      curl = new PageCurl();
      curl.grain(grain);
      read.insertBefore(curl.canvas, card);
    }
    return curl.ok;
  }
  // The paper's grain (grain.ts): a light page has a little tooth, a dark one none. Its strength is the theme's
  // --grain; the tile is made once for it and handed to the page as its background, to the pictures of the pages and
  // to the back of the turning sheet, so it is one paper in all three.
  let grain: HTMLCanvasElement | null = null;
  let grainK = -1;
  let grainUrl = "";
  const grainDpr = () => Math.min(3, window.devicePixelRatio || 1);
  function paperGrain() {
    const k = parseFloat(getComputedStyle(root).getPropertyValue("--grain")) || 0;
    if (k === grainK) return;
    grainK = k;
    const put = (tile: HTMLCanvasElement | null, url: string) => {
      if (grainUrl) URL.revokeObjectURL(grainUrl);
      grainUrl = url;
      grain = tile;
      read.style.setProperty("--grain-img", url ? `url("${url}")` : "none");
      read.style.setProperty("--grain-size", `${GRAIN / grainDpr()}px`);
      curl?.grain(tile);
      staleSnaps();
    };
    if (!k) return put(null, "");
    const tile = grainTile(k);
    tile.toBlob((b) => {
      if (b && grainK === k) put(tile, URL.createObjectURL(b));
    });
  }
  /** The paper's colours for the sheet, from the theme's own tokens. */
  function paperOf(): Paper {
    const col = (v: string) => {
      probe.style.color = `var(${v})`;
      return rgb(getComputedStyle(probe).color);
    };
    const st = getComputedStyle(root);
    const num = (v: string, d: number) => {
      const n = parseFloat(st.getPropertyValue(v));
      return Number.isFinite(n) ? n : d;
    };
    return { paper: col("--bg"), back: col("--curl-back"), lit: col("--curl-lit"), dim: col("--curl-dim"), rim: col("--curl-rim"), cast: num("--curl-cast", 0.3), ghost: num("--curl-ghost", 0.1) };
  }
  /** Page n as a picture on the sheet: painted now unless it is already there. `as`: with the column standing that
   *  far aside, as the box has it (a picture for this one turn); otherwise where it rests, wherever it stands now. */
  function snapOf(n: number, as = 0): string | null {
    if (!curl?.ok || !unit || !pg[n] || !scratch) return null;
    const bg = getComputedStyle(read).backgroundColor;
    if (bg !== snapBg) {
      // the paper changed under the pictures (a theme on its way in)
      snapBg = bg;
      snapGen++;
      curl.drop(keepSnaps);
    }
    const key = `${unit.id}|${n}|${snapGen}${as ? `|${as}` : ""}`;
    if (curl.has(key)) return key;
    const sr = scroller.getBoundingClientRect();
    curl.size(scroller.clientWidth, scroller.clientHeight);
    paintPage(
      {
        page,
        w: scroller.clientWidth,
        h: scroller.clientHeight,
        dpr: curl.dpr,
        left: sr.left + asideX() - as,
        top: sr.top,
        colTop: pageTop(),
        // the browser keeps a scroll on whole device pixels: the page that is up says where it really is
        scroll: n === pn ? scroller.scrollTop : Math.round(Math.max(0, pg[n].S - PAD_T) * devicePixelRatio) / devicePixelRatio,
        from: pg[n].A,
        to: pg[n].B,
        bg,
        grain,
      },
      scratch,
    );
    return curl.load(key, scratch, 3) ? key : null;
  }
  /** The words or their look changed: the pictures are of what was. */
  function staleSnaps() {
    wordMap = null;
    snapGen++;
    curl?.drop(keepSnaps);
    queueSnap();
  }
  /** When the page has come to rest, paint it and the one before, each in an idle moment of its own. */
  function queueSnap() {
    clearTimeout(curlT);
    if (S.mode !== "pages" || !unit) return;
    curlT = window.setTimeout(() => {
      if (S.mode !== "pages" || !unit || going || flip || !book || readX.x > 0.5 || !curlOn()) return;
      if (!picturesReady(page)) return void preloadPictures(page).then(queueSnap);
      const idle: (f: () => void) => void = (window as unknown as { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback?.bind(window) ?? ((f) => setTimeout(f, 0));
      const calm = () => S.mode === "pages" && !!unit && !going && !flip;
      idle(() => {
        if (!calm()) return;
        snapOf(pn);
        if (pn > 0) idle(() => calm() && snapOf(pn - 1));
        // on a chapter's first page, the turn back goes into the chapter before: have its drawings in hand
        else warmUnit(book!.units[book!.units.indexOf(unit!) - 1]);
      });
    }, 160);
  }
  const flipS = new Spring(0, (u) => {
    const f = flip;
    if (!f || !curl || !paper) return;
    if (f.commit !== undefined) {
      // let go: the turn is over once the sheet is out of sight past the binding, or as good as flat; the spring's
      // long last breath is not worth waiting for
      const flat = f.dir > 0 ? !f.commit : f.commit;
      if (flat ? u < 0.004 : u > 0.98) return landFlip(f);
    }
    curl.draw(f.key, foldAt(u, tilt, scroller.clientWidth, scroller.clientHeight, curlR()), paper, f.under);
  });
  const warmUnit = (u?: Unit) => u && warmPictures(addrsIn(u));
  /** No sheet to turn (no WebGL, or less motion asked for): the page has simply changed, with a breath of a fade. */
  function plainChange(dir: number) {
    page.animate?.(
      stillPlease() ? [{ opacity: 0.4 }, { opacity: 1 }] : [{ opacity: 0, transform: `translate3d(0,${dir * 22}px,0)` }, { opacity: 1, transform: "translate3d(0,0,0)" }],
      { duration: 170, easing: "ease-out" },
    );
    turned(dir);
  }
  function clearSheet() {
    flip = null;
    curl?.canvas.classList.remove("on");
  }
  /** Forward: the sheet is this page, peeling off the next. Back: the sheet is the page before, coming over this one.
   *  "" when there is no such page; "slid" when there is no sheet to turn and the page simply changed. */
  function startFlip(to: number): "" | "flip" | "slid" {
    finishFlip();
    if (S.mode !== "pages" || to < 0 || to >= pg.length || to === pn) return "";
    const from = pn;
    const dir = to > pn ? 1 : -1;
    // forward, the sheet is this page as it stands, aside if the box has it so; back, the page before as it rests
    const as = dir > 0 ? Math.round(asideX()) : 0;
    const key = curlOn() ? snapOf(dir > 0 ? pn : to, as) : null;
    if (!key) {
      showGauge(false);
      setPage(to);
      plainChange(dir);
      return "slid";
    }
    paper = paperOf();
    flip = { dir, from, to, key, as };
    curl!.canvas.classList.add("on");
    // the sheet goes down and the page beneath it changes in the same frame
    flipS.jump(dir > 0 ? 0 : 1);
    if (dir > 0) {
      lieFlat();
      setPage(to);
    } else showGauge(false); // the page being covered goes back to its place as the box shuts
    return "flip";
  }
  /** The turn at a chapter's edge (Marcos, 3 Dec: "When page turn the chapters don't need the slide function"): the
   *  last page of a chapter turns onto the first of the next, and the first turns back onto the last of the one
   *  before, as any page does. The column holds one chapter, so it is changed for the other at once, under the sheet.
   *  Forward the sheet is the page being left, and that is all. Back, the sheet is the page coming over, so the page
   *  being left has to stay in sight beneath it: its picture lies flat under the sheet (`under`) until the turn lands. */
  function edgeFlip(dir: 1 | -1): "" | "flip" | "slid" {
    finishFlip();
    const here = unit;
    const n = book && here ? book.units[book.units.indexOf(here) + dir] : undefined;
    if (!n || !here || S.mode !== "pages") return "";
    const from = pn;
    hideSel();
    const as = Math.round(asideX());
    const left = curlOn() ? snapOf(pn, as) : null;
    keepSnaps = left ? [left] : [];
    lieFlat();
    showUnit(n, null, dir);
    let key = left;
    if (left && dir < 0) {
      key = picturesReady(page) ? snapOf(pn) : null;
      if (key) keepSnaps.push(key);
    }
    if (!key) {
      keepSnaps = [];
      plainChange(dir);
      return "slid";
    }
    paper = paperOf();
    flip = { dir, from, to: pn, key, under: dir < 0 ? left! : undefined, back: { unit: here, pn: from }, as };
    curl!.canvas.classList.add("on");
    flipS.jump(dir > 0 ? 0 : 1);
    return "flip";
  }
  const landFlip = (f: NonNullable<typeof flip>) => {
    if (f.back) {
      keepSnaps = [];
      // cut short before it was let go (the type changed, another chapter was asked for): it stays where it was going
      if (f.commit === false) {
        // let fall: the chapter it began in goes back under the sheet, and only then does the sheet go
        flip = null;
        showUnit(f.back.unit, null, f.dir > 0 ? -1 : 0);
        if (pn !== f.back.pn) setPage(f.back.pn);
        clearSheet();
        fromAside(f.as ?? 0);
        return;
      }
      clearSheet();
      return turned(f.dir);
    }
    if (f.dir > 0 && !f.commit) setPage(f.from);
    if (f.dir < 0 && f.commit) setPage(f.to);
    clearSheet();
    if (f.dir > 0 && !f.commit) fromAside(f.as ?? 0);
    if (f.commit) turned(f.dir);
    else queueSnap();
  };
  function endFlip(commit: boolean, velocity = 0) {
    const f = flip;
    if (!f) return;
    f.commit = commit;
    const flat = f.dir > 0 ? !commit : commit; // does the sheet end lying flat?
    flipS.to(flat ? 0 : 1, { ...SPRINGS.flip, velocity, rest: 0.002 }, () => flip === f && landFlip(f));
  }
  function finishFlip() {
    const f = flip;
    if (!f) return;
    flipS.stop();
    landFlip(f);
  }
  function turned(dir: number) {
    held = null;
    if (dir > 0 && !paneId) showDock(false);
    updateBar();
    syncRibbon();
    pace();
    clearTimeout(posT);
    posT = window.setTimeout(savePos, 300);
    queueSnap();
  }
  /** The fold's lean for a finger at `x` of the page's width (0 to 1): it peels from the corner on the finger's side. */
  const tiltAt = (x: number) => {
    const k = clamp(x * 2 - 1, -1, 1);
    return (k < 0 ? -1 : 1) * (0.02 + 0.09 * Math.abs(k)); // a slight lean: the whole foot lifts, not one corner
  };
  function turn(dir: 1 | -1, x = 0.78) {
    if (going || !book || !unit || S.mode !== "pages") return;
    finishFlip();
    tilt = tiltAt(x);
    // past the last page is the next chapter; before the first, the end of the one before
    const how = startFlip(pn + dir) || edgeFlip(dir);
    if (!how) return;
    haptic.select();
    if (how === "flip") endFlip(true);
  }
  function flipTo(n: number) {
    tilt = tiltAt(0.78);
    if (startFlip(n) === "flip") endFlip(true);
  }

  // ---------- going between units ----------
  const pageY = new Spring(0, (y) => (page.style.transform = y ? `translate3d(0,${y}px,0)` : ""));
  const pageO = new Spring(1, (o) => (page.style.opacity = `${o}`));
  let going = false;
  function showUnit(u: Unit, at: { i: number; f: number } | null, dir: number, from?: HTMLElement) {
    finishFlip();
    unit = u;
    if (book && rereading === book.id && u.id !== FRONT) {
      rereading = "";
      delete store.done?.[book.id];
      save();
    }
    mark = null;
    // a unit whose words are still on their way: where to be in it once they are in (`wordsIn`)
    lateAt = u.late ? at : null;
    lateDir = u.late ? dir : 0;
    sizeLeaves();
    renderUnit(u, from);
    page.style.clipPath = "";
    scroller.scrollTop = 0;
    if (S.mode === "pages") paginate();
    layoutSnap();
    if (at) restore({ u: u.id, ...at });
    else if (S.mode === "pages") setPage(dir < 0 ? lastWords() : 0);
    else if (dir < 0) scroller.scrollTop = scroller.scrollHeight;
    updateBar();
    syncRibbon(true);
    void preloadPictures(page);
    if (book) warmBook(book, u);
    staleSnaps();
  }
  function go(u: Unit, dir: number, from = 0, at: { i: number; f: number } | null = null, atEnd = false) {
    if (going) return;
    going = true;
    hideSel();
    haptic.select();
    const out = dir > 0 ? -60 : 60;
    // after a pull the page is still where the finger left it: the slide out starts there, not back at rest
    if (from) pageY.jump(from);
    pageY.to(from + out, SPRINGS.snappy);
    pageO.to(0, { stiffness: 500, damping: 40 }, () => {
      showUnit(u, at, atEnd ? -1 : 0);
      pageY.jump(-out * 0.8);
      pageY.to(0, SPRINGS.soft);
      pageO.to(1, SPRINGS.soft, () => (going = false));
      savePos();
    });
  }
  /** Where to land for a paragraph gone to by name (a bookmark, a highlight): in pages, the page it begins on (a
   *  place just inside it; one above it can be the page before); in a scroll, with some air over it. */
  const landAt = (i: number) => ({ i, f: S.mode === "pages" ? 0.02 : -0.6 });
  function jumpTo(u: Unit, i: number | null) {
    closePane();
    if (unit && u.id === unit.id && i !== null) {
      const el = blockEls.find((e) => +e.dataset.i! === i);
      if (el) {
        const y = topOf(el);
        if (S.mode === "pages") flipTo(pageAt(y + 2));
        else scroller.scrollTo({ top: S.mode === "snap" ? snapAt(y) : y - frame.clientHeight * 0.22, behavior: "smooth" });
        flash(el);
      }
      return;
    }
    const n = book!.units.indexOf(u) - (unit ? book!.units.indexOf(unit) : 0);
    go(u, n >= 0 ? 1 : -1, 0, i !== null ? landAt(i) : null);
    if (i !== null) flashSoon(u.id, i, 420);
  }
  const flash = (el?: HTMLElement) => {
    if (!el) return;
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
  };

  // ---------- the bar ----------
  function progress() {
    if (S.mode === "pages") return pg.length > 1 ? pn / (pg.length - 1) : 1;
    const max = scroller.scrollHeight - scroller.clientHeight;
    return max > 0 ? clamp(scroller.scrollTop / max, 0, 1) : 1;
  }
  let lastBar = "";
  function updateBar() {
    if (shelf) {
      // on the shelf the bar says where you are, as it does in a book
      if (!paneId) {
        fBarT.set(t().library);
        fBarS.set(shelfSub());
      }
      return;
    }
    if (!unit || !book) return;
    const p = progress();
    // at the end of its last chapter a book is read
    if (p > 0.985 && unit === book.units[book.units.length - 1] && unit.id !== FRONT && !store.done?.[book.id]) {
      (store.done ??= {})[book.id] = true;
      rereading = "";
      save();
    }
    ggFill.style.height = `${(unit.id === FRONT ? 0 : p) * 100}%`;
    const left = minsLeft(p);
    const s = `${unit.kicker || book.title}|${unit.title}|${left}|${printedOf(unit, p)}`;
    if (s === lastBar) return;
    lastBar = s;
    fillGauge();
    if (paneId) return;
    fBarT.set(unit.title);
    const mins = unit.id === FRONT ? tb().front : p > 0.985 ? t().end2 : `${left} ${t().left}`;
    fBarS.set(unit.kicker ? `${unit.kicker} · ${mins}` : mins);
  }

  // ---------- the printed page, the reading speed, the time left ----------
  // The printed page is where this place would fall in a printed copy set as the 1926 Winnie-the-Pooh was: its
  // 158 pages hold about 148 words each, drawings and all, so the number does not move with the type's size. The
  // front pages are numbered in roman, as a book's are.
  const DEF_WPM = 230; // until this reader's own speed is known
  const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
  function printedOf(u: Unit, p: number): string {
    if (u.id === FRONT) {
      const n = S.mode === "pages" && unit === u ? pn : Math.round(p * 4);
      return ROMAN[clamp(n, 0, ROMAN.length - 1)];
    }
    let before = 0;
    for (const x of book!.units) {
      if (x === u) break;
      before += x.words;
    }
    return `${1 + Math.floor((before + u.words * clamp(p, 0, 1)) / WPP)}`;
  }
  /** Words a minute, in the language being read: this reader's own once a minute of reading has been timed. */
  const wpm = () => {
    const sp = store.speed?.[book?.lang ?? UI];
    return sp && sp.ms >= 60000 ? clamp((sp.w / sp.ms) * 60000, 80, 600) : DEF_WPM;
  };
  const minsLeft = (p: number) => Math.max(1, Math.round((unit!.words * (1 - p)) / wpm()));
  // How many of the unit's words lie above a height of the column: each block's words, spread down its own height.
  let wordMap: { top: number; h: number; w0: number; w: number }[] | null = null;
  function wordsAbove(y: number) {
    if (!wordMap) {
      let acc = 0;
      wordMap = blockEls.map((el) => {
        const w = (el.textContent || "").split(/\s+/).filter(Boolean).length;
        const r = { top: topOf(el), h: el.offsetHeight || 1, w0: acc, w };
        acc += w;
        return r;
      });
    }
    let n = 0;
    for (const b of wordMap) {
      if (b.top >= y) break;
      n = b.w0 + b.w * clamp((y - b.top) / b.h, 0, 1);
    }
    return n;
  }
  // The speed is timed over stretches of forward reading: from a mark, at least 20 seconds and 40 words on, the
  // words passed over the time they took. A stretch is thrown away, and a new mark set, when the reader goes back,
  // changes chapter, leaves the page or is away for two and a half minutes, or when it comes out slower than 60 words a
  // minute or faster than 650 (that is leafing, not reading). What is kept adds to the reader's own speed here, and is
  // queued for pace/route.ts, where the speeds of all readers are gathered (Marcos, 3 Dec: "we need it to train data
  // on reading speed").
  type PaceRec = { b: string; l: string; u: string; w: number; ms: number; m: string; s: number; f: string; ld: number; cw: number; at: number };
  let mark: { u: string; t: number; w: number; last: number } | null = null;
  const paceQ: PaceRec[] = [];
  function pace() {
    if (!unit || !book || unit.id === FRONT || document.hidden || readX.x > 0.5) return void (mark = null);
    const now = Date.now();
    const w = wordsAbove(S.mode === "pages" ? (pg[pn]?.S ?? 0) : scroller.scrollTop);
    if (!mark || mark.u !== unit.id || w < mark.w - 2 || now - mark.last > 150000) return void (mark = { u: unit.id, t: now, w, last: now });
    mark.last = now;
    const dt = now - mark.t;
    const dw = w - mark.w;
    if (dt < 20000 || dw < 40) return;
    const v = (dw / dt) * 60000;
    mark = { u: unit.id, t: now, w, last: now };
    if (v < 60 || v > 650) return;
    const sp = ((store.speed ??= {})[book.lang] ??= { w: 0, ms: 0 });
    sp.w += dw;
    sp.ms += dt;
    // the last forty minutes or so count: an older speed fades as new reading comes in
    if (sp.ms > 2.4e6) {
      sp.w /= 2;
      sp.ms /= 2;
    }
    save();
    paceQ.push({ b: book.id, l: book.lang, u: unit.id, w: Math.round(dw), ms: dt, m: S.mode, s: S.size, f: S.face, ld: S.lead, cw: Math.round(page.clientWidth), at: now });
    if (paceQ.length >= 12) sendPace();
    lastBar = "";
    updateBar();
  }
  function sendPace() {
    if (!data.paceUrl || !paceQ.length) return;
    const body = JSON.stringify({ id: (store.id ??= uid() + uid()), v: data.version || "", w: frame.clientWidth, h: frame.clientHeight, r: paceQ.splice(0) });
    save();
    try {
      if (!navigator.sendBeacon?.(data.paceUrl, body)) void fetch(data.paceUrl, { method: "POST", body, keepalive: true }).catch(() => undefined);
    } catch {}
  }
  const onVis = () => {
    mark = null;
    if (document.hidden) sendPace();
  };
  document.addEventListener("visibilitychange", onVis);
  cleanups.push(() => document.removeEventListener("visibilitychange", onVis));

  // ---------- the gauge opens into where you are ----------
  // Tapped, or when a finger slides a page sideways (below), the line opens leftward into a box, on a spring with
  // some life in it: the printed page and, greyed under it, the time left in the chapter, come up on flaps as the
  // box's edge passes each letter's place. The box and the words are neighbours (Marcos, 3 Dec: "mind the status bar
  // and the text"): it never lies over them. What it needs of the column's room it pushes aside, and it gives it
  // back as it shuts.
  const GG_GAP = 10; // between the box and the words
  let gaugeOpen = false;
  let gaugeHeld = false; // a finger is opening it: its width is the finger's, not a spring's
  let gaugeT = 0;
  let ggOut = 0; // the box's edge following the words out
  let ggTipOn = false;
  let ggFull = 0; // the box's words at their full width
  let ggPush = 0; // how far the box, fully open, reaches into the column
  let flat = false; // a sheet has gone down over the column: the box no longer holds it aside
  let fx: number | null = null; // a finger's own push on the column, while it is down
  const fPage = new Flap(ggPage, stillPlease);
  const fLeft = new Flap(ggLeft, stillPlease);
  const fTip = new Flap(ggTip, stillPlease);
  // the words stand still and the box's left edge draws back off them: a letter's place is in sight once it has
  const uncovered = (c: HTMLElement) => c.offsetLeft >= -1;
  function measureGauge() {
    ggFull = ggIn.offsetWidth;
    const chrome = gauge.offsetWidth - ggText.offsetWidth;
    const right = read.clientWidth - gauge.offsetLeft - gauge.offsetWidth;
    const edge = (scroller.clientWidth - page.offsetWidth) / 2 + (parseFloat(getComputedStyle(page).paddingRight) || 0);
    ggPush = Math.max(0, ggFull + chrome + right + GG_GAP - edge);
  }
  /** Where the column stands, to the side of where it rests. */
  const asideX = () => parseFloat(page.style.translate) || 0;
  const boxPush = () => (flat || !ggFull ? 0 : (Math.max(0, gw.x) / ggFull) * ggPush);
  // The column's place across the page is its own property (`translate`), so it never meets the transforms the
  // turns and the chapter card write. A finger pushing left goes as far as it pushes or as the box needs, whichever
  // is more; pushing right, it moves the column from where the box has it.
  function paintAside() {
    const b = boxPush();
    const x = fx === null ? push.x - b : fx < 0 ? Math.min(fx, -b) : fx - b;
    page.style.translate = Math.abs(x) > 0.05 ? `${x.toFixed(1)}px 0` : "";
  }
  const push = new Spring(0, paintAside); // what is left of a finger's push once it has let go
  const gw = new Spring(0, (w) => {
    ggText.style.width = `${Math.max(0, w).toFixed(1)}px`;
    gauge.style.setProperty("--gk", clamp(ggFull ? w / ggFull : 0, 0, 1).toFixed(3));
    paintAside();
  });
  /** The box's words as they stand now; its width follows them. */
  function fillGauge(opening = false) {
    if (!unit || !book || !gaugeOpen) return;
    const p = progress();
    fPage.set(`${t().page} ${printedOf(unit, p)}`, uncovered);
    fLeft.set(unit.id === FRONT ? "" : p > 0.985 ? t().doneCh : t().leftCh(minsLeft(p)), uncovered);
    fTip.set(ggTipOn ? t().turnHint : "", uncovered);
    measureGauge();
    if (!gaugeHeld) gw.to(ggFull, opening ? SPRINGS.box : SPRINGS.lively);
  }
  /** Open or shut the box. `tip`: with the line that says which way a page turns. `held`: for a finger, which opens
   *  it as far as it slides and shuts it by letting go; otherwise it springs open and shuts itself after five
   *  seconds. */
  function showGauge(on: boolean, o: { tip?: boolean; held?: boolean } = {}) {
    clearTimeout(gaugeT);
    gaugeHeld = on && !!o.held;
    if (on && !gaugeHeld) gaugeT = window.setTimeout(() => showGauge(false), 5000);
    if (on === gaugeOpen && (!on || !!o.tip === ggTipOn)) return;
    const was = gaugeOpen;
    gaugeOpen = on;
    ggTipOn = on && !!o.tip;
    gauge.setAttribute("aria-expanded", `${on}`);
    if (on) {
      flat = false;
      return fillGauge(!was);
    }
    // The words flap out as they came in, played backwards: a sweep from the left, each letter turning through one
    // or two on its way to blank, and the box's edge follows the last letter still showing back to the right.
    const boards = [fPage, fLeft, fTip];
    let x0 = Infinity; // the words' left edge, across the three lines
    const range = document.createRange();
    for (const el of [ggPage, ggLeft, ggTip]) {
      if (!el.textContent) continue;
      range.selectNodeContents(el);
      x0 = Math.min(x0, range.getBoundingClientRect().left);
    }
    for (const f of boards) f.clear((c) => (Number.isFinite(x0) ? (c.getBoundingClientRect().left - x0) * 1.7 : 0));
    const shut = () =>
      gw.to(0, SPRINGS.snappy, () => {
        for (const f of boards) f.wipe();
        flat = false;
        paintAside();
      });
    cancelAnimationFrame(ggOut);
    const follow = () => {
      ggOut = 0;
      if (gaugeOpen) return;
      const x = Math.min(...boards.map((f) => f.leftmost()));
      if (!Number.isFinite(x)) return shut();
      gw.to(Math.max(0, ggIn.offsetLeft + ggIn.offsetWidth - x + 2), SPRINGS.lively);
      ggOut = requestAnimationFrame(follow);
    };
    follow();
  }
  /** A sheet is about to cover the column: it goes to where it rests at once, under the sheet, and the box shuts. */
  function lieFlat() {
    fx = null;
    push.jump(0);
    if (gaugeOpen || gw.x > 0) {
      flat = true;
      showGauge(false);
    }
    paintAside();
  }
  /** A sheet that showed the column standing aside has gone and left it where it rests: it comes back from there. */
  function fromAside(x: number) {
    if (!x) return;
    flat = false;
    push.jump(x + boxPush());
    push.to(0, SPRINGS.snappy);
  }
  gauge.setAttribute("aria-label", t().where);
  gauge.onclick = () => {
    haptic.select();
    showGauge(!gaugeOpen);
  };

  function savePos() {
    if (!book) return;
    // a chapter still waiting for its words has no line to hold a place by: the place is the one being gone to in
    // it, or its top
    const p = capture() ?? (unit?.late ? { u: unit.id, i: lateAt?.i ?? 0, f: lateAt?.f ?? -2 } : null);
    if (p) store.pos[book.id] = { u: p.u, i: p.i, f: p.f }; // the letter is this edition's: the place is the book's
    save();
  }

  // ---------- scrolling: progress, the dock tucks away going down and comes back going up ----------
  const dockY = new Spring(0, (y) => (dock.style.transform = `translate3d(${dockX.x}px,${y}px,0)`));
  const dockX = new Spring(0, (x) => (dock.style.transform = `translate3d(${x}px,${dockY.x}px,0)`));
  let lastY = 0;
  let dockHidden = false;
  const showDock = (show: boolean) => {
    if (show === !dockHidden) return;
    dockHidden = !show;
    dockY.to(show ? 0 : dock.offsetHeight + 20, show ? SPRINGS.lively : SPRINGS.snappy);
  };
  // One dock, two screens. On the shelf it wears the shelf's colours and its keys open the shelf's things; in a book,
  // the page's colours and the book's things. Going from one to the other it is the same element changing: its
  // colours cross over and its two lines flap to the new words (flap.ts).
  let shiftT = 0;
  function atShelf(on: boolean) {
    const first = !dock.dataset.at;
    if (shelf === on && !first) return;
    shelf = on;
    if (!first && !stillPlease()) {
      dock.classList.add("shift");
      clearTimeout(shiftT);
      shiftT = window.setTimeout(() => dock.classList.remove("shift"), 700);
    }
    dock.dataset.at = on ? "lib" : "read";
    // no burger on the shelf (Marcos, 4 Dec: "Can we remove the burger menu on main"): the shelf is the list of the
    // books, and the ribbon key opens what is kept in them. It folds away and Aa and the ribbon key close up on the
    // right; in a book it opens back out (hunny.css, .key.burger)
    kToc.setAttribute("aria-label", t().contents);
    kToc.toggleAttribute("aria-hidden", on);
    kToc.tabIndex = on ? -1 : 0;
    kAa.setAttribute("aria-label", t().settings);
    kMark.setAttribute("aria-label", on ? t().marks : t().markKey);
    lastBar = "";
    if (!on) return;
    kMark.classList.remove("marked");
    showDock(true);
    updateBar();
  }
  cleanups.push(() => clearTimeout(shiftT));
  let rafScroll = 0;
  scroller.addEventListener(
    "scroll",
    () => {
      if (rafScroll) return;
      rafScroll = requestAnimationFrame(() => {
        rafScroll = 0;
        // a page is held where it was put: a selection dragged to an edge must not creep the column under its cut
        if (S.mode === "pages" && unit && pg[pn] && !going) {
          const want = Math.max(0, pg[pn].S - PAD_T);
          if (Math.abs(scroller.scrollTop - want) > 1) scroller.scrollTop = want;
        }
        const y = scroller.scrollTop;
        if (!paneId && !pulling && S.mode !== "pages") {
          if (y > lastY + 6 && y > 80) showDock(false);
          else if (y < lastY - 10 || y < 40) showDock(true);
          if (scroller.scrollHeight - y - scroller.clientHeight < 40) showDock(true);
        }
        lastY = y;
        updateBar();
        syncRibbon();
        if (S.mode !== "pages") pace();
        if (selOn) placeSel();
        clearTimeout(posT);
        posT = window.setTimeout(savePos, 300);
      });
    },
    { passive: true },
  );
  let posT = 0;

  // a tap on the page brings the dock back or puts it away, anywhere on it and in every way of reading: a tap never
  // turns a page (Marcos, 4 Dec: "Tapping the page should bring the footer not pass the page"). Never when it ends a
  // fling, a selection or a link.
  let downAt = 0;
  let downScroll = 0;
  scroller.addEventListener("pointerdown", () => {
    downAt = performance.now();
    downScroll = scroller.scrollTop;
  });
  scroller.addEventListener("click", (e) => {
    const tgt = e.target as HTMLElement;
    if (performance.now() - downAt > 400 || Math.abs(scroller.scrollTop - downScroll) > 2) return;
    const fig = tgt.closest(".ill") as HTMLElement | null;
    if (fig) return openPicture(fig);
    const mk = tgt.closest("mark") as HTMLElement | null;
    if (mk) return showHighMenu(mk);
    if (tgt.closest(".pg-end")) return;
    const s = window.getSelection();
    if (s && !s.isCollapsed) return;
    // a popular quote's wiggly line, where it is drawn: its card (tapped again, it goes)
    const pp = S.pop && !paneId && !(S.mode === "pages" && turnMoved) ? (tgt.closest("u.pop") as HTMLElement | null) : null;
    if (pp) return selOn && selMark === pp ? hideSel() : showPopMenu(pp);
    if (selOn) return hideSel();
    if (paneId) return closePane();
    if (S.mode === "pages" && turnMoved) return;
    showDock(dockHidden);
  });

  // ---------- pages: the finger turns the page ----------
  // As a writing pad's (Marcos, 3 Dec: "Page turn gotta be vertical"): drawn upward, this page peels from its foot
  // and the paper's edge stays under the finger; drawn downward, the one before comes over from the top, its roll
  // under the finger. Let go past a fifth of the way, or with a flick, and it goes; otherwise it falls back.
  //
  // A page does not turn sideways. A finger that slides it left or right (Marcos, 3 Dec: "the user gets the text
  // with resistance pushed to the side") moves the words that way against friction. Sliding left, the gauge's box
  // grows as far as the finger has slid (Marcos, 3 Dec: "there should be feel a gradual grow based on user slide"),
  // pushing the words ahead of it, with the page and the time left in the chapter coming up letter by letter as its
  // edge passes them; on a book's first page it also says which way a page turns. Once the box is open, a finger
  // that keeps pushing draws the ribbon over the top edge at the right (Marcos, 3 Dec: "if the user keeps pushing
  // the book mark starts to appear from the top right"), or lifts it off a page that has one; let go with it all the
  // way and it is dropped, and the page marked, or taken back, and the page unmarked. Whenever the finger lets go,
  // the box shuts and the words go back (Marcos, 3 Dec: "The hint should go back as the user release"). Sliding
  // right there is no room for the box, so there is only the friction. The strip at the left edge is the swipe back
  // to the shelf.
  let turnMoved = false;
  {
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let lock: "" | "y" | "side" | "plain" | "no" = "";
    let t0 = 0; // when the finger landed
    let hadSel = false; // words were selected already when it did
    let dir: 1 | -1 = 1;
    let col = 0; // the finger's place across the sheet
    const tr = new Tracker();
    const SIDE_MAX = 150; // the most a finger can push the words aside by itself
    const RIB_GAP = 12; // past the box's last of the way, before the ribbon starts to move
    const RIB_RUN = 84; // and how much further for all of it
    let sideLeft = false; // the slide is to the left: the box is open for it
    let driven = false; // the box's width is this finger's (not when it was already open, from a tap)
    let boxRun = 96; // how far a finger slides to open the box all the way
    let boxFull = false;
    let ribCan = false; // this page has a place to mark, or a mark
    let ribArmed = false;
    const firstPage = () => !!book && unit === book.units[0] && pn === 0;
    /** How far the turn is for a finger `dy` from where it landed: forward, the paper's edge follows the finger;
     *  back, the roll does. */
    const uFor = (dy: number) => {
      const w = scroller.clientWidth;
      const hh = scroller.clientHeight;
      const r = curlR();
      if (dir > 0) {
        const want = Math.max(0, -dy);
        return solveU((u) => {
          const f = foldAt(u, tilt, w, hh, r);
          return pulled(col * f.nx + hh * f.ny - f.m, f.r) * f.ny >= want;
        });
      }
      const want = Math.max(0, dy) * 1.15;
      return solveU((u) => {
        const f = foldAt(u, tilt, w, hh, r);
        return foldY(f, col) + 1.3 * f.r <= want;
      });
    };
    const selected = () => {
      const sl = window.getSelection();
      return !!sl && !sl.isCollapsed;
    };
    let ribBlock: HTMLElement | null = null; // read as a scroll: the paragraph the finger slid at
    scroller.addEventListener("pointerdown", (e) => {
      turnMoved = false;
      // (read as a scroll, the slide to the side is the only gesture here: up and down is the phone's own scroll.
      // Marcos, 18 Dec: "the app is not letting me slide left to see where I am or to put a bookmark")
      if (e.pointerType === "mouse") return;
      if (id !== -1) {
        // Marcos, 4 Dec: "There's a bug that doesn't let the user flip the pages". A finger still on the books
        // whose end never came: a phone that takes a long press for its own selection need not say the touch is
        // over, and with it still held here no later touch could turn a page, until the app was opened again. A
        // second finger is not the first one of a touch; a first one is, so the old touch is over.
        if (!e.isPrimary) return;
        up({ pointerId: id, clientX: x0, clientY: y0 } as PointerEvent, true);
      }
      if (going || flying) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      t0 = performance.now();
      hadSel = selected();
      lock = "";
      tr.reset();
    });
    scroller.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        const sr = scroller.getBoundingClientRect();
        const across = Math.abs(dx) > Math.abs(dy);
        // words being selected by this very finger (a hold, then a drag) are not a turn. Words selected before it
        // landed do not stop one: a swipe lets them go and turns the page, where it used to do nothing at all
        // for as long as the selection stood.
        const selecting = selected() && (!hadSel || performance.now() - t0 > 350);
        if (selecting || going || (across && dx > 0 && x0 - sr.left < EDGE_BACK) || (S.mode !== "pages" && Math.abs(dx) < Math.abs(dy) * 1.2)) {
          lock = "no";
          return;
        }
        if (hadSel) window.getSelection()?.removeAllRanges();
        turnMoved = true;
        hideSel();
        if (across) {
          lock = "side";
          finishFlip();
          push.jump(0); // the finger has the column now, from where the box has it
          sideLeft = false;
          ribArmed = false;
          ribBlock = S.mode === "pages" ? null : blockAtY(y0);
          ribCan = S.mode === "pages" ? !!visibleMark() || !!capture() : !!ribBlock;
        } else {
          dir = dy < 0 ? 1 : -1;
          col = x0 - sr.left;
          tilt = tiltAt(col / sr.width);
          // a turn back still on its way has not set its page yet (it does as it lands): land it first, so the page
          // this one starts from is the one on screen. Read before it, a quick second swipe back asked for the page
          // already there, found nothing to turn and went into the chapter before (Marcos, 14 Dec: "the index makes
          // the page turning to skip pages, and it appears before time")
          finishFlip();
          if (!curlOn()) lock = "plain";
          else lock = (startFlip(pn + dir) || edgeFlip(dir)) === "flip" ? "y" : "no";
        }
        try {
          scroller.setPointerCapture(id);
        } catch {}
      }
      if (lock === "side") {
        const d = e.clientX - x0;
        const far = Math.abs(d);
        // the box is for a slide to the left; a finger that comes back across to the right shuts it
        if (d < 0 !== sideLeft) {
          sideLeft = d < 0;
          driven = sideLeft && !gaugeOpen;
          showGauge(sideLeft, { tip: firstPage(), held: true });
          // a wider box takes a longer slide, so the words never run ahead of the finger
          boxRun = clamp(ggPush / 0.85, 96, 150);
          boxFull = false;
        }
        if (sideLeft && driven) {
          // the box opens with the slide and pushes the words; past its last of the way they give a little more
          const k = clamp(far / boxRun, 0, 1);
          fx = -Math.max(rubber(far, SIDE_MAX), k * ggPush + rubber(Math.max(0, far - boxRun), 70));
          gw.jump(k * ggFull);
          if (k >= 1 !== boxFull) {
            boxFull = k >= 1;
            if (boxFull) haptic.select();
          }
        } else {
          fx = Math.sign(d) * rubber(far, SIDE_MAX);
          paintAside();
        }
        tr.add(fx, 0);
        if (ribCan) {
          const r = sideLeft ? clamp((far - boxRun - RIB_GAP) / RIB_RUN, 0, 1) : 0;
          if (r >= 1 !== ribArmed) {
            ribArmed = r >= 1;
            if (ribArmed) haptic.select();
          }
          if (ribBlock) {
            if (r > 0 || mribPull) pullMrib(ribBlock, r, ribArmed);
          } else pullRibbon(r);
        }
        return;
      }
      if (lock !== "y") return;
      const u = uFor(dy);
      // the turn's own speed for the spring, the finger's for telling a flick
      tr.add(u * 1000, dy);
      flipS.jump(u);
    });
    const up = (e: PointerEvent, cancel = false) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (lock === "side") {
        // let go: the box shuts and the words go back, and the ribbon stays if it was drawn all the way
        const x = asideX();
        fx = null;
        push.jump(x + boxPush());
        push.to(0, { ...SPRINGS.lively, velocity: tr.velocity().x * 1000 });
        showGauge(false);
        if (ribCan) {
          if (ribBlock) dropMrib(ribArmed && !cancel);
          else dropRibbon(ribArmed && !cancel);
        }
        ribArmed = false;
        ribBlock = null;
        return;
      }
      if (lock === "plain" && !cancel && Math.abs(e.clientY - y0) > 36) turn(dir);
      if (lock !== "y") return;
      const tv = tr.velocity();
      const v = tv.x; // of u, per second
      // a flick the turn's way finishes it and one against it takes it back; a slow release goes by how far the
      // finger has carried the paper
      const pull = -(e.clientY - y0) * dir;
      const speed = -tv.y * dir; // px per ms
      const commit = !cancel && (speed > 0.3 || (speed > -0.3 && pull > 84));
      if (commit) haptic.select();
      endFlip(commit, v);
    };
    scroller.addEventListener("pointerup", (e) => up(e));
    scroller.addEventListener("pointercancel", (e) => up(e, true));
    let wheelT = 0;
    scroller.addEventListener(
      "wheel",
      (e) => {
        if (S.mode !== "pages") return;
        e.preventDefault();
        const now = performance.now();
        if (paneId || Math.abs(e.deltaY) < 12 || now - wheelT < 480) return;
        wheelT = now;
        turn(e.deltaY > 0 ? 1 : -1);
      },
      { passive: false },
    );
  }

  // ---------- past either end: the chapter next door comes over as a card ----------
  // Marcos, 3 Dec: "for the slide can we slide in the next chapter like if it was a card we are pulling over?" In
  // Scroll and Snap, a finger that goes on past a chapter's end draws the next one up over it from the foot of the
  // screen, and one that goes on past its top draws the one before down from the head, at its last lines. The card is
  // under the finger, one for one. Let go past the mark, or with a flick, and it comes the rest of the way and is the
  // page; short of it, it goes back. It is the chapter itself, not a picture of it: the very words and drawings on
  // the card are handed to the reader's column when it lands (showUnit's `from`), so nothing is drawn twice.
  let pulling = false;
  {
    let y0 = 0;
    let x0 = 0;
    let mode: 0 | 1 | -1 = 0; // 1: past the end (next), -1: past the top (previous)
    let side: 1 | -1 = 1; // the edge the card is on, kept while it springs
    let armed = false;
    let lift = 0; // how much of the card is in
    let fresh = false;
    let dockWas = false;
    const tr = new Tracker();
    const H = () => read.clientHeight;
    const mark = () => Math.min(140, H() * 0.2);
    const neighbour = (m: number) => (book && unit ? book.units[book.units.indexOf(unit) + m] : undefined);
    const paint = () => {
      const hh = H();
      const k = clamp(lift / hh, 0, 1);
      card.style.transform = `translate3d(0,${(side * (hh - Math.min(lift, hh))).toFixed(1)}px,0)`;
      // the chapter being left gives way a little the card's way, and dims as it is covered: more once the card
      // has caught (the one sign of the mark, with the tick)
      page.style.transform = lift ? `translate3d(0,${(-side * lift * 0.16).toFixed(1)}px,0)` : "";
      page.style.opacity = lift ? (1 - 0.45 * k - 0.25 * caught.x * (1 - k)).toFixed(3) : "";
    };
    const caught = new Spring(0, () => paint());
    const ls = new Spring(0, (v) => {
      lift = v;
      paint();
    });
    const open = (n: Unit, m: 1 | -1) => {
      side = m;
      buildUnit(n, cardPage);
      card.className = `hb-card ${m > 0 ? "up" : "down"}`;
      card.style.visibility = "visible";
      cardScroll.scrollTop = m < 0 ? cardScroll.scrollHeight : 0;
      caught.jump(0);
      armed = false;
    };
    const shut = () => {
      card.style.visibility = "hidden";
      cardPage.innerHTML = "";
      caught.jump(0);
      ls.jump(0);
    };
    /** The card comes the rest of the way and becomes the page. */
    const land = (n: Unit, m: 1 | -1, velocity = 0) => {
      going = true;
      hideSel();
      const done = () => {
        showUnit(n, null, m < 0 ? -1 : 0, cardPage);
        shut();
        going = false;
        lastY = scroller.scrollTop;
        showDock(true);
        savePos();
      };
      if (stillPlease()) {
        done();
        return void page.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 170, easing: "ease-out" });
      }
      caught.to(1, SPRINGS.soft);
      ls.to(H(), { ...SPRINGS.soft, velocity, rest: 0.5 }, done);
    };
    const back = (quick = false) => {
      caught.to(0, SPRINGS.snappy);
      if (dockWas) showDock(true);
      ls.to(0, quick ? SPRINGS.snappy : SPRINGS.lively, shut);
    };
    scroller.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length > 1 || going || paneId || S.mode === "pages") return (fresh = false);
        const max = scroller.scrollHeight - scroller.clientHeight;
        const y = scroller.scrollTop;
        fresh = y >= max - 2 || y <= 0;
        y0 = e.touches[0].clientY;
        x0 = e.touches[0].clientX;
        mode = 0;
        tr.reset();
      },
      { passive: true },
    );
    scroller.addEventListener(
      "touchmove",
      (e) => {
        if (!fresh || e.touches.length > 1) return;
        const dy = e.touches[0].clientY - y0;
        const dx = e.touches[0].clientX - x0;
        if (!mode) {
          if (Math.abs(dy) < 6 || Math.abs(dx) > Math.abs(dy)) return;
          const max = scroller.scrollHeight - scroller.clientHeight;
          let m: 1 | -1;
          if (dy < 0 && scroller.scrollTop >= max - 2) m = 1;
          else if (dy > 0 && scroller.scrollTop <= 0) m = -1;
          else return (fresh = false);
          const n = neighbour(m);
          if (!n || !e.cancelable) return (fresh = false);
          mode = m;
          pulling = true;
          ls.stop();
          hideSel();
          open(n, m);
          // the bar stands where the card comes up: it steps down out of its way
          dockWas = m > 0 && !dockHidden;
          if (dockWas) showDock(false);
        }
        e.preventDefault();
        tr.add(0, dy);
        ls.jump(Math.max(0, -mode * dy));
        const past = lift >= mark();
        if (past !== armed) {
          armed = past;
          caught.to(past ? 1 : 0, SPRINGS.lively);
          if (past) haptic.select();
        }
      },
      { passive: false },
    );
    const end = (cancel = false) => {
      if (!mode) return;
      const m = mode;
      const n = neighbour(m);
      mode = 0;
      pulling = false;
      const v = -m * tr.velocity().y; // the card's way, px per ms
      // a flick the card's way brings it in and one against it sends it back; a slow release goes by the mark
      if (n && !cancel && (v > 0.4 || (v > -0.3 && armed))) {
        if (!armed) haptic.select();
        land(n, m, v * 1000);
      } else back(cancel);
      armed = false;
    };
    scroller.addEventListener("touchend", () => end());
    scroller.addEventListener("touchcancel", () => end(true));
  }

  // ---------- back swipe: the reader slides off to the right, back to the library ----------
  {
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let lock: "" | "x" | "y" = "";
    const tr = new Tracker();
    read.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || id !== -1 || flying || opening) return;
      if ((e.target as HTMLElement).closest(".hb-dock,.hb-sel,.hb-rib,.hb-gauge")) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      lock = "";
      tr.reset();
    });
    read.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        const s = window.getSelection();
        // in Pages a slide to the right pushes the words aside; the way back to the shelf is the strip at the left edge
        const page0 = S.mode !== "pages" || x0 - read.getBoundingClientRect().left < EDGE_BACK;
        if (dx > 0 && page0 && Math.abs(dx) > Math.abs(dy) * 1.2 && !(s && !s.isCollapsed) && !pulling) {
          lock = "x";
          readX.stop();
          hideSel();
          try {
            read.setPointerCapture(id);
          } catch {}
        } else {
          lock = "y";
          return;
        }
      }
      if (lock !== "x") return;
      tr.add(e.clientX, 0);
      readAxis = "x"; // (a book that came up from the list goes back to the side under the finger)
      readX.jump(Math.max(0, dx) / W());
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (lock !== "x") return;
      const v = tr.velocity().x;
      const x = readX.x;
      if (x > 0.34 || v > 0.52) {
        haptic.select();
        closeBook((v * 1000) / W(), true);
      } else readX.to(0, { ...SPRINGS.snappy, velocity: (v * 1000) / W() });
    };
    read.addEventListener("pointerup", up);
    read.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (lock === "x") readX.to(0, SPRINGS.snappy);
    });
    // Safari's own back swipe would leave the app: guard the left edge (not on buttons)
    read.addEventListener(
      "touchstart",
      (e) => {
        const x = e.touches[0].clientX;
        if (x < 24 && !(e.target as HTMLElement).closest("button,a")) e.preventDefault();
      },
      { passive: false },
    );
  }

  // ---------- the ribbon ----------
  // A strip of cloth in the right margin (Marcos, 3 Dec: "from the top right (yes let's put it there)"), hung from
  // the top edge: it comes over the edge and is dropped, and is drawn back up over it (ribbon.ts).
  const ribbon = new Ribbon(rib, stillPlease);
  cleanups.push(() => ribbon.quiet());
  let ribShown: Mark | null = null;
  const ribbonTo = (show: boolean, instant = false) => ribbon.show(show, instant);
  function visibleMark(): Mark | null {
    if (!book || !unit) return null;
    const paged = S.mode === "pages";
    const top = paged ? (pg[pn]?.A ?? 0) : scroller.scrollTop;
    const bottom = paged ? (pg[pn]?.B ?? 0) : top + scroller.clientHeight - 60;
    for (const m of store.marks) {
      if (m.book !== book.id || m.u !== unit.id) continue;
      const el = blockEls.find((e) => +e.dataset.i! === m.i);
      if (!el) continue;
      const y = topOf(el);
      const yb = y + el.offsetHeight;
      // on a page, a mark shows where its paragraph begins (or on a page it fills); in a scroll, wherever it is in view
      if (paged ? (y >= top - 1 && y < bottom) || (y < top && yb > bottom) : yb > top + 30 && y < bottom) return m;
    }
    return null;
  }
  function syncRibbon(instant = false) {
    // not while a book is opening: its page is drawn small then and cannot be measured, so a bookmarked page read
    // as having none and lost its ribbon. It is looked at again when the page is the screen.
    if (opening) return;
    const m = visibleMark();
    kMark.classList.toggle("marked", !!m && !shelf);
    // read as a scroll, a mark lies in the margin beside its paragraph (below); the ribbon at the top is for pages
    placeMribs(instant);
    if (S.mode !== "pages") {
      if (ribShown) ribbonTo(false, true);
      ribShown = null;
      return;
    }
    if (!!m === !!ribShown) {
      ribShown = m;
      return;
    }
    ribShown = m;
    ribbonTo(!!m, instant);
  }
  function toggleMark(at?: HTMLElement | null) {
    if (!book || !unit) return;
    // read as a scroll and slid at a paragraph: the mark is that paragraph's, laid or taken up
    if (at && S.mode !== "pages") {
      const i = +at.dataset.i!;
      const had = store.marks.find((x) => x.book === book!.id && x.u === unit!.id && x.i === i && !x.auto);
      if (had) {
        store.marks = store.marks.filter((x) => x !== had);
        haptic.select();
        say(t().unmarked);
      } else {
        store.marks.push({ id: uid(), book: book.id, u: unit.id, i, t: Date.now() });
        haptic.complete();
      }
      save();
      syncRibbon();
      return;
    }
    const m = visibleMark();
    if (m) {
      store.marks = store.marks.filter((x) => x.id !== m.id);
      haptic.select();
      say(t().unmarked);
    } else {
      const p = capture();
      if (!p) return;
      let i = p.i;
      if (S.mode === "pages") {
        // the first paragraph that begins on this page
        const b = pg[pn];
        const el = blockEls.find((e) => topOf(e) >= b.A - 1 && topOf(e) < b.B);
        if (el) i = +el.dataset.i!;
      } else if (p.f > 0.55) {
        const nx = blockEls.find((e) => +e.dataset.i! > i);
        if (nx) i = +nx.dataset.i!;
      }
      if (!store.marks.some((x) => x.book === book!.id && x.u === unit!.id && x.i === i)) store.marks.push({ id: uid(), book: book.id, u: unit.id, i, t: Date.now() });
      haptic.complete();
      save();
      syncRibbon();
      if (!ribShown) say(t().marked);
      return;
    }
    save();
    syncRibbon();
  }
  // in a book the ribbon key marks the page; on the shelf it opens what is kept in every book, on the bookmarks, and
  // shuts it again from either tab
  kMark.onclick = () => {
    if (!shelf) {
      // the ribbon feels how the phone is held; iOS lets a page ask for that only from a tap, so it is asked here, once
      ribbon.feel();
      return toggleMark();
    }
    if (paneId === "lib") return closePane();
    shelfTab = "marks";
    openPane("lib", buildShelf);
  };
  rib.addEventListener("click", () => {
    ribbon.feel();
    if (ribShown) toggleMark();
  });
  /** The ribbon under a finger that keeps pushing a page aside (above): `r` of the way to where letting go changes
   *  it. On a page without a mark it comes down; on one that has a mark it goes up and away. */
  function pullRibbon(r: number) {
    ribbon.pull(r);
  }
  /** The finger let go: `take`, and the page is marked or unmarked; otherwise the ribbon goes back to how it was. */
  function dropRibbon(take: boolean) {
    if (take) ribbon.feel();
    const was = ribShown;
    if (take) toggleMark();
    if (!!ribShown === !!was) ribbonTo(!!ribShown);
  }

  // ---------- the ribbon in the margin (Scroll and Snap) ----------
  // Marcos, 18 Dec: "the app is not letting me slide left to see where I am or to put a bookmark, bookmark should fall
  // from the right side into the page". Read as a scroll there is no page for a ribbon to hang from the top of, so a
  // mark is a ribbon laid in the right margin beside its paragraph, scrolling with the words. It is draped over the
  // page's right edge and falls into the page from there, swinging about where it is held and settling; taken up, it
  // swings back out over the edge. A finger sliding the words left draws it in at the paragraph the finger is on,
  // hollow until letting go would lay it (as the ribbon at the top does); on a paragraph that has one, it draws it
  // out.
  const MRIB_SVG = `<svg viewBox="0 0 24 88" aria-hidden="true"><path d="M24 1.5H16Q5 1.5 5 12.5V86L12 79.5L19 86V14Q19 9.5 24 9.5"/></svg>`;
  const mribs = new Map<string, HTMLElement>(); // a mark's id: its ribbon
  let mribPull: { el: HTMLElement; b: HTMLElement; had: Mark | undefined } | null = null;
  const mribAt = (el: HTMLElement, b: HTMLElement) => (el.style.top = `${Math.round(topOf(b) - 6)}px`);
  /** The ribbon's swing, 0 laid in the page, 1 out over the edge. */
  const mribOut = (el: HTMLElement, k: number) => el.style.setProperty("--mo", k.toFixed(3));
  function mribNew(auto = false) {
    const el = h("i", "mrib");
    el.innerHTML = MRIB_SVG;
    if (auto) el.classList.add("auto");
    // in the scroll itself, not in the column: the words slide aside under a finger and the ribbon stays at the edge
    scroller.appendChild(el);
    return el;
  }
  /** One spring a ribbon, from where it hangs now to `to`; `done` once it rests. */
  function mribSwing(el: HTMLElement, to: number, done?: () => void, velocity = 0) {
    const from = parseFloat(el.style.getPropertyValue("--mo")) || 0;
    if (stillPlease()) {
      mribOut(el, to);
      return done?.();
    }
    const sp = new Spring(from, (v) => mribOut(el, v));
    sp.to(to, { ...(to ? SPRINGS.snappy : SPRINGS.lively), velocity }, done);
  }
  function placeMribs(instant = false) {
    const on = !!book && !!unit && S.mode !== "pages" && !shelf;
    const want = new Set<string>();
    if (on) {
      for (const m of store.marks) {
        if (m.book !== book!.id || m.u !== unit!.id) continue;
        const b = blockEls.find((e) => +e.dataset.i! === m.i);
        if (!b) continue;
        want.add(m.id);
        let el = mribs.get(m.id);
        if (el && !el.isConnected) el = undefined; // the scroll was laid anew under it
        if (!el) {
          // the one a finger has just drawn in is this mark's: it is laid from where the finger left it
          if (mribPull && mribPull.b === b && !m.auto) {
            el = mribPull.el;
            el.classList.remove("hollow", "pull");
            mribPull = null;
            mribSwing(el, 0, undefined, -4);
          } else {
            el = mribNew(m.auto);
            mribOut(el, instant ? 0 : 1);
            if (!instant) requestAnimationFrame(() => mribSwing(el!, 0));
          }
          mribs.set(m.id, el);
        }
        mribAt(el, b);
      }
    }
    for (const [id, el] of mribs) {
      if (want.has(id)) continue;
      mribs.delete(id);
      if (!on || instant) el.remove();
      else mribSwing(el, 1, () => el.remove());
    }
  }
  /** A finger sliding the words left, at paragraph `b`: `r` of the way to where letting go lays a mark there, or takes
   *  the one there up. */
  function pullMrib(b: HTMLElement, r: number, armed: boolean) {
    if (!book || !unit) return;
    if (!mribPull) {
      const i = +b.dataset.i!;
      const had = store.marks.find((x) => x.book === book!.id && x.u === unit!.id && x.i === i && !x.auto);
      const el = had ? mribs.get(had.id) : mribNew();
      if (!el) return;
      if (!had) {
        el.classList.add("hollow");
        mribAt(el, b);
      }
      el.classList.add("pull");
      mribPull = { el, b, had };
    }
    const { el, had } = mribPull;
    mribOut(el, had ? r * 0.9 : 1 - r * 0.9);
    el.classList.toggle("hollow", had ? armed : !armed);
  }
  /** The finger let go: `take`, and the mark is laid or taken up; otherwise the ribbon goes back to how it was. */
  function dropMrib(take: boolean) {
    const p = mribPull;
    if (!p) return;
    if (take) {
      if (p.had) mribPull = null;
      toggleMark(p.b); // laid: placeMribs takes the drawn one up as the mark's; taken up: it swings out and goes
      return;
    }
    mribPull = null;
    p.el.classList.remove("pull");
    if (p.had) {
      p.el.classList.remove("hollow");
      mribSwing(p.el, 0);
    } else mribSwing(p.el, 1, () => p.el.remove());
  }
  /** The paragraph at a height on the screen. */
  function blockAtY(cy: number): HTMLElement | null {
    let best: HTMLElement | null = null;
    for (const el of blockEls) {
      const r = el.getBoundingClientRect();
      if (!r.height) continue;
      if (r.top > cy) return best ?? el;
      best = el;
      if (r.bottom >= cy) return el;
    }
    return best;
  }
  // Where it was left (Marcos, 18 Dec: "in the case of the hobbitaciones edit more it should save my position, if i
  // leave the app the last known viewpoint should have the bookmark so I'm aware of what was my last location ...
  // mapping the upper most as the bookmark point"). A book whose words can be changed, read as a scroll: leaving the
  // app lays a ribbon at the paragraph at the top of the screen, one a book, moved each time; coming back, it falls in
  // again where it lies, so the eye finds it.
  function markLeft() {
    if (!book || !unit || shelf || S.mode === "pages" || !data.shelf.find((x) => x.id === book!.id)?.edit) return;
    const p = capture();
    if (!p) return;
    let i = p.i;
    if (p.f > 0.55) {
      const nx = blockEls.find((e) => +e.dataset.i! > i);
      if (nx) i = +nx.dataset.i!;
    }
    const was = store.marks.find((x) => x.book === book!.id && x.auto);
    if (was && was.u === unit.id && was.i === i) return;
    store.marks = store.marks.filter((x) => !(x.book === book!.id && x.auto));
    store.marks.push({ id: uid(), book: book.id, u: unit.id, i, t: Date.now(), auto: true });
    saveNow();
    syncRibbon(true);
  }
  const onLeave = () => {
    if (document.hidden) return markLeft();
    // back: the ribbon where it was left falls in again
    const m = book && store.marks.find((x) => x.book === book!.id && x.auto && x.u === unit?.id);
    const el = m && mribs.get(m.id);
    if (!el) return;
    mribOut(el, 1);
    window.setTimeout(() => mribSwing(el, 0), 250);
  };
  document.addEventListener("visibilitychange", onLeave);
  window.addEventListener("pagehide", markLeft);
  cleanups.push(() => {
    document.removeEventListener("visibilitychange", onLeave);
    window.removeEventListener("pagehide", markLeft);
  });

  // ---------- the dock grows into its panes ----------
  let paneId: "" | "toc" | "set" | "quote" | "lib" = "";
  let paneEl: HTMLElement | null = null;
  const panelH = new Spring(0, (v) => {
    panel.style.height = `${Math.max(0, v)}px`;
    cut.style.opacity = `${clamp(v / 40, 0, 1)}`;
  });
  // how tall a sheet may stand: four fifths of the frame less the dock, so the page shows above it; the Aa sheet a
  // little more, since it has the language to fit and nothing in it should wait below the fold
  const maxPane = (id = paneId) => Math.round(frame.clientHeight * (id === "set" ? 0.85 : 0.8)) - 56;
  function openPane(id: "toc" | "set" | "quote" | "lib", build: () => HTMLElement) {
    hideSel();
    showDock(true);
    // Every pane already in the panel goes: the open one, and one still on its way down. A pane closed and another
    // opened before it had gone stayed behind for good, under the new one (Marcos, 4 Dec: "It's broken"): its
    // removal waited on the panel's spring, and the new pane's opening took that spring over.
    const olds = Array.from(panel.children) as HTMLElement[];
    const el = h("div", "hb-pane on");
    el.appendChild(build());
    panel.appendChild(el);
    const sc = el.querySelector(".sc") as HTMLElement | null;
    if (sc) sc.style.maxHeight = `${maxPane(id) - 80}px`;
    const target = Math.min(el.offsetHeight, maxPane(id));
    el.style.height = `${target}px`;
    paneEl = el;
    paneId = id;
    keyOn(id);
    fBarT.set(id === "toc" ? t().contents : id === "lib" ? shelfName() : id === "set" ? t().settings : t().share);
    fBarS.set(shelf ? shelfSub() : (book?.title ?? ""));
    lastBar = "";
    // the old pane fades as the new one rises into the space the panel is growing to
    for (const old of olds) {
      if (old.dataset.gone) continue;
      old.dataset.gone = "1";
      old.classList.remove("on");
      const os = new Spring(parseFloat(old.style.opacity) || 1, (v) => (old.style.opacity = `${v}`));
      os.to(0, { stiffness: 600, damping: 40 }, () => old.remove());
    }
    // its rows arrive one after another as the panel grows
    el.style.opacity = "1";
    cascade(paneRows(el), olds.length ? 110 : 50);
    panelH.to(target, SPRINGS.lively);
    haptic.select();
    el.querySelectorAll<HTMLElement>("[data-place]").forEach((p) => p.dispatchEvent(new Event("place")));
  }
  /** The key whose pane is open is lit: on the shelf, the ribbon key for what is kept, on either tab. */
  function keyOn(id: typeof paneId) {
    const k = id === "toc" ? kToc : id === "set" ? kAa : id === "lib" ? kMark : null;
    [kToc, kAa, kMark].forEach((x) => x.classList.toggle("on", x === k));
  }
  /** Rows arriving in a cascade: each fades in as it rises a few px, a beat after the one above. */
  function cascade(items: Element[], base = 0, step = 40) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    items.slice(0, 14).forEach((it, n) =>
      (it as HTMLElement).animate?.([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], {
        duration: 440,
        delay: base + n * step,
        easing: "cubic-bezier(.22, 1, .36, 1)",
        fill: "backwards",
      }),
    );
  }
  const paneRows = (el: Element) => {
    const out: Element[] = [];
    for (const c of Array.from(el.querySelector(".pn")?.children ?? [])) out.push(...(c.classList.contains("sc") ? Array.from(c.children) : [c]));
    return out;
  };
  function closePane(velocity = 0) {
    if (!paneId) return;
    paneId = "";
    keptFill = null;
    keyOn("");
    const el = paneEl;
    paneEl = null;
    // the pane keeps everything it has and goes down into the bar with the card: nothing fades on the way
    el?.classList.remove("on");
    panelH.to(0, { ...SPRINGS.snappy, velocity }, () => el?.remove());
    lastBar = "";
    updateBar();
  }
  // the bar's own words open what the screen holds: a book's contents (as the burger does), or what the shelf keeps
  const openList = () => (shelf ? openPane("lib", buildShelf) : openPane("toc", buildToc));
  kToc.onclick = () => (shelf ? undefined : paneId === "toc" ? closePane() : openList());
  kAa.onclick = () => (paneId === "set" ? closePane() : openPane("set", buildSettings));
  mid.onclick = () => (paneId ? closePane() : openList());
  // on the shelf, a tap outside an open pane folds it back, as a tap on the page does in a book
  lib.addEventListener(
    "click",
    (e) => {
      if (!paneId) return;
      e.stopPropagation();
      e.preventDefault();
      closePane();
    },
    true,
  );

  // pull the panel down, or slide it to the right, to fold it back into the bar
  {
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let h0 = 0;
    let lock: "" | "x" | "y" = "";
    const tr = new Tracker();
    panel.addEventListener("pointerdown", (e) => {
      if (!paneId || id !== -1) return;
      const sc = (e.target as HTMLElement).closest(".sc") as HTMLElement | null;
      if ((e.target as HTMLElement).closest(".slider")) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      h0 = panelH.x;
      lock = "";
      tr.reset();
      (panel as HTMLElement & { _sc?: HTMLElement | null })._sc = sc;
    });
    panel.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        const sc = (panel as HTMLElement & { _sc?: HTMLElement | null })._sc;
        if (Math.abs(dy) > Math.abs(dx) && dy > 0 && (!sc || sc.scrollTop <= 0)) lock = "y";
        else if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.3) lock = "x";
        else {
          id = -1;
          return;
        }
        try {
          panel.setPointerCapture(id);
        } catch {}
        panelH.stop();
      }
      tr.add(e.clientX, e.clientY);
      if (lock === "y") panelH.jump(h0 - Math.max(0, dy));
      else dockX.jump(Math.max(0, dx) * 0.9);
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      const v = tr.velocity();
      if (lock === "y") {
        if (h0 - panelH.x > 80 || v.y > 0.5) closePane(-v.y * 1000);
        else panelH.to(h0, SPRINGS.lively);
      } else if (lock === "x") {
        if (dockX.x > dock.offsetWidth * 0.3 || v.x > 0.5) {
          closePane();
          haptic.select();
        }
        dockX.to(0, { ...SPRINGS.lively, velocity: v.x * 1000 });
      }
      lock = "";
    };
    panel.addEventListener("pointerup", up);
    panel.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== id) return;
      id = -1;
      panelH.to(h0, SPRINGS.snappy);
      dockX.to(0, SPRINGS.snappy);
    });
  }

  // ---------- contents ----------
  let tocTab: "toc" | "marks" | "highs" = "toc";
  // A list of what is kept (bookmarks, highlights) may be up before every book it speaks of is in hand: it asks for
  // the parts it lacks (`allMarks`, `markRows`, `allHighs`), and is written again, where it stands, when one comes.
  let keptFill: (() => void) | null = null;
  function keptAgain(b: Book) {
    const list = paneEl?.querySelector<HTMLElement>(".toc.sc");
    if (!keptFill || !list || (paneId === "toc" ? tocTab === "toc" : paneId !== "lib") || rowOpen) return;
    if (!store.marks.some((m) => m.book === b.id) && !store.highs.some((m) => m.book === b.id)) return;
    const y = list.scrollTop;
    keptFill();
    list.scrollTop = y;
  }
  function buildToc(): HTMLElement {
    const b = book!;
    const el = h("div", "pn");
    const head = h("div", "pn-h");
    // the cottage alone, no word beside it (Marcos, 3 Dec: "the icon for the library lives alone no text"); the word is its label for a screen reader
    const lnk = h("button", "lnk", ICON.home);
    lnk.setAttribute("aria-label", t().library);
    lnk.onclick = () => closeBook();
    head.append(h("div", "toc-book", b.title), lnk);
    el.appendChild(head);
    const seg = segmented(
      [
        { v: "toc", html: t().contents },
        { v: "marks", html: t().marks },
        { v: "highs", html: t().highs },
      ],
      tocTab,
      (v) => {
        tocTab = v as typeof tocTab;
        fill();
        cascade(Array.from(list.children), 0, 30);
      },
    );
    seg.el.dataset.place = "1";
    seg.el.addEventListener("place", () => requestAnimationFrame(seg.place));
    el.appendChild(seg.el);
    const list = h("div", "toc sc");
    el.appendChild(list);
    const fill = () => {
      list.innerHTML = "";
      list.scrollTop = 0;
      if (tocTab === "toc") {
        const mapAt = b.units.find((u) => drawings(u).some((x) => x.map));
        if (mapAt) {
          const r = h("button", "row", `<span class="k"></span><span class="tt">${tb().map}</span>`);
          r.onclick = () => {
            closePane();
            const go2 = () => {
              const fig = page.querySelector<HTMLElement>(".ill.map");
              if (fig) openPicture(fig);
            };
            if (unit?.id === mapAt.id) {
              if (S.mode === "pages") flipTo(0);
              else scroller.scrollTo({ top: 0, behavior: "smooth" });
              setTimeout(go2, 350);
            } else {
              go(mapAt, -1);
              setTimeout(go2, 700);
            }
          };
          list.appendChild(r);
        }
        let grp = "";
        b.units.forEach((u) => {
          if (u.group !== grp) {
            if (u.group === "lay") list.appendChild(h("div", "toc-g", tb().lay));
            grp = u.group;
          }
          const k = /^c\d+$/.test(u.id) ? u.id.slice(1) : /^p\d+$/.test(u.id) ? ["I", "II", "III", "IV"][+u.id.slice(1) - 1] : "";
          const r = h("button", `row${unit?.id === u.id ? " now" : ""}`, `<span class="k">${k}</span><span class="tt">${u.id === FRONT ? tb().front : u.title}</span>${unit?.id === u.id ? '<i class="dot"></i>' : ""}`);
          r.onclick = () => jumpTo(u, null);
          list.appendChild(r);
        });
      } else if (tocTab === "marks") {
        // every bookmark, whatever book it is in (Marcos, 4 Dec: "Bookmarks are global"): this book's first
        if (!allMarks(list, b, fill)) list.appendChild(h("div", "empty", `${ICON.ribbon}${t().noMarks}`));
      } else if (!allHighs(list, b.id, false, fill, true)) list.appendChild(h("div", "empty", `${ICON.hi.replace('width="16" height="16"', 'width="22" height="22"')}${t().noHighs}`));
    };
    keptFill = fill;
    fill();
    return el;
  }
  const order = (b: Book, u: string, i: number) => b.units.findIndex((x) => x.id === u) * 10000 + i;
  // ---------- a kept row: a bookmark, a highlight ----------
  // Marcos, 4 Dec: "on the bookmark section there's no way to remove or copy the selection. User should be able to
  // long press to copy or slide (fades flap out the text) to show a copy and a remove button. First time user
  // opens that section the flap out should start, hint and grow back twice to let the user know what can be done."
  // The row is one thing: slid to the left, its keys come in at its right edge and the words standing where they
  // come give way, each letter turning to blank (FlapEdge); let go past half, they stay; slid back, or tapped,
  // the keys go and the words turn in again. A finger held still on a row copies it when it lifts.
  type RowKey = { html: string; label: string; on: () => void };
  const KEY_W = 46; // a key and the gap beside it
  const KEY_PAD = 14; // from the row's right edge to its last key
  let rowOpen: { shut: () => void } | null = null;
  const listsWatched = new WeakSet<HTMLElement>();
  function keptRow(list: HTMLElement, r: HTMLElement, keys: RowKey[], words: () => string, go: () => void) {
    const tt = r.querySelector<HTMLElement>(".tt")!;
    const tray = h("div", "acts");
    const btns = keys.map((k) => {
      const b = h("button", "act", k.html);
      b.type = "button";
      b.setAttribute("aria-label", k.label);
      b.tabIndex = -1;
      b.onclick = (e) => {
        e.stopPropagation();
        shut();
        k.on();
      };
      tray.appendChild(b);
      return b;
    });
    r.appendChild(tray);
    const full = KEY_PAD + keys.length * KEY_W;
    const edge = new FlapEdge(tt, stillPlease, full + 80);
    const me = { shut: () => shut() };
    let pad = 0; // the row's own room at the right of its words
    const paint = (w: number) => {
      // the words give way from where the first key's side would touch them, a little before
      edge.take(w > 1 ? Math.max(0, w - pad + 10) : 0);
      btns.forEach((b, n) => {
        // the last key is at the edge and comes first
        const from = KEY_PAD - 6 + (keys.length - 1 - n) * KEY_W;
        const k = clamp((w - from) / KEY_W, 0, 1);
        b.style.opacity = k.toFixed(3);
        b.style.transform = `scale(${(0.5 + 0.5 * k).toFixed(3)})`;
      });
      tray.style.visibility = w > 1 ? "visible" : "hidden";
      r.classList.toggle("open", w > full / 2);
    };
    const ws = new Spring(0, paint);
    const measure = () => {
      pad = r.getBoundingClientRect().right - tt.getBoundingClientRect().right;
    };
    const open = () => {
      if (rowOpen && rowOpen !== me) rowOpen.shut();
      rowOpen = me;
      btns.forEach((b) => (b.tabIndex = 0));
      ws.to(full, SPRINGS.lively);
    };
    function shut(velocity = 0) {
      if (rowOpen === me) rowOpen = null;
      btns.forEach((b) => (b.tabIndex = -1));
      ws.to(0, { ...SPRINGS.lively, velocity });
    }
    // a list that scrolls takes an open row's keys away
    if (!listsWatched.has(list)) {
      listsWatched.add(list);
      list.addEventListener("scroll", () => rowOpen?.shut(), { passive: true });
    }
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let w0 = 0;
    let lock: "" | "x" = "";
    let moved = false;
    let held = false;
    let holdT = 0;
    const tr = new Tracker();
    r.addEventListener("pointerdown", (e) => {
      // a touch whose end went to the sheet (it took the pointer for its own pull) leaves no finger here: the
      // next one starts clean
      if ((e.target as HTMLElement).closest(".act") || (id !== -1 && !e.isPrimary)) return;
      // a row with its keys out keeps a slide to the right for itself: it shuts the row, not the sheet
      if (ws.x > 1) e.stopPropagation();
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      w0 = ws.x;
      lock = "";
      moved = false;
      held = false;
      tr.reset();
      clearTimeout(holdT);
      holdT = window.setTimeout(() => {
        if (id === -1 || lock) return;
        held = true;
        r.classList.add("held");
        haptic.select();
      }, 480);
    });
    r.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        clearTimeout(holdT);
        if (held) return; // a held finger that then wanders is still a copy, or nothing
        if (Math.abs(dx) > Math.abs(dy) && (dx < 0 || w0 > 1)) {
          lock = "x";
          moved = true;
          measure();
          ws.stop();
          if (rowOpen && rowOpen !== me) rowOpen.shut();
          try {
            r.setPointerCapture(id);
          } catch {}
        } else {
          // the list's scroll, or the sheet's own pull: not this row's
          id = -1;
          return;
        }
      }
      const w = w0 - dx;
      // past its keys the row gives a little more, against friction; it does not go the other way
      const x = w > full ? full + rubber(w - full, 60) : Math.max(0, w);
      tr.add(x, 0);
      ws.jump(x);
    });
    const end = (e: PointerEvent, cancel = false) => {
      if (e.pointerId !== id) return;
      id = -1;
      clearTimeout(holdT);
      r.classList.remove("held");
      if (lock === "x") {
        const v = tr.velocity().x; // px per ms, of the room taken
        if (!cancel && (v > 0.3 || (v > -0.3 && ws.x > full / 2))) open();
        else shut(v * 1000);
      } else if (held && !cancel) {
        // the copy is made as the finger lifts: a phone lets a page write to the clipboard only then
        moved = true;
        if (words()) copy(words());
      }
      lock = "";
    };
    r.addEventListener("pointerup", (e) => end(e));
    r.addEventListener("pointercancel", (e) => end(e, true));
    r.addEventListener("contextmenu", (e) => e.preventDefault());
    r.onclick = () => {
      if (moved) return void (moved = false);
      if (ws.x > 1) return shut();
      go();
    };
    measure();
    paint(0);
    return {
      /** The keys start out, and go back: twice, to say they are there. Says whether it began. */
      hint(): boolean {
        if (!r.isConnected || !r.offsetParent || ws.x > 1 || id !== -1 || rowOpen) return false;
        measure();
        const peek = KEY_PAD + KEY_W * Math.min(keys.length, 1.6);
        let n = 0;
        const once = () => {
          if (!r.isConnected || id !== -1 || rowOpen) return;
          ws.to(peek, { stiffness: 120, damping: 20 }, () =>
            window.setTimeout(() => {
              if (!r.isConnected || id !== -1 || rowOpen) return;
              ws.to(0, { stiffness: 150, damping: 22 }, () => ++n < 2 && window.setTimeout(once, 260));
            }, 380),
          );
        };
        once();
        return true;
      },
    };
  }
  /** The first time a list of kept rows is seen, its first row shows what it can do (once, for good). */
  function hintRows(first: { hint: () => boolean }) {
    if (store.seen?.rows || stillPlease()) return;
    window.setTimeout(() => {
      if (store.seen?.rows || !first.hint()) return;
      (store.seen ??= {}).rows = true;
      save();
    }, 700);
  }
  const plainOf = (html: string) => {
    const d = document.createElement("div");
    d.innerHTML = html.replace(/<br>/g, " ");
    return (d.textContent ?? "").replace(/\s+/g, " ").trim();
  };
  /** A book's bookmarks as rows in `list` (worded from the edition `b`), in the book's order; a tap goes to one
   *  (`to`), and its keys copy its paragraph or take it away. Says how many there were. */
  function markRows(list: HTMLElement, b: Book, to: (u: Unit, i: number) => void, again: () => void): number {
    const ms = store.marks.filter((m) => m.book === b.id).sort((x, y) => order(b, x.u, x.i) - order(b, y.u, y.i));
    let n = 0;
    for (const m of ms) {
      const u = b.units.find((x) => x.id === m.u);
      if (!u) continue;
      n++;
      // a bookmark in a chapter whose words are still to come is its chapter's name for now; they are asked for,
      // and the row says its paragraph when they are in (`keptAgain`)
      if (u.late) void needRest(b);
      const bl = u.blocks.find((x) => x.i === m.i);
      const snip = (bl?.html ?? "").replace(/<[^>]+>/g, " ").slice(0, 110);
      const r = h("div", "row kept", `<span class="k rib">${ICON.ribbon}</span><span class="tt" lang="${b.lang}">${snip}…<small>${u.kicker || u.title}</small></span>`);
      r.setAttribute("role", "button");
      const words = () => plainOf(bl?.html ?? "");
      const row = keptRow(
        list,
        r,
        [
          { html: ICON.cp, label: t().copy, on: () => (words() ? copy(words()) : say(t().coming)) },
          {
            html: ICON.bin,
            label: t().remove,
            on: () => {
              store.marks = store.marks.filter((q) => q.id !== m.id);
              save();
              syncRibbon();
              haptic.select();
              again();
            },
          },
        ],
        words,
        () => to(u, m.i),
      );
      list.appendChild(r);
      if (!list.querySelector(".row.kept ~ .row.kept")) hintRows(row);
    }
    return n;
  }
  /** An edition's highlights, the same way; `share` adds the key that makes one a picture (in the book it is from). */
  function highRows(list: HTMLElement, b: Book, to: (u: Unit, i: number) => void, again: () => void, share: boolean): number {
    const hs = store.highs.filter((m) => m.book === b.id && m.lang === b.lang).sort((x, y) => order(b, x.u, x.a.i) - order(b, y.u, y.a.i));
    let n = 0;
    for (const m of hs) {
      const u = b.units.find((x) => x.id === m.u);
      if (!u) continue;
      n++;
      const r = h("div", "row q kept", `<span class="tt" lang="${b.lang}">${esc(m.text.slice(0, 160))}${m.text.length > 160 ? "…" : ""}<small>${u.kicker || u.title}</small></span>`);
      r.setAttribute("role", "button");
      const keys: RowKey[] = [{ html: ICON.cp, label: t().copy, on: () => copy(m.text) }];
      if (share) keys.push({ html: ICON.qt, label: t().quote, on: () => openQuote(m.text, u) });
      keys.push({
        html: ICON.bin,
        label: t().remove,
        on: () => {
          removeHigh(m.id);
          again();
        },
      });
      const row = keptRow(list, r, keys, () => m.text, () => to(u, m.a.i));
      list.appendChild(r);
      if (!list.querySelector(".row.kept ~ .row.kept")) hintRows(row);
    }
    return n;
  }

  /** The books as they lie on the shelf, with `first` ahead of the rest. */
  const shown = (first?: Book | null) => {
    const all = ids.map(ed).filter((b): b is Book => !!b);
    return first ? [first, ...all.filter((b) => b !== first)] : all;
  };
  /** Go to a kept place (a bookmark, a highlight): in the book being read, there; in another book, that book
   *  opens there. A highlight made in another language goes to its paragraph in the language being read. From the
   *  shelf a book opens out of its own place when that is in sight, and slides in when not. */
  function goKept(from: Book, at: Unit, i: number) {
    const b = ed(from.id) ?? from;
    const u = b.units.find((x) => x.id === at.id) ?? at;
    if (!shelf && book === b) return jumpTo(u, i);
    const to = { u: u.id, i };
    if (!shelf) {
      // another book from inside one: the page dips, and comes back as the other book's
      closePane();
      page.classList.add("swap");
      return void setTimeout(() => {
        openBook(b.id, true, undefined, to);
        requestAnimationFrame(() => page.classList.remove("swap"));
      }, 160);
    }
    const cardEl = lib.querySelector<HTMLElement>(`.lib-card[data-book="${b.id}"]`);
    const r = cardEl?.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    const seen = !!r && r.top >= fr.top && r.bottom <= fr.bottom;
    openBook(b.id, false, seen ? cardEl! : undefined, to);
  }
  /** Every bookmark, under the book it is in, `first` first. Says how many there were. */
  function allMarks(list: HTMLElement, first: Book | null, again: () => void): number {
    let n = 0;
    // (a book with bookmarks that is not in hand yet is asked for; the list is written again when it comes)
    for (const id of ids) if (!ed(id) && store.marks.some((m) => m.book === id)) void needHead(id);
    for (const b of shown(first)) {
      const group = h("div", "toc-g", b.title);
      list.appendChild(group);
      const k = markRows(list, b, (u, i) => goKept(b, u, i), again);
      if (!k) group.remove();
      n += k;
    }
    return n;
  }
  /** A book's highlights: those made in the language being read, then, under that language's name, those made in
   *  another (a highlight is of words, so it stays in the language it was made in). Says how many there were. */
  function allHighs(list: HTMLElement, id: string, title: boolean, again: () => void, share: boolean): number {
    let n = 0;
    // (an edition with highlights that is not in hand yet is asked for; the list is written again when it comes)
    for (const l of langs) if (!have.has(`${id}:${l}`) && store.highs.some((m) => m.book === id && m.lang === l)) void needHead(id, l);
    for (const b of edsOf(id)) {
      const mine = b === ed(id);
      const name = title ? (mine ? b.title : `${b.title} · ${t().langs[b.lang]}`) : mine ? "" : t().langs[b.lang];
      const group = name ? h("div", "toc-g", name) : null;
      if (group) list.appendChild(group);
      // a quote's picture is made in the book it is read in: one from another language is only gone to
      const k = highRows(list, b, (u, i) => goKept(b, u, i), again, share && mine);
      if (!k) group?.remove();
      n += k;
    }
    return n;
  }

  // ---------- the shelf's pane ----------
  // What the shelf's footer opens besides Settings: everything kept, in every book. The ribbon key opens it on the
  // bookmarks, the burger on whichever was last looked at. No list of the books: the shelf is that list.
  let shelfTab: "marks" | "highs" = "marks";
  const shelfName = () => (shelfTab === "marks" ? t().marks : t().highs);
  function buildShelf(): HTMLElement {
    const el = h("div", "pn");
    el.appendChild(h("div", "pn-h", `<span class="pn-t">${t().library}</span>`));
    const seg = segmented(
      [
        { v: "marks", html: t().marks },
        { v: "highs", html: t().highs },
      ],
      shelfTab,
      (v) => {
        shelfTab = v as typeof shelfTab;
        if (paneId === "lib") {
          fBarT.set(shelfName());
          keyOn("lib");
        }
        fill();
        cascade(Array.from(list.children), 0, 30);
      },
    );
    seg.el.dataset.place = "1";
    seg.el.addEventListener("place", () => requestAnimationFrame(seg.place));
    el.appendChild(seg.el);
    const list = h("div", "toc sc");
    el.appendChild(list);
    const fill = () => {
      list.innerHTML = "";
      list.scrollTop = 0;
      if (shelfTab === "marks") {
        if (!allMarks(list, null, fill)) list.appendChild(h("div", "empty", `${ICON.ribbon}${t().noMarksLib}`));
        return;
      }
      let n = 0;
      for (const id of ids) n += allHighs(list, id, true, fill, false);
      if (!n) list.appendChild(h("div", "empty", `${ICON.hi.replace('width="16" height="16"', 'width="22" height="22"')}${t().noHighsLib}`));
    };
    keptFill = fill;
    fill();
    return el;
  }
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  // ---------- settings ----------
  // every change keeps the line you're reading where it is
  // one anchor for the whole of a change: taken afresh each frame it would creep, a page landing on the line before
  let held: Pos | null = null;
  let heldT = 0;
  const retype = (apply: () => void) => {
    if (shelf) return apply();
    snapSoon();
    const a = (held ??= capture());
    clearTimeout(heldT);
    heldT = window.setTimeout(() => (held = null), 400);
    apply();
    if (S.mode === "pages") paginate(a && a.u === unit?.id && a.c !== undefined ? yOf(a) : null);
    restore(a);
  };
  const sizeS = new Spring(S.size, (v) => retype(() => root.style.setProperty("--fs", `${v.toFixed(2)}px`)));
  const leadS = new Spring(LEADS[S.lead], (v) => retype(() => root.style.setProperty("--lh", `${v.toFixed(3)}`)));
  /** The books change language. On the shelf the covers are stamped again; in a book the page dips and comes back
   *  as the same paragraph of the other edition (the editions run paragraph for paragraph), under the sheet, which
   *  stays up. Every book keeps its place: a place is in a book, not in an edition. */
  let langT = 0;
  let langWait = 0;
  let langN = 0; // the last change asked for is the one that lands
  function setLang(l: Lang) {
    if (l === S.lang) return;
    if (!shelf) savePos();
    S.lang = l;
    save();
    clearTimeout(langT);
    clearTimeout(langWait);
    const turn = ++langN;
    if (shelf || !book) {
      if (paneId) fBarS.set(shelfSub());
      // The covers are stamped again once the books are in hand in that language (the books, in parts), so the
      // shelf goes from one language to the other and not by way of plain bindings. A moment is waited for them
      // and no more: a book slower than that lies plainly bound until it comes.
      let done = false;
      const swap = () => {
        if (done || turn !== langN) return;
        done = true;
        clearTimeout(langWait);
        lib.classList.add("swap");
        fronts.dip(true);
        langT = window.setTimeout(() => {
          renderLibrary();
          void lib.offsetHeight; // the new covers start out dipped, so that they come up
          lib.classList.remove("swap");
          fronts.dip(false);
          void bringBooks();
        }, 160);
      };
      const lack = ids.filter((id) => !ed(id));
      if (!lack.length) return swap();
      void Promise.all(lack.map((id) => needHead(id))).then(swap);
      langWait = window.setTimeout(swap, 1500);
      return;
    }
    const id = book.id;
    const from = book;
    if (langOf(id) === from.lang) return; // this book has no edition in it
    // In a book: the other edition's head is fetched, and its rest too when the place is past its first pages; then
    // the page dips and comes back as the same paragraph of it.
    void needHead(id).then(async (b) => {
      const here = unit;
      if (b && here && b.units.find((x) => x.id === here.id)?.late) await needRest(b);
      if (turn !== langN || book !== from || shelf) return;
      if (!b) return say(t().noBook);
      page.classList.add("swap");
      langT = window.setTimeout(() => {
        openBook(id, true, undefined, undefined, true);
        if (paneId) fBarS.set(book?.title ?? "");
        requestAnimationFrame(() => page.classList.remove("swap"));
      }, 160);
    });
  }
  cleanups.push(() => {
    clearTimeout(langT);
    clearTimeout(langWait);
  });
  function buildSettings(): HTMLElement {
    const wrap = h("div", "pn");
    wrap.appendChild(h("div", "pn-h", `<span class="pn-t">${t().settings}</span>`));
    const el = h("div", "sc");
    wrap.appendChild(el);
    // size
    const r1 = h("div", "pn-row");
    const size = h("div", "size", `<span class="a1">Aa</span><div class="slider"><i class="tr"></i><i class="fl"></i><i class="th"></i></div><span class="a2">Aa</span>`);
    r1.appendChild(size);
    el.appendChild(r1);
    const sl = size.querySelector(".slider") as HTMLElement;
    const fl = sl.querySelector(".fl") as HTMLElement;
    const th = sl.querySelector(".th") as HTMLElement;
    const MIN = 14;
    const MAX = 27;
    const thS = new Spring(1, (s) => (th.style.transform = `scale(${s})`));
    const paint = (v: number) => {
      const p = (v - MIN) / (MAX - MIN);
      fl.style.width = `${p * 100}%`;
      th.style.left = `${p * 100}%`;
    };
    paint(S.size);
    let sid = -1;
    let lastStep = Math.round(S.size);
    const at = (x: number) => {
      const r = sl.getBoundingClientRect();
      return MIN + clamp((x - r.left) / r.width, 0, 1) * (MAX - MIN);
    };
    sl.addEventListener("pointerdown", (e) => {
      sid = e.pointerId;
      sl.setPointerCapture(sid);
      thS.to(1.25, SPRINGS.lively);
      const v = at(e.clientX);
      S.size = v;
      paint(v);
      sizeS.to(v, { stiffness: 260, damping: 28 });
    });
    sl.addEventListener("pointermove", (e) => {
      if (e.pointerId !== sid) return;
      const v = at(e.clientX);
      S.size = v;
      paint(v);
      sizeS.to(v, { stiffness: 260, damping: 28 });
      if (Math.round(v) !== lastStep) {
        lastStep = Math.round(v);
        haptic.select();
      }
    });
    const rel = (e: PointerEvent) => {
      if (e.pointerId !== sid) return;
      sid = -1;
      thS.to(1, SPRINGS.lively);
      S.size = Math.round(S.size * 2) / 2;
      paint(S.size);
      sizeS.to(S.size, SPRINGS.soft);
      save();
    };
    sl.addEventListener("pointerup", rel);
    sl.addEventListener("pointercancel", rel);

    // typeface
    const r2 = h("div", "pn-row");
    const faces = h("div", "faces");
    const fbtn = FACES.map((f) => {
      const b = h("button", `face${S.face === f.id ? " on" : ""}`, `<b style='font-family:${f.css}'>Aa</b><small>${f.name}</small>`);
      b.type = "button";
      b.onclick = () => setFace(f.id);
      faces.appendChild(b);
      return b;
    });
    const placeUl = () => fbtn.forEach((bb, k) => bb.classList.toggle("on", FACES[k].id === S.face));
    const setFace = (f: FaceId) => {
      if (f === S.face) return;
      haptic.select();
      S.face = f;
      placeUl();
      if (shelf) {
        root.dataset.face = f;
        return save();
      }
      // the words dip, change face and come back, with the line you are on held still
      page.classList.add("swap");
      setTimeout(() => {
        const a = capture();
        root.dataset.face = f;
        relayout(a);
        requestAnimationFrame(() => {
          relayout(a);
          page.classList.remove("swap");
        });
        save();
      }, 150);
    };
    r2.append(faces);
    el.appendChild(r2);

    // spacing: its name, and the three keys beside it (a row of its own height: the sheet has the language to fit)
    const r3 = h("div", "pn-row side");
    const lead = segmented(
      [0, 1, 2].map((n) => ({ v: `${n}`, html: ICON.lead(n) })),
      `${S.lead}`,
      (v) => {
        S.lead = +v;
        leadS.to(LEADS[S.lead], { stiffness: 200, damping: 26 });
        save();
      },
    );
    lead.el.dataset.place = "1";
    lead.el.addEventListener("place", () => requestAnimationFrame(lead.place));
    r3.append(h("div", "pn-lab", t().lead), lead.el);

    // how the chapter moves: a plain scroll, a scroll that rests screen by screen, or pages turned like a notepad
    const r6 = h("div", "pn-row");
    const md = segmented(
      [
        { v: "scroll", html: t().mScroll },
        { v: "snap", html: t().mSnap },
        { v: "pages", html: t().mPages },
      ],
      S.mode,
      (v) => setMode(v as Mode),
    );
    md.el.dataset.place = "1";
    md.el.addEventListener("place", () => requestAnimationFrame(md.place));
    r6.append(h("div", "pn-lab", t().mode), md.el);

    // the page's colour: plain circles, a ring on the one in use
    const r4 = h("div", "pn-row");
    const th4 = h("div", "themes");
    const sws = THEMES.map((x) => {
      const b = h("button", `sw${S.theme === x ? " on" : ""}`, `<i></i><span class="ring"></span>`);
      b.type = "button";
      b.dataset.t = x;
      b.setAttribute("aria-label", t().themes[x]);
      b.onclick = () => {
        if (S.theme === x) return;
        S.theme = x;
        root.dataset.theme = x;
        paperGrain();
        // the colours take half a second to arrive: the pages' pictures are made again once they have
        setTimeout(staleSnaps, 620);
        sws.forEach((s, k) => s.classList.toggle("on", THEMES[k] === x));
        haptic.select();
        save();
      };
      th4.appendChild(b);
      return b;
    });
    r4.append(th4);

    // popular quotes (popular.ts): the wiggly line under what most readers saved, drawn or not (Marcos, 3 Dec:
    // "Have under settings a way to disable popular quotes (on by default)")
    // Its name wears the wave it switches, in honey, and the switch is honey behind a light knob, on the shelf and in
    // either book (Marcos, 4 Dec: "regardless of the view mode the popular highlight setting should have wiggly
    // underline (to reinforce what it is) and the io button be orange in the bg not the dot")
    const r7 = h("div", "pn-row onoff");
    r7.append(
      h("div", "pn-lab", `<span class="pop-lab">${t().pop}<i></i></span>`),
      switcher(
        S.pop,
        t().pop,
        (on) => {
          S.pop = on;
          root.dataset.pop = on ? "1" : "0";
          save();
          staleSnaps();
        },
        "pop",
      ),
    );
    // the language the books are read in (Marcos, 4 Dec: "Can we have the language as a Aa feature instead of
    // different book"): each in its own name. On the shelf it is the shelf's; in a book it is offered when that
    // book has more than one.
    const r8 = h("div", "pn-row side");
    const speaks = shelf || !book ? langs : langs.filter((l) => partsOf(book!.id, l));
    if (speaks.length > 1) {
      const lg = segmented(
        speaks.map((l) => ({ v: l, html: `<span lang="${l}">${OWN[l]}</span>` })),
        S.lang ?? UI,
        (v) => setLang(v as Lang),
      );
      lg.el.dataset.place = "1";
      lg.el.addEventListener("place", () => requestAnimationFrame(lg.place));
      r8.append(h("div", "pn-lab", t().lang), lg.el);
    }
    // the sheet, top to bottom: size, face, page; then popular quotes, above how it reads (Marcos, 4 Dec: "The
    // popular quotes put them above the scroll options"), spacing, and at its foot the language.
    el.append(r4, r7, r6, r3);
    if (r8.childElementCount) el.appendChild(r8);
    return wrap;
  }

  // ---------- selection: highlight, quote, copy ----------
  let selOn = false;
  let selMode: "new" | "mark" = "new";
  let selMark: HTMLElement | null = null;
  const selS = new Spring(0, (v) => {
    sel.style.opacity = `${clamp(v, 0, 1)}`;
    sel.style.transform = `scale(${0.86 + 0.14 * v})`;
  });
  function offsetIn(block: HTMLElement, node: Node, off: number): number {
    let n = 0;
    const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let cur: Node | null;
    while ((cur = w.nextNode())) {
      if (cur === node) return n + off;
      n += cur.textContent?.length ?? 0;
    }
    // the boundary is an element: count the text before its child at `off`
    if (node.nodeType === 1 && block.contains(node)) {
      const child = node.childNodes[off];
      let m = 0;
      const w2 = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      while ((cur = w2.nextNode())) {
        if (child && (child === cur || child.contains(cur))) return m;
        if (child && child.compareDocumentPosition(cur) & Node.DOCUMENT_POSITION_FOLLOWING) return m;
        m += cur.textContent?.length ?? 0;
      }
      return m;
    }
    return n;
  }
  function selection(): { a: { i: number; o: number }; b: { i: number; o: number }; text: string; rect: DOMRect } | null {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return null;
    const r = s.getRangeAt(0);
    const bk = (n: Node) => (n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest<HTMLElement>(".pg-text [data-i]") ?? null;
    let A = bk(r.startContainer);
    let B = bk(r.endContainer);
    if (!A || !B) return null;
    const ao = offsetIn(A, r.startContainer, r.startOffset);
    let bo = offsetIn(B, r.endContainer, r.endOffset);
    if (+A.dataset.i! > +B.dataset.i!) [A, B] = [B, A];
    if (bo === 0 && A !== B) {
      // a selection that ends at the very start of a block belongs to the one before
      const prev = blockEls[blockEls.indexOf(B) - 1];
      if (prev) {
        B = prev;
        bo = prev.textContent?.length ?? 0;
      }
    }
    const text = s.toString().replace(/\s+/g, " ").trim();
    if (!text) return null;
    return { a: { i: +A.dataset.i!, o: ao }, b: { i: +B.dataset.i!, o: bo }, text, rect: r.getBoundingClientRect() };
  }
  // a touch screen has a selection menu of its own; with a mouse there is none, and the card stays by the words
  const OWN_MENU = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const MENU = 84; // what that menu takes under a selection: the handle's ball, a gap, the menu, a gap
  const HEAD = 14; // the card's place from the frame's top, when it is at the head of the page
  function placeSel(rect?: DOMRect) {
    const fr = frame.getBoundingClientRect();
    let r = rect;
    if (!r) {
      if (selMode === "mark" && selMark) r = selMark.getBoundingClientRect();
      else {
        const s = window.getSelection();
        if (!s || !s.rangeCount) return;
        r = s.getRangeAt(0).getBoundingClientRect();
      }
    }
    const w = sel.offsetWidth;
    const floor = fr.height - (dockHidden ? 20 : dock.offsetHeight + 20);
    if (selMode === "new" && OWN_MENU) {
      // Marcos, 4 Dec (a bug): "The highlight has a conflict with the iOS text highlighting, it overlaps but not
      // always". A phone lays its own menu (Copy, Look Up, Translate) against the selection: over it, or under it
      // when the selection is too near the top, which a page cannot ask about. The card used to sit just under
      // the selection, where that menu goes in the second case. So on a touch screen it keeps away from both
      // places: at the foot of the page, over the dock, and at the head of the page only when the selection
      // reaches down to where it would sit.
      const hh = sel.offsetHeight || 46;
      const low = floor - hh;
      const below = low - (r.bottom - fr.top); // clear room under the selection, were the card at the foot
      const above = r.top - fr.top - (HEAD + hh); // and over it, were the card at the head
      const foot = below >= MENU || below >= above;
      sel.style.transformOrigin = foot ? "50% 100%" : "50% 0";
      sel.style.left = `${(fr.width - w) / 2}px`;
      sel.style.top = `${foot ? low : HEAD}px`;
      return;
    }
    let x = r.left + r.width / 2 - fr.left - w / 2;
    x = clamp(x, 10, fr.width - w - 10);
    let y = r.bottom - fr.top + 10;
    if (y + 52 > floor) y = r.top - fr.top - 58;
    y = clamp(y, 12, fr.height - 60);
    sel.style.transformOrigin = "";
    sel.style.left = `${x}px`;
    sel.style.top = `${y}px`;
  }
  /** The floating card, with these keys; `tag`, words at its left that say what was tapped. A key can come back
   *  `on` (drawn lit, as the ribbon key is when its page is marked). */
  function showSel(buttons: { html: string; label: string; on: () => void; lit?: boolean }[], rect?: DOMRect, tag = "") {
    sel.innerHTML = "";
    if (tag) sel.appendChild(h("span", "tag", tag));
    for (const b of buttons) {
      const el = h("button", b.lit ? "marked" : "", b.html);
      el.type = "button";
      el.setAttribute("aria-label", b.label);
      el.addEventListener("pointerdown", (e) => e.preventDefault()); // keep the selection
      el.onclick = (e) => {
        e.stopPropagation();
        b.on();
      };
      sel.appendChild(el);
    }
    sel.classList.add("on");
    placeSel(rect);
    if (!selOn) {
      selS.jump(0);
      selS.to(1, SPRINGS.lively);
    }
    selOn = true;
  }
  function hideSel() {
    if (!selOn) return;
    selOn = false;
    sel.classList.remove("on");
    selS.to(0, { stiffness: 600, damping: 40 });
    selMark = null;
  }
  let selT = 0;
  const onSelChange = () => {
    clearTimeout(selT);
    selT = window.setTimeout(() => {
      if (!book || readX.x > 0.5) return;
      const s = selection();
      if (!s) {
        if (selMode === "new") hideSel();
        return;
      }
      selMode = "new";
      showSel(
        [
          { html: ICON.hi, label: t().highlight, on: () => addHigh(s) },
          { html: ICON.qt, label: t().quote, on: () => (window.getSelection()?.removeAllRanges(), openQuote(s.text, unit!)) },
          { html: ICON.cp, label: t().copy, on: () => copy(s.text) },
        ],
        s.rect,
      );
    }, 180);
  };
  document.addEventListener("selectionchange", onSelChange);
  cleanups.push(() => document.removeEventListener("selectionchange", onSelChange));

  function copy(text: string) {
    const done = () => {
      say(t().copied);
      haptic.select();
    };
    window.getSelection()?.removeAllRanges();
    hideSel();
    try {
      navigator.clipboard.writeText(text).then(done, () => fallback());
    } catch {
      fallback();
    }
    function fallback() {
      const ta = h("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      ta.remove();
      done();
    }
  }

  /** A block's text nodes in order, each with where it starts in the block's characters. */
  function textsOf(el: HTMLElement) {
    const out: { node: Text; at: number }[] = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n = 0;
    let cur: Node | null;
    while ((cur = w.nextNode())) {
      out.push({ node: cur as Text, at: n });
      n += (cur as Text).length;
    }
    return out;
  }
  function wrapHigh(hh: High, fresh = false, els = blockEls) {
    for (const el of els) {
      const i = +el.dataset.i!;
      if (i < hh.a.i || i > hh.b.i) continue;
      const s = i === hh.a.i ? hh.a.o : 0;
      const e = i === hh.b.i ? hh.b.o : Infinity;
      for (const { node, at } of textsOf(el)) {
        const len = node.length;
        const from = Math.max(s - at, 0);
        const to = Math.min(e - at, len);
        if (to <= 0 || from >= len || from >= to) continue;
        let target = node;
        if (from > 0) target = target.splitText(from);
        if (to - from < target.length) target.splitText(to - from);
        const mk = h("mark");
        mk.dataset.h = hh.id;
        if (fresh) mk.className = "fresh";
        target.parentNode!.insertBefore(mk, target);
        mk.appendChild(target);
      }
    }
  }
  /** A unit's popular quotes (popular.ts), each put in one <u class="pop"> as its blocks are built: one element a
   *  quote, whatever italics it holds, so the wiggly line under it (hunny.css) runs unbroken. They are there
   *  whether or not they show: the Settings switch only draws the line or not. */
  function popsIn(u: Unit, els: HTMLElement[]) {
    if (!book) return;
    for (const q of pops.get(edKey(book)) ?? []) {
      if (q.u !== u.id) continue;
      const el = els.find((e) => +e.dataset.i! === q.i);
      if (!el) continue;
      const texts = textsOf(el);
      const from = texts.find((t) => q.a >= t.at && q.a < t.at + t.node.length);
      const to = texts.find((t) => q.b > t.at && q.b <= t.at + t.node.length);
      if (!from || !to) continue;
      const r = document.createRange();
      r.setStart(from.node, q.a - from.at);
      r.setEnd(to.node, q.b - to.at);
      // a quote that begins or ends with an italic takes the whole italic in
      for (let n: Node = from.node; q.a === from.at && n.parentNode !== el && n === n.parentNode!.firstChild; n = n.parentNode!) r.setStartBefore(n.parentNode!);
      for (let n: Node = to.node; q.b === to.at + to.node.length && n.parentNode !== el && n === n.parentNode!.lastChild; n = n.parentNode!) r.setEndAfter(n.parentNode!);
      try {
        r.surroundContents(h("u", "pop"));
      } catch {
        // it begins or ends halfway through an italic, so it cannot be one element: each run of its words is
        // marked instead, and the line starts again at each
        for (const { node, at } of texts) {
          const a = Math.max(q.a - at, 0);
          const b = Math.min(q.b - at, node.length);
          if (a >= b) continue;
          let target = node;
          if (a > 0) target = target.splitText(a);
          if (b - a < target.length) target.splitText(b - a);
          const u2 = h("u", "pop");
          target.parentNode!.insertBefore(u2, target);
          u2.appendChild(target);
        }
      }
    }
  }
  /** A unit's highlights, marked in its blocks as they are built. */
  function highsIn(u: Unit, els: HTMLElement[]) {
    if (!book) return;
    for (const hh of store.highs) if (hh.book === book.id && hh.lang === book.lang && hh.u === u.id) wrapHigh(hh, false, els);
  }
  function addHigh(s: NonNullable<ReturnType<typeof selection>>) {
    const hh: High = { id: uid(), book: book!.id, lang: book!.lang, u: unit!.id, a: s.a, b: s.b, text: s.text, t: Date.now() };
    store.highs.push(hh);
    save();
    window.getSelection()?.removeAllRanges();
    hideSel();
    wrapHigh(hh, true);
    staleSnaps();
    haptic.complete();
  }
  function removeHigh(id: string) {
    store.highs = store.highs.filter((x) => x.id !== id);
    save();
    page.querySelectorAll<HTMLElement>(`mark[data-h="${id}"]`).forEach((m) => {
      const p = m.parentNode!;
      while (m.firstChild) p.insertBefore(m.firstChild, m);
      m.remove();
      (p as HTMLElement).normalize?.();
    });
    staleSnaps();
    haptic.select();
  }
  // A popular quote, tapped (Marcos, 4 Dec: "Tapping a wiggle line should have a floating card like the one when we
  // select text that says popular highlight and the bookmark icon next to it"): the card says what the line is,
  // and its ribbon key bookmarks the quote's paragraph, or takes the bookmark away; the key fills while it is marked.
  function showPopMenu(pp: HTMLElement) {
    const blk = pp.closest<HTMLElement>("[data-i]");
    if (!book || !unit || !blk) return;
    const i = +blk.dataset.i!;
    const b = book;
    const u = unit;
    const markOf = () => store.marks.find((m) => m.book === b.id && m.u === u.id && m.i === i);
    selMode = "mark";
    selMark = pp;
    const key = {
      html: ICON.mark,
      label: t().markKey,
      lit: !!markOf(),
      on: () => {
        const m = markOf();
        if (m) {
          store.marks = store.marks.filter((x) => x !== m);
          haptic.select();
        } else {
          store.marks.push({ id: uid(), book: b.id, u: u.id, i, t: Date.now() });
          haptic.complete();
        }
        save();
        syncRibbon();
        sel.querySelector("button")?.classList.toggle("marked", !m);
      },
    };
    showSel([key], undefined, t().popHigh);
    haptic.select();
  }
  function showHighMenu(mk: HTMLElement) {
    const id = mk.dataset.h!;
    const hh = store.highs.find((x) => x.id === id);
    if (!hh) return;
    selMode = "mark";
    selMark = mk;
    showSel([
      { html: ICON.qt, label: t().quote, on: () => (hideSel(), openQuote(hh.text, unit!)) },
      { html: ICON.cp, label: t().copy, on: () => copy(hh.text) },
      { html: ICON.bin, label: t().remove, on: () => (hideSel(), removeHigh(id)) },
    ]);
    haptic.select();
  }

  // ---------- a quote as a picture ----------
  let qShape: "wide" | "square" = "square";
  function openQuote(text: string, u: Unit) {
    const b = book!;
    const cs = getComputedStyle(root);
    const face = FACES.find((f) => f.id === S.face)!.css;
    const spec = () => ({
      text,
      book: b.title,
      where: [u.kicker, u.title].filter(Boolean).join(" · "),
      author: b.author,
      face,
      display: '"Bodoni Moda"',
      ui: '"Inter"',
      theme: { bg: cs.getPropertyValue("--bg").trim(), ink: cs.getPropertyValue("--ink").trim(), mute: cs.getPropertyValue("--mute").trim(), accent: cs.getPropertyValue("--accent").trim() },
      shape: qShape,
    });
    let blob: Blob | null = null;
    const build = () => {
      const el = h("div", "pn");
      el.appendChild(h("div", "pn-h", `<span class="pn-t">${t().share}</span>`));
      const img = h("img", "qt-img");
      img.alt = text;
      img.style.aspectRatio = qShape === "wide" ? "16/9" : "1/1";
      const seg = segmented(
        [
          { v: "wide", html: t().wide },
          { v: "square", html: t().square },
        ],
        qShape,
        (v) => {
          qShape = v as typeof qShape;
          const from = img.getBoundingClientRect().height;
          img.style.aspectRatio = qShape === "wide" ? "16/9" : "1/1";
          const to = img.getBoundingClientRect().height;
          // the panel grows or shrinks with the picture, on a spring
          panelH.to(panelH.target + (to - from), SPRINGS.lively);
          if (paneEl) paneEl.style.height = `${panelH.target}px`;
          draw();
        },
      );
      seg.el.dataset.place = "1";
      seg.el.addEventListener("place", () => requestAnimationFrame(seg.place));
      const acts = h("div", "qt-acts");
      const share = h("button", "btn pri", t().shareBtn);
      const dl = h("button", "btn", t().save);
      acts.append(dl, share);
      const hint = h("p", "qt-hint", "");
      const sc = h("div", "sc");
      sc.append(img, seg.el, acts, hint);
      el.append(sc);
      const draw = async () => {
        const cv = await renderQuote(spec());
        blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
        img.src = cv.toDataURL("image/png");
      };
      draw();
      const file = () => (blob ? new File([blob], `hunny-quote.png`, { type: "image/png" }) : null);
      share.onclick = async () => {
        const f = file();
        try {
          if (f && navigator.canShare?.({ files: [f] })) {
            await navigator.share({ files: [f], title: b.title });
            haptic.complete();
            return;
          }
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
        save2();
      };
      const save2 = () => {
        try {
          const a = h("a");
          a.href = img.src;
          a.download = "hunny-quote.png";
          document.body.appendChild(a);
          a.click();
          a.remove();
        } catch {}
        hint.textContent = t().hold;
      };
      dl.onclick = save2;
      return el;
    };
    openPane("quote", build);
  }

  // ---------- the words, changed where they stand (a reader whose words can be changed: data.edit) ----------
  // Marcos, 14 Dec: "Don't make me tap edit. Have the page editable by default. Only if I change something then add
  // the revert button and a save button on the upper right." Every block of words on the page can be typed in as it
  // stands, each on its own (a paragraph stays one paragraph: Enter is a new line only in verse). The first change
  // brings two keys in at the frame's top right. Revert goes back a word at a time; held, it puts back everything
  // since the last save (Marcos, 14 Dec: "Revert does it by words not all at once. Unless it get long press and hold
  // then it reverts all to the previous save"). Save keeps the changes, into the book in hand and out to
  // `data.edit`, the place held. Words changed on a page that goes (another chapter, the shelf) are kept, so nothing
  // typed is lost. The keys stand in the frame's top right, a panel like the bar at its foot, with icons (Marcos,
  // 14 Dec: "Upper right, be sure to put it inside vvv. Also the buttons have to be rounded squares similar design of
  // the footer. Icons instead of words"). A phone's keyboard slides the page up under whatever stands above it, the
  // frame's top with it (Marcos, 14 Dec, a screenshot: "Save button doesn't appear yet"): the keys stand at the top
  // right of the part of the frame still in sight (`placeKeys`).
  const edKeysEl = h("div", "ed-keys");
  edKeysEl.innerHTML = `<button type="button" class="ed-no">${ICON.undo}</button><button type="button" class="ed-ok">${ICON.tick}</button>`;
  const edNo = edKeysEl.querySelector<HTMLElement>(".ed-no")!;
  const edOk = edKeysEl.querySelector<HTMLElement>(".ed-ok")!;
  edNo.setAttribute("aria-label", t().revert);
  edOk.setAttribute("aria-label", t().save);
  if (data.edit) frame.appendChild(edKeysEl);
  const blockOf = (n: EventTarget | null) => (n instanceof HTMLElement ? n.closest<HTMLElement>(".pg-text [data-i]") : null);
  // a block once touched keeps the words it had until they are kept or put back; the keys show while any differs
  const edKeys = () => {
    edKeysEl.classList.toggle("on", [...dirty].some(([el, d]) => toMd(el.innerHTML) !== toMd(d.was)));
    placeKeys();
  };
  // ---- the top right of the frame in sight ----
  // A keyboard that slides the page takes the frame's top out of sight; the frame stays whole, its top drawn again
  // below the cut (watchVvvCut, the vvv rule; `frameCut` below), and the keys stand in its new top right. Until the
  // cut has ever been seen, when a touch keyboard came up and the frame did not shrink for it, the keys stand just
  // above the line being typed, which the phone keeps in sight.
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  let slid = false;
  let keysY = 8;
  /** a finger is on one of the keys: they stand still under it */
  let keysHeld = () => false;
  function placeKeys() {
    if (keysHeld()) return;
    let y = 8;
    if (cutNow > 0) y = 8 + cutNow + satNow + GUTTER;
    else if (slid && !cutSeen && isEd(document.activeElement)) {
      const fr = frame.getBoundingClientRect();
      const sl = window.getSelection();
      const r = sl && sl.rangeCount ? (sl.getRangeAt(0).getClientRects()[0] ?? (document.activeElement as HTMLElement).getBoundingClientRect()) : null;
      if (r) y = r.top - fr.top - 56 - 8;
    }
    y = Math.round(Math.min(Math.max(8, y), frame.clientHeight - 64));
    if (y === keysY) return;
    keysY = y;
    edKeysEl.style.setProperty("--ky", `${y}px`);
  }
  // ---- the line being typed, above the keyboard ----
  // The phone would slide the page to show it; the frame is held still instead (holdVvv), so the words scroll it into
  // what the keyboard leaves, with room to spare under it. In Pages the page stays as it is (Scroll is the way of
  // reading of a book whose words can be changed).
  let caretF = 0;
  function keepCaret() {
    cancelAnimationFrame(caretF);
    caretF = requestAnimationFrame(() => {
      const v = window.visualViewport;
      if (!kbNow || !v || S.mode === "pages" || !isEd(document.activeElement)) return;
      const sl = window.getSelection();
      const r = sl && sl.rangeCount ? (sl.getRangeAt(0).getClientRects()[0] ?? (document.activeElement as HTMLElement).getBoundingClientRect()) : null;
      if (!r) return;
      const fr = frame.getBoundingClientRect();
      const seen = v.height - (fr.top - root.getBoundingClientRect().top); // the frame's height above the keyboard
      const ROOM = 32;
      const below = r.bottom - fr.top - (seen - ROOM);
      if (below > 0) scroller.scrollTop += below;
      else if (r.top - fr.top < 8) scroller.scrollTop -= 8 - (r.top - fr.top);
    });
  }
  cleanups.push(() => cancelAnimationFrame(caretF));
  // ---- Revert a word at a time: the words of a block as they were before each word typed or taken away ----
  type Step = { el: HTMLElement; html: string; at: number };
  const steps: Step[] = [];
  let lastEl: HTMLElement | null = null;
  let lastKind = "";
  let lastDel = "";
  /** the caret, as the count of the block's characters before it (-1: not in the block) */
  const caretIn = (el: HTMLElement) => {
    const sl = window.getSelection();
    if (!sl || !sl.rangeCount) return -1;
    const r = sl.getRangeAt(0);
    if (!el.contains(r.startContainer)) return -1;
    const pre = document.createRange();
    pre.selectNodeContents(el);
    pre.setEnd(r.startContainer, r.startOffset);
    return pre.toString().length;
  };
  const caretTo = (el: HTMLElement, n: number) => {
    const sl = window.getSelection();
    if (!sl || n < 0) return;
    const r = document.createRange();
    const ts = textsOf(el);
    const hit = ts.find((x) => n <= x.at + x.node.length) ?? ts[ts.length - 1];
    if (hit) r.setStart(hit.node, Math.min(Math.max(0, n - hit.at), hit.node.length));
    else r.selectNodeContents(el);
    r.collapse(true);
    sl.removeAllRanges();
    sl.addRange(r);
  };
  /** Before a change to a block: a step is kept where a word ends (a space typed after a letter), where a word has
   *  been taken away (a space reached after letters), and wherever the typing changes block or kind. */
  function stepBefore(el: HTMLElement, e: InputEvent) {
    const kind = e.inputType.startsWith("delete") ? "d" : "i";
    const sl = window.getSelection();
    const r = sl && sl.rangeCount ? sl.getRangeAt(0) : null;
    const pre = document.createRange();
    pre.selectNodeContents(el);
    if (r && el.contains(r.startContainer)) pre.setEnd(r.startContainer, r.startOffset);
    const before = pre.toString();
    const last = before.slice(-1);
    let step = el !== lastEl || kind !== lastKind || (!!r && !r.collapsed) || e.inputType !== "insertText" && kind === "i";
    if (!step && kind === "i") step = /^\s/.test(e.data ?? "") && /\S/.test(last);
    if (!step && kind === "d") step = /\s/.test(last) && /\S/.test(lastDel);
    if (kind === "d") lastDel = last;
    lastEl = el;
    lastKind = kind;
    if (step && steps[steps.length - 1]?.html !== el.innerHTML) steps.push({ el, html: el.innerHTML, at: caretIn(el) });
  }
  function undoStep() {
    while (steps.length) {
      const st = steps.pop()!;
      if (!st.el.isConnected || st.el.innerHTML === st.html) continue;
      st.el.innerHTML = st.html;
      if (document.activeElement === st.el) caretTo(st.el, st.at);
      lastEl = null;
      haptic.select();
      edKeys();
      clearTimeout(edT);
      edT = window.setTimeout(edFlow, 500);
      return;
    }
    // nothing kept to step back through (words typed before this way of reverting): all of them, then
    revertEdits();
  }
  /** Whether the book in hand is one whose words can be changed: a reader that takes changes (`data.edit`), and a
   *  book that is marked so (book.json `edit`; Hobbitaciones alone on magi0s, Marcos, 14 Dec: "being the only one
   *  with the feature to be edited"). */
  const canEdit = () => !!data.edit && !!book && !!data.shelf.find((x) => x.id === book!.id)?.edit;
  function editable() {
    if (!canEdit()) return;
    for (const el of blockEls) {
      if (el.matches("figure") || el.querySelector(".ink")) continue;
      el.contentEditable = "true";
      el.spellcheck = true;
    }
  }
  /** After a pause in the typing, in pages: the pages laid again from the same start, and turned to the caret when
   *  the words it is in have gone over. */
  function edFlow() {
    if (!unit || S.mode !== "pages" || !edKeysEl.classList.contains("on")) return;
    relayout(capture());
    const sl = window.getSelection();
    if (!sl || !sl.rangeCount) return;
    const r = sl.getRangeAt(0).getClientRects()[0] ?? sl.anchorNode?.parentElement?.getBoundingClientRect();
    if (!r) return;
    const n = pageAt(r.top + r.height / 2 - pageTop());
    if (n !== pn) setPage(n);
    placeKeys();
  }
  function keepEdits(lay = true) {
    if (!dirty.size) return;
    clearTimeout(edT);
    const at = lay ? capture() : null;
    let n = 0;
    for (const [el, d] of dirty) {
      const i = +el.dataset.i!;
      const blk = d.u.blocks.find((x) => x.i === i);
      if (!blk) continue;
      const was = toMd(d.was).trim();
      let md = toMd(el.innerHTML).replace(/[ \t]+/g, " ").trim();
      md = blk.k === "v" ? md.replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n") : md.replace(/\s+/g, " ");
      if (md === was) {
        el.innerHTML = d.was;
        continue;
      }
      blk.html = toHtml(md, blk.k);
      // kept first, drawn after: nothing in the drawing (a highlight over words that are not there now) can keep a
      // change from being kept (Marcos, 18 Dec: "the save check button on hobbitaciones is not letting me save")
      const k = `${d.b.id}:${d.b.lang}:${d.u.id}:${i}`;
      if (data.edits) data.edits[k] = { md, was: data.edits[k]?.was ?? was };
      data.edit!({ book: d.b.id, lang: d.b.lang, u: d.u.id, i, k: blk.k, md, was });
      n++;
      if (el.isConnected) {
        el.innerHTML = blk.html;
        try {
          for (const hh of store.highs) if (hh.book === d.b.id && hh.lang === d.b.lang && hh.u === d.u.id && hh.a.i <= i && hh.b.i >= i) wrapHigh(hh, false, [el]);
        } catch {
          /* a highlight that no longer fits its words: the words are kept all the same */
        }
      }
    }
    dirty.clear();
    steps.length = 0;
    lastEl = null;
    edKeys();
    if (n) say(t().saved);
    if (!lay) return;
    if (isEd(document.activeElement)) (document.activeElement as HTMLElement).blur();
    try {
      relayout(at);
    } catch {
      /* kept already; laid again with the next change */
    }
    haptic.select();
  }
  function revertEdits() {
    clearTimeout(edT);
    const at = capture();
    for (const [el, d] of dirty) el.innerHTML = d.was;
    dirty.clear();
    steps.length = 0;
    lastEl = null;
    edKeys();
    if (isEd(document.activeElement)) (document.activeElement as HTMLElement).blur();
    relayout(at);
    haptic.select();
  }
  if (data.edit) {
    // The keys are pressed by where the finger lands on them, not by the tap the phone makes of it (Marcos, 14 Dec:
    // "The save button is not registering when tapped"). With the keyboard up the phone slides the page and draws the
    // frame again below the cut, and a tap on a key could come out as a tap in the words under it: the caret moved and
    // nothing was kept. A touch that starts on a key, by the key's own place on the screen, is the key's: the phone's
    // tap is held back (the caret stays where it is, no click goes on to the words) and the key acts when the finger
    // lets go on it. The keys stand still while a finger is on them. A mouse and the keyboard press them as buttons.
    const KEY_SLACK = 6; // px past a key's edge that still land on it
    const LET_GO = 24; // px past it the finger may slide and still press it
    const keyAt = (x: number, y: number, slack: number) => {
      if (!edKeysEl.classList.contains("on") || !edKeysEl.isConnected) return null;
      for (const k of [edNo, edOk]) {
        const r = k.getBoundingClientRect();
        if (r.width && x >= r.left - slack && x <= r.right + slack && y >= r.top - slack && y <= r.bottom + slack) return k;
      }
      return null;
    };
    // Revert: a tap goes back a word; held, it fills from its left, and full it puts back all since the last save
    let holdT = 0;
    let held = false;
    let pressed: HTMLElement | null = null;
    const HOLD = 650;
    const press = (k: HTMLElement) => {
      pressed = k;
      held = false;
      k.classList.add("down");
      if (k !== edNo) return;
      edNo.classList.add("hold");
      holdT = window.setTimeout(() => {
        held = true;
        edNo.classList.remove("hold");
        revertEdits();
      }, HOLD);
    };
    const letGo = (tap: boolean) => {
      const k = pressed;
      pressed = null;
      clearTimeout(holdT);
      edNo.classList.remove("hold");
      edNo.classList.remove("down");
      edOk.classList.remove("down");
      if (!k || !tap || held) return void (held = false);
      if (k === edOk) keepEdits();
      else undoStep();
      placeKeys();
    };
    keysHeld = () => !!pressed;
    let touchId = -1;
    let lastTouch = 0;
    const keysAc = new AbortController();
    cleanups.push(() => keysAc.abort());
    document.addEventListener(
      "touchstart",
      (e) => {
        // a press whose touch never said it ended (the phone can take a touch for itself and say nothing): it is over,
        // or no key could be pressed again until the app was opened anew
        if (pressed && touchId >= 0 && ![...e.touches].some((x) => x.identifier === touchId)) {
          touchId = -1;
          letGo(false);
        }
        if (pressed || e.touches.length > 1) return;
        const t0 = e.changedTouches[0];
        const k = keyAt(t0.clientX, t0.clientY, KEY_SLACK);
        if (!k) return;
        e.preventDefault();
        e.stopPropagation();
        touchId = t0.identifier;
        press(k);
      },
      { capture: true, passive: false, signal: keysAc.signal },
    );
    document.addEventListener(
      "touchend",
      (e) => {
        if (touchId < 0) return;
        const t1 = [...e.changedTouches].find((x) => x.identifier === touchId);
        if (!t1) return;
        e.preventDefault();
        e.stopPropagation();
        touchId = -1;
        lastTouch = Date.now();
        const k = pressed;
        const r = k?.getBoundingClientRect();
        letGo(!!r && t1.clientX >= r.left - LET_GO && t1.clientX <= r.right + LET_GO && t1.clientY >= r.top - LET_GO && t1.clientY <= r.bottom + LET_GO);
      },
      { capture: true, passive: false, signal: keysAc.signal },
    );
    document.addEventListener(
      "touchcancel",
      () => {
        if (touchId < 0) return;
        touchId = -1;
        letGo(false);
      },
      { capture: true, signal: keysAc.signal },
    );
    // a mouse (or a pen without touches): the keys keep the caret where it is until they are let go
    edKeysEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (e.pointerType === "touch" || pressed) return;
      const k = (e.target as HTMLElement).closest<HTMLElement>(".ed-no, .ed-ok");
      if (!k) return;
      press(k);
      try {
        edKeysEl.setPointerCapture(e.pointerId);
      } catch {}
    });
    edKeysEl.addEventListener("pointerup", (e) => {
      if (e.pointerType === "touch") {
        // the touch's own end is the one that presses; if it has not come a moment after the pointer's, the pointer
        // presses instead, so a key under a finger always answers
        const at = Date.now();
        const k = keyAt(e.clientX, e.clientY, LET_GO);
        window.setTimeout(() => {
          if (lastTouch >= at - 20 || !k) return;
          touchId = -1;
          if (pressed) letGo(true);
          else {
            lastTouch = Date.now();
            if (k === edOk) keepEdits();
            else undoStep();
            placeKeys();
          }
        }, 160);
        return;
      }
      if (!pressed) return;
      letGo(!!keyAt(e.clientX, e.clientY, LET_GO));
    });
    edKeysEl.addEventListener("pointercancel", (e) => {
      if (e.pointerType !== "touch" && pressed) letGo(false);
    });
    edNo.addEventListener("contextmenu", (e) => e.preventDefault());
    edOk.addEventListener("contextmenu", (e) => e.preventDefault());
    // a click with no press behind it: the keyboard's Enter or Space on a key (a touch's own click is held back)
    const keyClick = (k: HTMLElement) => (e: MouseEvent) => {
      if (e.detail !== 0 || Date.now() - lastTouch < 800) return;
      if (k === edOk) keepEdits();
      else undoStep();
    };
    edNo.onclick = keyClick(edNo);
    edOk.onclick = keyClick(edOk);
    // a tap that brings the keyboard up over the line it lands on scrolls the words up first, so the phone slides
    // nothing and the frame has nothing to put back (components/vvv/measure.ts, calmTaps; Marcos, 18 Dec: "Pulling up
    // the keyboard makes the vvv flicker"). The words make room under them for the keyboard before it comes; if none
    // comes (a keyboard of keys), the room goes again.
    let roomT = 0;
    cleanups.push(
      calmTaps(page, scroller, (px) => {
        if (S.mode === "pages") return false;
        clearTimeout(roomT);
        root.style.setProperty("--kb", `${px}px`);
        roomT = window.setTimeout(() => {
          if (!kbNow) root.style.setProperty("--kb", "0px");
        }, KB_SETTLE + 300);
      }),
      () => clearTimeout(roomT),
    );
    let tall = 0;
    page.addEventListener("focusin", (e) => {
      if (!isEd(e.target)) return;
      tall = window.innerHeight;
      const vh = window.visualViewport?.height ?? tall;
      window.setTimeout(() => {
        slid = coarse && isEd(document.activeElement) && window.innerHeight > tall - 40 && (window.visualViewport?.height ?? tall) > vh - 40;
        placeKeys();
      }, 650);
    });
    page.addEventListener("focusout", () => {
      window.setTimeout(() => {
        if (isEd(document.activeElement)) return;
        slid = false;
        placeKeys();
      }, 0);
    });
    document.addEventListener("selectionchange", () => {
      if (slid && !cutSeen && isEd(document.activeElement)) placeKeys();
      if (kbNow) keepCaret();
    });
    const touched = (el: HTMLElement) => {
      if (!dirty.has(el) && book && unit) dirty.set(el, { was: el.innerHTML, b: book, u: unit });
    };
    const lineBreak = () => {
      const sl = window.getSelection();
      if (!sl || !sl.rangeCount) return;
      const r = sl.getRangeAt(0);
      r.deleteContents();
      const br = document.createElement("br");
      r.insertNode(br);
      // a line broken at the very end needs a second break to show
      if (!br.nextSibling || (br.nextSibling.nodeType === 3 && !br.nextSibling.textContent)) br.after(document.createElement("br"));
      r.setStartAfter(br);
      r.collapse(true);
      sl.removeAllRanges();
      sl.addRange(r);
    };
    const changedNow = () => {
      edKeys();
      clearTimeout(edT);
      edT = window.setTimeout(edFlow, 500);
    };
    page.addEventListener("beforeinput", (e) => {
      const el = blockOf(e.target);
      if (!el || !el.isContentEditable) return;
      touched(el);
      stepBefore(el, e);
      if (e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") {
        e.preventDefault();
        if (el.classList.contains("v")) {
          lineBreak();
          changedNow();
        }
      }
      // no formatting by the keyboard's shortcuts: the words are written in markdown, and only bold and italics are
      // kept (typed as ** and *)
      else if (e.inputType.startsWith("format")) e.preventDefault();
    });
    page.addEventListener("input", (e) => {
      const el = blockOf(e.target);
      if (el && dirty.has(el)) changedNow();
    });
    page.addEventListener("paste", (e) => {
      const el = blockOf(e.target);
      if (!el || !el.isContentEditable) return;
      e.preventDefault();
      const txt = (e.clipboardData?.getData("text/plain") ?? "").replace(/\r/g, "").replace(/\s*\n\s*/g, " ");
      touched(el);
      if (steps[steps.length - 1]?.html !== el.innerHTML) steps.push({ el, html: el.innerHTML, at: caretIn(el) });
      lastEl = null;
      document.execCommand("insertText", false, txt);
    });
    page.addEventListener("drop", (e) => {
      if (blockOf(e.target)?.isContentEditable) e.preventDefault();
    });
  }

  // ---------- pictures: the drawing itself flies up to fill the page, and home again ----------
  let flying = false;
  function openPicture(fig: HTMLElement) {
    const box = fig.querySelector(".box") as HTMLElement;
    const ink = box.querySelector(".ink") as HTMLElement;
    if (!ink || flying || ink.classList.contains("wait")) return; // a drawing that is not there yet has nothing to fly
    flying = true;
    hideSel();
    const fr = frame.getBoundingClientRect();
    const r0 = box.getBoundingClientRect();
    const isMap = !!fig.dataset.map;
    const aw = +fig.dataset.w!;
    const ah = +fig.dataset.h!;
    // the open size: as big as fits, a margin round it
    const m = isMap ? 10 : 28;
    const k = Math.min((fr.width - 2 * m) / aw, (fr.height - 2 * m - 40) / ah);
    const tw = aw * k;
    const th = ah * k;
    const tx = (fr.width - tw) / 2;
    const ty = (fr.height - th) / 2 - 10;
    // carry the element: same node, now in the flight layer
    box.style.height = `${r0.height}px`;
    const own = ink.getAttribute("style") ?? ""; // it carries its drawing (--src): put back as it was
    fly.appendChild(ink);
    ink.style.left = "0";
    ink.style.top = "0";
    ink.style.transformOrigin = "0 0";
    const cap = h("div", "fly-cap", isMap ? t().tapMap : "");
    fly.appendChild(cap);
    fly.classList.add("on");
    const home = () => {
      const r = box.getBoundingClientRect();
      return { x: r.left - fr.left, y: r.top - fr.top, s: r.width / tw };
    };
    let z = 1;
    let px = 0;
    let py = 0;
    let drag = 0; // a pull to close, in px
    let dragX = 0;
    const paint = () => {
      const hm = home();
      const p = op.x;
      const s = lerp(hm.s, 1, p) * z * (1 - Math.min(0.25, Math.abs(drag) / 1600 + dragX / 1600));
      const x = lerp(hm.x, tx, p) + px * p + dragX;
      const y = lerp(hm.y, ty, p) + py * p + drag;
      ink.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`;
      const fade = p * (1 - Math.min(1, (Math.abs(drag) + dragX) / 400));
      fly.style.opacity = `${fade}`;
      cap.style.opacity = `${clamp(p * 2 - 1, 0, 1) * (z > 1.05 ? 0 : 1)}`;
    };
    // the drawing is laid out at its open size and scaled; the box keeps its place in the text
    ink.style.width = `${tw}px`;
    ink.style.height = `${th}px`;
    const op = new Spring(0, paint);
    op.to(1, { stiffness: 170, damping: 21 });
    haptic.select();

    const ptrs = new Map<number, { x: number; y: number }>();
    let start: { d: number; z: number; mx: number; my: number; px: number; py: number } | null = null;
    let one: { x: number; y: number; px: number; py: number; lock: "" | "y" | "x" | "pan" } | null = null;
    let lastTap = 0;
    const tr = new Tracker();
    const zs = new Spring(1, (v) => {
      z = v;
      paint();
    });
    const pxs = new Spring(0, (v) => {
      px = v;
      paint();
    });
    const pys = new Spring(0, (v) => {
      py = v;
      paint();
    });
    const ds = new Spring(0, (v) => {
      drag = v;
      paint();
    });
    const dxs = new Spring(0, (v) => {
      dragX = v;
      paint();
    });
    const bound = () => {
      // keep the zoomed drawing covering what it can
      const mx = Math.max(0, (tw * z - fr.width) / 2 + 20);
      const my = Math.max(0, (th * z - fr.height) / 2 + 20);
      const cx = -(tw * (z - 1)) / 2;
      const cy = -(th * (z - 1)) / 2;
      pxs.to(clamp(px, cx - mx, cx + mx), SPRINGS.snappy);
      pys.to(clamp(py, cy - my, cy + my), SPRINGS.snappy);
    };
    const zoomAt = (nz: number, fx: number, fy: number) => {
      // keep the point under the finger still: it sits at (fx, fy) in the frame
      const ox = tx + px;
      const oy = ty + py;
      const lx = (fx - ox) / z;
      const ly = (fy - oy) / z;
      px = fx - tx - lx * nz;
      py = fy - ty - ly * nz;
      z = nz;
    };
    const close = (vy = 0) => {
      fly.removeEventListener("pointerdown", down);
      fly.removeEventListener("pointermove", move);
      fly.removeEventListener("pointerup", up);
      fly.removeEventListener("pointercancel", up);
      fly.classList.remove("on");
      zs.to(1, SPRINGS.snappy);
      pxs.to(0, SPRINGS.snappy);
      pys.to(0, SPRINGS.snappy);
      ds.to(0, SPRINGS.snappy);
      dxs.to(0, SPRINGS.snappy);
      op.to(0, { stiffness: 210, damping: 25, velocity: -Math.abs(vy) }, () => {
        box.appendChild(ink);
        ink.setAttribute("style", own);
        box.style.height = "";
        fly.style.opacity = "0";
        cap.remove();
        flying = false;
      });
    };
    const down = (e: PointerEvent) => {
      ptrs.set(e.pointerId, { x: e.clientX - fr.left, y: e.clientY - fr.top });
      try {
        fly.setPointerCapture(e.pointerId);
      } catch {}
      tr.reset();
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        start = { d: Math.hypot(a.x - b.x, a.y - b.y), z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, px, py };
        one = null;
        [zs, pxs, pys].forEach((s) => s.stop());
      } else if (ptrs.size === 1) {
        one = { x: e.clientX - fr.left, y: e.clientY - fr.top, px, py, lock: "" };
      }
    };
    const move = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return;
      const p = { x: e.clientX - fr.left, y: e.clientY - fr.top };
      ptrs.set(e.pointerId, p);
      if (ptrs.size === 2 && start) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        let nz = (start.z * d) / start.d;
        nz = nz < 1 ? 1 - rubber(1 - nz, 0.4) : nz > 5 ? 5 + rubber(nz - 5, 1) : nz;
        px = start.px;
        py = start.py;
        z = start.z;
        zoomAt(nz, start.mx, start.my);
        px += mx - start.mx;
        py += my - start.my;
        paint();
        return;
      }
      if (!one) return;
      const dx = p.x - one.x;
      const dy = p.y - one.y;
      if (!one.lock) {
        if (Math.hypot(dx, dy) < 8) return;
        one.lock = z > 1.05 ? "pan" : Math.abs(dy) > Math.abs(dx) ? "y" : dx > 0 ? "x" : "pan";
        if (one.lock === "pan" && z <= 1.05) one.lock = "y";
      }
      tr.add(p.x, p.y);
      if (one.lock === "pan") {
        pxs.jump(one.px + dx);
        pys.jump(one.py + dy);
      } else if (one.lock === "y") ds.jump(dy);
      else dxs.jump(Math.max(0, dx));
    };
    const up = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      if (start && ptrs.size < 2) {
        start = null;
        if (z < 1) {
          zs.to(1, SPRINGS.lively);
          pxs.to(0, SPRINGS.lively);
          pys.to(0, SPRINGS.lively);
        } else if (z > 5) {
          zs.to(5, SPRINGS.lively);
        }
        setTimeout(bound, 10);
        const rest = [...ptrs.entries()][0];
        one = rest ? { x: rest[1].x, y: rest[1].y, px, py, lock: "pan" } : null;
        return;
      }
      if (!one) return;
      const v = tr.velocity();
      const o = one;
      one = null;
      if (!o.lock) {
        // a tap: double tap zooms (in at the tap, out to fit), a single tap on a plain drawing closes it
        const now = performance.now();
        if (now - lastTap < 300) {
          lastTap = 0;
          clearTimeout(tapT);
          const nz = z > 1.05 ? 1 : 2.6;
          const fx = o.x;
          const fy = o.y;
          const z0 = z;
          const px0 = px;
          const py0 = py;
          zoomAt(nz, fx, fy);
          const ptx = nz === 1 ? 0 : px;
          const pty = nz === 1 ? 0 : py;
          z = z0;
          px = px0;
          py = py0;
          zs.to(nz, SPRINGS.soft);
          pxs.to(ptx, SPRINGS.soft);
          pys.to(pty, SPRINGS.soft, bound);
          haptic.select();
        } else {
          lastTap = now;
          tapT = window.setTimeout(() => {
            if (z <= 1.05) close();
          }, 300);
        }
        return;
      }
      if (o.lock === "pan") {
        pxs.to(px + v.x * 140, { ...SPRINGS.settle });
        pys.to(py + v.y * 140, { ...SPRINGS.settle }, bound);
        setTimeout(bound, 260);
      } else if (o.lock === "y") {
        if (Math.abs(drag) > 110 || Math.abs(v.y) > 0.6) close(v.y * 1000);
        else ds.to(0, SPRINGS.lively);
      } else {
        if (dragX > fr.width * 0.3 || v.x > 0.5) close(v.x * 1000);
        else dxs.to(0, SPRINGS.lively);
      }
    };
    let tapT = 0;
    fly.addEventListener("pointerdown", down);
    fly.addEventListener("pointermove", move);
    fly.addEventListener("pointerup", up);
    fly.addEventListener("pointercancel", up);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && flying) {
        close();
        window.removeEventListener("keydown", esc);
      }
    };
    window.addEventListener("keydown", esc);
  }

  // ---------- changes: the version's list, newest first ----------
  // Claude's line is the output; a tap unfolds what Marcos said above it, in grey. The sheet closes like every
  // overlay: a pull down from its top, a slide to the right, a push on past its end, Escape, or the key at its foot.
  type LogEntry = { v: string; date: string; out: string; input: string; bug: boolean };
  function parseLog(md: string): LogEntry[] {
    const out: LogEntry[] = [];
    const parts = md.split(/^## (?=\d+\.\d+\.\d+ · )/m).slice(1);
    for (const p of parts) {
      const m = /^(\d+\.\d+\.\d+) · (.+)$/m.exec(p);
      if (!m) continue;
      const line = /\*\*Claude:\*\*\s*(.+)/.exec(p)?.[1] ?? "";
      const bug = /^- \*\*(?:Bug fix|Bicho arreglado)\.\*\*\s*(.+)$/m.exec(p);
      const ask = /^(?:Asked by|Lo pidió) Marcos,?\s*(.+)$/m.exec(p);
      out.push({ v: m[1], date: m[2].trim(), out: line, input: (bug?.[1] ?? ask?.[1] ?? "").trim(), bug: !!bug });
    }
    return out;
  }
  const logEl = h("div", "hb-log");
  const logSc = h("div", "lg-sc");
  const logList = h("div", "lg-list");
  const logFoot = h("div", "lg-foot");
  const logClose = h("button", "lg-close");
  logClose.type = "button";
  logFoot.appendChild(logClose);
  logSc.appendChild(logList);
  logEl.append(logSc, logFoot);
  frame.appendChild(logEl);
  let logOpen = false;
  let logText: string | null = data.changelog ?? null;
  let lx = 0;
  let ly = 1; // 0 open, 1 below the frame
  const paintLog = () => {
    const H = frame.clientHeight;
    logEl.style.transform = `translate3d(${lx}px, ${ly * H}px, 0)`;
    logEl.style.visibility = ly >= 0.999 && lx === 0 ? "hidden" : "visible";
    shade.style.opacity = `${Math.max(0, 0.5 * (1 - ly) * (1 - Math.min(1, lx / W())))}`;
  };
  const logYS = new Spring(1, (v) => ((ly = v), paintLog()));
  const logXS = new Spring(0, (v) => ((lx = v), paintLog()));
  paintLog();
  function fillLog() {
    logClose.textContent = t().close;
    logList.innerHTML = "";
    logList.appendChild(h("div", "lg-h", `<span class="pn-t">${t().changes}</span><span class="lg-v">Hunny ${data.version ?? ""}</span>`));
    const items = parseLog(logText ?? "");
    items.forEach((e, n) => {
      const it = h("div", "lg-it");
      it.innerHTML = `<div class="lg-k">${e.v}${n === 0 ? `<small>${e.date}</small>` : ""}</div>`;
      const body = h("button", "lg-b");
      body.type = "button";
      const inp = h("div", "lg-in");
      inp.innerHTML = e.input ? `<span class="lg-who">${e.bug ? t().bug : t().asked}</span>${esc(e.input)}` : "";
      const o = h("div", "lg-out", esc(e.out));
      body.append(inp, o);
      if (e.input) {
        body.onclick = () => {
          const open = !it.classList.contains("open");
          const from = body.offsetHeight;
          it.classList.toggle("open", open);
          const to = body.offsetHeight;
          // the line is pushed down as the words come in above it, on a spring
          const sp = new Spring(from, (x) => (body.style.height = `${x}px`));
          sp.to(to, SPRINGS.soft, () => (body.style.height = ""));
          haptic.select();
        };
      } else body.disabled = true;
      it.appendChild(body);
      logList.appendChild(it);
    });
  }
  async function openLog() {
    if (logOpen) return;
    if (logText === null && data.logUrl) {
      try {
        logText = await (await fetch(data.logUrl)).text();
      } catch {
        return say("Offline");
      }
    }
    logOpen = true;
    fillLog();
    logSc.scrollTop = 0;
    logXS.jump(0);
    logEl.style.pointerEvents = "auto";
    logYS.to(0, SPRINGS.settle);
    haptic.select();
  }
  function closeLog(vy = 0, vx = 0) {
    if (!logOpen) return;
    logOpen = false;
    logEl.style.pointerEvents = "none";
    if (vx > 0 || lx > 0) logXS.to(W(), { ...SPRINGS.settle, velocity: vx * 1000 }, () => (logYS.jump(1), logXS.jump(0)));
    else logYS.to(1, { ...SPRINGS.settle, velocity: (vy * 1000) / frame.clientHeight });
  }
  logClose.onclick = () => closeLog();
  {
    // one finger: down from the top, right from anywhere, or up past the end
    let sx = 0, sy = 0, mode: "" | "down" | "right" | "past" | "no" = "", atTop = false, atEnd = false;
    const tr = new Tracker();
    const H = () => frame.clientHeight;
    logEl.addEventListener("touchstart", (e) => {
      const p = e.touches[0];
      sx = p.clientX; sy = p.clientY; mode = "";
      atTop = logSc.scrollTop <= 0;
      atEnd = logSc.scrollTop + logSc.clientHeight >= logSc.scrollHeight - 1;
      tr.reset(); tr.add(sx, sy);
    }, { passive: true });
    logEl.addEventListener("touchmove", (e) => {
      if (e.touches.length > 1) return;
      const p = e.touches[0];
      const dx = p.clientX - sx, dy = p.clientY - sy;
      tr.add(p.clientX, p.clientY);
      if (!mode) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.2) mode = "right";
        else if (dy > 0 && atTop && Math.abs(dy) > Math.abs(dx)) mode = "down";
        else if (dy < 0 && atEnd && Math.abs(dy) > Math.abs(dx)) mode = "past";
        else mode = "no";
      }
      if (mode === "no") return;
      e.preventDefault();
      if (mode === "right") logXS.jump(Math.max(0, dx));
      else if (mode === "down") logYS.jump(Math.max(0, dy) / H());
      else logSc.style.transform = `translateY(${-rubber(Math.max(0, -dy), 120)}px)`;
    }, { passive: false });
    const end = (e: TouchEvent) => {
      const v = tr.velocity();
      const p = e.changedTouches[0];
      const dx = p.clientX - sx, dy = p.clientY - sy;
      if (mode === "right") {
        if (dx > W() * 0.34 || v.x > 0.5) closeLog(0, Math.max(v.x, 0.3));
        else logXS.to(0, { ...SPRINGS.snappy, velocity: v.x * 1000 });
      } else if (mode === "down") {
        if (dy > H() * 0.22 || v.y > 0.5) closeLog(Math.max(v.y, 0.3));
        else logYS.to(0, { ...SPRINGS.snappy, velocity: (v.y * 1000) / H() });
      } else if (mode === "past") {
        const pulled = rubber(Math.max(0, -dy), 120);
        const sc = new Spring(-pulled, (y) => (logSc.style.transform = y ? `translateY(${y}px)` : ""));
        sc.to(0, SPRINGS.snappy);
        if (pulled > 72) closeLog();
      }
      mode = "";
    };
    logEl.addEventListener("touchend", end);
    logEl.addEventListener("touchcancel", end);
  }

  // ---------- keys ----------
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || flying) return;
    if (isEd(e.target)) return void (e.target as HTMLElement).blur(); // out of the words, not out of the book
    if (logOpen) return closeLog();
    if (selOn) return hideSel();
    if (paneId) return closePane();
    if (book) closeBook();
  };
  const onTurnKey = (e: KeyboardEvent) => {
    if (isEd(e.target)) return; // a space typed is a space, an arrow moves the caret
    if (S.mode !== "pages" || !book || paneId || logOpen || flying || readX.x > 0.5) return;
    const d = ["ArrowDown", "PageDown", " ", "ArrowRight"].includes(e.key) ? 1 : ["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key) ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    turn(d as 1 | -1);
  };
  window.addEventListener("keydown", onTurnKey);
  cleanups.push(() => window.removeEventListener("keydown", onTurnKey));
  // a face that arrives late moves every line: lay the pages and the rests out again, in the same place
  const onFonts = () => book && unit && !flip && !going && relayout();
  document.fonts?.addEventListener?.("loadingdone", onFonts);
  cleanups.push(() => document.fonts?.removeEventListener?.("loadingdone", onFonts));
  window.addEventListener("keydown", onKey);
  cleanups.push(() => window.removeEventListener("keydown", onKey));
  const onHide = () => {
    savePos();
    sendPace();
  };
  window.addEventListener("pagehide", onHide);
  cleanups.push(() => window.removeEventListener("pagehide", onHide));
  const onResize = () => {
    if (!book) readX.jump(1);
    else readX.jump(readX.x);
    if (book) relayout();
    if (paneEl) {
      const target = Math.min(paneEl.scrollHeight, maxPane());
      panelH.jump(target);
    }
  };
  window.addEventListener("resize", onResize);
  cleanups.push(() => window.removeEventListener("resize", onResize));
  // The frame's edges follow Safari's bars and the phone's safe areas (frameInsets), and those can move with no
  // resize of the window: pages laid for the taller frame then kept their last line under its foot, and the next page
  // began after it (Marcos, 10 Dec, on his iPhone: "estas cortando alguna línea"). Whatever changes the column's
  // size, the pages are laid again for it, at the same place.
  if (typeof ResizeObserver !== "undefined") {
    let seenW = scroller.clientWidth;
    let seenH = scroller.clientHeight;
    let roRaf = 0;
    const ro = new ResizeObserver(() => {
      const w = scroller.clientWidth;
      const hh = scroller.clientHeight;
      if (Math.abs(w - seenW) < 1 && Math.abs(hh - seenH) < 1) return;
      seenW = w;
      seenH = hh;
      cancelAnimationFrame(roRaf);
      roRaf = requestAnimationFrame(() => {
        if (book && unit && !flip && !going && !opening) relayout();
      });
    });
    ro.observe(scroller);
    cleanups.push(() => {
      ro.disconnect();
      cancelAnimationFrame(roRaf);
    });
  }

  // ---------- start ----------
  // what is fetched is kept on the device where its address says which file it is
  if (data.keep) keepOnDevice();
  paperGrain();
  cleanups.push(() => grainUrl && URL.revokeObjectURL(grainUrl));
  renderLibrary();
  const last = store.open && langOf(store.open) ? store.open : "";
  // ---------- the app fades in ----------
  // Marcos, 6 Dec: "Remove the growing icon, just fade in the ui" (it had grown from the honey icon since 2.5.9). On
  // a hard start the frame waits unseen on the black, and once what the app opens on is there (the shelf, or the book
  // left open, once it is had) it fades in.
  let launched = () => {};
  if (!stillPlease() && frame.animate) {
    const fade = frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: "ease-out", fill: "both" });
    fade.pause();
    fade.onfinish = () => fade.cancel();
    cleanups.push(() => fade.cancel());
    launched = () => {
      launched = () => {};
      requestAnimationFrame(() => fade.play());
    };
  }
  if (!last) {
    readX.jump(1);
    atShelf(true);
    void bringBooks();
    launched();
  } else {
    // The book that was open comes back open. Its head is fetched first, ahead of the shelf's, and its rest too
    // when the place kept in it is past its first pages; until then the screen is the page's own paper, bare, so
    // the shelf does not show and go. If the book is slow (four seconds) or cannot be had, it is the shelf after all.
    root.classList.add("boot");
    readX.jump(0);
    let done = false;
    let bootT = 0;
    const start = (b: Book | null) => {
      if (done) return;
      done = true;
      clearTimeout(bootT);
      root.classList.remove("boot");
      launched();
      if (b) openBook(last, true);
      else {
        atShelf(true);
        readX.to(1, SPRINGS.settle);
      }
      void bringBooks();
    };
    bootT = window.setTimeout(() => start(ed(last) ?? null), 4000);
    cleanups.push(() => clearTimeout(bootT));
    void needHead(last).then(async (b) => {
      const at = store.pos[last];
      if (b && at && b.units.find((u) => u.id === at.u)?.late) await needRest(b);
      start(b);
    });
  }

  // ---------- the books in depth ----------
  // Marcos, 5 Dec: "For the books let's do a 3d render, honest to god 3d render. Let me move it around." The
  // renderer and three are a chunk of their own (book3d.ts): the painted covers show first, and each book in depth
  // takes over from its painted one in the same pose. It is sent for once the shelf is in sight and its books have
  // arrived (or 3 s after it came into sight, for a book that cannot be had), in a quiet moment: never while a book
  // left open is being brought back, nor while the books are coming. Where there is no WebGL 2 the painted books stay.
  let deepGone = false;
  let deepT = 0;
  let inSight = 0;
  const deepLater = (ms: number) => (deepT = window.setTimeout(deepWhen, ms));
  function deepWhen() {
    if (deepGone) return;
    const seen = dock.dataset.at === "lib" && getComputedStyle(lib).visibility === "visible" && !opening;
    if (!seen) return void deepLater(400);
    inSight ||= performance.now();
    if (lib.querySelector(".lib-card.plain:not(.due)") && performance.now() - inSight < 3000) return void deepLater(250);
    const go = () => {
      if (deepGone) return;
      import("./book3d")
        .then((m) => {
          if (deepGone) return;
          deep = m.shelf3d({ frame, scroller: lib, fronts, bench: !!data.bench, start: data.start, can: () => shelf && !paneId && !opening && !logOpen && !listView(), shown: deepShown, lost: noDeep, inside });
          if (!deep) noDepth();
          else deep.prime(likelyCard());
        })
        .catch(noDepth);
    };
    const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(go, { timeout: 800 });
    else deepT = window.setTimeout(go, 200);
  }
  // Bookish says so when this device cannot draw the books in depth, since that is all it is for
  function noDepth() {
    noDeep();
    if (!data.start || deepGone || frame.querySelector(".b3-none")) return;
    const p = document.createElement("p");
    p.className = "b3-none";
    p.textContent = "This device can’t draw the book in 3D (no WebGL 2): the painted covers stay.";
    frame.appendChild(p);
  }
  deepLater(150);
  cleanups.push(() => {
    deepGone = true;
    clearTimeout(deepT);
    deep?.drop();
    deep = null;
  });

  return () => {
    savePos();
    cleanups.forEach((c) => c());
    root.remove();
  };
}
