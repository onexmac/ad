import { readChangelog } from "@/lib/changelog";
import { SrCubo } from "@/components/sr-cubo/SrCubo";

// The version comes from CHANGELOG.md when the site is built, so it is in the page from the first paint; the list of
// changes it opens is served by ./changelog and fetched only when it is opened.
export const dynamic = "force-static";

export default function Page() {
  const { version } = readChangelog("app/(sr-cubo)/kit/sr-cubo");
  return <SrCubo version={version} />;
}
