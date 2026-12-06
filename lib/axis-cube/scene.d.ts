import type { AxisSound } from "./sound";

/**
 * Mounts the room and its puzzles in `host`. `loader` is the loading screen already in the page: the scene finishes
 * its bar and lifts it when the room is ready, then calls `onShown`; while `hold` says so (a screen of the page's own
 * is in front), the room is built but the loader stays. `version` shows at the bottom right while a puzzle is chosen;
 * a tap opens the list of changes, `changelog`: the changelog's text, or the address of the app's changelog page.
 * `lab` builds a lab (`sidebar`). Returns the function that takes the scene down.
 */
export function mountAxisCube(host: HTMLElement, opts?: { texBase?: string; look?: "a" | "b" | "c"; lab?: string; version?: string; /** where the latest version is asked for (version/route.ts): newer, a box offers a reload */ latest?: string; changelog?: string; /** a first opening (nothing kept) counts as a return from long ago, so What's New shows: the artifact's */ newsFirst?: boolean; scores?: string; /** where gesture records go (telemetry/route.ts); none: nothing is recorded */ telemetry?: string; /** where the player's settings are sent to be set as a cookie (prefs/route.ts); none: the browser's storage only */ prefs?: string; /** the language, when it is not the one kept ('en' or 'es') */ lang?: string; loader?: HTMLElement; onShown?: () => void; sound?: AxisSound; hold?: () => boolean }): () => void;
