// Sr. Cubo's two-player link: who this phone is, the games it's in, and the calls to the portal's server
// (app/(sr-cubo)/kit/sr-cubo/play/route.ts). Off the portal (eva01, an artifact in a chat) the server can't be
// reached: every call answers null, and the game plays a bot instead (tower.ts).

export type Mode = "match" | "async";
export type Game = { id: string; mode: Mode; a: string; b: string; seed: number; at: number; bot?: boolean };

/** This phone's player: a number it made for itself once, kept; what its cube code carries. */
export function me(): number {
  let v = 0;
  try { v = Number(localStorage.getItem("sr-cubo-me")) || 0; } catch { /* (a private window keeps none) */ }
  if (!v) {
    v = 1 + Math.floor(Math.random() * (2 ** 40 - 1));
    try { localStorage.setItem("sr-cubo-me", String(v)); } catch { /* (a fresh one each visit, then) */ }
  }
  return v;
}

const BASE = typeof location !== "undefined" && location.pathname.startsWith("/kit/sr-cubo") ? "/kit/sr-cubo/play" : "https://magi0s.vercel.app/kit/sr-cubo/play";
async function call<T>(method: "GET" | "POST", args: Record<string, unknown>): Promise<T | null> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
  try {
    const q = method === "GET" ? "?" + new URLSearchParams(Object.entries(args).map(([k, v]) => [k, String(v)])).toString() : "";
    const res = await fetch(BASE + q, {
      method, signal: ctl.signal, cache: "no-store",
      ...(method === "POST" ? { headers: { "content-type": "application/json" }, body: JSON.stringify(args) } : {}),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
const who = () => String(me());

export const api = {
  /** A game with the player whose code was read; null when the server can't be reached. */
  pair: (them: number, mode: Mode) => call<{ game: Game }>("POST", { op: "pair", me: who(), them: String(them), mode }).then((r) => r?.game ?? null),
  /** A game someone started by reading this phone's code, if any. */
  invite: () => call<{ game: Game | null }>("GET", { op: "invite", me: who() }).then((r) => r?.game ?? null),
  ship: (id: string, cubos: [number, number, number][]) => call("POST", { op: "ship", id, me: who(), cubos }),
  state: (id: string, fill: number, out: boolean) => call("POST", { op: "state", id, me: who(), fill, out }),
  match: (id: string, from: number) =>
    call<{ cubos: [number, number, number][]; them: { fill: number; out: boolean; t: number } | null }>("GET", { op: "match", id, me: who(), from }),
  score: (id: string, round: number, points: number) => call("POST", { op: "score", id, me: who(), round, points }),
  async: (id: string) => call<{ game: Game; mine: number[]; theirs: number[] }>("GET", { op: "async", id, me: who() }),
};

/** The other player's number, as their code showed it. */
export const them = (g: Game) => (g.a === who() ? g.b : g.a);
/** A short tag for a player, for the screen: the last four of their number in base 36. */
export const tag = (n: number | string) => Number(n).toString(36).toUpperCase().slice(-4).padStart(4, "0");
/** Who a game is against, for the screen: the bot, or their tag. */
export const rival = (g: Game) => (g.bot ? "BOT" : tag(them(g)));

// ---- the Async games this phone is in, kept on it (a bot's scores with them, as it has no server)
export type Kept = { game: Game; bot?: { mine: number[]; theirs: number[] } };
const KEY = "sr-cubo-games";
export function kept(): Kept[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Kept[]; } catch { return []; }
}
export function keep(k: Kept) {
  const all = kept().filter((x) => x.game.id !== k.game.id);
  all.unshift(k);
  try { localStorage.setItem(KEY, JSON.stringify(all.slice(0, 12))); } catch { /* (gone with the visit) */ }
}
/** A game against the bot, for where there's no server: it has an id and a seed as a real one does. */
export function botGame(mode: Mode, them = 0): Game {
  const id = Array.from({ length: 10 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");
  return { id, mode, a: who(), b: String(them || 1), seed: Math.floor(Math.random() * 1e9), at: Date.now(), bot: true };
}

// ---- Async's score: rounds a player won, first to three takes it
export const WINS = 3;
export function tally(mine: number[], theirs: number[]) {
  let me = 0, they = 0;
  for (let r = 0; r < Math.min(mine.length, theirs.length); r++) { if (mine[r] > theirs[r]) me++; else if (theirs[r] > mine[r]) they++; }
  const done = me >= WINS || they >= WINS;
  // the round to play next: one past the last both have played, once mine is in and theirs too
  const round = Math.min(mine.length, theirs.length);
  return { me, they, done, round, waiting: !done && mine.length > theirs.length, mine: mine.length };
}
