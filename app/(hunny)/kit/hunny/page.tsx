import { readChangelog } from "@/lib/changelog";
import { loadShelf } from "@/lib/hunny/load";
import { Reader } from "./Reader";

export default function Page() {
  return <Reader books={loadShelf()} version={readChangelog("app/(hunny)/kit/hunny").version} />;
}
