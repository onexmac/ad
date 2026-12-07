// Bee1: two aluminium sides with a quarter-circle cut at each bottom corner, an aluminium spine, two trays in AD
// green plastic, held by twelve flat-head screws over washers. The shape follows Marcos's whiteboard sketch
// (public/ad/beehive/bee1-sketch.jpg): letters A–J are his. Units: mm. The front tray F carries the Adelante mark,
// engraved 0.5 mm into its face.
import * as THREE from "three";
import { boxUV } from "./finish.js";
import { makeKit } from "./kit.js";

export const BEE1 = {
  id: "bee1",
  name: "Bee1",
  size: [300, 208, 110], // length (z), width (x), height (y)
  parts: 29,
};

export function buildBee1() {
  const L = 300, HP = 110, TP = 4, XI = 100, XO = XI + TP, T = 3, WT = 2, BV = 0.8;
  const B = { z0: 0, z1: 16, y0: 10, y1: 85 }; // aluminium spine on the I sockets
  const F = { z0: B.z1, z1: 150, y0: 10, y1: 100 }; // front tray: flat from the spine to the front edge
  const E = { z0: -115, z1: B.z0, y0: 25, y1: 75 }; // rear tray, lower, on the J sockets
  const ROW = [35, 65];
  const HOLES = [[128, ROW[1], "F"], [62, ROW[1], "F"], [8, ROW[0], "B"], [8, ROW[1], "B"], [-92.5, ROW[0], "E"], [-92.5, ROW[1], "E"]];
  const { MAT, box, hole, ext, merge, yz, xz, rrect, markPaths, screw, washer, flatCaps, mergeGeometries, toCreasedNormals } = makeKit({ BV, WT });

  const holesOf = (id, r) => HOLES.filter((h) => !id || h[2] === id).map(([z, y]) => hole(-z, y, r));

  // A and C: rounded top corners, a quarter-circle cut at each bottom corner, six holes
  function plate(sd) {
    const h = L / 2, r = 45, rc = 8, s = new THREE.Shape();
    s.moveTo(-h + r, 0); s.lineTo(h - r, 0); s.absarc(h, 0, r, Math.PI, Math.PI / 2, true);
    s.lineTo(h, HP - rc); s.absarc(h - rc, HP - rc, rc, 0, Math.PI / 2, false);
    s.lineTo(-h + rc, HP); s.absarc(-h + rc, HP - rc, rc, Math.PI / 2, Math.PI, false);
    s.lineTo(-h, r); s.absarc(-h, 0, r, Math.PI / 2, 0, true);
    s.holes.push(...holesOf(null, 3.3));
    return boxUV(yz(s, sd * (XI + TP / 2), TP));
  }
  function flange(o, rr, at, id) {
    const a = -o.z1, b = -o.z0, s = new THREE.Shape();
    s.moveTo(a, o.y0); s.lineTo(b, o.y0);
    if (at === "back") { s.lineTo(b, o.y1 - rr); s.absarc(b - rr, o.y1 - rr, rr, 0, Math.PI / 2, false); s.lineTo(a, o.y1); }
    else { s.lineTo(b, o.y1); s.lineTo(a + rr, o.y1); s.absarc(a + rr, o.y1 - rr, rr, Math.PI / 2, Math.PI, false); }
    s.lineTo(a, o.y0); s.holes.push(...holesOf(id, 2.5)); return s;
  }
  // The mark on F's face: its parallelograms as holes in a 0.5 mm skin, and their floor as its own matte piece.
  const ETCH = 0.5, MW = 72;
  // F: flanges, a full-height front face with the engraved mark, a flat floor with a 3×3 grid of holes
  function trayF() {
    const { z0, z1, y0, y1 } = F, x0 = -XI + T, x1 = XI - T, s = flange(F, 18, "back", "F");
    const fl = rrect(x0, -(z1 - T), x1, -z0, 0.01), zc = (z0 + z1 - T) / 2;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) fl.holes.push(hole(i * 22, -(zc + j * 22), 5.5));
    // face: the body (to 0.5 mm short of the front), then the skin with the mark cut through it
    const cy = (y0 + y1) / 2 + 2;
    const skin = rrect(x0, y0, x1, y1, BV * 1.4);
    skin.holes.push(...markPaths(0, cy, MW, true));
    const skinGeo = flatCaps(toCreasedNormals(new THREE.ExtrudeGeometry(skin, { depth: ETCH - 0.15, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelOffset: -0.15, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, z1 - ETCH + 0.15 / 2), Math.PI / 5));
    const body = merge([yz(s, -XI + T / 2, T), yz(s, XI - T / 2, T), box(x0, x1, y0, y1, z1 - T, z1 - ETCH + 0.05), xz(fl, y0, T), skinGeo]);
    const etch = mergeGeometries(markPaths(0, cy, MW, false).map((sh) => new THREE.ShapeGeometry(sh).translate(0, 0, z1 - ETCH + 0.06)));
    return { body: boxUV(body), etch };
  }
  function trayE() {
    const { z0, z1, y0, y1 } = E, x0 = -XI + T, x1 = XI - T, s = flange(E, 14, "front", "E");
    return boxUV(merge([yz(s, -XI + T / 2, T), yz(s, XI - T / 2, T), box(x0, x1, y0, y1, z0, z0 + T), box(x0, x1, y0, y0 + T, z0 + T, z1)]));
  }
  function spine() {
    const s = rrect(-B.z1, B.y0, -B.z0, B.y1, 2.5); s.holes.push(...holesOf("B", 2.4));
    return boxUV(ext(s, 2 * XI).translate(0, 0, -XI).rotateY(Math.PI / 2));
  }


  /* ---------- parts: key, name, meshes, explode vector, order ---------- */
  const f = trayF();
  const DEF = [
    { key: "F", name: "Bandeja frontal", code: "F·AD03", mesh: [[f.body, MAT.ad], [f.etch, MAT.etch]], v: [0, 0, 80], k: 0.94, acc: true },
    { key: "B", name: "Espina", code: "B·AL16", mesh: [[spine(), MAT.al]], v: [0, 42, 0], k: 0.9 },
    { key: "E", name: "Bandeja trasera", code: "E·AD03", mesh: [[trayE(), MAT.ad]], v: [0, 84, -46], k: 0.86, acc: true },
    { key: "C", name: "Lateral C", code: "C·AL04", mesh: [[plate(-1), MAT.al]], v: [-62, 0, 0], k: 0.6 },
    { key: "A", name: "Lateral A", code: "A·AL04", mesh: [[plate(1), MAT.al]], v: [62, 0, 0], k: 0.6 },
  ];
  const sc = screw();
  HOLES.forEach(([z, y], i) =>
    [1, -1].forEach((sd) => {
      DEF.push({ key: i === 0 && sd > 0 ? "H" : "", name: "Arandela", code: "H·SS02", mesh: [[washer().rotateZ(-sd * Math.PI / 2).translate(sd * XO, y, z), MAT.washer]], v: [sd * 100, 0, 0], k: 0.34 - i * 0.012 });
      DEF.push({ key: i === 0 && sd > 0 ? "G" : "", name: "Tornillo", code: "G·M5", mesh: [[sc.geo.clone().rotateZ(-sd * Math.PI / 2).translate(sd * (XO + WT), y, z), sc.mats]], v: [sd * 140, 0, 0], k: 0.18 - i * 0.022 - (sd < 0 ? 0.01 : 0), spin: sd });
    }),
  );

  // where each letter sits on the assembled device, carried with its part
  const TAGS = [
    ["A", [XO, HP * 0.62, -40]], ["C", [-XO, HP + 4, -120]], ["F", [XI - 14, F.y1 - 12, F.z1]], ["B", [0, B.y1, 8]],
    ["E", [0, E.y1, -60]], ["G", [XO + WT + 2.6, ROW[1], 128]], ["H", [XO + 1, ROW[1] + 9, 128]],
  ];
  const SOCKETS = [["I", [-XO, HP + 2, 8]], ["J", [-XO, HP + 2, -92.5]]];
  return { DEF, TAGS, SOCKETS, target: [0, 45, 0] };
}
