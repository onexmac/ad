import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { franchises } from "@/data/updatr/items";
import { editions } from "@/lib/updatr/editions";
import { MagazineScreen } from "@/components/updatr/MagazineScreen";
import { GridScreen } from "@/components/updatr/GridScreen";
import { IndexScreen } from "@/components/updatr/IndexScreen";
import imageMap from "updatr-images";
import { appReady } from "@/components/loading/gate";

// The app's version and its list of changes, carried in the page by the build (a lab has neither).
declare const __UPDATR_VERSION__: string;

const map = imageMap as Record<string, string>;
const swap = <T extends { image?: string; video?: { thumb?: string }; photos?: string[] }>(i: T): T => {
  const image = i.image && map[i.image] ? map[i.image] : i.image;
  const thumb = i.video?.thumb && map[i.video.thumb] ? map[i.video.thumb] : i.video?.thumb;
  // A photoshoot's photos: the ones the build could fetch.
  const photos = i.photos?.map((p) => map[p]).filter(Boolean);
  return { ...i, ...(image ? { image } : {}), ...(i.video ? { video: { ...i.video, thumb } } : {}), ...(i.photos ? { photos } : {}) };
};
// The artifact can't hotlink: every photo is served from its own img/ folder,
// and a cover's clip from covers/ (an edition whose clip is not there has none).
const localEditions = editions.map(({ cover, ...e }) => ({
  ...e,
  items: e.items.map(swap),
  suggestions: e.suggestions.map(swap),
  next: e.next.map(swap),
  ...(cover && map[cover.clip] && map[cover.still] ? { cover: { ...cover, clip: map[cover.clip], still: map[cover.still] } } : {}),
}));
const local = localEditions[0]?.items ?? [];
type View = "issue" | "grid" | "index";
const read = (): View | null => {
  const h = location.hash.slice(1);
  return h === "grid" || h === "index" || h === "issue" ? h : null;
};

/** How long the app's loading screen waits for its first screen at most (components/loading/BarGate.tsx, CAP). */
const READY_CAP = 6000;

function App() {
  const [v, setV] = useState<View>(() => read() ?? "issue");
  // A lab has no loading screen, but the app waits for the moment it would go (the cover clip fades in then,
  // the first trailer warms): the same readiness, its first screen and the clip, without the screen.
  useEffect(() => {
    const timers: number[] = [];
    void appReady(null, READY_CAP, timers);
    return () => timers.forEach(clearTimeout);
  }, []);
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
  return <MagazineScreen editions={localEditions} franchises={franchises} version={__UPDATR_VERSION__} />;
}

createRoot(document.getElementById("root")!).render(<App />);
