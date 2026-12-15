// Costanera: the driving. A two-axle (bicycle) car with real tyres: slip angles into a Pacejka-style curve that peaks
// and falls off, load moving between the axles as it brakes and accelerates, a friction circle on each axle (so power
// at the rear takes grip from the side: the tail steps out), an engine with a torque curve and six gears, drag,
// rolling resistance and the hills. A light hand helps: steering lock narrows with speed, and the front wheels lean
// toward a slide the way a driver catches one. Collisions are impulses between boxes, so a bump can spin you.
//
// Frames: forward f = (sin yaw, cos yaw), left l = (cos yaw, −sin yaw) in (x, z). vx forward, vl to the left,
// r the yaw rate (positive turns left, as yaw grows). Steering input is −1 (left) … 1 (right).

const G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** The tyre: sin(C·atan(B·α)); peaks near 7–8° and keeps about three quarters past it. The rears are stiffer and a
 * touch grippier (wider), so the car understeers gently at speed and only lets its tail go under power or a lift. */
const C_T = 1.45;
const tyreF = (a) => Math.sin(C_T * Math.atan(13 * a));
const tyreR = (a) => Math.sin(C_T * Math.atan(16.5 * a));
const REAR_GRIP = 1.07;

export const CAR = {
  mass: 1150,
  a: 1.22, // CG to front axle
  b: 1.31, // CG to rear axle
  h: 0.48, // CG height
  Iz: 1650,
  mu: 1.18,
  rw: 0.31,
  idle: 950,
  redline: 8200,
  shiftUp: 7700,
  shiftDown: 3900,
  gears: [3.35, 2.12, 1.56, 1.22, 0.98, 0.8],
  final: 4.05,
  eff: 0.88,
  brake: 1.15, // g of brake force at the pedal's end
  bias: 0.7, // front share of the brakes
  cd: 0.42, // ½ρ·Cd·A
  roll: 0.012,
  L: 3.74,
  W: 1.74,
};

/** Engine torque (N·m) at rpm: a rev-happy four, strongest at 6000. */
function torque(rpm) {
  const x = rpm / 1000;
  return 175 + 22 * x + 6 * x * x - 0.92 * x * x * x; // ~228 at 2k, ~286 at 6k, ~250 at 8k
}

export class Car {
  constructor(spec = CAR) {
    this.c = spec;
    this.reset(0, 0, 0);
  }
  reset(x, z, yaw, speed = 0) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = speed;
    this.vl = 0;
    this.r = 0;
    this.delta = 0;
    this.gear = 1;
    this.rpm = this.c.idle;
    this.shiftT = 0;
    this.ax = 0;
    this.al = 0;
    this.spin = 0; // wheel angle, for drawing
    this.slipR = 0; // how hard the rear tyres are sliding, 0..1+
    this.slipF = 0;
    this.reverse = false;
    this.stopT = 0;
    this.throttle = 0;
  }
  get speed() {
    return Math.hypot(this.vx, this.vl);
  }
  /** World velocity. */
  vel(out = { x: 0, z: 0 }) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    out.x = this.vx * s + this.vl * c;
    out.z = this.vx * c - this.vl * s;
    return out;
  }
  /** Add a world-space velocity change and a yaw-rate change (from a collision). */
  kick(dvx, dvz, dr) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    this.vx += dvx * s + dvz * c;
    this.vl += dvx * c - dvz * s;
    this.r += dr;
  }

  step(dt, input, grade = 0, assist = 0.55) {
    const c = this.c;
    const m = c.mass;
    const L = c.a + c.b;
    const v = this.vx;
    const sp = Math.abs(v);
    // the car's whole speed: sliding sideways, vx can be near nothing while the car still moves fast (Marcos, 15 Dec:
    // "it locks the brakes and keeps turning": a spin let the held brake find reverse at 90°, and the car kept going)
    const vAll = Math.hypot(v, this.vl);

    // pedals: gas drives, brake brakes; stopped, the brake held down backs up
    let gas = input.gas;
    let brake = input.brake;
    // a stop is a stop: reverse comes only after the brake has held the car still for a beat
    if (vAll < 0.6 && brake > 0.2 && gas < 0.1) this.stopT += dt;
    else if (!this.reverse) this.stopT = 0;
    if (this.stopT > 0.45) this.reverse = true;
    if (gas > 0.1 && v > -0.6) {
      this.reverse = false;
      this.stopT = 0;
    }
    let drive = 0;
    let brakeF = 0;
    if (this.reverse) {
      drive = -brake * 3600 * (v > -9 ? 1 : 0);
      brakeF = gas * c.brake * m * G;
    } else {
      brakeF = brake * c.brake * m * G;
      if (v < -0.5) brakeF += gas * c.brake * m * G;
      else {
        // the engine through the gearbox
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
        drive = gas * cut * (torque(rpm) * ratio * c.eff) / c.rw;
      }
    }
    if (this.reverse) this.rpm = c.idle + Math.abs(v) * 260;
    this.throttle += ((this.reverse ? brake : gas) - this.throttle) * Math.min(1, dt * 10);

    // load on each axle, moved by the last step's acceleration
    const dFz = (m * this.ax * c.h) / L;
    const Fzf = Math.max(0.25 * m * G, (m * G * c.b) / L - dFz);
    const Fzr = Math.max(0.25 * m * G, (m * G * c.a) / L + dFz);

    // steering: lock narrows with speed; the wheels lean into a slide (countersteer) as much as `assist` allows
    const lock = 0.58 / (1 + sp / 15) + 0.045;
    // only a real slide gets help: a car cornering hard carries a few degrees of body slip on its own
    const beta = sp > 4 ? Math.atan2(this.vl, Math.abs(v)) : 0;
    const slide = Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.07);
    const want = clamp(-input.steer * lock + assist * 0.8 * slide * (v >= 0 ? 1 : -1), -0.62, 0.62);
    const rate = 3.2 + (1 - Math.min(1, sp / 40)) * 3; // rad/s
    this.delta += clamp(want - this.delta, -rate * dt, rate * dt);
    const d = this.delta;

    // the tyre's limit on each axle
    const dir = v >= 0 ? 1 : -1;
    const capF = c.mu * Fzf;
    const capR = c.mu * REAR_GRIP * Fzr;
    // the side force each axle's slip angle asks for, before the brakes and the engine take their share
    let yF = 0, yR = 0;
    if (vAll > 0.4) {
      const af = Math.atan2(this.vl + c.a * this.r, sp) - d * dir;
      const ar = Math.atan2(this.vl - c.b * this.r, sp);
      yF = tyreF(af);
      yR = tyreR(ar);
      this.slipF = Math.abs(af) / 0.14;
      this.slipR = Math.abs(ar) / 0.14;
    } else {
      this.slipF = this.slipR = 0;
    }
    // the brakes, with ABS: each axle brakes only with the grip its corner leaves over, never past the lock, so a
    // braking car still steers and its tail stays behind it. The rears get less (the axle the stop unloads), as a real
    // car's brake balance does; ABS still pulls a third of the grip when cornering flat out
    const moving = sp > 0.05 ? 1 : 0;
    const absF = Math.max(0.35, Math.sqrt(Math.max(0, 1 - yF * yF))) * 0.96;
    const absR = Math.max(0.25, Math.sqrt(Math.max(0, 1 - yR * yR))) * 0.75;
    let Fxf = -dir * moving * Math.min(brakeF * c.bias, capF * absF);
    let Fxr = -dir * moving * Math.min(brakeF * (1 - c.bias), capR * absR);
    // the engine at the rear takes grip from the side first (power oversteer); a little traction control keeps a sliver
    Fxr = clamp(Fxr + drive, -capR * 0.97, capR * 0.97);

    // side forces, inside what each axle's friction circle leaves
    const Fyf = -yF * Math.sqrt(Math.max(0, capF * capF - Fxf * Fxf));
    const Fyr = -yR * Math.sqrt(Math.max(0, capR * capR - Fxr * Fxr));
    if (Math.abs(Fxr) / capR > 0.95 && sp < 25 && drive > 0) this.slipR = Math.max(this.slipR, 1.2);

    const cosd = Math.cos(d), sind = Math.sin(d);
    const drag = c.cd * v * Math.abs(v) + (sp > 0.1 ? c.roll * m * G * dir : 0);
    const Fx = Fxr + Fxf * cosd - Fyf * sind - drag - m * G * grade;
    const Fl = Fyr + Fyf * cosd + Fxf * sind;
    const Mz = c.a * (Fyf * cosd + Fxf * sind) - c.b * Fyr;

    this.ax = Fx / m;
    this.al = Fl / m;
    this.vx += (this.ax + this.r * this.vl) * dt;
    this.vl += (this.al - this.r * this.vx) * dt;
    this.r += (Mz / c.Iz) * dt;

    // walking pace: the car follows its wheels, no tyre maths to jitter about
    const slow = clamp(1 - vAll / 3.5, 0, 1);
    if (slow > 0) {
      const rk = (this.vx * Math.tan(d)) / L;
      this.r += (rk - this.r) * slow * Math.min(1, dt * 14);
      this.vl *= 1 - slow * Math.min(1, dt * 10);
    }
    // a car resting on the brake stays put
    if (vAll < 0.15 && gas < 0.05 && !(this.reverse && brake > 0.05)) {
      this.vx *= 0.8;
      this.vl *= 0.8;
    }
    // stability control on the brakes: a stop that starts to rotate the car further than its wheels point gets that
    // extra rotation taken back, as a real car's ESC brakes one corner to do. Only on the brake pedal, so a slide made
    // with the gas or a lift stays the driver's
    if (brake > 0.05 && !this.reverse && vAll > 5) {
      const rMax = (c.mu * G) / vAll;
      const rk = clamp((this.vx * Math.tan(d)) / L, -rMax, rMax);
      const over = this.r - rk;
      // only the rotation past what the wheels ask, in either direction
      if (Math.sign(over) === Math.sign(this.r) || Math.sign(rk) !== Math.sign(this.r)) this.r -= over * Math.min(1, dt * brake * (2 + assist * 10));
      this.vl *= 1 - Math.min(1, dt * brake * assist * 1.6);
    }
    // a whisper of yaw damping keeps spins from going on forever
    this.r *= 1 - Math.min(0.5, dt * (0.25 + assist * 0.45));

    this.yaw += this.r * dt;
    const s = Math.sin(this.yaw), co = Math.cos(this.yaw);
    this.x += (this.vx * s + this.vl * co) * dt;
    this.z += (this.vx * co - this.vl * s) * dt;
    this.spin += (this.vx / c.rw) * dt;
  }
}

// ——— boxes hitting boxes ———————————————————————————————————————————————————————————————————————————————

/** A car as a box on the ground: centre, yaw, half length, half width. */
export function box2(x, z, yaw, hl, hw, out = {}) {
  out.x = x;
  out.z = z;
  out.fx = Math.sin(yaw);
  out.fz = Math.cos(yaw);
  out.lx = Math.cos(yaw);
  out.lz = -Math.sin(yaw);
  out.hl = hl;
  out.hw = hw;
  return out;
}
const rad = (b, nx, nz) => b.hl * Math.abs(b.fx * nx + b.fz * nz) + b.hw * Math.abs(b.lx * nx + b.lz * nz);

/** Separating axes: null, or the push for A out of B (n points from B to A), how deep, and where they touch. */
export function overlap(A, B, out = {}) {
  const dx = A.x - B.x, dz = A.z - B.z;
  let best = Infinity;
  for (const [nx, nz] of [[A.fx, A.fz], [A.lx, A.lz], [B.fx, B.fz], [B.lx, B.lz]]) {
    const dist = dx * nx + dz * nz;
    const o = rad(A, nx, nz) + rad(B, nx, nz) - Math.abs(dist);
    if (o <= 0) return null;
    if (o < best) {
      best = o;
      const s = dist >= 0 ? 1 : -1;
      out.nx = nx * s;
      out.nz = nz * s;
    }
  }
  out.depth = best;
  // where they touch: halfway between A's deepest point into B and B's into A
  const sup = (b, nx, nz) => {
    const sf = b.fx * nx + b.fz * nz >= 0 ? 1 : -1;
    const sl = b.lx * nx + b.lz * nz >= 0 ? 1 : -1;
    return [b.x + sf * b.hl * b.fx + sl * b.hw * b.lx, b.z + sf * b.hl * b.fz + sl * b.hw * b.lz];
  };
  const [ax, az] = sup(A, -out.nx, -out.nz);
  const [bx, bz] = sup(B, out.nx, out.nz);
  out.px = (ax + bx) / 2;
  out.pz = (az + bz) / 2;
  return out;
}

/**
 * The impulse between two bodies touching at p with normal n (from B to A). Each body: { x, z, vx, vz, w, m, I },
 * world velocity and yaw rate (positive left). Returns { j, jt, dvA, dwA, dvB, dwB } to apply. e: bounce, mu: rub.
 */
export function impulse(A, B, p, n, e = 0.25, mu = 0.35) {
  // a point at offset (rx, rz) on a body turning at w moves at w·(rz, −rx)
  const rAx = p.x - A.x, rAz = p.z - A.z;
  const rBx = p.x - B.x, rBz = p.z - B.z;
  const vAx = A.vx + A.w * rAz, vAz = A.vz - A.w * rAx;
  const vBx = B.vx + B.w * rBz, vBz = B.vz - B.w * rBx;
  const rvx = vAx - vBx, rvz = vAz - vBz;
  const vn = rvx * n.x + rvz * n.z;
  const out = { j: 0, jt: 0, dvAx: 0, dvAz: 0, dwA: 0, dvBx: 0, dvBz: 0, dwB: 0, vn };
  if (vn >= 0) return out;
  const cA = rAz * n.x - rAx * n.z;
  const cB = rBz * n.x - rBx * n.z;
  const iA = A.m ? 1 / A.m : 0, iB = B.m ? 1 / B.m : 0;
  const jA = A.I ? 1 / A.I : 0, jB = B.I ? 1 / B.I : 0;
  const j = (-(1 + e) * vn) / (iA + iB + cA * cA * jA + cB * cB * jB);
  // rubbing along the contact
  const tx = -n.z, tz = n.x;
  const vt = rvx * tx + rvz * tz;
  const tA = rAz * tx - rAx * tz;
  const tB = rBz * tx - rBx * tz;
  let jt = -vt / (iA + iB + tA * tA * jA + tB * tB * jB);
  jt = clamp(jt, -mu * j, mu * j);
  out.j = j;
  out.jt = jt;
  const Px = j * n.x + jt * tx, Pz = j * n.z + jt * tz;
  out.dvAx = Px * iA;
  out.dvAz = Pz * iA;
  out.dwA = (cA * j + tA * jt) * jA;
  out.dvBx = -Px * iB;
  out.dvBz = -Pz * iB;
  out.dwB = -(cB * j + tB * jt) * jB;
  return out;
}
