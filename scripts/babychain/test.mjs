// Runs Babychain's tests: bundles lib/babychain/babychain.test.ts with esbuild and hands it to node's test runner.
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/babychain/test.mjs
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "babychain-")), "test.mjs");
await esbuild.build({ entryPoints: [path.join(ROOT, "lib/babychain/babychain.test.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
const r = spawnSync(process.execPath, ["--test", out], { stdio: "inherit" });
process.exit(r.status ?? 1);
