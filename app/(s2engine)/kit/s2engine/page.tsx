import fs from "node:fs";
import path from "node:path";
import { Drawing } from "@/components/s2engine/Drawing";
import { S2_DIR, S2_VERSION } from "@/lib/s2engine/version";

// The drawing is plain HTML (drawing.html), read once when the site is built, with the app's version in its title block.
const DRAWING = fs.readFileSync(path.join(process.cwd(), S2_DIR, "drawing.html"), "utf8").replaceAll("{{VERSION}}", S2_VERSION);

export default function Page() {
  return <Drawing html={DRAWING} />;
}
