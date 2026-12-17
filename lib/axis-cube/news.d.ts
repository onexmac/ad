/** One of What's New's lines: the version it shipped in, and its title (capitals) and line in each language. */
export interface NewsItem { v: string; en: [string, string]; es: [string, string]; look?: string; head?: string[]; sub?: { en: string; es: string }; cubo?: boolean }
/** The biggest things The Cubes has had, newest first (news.js says how to add one). */
export const NEWS: NewsItem[];
/** What's New for a player on version `now` whose last What's New was on `last` ('' if none yet: a first visit, or back
 *  from before there was one): the lines to show (none, and nothing is shown), and the version they run from ('' for
 *  the last 1.0.0). */
export function newsFor(now: string, last: string): { items: NewsItem[]; since: string };
