import type { Metadata, Viewport } from "next";
import { franchises, items } from "@/data/updatr/items";
import { IndexScreen } from "@/components/updatr/IndexScreen";
import { PaperLook } from "@/components/updatr/PaperLook";

export const metadata: Metadata = { title: "Updatr — B" };
// The light look's ground (the first --base-ground in globals.css), for the browser's bars.
export const viewport: Viewport = { themeColor: "#edebe6", colorScheme: "light" };

export default function Page() {
  return (
    <>
      <PaperLook />
      <IndexScreen items={items} franchises={franchises} />
    </>
  );
}
