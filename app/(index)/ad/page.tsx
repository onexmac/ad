import type { Metadata } from "next";
import { getSection } from "@/lib/apps";
import { byRecent } from "@/lib/apps-recent";
import { SectionHome } from "@/components/tech-index/SectionHome";

export const metadata: Metadata = { title: "AD · MAGI" };

// The most recently updated app first, as in /kit (its changelog's newest entry).
export default function Page() {
  const ad = getSection("ad");
  return <SectionHome section={{ ...ad, apps: byRecent(ad.apps) }} />;
}
