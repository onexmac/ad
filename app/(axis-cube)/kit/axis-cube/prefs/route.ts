import { PREF_COOKIE, packPrefs, parsePrefs } from "@/lib/axis-cube/prefs";

// The Cubes' settings, kept for the player (3.3.9; lib/axis-cube/prefs.js). POST: the controls and the audio as the app
// has them, as plain text; the answer sets them as a cookie. Nothing is stored here: the cookie is the store. It has
// to come from the server because a phone's browser cuts short what a page's own scripts keep (Safari: a week without
// a visit), and leaves alone a cookie its site's server set.
export const dynamic = "force-dynamic";

const LIFE = 400 * 24 * 60 * 60;                           // seconds: as long as a browser lets a cookie live

export async function POST(request: Request) {
  const text = await request.text().catch(() => "");
  if (text.length > 64) return new Response(null, { status: 413 });
  const prefs = parsePrefs(text.trim());
  if (!prefs) return new Response(null, { status: 400 });
  // written out again from the numbers read: digits and dots, whatever was sent
  const value = packPrefs(prefs, Date.now() / 86_400_000);
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": `${PREF_COOKIE}=${value}; Path=/kit/axis-cube; Max-Age=${LIFE}; SameSite=Lax${secure}`, "Cache-Control": "no-store" },
  });
}
