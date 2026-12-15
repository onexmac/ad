// Costanera: the 2D on top. The 3D scene renders small, into a target a couple of hundred pixels wide, and comes back
// up with no smoothing: every pixel a square. On the way it is cut to a short palette with an ordered (Bayer) dither,
// as a 16-bit cartridge would, saturated a touch, and outlined dark wherever something near stands against something
// far, the line a pixel artist would draw. Three looks: ARCADE (all of that), PS2 (full size, no outline, a 15-bit
// palette with its dither) and HD (no filter at all: the 3D it hides).
import * as THREE from "three";

export const LOOKS = {
  // the sixth generation, as a Dreamcast drew it on a VGA box: rendered a touch above the screen's own size and
  // brought down smooth, full colour, no dither, and a fine ink line where a near thing stands against a far one, the
  // way the cel-shaded games of the day drew it; a little extra saturation for the coast (the default:
  // Marcos, 14 Dec, "Ps2 quality, Dreamcast. You are too 16 bit visually right now")
  dc: { name: "DC", width: 0, scale: 1.5, levels: 0, dither: 0, outline: 0.5, sat: 1.1, smooth: true },
  ps2: { name: "PS2", width: 0, levels: 31, dither: 0.9, outline: 0, sat: 1.08 },
  arcade: { name: "ARCADE", width: 216, levels: 6, dither: 1, outline: 0.55, sat: 1.22 },
  hd: { name: "HD", width: -1 },
};
export const LOOK_ORDER = ["dc", "ps2", "arcade", "hd"];

export class PixelPass {
  constructor(renderer) {
    this.renderer = renderer;
    // linear, but the blocky looks read each pixel at its centre, which is nearest; the smooth one reads between them
    this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    this.rt.texture.colorSpace = THREE.SRGBColorSpace;
    this.rt.depthTexture = new THREE.DepthTexture(4, 4);
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: this.rt.texture },
        tDepth: { value: this.rt.depthTexture },
        res: { value: new THREE.Vector2(4, 4) },
        levels: { value: 6 },
        dither: { value: 1 },
        outline: { value: 0.5 },
        sat: { value: 1.2 },
        near: { value: 0.3 },
        far: { value: 2600 },
        soft: { value: 0 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
        uniform float levels; uniform float dither; uniform float outline; uniform float sat; uniform float near; uniform float far; uniform float soft;
        varying vec2 vUv;
        float lin(float z){ return (near * far) / (far - z * (far - near)); }
        float depthAt(vec2 p){ return lin(texture2D(tDepth, p / res).r); }
        float bayer(vec2 p){
          vec2 q = mod(p, 4.);
          int i = int(q.x) + int(q.y) * 4;
          float m[16];
          m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
          float v = 0.;
          for (int k = 0; k < 16; k++) if (k == i) v = m[k];
          return v / 16.;
        }
        vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - 0.055, step(0.0031308, c)); }
        void main(){
          vec2 px = floor(vUv * res) + 0.5;
          vec3 c = toSRGB(texture2D(tColor, soft > .5 ? vUv : px / res).rgb);
          if (outline > 0.) {
            float d0 = depthAt(px);
            float dm = 0.;
            dm = max(dm, depthAt(px + vec2(1., 0.)) - d0);
            dm = max(dm, depthAt(px - vec2(1., 0.)) - d0);
            dm = max(dm, depthAt(px + vec2(0., 1.)) - d0);
            dm = max(dm, depthAt(px - vec2(0., 1.)) - d0);
            if (dm > 0.9 + d0 * 0.12 && d0 < 400.) c *= 1. - outline;
          }
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = clamp(mix(vec3(l), c, sat), 0., 1.);
          if (levels > 0.) {
            c += (bayer(px) - 0.5) * dither / levels;
            c = floor(c * levels + 0.5) / levels;
          }
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.look = "arcade";
    this.w = this.h = 0;
  }
  setLook(look) {
    this.look = look;
  }
  /** Fits the target to the canvas (css size) for the current look. */
  size(cssW, cssH) {
    const L = LOOKS[this.look];
    if (L.width < 0) return;
    const w = L.width > 0 ? L.width : Math.round(cssW * (L.scale || 1));
    const h = Math.round((w * cssH) / cssW);
    if (w !== this.w || h !== this.h) {
      this.w = w;
      this.h = h;
      this.rt.setSize(w, h);
      this.mat.uniforms.res.value.set(w, h);
    }
    const u = this.mat.uniforms;
    u.levels.value = L.levels;
    u.dither.value = L.dither;
    u.outline.value = L.outline;
    u.sat.value = L.sat;
    u.soft.value = L.smooth ? 1 : 0;
  }
  render(scene, camera) {
    const r = this.renderer;
    if (LOOKS[this.look].width < 0) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }
    this.mat.uniforms.near.value = camera.near;
    this.mat.uniforms.far.value = camera.far;
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.render(this.scene, this.cam);
  }
  dispose() {
    this.rt.dispose();
    this.rt.depthTexture.dispose();
    this.mat.dispose();
    this.quad.geometry.dispose();
  }
}

/** Smoke and sparks as square points: one draw for all of them, pixel-square by nature. */
export class Particles {
  constructor(scene, max = 160) {
    this.max = max;
    this.n = 0;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.life = new Float32Array(max);
    this.age = new Float32Array(max);
    this.grow = new Float32Array(max);
    this.alpha = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    g.setAttribute("size", new THREE.BufferAttribute(this.size, 1));
    g.setAttribute("alpha", new THREE.BufferAttribute(this.alpha, 1));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { scale: { value: 300 }, cap: { value: 3 } },
      vertexShader: /* glsl */ `
        attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float scale; uniform float cap;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = clamp(size * scale / -mv.z, 1., cap); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: "varying vec3 vC; varying float vA; void main(){ if (vA <= 0.01) discard; gl_FragColor = vec4(vC, vA); }",
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.k = 0;
  }
  emit(x, y, z, vx, vy, vz, size, grow, life, r, g, b) {
    const i = this.k;
    this.k = (this.k + 1) % this.max;
    this.p.set([x, y, z], i * 3);
    this.v.set([vx, vy, vz], i * 3);
    this.col.set([r, g, b], i * 3);
    this.size[i] = size;
    this.grow[i] = grow;
    this.life[i] = life;
    this.age[i] = 0;
  }
  update(dt, pxScale, cap = 3) {
    this.mat.uniforms.scale.value = pxScale;
    this.mat.uniforms.cap.value = cap; // a spark is a spark, however near the lens: a few pixels at most
    for (let i = 0; i < this.max; i++) {
      if (this.age[i] >= this.life[i]) {
        this.alpha[i] = 0;
        continue;
      }
      this.age[i] += dt;
      const t = this.age[i] / this.life[i];
      this.p[i * 3] += this.v[i * 3] * dt;
      this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt;
      this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      this.v[i * 3 + 1] -= this.grow[i] < 0 ? 9.8 * dt : -0.4 * dt; // sparks fall, smoke rises
      this.size[i] += Math.max(0, this.grow[i]) * dt;
      this.alpha[i] = (1 - t) * (this.grow[i] < 0 ? 1 : 0.45);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
    this.geo.attributes.alpha.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}
