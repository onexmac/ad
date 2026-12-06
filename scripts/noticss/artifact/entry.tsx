import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { rebase, rebaseSubject, type Earlier, type Paper } from "@/lib/noticss/editions";
import { archivePaper, archiveStorylines } from "@/lib/noticss/archive";
import type { PaperSource } from "@/lib/noticss/source";
import { IssueA } from "@/components/noticss/IssueA";
import { PaperB } from "@/components/noticss/PaperB";

// The artifact carries the edition files and serves the photos from a folder next to the page.
const local = (p: Paper | null): Paper => {
  if (!p) throw new Error("no such edition");
  return rebase(p, "shots/");
};
const source: PaperSource = {
  paper: async (key) => local(archivePaper(key)),
  storylines: async (ids, before) => {
    const out: Earlier = {};
    for (const [id, e] of Object.entries(archiveStorylines(ids, before))) out[id] = { ...e, subject: rebaseSubject(e.subject, "shots/") };
    return out;
  },
};
const first = local(archivePaper());
type View = "a" | "b";
// As the app: B is where Noticss opens (since 0.6.9); A is at #a.
const read = (): View => (location.hash.slice(1) === "a" ? "a" : "b");

function App() {
  const [v, setV] = useState<View>(read);
  useEffect(() => {
    const on = () => {
      setV(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return v === "b" ? <PaperB paper={first} source={source} /> : <IssueA paper={first} source={source} />;
}

createRoot(document.getElementById("root")!).render(<App />);
