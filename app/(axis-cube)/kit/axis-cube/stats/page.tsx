import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { live } from "@/lib/axis-cube/scores";
import { readBatches, summarize, type Rate, type Summary } from "@/lib/axis-cube/telemetry";

// The Cubes' telemetry, read back (lib/axis-cube/telemetry.ts): where flips and clacks spring back, by puzzle, by
// screen, by how the touch began and how far it got; slides that became nothing; three spring-backs in five seconds.
// ?days=1 to 30 (7 by default).
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "The Cubes · Telemetry", robots: { index: false, follow: false } };

const NAMES: Record<string, string> = { cube2: "2×2", cube3: "3×3", cube4: "4×4", axis: "Axis", ghost: "Ghost", puppet: "Puppet", crazy: "Crazy", sq1: "Square-1" };
const STARTS: Record<string, string> = { hold: "on the cube", outside: "beside the cube", aim: "on the rings", spin: "on a flip in flight", look: "while it mixes", tap: "on the couch", "?": "unknown" };
const pct = (r: Rate) => (r.n ? `${Math.round((100 * r.back) / r.n)}` : "–");
const n = (x: number) => x.toLocaleString("en-US");

function RateCells({ r }: { r: Rate }) {
  return (<><td>{n(r.n)}</td><td className={r.n && r.back / r.n > 0.25 ? "tm-hot" : undefined}>{pct(r)}</td></>);
}

export default async function Stats({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: d } = await searchParams;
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
