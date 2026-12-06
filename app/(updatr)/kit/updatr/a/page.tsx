import type { Metadata, Viewport } from "next";
import { franchises, items } from "@/data/updatr/items";
import { GridScreen } from "@/components/updatr/GridScreen";
import { PaperLook } from "@/components/updatr/PaperLook";

export const metadata: Metadata = { title: "Updatr — A" };
// The light look's ground (the first --base-ground in globals.css), for the browser's bars.
export const viewport: Viewport = { themeColor: "#edebe6", colorScheme: "light" };

export default function Page() {
  return (
    <>
      <PaperLook />
      <GridScreen items={items} franchises={franchises} />
    </>
  );
}
