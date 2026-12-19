import { changelogResponse } from "@/lib/changelog";

// Sr. Cubo's list of changes, for the sheet its version opens. Made once, when the site is built.
export const dynamic = "force-static";

export function GET() {
  return changelogResponse("app/(sr-cubo)/kit/sr-cubo");
}
