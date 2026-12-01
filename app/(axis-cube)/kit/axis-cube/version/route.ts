import { AXIS_VERSION } from "@/lib/axis-cube/version";

// The Cubes' latest version (3.2.4), for an app left open on a phone to ask whether a newer one is out. Made once, when
// the site is built, so each deploy answers with its own.
export const dynamic = "force-static";

export function GET() {
  return Response.json({ version: AXIS_VERSION }, { headers: { "Cache-Control": "no-store" } });
}
