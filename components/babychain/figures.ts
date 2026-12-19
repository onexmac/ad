// The diagram Sr. Cubo opens: nine figures, one idea each, drawn as hairline SVG on a 320-wide grid (it scales with
// the panel). Strokes keep 1 px at any size (vector-effect), caps are square, joins mitred, every colour a class whose
// token lives in the page's stylesheet. Where a figure shows a fingerprint, it is a real one, worked out here with the
// library itself, so the drawing can't drift from the code.
import { blake3Derive } from "@/lib/babychain-mini/blake3";
import { hex } from "@/lib/babychain-mini/bytes";
import { eventBytes, eventFingerprint } from "@/lib/babychain-mini/chain";

export interface Figure {
  n: string;
  title: string;
  svg: string;
  /** One or two short paragraphs, HTML. */
  text: string;
}

// ---- the pen

let uid = 0;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
function svg(h: number, label: string, body: string) {
  const a = `bcah${++uid}`;
  const s = `bcas${uid}`;
  const marker = (id: string, cls: string) =>
    `<marker id="${id}" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1 1L7.5 4L1 7" class="${cls}"/></marker>`;
  return `<svg class="fg" viewBox="0 0 320 ${h}" role="img" aria-label="${esc(label)}"><defs>${marker(a, "mk")}${marker(s, "mks")}</defs>${body
    .replaceAll("$AH", `url(#${a})`)
    .replaceAll("$AS", `url(#${s})`)}</svg>`;
}
const R = (x: number, y: number, w: number, h: number, cls = "k fp") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
const L = (x1: number, y1: number, x2: number, y2: number, cls = "k", arrow = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"${arrow ? ` marker-end="${arrow}"` : ""}/>`;
const P = (d: string, cls = "k", arrow = "") => `<path d="${d}" class="${cls}"${arrow ? ` marker-end="${arrow}"` : ""}/>`;
const T = (x: number, y: number, s: string, cls = "", anchor: "start" | "middle" | "end" = "start") =>
  `<text x="${x}" y="${y}"${cls ? ` class="${cls}"` : ""}${anchor !== "start" ? ` text-anchor="${anchor}"` : ""}>${esc(s)}</text>`;
/** A key and its value on one line of a card: the key small and faint, the value in ink. */
const KV = (x: number, y: number, k: string, v: string, at = 50, vcls = "tk") => T(x, y, k.toUpperCase(), "tl") + T(x + at, y, v, vcls);
const n = (x: number) => x.toLocaleString("en-US");

// ---- the real numbers the figures show

const word = (s: string) => blake3Derive("babychain figure", new TextEncoder().encode(s), 16);
const sample = {
  stream: "order/0142",
  seq: 2,
  at: 1_766_000_000_000,
  actor: hex(word("site phone").subarray(0, 8)),
  kind: "material.bought",
  v: 1,
  body: { price: 79_500_000 },
  links: [word("approved")],
  prev: word("approved"),
};
const edited = { ...sample, body: { price: 79_500_001 } };

// ---- the figures

function hash(): Figure {
  const bytes = eventBytes(sample);
  const other = eventBytes(edited);
  const fp = hex(eventFingerprint(sample));
  const fp2 = hex(eventFingerprint(edited));
  let grid = "";
  const cols = 12, pitch = 146 / cols;
  for (let i = 0; i < Math.min(bytes.length, cols * 8); i++) {
    const x = 174 + (i % cols) * pitch, y = 16 + Math.floor(i / cols) * 12.2;
    const cls = bytes[i] !== other[i] ? "fs" : `b${bytes[i] >> 6}`;
    grid += R(+x.toFixed(2), +y.toFixed(2), 10, 10, cls);
  }
  const lines: [string, string][] = [
    ["stream", sample.stream],
    ["seq", "2"],
    ["kind", sample.kind],
    ["body", `price ${n(79_500_000)}`],
    ["signed", "site phone"],
    ["links", "← approved"],
    ["prev", hex(sample.prev).slice(0, 10) + "…"],
  ];
  const card = R(0, 14, 150, 102) + lines.map(([k, v], i) => KV(8, 30 + i * 13, k, v, 40)).join("");
  // the second fingerprint: the characters that differ are in ink, the few that happen to match stay faint
  const diff = [...fp2].map((c, i) => `<tspan class="${c === fp[i] ? "tl" : "tk"}">${c}</tspan>`).join("");
  return {
    n: "01",
    title: "Hash",
    svg: svg(
      214,
      "An event becomes canonical bytes, BLAKE3 turns them into a 16-byte fingerprint; one byte more gives a different one",
      T(0, 8, "EVENT", "tl") +
        card +
        L(154, 65, 168, 65, "k", "$AH") +
        T(174, 8, `CANONICAL BYTES · ${bytes.length} B`, "tl") +
        grid +
        L(247, 116, 247, 134, "k", "$AH") +
        R(174, 136, 146, 22) +
        T(247, 150.5, "BLAKE3 · derive_key(event)", "tk", "middle") +
        P("M174 147 H75 V164", "k", "$AH") +
        T(0, 182, "FP", "tl") +
        T(26, 182, fp, "th ts") +
        T(0, 204, "FP′", "tl") +
        `<text x="26" y="204" class="th">${diff}</text>` +
        T(320, 214, "PRICE +1 · ONE BYTE (GREEN) CHANGED", "tl", "end"),
    ),
    text: `<p class="bc-p">Every record is written as <b>canonical bytes</b>: the same event encodes the same way on any machine (no JSON, no floats; money is whole céntimos). <b>BLAKE3</b> turns those bytes into a 16-byte fingerprint. Change one byte and the fingerprint is a different number altogether.</p>`,
  };
}

function chain(): Figure {
  const lanes = [
    { name: "order/0142", y: 44, kind: "fi" },
    { name: "order/0143", y: 96, kind: "fi" },
    { name: "site/7", y: 148, kind: "fs" },
  ];
  // [lane, x, label, broken]
  const ev: [number, number, string, number][] = [
    [0, 64, "REQ", 2], [0, 112, "OK", 1], [0, 160, "BUY", 1], [0, 208, "RCV", 1],
    [1, 88, "REQ", 0], [1, 136, "OK", 0], [1, 184, "BUY", 0], [1, 232, "RCV", 0],
    [2, 268, "USE", 1], [2, 306, "USE", 1],
  ];
  let body = "";
  for (const l of lanes) body += T(0, l.y - 14, l.name.toUpperCase(), "tl") + L(0, l.y, 320, l.y, "d");
  // prev pointers: each event points back at the one before it in its stream
  const byLane = (i: number) => ev.filter((e) => e[0] === i);
  for (let i = 0; i < 3; i++) {
    const es = byLane(i);
    for (let j = 1; j < es.length; j++) body += L(es[j][1] - 8, lanes[i].y, es[j - 1][1] + 9, lanes[i].y, "k", "$AH");
  }
  // links: the mesh, what each event was built from
  const arc = (x1: number, x2: number, y: number) => P(`M${x1 - 2} ${y - 8} Q${(x1 + x2) / 2} ${y - 26} ${x2 + 2} ${y - 9}`, "s", "$AS");
  for (let i = 0; i < 2; i++) {
    const es = byLane(i);
    for (let j = 1; j < es.length; j++) body += arc(es[j][1], es[j - 1][1], lanes[i].y);
  }
  body += P(`M268 140 C268 92 244 44 219 44`, "s", "$AS") + P(`M306 140 C306 112 272 96 243 96`, "s", "$AS");
  for (const [li, x, label, broken] of ev) {
    const y = lanes[li].y;
    body += broken === 2 ? R(x - 7, y - 7, 14, 14, "x fp") : broken ? R(x - 7, y - 7, 14, 14, "x xd fp") : R(x - 7, y - 7, 14, 14, `k ${lanes[li].kind}`);
    body += T(x, y + 19, label, broken ? "tl tx" : "tl", "middle");
  }
  body += T(64, 20, "EDITED", "tl tx", "middle");
  body += L(0, 186, 18, 186, "k", "$AH") + T(26, 189, "PREV · SAME STREAM", "tl") + P("M140 189 Q150 179 160 188", "s", "$AS") + T(168, 189, "LINK · THE MESH", "tl");
  return {
    n: "02",
    title: "Chain and mesh",
    svg: svg(194, "Streams of events, each pointing back at the one before it, and links across streams forming a mesh; editing one event breaks everything built on it", body),
    text: `<p class="bc-p">Each record is a <b>stream</b> (an order, a site). Every event names the fingerprint of the one before it, so streams append in parallel and each only agrees with itself. An event built from others <b>links</b> to them: that turns streams into a mesh.</p><p class="bc-p">Edit one event (red) and everything built on it stops matching, down the stream and across the mesh.</p>`,
  };
}

function block(): Figure {
  const leaves = [30, 82, 134, 186, 238, 290];
  const l1 = [56, 160, 264];
  const l2 = [108, 264];
  const root = 186;
  let tree = "";
  for (let i = 0; i < 6; i++) tree += L(leaves[i], 176, l1[i >> 1], 158, "f");
  tree += L(l1[0], 150, l2[0], 132, "f") + L(l1[1], 150, l2[0], 132, "f") + L(l1[2], 150, l2[1], 132, "d");
  tree += L(l2[0], 124, root, 114, "f") + L(l2[1], 124, root, 114, "f");
  for (const x of leaves) tree += R(x - 6, 176, 12, 12, "k fi");
  for (const x of l1) tree += R(x - 4, 150, 8, 8);
  for (const x of l2) tree += R(x - 4, 124, 8, 8);
  tree += R(root - 5, 104, 10, 10, "s fs");
  const rows: [string, string][] = [
    ["height", "41"],
    ["at", "+100 ms"],
    ["prev", "7a3c91…"],
    ["root", "■"],
    ["count", "6"],
    ["seal", "the door"],
  ];
  const card = R(0, 14, 148, 84) + rows.map(([k, v], i) => KV(8, 29 + i * 12.5, k, v, 46, k === "root" ? "ts" : "tk")).join("");
  return {
    n: "03",
    title: "Block",
    svg: svg(
      210,
      "Events become leaves of a Merkle tree; its root goes into the block header with height, time, previous block and count; the door signs the header's fingerprint",
      T(0, 8, "BLOCK 41 · HEADER", "tl") +
        card +
        L(152, 34, 168, 34, "k", "$AH") +
        R(170, 24, 58, 20) +
        T(199, 37.5, "FP", "tk", "middle") +
        L(232, 34, 246, 34, "k", "$AH") +
        R(248, 24, 72, 20, "k fi") +
        T(284, 37.5, "DOOR SEAL", "tw", "middle") +
        T(200, 66, "one signature per block,", "") +
        T(200, 78, "not one per row", "") +
        P(`M${root} 103 V62 H152`, "s", "$AS") +
        T(196, 112, "MERKLE ROOT", "tl ts") +
        tree +
        T(0, 204, "EACH LEAF = H(FINGERPRINT ‖ SIGNATURE, IF ANY)", "tl") +
        T(320, 204, "ODD ONE UP", "tl", "end"),
    ),
    text: `<p class="bc-p">A block isn't mined, it's <b>sealed</b>: every ~100 ms whatever arrived goes under one Merkle root (the tree Certificate Transparency uses). The header holds the height, the time, the previous block, the root and the count, and the door signs its fingerprint: one signature per block, not one per row.</p>`,
  };
}

function proof(): Figure {
  const leaves = [20, 60, 100, 140, 180, 220, 260, 300];
  const l1 = [40, 120, 200, 280];
  const l2 = [80, 240];
  const root = 160;
  const on = 5; // the event being proved
  let body = "";
  const steps = ["FP", "SIG", "PATH", "HEADER", "SEAL"];
  steps.forEach((s, i) => {
    const x = i * 66;
    body += R(x, 16, 56, 20, i === 4 ? "k fi" : "k fp") + T(x + 28, 29.5, `${i + 1} ${s}`, i === 4 ? "tw" : "tk", "middle");
    if (i) body += L(x - 9, 26, x - 1, 26, "k", "$AH");
  });
  const edge = (x1: number, y1: number, x2: number, y2: number, hot: boolean) => L(x1, y1, x2, y2, hot ? "s" : "f");
  for (let i = 0; i < 8; i++) body += edge(leaves[i], 166, l1[i >> 1], 148, i === on);
  for (let i = 0; i < 4; i++) body += edge(l1[i], 140, l2[i >> 1], 122, i === 2);
  body += edge(l2[0], 114, root, 96, false) + edge(l2[1], 114, root, 96, true);
  body += P(`M${root} 86 V44`, "s", "$AS");
  const sib = new Set(["leaf4", "l1-3", "l2-0"]);
  leaves.forEach((x, i) => (body += R(x - 6, 166, 12, 12, i === on ? "s fs" : sib.has(`leaf${i}`) ? "k fi" : "f fp")));
  l1.forEach((x, i) => (body += R(x - 4, 140, 8, 8, i === 2 ? "s fp" : sib.has(`l1-${i}`) ? "k fi" : "f fp")));
  l2.forEach((x, i) => (body += R(x - 4, 114, 8, 8, i === 1 ? "s fp" : sib.has(`l2-${i}`) ? "k fi" : "f fp")));
  body += R(root - 5, 86, 10, 10, "s fs");
  body += T(220, 194, "EVENT", "tl ts", "middle") + T(180, 194, "1", "th", "middle") + T(280, 132, "2", "th", "middle") + T(80, 106, "3", "th", "middle");
  body += T(0, 210, "3 SIBLINGS FOR 8 · 10 FOR 1,000 · 160 BYTES", "tl");
  return {
    n: "04",
    title: "Proof",
    svg: svg(214, "One event proves it belongs to its block with one sibling per level of the tree, then the header and the door's seal", body),
    text: `<p class="bc-p">One event proves itself with a <b>sibling per level</b> of the tree (black), not the whole chain: ten fingerprints for a 1,000-event block. The check runs offline, anywhere: the fingerprint, who signed for it (its own signature, or the key moment after it, itself sealed), that the door enrolled that device's key before it signed, the climb to the root, the header, the door's seal.</p>`,
  };
}

function blocks(): Figure {
  let body = T(320, 10, "HEAD · WHAT THIS BABYCHAIN IS", "tl", "end");
  for (let i = 0; i < 5; i++) {
    const x = i * 66;
    const head = i === 4;
    body += R(x, 20, 56, 46, head ? "k fi" : "k fp");
    body += T(x + 7, 33, `#${38 + i}`, head ? "th tw" : "th");
    for (let j = 0; j < 3; j++) body += R(x + 7, 41 + j * 7, [30, 38, 22][j], 3, head ? "ff" : "fh");
    if (i) body += L(x - 1, 43, x - 9, 43, "k", "$AH");
  }
  body += P("M160 66 V86", "d") + R(92, 88, 136, 24, "s fp") + T(160, 103.5, "ANCHOR · OUTSIDE THE TEAM", "tk", "middle");
  body += T(0, 126, "≈ 10 BLOCKS A SECOND", "tl") + T(320, 126, "THE DAY'S HEAD GOES OUT", "tl", "end");
  return {
    n: "05",
    title: "Blocks and anchors",
    svg: svg(130, "Blocks chained by the previous block's fingerprint; the last one is the head; once a day the head is anchored outside", body),
    text: `<p class="bc-p">Blocks chain to each other through the previous header's fingerprint. The last one, the <b>head</b>, is what this Babychain <i>is</i>: change any past byte and the head changes. Once a day the head goes somewhere the operators don't control alone (an auditor's inbox, a public timestamp): the <b>anchor</b>.</p>`,
  };
}

function signatures(): Figure {
  const rows = [
    { t: "DEVICE KEY · P-256, NON-EXTRACTABLE", what: "signs each key moment: who committed it", forge: "to forge: lift a key that can't leave the chip" },
    { t: "DOOR · THE SERVICE'S KEY, IN AN HSM", what: "seals each block: which door it came through", forge: "to forge: an HSM key, every use logged" },
    { t: "ANCHOR · OUTSIDE", what: "witnesses the day's head: when", forge: "to forge: someone outside the team" },
  ];
  let body = "";
  rows.forEach((r, i) => {
    const y = 6 + i * 56;
    // the glyph: a phone, a door with its key, a mark sent out
    if (i === 0) body += R(9, y, 18, 32, "k fp") + L(15, y + 27, 21, y + 27, "k");
    if (i === 1) body += R(3, y, 30, 32, "k fi") + `<circle cx="18" cy="${y + 13}" r="4" class="k kw"/>` + L(18, y + 17, 18, y + 24, "k kw");
    if (i === 2) body += R(3, y, 30, 32, "s fp") + P(`M10 ${y + 22} L24 ${y + 9} M17 ${y + 9} H24 V${y + 16}`, "s");
    if (i < 2) body += L(18, y + 36, 18, y + 52, "f", "$AH");
    body += T(48, y + 9, r.t, "th") + T(48, y + 21, r.what) + T(48, y + 33, r.forge, "tx");
  });
  return {
    n: "06",
    title: "Three signatures",
    svg: svg(156, "Three signatures: the device signs each key moment, the door seals each block, an anchor outside witnesses the head", body),
    text: `<p class="bc-p">A fingerprint only shows that something changed; anyone could work out a new one. Signatures show <b>who</b>. The person's device signs each key moment with a key no one can lift, not even whoever runs the servers. A web app can't hold a secret, so the service seals each block with a key of its own. The keyring itself is in the chain.</p>`,
  };
}

function keyMoments(): Figure {
  // one order's stream: [x, label, key moment]
  const ev: [number, string, boolean][] = [[24, "REQ", false], [76, "OK", true], [128, "BUY", true], [180, "RCV", false], [232, "NOTE", false], [284, "USE", true]];
  const y = 30;
  let body = T(0, 10, "ORDER/0142 · ONE STREAM", "tl") + L(0, y, 320, y, "d");
  ev.forEach(([x, label, key], i) => {
    if (i) body += L(x - 9, y, ev[i - 1][0] + 9, y, "k", "$AH");
    body += R(x - 7, y - 7, 14, 14, key ? "k fi" : "k fp");
    if (key) body += R(x - 2, y - 2, 4, 4, "fp");
    body += T(x, y + 19, label, key ? "th" : "tl", "middle");
  });
  // what each signature covers: everything from the stream's start up to it
  const keys = ev.filter((e) => e[2]);
  keys.forEach(([x], i) => {
    const yy = 64 + i * 16;
    body += L(17, yy, x + 7, yy, "s") + L(17, yy - 4, 17, yy + 4, "s") + L(x + 7, yy - 4, x + 7, yy + 4, "s");
  });
  body += T(0, 126, "EACH SIGNATURE COVERS EVERYTHING BEFORE IT", "tl ts") + T(0, 142, "RCV, NOTE · ROUTINE, AWAITING THE NEXT ONE", "tl");
  return {
    n: "07",
    title: "Key moments",
    svg: svg(146, "One stream of six events; three key moments are signed, and each signature covers every event before it in the stream; the routine ones after the last signature wait for the next", body),
    text: `<p class="bc-p">Devices sign only the <b>key moments</b>: an approval, a purchase, an install. A signature covers the event's fingerprint, which names the one before it, and so on back: <b>one signature locks the whole stream</b> up to that point. Routine events in between cost no signature. Edit one and rebuild, and the key moment after it stops verifying. Until one comes, the door's seal on the block stands for them.</p>`,
  };
}

function stronger(): Figure {
  // one old record, and what rests on it as the weeks go by
  const weeks = [1, 3, 6, 10, 15, 21];
  let body = R(0, 98, 26, 26, "k fi") + T(13, 138, "REQ #0", "tl", "middle") + T(0, 10, "WHAT WOULD BREAK IF ONE OLD RECORD CHANGED", "tl");
  weeks.forEach((n, i) => {
    const x = 56 + i * 44;
    for (let j = 0; j < n; j++) {
      const col = j % 3, row = Math.floor(j / 3);
      body += R(x + col * 10, 116 - row * 10, 8, 8, i === weeks.length - 1 ? "s fs" : "k fp");
    }
    body += T(x + 14, 138, ["DAY 1", "WK 1", "WK 2", "MO 1", "MO 2", "MO 3"][i], "tl", "middle");
  });
  body += P("M28 111 C40 111 44 111 54 111", "s", "$AS");
  body += T(320, 26, "LINKS · NEXT IN ITS STREAM", "tl", "end") + T(320, 38, "SIGNATURES OVER IT · ANCHORS AFTER IT", "tl", "end");
  return {
    n: "08",
    title: "Stronger over time",
    svg: svg(142, "One old record with a growing pile of records that rest on it over three months: changing it would break them all", body),
    text: `<p class="bc-p">In most databases old records are the weakest: no one looks at them, so a quiet edit goes unseen. Here they're the strongest. Every new record built on an old one names its fingerprint, every key moment signs for what came before it, every block chains to the last, and every day's anchor goes outside. So a record gets <b>harder to change the longer it lives and the more it's used</b>: changing it means breaking everything built on it since. The live chain's <i>Most built on</i> shows it growing.</p>`,
  };
}

function fork(): Figure {
  let body = T(0, 10, "THIS BABYCHAIN", "tl");
  for (let i = 0; i < 7; i++) {
    const x = i * 40;
    body += R(x, 18, 26, 26, i === 6 ? "k fi" : "k fp") + T(x + 13, 35, `${i}`, i === 6 ? "th tw" : "th", "middle");
    if (i) body += L(x - 1, 31, x - 13, 31, "k", "$AH");
  }
  body += T(120, 84, "COPY, EDITED AT #3", "tl tx");
  body += P("M93 44 V104 H119", "x xd", "");
  for (let i = 3; i < 7; i++) {
    const x = i * 40;
    body += R(x, 92, 26, 26, "x xd fp") + T(x + 13, 109, `${i}′`, "th tx", "middle");
    if (i > 3) body += L(x - 1, 105, x - 13, 105, "x", "");
  }
  body += R(292, 18, 28, 26, "s fs") + T(306, 35, "A", "th", "middle") + L(267, 31, 290, 31, "s");
  body += P("M267 105 H306 V48", "x xd") + T(312, 78, "≠", "th tx");
  body += T(0, 140, "edit a row → its block stops matching") + T(0, 152, "rebuild it all → the key moments after it and the seals don't") + T(0, 164, "head ≠ anchor → a different Babychain", "tx");
  return {
    n: "09",
    title: "Tamper, and fork",
    svg: svg(168, "A copy edited at block 3 forks off: its blocks no longer match, its signatures fail, and its head isn't the anchored one", body),
    text: `<p class="bc-p">Babychain can't stop someone with database access from editing a row. It makes the edit <b>visible</b>. Edit by hand and that block stops matching. Rebuild every fingerprint after it and the key moments after it, signed by devices, and the door's seals give it away. Forge those too and the head no longer matches the anchor: the copy is simply <b>a different Babychain</b>, a new element. Try it below.</p>`,
  };
}

export function figures(): Figure[] {
  return [hash(), chain(), block(), proof(), blocks(), signatures(), keyMoments(), stronger(), fork()];
}
