import fs from "node:fs";
import path from "node:path";
import { parseBook, withPictures, type Book, type BookMeta, type Lang, type Picture } from "./book";
import { shelfPopular, type Popular } from "./popular";

/**
 * The shelf, read when the site is built. Winnie-the-Pooh (1926, public domain in the US) and its Spanish are in
 * data/hunny. The Book of Hunny is Marcos's and lives in the private repo: its files here (hunny.en.md, hunny.es.md)
 * are a copy made with his yes (3 Dec), and a new copy needs it again. The app shows what is there.
 */
export function loadShelf(dir = path.join(process.cwd(), "data/hunny")): Book[] {
  const pics: Picture[] = JSON.parse(fs.readFileSync(path.join(dir, "pictures.json"), "utf8"));
  const books: Book[] = [];
  const add = (id: string, lang: Lang, file: string, meta: BookMeta) => {
    const p = path.join(dir, file);
    if (!fs.existsSync(p)) return;
    books.push(withPictures(parseBook(id, lang, fs.readFileSync(p, "utf8"), meta), pics));
  };
  // Adelante Libros is The Book of Hunny's publisher, 2026 its year (Marcos, 3 Dec); Winnie-the-Pooh's first was
  // Methuen & Co., London, 1926
  add("hunny", "en", "hunny.en.md", { subtitle: "with The Lay of Fangorn", author: "M. Navarro", publisher: "Adelante Libros", year: "2026" });
  add("hunny", "es", "hunny.es.md", { subtitle: "con El Cantar de Fangorn", author: "M. Navarro", publisher: "Adelante Libros", year: "2026" });
  add("pooh", "en", "pooh.en.md", { subtitle: "Decorations by E. H. Shepard", author: "A. A. Milne", publisher: "Methuen & Co. Ltd.", place: "London", year: "1926" });
  add("pooh", "es", "pooh.es.md", { subtitle: "Dibujos de E. H. Shepard", author: "A. A. Milne", publisher: "Methuen & Co. Ltd.", place: "Londres", year: "1926" });
  return books;
}

/** The shelf's popular quotes (popular.ts), each placed in its book: The Book of Hunny's are in popular.json. */
export function loadPopular(books: Book[], dir = path.join(process.cwd(), "data/hunny")): Popular {
  const p = path.join(dir, "popular.json");
  if (!fs.existsSync(p)) return {};
  return shelfPopular(books, { hunny: JSON.parse(fs.readFileSync(p, "utf8")).quotes });
}
