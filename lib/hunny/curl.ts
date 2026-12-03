// The turning page. The leaving page is a picture (snap.ts) on a sheet of WebGL, and the sheet is bent, not faked:
// a grid of the page, and everything past a fold line is wrapped round a cylinder, so the lines of text bend with the
// paper, go over the top and come to lie on the back, read through it mirrored and faint. The light is worked out from
// the surface, and the lifted paper throws its shadow on the page below and on its own flat part.
//
// One canvas, one context, kept for as long as the reader lives. A sheet px is a CSS px; the page beneath is the real
// DOM, seen through wherever the sheet is not.

export type Fold = { nx: number; ny: number; m: number; r: number };
export type Paper = { paper: number[]; back: number[]; lit: number[]; dim: number[]; rim: number[]; cast: number; ghost: number };

const PI = Math.PI;

/** How far a point of the sheet, `d` past the fold, has come back along the page: 0 where it lies flat. */
export const pulled = (d: number, r: number) => (d <= 0 ? 0 : d < PI * r ? d - r * Math.sin(d / r) : 2 * d - PI * r);

/** The fold for a turn `u` of the way (0 flat, 1 gone over the binding at the left), on a w × h sheet. `tilt` is the
 *  fold's lean at the start, in radians: it peels from a corner and squares up as it nears the binding. */
export function foldAt(u: number, tilt: number, w: number, h: number, r: number): Fold {
  const k = Math.min(1, Math.max(0, u));
  const a = tilt * Math.pow(1 - k, 1.3);
  const nx = Math.cos(a);
  const ny = Math.sin(a);
  const far = w * nx + Math.max(0, h * ny); // the fold only touching the sheet's farthest corner
  return { nx, ny, m: far + (-1.3 * r - far) * k, r };
}

/** Where the fold crosses the row `y`. */
export const foldX = (f: Fold, y: number) => (f.m - y * f.ny) / f.nx;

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
  gl_Position = vec4(q.x / uSize.x * 2.0 - 1.0, 1.0 - q.y / uSize.y * 2.0, -q.z / (2.0 * uR + 1.0) * 0.9, 1.0);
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
    if (vD <= 0.0) {
      // the paper that has gone over hangs above this part: its shadow, soft past its edge
      vec2 m = vP + uFold.xy * (PI * uR - 2.0 * vD) + vec2(-0.12, 0.2) * uR;
      float sd = box(m);
      float sh = uCast * (1.0 - smoothstep(-0.25 * uR, 0.85 * uR, sd));
      // and the dark of the crease, close under the roll
      sh = max(sh, uCast * 0.55 * exp(vD / (uR * 0.5)) * step(box(vP + uFold.xy * (0.5 * PI * uR - vD)), 0.0));
      c *= 1.0 - sh;
    }
  } else {
    // the other side of the paper: dark at the rim of the roll, lit as it comes over the top, plain where it lies
    float f = -cos(th);
    c = mix(uRim, uBack, smoothstep(0.0, 0.9, f));
    c += (uLit - uBack) * exp(-pow((th - 0.74 * PI) / 0.34, 2.0));
    c = mix(c, uDim, 0.35 * clamp((vD - PI * uR) / (uSize.x * 0.9), 0.0, 1.0));
    c += (tex - uPaper) * uGhost;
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
    float spread = 10.0 + 1.5 * uR * lift;
    a = uCast * 1.15 * sqrt(lift) * (1.0 - smoothstep(-0.3 * uR, spread, s - edge));
    a *= a > 0.0 ? 1.0 : 0.0;
  }
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

const COLS = 128;
const ROWS = 40;

export class PageCurl {
  readonly canvas: HTMLCanvasElement;
  /** false when there is no WebGL here, or its context is lost for now */
  ok = false;
  private gl: WebGLRenderingContext | null = null;
  private sheet: WebGLProgram | null = null;
  private shadow: WebGLProgram | null = null;
  private grid: WebGLBuffer | null = null;
  private index: WebGLBuffer | null = null;
  private quad: WebGLBuffer | null = null;
  private count = 0;
  private tex = new Map<string, WebGLTexture>();
  private w = 0;
  private h = 0;
  private aniso: { ext: EXT_texture_filter_anisotropic; max: number } | null = null;
  private uni = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  constructor(private dprCap = 3) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "pg-curl";
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.ok = false;
      this.tex.clear();
    });
    this.canvas.addEventListener("webglcontextrestored", () => this.init());
    this.init();
  }

  private init() {
    const attrs: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: false };
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = (this.canvas.getContext("webgl2", attrs) as WebGLRenderingContext | null) ?? this.canvas.getContext("webgl", attrs);
    } catch {
      gl = null;
    }
    this.gl = gl;
    this.uni.clear();
    this.tex.clear();
    if (!gl) return (this.ok = false);
    const build = (vs: string, fs: string) => {
      const p = gl!.createProgram()!;
      for (const [type, src] of [[gl!.VERTEX_SHADER, vs], [gl!.FRAGMENT_SHADER, fs]] as const) {
        const sh = gl!.createShader(type)!;
        gl!.shaderSource(sh, src);
        gl!.compileShader(sh);
        if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(sh) || "shader");
        gl!.attachShader(p, sh);
      }
      gl!.bindAttribLocation(p, 0, "aPos");
      gl!.linkProgram(p);
      if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) throw new Error(gl!.getProgramInfoLog(p) || "link");
      return p;
    };
    try {
      this.sheet = build(VERT, FRAG);
      this.shadow = build(SHADOW_VERT, SHADOW_FRAG);
    } catch (e) {
      console.warn("hunny: page curl off,", e);
      return (this.ok = false);
    }
    // the sheet as a grid, finer across the fold than along it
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
    this.count = idx.length;
    this.grid = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.grid);
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    this.index = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    this.aniso = ext ? { ext, max: gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number } : null;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.ok = true;
    if (this.w) this.size(this.w, this.h);
    return true;
  }

  /** The density the sheet is drawn at: the page's picture is painted at the same. */
  get dpr() {
    return Math.min(this.dprCap, window.devicePixelRatio || 1);
  }

  size(w: number, h: number) {
    this.w = w;
    this.h = h;
    const W = Math.round(w * this.dpr);
    const H = Math.round(h * this.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
  }

  has(key: string) {
    return this.tex.has(key);
  }

  /** Hand a painted page to the sheet. At most `keep` pictures are held; the oldest goes. */
  load(key: string, src: HTMLCanvasElement, keep = 2) {
    const gl = this.gl;
    if (!gl || !this.ok) return false;
    while (this.tex.size >= keep && !this.tex.has(key)) {
      const old = this.tex.keys().next().value as string;
      gl.deleteTexture(this.tex.get(old)!);
      this.tex.delete(old);
    }
    const t = this.tex.get(key) ?? gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const two = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    // a bent page is seen edge-on near the top of the roll: mipmaps keep its lines from breaking up (WebGL 2 makes
    // them at any size; WebGL 1 only at powers of two, so there it stays plain)
    if (two) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.aniso && two) gl.texParameterf(gl.TEXTURE_2D, this.aniso.ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, this.aniso.max));
    this.tex.delete(key);
    this.tex.set(key, t);
    return true;
  }

  drop() {
    const gl = this.gl;
    if (gl) for (const t of this.tex.values()) gl.deleteTexture(t);
    this.tex.clear();
  }

  private u(p: WebGLProgram, name: string) {
    let m = this.uni.get(p);
    if (!m) this.uni.set(p, (m = new Map()));
    if (!m.has(name)) m.set(name, this.gl!.getUniformLocation(p, name));
    return m.get(name)!;
  }

  /** One frame of the turn. */
  draw(key: string, f: Fold, c: Paper) {
    const gl = this.gl;
    const t = this.tex.get(key);
    if (!gl || !this.ok || !t || !this.sheet || !this.shadow) return false;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enableVertexAttribArray(0);

    // the shadow on the page beneath
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.shadow);
    gl.uniform2f(this.u(this.shadow, "uSize"), this.w, this.h);
    gl.uniform3f(this.u(this.shadow, "uFold"), f.nx, f.ny, f.m);
    gl.uniform1f(this.u(this.shadow, "uR"), f.r);
    gl.uniform1f(this.u(this.shadow, "uCast"), c.cast);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // the sheet
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.sheet);
    const s = this.sheet;
    gl.uniform2f(this.u(s, "uSize"), this.w, this.h);
    gl.uniform3f(this.u(s, "uFold"), f.nx, f.ny, f.m);
    gl.uniform1f(this.u(s, "uR"), f.r);
    gl.uniform3fv(this.u(s, "uPaper"), c.paper);
    gl.uniform3fv(this.u(s, "uBack"), c.back);
    gl.uniform3fv(this.u(s, "uLit"), c.lit);
    gl.uniform3fv(this.u(s, "uDim"), c.dim);
    gl.uniform3fv(this.u(s, "uRim"), c.rim);
    gl.uniform1f(this.u(s, "uCast"), c.cast);
    gl.uniform1f(this.u(s, "uGhost"), c.ghost);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(this.u(s, "uTex"), 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.grid);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    return true;
  }

  /** An empty frame: nothing of the sheet shows. */
  clear() {
    const gl = this.gl;
    if (!gl || !this.ok) return;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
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
