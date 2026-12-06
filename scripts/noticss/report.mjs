#!/usr/bin/env node
/**
 * Noticss: prints what the app reported (1.3.2): pages the browser ended,
 * errors, failed promises (lib/noticss/telemetry.ts). Run by the workflow
 * with `report: yes`, the only place that can read them (its GitHub token,
 * scripts/noticss/portal.mjs); the run's log holds the report.
 */
import { PORTAL, token } from "./portal.mjs";

const res = await fetch(`${PORTAL}/kit/noticss/telemetry`, { headers: { authorization: `Bearer ${await token()}` } });
if (!res.ok) {
  console.error(`telemetry: ${res.status} ${await res.text()}`);
  process.exit(1);
}
const list = await res.json();
const counts = list.reduce((m, e) => ((m[e.kind] = (m[e.kind] ?? 0) + 1), m), {});
console.log(`${list.length} reports, newest first: ${Object.entries(counts).map(([k, n]) => `${n} ${k}`).join(", ") || "none"}\n`);
for (const e of list) {
  const s = e.stats ?? {};
  const lines = [
    `── ${e.at} · ${e.kind} · ${e.commit || "?"} · ${e.page} · ${e.screen}${e.standalone ? " · home screen" : ""}`,
    `   ${String(e.ua ?? "").slice(0, 160)}`,
  ];
  if (e.kind === "killed")
    lines.push(
      `   ${e.wasVisible ? "in view" : `out of view${e.hiddenForS != null ? ` for ${e.hiddenForS}s` : ""}`} · ran ${e.ranS}s · back after ${e.gapS}s · nav ${e.nav}`,
      `   last: ${s.nodes} elements, ${s.imgs} photos, ${s.photoMB} MB of photo pixels (peak ${e.peakMB} MB)${s.heapMB != null ? `, heap ${s.heapMB} MB` : ""}`,
    );
  else lines.push(`   ${e.message}`, ...(e.where ? [`   at ${e.where}`] : []), ...String(e.stack ?? "").split("\n").slice(0, 6).map((l) => `     ${l}`));
  if (e.crumbs?.length) lines.push(`   crumbs: ${e.crumbs.map(([t, c]) => `${t}s ${c}`).join(" → ")}`);
  console.log(lines.join("\n") + "\n");
}
