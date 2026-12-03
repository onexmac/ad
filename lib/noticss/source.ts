"use client";

import type { Earlier, Paper } from "./editions";

/*
 * Where the app gets what the page did not bring (1.2.6): an earlier edition
 * when the reader picks it, and the earlier versions of followed storylines
 * the edition at hand does not carry. On the web, from the portal's routes
 * (cached by the CDN); in the artifact, from the files it carries.
 */
export type PaperSource = {
  /** True on the web: the portal is there, so the reader's devices can be kept in step (1.3.0). */
  live?: boolean;
  paper: (key: string) => Promise<Paper>;
  storylines: (ids: string[], before: string) => Promise<Earlier>;
};

const memo = new Map<string, Promise<unknown>>();
function once<T>(key: string, make: () => Promise<T>): Promise<T> {
  let p = memo.get(key) as Promise<T> | undefined;
  if (!p) {
    p = make();
    memo.set(key, p);
    // A failure is not kept: the next ask tries again.
    p.catch(() => memo.delete(key));
  }
  return p;
}

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.json()) as T;
}

export const webSource: PaperSource = {
  live: true,
  paper: (key) => once(`p:${key}`, () => json<Paper>(`/kit/noticss/editions/${key}`)),
  storylines: (ids, before) => {
    const list = [...ids].sort();
    return once(`s:${before}:${list.join(",")}`, () => json<Earlier>(`/kit/noticss/storylines?before=${before}&ids=${list.join(",")}`));
  },
};
