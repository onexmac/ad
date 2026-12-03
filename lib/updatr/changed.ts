/**
 * "Something the reader did changed what this device keeps": a verdict, a
 * follow, an entry opened. The stores say it; the sync (lib/updatr/sync.ts)
 * listens. Taking the shared state from the server is not such a change.
 */
export const CHANGED = "updatr:changed";

export const localChange = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGED));
};
