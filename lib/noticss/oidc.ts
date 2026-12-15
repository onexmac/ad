/*
 * Who may publish an edition (1.2.8): only Noticss's own workflow, running on
 * main in this repository. GitHub gives each run a signed token on request
 * (OpenID Connect; the workflow asks for it with `id-token: write`), and the
 * portal checks it against GitHub's published keys. So there is no secret to
 * keep in the repo, in Vercel or in Actions: a fork, a pull request or another
 * branch gets a token that names itself, and is turned away.
 *
 * The same check guards anything else the workflow asks the portal for (the
 * readers' taste, 1.3.0). Server code only.
 */

const ISSUER = "https://token.actions.githubusercontent.com";
export const AUDIENCE = "magi0s-noticss";
const REPOSITORY = "onexmac/nerv";
/** The repository's number, which a renamed or recreated one would not keep. */
const REPOSITORY_ID = "1310440708";
const WORKFLOW = `${REPOSITORY}/.github/workflows/noticss.yml@refs/heads/main`;
const SKEW = 60;

type Key = JsonWebKey & { kid?: string };

const bytes = (s: string) => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const json = (s: string) => JSON.parse(new TextDecoder().decode(bytes(s))) as Record<string, unknown>;

/** GitHub's keys, cached for an hour; fetched afresh once when a token names one not in hand (they rotate). */
async function keys(fresh: boolean): Promise<Key[]> {
  const res = await fetch(`${ISSUER}/.well-known/jwks`, fresh ? { cache: "no-store" } : { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  return ((await res.json()) as { keys?: Key[] }).keys ?? [];
}

/** True when the request carries a token GitHub signed for this repository's Noticss workflow on main. */
export async function fromWorkflow(request: Request): Promise<boolean> {
  try {
    const m = (request.headers.get("authorization") ?? "").match(/^Bearer\s+([\w-]+)\.([\w-]+)\.([\w-]+)$/);
    if (!m) return false;
    const [, h, p, sig] = m;
    const head = json(h);
    if (head.alg !== "RS256" || typeof head.kid !== "string") return false;
    let jwk = (await keys(false)).find((k) => k.kid === head.kid);
    if (!jwk) jwk = (await keys(true)).find((k) => k.kid === head.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(sig), new TextEncoder().encode(`${h}.${p}`));
    if (!ok) return false;
    const c = json(p);
    const now = Date.now() / 1000;
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    return (
      c.iss === ISSUER &&
      aud.includes(AUDIENCE) &&
      c.repository === REPOSITORY &&
      String(c.repository_id) === REPOSITORY_ID &&
      c.ref === "refs/heads/main" &&
      c.workflow_ref === WORKFLOW &&
      typeof c.exp === "number" &&
      c.exp > now - SKEW &&
      (typeof c.nbf !== "number" || c.nbf < now + SKEW)
    );
  } catch {
    return false;
  }
}
