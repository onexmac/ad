import { readChangelog } from "@/lib/changelog";
import { loadPopular, loadShelf } from "@/lib/hunny/load";
import { Reader } from "./Reader";

export default function Page() {
  const books = loadShelf();
  return <Reader books={books} popular={loadPopular(books)} version={readChangelog("app/(hunny)/kit/hunny").version} />;
}
