import fs from "node:fs";
import path from "node:path";
import { Essay } from "@/components/eukaryote/Essay";
import { EUK_DIR, EUK_VERSION } from "@/lib/eukaryote/version";

// The essay's text is Marcos's, kept as the HTML it was written in (article.html), read once when the site is built.
const ARTICLE = fs.readFileSync(path.join(process.cwd(), EUK_DIR, "article.html"), "utf8");

export default function Page() {
  return <Essay html={ARTICLE} version={EUK_VERSION} />;
}
