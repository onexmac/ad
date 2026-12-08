import channels from "@/data/updatr/channels.json";
import s2 from "@/data/updatr/s2.json";

/**
 * A page's site by name, for the links an open article lists under its own
 * source (a story's other pages: `also`). Named as the reader's sources
 * (data/updatr/channels.json) and s2's feeds (data/updatr/s2.json) name them,
 * a feed's name over a channel's for the same site; else the bare host.
 */
const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");

const NAMES = new Map<string, string>([
  ["youtube.com", "YouTube"],
  ["youtu.be", "YouTube"],
  ["store.steampowered.com", "Steam"],
  ["steamcommunity.com", "Steam"],
  ...channels.flatMap((c) => c.sites.map((site) => [bare(site), c.name] as [string, string])),
  ...(s2.feeds as { name?: string; url?: string }[]).flatMap((f) => {
    if (!f.name || !f.url) return [];
    try {
      return [[bare(new URL(f.url).hostname), f.name] as [string, string]];
    } catch {
      return [];
    }
  }),
]);

/** The name of the site a page is on: its host's, or the nearest parent domain's that has one. */
export function siteOf(url: string): string {
  let host: string;
  try {
    host = bare(new URL(url).hostname);
  } catch {
    return url;
  }
  for (let h = host; h.includes("."); h = h.slice(h.indexOf(".") + 1)) {
    const name = NAMES.get(h);
    if (name) return name;
  }
  return host;
}
