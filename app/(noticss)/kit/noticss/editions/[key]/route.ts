import { SHELF } from "@/lib/noticss/editions";
import { editionIndex, paperOf } from "@/lib/noticss/store";

// One edition's paper (lib/noticss/editions.ts, Paper): what the app loads when
// the reader picks an earlier edition (1.2.6). Static per edition, refreshed
// when the pipeline publishes (lib/noticss/store.ts) or, failing that, hourly.
export const revalidate = 3600;

export async function generateStaticParams() {
  return (await editionIndex()).slice(0, SHELF).map((e) => ({ key: e.key }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const paper = /^\d{4}-\d{2}-\d{2}(-manana|-tarde)?$/.test(key) ? await paperOf(key) : null;
  if (!paper) return Response.json({ error: "no such edition" }, { status: 404 });
  return Response.json(paper);
}
