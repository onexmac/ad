// Preflight: the checklist's (script) lines, run on an app's build before it reaches Marcos (docs/checklist.md).
// The publish gate (scripts/eva/gate.mjs) lets an app's artifact out only once this exact file has passed here.
//
//   node scripts/eva/preflight.mjs <slug> <artifact.html>
//
// Checks: the app's source for haptics, icon strokes and inline colours; harmonics and strips on the built page, first screen
// and every state in scripts/harmonics/states/<slug>.mjs; a changelog once the app is live. Then it prints the
// (eye) lines for Claude to answer in the turn. Exit 0 and a stamp when every check passes.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { STAMP_PATH } from "./stamp.mjs";

const NERV = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [slug, page] = process.argv.slice(2);
if (!slug || !page || !fs.existsSync(page)) {
  console.error("usage: node scripts/eva/preflight.mjs <slug> <artifact.html>");
  process.exit(2);
}
const fails = [], warns = [];
const rel = (p) => path.relative(NERV, p);

// ----- the app's source -----
const roots = [`components/${slug}`, `lib/${slug}`];
const findApp = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.name === slug && /\/(kit|ad)$/.test(dir)) return p;
    const f = findApp(p);
    if (f) return f;
  }
};
const appDir = findApp(path.join(NERV, "app"));
if (appDir) roots.push(rel(appDir));
const files = [];
const walk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(tsx?|jsx?|mjs|css)$/.test(e.name)) files.push(p); } };
roots.forEach((r) => walk(path.join(NERV, r)));
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  const lines = src.split("\n");
  lines.forEach((l, i) => {
    const at = `${rel(f)}:${i + 1}`;
    if (/navigator\.vibrate/.test(l)) fails.push(`${at}  haptics go through lib/histok/haptic.ts (navigator.vibrate does nothing on iPhone)`);
    if (/stroke-?[lL]inecap["']?\s*[:=]\s*["'{ ]*round|stroke-?[lL]inejoin["']?\s*[:=]\s*["'{ ]*round/.test(l)) fails.push(`${at}  icons are hairlines with square caps and mitred joins (playbook, Principles 7)`);
    // (themeColor is the browser's bar, set in metadata where a token can't reach)
    if (/\.(tsx?|jsx?)$/.test(f) && !/^\s*(\/\/|\*)/.test(l) && !/themeColor/.test(l) && /["'`]#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*\d/.test(l)) fails.push(`${at}  a colour in code: colours are tokens in the app's stylesheet`);
  });
}

// ----- harmonics on the built page, its states included -----
const statesFile = path.join(NERV, `scripts/harmonics/states/${slug}.mjs`);
if (!fs.existsSync(statesFile)) warns.push(`no scripts/harmonics/states/${slug}.mjs: only the first screen's corners are checked (menus, sheets and edits are not)`);
const body = fs.readFileSync(page);
const server = http.createServer((req, res) => {
  if (req.url.split("?")[0] === `/${slug}.html`) { res.writeHead(200, { "content-type": "text/html" }); res.end(body); }
  else { const p = path.join(path.dirname(page), decodeURIComponent(req.url.split("?")[0])); if (fs.existsSync(p) && fs.statSync(p).isFile()) { res.writeHead(200); res.end(fs.readFileSync(p)); } else { res.writeHead(404); res.end(); } }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();
const audit = await new Promise((resolve) => {
  // async so the server above keeps answering while the audit runs
  import("node:child_process").then(({ spawn }) => {
    const ch = spawn(process.execPath, [path.join(NERV, "scripts/harmonics/audit.mjs"), `http://127.0.0.1:${port}`, `/${slug}.html`], { cwd: NERV });
    let out = "";
    ch.stdout.on("data", (d) => (out += d));
    ch.stderr.on("data", (d) => (out += d));
    ch.on("close", (code) => resolve({ code, out }));
  });
});
server.close();
console.log(audit.out.trim());
if (audit.code !== 0) fails.push("harmonics or strips: the corners or strips above miss (CLAUDE.md, harmonics and Strips)");

// ----- changelog, once the app is live -----
const apps = JSON.parse(fs.readFileSync(path.join(NERV, "lib/apps.json"), "utf8"));
const live = apps.sections.some((s) => s.apps.some((a) => a.slug === slug && !a.external));
if (live && !(appDir && fs.existsSync(path.join(appDir, "CHANGELOG.md")))) fails.push(`a live app keeps a CHANGELOG.md in its folder (docs/changelog.md)`);

// ----- verdict -----
for (const w of warns) console.log(`warn  ${w}`);
for (const f of fails) console.log(`FAIL  ${f}`);
// the numbered (eye) items, each joined back onto one line
const eye = (fs.readFileSync(path.join(NERV, "docs/checklist.md"), "utf8").match(/^\d+\. \(eye\)[^]*?(?=\n\d+\. |\n## |\n*(?![^]))/gm) || []).map((l) => l.replace(/\s+/g, " ").replace(/^(\d+)\. \(eye\) /, "$1. ").trim());
if (fails.length) {
  console.log(`\npreflight: ${fails.length} to fix before ${path.basename(page)} goes out`);
  process.exit(1);
}
fs.appendFileSync(STAMP_PATH, crypto.createHash("sha256").update(body).digest("hex") + "\n");
console.log(`\npreflight: passed. Now answer each (eye) line in your message, one line each, before publishing:`);
for (const l of eye) console.log(`  · ${l}`);
