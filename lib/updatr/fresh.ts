import { useSyncExternalStore } from "react";
import { motionValue } from "motion/react";
import { LAB } from "./lab";
import type { Stamp } from "./stamp";

export { editionNewer, stampOf, versionNewer, type Stamp } from "./stamp";

/*
 * A newer Updatr on the server (Marcos, 8 Dec: "The new edition detection is
 * not working, look how we did it at The Cubes; app checks server"). The site
 * says which version it was built at and the newest edition it carries
 * (app/(updatr)/kit/updatr/version); every edition's commit builds the site,
 * so a new edition is a newer site as much as a push is. The app asks
 * (components/updatr/NewVersion.tsx) and keeps what it heard here, for the
 * call that asks to update, the menu's square that turns red with the arrow,
 * and the key by the X (components/updatr/BottomBar.tsx).
 */

/** What is newer on the server: a version (a push), an edition, or both. `key` names it, for once-only. */
export type Fresh = { version?: string; edition?: Stamp; key: string };

/**
 * `called`: the reader asked for the call from the menu's key, so it darkens
 * quickly. `seen`: the call has come and gone for this news, so the cover's
 * mark is the reload (components/updatr/TurnMark.tsx).
 */
type State = { fresh: Fresh | null; dismissed: boolean; called?: boolean; seen?: boolean };
let state: State = { fresh: null, dismissed: false };
const listeners = new Set<() => void>();
const emit = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const DISMISSED = "updatr-dismissed";
const store = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      sessionStorage.setItem(k, v);
    } catch {}
  },
};

/** Heard: something newer is out. Dismissed once, the same news only turns the square red. */
export function setFresh(f: Fresh) {
  if (state.fresh?.key === f.key) return;
  const dismissed = store.get(DISMISSED) === f.key;
  emit({ fresh: f, dismissed, seen: dismissed });
}

/** The call was dismissed (its line, or a swipe): the square stays red with the arrow until the reader updates. */
export function dismissFresh() {
  if (state.fresh) store.set(DISMISSED, state.fresh.key);
  emit({ ...state, dismissed: true, called: false, seen: true });
}

/**
 * The menu's update key (Marcos, 8 Dec: "Pressing the update edition brings
 * the fade in ui new edition (only it darkens faster, the rest of the ui
 * keeps the speed we have"): the call again, its black quick.
 */
export function callFresh() {
  if (state.fresh) emit({ ...state, dismissed: false, called: true });
}

/** The app has it all (the site says nothing newer, or a lab's update played): no call, the square as it was. */
export function clearFresh() {
  if (state.fresh) emit({ fresh: null, dismissed: false });
}

export function useFresh(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Once per news: the page that opened old reloads at once behind its loading screen, but never twice for the same. */
export const FRESH_FOR = "updatr-fresh-for";
export const freshFor = () => store.get(FRESH_FOR);
export const markFreshFor = (key: string) => store.set(FRESH_FOR, key);

/**
 * The update screen's progress, 0 to 1: the screen goes dark, the wordmark
 * grows in, then the empty bar (components/updatr/Updating.tsx). A hold on the
 * red square drives it; the call's key runs it through.
 */
export const updating = motionValue(0);

/** A lab has no server to load from: its update plays the loading screen in place. */
export const LAB_RELOAD = "updatr:lab-reload";

/**
 * Load the newer Updatr: the page again, past any kept copy, its loading
 * screen up at once where the update screen left it (components/loading/BarGate.tsx, `ld-hot`), its bar filling.
 */
export function goFresh() {
  if (LAB !== "app") {
    window.dispatchEvent(new Event(LAB_RELOAD));
    return;
  }
  store.set("ld-hot", location.pathname);
  location.replace(`${location.pathname}?fresh=${Date.now()}`);
}
