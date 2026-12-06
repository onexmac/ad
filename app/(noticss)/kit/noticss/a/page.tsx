import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { paperOf } from "@/lib/noticss/store";
import { IssueA } from "@/components/noticss/IssueA";
import { NoticssLoading } from "@/components/loading/apps";

/* Version A, the issue in Updatr's grammar. Noticss itself opens on B (/kit/noticss). */

export const metadata: Metadata = { title: "Noticss — A" };

export const revalidate = 3600;

export default async function Page() {
  const paper = await paperOf();
  if (!paper) notFound();
  return (
    <>
      <IssueA paper={paper} />
      <NoticssLoading />
    </>
  );
}
