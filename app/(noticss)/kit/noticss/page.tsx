import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { paperOf } from "@/lib/noticss/store";
import { PaperB } from "@/components/noticss/PaperB";
import { NoticssLoading } from "@/components/loading/apps";

/* Noticss opens on B (sections and cards, the Paper grammar); A, the issue, is at /kit/noticss/a. */

export const metadata: Metadata = {
  title: "Noticss",
  // From the home screen, B runs up under the status bar (it fills it itself).
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Noticss" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#14110e",
  colorScheme: "light",
};

// Static, refreshed when the pipeline publishes an edition (lib/noticss/store.ts), and hourly at most otherwise.
export const revalidate = 3600;

export default async function Page() {
  // The latest edition only, with the storylines its suggestions draw from;
  // an earlier one loads when the reader picks it (1.2.6).
  const paper = await paperOf();
  if (!paper) notFound();
  return (
    <>
      <PaperB paper={paper} />
      <NoticssLoading />
    </>
  );
}
