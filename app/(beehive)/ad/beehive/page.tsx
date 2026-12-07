import { Beehive } from "@/components/beehive/Beehive";
import { readChangelog } from "@/lib/changelog";

const { version } = readChangelog("app/(beehive)/ad/beehive");

export default function Page() {
  return <Beehive version={version} />;
}
