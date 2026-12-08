import { UPDATR_VERSION } from "@/lib/updatr/version";
import { editions } from "@/lib/updatr/editions";
import { stampOf } from "@/lib/updatr/stamp";

// What the site was built with: the version, read from the app's CHANGELOG.md (docs/changelog.md), and the newest
// edition it carries (each edition's commit builds the site). The app asks for both to know when a newer Updatr is
// live, a push or a new edition (components/updatr/NewVersion.tsx).
export const dynamic = "force-static";
export function GET() {
  return Response.json({ version: UPDATR_VERSION, edition: editions[0] ? stampOf(editions[0]) : null });
}
