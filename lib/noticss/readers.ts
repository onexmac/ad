import { cookies } from "next/headers";
import { kv, kvLive } from "@/lib/upstash";
import { CODE_LENGTH, CODE_LETTERS, docOf, mergeDocs, type ReaderDoc } from "./reader";

/*
 * Readers on the server (1.3.0). No account: a reader is a random id in a
 * cookie only the portal reads (httpOnly), and the document their devices
 * share (lib/noticss/reader.ts) is kept under it in Upstash. Linking a device
 * hands it the same id, through a short code that lasts ten minutes and works
 * once. Server code only.
 *
 * Keys: noticss:reader:<id> (the document, JSON; kept 400 days from its last
 * change), noticss:readers (every id, for what the pipeline learns from all
 * of them), noticss:pair:<code> (the id a code links to), noticss:paired:<code>
 * (a code that was used), noticss:rl:… (how often an address has asked).
 */

export const COOKIE = "nx_reader";
const ID = /^[A-Za-z0-9_-]{22}$/;
const KEEP_S = 400 * 86400;
export const readerKey = (id: string) => `noticss:reader:${id}`;
export const READERS = "noticss:readers";
export const pairKey = (code: string) => `noticss:pair:${code}`;
export const pairedKey = (code: string) => `noticss:paired:${code}`;
export const CODE = new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`);
export const CODE_S = 600;
/** The largest document taken (bytes of JSON). */
export const MAX_BYTES = 900_000;

export const live = kvLive;

export async function readerId(): Promise<string | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  return v && ID.test(v) ? v : null;
}

export async function setReader(id: string) {
  (await cookies()).set(COOKIE, id, { httpOnly: true, secure: true, sameSite: "lax", path: "/kit/noticss", maxAge: KEEP_S });
}

export function newId(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function newCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...b].map((x) => CODE_LETTERS[x % CODE_LETTERS.length]).join("");
}

export async function docAt(id: string): Promise<ReaderDoc | null> {
  const [s] = (await kv([["GET", readerKey(id)]])) as [string | null];
  if (!s) return null;
  try {
    return docOf(JSON.parse(s));
  } catch {
    return null;
  }
}

/** Merges `doc` into what is kept under `id`, keeps it, and returns the result. */
export async function mergeInto(id: string, doc: ReaderDoc): Promise<ReaderDoc> {
  const kept = await docAt(id);
  const merged = kept ? mergeDocs(kept, doc) : doc;
  await kv([
    ["SET", readerKey(id), JSON.stringify(merged), "EX", KEEP_S],
    ["SADD", READERS, id],
  ]);
  return merged;
}

/** A document from a request body, or null (not JSON, too large, not well formed). */
export async function bodyDoc(request: Request, field?: string): Promise<{ doc: ReaderDoc | null; rest: Record<string, unknown> } | null> {
  const text = await request.text();
  if (text.length > MAX_BYTES) return null;
  try {
    const body = JSON.parse(text) as Record<string, unknown>;
    const doc = docOf(field ? body[field] : body);
    return { doc, rest: body };
  } catch {
    return null;
  }
}

/**
 * At most `max` asks per `windowS` seconds from one address, per kind. The
 * address is kept only as a hash, and only for the window.
 */
export async function allowed(request: Request, kind: string, max: number, windowS: number): Promise<boolean> {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "?";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`noticss:${ip}`));
  const who = [...new Uint8Array(hash).slice(0, 8)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const key = `noticss:rl:${kind}:${who}:${Math.floor(Date.now() / 1000 / windowS)}`;
  const [n] = (await kv([
    ["INCR", key],
    ["EXPIRE", key, windowS],
  ])) as [number];
  return n <= max;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
