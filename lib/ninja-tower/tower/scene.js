// The tower as a real 3D shaft, built in code from a small kit of boxes, pipes and rocks, streamed as the camera
// climbs, so it never ends. It is drawn at the game's own pixel size and every frame goes through the pixelizer
// (pixelizer.js): this file decides shapes, values, texture and light, never colours.
//
// The camera looks up the shaft: tilted back, its horizon sits at the bottom of the screen, so the bottom reads flat
// and the walls converge toward the top. The play plane is z = 0, where the walls' inner faces stand at x = ±INNER;
// the 2D game projects its pikes and ninja through the same camera (project()).
//
// Texture is what turns into pixels, so it is painted in texels that stick to each surface: one texel is one world
// unit up close (one screen pixel on the play plane) and doubles with each band of distance. It is written in
// palette steps, not shades: panel seams and their lit lips, drips under seams, grime in dithered clusters, chips,
// vents, a few lit windows. Borders are wasted: every exposed edge is eaten away in chunks (the inside shows dark
// through the bites) and the rusty ones bleed rust down the face. Distance flattens all of it, as the frames do.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PIKE_SETS, PIKE_SIZES } from "./pikes.js";
import { makeFarSpikes, farTier, ZIP_STEP } from "./farSpikes.js";
import { WEAVE_STRIPS } from "./weaveSpikes.js";

export const SEG = 240;             // height of one streamed segment of wall
const CANYON = 1200;                // how far back the canyon's buildings run; past it, open air and floating rocks
const OPEN = 0.012;                 // how far the canyon's buildings step into the light as they recede, so their faces show
const ROCK_LAYERS = [
  { z: -760, cell: 300, size: [10, 22], inSlit: true },
  { z: -1500, cell: 520, size: [30, 70] },
  { z: -2100, cell: 640, size: [50, 100] },
  { z: -2900, cell: 800, size: [70, 140] },
  { z: -3900, cell: 1000, size: [110, 200] },
  { z: -5200, cell: 1300, size: [170, 300] },
];
export const EMIT = { none: 0, signal: 1, window: 2, lantern: 3 };   // rust (4..6) is chosen in the shader
const KIND = { built: 0, plain: 1, rock: 2 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Every solid carries, per vertex: its base value, an accent id, its kind, a seed, its own box (for the texture's
// local grid and for wasting its borders) and how deep each border may be eaten, per axis.
function tag(geo, { base, emit = 0, kind = KIND.built, seed = 0.5, b0 = [0, 0, 0], b1 = [0, 0, 0], amp = [0, 0, 0] }) {
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count;
  const one = (v) => new THREE.BufferAttribute(new Float32Array(n).fill(v), 1);
  const three = (v) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(v, i * 3); return new THREE.BufferAttribute(a, 3); };
  geo.setAttribute("aBase", one(base));
  geo.setAttribute("aEmit", one(emit));
  geo.setAttribute("aKind", one(kind));
  geo.setAttribute("aSeed", one(seed));
  geo.setAttribute("aB0", three(b0));
  geo.setAttribute("aB1", three(b1));
  geo.setAttribute("aAmp", three(amp));
  geo.deleteAttribute("uv");
  return geo;
}
// A box by its extents. waste: how deep its borders may be eaten (world units), capped by its own size per axis.
function box(x0, x1, y0, y1, z0, z1, base, { emit = 0, kind = KIND.built, seed = 0.5, waste = 0, wasteAxes = [1, 1, 1] } = {}) {
  const lo = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)];
  const g = new THREE.BoxGeometry(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  g.translate((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
  const amp = [0, 1, 2].map((k) => wasteAxes[k] * Math.min(waste, 0.3 * (hi[k] - lo[k])));
  return tag(g, { base, emit, kind, seed, b0: lo, b1: hi, amp });
}
function pipe(x, z, y0, y1, r, base, seed) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, 6, 1);
  g.translate(x, (y0 + y1) / 2, z);
  return tag(g, { base, kind: KIND.plain, seed, b0: [x - r, y0, z - r], b1: [x + r, y1, z + r] });
}
// A floating rock: a broken lump, flat-topped, hanging to a point below, its faces left flat.
function rockGeometry(seed) {
  const r = rng(seed);
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!seen.has(key)) seen.set(key, 0.72 + 0.5 * r());
    const k = seen.get(key);
    let x = p.getX(i) * k, y = p.getY(i) * k, z = p.getZ(i) * k;
    if (y > 0.25) y = 0.25 + (y - 0.25) * 0.25;   // a flat top
    else if (y < 0) y *= 1.9;                     // hanging to a point
    p.setXYZ(i, x * 1.25, y, z);
  }
  const flat = g.index ? g.toNonIndexed() : g;
  flat.computeVertexNormals();
  return tag(flat, { base: 0.22, kind: KIND.rock, seed: r() });
}

const VERT = /* glsl */ `
  attribute float aBase; attribute float aEmit; attribute float aKind; attribute float aSeed;
  attribute vec3 aB0; attribute vec3 aB1; attribute vec3 aAmp;
  varying vec3 vN; varying vec3 vW; varying vec3 vB0; varying vec3 vB1; varying vec3 vAmp;
  varying float vZ; varying float vBase; varying float vEmit; varying float vKind; varying float vSeed;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = mat3(modelMatrix) * normal; vW = w.xyz;
    vB0 = aB0; vB1 = aB1; vAmp = aAmp; vBase = aBase; vEmit = aEmit; vKind = aKind; vSeed = aSeed;
    vec4 mv = viewMatrix * w;
    vZ = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

// The sky's value at a screen position: a pale slit up the middle, brightest toward the light (shared with the fog,
// so distance dissolves into the light behind it). The light is above by day; at sunset it is low, at the horizon
// (uSkyUp -1), so the glow sits at the bottom of the slit and far things warm toward it.
const SKY = /* glsl */ `
  uniform vec2 uRes; uniform float uSlit; uniform float uFogNear; uniform float uFogFar; uniform float uSkyUp;
  float skyV(vec2 uv) {
    float col = 1.0 - smoothstep(0.0, uSlit, abs(uv.x - 0.5));
    float up = smoothstep(-0.1, 1.0, uSkyUp > 0.0 ? uv.y : 1.0 - uv.y);
    return 0.5 + 0.22 * up + 0.28 * col * (0.4 + 0.6 * up);
  }
  float fogT(float z) {
    float t = clamp((z - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
    return 0.86 * floor(pow(t, 0.6) * 6.0) / 6.0;   // never all the way: the farthest still reads as a shape
  }`;

const FRAG = /* glsl */ `
  ${SKY}
  uniform vec3 uL; uniform float uTex; uniform float uWaste; uniform float uTexel;
  varying vec3 vN; varying vec3 vW; varying vec3 vB0; varying vec3 vB1; varying vec3 vAmp;
  varying float vZ; varying float vBase; varying float vEmit; varying float vKind; varying float vSeed;

  float h21(vec2 p) { p = mod(p, 4096.0); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    vec2 suv = gl_FragCoord.xy / uRes;
    float t = fogT(vZ);
    float sky = skyV(suv) * 0.9;
    // the inside of a wasted border: deep shadow
    if (!gl_FrontFacing) { gl_FragColor = vec4(mix(vBase * 0.3, sky, t), 0.0, 0.0, 1.0); return; }

    vec3 n = normalize(vN), an = abs(n);
    // texel size is fixed in the world, never read off the screen, so no texel ever changes size as the camera moves:
    // one unit up close, doubling with each band of distance (the camera never moves in z), and longer along the
    // depth of a face seen edge-on
    float band = uTexel * exp2(floor(log2(max(1.0, (cameraPosition.z - vW.z) / 560.0))));
    // the face's own plane: x across, y up (on a top face, y runs in depth)
    vec2 uv, lo, hi, amp; bool vertical = true;
    vec2 tx;
    if (an.x >= an.y && an.x >= an.z) { uv = vW.zy; lo = vB0.zy; hi = vB1.zy; amp = vAmp.zy; tx = band * vec2(4.0, 1.0); }
    else if (an.y >= an.z) { uv = vW.xz; lo = vB0.xz; hi = vB1.xz; amp = vAmp.xz; tx = band * vec2(1.0, 3.0); vertical = false; }
    else { uv = vW.xy; lo = vB0.xy; hi = vB1.xy; amp = vAmp.xy; tx = vec2(band); }

    vec2 q = floor(uv / tx);
    vec2 lq = q - floor(lo / tx), st = floor((hi - lo) / tx);
    vec2 d0 = lq, d1 = st - 1.0 - lq;              // texels to each border
    float seed = vSeed * 97.0;
    float e = vn(q * 0.17 + seed) * 0.7 + h21(q + seed) * 0.3;   // the bite pattern, in chunks

    // wasted borders: eaten in chunks, the top worst
    if (uWaste > 0.5 && vKind < 0.5) {
      vec2 at = amp / tx;
      if (min(d0.x, d1.x) < e * at.x || d0.y < e * at.y * 0.7 || d1.y < e * at.y * 1.4) discard;
    }

    // light in steps: a hemisphere from the sky above, a key from the top of the shaft, and the open middle
    float key = max(dot(n, uL), 0.0);
    float hemi = 0.5 + 0.5 * n.y;
    float slit = max(dot(n, normalize(vec3(-sign(vW.x), 0.0, -0.4))), 0.0);
    float shade = floor((0.35 * hemi + 0.8 * key + 0.3 * slit) * 4.0 + 0.5) / 4.0;
    float v = vBase * (0.55 + shade);

    float off = 0.0, accent = vEmit;
    if (uTex > 0.5) {
      float b = bayer4(q);
      if (vKind < 0.5) {
        // panels: a dark seam, the lit lip of the panel under it, vertical joints
        float P = floor(10.0 + 24.0 * fract(vSeed * 7.31)), Q = floor(16.0 + 44.0 * fract(vSeed * 3.17));
        float my = mod(lq.y, P), mx = mod(lq.x, Q);
        if (vertical) {
          if (my < 1.0) off -= 2.0; else if (my > P - 2.0) off += 1.0;
          if (mx < 1.0) off -= 1.0;
          // drips: from a seam, down the panel below it
          float hd = h21(vec2(q.x, floor(lq.y / P) + seed));
          if (hd > 0.9 && (P - 1.0 - my) < (hd - 0.9) / 0.1 * P * 0.9) off -= 1.0;
          // a tight cluster of detail now and then: a vent, or a small lit window
          vec2 cell = floor(lq / vec2(Q, P)), lc = lq - cell * vec2(Q, P);
          float ch = h21(cell + seed * 1.7);
          if (ch > 0.9 && lc.x > 3.0 && lc.x < 10.0 && lc.y > 3.0 && lc.y < 7.0 && mod(lc.x, 2.0) < 1.0) off -= 2.0;
          if (ch > 0.975 && lc.x > 4.0 && lc.x < 7.0 && lc.y > P * 0.4 && lc.y < P * 0.4 + 3.0 && t < 0.6) accent = 2.0;
        }
        // grime in clusters, dithered at its edge; chips that catch the light
        // grime runs down: long vertical streaks, dithered at their edges
        float gn = vn(uv * vec2(0.09, 0.007) + seed);
        off -= step(0.68, gn + (b - 0.5) * 0.12);
        if (h21(q + 13.0) > 0.996) off += 1.0;
        // rust: bleeding from the wasted top edge and down the joints, on the rusty ones
        if (vertical && vSeed > 0.62 && t < 0.4) {
          float rc = h21(vec2(q.x, 7.0) + seed);
          bool r = d1.y < 1.0 + e * 3.0
            || (rc > 0.82 && d1.y < (rc - 0.82) / 0.18 * 30.0)
            || (min(d0.x, d1.x) < e * 2.0 && h21(floor(q * 0.5) + 3.0) > 0.6);
          if (r && accent < 0.5) accent = v < 0.13 ? 4.0 : v < 0.26 ? 5.0 : 6.0;
        }
      } else if (vKind > 1.5) {
        // rock: strata, then grime and chips
        float sh = h21(vec2(floor(vW.y / (3.0 * tx.y)), seed));
        off += sh > 0.72 ? 1.0 : sh < 0.2 ? -1.0 : 0.0;
        float gn = vn(uv * 0.06 + seed);
        off -= step(0.66, gn + (b - 0.5) * 0.16);
        if (h21(q + 5.0) > 0.99) off += 1.0;
      } else {
        // pipes and cables: bands, chips
        if (mod(q.y, 14.0) < 1.0) off -= 1.0;
        if (h21(q + 9.0) > 0.995) off += 1.0;
      }
    }
    v += off / 12.0;
    // distance in flat bands that step toward the sky behind them, taking the texture with them
    v = mix(v, sky, t);
    float id = accent > 0.5 && t < 0.72 ? accent : 0.0;
    gl_FragColor = vec4(clamp(v, 0.0, 1.0), id / 8.0, 0.0, 1.0);
  }`;

const SKY_FRAG = /* glsl */ `
  ${SKY}
  void main() { vec2 uv = gl_FragCoord.xy / uRes; gl_FragColor = vec4(skyV(uv), 0.0, 1.0, 1.0); }`;

export function makeTower({ W, H, D = 500, F = 420, INNER = 100 }) {
  const scene = new THREE.Scene();
  const uniforms = {
    uRes: { value: new THREE.Vector2(W, H) },
    uSlit: { value: 0.2 },
    uFogNear: { value: 470 },
    uFogFar: { value: 2600 },
    uL: { value: new THREE.Vector3(0, 1, -0.75).normalize() },
    uTex: { value: 1 }, uWaste: { value: 1 }, uTexel: { value: 1 }, uSkyUp: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide });

  const skyMat = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.9999, 1.0); }",
    fragmentShader: SKY_FRAG,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  // ---- the spikes back in the depth, pre-rendered: every sprite is pixel art drawn once (the cut sets, and the far
  // racks and zips of farSpikes.js), all in one atlas. A sprite keeps the size its distance gave it when its segment
  // was built and is drawn texel for screen pixel, its corner snapped to the pixel grid, so as the camera climbs it
  // only ever slides by whole pixels: no edge is ever redrawn, nothing crawls. Fog and the sky behind are read at its
  // anchor, so a value change takes the whole sprite at once. The pixelizer leaves its pixels as drawn (no cleanup).
  const SPR = [];   // every sprite: { rows, ay, rect }
  const addSpr = (s) => { SPR.push({ ...s }); return SPR.length - 1; };
  const SETS = PIKE_SETS.map((set) => set.map(addSpr));                  // [set][size]
  const FAR = makeFarSpikes(7);
  const RACKS = FAR.rack.map((t) => t.map(addSpr)), ZIPS = FAR.zip.map((t) => t.map(addSpr));
  // Weave's strips (15 Dec), cut into pieces that stack up a wall; each hangs from its bottom row
  const WEAVE = WEAVE_STRIPS.map((strip) => strip.map((p) => addSpr({ rows: p.rows, ay: p.rows.length - 1 })));
  // which strips each distance tier wears: the near hedge (the chained one now and then), then the brush, finer back
  const WEAVE_TIER = [[1, 2, 1, 2, 0], [3], [4, 5], [6]];
  const WEAVE_AT = [760, 1100, 1450, Infinity];   // the distances where each of those hands over: the hedge only on the first block back
  const WEAVE_REACH = 0.42;   // how far a column's tips come out of its wall, as a share of the wall's distance from the middle
  // shelf-pack into a 256-wide atlas
  const AW = 256;
  let ax = 0, ay = 0, shelf = 0;
  for (const s of [...SPR].sort((a, b) => b.rows.length - a.rows.length)) {
    const w = s.rows[0].length, h = s.rows.length;
    if (ax + w > AW) { ax = 0; ay += shelf + 1; shelf = 0; }
    s.rect = [ax, ay, w, h]; ax += w + 1; shelf = Math.max(shelf, h);
  }
  const AH = 1 << Math.ceil(Math.log2(ay + shelf + 1));
  const PIKE_KEYS = "0123456789abcdef", atlasData = new Uint8Array(AW * AH * 4);
  for (const s of SPR) {
    const [x0, y0, w, h] = s.rect;
    s.rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === ".") return;
      const k = PIKE_KEYS.indexOf(c), o = ((y0 + h - 1 - j) * AW + x0 + i) * 4;   // row 0 is the sprite's top
      if (k < 13) atlasData.set([Math.round((k / 12) * 255), 0, 0, 255], o);
      else atlasData.set([51, Math.round(((4 + k - 13) / 8) * 255), 0, 255], o);   // rust: accents 4..6
    }));
  }
  const atlas = new THREE.DataTexture(atlasData, AW, AH, THREE.RGBAFormat);
  atlas.magFilter = atlas.minFilter = THREE.NearestFilter; atlas.needsUpdate = true;
  const sprMat = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, map: { value: atlas }, uAtlas: { value: new THREE.Vector2(AW, AH) } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aAnchor; attribute vec4 aRect; attribute vec3 aMeta; attribute vec3 aBase;
      uniform vec2 uRes; uniform vec2 uAtlas;
      varying vec2 vUv; varying float vZ; varying vec2 vAnc; varying float vWall; varying float vDir;
      vec2 scr(vec3 q) { vec4 c = projectionMatrix * viewMatrix * vec4(q, 1.0); return (c.xy / c.w * 0.5 + 0.5) * uRes; }
      void main() {
        // reach (aMeta.z) > 0: the sprite hangs by its tip, that far out of the wall, and its body runs back into
        // the wall, cut where the wall is; so its reach holds in perspective while its pixels stay as drawn
        vec3 a = aAnchor; a.x += aMeta.y * aMeta.z;
        vec4 c = projectionMatrix * viewMatrix * vec4(a, 1.0);
        // snapped against its face's reference point: the reference lands on the grid, the sprite keeps its rounded
        // offset from it, so neighbours step together and never trade a pixel back and forth as the camera climbs
        vec2 b = scr(aBase), bs = floor(b + 0.5);
        vec2 p = bs + floor(c.xy / c.w * 0.5 * uRes + 0.5 * uRes - b + 0.5);
        vWall = aMeta.z > 0.0 ? bs.x + floor(scr(aAnchor).x - b.x + 0.5) : -1e5 * aMeta.y;
        vDir = aMeta.y;
        vAnc = p; vZ = c.w;
        float w = aRect.z, h = aRect.w;
        vec2 s = vec2(p.x + aMeta.y * (position.x - (aMeta.z > 0.0 ? 1.0 : 0.0)) * w, p.y + aMeta.x + 1.0 - h + position.y * h);
        vUv = (aRect.xy + position.xy * vec2(w, h)) / uAtlas;
        // depth: a hanging piece tests as if 8 units nearer, so its own face never nicks its first column
        vec4 cd = projectionMatrix * viewMatrix * vec4(a + vec3(0.0, 0.0, aMeta.z > 0.0 ? 8.0 : 0.0), 1.0);
        gl_Position = vec4((s / uRes * 2.0 - 1.0) * c.w, cd.z / cd.w * c.w, c.w);
      }`,
    fragmentShader: `${SKY}
      uniform sampler2D map; varying vec2 vUv; varying float vZ; varying vec2 vAnc; varying float vWall; varying float vDir;
      void main() {
        if ((gl_FragCoord.x - vWall) * vDir < 0.0) discard;   // the part inside its wall
        vec4 c = texture2D(map, vUv);
        if (c.a < 0.5) discard;
        float t = fogT(vZ);
        float v = mix(c.r, skyV(vAnc / uRes) * 0.9, t);
        float id = floor(c.g * 8.0 + 0.5);
        gl_FragColor = vec4(v, (t < 0.45 ? id : 0.0) / 8.0, 0.25, 1.0);   // blue 0.25: a sprite, left as drawn
      }`,
  });
  const QUAD = new THREE.BufferGeometry();
  QUAD.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  QUAD.setIndex([0, 1, 2, 0, 2, 3]);
  // one mesh of all a segment's sprites: [sprite index, x, y, z, side, reach, base]; with a reach, the sprite hangs by
  // its tip that many units out of the wall at x. base: the point it snaps against (its face's), else itself
  function spriteMesh(list) {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("position", QUAD.attributes.position.clone());
    const A = new Float32Array(list.length * 3), B = new Float32Array(list.length * 3), Rc = new Float32Array(list.length * 4), M = new Float32Array(list.length * 3);
    list.forEach(([k, x, y, z, s, reach = 0, base = null], n) => {
      const sp = SPR[k];
      A.set([x, y, z], n * 3); B.set(base || [x, y, z], n * 3); Rc.set(sp.rect, n * 4); M.set([sp.ay, -s, reach], n * 3);   // the right wall's point left
    });
    g.setAttribute("aAnchor", new THREE.InstancedBufferAttribute(A, 3));
    g.setAttribute("aBase", new THREE.InstancedBufferAttribute(B, 3));
    g.setAttribute("aRect", new THREE.InstancedBufferAttribute(Rc, 4));
    g.setAttribute("aMeta", new THREE.InstancedBufferAttribute(M, 3));
    g.instanceCount = list.length;
    const m = new THREE.Mesh(g, sprMat);
    m.frustumCulled = false;
    return m;
  }
  // screen pixels per world unit at a distance, as the camera sees the middle of the screen
  const ppu = (dist) => F / (0.92 * dist);
  // a cut set at its distance: the size cut nearest to what the camera gives it there, times m
  function setSprite(k, dist, m) {
    const want = ppu(dist) * m;
    let L = PIKE_SIZES.length - 1;
    for (let i = 0; i < PIKE_SIZES.length; i++) if (PIKE_SIZES[i] <= want * 1.15) { L = i; break; }
    return SETS[k][L];
  }
  let spikes = 4;

  // ---- one segment of the shaft: the two play walls and the canyon behind them ----
  function buildSegment(i) {
    const r = rng(i * 7919 + 17), parts = [], spr = [];
    // the spikes have their own random stream, so switching how they are drawn never changes the tower itself
    const q = rng(i * 31337 + 5), Q = (a, b) => a + (b - a) * q(), pick = (a) => a[Math.floor(q() * a.length)];
    // every receding wall is hostile. How it carries its spikes is the bench's SPK rule (all of them pre-rendered):
    //   1 SETS  the cut sets, all the way back, each at the size cut for its distance
    //   2 RACK  the sheet's rule: racks of lances with their chains, redrawn for each distance
    //   3 ZIP   the Weave tower's rule: every wall's front edge a column of pale tips at an even rhythm
    //   4 WEAVE Weave's own spiked wall: columns of its strips stacked up every face, a hedge of lances up close and
    //           a brush losing patches further back; a crowded wall with small gaps, nothing shrunk
    // Up close (the first block back) 1 to 3 keep one or two of the cut sets as well.
    function spikeWall(x, z, len, s, y0, y1) {
      if (!spikes) return;   // 0: bare walls, for the bench's checks
      const face = (zc) => { const d = D - zc; return [d, farTier(d), ppu(d)]; };
      if (spikes === 4) {
        // columns across the face by screen pixels (a face back in the depth is a few pixels wide: one column). Each
        // hangs by its tips a set way out of its wall (WEAVE_REACH of the wall's distance from the middle, never more
        // than the piece is long), so the sky down the middle stays open at every height
        for (let zc = z - 2; zc > z - len + 10;) {
          const [d, , u] = face(zc), t = WEAVE_AT.findIndex((e) => d < e), strip = WEAVE[pick(WEAVE_TIER[t])], reach = WEAVE_REACH * Math.abs(x);
          let k = Math.floor(q() * strip.length), y = y0 - Q(0, 40 / u);
          while (y < y1) {
            const sp = strip[k % strip.length], h = SPR[sp].rows.length / u;
            if (q() < (t ? 0.14 : 0.22)) { y += h * Q(0.3, 0.8); k++; continue; }   // a bald patch
            spr.push([sp, x, y, zc, s, Math.min(reach * Q(0.6, 1.08), (0.85 * SPR[sp].rows[0].length) / u), base]);   // ragged, never a ruled line of tips
            y += h * 0.92; k++;   // a touch of overlap: pieces at their segment's scale never leave a seam
          }
          zc -= (t ? Q(8, 16) : Q(26, 44)) * d * d / (F * Math.abs(x));
        }
        return;
      }
      if (z > -380) for (let n = 0, N = 1 + Math.floor(q() * 2); n < N; n++) { const zc = z - Q(10, len - 10); spr.push([setSprite(Math.floor(q() * PIKE_SETS.length), D - zc, Q(1, 1.6)), x, Q(y0 + 20, y1 - 20), zc, s]); }
      if (spikes === 1) {
        for (let n = 0, N = 3 + Math.floor(q() * 4); n < N; n++) { const zc = z - Q(10, len - 10); spr.push([setSprite(Math.floor(q() * PIKE_SETS.length), D - zc, Q(1, 1.8)), x, Q(y0 + 10, y1 - 10), zc, s]); }
        return;
      }
      // columns up the face: one at its front edge, more along it
      const cols = [z - 2];
      if (spikes === 2) for (let n = 0, N = Math.floor(q() * 2); n < N; n++) cols.push(z - Q(30, len - 10));
      cols.forEach((zc, c) => {
        const [, t, u] = face(zc);
        if (spikes === 3) {
          const step = ZIP_STEP[t] / u, kind = pick(ZIPS[t]);   // one lance kind per column: a rhythm, not noise
          for (let y = y0 + q() * step; y < y1; y += step) spr.push([kind, x, y, zc, s]);
        } else {
          for (let y = y0 + Q(0, 16 / u); y < y1;) {
            const k = pick(RACKS[t]);
            spr.push([k, x, y, zc, s]);
            y += (SPR[k].rows.length / u) * Q(1.3, 2.2);
          }
        }
      });
    }
    const y0 = i * SEG, y1 = y0 + SEG;
    const base = [0, y0 + SEG / 2, -400];   // every Weave piece of this segment snaps against this one point
    const R = (a, b) => a + (b - a) * r();
    for (const s of [-1, 1]) {
      // the play wall: a column facing the camera, as in frame 7. Its inner side stands on the play plane, where the
      // pikes are; the edge it turns to the shaft is wasted, its joins between segments are not.
      const xi = s * INNER, xo = s * 900, FRONT = 40;
      parts.push(box(xi, xo, y0, y1, -70, FRONT, 0.2, { seed: r(), waste: 12, wasteAxes: [1, 0, 1] }));
      // its cornices: heavy bands across the column's face, toward the camera
      if (r() < 0.45) { const cy = y0 + R(10, SEG - 30), ch = R(8, 18); parts.push(box(xi + s * R(0, 6), xo, cy, cy + ch, FRONT - 4, FRONT + R(8, 18), R(0.14, 0.22), { seed: r(), waste: 6 })); }
      let y = y0;
      while (y < y1) {
        const h = Math.min(y1 - y, Math.round(R(40, 120)));
        // a plate or an inset, at most 3 px into the shaft
        const d = r() < 0.55 ? R(1, 3) : -R(2, 4);
        parts.push(box(xi - s * d, xi + s * 0.01, y + 2, y + h - 1, -70, R(-10, FRONT - 2), R(0.1, 0.2), { seed: r(), waste: 3 }));
        // behind the play plane: a cornice that juts into the shaft, catching the light on its top
        if (r() < 0.3) { const cy = y + R(6, h - 6); parts.push(box(xi - s * R(6, 14), xi, cy, cy + R(4, 9), -70, -R(18, 30), R(0.22, 0.32), { seed: r(), waste: 4 })); }
        if (r() < 0.12) parts.push(box(xi - s * 1.5, xi, y + h * 0.4, y + h * 0.4 + 7, R(-50, -20), R(-14, -8), 0.5, { emit: EMIT.window }));
        if (r() < 0.3) { const yy = y + R(4, h - 4), zz = R(-60, FRONT - 4); parts.push(box(xi - s * 1.2, xi, yy, yy + 1.4, zz, zz + 1.6, 0.5, { emit: EMIT.signal })); }
        y += h;
      }
      if (r() < 0.6) { const pz = R(-60, -26), pr = R(2, 4); parts.push(pipe(xi - s * pr, pz, y0, y1, pr, R(0.22, 0.34), r())); }
      // the canyon: blocks stepping back and in, their faces turned to the camera, lighter with distance (frame 7)
      let z = -70;
      while (z > -CANYON) {
        const len = R(140, 380), x = s * (INNER - OPEN * -z + R(-18, 14));
        parts.push(box(x, s * (INNER + 1100), y0, y1, z - len, z, R(0.26, 0.36) + 0.3 * Math.min(1, -z / CANYON), { seed: r(), waste: 10 }));
        if (r() < 0.5) { const ly = y0 + R(10, SEG - 10); parts.push(box(x - s * R(4, 14), x + s * 2, ly, ly + R(3, 6), z - len * R(0.3, 0.9), z, R(0.3, 0.45), { seed: r(), waste: 4 })); }
        if (r() < 0.35) { const yy = y0 + R(10, SEG - 10), zz = z - R(10, len - 10); parts.push(box(x - s, x, yy, yy + 2, zz, zz + 3, 0.5, { emit: EMIT.signal })); }
        if (r() < 0.25) { const pr = R(4, 9); parts.push(pipe(x - s * pr, z - R(20, len - 20), y0, y1, pr, R(0.2, 0.36), r())); }
        spikeWall(x, z, len, s, y0, y1);
        z -= len;
      }
    }
    // at most one crossing per segment: a sagging cable pair or a thin bridge, behind the play plane
    if (r() < 0.55) {
      const zc = -R(60, 700), yc = y0 + R(20, SEG - 20), w = INNER + 40;
      if (r() < 0.4) parts.push(box(-w, w, yc, yc + R(3, 5), zc - 6, zc, 0.12, { seed: r(), waste: 2 }));
      else for (let k = 0; k < 2; k++) {
        const sag = R(10, 30), N = 14;
        for (let j = 0; j < N; j++) {
          const f = (a) => yc + k * 6 - sag * (1 - ((2 * a) / N - 1) ** 2);
          const xa = -w + (2 * w * j) / N, xb = -w + (2 * w * (j + 1)) / N;
          parts.push(box(xa, xb + 0.5, Math.min(f(j), f(j + 1)), Math.max(f(j), f(j + 1)) + 1.4, zc - 1.5 - k * 8, zc - k * 8, 0.08, { kind: KIND.plain }));
        }
      }
    }
    const geo = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    if (spr.length) mesh.add(spriteMesh(spr));
    return mesh;
  }

  // ---- floating rocks: layers of them out past the canyon, each layer drifting at its own parallax ----
  const ROCKS = Array.from({ length: 10 }, (_, k) => rockGeometry(k * 131 + 7));
  function buildRockCell(L, j) {
    const lay = ROCK_LAYERS[L], r = rng(L * 100003 + j * 7717 + 11);
    if (r() < 0.55) return null;
    const dist = D - lay.z, half = (W / 2) * (dist / F) * 1.1;
    const xr = lay.inSlit ? INNER - OPEN * -lay.z - 30 : half;
    const g = new THREE.Group();
    const add = (x, y, size, k) => {
      const m = new THREE.Mesh(ROCKS[k], mat);
      m.position.set(x, y, lay.z + (r() - 0.5) * 120);
      m.scale.set(size, size * (0.8 + 0.4 * r()), size * (0.8 + 0.4 * r()));
      m.rotation.y = r() * Math.PI * 2;
      m.userData = { y, phase: r() * 6.28, bob: 1 + 2 * r(), speed: 0.3 + 0.3 * r() };   // bob in screen pixels
      m.frustumCulled = false;
      g.add(m);
    };
    const size = lay.size[0] + (lay.size[1] - lay.size[0]) * r();
    const x = (r() * 2 - 1) * xr, y = j * lay.cell + r() * lay.cell * 0.6;
    add(x, y, size, Math.floor(r() * ROCKS.length));
    // its debris: a few small pieces hanging around it
    const bits = Math.floor(r() * 4);
    for (let k = 0; k < bits; k++) add(x + (r() - 0.5) * size * 3, y - size * (0.6 + r() * 1.6), size * (0.08 + 0.14 * r()), Math.floor(r() * ROCKS.length));
    return g;
  }

  // ---- the camera: tilted back so the horizon sits at the bottom; set by tilt (degrees) ----
  const fov = (2 * Math.atan(H / 2 / F) * 180) / Math.PI, halfR = Math.atan(H / 2 / F);
  const camera = new THREE.PerspectiveCamera(fov, W / H, 8, 9000);
  let tilt = (30 * Math.PI) / 180;
  camera.rotation.x = tilt;

  // the band of heights a camera at camY sees on a vertical plane at horizontal distance dist
  function band(camY, dist) {
    const a = tilt - halfR, b = Math.min(tilt + halfR, (80 * Math.PI) / 180);
    return [camY + dist * Math.tan(a), camY + dist * Math.tan(b)];
  }

  const live = new Map();   // key → object
  function keep(key, make, want) {
    if (want.has(key)) return;
    want.add(key);
    if (!live.has(key)) { const o = make(); live.set(key, o); if (o) scene.add(o); }
  }
  function stream(camY) {
    const want = new Set();
    const [a] = band(camY, D - 70), [, b] = band(camY, D + CANYON);
    for (let i = Math.floor(a / SEG) - 1; i <= Math.floor(b / SEG) + 1; i++) keep(`s${i}`, () => buildSegment(i), want);
    ROCK_LAYERS.forEach((lay, L) => {
      const [ra, rb] = band(camY, D - lay.z), pad = lay.size[1] * 4;
      for (let j = Math.floor((ra - pad) / lay.cell); j <= Math.floor((rb + pad) / lay.cell); j++) keep(`r${L}_${j}`, () => buildRockCell(L, j), want);
    });
    for (const [k, o] of live) if (!want.has(k)) {
      if (o) { scene.remove(o); if (o.isMesh) { o.geometry.dispose(); o.children.forEach((c) => c.geometry.dispose()); } }
      live.delete(k);
    }
  }

  const v = new THREE.Vector3();
  return {
    scene, camera, uniforms, near: camera.near, far: camera.far,
    frame(camY, time = 0) {
      camY = Math.round(camY);   // the camera moves in whole units: the play plane steps a whole pixel, never re-rounds
      camera.position.set(0, camY, D);
      camera.rotation.x = tilt;
      camera.updateMatrixWorld(true);
      stream(camY);
      // the rocks breathe: a slow bob, in whole screen pixels at their depth and on threes (8 a second), so their
      // edges step instead of shimmering
      const tq = Math.floor(time * 8) / 8;
      for (const [k, o] of live) if (o && k[0] === "r") for (const m of o.children) {
        const px = (D - m.position.z) / F;
        m.position.y = m.userData.y + Math.round(Math.sin(tq * m.userData.speed + m.userData.phase) * m.userData.bob) * px;
      }
    },
    // the 2D game's plane (z = 0) to the screen: pixel x, pixel y from the top, and how many pixels one unit spans there
    project(x, y) {
      v.set(x, y, 0).project(camera);
      const px = (v.x * 0.5 + 0.5) * W, py = (0.5 - v.y * 0.5) * H;
      v.set(x, y + 1, 0).project(camera);
      return [px, py, Math.abs((0.5 - v.y * 0.5) * H - py)];
    },
    // the heights of the play plane on screen right now
    playBand(camY) { return band(camY, D); },
    // how the background carries its spikes (1 sets, 2 lances, 3 fringe, 4 Weave's wall): rebuilds the shaft
    setSpikes(m) {
      spikes = m;
      for (const [k, o] of live) if (k[0] === "s") { if (o) { scene.remove(o); o.geometry.dispose(); o.children.forEach((c) => c.geometry.dispose()); } live.delete(k); }
    },
    get spikes() { return spikes; },
    // bench check: hide the walls and the sky, to see the spikes alone
    walls(on) { mat.visible = skyMat.visible = on; },
    setTilt(deg) { tilt = (deg * Math.PI) / 180; }, get tilt() { return (tilt * 180) / Math.PI; },
    dispose() { for (const [, o] of live) if (o && o.isMesh) o.geometry.dispose(); ROCKS.forEach((g) => g.dispose()); mat.dispose(); skyMat.dispose(); atlas.dispose(); sprMat.dispose(); QUAD.dispose(); },
  };
}
