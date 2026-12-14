// Costanera: everything around the road. A bright Pacific noon: sky, sun, pixel clouds, the far coast and the
// mountains as a ring that travels with the camera (the arcade's parallax layers, in 3D), the sea, and the things
// along the road, instanced: palms, lamps, rail posts, chevrons on the bends, gantry signs and a skyline on the hills.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LANE, STEP, rng } from "./road.js";

export const SKY = { top: "#1d5fd6", mid: "#3f8cf0", horizon: "#bfe3ff", sea: "#1f6fc4", fog: "#a9d3f7" };

function colored(g, col) {
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute("uv");
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
const C = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

function cloudTexture(R) {
  const w = 64, h = 32;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d");
  const blobs = [];
  for (let k = 0; k < 7; k++) blobs.push([10 + R() * 44, 14 + R() * 8, 6 + R() * 8]);
  // pixel puffs: white, a blue-grey underside, and a hard outline of nothing (pixel art leaves it to the sky)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (const [bx, by, br] of blobs) v = Math.max(v, 1 - Math.hypot((x - bx) / br, (y - by) / (br * 0.75)));
      if (v <= 0 || y > 25) continue;
      g.fillStyle = y > 19 || v < 0.18 ? "#c9dcf2" : v < 0.35 ? "#eaf3ff" : "#ffffff";
      g.fillRect(x, y, 1, 1);
    }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function waveTexture() {
  const n = 64;
  const cv = document.createElement("canvas");
  cv.width = cv.height = n;
  const g = cv.getContext("2d");
  g.fillStyle = SKY.sea;
  g.fillRect(0, 0, n, n);
  const R = rng(9);
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(R() * n), y = Math.floor(R() * n), l = 2 + Math.floor(R() * 5);
    g.fillStyle = R() < 0.5 ? "#4f9be6" : "#1a5aa8";
    g.fillRect(x, y, l, 1);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function signTexture(lines) {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 128;
  const g = cv.getContext("2d");
  g.fillStyle = "#0b6b3a";
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 5;
  g.strokeRect(6, 6, 244, 116);
  g.fillStyle = "#fff";
  g.font = "bold 34px Arial, Helvetica, sans-serif";
  g.textBaseline = "middle";
  lines.forEach(([name, km], k) => {
    const y = 40 + k * 48;
    g.textAlign = "left";
    g.fillText(name, 20, y);
    g.textAlign = "right";
    g.fillText(String(km), 236, y);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

function windowsTexture() {
  const cv = document.createElement("canvas");
  cv.width = 32;
  cv.height = 64;
  const g = cv.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 32, 64);
  const R = rng(4);
  for (let y = 2; y < 64; y += 4)
    for (let x = 2; x < 32; x += 4) {
      g.fillStyle = R() < 0.25 ? "#9fc6e8" : "#5f87ad";
      g.fillRect(x, y, 2, 2);
    }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function palmGeometries() {
  // a trunk that leans and curves, in eight rings, and a crown of nine drooping fronds
  const trunk = new THREE.CylinderGeometry(0.16, 0.26, 9, 6, 8, true);
  trunk.translate(0, 4.5, 0);
  const p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + 0.022 * y * y);
  }
  const trunkG = colored(trunk, C("#8a6a44"));
  const fronds = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const seg = 4;
    const pos = [];
    for (let n = 0; n < seg; n++) {
      const t0 = n / seg, t1 = (n + 1) / seg;
      const r0 = t0 * 4.2, r1 = t1 * 4.2;
      const y0 = 1.2 * t0 - 2.6 * t0 * t0, y1 = 1.2 * t1 - 2.6 * t1 * t1;
      const w0 = 0.9 * Math.sin(Math.PI * Math.min(1, t0 + 0.15)), w1 = 0.9 * Math.sin(Math.PI * Math.min(1, t1 + 0.15)) * (n === seg - 1 ? 0.2 : 1);
      // a leaf folded along its rib
      pos.push(r0, y0, -w0, r1, y1, -w1, r0, y0 + 0.25, 0, r1, y1 + 0.25, 0, r1, y1, -w1, r0, y0 + 0.25, 0);
      pos.push(r0, y0 + 0.25, 0, r1, y1 + 0.25, 0, r0, y0, w0, r1, y1, w1, r0, y0, w0, r1, y1 + 0.25, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    g.rotateY(a);
    g.rotateZ(0);
    g.translate(0.022 * 81, 9, 0);
    fronds.push(colored(g, k % 2 ? C("#2f8a2c") : C("#3ea23a")));
  }
  return { trunkG, frondG: mergeGeometries(fronds) };
}

function lampGeometry() {
  const parts = [
    colored(new THREE.BoxGeometry(0.22, 9, 0.22).translate(0, 4.5, 0), C("#9aa3ad")),
    colored(new THREE.BoxGeometry(2.6, 0.16, 0.16).translate(-1.2, 8.9, 0), C("#9aa3ad")),
    colored(new THREE.BoxGeometry(0.9, 0.22, 0.42).translate(-2.4, 8.8, 0), C("#e9eef2")),
  ];
  return mergeGeometries(parts);
}

/** Puts every instance of something along the road: `place(i, side)` returns [d, yaw, scale] or null. */
function scatter(course, count, step, fn) {
  const out = [];
  for (let i = 4; i < course.N - 4 && out.length < count; i += step) {
    const r = fn(i);
    if (r) for (const q of Array.isArray(r[0]) ? r : [r]) out.push({ i, ...q });
  }
  return out;
}

export function buildWorld(course, scene) {
  const R = rng(course.seed + 11);
  const disposables = [];
  const keep = (x) => (disposables.push(x), x);
  scene.background = new THREE.Color(SKY.horizon);
  scene.fog = new THREE.Fog(SKY.fog, 380, 1600); // a clear noon: the cars ahead read a long way up the road

  // the light comes from high and a little behind, so the cars you chase show their tails lit (the sun in the sky
  // is the arcade's: up ahead, where it looks good)
  const hemi = new THREE.HemisphereLight(0xd6ecff, 0x6a5a3a, 1.45);
  const sun = new THREE.DirectionalLight(0xfff2d6, 2.0);
  sun.position.set(-0.35, 1, -0.45);
  scene.add(hemi, sun);

  // the sky and everything far: a group that follows the camera
  const far = new THREE.Group();
  scene.add(far);
  const skyMat = keep(new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color(SKY.top) }, mid: { value: new THREE.Color(SKY.mid) }, hor: { value: new THREE.Color(SKY.horizon) } },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader:
      "uniform vec3 top; uniform vec3 mid; uniform vec3 hor; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h < 0.12 ? mix(hor, mid, smoothstep(0.0, 0.12, h)) : mix(mid, top, smoothstep(0.12, 0.6, h)); gl_FragColor = vec4(c, 1.); }",
  }));
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(2200, 24, 12)), skyMat);
  sky.renderOrder = -2;
  far.add(sky);

  // the sun, pixel-round
  {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 32;
    const g = cv.getContext("2d");
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const r = Math.hypot(x - 15.5, y - 15.5);
        if (r > 15) continue;
        g.fillStyle = r < 9 ? "#fffbe8" : r < 12 ? "rgba(255,246,200,.7)" : "rgba(255,240,190,.3)";
        g.fillRect(x, y, 1, 1);
      }
    const t = keep(new THREE.CanvasTexture(cv));
    t.magFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true })));
    sp.position.set(-700, 1300, 900).setLength(2000);
    sp.scale.setScalar(260);
    far.add(sp);
  }

  // clouds: pixel puffs on a wide ring
  for (let k = 0; k < 16; k++) {
    const t = keep(cloudTexture(R));
    const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true })));
    const a = R() * Math.PI * 2;
    const dist = 1300 + R() * 500;
    sp.position.set(Math.sin(a) * dist, 120 + R() * 380, Math.cos(a) * dist);
    const w = 260 + R() * 320;
    sp.scale.set(w, w / 2, 1);
    far.add(sp);
  }

  // mountains: a jagged ring, tall on the land side (+x, the left of the course), low islands across the sea
  {
    const seg = 160;
    const pos = [];
    const col = [];
    const rad = 1700;
    const hAt = (a) => {
      const land = Math.max(0, Math.sin(a)); // x > 0
      const n = Math.sin(a * 7) * 0.5 + Math.sin(a * 17 + 1) * 0.3 + Math.sin(a * 41 + 2) * 0.12;
      return 40 + land * (230 + 120 * n) + (1 - land) * (25 + 30 * Math.max(0, n));
    };
    const back = C("#6d95c9"), front = C("#5b86bf"), base = C(SKY.horizon);
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      const h0 = hAt(a0), h1 = hAt(a1);
      const p = (a, r, h) => [Math.sin(a) * r, h, Math.cos(a) * r];
      const v = [p(a0, rad, -30), p(a1, rad, -30), p(a0, rad, h0), p(a1, rad, h1)];
      pos.push(...v[0], ...v[2], ...v[1], ...v[1], ...v[2], ...v[3]);
      const tone = k % 2 ? back : front;
      col.push(...base, ...tone, ...base, ...base, ...tone, ...tone);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false })));
    m.renderOrder = -1;
    far.add(m);
  }

  // the sea: one wide plane that travels with the camera, its waves pinned to the world
  const waves = keep(waveTexture());
  waves.repeat.set(140, 140);
  const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(7000, 7000)), keep(new THREE.MeshLambertMaterial({ map: waves })));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0;
  scene.add(sea);

  // ——— along the road ———
  const q = {};
  const where = (i, d, out = new THREE.Vector3()) => {
    course.at(i, 0, undefined, undefined, q);
    return out.set(q.cx + q.rx * d, q.y, q.cz + q.rz * d);
  };
  const edges = (i) => {
    course.at(i, 0, undefined, undefined, q);
    const w = course.walls(q);
    return { ...w, q };
  };
  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const instanced = (geo, mat, items, place) => {
    const mesh = new THREE.InstancedMesh(keep(geo), mat, Math.max(1, items.length));
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    items.forEach((it, n) => {
      const { d, yaw, scale = 1, dy = 0, sy = scale } = place(it);
      where(it.i, d, v);
      v.y += dy;
      quat.setFromAxisAngle(up, yaw);
      sc.set(scale, sy, scale);
      m4.compose(v, quat, sc);
      mesh.setMatrixAt(n, m4);
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const lit = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const heading = (i) => Math.atan2(course.TX[i], course.TZ[i]);

  // palms: on the sea side past the rail, in clumps, and now and then on the hill side
  const palms = scatter(course, 900, 6, (i) => {
    const e = edges(i);
    const out = [];
    if (R() < 0.75) out.push({ d: e.right + 3 + R() * 6, yaw: R() * 6.28, scale: 0.8 + R() * 0.5 });
    if (R() < 0.18) out.push({ d: e.left - 4 - R() * 8, yaw: R() * 6.28, scale: 0.8 + R() * 0.4 });
    return out.length ? out : null;
  });
  const { trunkG, frondG } = palmGeometries();
  instanced(trunkG, lit, palms, (p) => ({ ...p, dy: -0.4 }));
  instanced(frondG, lit, palms, (p) => ({ ...p, dy: -0.4 }));

  // street lamps on the sea side, every 50 m, their arms over the road
  const lamps = scatter(course, 400, 25, (i) => ({ d: edges(i).right + 0.9, yaw: heading(i) + Math.PI }));
  instanced(lampGeometry(), lit, lamps, (p) => p);

  // rail posts every 4 m on both edges
  const posts = scatter(course, 6000, 2, (i) => {
    const e = edges(i);
    return [{ d: e.right + 0.06, yaw: heading(i) }, { d: e.left - 0.06, yaw: heading(i) }];
  });
  instanced(colored(new THREE.BoxGeometry(0.12, 0.82, 0.12).translate(0, 0.41, 0), C("#8d949c")), lit, posts, (p) => p);

  // chevrons on the outside of the tighter bends: red boards with white arrows
  {
    const cv = document.createElement("canvas");
    cv.width = 16;
    cv.height = 16;
    const g = cv.getContext("2d");
    g.fillStyle = "#d81e1e";
    g.fillRect(0, 0, 16, 16);
    g.fillStyle = "#fff";
    for (let y = 2; y < 14; y++) {
      const x = 4 + Math.abs(y - 8);
      g.fillRect(x, y, 3, 1);
    }
    const tex = keep(new THREE.CanvasTexture(cv));
    tex.magFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    const board = keep(new THREE.PlaneGeometry(1.3, 1.1).translate(0, 1.6, 0));
    const mat = keep(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
    const chev = scatter(course, 500, 9, (i) => {
      const k = course.K[i];
      if (Math.abs(k) < 1 / 520) return null;
      const e = edges(i);
      // outside of a left bend is the right edge; the arrow points the way the road turns
      return k > 0 ? { d: e.right + 0.5, yaw: heading(i) + Math.PI, scale: 1, sx: -1 } : { d: e.left - 0.5, yaw: heading(i) + Math.PI, scale: 1, sx: 1 };
    });
    const left = chev.filter((c) => c.sx < 0), right = chev.filter((c) => c.sx > 0);
    instanced(board.clone(), mat, left, (p) => p);
    const flipped = board.clone();
    flipped.scale(-1, 1, 1);
    instanced(flipped, mat, right, (p) => p);
    const pole = colored(new THREE.BoxGeometry(0.08, 1.1, 0.08).translate(0, 0.55, 0), C("#cfd4d8"));
    instanced(pole, lit, chev, (p) => p);
  }

  // a skyline on the hills where the freeway runs past town
  {
    const tex = keep(windowsTexture());
    const mat = keep(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }));
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const tints = [C("#f1ede4"), C("#e6dccb"), C("#d8e3ea"), C("#f3e3c9"), C("#cfd6dd")];
    const blds = scatter(course, 500, 7, (i) => {
      if (!course.KIND[i] || R() < 0.45) return null;
      const e = edges(i);
      return { d: e.left - 50 - R() * 90, yaw: heading(i) + (R() - 0.5) * 0.4, scale: 14 + R() * 16, sy: 18 + R() * 70, dy: 6 + R() * 12, tint: tints[Math.floor(R() * tints.length)] };
    });
    const mesh = instanced(colored(box, [1, 1, 1]), mat, blds, (p) => p);
    blds.forEach((b, n) => mesh.setColorAt(n, new THREE.Color(...b.tint)));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // gantry signs over the freeway, about every 1.4 km
  {
    const places = [["PUNTARENAS", "JACÓ", "CALDERA"], ["QUEPOS", "DOMINICAL", "UVITA"], ["ESTERILLOS", "PARRITA", "MANUEL A."], ["HERMOSA", "TÁRCOLES", "OROTINA"]];
    const gray = keep(new THREE.MeshLambertMaterial({ color: 0x9aa2aa }));
    let n = 0;
    for (let i = 300; i < course.N - 50; i += 700) {
      if (!course.KIND[i] || course.MED[i] < 2) continue;
      const e = edges(i);
      const g = new THREE.Group();
      const width = e.right + 0.6;
      const p0 = where(i, 0.0);
      g.position.copy(p0);
      g.rotation.y = heading(i);
      const postGeo = keep(new THREE.BoxGeometry(0.35, 7.2, 0.35));
      for (const d of [0.0, width]) {
        const post = new THREE.Mesh(postGeo, gray);
        post.position.set(-d, 3.6, 0);
        g.add(post);
      }
      const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(width, 0.4, 0.4)), gray);
      beam.position.set(-width / 2, 6.6, 0);
      g.add(beam);
      const names = places[n++ % places.length];
      const tex = keep(signTexture([[names[0], Math.floor(8 + R() * 40)], [names[1], Math.floor(20 + R() * 60)]]));
      const panel = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.4, 3.2)), keep(new THREE.MeshLambertMaterial({ map: tex, side: THREE.FrontSide })));
      panel.position.set(-(e.q.med + 2.2 * LANE), 6.6, -0.25);
      panel.rotation.y = Math.PI;
      g.add(panel);
      const back = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.4, 3.2)), gray);
      back.position.set(-(e.q.med + 2.2 * LANE), 6.6, -0.2);
      g.add(back);
      scene.add(g);
    }
  }

  return {
    update(cam) {
      far.position.set(cam.position.x, 0, cam.position.z);
      sea.position.x = cam.position.x;
      sea.position.z = cam.position.z;
      waves.offset.set(cam.position.x / 50, -cam.position.z / 50);
    },
    dispose() {
      disposables.forEach((d) => d.dispose?.());
    },
  };
}
export { STEP };
