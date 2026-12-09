import type { Metadata } from "next";
import { getSection } from "@/lib/apps";
import { byRecent } from "@/lib/apps-recent";
import { SectionHome } from "@/components/tech-index/SectionHome";

export const metadata: Metadata = { title: "Kit · MAGI" };

// The most recently updated app on top (its changelog's newest date, read at build: every push re-sorts it).
export default function Page() {
  const kit = getSection("kit");
  return <SectionHome section={{ ...kit, apps: byRecent(kit.apps) }} />;
}
