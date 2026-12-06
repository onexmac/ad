/** One of What's New's lines: the version it shipped in, and its title (capitals) and line in each language. */
export interface NewsItem { v: string; en: [string, string]; es: [string, string] }
/** The biggest things The Cubes has had, newest first (news.js says how to add one). */
export const NEWS: NewsItem[];
/** What's New for a player on version `now` whose last visit was on `last` ('' if it isn't known, null on a first
 *  visit): the lines to show (none, and nothing is shown), and the version they run from ('' for the last 1.0.0). */
export function newsFor(now: string, last: string | null): { items: NewsItem[]; since: string };
