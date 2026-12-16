// The pixelizer: turns the tower's 3D render into pixel art by rules, at the game's own pixel size.
//
// The scene (scene.js) renders values, not colours: red is how light a surface is, green which accent it carries,
// blue whether it is sky. Two passes then make it pixel art:
//   1. value → a step on the palette ramp. The sky is dithered (4×4 Bayer) between its steps; solids snap. Edges come
//      from depth: a silhouette edge facing the light at the top of the shaft goes one step lighter (the rim),
//      one facing away one step darker. Never a black outline.
//   2. cleanup and colour. Sprites (blue a quarter) are already pixel art and are left alone. A lone pixel that differs from all four neighbours, where three of them agree, takes
//      theirs (clusters, not noise); then every step becomes its palette colour, and accents (lights, rust) bypass
//      the ramp.
// Nothing is filtered: the canvas is the native grid, scaled by whole numbers with nearest neighbour.
import * as THREE from "three";
import { hexToRgb } from "./palette.js";

const QUAD_VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

const PASS1 = /* glsl */ `
  uniform sampler2D tCol; uniform sampler2D tDepth;
  uniform vec2 uRes; uniform float uNear; uniform float uFar; uniform float uSteps;
  uniform float uEdge; uniform float uDither; uniform float uRaw; uniform vec2 uLight; uniform float uRim;
  float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
  float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
  vec4 col(vec2 px){ return texture2D(tCol, (px + .5) / uRes); }
  float lin(vec2 px){
    float d = texture2D(tDepth, (clamp(px, vec2(0.), uRes - 1.) + .5) / uRes).x;
    if (d >= 1.) return 1e6;
    float ndc = d * 2. - 1.;
    return 2. * uNear * uFar / (uFar + uNear - ndc * (uFar - uNear));
  }
  void main(){
    vec2 px = floor(gl_FragCoord.xy);
    vec4 c = col(px);
    float top = uSteps - 1.;
    if (uRaw > .5) { gl_FragColor = vec4(c.r * top / 15., c.g, c.b, 1.); return; }
    float sky = c.b;
    float idx;
    if (sky > .5) idx = floor(c.r * top + (uDither > .5 ? bayer4(px) : .5));
    else {
      idx = floor(c.r * top + .5);
      if (uEdge > .5 && sky < .1) {   // sprites (blue .25) are pixel art already: no rim, as drawn
        vec2 d = uLight * uRes - px;
        vec2 st = vec2(abs(d.x) > abs(d.y) * .4 ? sign(d.x) : 0., abs(d.y) > abs(d.x) * .4 ? sign(d.y) : 0.);
        float z = lin(px);
        float zl = lin(px + st), za = lin(px - st);
        if (zl > z * 1.12 + 6.) idx += uRim;
        else if (za > z * 1.12 + 6.) idx -= 1.;
      }
    }
    idx = clamp(idx, 0., top);
    gl_FragColor = vec4(idx / 15., c.g, sky, 1.);
  }`;

const PASS2 = /* glsl */ `
  uniform sampler2D tIdx; uniform sampler2D tPal; uniform vec2 uRes; uniform float uClean; uniform float uRaw; uniform float uSteps;
  float at(vec2 px){ return floor(texture2D(tIdx, (clamp(px, vec2(0.), uRes - 1.) + .5) / uRes).r * 15. + .5); }
  vec3 pal(float i){ return texture2D(tPal, vec2((i + .5) / 32., .5)).rgb; }
  void main(){
    vec2 px = floor(gl_FragCoord.xy);
    vec4 c = texture2D(tIdx, (px + .5) / uRes);
    if (uRaw > .5) { float f = c.r * 15.; gl_FragColor = vec4(mix(pal(floor(f)), pal(min(floor(f) + 1., uSteps - 1.)), fract(f)), 1.); return; }
    float e = floor(c.g * 8. + .5);
    if (e > .5) { gl_FragColor = vec4(pal(uSteps - 1. + e), 1.); return; }
    float i = floor(c.r * 15. + .5);
    // the sky has its own ramp (by day the top of the main one; at sunset lilac above, the glow below)
    if (c.b > .5) { gl_FragColor = vec4(pal(uSteps + 6. + clamp(i - (uSteps - 7.), 0., 6.)), 1.); return; }
    if (uClean > .5 && c.b < .1) {   // sprites (blue .25) are pixel art already: left as drawn
      float a = at(px + vec2(1., 0.)), b = at(px - vec2(1., 0.)), u = at(px + vec2(0., 1.)), d = at(px - vec2(0., 1.));
      if (i != a && i != b && i != u && i != d) {
        if (a == b && (a == u || a == d)) i = a;
        else if (u == d && (u == a || u == b)) i = u;
      }
    }
    gl_FragColor = vec4(pal(i), 1.);
  }`;

export function makePixelizer({ W, H, canvas }) {
  const rows = H;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, rows, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;  // the palette is written as is, no conversion

  const opts = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
  const rt = new THREE.WebGLRenderTarget(W, rows, { ...opts, depthTexture: new THREE.DepthTexture(W, rows) });
  rt.depthTexture.type = THREE.UnsignedIntType;
  const rtIdx = new THREE.WebGLRenderTarget(W, rows, opts);

  const palData = new Uint8Array(32 * 4);
  const palTex = new THREE.DataTexture(palData, 32, 1, THREE.RGBAFormat);
  palTex.magFilter = palTex.minFilter = THREE.NearestFilter;

  const u1 = {
    tCol: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(W, rows) },
    uNear: { value: 1 }, uFar: { value: 1000 }, uSteps: { value: 13 },
    uEdge: { value: 1 }, uDither: { value: 1 }, uRaw: { value: 0 }, uLight: { value: new THREE.Vector2(0.5, 1.05) }, uRim: { value: 1 },
  };
  const u2 = { tIdx: { value: rtIdx.texture }, tPal: { value: palTex }, uRes: u1.uRes, uClean: { value: 1 }, uRaw: u1.uRaw, uSteps: u1.uSteps };
  const quad = (frag, uniforms) => {
    const s = new THREE.Scene();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }));
    m.frustumCulled = false; s.add(m); return s;
  };
  const s1 = quad(PASS1, u1), s2 = quad(PASS2, u2);
  const cam = new THREE.Camera();

  function setPalette({ ramp, accents, sky = ramp.slice(-7), rim = 1, light = [0.5, 1.05] }) {
    // after the ramp, the accents in id order: signal, window, lantern, then the three steps of rust; then the sky's 7
    const cols = [...ramp, accents.signal, accents.window, accents.lantern, ...accents.rust, ...sky];
    u1.uSteps.value = ramp.length;
    u1.uRim.value = rim;
    u1.uLight.value.set(light[0], light[1]);
    cols.forEach((h, i) => { const [r, g, b] = hexToRgb(h); palData.set([r * 255, g * 255, b * 255, 255], i * 4); });
    palTex.needsUpdate = true;
  }

  return {
    renderer, rows, uniforms: u1, u2, setPalette,
    render(scene, camera, near, far) {
      u1.uNear.value = near; u1.uFar.value = far;
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      renderer.setRenderTarget(rtIdx); renderer.render(s1, cam);
      renderer.setRenderTarget(null); renderer.render(s2, cam);
    },
    dispose() { rt.dispose(); rtIdx.dispose(); palTex.dispose(); renderer.dispose(); },
  };
}
