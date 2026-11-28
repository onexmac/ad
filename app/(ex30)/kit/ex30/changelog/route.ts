import { changelogResponse } from "@/lib/changelog";
import { EX30_DIR } from "@/lib/ex30/version";

// EX30's list of changes, for the sheet the version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse(EX30_DIR);
}
