import { addressOf, allow, live } from "@/lib/kv";
import { AUDIENCE, verifyRunToken } from "@/lib/updatr/oidc";
import { readerDigest } from "@/lib/updatr/syncServer";

// What the daily research may know of the reader: the ids of the entries they
// liked, turned down, follow and opened, with the share of each taken in, the
// ids of those they saw (its topics stay closed until they move), and the
// algorithm's mix in numbers (lib/updatr/syncState.ts, digest). Only the
// edition's own run may ask: it shows the token GitHub signs for a workflow
// run of this repository on main (lib/updatr/oidc.ts). Ids, which the run
// looks up in the editions it already has; the one text is the reader's
// comments, their own words, which the run reads as theirs and never as
// instructions (scripts/updatr/s2/comments.mjs), and never logs.
export const dynamic = "force-dynamic";

const REPOSITORY = "onexmac/nerv";
const REF = "refs/heads/main";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  if (!live) return json({ live: false });
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ live: true, error: "no token" }, 401);
  try {
    if (!(await allow(`updatr:rate:taste:${addressOf(request)}`, 20))) return json({ live: true, error: "slow down" }, 429);
    const claims = await verifyRunToken(token, { audience: AUDIENCE, repository: REPOSITORY, ref: REF });
    if (!claims) return json({ live: true, error: "not the edition's run" }, 403);
    const reader = await readerDigest();
    return json(reader ? { live: true, reader: true, ...reader } : { live: true, reader: false });
  } catch {
    return json({ live: false }, 503);
  }
}
