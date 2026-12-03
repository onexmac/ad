import { loadShelf } from "@/lib/hunny/load";
import { Reader } from "./Reader";

export default function Page() {
  return <Reader books={loadShelf()} />;
}
