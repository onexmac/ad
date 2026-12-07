import { changelogResponse } from "@/lib/changelog";
import { S2_DIR } from "@/lib/s2engine/version";

// s2 Engine's list of changes, for the sheet the version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse(S2_DIR);
}
