import { changelogResponse } from "@/lib/changelog";
import { EUK_DIR } from "@/lib/eukaryote/version";

// Eukaryote's list of changes, for the sheet the version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse(EUK_DIR);
}
