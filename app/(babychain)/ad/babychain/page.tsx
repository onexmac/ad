import { Babychain } from "@/components/babychain/Babychain";
import { readChangelog } from "@/lib/changelog";

const { version } = readChangelog("app/(babychain)/ad/babychain");

export default function Page() {
  return <Babychain version={version} />;
}
