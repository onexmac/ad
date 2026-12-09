import { Kpi } from "@/components/kpi/Kpi";
import { readChangelog } from "@/lib/changelog";

const { version } = readChangelog("app/(kpi)/ad/kpi");

export default function Page() {
  return <Kpi version={version} />;
}
