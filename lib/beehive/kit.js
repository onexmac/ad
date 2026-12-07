// The kit every Beehive device is built from: its finishes and materials, the shape helpers, the Adelante mark to
// engrave, and the fastener (a wafer-head screw with a hex socket, and its washer). Units: mm.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { grain, rings, toolpath, boxUV, polarUV } from "./finish.js";

// The Adelante mark: two parallelograms (components/tech-index/TechIndex.tsx, AdelanteMark), in its own units.
export const MARK = {
  w: 162.804,
  h: 70.7845,
  polys: [
    [[0, 0], [45.645, 0], [87.8835, 70.7845], [41.4411, 70.7845]],
    [[72.5219, 20.6455], [118.403, 20.6455], [133.203, 45.715], [162.804, 45.715], [148.004, 70.7845], [102.257, 70.7845]],
  ],
};

// A smoothed bevel tilts the normals at the edge of a flat face, and a big triangle that reaches from that edge to
// a hole then shades in wedges. Every triangle that faces straight along the extrusion gets its own flat normal back.
export function flatCaps(geo) {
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

export function makeKit({ BV = 0.8, WT = 2 } = {}) {
  /* ---------- finishes ---------- */
  const blast = grain(256, 11, 1, 1.6);
  blast.repeat.set(1 / 24, 1 / 24);
  const mould = grain(256, 5, 2, 2.4);
  mould.repeat.set(1 / 30, 1 / 30);
  const turned = rings(512, 9, 2.2);
  turned.repeat.set(1, 1 / 12);
  const mill = toolpath(64, 2.5);
  mill.repeat.set(1, 1 / 0.9); // a ridge every 0.9 mm
  const MAT = {
    al: new THREE.MeshPhysicalMaterial({ color: 0xb9bfc6, metalness: 1, roughness: 0.36, normalMap: blast, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1 }),
    ad: new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#add010"), metalness: 0, roughness: 0.52, normalMap: mould, normalScale: new THREE.Vector2(0.22, 0.22), clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color("#e6ff70"), envMapIntensity: 0.8 }),
    // the engraving: CNC-milled into the plastic and filled with Adelante's second green, #91AB25 (the logo's darker green); the cutter's ridges show faintly
    etch: new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#91ab25"), metalness: 0, roughness: 0.5, normalMap: mill, normalScale: new THREE.Vector2(0.15, 0.15), clearcoat: 0.2, clearcoatRoughness: 0.4, envMapIntensity: 0.8 }),
    head: new THREE.MeshPhysicalMaterial({ color: 0xdde1e6, metalness: 1, roughness: 0.26, normalMap: turned, normalScale: new THREE.Vector2(0.5, 0.5) }),
    shank: new THREE.MeshPhysicalMaterial({ color: 0xc3c8ce, metalness: 1, roughness: 0.34 }),
    socket: new THREE.MeshPhysicalMaterial({ color: 0x141518, metalness: 0.6, roughness: 0.55, side: THREE.DoubleSide }),
    washer: new THREE.MeshPhysicalMaterial({ color: 0xe7e9ec, metalness: 1, roughness: 0.2, normalMap: turned, normalScale: new THREE.Vector2(0.4, 0.4) }),
  };
  MAT.etch.userData.etch = true;
  MAT.pol = new THREE.MeshPhysicalMaterial({ color: 0xd6dbe0, metalness: 1, roughness: 0.16 });
  // white plastic: the drawer floor's top face (Marcos, 7 Dec), same moulded finish as the AD green
  MAT.white = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#eceee9"), metalness: 0, roughness: 0.5, normalMap: mould, normalScale: new THREE.Vector2(0.22, 0.22), clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.8 });
  // a 20 V tool battery: black moulded pack, yellow collar and release button (no maker's marks)
  MAT.pack = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#1c1d1f"), metalness: 0, roughness: 0.55, normalMap: mould, normalScale: new THREE.Vector2(0.3, 0.3), clearcoat: 0.1, clearcoatRoughness: 0.5, envMapIntensity: 0.9 });
  MAT.packY = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#f2b705"), metalness: 0, roughness: 0.5, normalMap: mould, normalScale: new THREE.Vector2(0.22, 0.22), clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.8 });
  // 3D-printed PETG, natural (light grey): matte, its layer lines showing (a line every 0.4 mm, across v)
  const layers = toolpath(32, 1.6);
  layers.repeat.set(1, 1 / 0.4);
  MAT.print = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#c9c6bf"), metalness: 0, roughness: 0.72, normalMap: layers, normalScale: new THREE.Vector2(0.3, 0.3), envMapIntensity: 0.7 });
  MAT.cable = new THREE.MeshPhysicalMaterial({ color: 0xe9e6dc, metalness: 0, roughness: 0.6, side: THREE.DoubleSide });
  MAT.lens = new THREE.MeshPhysicalMaterial({ color: 0x0c0d10, metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 });
  MAT.port = new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, metalness: 0.5, roughness: 0.5 });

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

  // The mark as paths (holes, for the skin it is cut through) or shapes (its floor), w mm wide, centred on cx, cy.
  function markPaths(cx, cy, w, asHoles) {
    const k = w / MARK.w;
    return MARK.polys.map((poly) => {
      const pts = poly.map(([x, y]) => new THREE.Vector2(cx + (x - MARK.w / 2) * k, cy - (y - MARK.h / 2) * k));
      if (asHoles) pts.reverse();
      const p = asHoles ? new THREE.Path() : new THREE.Shape();
      p.setFromPoints(pts);
      return p;
    });
  }
  // The mark CNC-engraved into a face: a dent ETCH deep with straight walls and a flat floor, not a hole. The face's
  // outline (a shape in the XY plane) becomes a skin ETCH thick ending at z = face, with the mark cut through it;
  // the floor is the mark itself, just above the body behind it (which the caller ends at face − ETCH + 0.05).
  const ETCH = 1;
  function engrave(outline, mark, face) {
    const skin = new THREE.Shape(outline.getPoints(40));
    skin.holes = [...outline.holes, ...markPaths(mark.cx, mark.cy, mark.w, true)];
    const b = 0.15;
    const skinGeo = flatCaps(toCreasedNormals(new THREE.ExtrudeGeometry(skin, { depth: ETCH - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, face - ETCH + b), Math.PI / 5));
    const floor = mergeGeometries(markPaths(mark.cx, mark.cy, mark.w, false).map((sh) => new THREE.ShapeGeometry(sh).translate(0, 0, face - ETCH + 0.08)));
    return { skinGeo, floor };
  }
  // A panel in the XY plane, t thick (z 0..t), its outer face at z = t; with mark, the mark engraved in that face.
  // Returns { body, etch } (etch null without a mark).
  function panel(shape, t, mark) {
    if (!mark) return { body: boxUV(ext(shape, t)), etch: null };
    const { skinGeo, floor } = engrave(shape, mark, t);
    return { body: boxUV(merge([ext(shape, t - ETCH + 0.05), skinGeo])), etch: floor };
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

  return { THREE, MAT, BV, WT, box, hole, ext, merge, yz, xz, rrect, markPaths, engrave, panel, screw, washer, boxUV, flatCaps, mergeGeometries, toCreasedNormals, ETCH };
}
