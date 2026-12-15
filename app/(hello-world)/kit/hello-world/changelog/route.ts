import { changelogResponse } from "@/lib/changelog";
import { HW_DIR } from "../version";

// Hello World's list of changes, for the sheet the version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse(HW_DIR);
}
