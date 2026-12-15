// Costanera: tyre smoke, drawn the way the Campo Formio fog is drawn and moved the way The Cubes' puzzle explodes.
//
// Drawing (the fog engine's rule, one rule for every ball). A puff is a heap of balls. Each ball is a disc that faces
// the camera, with a ring of ink one screen pixel wide around it, and the ring is written at the ball's own depth.
// So, with no sorting at all, the heap's outline is the outer edge of its balls on every side, an inner line falls
// wherever a nearer ball stands in front of a farther one, and a ball behind another hides its own ring there. Inside,
// each ball is shaded as a sphere lit by the sun, in three flat tones with a dithered seam between them: the shade
// falls on the side turned from the light. It leaves by an ordered dither, pixel by pixel, never by a fade.
//
// Motion (the cube's explosion). A puff is born as a knot at the tyre and bursts open on a spring: every ball flies
// out from the core along its own direction, a touch past and back (stiffness 90, damping 13, as the puzzle's pieces
// do), while the heap drifts on what the car gave it, slows in the air and rises.
import * as THREE from "three";

const MAX_BANKS = 64;
const MAX_BALLS = 6;
const N = MAX_BANKS * MAX_BALLS;

// tones, linear: the lit top a warm white, the middle a cool grey, the shade a slate, the ink near black
const TONES = {
  tyre: { hi: [0.93, 0.9, 0.84], mid: [0.5, 0.53, 0.6], lo: [0.2, 0.23, 0.31], ink: [0.035, 0.04, 0.07] },
  dust: { hi: [0.78, 0.6, 0.38], mid: [0.44, 0.3, 0.17], lo: [0.2, 0.12, 0.07], ink: [0.04, 0.025, 0.015] },
  soot: { hi: [0.36, 0.35, 0.36], mid: [0.15, 0.15, 0.17], lo: [0.05, 0.05, 0.065], ink: [0.008, 0.008, 0.012] },
};

export class Smoke {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.ctr = new Float32Array(N * 3);
    this.rad = new Float32Array(N);
    this.gone = new Float32Array(N);
    this.tone = new Float32Array(N);
    g.setAttribute("ctr", new THREE.InstancedBufferAttribute(this.ctr, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("rad", new THREE.InstancedBufferAttribute(this.rad, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("gone", new THREE.InstancedBufferAttribute(this.gone, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("tone", new THREE.InstancedBufferAttribute(this.tone, 1).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    this.geo = g;
    const v3 = (a) => new THREE.Vector3(...a);
    const U = {
      pxK: { value: 0.004 }, // world size of one screen pixel at one metre
      ringPx: { value: 1 },
      lightV: { value: new THREE.Vector3(0, 1, 0) },
    };
    for (const [k, t] of Object.entries(TONES)) for (const n of ["hi", "mid", "lo", "ink"]) U[k + n] = { value: v3(t[n]) };
    this.mat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: /* glsl */ `
        attribute vec3 ctr; attribute float rad; attribute float gone; attribute float tone;
        uniform float pxK; uniform float ringPx;
        varying vec2 vQ; varying float vEdge; varying float vGone; varying float vTone;
        void main(){
          vec4 mv = modelViewMatrix * vec4(ctr, 1.);
          float ring = pxK * -mv.z * ringPx;            // one screen pixel, in metres at this depth
          float R = rad + ring;
          vQ = position.xy * R / rad;                    // 1.0 at the ball's own edge, past it the ink
          vEdge = R / rad;
          vGone = max(gone, smoothstep(8., 4.5, -mv.z));   // a heap at the lens leaves, so it never fills the screen
          vTone = tone;
          mv.xy += position.xy * R;
          mv.z += rad * 0.7;                             // the disc stands at the ball's front, so the road cannot cut it
          gl_Position = projectionMatrix * mv;
          if (rad <= 0.) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 lightV;
        uniform vec3 tyrehi; uniform vec3 tyremid; uniform vec3 tyrelo; uniform vec3 tyreink;
        uniform vec3 dusthi; uniform vec3 dustmid; uniform vec3 dustlo; uniform vec3 dustink;
        uniform vec3 soothi; uniform vec3 sootmid; uniform vec3 sootlo; uniform vec3 sootink;
        varying vec2 vQ; varying float vEdge; varying float vGone; varying float vTone;
        float bayer(vec2 p){
          vec2 q = mod(floor(p), 4.);
          // 4x4 ordered matrix, built from the 2x2 one
          vec2 h = floor(q / 2.); vec2 l = mod(q, 2.);
          float b2l = l.x * 2. + l.y * 3. - 4. * l.x * l.y;  // 0 2 3 1
          float b2h = h.x * 2. + h.y * 3. - 4. * h.x * h.y;
          return (b2l * 4. + b2h + .5) / 16.;
        }
        void main(){
          float r = length(vQ);
          if (r > vEdge) discard;
          float th = bayer(gl_FragCoord.xy);
          if (th < vGone) discard;                        // leaving, pixel by pixel
          vec3 hi, mid, lo, ink;
          if (vTone < .5) { hi = tyrehi; mid = tyremid; lo = tyrelo; ink = tyreink; }
          else if (vTone < 1.5) { hi = dusthi; mid = dustmid; lo = dustlo; ink = dustink; }
          else { hi = soothi; mid = sootmid; lo = sootlo; ink = sootink; }
          if (r > 1.) { gl_FragColor = vec4(ink, 1.); return; }
          vec3 n = vec3(vQ, sqrt(max(0., 1. - r * r)));
          float lam = dot(n, lightV) + (th - .5) * .22;   // the dither seams the tones together
          vec3 c = lam > .52 ? hi : lam > .02 ? mid : lo;
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.banks = [];
    for (let i = 0; i < MAX_BANKS; i++) this.banks.push({ live: false, balls: [] });
    this.k = 0;
    this.sunW = new THREE.Vector3(-0.35, 1, -0.45).normalize();
    this.key = new THREE.Vector3(-0.6, 0.72, 0.34).normalize();
  }

  /**
   * A puff at (x,y,z), carried by (vx,vy,vz). size: the heap's radius when open, in metres. n: balls in the heap.
   * kick: how hard it bursts (the spring's start). tone: tyre, dust or soot.
   */
  puff(x, y, z, vx, vy, vz, size = 0.45, n = 4, life = 1.1, kick = 7, tone = "tyre", spread = 1) {
    const b = this.banks[this.k];
    this.k = (this.k + 1) % MAX_BANKS;
    b.live = true;
    b.x = x; b.y = y; b.z = z;
    b.vx = vx; b.vy = vy; b.vz = vz;
    b.age = 0;
    b.life = life;
    b.ex = 0;
    b.exV = kick; // the burst: starts already flying open, overshoots, settles
    b.size = size;
    b.spread = spread;
    b.tone = tone === "dust" ? 1 : tone === "soot" ? 2 : 0;
    b.balls.length = 0;
    n = Math.min(MAX_BALLS, n);
    for (let i = 0; i < n; i++) {
      // each ball its own direction out of the core, flattened (a heap lies along the road) and lifted a little
      const a = (i / n) * Math.PI * 2 + Math.random() * 1.2;
      const up = 0.15 + Math.random() * 0.55;
      const out = i === 0 ? 0.15 : 0.7 + Math.random() * 0.45;
      b.balls.push({
        dx: Math.cos(a) * out,
        dy: up * out + (i === 0 ? 0.3 : 0),
        dz: Math.sin(a) * out,
        r: (i === 0 ? 1 : 0.55 + Math.random() * 0.4) * size,
        late: Math.random() * 0.25, // the small ones grow on a little after
      });
    }
  }

  update(dt, camera, pxK, ringPx = 1) {
    const U = this.mat.uniforms;
    U.pxK.value = pxK;
    U.ringPx.value = ringPx;
    // the sun stands behind the chase camera, which would light every ball full face; a sprite artist keys smoke from
    // high on the left instead, so the shade always reads, low on the right. The sun leans it a little.
    U.lightV.value.copy(this.sunW).transformDirection(camera.matrixWorldInverse).multiplyScalar(0.35).add(this.key).normalize();
    let m = 0;
    for (const b of this.banks) {
      if (!b.live) continue;
      b.age += dt;
      const t = b.age / b.life;
      if (t >= 1) { b.live = false; continue; }
      // the explosion's spring (The Cubes: P.exV += ((P.exT − P.ex)·90 − P.exV·13)·dt)
      const steps = Math.ceil(dt / 0.008), h = dt / steps;
      for (let s = 0; s < steps; s++) { b.exV += ((1 - b.ex) * 90 - b.exV * 13) * h; b.ex += b.exV * h; }
      // carried, slowed by the air, rising
      const drag = Math.exp(-2.6 * dt);
      b.vx *= drag; b.vz *= drag; b.vy = b.vy * Math.exp(-1.6 * dt) + 0.35 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const grow = 1 + t * 1.6;
      const open = Math.max(0, b.ex) * b.size * b.spread * (1.2 + t * 1.2);
      const gone = t < 0.45 ? 0 : ((t - 0.45) / 0.55) ** 1.4;
      for (const ball of b.balls) {
        const k = Math.min(1, Math.max(0, (b.age - ball.late * 0.25) / 0.12)); // the late ones swell in
        this.ctr[m * 3] = b.x + ball.dx * open;
        this.ctr[m * 3 + 1] = b.y + ball.dy * open + ball.r * 0.3;
        this.ctr[m * 3 + 2] = b.z + ball.dz * open;
        this.rad[m] = ball.r * grow * (0.35 + 0.65 * Math.min(1.08, Math.max(0, b.ex))) * k * (1 - 0.55 * gone); // shrinking as it goes
        this.gone[m] = gone;
        this.tone[m] = b.tone;
        m++;
      }
    }
    this.geo.instanceCount = m;
    if (m) for (const a of ["ctr", "rad", "gone", "tone"]) this.geo.attributes[a].needsUpdate = true;
  }

  clear() {
    for (const b of this.banks) b.live = false;
    this.geo.instanceCount = 0;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
