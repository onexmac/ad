/** The Cubes' settings, kept for the player: see prefs.js for where and why. */
export interface AxisPrefs { sens: number; force: number; mom: number; noRoll: boolean; music: number; sfx: number; muted: boolean; lang: "en" | "es"; pro: boolean; day: number }
export const PREF_KEYS: { ctl: string; aud: string; mute: string; lang: string };
export const PREF_COOKIE: string;
/** The settings a cookie's value (or what the app sends) holds, or null if it is not one. */
export function parsePrefs(text: unknown): AxisPrefs | null;
/** The settings as the cookie's value: digits and dots only. With a day, as the server writes it. */
export function packPrefs(p: Omit<AxisPrefs, "day">, day?: number): string;
/** The language kept: 'es' or 'en'. */
export function keptLang(): "en" | "es";
/** Sound off, as kept: for the page, which makes its sound before the room is built. */
export function keptMuted(): boolean;
export function makePrefs(url: string): unknown;
