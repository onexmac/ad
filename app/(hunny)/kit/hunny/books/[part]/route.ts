import { siteShelf } from "@/lib/hunny/load";

// Hunny's books, in parts (lib/hunny/parts.ts): each edition's head (`pooh.en.head.json`: its binding, its
// contents and its first pages) and its rest (`pooh.en.rest.json`: the words after those). Every file is made
// with the site, from the books' folders, and nothing else is answered here. The page asks for a file by its name
// and its version (`?v=`, a hash of the file), which next.config.ts lets the browser keep for good.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return siteShelf().files.map((f) => ({ part: f.name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ part: string }> }) {
  const { part } = await params;
  const file = siteShelf().files.find((f) => f.name === part);
  if (!file) return new Response("", { status: 404 });
  return new Response(file.body, { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
