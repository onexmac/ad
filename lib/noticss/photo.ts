/*
 * A photo at the size it is shown (1.2.7). The hosts that make their own
 * renditions are asked for the one that fits: Flickr (a letter in the name:
 * _z 640 px, _b 1024 px) and Wikimedia Commons (thumb/<w>px-, at its standard
 * widths). Any other link is shown as the edition gives it (the pipeline
 * already takes a WordPress site's own smaller rendition: scripts/noticss/shots.mjs).
 *
 * "card": a card on the tray, a peek behind it, a tile; "page": a page that is
 * open, a cover, the gallery. A card that opens swaps to the page size on the
 * same element; the browser keeps the small one up until the large one is in.
 */
export type PhotoSize = "card" | "page";

const FLICKR = /^(https:\/\/live\.staticflickr\.com\/\d+\/\d+_[0-9a-f]+)_([zcb])\.jpg$/;
const COMMONS = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+\/)(\d+)px-([^/]+)$/;

export function photoAt(src: string, size: PhotoSize): string {
  if (size === "page") return src;
  const f = src.match(FLICKR);
  if (f) return `${f[1]}_z.jpg`;
  const w = src.match(COMMONS);
  if (w && Number(w[2]) > 500) return `${w[1]}500px-${w[3]}`;
  return src;
}
