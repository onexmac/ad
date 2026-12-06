// The turning page. The leaving page is a picture (snap.ts) on a sheet of WebGL, and the sheet is bent in space, not
// faked: a grid of the page, and everything past a fold line is wrapped round a wide cylinder, so the whole lifted
// part of the page is one long bend, as paper held by its edge is (Marcos, 3 Dec: "the paper should bend not only
// from the tip, and bend the text with it like natural paper. Can we 3d it?"). It is seen from an eye above the
// page, so the paper that rises comes toward the reader and its lines of text curve and grow with it, go over the
// top and come to lie on the back, read through it mirrored and faint. The light is worked out from the surface, and
// the lifted paper throws its shadow on the page below and on its own flat part.
//
// One canvas, one context, kept for as long as the reader lives. A sheet px is a CSS px; the page beneath is the real
// DOM, seen through wherever the sheet is not. The GPU side goes through OGL (Renderer, Program, Mesh, Geometry,
// Texture): the bend and the light are these shaders.

import { Geometry, Mesh, Program, Renderer, Texture, Transform, type OGLRenderingContext } from "ogl";

export type Fold = { nx: number; ny: number; m: number; r: number };
export type Paper = { paper: number[]; back: number[]; lit: number[]; dim: number[]; rim: number[]; cast: number; ghost: number };

const PI = Math.PI;

/** How far a point of the sheet, `d` past the fold, has come back along the page: 0 where it lies flat. */
export const pulled = (d: number, r: number) => (d <= 0 ? 0 : d < PI * r ? d - r * Math.sin(d / r) : 2 * d - PI * r);

/** The fold for a turn `u` of the way (0 flat, 1 gone over the binding at the top), on a w × h sheet. The page turns
 *  upward, as a writing pad's does (Marcos, 3 Dec: "Page turn gotta be vertical"): it peels from its foot and goes
 *  over the head. `tilt` is the fold's lean at the start, in radians, positive when the right-hand corner lifts
 *  first: it peels from a corner and squares up as it nears the binding. */
export function foldAt(u: number, tilt: number, w: number, h: number, r0: number): Fold {
  const k = Math.min(1, Math.max(0, u));
  const a = tilt * Math.pow(1 - k, 1.3);
  const nx = Math.sin(a);
  const ny = Math.cos(a);
  const far = h * ny + Math.max(0, w * nx); // the fold only touching the sheet's farthest corner
  // the bend is widest as the page lifts and tightens as it goes over
  const r = r0 * (1 - 0.35 * k);
  return { nx, ny, m: far + (-1.3 * r0 * 0.65 - far) * k, r };
}

/** Where the fold crosses the column `x`. */
export const foldY = (f: Fold, x: number) => (f.m - x * f.nx) / f.ny;

/** A value of u by halving: `more(u)` says whether u has gone far enough. */
export function solveU(more: (u: number) => boolean) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (more(mid)) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

const VERT = `
attribute vec2 aPos;
uniform vec2 uSize;
uniform vec3 uFold;
uniform float uR;
uniform vec3 uEye;
varying vec2 vUv;
varying vec2 vP;
varying float vD;
const float PI = 3.14159265;
void main() {
  vec2 p = aPos * uSize;
  vec2 n = uFold.xy;
  float d = dot(p, n) - uFold.z;
  vec3 q = vec3(p, 0.0);
  if (d > 0.0) {
    float th = d / uR;
    if (th < PI) {
      q.xy = p - n * (d - uR * sin(th));
      q.z = uR * (1.0 - cos(th));
    } else {
      q.xy = p - n * (2.0 * d - PI * uR);
      q.z = 2.0 * uR;
    }
  }
  vUv = aPos;
  vP = p;
  vD = d;
  // seen from the eye: uEye.xy is the point of the page it is over, uEye.z its height above the page. What rises
  // comes nearer and grows; w carries the nearness, so the page's picture is laid on in true perspective.
  float wv = (uEye.z - q.z) / uEye.z;
  vec2 s = uEye.xy + (q.xy - uEye.xy) / wv;
  vec2 clip = vec2(s.x / uSize.x * 2.0 - 1.0, 1.0 - s.y / uSize.y * 2.0);
  gl_Position = vec4(clip * wv, -q.z / (2.0 * uR + 1.0) * 0.9 * wv, wv);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform vec3 uFold;
uniform float uR;
uniform vec3 uPaper;
uniform vec3 uBack;
uniform vec3 uLit;
uniform vec3 uDim;
uniform vec3 uRim;
uniform float uCast;
uniform float uGhost;
uniform sampler2D uGrain;
uniform float uGrainOn;
uniform vec2 uGrainScale;
varying vec2 vUv;
varying vec2 vP;
varying float vD;
const float PI = 3.14159265;
float box(vec2 p) {
  vec2 d = abs(p - uSize * 0.5) - uSize * 0.5;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
void main() {
  vec3 tex = texture2D(uTex, vUv).rgb;
  float th = clamp(vD / uR, 0.0, PI);
  vec3 c;
  if (th < PI * 0.5) {
    // the face: as it rises it turns from the light
    float turn = 1.0 - cos(th);
    c = tex + (mix(uPaper, uDim, turn * turn * 0.85 + turn * 0.15) - uPaper);
    // the paper that has gone over hangs above this part, the flat of it and the rise alike (the same sheet, met
    // again a half turn on), nearer as the rise climbs to it: its shadow, soft past its edge, softer from higher.
    // One rule on both sides of the fold, so no line shows where the page leaves the flat.
    float gap = uR * max(cos(th), 0.25);
    vec2 m = vP + uFold.xy * (PI * uR - 2.0 * vD) + vec2(-0.12, 0.2) * gap;
    c *= 1.0 - uCast * (1.0 - smoothstep(-0.2 * gap, 0.6 * gap, box(m)));
  } else {
    // the other side of the paper: dark at the rim of the roll, lit as it comes over the top, plain where it lies
    float f = -cos(th);
    c = mix(uRim, uBack, smoothstep(0.0, 0.9, f));
    c += (uLit - uBack) * exp(-pow((th - 0.74 * PI) / 0.34, 2.0));
    c = mix(c, uDim, 0.35 * clamp((vD - PI * uR) / (uSize.y * 0.9), 0.0, 1.0));
    c += (tex - uPaper) * uGhost;
    // the same grain on this side of the paper (the picture's own is on the face, and too faint through it)
    c *= 1.0 - uGrainOn * texture2D(uGrain, vUv * uGrainScale).a;
  }
  gl_FragColor = vec4(c, 1.0);
}`;

// the shadow the lifted paper throws on the page beneath: one quad over the whole sheet, drawn first
const SHADOW_VERT = `
attribute vec2 aPos;
uniform vec2 uSize;
varying vec2 vP;
void main() {
  vP = aPos * uSize;
  gl_Position = vec4(aPos.x * 2.0 - 1.0, 1.0 - aPos.y * 2.0, 0.95, 1.0);
}`;
const SHADOW_FRAG = `
precision highp float;
uniform vec2 uSize;
uniform vec3 uFold;
uniform float uR;
uniform float uCast;
varying vec2 vP;
const float PI = 3.14159265;
void main() {
  vec2 n = uFold.xy;
  float s = dot(vP, n) - uFold.z;
  vec2 q0 = vP - n * s;
  // the stretch of sheet on this pixel's line across the fold: from d1 to d2 past it
  float tIn = -1.0e5;
  float tOut = 1.0e5;
  if (abs(n.x) > 1.0e-4) {
    float a = (0.0 - q0.x) / n.x;
    float b = (uSize.x - q0.x) / n.x;
    tIn = max(tIn, min(a, b));
    tOut = min(tOut, max(a, b));
  } else if (q0.x < 0.0 || q0.x > uSize.x) {
    tOut = -1.0e5;
  }
  if (abs(n.y) > 1.0e-4) {
    float a = (0.0 - q0.y) / n.y;
    float b = (uSize.y - q0.y) / n.y;
    tIn = max(tIn, min(a, b));
    tOut = min(tOut, max(a, b));
  } else if (q0.y < 0.0 || q0.y > uSize.y) {
    tOut = -1.0e5;
  }
  float d1 = max(tIn, 0.0);
  float d2 = tOut;
  float a = 0.0;
  if (d2 > d1) {
    // where the paper stands farthest out over the page on this line, and how high it is there
    float dq = d2 < 0.5 * PI * uR ? d2 : max(d1, 0.5 * PI * uR);
    dq = min(dq, PI * uR);
    float edge = uR * sin(dq / uR);
    float z = uR * (1.0 - cos(dq / uR));
    float lift = clamp(z / uR, 0.0, 1.0);
    float spread = 10.0 + 0.9 * uR * lift;
    a = uCast * sqrt(lift) * (1.0 - smoothstep(-0.3 * uR, spread, s - edge));
    a *= a > 0.0 ? 1.0 : 0.0;
  }
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

const COLS = 40;
const ROWS = 160;

type Kit = {
  renderer: Renderer;
  gl: OGLRenderingContext;
  scene: Transform;
  /** the sheet's mesh alone: a page drawn flat under the turning one */
  page: Mesh;
  sheet: Program;
  shadow: Program;
  blank: Texture;
  grain: Texture;
};

export class PageCurl {
  readonly canvas: HTMLCanvasElement;
  /** false when there is no WebGL here, or its context is lost for now */
  ok = false;
  private kit: Kit | null = null;
  private tex = new Map<string, Texture>();
  private w = 0;
  private h = 0;
  private grainSrc: HTMLCanvasElement | null = null;

  constructor(private dprCap = 3) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "pg-curl";
    this.canvas.setAttribute("aria-hidden", "true");
    // OGL leaves a lost context to its user: the pictures go with it, and everything is made again when it is back
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.ok = false;
      this.kit = null;
      this.tex.clear();
    });
    this.canvas.addEventListener("webglcontextrestored", () => this.init());
    this.init();
  }

  private init() {
    this.kit = null;
    this.tex.clear();
    this.ok = false;
    let renderer: Renderer;
    try {
      // a context of our own first: OGL's Renderer throws on a machine with no WebGL, after logging an error
      const probe = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "default" as const };
      if (!this.canvas.getContext("webgl2", probe) && !this.canvas.getContext("webgl", probe)) return false;
      renderer = new Renderer({ canvas: this.canvas, width: 1, height: 1, dpr: 1, alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true });
    } catch {
      return false;
    }
    const gl = renderer.gl;
    if (!gl || gl.isContextLost()) return false;
    const fold = { value: [1, 0, 0] };
    const size = { value: [1, 1] };
    const r = { value: 30 };
    const cast = { value: 0 };
    const blank = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, flipY: false });
    // the paper's grain, for the back of the sheet: one tile, repeated (a power of two, so WebGL 1 repeats it too)
    const grain = new Texture(gl, { wrapS: gl.REPEAT, wrapT: gl.REPEAT, minFilter: gl.LINEAR_MIPMAP_LINEAR, flipY: false });
    const sheet = new Program(gl, {
      vertex: VERT,
      fragment: FRAG,
      cullFace: false,
      uniforms: {
        uTex: { value: blank },
        uGrain: { value: grain },
        uGrainOn: { value: 0 },
        uGrainScale: { value: [1, 1] },
        uSize: size,
        uFold: fold,
        uR: r,
        uEye: { value: [0, 0, 1000] },
        uPaper: { value: [1, 1, 1] },
        uBack: { value: [1, 1, 1] },
        uLit: { value: [1, 1, 1] },
        uDim: { value: [1, 1, 1] },
        uRim: { value: [1, 1, 1] },
        uCast: cast,
        uGhost: { value: 0 },
      },
    });
    // the shadow is black let through by its alpha, on a canvas that keeps its colours multiplied
    const shadow = new Program(gl, { vertex: SHADOW_VERT, fragment: SHADOW_FRAG, cullFace: false, depthTest: false, depthWrite: false, transparent: true, uniforms: { uSize: size, uFold: fold, uR: r, uCast: cast } });
    shadow.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // the sheet as a grid: finer down it, where it bends
    const pts = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
    let i = 0;
    for (let y = 0; y <= ROWS; y++)
      for (let x = 0; x <= COLS; x++) {
        pts[i++] = x / COLS;
        pts[i++] = y / ROWS;
      }
    const idx = new Uint16Array(COLS * ROWS * 6);
    i = 0;
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const a = y * (COLS + 1) + x;
        const b = a + COLS + 1;
        idx[i++] = a;
        idx[i++] = b;
        idx[i++] = a + 1;
        idx[i++] = a + 1;
        idx[i++] = b;
        idx[i++] = b + 1;
      }
    const scene = new Transform();
    // drawn in this order, the shadow first: the sheet lies over it
    new Mesh(gl, { geometry: new Geometry(gl, { aPos: { size: 2, data: new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]) } }), program: shadow, mode: gl.TRIANGLE_STRIP, frustumCulled: false }).setParent(scene);
    const page = new Mesh(gl, { geometry: new Geometry(gl, { aPos: { size: 2, data: pts }, index: { data: idx } }), program: sheet, frustumCulled: false });
    page.setParent(scene);
    this.kit = { renderer, gl, scene, page, sheet, shadow, blank, grain };
    this.ok = true;
    if (this.w) this.size(this.w, this.h);
    if (this.grainSrc) this.grain(this.grainSrc);
    return true;
  }

  /** The density the sheet is drawn at: the page's picture is painted at the same. */
  get dpr() {
    return Math.min(this.dprCap, window.devicePixelRatio || 1);
  }

  size(w: number, h: number) {
    this.w = w;
    this.h = h;
    const k = this.kit;
    if (!k) return;
    const W = Math.round(w * this.dpr);
    const H = Math.round(h * this.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      k.renderer.setSize(W, H);
      // setSize writes the size into the canvas's style too: the stylesheet lays this one out
      this.canvas.style.width = this.canvas.style.height = "";
    }
  }

  /** The paper's grain as a tile (grain.ts), or null for a plain paper: it shows on the back of the sheet. */
  grain(tile: HTMLCanvasElement | null) {
    this.grainSrc = tile;
    const k = this.kit;
    if (!k) return;
    k.sheet.uniforms.uGrainOn.value = tile ? 1 : 0;
    if (tile && k.grain.image !== tile) {
      k.grain.image = tile;
      k.grain.needsUpdate = true;
    }
  }

  has(key: string) {
    return this.tex.has(key);
  }

  /** Hand a painted page to the sheet. At most `keep` pictures are held; the oldest goes. */
  load(key: string, src: HTMLCanvasElement, keep = 2) {
    const k = this.kit;
    if (!k || !this.ok) return false;
    const gl = k.gl;
    while (this.tex.size >= keep && !this.tex.has(key)) {
      const old = this.tex.keys().next().value as string;
      gl.deleteTexture(this.tex.get(old)!.texture);
      this.tex.delete(old);
    }
    // a bent page is seen edge-on near the top of the roll: mipmaps keep its lines from breaking up there (OGL makes
    // them on WebGL 2, and drops them itself on WebGL 1, where a page is not a power of two)
    const t = this.tex.get(key) ?? new Texture(gl, { minFilter: gl.LINEAR_MIPMAP_LINEAR, flipY: false, anisotropy: 8 });
    t.image = src;
    t.needsUpdate = true;
    // now, not at the next frame: the canvas it comes from is painted over for the next page
    t.update(0);
    this.tex.delete(key);
    this.tex.set(key, t);
    return true;
  }

  /** Let the pictures go, all but the ones named: a turn in hand keeps its own. */
  drop(keep: string[] = []) {
    const k = this.kit;
    for (const [key, t] of [...this.tex]) {
      if (keep.includes(key)) continue;
      k?.gl.deleteTexture(t.texture);
      this.tex.delete(key);
    }
  }

  /** One frame of the turn. `under` is a page lying flat beneath the sheet, for when the page that is really there
   *  is not the one the sheet lifts from: turning back into the chapter before, where the words underneath have
   *  already been changed for the page that is coming over. */
  draw(key: string, f: Fold, c: Paper, under?: string) {
    const k = this.kit;
    const t = this.tex.get(key);
    if (!k || !this.ok || !t) return false;
    const u = k.sheet.uniforms;
    u.uSize.value = [this.w, this.h];
    // the eye is over the middle of the page, a little more than two pages' height above it
    u.uEye.value = [this.w / 2, this.h / 2, this.h * 2.2];
    u.uPaper.value = c.paper;
    u.uBack.value = c.back;
    u.uLit.value = c.lit;
    u.uDim.value = c.dim;
    u.uRim.value = c.rim;
    u.uGhost.value = c.ghost;
    const g = k.grain.image as HTMLCanvasElement | undefined;
    if (g) u.uGrainScale.value = [this.canvas.width / g.width, this.canvas.height / g.height];
    const below = under ? this.tex.get(under) : undefined;
    if (below) {
      // the same sheet with its fold far off the page: flat, unlit, nothing over it
      u.uTex.value = below;
      u.uFold.value = [0, 1, 1e6];
      u.uR.value = f.r;
      u.uCast.value = 0;
      k.renderer.render({ scene: k.page, sort: false, frustumCull: false });
      // it lies exactly where the sheet's flat part does: the sheet is drawn over it, not tested against it
      k.gl.clear(k.gl.DEPTH_BUFFER_BIT);
    }
    u.uTex.value = t;
    u.uFold.value = [f.nx, f.ny, f.m];
    u.uR.value = f.r;
    u.uCast.value = c.cast;
    k.renderer.render({ scene: k.scene, sort: false, frustumCull: false, clear: !below });
    return true;
  }

  /** An empty frame: nothing of the sheet shows. */
  clear() {
    const k = this.kit;
    if (!k || !this.ok) return;
    k.gl.clear(k.gl.COLOR_BUFFER_BIT | k.gl.DEPTH_BUFFER_BIT);
  }
}

/** "rgb(r, g, b)" or "rgba(…)" or "#rrggbb" as three numbers from 0 to 1. */
export function rgb(css: string): number[] {
  const m = /rgba?\(([^)]+)\)/.exec(css);
  if (m) {
    const v = m[1].split(/[\s,/]+/).map(parseFloat);
    return [v[0] / 255, v[1] / 255, v[2] / 255];
  }
  const s = /color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)/.exec(css);
  if (s) return [+s[1], +s[2], +s[3]];
  const hx = /#([0-9a-f]{6})/i.exec(css)?.[1];
  if (hx) return [0, 2, 4].map((i) => parseInt(hx.slice(i, i + 2), 16) / 255);
  return [1, 1, 1];
}
