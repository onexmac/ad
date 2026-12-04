import fs from "node:fs";
import path from "node:path";
import { parseBook, withPictures, type Book, type BookMeta, type Lang, type Picture } from "./book";

/**
 * The shelf, read when the site is built. Winnie-the-Pooh (1926, public domain in the US) and its Spanish are in
 * data/hunny. The Book of Hunny is Marcos's and lives in the private repo: it joins the shelf only when its files are
 * put in data/hunny (hunny.en.md, hunny.es.md), which needs his yes. Until then the app shows what is there.
 */
export function loadShelf(dir = path.join(process.cwd(), "data/hunny")): Book[] {
  const pics: Picture[] = JSON.parse(fs.readFileSync(path.join(dir, "pictures.json"), "utf8"));
  const books: Book[] = [];
  const add = (id: string, lang: Lang, file: string, meta: BookMeta) => {
    const p = path.join(dir, file);
    if (!fs.existsSync(p)) return;
    books.push(withPictures(parseBook(id, lang, fs.readFileSync(p, "utf8"), meta), pics));
  };
  // Adelante Libros is The Book of Hunny's publisher, 2026 its year (Marcos, 4 Dec); Winnie-the-Pooh's first was
  // Methuen & Co., London, 1926
  add("hunny", "en", "hunny.en.md", { subtitle: "with The Lay of Fangorn", author: "M. Navarro", publisher: "Adelante Libros", year: "2026" });
  add("hunny", "es", "hunny.es.md", { subtitle: "con El Cantar de Fangorn", author: "M. Navarro", publisher: "Adelante Libros", year: "2026" });
  add("pooh", "en", "pooh.en.md", { subtitle: "Decorations by E. H. Shepard", author: "A. A. Milne", publisher: "Methuen & Co. Ltd.", place: "London", year: "1926" });
  add("pooh", "es", "pooh.es.md", { subtitle: "Dibujos de E. H. Shepard", author: "A. A. Milne", publisher: "Methuen & Co. Ltd.", place: "Londres", year: "1926" });
  return books;
}
