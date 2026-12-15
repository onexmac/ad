// Costanera: a coastal freeway race on a phone held upright. A full 3D world (a PS2-era build: low-poly cars with
// shine, instanced palms and lamps, a sea, hills and a skyline) hidden under a 16-bit arcade's skin: it renders small
// and comes back up in hard pixels, a short palette and dark outlines (pixel.js). Six cars race eight kilometres of
// freeway and two-way coast road through heavy traffic. Wheel bottom left, brake and gas bottom right (controls.js).
// The page is a vvs: a rounded frame on black, the canvas inside it (components/vvv/plain.ts).
import * as THREE from "three";
import { mountVvv } from "../../components/vvv/plain";
import { buildCourse, buildRoadMeshes, LANE } from "./road.js";
import { buildWorld } from "./world.js";
import { Fleet, carModel, wheelGeometries, bodyMaterial, detailMaterial, lampMaterial, KIND_NAMES } from "./cars.js";
import { Car, CAR, box2, overlap, impulse } from "./physics.js";
import { Traffic, RIVALS } from "./traffic.js";
import { PixelPass, Particles, LOOKS, LOOK_ORDER } from "./pixel.js";
import { Smoke } from "./smoke.js";
import { loadHatch } from "./hatch.js";
import { clock, ord } from "./hud.js";
import { makeRushHud } from "./rush-hud.js";
import { createControls } from "./controls.js";
import { subdivide, dent, Wreck, Debris } from "./crash.js";

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const PLAYER_PAINT = "#f3f2ec";
const FRAME_R = 28;
const GUTTER = 6;

export function mountCostanera(root, opts = {}) {
  root.innerHTML = "";
  const vvs = mountVvv(root, { fit: "short", radius: FRAME_R, gutter: GUTTER, className: "cs-frame" });
  const frame = vvs.frame;
  frame.style.overflow = "hidden";
  const stage = document.createElement("div");
  stage.className = "cs";
  stage.innerHTML = `<canvas class="cs-gl"></canvas><div class="cs-flash"></div>`;
  frame.appendChild(stage);
  const glCanvas = stage.querySelector(".cs-gl");
  const flashEl = stage.querySelector(".cs-flash");

  // ——— three ———
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 0.5, 0.3, 2600);
  const pixel = new PixelPass(renderer);
  let look = opts.look && LOOKS[opts.look] ? opts.look : "dc";
  pixel.setLook(look);

  const course = buildCourse({ seed: opts.seed ?? 27 });
  const road = buildRoadMeshes(course, scene);
  const world = buildWorld(course, scene);
  const fleet = new Fleet(scene, 110);
  const traffic = new Traffic(course, 5);
  const particles = new Particles(scene, 320);
  const smokes = new Smoke(scene);
  const debris = new Debris(scene, course, 110);
  const hud = makeRushHud(stage, course, {
    onStart: () => {
      if (G.phase === "grid") startCount();
    },
    onAgain: () => {
      if (G.phase === "finish") reset();
    },
    onLook: () => setLook(LOOK_ORDER[(LOOK_ORDER.indexOf(look) + 1) % LOOK_ORDER.length]),
    onGarage: (step) => garage(step),
  });
  const controls = createControls(stage, { frame: hud.frame });

  // ——— the player's car: its own meshes, wheels that turn and steer ———
  const model = carModel("coupe", { wheels: false });
  const playerGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const paintMat = bodyMaterial(new THREE.Color(PLAYER_PAINT));
  const detMat = detailMaterial();
  const lampMat = lampMaterial();
  // its body is its own copy, cut fine, so the metal can crumple where it's hit (crash.js)
  const bodyMesh = new THREE.Mesh(model.body, paintMat);
  const detMesh = new THREE.Mesh(model.detail, detMat);
  const lampMesh = new THREE.Mesh(model.lamps, lampMat);
  bodyGroup.add(bodyMesh, detMesh, lampMesh);
  const HALF = new THREE.Vector3(model.W / 2 + 0.1, 1.3, model.L / 2 + 0.05);
  const freshCar = () => {
    for (const [mesh, g, cut] of [[bodyMesh, model.body, 0.22], [detMesh, model.detail, 0.4], [lampMesh, model.lamps, 0.4]]) {
      if (mesh.geometry !== g) mesh.geometry.dispose();
      mesh.geometry = subdivide(g, cut);
    }
  };
  playerGroup.add(bodyGroup);
  // your car as Weave modelled it from Marcos's stills (hatch.js); until its file arrives, or without it, the hand-built
  // coupe. It takes the coupe's place part for part, so the crumple, the lamps and the looks treat it the same
  loadHatch(opts.hatch ?? globalThis.__CS_HATCH ?? "/kit/costanera/hatch.bin").then((h) => {
    if (!h || !alive) return;
    model.body = h.body;
    model.detail = h.detail;
    model.lamps = h.lamps;
    freshCar();
    // the game's wheels to where its own were, sized to them
    const k = h.meta.wheels;
    const w0 = model.wheels;
    for (const wh of wheels) {
      wh.steerG.position.set(Math.sign(wh.steerG.position.x) * k.x, k.r, wh.front ? k.z[0] : k.z[1]);
      wh.spin.scale.set(k.w / w0.w, k.r / w0.r, k.r / w0.r);
    }
    // the brake lights onto its tail lamps
    h.meta.tails.forEach((t, i) => {
      const old = model.tails[i];
      const [face, halo] = brakeLamp.children.slice(i * 2, i * 2 + 2);
      if (!old || !face) return;
      face.position.set(t.x, t.y, t.z - 0.002);
      halo.position.set(t.x, t.y, t.z - 0.01);
      face.scale.set(t.w / old.w, t.h / old.h, 1);
      halo.scale.set((t.w + 0.16) / (old.w + 0.16), (t.h + 0.14) / (old.h + 0.14), 1);
    });
  });
  const wheels = [];
  {
    const { r, w, z, x, style, rim: rimCol } = model.wheels;
    const { tire, rim } = wheelGeometries(r, w, { style, rim: rimCol });
    const tm = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const zz of z)
      for (const xx of [x, -x]) {
        const steerG = new THREE.Group();
        steerG.position.set(xx, r, zz);
        const spin = new THREE.Group();
        spin.add(new THREE.Mesh(tire, tm), new THREE.Mesh(rim, detMat));
        steerG.add(spin);
        playerGroup.add(steerG);
        wheels.push({ steerG, spin, front: zz > 0 });
      }
  }
  // brake lights glow brighter when you brake: a hot face over each red lamp, and a halo round it
  const brakeLamp = new THREE.Group();
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xff6a50, transparent: true, opacity: 0, depthWrite: false });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const t of model.tails) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(t.w, t.h), brakeMat);
    face.rotation.y = Math.PI;
    face.position.set(t.x, t.y, t.z - 0.002);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(t.w + 0.16, t.h + 0.14), haloMat);
    halo.rotation.y = Math.PI;
    halo.position.set(t.x, t.y, t.z - 0.01);
    brakeLamp.add(face, halo);
  }
  brakeLamp.material = { set opacity(v) { brakeMat.opacity = v; haloMat.opacity = v * 0.45; } };
  bodyGroup.add(brakeLamp);
  const shadowMat = fleet.shadowMat;
  const pShadow = new THREE.Mesh(new THREE.PlaneGeometry(CAR.W * 1.3, CAR.L * 1.12).rotateX(-Math.PI / 2), shadowMat);
  scene.add(playerGroup, pShadow);

  // ——— the garage: every car on a turntable where yours stands on the grid, the title's other key ———
  const GARAGE = KIND_NAMES.map((k) => ({ kind: k, paint: { coupe: "#f3f2ec", sports: "#f2c12e", notch: "#7a4fd0", gt: "#2d63d8", sedan: "#c8c2b4", hatch: "#d93a2b", van: "#e8e4da", pickup: "#2f6a4a", truck: "#d0d4da", bus: "#e0b020" }[k] ?? "#ffffff" }));
  const garageGroup = new THREE.Group();
  const garageMat = bodyMaterial(new THREE.Color("#ffffff"));
  garageGroup.visible = false;
  scene.add(garageGroup);
  const garage = (step) => {
    if (G.phase !== "grid") return;
    if (step === 0) {
      // out
      G.garage = -1;
      garageGroup.visible = false;
      playerGroup.visible = true;
      return;
    }
    G.garage = G.garage < 0 ? 0 : (G.garage + step + GARAGE.length) % GARAGE.length;
    const g = GARAGE[G.garage];
    const m = carModel(g.kind);
    garageGroup.clear();
    garageMat.color.set(g.paint);
    garageGroup.add(new THREE.Mesh(m.body, garageMat), new THREE.Mesh(m.detail, detMat), new THREE.Mesh(m.lamps, lampMat));
    garageGroup.position.set(car.x, G.y, car.z);
    garageGroup.rotation.set(0, car.yaw, 0);
    garageGroup.visible = true;
    playerGroup.visible = false;
    G.garageL = m.L;
  };

  const car = new Car(CAR);
  const q = {};
  let hint = 0;

  // ——— the race ———
  const G = {
    phase: "grid", // grid → count → race → finish
    t: 0,
    time: 0,
    count: 0,
    stuck: 0,
    wrong: 0,
    finishT: 0,
    board: null,
    bump: 0,
    roll: 0,
    pitch: 0,
    rollV: 0,
    pitchV: 0,
    wreck: null, // the player's car as a tumbling body, after a crash
    wreckT: 0,
    slowT: 0,
    slowScale: 1,
    flash: 0,
    callText: "",
    callColor: "#ff3a24",
    callT: 0,
    takedowns: 0,
    garage: -1,
    garageL: 4,
  };
  const GRID_LANE = 1;
  const startCount = () => {
    G.phase = "count";
    G.count = 3;
  };
  const reset = () => {
    while (wrecks.length) dropWreck(wrecks[0], false);
    debris.clear();
    smokes.clear();
    freshCar();
    G.wreck = null;
    G.slowT = 0;
    G.flash = 0;
    G.callT = 0;
    G.takedowns = 0;
    traffic.start();
    const p = course.atS(64, q);
    const d = course.laneD(p, GRID_LANE, 1);
    car.reset(p.cx + p.rx * d, p.cz + p.rz * d, Math.atan2(p.tx, p.tz));
    hint = 32;
    G.y = p.y;
    G.s = p.s;
    G.d = d;
    G.rel = 0;
    G.phase = "grid";
    G.time = 0;
    G.count = 0;
    G.board = null;
    G.finishT = 0;
    camInit = false;
  };

  // ——— the camera: behind and above, lagging the car's turn, wider as you go faster ———
  let camInit = false;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let camYaw = 0;
  let cssW = 1, cssH = 1;
  const placeCamera = (dt) => {
    if (G.wreck) {
      // the crash cam: off to one side and turning slowly round the wreck as it tumbles
      const rb = G.wreck;
      const a = camYaw + 1.15 + G.wreckT * 0.45;
      const target = new THREE.Vector3(rb.p.x + Math.sin(a) * 8, Math.max(rb.p.y, G.y) + 2.6, rb.p.z + Math.cos(a) * 8);
      target.y = Math.max(target.y, G.y + 1.2);
      camPos.lerp(target, Math.min(1, dt * 4));
      camLook.lerp(rb.p, Math.min(1, dt * 10));
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      camera.fov += (72 - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
      return;
    }
    if (G.phase === "grid" && G.garage >= 0) {
      // the garage: all the way round, high enough to see over the walls
      const a = car.yaw + Math.PI + G.t * 0.42;
      const R = Math.max(9, G.garageL * 2.1);
      const target = new THREE.Vector3(car.x + Math.sin(a) * R, G.y + 2.2 + G.garageL * 0.2, car.z + Math.cos(a) * R);
      camPos.lerp(target, Math.min(1, dt * 3));
      camLook.lerp(new THREE.Vector3(car.x, G.y - 0.2, car.z), Math.min(1, dt * 6));
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      camera.fov += (56 - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
      return;
    }
    if (G.phase === "grid") {
      // the title: the camera walks slowly round your car, a garage's turntable on the start line
      // (it swings from one rear three-quarter to the other and back, inside the walls)
      const a = car.yaw + Math.PI + Math.sin(G.t * 0.3) * 0.62;
      const target = new THREE.Vector3(car.x + Math.sin(a) * 8.6, G.y + 2.6, car.z + Math.cos(a) * 8.6);
      const look = new THREE.Vector3(car.x, G.y + 0.2, car.z);
      if (!camInit) {
        camPos.copy(target);
        camLook.copy(look);
        camInit = true;
      }
      camPos.lerp(target, Math.min(1, dt * 3));
      camLook.lerp(look, Math.min(1, dt * 6));
      camYaw = car.yaw;
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      camera.fov += (60 - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
      return;
    }
    const v = car.vel();
    const sp = car.speed;
    const velYaw = sp > 6 ? Math.atan2(v.x, v.z) : car.yaw;
    let want = car.yaw + wrap(velYaw - car.yaw) * 0.45;
    if (car.vx < -1) want = car.yaw;
    if (!camInit) camYaw = want;
    if (G.phase === "count" && G.count > 2.2) camYaw += wrap(want - camYaw) * Math.min(1, dt * 4);
    camYaw += wrap(want - camYaw) * Math.min(1, dt * 5.5);
    // the car low on the screen, its bumper about four fifths of the way down (Marcos, 14 Dec: "lower the car lower on
    // the screen like this, even lower"): the camera a little high, looking level far up the road, so the horizon
    // keeps its place and the car drops below it; a long lens keeps it big
    const dist = CAM.dist + sp * 0.016;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    const target = new THREE.Vector3(car.x - fx * dist, G.y + CAM.h + sp * 0.003, car.z - fz * dist);
    const look = new THREE.Vector3(car.x + fx * CAM.ahead, G.y + CAM.lookH, car.z + fz * CAM.ahead);
    if (!camInit) {
      camPos.copy(target);
      camLook.copy(look);
      camInit = true;
    }
    const k = Math.min(1, dt * 9);
    camPos.lerp(target, k);
    camLook.lerp(look, Math.min(1, dt * 14));
    // shake on a bump
    const sh = G.bump * 0.18;
    camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + (Math.random() - 0.5) * sh, camPos.z);
    camera.lookAt(camLook);
    camera.fov += (CAM.fov + Math.min(8, sp * 0.1) - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const CAM = { dist: 5.6, h: 2.35, ahead: 30, lookH: 1.45, fov: 62, ...(opts.cam || {}) };

  // ——— crashes ———
  const wrecks = []; // traffic and rivals knocked off the road's rails: { c, rb, group, geoms, mat, half, t }
  const q2 = {};
  const qInv = new THREE.Quaternion();
  const yawQ = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const slowmo = (dur, scale) => {
    if (G.slowT < dur) {
      G.slowT = dur;
      G.slowScale = scale;
    }
  };
  const timeScale = () => (G.slowT <= 0 ? 1 : G.slowT < 0.45 ? G.slowScale + (1 - G.slowScale) * (1 - G.slowT / 0.45) : G.slowScale);
  const call = (text, color, t = 1.4) => {
    G.callText = text;
    G.callColor = color;
    G.callT = t;
  };
  /** Crumples a body at a world point, pushed along a world direction; origin and quat place the body's frame. */
  const dentAt = (geoms, half, origin, quat, px, pz, dx, dz, hard, top) => {
    qInv.copy(quat).invert();
    const lp = new THREE.Vector3(px, origin.y + 0.6, pz).sub(origin).applyQuaternion(qInv);
    lp.y = clamp(lp.y, 0.3, top * 0.75);
    const ld = new THREE.Vector3(dx, 0, dz).applyQuaternion(qInv).normalize();
    dent(geoms, lp, ld, Math.min(0.6, 0.016 * hard + 0.03), 0.7 + Math.min(1, hard * 0.03), half);
  };
  const dentPlayer = (px, pz, dx, dz, hard) => {
    yawQ.setFromAxisAngle(UP, car.yaw);
    dentAt([bodyMesh.geometry, detMesh.geometry, lampMesh.geometry], HALF, new THREE.Vector3(car.x, G.y, car.z), yawQ, px, pz, dx, dz, hard, 1.27);
  };
  const dentWreck = (wr, px, pz, dx, dz, hard) => {
    const o = wr.rb.origin(new THREE.Vector3());
    dentAt(wr.geoms, wr.half, o, wr.rb.q, px, pz, dx, dz, hard, wr.c.H);
  };
  /** The hit lifts the side it took: an upward shove low on that side, so cars ride up, roll and flip. */
  const lift = (rb, px, pz, dx, dz, hard) => {
    const r = new THREE.Vector3(px - rb.p.x, -rb.cg * 0.7, pz - rb.p.z);
    const up = rb.m * Math.min(6, hard * 0.17) * (0.5 + Math.random() * 0.5);
    rb.impulse(new THREE.Vector3(dx * up * 0.15, up, dz * up * 0.15), r);
  };
  const dropWreck = (wr, removeCar) => {
    scene.remove(wr.group);
    wr.geoms.forEach((g) => g.dispose());
    wr.mat.dispose();
    wrecks.splice(wrecks.indexOf(wr), 1);
    wr.c.wreck = null;
    if (removeCar && !wr.c.rival) wr.c.active = false;
  };
  /** A car off the rails: its own crumpling copy, and a body in 3D carrying the velocity the hit left it. */
  const promote = (c, vel, w) => {
    while (wrecks.length >= 8) dropWreck(wrecks.find((x) => !x.c.rival) ?? wrecks[0], true);
    const m = carModel(c.kind);
    const geoms = [subdivide(m.body, 0.3), subdivide(m.detail, 0.45), subdivide(m.lamps, 0.45)];
    const mat = bodyMaterial(c.paint);
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geoms[0], mat), new THREE.Mesh(geoms[1], detMat), new THREE.Mesh(geoms[2], lampMat));
    scene.add(group);
    const rb = new Wreck(course, { L: c.L, W: c.W, H: c.H, mass: c.mass }, new THREE.Vector3(c.x, c.y + c.H * 0.42, c.z), c.yaw, vel, w);
    rb.hint = Math.floor(c.s / 2);
    const wr = { c, rb, group, geoms, mat, half: new THREE.Vector3(c.W / 2 + 0.05, c.H, c.L / 2 + 0.05), t: 0 };
    c.wreck = wr;
    c.crash = 1e9;
    wrecks.push(wr);
    return wr;
  };
  const wreckPlayer = (px, pz, dx, dz, hard) => {
    const v = car.vel();
    const rb = new Wreck(course, { L: CAR.L, W: CAR.W, H: 1.27, mass: CAR.mass }, new THREE.Vector3(car.x, G.y + 1.27 * 0.42, car.z), car.yaw, new THREE.Vector3(v.x, 0, v.z), new THREE.Vector3(0, car.r, 0));
    rb.hint = hint;
    lift(rb, px, pz, dx, dz, hard);
    G.wreck = rb;
    G.wreckT = 0;
    slowmo(2.1, 0.17);
    crashCloud(px, pz, v.x, v.z, hard);
    G.flash = 1;
    call("CRASH!", "#ff3a24", 2.2);
  };
  const shatter = (x, z, vx, vz, hard, paint) => {
    debris.burst(x, G.y, z, vx, vz, Math.min(14, Math.floor(hard * 0.6)), paint, hint);
    // glass: a spray of pale blue pixels
    for (let k = 0; k < Math.min(30, hard * 1.6); k++)
      particles.emit(x, G.y + 0.9, z, vx * 0.5 + (Math.random() - 0.5) * 10, 1 + Math.random() * 5, vz * 0.5 + (Math.random() - 0.5) * 10, 0.05, -1, 0.5 + Math.random() * 0.6, 0.75, 0.9, 1);
  };

  // ——— collisions ———
  const A = {}, B = {}, hit = {};
  const bodyA = { x: 0, z: 0, vx: 0, vz: 0, w: 0, m: CAR.mass, I: CAR.Iz };
  const bodyB = { x: 0, z: 0, vx: 0, vz: 0, w: 0, m: 0, I: 0 };
  const sparks = (x, y, z, n, hard) => {
    for (let k = 0; k < n; k++)
      particles.emit(x, y + 0.4, z, (Math.random() - 0.5) * 8, 2 + Math.random() * 4, (Math.random() - 0.5) * 8, 0.14, -1, 0.35 + Math.random() * 0.3, 1, hard ? 0.85 : 0.7, 0.25);
  };
  const collideCars = () => {
    if (G.wreck) return;
    box2(car.x, car.z, car.yaw, CAR.L / 2, CAR.W / 2, A);
    for (const c of traffic.cars) {
      if (!c.active) continue;
      const wr = c.wreck;
      const cx = wr ? wr.rb.p.x : c.x, cz = wr ? wr.rb.p.z : c.z;
      const dx = cx - car.x, dz = cz - car.z;
      const reach = c.L / 2 + CAR.L / 2 + 1;
      if (dx * dx + dz * dz > reach * reach) continue;
      if (wr && wr.rb.p.y - G.y > 2.6) continue; // flying over
      box2(cx, cz, wr ? wr.rb.yaw : c.yaw, c.L / 2, c.W / 2, B);
      if (!overlap(A, B, hit)) continue;
      // push apart, mostly the lighter one
      const share = c.mass / (c.mass + CAR.mass);
      car.x += hit.nx * hit.depth * share;
      car.z += hit.nz * hit.depth * share;
      const back = hit.depth * (1 - share);
      const p = course.atS(c.s, q2);
      if (wr) {
        wr.rb.p.x -= hit.nx * back;
        wr.rb.p.z -= hit.nz * back;
      } else {
        c.d -= (hit.nx * p.rx + hit.nz * p.rz) * back;
        c.s -= (hit.nx * p.tx + hit.nz * p.tz) * back;
      }
      // the impulse
      const v = car.vel();
      Object.assign(bodyA, { x: car.x, z: car.z, vx: v.x, vz: v.z, w: car.r });
      const tvx = wr ? wr.rb.v.x : p.tx * c.dir * c.v + p.rx * (c.dd + c.vd);
      const tvz = wr ? wr.rb.v.z : p.tz * c.dir * c.v + p.rz * (c.dd + c.vd);
      Object.assign(bodyB, { x: cx, z: cz, vx: tvx, vz: tvz, w: wr ? wr.rb.w.y : c.yawRate, m: c.mass, I: (c.mass * (c.L * c.L + c.W * c.W)) / 12 });
      const im = impulse(bodyA, bodyB, { x: hit.px, z: hit.pz }, { x: hit.nx, z: hit.nz }, 0.22, 0.3);
      if (!im.j) continue;
      const hard = -im.vn; // closing speed, m/s
      car.kick(im.dvAx, im.dvAz, im.dwA);
      G.bump = Math.max(G.bump, clamp(hard / 14, 0.15, 1));
      sparks(hit.px, G.y, hit.pz, Math.min(14, 3 + Math.floor(hard)), hard > 8);
      if (hard > 2.5) dentPlayer(hit.px, hit.pz, hit.nx, hit.nz, hard);
      if (hard > 6) shatter(hit.px, hit.pz, (v.x + tvx) / 2, (v.z + tvz) / 2, hard, hard > 12 ? c.paint : PLAYER_PAINT);
      if (hard > 9) crashCloud(hit.px, hit.pz, (v.x + tvx) / 2, (v.z + tvz) / 2, hard);

      // who goes: a head-on, a truck, or anything at more than about 110 km/h takes you out; a car you hit
      // harder than about 35 km/h (a truck: 75) is knocked off its rails
      const sn = Math.sin(car.yaw), cs = Math.cos(car.yaw);
      const frontal = (hit.px - car.x) * sn + (hit.pz - car.z) * cs > CAR.L * 0.22;
      const heavy = c.mass > 3000;
      const headOn = !wr && c.dir < 0;
      const playerWrecks = !G.grace && (hard > 30 || (frontal && ((hard > 16 && (headOn || heavy)) || hard > 23)));
      if (wr) {
        wr.rb.impulse(new THREE.Vector3(im.dvBx * c.mass, 0, im.dvBz * c.mass), new THREE.Vector3(hit.px - wr.rb.p.x, 0, hit.pz - wr.rb.p.z));
        if (hard > 3) dentWreck(wr, hit.px, hit.pz, -hit.nx, -hit.nz, hard);
      } else {
        const along = (im.dvBx * p.tx + im.dvBz * p.tz) * c.dir;
        const across = im.dvBx * p.rx + im.dvBz * p.rz;
        c.v = Math.max(0, c.v + along);
        c.vd += across;
        c.yawRate += im.dwB;
        if (hard > (heavy ? 21 : 9.5)) {
          const w2 = promote(c, new THREE.Vector3(tvx + im.dvBx, 0, tvz + im.dvBz), new THREE.Vector3(0, c.yawRate, 0));
          lift(w2.rb, hit.px, hit.pz, -hit.nx, -hit.nz, hard);
          dentWreck(w2, hit.px, hit.pz, -hit.nx, -hit.nz, hard);
          if (c.rival && !playerWrecks) {
            G.takedowns++;
            slowmo(1.3, 0.22);
            G.flash = Math.max(G.flash, 0.5);
            call("TAKEDOWN!", "#ffd23a", 1.6);
          } else if (!playerWrecks) slowmo(hard > 17 ? 0.9 : 0.45, hard > 17 ? 0.25 : 0.4);
        } else if (hard > 6) c.crash = Math.max(c.crash, 1.2 + hard * 0.08);
      }
      if (playerWrecks) {
        wreckPlayer(hit.px, hit.pz, hit.nx, hit.nz, hard);
        return;
      }
    }
  };
  // a wreck in flight takes others with it: a pile-up
  const bodyW = { x: 0, z: 0, vx: 0, vz: 0, w: 0, m: 0, I: 0 };
  const rW = new THREE.Vector3(), jW = new THREE.Vector3();
  const collideWrecks = () => {
    const list = wrecks.map((w) => ({ rb: w.rb, wr: w }));
    if (G.wreck) list.push({ rb: G.wreck, wr: null });
    for (const { rb, wr } of list) {
      if (rb.asleep || rb.v.x * rb.v.x + rb.v.z * rb.v.z < 9 || rb.p.y - G.y > 2.4) continue;
      box2(rb.p.x, rb.p.z, rb.yaw, rb.L / 2, rb.W / 2, A);
      for (const c of traffic.cars) {
        if (!c.active || c.wreck) continue;
        const dx = c.x - rb.p.x, dz = c.z - rb.p.z;
        const reach = (c.L + rb.L) / 2 + 1;
        if (dx * dx + dz * dz > reach * reach) continue;
        box2(c.x, c.z, c.yaw, c.L / 2, c.W / 2, B);
        if (!overlap(A, B, hit)) continue;
        const share = c.mass / (c.mass + rb.m);
        rb.p.x += hit.nx * hit.depth * share;
        rb.p.z += hit.nz * hit.depth * share;
        const p = course.atS(c.s, q2);
        const tvx = p.tx * c.dir * c.v + p.rx * (c.dd + c.vd);
        const tvz = p.tz * c.dir * c.v + p.rz * (c.dd + c.vd);
        Object.assign(bodyW, { x: rb.p.x, z: rb.p.z, vx: rb.v.x, vz: rb.v.z, w: rb.w.y, m: rb.m, I: (rb.m * (rb.L * rb.L + rb.W * rb.W)) / 12 });
        Object.assign(bodyB, { x: c.x, z: c.z, vx: tvx, vz: tvz, w: c.yawRate, m: c.mass, I: (c.mass * (c.L * c.L + c.W * c.W)) / 12 });
        const im = impulse(bodyW, bodyB, { x: hit.px, z: hit.pz }, { x: hit.nx, z: hit.nz }, 0.2, 0.3);
        if (!im.j) continue;
        const hard = -im.vn;
        rb.impulse(jW.set(im.dvAx * rb.m, 0, im.dvAz * rb.m), rW.set(hit.px - rb.p.x, 0, hit.pz - rb.p.z));
        sparks(hit.px, G.y, hit.pz, Math.min(10, 2 + Math.floor(hard)), hard > 8);
        if (hard > 6) shatter(hit.px, hit.pz, (rb.v.x + tvx) / 2, (rb.v.z + tvz) / 2, hard, c.paint);
        if (wr && hard > 3) dentWreck(wr, hit.px, hit.pz, hit.nx, hit.nz, hard);
        if (hard > (c.mass > 3000 ? 18 : 8)) {
          const w2 = promote(c, new THREE.Vector3(tvx + im.dvBx, 0, tvz + im.dvBz), new THREE.Vector3(0, c.yawRate + im.dwB, 0));
          lift(w2.rb, hit.px, hit.pz, -hit.nx, -hit.nz, hard);
          dentWreck(w2, hit.px, hit.pz, -hit.nx, -hit.nz, hard);
          if (c.rival) {
            G.takedowns++;
            call(wr ? "TAKEDOWN!" : "CRASH TAKEDOWN!", "#ffd23a", 1.6);
          }
        } else {
          c.v = Math.max(0, c.v + (im.dvBx * p.tx + im.dvBz * p.tz) * c.dir);
          c.vd += im.dvBx * p.rx + im.dvBz * p.rz;
          c.yawRate += im.dwB;
          c.crash = Math.max(c.crash, 1 + hard * 0.08);
        }
      }
    }
  };

  const collideWalls = (p) => {
    const w = course.walls(p);
    const s = Math.sin(car.yaw), co = Math.cos(car.yaw);
    const hl = CAR.L / 2, hw = CAR.W / 2;
    const side = Math.sign(p.d) || 1;
    for (const wall of ["right", "left", "median"]) {
      if (wall === "median" && !w.median) continue;
      let deepest = 0, cx = 0, cz = 0, front = false;
      for (const [a, b] of [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]]) {
        const ox = s * a + co * b, oz = co * a - s * b; // a forward, b left
        const dc = p.d + ox * p.rx + oz * p.rz;
        let pen = 0;
        if (wall === "right") pen = dc - w.right;
        else if (wall === "left") pen = w.left - dc;
        else pen = side > 0 ? 0.33 - dc : dc + 0.33;
        if (pen > deepest) { deepest = pen; cx = car.x + ox; cz = car.z + oz; front = a > 0; }
      }
      if (deepest <= 0) continue;
      // the wall's normal, pointing back onto the road
      let nx = p.rx, nz = p.rz;
      if (wall === "right" || (wall === "median" && side < 0)) { nx = -nx; nz = -nz; }
      car.x += nx * deepest;
      car.z += nz * deepest;
      const v = car.vel();
      Object.assign(bodyA, { x: car.x, z: car.z, vx: v.x, vz: v.z, w: car.r });
      const wallB = { x: cx, z: cz, vx: 0, vz: 0, w: 0, m: 0, I: 0 };
      const im = impulse(bodyA, wallB, { x: cx, z: cz }, { x: nx, z: nz }, 0.18, 0.22);
      if (im.j) {
        car.kick(im.dvAx, im.dvAz, im.dwA * 0.8);
        const hard = -im.vn;
        G.bump = Math.max(G.bump, clamp(hard / 16, 0.08, 0.8));
        if (hard > 1.5 || car.speed > 8) sparks(cx, G.y, cz, Math.min(8, 1 + Math.floor(hard + car.speed / 12)), hard > 6);
        if (hard > 5) dentPlayer(cx, cz, nx, nz, hard * 0.8);
        if (hard > 10) shatter(cx, cz, v.x * 0.3, v.z * 0.3, hard * 0.7, PLAYER_PAINT);
        // nose first into a wall faster than about 80 km/h: a crash
        if (front && hard > 22 && !G.grace) {
          wreckPlayer(cx, cz, nx, nz, hard);
          return;
        }
      }
    }
  };

  // ——— a step of the world ———
  const input = { steer: 0, gas: 0, brake: 0 };
  const STEP_DT = 1 / 120;
  let acc = 0;
  const stepWorld = (dt) => {
    const racing = G.phase === "race" || G.phase === "finish";
    const gas = input.gas, brake = input.brake;
    if (G.phase === "grid" || G.phase === "count") {
      // on the grid the car is held; the gas revs the engine
      car.vx = car.vl = car.r = 0;
      car.reverse = false;
      car.gear = 1;
      car.rpm += (950 + input.gas * 7000 - car.rpm) * Math.min(1, dt * 6);
      car.throttle = input.gas;
      course.locate(car.x, car.z, hint, q);
      hint = q.i;
      G.y = q.y;
      G.s = q.s;
      G.d = q.d;
      G.rel = 0;
      return;
    }
    if (racing) collideWrecks();
    for (const wr of wrecks) {
      wr.rb.step(dt);
      if (wr.rb.scrape > 0.4 && Math.random() < 0.3) sparks(wr.rb.contactP.x, wr.rb.contactP.y - 0.4, wr.rb.contactP.z, 1, true);
    }
    if (G.wreck) {
      const rb = G.wreck;
      // aftertouch: a thumb on the wheel nudges the wreck a little as it goes
      if (input.steer && !rb.asleep) {
          rb.v.x += Math.cos(camYaw) * input.steer * 3.5 * dt;
        rb.v.z -= Math.sin(camYaw) * input.steer * 3.5 * dt;
      }
      rb.step(dt);
      if (rb.scrape > 0.4 && Math.random() < 0.4) sparks(rb.contactP.x, rb.contactP.y - 0.4, rb.contactP.z, 2, true);
      course.locate(rb.p.x, rb.p.z, hint, q);
      hint = q.i;
      G.y = q.y;
      G.s = q.s;
      G.d = q.d;
      G.rel = 0;
      return;
    }
    course.locate(car.x, car.z, hint, q);
    hint = q.i;
    const rel = wrap(car.yaw - Math.atan2(q.tx, q.tz));
    car.step(dt, { steer: input.steer, gas, brake }, q.grade * Math.cos(rel), 0.55);
    course.locate(car.x, car.z, hint, q);
    hint = q.i;
    if (racing) collideCars();
    if (G.wreck) return;
    course.locate(car.x, car.z, hint, q);
    collideWalls(q);
    G.y = q.y;
    G.s = q.s;
    G.d = q.d;
    G.rel = rel;
  };

  // ——— positions ———
  const standings = () => {
    const list = traffic.cars.filter((c) => c.rival).map((c) => ({ name: c.rival.name, paint: c.rival.paint, s: c.s, fin: c.rival.finT, me: false }));
    list.push({ name: "YOU", paint: PLAYER_PAINT, s: G.s ?? 0, fin: G.finishT || 0, me: true });
    // finished first (by time), then by distance
    list.sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s));
    return list;
  };

  // ——— effects: smoke from sliding tyres ———
  // One puff per sliding wheel every few metres of slide (by distance, not by frame, so the heaps lie in a trail and
  // never melt into one blob); the harder the slide, the bigger the heap, the more balls in it and the harder it bursts.
  const slideAcc = [0, 0, 0, 0];
  const smoke = (dt) => {
    const rear = car.slipR - 1.05, front = car.slipF - 1.4;
    if (car.speed < 3 || (rear <= 0 && front <= 0)) { slideAcc.fill(0); return; }
    const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
    const v = car.vel();
    for (let w = 0; w < 4; w++) {
      const isRear = w < 2;
      const slide = isRear ? rear : front;
      if (slide <= 0) { slideAcc[w] = 0; continue; }
      // how fast the tyre is scrubbing across the road: the slide angle times the speed
      slideAcc[w] += dt * car.speed * Math.min(1.6, slide) * 0.45;
      const gapM = 2.6;
      if (slideAcc[w] < gapM) continue;
      slideAcc[w] -= gapM;
      const side = w % 2 ? 1 : -1;
      const along = isRear ? -1.12 : 1.16;
      const x = car.x + s * along + c * side * (CAR.W / 2 - 0.12);
      const z = car.z + c * along - s * side * (CAR.W / 2 - 0.12);
      const k = Math.min(1.4, slide);
      smokes.puff(
        x, G.y + 0.08, z,
        v.x * 0.22 + side * c * 1.2 + (Math.random() - 0.5), 0.4 + Math.random() * 0.4, v.z * 0.22 - side * s * 1.2 + (Math.random() - 0.5),
        (isRear ? 0.17 : 0.13) + 0.08 * k, 3 + Math.round(k * 1.5), 0.55 + 0.3 * k, 5 + 5 * k, "tyre",
      );
    }
  };
  // a heavy hit bursts a cloud: tyre smoke and soot thrown out of the knot of metal
  const crashCloud = (x, z, vx, vz, hard) => {
    const n = Math.min(4, 1 + Math.floor(hard / 9));
    for (let i = 0; i < n; i++)
      smokes.puff(x + (Math.random() - 0.5) * 1.5, G.y + 0.3, z + (Math.random() - 0.5) * 1.5, vx * 0.3 + (Math.random() - 0.5) * 3, 0.8 + Math.random(), vz * 0.3 + (Math.random() - 0.5) * 3,
        0.32 + Math.min(0.3, hard / 60), 6, 1.1 + Math.random() * 0.5, 9 + hard * 0.3, i % 2 ? "soot" : "tyre", 1.3);
  };
  // the rivals drift too: a puff behind each rear wheel when one leans hard into a bend
  const rivalSmoke = (dt) => {
    for (const c of traffic.cars) {
      if (!c.rival || c.wreck || !c.active || c.v < 18) continue;
      // sideways grip used: the bend's pull at this speed, plus whatever a knock left it spinning with
      const lean = c.v * c.v * Math.abs(course.atS(c.s, q2).k) + Math.abs(c.yawRate) * 12 + Math.abs(c.vd) * 2;
      const dx = c.x - car.x, dz = c.z - car.z;
      if (lean < 7.2 || dx * dx + dz * dz > 160 * 160) { c.smk = 0; continue; }
      c.smk = (c.smk || 0) + dt * c.v * 0.3;
      if (c.smk < 1.8) continue;
      c.smk = 0;
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      for (const side of [-1, 1])
        smokes.puff(c.x - s * c.L * 0.32 + co * side * c.W * 0.45, c.y + 0.08, c.z - co * c.L * 0.32 - s * side * c.W * 0.45, s * c.v * 0.2, 0.5, co * c.v * 0.2, 0.2, 3, 0.6, 6, "tyre");
    }
  };

  // ——— sizing ———
  const resize = () => {
    const r = stage.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    renderer.setSize(cssW, cssH, false);
    // the car sits above the controls: the frustum is a frame 1.2 times as tall as the screen, and the screen
    // shows its lower part, so the view's centre sits less than half way down
    camera.aspect = cssW / (cssH * 1.2);
    camera.setViewOffset(cssW, cssH * 1.2, 0, cssH * 0.16, cssW, cssH);
    camera.updateProjectionMatrix();
    pixel.size(cssW, cssH);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const setLook = (l) => {
    look = l;
    pixel.setLook(l);
    pixel.size(cssW, cssH);
    hud.setLook(LOOKS[l].name);
  };
  setLook(look);

  reset();

  // ——— the loop ———
  let last = performance.now();
  let raf = 0;
  let alive = true;
  const tmpM = new THREE.Matrix4();
  void tmpM;
  const frame_ = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(frame_);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    Object.assign(input, controls.update(dt));
    if (api.drive) Object.assign(input, api.drive(api)); // a bench autopilot, never set by the game
    G.t += dt;

    // phases
    if (G.phase === "grid" && G.garage < 0 && input.gas > 0.5 && G.t > 0.4) startCount();
    if (G.phase === "count") {
      G.count -= dt;
      if (G.count <= 0) G.phase = "race";
    }
    if (G.phase === "race") G.time += dt;
    if (G.phase === "finish") {
      G.finishShow += dt;
      if (G.finishShow > 3 && input.gas > 0.5 && !G.gasHeld) reset();
    }
    G.gasHeld = input.gas > 0.5 && G.phase === "finish" ? G.gasHeld : false;

    // slow motion: the world's clock runs slow after a heavy crash; the fingers and the camera keep real time
    const wdt = dt * timeScale();
    G.slowT = Math.max(0, G.slowT - dt);
    G.grace = Math.max(0, (G.grace || 0) - dt);
    acc += wdt;
    let n = 0;
    while (acc >= STEP_DT && n < 8) {
      stepWorld(STEP_DT);
      acc -= STEP_DT;
      n++;
    }
    const racing = G.phase === "race" || G.phase === "finish";
    traffic.update(wdt, { s: G.s, d: G.d, L: CAR.L, W: CAR.W, v: G.wreck ? 0 : Math.max(0, car.vx * Math.cos(G.rel)), active: true }, G.s, racing);
    // the wrecks: drawn where their bodies lie; gone with their car; a rival gets going again after a while
    for (let k = wrecks.length - 1; k >= 0; k--) {
      const wr = wrecks[k];
      wr.t += wdt;
      if (!wr.c.active) {
        dropWreck(wr, false);
        continue;
      }
      if (wr.c.rival && wr.t > 3.8) {
        const c = wr.c;
        const p = course.atS(c.s, q2);
        const lanes = Math.max(1, Math.floor(p.nR + 0.02));
        c.lane = Math.min(lanes - 1, 1);
        c.d = course.laneD(p, c.lane, 1);
        c.v = 18;
        c.vd = c.dd = c.yawOff = c.yawRate = 0;
        c.crash = 0;
        dropWreck(wr, false);
        continue;
      }
      wr.rb.origin(wr.group.position);
      wr.group.quaternion.copy(wr.rb.q);
    }
    // rivals' finish times
    for (const c of traffic.cars) if (c.rival && !c.rival.finT && c.s >= course.length - 150 && racing) c.rival.finT = G.time;

    // finish
    if (G.phase === "race" && G.s >= course.length - 150) {
      G.phase = "finish";
      G.finishT = G.time;
      G.finishShow = 0;
      G.gasHeld = input.gas > 0.5;
    }
    // stuck or turned round: put back on the road after a while
    if (G.phase === "race" && !G.wreck) {
      const facingBack = Math.cos(G.rel) < -0.2;
      G.wrong = facingBack && car.speed > 3 ? G.wrong + dt : Math.max(0, G.wrong - dt);
      G.stuck = car.speed < 2 && input.gas > 0.3 ? G.stuck + dt : Math.max(0, G.stuck - dt * 2);
      if (G.stuck > 3 || G.wrong > 5 || (facingBack && car.speed < 2 && G.stuck > 1.2)) {
        const p = course.atS(G.s, q);
        const lanes = Math.max(1, Math.floor(p.nR + 0.02));
        const d = course.laneD(p, Math.min(lanes - 1, 1), 1);
        car.reset(p.cx + p.rx * d, p.cz + p.rz * d, Math.atan2(p.tx, p.tz), 8);
        G.stuck = G.wrong = 0;
      }
    }

    // the car's pose: yaw, the hill's pitch, and the body leaning on its springs
    G.bump = Math.max(0, G.bump - dt * 2.5);
    const kSpring = 70, kDamp = 11;
    const wantRoll = clamp(car.al * 0.012, -0.07, 0.07);
    const wantPitch = clamp(-car.ax * 0.007, -0.04, 0.05);
    G.rollV += ((wantRoll - G.roll) * kSpring - G.rollV * kDamp) * dt;
    G.pitchV += ((wantPitch - G.pitch) * kSpring - G.pitchV * kDamp) * dt;
    G.roll += G.rollV * dt;
    G.pitch += G.pitchV * dt;
    const gradePitch = -Math.atan((q.grade ?? 0) * Math.cos(G.rel ?? 0));
    if (G.wreck) {
      // the crash: the car is the tumbling body until it's back on the road
      const rb = G.wreck;
      G.wreckT += dt;
      rb.origin(playerGroup.position);
      playerGroup.quaternion.copy(rb.q);
      bodyGroup.rotation.set(0, 0, 0);
      bodyGroup.position.y = 0;
      if (G.wreckT > 4.2 || (G.wreckT > 2.6 && rb.asleep)) {
        // back on: a little up the road, in a lane, rolling, in a fresh car
        const p = course.atS(Math.min(course.length - 160, G.s + 18), q2);
        const lanes = Math.max(1, Math.floor(p.nR + 0.02));
        const d = course.laneD(p, Math.min(lanes - 1, 1), 1);
        car.reset(p.cx + p.rx * d, p.cz + p.rz * d, Math.atan2(p.tx, p.tz), 22);
        hint = p.i;
        G.y = p.y;
        G.s = p.s;
        G.d = d;
        G.rel = 0;
        G.wreck = null;
        G.stuck = G.wrong = 0;
        freshCar();
        camInit = false;
        G.flash = 0.8;
        G.grace = 1.5;
      }
    }
    if (!G.wreck) {
      playerGroup.position.set(car.x, G.y, car.z);
      playerGroup.rotation.set(gradePitch, car.yaw, 0, "YXZ");
      bodyGroup.rotation.set(G.pitch, 0, G.roll);
      bodyGroup.position.y = Math.abs(G.roll) * 0.3 + (G.bump > 0.2 ? (Math.random() - 0.5) * 0.04 : 0);
    }
    for (const w of wheels) {
      w.spin.rotation.x = car.spin;
      w.steerG.rotation.y = w.front ? car.delta : 0;
    }
    brakeLamp.material.opacity = input.brake > 0.05 || car.reverse ? 0.9 : 0;
    pShadow.position.set(G.wreck ? G.wreck.p.x : car.x, G.y + 0.04, G.wreck ? G.wreck.p.z : car.z);
    pShadow.rotation.y = G.wreck ? G.wreck.yaw : car.yaw;
    brakeLamp.visible = !G.wreck;

    if (!G.wreck) smoke(wdt);
    rivalSmoke(wdt);
    placeCamera(dt);
    world.update(camera);
    if (G.garage >= 0) fleet.begin();
    else traffic.draw(fleet, camera.position.x, camera.position.z);
    fleet.end();
    debris.update(wdt, camera.position.x, camera.position.z);
    particles.update(wdt, (cssH * (look === "arcade" ? LOOKS.arcade.width / cssW : look === "hd" ? 1 : LOOKS[look].scale || 1)) / (2 * Math.tan((camera.fov * Math.PI) / 360)), look === "arcade" ? 3 : 7);
    {
      // one screen pixel, in metres at one metre away, in the pixels this look draws
      const tH = look === "arcade" ? (LOOKS.arcade.width * cssH) / cssW : look === "hd" ? cssH * renderer.getPixelRatio() : cssH * (LOOKS[look].scale || 1);
      smokes.update(wdt, camera, (2 * Math.tan((camera.fov * Math.PI) / 360)) / tH, look === "arcade" ? 1 : look === "ps2" ? 1.5 : 2.2);
    }

    // the HUD
    const st = standings();
    const pos = st.findIndex((x) => x.me) + 1;
    let call = null;
    if (G.phase === "count") call = { text: String(Math.ceil(G.count)), sizes: [8, 7, 6] };
    else if (G.phase === "race" && G.time < 1.0) call = { text: "GO!", sizes: [8, 7, 6], tone: "gold" };
    else if (G.callT > 0) call = { text: G.callText, hot: G.callColor === "#ff3a24", tone: G.callColor === "#ff3a24" ? "hot" : "gold", sizes: [6, 5, 4, 3] };
    else if (G.phase === "race" && G.wrong > 1) call = { text: "WRONG WAY", hot: true, sizes: [5, 4, 3] };
    else if (G.phase === "finish" && G.finishShow < 2.2) call = { text: pos === 1 ? "YOU WIN!" : "FINISH", tone: "gold", sizes: [6, 5, 4] };
    if (G.phase === "finish") G.board = st.map((x, k) => ({ pos: `${k + 1}${ord(k + 1)}`, name: x.name, paint: x.paint, me: x.me, time: x.fin ? clock(x.fin) : "--'--.--" }));
    const rivals = traffic.cars.filter((c) => c.rival);
    hud.update(
      {
        phase: G.phase,
        garage: G.garage >= 0 ? GARAGE[G.garage].kind : null,
        x: G.wreck ? G.wreck.p.x : car.x,
        z: G.wreck ? G.wreck.p.z : car.z,
        rivals: rivals.map((c) => ({ x: c.x, z: c.z, paint: c.rival.paint })),
        pos,
        ord: ord(pos),
        total: st.length,
        left: course.length - 150 - (G.s ?? 0),
        kmh: G.wreck ? Math.hypot(G.wreck.v.x, G.wreck.v.z) * 3.6 : Math.abs(car.vx) * 3.6,
        rev: clamp((car.rpm - 900) / (CAR.redline - 900), 0, 1),
        clock: clock(G.phase === "finish" ? G.finishT : G.time),
        gear: car.reverse ? "R" : car.gear,
        call,
        board: G.phase === "finish" && G.finishShow > 2.2 ? G.board : null,
      },
      dt,
    );
    G.callT = Math.max(0, G.callT - dt);
    G.flash = Math.max(0, G.flash - dt * 2.4);
    flashEl.style.opacity = String(Math.min(0.85, G.flash * G.flash));

    pixel.render(scene, camera);
  };

  // for checks and benches: the state, and a way to drive without fingers
  const api = {
    drive: null,
    input,
    get state() {
      return { phase: G.phase, s: G.s, d: G.d, kmh: Math.abs(car.vx) * 3.6, gear: car.gear, yaw: car.yaw, time: G.time, cars: traffic.cars.length, look, wrecked: !!G.wreck, wrecks: wrecks.length, slow: timeScale(), takedowns: G.takedowns };
    },
    setLook,
    car,
    G,
    course,
    traffic,
    smoke: smokes,
    cam: CAM,
  };
  root.__costanera = api;
  raf = requestAnimationFrame(frame_);
  void RIVALS;
  void LANE;

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    controls.stop();
    hud.stop();
    road.dispose();
    world.dispose();
    fleet.dispose();
    particles.dispose();
    smokes.dispose();
    debris.dispose();
    pixel.dispose();
    renderer.dispose();
    vvs.stop();
    root.innerHTML = "";
  };
}
