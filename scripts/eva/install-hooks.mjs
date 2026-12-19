// Puts Eva's gates (scripts/eva/gate.mjs) where Claude Code reads them. A repo's own .claude/settings.json only
// loads when the repo is the session's root; MAGI sessions run from the folder above both repos (/home/user), so
// the hooks go into the user's settings (~/.claude/settings.json), which load in any session and are re-read live.
// Run by /magi0s (seele) at boot, and by the environment's setup script before Claude starts. Safe to run twice.
//
//   node scripts/eva/install-hooks.mjs [settings.json]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NERV = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const target = process.argv[2] || path.join(os.homedir(), ".claude/settings.json");
const ours = JSON.parse(fs.readFileSync(path.join(NERV, ".claude/settings.json"), "utf8")).hooks;

let s = {};
try { s = JSON.parse(fs.readFileSync(target, "utf8")); } catch {}
s.hooks ||= {};
for (const [event, groups] of Object.entries(ours)) {
  // drop any earlier copy of ours, keep everything else
  const kept = (s.hooks[event] || []).filter((g) => !JSON.stringify(g).includes("scripts/eva/gate.mjs"));
  s.hooks[event] = [...kept, ...groups];
}
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(s, null, 2) + "\n");
console.log(`Eva's gates installed in ${target}`);
