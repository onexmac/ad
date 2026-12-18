import { changelogResponse } from "@/lib/changelog";

export const dynamic = "force-static";
export function GET() {
  return changelogResponse("app/(babychain)/ad/babychain");
}
