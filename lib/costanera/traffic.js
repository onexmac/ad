// Costanera: the traffic and the rivals. Every one of them lives on the course's own coordinates: s along it, d across
// it, a direction (+1 our way, −1 oncoming), a speed, and a lane it is in or moving to. They keep their distance with the
// Intelligent Driver Model, change lanes when a slower car holds them up and the next lane has room, merge before a
// lane ends, and, when something hits them, slide and spin on what the impulse gave them before they settle back.
// Rivals are sports cars that race: they read the bends ahead for their speed, pick the lane with the most road in
// front, and on the two-way stretches pull out into the oncoming lane when it is clear.
import * as THREE from "three";
import { LANE, STEP, rng } from "./road.js";
import { carModel, KIND_NAMES } from "./cars.js";

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const PAINTS = ["#f4f4f0", "#c8ccd2", "#1c1e22", "#c8261e", "#2a56b8", "#d9cdb0", "#2f5d3a", "#6e1f2a", "#8fb8de", "#e8e0c8", "#55606b", "#b02a1c"];
const MIX = [["sedan", 30], ["hatch", 22], ["van", 12], ["pickup", 14], ["truck", 10], ["bus", 5], ["notch", 3], ["gt", 2]];
export const RIVALS = [
  { name: "SOL", paint: "#f2c12e", top: 69, kind: "sports" },
  { name: "LILA", paint: "#7a4fd0", top: 67.5, kind: "notch" },
  { name: "AZUL", paint: "#2d63d8", top: 66.5, kind: "gt" },
  { name: "ROJO", paint: "#d93a2b", top: 65, kind: "sports" },
  { name: "VERDE", paint: "#2fa65a", top: 63.5, kind: "notch" },
];

export class Traffic {
  constructor(course, seed = 1) {
    this.course = course;
    this.R = rng(seed);
    this.cars = [];
    this.q = {};
    this.q2 = {};
    this.dims = {};
    for (const k of KIND_NAMES) {
      const m = carModel(k);
      this.dims[k] = { L: m.L, W: m.W, mass: m.mass, H: m.H };
    }
  }

  pickKind() {
    let t = this.R() * MIX.reduce((a, m) => a + m[1], 0);
    for (const [k, w] of MIX) if ((t -= w) < 0) return k;
    return "sedan";
  }
  lanes(s, dir) {
    const q = this.course.atS(s, this.q2);
    return Math.max(1, Math.floor((dir > 0 ? q.nR : q.nL) + 0.02));
  }
  make(kind, s, dir, lane, v0, paint, rival = null) {
    const dm = this.dims[kind];
    const c = {
      kind,
      paint: new THREE.Color(paint),
      s,
      dir,
      lane,
      d: 0,
      dd: 0,
      v: v0,
      v0,
      vd: 0,
      yawOff: 0,
      yawRate: 0,
      crash: 0,
      L: dm.L,
      W: dm.W,
      H: dm.H,
      mass: dm.mass,
      rival,
      active: true,
      think: this.R(),
      x: 0,
      z: 0,
      y: 0,
      yaw: 0,
      fin: 0,
    };
    const q = this.course.atS(s, this.q);
    c.d = this.course.laneD(q, lane, dir);
    this.cars.push(c);
    return c;
  }

  /** A fresh grid: the rivals ahead of and beside the player, the road clear for the start, traffic beyond. */
  start(playerLane = 1) {
    this.cars.length = 0;
    const slots = [[78, 0], [78, 1], [78, 2], [64, 0], [64, 2]];
    RIVALS.forEach((r, n) => {
      const c = this.make(r.kind, slots[n][0], 1, slots[n][1], 0, r.paint, { ...r, best: 0, lineD: 0, laneT: 0 });
      c.v0 = r.top;
    });
    void playerLane;
    this.fill(0, true);
  }

  desired(ps) {
    return {
      our: Math.round(this.lanes(ps + 300, 1) * 12),
      opp: Math.round(this.lanes(ps + 300, -1) * 10),
    };
  }

  /** Spawns traffic so the road around the player stays busy; recycles what fell out of the window. */
  fill(ps, initial = false) {
    const want = this.desired(ps);
    for (const dir of [1, -1]) {
      const pool = this.cars.filter((c) => !c.rival && c.dir === dir && c.active);
      let need = (dir > 0 ? want.our : want.opp) - pool.length;
      // too many for the lanes ahead (a freeway narrowing to the coast road): thin out what is out of sight
      if (need < -4)
        for (const c of pool) {
          if (need >= 0) break;
          if (c.s - ps > 380 || c.s - ps < -140) { c.active = false; need++; }
        }
      let tries = 0;
      while (need > 0 && tries++ < 40) {
        const s = initial ? ps + 170 + this.R() * 650 : dir > 0 ? (this.R() < 0.8 ? ps + 600 + this.R() * 180 : ps - 160 - this.R() * 40) : ps + 620 + this.R() * 200;
        if (s < 150 || s > this.course.length - 30) continue;
        const nl = this.lanes(s, dir);
        const kind = this.pickKind();
        const heavy = kind === "truck" || kind === "bus";
        // the heavy ones keep to the outside lane; the rest anywhere
        const lane = heavy ? nl - 1 : Math.floor(this.R() * nl);
        const q = this.course.atS(s, this.q);
        const d = this.course.laneD(q, lane, dir);
        // staggered: never two cars of the same direction side by side, so the lanes never close into a wall
        if (this.cars.some((c) => c.active && c.dir === dir && Math.abs(c.s - s) < (Math.abs(c.d - d) < 2.4 ? 30 : 16))) continue;
        const coast = q.kind === 0;
        const fast = nl - 1 - lane; // 0 for the outside lane, more toward the median
        let v0 = dir > 0 ? (coast ? 19 : 21) + (heavy ? -2 : 4.5 * fast) : coast ? 21 : 27;
        v0 *= 0.88 + this.R() * 0.26;
        const c = this.make(kind, s, dir, lane, v0 * (initial ? 1 : 0.95), PAINTS[Math.floor(this.R() * PAINTS.length)]);
        c.d = d;
        need--;
      }
    }
  }

  /** Every car's world pose, from (s, d). */
  pose(c) {
    const q = this.course.atS(c.s, this.q);
    c.x = q.cx + q.rx * c.d;
    c.z = q.cz + q.rz * c.d;
    c.y = q.y;
    const lean = -c.dir * Math.atan2(c.dd + c.vd, Math.max(4, c.v));
    c.yaw = Math.atan2(q.tx, q.tz) + (c.dir < 0 ? Math.PI : 0) + lean + c.yawOff;
    c.grade = q.grade * c.dir;
    c.roadYaw = Math.atan2(q.tx, q.tz);
    return c;
  }

  /** The nearest car ahead of `c` in its path (including the player, given as a pseudo-car), and the gap to it. */
  leader(c, player, rangeAhead = 200, laneD = c.d, width = c.W) {
    let best = null;
    let gap = rangeAhead;
    const consider = (o) => {
      if (o === c) return;
      const ahead = (o.s - c.s) * c.dir;
      if (ahead <= 0 || ahead > rangeAhead + o.L) return;
      if (Math.abs(o.d - laneD) > (o.W + width) / 2 + 0.35) return;
      const g = ahead - (o.L + c.L) / 2;
      if (g < gap) {
        gap = g;
        best = o;
      }
    };
    for (const o of this.cars) if (o.active) consider(o);
    if (player) consider(player);
    return { car: best, gap };
  }
  /** Room in a lane around s: free road ahead, and behind. */
  room(c, laneD, player) {
    let ahead = 200;
    let behind = 200;
    const look = (o) => {
      if (o === c || Math.abs(o.d - laneD) > (o.W + c.W) / 2 + 0.3) return;
      const rel = (o.s - c.s) * c.dir;
      const g = Math.abs(rel) - (o.L + c.L) / 2;
      if (rel >= 0) ahead = Math.min(ahead, g);
      else behind = Math.min(behind, g);
    };
    for (const o of this.cars) if (o.active) look(o);
    if (player) look(player);
    return { ahead, behind };
  }
  /** Is the oncoming lane clear far enough ahead to overtake in? (two-way stretches) */
  oncomingClear(c, laneD, dist) {
    for (const o of this.cars) {
      if (!o.active || o.dir === c.dir) continue;
      if (Math.abs(o.d - laneD) > 2.6) continue;
      const rel = (o.s - c.s) * c.dir;
      if (rel > -10 && rel < dist + o.v * (dist / Math.max(20, c.v))) return false;
    }
    return true;
  }

  update(dt, player, ps, racing) {
    const course = this.course;
    for (const c of this.cars) {
      if (!c.active) continue;
      if (c.wreck) {
        // a wreck is its own body now (crash.js): read where it lies; to the others it is a car stopped dead
        const rb = c.wreck.rb;
        const L = course.locate(rb.p.x, rb.p.z, rb.hint, this.q);
        c.s = L.s;
        c.d = L.d;
        c.v = 0;
        c.x = rb.p.x;
        c.z = rb.p.z;
        c.y = L.y;
        c.yaw = rb.yaw;
        if (!c.rival && (c.s - ps < -220 || c.s - ps > 900)) c.active = false;
        continue;
      }
      const q = course.atS(c.s, this.q);
      const nl = Math.max(1, Math.floor((c.dir > 0 ? q.nR : q.nL) + 0.02));
      c.think -= dt;

      if (c.rival) this.drive(c, dt, player, ps, racing, q);
      else {
        // merge before a lane ends
        const ahead = this.lanes(c.s + c.dir * 70, c.dir);
        if (c.lane >= ahead) c.lane = ahead - 1;
        if (c.lane >= nl && c.lane > 0) c.lane = nl - 1;
        const { car: lead, gap } = this.leader(c, player);
        // IDM
        const a = 1.6, b = 2.4, T = 1.3, s0 = 4;
        const dv = lead ? c.v - (lead.v ?? 0) : 0;
        const sStar = s0 + Math.max(0, c.v * T + (c.v * dv) / (2 * Math.sqrt(a * b)));
        let acc = a * (1 - Math.pow(c.v / Math.max(1, c.v0), 4) - (lead ? Math.pow(sStar / Math.max(0.5, gap), 2) : 0));
        acc = clamp(acc, -9, a);
        if (c.crash > 0) acc = -6;
        c.v = Math.max(0, c.v + acc * dt);
        // a lane change when held up
        if (c.think < 0 && c.crash <= 0) {
          c.think = 0.7 + this.R() * 0.8;
          if (lead && gap < 45 && (lead.v ?? 0) < c.v0 - 2.5) {
            for (const step of this.R() < 0.5 ? [-1, 1] : [1, -1]) {
              const ln = c.lane + step;
              if (ln < 0 || ln >= Math.min(nl, ahead)) continue;
              const rm = this.room(c, course.laneD(q, ln, c.dir), player);
              if (rm.ahead > gap + 12 && rm.ahead > 25 && rm.behind > 12 + c.v * 0.4) {
                c.lane = ln;
                break;
              }
            }
          } else if (c.lane < nl - 1 && this.R() < 0.35) {
            // keep right when there is room
            const rm = this.room(c, course.laneD(q, c.lane + 1, c.dir), player);
            if (rm.ahead > 60 && rm.behind > 30) c.lane++;
          }
        }
        const target = course.laneD(q, Math.min(c.lane, nl - 1), c.dir);
        c.dd = c.crash > 0 ? 0 : clamp((target - c.d) * 0.9, -1.5, 1.5);
      }

      // what a hit left behind: sideways slide and spin, settling
      c.d += (c.dd + c.vd) * dt;
      c.vd *= Math.exp(-2.2 * dt);
      c.yawRate += (-7 * c.yawOff - 2.6 * c.yawRate) * dt * (c.crash > 0 ? 0.15 : 1);
      c.yawRate *= Math.exp(-(c.crash > 0 ? 1.1 : 0.2) * dt);
      c.yawOff += c.yawRate * dt;
      if (c.crash > 0) c.crash -= dt;
      // the walls hold them too
      const w = course.walls(q);
      const hw = c.W / 2 + 0.1;
      if (c.d > w.right - hw) { c.d = w.right - hw; c.vd = Math.min(0, c.vd); }
      if (c.d < w.left + hw) { c.d = w.left + hw; c.vd = Math.max(0, c.vd); }
      if (w.median && c.dir > 0 && c.d < 0.32 + hw) { c.d = 0.32 + hw; c.vd = Math.max(0, c.vd); }
      if (w.median && c.dir < 0 && c.d > -0.32 - hw) { c.d = -0.32 - hw; c.vd = Math.min(0, c.vd); }

      c.s += c.dir * c.v * dt;
      if (c.rival && c.s > course.length - 20) { c.v = Math.max(0, c.v - 12 * dt); c.s = Math.min(c.s, course.length - 5); }
      // out of the window: recycled
      if (!c.rival && ((c.s - ps) * 1 < -220 || c.s - ps > 900 || c.s < 2 || c.s > course.length - 10)) c.active = false;
      this.pose(c);
    }
    this.cars = this.cars.filter((c) => c.active);
    this.fill(ps);
  }

  /** A rival's race: speed from the bends ahead, lane from the free road ahead, the oncoming lane when clear. */
  drive(c, dt, player, ps, racing, q) {
    const course = this.course;
    if (!racing) {
      c.v = 0;
      c.dd = 0;
      return;
    }
    const r = c.rival;
    // rubber band: they wait a little for a player left behind, and push when the player leads
    const lead = (c.s - ps) / 400;
    const rubber = clamp(1 - lead * 0.06, 0.9, 1.07);
    let vt = r.top * rubber;
    for (let ahead = 10; ahead < 160; ahead += 15) {
      const k = Math.abs(course.atS(c.s + ahead, this.q2).k);
      if (k > 1e-4) vt = Math.min(vt, Math.sqrt((1.02 * 9.81) / k) + ahead * 0.12);
    }
    // choose a lane now and then
    if (c.think < 0) {
      c.think = 0.35 + this.R() * 0.3;
      const nR = Math.max(1, Math.floor(q.nR + 0.02));
      const nL = Math.max(1, Math.floor(q.nL + 0.02));
      const opts = [];
      for (let ln = 0; ln < nR; ln++) opts.push(course.laneD(q, ln, 1));
      if (q.med < 0.5 && course.atS(c.s + 200, this.q2).med < 0.5) for (let ln = 0; ln < nL; ln++) opts.push(course.laneD(q, ln, -1));
      let best = c.rival.lineD || c.d;
      let bestScore = -1e9;
      for (const d of opts) {
        const rm = this.room(c, d, player);
        let score = Math.min(rm.ahead, 180) - Math.abs(d - c.d) * 2.2;
        if (d < 0 && q.med < 0.5) {
          score -= 25; // the oncoming lane is a last resort
          if (!this.oncomingClear(c, d, 220)) score -= 1000;
        }
        if (rm.behind < 4 && Math.abs(d - c.d) > 1) score -= 200;
        if (score > bestScore) { bestScore = score; best = d; }
      }
      c.rival.lineD = best;
    }
    const target = c.rival.lineD || c.d;
    const { car: ld, gap } = this.leader(c, player, 160);
    if (ld && gap < 70) {
      const vl = ld.v ?? 0;
      const safe = vl + Math.max(0, gap - 6) * 0.55;
      vt = Math.min(vt, safe);
    }
    const acc = c.v < vt ? 6.2 * (1 - (c.v / (r.top * 1.1)) ** 2) : -9;
    if (c.crash > 0) c.v = Math.max(0, c.v - 7 * dt);
    else c.v = clamp(c.v + acc * dt, 0, 75);
    c.dd = c.crash > 0 ? 0 : clamp((target - c.d) * 1.4, -3.6, 3.6);
  }

  /** Writes every car into the fleet renderer. */
  draw(fleet, camX, camZ) {
    const m = new THREE.Matrix4();
    const sm = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const qq = new THREE.Quaternion();
    const sc = new THREE.Vector3(1, 1, 1);
    const ssc = new THREE.Vector3();
    const e = new THREE.Euler(0, 0, 0, "YXZ");
    fleet.begin();
    for (const c of this.cars) {
      if (!c.active || c.wreck) continue;
      const dx = c.x - camX, dz = c.z - camZ;
      if (dx * dx + dz * dz > 1100 * 1100) continue;
      e.set(-Math.atan(c.grade ?? 0), c.yaw, 0);
      qq.setFromEuler(e);
      p.set(c.x, c.y, c.z);
      m.compose(p, qq, sc);
      p.y += 0.04;
      ssc.set(c.W * 1.25, 1, c.L * 1.12);
      e.set(0, c.yaw, 0);
      qq.setFromEuler(e);
      sm.compose(p, qq, ssc);
      fleet.put(c.kind, m, c.paint, sm);
    }
  }
}
export { STEP, LANE };
