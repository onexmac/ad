import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { franchises } from "@/data/updatr/items";
import { editions } from "@/lib/updatr/editions";
import { MagazineScreen } from "@/components/updatr/MagazineScreen";
import { GridScreen } from "@/components/updatr/GridScreen";
import { IndexScreen } from "@/components/updatr/IndexScreen";
import imageMap from "updatr-images";
import { UpdatrLoading } from "@/components/loading/apps";
import { isbnLink } from "@/lib/updatr/isbn.mjs";

// The app's version and its list of changes, carried in the page by the build (a lab has neither).
declare const __UPDATR_VERSION__: string;

const map = imageMap as Record<string, string>;
type Swapped = { image?: string; video?: { thumb?: string }; photos?: string[]; buy?: Record<string, string>; shelf?: Record<string, { title: string; author?: string }> };
const swap = <T extends Swapped>(i: T): T => {
  const image = i.image && map[i.image] ? map[i.image] : i.image;
  const thumb = i.video?.thumb && map[i.video.thumb] ? map[i.video.thumb] : i.video?.thumb;
  // A photoshoot's photos: the ones the build could fetch.
  const photos = i.photos?.map((p) => map[p]).filter(Boolean);
  // A book's Amazon page and its title follow its cover to where the build put it; a cover the run gave no link keeps
  // the one its file's ISBN gives (lib/updatr/isbn.mjs), read here, while its address still has the ISBN in it.
  const buyAt = Object.fromEntries((i.photos ?? []).map((p) => [p, i.buy?.[p] ?? isbnLink(p)]).filter(([, url]) => url));
  const buy = Object.keys(buyAt).length ? Object.fromEntries(Object.entries(buyAt).map(([p, url]) => [map[p] ?? p, url])) : undefined;
  const shelf = i.shelf ? Object.fromEntries(Object.entries(i.shelf).map(([p, book]) => [map[p] ?? p, book])) : undefined;
  return { ...i, ...(image ? { image } : {}), ...(i.video ? { video: { ...i.video, thumb } } : {}), ...(i.photos ? { photos } : {}), ...(buy ? { buy } : {}), ...(shelf ? { shelf } : {}) };
};
// Built with --latest (build.mjs), the newest edition only.
declare const __UPDATR_LATEST__: boolean;
// The artifact can't hotlink: every photo is served from its own img/ folder,
// and a cover's clip from covers/ (an edition whose clip is not there has none).
const localEditions = (__UPDATR_LATEST__ ? editions.slice(0, 1) : editions).map(({ cover, ...e }) => ({
  ...e,
  items: e.items.map(swap),
  suggestions: e.suggestions.map(swap),
  next: e.next.map(swap),
  // A cover with no clip (its entry had no footage), or whose clip is not here, still names the entry that leads.
  ...(cover ? { cover: cover.clip && cover.still && map[cover.clip] && map[cover.still] ? { ...cover, clip: map[cover.clip], still: map[cover.still] } : { item: cover.item } } : {}),
}));
const local = localEditions[0]?.items ?? [];
type View = "issue" | "grid" | "index";
const read = (): View | null => {
  const h = location.hash.slice(1);
  return h === "grid" || h === "index" || h === "issue" ? h : null;
};

function App() {
  const [v, setV] = useState<View>(() => read() ?? "issue");
  useEffect(() => {
    const on = () => {
      const next = read();
      if (next) {
        setV(next);
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  if (v === "grid") return <GridScreen items={local} franchises={franchises} />;
  if (v === "index") return <IndexScreen items={local} franchises={franchises} />;
  return (
    <>
      <MagazineScreen editions={localEditions} franchises={franchises} version={__UPDATR_VERSION__} />
      {/* The app's own loading screen, as its page has it beside the issue: a child of <body>, which it holds hidden
          until the first screen and the cover's clip are in (the clip fades in then, the first trailer warms). */}
      {createPortal(<UpdatrLoading />, document.body)}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
