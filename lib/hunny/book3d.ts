// THE BOOK, IN DEPTH. Marcos, 5 Dec: "For the books let's do a 3d render, honest to god 3d render. Let me move it
// around."
//
// Each book on the shelf is a thing made and lit, not a picture of one: two boards with round edges standing past a
// block of leaves, the cloth of the binding round the head, under one studio light and a room for the metal to show.
// The cloth is a rough weave with a sheen; the stamping is metal, pressed into it. What is stamped, and where, is
// still the page's own layout (cover.ts measures it and makes the maps), so the cover's words and drawing are where
// they were and in the same type.
//
// One GL context draws every book: each is rendered in turn and its picture copied to the canvas on its card
// (`.b3`), which goes with the book from card to card as the shelf is laid again. Nothing is drawn while nothing
// changes. This file and three come after the page, in their own chunk, sent for once the shelf is in sight and its
// books are in (reader.ts): until a book is ready its painted cover shows, and the rendered one takes over in the
// same pose (straight on, as hunny.css "THE BOOK" lays it). Where there is no WebGL 2
// the painted books stay, and a machine too slow to draw a book's flight has the painted flight.
//
// It moves: a sideways drag turns a book on the shelf (and a flick spins it) until it springs back; opening one swings
// its rendered board up on the hinge as the page comes up (reader.ts drives the pose); and in the lab (eva01) a book
// can be taken off the shelf onto a turntable, a bench tool.

import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  RGFormat,
  RedFormat,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  BackSide,
  Texture,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type Material,
} from "three";
import type { CoverInfo, Covers, RGB } from "./cover";
import { Spring, Tracker } from "./spring";
import { shown } from "./sheets";

export type FlightPose = {
  ms: number; // how far into the opening, in ms (shutting runs it back): 0 on the shelf
  x: number; // where the page is (reader.ts, "a book opens"): its top-left in the frame, its size, and the book's
  y: number; // size on the shelf
  w: number;
  h: number;
  ow: number;
  oh: number;
  W: number; // the frame
  H: number;
  tip: number; // degrees the book is tipped about its middle, its foot toward the reader
  yaw: number; // and turned about its middle, to the side
  deg: number; // degrees the front board has swung
  curl: number; // how far the blank leaf under the board has rolled away over the top, 0 to 1
  sheets?: number[]; // and each sheet under it (FlightPages), top first
};
/** The sheets a book passes as it opens, under its blank leaf (sheets.ts): how many, what is on each as the page
 *  shows it (null while it is not painted, or where nothing is), and the paper of their backs (a CSS colour). */
export type FlightPages = { n: number; face(j: number): HTMLCanvasElement | null; paper: string };
export type Flight = { frame(p: FlightPose): void; end(): void };
export type Shelf3D = {
  /** Carry this card's book in depth while it opens or closes, in the two layers about the page, with the sheets it
   *  passes. Nothing where it is not rendered (the painted parts are carried then). */
  fly(card: HTMLElement, under: HTMLElement, over: HTMLElement, pages?: FlightPages): Flight | null;
  /** The labs' replay: lay this card's book back in calf and into the line of arrivals, to arrive again no sooner
   *  than `wait` ms from now. Says whether it could (only a book drawn in depth). */
  again(card: HTMLElement, wait: number): boolean;
  /** This card's book has been taken from the library and the rest of it is coming: it arrives again in its own
   *  cloth, the cover as it is, only the line of light passing over it, held as its inside comes in. Says whether
   *  it could (only a book drawn in depth). */
  fetch(card: HTMLElement): boolean;
  /** Nothing is moving on the shelf in depth: no book arriving, turning or on the turntable (reader.ts makes the
   *  opening's pages ahead then). */
  calm(): boolean;
  /** Nothing on the shelf is moving but this card's book, hovering as it waits on its inside, or lying in calf
   *  (reader.ts makes the opening's pages ahead then, while they are what it waits on). */
  still(card: HTMLElement): boolean;
  /** This card's book is the one likely to be opened next (reader.ts: the one whose opening is made ahead): it is
   *  made ready to open (`fine`), and only it. */
  prime(card: HTMLElement | null): void;
  drop(): void;
};
export type Shelf3DOpts = {
  frame: HTMLElement; // the app's frame: the flights and the turntable are drawn in it
  scroller: HTMLElement; // the shelf
  fronts: Covers;
  can(): boolean; // whether a book may be turned or taken now
  bench?: boolean; // eva01: the turntable
  start?: string; // Bookish: this book goes up onto the turntable as soon as it is drawn, and a tap lifts a book there
  /** A card now shows its book in depth as it is, or its book that lay in calf begins to arrive (reader.ts lets a
   *  due book out under it). */
  shown?(card: HTMLElement): void;
  /** The books are no longer drawn in depth (the context was lost): the painted ones are what there is. */
  lost?(): void;
  /** How much of what a tap on this card's book shows is in hand, 0 to 1: its arrival is held short of three
   *  quarters of the way until it is all there (`arrival`). Without it a book arrives in one go. */
  inside?(card: HTMLElement): number;
};

// ---------- the light ----------
// One light, from the upper left and above, the one the painted covers were painted under (cover.ts), here in a
// world whose y is up: x right, y up, z toward the reader, in px.
const SUN = new Vector3(-0.4, 0.62, 0.7).normalize();
const MAP = 3; // px of map to a px of cover (cover.ts paints at 2 or 3; 3 keeps a 255 px cover's maps under 1024)
const ZR = 3000; // the depth the camera keeps, px either way
// the card's canvas reaches past the book: for its shadow (to the lower right) and for the book as it turns
const ML = 28;
const MT = 28;
const MR = 46;
const MB = 54;
// and further while it is turned in the hand: held up off the shelf, its shadow falls further off and wider, and its
// near edge comes toward the reader (Marcos, 5 Dec, of a book he turned: its shadow cut off at its canvas's edge)
const HL = 60;
const HT = 60;
const HR = 112;
const HB = 152;

// ---------- the parts ----------
type Pt = [number, number, number, number]; // x, y, and the outward normal there

/** The outline a board's round edge sweeps along: w × h with its head at y = 0, drawn in by `r`, its head's corners
 *  `rT` and its foot's `rB` (hunny.css: the cover's own radii), counter-clockwise from the foot. */
function outline(w: number, h: number, r: number, rT: number, rB: number): Pt[] {
  const pts: Pt[] = [];
  const arc = (cx: number, cy: number, rad: number, a0: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (Math.PI / 2) * (i / 6);
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      pts.push([cx + nx * rad, cy + ny * rad, nx, ny]);
    }
  };
  const rb = Math.max(0.05, rB - r);
  const rt = Math.max(0.05, rT - r);
  arc(r + rb, -h + r + rb, rb, Math.PI);
  arc(w - r - rb, -h + r + rb, rb, 1.5 * Math.PI);
  arc(w - r - rt, -r - rt, rt, 0);
  arc(r + rt, -r - rt, rt, 0.5 * Math.PI);
  return pts;
}

/** A board, `t` thick, its edges round all the way through. Its outer face at z = 0, its inner at z = −t. Groups:
 *  0 the outer face, 1 the inner, 2 the edges. uv: across the outer face, the head at v = 0. */
function slab(w: number, h: number, t: number, rT: number, rB: number): BufferGeometry {
  const r = t / 2;
  const ol = outline(w, h, r, rT, rB);
  const n = ol.length;
  const K = 6;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    pos.push(x, y, z);
    nor.push(nx, ny, nz);
    uv.push(x / w, -y / h);
    return pos.length / 3 - 1;
  };
  const g = new BufferGeometry();
  const face = (z: number, nz: number) => {
    const c = put(w / 2, -h / 2, z, 0, 0, nz);
    const first = pos.length / 3;
    for (const [x, y] of ol) put(x, y, z, 0, 0, nz);
    for (let i = 0; i < n; i++) {
      const a = first + i;
      const b = first + ((i + 1) % n);
      if (nz > 0) idx.push(c, a, b);
      else idx.push(c, b, a);
    }
  };
  let s0 = idx.length;
  face(0, 1);
  g.addGroup(s0, idx.length - s0, 0);
  s0 = idx.length;
  face(-t, -1);
  g.addGroup(s0, idx.length - s0, 1);
  s0 = idx.length;
  const ring = pos.length / 3;
  for (const [x, y, nx, ny] of ol) {
    for (let j = 0; j <= K; j++) {
      const th = (Math.PI * j) / K;
      const sn = Math.sin(th);
      const cs = Math.cos(th);
      put(x + nx * r * sn, y + ny * r * sn, -r + r * cs, nx * sn, ny * sn, cs);
    }
  }
  for (let i = 0; i < n; i++) {
    const a = ring + i * (K + 1);
    const b = ring + ((i + 1) % n) * (K + 1);
    for (let j = 0; j < K; j++) idx.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1);
  }
  g.addGroup(s0, idx.length - s0, 2);
  g.setIndex(idx);
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return g;
}

/** The leaves: a block w × h × d, the head at y = 0, the top leaf at z = 0. Its three open sides bow out by `bow`
 *  in the middle of the thickness, as a block of leaves does. Groups (three's box): the fore-edges, the head, the
 *  foot, the top leaf, the bottom one. */
function block(w: number, h: number, d: number, bow: number): BufferGeometry {
  const g = new BoxGeometry(w, h, d, 1, 1, 8);
  g.translate(w / 2, -h / 2, -d / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const t = -p.getZ(i) / d;
    const k = bow * (1 - (2 * t - 1) ** 2);
    // moved by where it is, not by its face, so the faces meet at the corners
    const dx = x < 0.01 ? -k : x > w - 0.01 ? k : 0;
    const dy = y < -h + 0.01 ? -k : 0;
    p.setXYZ(i, x + dx, y + dy, p.getZ(i));
  }
  // the head wears the binding's cloth, all of it a crest's where there is one (clothMat): its uv at 0
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  for (let i = 0; i < n.count; i++) if (n.getY(i) > 0.5) uv.setXY(i, 0, 0);
  g.computeVertexNormals();
  return g;
}

/** The binding at the head: the cloth round the top of the block from the front board to the back, standing
 *  `crown` above them and coming down `drop` between them. Across x from 0 to w, from z = 0 to z = −t. */
function spine(w: number, t: number, crown: number, drop: number): BufferGeometry {
  const a = (t - 0.1) / 2;
  const zc = -t / 2;
  const prof: [number, number, number, number][] = [[-drop, zc + a, 0, 1]];
  const K = 12;
  for (let j = 0; j <= K; j++) {
    const th = (Math.PI * j) / K;
    const ny = Math.sin(th) / crown;
    const nz = Math.cos(th) / a;
    const l = Math.hypot(ny, nz);
    prof.push([crown * Math.sin(th), zc + a * Math.cos(th), ny / l, nz / l]);
  }
  prof.push([-drop, zc - a, 0, -1]);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (const x of [0, w]) {
    for (const [y, z, ny, nz] of prof) {
      pos.push(x, y, z);
      nor.push(0, ny, nz);
    }
  }
  const m = prof.length;
  for (let j = 0; j < m - 1; j++) idx.push(j, m + j, j + 1, m + j, m + j + 1, j + 1);
  // its two ends
  for (const [x, nx] of [
    [0, -1],
    [w, 1],
  ] as const) {
    const c = pos.length / 3;
    pos.push(x, -drop / 2 + crown / 2, zc);
    nor.push(nx, 0, 0);
    const first = pos.length / 3;
    for (const [y, z] of prof) {
      pos.push(x, y, z);
      nor.push(nx, 0, 0);
    }
    for (let j = 0; j < m - 1; j++) {
      if (nx < 0) idx.push(c, first + j, first + j + 1);
      else idx.push(c, first + j + 1, first + j);
    }
  }
  const g = new BufferGeometry();
  g.setIndex(idx);
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  return g;
}

// ---------- the materials ----------
const VERT_PARS = /* glsl */ `varying vec2 vCov;\nvarying vec3 vTx;\nvarying vec3 vTy;\n`;
const FRAG_PARS = /* glsl */ `
uniform sampler2D tG0;
uniform sampler2D tG1;
uniform sampler2D tStamp;
uniform vec2 uPx;
uniform float uK;
uniform float uS;
uniform float uN;
uniform float uDepth;
uniform float uFoilR;
uniform float uFoilM;
uniform vec3 uW;
uniform float uWR;
uniform float uWM;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uCr0;
uniform vec3 uCr1;
uniform vec4 uCrH;
uniform vec3 uF;
uniform vec3 uShC;
uniform vec2 uR;
uniform vec2 uSh;
uniform float uImp;
uniform float uDeep;
uniform float uBloom;
varying vec2 vCov;
varying vec3 vTx;
varying vec3 vTy;
float b3foil;
float b3w;
vec2 b3slope;
float b3k;
`;
/** The cover: the ground's slopes and dye (two, crossing over from the calf to the book's cloth by uK), the foil
 *  (the mask, up by uS) pressed into it: the weave flattened in its bed and the bed's walls sloped. */
const FRAG_COLOR = /* glsl */ `
{
  // how far the cover has crossed over, here: all of it at once, or, as a book arrives (uBloom), out from the middle
  // of the board through the calf, a little uneven as dye going through leather, and at its front a thin ring of
  // light that leaves the cloth behind it and is gone when it reaches the edges
  b3k = uK;
  float b3ring = 0.;
  if (uBloom > 0.) {
    vec2 p = (vCov - vec2(.5, .42)) * vec2(1., 1.5);
    float n = sin(vCov.x * 11. + sin(vCov.y * 7.3) * 2.) * sin(vCov.y * 9.1 + sin(vCov.x * 5.7) * 2.) * .03;
    float e = uK * 1.5 - .1 - length(p) / .95 - n;
    b3k = mix(uK, smoothstep(0., .1, e), uBloom);
    float x = (e - .03) / .026;
    float y = (e - .03) / .1;
    b3ring = (exp(-x * x) * .85 + exp(-y * y) * .2) * (1. - smoothstep(.82, 1., uK)) * uBloom;
  }
  vec4 g = mix(texture2D(tG0, vCov), texture2D(tG1, vCov), b3k);
  // the foil's edge from the map as it is, so the type stays sharp; its bed, the bed's walls and the impression
  // from the map softened (two levels down its chain), as a die strikes a fine drawing: the cloth goes down over a
  // shoulder, and a hatching finer than the foil can hold is not struck as a speckle of walls (Marcos, 5 Dec: "when
  // the image cover appeared it looked pixelated")
  // (its green: how much of the foil is the words' own, book.ts, Cover.words)
  vec2 mw = texture2D(tStamp, vCov).rg;
  float m = mw.r;
  b3w = clamp(mw.g / max(mw.r, 1e-3), 0., 1.);
  float mb = texture2D(tStamp, vCov, 2.).r;
  vec2 q = uPx * 2.;
  float l = texture2D(tStamp, vCov - vec2(q.x, 0.), 2.).r;
  float r = texture2D(tStamp, vCov + vec2(q.x, 0.), 2.).r;
  float u = texture2D(tStamp, vCov - vec2(0., q.y), 2.).r;
  float d = texture2D(tStamp, vCov + vec2(0., q.y), 2.).r;
  float bed = (2. * mb + l + r + u + d) / 6. * uS;
  b3foil = smoothstep(.12, .7, m) * uS;
  vec2 s = (g.rg - .502) * 4.016;
  // the die presses the weave flat where it strikes: under the foil itself no thread is left to catch the light, or
  // a thin rule and a letter's hairlines break into a row of glints (Marcos, 5 Dec, at 3×: "choppy", "jagged")
  s *= (1. - .85 * bed) * (1. - .96 * b3foil);
  s -= uDepth * vec2(r - l, d - u) * .2 * uS;
  b3slope = s;
  // the impression: the die crushes the cloth about what it strikes, darker the nearer
  float near = 0.;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * .7854;
    vec2 o = vec2(cos(a), sin(a)) * uPx;
    near += texture2D(tStamp, vCov + o * 2., 1.5).r + texture2D(tStamp, vCov + o * 4.5, 1.5).r * .6;
  }
  near = clamp(near / 9., 0., 1.) * uS * (1. - b3foil);
  float tint = .6 + .8 * g.b;
  // a crest (book.ts, Cover.crest): the darker cloth at the head, down to uCrH.x of the board (uCrH.y px high; .z
  // and .w, whether the binding it crosses from and the one it crosses to have one). The board's cloth is laid over
  // its edge: the crest in a little shade under the lip, the lip catching the light (cover.ts, wash)
  float cd = (vCov.y - uCrH.x) * uCrH.y;
  float ck = clamp(.5 - cd / 1.2, 0., 1.) * step(.001, uCrH.x);
  float lip = 1. + mix(uCrH.z, uCrH.w, b3k) * (cd < 0. ? -.3 * clamp(1. + cd / 1.6, 0., 1.) : .12 * clamp(1. - cd / .7, 0., 1.));
  vec3 cloth = mix(mix(uC0, uC1, b3k), mix(uCr0, uCr1, b3k), ck) * lip * tint * (1. - .1 * bed * (1. - b3foil)) * (1. - uImp * near);
  // the ring is light, warm, over whatever it passes
  cloth = mix(cloth, vec3(1., .93, .8), min(b3ring, 1.));
  diffuseColor.rgb = mix(cloth, mix(uF, uW, b3w), b3foil);
}
`;

type CoverU = {
  tG0: { value: Texture };
  tG1: { value: Texture };
  tStamp: { value: Texture };
  uPx: { value: Vector2 };
  uK: { value: number };
  uS: { value: number };
  uN: { value: number };
  uDepth: { value: number };
  uFoilR: { value: number };
  uFoilM: { value: number };
  uW: { value: Color };
  uWR: { value: number };
  uWM: { value: number };
  uC0: { value: Color };
  uC1: { value: Color };
  uCr0: { value: Color };
  uCr1: { value: Color };
  uCrH: { value: Vector4 };
  uF: { value: Color };
  uShC: { value: Color };
  uR: { value: Vector2 };
  uSh: { value: Vector2 };
  uImp: { value: number };
  uDeep: { value: number };
  uBloom: { value: number };
};

function coverMat(u: CoverU, spec: number): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ roughness: 1, metalness: 0, sheen: 1, sheenRoughness: 0.5, sheenColor: new Color(1, 1, 1), envMapIntensity: 1 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = VERT_PARS + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvCov = uv;").replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\nvTx = normalize(normalMatrix * vec3(1., 0., 0.));\nvTy = normalize(normalMatrix * vec3(0., 1., 0.));");
    sh.fragmentShader = FRAG_PARS + sh.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + FRAG_COLOR)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(uR.x, uR.y, b3k), mix(uFoilR, uWR, b3w), b3foil);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = b3foil * mix(uFoilM, uWM, b3w);")
      .replace("#include <normal_fragment_maps>", "{\n  vec3 nt = normalize(vec3(-b3slope.x * uN, b3slope.y * uN, 1.));\n  normal = normalize(vTx * nt.x + vTy * nt.y + normal * nt.z);\n}")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_SHEEN\nmaterial.sheenColor = uShC * (1. - b3foil) * mix(uSh.x, uSh.y, b3k);\n#endif")
      // a dyed cloth is deeper where its light has come round about (bounced in the fibres, through the dye again)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n{\n  vec3 dye = diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, 1e-3));\n  reflectedLight.indirectDiffuse *= mix(vec3(1.), dye, uDeep * (1. - b3foil));\n}");
  };
  m.specularIntensity = spec;
  m.customProgramCacheKey = () => "b3-cover";
  return m;
}

type ClothU = { uCr: { value: Color }; uCrH: { value: number } };
/** The binding's cloth where it is not the cover's face: the boards' edges, the binding at the head and the leaves'
 *  head under it. With a crest (book.ts, `Cover.crest`) the edges take it down to uCrH of the board, as the face
 *  does, and the binding at the head is all of it (its uv, and the leaves' head's, are 0: `spine`, `block`). */
function clothMat(u: ClothU, spec: number): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ roughness: 0.9, specularIntensity: spec, sheen: 1, sheenRoughness: 0.5, sheenColor: new Color(0.5, 0.5, 0.5) });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying float vB3y;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvB3y = uv.y;");
    sh.fragmentShader = "varying float vB3y;\nuniform vec3 uCr;\nuniform float uCrH;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nif (vB3y <= uCrH) diffuseColor.rgb = uCr;");
  };
  m.customProgramCacheKey = () => "b3-cloth";
  return m;
}

/** The leaves' open sides: paper, a leaf at a time across the thickness (a noise that runs along them), and in the
 *  shade of the boards where they meet them. */
function leavesMat(edge: Color, lo: Color, d: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: edge, roughness: 0.93, envMapIntensity: 0.9 });
  const u = { uLo: { value: lo }, uD: { value: d } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 vP;\nvarying vec3 vNo;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;\nvNo = normal;");
    sh.fragmentShader =
      /* glsl */ `varying vec3 vP;\nvarying vec3 vNo;\nuniform vec3 uLo;\nuniform float uD;
float b3h(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float b3n(float x) { float i = floor(x); float f = fract(x); return mix(b3h(i), b3h(i + 1.), f * f * (3. - 2. * f)); }
` +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
{
  float d = -vP.z;
  float along = abs(vNo.x) > .5 ? vP.y : vP.x;
  float k = d * 2.3 + .35 * b3n(along * .045);
  float lines = .62 * b3n(k) + .38 * b3n(k * 2.7 + 9.);
  diffuseColor.rgb = mix(diffuseColor.rgb, uLo, .55 * lines);
  float ao = smoothstep(0., 2.2, d) * smoothstep(0., 2.2, uD - d);
  diffuseColor.rgb *= mix(.5, 1., ao);
}`,
      );
  };
  m.customProgramCacheKey = () => "b3-leaves";
  return m;
}

const lin = (c: RGB) => new Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, SRGBColorSpace);
const hex = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** The paper pasted inside a board: a small diaper printed on it in the cloth's colour, the cloth turned in round
 *  its edges (hunny.css `.bk-in`). */
/** The board's lining, `s` px of it to a px of cover. On the shelf it is never seen, so it is drawn at the cover's
 *  own size there; only the book about to be opened has it as fine as the page it grows to (`fine`). Once it is up
 *  in the GL its canvas is let go (`userData.s` keeps the scale it was drawn at). Marcos, 6 Dec, on an iPhone: the
 *  page thrown out and the shelf made again after a book was read to its end, and the app gone when it was opened
 *  again. Every book's fine lining, made as it arrived, came to some 300 MB of canvas and texture with eighteen. */
function liningOf(c: CoverInfo["colors"], w: number, h: number, s = 1): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * s);
  cv.height = Math.round(h * s);
  const x = cv.getContext("2d")!;
  x.scale(s, s);
  x.fillStyle = hex(c.edge);
  x.fillRect(0, 0, w, h);
  x.fillStyle = hex(c.cloth);
  x.globalAlpha = 0.34;
  for (let yy = 0; yy < h + 7; yy += 7) {
    for (let xx = 0; xx < w + 7; xx += 7) {
      x.beginPath();
      x.arc(xx, yy, 0.75, 0, Math.PI * 2);
      x.arc(xx + 3.5, yy + 3.5, 0.75, 0, Math.PI * 2);
      x.fill();
    }
  }
  x.globalAlpha = 1;
  x.strokeStyle = hex(c.cloth);
  x.lineWidth = 6;
  x.strokeRect(0, 0, w, h);
  x.strokeStyle = "rgba(0,0,0,.25)";
  x.lineWidth = 0.5;
  x.strokeRect(3.25, 3.25, w - 6.5, h - 6.5);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.s = s;
  t.onUpdate = () => letGo(t);
  return t;
}
/** A texture's picture is up in the GL: what it was drawn on is let go (a canvas to nothing, a map's bytes dropped).
 *  It is never sent again: nothing here changes a texture once made, and a lost context ends the books in depth. */
function letGo(t: Texture) {
  const im = t.image as { width?: number; height?: number; data?: unknown } | null;
  t.onUpdate = () => undefined;
  if (!im) return;
  if (typeof HTMLCanvasElement !== "undefined" && im instanceof HTMLCanvasElement) im.width = im.height = 0;
  else if ("data" in im) im.data = null;
}

// ---------- the studio ----------
// What the metal shows and the cloth is lit by, besides the one light: a room dark below and greyer above, a soft
// panel square behind the reader (so foil seen face on is bright, and goes dim as the book turns from it), the key's
// own panel at the upper left, and a strip at the right that lights the leaves' open side and that a turned book
// catches.
function studio(t: Tune): Scene {
  const s = new Scene();
  const room = new SphereGeometry(40, 32, 16);
  const c: number[] = [];
  const p = room.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 40;
    const v = y < 0 ? t.floor + (t.horizon - t.floor) * (1 + y) : t.horizon + (t.sky - t.horizon) * y;
    c.push(v, v, v * 1.02);
  }
  room.setAttribute("color", new Float32BufferAttribute(c, 3));
  s.add(new Mesh(room, new MeshBasicMaterial({ side: BackSide, vertexColors: true })));
  const panel = (dir: Vector3, w: number, h: number, v: number) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(v, v, v * 0.97), side: DoubleSide }));
    m.position.copy(dir).normalize().multiplyScalar(20);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(new Vector3(-0.06, 0.1, 1), t.fw, t.fh, t.front);
  panel(SUN, 9, 9, t.key);
  panel(new Vector3(0.95, 0.15, 0.25), 6, 24, t.rim);
  return s;
}
/** The light, set by eye against the painted shelf (5 Dec): `sun` the lamp, `pd` how far off it stands in book widths
 *  (nearer falls off more across a cover); the room's `floor`, `horizon`, `sky`; the panels' brightness (`front`,
 *  `key`, `rim`) and the front's size (`fw` × `fh`); the cloth's `sheen`, weave relief `n`, `spec`ular share (a dyed
 *  weave is mostly colour), `deep` (light that has bounced in the fibres comes back in the dye's own colour) and the
 *  die's `imp`ression about the foil; the foil's roughness `foilR`. */
type Tune = { sun: number; floor: number; horizon: number; sky: number; front: number; key: number; rim: number; sheen: number; n: number; pd: number; imp: number; foilR: number; fw: number; fh: number; deep: number; spec: number };
const TUNE: Tune = { sun: 2.4, floor: 0.2, horizon: 0.1, sky: 0.2, front: 2.0, key: 3, rim: 5, sheen: 0.15, n: 1.0, pd: 1.3, imp: 0.5, foilR: 0.22, fw: 12, fh: 8, deep: 0.6, spec: 0.3 };

// ---------- the camera ----------
// The world is the screen's, in px, y up: a place on it is drawn where it lies, and in perspective by `p` (0 none, 1
// a viewer `d` px off) about a point. A book lying on the shelf is seen straight on, its front true and nothing of
// its pages showing, as a book faced square is (Marcos, 5 Dec: "you cannot see the pages when is presented up
// front, you were forcing the perspective. I don't need to see pages"); its depth shows when it is turned.
const F = new Matrix4().makeScale(1, -1, 1);
function view(out: Matrix4, W: number, H: number, cx: number, cy: number, p: number, d: number) {
  const ndc = new Matrix4().set(2 / W, 0, 0, -1, 0, 2 / H, 0, 1, 0, 0, -1 / ZR, 0, 0, 0, 0, 1);
  const per = new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -p / d, 1);
  out.copy(ndc).multiply(new Matrix4().makeTranslation(cx, cy, 0)).multiply(per).multiply(new Matrix4().makeTranslation(-cx, -cy, 0));
  return out;
}
/** A transform of the stylesheet's (y down) as the world's (y up). */
const flip = (m: Matrix4) => new Matrix4().multiplyMatrices(F, m).multiply(F);
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** A binding as the book in depth wears it. `crest`: the darker cloth at the head, down to `crestH` of the board,
 *  `h` px high (the cloth itself, and 0, with none: book.ts, `Cover.crest`). */
type Bind = { key: string; leather: boolean; cloth: Color; crest: Color; crestH: number; h: number; sheen: Color; rough: number; shine: number; ground: Texture; lining: CanvasTexture };

type Book = {
  id: string;
  info: CoverInfo | null;
  card: HTMLElement | null;
  view: HTMLCanvasElement; // its picture on the shelf, carried from card to card
  pen: CanvasRenderingContext2D;
  size: string;
  root: Group;
  body: Group;
  leaf: Group;
  cast: Mesh;
  fly: Mesh; // the blank leaf over the first page, seen only as the book opens
  flyAt: number; // how far it is rolled now
  sheets: Mesh[]; // the sheets under it, while it opens past its start (fly)
  front: Mesh;
  backB: Mesh;
  pages: Mesh;
  spineM: Mesh;
  u: CoverU;
  ub: CoverU;
  cover: MeshPhysicalMaterial;
  backM: MeshPhysicalMaterial;
  cloth: MeshPhysicalMaterial;
  clothU: ClothU;
  lining: MeshStandardMaterial;
  bind: Bind | null; // the binding it has (or is crossing to)
  was: Bind | null; // the one it is crossing from
  stampKey: string;
  stampTex: DataTexture | null;
  stampAt: number; // px of foil map to a px of cover: SHELF on the shelf, finer on the turntable
  crossAt: number;
  dipAt: number;
  dipFrom: number;
  stampUp: number; // how far the stamping is up, with the dip
  yaw: number;
  pitch: number;
  ys: Spring;
  ps: Spring;
  turning: boolean;
  ready: boolean; // it has been drawn: its card shows it
  arrive: boolean; // it has just arrived on the shelf: its stamping comes up slowly, as a struck book's does
  arriveAt: number; // when it began to arrive (shelf.ts time), 0 when it is not arriving: see `arrival`
  arriveT: number; // how far into its arrival it is, ms: as far as the time since `arriveAt`, or as its inside allows
  arriveLast: number; // when that was last moved on
  arriveV: number; // how fast its clock runs, of time's (`onward`)
  arriveP: number; // the most of its inside it has seen in hand in this arrival: what it goes by never goes back
  holdK: number; // 0 to 1: how far it has settled into waiting for its inside (its soft sway while it hovers)
  held: boolean; // its canvas reaches as far as a book turned in the hand needs (HL, HT, HR, HB), not as one at rest
  crossed: boolean; // in its arrival, its cloth has begun to cross over the calf
  lying: boolean; // it lies on the shelf in calf, drawn in depth, until it arrives: the placeholder is this book
  queued: boolean; // it is in line to arrive (`lineUp`)
  fetch: boolean; // its arrival is a fetch: its cover stays as it is, the line of light passes over it (`fetch`)
  readyAt: number; // when its card began to show it in depth
  notBefore: number; // it arrives no sooner than this (eva02's replay)
  crossDur: number; // ms the cloth takes to cross over
  away: boolean; // it is in flight or on the turntable: its card does not show it
};

export function shelf3d(o: Shelf3DOpts): Shelf3D | null {
  let started = false; // Bookish: its book has been put on the turntable once
  // ---------- the context ----------
  const glc = document.createElement("canvas");
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas: glc, antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
  } catch {
    return null;
  }
  if (!renderer.capabilities.isWebGL2) {
    renderer.dispose();
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const quiet = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // drawn at the screen's own density, a phone's 3× too (Marcos, 5 Dec: "The text in the book still doesn't look
  // sharp": at 2× and stretched to 3× it was soft), and the stamping from a map of two texels to each of its pixels
  const K = () => Math.min(3, window.devicePixelRatio || 1);
  const SHELF = () => Math.min(6, Math.max(MAP, Math.ceil(2 * K())));

  const scene = new Scene();
  const tune = TUNE;
  // the room is made into the metal's light as the first step of `warmUp`, not here
  const room = studio(tune);
  let env: Texture | null = null;
  // the lamp: near enough that a cover falls off across itself, as one under a real lamp does (no falloff by
  // distance, only by angle), and set off from each book along SUN by as many of its widths as `pd`
  const sun = new PointLight(0xffffff, tune.sun, 0, 0);
  scene.add(sun);
  const at = new Vector3();
  const cam = new OrthographicCamera();
  let lost = false;

  // the book's measures, the stylesheet's (hunny.css: --T, --b, --q)
  const dims = (() => {
    const bk = o.scroller.querySelector<HTMLElement>(".bk");
    const cs = bk ? getComputedStyle(bk) : null;
    const v = (n: string, d: number) => parseFloat(cs?.getPropertyValue(n) ?? "") || d;
    return { T: v("--T", 18), B: v("--b", 2), Q: v("--q", 2.5) };
  })();
  const { T, B, Q } = dims;

  // ---------- what is shared ----------
  const blank = new DataTexture(new Uint8Array([0]), 1, 1, RedFormat, UnsignedByteType);
  blank.needsUpdate = true;
  const grounds = new Map<string, Texture>();
  const geos = new Map<string, { board: BufferGeometry; pages: BufferGeometry; spine: BufferGeometry; cast: BufferGeometry; w: number; h: number }>();
  const linings = new Map<string, CanvasTexture>();
  let leaves: MeshStandardMaterial | null = null;
  let paper: MeshStandardMaterial | null = null;
  let flyPaper: MeshStandardMaterial | null = null;
  // A sheet the book passes as it opens (fly): its page on its face as the page itself shows it (`uCut`: the part of
  // the picture the book's page is cut to), plain paper behind, either a little darker as it goes edge-on. Raw colours
  // in and out, as the page's own. Its program is made with the rest (warmUp), on `sheetProto`. Pushed back in depth
  // as the blank leaf is (a book tipped has steep depth, and that push is by it), so they lie in their order under it.
  const sheetMat = () =>
    new ShaderMaterial({
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2,
      uniforms: { tFace: { value: blank as Texture }, uHas: { value: 0 }, uCut: { value: new Vector4(0, 1, 1, 0) }, uPaper: { value: new Vector3(1, 1, 1) } },
      vertexShader:
        "varying vec2 vU;\nvarying float vL;\nvoid main() {\n  vU = uv;\n  vec3 n = normalize(normalMatrix * normal);\n  vL = mix(.74, 1., pow(abs(n.z), .6));\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);\n}",
      fragmentShader:
        "uniform sampler2D tFace;\nuniform float uHas;\nuniform vec4 uCut;\nuniform vec3 uPaper;\nvarying vec2 vU;\nvarying float vL;\nvoid main() {\n  vec3 c = uPaper;\n  if (gl_FrontFacing && uHas > .5) c = texture2D(tFace, vec2(uCut.x + vU.x * uCut.y, 1. - (1. - vU.y) * uCut.z)).rgb;\n  gl_FragColor = vec4(c * vL, 1.);\n}",
    });
  const sheetProto = new Mesh(new PlaneGeometry(1, 1), sheetMat());
  sheetProto.frustumCulled = false;
  function geoOf(w: number, h: number, r: number) {
    const key = `${w.toFixed(2)}x${h.toFixed(2)}`;
    let g = geos.get(key);
    if (!g) {
      const cast = new PlaneGeometry(w, h);
      cast.translate(w / 2, -h / 2, 0);
      g = { board: slab(w, h, B, Math.max(r / 2, B / 2 + 0.2), Math.max(r, B / 2 + 0.2)), pages: block(w - 2 * Q, h - Q, T - 2 * B, 0.45), spine: spine(w, T, 1.3, 3), cast, w, h };
      geos.set(key, g);
    }
    return g;
  }
  function groundOf(i: CoverInfo): Texture {
    const key = `${i.w.toFixed(2)}x${i.h.toFixed(2)}|${i.leather}|${i.r}`;
    let t = grounds.get(key);
    if (t) return t;
    const { W, H, h, tint } = i.ground(MAP);
    const d = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const k = y * W + x;
        const gx = (h[x < W - 1 ? k + 1 : k] - h[x > 0 ? k - 1 : k]) * 0.5;
        const gy = (h[y < H - 1 ? k + W : k] - h[y > 0 ? k - W : k]) * 0.5;
        d[k * 4] = clamp(Math.round(128 + gx * 63.5), 0, 255);
        d[k * 4 + 1] = clamp(Math.round(128 + gy * 63.5), 0, 255);
        d[k * 4 + 2] = clamp(Math.round(((tint[k] - 0.6) / 0.8) * 255), 0, 255);
        d[k * 4 + 3] = 255;
      }
    }
    t = new DataTexture(d, W, H, RGBAFormat, UnsignedByteType);
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.anisotropy = 4;
    t.needsUpdate = true;
    const g = t;
    t.onUpdate = () => letGo(g);
    grounds.set(key, t);
    return t;
  }
  function bindOf(i: CoverInfo): Bind {
    const c = i.colors;
    const lkey = `${i.binding}|${i.w.toFixed(1)}`;
    let lining = linings.get(lkey);
    if (!lining) {
      lining = liningOf(c, i.w, i.h);
      linings.set(lkey, lining);
    }
    const cloth = lin(c.cloth);
    return {
      key: `${i.binding}|${i.leather}`,
      leather: i.leather,
      cloth,
      crest: c.crestH > 0 ? lin(c.crest) : cloth,
      crestH: c.crestH,
      h: i.h,
      sheen: lin(c.hi).multiplyScalar(tune.sheen),
      rough: i.leather ? 0.52 : 0.9,
      shine: i.leather ? 0.12 : 0.85,
      ground: groundOf(i),
      lining,
    };
  }

  // ---------- the books ----------
  const books = new Map<string, Book>();
  function bookOf(card: Element | null): Book | null {
    const id = (card as HTMLElement | null)?.dataset?.book;
    const b = id ? books.get(id) : undefined;
    return b && b.card === card ? b : null;
  }
  function make(id: string): Book {
    const view = document.createElement("canvas");
    view.className = "b3";
    view.setAttribute("aria-hidden", "true");
    const u = (): CoverU => ({
      tG0: { value: blank },
      tG1: { value: blank },
      tStamp: { value: blank },
      uPx: { value: new Vector2(1, 1) },
      uK: { value: 1 },
      uS: { value: 0 },
      uN: { value: tune.n },
      uDepth: { value: 0.3 * MAP },
      uFoilR: { value: tune.foilR },
      uFoilM: { value: 1 },
      uW: { value: new Color() },
      uWR: { value: 0.27 },
      uWM: { value: 1 },
      uC0: { value: new Color() },
      uC1: { value: new Color() },
      uCr0: { value: new Color() },
      uCr1: { value: new Color() },
      uCrH: { value: new Vector4() },
      uF: { value: new Color() },
      uShC: { value: new Color() },
      uR: { value: new Vector2(0.9, 0.9) },
      uSh: { value: new Vector2(1, 1) },
      uImp: { value: tune.imp },
      uDeep: { value: tune.deep },
      uBloom: { value: 0 },
    });
    const cu = u();
    const bu = u();
    const cover = coverMat(cu, tune.spec);
    const backM = coverMat(bu, tune.spec);
    const clothU: ClothU = { uCr: { value: new Color() }, uCrH: { value: 0 } };
    const cloth = clothMat(clothU, tune.spec);
    const lining = new MeshStandardMaterial({ roughness: 0.88, envMapIntensity: 0.8 });
    const root = new Group();
    root.matrixAutoUpdate = false;
    const body = new Group();
    const leaf = new Group();
    const castM = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uCast: { value: 0 }, uReach: { value: 1 } },
      vertexShader: "varying vec2 vU;\nvoid main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      // the board's shadow on the page: all of it while the board is nearly shut, drawn back to the hinge as it
      // rises (hunny.css `.bk-cast`)
      fragmentShader:
        "varying vec2 vU;\nuniform float uCast;\nuniform float uReach;\nvoid main() {\n  float t = (1. - vU.y) / max(uReach, .05);\n  float a = t < .55 ? mix(.5, .28, t / .55) : mix(.28, 0., clamp((t - .55) / .45, 0., 1.));\n  gl_FragColor = vec4(0., 0., 0., a * uCast);\n}",
    });
    const cast = new Mesh(new BufferGeometry(), castM);
    cast.position.z = -B + 0.05;
    cast.renderOrder = 1;
    const fly = new Mesh(new BufferGeometry());
    fly.visible = false;
    const front = new Mesh(new BufferGeometry(), [cover, lining, cloth]);
    const backB = new Mesh(new BufferGeometry(), [backM, lining, cloth]);
    backB.rotation.y = Math.PI;
    const pages = new Mesh(new BufferGeometry(), cloth);
    const spineM = new Mesh(new BufferGeometry(), cloth);
    body.add(backB, pages, spineM);
    leaf.add(front);
    root.add(body, leaf, cast, fly);
    root.traverse((m) => (m.frustumCulled = false));
    const b: Book = {
      id,
      info: null,
      card: null,
      view,
      pen: view.getContext("2d")!,
      size: "",
      root,
      body,
      leaf,
      cast,
      fly,
      flyAt: -1,
      sheets: [],
      front,
      backB,
      pages,
      spineM,
      u: cu,
      ub: bu,
      cover,
      backM,
      cloth,
      clothU,
      lining,
      bind: null,
      was: null,
      stampKey: "",
      stampTex: null,
      stampAt: SHELF(),
      crossAt: 0,
      dipAt: 0,
      dipFrom: 0,
      stampUp: 1,
      yaw: 0,
      pitch: 0,
      ys: null as unknown as Spring,
      ps: null as unknown as Spring,
      turning: false,
      ready: false,
      arrive: false,
      arriveAt: 0,
      arriveT: 0,
      arriveLast: 0,
      arriveV: 0,
      arriveP: 0,
      holdK: 0,
      held: false,
      crossed: false,
      lying: false,
      queued: false,
      fetch: false,
      readyAt: 0,
      notBefore: 0,
      crossDur: 700,
      away: false,
    };
    b.ys = new Spring(0, (v) => ((b.yaw = v), need(b)));
    b.ps = new Spring(0, (v) => ((b.pitch = v), need(b)));
    books.set(id, b);
    return b;
  }
  /** Fit the book to its cover: its parts to the cover's size, its paper to the stylesheet's. */
  function shape(b: Book, i: CoverInfo) {
    const key = `${i.w.toFixed(2)}x${i.h.toFixed(2)}|${i.r}`;
    if (b.size === key) return;
    b.size = key;
    const g = geoOf(i.w, i.h, i.r);
    b.front.geometry = g.board;
    b.backB.geometry = g.board;
    b.backB.position.set(i.w, 0, -T);
    b.pages.geometry = g.pages;
    b.pages.position.set(Q, 0, -B);
    b.spineM.geometry = g.spine;
    b.cast.geometry = g.cast;
    if (!leaves) {
      leaves = leavesMat(lin(i.colors.edge), lin(i.colors.edgeDeep), T - 2 * B);
      paper = new MeshStandardMaterial({ color: lin(i.colors.edge), roughness: 0.9, envMapIntensity: 0.9 });
      // the blank leaf: both its faces, and under the board's shadow, which lies on it
      flyPaper = new MeshStandardMaterial({ color: lin(i.colors.edge), roughness: 0.92, envMapIntensity: 0.9, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    }
    b.fly.geometry.dispose();
    b.fly.geometry = new PlaneGeometry(i.w, i.h, 14, 48);
    b.fly.geometry.translate(i.w / 2, -i.h / 2, 0);
    b.fly.userData.rest = Float32Array.from(b.fly.geometry.attributes.position.array as ArrayLike<number>);
    b.fly.material = flyPaper!;
    b.flyAt = -1;
    b.pages.material = [leaves, leaves, b.cloth, leaves, paper!, paper!];
  }
  /** Wear a binding: at once, or crossing over to it (the book has arrived: the calf to its cloth, as cover.ts).
   *  `again`: cross over to the binding it wears already (a fetch: only the bloom's line of light shows). */
  function wear(b: Book, to: Bind, cross: boolean, bloom = false, again = false) {
    const from = b.bind;
    b.was = cross && from && (from.key !== to.key || again) ? from : null;
    b.bind = to;
    b.crossAt = b.was && !quiet() ? performance.now() : 0;
    b.crossDur = bloom ? 1000 : 700;
    for (const u of [b.u, b.ub]) {
      u.uBloom.value = bloom && b.crossAt ? 1 : 0;
      u.tG0.value = (b.was ?? to).ground;
      u.tG1.value = to.ground;
      u.uC0.value.copy((b.was ?? to).cloth);
      u.uC1.value.copy(to.cloth);
      u.uCr0.value.copy((b.was ?? to).crest);
      u.uCr1.value.copy(to.crest);
      u.uCrH.value.set(Math.max((b.was ?? to).crestH, to.crestH), to.h, (b.was ?? to).crestH > 0 ? 1 : 0, to.crestH > 0 ? 1 : 0);
      u.uR.value.set((b.was ?? to).rough, to.rough);
      u.uSh.value.set((b.was ?? to).shine, to.shine);
      u.uShC.value.copy(to.sheen);
      u.uK.value = b.crossAt ? 0 : 1;
    }
    b.lining.map = to.lining;
    b.lining.needsUpdate = true;
    tone(b);
  }
  /** The cloth's edges and the binding take the cover's colour as it crosses over (the binding, and the edges at the
   *  head, a crest's: `clothMat`). */
  function tone(b: Book) {
    // in a bloom the edges are the last of the board it reaches
    const k = b.u.uBloom.value ? b.u.uK.value ** 2.2 : b.u.uK.value;
    const to = b.bind!;
    const from = b.was ?? to;
    b.cloth.color.lerpColors(from.cloth, to.cloth, k);
    b.clothU.uCr.value.lerpColors(from.crest, to.crest, k);
    b.clothU.uCrH.value = Math.max(from.crestH, to.crestH);
    b.cloth.sheenColor.lerpColors(from.sheen, to.sheen, k).multiplyScalar(from.shine + (to.shine - from.shine) * k);
    b.cloth.roughness = from.rough + (to.rough - from.rough) * k;
  }
  function stampOf(b: Book, i: CoverInfo, at = b.stampAt) {
    const key = `${i.key}|${at}`;
    if (b.stampKey === key) return;
    const data = i.stamp(at);
    // its drawing not in hand (cover.ts): the stamp it has stays, and it is struck again when the drawing is in
    if (!data && b.stampTex) return;
    b.stampKey = key;
    b.stampAt = at;
    const W = Math.round(i.w * at);
    const H = Math.round(i.h * at);
    b.stampTex?.dispose();
    b.stampTex = null;
    if (data) {
      // red: where the foil is; green: how much of it is the words' own (cover.ts strikes those with no red)
      const r = new Uint8Array(W * H * 2);
      for (let k = 0; k < W * H; k++) {
        const a = data[k * 4 + 3];
        r[k * 2] = a;
        r[k * 2 + 1] = Math.round((a * (255 - data[k * 4])) / 255);
      }
      const t = new DataTexture(r, W, H, RGFormat, UnsignedByteType);
      t.unpackAlignment = 1;
      t.generateMipmaps = true;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.anisotropy = 4;
      t.needsUpdate = true;
      t.onUpdate = () => letGo(t);
      b.stampTex = t;
    }
    b.u.tStamp.value = b.stampTex ?? blank;
    // the bed's walls and the die's impression reach as far on the cover at any scale of the map (MAP's px): a finer
    // map only draws the edges finer
    b.u.uPx.value.set(1 / Math.round(i.w * MAP), 1 / Math.round(i.h * MAP));
    const [, foil = "", words = foil] = i.binding.split("|");
    b.u.uF.value.copy(lin(i.colors.foil));
    b.u.uW.value.copy(lin(i.colors.word));
    // a pigment foil (ink, black, brick, bronze, chocolate and old gold, for a pale cloth) is not metal (bronze as metal caught the light in
    // a pale patch across Cuentos cortos' drawing: Marcos, 9 Dec, "Why does it look faded on the top right corner"); the metals are a little rough, gold most
    const pigment = (f: string) => f === "ink" || f === "black" || f === "brick" || f === "bronze" || f === "chocolate" || f === "oldgold";
    b.u.uFoilM.value = pigment(foil) ? 0 : 1;
    b.u.uFoilR.value = pigment(foil) ? 0.42 : foil === "gold" ? 0.32 : 0.27;
    b.u.uWM.value = pigment(words) ? 0 : 1;
    b.u.uWR.value = pigment(words) ? 0.42 : words === "gold" ? 0.32 : 0.27;
  }

  // ---------- the screen's density ----------
  // A book at rest is drawn only when something about it changes, at the screen's density as it is then. In the app
  // the page can be laid out, and its books drawn, before its view is at the phone's 3× (Marcos, 5 Dec, on an
  // iPhone: the cover soft all over after it arrived, cloth, type and drawing alike, and sharp once the book had
  // been opened and put back): so when the density changes every book is drawn again at it, its stamping struck
  // again from a map as fine as it now needs.
  let dens = K();
  function sharpen() {
    const k = K();
    if (k === dens || dead || lost) return;
    dens = k;
    for (const b of books.values()) {
      if (b.info && table?.b !== b) stampOf(b, b.info, SHELF());
      need(b);
    }
    relay();
  }
  let densQ: MediaQueryList | null = null;
  const onDens = () => {
    densQ?.removeEventListener?.("change", onDens);
    densQ = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`) ?? null;
    densQ?.addEventListener?.("change", onDens);
    sharpen();
  };
  onDens();
  // And what the phone shows of a canvas can stay at the scale it was first shown at while the page around it is
  // drawn again: Marcos, 5 Dec, in the Claude app on his iPhone, both covers soft after they arrived while every
  // canvas was at the screen's 3× (eva01's readout: the drawing was fine) and the type beside them sharp, and both
  // sharp once a book had been opened and put back, the one not opened too. A canvas taken out of the page and put
  // back is shown afresh, as it is. So each book's picture is put back in its place, the same canvas holding the same
  // drawing (nothing is seen to go), once an arrival is over, again once the shelf is quiet after it, when the
  // screen's density changes, and when the page is seen again.
  function relay() {
    if (dead || lost) return;
    for (const b of books.values()) {
      const p = b.view.parentNode;
      if (!p || b.away || table?.b === b) continue;
      p.insertBefore(b.view, b.view.nextSibling);
      need(b);
    }
  }
  const onSeen = () => {
    if (document.visibilityState !== "visible") return;
    sharpen();
    relay();
  };
  window.addEventListener("resize", sharpen);
  document.addEventListener("visibilitychange", onSeen);
  window.addEventListener("pageshow", onSeen);
  // and a look once a second, since a change of density need not be told of at all (it was not in testing)
  const densT = window.setInterval(sharpen, 1000);

  // ---------- the cover's news (cover.ts) ----------
  const jobs = new Map<Book, boolean>(); // books to be made again, and whether they were struck
  let dipped = false;
  function onCover(i: CoverInfo, struck: boolean) {
    const b = books.get(i.id) ?? make(i.id);
    // (never off a card on the page onto one that is not: cover.ts `lay`)
    if (b.card && b.card !== i.card && b.card.isConnected && !i.card.isConnected) return;
    if (b.card !== i.card) {
      b.card?.classList.remove("b3on", "b3turn");
      b.card = i.card;
      // the book's one canvas goes with it to its new card, showing what it showed
      i.card.appendChild(b.view);
      if (b.ready && !lost) {
        i.card.classList.add("b3on");
        o.shown?.(i.card);
      }
    }
    b.info = i;
    jobs.set(b, (jobs.get(b) ?? false) || struck);
    run();
  }
  function onDip(on: boolean) {
    dipped = on;
    const now = performance.now();
    for (const b of books.values()) {
      // one lying in calf, or arriving, has nothing stamped to dip yet: its stamping comes with its arrival
      if (b.lying || (b.arriveAt && !b.arrive)) continue;
      b.dipFrom = b.stampUp;
      b.dipAt = quiet() ? 0 : now;
      if (!b.dipAt) b.stampUp = on ? 0 : 1;
      need(b);
    }
  }
  /** Make one book again from its cover's news. Says whether it did anything. */
  function remake(b: Book, struck: boolean) {
    const i = b.info;
    if (!i || !i.card.isConnected) return false;
    shape(b, i);
    const to = bindOf(i);
    // a book lying in calf keeps it, and one arriving keeps it until its cloth is to cross over (`arrival`)
    const holding = b.lying || (b.arriveAt > 0 && !b.crossed);
    if (!holding && (!b.bind || b.bind.key !== to.key || b.bind.ground !== to.ground)) wear(b, to, struck && !!b.bind && b.ready);
    const had = b.stampKey;
    stampOf(b, i);
    if (struck && had !== b.stampKey && b.ready && !b.lying && !b.arriveAt && !quiet()) {
      // the stamping comes up a moment after the cloth begins to cross (cover.ts)
      b.dipFrom = 0;
      b.stampUp = 0;
      b.dipAt = performance.now() + (b.crossAt ? 200 : 0);
    }
    need(b);
    return true;
  }

  // ---------- drawing ----------
  let raf = 0;
  const dirty = new Set<Book>();
  function need(b: Book) {
    dirty.add(b);
    run();
  }
  function run() {
    if (!raf && !dead) raf = requestAnimationFrame(tick);
  }
  const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
  function tick(now: number) {
    raf = 0;
    if (dead || lost) return;
    let more = false;
    // one book's maps a frame: the shelf is not held up while they are made
    const t0 = performance.now();
    for (const [b, struck] of jobs) {
      jobs.delete(b);
      remake(b, struck);
      if (performance.now() - t0 > 10) break;
    }
    if (jobs.size) more = true;
    for (const b of books.values()) {
      if (b.arriveAt) {
        const t = onward(b, now);
        // its cloth blooms through the calf as it begins to wiggle, and its stamping comes up as the wiggle dies
        if (t >= ARRIVE.cross && !b.crossed && b.info) {
          b.crossed = true;
          wear(b, bindOf(b.info), true, true, b.fetch);
        }
        if (t >= ARRIVE.stamp && b.stampUp === 0 && !b.dipAt) {
          b.arrive = true;
          b.dipFrom = 0;
          b.dipAt = now;
        }
        if (t >= ARRIVE.all) {
          b.arriveAt = 0;
          b.fetch = false;
          if (likely(b)) fineSoon(b);
          relay();
        } else more = true;
        dirty.add(b);
      }
      if (b.crossAt) {
        // an arriving book's cloth blooms on its arrival's clock, so it spreads as its inside comes in
        const t = b.arriveAt && b.u.uBloom.value ? b.arriveT - ARRIVE.cross : now - b.crossAt;
        const k = b.u.uBloom.value ? t / b.crossDur : ease(t / b.crossDur);
        b.u.uK.value = b.ub.uK.value = Math.min(1, k);
        tone(b);
        if (t >= b.crossDur) {
          b.crossAt = 0;
          b.was = null;
        } else more = true;
        dirty.add(b);
      }
      if (b.dipAt) {
        const to = dipped ? 0 : 1;
        // and its stamping comes up on that clock too
        const t = b.arrive && b.arriveAt ? (b.arriveT - ARRIVE.stamp) / 600 : (now - b.dipAt) / (b.dipFrom === 0 && to === 1 && (b.crossAt || b.arrive) ? 600 : 160);
        b.stampUp = t <= 0 ? b.dipFrom : b.dipFrom + (to - b.dipFrom) * ease(t);
        if (t >= 1) {
          b.dipAt = 0;
          b.arrive = false;
          b.stampUp = to;
        } else more = true;
        dirty.add(b);
      }
    }
    // nothing is drawn until the programs are made (`warmUp`); what is waiting waits
    if (warm === "yes") {
      // as many books as a frame has room for; the rest next time
      const t1 = performance.now();
      for (const b of dirty) {
        dirty.delete(b);
        if (b.bind && !b.away) onCard(b);
        if (dirty.size && performance.now() - t1 > 12) {
          more = true;
          break;
        }
      }
    } else if (warm === "no") {
      const first = [...dirty].find((b) => b.bind);
      if (first) warmUp(first);
    }
    if (more) run();
    else sharpen();
  }
  // The programs a book is drawn with are made before the first is drawn, and where the browser can make them off
  // the page's thread (KHR_parallel_shader_compile) they are: the shelf is not held up while they are. Until then
  // the painted books are what there is.
  // Where it cannot, each is made on a turn of the thread of its own, so what the page has to do (a book arriving,
  // a finger) gets in between.
  let warm: "no" | "going" | "yes" = "no";
  function warmUp(b: Book) {
    warm = "going";
    const done = () => {
      if (dead || lost) return;
      warm = "yes";
      run();
    };
    const steps: (() => void)[] = [
      () => {
        const pmrem = new PMREMGenerator(renderer);
        env = pmrem.fromScene(room, 0.02).texture;
        pmrem.dispose();
        scene.environment = env;
      },
    ];
    const parallel = renderer.extensions.has("KHR_parallel_shader_compile");
    if (parallel)
      steps.push(() => {
        scene.add(b.root);
        // the parts only seen in flight too (the blank leaf, the board's shadow), or the first book to open waits
        // for them
        b.fly.visible = b.cast.visible = true;
        b.root.add(sheetProto);
        const ready = Promise.all([renderer.compileAsync(scene, cam), renderer.compileAsync(shelfScene, cam), renderer.compileAsync(quadScene, cam)]);
        b.fly.visible = b.cast.visible = false;
        b.root.remove(sheetProto);
        scene.remove(b.root);
        ready.then(done, done);
      });
    else {
      const one = new Scene();
      const meshes: Mesh[] = [];
      b.root.traverse((m) => void ((m as Mesh).isMesh && meshes.push(m as Mesh)));
      for (const m of meshes)
        steps.push(() => {
          const home = m.parent;
          const seen = m.visible;
          m.visible = true;
          one.add(m);
          renderer.compile(one, cam, scene);
          home?.add(m);
          m.visible = seen;
        });
      steps.push(() => {
        const m = new Mesh(b.front.geometry, caster);
        one.add(m);
        renderer.compile(one, cam);
        one.remove(m);
      });
      steps.push(() => {
        one.add(sheetProto);
        renderer.compile(one, cam, scene);
        one.remove(sheetProto);
      });
      steps.push(() => renderer.compile(shelfScene, cam));
      steps.push(() => renderer.compile(quadScene, cam));
      // the browser goes on making them after it has been asked: a moment's grace before the first is used, which
      // is when the page would wait for whatever is left
      steps.push(() => void setTimeout(done, 400));
    }
    let n = 0;
    const next = () => {
      if (dead || lost) return;
      const f = steps[n++];
      if (!f) return;
      f();
      if (n < steps.length) setTimeout(next, 0);
    };
    setTimeout(next, 0);
  }
  // Only what the book can reach is drawn and carried over (a book in flight is a small part of a large sheet): its
  // bounds, with the board swung up on its hinge, and the shadow's plane, through the camera; [x0, y0, x1, y1] in
  // the sheet's px from its top left. Each pen remembers what it was last given, so that is what it wipes.
  const corner = new Vector3();
  const pvm = new Matrix4();
  const was = new WeakMap<CanvasRenderingContext2D, number[]>();
  function reach(b: Book, proj: Matrix4, model: Matrix4, shadow: Shadow | null, vw: number, vh: number): number[] {
    const i = b.info;
    if (!i) return [0, 0, vw, vh];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let behind = false;
    const take = (m: Matrix4, x: number, y: number, z: number) => {
      const e = pvm.multiplyMatrices(proj, m).elements;
      if (e[3] * x + e[7] * y + e[11] * z + e[15] < 0.01) behind = true;
      corner.set(x, y, z).applyMatrix4(pvm);
      const sx = ((corner.x + 1) / 2) * vw;
      const sy = ((1 - corner.y) / 2) * vh;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    };
    const m = 6;
    for (const x of [-m, i.w + m]) for (const y of [-i.h - m, i.h + m]) for (const z of [-T - m, i.h + m]) take(model, x, y, z);
    if (shadow) for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) take(shadow.at, x, y, 0);
    if (behind || !Number.isFinite(x0 + y0 + x1 + y1)) return [0, 0, vw, vh];
    return [clamp(Math.floor(x0), 0, vw), clamp(Math.floor(y0), 0, vh), clamp(Math.ceil(x1), 0, vw), clamp(Math.ceil(y1), 0, vh)];
  }
  /** Roll the blank leaf `f` of the way off the page, as a hand turns a page by its corner: it lifts at the foot's
   *  outer corner first, over a roll that sweeps up the page to the hinge, squaring as it goes, past which the leaf
   *  lies turned over the top. The roll tightens on the way, so the leaf ends flat over the board, a hair above its
   *  lining. In the book's own px: x from 0 to w, s down the page from the hinge (y = −s), z toward the reader. */
  function curl(b: Book, f: number) {
    if (Math.abs(b.flyAt - f) < 1e-4 || !b.info) return;
    b.flyAt = f;
    roll(b.fly, b.info.w, b.info.h, f, 0);
  }
  /** The same for any leaf of the book (a sheet it passes: `dz` under the blank leaf while it lies, as far over it
   *  once it has gone over, so the sheets lie in their order on either side). */
  function roll(m: Mesh, w: number, h: number, f: number, dz: number) {
    const rest = m.userData.rest as Float32Array;
    const pos = m.geometry.attributes.position;
    const z0 = -B + 0.02 - dz;
    const a = 0.5 * (1 - f); // the roll's slant: the outer corner leads, squaring to the hinge
    const nx = Math.sin(a);
    const ns = Math.cos(a);
    const d = w * nx + (1 - f) * h * ns; // where the roll is: past the foot's corner, to the hinge
    const R = Math.max(0.4, h * (0.004 + 0.16 * (1 - f)));
    const Rz = Math.max(R, B + 0.2) + dz; // never lower than the board it lies on once over
    for (let k = 0; k < pos.count; k++) {
      const x = rest[k * 3];
      const s = -rest[k * 3 + 1];
      const dl = x * nx + s * ns - d;
      if (dl <= 0) {
        pos.setXYZ(k, x, -s, z0);
        continue;
      }
      const px = x - dl * nx;
      const ps = s - dl * ns;
      const u = dl / R;
      let X: number;
      let S: number;
      let Z: number;
      if (u <= Math.PI) {
        X = px + nx * R * Math.sin(u);
        S = ps + ns * R * Math.sin(u);
        Z = z0 + Rz * (1 - Math.cos(u));
      } else {
        X = px - nx * (dl - Math.PI * R);
        S = ps - ns * (dl - Math.PI * R);
        Z = z0 + 2 * Rz;
      }
      // over the top it lies on the board, which is not quite flat there (reader.ts swings it to 176°)
      if (S < 0) Z += -S * 0.08;
      pos.setXYZ(k, X, -S, Z);
    }
    pos.needsUpdate = true;
    m.geometry.computeVertexNormals();
  }
  /** Render this book as it is posed: into `pen`, a W × H px world (y up, its origin the canvas's top-left) at `k`
   *  device px a px. `part`: all of it, or only its body (with its shadow) or its board (with the board's shadow on
   *  the page), for the two layers about the page in flight. */
  function render(b: Book, pen: CanvasRenderingContext2D, W: number, H: number, k: number, proj: Matrix4, model: Matrix4, part: "all" | "body" | "board", shadow: Shadow | null) {
    const vw = Math.round(W * k);
    const vh = Math.round(H * k);
    if (glc.width < vw || glc.height < vh) renderer.setSize(Math.max(glc.width, vw), Math.max(glc.height, vh), false);
    const [rx0, ry0, rx1, ry1] = reach(b, proj, model, shadow, vw, vh);
    const rw = rx1 - rx0;
    const rh = ry1 - ry0;
    const last = was.get(pen);
    if (last) pen.clearRect(last[0], last[1], last[2] - last[0], last[3] - last[1]);
    else pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
    was.set(pen, [rx0, ry0, rx1, ry1]);
    if (rw <= 0 || rh <= 0) return;
    b.u.uS.value = b.stampUp;
    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, vw, vh);
    renderer.setScissor(rx0, vh - ry1, rw, rh);
    renderer.setScissorTest(true);
    renderer.clear(true, true, true);
    cam.projectionMatrix.copy(proj);
    cam.projectionMatrixInverse.copy(proj).invert();
    b.root.matrix.copy(model);
    b.root.matrixWorldNeedsUpdate = true;
    const bw = b.info?.w ?? 120;
    at.set(bw / 2, -(b.info?.h ?? 180) / 2, 0).applyMatrix4(model);
    sun.position.copy(SUN).multiplyScalar(tune.pd * bw * model.getMaxScaleOnAxis()).add(at);
    b.body.visible = part !== "board";
    b.leaf.visible = part !== "body";
    b.cast.visible = part === "board" && b.cast.userData.on === true;
    b.fly.visible = part === "board" && b.fly.userData.on === true;
    for (const m of b.sheets) m.visible = part === "board" && m.userData.on === true;
    scene.add(b.root);
    if (shadow && part !== "board") {
      plane.visible = true;
      plane.matrix.copy(shadow.at);
      plane.matrixWorldNeedsUpdate = true;
      planeM.uniforms.tSh.value = shadow.rt.texture;
      planeM.uniforms.uO.value = shadow.o;
    } else plane.visible = false;
    if (plane.visible) renderer.render(shelfScene, cam);
    renderer.render(scene, cam);
    scene.remove(b.root);
    pen.drawImage(glc, rx0, glc.height - vh + ry0, rw, rh, rx0, ry0, rw, rh);
  }

  // ---------- the shadow on the shelf ----------
  // Soft where it falls, tight where the book touches: what of the book is near the shelf is drawn down onto it
  // along the light (red: how near, for the touch; green: how high, for the cast), and blurred, each its own amount.
  type Shadow = { rt: WebGLRenderTarget; at: Matrix4; o: number };
  const caster = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { uMin: { value: new Vector2() }, uMax: { value: new Vector2() }, uZ: { value: 0 }, uFall: { value: 90 }, uOff: { value: new Vector2(-SUN.x / SUN.z, -SUN.y / SUN.z) }, uA: { value: new Matrix4() } },
    vertexShader:
      "uniform vec2 uMin;\nuniform vec2 uMax;\nuniform float uZ;\nuniform vec2 uOff;\nuniform mat4 uA;\nvarying float vH;\nvoid main() {\n  vec4 wp = uA * modelMatrix * vec4(position, 1.);\n  float h = wp.z - uZ;\n  vH = h;\n  vec2 p = wp.xy + uOff * max(h, 0.);\n  gl_Position = vec4((p - uMin) / (uMax - uMin) * 2. - 1., clamp(h / 400., -1., 1.), 1.);\n}",
    fragmentShader: "uniform float uFall;\nvarying float vH;\nvoid main() { float h = max(vH, 0.); gl_FragColor = vec4(exp(-h / 2.4), clamp(1. - h / uFall, 0., 1.), 0., 1.); }",
  });
  const blur = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { t: { value: null as Texture | null }, uDir: { value: new Vector2() } },
    vertexShader: "varying vec2 vU;\nvoid main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader:
      "uniform sampler2D t;\nuniform vec2 uDir;\nvarying vec2 vU;\nvoid main() {\n  vec2 s = vec2(0.);\n  vec2 w = vec2(0.);\n  for (int i = -7; i <= 7; i++) {\n    float x = float(i);\n    vec2 k = vec2(exp(-x * x / 1.6), exp(-x * x / 22.));\n    vec2 c = texture2D(t, vU + uDir * x).rg;\n    s += c * k;\n    w += k;\n  }\n  gl_FragColor = vec4(s / w, 0., 1.);\n}",
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), blur);
  quad.frustumCulled = false;
  const quadScene = new Scene();
  quadScene.add(quad);
  // drawn first, on its own, under whatever of the book it lies across: a book turned back past the shelf's face is
  // still a book held up in front of it, never one sunk into it
  const planeM = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { tSh: { value: null as Texture | null }, uO: { value: 1 } },
    vertexShader: "varying vec2 vU;\nvoid main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform sampler2D tSh;\nuniform float uO;\nvarying vec2 vU;\nvoid main() { vec2 s = texture2D(tSh, vU).rg; gl_FragColor = vec4(0., 0., 0., clamp(.62 * s.r + .5 * s.g, 0., .8) * uO); }",
  });
  const plane = new Mesh(new PlaneGeometry(1, 1), planeM);
  plane.matrixAutoUpdate = false;
  plane.frustumCulled = false;
  const shelfScene = new Scene();
  shelfScene.add(plane);
  const rtOpts = { depthBuffer: true, stencilBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter };
  const tmp = new WebGLRenderTarget(4, 4, rtOpts);
  const rests = new Map<string, WebGLRenderTarget>();
  let live: WebGLRenderTarget | null = null;
  /** Cast this book's shadow, posed by `model`, on the shelf at depth `z` over the world's region [x0, x1] × [y0, y1],
   *  into `rt` (sized for it, a texel to 1.5 px). `spread`: how much softer than at rest; `fall`: how high above the
   *  shelf a part of the book still casts. */
  function castShadow(b: Book, model: Matrix4, x0: number, x1: number, y0: number, y1: number, z: number, rt: WebGLRenderTarget, spread = 1, fall = 90) {
    const w = Math.max(4, Math.ceil((x1 - x0) / 1.5));
    const h = Math.max(4, Math.ceil((y1 - y0) / 1.5));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    if (tmp.width !== w || tmp.height !== h) tmp.setSize(w, h);
    caster.uniforms.uMin.value.set(x0, y0);
    caster.uniforms.uMax.value.set(x1, y1);
    caster.uniforms.uZ.value = z;
    caster.uniforms.uFall.value = fall;
    caster.uniforms.uA.value.identity();
    b.root.matrix.copy(model);
    b.root.matrixWorldNeedsUpdate = true;
    b.body.visible = b.leaf.visible = true;
    b.cast.visible = b.fly.visible = false;
    for (const m of b.sheets) m.visible = false;
    plane.visible = false;
    scene.add(b.root);
    scene.overrideMaterial = caster;
    renderer.setScissorTest(false);
    renderer.setRenderTarget(rt);
    renderer.setViewport(0, 0, w, h);
    renderer.clear(true, true, true);
    renderer.render(scene, cam);
    scene.overrideMaterial = null;
    scene.remove(b.root);
    blur.uniforms.t.value = rt.texture;
    blur.uniforms.uDir.value.set(spread / w, 0);
    renderer.setRenderTarget(tmp);
    renderer.clear(true, true, true);
    renderer.render(quadScene, cam);
    blur.uniforms.t.value = tmp.texture;
    blur.uniforms.uDir.value.set(0, spread / h);
    renderer.setRenderTarget(rt);
    renderer.clear(true, true, true);
    renderer.render(quadScene, cam);
    renderer.setRenderTarget(null);
  }

  // ---------- a book arrives ----------
  // Marcos, 5 Dec: "I want to see the shake to change cover. Magical (no sparks)"; and later that day, of the shiver it was
  // given: "my hunch is that when i said shake you assume it was some sort of vibration, not a magical lift and wiggle
  // like I had it on my head". A book lies on the shelf in calf, this same book drawn in depth (`lying`: the
  // placeholder is the book, never a painted one swapped for it). When it arrives it lifts off the shelf toward the
  // reader, its shadow drawing back and softening; up there it wiggles, rocking side to side as it turns a little
  // about its upright, slow enough to be seen as a rock and not a buzz, while its cloth blooms out from the middle of
  // the board through the calf (FRAG_COLOR, uBloom) and its stamping comes up into the cloth; then it comes down onto
  // the shelf with a soft touch. Nothing is thrown off it. ms from the start:
  const ARRIVE = { cross: 560, stamp: 1100, all: 1950 };
  // It is also what a book's loading looks like (Marcos, 5 Dec: "the book magical reveal should work as a loading
  // indication (75% of the animation is actually 100% so when that reaches the book finish revealing. That includes
  // HD cover, and the inner pages so that doesn't load on tap"). It arrives only once its cover is whole, and its
  // arrival keeps its own clock: free up to its wiggle, then let on toward three quarters of the way as its inside
  // comes in (`o.inside`: the rest of its words, the drawings of the place it opens at), never faster than time and
  // never back; all of it in, it plays on to the end. Held, it hovers, swaying softly, its cloth as far through the
  // calf as its inside is in; with everything already in hand it arrives in one go.
  //
  // Marcos, 5 Dec: "have the magical reveal ease in, instead of stopping for the missing load, so it looks like it's
  // always revealing if it gets closer to reaching a threshold, also it should start slower so it doesn't happen
  // that often". So the clock never stops at the mark its inside sets: it slows as it nears it, the nearer the
  // slower, and picks up again, smoothly, as more comes in. And it starts at under half speed, the lift and the
  // first of the bloom taking longer, which gives its inside that much more time to be in before the mark is near.
  const FREE = 1000; // ms of its clock that need nothing: it lifts, wiggles, its cloth is well through the calf
  const HOLD = 0.75 * ARRIVE.all; // the mark with all of its inside in hand but the last of it: up, before it comes down
  const NEAR = 550; // ms of clock short of the mark where it begins to slow: below it, the nearer, the slower
  const START = 0.45; // its clock's speed as it begins, of time's
  const RAMP = 1400; // ms over which it comes up to time's speed
  const LONGEST = 9000; // ms: held this long, it arrives anyway; what is still missing is asked for when it is opened
  const SOFT = 0.4; // the wiggle while it hovers waiting, of its full
  const WIG = 2.3; // the wiggle's rocks a second: a rock, not a shiver
  const DOWN = 1.48; // s: where it begins to come down
  /** Move an arriving book's clock on to `now`, as far as its inside lets it. Says where it is (ms, below 0 before
   *  it begins). */
  function onward(b: Book, now: number) {
    if (now < b.arriveAt) return now - b.arriveAt;
    const dt = Math.min(100, now - (b.arriveLast || b.arriveAt));
    b.arriveLast = now;
    const e = now - b.arriveAt;
    const p = (b.arriveP = Math.max(b.arriveP, e > LONGEST || !b.card || !o.inside ? 1 : clamp(o.inside(b.card), 0, 1)));
    const lim = p >= 1 ? Infinity : FREE + (HOLD - FREE) * p;
    // slower near the mark, as the square of how near: it creeps on, and comes ever closer without reaching it
    const near = lim === Infinity ? 1 : clamp((lim - b.arriveT) / NEAR, 0, 1) ** 2;
    const want = (START + (1 - START) * smooth(e / RAMP)) * near;
    // its speed follows on a short spring, so it neither stops nor sets off at once
    b.arriveV += (want - b.arriveV) * (1 - Math.exp(-dt / 200));
    b.arriveT = Math.max(b.arriveT, Math.min(b.arriveT + b.arriveV * dt, lim - 0.5));
    b.holdK += ((p < 1 ? 1 - near : 0) - b.holdK) * (1 - Math.exp(-dt / 220));
    if (o.bench && b.card) b.card.dataset.arr = `${Math.round(b.arriveT)} ${b.arriveV.toFixed(2)} ${p.toFixed(2)}`;
    return b.arriveT;
  }
  /** It is hovering, waiting on its inside: what costs a frame may be done now (reader.ts makes its pages then). */
  const hovering = (b: Book) => !!b.arriveAt && b.holdK > 0.5;
  /** Out a little past 1 and back: the lift's spring. */
  const lift = (x: number) => (x >= 1 ? 1 : 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2);
  /** Where an arriving book is in its lift and its wiggle, `now`: degrees about the view and about its upright,
   *  and how far up (0 to 1, a little past it at the top of the lift). */
  function arrival(b: Book, now: number) {
    const t = b.arriveAt && now >= b.arriveAt ? b.arriveT / 1000 : -1;
    if (t < 0 || t > ARRIVE.all / 1000) return { roll: 0, yaw: 0, up: 0 };
    // the rocking goes on the time since it began, not its clock, so held it does not stop still
    const tr = (now - b.arriveAt) / 1000;
    // the wiggle comes in as it reaches the top and dies out before it comes down; hovering, it keeps a soft one
    const full = smooth((t - 0.2) / 0.22) * (1 - smooth((t - 1.0) / 0.45));
    const env = full + (SOFT - full) * b.holdK;
    const ph = 2 * Math.PI * WIG * Math.max(0, tr - 0.2);
    const roll = 5.5 * Math.sin(ph) * env;
    const yaw = 4 * Math.sin(ph - Math.PI / 2) * env;
    // up off the shelf on a spring, a slow float while it is up, down again and a last small touch
    const x = (t - DOWN) / (ARRIVE.all / 1000 - DOWN);
    const base = t < 0.4 ? lift(t / 0.4) : x < 0 ? 1 : x < 0.72 ? 1 - smooth(x / 0.72) : 0.07 * Math.sin((Math.PI * (x - 0.72)) / 0.28);
    const float = 0.05 * Math.sin(2 * Math.PI * 0.8 * Math.max(0, tr - 0.4)) * smooth((t - 0.4) / 0.25) * (1 - smooth((t - DOWN + 0.2) / 0.2));
    return { roll, yaw, up: base + float };
  }
  /** Lay a book on the shelf in calf, nothing stamped, to wait for its arrival (or lay it back, to arrive again). */
  function layDown(b: Book, i: CoverInfo) {
    b.fetch = false;
    wear(b, bindOf(i.calf()), false);
    b.stampUp = 0;
    b.dipAt = 0;
    b.arrive = false;
    b.crossed = false;
    b.arriveAt = 0;
    b.arriveT = 0;
    b.holdK = 0;
    b.lying = true;
    need(b);
  }
  /** Begin a book's arrival: it lies in calf, nothing stamped, and its cloth and stamping come in `arrival`. */
  function arriveIn(b: Book, i: CoverInfo, at: number) {
    // fetched, it keeps its cloth and its stamping: only the line passes
    wear(b, bindOf(b.fetch ? i : i.calf()), false);
    b.stampUp = b.fetch ? 1 : 0;
    b.dipAt = 0;
    b.arrive = b.fetch;
    b.crossed = false;
    b.lying = false;
    b.arriveAt = at;
    b.arriveT = 0;
    b.arriveLast = 0;
    b.arriveV = START;
    b.arriveP = 0;
    b.holdK = 0;
    need(b);
  }
  /** Done at once, wherever it was in lying or arriving: its own cloth and stamping, at rest (a tap opens it). */
  function arrived(b: Book) {
    if (!b.lying && !b.arriveAt) return;
    const k = lineUp.indexOf(b);
    if (k >= 0) lineUp.splice(k, 1);
    b.queued = false;
    b.lying = false;
    b.fetch = false;
    b.arriveAt = 0;
    b.arrive = false;
    b.crossed = true;
    b.holdK = 0;
    if (b.info) wear(b, bindOf(b.info), false);
    b.dipAt = 0;
    b.stampUp = dipped ? 0 : 1;
    need(b);
    pump();
  }
  // Marcos, 5 Dec: "cascade the books so no book loads at the same time"; and 6 Dec, the cascade overlapped: "once
  // the first one starts after a 0.6s start the next one". They arrive in the order they lie on the shelf, each
  // starting 0.6 s after the one before it started, without waiting for it to come down: several are in the air at
  // once, each a step behind the one before.
  const lineUp: Book[] = [];
  const STAGGER = 600; // ms from one book's start to the next one's
  let lastStart = -Infinity;
  let pumpT = 0;
  /** A lying book is to arrive: into the line. */
  function due(b: Book) {
    if (b.queued || !b.lying) return;
    b.queued = true;
    lineUp.push(b);
    pump();
  }
  /** The next in line starts, once its step after the last start has come (or waits for it). */
  function pump() {
    if (dead || lost) return;
    clearTimeout(pumpT);
    pumpT = 0;
    if (!lineUp.length) return;
    const wait = lastStart + STAGGER - 60 - performance.now();
    if (wait > 0) return void (pumpT = window.setTimeout(pump, wait));
    lineUp.sort((a, c) => (a.card && c.card && a.card.compareDocumentPosition(c.card) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    let b: Book | undefined;
    while ((b = lineUp.shift())) {
      b.queued = false;
      if (b.lying && b.info && b.card?.isConnected) break;
    }
    if (!b || !b.info || !b.card) return;
    const now = performance.now();
    // what its opening needs of the 3D shelf is made now, as it starts (`fine`): the drawing surface for every
    // book; the fine lining only for the one likely to be opened (`prime`)
    if (likely(b)) fine(b);
    else grow();
    // and not before its depth has faded in over the painted one (hunny.css: .b3 fades in over .35 s)
    lastStart = Math.max(now + 60, b.readyAt + 380, b.notBefore);
    arriveIn(b, b.info, lastStart);
    // what is under the book (its name, your place) comes up with it (reader.ts lets a due book out)
    o.shown?.(b.card);
    // and the next in line waits for its step
    pump();
  }

  // ---------- on the shelf ----------
  const proj = new Matrix4();
  /** The book on its card: as it lies (straight on) or turned in the hand. */
  function onCard(b: Book) {
    const card = b.card;
    const bk = card?.querySelector<HTMLElement>(".bk");
    const i = b.info;
    if (!card || !bk || !i || !card.isConnected || !bk.offsetWidth) return;
    const k = K();
    const cw = bk.offsetWidth;
    const bh = bk.offsetHeight;
    // turned: how far from lying as it lies (in the hand by 25°), lifted toward the reader and seen in perspective;
    // and arriving, the lift and the wiggle (`arrival`). Held (turned in the hand, or still coming back to lying), its
    // canvas reaches further, for its shadow.
    const a = arrival(b, performance.now());
    const yaw = b.yaw + a.yaw;
    const st = smooth(Math.max(Math.abs(b.yaw), Math.abs(b.pitch)) / 25);
    const held = st > 0.001 || b.ys.moving || b.ps.moving;
    const [mL, mT, mR, mB] = held ? [HL, HT, HR, HB] : [ML, MT, MR, MB];
    b.held = held;
    const vw = Math.round((cw + mL + mR) * k);
    const vh = Math.round((bh + mT + mB) * k);
    const W = vw / k;
    const H = vh / k;
    if (b.view.width !== vw || b.view.height !== vh) {
      b.view.width = vw;
      b.view.height = vh;
      b.view.style.width = `${W}px`;
      b.view.style.height = `${H}px`;
    }
    b.view.style.left = `${bk.offsetLeft - mL}px`;
    b.view.style.top = `${bk.offsetTop - mT}px`;
    const s = Math.max(smooth(Math.max(Math.abs(yaw), Math.abs(b.pitch)) / 25), 0.55 * a.up);
    const ox = mL;
    const oy = -mT;
    const cx = ox + i.w / 2;
    const cy = oy - i.h / 2;
    // turned in the hand it is held well up off the shelf, not turned where it lies (Marcos, 5 Dec: "lets raise the
    // book a little bit when it happens so it isn't still in the table")
    const model = new Matrix4().makeTranslation(cx, cy, -T / 2 + 26 * s + 30 * st);
    model.multiply(new Matrix4().makeScale(1 + 0.03 * s, 1 + 0.03 * s, 1 + 0.03 * s));
    model.multiply(new Matrix4().makeRotationX((b.pitch * Math.PI) / 180));
    model.multiply(new Matrix4().makeRotationY((yaw * Math.PI) / 180));
    if (a.roll) model.multiply(new Matrix4().makeRotationZ((a.roll * Math.PI) / 180));
    model.multiply(new Matrix4().makeTranslation(-i.w / 2, i.h / 2, T / 2));
    view(proj, W, H, cx, cy, s, 900);
    // its shadow: the one every book at rest of its size throws, or its own while it is turned
    const z = -T - 0.02;
    let sh: Shadow;
    const region = [-ox, W - ox, -H - oy, -oy] as const;
    if (s > 0.001) {
      live ??= new WebGLRenderTarget(4, 4, rtOpts);
      // cast a little past the canvas all round, so the shadow's own edge is never inside it, however the perspective
      // draws the shelf in; held up, it falls softer, and further before it is gone
      const P = 24;
      castShadow(b, model, -P, W + P, -H - P, P, z, live, 1 + 1.5 * st, 90 + 50 * st);
      sh = { rt: live, at: new Matrix4().makeTranslation(W / 2, -H / 2, z).multiply(new Matrix4().makeScale(W + 2 * P, H + 2 * P, 1)), o: 1 - 0.45 * s + 0.15 * st };
    } else {
      const key = `${b.size}|${W}x${H}`;
      let rt = rests.get(key);
      if (!rt) {
        rt = new WebGLRenderTarget(4, 4, rtOpts);
        castShadow(b, new Matrix4(), region[0], region[1], region[2], region[3], z, rt);
        rests.set(key, rt);
      }
      sh = { rt, at: new Matrix4().makeTranslation(W / 2, -H / 2, z).multiply(new Matrix4().makeScale(W, H, 1)), o: 1 };
    }
    // A book still to arrive (its head not in, `plain`, or in but not yet whole, `due`) is drawn in depth at once as
    // it lies: in calf, nothing stamped (`lying`), so the placeholder is the book that will arrive and not a painted
    // one swapped for it (Marcos, 5 Dec: "the placeholder book is different than the magically loading one"). The
    // painted calf is only what shows before the book in depth can be drawn at all. A book that is all there and
    // not waiting is shown in depth as it is; one still coming in otherwise keeps its painted face until it is whole
    // (cover.ts, `whole`: no cover struck before its cuts and its drawing are in).
    const waits = !quiet() && (i.plain || card.classList.contains("due"));
    const takes = !b.ready && (waits || i.whole);
    if (takes && waits && !b.lying && !b.arriveAt) {
      layDown(b, i);
      return onCard(b);
    }
    render(b, b.pen, W, H, k, proj, model, "all", sh);
    // one lying in calf arrives once it is whole, or once the reader has let it out (a tap, or it waited too long)
    if (b.lying && !b.queued && !i.plain && (i.whole || !card.classList.contains("due"))) due(b);
    if (takes) {
      b.ready = true;
      b.readyAt = performance.now();
      if (likely(b)) fineSoon(b);
      if (b.arrive) need(b);
      card.classList.add("b3on");
      // what is under a lying book comes up as it arrives (`pump`)
      if (!b.lying) o.shown?.(card);
      // Bookish's own start: the book it is about goes straight up onto the turntable
      if (o.start && !started && card.dataset.book === o.start) {
        started = true;
        requestAnimationFrame(() => toTable(b));
      }
    }
  }

  // ---------- a book turned on the shelf ----------
  // A finger that sets off sideways turns the book under it: about its upright as it goes across (half round across
  // the book's width), and about its width with what it goes up or down. Let go, it springs back to lying as it lay,
  // or with a flick spins on and comes round to it. A finger that sets off up or down scrolls the shelf; one that
  // rests lifts the book (shelf.ts); a tap opens it.
  const SLOP = 8;
  type Turn = { id: number; card: HTMLElement; b: Book; x0: number; y0: number; t0: number; on: boolean; y00: number; p00: number; tr: Tracker; pinch: number };
  let turn: Turn | null = null;
  let swallow = 0;
  let pressT = 0;
  const touchOf = (l: TouchList, id: number) => {
    for (let i = 0; i < l.length; i++) if (l[i].identifier === id) return l[i];
    return null;
  };
  const ts = (e: TouchEvent) => {
    if (table) return;
    if (e.touches.length === 2 && turn && o.bench) {
      const [a, c] = [e.touches[0], e.touches[1]];
      turn.pinch = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY);
      return;
    }
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const card = (t.target as HTMLElement)?.closest?.<HTMLElement>(".lib-card");
    const b = card ? bookOf(card) : null;
    if (!card || !b?.ready || b.away || !o.can()) return;
    // a finger resting on a book may be the tap that opens it: it is made ready while the finger is down, before
    // the tap is told (one that moves off is a scroll or a turn, and makes nothing)
    clearTimeout(pressT);
    pressT = window.setTimeout(() => turn?.b === b && !turn.on && fine(b), 70);
    turn = { id: t.identifier, card, b, x0: t.clientX, y0: t.clientY, t0: performance.now(), on: false, y00: b.yaw, p00: b.pitch, tr: new Tracker(), pinch: 0 };
  };
  const tm = (e: TouchEvent) => {
    const g = turn;
    if (!g) return;
    if (g.pinch && e.touches.length === 2) {
      const [a, c] = [e.touches[0], e.touches[1]];
      if (Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY) > g.pinch * 1.3) {
        if (e.cancelable) e.preventDefault();
        turn = null;
        settle(g, 0, 0);
        toTable(g.b);
      }
      return;
    }
    const t = touchOf(e.touches, g.id);
    if (!t) return;
    const dx = t.clientX - g.x0;
    const dy = t.clientY - g.y0;
    if (Math.hypot(dx, dy) > 6) clearTimeout(pressT);
    if (!g.on) {
      // a book lifted to be moved (shelf.ts) is not turned
      if (g.card.classList.contains("lifted")) return void (turn = null);
      if (Math.hypot(dx, dy) < SLOP) return;
      if (Math.abs(dx) <= Math.abs(dy) || !o.can()) return void (turn = null);
      g.on = true;
      g.b.turning = true;
      g.card.classList.add("b3turn");
      g.x0 = t.clientX;
      g.y0 = t.clientY;
      g.b.ys.stop();
      g.b.ps.stop();
      g.y00 = g.b.yaw;
      g.p00 = g.b.pitch;
    }
    if (e.cancelable) e.preventDefault();
    g.tr.add(t.clientX, t.clientY);
    const cw = g.card.offsetWidth || 160;
    g.b.ys.jump(g.y00 + ((t.clientX - g.x0) / cw) * 180);
    g.b.ps.jump(clamp(g.p00 + ((t.clientY - g.y0) / (cw * 1.5)) * 110, -70, 70));
  };
  function settle(g: Turn, vx: number, vy: number) {
    const b = g.b;
    const cw = g.card.offsetWidth || 160;
    // the turn's speed at the release, in degrees a second; with motion reduced it lands at once (spring.ts)
    const vy0 = quiet() ? 0 : ((vx * 1000) / cw) * 180;
    const vp0 = quiet() ? 0 : ((vy * 1000) / (cw * 1.5)) * 110;
    const home = Math.round((b.yaw + vy0 * 0.28) / 360) * 360;
    const done = () => {
      if (b.ys.moving || b.ps.moving) return;
      b.yaw = b.ys.x = b.ys.target = 0;
      b.turning = false;
      g.card.classList.remove("b3turn");
      need(b);
    };
    b.ys.to(home, { stiffness: 120, damping: 17, velocity: vy0, rest: 0.05 }, done);
    b.ps.to(0, { stiffness: 160, damping: 22, velocity: vp0, rest: 0.05 }, done);
  }
  const te = (e: TouchEvent) => {
    const g = turn;
    if (!g) return;
    if (touchOf(e.touches, g.id)) return; // the finger that turns is still down
    turn = null;
    if (!g.on) return;
    swallow = performance.now() + 400; // a turn is not a tap
    const v = e.type === "touchcancel" ? { x: 0, y: 0 } : g.tr.velocity();
    settle(g, v.x, v.y);
  };
  const click = (e: MouseEvent) => {
    if (performance.now() < swallow) {
      swallow = 0;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // eva01's bench: an option-click takes a book off the shelf onto the turntable (in Bookish, any tap)
    if (o.bench && (e.altKey || o.start)) {
      const b = bookOf((e.target as HTMLElement).closest(".lib-card"));
      if (b?.ready && o.can()) {
        e.preventDefault();
        e.stopPropagation();
        toTable(b);
      }
    }
  };
  const sc = o.scroller;
  sc.addEventListener("touchstart", ts, { passive: true });
  sc.addEventListener("touchmove", tm, { passive: false });
  sc.addEventListener("touchend", te);
  sc.addEventListener("touchcancel", te);
  sc.addEventListener("click", click, true);

  // ---------- the turntable (eva01) ----------
  // A bench tool, never in the app: a book is taken off the shelf (spread two fingers on it, or option-click it) and
  // flies up from its place, large. One finger turns it any way at all and it stays as it is left; two pinch it
  // nearer or further. A pull down or a swipe right that starts off the book (or at the frame's left edge) puts it
  // back: it flies home.
  type Table = { b: Book; el: HTMLElement; pen: CanvasRenderingContext2D; e: number; es: Spring; q: Quaternion; zoom: number; from: { x: number; y: number; w: number; h: number }; dx: number; dy: number; xs: Spring; ys: Spring; spin: Vector3; spinRaf: number };
  let table: Table | null = null;
  function toTable(b: Book) {
    if (table || !b.card || !b.info) return;
    const fr = o.frame.getBoundingClientRect();
    const cr = b.card.querySelector(".bk-cover")?.getBoundingClientRect();
    if (!cr || !cr.width) return;
    const el = document.createElement("div");
    el.className = "b3-table";
    const cv = document.createElement("canvas");
    el.appendChild(cv);
    o.frame.appendChild(el);
    // the turntable is drawn at the screen's own density (a phone's 3×), and its stamping from a map as fine as the
    // book is large there (Marcos, 5 Dec: "can we improve the quality of the text? It looks choppy"): two texels
    // of foil to a pixel of screen at its first size, so the letters' edges are drawn, not blown up
    const k = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(fr.width * k);
    cv.height = Math.round(fr.height * k);
    if (b.info) {
      const i = b.info;
      const big = Math.min((fr.width * 0.66) / i.w, (fr.height * 0.52) / i.h);
      stampOf(b, i, Math.max(MAP, Math.min(10, Math.ceil(big * k * 2), Math.floor(4096 / Math.max(i.w, i.h)))));
    }
    b.away = true;
    b.view.style.visibility = "hidden";
    const tb: Table = {
      b,
      el,
      pen: cv.getContext("2d")!,
      e: 0,
      es: null as unknown as Spring,
      q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -0.42).premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.22)),
      zoom: 1,
      from: { x: cr.left - fr.left, y: cr.top - fr.top, w: cr.width, h: cr.height },
      dx: 0,
      dy: 0,
      xs: null as unknown as Spring,
      ys: null as unknown as Spring,
      spin: new Vector3(),
      spinRaf: 0,
    };
    tb.es = new Spring(0, (v) => ((tb.e = v), drawTable()));
    tb.xs = new Spring(0, (v) => ((tb.dx = v), drawTable()));
    tb.ys = new Spring(0, (v) => ((tb.dy = v), drawTable()));
    table = tb;
    gestures(tb);
    if (quiet()) tb.es.jump(1);
    else tb.es.to(1, { stiffness: 150, damping: 22, rest: 0.002 });
  }
  function drawTable() {
    const tb = table;
    if (!tb || lost) return;
    const { b, e } = tb;
    const i = b.info!;
    const fr = o.frame.getBoundingClientRect();
    const W = fr.width;
    const H = fr.height;
    const k = tb.pen.canvas.width / W;
    // from its place on the shelf to the middle of the frame, large; turned as the reader left it
    const big = Math.min((W * 0.66) / i.w, (H * 0.52) / i.h) * tb.zoom;
    const se = smooth(e);
    const x0 = tb.from.x + i.w / 2;
    const y0 = -(tb.from.y + i.h / 2);
    const cx = x0 + (W / 2 - x0) * se + tb.dx;
    const cy = y0 + (-H * 0.47 - y0) * se - tb.dy;
    const sc = (1 + (big - 1) * se) * (1 - Math.min(0.25, Math.hypot(tb.dx, tb.dy) / 900));
    const q = new Quaternion().slerp(tb.q, se);
    const model = new Matrix4().makeTranslation(cx, cy, -T / 2 * (1 - se));
    model.multiply(new Matrix4().makeScale(sc, sc, sc));
    model.multiply(new Matrix4().makeRotationFromQuaternion(q));
    model.multiply(new Matrix4().makeTranslation(-i.w / 2, i.h / 2, T / 2));
    view(proj, W, H, cx, cy, smooth(e / 0.3), 1400);
    tb.el.style.setProperty("--e", (e * (1 - Math.min(1, Math.hypot(tb.dx, tb.dy) / 400))).toFixed(3));
    render(b, tb.pen, W, H, k, proj, model, "all", null);
  }
  function putBack() {
    const tb = table;
    if (!tb) return;
    cancelAnimationFrame(tb.spinRaf);
    const home = () => {
      if (tb.es.moving) return;
      tb.el.remove();
      // back on the shelf its stamping is drawn from the shelf's map again
      if (tb.b.info) stampOf(tb.b, tb.b.info, SHELF());
      tb.b.away = false;
      tb.b.view.style.visibility = "";
      table = null;
      need(tb.b);
    };
    if (quiet()) {
      tb.es.jump(0);
      return home();
    }
    tb.xs.to(0, { stiffness: 150, damping: 22 });
    tb.ys.to(0, { stiffness: 150, damping: 22 });
    tb.es.to(0, { stiffness: 150, damping: 22, rest: 0.002 }, home);
  }
  function gestures(tb: Table) {
    const el = tb.el;
    const pts = new Map<number, { x: number; y: number }>();
    let mode: "" | "spin" | "away" | "pinch" = "";
    let d0 = 0;
    let z0 = 1;
    let x0 = 0;
    let y0 = 0;
    let moved = 0;
    const tr = new Tracker();
    const onBook = (x: number, y: number) => {
      const fr = o.frame.getBoundingClientRect();
      const i = tb.b.info!;
      const big = Math.min((fr.width * 0.66) / i.w, (fr.height * 0.52) / i.h) * tb.zoom;
      const r = (Math.max(i.w, i.h) * big) / 2;
      return Math.hypot(x - fr.left - fr.width / 2 - tb.dx, y - fr.top - fr.height * 0.47 - tb.dy) < r && x - fr.left > 20;
    };
    const spinOn = () => {
      // let go turning: it turns on a little and stops where it stops (none with motion reduced)
      if (quiet()) return;
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const w = tb.spin.length();
        if (w < 0.05 || table !== tb) return;
        tb.q.premultiply(new Quaternion().setFromAxisAngle(tb.spin.clone().normalize(), w * dt));
        tb.spin.multiplyScalar(Math.exp(-dt * 4));
        drawTable();
        tb.spinRaf = requestAnimationFrame(step);
      };
      tb.spinRaf = requestAnimationFrame(step);
    };
    el.addEventListener("pointerdown", (e) => {
      if (tb.es.target === 0) return;
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cancelAnimationFrame(tb.spinRaf);
      tb.spin.set(0, 0, 0);
      if (pts.size === 2) {
        const [a, c] = [...pts.values()];
        d0 = Math.hypot(a.x - c.x, a.y - c.y);
        z0 = tb.zoom;
        mode = "pinch";
        return;
      }
      mode = onBook(e.clientX, e.clientY) ? "spin" : "away";
      x0 = e.clientX;
      y0 = e.clientY;
      moved = 0;
      tr.reset();
      tr.add(e.clientX, e.clientY);
    });
    el.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.hypot(dx, dy);
      tr.add(e.clientX, e.clientY);
      if (mode === "pinch" && pts.size === 2) {
        const [a, c] = [...pts.values()];
        tb.zoom = clamp((z0 * Math.hypot(a.x - c.x, a.y - c.y)) / Math.max(1, d0), 0.55, 2.6);
        drawTable();
      } else if (mode === "spin") {
        const fr = o.frame.getBoundingClientRect();
        const kk = Math.PI / (Math.min(fr.width, fr.height) * 0.75);
        const ax = new Vector3(dy, dx, 0);
        const l = ax.length();
        if (l) tb.q.premultiply(new Quaternion().setFromAxisAngle(ax.normalize(), l * kk));
        drawTable();
      } else if (mode === "away") {
        // it follows the finger down or to the right, as a sheet pulled away does (and not the other ways)
        const ax = e.clientX - x0;
        const ay = e.clientY - y0;
        tb.xs.jump(Math.max(0, ax));
        tb.ys.jump(Math.max(0, ay));
      }
    });
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size) return;
      const v = tr.velocity();
      if (mode === "spin") {
        const fr = o.frame.getBoundingClientRect();
        const kk = Math.PI / (Math.min(fr.width, fr.height) * 0.75);
        tb.spin.set(v.y * 1000 * kk, v.x * 1000 * kk, 0);
        spinOn();
      } else if (mode === "away") {
        if (moved < 6 || tb.dy > 90 || tb.dx > 90 || v.y > 0.55 || v.x > 0.55) putBack();
        else {
          tb.xs.to(0, { stiffness: 220, damping: 26 });
          tb.ys.to(0, { stiffness: 220, damping: 26 });
        }
      }
      mode = "";
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        tb.zoom = clamp(tb.zoom * Math.exp(-e.deltaY / 400), 0.55, 2.6);
        drawTable();
      },
      { passive: false },
    );
  }
  const onKey = (e: KeyboardEvent) => {
    if (table && e.key === "Escape") putBack();
  };
  window.addEventListener("keydown", onKey);

  // ---------- a book opens ----------
  // reader.ts carries the page and gives the pose; the book is drawn about it in two layers, its body (and its
  // shadow on the shelf, fading) under the page and its front board (and the board's shadow on the page) over it.
  // At the start the pose is the shelf's own, so the book on its card and the one in flight are the same pixels.
  // ---------- ready to open ----------
  // Marcos, 5 Dec: "Once it loads everything has to be smooth and crystal clear." What a book's opening needs that
  // the shelf does not is made just before it arrives, as it lies still (`pump`; and again, if it has to be, in an
  // idle moment after), never on the tap (Marcos, 5 Dec: "everything that needs to load smooth and sharp should
  // happen at the reveal so the user once it downloads the book it feels snappy"): its
  // lining as fine as the page it grows to (on the shelf it is never seen), and the drawing surface as large as the
  // flight's (it is grown to it once, which costs the frame it happens in).
  const fineT = new Map<Book, number>();
  /** The lining that is fine now, by its key: one at a time, the rest at the shelf's own size. */
  let fineKey = "";
  /** The card whose book is likely to be opened next (`prime`). */
  let primeCard: HTMLElement | null = null;
  const likely = (b: Book) => !!b.card && b.card === primeCard;
  /** The drawing surface as large as a flight's: grown once, which costs the frame it happens in. */
  function grow() {
    if (dead || lost) return;
    const fr = o.frame.getBoundingClientRect();
    const k = K();
    const vw = Math.round(fr.width * k);
    const vh = Math.round(fr.height * k);
    if (vw && vh && (glc.width < vw || glc.height < vh)) renderer.setSize(Math.max(glc.width, vw), Math.max(glc.height, vh), false);
  }
  function fineSoon(b: Book) {
    if (fineT.has(b) || dead) return;
    fineT.set(b, window.setTimeout(() => idle(() => fine(b)), 400));
  }
  const idle = (f: () => void) => {
    const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(f, { timeout: 600 });
    else window.setTimeout(f, 0);
  };
  /** Put a new lining in the place of `old` wherever it is worn. */
  function swapLining(key: string, old: CanvasTexture, t: CanvasTexture) {
    linings.set(key, t);
    for (const x of books.values()) {
      for (const bd of [x.bind, x.was]) if (bd?.lining === old) bd.lining = t;
      if (x.lining.map === old) x.lining.map = t;
    }
    old.dispose();
  }
  /** Make this book ready to open: its lining as fine as the page it grows to, and the drawing surface as large as
   *  the flight's (grown once, which costs the frame it happens in). The book that was fine before goes back to the
   *  shelf's lining. `now`: on the tap, whatever is moving (the flight is about to show it). */
  function fine(b: Book, now = false) {
    clearTimeout(fineT.get(b));
    fineT.delete(b);
    const i = b.info;
    if (dead || lost || !i || !b.bind || !b.card?.isConnected) return;
    // not while it, or the shelf, is moving: again in a while
    if (!now && (b.arriveAt || b.away || table)) return fineSoon(b);
    if (!now) relay();
    grow();
    const fr = o.frame.getBoundingClientRect();
    const k = K();
    const s = Math.min(Math.floor(4096 / Math.max(i.w, i.h)), Math.max(4, Math.ceil(k * Math.max(1, fr.width / i.w))));
    const lkey = `${i.binding}|${i.w.toFixed(1)}`;
    const old = linings.get(lkey);
    if (!old || (old.userData.s ?? 1) >= s) return;
    // the one that was fine goes back to the shelf's
    const was = fineKey !== lkey ? linings.get(fineKey) : undefined;
    if (was) {
      const x = [...books.values()].find((y) => y.info && `${y.info.binding}|${y.info.w.toFixed(1)}` === fineKey)?.info;
      if (x) swapLining(fineKey, was, liningOf(x.colors, x.w, x.h));
    }
    const t = liningOf(i.colors, i.w, i.h, s);
    renderer.initTexture(t);
    fineKey = lkey;
    swapLining(lkey, old, t);
  }

  function fly(card: HTMLElement, under: HTMLElement, over: HTMLElement, pages?: FlightPages): Flight | null {
    const b = bookOf(card);
    if (!b || !b.ready || b.away || lost || !b.info || table) return null;
    // tapped while it lies in calf or is arriving, it is all there at once, and opens as itself
    arrived(b);
    // and ready to open, if the finger on it did not give it time to be (`fine`: one book at a time is)
    fine(b, true);
    const info = b.info;
    // the sheets it passes (sheets.ts), each a leaf like the blank one, under it in their order; their pictures are
    // carried up as they are painted, one a frame, and shared where sheets show the same page
    const cut = { value: new Vector4(0, 1, 1, 0) };
    const rgb = /(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)/.exec(pages?.paper ?? "") ?? ["", "255", "255", "255"];
    const paperC = { value: new Vector3(+rgb[1] / 255, +rgb[2] / 255, +rgb[3] / 255) };
    const texs = new Map<HTMLCanvasElement, CanvasTexture>();
    b.sheets = Array.from({ length: pages?.n ?? 0 }, () => {
      const g = new PlaneGeometry(info.w, info.h, 14, 48);
      g.translate(info.w / 2, -info.h / 2, 0);
      const mat = sheetMat();
      mat.uniforms.uCut = cut;
      mat.uniforms.uPaper = paperC;
      const m = new Mesh(g, mat);
      m.userData.rest = Float32Array.from(g.attributes.position.array as ArrayLike<number>);
      m.userData.at = -1;
      m.frustumCulled = false;
      m.visible = false;
      b.root.add(m);
      return m;
    });
    const fr = o.frame.getBoundingClientRect();
    const vr = b.view.getBoundingClientRect();
    const k = K();
    const layer = (host: HTMLElement) => {
      const c = document.createElement("canvas");
      c.className = "b3-fly";
      c.width = Math.round(fr.width * k);
      c.height = Math.round(fr.height * k);
      c.style.width = `${c.width / k}px`;
      c.style.height = `${c.height / k}px`;
      host.appendChild(c);
      return c.getContext("2d")!;
    };
    const lo = layer(under);
    const hi = layer(over);
    b.away = true;
    b.ys.jump(0);
    b.ps.jump(0);
    b.view.style.visibility = "hidden";
    // the shadow it threw on the shelf stays there, and goes
    const key = [...rests.keys()].find((x) => x.startsWith(`${b.size}|`));
    const rt = key ? rests.get(key)! : null;
    // (over the canvas as it is at rest: one tapped while it is still coming back from being turned reaches further)
    const [dl, dt, dr, db] = b.held ? [HL - ML, HT - MT, HR - MR, HB - MB] : [0, 0, 0, 0];
    const vw = vr.width - dl - dr;
    const vh = vr.height - dt - db;
    const shAt = new Matrix4().makeTranslation(vr.left + dl - fr.left + vw / 2, -(vr.top + dt - fr.top + vh / 2), -T - 0.02).multiply(new Matrix4().makeScale(vw, vh, 1));
    // A machine that cannot draw the flight at the pace of the page (two of its first frames each more than 70 ms
    // after the one before) has the painted flight instead, which was carried along unseen for this: the book does
    // not drag the page's opening out behind it.
    let given = false;
    let lastAt = 0;
    let slow = 0;
    let seen = 0;
    const giveUp = () => {
      given = true;
      lo.canvas.remove();
      hi.canvas.remove();
      for (const l of [under, over]) l.classList.remove("b3fly");
    };
    return {
      frame(p) {
        if (lost || given) return;
        const now = performance.now();
        if (seen++ && seen <= 8 && now - lastAt > 70 && ++slow >= 2) return giveUp();
        lastAt = now;
        const W = fr.width;
        const H = fr.height;
        // the page's transform (reader.ts), in the world: tipped about its middle, where it is, as large as it is
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        const sy = p.h / p.oh;
        const a = flip(
          new Matrix4()
            .makeTranslation(cx, cy, 0)
            .multiply(new Matrix4().makeRotationX((p.tip * Math.PI) / 180))
            .multiply(new Matrix4().makeRotationY((p.yaw * Math.PI) / 180))
            .multiply(new Matrix4().makeTranslation(-cx, -cy, 0))
            .multiply(new Matrix4().makeTranslation(p.x, p.y, 0))
            .multiply(new Matrix4().makeScale(p.w / p.ow, sy, sy)),
        );
        b.leaf.rotation.x = (-p.deg * Math.PI) / 180;
        const rad = (p.deg * Math.PI) / 180;
        b.cast.userData.on = true;
        const cm = b.cast.material as ShaderMaterial;
        cm.uniforms.uCast.value = Math.max(0, Math.cos(rad)) * clamp(p.deg / 6, 0, 1);
        cm.uniforms.uReach.value = Math.max(0.05, Math.cos(rad));
        // the blank leaf over the page, and over the top once it has rolled away, until a sheet comes down on it
        const s = p.sheets ?? [];
        b.fly.userData.on = !(s[0] >= 1);
        curl(b, p.curl);
        if (pages && b.sheets.length) {
          // the part of the page's picture the book's page shows: cut to it at the sides and the foot (reader.ts)
          const sc = Math.max(p.w / W, p.h / H);
          const cx = Math.max(0, (W * sc - p.w) / 2 / sc);
          const cb = Math.max(0, (H * sc - p.h) / sc);
          cut.value.set(cx / W, (W - 2 * cx) / W, (H - cb) / H, 0);
          let fresh = 0;
          b.sheets.forEach((m, j) => {
            const u = (m.material as ShaderMaterial).uniforms;
            if (!u.uHas.value) {
              const cv = pages.face(j);
              let t = cv ? texs.get(cv) : undefined;
              // not in the first frames, which judge whether this machine can draw the flight (the pages are made
              // ahead now, so all are there from the start: reader.ts, "made ahead"); none shows before then
              if (cv && !t && seen > 8 && !fresh++) {
                t = new CanvasTexture(cv);
                t.generateMipmaps = true;
                t.minFilter = LinearMipmapLinearFilter;
                t.magFilter = LinearFilter;
                t.anisotropy = 4;
                renderer.initTexture(t);
                texs.set(cv, t);
              }
              if (t) {
                u.tFace.value = t;
                u.uHas.value = 1;
              }
            }
            m.userData.on = shown(s, j, p.curl);
            if (m.userData.on && Math.abs(m.userData.at - (s[j] ?? 0)) > 1e-4) {
              m.userData.at = s[j] ?? 0;
              roll(m, info.w, info.h, m.userData.at, 0.02 * (j + 1));
            }
          });
        }
        // the perspective comes in over the first moments (the shelf has none)
        view(proj, W, H, W / 2, -H * 0.45, smooth(p.ms / 200), 1500);
        const sh = rt ? { rt, at: shAt, o: 1 - smooth(p.ms / 300) } : null;
        render(b, lo, W, H, k, proj, a, "body", sh);
        render(b, hi, W, H, k, proj, a, "board", null);
      },
      end() {
        if (!given) {
          lo.canvas.remove();
          hi.canvas.remove();
        }
        for (const m of b.sheets) {
          b.root.remove(m);
          m.geometry.dispose();
          (m.material as ShaderMaterial).dispose();
        }
        b.sheets = [];
        for (const t of texs.values()) t.dispose();
        texs.clear();
        b.leaf.rotation.x = 0;
        b.cast.userData.on = false;
        b.fly.userData.on = false;
        b.away = false;
        b.view.style.visibility = "";
        need(b);
      },
    };
  }

  // ---------- the end ----------
  let dead = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    // the painted books are under them, as they were
    for (const b of books.values()) b.card?.classList.remove("b3on");
    o.lost?.();
  };
  glc.addEventListener("webglcontextlost", onLost);
  const unwatch = o.fronts.watch(onCover, onDip);
  return {
    fly,
    prime(card) {
      if (primeCard === card) return;
      primeCard = card;
      const b = card ? bookOf(card) : null;
      if (b?.ready && !b.arriveAt) fineSoon(b);
    },
    calm() {
      if (table) return false;
      for (const b of books.values()) if (b.arriveAt || b.queued || b.crossAt || b.dipAt || b.away || b.ys.moving || b.ps.moving) return false;
      return true;
    },
    still(card) {
      if (table) return false;
      for (const b of books.values()) {
        const mine = b.card === card;
        if (b.arriveAt && !(mine && hovering(b))) return false;
        if (b.away || b.ys.moving || b.ps.moving) return false;
        // its bloom and its stamping run on its clock while it arrives: hovering, they are as slow as it is
        if ((b.crossAt || b.dipAt) && !(mine && b.arriveAt)) return false;
      }
      return true;
    },
    fetch(card) {
      const b = bookOf(card);
      if (!b || !b.ready || !b.info || lost || dead || b.away || quiet() || b.arriveAt || b.lying) return false;
      b.fetch = true;
      b.lying = true;
      b.notBefore = 0;
      due(b);
      return true;
    },
    again(card, wait) {
      const b = bookOf(card);
      if (!b || !b.ready || !b.info || lost || dead || b.away || quiet()) return false;
      // laid back in calf, and into the line: they come one after another, each once the one before is down
      layDown(b, b.info);
      b.notBefore = performance.now() + wait;
      due(b);
      return true;
    },
    drop() {
      dead = true;
      cancelAnimationFrame(raf);
      unwatch();
      if (table) {
        table.el.remove();
        cancelAnimationFrame(table.spinRaf);
        table = null;
      }
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", sharpen);
      document.removeEventListener("visibilitychange", onSeen);
      window.removeEventListener("pageshow", onSeen);
      densQ?.removeEventListener?.("change", onDens);
      clearInterval(densT);
      for (const t of fineT.values()) clearTimeout(t);
      clearTimeout(pumpT);
      fineT.clear();
      clearTimeout(pressT);
      sc.removeEventListener("touchstart", ts);
      sc.removeEventListener("touchmove", tm);
      sc.removeEventListener("touchend", te);
      sc.removeEventListener("touchcancel", te);
      sc.removeEventListener("click", click, true);
      glc.removeEventListener("webglcontextlost", onLost);
      const mats = new Set<Material>();
      for (const b of books.values()) {
        b.ys.stop();
        b.ps.stop();
        b.view.remove();
        b.card?.classList.remove("b3on", "b3turn");
        b.stampTex?.dispose();
        b.root.traverse((m) => {
          if (m instanceof Mesh) for (const x of [m.material].flat()) mats.add(x);
        });
      }
      for (const m of mats) m.dispose();
      for (const g of geos.values()) for (const x of [g.board, g.pages, g.spine, g.cast]) x.dispose();
      for (const t of grounds.values()) t.dispose();
      for (const t of linings.values()) t.dispose();
      for (const r of [...rests.values(), tmp, live]) r?.dispose();
      for (const m of [caster, blur, planeM]) m.dispose();
      quad.geometry.dispose();
      plane.geometry.dispose();
      sheetProto.geometry.dispose();
      (sheetProto.material as ShaderMaterial).dispose();
      blank.dispose();
      env?.dispose();
      room.traverse((m) => {
        if (m instanceof Mesh) {
          m.geometry.dispose();
          for (const x of [m.material].flat()) x.dispose();
        }
      });
      books.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
