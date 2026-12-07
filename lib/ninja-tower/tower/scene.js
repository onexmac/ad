// The tower as a real 3D shaft, built in code from a small kit of boxes and pipes, streamed in vertical segments as
// the camera climbs, so it never ends. It is drawn at the game's own pixel size and every frame goes through the
// pixelizer (pixelizer.js): this file only decides shapes, values and lights, never colours.
//
// Units: one unit is one screen pixel on the play plane (z = 0), where the ninja and the pikes live. The camera looks
// straight down -z with its lens shifted, so the vanishing point sits near the top of the screen: the walls' depth
// recedes toward the light at the top of the shaft (frame 7), verticals stay vertical, and the play plane maps to the
// screen 1:1 (the 2D game keeps its rules: the inner wall faces cross z = 0 at x = ±INNER).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const SEG = 240;            // height of one streamed segment
const DEEP = 2600;                 // how far back the canyon runs
const EMIT = { none: 0, signal: 1, window: 2, lantern: 3 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Every solid carries two numbers per vertex: its base value (how dark its surface is, 0..1) and an emissive id.
function tag(geo, base, emit = 0) {
  const n = geo.attributes.position.count;
  geo.setAttribute("aBase", new THREE.BufferAttribute(new Float32Array(n).fill(base), 1));
  geo.setAttribute("aEmit", new THREE.BufferAttribute(new Float32Array(n).fill(emit), 1));
  if (!geo.index) return geo;
  return geo;
}
// A box by its extents: x0..x1, y0..y1, z0..z1.
function box(x0, x1, y0, y1, z0, z1, base, emit) {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return tag(g, base, emit);
}
function pipe(x, z, y0, y1, r, base) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, 6, 1);
  g.translate(x, (y0 + y1) / 2, z);
  return tag(g, base, 0);
}

const VERT = /* glsl */ `
  attribute float aBase; attribute float aEmit;
  varying vec3 vN; varying float vZ; varying float vBase; varying float vEmit; varying float vX;
  void main() {
    vN = normal; vBase = aBase; vEmit = aEmit; vX = position.x;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vZ = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

// The sky's value at a screen position: a bright slit up the middle, brightest at the top (shared with the fog, so
// distance dissolves into the light behind it).
const SKY = /* glsl */ `
  uniform vec2 uRes; uniform float uSlit; uniform float uFogNear; uniform float uFogFar;
  float skyV(vec2 uv) {
    float col = 1.0 - smoothstep(0.0, uSlit, abs(uv.x - 0.5));
    float up = smoothstep(-0.2, 1.0, uv.y);
    return 0.5 + 0.2 * up + 0.3 * col * (0.4 + 0.6 * up);
  }`;

const FRAG = /* glsl */ `
  ${SKY}
  uniform vec3 uL;
  varying vec3 vN; varying float vZ; varying float vBase; varying float vEmit; varying float vX;
  void main() {
    vec3 n = normalize(vN);
    // faces that turn toward the open middle of the shaft catch its light
    float slit = max(dot(n, normalize(vec3(-sign(vX), 0.0, -0.4))), 0.0);
    // light in steps: a hemisphere from the sky above and one key from the slit, banded to four levels
    float key = max(dot(n, uL), 0.0);
    float hemi = 0.5 + 0.5 * n.y;
    float shade = floor((0.35 * hemi + 0.8 * key + 0.3 * slit) * 4.0 + 0.5) / 4.0;
    float v = vBase * (0.55 + shade);
    // distance in flat bands that step toward the sky's own value behind them
    vec2 uv = gl_FragCoord.xy / uRes;
    float t = clamp((vZ - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
    t = floor(pow(t, 0.75) * 6.0) / 6.0;
    v = mix(v, skyV(uv) * 0.9, t);
    float e = vEmit > 0.5 && t < 0.72 ? vEmit : 0.0;
    gl_FragColor = vec4(v, e / 4.0, 0.0, 1.0);
  }`;

const SKY_FRAG = /* glsl */ `
  ${SKY}
  void main() { vec2 uv = gl_FragCoord.xy / uRes; gl_FragColor = vec4(skyV(uv), 0.0, 1.0, 1.0); }`;

export function makeTower({ W, H, D = 620, INNER = 100 }) {
  const scene = new THREE.Scene();
  const uniforms = {
    uRes: { value: new THREE.Vector2(W, H) },
    uSlit: { value: 0.16 },
    uFogNear: { value: D + 60 },
    uFogFar: { value: D + DEEP * 1.05 },
    uL: { value: new THREE.Vector3(0, 1, -0.75).normalize() },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });

  // the sky: a quad behind everything, drawn in screen space
  const skyMat = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.9999, 1.0); }",
    fragmentShader: SKY_FRAG,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  // ---- the kit: one segment of the shaft ----
  function buildSegment(i) {
    const r = rng(i * 7919 + 17), parts = [];
    const y0 = i * SEG, y1 = y0 + SEG;
    const R = (a, b) => a + (b - a) * r();
    if (i < 0) return null;
    if (i === 0) {
      // the floor of the tower: a wet ledge across the bottom
      parts.push(box(-900, 900, -400, 0, -DEEP, D - 40, 0.09));
      parts.push(box(-INNER, INNER, -2, 0, -260, 30, 0.3));
    }
    for (const s of [-1, 1]) {
      // the play walls: a slab whose inner face crosses the play plane at x = s*INNER
      const xi = s * INNER, xo = s * 900;
      parts.push(box(Math.min(xi, xo), Math.max(xi, xo), y0, y1, -70, D - 60, 0.12));
      // panels on the inner face: insets and plates, never more than 3 px into the shaft near the play plane
      let y = y0;
      while (y < y1) {
        const h = Math.min(y1 - y, Math.round(R(36, 120)));
        const plate = r() < 0.55;
        const d = plate ? R(1, 3) : -R(2, 4);
        const zA = -70, zB = R(80, D - 80);
        parts.push(box(xi - s * d, xi + s * 0.01, y + 2, y + h - 1, zA, zB, R(0.1, 0.2)));
        // a seam: a dark groove between panels
        parts.push(box(xi - s * 0.5, xi + s * 2, y, y + 1.5, zA, D - 60, 0.07));
        if (r() < 0.22) {
          // a grille: slats
          const gz = R(-40, 60), gy = y + R(8, Math.max(10, h - 24));
          for (let k = 0; k < 5; k++) parts.push(box(xi - s * 2, xi + s * 0.2, gy + k * 3, gy + k * 3 + 1.5, gz, gz + 26, 0.32));
        }
        if (r() < 0.12) parts.push(box(xi - s * 1.5, xi, y + h * 0.4, y + h * 0.4 + 7, R(-50, -20), R(-14, -8), 0.5, EMIT.window));
        if (r() < 0.3) { const yy = y + R(4, h - 4), zz = R(-60, 120); parts.push(box(xi - s * 1.2, xi, yy, yy + 1.4, zz, zz + 1.6, 0.5, EMIT.signal)); }
        y += h;
      }
      // a pipe running up the wall, behind the play plane
      if (r() < 0.6) { const pz = R(-60, -26), pr = R(2, 4); parts.push(pipe(xi - s * pr, pz, y0, y1, pr, R(0.22, 0.34))); }
      // ---- the canyon behind: buildings stepping back toward the light ----
      let z = -70;
      while (z > -DEEP) {
        // the canyon opens as it recedes, so the slit of sky stays wide at the far end (frame 7)
        const len = R(140, 420), x = s * (INNER + 0.035 * -z + R(-34, 22));
        const xo2 = s * (INNER + 900);
        parts.push(box(Math.min(x, xo2), Math.max(x, xo2), y0, y1, z - len, z, R(0.18, 0.34)));
        // a ledge or a balcony slab that catches the light from above
        if (r() < 0.5) { const ly = y0 + R(10, SEG - 10); parts.push(box(x - s * R(4, 14), x + s * 2, ly, ly + R(2, 5), z - len * R(0.3, 0.9), z, R(0.3, 0.45))); }
        if (r() < 0.35) { const yy = y0 + R(10, SEG - 10), zz = z - R(10, len - 10); parts.push(box(x - s * 1, x, yy, yy + 2, zz, zz + 3, 0.5, EMIT.signal)); }
        if (r() < 0.25) { const pr = R(4, 9); parts.push(pipe(x - s * pr, z - R(20, len - 20), y0, y1, pr, R(0.2, 0.36))); }
        z -= len;
      }
    }
    // at most one crossing per segment: a cable pair or a thin bridge, always behind the play plane
    if (r() < 0.55) {
      const zc = -R(60, 700), yc = y0 + R(20, SEG - 20), w = INNER + 60 + 0.035 * -zc;
      if (r() < 0.5) parts.push(box(-w, w, yc, yc + R(3, 5), zc - 6, zc, 0.12));
      else for (let k = 0; k < 2; k++) {
        const sag = R(10, 26), N = 12;
        for (let j = 0; j < N; j++) {
          const xa = -w + (2 * w * j) / N, xb = -w + (2 * w * (j + 1)) / N;
          const ya = yc + k * 6 - sag * (1 - ((2 * j) / N - 1) ** 2), yb = yc + k * 6 - sag * (1 - ((2 * (j + 1)) / N - 1) ** 2);
          parts.push(box(xa, xb + 0.5, Math.min(ya, yb), Math.max(ya, yb) + 1.4, zc - 1.5 - k * 8, zc - k * 8, 0.08));
        }
      }
    }
    // the far city at the end of the canyon: tall pale slabs in the slit
    // each one a column that runs the whole height, stepping in and out a little per segment
    for (let k = 0; k < 5; k++) {
      const c = rng(k * 977 + 3), cx = -160 + 320 * c(), cw = 24 + 56 * c(), zf = -DEEP * (0.75 + 0.1 * k);
      const w2 = cw / 2 + R(-6, 6);
      parts.push(box(cx - w2, cx + w2, y0, y1, zf - 60, zf, 0.2 + 0.2 * c()));
    }
    const geo = mergeGeometries(parts.map((p) => p.toNonIndexed ? p.toNonIndexed() : p), false);
    parts.forEach((p) => p.dispose());
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return mesh;
  }

  const live = new Map();
  function stream(camBottom) {
    const lo = Math.floor((camBottom - SEG) / SEG), hi = Math.floor((camBottom + H * 3) / SEG);
    for (let i = lo; i <= hi; i++) if (!live.has(i)) { const m = buildSegment(i); live.set(i, m); if (m) scene.add(m); }
    for (const [i, m] of live) if (i < lo || i > hi) { if (m) { scene.remove(m); m.geometry.dispose(); } live.delete(i); }
  }

  // the camera: looking down -z from distance D, its lens shifted so the vanishing point sits at vp (0 bottom, 1 top)
  const camera = new THREE.Camera();
  let vp = 0.94;
  const near = 20, far = D + DEEP * 1.2;
  function frame(bottomY, rows = H) {
    const s = near / D;
    camera.projectionMatrix.makePerspective(-W / 2 * s, W / 2 * s, (rows - vp * H) * s, -vp * H * s, near, far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.position.set(0, bottomY + vp * H, D);
    camera.updateMatrixWorld(true);
    stream(bottomY);
  }

  return {
    scene, camera, frame, near, far, uniforms,
    setVp(v) { vp = v; }, get vp() { return vp; },
    dispose() { for (const [, m] of live) if (m) m.geometry.dispose(); mat.dispose(); skyMat.dispose(); },
  };
}
