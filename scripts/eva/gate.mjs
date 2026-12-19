// Eva's gates (Marcos, 18 Dec, dogma: "Can the Eva system make you check that before anything else?").
// Claude Code runs these as hooks, so Claude can't skip them (`scripts/eva/install-hooks.mjs` puts them in place):
//
//   pre  (PreToolUse)   app code in this repo (app/, components/, lib/, scripts/, public/) can't be written, by
//                       Edit/Write or by a shell command, until docs/checklist.md has been read this session;
//                       an app's artifact (an HTML page with the vvv frame) can't be published until that exact
//                       file passed `scripts/eva/preflight.mjs`.
//   post (PostToolUse)  reading docs/checklist.md opens the first gate.
//
// It holds Claude to the checklist; it is not a lock against anyone. A hook that fails lets the call through.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { STAMP_PATH as STAMP } from "./stamp.mjs";

const NERV = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHECKLIST = path.join(NERV, "docs/checklist.md");
const mode = process.argv[2];

let input = {};
try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch { process.exit(0); }
const tool = input.tool_name || "";
const ti = input.tool_input || {};
const read = path.join(os.tmpdir(), `eva-checklist-${input.session_id || "session"}`);

const deny = (reason) => {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }));
  process.exit(0);
};

if (mode === "post") {
  const c = ti.command || "";
  if ((tool === "Read" && path.resolve(ti.file_path || "") === CHECKLIST) || (tool === "Bash" && /docs\/checklist\.md/.test(c) && /\b(cat|sed|head|tail|less)\b/.test(c)))
    fs.writeFileSync(read, new Date().toISOString());
  process.exit(0);
}

const FIRST = `Eva: read ${CHECKLIST} first (the Read tool, whole file). It is nerv's checklist; app code waits until it has been read this session.`;
const inApp = (p) => {
  const r = path.relative(NERV, path.resolve(input.cwd || NERV, p));
  return !r.startsWith("..") && /^(app|components|lib|scripts|public)\//.test(r);
};

if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool)) {
  const p = ti.file_path || ti.notebook_path;
  if (p && inApp(p) && !fs.existsSync(read)) deny(FIRST);
}

if (tool === "Bash") {
  const c = (ti.command || "").replace(/\d?>\s*\/dev\/null|2>&1/g, "");
  const here = (input.cwd || "").startsWith(NERV) || c.includes(NERV) || /(^|[\s"'=:])(\.\/)?nerv\//.test(c) || /git -C \S*nerv/.test(c);
  // anything that can write a file (the fresh-chat test, 18 Dec, found `touch` slipping past); not git merge,
  // which /magi0s runs on nerv at boot (step 1) before it reads the checklist (step 6)
  const writes = /\b(sed|perl)\s+-\w*i|[^<>&\d]>{1,2}\s*[^\s&|]|\b(tee|touch|mkdir|ln|chmod|chown|truncate|dd|install|patch|cp|mv|rm|rsync|unzip|tar|python3?|node|npx|npm|pnpm|yarn|bun|ruby|deno)\b|\bgit\s+(add|commit|push|apply|am|checkout|restore|reset|stash|mv|rm|rebase|cherry-pick)\b/.test(c);
  if (here && writes && !fs.existsSync(read) && !/docs\/checklist\.md/.test(c)) deny(FIRST + " Shell commands that write in nerv wait too.");
}

if (/^mcp__claude-artifacts__publish_(files|version)$/.test(tool)) {
  const pages = [];
  if (typeof ti.content === "string") pages.push({ name: "content", body: ti.content });
  for (const f of ti.files || []) if (f.path && /\.html?$/i.test(f.path) && fs.existsSync(f.path)) pages.push({ name: f.path, body: fs.readFileSync(f.path, "utf8") });
  const passed = new Set(fs.existsSync(STAMP) ? fs.readFileSync(STAMP, "utf8").split("\n") : []);
  for (const pg of pages) {
    if (!pg.body.includes("data-vvv")) continue; // not an app build
    const sum = crypto.createHash("sha256").update(pg.body).digest("hex");
    if (!passed.has(sum))
      deny(`Eva: ${pg.name} is an app build that hasn't passed preflight as it is now. Run \`node ${NERV}/scripts/eva/preflight.mjs <slug> ${pg.name === "content" ? "<the page>" : pg.name}\`, fix what it lists, answer its (eye) lines in your message, then publish.`);
  }
}
process.exit(0);
