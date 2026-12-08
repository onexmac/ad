// TARS: a piece counter. An aluminium frame of square tube carries six AD green panels (the front one with the
// Adelante mark engraved, the right one with a vent grid), a drawer at the front with a bar handle, and a top
// with a handle and a drop hole at the back. Under the top, a Raspberry Pi in its case and a camera on a flat
// ribbon watch the pieces come down a small slide with bumps, fixed to the frame, that spreads them out on their
// way to the drawer. It follows Marcos's two whiteboard sketches (public/ad/beehive/tars-*.jpg). Units: mm.
import * as THREE from "three";
import { makeKit } from "./kit.js";

export const TARS = {
  id: "tars",
  name: "TARS",
  size: [246, 226, 278], // depth (z), width (x), height (y) with the handle
};

export function buildTars() {
  const K = makeKit({ BV: 0.8 });
  const { MAT, box, rrect, hole, merge, panel, boxUV, screw } = K;
  const X = 110, Z = 120, Y0 = 3, Y1 = 243, S = 15, T = 3; // frame outer half-width, half-depth, bottom, top, tube, panel
  const PX = X - S / 2, PZ = Z - S / 2; // tube centre lines: where the screws go
  const DRAW = 73; // the drawer's top edge; the front panel starts above it, on the mid rail
  // Corner plates: an aluminium gusset in each corner of each opening, flush with the tubes' outer face, so a
  // screw can sit I mm in from the opening's corner instead of on the tube's centre line at the very edge.
  const G = 30, I = 11, GT = 3;
  const HX = X - S - I, HZ = Z - S - I, HY0 = Y0 + S + I, HY1 = Y1 - S - I, HF = DRAW + 1 + S + I;

  /* ---------- the frame: twelve edges and a mid rail at the front ---------- */
  const r = 1.6, tube = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube.push(box(sx * PX - S / 2, sx * PX + S / 2, Y0, Y1, sz * PZ - S / 2, sz * PZ + S / 2, r));
  for (const y of [Y0, Y1 - S]) {
    for (const sz of [-1, 1]) tube.push(box(-X + S, X - S, y, y + S, sz * PZ - S / 2, sz * PZ + S / 2, r));
    for (const sx of [-1, 1]) tube.push(box(sx * PX - S / 2, sx * PX + S / 2, y, y + S, -Z + S, Z - S, r));
  }
  tube.push(box(-X + S, X - S, DRAW + 1, DRAW + 1 + S, PZ - S / 2, PZ + S / 2, r));
  // each face: its axes (u across, v up, n out), the opening's bounds in u and v, and the outer face's origin
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const FACES = [
    { n: "+x", U: v3(0, 0, -1), V: v3(0, 1, 0), N: v3(1, 0, 0), o: v3(X, 0, 0), u: Z - S, v: [Y0 + S, Y1 - S] },
    { n: "-x", U: v3(0, 0, 1), V: v3(0, 1, 0), N: v3(-1, 0, 0), o: v3(-X, 0, 0), u: Z - S, v: [Y0 + S, Y1 - S] },
    { n: "-z", U: v3(-1, 0, 0), V: v3(0, 1, 0), N: v3(0, 0, -1), o: v3(0, 0, -Z), u: X - S, v: [Y0 + S, Y1 - S] },
    { n: "+z", U: v3(1, 0, 0), V: v3(0, 1, 0), N: v3(0, 0, 1), o: v3(0, 0, Z), u: X - S, v: [DRAW + 1 + S, Y1 - S] },
    { n: "+y", U: v3(1, 0, 0), V: v3(0, 0, -1), N: v3(0, 1, 0), o: v3(0, Y1, 0), u: X - S, v: [-(Z - S), Z - S] },
    { n: "-y", U: v3(1, 0, 0), V: v3(0, 0, 1), N: v3(0, -1, 0), o: v3(0, Y0, 0), u: X - S, v: [-(Z - S), Z - S] },
  ];
  const plates = [];
  for (const f of FACES) {
    const m = new THREE.Matrix4().makeBasis(f.U, f.V, f.N).setPosition(f.o);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const cu = su * f.u, cv = sv > 0 ? f.v[1] : f.v[0], dir = [-su, -sv]; // inward from the corner
      const pts = [[0, 0], [G, 0], [G, 12], [12, G], [0, G]].map(([a, b]) => new THREE.Vector2(cu + dir[0] * a, cv + dir[1] * b));
      const sh = new THREE.Shape(pts);
      sh.holes.push(hole(cu + dir[0] * I, cv + dir[1] * I, 2.4));
      plates.push(K.ext(sh, GT).translate(0, 0, -GT).applyMatrix4(m));
      f.screws = f.screws || [];
      f.screws.push(new THREE.Vector3().copy(f.o).addScaledVector(f.U, cu + dir[0] * I).addScaledVector(f.V, cv + dir[1] * I));
    }
  }
  const frame = boxUV(merge([...tube, ...plates]));

  /* ---------- panels: shapes drawn flat, then turned to their face ---------- */
  const holes4 = (xs, ys, rr = 3) => xs.flatMap((x) => ys.map((y) => hole(x, y, rr)));
  // sides (+x has the vents): local x runs along world z
  function side(sd) {
    const s = rrect(-Z, Y0, Z, Y1, 14);
    s.holes.push(...holes4([-HZ, HZ], [HY0, HY1]));
    if (sd > 0) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) s.holes.push(hole(-30 + i * 17, 78 + j * 17, 4.5));
    const p = panel(s, T);
    p.body.rotateY((sd * Math.PI) / 2).translate(sd * X, 0, 0);
    return p.body;
  }
  function back() {
    const s = rrect(-X - T, Y0, X + T, Y1, 14);
    s.holes.push(...holes4([-HX, HX], [HY0, HY1]));
    // the battery socket's four bolts pass through the back (SY: the socket's foot, below)
    s.holes.push(...holes4([-34, 34], [118 + 6, 118 + 105]));
    return panel(s, T).body.rotateY(Math.PI).translate(0, 0, -Z);
  }
  function front() {
    const s = rrect(-X - T, DRAW + 1, X + T, Y1, 14);
    s.holes.push(...holes4([-HX, HX], [HF, HY1]));
    const p = panel(s, T, { cx: 0, cy: 168, w: 84 });
    p.body.translate(0, 0, Z);
    p.etch.translate(0, 0, Z);
    return p;
  }
  // top: a drop hole at the back (local y is world −z), screwed to the top rails
  function top() {
    const s = rrect(-X - T, -Z - T, X + T, Z + T, 18);
    s.holes.push(...holes4([-HX, HX], [-HZ, HZ]));
    const slot = new THREE.Path(); // the drop hole, a rounded slot
    const sl = rrect(-56, 52, 56, 100, 22).getPoints(24).reverse();
    slot.setFromPoints(sl);
    s.holes.push(slot);
    return panel(s, T).body.rotateX(-Math.PI / 2).translate(0, Y1, 0);
  }
  function bottom() {
    const s = rrect(-X - T, -Z - T, X + T, Z + T, 18);
    s.holes.push(...holes4([-HX, HX], [-HZ, HZ]));
    return panel(s, T).body.rotateX(Math.PI / 2).translate(0, Y0, 0);
  }

  /* ---------- a bar handle: a polished U of round tube, with a boss at each foot ---------- */
  function handle(span, rise, rr, at, dir) {
    // drawn rising along +y from the plane y = 0, across x; dir turns it to its face
    const b = rr * 2.2, h = span / 2, p = new THREE.CurvePath();
    const v = (x, y) => new THREE.Vector3(x, y, 0);
    p.add(new THREE.LineCurve3(v(-h, 0), v(-h, rise - b)));
    p.add(new THREE.QuadraticBezierCurve3(v(-h, rise - b), v(-h, rise), v(-h + b, rise)));
    p.add(new THREE.LineCurve3(v(-h + b, rise), v(h - b, rise)));
    p.add(new THREE.QuadraticBezierCurve3(v(h - b, rise), v(h, rise), v(h, rise - b)));
    p.add(new THREE.LineCurve3(v(h, rise - b), v(h, 0)));
    const parts = [new THREE.TubeGeometry(p, 120, rr, 20, false)];
    for (const x of [-h, h]) parts.push(new THREE.CylinderGeometry(rr * 1.9, rr * 2.1, 2.4, 32).translate(x, 1.2, 0));
    const g = merge(parts);
    if (dir === "z") g.rotateX(Math.PI / 2);
    return g.translate(...at);
  }

  /* ---------- the drawer: a tray, its front plate with four screws, a handle and two runners ---------- */
  const DZ0 = -100, DZ1 = Z - 1, DX = X - S - 1;
  // a tap on the drawer slides it open this far (two thirds of the tray), its plate's four screws with it
  const DOPEN = [0, 0, Math.round(((DZ1 - DZ0) * 2) / 3)];
  function drawer() {
    const tray = boxUV(merge([
      box(-DX, DX, 19, 22, DZ0, DZ1), box(-DX, -DX + 3, 22, 66, DZ0, DZ1), box(DX - 3, DX, 22, 66, DZ0, DZ1),
      box(-DX, DX, 22, 52, DZ0, DZ0 + 3), box(-DX, DX, 22, 66, DZ1 - 3, DZ1),
    ]));
    const s = rrect(-X + 1, Y0 + 1, X - 1, DRAW - 1, 10);
    s.holes.push(...holes4([-HX, HX], [Y0 + 26, DRAW - 16]));
    const plate = panel(s, 4).body.translate(0, 0, Z);
    const runners = boxUV(merge([box(-DX - 1.2, -DX, 36, 46, DZ0 + 6, DZ1 - 4, 0.5), box(DX, DX + 1.2, 36, 46, DZ0 + 6, DZ1 - 4, 0.5)]));
    const bar = handle(110, 24, 4, [0, (Y0 + DRAW) / 2, Z + 4], "z");
    // the floor's top face is white: a 0.6 mm white skin between the walls; underneath stays AD green
    const floorTop = boxUV(box(-DX + 3, DX - 3, 22, 22.6, DZ0 + 3, DZ1 - 3));
    return { tray, floorTop, plate, runners, bar };
  }

  /* ---------- the eye: a Raspberry Pi in its case, its camera and the flat ribbon between them ---------- */
  function eye() {
    const cy0 = Y1 - 30, cy1 = Y1 - 2, cz0 = 6, cz1 = 70;
    const caseG = boxUV(merge([box(-46, 46, cy0, cy1, cz0, cz1, 4), box(-44, 44, cy0 - 0.6, cy0 + 0.4, cz0 + 2, cz1 - 2, 0.3)]));
    // ports on the front face, dark insets
    const ports = merge([box(-38, -22, cy0 + 5, cy0 + 20, cz1 - 0.4, cz1 + 0.6, 0.3), box(-17, -1, cy0 + 5, cy0 + 20, cz1 - 0.4, cz1 + 0.6, 0.3), box(5, 27, cy0 + 4, cy0 + 21, cz1 - 0.4, cz1 + 0.6, 0.3)]);
    // camera: a small square housing, lens down and tilted back toward the slide
    const tilt = 0.62, cam = new THREE.Vector3(0, Y1 - 30, -26);
    const turn = (g) => g.rotateX(tilt).translate(cam.x, cam.y, cam.z);
    const camBody = boxUV(turn(box(-14, 14, -5, 5, -14, 14, 3)));
    const lens = turn(merge([new THREE.CylinderGeometry(6, 6.5, 3, 40).translate(0, -6.5, 0), new THREE.CylinderGeometry(4.2, 4.2, 2.2, 40).translate(0, -8.6, 0)]));
    // the ribbon: 16 mm wide, out of the case's back, a soft loop, into the camera's back edge
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, cy0 + 16, cz0 - 0.2), new THREE.Vector3(0, cy0 + 17, cz0 - 8), new THREE.Vector3(0, cy0 + 12, cz0 - 18),
      new THREE.Vector3(0, cam.y + 9, cam.z + 6), new THREE.Vector3(0, cam.y + 4.5, cam.z + 12),
    ]);
    const N = 60, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const p = c.getPoint(i / N);
      pos.push(-8, p.y, p.z, 8, p.y, p.z);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const rib = new THREE.BufferGeometry();
    rib.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    rib.setIndex(idx);
    rib.computeVertexNormals();
    return { caseG, ports, camBody, lens, rib, cam };
  }

  /* ---------- the slide: a ramp with low walls and staggered bumps that spread what falls through the hole ---------- */
  const SL = 100, ANG = 0.56, SLA = new THREE.Vector3(0, Y1 - S - 16, -Z + S + 1);
  function slide() {
    const W = 60, g = [box(-W, W, -3, 0, 0, SL, 1), box(-W, -W + 3, 0, 14, 0, SL, 1), box(W - 3, W, 0, 14, 0, SL, 1), box(-W, W, -3, 22, -3, 0, 1)];
    const bumps = [];
    [[40, [-39, -13, 13, 39]], [58, [-46, -23, 0, 23, 46]], [76, [-39, -13, 13, 39]]].forEach(([z, xs]) =>
      xs.forEach((x) => bumps.push(new THREE.SphereGeometry(5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(x, 0, z))),
    );
    // a curved rib under the top rows: it turns the stream before the bumps split it
    const rib = new THREE.TorusGeometry(30, 1.6, 10, 48, Math.PI * 0.62).rotateZ(Math.PI + Math.PI * 0.19).rotateX(Math.PI / 2).translate(0, 0.6, 8);
    const out = (gs) => merge(gs).rotateX(ANG).translate(SLA.x, SLA.y, SLA.z);
    return boxUV(out([...g, ...bumps, rib]));
  }

  /* ---------- the power: a slide-on socket on the back panel and a 20 V tool battery on it ---------- */
  // Marcos, 7 Dec: "In the back of Tars we need a slide socket thing where you plug a dewalt srewdriver battery."
  // The socket: an aluminium base plate bolted through the plastic back, nuts inside (Marcos, 7 Dec: "has to be
  // metallic and yes bolted into the plastic back"), two L rails running up and down, and the terminal block at the
  // foot. The pack slides down onto it, its wings under the rails' lips, until it sits on the terminals.
  const ZB = -Z - T; // the back panel's outer face
  // Up near the top of the back (Marcos, 7 Dec: "Higher, closer to the top").
  const SY = 118; // the socket's foot
  function socket() {
    const body = boxUV(merge([
      box(-40, 40, SY, SY + 110, ZB - 4, ZB, 3),
      ...[-1, 1].flatMap((sd) => [
        box(sd > 0 ? 28 : -34, sd > 0 ? 34 : -28, SY + 14, SY + 102, ZB - 12, ZB - 4, 0.8),
        box(sd > 0 ? 22 : -34, sd > 0 ? 34 : -22, SY + 14, SY + 102, ZB - 15, ZB - 12, 0.8),
      ]),
      box(-20, 20, SY + 2, SY + 22, ZB - 16, ZB - 4, 2),
    ]));
    const pins = merge([-10, 0, 10].map((x) => box(x - 2, x + 2, SY + 20, SY + 22.6, ZB - 13, ZB - 7, 0.3)));
    // The nerve: ribs 3D-printed into the back panel itself, in its AD green, on its inside so the outer face stays
    // flat (Marcos, 7 Dec: "a 3d printed nerve so it has more strength on the battery side", "In the inside so the
    // outer layer stays flat", "3d printed into the plate. Same green"). A 3 mm thickening behind the socket, ribs
    // 10 mm deep across the whole width to the frame's two back tubes and down through the bolts, and a boss round
    // each bolt; it travels with the panel.
    const RD = 10, BOLTS = [[-34, SY + 6], [34, SY + 6], [-34, SY + 105], [34, SY + 105]];
    const nerve = boxUV(merge([
      box(-46, 46, SY - 4, SY + 114, -Z, -Z + 3, 2),
      ...[SY + 6, SY + 55, SY + 105].map((y) => box(-X + S, X - S, y - 1.5, y + 1.5, -Z, -Z + RD, 0.4)),
      ...[-34, 0, 34].map((x) => box(x - 1.5, x + 1.5, SY - 4, SY + 114, -Z, -Z + RD, 0.4)),
      ...BOLTS.map(([x, y]) => new THREE.CylinderGeometry(7, 7, RD, 28).rotateX(Math.PI / 2).translate(x, y, -Z + RD / 2)),
    ]));
    // the bolts' hex nuts, on the nerve's bosses
    const nuts = merge(BOLTS.map(([x, y]) =>
      new THREE.CylinderGeometry(4.6, 4.6, 3.2, 6).rotateX(Math.PI / 2).rotateZ(Math.PI / 6).translate(x, y, -Z + RD + 1.6)));
    return { body, pins, nerve, nuts };
  }
  // The pack, drawn after the 20 V slide-on tool batteries (no maker's marks): a black body in two steps, the outer
  // block wide and deep with soft vertical edges, the half toward the tool narrower; the slide tongue and its wings;
  // grip ribs down both sides; a ribbed release button on the top end; and on its broad face the yellow label panel
  // with a three-light fuel gauge and its button.
  function battery() {
    const y0 = SY + 10, y1 = SY + 114, zo = ZB - 74;
    const ribs = [];
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) ribs.push(box(sd > 0 ? 38 : -38.9, sd > 0 ? 38.9 : -38, y0 + 18 + i * 12, y0 + 24 + i * 12, zo + 6, ZB - 40, 0.4));
    const pack = boxUV(merge([
      box(-38, 38, y0, y1, zo, ZB - 34, 9),
      box(-33, 33, y0 + 4, y1 - 6, ZB - 36, ZB - 17.5, 6),
      box(-20.5, 20.5, SY + 24, SY + 110, ZB - 17.5, ZB - 11.5, 1),
      box(-27.5, 27.5, SY + 24, SY + 108, ZB - 11.5, ZB - 5, 1),
      ...ribs,
      box(-14, 14, y1 - 1, y1 + 3.5, ZB - 50, ZB - 26, 2),
      ...[-6, 0, 6].map((x) => box(x - 1.2, x + 1.2, y1 + 3.4, y1 + 4.4, ZB - 48, ZB - 28, 0.3)),
    ]));
    const label = boxUV(box(-31, 31, y0 + 12, y1 - 14, zo - 1.4, zo + 0.6, 4));
    const gauge = merge([
      ...[-10, -3, 4].map((x) => box(x - 2.4, x + 2.4, y1 - 26, y1 - 23, zo - 1.9, zo - 1.2, 0.4)),
      box(13, 21, y1 - 28, y1 - 21, zo - 2.4, zo - 1.2, 1.2),
    ]);
    return { pack, label, gauge };
  }

  /* ---------- screws: one at each tube end each panel meets ---------- */
  const sc = screw();
  const AX = { "+x": new THREE.Vector3(1, 0, 0), "-x": new THREE.Vector3(-1, 0, 0), "+y": new THREE.Vector3(0, 1, 0), "-y": new THREE.Vector3(0, -1, 0), "+z": new THREE.Vector3(0, 0, 1), "-z": new THREE.Vector3(0, 0, -1) };
  const orient = (g, n) => ({ "+x": () => g.rotateZ(-Math.PI / 2), "-x": () => g.rotateZ(Math.PI / 2), "+z": () => g.rotateX(Math.PI / 2), "-z": () => g.rotateX(-Math.PI / 2), "+y": () => g, "-y": () => g.rotateX(Math.PI) })[n]();
  const screws = [];
  const put = (n, pts, v, k0, open) => pts.forEach(([x, y, z], i) => screws.push({ n, at: [x, y, z], v, k: k0 - i * 0.012, open }));
  const ys = [HY0, HY1];
  const OUT = { "+x": [150, 0, 0], "-x": [-150, 0, 0], "-z": [0, 0, -150], "+z": [0, 0, 150], "+y": [0, 240, 0], "-y": [0, -110, 0] };
  const K0 = { "+x": 0.26, "-x": 0.25, "-z": 0.24, "+z": 0.22, "+y": 0.2, "-y": 0.3 };
  for (const f of FACES) put(f.n, f.screws.map((p) => p.clone().addScaledVector(f.N, T).toArray()), OUT[f.n], K0[f.n]);
  put("-z", [[-34, SY + 6], [34, SY + 6], [-34, SY + 105], [34, SY + 105]].map(([x, y]) => [x, y, ZB - 4]), [0, 0, -175], 0.14);
  put("+z", [[-HX, Y0 + 26], [HX, Y0 + 26], [-HX, DRAW - 16], [HX, DRAW - 16]].map(([x, y]) => [x, y, Z + 4]), [0, 0, 250], 0.12, DOPEN);

  /* ---------- parts ---------- */
  const fr = front(), dr = drawer(), ey = eye(), so = socket(), ba = battery();
  const DEF = [
    { key: "FR", code: "FR·AL15", mesh: [[frame, MAT.al]], v: [0, 0, 0], k: 0 },
    { key: "SL", code: "SL·AD03", mesh: [[slide(), MAT.ad]], v: [0, 75, 0], k: 0.92, acc: true },
    { key: "BT", code: "BT·AD03", mesh: [[bottom(), MAT.ad]], v: [0, -70, 0], k: 0.86, acc: true },
    { key: "PR", code: "PN·AD03", mesh: [[side(1), MAT.ad]], v: [110, 0, 0], k: 0.72, acc: true },
    { key: "PL", code: "PN·AD03", mesh: [[side(-1), MAT.ad]], v: [-110, 0, 0], k: 0.72, acc: true },
    { key: "BK", code: "BK·AD03", mesh: [[back(), MAT.ad], [so.nerve, MAT.ad]], v: [0, 0, -110], k: 0.7, acc: true },
    { key: "FT", code: "FT·AD03", mesh: [[fr.body, MAT.ad], [fr.etch, MAT.etch]], v: [0, 0, 110], k: 0.66, acc: true },
    { key: "DR", code: "DR·AD03", mesh: [[dr.plate, MAT.ad], [dr.tray, MAT.ad], [dr.floorTop, MAT.white], [dr.runners, MAT.al], [dr.bar, MAT.pol]], v: [0, 0, 210], k: 0.5, acc: true, open: DOPEN },
    { key: "PI", code: "PI·RPI+CAM", mesh: [[ey.caseG, MAT.ad], [ey.ports, MAT.port], [ey.camBody, MAT.ad], [ey.lens, MAT.lens], [ey.rib, MAT.cable]], v: [0, 140, 0], k: 0.44, acc: true },
    { key: "SK", code: "SK·20V", mesh: [[so.body, MAT.al], [so.pins, MAT.port]], v: [0, 0, -150], k: 0.3 },
    { key: "", code: "NU·M5", mesh: [[so.nuts, MAT.washer]], v: [0, 0, 70], k: 0.2 },
    { key: "BA", code: "BA·20V", mesh: [[ba.pack, MAT.pack], [ba.label, MAT.packY], [ba.gauge, MAT.port]], v: [0, 50, -225], k: 0.04 },
    { key: "TP", code: "TP·AD03", mesh: [[top(), MAT.ad], [handle(120, 30, 5, [0, Y1 + T, 34], "y"), MAT.pol]], v: [0, 220, 0], k: 0.4, acc: true },
  ];
  screws.forEach((s, i) => {
    const g = orient(sc.geo.clone(), s.n).translate(...s.at);
    DEF.push({ key: i === 0 ? "G" : "", code: "G·M5", mesh: [[g, sc.mats]], v: s.v, k: s.k, axis: AX[s.n], open: s.open });
  });

  const TAGS = [
    ["FR", [-PX, Y1 - 40, PZ + S / 2]], ["TP", [X - 30, Y1 + T, -Z + 20]], ["PI", [46, Y1 - 16, 40]],
["SL", [70, SLA.y - 10, SLA.z + 30]], ["DR", [PX - 20, DRAW - 8, Z + 4]],
    ["PR", [X + T, 150, -60]], ["G", [X + T + 2.6, ys[1], HZ]],
  ];
  return { DEF, TAGS, SOCKETS: [], target: [0, 125, 0], screws: screws.length };
}
