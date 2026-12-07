import { changelogResponse } from "@/lib/changelog";
import { UPDATR_DIR } from "@/lib/updatr/version";

// The list of changes, read from the app's CHANGELOG.md when the site is built (docs/changelog.md).
export const dynamic = "force-static";
export function GET() {
  return changelogResponse(UPDATR_DIR);
}
