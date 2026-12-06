/*
 * A photo at the size it is shown (1.2.7, 1.3.4). A photo that goes through
 * the portal's resizer (lib/noticss/sign.ts) is asked for its size there;
 * the hosts that make their own renditions are asked for the one that fits:
 * Flickr (a letter in the name: _z 640 px, _b 1024 px) and Wikimedia Commons
 * (thumb/<w>px-, at its standard widths).
 *
 * "card": a card on the tray, a peek behind it, a tile; "page": a page that is
 * open, the gallery; "cover": a section's cover. A card that opens swaps to the
 * page size on the same element; the browser keeps the small one up until the
 * large one is in.
 */
export type PhotoSize = "card" | "page" | "cover";

const PORTAL = "/kit/noticss/photo?";
const FLICKR = /^(https:\/\/live\.staticflickr\.com\/\d+\/\d+_[0-9a-f]+)_([zcb])\.jpg$/;
const COMMONS = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+\/)(\d+)px-([^/]+)$/;

export function photoAt(src: string, size: PhotoSize): string {
  if (src.startsWith(PORTAL)) return `${src}&s=${size}`;
  if (size !== "card") return src;
  const f = src.match(FLICKR);
  if (f) return `${f[1]}_z.jpg`;
  const w = src.match(COMMONS);
  if (w && Number(w[2]) > 500) return `${w[1]}500px-${w[3]}`;
  return src;
}
