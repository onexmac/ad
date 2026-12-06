import { CUTS } from "@/lib/updatr/lab";

/**
 * The page is sent in the first cut (the server cannot know the reader's).
 * When this device chose another, the issue is held back as the page is
 * parsed, before anything is painted, so the first cut never shows for an
 * instant; MagazineScreen lets it through once it wears the reader's cut,
 * and the stylesheet does after a moment whatever happens (globals.css).
 */
export function CutGuard() {
  const others = JSON.stringify(CUTS.slice(1).map((c) => c.id));
  const script = `try{if(${others}.indexOf(localStorage.getItem("updatr:cut"))>-1)document.documentElement.dataset.cut="wait"}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
