import { changelogResponse } from "@/lib/changelog";
import { HZ_DIR } from "../version";

// Cal35's list of changes, for the sheet the version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse(HZ_DIR);
}
