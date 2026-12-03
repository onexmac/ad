/**
 * Noticss: talking to the portal from the workflow. The portal knows the
 * workflow by the token GitHub signs for each run (OpenID Connect; the
 * workflow has `id-token: write`), checked in lib/noticss/oidc.ts, so there
 * is no key to keep. Outside the workflow there is no token, and `token()`
 * says so.
 */

export const PORTAL = (process.env.NOTICSS_PORTAL || "https://magi0s.vercel.app").replace(/\/$/, "");
const AUDIENCE = "magi0s-noticss";

/** True when this runs where GitHub can give the token. */
export const inWorkflow = () => !!(process.env.ACTIONS_ID_TOKEN_REQUEST_URL && process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN);

/** A fresh token for this run (they last minutes, so one per request). */
export async function token() {
  if (!inWorkflow()) throw new Error("no GitHub token: this runs in the workflow, which needs `id-token: write`");
  const res = await fetch(`${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${AUDIENCE}`, {
    headers: { authorization: `bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` },
  });
  if (!res.ok) throw new Error(`GitHub token: ${res.status}`);
  return (await res.json()).value;
}
