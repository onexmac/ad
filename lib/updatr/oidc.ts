/**
 * Is this request the edition's own run? GitHub gives a workflow run a short
 * signed token saying which repository and branch it runs for (OpenID
 * Connect); the daily edition asks for one and shows it here. Checking it
 * needs no secret on either side: the signature is verified against GitHub's
 * public keys, then the claims are read. Server only.
 */
const ISSUER = "https://token.actions.githubusercontent.com";
const JWKS_URL = `${ISSUER}/.well-known/jwks`;

/** Who the token must be made out to (the workflow asks for this audience). */
export const AUDIENCE = "magi0s.vercel.app/kit/updatr";

export type Jwk = { kid?: string; kty?: string; n?: string; e?: string };
export type Want = { audience: string; repository: string; ref: string };

let cache: { at: number; keys: Jwk[] } | null = null;
const HOUR = 3_600_000;

async function githubKeys(fresh = false): Promise<Jwk[]> {
  if (cache && !fresh && Date.now() - cache.at < HOUR) return cache.keys;
  const res = await fetch(JWKS_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  const keys = ((await res.json()) as { keys?: Jwk[] }).keys ?? [];
  cache = { at: Date.now(), keys };
  return keys;
}

const part = (s: string) => Buffer.from(s, "base64url");
const json = (s: string): Record<string, unknown> | null => {
  try {
    const v = JSON.parse(part(s).toString("utf8"));
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
};

/**
 * The token's claims if GitHub signed it, it is in date, and it was made out
 * to `want` (audience, repository, branch); else null. `opts` is for tests:
 * the keys to check against, and the time.
 */
export async function verifyRunToken(token: string, want: Want, opts: { keys?: Jwk[]; now?: number } = {}): Promise<Record<string, unknown> | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const header = json(parts[0]);
  const claims = json(parts[1]);
  if (!header || !claims || header.alg !== "RS256" || typeof header.kid !== "string") return null;

  const find = (keys: Jwk[]) => keys.find((k) => k.kid === header.kid && k.kty === "RSA" && k.n && k.e);
  let jwk = opts.keys ? find(opts.keys) : find(await githubKeys());
  // GitHub rotates its keys: one we have not seen may be new.
  if (!jwk && !opts.keys) jwk = find(await githubKeys(true));
  if (!jwk) return null;

  let ok = false;
  try {
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, part(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  } catch {
    return null;
  }
  if (!ok) return null;

  const now = (opts.now ?? Date.now()) / 1000;
  const SKEW = 60;
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (claims.iss !== ISSUER || !aud.includes(want.audience)) return null;
  if (typeof claims.exp !== "number" || claims.exp < now - SKEW) return null;
  if (typeof claims.nbf === "number" && claims.nbf > now + SKEW) return null;
  if (claims.repository !== want.repository || claims.ref !== want.ref) return null;
  return claims;
}
