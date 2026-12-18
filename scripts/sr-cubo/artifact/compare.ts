// A bench tool for look B (Marcos, 18 Dec: "Try to recreate pixel by pixel the reference block I gave you and then put
// it next to one of the blocks or sr. Cubo"): the block he sent, read off his picture a pixel at a time (16 × 18, its
// four greys as measured), beside B's cube painted in those same four greys and Sr. Cubo, all on the tower's pixel,
// standing on one line: the cube should be the block, pixel for pixel, but for the face. It stays in the lab and never goes to the app.
import { benchB } from "../../../lib/sr-cubo/skins";

const GREY = { D: "#787878", M: "#bbbbbb", L: "#d7d7d7", H: "#fafafa" } as const;
// the readout, row by row: . nothing, D 120, M 187, L 215, H 250
const REF = [
  "..DDDDDDDDDDDD..",
  ".DHLLLLLLLLLLHD.",
  "DLLLLLLLLLLLLLLD",
  "DHLLLLLLLLLLLLHD",
  "DHHHHHHHHHHHHHHD",
  "DHLMMMMMMMMMMLHD",
  "DLMMMMMMMMMMMMLD",
  "DMMMMMMMMMMMMMMD",
  "DMMMMMMMMMMMMMMD",
  "DMMDLLDMMDLLDMMD",
  "DMLMDDMMMMDDMLMD",
  "DMMMMMMMMMMMMMMD",
  "DMMMMMMMMMMMMMMD",
  "DMMMMMMDDMMMMMMD",
  "DMMMMMMDDMMMMMMD",
  "DMMMMMMLLMMMMMMD",
  "DDMMMMMMMMMMMMDD",
  ".DDDDDDDDDDDDDD.",
];

function refSvg() {
  let out = "";
  REF.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== ".") out += `<rect x="${x}" y="${y}" width="1" height="1" fill="${GREY[c as keyof typeof GREY]}"/>`;
  }));
  return `<svg viewBox="0 0 16 18" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
}

// one piece of the strip: its SVG at w × h of the tower's pixel (--u, set on the frame)
function piece(svg: string, w: number, h: number) {
  const d = document.createElement("div");
  d.className = "sc-cmp-piece";
  d.style.width = `calc(var(--u) * ${w})`;
  d.style.height = `calc(var(--u) * ${h})`;
  d.innerHTML = svg;
  return d;
}

export function mountCompare(frame: ParentNode) {
  const head = frame.querySelector(".sc-head");
  if (!head) return;
  const strip = document.createElement("div");
  strip.className = "sc-cmp";
  strip.append(piece(refSvg(), 16, 18), piece(benchB.cube(GREY), 16, 18), piece(benchB.cubo("smile"), 33, 18));
  head.after(strip);
}
