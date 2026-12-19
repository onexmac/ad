// harmonics audit: every rounded shape that sits inside another rounded shape, checked against
// harmonics(R, gap, own) (lib/harmonics.ts; the rule: CLAUDE.md, docs/ux-playbook.md Principles 9).
//
//   node scripts/harmonics/audit.mjs                       # every listed app on magi0s
//   node scripts/harmonics/audit.mjs http://localhost:3000 /kit/maq02 /ad/pad01
//
// For each page, at iPhone 14 Pro size: the first screen, then up to four screens further down whatever scrolls.
// A corner counts when the inner shape's corner is within twice the outer radius of the outer's corner, on both
// axes; it is in harmony when it is within 1.5 px (or 12%) of what harmonics asks on each axis. A circle or pill
// is in harmony when it is at least that round (Marcos, 29 Nov). Not counted: hidden shapes (by themselves or an
// ancestor), marks under 10 px (dots, pips), content passing a scroller's bottom edge (pinned bars count), and
// content in a scroller nested inside the rounded box (it slides under the corner).
// Prints a level per page (corners in harmony / corners checked, identical repeats once) and every miss.
//
// States: the first screen never shows a menu, a sheet or a line being edited, and that is where corners go wrong
// (Cal35, 18 Dec). An app that has them keeps `scripts/harmonics/states/<slug>.mjs`: its default export gets the
// page and `check(name)`, drives the page into each state and calls check in it. The slug is the path's last part
// (`/kit/cal35` or a local `/cal35.html`).
import { createRequire } from "node:module";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const args = process.argv.slice(2);
const BASE = args[0]?.startsWith("http") ? args.shift() : "https://magi0s.vercel.app";
const registry = JSON.parse(fs.readFileSync(new URL("../../lib/apps.json", import.meta.url), "utf8"));
const PAGES = args.length
  ? args
  : registry.sections.flatMap((s) => s.apps.filter((a) => !a.unlisted && !a.external).map((a) => `/${s.slug}/${a.slug}`));

const AUDIT = () => {
  const harmonics = (R, gap, own = R / 2) => {
    if (R <= 0 || gap >= 2 * R) return own;
    const floor = Math.min(R / 2, own);
    const climb = (own * (gap - R / 2)) / (1.5 * R);
    return Math.max(R - gap, floor, climb);
  };
  const H = innerHeight, W = innerWidth;
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return null;
    for (let a = el.parentElement; a; a = a.parentElement) if (+getComputedStyle(a).opacity < 0.05) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return null;
    const bg = cs.backgroundColor, alpha = bg.startsWith('rgba') ? +bg.split(',')[3].replace(')', '') : (bg === 'transparent' ? 0 : 1);
    const bd = parseFloat(cs.borderTopWidth) > 0 && !cs.borderTopColor.endsWith(', 0)');
    const shape = alpha > 0.04 || cs.backgroundImage !== 'none' || bd || cs.boxShadow !== 'none' || ['IMG', 'VIDEO', 'CANVAS'].includes(el.tagName);
    return shape ? { cs, r } : null;
  };
  const radii = (cs, r) => {
    const f = (v, side) => { const [a, b = a] = v.split(' '); const px = (s, d) => s.endsWith('%') ? parseFloat(s) / 100 * d : parseFloat(s); return [px(a, r.width), px(b, r.height)]; };
    let c = { tl: f(cs.borderTopLeftRadius), tr: f(cs.borderTopRightRadius), br: f(cs.borderBottomRightRadius), bl: f(cs.borderBottomLeftRadius) };
    // CSS scales radii down when they overflow a side
    const s = Math.min(1, r.width / Math.max(1e-6, c.tl[0] + c.tr[0]), r.width / Math.max(1e-6, c.bl[0] + c.br[0]), r.height / Math.max(1e-6, c.tl[1] + c.bl[1]), r.height / Math.max(1e-6, c.tr[1] + c.br[1]));
    for (const k in c) c[k] = [c[k][0] * s, c[k][1] * s];
    return c;
  };
  const desc = (el) => {
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    const cls = (typeof el.className === 'string' ? el.className : '').split(' ').filter(Boolean).slice(0, 3).join('.');
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${t ? ` "${t}"` : ''}`;
  };
  const rows = [];
  const all = [...document.querySelectorAll('body *')];
  const info = new Map();
  for (const el of all) {
    const v = visible(el); if (!v) continue;
    const rad = radii(v.cs, { width: el.offsetWidth || v.r.width, height: el.offsetHeight || v.r.height });
    const kx = el.offsetWidth ? v.r.width / el.offsetWidth : 1, ky = el.offsetHeight ? v.r.height / el.offsetHeight : 1;
    for (const k in rad) rad[k] = [rad[k][0] * kx, rad[k][1] * ky];
    info.set(el, { ...v, rad });
  }
  for (const [el, I] of info) {
    const corners = ['tl', 'tr', 'br', 'bl'];
    if (!corners.some(k => I.rad[k][0] > 0.5)) continue;
    // A mark, not a container (a dot, a pip): no corner to sit in another's.
    if (Math.min(I.r.width, I.r.height) < 10) continue;
    const nested = {};
    for (const k of corners) {
      // the nearest visible ancestor rounded at this corner
      let a = el.parentElement, A = null;
      while (a) { const J = info.get(a); if (J && J.rad[k][0] > 0.5) { A = J; A.el = a; break; } a = a.parentElement; }
      if (!A) continue;
      const R = (A.rad[k][0] + A.rad[k][1]) / 2;
      const gx = k[1] === 'l' ? I.r.left - A.r.left : A.r.right - I.r.right;
      const gy = k[0] === 't' ? I.r.top - A.r.top : A.r.bottom - I.r.bottom;
      if (gx < -0.5 || gy < -0.5 || gx >= 2 * R || gy >= 2 * R) continue;
      // Content scrolling past a scroller's bottom edge isn't held by that corner.
      const sc = A.cs.overflowY;
      if ((sc === 'auto' || sc === 'scroll') && A.el.scrollHeight > A.el.clientHeight + 1 && k[0] === 'b') {
        // ...unless it's chrome pinned in the frame (a bottom bar's keys): something between them is fixed or sticky.
        let pinned = false;
        for (let e = el; e && e !== A.el; e = e.parentElement) { const ps = getComputedStyle(e).position; if (ps === 'fixed' || ps === 'sticky') { pinned = true; break; } }
        if (!pinned) continue;
      }
      // ...nor content in a scroller inside it (a canvas in a rounded card): it slides under the corner, unpinned.
      let inner = false;
      for (let e = el.parentElement; e && e !== A.el; e = e.parentElement) {
        const c = getComputedStyle(e);
        if (c.position === 'fixed' || c.position === 'sticky') break;
        if ((/auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 1) || (/auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1)) { inner = true; break; }
      }
      if (inner) continue;
      nested[k] = { R, gx: Math.max(0, gx), gy: Math.max(0, gy), A };
    }
    const keys = Object.keys(nested);
    if (!keys.length) continue;
    const free = corners.filter(k => !nested[k]).map(k => I.rad[k][0]);
    const round = Math.min(I.r.width, I.r.height) / 2;
    for (const k of keys) {
      const { R, gx, gy, A } = nested[k];
      const own = free.length ? Math.max(...free) : (I.rad[k][0] >= round - 0.5 ? round : R / 2);
      const ex = harmonics(R, gx, own), ey = harmonics(R, gy, own);
      const [ax, ay] = I.rad[k];
      const off = Math.max(Math.abs(ax - ex), Math.abs(ay - ey));
      const isRound = ax >= round - 0.5;
      const ok = off <= Math.max(1.5, 0.12 * Math.max(ex, ey)) || (isRound && ax >= ex - 0.5 && ay >= ey - 0.5);
      rows.push({ ok, pill: isRound, corner: k, inner: desc(el), outer: desc(A.el), R: +R.toFixed(1), gap: [+gx.toFixed(1), +gy.toFixed(1)], r: [+ax.toFixed(1), +ay.toFixed(1)], want: [+ex.toFixed(1), +ey.toFixed(1)], sameAsOuter: Math.abs(ax - R) < 0.6 && (gx > 0.5 || gy > 0.5) });
    }
  }
  return rows;
};

// Strips (CLAUDE.md, Strips; Marcos, 18 Dec: "Don't mask scrolls like that"): whatever scrolls sideways and has
// more than fits runs to the edges of the surface that clips it (a card, the frame, the screen), so that edge is the
// only cut. A strip boxed in mid-layout, cut by a line, a fade or a mask, is a miss. A strip that is a surface of
// its own (its own ground and corners, a menu pill) is its own edge.
const STRIPS = () => {
  const rows = [];
  const desc = (el) => el.tagName.toLowerCase() + (el.classList.length ? "." + [...el.classList].slice(0, 2).join(".") : "");
  for (const el of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(el);
    if (!/auto|scroll/.test(cs.overflowX) || el.scrollWidth <= el.clientWidth + 1) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 10 || cs.visibility === "hidden" || +cs.opacity === 0) continue;
    if (el.offsetParent === null && cs.position !== "fixed") continue;
    if (el.scrollHeight > el.clientHeight + 40 && r.height > innerHeight * 0.4) continue; // a page or a canvas, not a strip
    const masked = cs.maskImage !== "none" && cs.maskImage || cs.webkitMaskImage !== "none" && cs.webkitMaskImage;
    const own = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && parseFloat(cs.borderTopLeftRadius) > 0;
    let a = el.parentElement;
    while (a && a !== document.body && getComputedStyle(a).overflowX === "visible") a = a.parentElement;
    const ar = a && a !== document.body ? a.getBoundingClientRect() : { left: 0, right: innerWidth };
    const left = Math.max(ar.left, 0), right = Math.min(ar.right, innerWidth);
    const lined = parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderRightWidth) > 0;
    const short = r.left > left + 1 || r.right < right - 1;
    if (masked || lined || (short && !own)) rows.push(`${desc(el)}  ${masked ? "masked" : lined ? "cut by a line" : `stops at ${Math.round(r.left)}–${Math.round(r.right)}, its surface ${Math.round(left)}–${Math.round(right)}`}`);
  }
  return rows;
};

const browser = await chromium.launch();
let misses = 0;
for (const path of PAGES) {
  const ctx = await browser.newContext({ ...devices["iPhone 14 Pro"] });
  const p = await ctx.newPage();
  await p.goto(BASE + path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
  await p.waitForFunction(() => !document.querySelector("[data-skeleton-gate]"), null, { timeout: 25000 }).catch(() => {});
  await p.waitForTimeout(3500);
  const seen = new Map(), strips = new Map();
  for (let pass = 0; pass < 5; pass++) {
    const rows = await p.evaluate(AUDIT).catch((e) => (console.log(path, "audit error", e.message), []));
    for (const r of rows) seen.set(`${r.inner}|${r.outer}|${r.corner}|${r.r}|${r.want}`, r);
    for (const r of await p.evaluate(STRIPS).catch(() => [])) strips.set(r, "");
    const moved = await p
      .evaluate(() => {
        const cands = [document.querySelector("[data-vvv]"), ...document.querySelectorAll("main, [class*=overflow-y-auto], [class*=overflow-auto]"), document.scrollingElement];
        const el = cands.find((e) => e && e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== "hidden") || document.scrollingElement;
        const before = el.scrollTop;
        el.scrollTop = before + el.clientHeight * 0.85;
        return el.scrollTop !== before;
      })
      .catch(() => false);
    if (!moved) break;
    await p.waitForTimeout(1100);
  }
  const slug = path.split("/").filter(Boolean).pop()?.replace(/\.html$/, "");
  const statesFile = new URL(`./states/${slug}.mjs`, import.meta.url);
  if (slug && fs.existsSync(statesFile)) {
    const drive = (await import(pathToFileURL(statesFile.pathname).href)).default;
    await drive(p, async (name) => {
      const rows = await p.evaluate(AUDIT).catch((e) => (console.log(path, name, "audit error", e.message), []));
      for (const r of rows) seen.set(`${r.inner}|${r.outer}|${r.corner}|${r.r}|${r.want}`, { ...r, state: name });
      for (const r of await p.evaluate(STRIPS).catch(() => [])) if (!strips.has(r)) strips.set(r, name);
    }).catch((e) => console.log(path, "states error", e.message));
  }
  const rows = [...seen.values()];
  const ok = rows.filter((r) => r.ok).length;
  console.log(`${path.padEnd(16)} ${rows.length ? Math.round((100 * ok) / rows.length) + "%" : " n/a"}  (${ok}/${rows.length})`);
  for (const r of rows.filter((r) => !r.ok)) {
    misses++;
    console.log(`  ${r.state ? `[${r.state}] ` : ""}${r.corner}  ${r.inner}  in  ${r.outer}  R ${r.R}  gap ${r.gap}  r ${r.r}  wants ${r.want}`);
  }
  for (const [r, state] of strips) {
    misses++;
    console.log(`  strip ${state ? `[${state}] ` : ""}${r}: a sideways strip runs to its surface's edges, never boxed, lined or masked (CLAUDE.md, Strips)`);
  }
  await ctx.close();
}
await browser.close();
process.exitCode = misses ? 1 : 0;
