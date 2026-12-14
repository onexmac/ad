// Costanera: a coastal freeway race on a phone held upright. A full 3D world (a PS2-era build: low-poly cars with
// shine, instanced palms and lamps, a sea, hills and a skyline) hidden under a 16-bit arcade's skin: it renders small
// and comes back up in hard pixels, a short palette and dark outlines (pixel.js). Six cars race eight kilometres of
// freeway and two-way coast road through heavy traffic. Wheel bottom left, brake and gas bottom right (controls.js).
// The page is a vvs: a rounded frame on black, the canvas inside it (components/vvv/plain.ts).
import * as THREE from "three";
import { mountVvv } from "../../components/vvv/plain";
import { buildCourse, buildRoadMeshes, LANE } from "./road.js";
import { buildWorld } from "./world.js";
import { Fleet, carModel, wheelGeometries, bodyMaterial, detailMaterial } from "./cars.js";
import { Car, CAR, box2, overlap, impulse } from "./physics.js";
import { Traffic, RIVALS } from "./traffic.js";
import { PixelPass, Particles, LOOKS, LOOK_ORDER } from "./pixel.js";
import { Hud, clock, ord } from "./hud.js";
import { createControls } from "./controls.js";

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
  stage.innerHTML = `<canvas class="cs-gl"></canvas><canvas class="cs-hud cs-px"></canvas><button class="cs-look" type="button"></button>`;
  frame.appendChild(stage);
  const glCanvas = stage.querySelector(".cs-gl");
  const hudCanvas = stage.querySelector(".cs-hud");
  const lookKey = stage.querySelector(".cs-look");

  // ——— three ———
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 0.5, 0.3, 2600);
  const pixel = new PixelPass(renderer);
  let look = opts.look && LOOKS[opts.look] ? opts.look : "arcade";
  pixel.setLook(look);

  const course = buildCourse({ seed: opts.seed ?? 27 });
  const road = buildRoadMeshes(course, scene);
  const world = buildWorld(course, scene);
  const fleet = new Fleet(scene, 110);
  const traffic = new Traffic(course, 5);
  const particles = new Particles(scene, 220);
  const hud = new Hud(hudCanvas, course);
  const controls = createControls(stage, { frameRadius: FRAME_R, inset: 12 });

  // ——— the player's car: its own meshes, wheels that turn and steer ———
  const model = carModel("coupe", { wheels: false });
  const playerGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const paintMat = bodyMaterial(new THREE.Color(PLAYER_PAINT));
  const detMat = detailMaterial();
  bodyGroup.add(new THREE.Mesh(model.body, paintMat), new THREE.Mesh(model.detail, detMat));
  playerGroup.add(bodyGroup);
  const wheels = [];
  {
    const { r, w, z, x } = model.wheels;
    const { tire, rim } = wheelGeometries(r, w);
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
  // brake lights glow brighter when you brake: an extra bar over the tail lamps
  const brakeLamp = new THREE.Mesh(new THREE.BoxGeometry(CAR.W * 0.86, 0.13, 0.03), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0 }));
  brakeLamp.position.set(0, 0.73, -2.13);
  bodyGroup.add(brakeLamp);
  const shadowMat = fleet.shadowMat;
  const pShadow = new THREE.Mesh(new THREE.PlaneGeometry(CAR.W * 1.3, CAR.L * 1.12).rotateX(-Math.PI / 2), shadowMat);
  scene.add(playerGroup, pShadow);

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
  };
  const GRID_LANE = 1;
  const reset = () => {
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
    const v = car.vel();
    const sp = car.speed;
    const velYaw = sp > 6 ? Math.atan2(v.x, v.z) : car.yaw;
    let want = car.yaw + wrap(velYaw - car.yaw) * 0.45;
    if (car.vx < -1) want = car.yaw;
    if (!camInit) camYaw = want;
    camYaw += wrap(want - camYaw) * Math.min(1, dt * 5.5);
    const dist = 5.5 + sp * 0.02;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    const target = new THREE.Vector3(car.x - fx * dist, G.y + 2.15 + sp * 0.005, car.z - fz * dist);
    const look = new THREE.Vector3(car.x + fx * 10, G.y + 1.0, car.z + fz * 10);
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
    camera.fov = 86 + Math.min(9, sp * 0.12);
    camera.updateProjectionMatrix();
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ——— collisions ———
  const A = {}, B = {}, hit = {};
  const bodyA = { x: 0, z: 0, vx: 0, vz: 0, w: 0, m: CAR.mass, I: CAR.Iz };
  const bodyB = { x: 0, z: 0, vx: 0, vz: 0, w: 0, m: 0, I: 0 };
  const sparks = (x, y, z, n, hard) => {
    for (let k = 0; k < n; k++)
      particles.emit(x, y + 0.4, z, (Math.random() - 0.5) * 8, 2 + Math.random() * 4, (Math.random() - 0.5) * 8, 0.14, -1, 0.35 + Math.random() * 0.3, 1, hard ? 0.85 : 0.7, 0.25);
  };
  const collideCars = () => {
    box2(car.x, car.z, car.yaw, CAR.L / 2, CAR.W / 2, A);
    for (const c of traffic.cars) {
      if (!c.active) continue;
      const dx = c.x - car.x, dz = c.z - car.z;
      const reach = c.L / 2 + CAR.L / 2 + 1;
      if (dx * dx + dz * dz > reach * reach) continue;
      box2(c.x, c.z, c.yaw, c.L / 2, c.W / 2, B);
      if (!overlap(A, B, hit)) continue;
      // push apart, mostly the lighter one
      const share = c.mass / (c.mass + CAR.mass);
      car.x += hit.nx * hit.depth * share;
      car.z += hit.nz * hit.depth * share;
      const back = hit.depth * (1 - share);
      const p = course.atS(c.s, q);
      c.d -= (hit.nx * p.rx + hit.nz * p.rz) * back;
      c.s -= (hit.nx * p.tx + hit.nz * p.tz) * back;
      // the impulse
      const v = car.vel();
      Object.assign(bodyA, { x: car.x, z: car.z, vx: v.x, vz: v.z, w: car.r });
      const tvx = p.tx * c.dir * c.v + p.rx * (c.dd + c.vd);
      const tvz = p.tz * c.dir * c.v + p.rz * (c.dd + c.vd);
      Object.assign(bodyB, { x: c.x, z: c.z, vx: tvx, vz: tvz, w: c.yawRate, m: c.mass, I: (c.mass * (c.L * c.L + c.W * c.W)) / 12 });
      const im = impulse(bodyA, bodyB, { x: hit.px, z: hit.pz }, { x: hit.nx, z: hit.nz }, 0.22, 0.3);
      if (!im.j) continue;
      car.kick(im.dvAx, im.dvAz, im.dwA);
      // the other car: along the road into its speed, across into a slide, and a spin
      const along = (im.dvBx * p.tx + im.dvBz * p.tz) * c.dir;
      const across = im.dvBx * p.rx + im.dvBz * p.rz;
      c.v = Math.max(0, c.v + along);
      c.vd += across;
      c.yawRate += im.dwB;
      const hard = -im.vn;
      if (hard > 6) c.crash = Math.max(c.crash, 1.2 + hard * 0.08);
      G.bump = Math.max(G.bump, clamp(hard / 14, 0.15, 1));
      sparks(hit.px, G.y, hit.pz, Math.min(14, 3 + Math.floor(hard)), hard > 8);
    }
  };
  const collideWalls = (p) => {
    const w = course.walls(p);
    const s = Math.sin(car.yaw), co = Math.cos(car.yaw);
    const hl = CAR.L / 2, hw = CAR.W / 2;
    const side = Math.sign(p.d) || 1;
    for (const wall of ["right", "left", "median"]) {
      if (wall === "median" && !w.median) continue;
      let deepest = 0, cx = 0, cz = 0;
      for (const [a, b] of [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw]]) {
        const ox = s * a + co * b, oz = co * a - s * b; // a forward, b left
        const dc = p.d + ox * p.rx + oz * p.rz;
        let pen = 0;
        if (wall === "right") pen = dc - w.right;
        else if (wall === "left") pen = w.left - dc;
        else pen = side > 0 ? 0.33 - dc : dc + 0.33;
        if (pen > deepest) { deepest = pen; cx = car.x + ox; cz = car.z + oz; }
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
    course.locate(car.x, car.z, hint, q);
    hint = q.i;
    const rel = wrap(car.yaw - Math.atan2(q.tx, q.tz));
    car.step(dt, { steer: input.steer, gas, brake }, q.grade * Math.cos(rel), 0.55);
    course.locate(car.x, car.z, hint, q);
    hint = q.i;
    if (racing) collideCars();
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
  const smoke = (dt) => {
    const slide = Math.max(car.slipR - 1.05, car.slipF - 1.4, 0);
    if (slide <= 0 || car.speed < 3) return;
    const n = Math.min(2, slide * dt * 40);
    for (let k = 0; k < n; k++) {
      const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
      const sideOff = (Math.random() < 0.5 ? 1 : -1) * (CAR.W / 2 - 0.1);
      const x = car.x - s * 1.3 + c * sideOff, z = car.z - c * 1.3 - s * sideOff;
      const g = 0.9 + Math.random() * 0.1;
      particles.emit(x, G.y + 0.15, z, (Math.random() - 0.5) * 1.2, 0.5, (Math.random() - 0.5) * 1.2, 0.22, 0.9, 0.6 + Math.random() * 0.4, g, g, g);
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
    const hudW = 180;
    hud.size(hudW, Math.round((hudW * cssH) / cssW));
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  const setLook = (l) => {
    look = l;
    pixel.setLook(l);
    pixel.size(cssW, cssH);
    lookKey.textContent = LOOKS[l].name;
  };
  setLook(look);
  lookKey.addEventListener("click", () => setLook(LOOK_ORDER[(LOOK_ORDER.indexOf(look) + 1) % LOOK_ORDER.length]));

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
    if (G.phase === "grid" && input.gas > 0.5 && G.t > 0.4) {
      G.phase = "count";
      G.count = 3;
    }
    if (G.phase === "count") {
      G.count -= dt;
      if (G.count <= 0) G.phase = "race";
    }
    if (G.phase === "race") G.time += dt;
    if (G.phase === "finish") {
      G.finishShow += dt;
      if (G.finishShow > 2.5 && input.gas > 0.5 && !G.gasHeld) reset();
    }
    G.gasHeld = input.gas > 0.5 && G.phase === "finish" ? G.gasHeld : false;

    acc += dt;
    let n = 0;
    while (acc >= STEP_DT && n < 8) {
      stepWorld(STEP_DT);
      acc -= STEP_DT;
      n++;
    }
    const racing = G.phase === "race" || G.phase === "finish";
    traffic.update(dt, { s: G.s, d: G.d, L: CAR.L, W: CAR.W, v: Math.max(0, car.vx * Math.cos(G.rel)), active: true }, G.s, racing);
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
    if (G.phase === "race") {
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
    playerGroup.position.set(car.x, G.y, car.z);
    playerGroup.rotation.set(gradePitch, car.yaw, 0, "YXZ");
    bodyGroup.rotation.set(G.pitch, 0, G.roll);
    bodyGroup.position.y = Math.abs(G.roll) * 0.3 + (G.bump > 0.2 ? (Math.random() - 0.5) * 0.04 : 0);
    for (const w of wheels) {
      w.spin.rotation.x = car.spin;
      w.steerG.rotation.y = w.front ? car.delta : 0;
    }
    brakeLamp.material.opacity = input.brake > 0.05 || car.reverse ? 0.9 : 0;
    pShadow.position.set(car.x, G.y + 0.04, car.z);
    pShadow.rotation.y = car.yaw;

    smoke(dt);
    placeCamera(dt);
    world.update(camera);
    traffic.draw(fleet, camera.position.x, camera.position.z);
    fleet.end();
    particles.update(dt, (cssH * (look === "arcade" ? LOOKS.arcade.width / cssW : 1)) / (2 * Math.tan((camera.fov * Math.PI) / 360)));

    // the HUD
    const st = standings();
    const pos = st.findIndex((x) => x.me) + 1;
    let call = null;
    if (G.phase === "grid") call = { text: "COSTANERA", sub: "HOLD GAS TO START", color: "#ffd23a", big: 3 };
    else if (G.phase === "count") {
      const nshow = Math.ceil(G.count);
      call = { text: String(nshow), color: "#ffd23a", big: 6 };
    } else if (G.phase === "race" && G.time < 1.2) call = { text: "GO!", color: "#7cdc2c", big: 6 };
    else if (G.phase === "race" && G.wrong > 1) call = { text: "WRONG WAY", color: "#ff3a24", big: 2 };
    else if (G.phase === "finish") {
      call = { text: pos === 1 ? "YOU WIN!" : "FINISH", color: pos === 1 ? "#7cdc2c" : "#ffd23a", big: 3, sub: G.finishShow > 2.5 ? "HOLD GAS TO RACE AGAIN" : "" };
      G.board = st.map((x, k) => ({ pos: `${k + 1}${ord(k + 1)}`, name: x.name, paint: x.paint, me: x.me, time: x.fin ? clock(x.fin) : "--'--\"--" }));
    }
    const rivals = traffic.cars.filter((c) => c.rival);
    hud.draw(
      {
        x: car.x,
        z: car.z,
        rivals: rivals.map((c) => ({ x: c.x, z: c.z, paint: c.rival.paint })),
        pos,
        total: st.length,
        left: course.length - 150 - (G.s ?? 0),
        kmh: Math.abs(car.vx) * 3.6,
        rev: clamp((car.rpm - 900) / (CAR.redline - 900), 0, 1),
        time: G.phase === "finish" ? G.finishT : G.time,
        gear: car.reverse ? "R" : car.gear,
        call,
        board: G.phase === "finish" && G.finishShow > 0.8 ? G.board : null,
      },
      dt,
    );

    pixel.render(scene, camera);
  };

  // for checks and benches: the state, and a way to drive without fingers
  const api = {
    drive: null,
    input,
    get state() {
      return { phase: G.phase, s: G.s, d: G.d, kmh: Math.abs(car.vx) * 3.6, gear: car.gear, yaw: car.yaw, time: G.time, cars: traffic.cars.length, look };
    },
    setLook,
    car,
    G,
    course,
    traffic,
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
    road.dispose();
    world.dispose();
    fleet.dispose();
    particles.dispose();
    pixel.dispose();
    renderer.dispose();
    vvs.stop();
    root.innerHTML = "";
  };
}
