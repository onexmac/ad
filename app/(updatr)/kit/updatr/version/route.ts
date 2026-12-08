import { UPDATR_VERSION } from "@/lib/updatr/version";

// The version the site was built at, read from the app's CHANGELOG.md (docs/changelog.md). The app asks for it to know
// when a newer one is live (components/updatr/NewVersion.tsx). Editions are content: they leave it as it is.
export const dynamic = "force-static";
export function GET() {
  return Response.json({ version: UPDATR_VERSION });
}
