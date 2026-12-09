/**
 * Noticss: the daily brief, one edition per morning. The editions are Circa's
 * (schema v5): an edition holds subjects (one storyline each, with a synopsis)
 * and each subject holds its notes (the atoms behind the synopsis).
 */

export type Category = "negocios" | "mundo" | "politica" | "economia" | "geopolitica" | "construccion" | "tecnologia" | "buenas";

export type Picture = {
  /** Colour frame; black and white is a filter on the same element. */
  src: string;
  alt: string;
  credit: string | null;
  /** An archive photo shown instead when this one doesn't load (a linked photo can disappear). */
  backup?: { src: string; credit: string | null };
};

export type Note = {
  id: string;
  kind: "fact" | "quote" | "number" | "event";
  importance: number;
  published: string | null;
  headline: string;
  body: string;
  why: string | null;
  /** A later edition established this was wrong: what is true now. */
  corrected: string | null;
  image: Picture | null;
  tags: string[];
  /** `lang`: the language the source was published in (ISO 639-1); the note is always in Spanish. */
  source: { name: string; url: string | null; lang?: string | null };
};

export type Subject = {
  id: string;
  category: Category;
  scope: "cr" | "mundo";
  title: string;
  synopsis: string;
  importance: number;
  /** The editor's pick for the day's Titulares (editions from v7 on). */
  headline: boolean;
  image: Picture | null;
  notes: Note[];
};

export type Indicator = {
  id: string;
  label: string;
  value: string | null;
  delta: number | null;
  unit: string | null;
  note: string;
  series: number[] | null;
  seriesNote: string | null;
};

export type Weather = {
  place: string;
  tempC: number | null;
  maxC: number | null;
  minC: number | null;
  condition: string;
  glyph: "sun" | "partly" | "cloud" | "rain" | "storm";
  rainProb: number | null;
  sunrise: string | null;
  sunset: string | null;
  rainHours: number[] | null;
  sky: string[];
};

export type Edition = {
  date: string;
  /** Morning or afternoon edition; null for the first ones, one a day. */
  slot: "manana" | "tarde" | null;
  /** Nº, counted from the first edition. */
  number: number;
  weather: Weather | null;
  indicators: Indicator[];
  subjects: Subject[];
  /** A wider pool of storylines the reader's taste picks suggestions from. */
  suggestions: Subject[];
};

export const slotName = { manana: "mañana", tarde: "tarde" } as const;

export const categoryName: Record<Category, string> = {
  negocios: "Negocios",
  mundo: "Mundo",
  politica: "Política",
  economia: "Economía",
  geopolitica: "Geopolítica",
  construccion: "Construcción",
  tecnologia: "Tecnología",
  buenas: "Buenas noticias",
};

/**
 * The lenses, in the order their sections follow Titulares: Negocios first.
 * Buenas noticias is last of all, after Siguiendo too: the paper ends on it.
 */
export const categoryOrder: Category[] = ["negocios", "mundo", "politica", "economia", "geopolitica", "construccion", "tecnologia", "buenas"];

const languageName: Record<string, string> = {
  en: "inglés",
  de: "alemán",
  fr: "francés",
  pt: "portugués",
  it: "italiano",
  nl: "neerlandés",
  zh: "chino",
  ja: "japonés",
  ko: "coreano",
};

/** "del inglés" for a note Noticss translated, or null when the source was in Spanish (or unknown). */
export function translatedFrom(lang: string | null | undefined): string | null {
  if (!lang || lang === "es") return null;
  const name = languageName[lang.toLowerCase()];
  return name ? `del ${name}` : "de otro idioma";
}

export const kindName: Record<Note["kind"], string> = {
  fact: "Dato",
  quote: "Cita",
  number: "Cifra",
  event: "Hecho",
};
