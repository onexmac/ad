import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { live } from "@/lib/axis-cube/scores";
import { readBatches, recWord, summarize, visitOf, type Rate, type Summary } from "@/lib/axis-cube/telemetry";

// The Cubes' telemetry, read back (lib/axis-cube/telemetry.ts): where flips and clacks spring back, by puzzle, by
// screen, by how the touch began and how far it got; slides that became nothing; three spring-backs in five seconds.
// ?days=1 to 30 (7 by default). ?sid=<visit>: one visit, every gesture in it in order (where a bug report came from).
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "The Cubes · Telemetry", robots: { index: false, follow: false } };

const NAMES: Record<string, string> = { cube2: "2×2", cube3: "3×3", cube4: "4×4", axis: "Axis", ghost: "Ghost", puppet: "Puppet", crazy: "Crazy", sq1: "Square-1" };
const STARTS: Record<string, string> = { hold: "on the cube", outside: "beside the cube", aim: "on the rings", spin: "on a flip in flight", look: "while it mixes", tap: "on the couch", "?": "unknown", offer: "its time waits for initials", open: "the keyboard is up", "open-lose": "the keyboard is up, out of the ten", kept: "initials in" };   // the last four: an entry's steps
const pct = (r: Rate) => (r.n ? `${Math.round((100 * r.back) / r.n)}` : "–");
const n = (x: number) => x.toLocaleString("en-US");
const when = (ms: number) => new Date(ms).toLocaleString("en-US", { timeZone: "America/Costa_Rica", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });   // Costa Rica time
const clockOf = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function RateCells({ r }: { r: Rate }) {
  return (<><td>{n(r.n)}</td><td className={r.n && r.back / r.n > 0.25 ? "tm-hot" : undefined}>{pct(r)}</td></>);
}

export default async function Stats({ searchParams }: { searchParams: Promise<{ days?: string; sid?: string }> }) {
  const { days: d, sid } = await searchParams;
  if (sid && /^[a-z0-9]{1,24}$/.test(sid)) return <Visit sid={sid} />;
  const days = Math.max(1, Math.min(30, Number.parseInt(d || "7", 10) || 7));
  let s: Summary | null = null, error = "";
  if (live) {
    try { s = summarize(await readBatches(days), days); } catch { error = "The database did not answer."; }
  } else error = "No database is connected here.";
  return (
    <main className="tm">
      <header className="tm-head">
        <h1>The Cubes · Telemetry</h1>
        <nav>{[1, 7, 30].map((k) => <a key={k} href={`?days=${k}`} aria-current={k === days ? "page" : undefined}>{k === 1 ? "today" : `${k} days`}</a>)}</nav>
      </header>
      {!s ? <p className="tm-note">{error}</p> : <Body s={s} />}
    </main>
  );
}

// one visit: where a bug report came from
async function Visit({ sid }: { sid: string }) {
  let v: ReturnType<typeof visitOf> = null, error = "";
  if (live) { try { v = visitOf(await readBatches(30), sid); } catch { error = "The database did not answer."; } } else error = "No database is connected here.";
  return (
    <main className="tm">
      <header className="tm-head"><h1>The Cubes · Visit {sid}</h1><nav><a href="?days=7">all visits</a></nav></header>
      {!v ? <p className="tm-note">{error || "No such visit in the last 30 days."}</p> : (
        <>
          <p className="tm-note">From {when(v.first)} to {when(v.last)}, {v.batches} {v.batches === 1 ? "batch" : "batches"}. V{v.v}, {v.os}{v.pwa ? " from the home screen" : ""}, {v.w}×{v.h} points at {v.dpr}×{v.hz ? `, ${v.hz} a second` : ""}{v.rs ? `, drawn at ${Math.round(v.rs * 100)}%` : ""}. Controls {v.c.join(" / ")}. Install {v.id}.</p>
          <table className="tm-log"><thead><tr><th>At</th><th>What</th><th>Began</th><th>Turned</th><th>px</th><th>ms</th></tr></thead>
            <tbody>{v.recs.map((r, i) => (
              <tr key={i} className={r.k === "bug" ? "tm-bug" : undefined}><th>{clockOf(r.t ?? 0)}</th><td>{recWord(r)}</td><td>{r.m ? STARTS[r.m] ?? r.m : ""}</td><td>{r.a ?? ""}</td><td>{r.dx !== undefined ? Math.round(Math.hypot(r.dx, r.dy ?? 0)) : ""}</td><td>{r.ms ?? ""}</td></tr>
            ))}</tbody></table>
        </>
      )}
    </main>
  );
}

function Body({ s }: { s: Summary }) {
  if (!s.records) return <p className="tm-note">No gestures yet in the last {s.days === 1 ? "day" : `${s.days} days`}.</p>;
  const maxBack = Math.max(1, ...s.spots.backs), maxLost = Math.max(1, ...s.spots.lost);
  return (
    <>
      <section className="tm-big">
        <div><b>{n(s.players)}</b><span>players</span></div>
        <div><b>{n(s.visits)}</b><span>visits</span></div>
        <div><b>{n(s.records)}</b><span>gestures</span></div>
        <div><b>{pct(s.flips)}</b><span>flips sprang back, of 100</span></div>
        <div><b>{pct(s.clacks)}</b><span>clacks sprang back, of 100</span></div>
        <div><b>{n(s.frustration.moments)}</b><span>three spring-backs in 5 s ({n(s.frustration.visits)} visits)</span></div>
      </section>

      <h2>Bug reports</h2>
      {s.bugs.length ? (
        <table><thead><tr><th>When</th><th>Cube</th><th>Phone</th><th>The gestures before it</th></tr></thead>
          <tbody>{s.bugs.map((b, i) => (
            <tr key={i}><th><a href={`?sid=${b.sid}`}>{when(b.at)}</a><br /><span className="tm-dim">visit {b.sid}, {clockOf(b.t)} in</span></th><td>{NAMES[b.p] ?? (b.p || "–")}</td><td>{b.os}, V{b.v}<br /><span className="tm-dim">{b.w}×{b.h}</span></td><td className="tm-wrap">{b.before.join(" · ") || "–"}</td></tr>
          ))}</tbody></table>
      ) : <p className="tm-note">None. A bug report is a long press on the bee, with a cube in hand.</p>}

      <h2>How smoothly it runs</h2>
      <p className="tm-note">Every frame&apos;s time, by phone and by what was going on. Over 20 ms is a frame missed at 60 a second; over 34 ms, two. Under 12 ms means a screen faster than 60.</p>
      <table><thead><tr><th>Phone, state</th><th>Frames</th><th>Avg ms</th><th>&gt;20 ms %</th><th>&gt;34 ms %</th><th>&gt;50 ms %</th><th>Worst ms</th><th>&lt;12 ms %</th></tr></thead>
        <tbody>{s.frames.length ? s.frames.map((x) => <tr key={x.os + x.state}><th>{x.os}, {x.state}</th><td>{n(x.n)}</td><td>{x.avg}</td><td className={x.over20 > 5 ? "tm-hot" : undefined}>{x.over20.toFixed(1)}</td><td className={x.over34 > 1 ? "tm-hot" : undefined}>{x.over34.toFixed(1)}</td><td>{x.over50.toFixed(1)}</td><td>{n(x.worst)}</td><td>{x.fast.toFixed(0)}</td></tr>) : <tr><th>none yet</th><td>0</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td></tr>}</tbody></table>
      <table><thead><tr><th>Phone</th><th>Starts</th><th>Median s building the room</th><th>Worst s</th><th>Median s from opening the page</th></tr></thead>
        <tbody>{s.boots.map((x) => <tr key={x.os}><th>{x.os}</th><td>{n(x.n)}</td><td>{(x.median / 1000).toFixed(1)}</td><td>{(x.worst / 1000).toFixed(1)}</td><td>{x.nav ? (x.nav / 1000).toFixed(1) : "–"}</td></tr>)}</tbody></table>
      <table><thead><tr><th>Phone</th><th>Resolution scale</th><th>Players</th></tr></thead>
        <tbody>{s.scales.map((x) => <tr key={x.os + x.scale}><th>{x.os}</th><td>{x.scale}</td><td>{n(x.n)}</td></tr>)}</tbody></table>
      <table><thead><tr><th>Phone</th><th>Frames a second</th><th>Players</th></tr></thead>
        <tbody>{s.rates.map((x) => <tr key={x.os + x.rate}><th>{x.os}</th><td>{x.rate}</td><td>{n(x.n)}</td></tr>)}</tbody></table>

      <h2>Flips</h2>
      <p className="tm-note">{n(s.flips.n)} landed: {n(s.flips.ok)} turned, {n(s.flips.back)} sprang back, {n(s.flips.square)} caught in flight and squared. {n(s.flips.caught)} were cut by the next slide; {n(s.flips.flung)} were flung on.</p>
      <table><thead><tr><th>Began</th><th>Flips</th><th>Back %</th></tr></thead>
        <tbody>{s.byStart.map((x) => <tr key={x.m}><th>{STARTS[x.m] ?? x.m}</th><RateCells r={x.flips} /></tr>)}</tbody></table>
      <table><thead><tr><th>Way</th><th>Flips</th><th>Back %</th></tr></thead>
        <tbody>{s.byAxis.map((x) => <tr key={x.ax}><th>{x.ax}</th><RateCells r={x.flips} /></tr>)}</tbody></table>

      <h2>By puzzle</h2>
      <table><thead><tr><th>Puzzle</th><th>Picked</th><th>Solved</th><th>Flips</th><th>Back %</th><th>Clacks</th><th>Back %</th></tr></thead>
        <tbody>{s.byPuzzle.map((x) => <tr key={x.p}><th>{NAMES[x.p] ?? x.p}</th><td>{n(x.picks)}</td><td>{n(x.solves)}</td><RateCells r={x.flips} /><RateCells r={x.clacks} /></tr>)}</tbody></table>

      <h2>By screen width</h2>
      <table><thead><tr><th>Points across</th><th>Flips</th><th>Back %</th><th>Clacks</th><th>Back %</th></tr></thead>
        <tbody>{s.byWidth.map((x) => <tr key={x.band}><th>{x.band}</th><RateCells r={x.flips} /><RateCells r={x.clacks} /></tr>)}</tbody></table>

      <h2>How far it had turned when let go</h2>
      <p className="tm-note">Slow slides only (not flung), in quarters. A slow flip turns once past 0.2; a clack once past 0.3. Median travel: flips {s.travel.flipOk} px turned, {s.travel.flipBack} px sprang back; clacks {s.travel.clackOk} px turned, {s.travel.clackBack} px sprang back.</p>
      <table><thead><tr><th>Quarters</th><th>Flips back</th><th>Flips turned</th><th>Clacks back</th><th>Clacks turned</th></tr></thead>
        <tbody>{s.depth.map((x) => <tr key={x.band}><th>{x.band}</th><td>{n(x.flipBack)}</td><td>{n(x.flipOk)}</td><td>{n(x.clackBack)}</td><td>{n(x.clackOk)}</td></tr>)}</tbody></table>

      <h2>Slides that became nothing</h2>
      <p className="tm-note">A slide of 12 px or more on a puzzle that neither flipped nor clacked. Refused turns (the Square-1&apos;s blocked slash): {n(s.refused)}.</p>
      <table><thead><tr><th>Began</th><th>Slides</th><th>Median px</th></tr></thead>
        <tbody>{s.lost.length ? s.lost.map((x) => <tr key={x.m}><th>{STARTS[x.m] ?? x.m}</th><td>{n(x.n)}</td><td>{x.travel}</td></tr>) : <tr><th>none</th><td>0</td><td>–</td></tr>}</tbody></table>

      <h2>Where they start</h2>
      <p className="tm-note">The view in a 3 × 5 grid, the top of the screen first. Each cell: spring-backs / flips started there, and lost slides. The redder, the more spring-backs.</p>
      <div className="tm-grid" style={{ "--cols": s.spots.cols } as CSSProperties}>
        {s.spots.flips.map((f, i) => (
          <div key={i} className="tm-cell" style={{ "--k": (s.spots.backs[i] / maxBack).toFixed(2), "--l": (s.spots.lost[i] / maxLost).toFixed(2) } as CSSProperties}>
            <b>{s.spots.backs[i]}/{f}</b><span>{s.spots.lost[i]} lost</span>
          </div>
        ))}
      </div>

      <h2>Players&apos; phones</h2>
      <table><tbody>
        {s.os.map((x) => <tr key={x.os}><th>{x.os}</th><td>{n(x.n)} batches</td></tr>)}
        <tr><th>from the home screen</th><td>{n(s.pwa)} players</td></tr>
        <tr><th>controls changed</th><td>{n(s.tuned)} players</td></tr>
        {s.versions.map((x) => <tr key={x.v}><th>V{x.v}</th><td>{n(x.n)} batches</td></tr>)}
      </tbody></table>
      <p className="tm-note">{n(s.batches)} batches. Kept 30 days; nothing about who plays.</p>
    </>
  );
}
