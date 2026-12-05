import { readChangelog } from "@/lib/changelog";
import { siteShelf } from "@/lib/hunny/load";
import { Reader } from "./Reader";

// The page carries the shelf's catalogue and none of the books' words: each edition is fetched in two parts
// (lib/hunny/parts.ts), served by books/[part]/route.ts.
export default function Page() {
  return <Reader shelf={siteShelf().shelf} version={readChangelog("app/(hunny)/kit/hunny").version} />;
}
