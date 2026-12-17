import { changelogResponse } from "@/lib/changelog";

// Red Queen's list of changes, for the sheet its version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse("app/(red-queen)/kit/red-queen");
}
