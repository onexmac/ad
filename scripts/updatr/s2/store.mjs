/**
 * s2 engine: where it keeps things between runs. On GitHub, the portal's
 * route (app/(updatr)/kit/updatr/s2/route.ts) on Redis, shown the token GitHub
 * signs for the run; on a laptop, a folder (UPDATR_S2_LOCAL); with neither,
 * nothing is kept and the run reads the feeds itself.
 *
 *   recent(days)   the stories the collector read in the last days
 *   put(day, list) a day's stories (one per key: a story read again is replaced)
 *   spent()        what Updatr's model use has cost this month, in dollars
 *   charge(usd)    adds a call's cost to the month's ledger
 *   log(run)       a run's summary
 *
 * Also the price list a call's cost is worked out from (costOf) and the
 * month's cap (capOf): the ledger is what keeps the bill under it.
 */
import fs from "node:fs/promises";
import path from "node:path";

const SITE = process.env.UPDATR_SITE || "https://magi0s.vercel.app";
const AUDIENCE = "magi0s.vercel.app/kit/updatr";
const ROUTE = `${SITE}/kit/updatr/s2`;

/** Dollars per million tokens (input, output, cache read; a cache write is 1.25 × input), by the model's family. */
const PRICE = { opus: [4, 20, 0.4], sonnet: [2, 10, 0.1], haiku: [0.1, 0.5, 0.01] };
/** A web search, in dollars ($10 a thousand). */
const SEARCH = 0.01;

/** What a call cost, from its usage. A model the list doesn't know is charged as the dearest. */
export function costOf(model, usage = {}) {
  const fam = Object.keys(PRICE).find((f) => String(model).includes(f)) ?? "opus";
  const [inp, out, read] = PRICE[fam];
  const tokens =
    (usage.input_tokens ?? 0) * inp + (usage.output_tokens ?? 0) * out + (usage.cache_creation_input_tokens ?? 0) * inp * 1.25 + (usage.cache_read_input_tokens ?? 0) * read;
  return tokens / 1e6 + (usage.server_tool_use?.web_search_requests ?? 0) * SEARCH;
}

/** The month's cap in dollars: the repository variable UPDATR_S2_CAP, else the rules'. */
export const capOf = (rules) => Number(process.env.UPDATR_S2_CAP) || rules.cap.month;

const month = () => new Date(Date.now() - 6 * 3600000).toISOString().slice(0, 7);
const dayAgo = (n) => new Date(Date.now() - 6 * 3600000 - n * 86400000).toISOString().slice(0, 10);

/**
 * The run's token, made out to the portal. A fresh one each time when the run
 * can ask GitHub for it (they last minutes, a run can take longer), else the
 * one the workflow put in UPDATR_RUN_TOKEN.
 */
async function token() {
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const bearer = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (url && bearer) {
    try {
      const res = await fetch(`${url}&audience=${encodeURIComponent(AUDIENCE)}`, { headers: { Authorization: `bearer ${bearer}` }, signal: AbortSignal.timeout(10000) });
      const out = await res.json();
      if (out?.value) return out.value;
    } catch {}
  }
  return process.env.UPDATR_RUN_TOKEN || null;
}

function remote() {
  const call = async (method, body, query = "") => {
    const t = await token();
    if (!t) throw new Error("no run token");
    const res = await fetch(`${ROUTE}${query}`, {
      method,
      headers: { Authorization: `Bearer ${t}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    const out = await res.json().catch(() => null);
    if (!res.ok || !out?.live) throw new Error(`s2 store: ${res.status}${out?.error ? ` ${out.error}` : out?.live === false ? " no database" : ""}`);
    return out;
  };
  let snapshot = null;
  return {
    kind: "redis",
    async recent(days) {
      snapshot = await call("GET", null, `?days=${days}`);
      return snapshot.candidates;
    },
    async put(day, list) {
      // The route takes a few hundred at a time.
      let stored = 0;
      for (let i = 0; i < list.length; i += 300) stored += (await call("POST", { op: "put", day, candidates: list.slice(i, i + 300) })).stored;
      return stored;
    },
    async spent() {
      return (snapshot && snapshot.month === month() ? snapshot : await call("GET", null, "?days=1")).spend;
    },
    async charge(usd, note) {
      const out = await call("POST", { op: "charge", usd, note });
      if (snapshot) snapshot.spend = out.spend;
      return out.spend;
    },
    async log(run) {
      await call("POST", { op: "log", run });
    },
  };
}

function local(dir) {
  const file = (name) => path.join(dir, name);
  const read = async (name, fallback) => JSON.parse(await fs.readFile(file(name), "utf8").catch(() => JSON.stringify(fallback)));
  const write = async (name, v) => {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(file(name), JSON.stringify(v, null, 1));
  };
  return {
    kind: `folder ${dir}`,
    async recent(days) {
      const seen = new Map();
      for (let i = 0; i < days; i++) for (const c of Object.values(await read(`cand-${dayAgo(i)}.json`, {}))) if (!seen.has(c.key)) seen.set(c.key, c);
      return [...seen.values()];
    },
    async put(day, list) {
      const have = await read(`cand-${day}.json`, {});
      for (const c of list) have[c.key] = c;
      await write(`cand-${day}.json`, have);
      return list.length;
    },
    async spent() {
      return (await read(`spend-${month()}.json`, { usd: 0 })).usd;
    },
    async charge(usd) {
      const now = (await this.spent()) + usd;
      await write(`spend-${month()}.json`, { usd: now });
      return now;
    },
    async log(run) {
      const runs = await read("log.json", []);
      await write("log.json", [{ ...run, at: new Date().toISOString() }, ...runs].slice(0, 60));
    },
  };
}

/** Nothing kept: the run reads the feeds itself and spends nothing it can't count. */
const none = {
  kind: "none",
  recent: async () => [],
  put: async () => 0,
  spent: async () => 0,
  charge: async (usd) => usd,
  log: async () => {},
};

/** The store this run can reach: a folder if UPDATR_S2_LOCAL names one, else the portal's, else none. */
export async function openStore() {
  if (process.env.UPDATR_S2_LOCAL) return local(process.env.UPDATR_S2_LOCAL);
  if (!(await token())) return none;
  return remote();
}
