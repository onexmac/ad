// Where preflight records the pages that passed, for the publish gate to read (one sha256 a line).
import os from "node:os";
import path from "node:path";
export const STAMP_PATH = path.join(os.tmpdir(), "eva-preflight");
