/*
 * A book's Amazon page from its cover's file name, shared by s2 (which keeps
 * each cover's link with the piece, scripts/updatr/s2/magz.mjs, bookLinks)
 * and the app, which reads it off a cover the run gave no link (a books
 * piece written before the links were kept; Marcos, 12 Dec: "This book is
 * not sending me to Amazon.").
 */

/**
 * Amazon's page for a book whose cover's file is named by its ISBN-13 (The
 * New Yorker's "9780525657057.jpg"): a 978 one is also an ISBN-10, which is
 * the print book's Amazon number; a 979 one has none, so Amazon's books are
 * searched for it. Null without one, or with one whose check digit is wrong.
 */
export function isbnLink(url) {
  let name = "";
  try {
    name = new URL(url).pathname.split("/").pop() ?? "";
  } catch {
    return null;
  }
  const isbn = name.match(/(?<!\d)(97[89]\d{10})(?!\d)/)?.[1];
  if (!isbn) return null;
  const digits = [...isbn].map(Number);
  if (digits.reduce((sum, d, i) => sum + d * (i % 2 ? 3 : 1), 0) % 10) return null;
  if (isbn.startsWith("979")) return `https://www.amazon.com/s?${new URLSearchParams({ k: isbn, i: "stripbooks" })}`;
  const nine = digits.slice(3, 12);
  const check = (11 - (nine.reduce((sum, d, i) => sum + d * (10 - i), 0) % 11)) % 11;
  return `https://www.amazon.com/dp/${nine.join("")}${check === 10 ? "X" : check}`;
}
