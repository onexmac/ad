// Costanera: the physics, in three dimensions (Rapier). Everything that can hit something is a real body with its mass,
// its inertia and its shape, so a crash is worked out, never written by hand: who pushes whom, which way a car spins,
// whether it trips over its own wheels and rolls.
//
// The road and its walls are solid (triangle meshes along the course). Your car is a body on four raycast wheels:
// each wheel finds the road under it, a spring and a damper hold the body up (so it rolls, pitches and dives on its
// own), and the tyre model of physics.js pushes at each contact patch with the load that wheel really carries. The
// traffic near you are bodies too, steered along the lanes traffic.js plans by a limited grip: a hand that can push a
// car only so hard, so a hit moves it, spins it, and past a point it stops being driven and becomes a wreck.
// Contacts come back as hits (who, where, how hard: the closing speed along the contact's normal) for the crash effects.
import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { CAR, torque, tyreF, tyreR, REAR_GRIP } from "./physics.js";
import { LANE } from "./road.js";

const G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

let R = null;
let loading = null;
/** Rapier's WebAssembly, once. */
export function physReady() {
  if (!loading) loading = RAPIER.init().then(() => (R = RAPIER));
  return loading;
}

// collision groups: (who I am << 16) | (whom I touch). Your car touches everything; a wreck too. The traffic still being
// driven passes through other driven traffic, as it always has (its lanes and gaps are traffic.js's to keep), but not
// through you or a wreck: that is a pile-up.
const ROADB = 1, PLAYERB = 2, FOLLOWB = 4, WRECKB = 8;
const G_ROAD = (ROADB << 16) | (PLAYERB | FOLLOWB | WRECKB);
const G_PLAYER = (PLAYERB << 16) | (ROADB | FOLLOWB | WRECKB);
const G_FOLLOW = (FOLLOWB << 16) | (PLAYERB | WRECKB);
const G_WRECK = (WRECKB << 16) | (ROADB | PLAYERB | FOLLOWB | WRECKB);
const G_RAY = (0xffff << 16) | (ROADB | FOLLOWB | WRECKB);

/** The player's wheels: where Weave's hatch has them (hatch.bin's meta). */
export const WHEELS = { x: 0.812, zf: 1.075, zr: -1.037, r: 0.286 };
export const SUS = {
  top: 0.14, // hardpoint above the wheel centre when the car sits at rest
  rest: 0.22, // spring length unloaded
  k: [36000, 33000], // front, rear (N/m)
  c: [3300, 3000], // damping (N·s/m)
  arb: [15000, 8000], // anti-roll bars
  rc: 0.2, // tyre forces act this far above the contact patch (the roll centre)
  rear: 1.06, // extra rear grip over physics.js's REAR_GRIP, for this short-wheelbase body
  sens: 0.08, // load sensitivity: a tyre loaded past its share grips a little less per newton
};
export const COM = { y: 0.46, z: -0.08 }; // a touch behind the middle: a lift mid-corner tucks the nose in without swapping ends

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _l = new THREE.Vector3();
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ");
const vec = (x, y, z) => ({ x, y, z });
const rot = (x, y, z, w) => ({ x, y, z, w });

/** A body's state as the game's crash code reads it (the old wrecks' fields): centre, velocity, spin, orientation. */
class BodyView {
  constructor(body, dims) {
    this.body = body;
    this.L = dims.L;
    this.W = dims.W;
    this.H = dims.H;
    this.m = dims.mass;
    this.cg = dims.cg;
    this.p = new THREE.Vector3();
    this.v = new THREE.Vector3();
    this.w = new THREE.Vector3();
    this.q = new THREE.Quaternion();
    this.o = new THREE.Vector3();
    this.hint = 0;
    this.rest = 0;
    this.asleep = false;
    this.refresh(0);
  }
  refresh(dt) {
    const b = this.body;
    const t = b.translation(), r = b.rotation(), l = b.linvel(), a = b.angvel();
    this.o.set(t.x, t.y, t.z);
    this.q.set(r.x, r.y, r.z, r.w);
    this.v.set(l.x, l.y, l.z);
    this.w.set(a.x, a.y, a.z);
    this.p.set(0, this.cg, 0).applyQuaternion(this.q).add(this.o);
    if (this.v.lengthSq() < 0.36 && this.w.lengthSq() < 0.1) {
      this.rest += dt;
      if (this.rest > 0.8) this.asleep = true;
    } else {
      this.rest = 0;
      this.asleep = false;
    }
  }
  origin(out) {
    return out.copy(this.o);
  }
  get yaw() {
    _u.set(0, 0, 1).applyQuaternion(this.q);
    return Math.atan2(_u.x, _u.z);
  }
  get upright() {
    _u.set(0, 1, 0).applyQuaternion(this.q);
    return _u.y;
  }
}

/** The colliders of a car of size L × W × H (its origin on the ground at its middle): a body and a cabin. */
function carShape(L, W, H, tall) {
  const out = [];
  const b = Math.min(0.08, W * 0.05);
  if (tall) {
    const y0 = 0.24, y1 = H;
    out.push([R.ColliderDesc.roundCuboid(W / 2 - b, (y1 - y0) / 2 - b, L / 2 - b, b), 0, (y0 + y1) / 2, 0]);
  } else {
    const y0 = 0.18, ym = Math.max(0.62, H * 0.56), y1 = H;
    out.push([R.ColliderDesc.roundCuboid(W / 2 - b, (ym - y0) / 2 - b, L / 2 - b, b), 0, (y0 + ym) / 2, 0]);
    out.push([R.ColliderDesc.roundCuboid(W * 0.42 - b, (y1 - ym) / 2 - b * 0.5, L * 0.27 - b, b), 0, (ym + y1) / 2 - 0.02, -L * 0.06]);
  }
  return out;
}

export class World3 {
  constructor(course, opts = {}) {
    if (!R) throw new Error("physReady() first");
    this.course = course;
    this.world = new R.World(vec(0, -G, 0));
    this.world.timestep = 1 / 120;
    this.eq = new R.EventQueue(true);
    this.t = 0;
    this.bodied = new Map(); // traffic car → body
    this.views = new Set();
    this.pairs = new Map();
    this.onHit = null;
    this.onScrape = null;
    this.q = {};
    if (opts.flat) {
      // a bench: an endless flat ground
      const g = this.world.createRigidBody(R.RigidBodyDesc.fixed());
      g.userData = { kind: "road" };
      this.world.createCollider(R.ColliderDesc.cuboid(5000, 1, 5000).setTranslation(0, -1, 0).setCollisionGroups(G_ROAD).setFriction(0.9), g);
    } else this.buildRoad();
    this.player = new Car3(this);
  }

  // ——— the road: its surface, the rails on both edges and the median barrier ———
  buildRoad() {
    const c = this.course;
    const { N, X, Y, Z, TX, TZ, NR, NL, MED, SH } = c;
    const edgeR = (k) => MED[k] + NR[k] * LANE + SH[k];
    const edgeL = (k) => -(MED[k] + NL[k] * LANE + SH[k]);
    const fixed = (kind) => {
      const b = this.world.createRigidBody(R.RigidBodyDesc.fixed());
      b.userData = { kind };
      return b;
    };
    const road = fixed("road");
    const wall = fixed("wall");
    // a strip extruded along samples i0..i1 through a cross-section (d, h) per sample; faces wound outward
    const tube = (i0, i1, sect, closed, body, friction) => {
      const verts = [];
      const idx = [];
      const centres = [];
      let n = 0;
      for (let k = i0; k <= i1; k++) {
        const pts = sect(k);
        n = pts.length;
        let dc = 0, hc = 0;
        for (const [d, h] of pts) {
          verts.push(X[k] - TZ[k] * d, Y[k] + h, Z[k] + TX[k] * d);
          dc += d / n;
          hc += h / n;
        }
        centres.push([X[k] - TZ[k] * dc, Y[k] + hc, Z[k] + TX[k] * dc]);
      }
      const rows = i1 - i0 + 1;
      const edges = closed ? n : n - 1;
      const V = (i) => [verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]];
      const tri = (a, b, cc, k, outward) => {
        const A = V(a), B = V(b), C = V(cc);
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
        const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        let o;
        if (outward) o = [0, 1, 0];
        else {
          const ce = centres[k];
          o = [(A[0] + B[0] + C[0]) / 3 - ce[0], (A[1] + B[1] + C[1]) / 3 - ce[1], (A[2] + B[2] + C[2]) / 3 - ce[2]];
        }
        if (nx * o[0] + ny * o[1] + nz * o[2] >= 0) idx.push(a, b, cc);
        else idx.push(a, cc, b);
      };
      for (let k = 0; k < rows - 1; k++)
        for (let e = 0; e < edges; e++) {
          const a = k * n + e, b = k * n + ((e + 1) % n), cc = (k + 1) * n + e, d = (k + 1) * n + ((e + 1) % n);
          tri(a, cc, b, k, !closed);
          tri(b, cc, d, k, !closed);
        }
      const desc = R.ColliderDesc.trimesh(new Float32Array(verts), new Uint32Array(idx), R.TriMeshFlags.FIX_INTERNAL_EDGES)
        .setCollisionGroups(G_ROAD)
        .setFriction(friction)
        .setRestitution(0.1);
      this.world.createCollider(desc, body);
    };
    // in chunks, so no one mesh is enormous
    const CH = 120;
    for (let i0 = 0; i0 < N - 1; i0 += CH) {
      const i1 = Math.min(N - 1, i0 + CH);
      // the surface, from a little past one rail to a little past the other
      tube(i0, i1, (k) => [[edgeL(k) - 5, 0], [edgeR(k) + 5, 0]], false, road, 0.9);
      // the rails: 1.05 m of steel (a touch taller than the beam you see, so cars stay in more often than not)
      tube(i0, i1, (k) => [[edgeR(k), -0.4], [edgeR(k), 1.05], [edgeR(k) + 0.5, 1.05], [edgeR(k) + 0.5, -0.4]], true, wall, 0.3);
      tube(i0, i1, (k) => [[edgeL(k), -0.4], [edgeL(k) - 0.5, -0.4], [edgeL(k) - 0.5, 1.05], [edgeL(k), 1.05]], true, wall, 0.3);
    }
    // the median barrier, where there is one
    let run = -1;
    for (let i = 0; i < N; i++) {
      const on = MED[i] > 0.9;
      if (on && run < 0) run = i;
      if ((!on || i === N - 1 || i - run >= CH) && run >= 0) {
        const end = on ? i : i - 1;
        if (end > run) tube(run, end, () => [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.95], [-0.3, 0.95]], true, wall, 0.3);
        run = on && i - run >= CH ? i : -1;
      }
    }
  }

  // ——— traffic: bodies for the cars near you ———
  /** A body for traffic car c, at its pose, moving as it moves. */
  attach(c) {
    if (this.bodied.has(c)) return this.bodied.get(c);
    const tall = c.kind === "van" || c.kind === "truck" || c.kind === "bus";
    const cg = tall ? c.H * 0.4 : Math.min(0.55, c.H * 0.38);
    const m = c.mass;
    const I = vec((m * (c.H * c.H + c.L * c.L)) / 12, (m * (c.W * c.W + c.L * c.L)) / 12, (m * (c.W * c.W + c.H * c.H)) / 12 * 0.85);
    _e.set(-Math.atan(c.grade ?? 0), c.yaw, 0);
    _q.setFromEuler(_e);
    const desc = R.RigidBodyDesc.dynamic()
      .setTranslation(c.x, c.y, c.z)
      .setRotation(rot(_q.x, _q.y, _q.z, _q.w))
      .setGravityScale(0)
      .setCanSleep(false)
      .setAdditionalMassProperties(m, vec(0, cg, 0), I, rot(0, 0, 0, 1));
    const body = this.world.createRigidBody(desc);
    const p = this.course.atS(c.s, this.q);
    const sp = c.dir * c.v;
    body.setLinvel(vec(p.tx * sp + p.rx * (c.dd || 0), 0, p.tz * sp + p.rz * (c.dd || 0)), true);
    for (const [cd, x, y, z] of carShape(c.L, c.W, c.H, tall)) {
      cd.setTranslation(x, y, z).setDensity(0).setFriction(0.05).setRestitution(0.12).setCollisionGroups(G_FOLLOW)
        .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(1500);
      this.world.createCollider(cd, body);
    }
    body.userData = { kind: "car", c, cg, I, m, hint: Math.floor(c.s / 2), pre: new Float32Array(9), lost: 0 };
    c.body = body;
    c.q = new THREE.Quaternion().copy(_q);
    this.bodied.set(c, body);
    return body;
  }
  detach(c) {
    const body = this.bodied.get(c);
    if (!body) return;
    if (c.view) this.views.delete(c.view);
    this.world.removeRigidBody(body);
    this.bodied.delete(c);
    c.body = null;
    c.q = null;
    c.view = null;
  }
  clearCars() {
    for (const c of [...this.bodied.keys()]) this.detach(c);
  }
  /** Off the rails: no more steering hand, gravity, friction on its metal; it slides, trips and rolls. */
  wreck(c) {
    const body = this.bodied.get(c) ?? this.attach(c);
    const u = body.userData;
    if (u.wreck) return c.view;
    u.wreck = true;
    body.setGravityScale(1, true);
    body.enableCcd(true);
    for (let i = 0; i < body.numColliders(); i++) {
      body.collider(i).setFriction(0.5);
      body.collider(i).setCollisionGroups(G_WRECK);
    }
    c.view = new BodyView(body, { L: c.L, W: c.W, H: c.H, mass: c.mass, cg: u.cg });
    c.view.hint = u.hint;
    this.views.add(c.view);
    return c.view;
  }
  /** Back on the rails: placed in a lane at s, driven again. */
  unwreck(c, x, y, z, yaw, v) {
    const body = this.bodied.get(c);
    if (!body) return;
    const u = body.userData;
    u.wreck = false;
    u.lost = 0;
    body.setGravityScale(0, true);
    body.enableCcd(false);
    for (let i = 0; i < body.numColliders(); i++) {
      body.collider(i).setFriction(0.05);
      body.collider(i).setCollisionGroups(G_FOLLOW);
    }
    _q.setFromAxisAngle(_u.set(0, 1, 0), yaw);
    body.setTranslation(vec(x, y, z), true);
    body.setRotation(rot(_q.x, _q.y, _q.z, _q.w), true);
    body.setLinvel(vec(Math.sin(yaw) * v, 0, Math.cos(yaw) * v), true);
    body.setAngvel(vec(0, 0, 0), true);
    if (c.view) this.views.delete(c.view);
    c.view = null;
  }
  /** Adds to a body's spin (rad/s, world axes): the crash code's tumble. */
  spin(body, wx, wy, wz) {
    const a = body.angvel();
    body.setAngvel(vec(a.x + wx, a.y + wy, a.z + wz), true);
  }
  /** An impulse at a world point (the crash code's shove that lifts the side a car was hit on). */
  shove(body, jx, jy, jz, px, py, pz) {
    body.applyImpulseAtPoint(vec(jx, jy, jz), vec(px, py, pz), true);
  }

  /** Before traffic.js thinks: what the bodies did, as the lanes see it. */
  readTraffic() {
    const course = this.course;
    for (const [c, body] of this.bodied) {
      const u = body.userData;
      if (u.wreck) continue;
      const t = body.translation(), r = body.rotation(), l = body.linvel();
      const L = course.locate(t.x, t.z, u.hint, this.q);
      u.hint = L.i;
      c.s = L.s;
      c.d = L.d;
      c.x = t.x;
      c.y = t.y;
      c.z = t.z;
      c.q.set(r.x, r.y, r.z, r.w);
      _u.set(0, 0, 1).applyQuaternion(c.q);
      c.yaw = Math.atan2(_u.x, _u.z);
      // its planned speed stands unless the body has been pushed well off it (a hit): then the plan starts over from
      // what the body is really doing
      const v = Math.max(0, (l.x * L.tx + l.z * L.tz) * c.dir);
      if (Math.abs(v - c.v) > 2.5) c.v = v;
    }
  }
  /** After it: bodies for the cars that came near, none for those that left. */
  manage(cars, ps) {
    for (const [c] of this.bodied) {
      if (!c.active) {
        this.detach(c);
        continue;
      }
      if (c.wreck) continue;
      if (Math.abs(c.s - ps) > 300) this.detach(c);
    }
    // (only a car traffic.js has placed: roadYaw is set when it is)
    for (const c of cars) if (c.active && !c.body && c.roadYaw !== undefined && Math.abs(c.s - ps) < 240) this.attach(c);
  }

  /** The hand that drives a traffic car along its lane: bounded forces toward the speed, line and heading planned. */
  drive(body, dt) {
    const u = body.userData;
    const c = u.c;
    const t = body.translation(), r = body.rotation(), l = body.linvel(), a = body.angvel();
    const L = this.course.locate(t.x, t.z, u.hint, this.q);
    u.hint = L.i;
    const m = u.m;
    const tx = L.tx * c.dir, tz = L.tz * c.dir;
    const vT = c.v, vR = c.dd || 0;
    const wx = tx * vT + L.rx * vR, wz = tz * vT + L.rz * vR;
    const ex = wx - l.x, ez = wz - l.z;
    const aT = clamp((ex * tx + ez * tz) / 0.18, -8.5, 5);
    const aR = clamp((ex * L.rx + ez * L.rz) / 0.18, -7, 7);
    const ay = clamp(110 * (L.y - t.y) - 21 * l.y, -12, 16);
    body.applyImpulse(vec(m * (tx * aT + L.rx * aR) * dt, m * ay * dt, m * (tz * aT + L.rz * aR) * dt), true);
    // its heading, and level on the road
    _q.set(r.x, r.y, r.z, r.w);
    _e.set(-Math.atan(L.grade * c.dir), c.tyaw ?? Math.atan2(tx, tz), 0);
    _q2.setFromEuler(_e).multiply(_q.invert());
    if (_q2.w < 0) _q2.set(-_q2.x, -_q2.y, -_q2.z, -_q2.w);
    const ang = 2 * Math.acos(clamp(_q2.w, -1, 1));
    const s = Math.sqrt(Math.max(1e-9, 1 - _q2.w * _q2.w));
    _v.set(_q2.x / s, _q2.y / s, _q2.z / s).multiplyScalar(ang);
    if (ang < 1e-6) _v.set(0, 0, 0);
    const eYaw = _v.y;
    const ayaw = clamp(32 * eYaw - 11 * a.y, -6.5, 6.5);
    const ax = clamp(260 * _v.x - 30 * a.x, -45, 45);
    const az = clamp(260 * _v.z - 30 * a.z, -45, 45);
    body.applyTorqueImpulse(vec(u.I.z * ax * dt, u.I.y * ayaw * dt, u.I.z * az * dt), true);
    // turned too far, or tipped: it is no longer being driven
    const tilt = Math.hypot(_v.x, _v.z);
    u.eYaw = eYaw;
    u.tilt = tilt;
    if (Math.abs(eYaw) > 0.8 || tilt > 0.42) u.lost += dt;
    else u.lost = Math.max(0, u.lost - dt);
    return u.lost > 0.12;
  }

  // ——— a step ———
  step(dt, input, opts) {
    this.t += dt;
    const lost = [];
    for (const [c, body] of this.bodied) {
      const u = body.userData;
      if (!u.wreck && this.drive(body, dt)) lost.push(c);
      this.keep(body);
    }
    this.player.pre(dt, input, opts);
    this.keep(this.player.body);
    this.world.step(this.eq);
    this.player.post(dt);
    for (const v of this.views) v.refresh(dt);
    // the hits
    const hits = [];
    this.eq.drainContactForceEvents((ev) => hits.push([ev.collider1(), ev.collider2(), ev.maxForceMagnitude()]));
    for (const [h1, h2, f] of hits) this.contact(h1, h2, f);
    this.eq.clear();
    return lost;
  }
  /** Each body's velocity before the step, to measure how hard it hits. */
  keep(body) {
    const pre = body.userData.pre;
    const l = body.linvel(), a = body.angvel(), cm = body.worldCom();
    pre[0] = l.x; pre[1] = l.y; pre[2] = l.z;
    pre[3] = a.x; pre[4] = a.y; pre[5] = a.z;
    pre[6] = cm.x; pre[7] = cm.y; pre[8] = cm.z;
  }
  velAt(body, p, out) {
    const u = body.userData;
    if (!u.pre) return out.set(0, 0, 0);
    const P = u.pre;
    const rx = p.x - P[6], ry = p.y - P[7], rz = p.z - P[8];
    return out.set(P[0] + P[4] * rz - P[5] * ry, P[1] + P[5] * rx - P[3] * rz, P[2] + P[3] * ry - P[4] * rx);
  }
  contact(h1, h2, force) {
    const world = this.world;
    const c1 = world.getCollider(h1), c2 = world.getCollider(h2);
    if (!c1 || !c2) return;
    const b1 = c1.parent(), b2 = c2.parent();
    if (!b1 || !b2) return;
    const u1 = b1.userData;
    let A = b1, B = b2, cA = c1, cB = c2;
    // the static one second
    if (!u1.pre) {
      A = b2; B = b1; cA = c2; cB = c1;
    }
    const uA = A.userData, uB = B.userData;
    // where, and which way
    let px = 0, py = 0, pz = 0, k = 0;
    const n = new THREE.Vector3();
    world.contactPair(cA, cB, (man, flipped) => {
      const nn = man.normal();
      n.set(nn.x, nn.y, nn.z).multiplyScalar(flipped ? -1 : 1);
      for (let i = 0; i < man.numSolverContacts(); i++) {
        const sp = man.solverContactPoint(i);
        px += sp.x; py += sp.y; pz += sp.z; k++;
      }
    });
    if (!k) {
      const t = A.translation();
      px = t.x; py = t.y + 0.5; pz = t.z; k = 1;
    }
    _p.set(px / k, py / k, pz / k);
    if (n.lengthSq() < 0.5) return;
    this.velAt(A, _p, _v);
    this.velAt(B, _p, _w);
    _v.sub(_w); // A relative to B
    const hard = _v.dot(n); // closing speed (n from A to B)
    const slide = Math.sqrt(Math.max(0, _v.lengthSq() - hard * hard));
    if (uB.kind === "road" || (uB.kind === "wall" && hard < 1.5)) {
      if (slide > 4 && this.onScrape) this.onScrape(uA, _p, slide, uB.kind);
      if (uB.kind === "road") return;
    }
    if (hard < 1) return;
    const key = A.handle < B.handle ? A.handle * 100003 + B.handle : B.handle * 100003 + A.handle;
    const last = this.pairs.get(key);
    if (last && this.t - last.t < 0.3 && hard < last.hard + 4) return;
    this.pairs.set(key, { t: this.t, hard });
    if (this.pairs.size > 400) for (const [kk, v] of this.pairs) if (this.t - v.t > 1) this.pairs.delete(kk);
    if (this.onHit) this.onHit({ a: uA, b: uB, p: _p.clone(), n: n.clone(), hard, slide, force });
  }
  dispose() {
    this.world.free();
    this.eq.free();
  }
}

/**
 * Your car: one rigid body on four raycast wheels. The interface is the old Car's (physics.js): x, z, yaw, vx (forward
 * speed), vl (sideways, to the left), r (yaw rate), delta (steer), gear, rpm, reverse, throttle, slipF, slipR, ax, al,
 * speed, vel(), reset(); plus the body's pose (pos, quat) and each wheel's drop and spin for drawing.
 */
export class Car3 {
  constructor(w3, spec = CAR) {
    this.w3 = w3;
    this.c = spec;
    const m = spec.mass;
    const desc = R.RigidBodyDesc.dynamic()
      .setCcdEnabled(true)
      .setCanSleep(false)
      .setAdditionalMassProperties(m, vec(0, COM.y, COM.z), vec(1520, 1650, 470), rot(0, 0, 0, 1));
    this.body = w3.world.createRigidBody(desc);
    this.body.userData = { kind: "player", pre: new Float32Array(9), car: this };
    this.cols = [];
    for (const [cd, x, y, z] of [
      [R.ColliderDesc.roundCuboid(0.79, 0.2, 1.83, 0.06), 0, 0.42, 0],
      [R.ColliderDesc.roundCuboid(0.62, 0.14, 0.86, 0.06), 0, 0.9, -0.22],
    ]) {
      cd.setTranslation(x, y, z).setDensity(0).setFriction(0.25).setRestitution(0.15).setCollisionGroups(G_PLAYER)
        .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(800);
      this.cols.push(w3.world.createCollider(cd, this.body));
    }
    const W = WHEELS;
    this.wheels = [
      [W.x, W.zf, 0], [-W.x, W.zf, 0], [W.x, W.zr, 1], [-W.x, W.zr, 1],
    ].map(([x, z, rear]) => ({ x, z, rear, hit: false, comp: 0, Fz: 0, y: WHEELS.r, spin: 0, slip: 0, pc: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), other: null }));
    this.pos = new THREE.Vector3();
    this.quat = new THREE.Quaternion();
    this.view = new BodyView(this.body, { L: spec.L, W: spec.W, H: 1.15, mass: m, cg: COM.y });
    this.wrecked = false;
    this.reset(0, 0, 0, 0, 0);
  }
  reset(x, y, z, yaw, speed = 0) {
    _q.setFromAxisAngle(_u.set(0, 1, 0), yaw);
    const b = this.body;
    b.setTranslation(vec(x, y + 0.01, z), true);
    b.setRotation(rot(_q.x, _q.y, _q.z, _q.w), true);
    b.setLinvel(vec(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed), true);
    b.setAngvel(vec(0, 0, 0), true);
    for (const w of this.wheels) {
      w.comp = w.rear ? 0.082 : 0.081;
      w.spin = 0;
    }
    this.delta = 0;
    this.gear = 1;
    this.rpm = this.c.idle;
    this.shiftT = 0;
    this.ax = this.al = 0;
    this.slipR = this.slipF = 0;
    this.reverse = false;
    this.stopT = 0;
    this.throttle = 0;
    this.wrecked = false;
    this.air = 0;
    this.vxPrev = speed;
    this.vlPrev = 0;
    this.post(0);
  }
  get speed() {
    return Math.hypot(this.vx, this.vl);
  }
  vel(out = { x: 0, z: 0 }) {
    out.x = this.lv.x;
    out.z = this.lv.z;
    return out;
  }
  /** Forces for the coming step: the pedals, the steering, four springs, four tyres. */
  pre(dt, input, opts = {}) {
    const c = this.c;
    const b = this.body;
    const m = c.mass;
    const hold = !!opts.hold;
    const assist = opts.assist ?? 0.55;
    const t = b.translation(), rq = b.rotation(), lin = b.linvel();
    _q.set(rq.x, rq.y, rq.z, rq.w);
    const up = _u.set(0, 1, 0).applyQuaternion(_q).clone();
    const fwd = _f.set(0, 0, 1).applyQuaternion(_q).clone();
    const left = _l.set(1, 0, 0).applyQuaternion(_q).clone();
    const v = lin.x * fwd.x + lin.y * fwd.y + lin.z * fwd.z;
    const vlat = lin.x * left.x + lin.y * left.y + lin.z * left.z;
    const sp = Math.abs(v);
    const vAll = Math.hypot(v, vlat);
    const wrecked = this.wrecked;
    // a wreck's metal drags on the road; a driven car's glances off things
    if (this.fric !== wrecked) {
      this.fric = wrecked;
      for (const col of this.cols) col.setFriction(wrecked ? 0.55 : 0.25);
    }

    // pedals: gas drives, brake brakes; held still on the brake for a beat, the brake backs up
    let gas = wrecked ? 0 : input.gas;
    let brake = wrecked ? 0 : input.brake;
    if (hold) {
      gas = 0;
      brake = 1;
      this.reverse = false;
      this.stopT = 0;
    } else {
      if (vAll < 0.6 && brake > 0.2 && gas < 0.1) this.stopT += dt;
      else if (!this.reverse) this.stopT = 0;
      if (this.stopT > 0.45) this.reverse = true;
      if (gas > 0.1 && v > -0.6) {
        this.reverse = false;
        this.stopT = 0;
      }
    }
    let drive = 0;
    let brakeF = 0;
    if (this.reverse) {
      drive = -brake * 3600 * (v > -9 ? 1 : 0);
      brakeF = gas * c.brake * m * G;
      this.rpm = c.idle + sp * 260;
    } else {
      brakeF = brake * c.brake * m * G;
      if (v < -0.5) brakeF += gas * c.brake * m * G;
      else if (!hold) {
        const ratio = c.gears[this.gear - 1] * c.final;
        this.rpm = Math.max(c.idle, (Math.max(0, v) / c.rw) * ratio * 9.549);
        if (this.shiftT > 0) this.shiftT -= dt;
        else if (this.rpm > c.shiftUp && this.gear < c.gears.length) {
          this.gear++;
          this.shiftT = 0.22;
        } else if (this.rpm < c.shiftDown && this.gear > 1) {
          this.gear--;
          this.shiftT = 0.18;
        }
        const rpm = Math.min(this.rpm, c.redline);
        const cut = this.rpm > c.redline || this.shiftT > 0.1 ? 0.15 : 1;
        // traction control past a drift's angle: the gas holds a slide, it never turns one into a spin
        const b = sp > 6 ? Math.abs(Math.atan2(vlat, sp)) : 0;
        const tc = clamp(1 - ((b - 0.3) / 0.25) * (1 - assist * 0.4), 0.3, 1);
        drive = gas * cut * tc * (torque(rpm) * ratio * c.eff) / c.rw;
      }
    }
    if (!hold) this.throttle += ((this.reverse ? brake : gas) - this.throttle) * Math.min(1, dt * 10);

    // steering: lock narrows with speed; the wheels lean into a slide as much as `assist` allows
    const lock = 0.58 / (1 + sp / 15) + 0.045;
    const beta = sp > 4 ? Math.atan2(vlat, sp) : 0;
    const slide = Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.07);
    const want = wrecked ? 0 : clamp(-input.steer * lock + assist * 0.8 * slide * (v >= 0 ? 1 : -1), -0.62, 0.62);
    const rate = 3.2 + (1 - Math.min(1, sp / 40)) * 3;
    this.delta += clamp(want - this.delta, -rate * dt, rate * dt);
    const d = this.delta;

    // the springs: each wheel looks for the road under it
    const world = this.w3.world;
    const reach = SUS.rest + WHEELS.r;
    let onGround = 0;
    for (const w of this.wheels) {
      _p.set(w.x, WHEELS.r + SUS.top, w.z).applyQuaternion(_q).add(_v.set(t.x, t.y, t.z));
      const ray = new R.Ray(vec(_p.x, _p.y, _p.z), vec(-up.x, -up.y, -up.z));
      const hit = world.castRayAndGetNormal(ray, reach, true, undefined, G_RAY, undefined, b);
      w.hp = w.hp || new THREE.Vector3();
      w.hp.copy(_p);
      if (!hit) {
        w.hit = false;
        w.comp = 0;
        w.Fz = 0;
        continue;
      }
      onGround++;
      const toi = hit.timeOfImpact;
      const comp = SUS.rest - (toi - WHEELS.r);
      const cv = (comp - w.comp) / Math.max(dt, 1e-4);
      w.comp = comp;
      w.hit = true;
      w.pc.copy(_p).addScaledVector(up, -toi);
      w.n.set(hit.normal.x, hit.normal.y, hit.normal.z);
      const other = hit.collider.parent();
      w.other = other && other.userData && other.userData.pre ? other : null;
      w.cv = cv;
    }
    // springs, dampers, anti-roll bars
    for (let ax = 0; ax < 2; ax++) {
      const wl = this.wheels[ax * 2], wr = this.wheels[ax * 2 + 1];
      const roll = (wl.hit ? wl.comp : 0) - (wr.hit ? wr.comp : 0);
      for (const [w, sgn] of [[wl, 1], [wr, -1]]) {
        if (!w.hit) continue;
        let F = SUS.k[ax] * w.comp + SUS.c[ax] * w.cv + SUS.arb[ax] * roll * sgn;
        if (w.comp > SUS.rest * 0.82) F += SUS.k[ax] * 6 * (w.comp - SUS.rest * 0.82);
        w.Fz = clamp(F, 0, 30000);
      }
    }
    // the tyres
    const Fz0 = (m * G) / 4;
    const mw = m / 4.5;
    let slipF = 0, slipR = 0;
    // a limited-slip differential: the drive goes to the rear wheels as their loads go, so the one the roll lifts
    // never spins up alone and takes the axle's grip with it
    const rl = this.wheels[2], rr = this.wheels[3];
    const rearLoad = (rl.hit ? rl.Fz : 0) + (rr.hit ? rr.Fz : 0);
    const imp = new THREE.Vector3();
    const at = new THREE.Vector3();
    const cm = b.worldCom();
    const ang = b.angvel();
    for (const w of this.wheels) {
      if (!w.hit) continue;
      const n = w.n;
      // the spring holds the body up along its own axis
      imp.copy(up).multiplyScalar(w.Fz * dt);
      b.applyImpulseAtPoint(vec(imp.x, imp.y, imp.z), vec(w.pc.x, w.pc.y, w.pc.z), true);
      if (w.other) w.other.applyImpulseAtPoint(vec(-imp.x, -imp.y, -imp.z), vec(w.pc.x, w.pc.y, w.pc.z), true);
      // the wheel's heading on the road
      const steer = w.rear ? 0 : d;
      const cs = Math.cos(steer), sn = Math.sin(steer);
      const hf = _v.copy(fwd).multiplyScalar(cs).addScaledVector(left, sn);
      hf.addScaledVector(n, -hf.dot(n)).normalize();
      const hl = _w.copy(n).cross(hf);
      // the road under the patch moves with what it belongs to (a car you are on top of)
      const rx = w.pc.x - cm.x, ry = w.pc.y - cm.y, rz = w.pc.z - cm.z;
      const pvx = lin.x + ang.y * rz - ang.z * ry, pvy = lin.y + ang.z * rx - ang.x * rz, pvz = lin.z + ang.x * ry - ang.y * rx;
      const vLong = pvx * hf.x + pvy * hf.y + pvz * hf.z;
      const vLat = pvx * hl.x + pvy * hl.y + pvz * hl.z;
      const Fz = w.Fz;
      const mu = c.mu * (w.rear ? REAR_GRIP * SUS.rear : 1) * clamp(1 - SUS.sens * (Fz / Fz0 - 1), 0.75, 1.1);
      const cap = mu * Fz;
      let Fx = 0, Fy = 0;
      if (wrecked) {
        // a wreck's wheels skid: friction against the way the patch slides
        const vs = Math.hypot(vLong, vLat);
        if (vs > 1e-3) {
          const f = Math.min(cap * 0.75, (vs * mw) / dt);
          Fx = (-vLong / vs) * f;
          Fy = (-vLat / vs) * f;
        }
      } else {
        const alpha = Math.atan2(vLat, Math.max(Math.abs(vLong), 0.5));
        const y = w.rear ? tyreR(alpha) : tyreF(alpha);
        const s = Math.abs(alpha) / 0.14;
        if (w.rear) slipR = Math.max(slipR, s);
        else slipF = Math.max(slipF, s);
        // brakes with ABS: only the grip the corner leaves; the rears get less, as the stop unloads them
        const abs = w.rear ? Math.max(0.25, Math.sqrt(Math.max(0, 1 - y * y))) * 0.75 : Math.max(0.35, Math.sqrt(Math.max(0, 1 - y * y))) * 0.96;
        const B = Math.min(brakeF * (w.rear ? 1 - c.bias : c.bias) * 0.5, cap * abs);
        // a brake at a standstill holds: never more than stops the wheel
        Fx = clamp((-vLong * mw) / dt, -B, B);
        // rolling resistance
        Fx += clamp((-vLong * mw) / dt, -c.roll * Fz, c.roll * Fz);
        if (w.rear) {
          Fx = clamp(Fx + (rearLoad > 1 ? (drive * Fz) / rearLoad : drive * 0.5), -cap * 0.97, cap * 0.97);
          if (Math.abs(Fx) / cap > 0.95 && sp < 25 && drive > 0) slipR = Math.max(slipR, 1.2);
        }
        Fy = -y * Math.sqrt(Math.max(0, cap * cap - Fx * Fx));
        // never more side force than stops the slide this step (no jitter at walking pace)
        const stop = (Math.abs(vLat) * mw) / dt;
        Fy = clamp(Fy, -stop, stop);
      }
      imp.set(0, 0, 0).addScaledVector(hf, Fx * dt).addScaledVector(hl, Fy * dt);
      at.copy(w.pc).addScaledVector(up, SUS.rc);
      b.applyImpulseAtPoint(vec(imp.x, imp.y, imp.z), vec(at.x, at.y, at.z), true);
      if (w.other) w.other.applyImpulseAtPoint(vec(-imp.x, -imp.y, -imp.z), vec(at.x, at.y, at.z), true);
      w.spin += (vLong / WHEELS.r) * dt * (wrecked ? 0.2 : 1);
      w.slip = Math.abs(vLat) / Math.max(1, Math.abs(vLong));
    }
    this.slipF = slipF;
    this.slipR = slipR;
    this.air = onGround ? 0 : this.air + dt;
    // the air
    const vv = b.linvel();
    const vs = Math.hypot(vv.x, vv.y, vv.z);
    if (vs > 0.1) {
      const k = (c.cd * vs * dt) / m;
      b.setLinvel(vec(vv.x * (1 - k), vv.y * (1 - k), vv.z * (1 - k)), true);
    }
    // the helping hand, on the ground only: stability control on the brakes, and a whisper of yaw damping
    if (onGround >= 3 && !wrecked && !hold) {
      const av = b.angvel();
      let r = av.x * up.x + av.y * up.y + av.z * up.z;
      const r0 = r;
      const L = WHEELS.zf - WHEELS.zr;
      if (brake > 0.05 && !this.reverse && vAll > 5) {
        const rMax = (c.mu * G) / vAll;
        const rk = clamp((v * Math.tan(d)) / L, -rMax, rMax);
        const over = r - rk;
        if (Math.sign(over) === Math.sign(r) || Math.sign(rk) !== Math.sign(r)) r -= over * Math.min(1, dt * brake * (2 + assist * 10));
        const lv = b.linvel();
        const vl2 = lv.x * left.x + lv.y * left.y + lv.z * left.z;
        const k = Math.min(1, dt * brake * assist * 1.6);
        b.setLinvel(vec(lv.x - left.x * vl2 * k, lv.y - left.y * vl2 * k, lv.z - left.z * vl2 * k), true);
      }
      r *= 1 - Math.min(0.5, dt * (0.25 + assist * 0.45));
      const dr = r - r0;
      if (dr) b.setAngvel(vec(av.x + up.x * dr, av.y + up.y * dr, av.z + up.z * dr), true);
    }
    // a thumb on the wheel nudges a wreck a little as it goes (aftertouch)
    if (wrecked && input.steer && opts.camYaw !== undefined) {
      const lv = b.linvel();
      const k = input.steer * 3.5 * dt;
      b.setLinvel(vec(lv.x + Math.cos(opts.camYaw) * k, lv.y, lv.z - Math.sin(opts.camYaw) * k), true);
    }
    this.drive_ = drive;
  }
  /** After the step: the state the game reads. */
  post(dt) {
    const b = this.body;
    const t = b.translation(), rq = b.rotation(), lin = b.linvel(), av = b.angvel();
    this.pos.set(t.x, t.y, t.z);
    this.quat.set(rq.x, rq.y, rq.z, rq.w);
    this.lv = this.lv || new THREE.Vector3();
    this.lv.set(lin.x, lin.y, lin.z);
    const up = _u.set(0, 1, 0).applyQuaternion(this.quat);
    this.upY = up.y;
    const fwd = _f.set(0, 0, 1).applyQuaternion(this.quat);
    const left = _l.set(1, 0, 0).applyQuaternion(this.quat);
    this.x = t.x;
    this.z = t.z;
    this.y = t.y;
    this.yaw = Math.atan2(fwd.x, fwd.z);
    this.vx = lin.x * fwd.x + lin.y * fwd.y + lin.z * fwd.z;
    this.vl = lin.x * left.x + lin.y * left.y + lin.z * left.z;
    this.r = av.x * up.x + av.y * up.y + av.z * up.z;
    if (dt > 0) {
      const k = Math.min(1, dt * 20);
      this.ax += ((this.vx - this.vxPrev) / dt - this.ax) * k;
      this.al += ((this.vl - this.vlPrev) / dt + this.r * this.vx - this.al) * k;
    }
    this.vxPrev = this.vx;
    this.vlPrev = this.vl;
    this.spin = this.wheels[2].spin;
    // each wheel's centre in the car's frame: down as its spring stretches, up as it squeezes
    for (const w of this.wheels) w.y = WHEELS.r + SUS.top - SUS.rest + (w.hit ? Math.min(w.comp, SUS.rest) : 0);
    this.view.refresh(dt);
  }
}
void wrap;
