"use client";

import { useEffect, useRef } from "react";
import type { ShelfBook } from "@/lib/hunny/parts";
import { mountHunny, type Edit } from "@/lib/hunny/reader";

type Kept = Record<string, { md: string; was: string }>;

// The words changed in a book whose words can be changed (book.json `edit`; lib/hunny/edits.ts): kept on the
// device at once, and sent to the portal with each Save. A change the portal has not taken yet waits in `PENDING`
// and goes again on the next start; the portal's changes come in after the reader is up, for the chapters still
// to come (the ones already in hand have this device's own).
const EDITS = "/kit/hunny/edits";
const KEPT = "hunny:edits";
const PENDING = "hunny:edits:pending";
const load = <T,>(key: string, none: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? none;
  } catch {
    return none;
  }
};
const store = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* a full or closed store: the change still goes to the portal */
  }
};

function editing(shelf: ShelfBook[]) {
  const books = shelf.filter((b) => b.edit).map((b) => b.id);
  if (!books.length) return {};
  const edits = load<Kept>(KEPT, {});
  const pending = load<Record<string, Edit & { key: string }>>(PENDING, {});
  const send = (e: Edit & { key: string }) =>
    fetch(EDITS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(e), keepalive: true })
      .then((r) => {
        if (!r.ok) return;
        delete pending[e.key];
        store(PENDING, pending);
      })
      .catch(() => undefined);
  for (const e of Object.values(pending)) void send(e);
  for (const book of books) {
    void fetch(`${EDITS}?book=${book}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((got: { edits?: Record<string, { md: string; was: string }> } | null) => {
        if (!got?.edits) return;
        for (const [k, e] of Object.entries(got.edits)) if (!pending[k]) edits[k] = { md: e.md, was: e.was };
        store(KEPT, edits);
      })
      .catch(() => undefined);
  }
  const edit = (e: Edit) => {
    const key = `${e.book}:${e.lang}:${e.u}:${e.i}`;
    // the reader has already put the change in `edits`, with the words the block first had
    const was = edits[key]?.was ?? e.was;
    edits[key] = { md: e.md, was };
    store(KEPT, edits);
    pending[key] = { ...e, key, was };
    store(PENDING, pending);
    void send(pending[key]);
  };
  return { edits, edit };
}

/** The reader is plain DOM on its own springs (lib/hunny/reader.ts); React only gives it a place to live. */
export function Reader({ shelf, version }: { shelf: ShelfBook[]; version: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    // (every address the site gives carries its file's version: the books and the drawings are kept on the device)
    return mountHunny(ref.current, { shelf, base: "/kit/hunny/img/", fonts: "/kit/hunny/fonts/", keep: true, version, logUrl: "/kit/hunny/changelog", paceUrl: "/kit/hunny/pace", ...editing(shelf) });
  }, [shelf, version]);
  return <div ref={ref} />;
}
