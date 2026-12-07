// Bee1: two aluminium sides with a quarter-circle cut at each bottom corner, an aluminium spine, two trays in AD
// green plastic, held by twelve flat-head screws over washers. The shape follows Marcos's whiteboard sketch
// (public/ad/beehive/bee1-sketch.jpg): letters A–J are his. Units: mm. The front tray F carries the Adelante mark,
// engraved 0.5 mm into its face.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { grain, rings, boxUV, polarUV } from "./finish.js";

// The Adelante mark: two parallelograms (components/tech-index/TechIndex.tsx, AdelanteMark), in its own units.
const MARK = {
  w: 162.804,
  h: 70.7845,
  polys: [
    [[0, 0], [45.645, 0], [87.8835, 70.7845], [41.4411, 70.7845]],
    [[72.5219, 20.6455], [118.403, 20.6455], [133.203, 45.715], [162.804, 45.715], [148.004, 70.7845], [102.257, 70.7845]],
  ],
};

// A smoothed bevel tilts the normals at the edge of a flat face, and a big triangle that reaches from that edge to
// a hole then shades in wedges. Every triangle that faces straight along the extrusion gets its own flat normal back.
function flatCaps(geo) {
  const n = geo.attributes.normal, p = geo.attributes.position;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const f = b.sub(a).cross(c.sub(a)).normalize();
    if (Math.abs(f.z) > 0.9995) for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, Math.sign(f.z));
  }
  n.needsUpdate = true;
  return geo;
}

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

  /* ---------- finishes ---------- */
  const blast = grain(256, 11, 1, 1.6);
  blast.repeat.set(1 / 24, 1 / 24);
  const mould = grain(256, 5, 2, 2.4);
  mould.repeat.set(1 / 30, 1 / 30);
  const turned = rings(512, 9, 2.2);
  turned.repeat.set(1, 1 / 12);
  const MAT = {
    al: new THREE.MeshPhysicalMaterial({ color: 0xb9bfc6, metalness: 1, roughness: 0.36, normalMap: blast, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1 }),
    ad: new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#add010"), metalness: 0, roughness: 0.52, normalMap: mould, normalScale: new THREE.Vector2(0.22, 0.22), clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color("#e6ff70"), envMapIntensity: 0.8 }),
    // the engraving's floor: the laser leaves the plastic matte and a shade darker
    etch: new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#8fae06"), metalness: 0, roughness: 0.85, envMapIntensity: 0.5 }),
    head: new THREE.MeshPhysicalMaterial({ color: 0xdde1e6, metalness: 1, roughness: 0.26, normalMap: turned, normalScale: new THREE.Vector2(0.5, 0.5) }),
    shank: new THREE.MeshPhysicalMaterial({ color: 0xc3c8ce, metalness: 1, roughness: 0.34 }),
    socket: new THREE.MeshPhysicalMaterial({ color: 0x141518, metalness: 0.6, roughness: 0.55, side: THREE.DoubleSide }),
    washer: new THREE.MeshPhysicalMaterial({ color: 0xe7e9ec, metalness: 1, roughness: 0.2, normalMap: turned, normalScale: new THREE.Vector2(0.4, 0.4) }),
  };

  /* ---------- helpers ---------- */
  const box = (x0, x1, y0, y1, z0, z1, r = BV * 1.4) => new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const hole = (cx, cy, r) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); return p; };
  const ext = (s, t, bv = BV) => flatCaps(toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: t - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 4, curveSegments: 40 }).translate(0, 0, bv), Math.PI / 5));
  const merge = (gs) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); return g; }));
  const yz = (s, x, t) => ext(s, t).translate(0, 0, -t / 2).rotateY(Math.PI / 2).translate(x, 0, 0);
  const xz = (s, y, t) => ext(s, t).rotateX(-Math.PI / 2).translate(0, y, 0);
  function rrect(x0, y0, x1, y1, r) {
    const s = new THREE.Shape();
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
    s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  }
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
  function markPaths(cx, cy, asHoles) {
    const k = MW / MARK.w;
    return MARK.polys.map((poly) => {
      const pts = poly.map(([x, y]) => new THREE.Vector2(cx + (x - MARK.w / 2) * k, cy - (y - MARK.h / 2) * k));
      if (asHoles) pts.reverse();
      const p = asHoles ? new THREE.Path() : new THREE.Shape();
      p.setFromPoints(pts); p.closePath?.();
      return p;
    });
  }
  // F: flanges, a full-height front face with the engraved mark, a flat floor with a 3×3 grid of holes
  function trayF() {
    const { z0, z1, y0, y1 } = F, x0 = -XI + T, x1 = XI - T, s = flange(F, 18, "back", "F");
    const fl = rrect(x0, -(z1 - T), x1, -z0, 0.01), zc = (z0 + z1 - T) / 2;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) fl.holes.push(hole(i * 22, -(zc + j * 22), 5.5));
    // face: the body (to 0.5 mm short of the front), then the skin with the mark cut through it
    const cy = (y0 + y1) / 2 + 2;
    const skin = rrect(x0, y0, x1, y1, BV * 1.4);
    skin.holes.push(...markPaths(0, cy, true));
    const skinGeo = flatCaps(toCreasedNormals(new THREE.ExtrudeGeometry(skin, { depth: ETCH - 0.15, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelOffset: -0.15, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, z1 - ETCH + 0.15 / 2), Math.PI / 5));
    const body = merge([yz(s, -XI + T / 2, T), yz(s, XI - T / 2, T), box(x0, x1, y0, y1, z1 - T, z1 - ETCH + 0.05), xz(fl, y0, T), skinGeo]);
    const etch = mergeGeometries(markPaths(0, cy, false).map((sh) => new THREE.ShapeGeometry(sh).translate(0, 0, z1 - ETCH + 0.06)));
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

  /* ---------- the fastener: wafer head with a hex socket, over a flat washer (built along +Y, head up) ---------- */
  const V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
  const HEX = 2.0; // socket across-corners radius (a 3.5 mm key)
  function screw() {
    // head: low wafer with a soft chamfer, its top a turned disc with the hex cut in it
    const side = new THREE.LatheGeometry(V([[2.5, 0], [7.5, 0], [7.5, 1.15], [7.35, 1.6], [7.0, 1.95], [6.5, 2.2]]), 64);
    const top = new THREE.Shape(); top.absarc(0, 0, 6.5, 0, Math.PI * 2, false);
    const hx = new THREE.Path(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; i ? hx.lineTo(Math.cos(a) * HEX, Math.sin(a) * HEX) : hx.moveTo(Math.cos(a) * HEX, Math.sin(a) * HEX); }
    hx.closePath(); top.holes.push(hx);
    const topGeo = polarUV(new THREE.ShapeGeometry(top, 48)).rotateX(-Math.PI / 2).translate(0, 2.2, 0);
    // a hair of crown: lift the disc toward the middle
    const tp = topGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) tp.setY(i, 2.2 + 0.12 * (1 - Math.hypot(tp.getX(i), tp.getZ(i)) / 6.5));
    topGeo.computeVertexNormals();
    // socket: six walls and a drill-point floor, dark
    const sock = new THREE.LatheGeometry(V([[HEX, 2.32], [HEX, 0.6], [0.2, 0.1]]), 6).rotateY(Math.PI / 2);
    // shank with a rolled thread
    const sh = [new THREE.LatheGeometry(V([[0, -10.6], [2.0, -10.6], [2.5, -10.1], [2.5, 0]]), 32)];
    for (let i = 0; i < 4; i++) sh.push(new THREE.TorusGeometry(2.5, 0.38, 8, 28).rotateX(Math.PI / 2).translate(0, -3 - i * 1.8, 0));
    const strip = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
    const out = mergeGeometries([strip(side), strip(topGeo), strip(sock), ...sh.map(strip)], true);
    return { geo: out, mats: [MAT.head, MAT.head, MAT.socket, ...sh.map(() => MAT.shank)] };
  }
  function washer() {
    const flat = new THREE.RingGeometry(3.4, 9.7, 64, 1).rotateX(-Math.PI / 2).translate(0, WT, 0);
    const p = flat.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI * 2); uv[i * 2 + 1] = Math.hypot(p.getX(i), p.getZ(i)); }
    flat.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const rim = new THREE.LatheGeometry(V([[3.4, WT], [3.4, 0.25], [3.65, 0], [9.75, 0], [10, 0.25], [10, WT - 0.3], [9.7, WT]]), 64);
    const strip = (g) => { g = g.index ? g.toNonIndexed() : g; return g; };
    return mergeGeometries([strip(flat), strip(rim)]);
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
