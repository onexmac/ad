// The remix's show (3.0.0, worked out in the Sidebar): what a hold kept on past two seconds sets off round the cube, built in the
// room itself, in three dimensions, drawn as anime draws its effects: flat colour with cores bright enough to bloom,
// and smoke as NFS Unbound draws it, chunky billows in flat bands with crisp, brushy edges. It stands in the scene
// with the cube, so it passes in front of it and behind it, and the lens, the bloom and the grade treat it as they
// treat the room.
// From the moment the remix is caught (k, in seconds):
//   0 → 0.7     smears: ribbons whipping round the cube, faster and faster, and speed lines; the cube wobbles
//   0.4 → 1.3   lightning: bolts round it and through it, new ones every twelfth of a second, sparks, blue light on it;
//               where it strikes it raises smoke, sooty, lit up by the bolts; after the landing a few still crackle
//   1.0         it lands mixed: a starburst behind it, a ring bursting out, sparks, a jolt of the camera
//   1.0 → 1.8   smoke: a burst of puffs round the cube, breaking up and puffing away fast while the last bolts crackle;
//               the whole cloud dark as the lightning raises it, coming into light together as it goes, and
//               coming apart into small puffs; a little lit dust left floating in the air
//
//   const fx = makeRemixFx3d({ THREE, scene, camera, renderer, rtType, colors, calm });
//   fx.prime();                    build it and let its shaders be compiled (before it is needed)
//   fx.start(now, dir, group, R);  round this group, R its radius in the room
//   fx.tick(now);                  each frame, first: the time
//   fx.shake(camera);              after the camera is placed
//   fx.pose(group);                after the cube is placed: its wobble
//   fx.follow(group);              the show goes on round another group, as one cube takes another's place
//   fx.draw();                     after that: everything put where it goes
//   fx.at(k)                       a test's: held at k (null: let go)
//   fx.pixel(p);                   drawn as 16-bit pixel art, on a grid of p CSS pixels (0: as above)
//   fx.drawPixels(out, depth);     then, last of all, onto the finished picture (out) over the room's depth
//
// Pixel art (eva01's Rush; Marcos, 5 Dec: "make the lighting and the smoke 16bit pixel art style"): the same show,
// drawn off the screen at one pixel a block and laid over the finished picture block by block, after the lens, the
// bloom and the grade, as a sprite is laid over a background. No glow and no blur: flat colour, a dark line round
// every shape, the smoke's changes of colour dithered on the grid, and the bolts never thinner than a block. What is
// behind the cube is hidden by the room's own depth, so the cube's edge stays sharp in front of the blocks.
//
// A handful of draw calls at the most, never all at once: ribbons, bolts (with the sparks), the star, the ring, and the
// smoke (its field, drawn off the screen in two layers, and the two sheets that draw it). Everything is made once and
// kept.

const TAU = Math.PI * 2, STEP = 1 / 12, END = 1.8;
const PUFFS = 150, BOLT_VERTS = 3200, RIBBONS = 18, SEG = 28;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const smooth = (x) => x * x * (3 - 2 * x);
const outCubic = (x) => 1 - Math.pow(1 - x, 3);
const outBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const rng = (s) => { let x = s >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

export function makeRemixFx3d({ THREE: T, scene, camera, renderer, rtType, colors, calm }) {
  const col = (v) => { const c = new T.Color(); if (v) c.set(v); return c; };   // a token, as the scene's light sees it
  const C = { bolt: col(colors.bolt), core: col(colors.core), glow: col(colors.glow), spark: col(colors.spark), flash: col(colors.flash),
    smear: col(colors.smear), smearEdge: col(colors.smearEdge), smoke: col(colors.smoke), smokeMid: col(colors.smokeMid), smokeShade: col(colors.smokeShade),
    soot: col(colors.soot), sootMid: col(colors.sootMid), sootShade: col(colors.sootShade) };
  let t0 = -1, pin = null, k = 0, dir = 1, seed = 1, R = 0.4, target = null, built = null, reachV = 0;
  let px = 0, minW = 0;                                 // pixel art: the block, in CSS pixels (0: off); the bolts' least half-width, in the show's measure
  const pxScene = new T.Scene(), home = () => (px ? pxScene : scene);   // in pixel art the show is drawn on its own, not with the room
  const v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), camL = new T.Vector3(), q0 = new T.Quaternion(), m0 = new T.Matrix4(), e0 = new T.Euler();
  // the light the bolts and the flash throw on the cube and the room: there from the start, dark, so that lighting it
  // is not a new light for every material in the room to be compiled for
  const light = new T.PointLight(0xffffff, 0, 3.2, 2); scene.add(light);

  function build() {
    const root = new T.Group(), face = new T.Group();   // root: at the cube, one unit its radius; face: turned as the camera is
    root.visible = false; root.add(face); home().add(root);
    const mat = (o) => new T.ShaderMaterial(o);

    /* smears: ribbons on orbits round the cube, each a strip bent along its orbit in the vertex shader */
    const rg = new T.PlaneGeometry(1, 2, SEG, 2); rg.translate(0.5, 0, 0);
    const ribGeo = new T.InstancedBufferGeometry(); ribGeo.index = rg.index; ribGeo.setAttribute('position', rg.getAttribute('position'));
    const aOrbit = new T.InstancedBufferAttribute(new Float32Array(RIBBONS * 4), 4), aKind = new T.InstancedBufferAttribute(new Float32Array(RIBBONS * 4), 4), aQuat = new T.InstancedBufferAttribute(new Float32Array(RIBBONS * 4), 4);
    ribGeo.setAttribute('aOrbit', aOrbit); ribGeo.setAttribute('aKind', aKind); ribGeo.setAttribute('aQuat', aQuat); ribGeo.instanceCount = RIBBONS;
    const ribMat = mat({
      side: T.DoubleSide,
      uniforms: { uSpin: { value: 0 }, uLen: { value: 1 }, uWide: { value: 1 }, uPull: { value: 1 }, uBody: { value: C.smear }, uEdge: { value: C.smearEdge }, uCore: { value: C.core } },
      vertexShader: `
        attribute vec4 aOrbit; attribute vec4 aKind; attribute vec4 aQuat;   // radius, length (an angle), width, where it starts · speed, line or ribbon, a number of its own, lift
        uniform float uSpin; uniform float uLen; uniform float uWide; uniform float uPull;
        varying vec2 vUv; varying vec3 vKind;
        vec3 turn(vec3 v, vec4 q){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
        void main(){
          float u = position.x, s = position.y;
          float ang = aOrbit.w + uSpin * aKind.x - u * aOrbit.y * uLen;
          float taper = smoothstep(0.0, 0.07, u) * pow(1.0 - u, 0.55);   // a blunt head, a long tail
          float r = aOrbit.x * uPull * (1.0 + 0.05 * sin(u * 5.0 + aKind.z * 9.0));
          vec3 p = vec3(cos(ang) * r, aKind.w + s * aOrbit.z * taper * uWide + 0.12 * aOrbit.x * sin(ang * 2.0 + aKind.z * 6.0), sin(ang) * r);
          vUv = vec2(u, s); vKind = aKind.yzw;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(turn(p, aQuat), 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uBody; uniform vec3 uEdge; uniform vec3 uCore; varying vec2 vUv; varying vec3 vKind;
        void main(){
          float a = abs(vUv.y);
          if (vKind.x > 0.5) { gl_FragColor = vec4(uCore * 1.7, 1.0); return; }   // a speed line: all core
          // the tail is combed into strands of unequal length
          float strand = floor((vUv.y * 0.5 + 0.5) * 5.0), cut = 0.5 + 0.5 * fract(sin(strand * 12.9898 + vKind.y * 78.233) * 43758.5453);
          if (vUv.x > cut) discard;
          vec3 c = a > 0.66 ? uEdge * 0.8 : uBody * 0.95;
          if (a < 0.3 && vUv.x < cut * 0.6) c = uCore * 1.9;
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    const ribbons = new T.Mesh(ribGeo, ribMat); ribbons.frustumCulled = false; root.add(ribbons);

    /* lightning and sparks: strips as wide as a bolt, turned to the camera, laid down again whenever they change */
    const boltGeo = new T.BufferGeometry();
    const bPos = new T.BufferAttribute(new Float32Array(BOLT_VERTS * 3), 3), bCol = new T.BufferAttribute(new Float32Array(BOLT_VERTS * 4), 4);
    bPos.setUsage(T.DynamicDrawUsage); bCol.setUsage(T.DynamicDrawUsage);
    const bIdx = new Uint16Array((BOLT_VERTS / 2 - 1) * 6);
    boltGeo.setAttribute('position', bPos); boltGeo.setAttribute('aCol', bCol); boltGeo.setIndex(new T.BufferAttribute(bIdx, 1)); boltGeo.index.setUsage(T.DynamicDrawUsage);
    const boltMat = mat({
      side: T.DoubleSide,
      uniforms: { uCore: { value: C.core } },
      vertexShader: `attribute vec4 aCol; varying vec4 vCol; void main(){ vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uCore; varying vec4 vCol; void main(){ gl_FragColor = vec4(abs(vCol.a) < 0.3 ? uCore * 2.2 : vCol.rgb * 1.5, 1.0); }`   // a white core in a band of colour
    });
    const bolts = new T.Mesh(boltGeo, boltMat); bolts.frustumCulled = false; root.add(bolts);

    /* the star: spikes bursting out behind the cube as it lands, and its bright middle */
    const SP = 16, sv = [], sr = rng(77);
    for (let i = 0; i < SP; i++) {
      const a = i / SP * TAU + (sr() - 0.5) * 0.18, len = i % 2 ? 0.5 + sr() * 0.25 : 0.85 + sr() * 0.3;
      sv.push(a, -1, 0, a, 0, len, a, 1, 0);            // angle, side, tip's length (0: at the foot)
      sv.push(a, -1, 0, a, 1, 0, a, 0, -1);             // and the wedge of the middle under it (-1: the centre)
    }
    const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(sv), 3));
    const starMat = mat({
      side: T.DoubleSide,
      uniforms: { uR0: { value: 1 }, uR1: { value: 2 }, uW: { value: 0.2 }, uCol: { value: C.flash }, uGain: { value: 4 } },
      vertexShader: `uniform float uR0; uniform float uR1; uniform float uW; varying float vTip;
        void main(){ float a = position.x + position.y * uW, r = position.z > 0.0 ? uR0 + (uR1 - uR0) * position.z : position.z < 0.0 ? 0.0 : uR0; vTip = position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(a) * r, sin(a) * r, 0.0, 1.0); }`,
      fragmentShader: `uniform vec3 uCol; uniform float uGain; varying float vTip; void main(){ gl_FragColor = vec4(uCol * uGain, 1.0); }`
    });
    const star = new T.Mesh(starGeo, starMat); star.frustumCulled = false; face.add(star);

    /* the ring: a band bursting out round the cube, lying nearly flat, thinner as it goes */
    const RS = 56, rv = [], ri = [];
    for (let i = 0; i <= RS; i++) { const a = i / RS * TAU; rv.push(a, 0, 0, a, 1, 0); if (i < RS) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const ringGeo = new T.BufferGeometry(); ringGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(rv), 3)); ringGeo.setIndex(ri);
    const ringMat = mat({
      side: T.DoubleSide,
      uniforms: { uR: { value: 1 }, uTh: { value: 0.2 }, uCol: { value: C.core }, uEdge: { value: C.bolt } },
      vertexShader: `uniform float uR; uniform float uTh; varying float vE;
        void main(){ float r = uR * (1.0 - uTh * (1.0 - position.y)) * (1.0 + 0.035 * sin(position.x * 9.0)); vE = position.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(position.x) * r, sin(position.x) * 0.16 * uR * uTh * (1.0 - position.y), sin(position.x) * r, 1.0); }`,
      fragmentShader: `uniform vec3 uCol; uniform vec3 uEdge; varying float vE; void main(){ gl_FragColor = vec4(vE > 0.55 ? uCol * 1.8 : uEdge * 1.2, 1.0); }`
    });
    const ring = new T.Mesh(ringGeo, ringMat); ring.frustumCulled = false; face.add(ring);

    /* smoke, as one smoke. Its puffs keep their story, but they are not drawn one by one: each lays a soft, lumpy
       round of thickness into a field drawn off the screen (and, weighted by it, which way its round leans there),
       so where puffs overlap they melt into one body, and as they drift apart the body breaks, by itself, into
       separate puffs. The field is then drawn as smoke: one crisp edge round the whole of it, lit from high on the
       left by the blended lean of its puffs, which is the lean of the whole bank, in three flat bands; the thick of
       it a little deeper. Two layers, the puffs in front of the cube and those behind it, so that the cube sits
       inside it. The whole cloud is one colour at a time: dark as the lightning raises it, coming into the light
       together as it goes (uW). (aPuff: its own number, its layer, how much of it there is, its turn.) */
    const NT = 128, nz = new Uint8Array(NT * NT * 4), nr = rng(77), soft = (x) => x * x * (3 - 2 * x);
    {                                                   // the noise: four kinds, each wrapping round, made once
      const lat = (P) => { const a = new Float32Array(P * P); for (let i = 0; i < a.length; i++) a[i] = nr(); return a; };
      const L = [0, 1, 2, 3].map(() => [4, 8, 16, 32, 64].map((P) => ({ P, a: lat(P) })));
      for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) for (let c = 0; c < 4; c++) {
        let v = 0, amp = 0.5, tot = 0;
        for (const { P, a } of L[c]) {
          const fx = x / NT * P, fy = y / NT * P, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = soft(fx - x0), ty = soft(fy - y0), x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
          const n = (a[y0 * P + x0] * (1 - tx) + a[y0 * P + x1] * tx) * (1 - ty) + (a[y1 * P + x0] * (1 - tx) + a[y1 * P + x1] * tx) * ty;
          v += (c === 1 ? Math.abs(n * 2 - 1) : n) * amp; tot += amp; amp *= 0.5;   // the second: billows
        }
        nz[(y * NT + x) * 4 + c] = Math.round(v / tot * 255);
      }
    }
    const noiseTex = new T.DataTexture(nz, NT, NT, T.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.magFilter = noiseTex.minFilter = T.LinearFilter; noiseTex.needsUpdate = true;
    const quad = new T.PlaneGeometry(2, 2);
    const aPuff = new T.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4); aPuff.setUsage(T.DynamicDrawUsage); quad.setAttribute('aPuff', aPuff);
    const KF = rtType === T.HalfFloatType || rtType === T.FloatType ? 1 : 0.3;   // what a puff lays in (less where the field stops at 1)
    const fieldU = { uLayer: { value: 0 }, uNoise: { value: noiseTex }, uTime: { value: 0 }, uK: { value: KF } };
    const fieldMat = mat({
      uniforms: fieldU, transparent: true, depthTest: false, depthWrite: false,
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor,
      vertexShader: `
        uniform float uLayer; attribute vec4 aPuff; varying vec2 vUv; varying vec4 vPuff;
        void main(){
          vPuff = aPuff; vUv = position.xy;
          if (abs(aPuff.y - uLayer) > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // the other layer's: nowhere
          vec3 c = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;   // its middle, in the show's measure
          float s = length(instanceMatrix[0].xyz) * length(modelMatrix[0].xyz);   // and its size, in the room's
          vec4 mv = modelViewMatrix * vec4(c, 1.0);
          mv.xy += position.xy * s * 1.7;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D uNoise; uniform float uTime; uniform float uK; varying vec2 vUv; varying vec4 vPuff;
        void main(){
          float r2 = dot(vUv, vUv); if (r2 >= 1.0) discard;
          float ca = cos(vPuff.w), sa = sin(vPuff.w);
          vec2 q = vec2(ca * vUv.x - sa * vUv.y, sa * vUv.x + ca * vUv.y);   // turned with the puff
          vec2 o = vec2(vPuff.x * 7.31, vPuff.x * 3.17);
          float n = texture2D(uNoise, q * 0.35 + o + vec2(0.0, -uTime * 0.08)).r;
          float bits = texture2D(uNoise, q * 0.95 + o * 1.7 + vec2(uTime * 0.05, -uTime * 0.1)).g;   // where it breaks
          float going = 1.0 - vPuff.z;
          float f = 1.0 - r2; f = f * f * (0.7 + 0.6 * n);   // a soft round, lumpy
          f *= mix(1.0, smoothstep(0.3 + 0.35 * going, 0.62 + 0.3 * going, bits) * 1.7, 0.45 * smoothstep(0.0, 0.35, going));   // going, its edge comes apart a little
          f *= mix(1.0, vPuff.z, 0.6) * uK;                // and thins
          gl_FragColor = vec4(f, (vUv * 0.5 + 0.5) * f, 0.0);   // how thick, and (weighted) which way its round leans
        }`
    });
    const field = new T.InstancedMesh(quad, fieldMat, PUFFS); field.instanceMatrix.setUsage(T.DynamicDrawUsage); field.frustumCulled = false;
    const fieldScene = new T.Scene(), fieldRoot = new T.Group(); fieldRoot.add(field); fieldScene.add(fieldRoot);
    const rtOpt = { type: rtType || T.UnsignedByteType, depthBuffer: false, stencilBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    const rtBack = new T.WebGLRenderTarget(2, 2, rtOpt), rtFront = new T.WebGLRenderTarget(2, 2, rtOpt);
    // the smoke drawn from it: a sheet square to the camera filling the view, one behind the cube's middle and one in front of it
    const smokeU = { uK: { value: KF }, uNoise: { value: noiseTex }, uTime: { value: 0 }, uLight: { value: new T.Vector3(-0.5, 0.74, 0.45).normalize() }, uW: { value: 0 },
      uCtr: { value: new T.Vector2(0.5, 0.5) }, uSpan: { value: 1 }, uAsp: { value: 1 },
      uLit: { value: C.smoke }, uMid: { value: C.smokeMid }, uShade: { value: C.smokeShade }, uSoot: { value: C.soot }, uSootMid: { value: C.sootMid }, uSootShade: { value: C.sootShade },
      uZapC: { value: C.glow }, uZap: { value: 0 }, uFlashC: { value: C.flash }, uFlash: { value: 0 }, uPx: { value: 0 } };
    const sheetV = `varying vec2 vScr; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vScr = p.xy / p.w * 0.5 + 0.5; gl_Position = p; }`;
    const sheetF = `
      uniform sampler2D uField; uniform float uK; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uLight; uniform float uW;
      uniform vec2 uCtr; uniform float uSpan; uniform float uAsp;
      uniform vec3 uLit; uniform vec3 uMid; uniform vec3 uShade; uniform vec3 uSoot; uniform vec3 uSootMid; uniform vec3 uSootShade;
      uniform vec3 uZapC; uniform float uZap; uniform vec3 uFlashC; uniform float uFlash; uniform float uPx;
      varying vec2 vScr;
      float bayer2(vec2 a){ a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
      float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }   // 0..1 on a 4 by 4 grid of blocks
      void main(){
        vec4 fd = texture2D(uField, vScr);
        float D = fd.r / uK;
        if (D < 0.2) discard;
        vec2 cl = (vScr - uCtr) * vec2(uAsp, 1.0) * uSpan;   // where on the cloud, in its own measure (the cube's radius one)
        float wob = texture2D(uNoise, cl * 0.45 + vec2(0.0, -uTime * 0.06)).g;
        float edge = 0.34 + (wob - 0.5) * 0.12;
        if (D < edge) discard;                       // one crisp edge round the whole of it
        vec2 lean = (fd.gb / max(fd.r, 1e-5)) * 2.0 - 1.0;   // the rounds of the puffs here, blended: the bank's own round
        float rim = 1.0 - smoothstep(edge, edge + 0.45, D);   // near its edge it turns away more
        lean = clamp(lean * (0.9 + 0.5 * rim), -0.97, 0.97);
        vec3 N = normalize(vec3(lean, sqrt(max(0.06, 1.0 - dot(lean, lean)))));
        float l = dot(N, uLight) + (wob - 0.5) * 0.14 - smoothstep(0.7, 2.4, D) * 0.14;   // the thick of it a little deeper
        // (pixel art: no blends. A change of colour is a palette swap sweeping over the cloud from its lit side, with a
        // row of dither only along its front; the bolts' light is on or off)
        float w = uW, zap = uZap * (l > 0.3 ? 0.22 : 0.06), fl = uFlash * (l > 0.3 ? 0.75 : 0.4);
        if (uPx > 0.5) {
          float th = bayer4(gl_FragCoord.xy), at = l + (wob - 0.5) * 0.3;
          w = step(mix(1.3, -1.3, uW) + (th - 0.5) * 0.14, at);
          fl = step(mix(1.3, -0.9, uFlash) + (th - 0.5) * 0.14, at);
          zap = l > 0.3 && uZap > 0.45 ? 0.3 : 0.0;
        }
        vec3 hi = mix(uSoot, uLit, w), md = mix(uSootMid, uMid, w), lo = mix(uSootShade, uShade, w);
        vec3 col = l > 0.3 ? hi : l > 0.02 ? md : lo;
        col += uZapC * zap;                          // its tops lit up by the bolts
        col = mix(col, uFlashC, fl);                 // and by the flash it came out of
        gl_FragColor = vec4(col, 1.0);
      }`;
    const sheet = (rt) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat({ uniforms: { ...smokeU, uField: { value: rt.texture } }, vertexShader: sheetV, fragmentShader: sheetF })); m.frustumCulled = false; m.visible = false; home().add(m); return m; };
    const sheetBack = sheet(rtBack), sheetFront = sheet(rtFront);
    const order = new Array(PUFFS).fill(0).map(() => ({ x: 0, y: 0, z: 0, s: 0, a: 0, r: 0, sd: 0, layer: 0 }));

    return { root, face, ribbons, ribMat, aOrbit, aKind, aQuat, bolts, boltGeo, bPos, bCol, bIdx, star, starMat, ring, ringMat, field, fieldU, fieldScene, fieldRoot, rtBack, rtFront, sheetBack, sheetFront, smokeU, aPuff, order, puffs: [], boltKey: -1 };
  }

  // a run's own shapes: the ribbons' orbits and the smoke's puffs, from its seed
  function deal() {
    const B = built, rnd = rng(seed);
    for (let i = 0; i < RIBBONS; i++) {
      const line = i >= 7;                              // seven ribbons, the rest speed lines
      const tiltX = (rnd() - 0.5) * (line ? 1.5 : 1.1), tiltZ = (rnd() - 0.5) * (line ? 1.5 : 1.1);
      q0.setFromEuler(e0.set(tiltX, 0, tiltZ));
      B.aQuat.setXYZW(i, q0.x, q0.y, q0.z, q0.w);
      if (line) { B.aOrbit.setXYZW(i, 1.35 + rnd() * 0.85, 0.5 + rnd() * 0.7, 0.012 + rnd() * 0.014, rnd() * TAU); B.aKind.setXYZW(i, 1.3 + rnd() * 0.9, 1, rnd(), (rnd() - 0.5) * 1.3); }
      else { B.aOrbit.setXYZW(i, 1.12 + (i % 3) * 0.17 + rnd() * 0.08, 1.3 + rnd() * 0.8, 0.2 + rnd() * 0.14, i / 7 * TAU + rnd() * 0.5); B.aKind.setXYZW(i, 0.85 + rnd() * 0.4, 0, rnd(), (rnd() - 0.5) * 0.7); }
    }
    B.aOrbit.needsUpdate = B.aKind.needsUpdate = B.aQuat.needsUpdate = true;

    const P = B.puffs; P.length = 0;
    const add = (o) => { if (P.length < PUFFS) P.push(o); };
    const unit = (out) => { const z = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - z * z); return out.set(Math.cos(a) * s, z, Math.sin(a) * s); };
    // the middle: big ones on the camera's side of the cube, which hide it as it lands and are the first to go
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + rnd() * 0.5, rr = i === 0 ? 0 : 0.6 + rnd() * 0.22;
      add({ view: true, d: [Math.cos(a) * rr, Math.sin(a) * rr * 0.9, 0.9 + rnd() * 0.2], from: 0.2, to: 0.9, rad: i === 0 ? 0.52 : 0.34 + rnd() * 0.12, off: null, t0: rnd() * 0.04, ts: 1.34 + rnd() * 0.12, td: 0.2 + rnd() * 0.08, rise: 0.1, ph: rnd() * TAU });
    }
    // the burst: clusters all round, a big ball and smaller ones budding from it, which come away as it breaks up.
    // Those not on the camera's side are raised by the lightning before it lands, one strike after another (zap: born
    // at tb, on the cube's skin, small, growing), and the burst throws them out with the rest
    const NC = 19, gold = Math.PI * (3 - Math.sqrt(5)); v3.set(0, 0, 1).applyQuaternion(camera.quaternion);
    for (let c = 0; c < NC; c++) {
      const y = 1 - (c + 0.5) / NC * 2, s = Math.sqrt(1 - y * y), a = c * gold + rnd() * 0.5;
      const d = [Math.cos(a) * s, y * 0.9 + 0.08, Math.sin(a) * s], to = 1.0 + rnd() * 0.45, rad = 0.24 + 0.3 * Math.pow(rnd(), 1.5), ts = 1.45 + rnd() * 0.35, t0 = 0.02 + rnd() * 0.08;
      const zap = d[0] * v3.x + d[1] * v3.y + d[2] * v3.z < 0.6, tb = zap ? 0.45 + rnd() * 0.45 : 1 + t0, from = zap ? 0.95 : 0.45;
      const par = { d, from, to, rad, off: null, t0, tb, zap, ts, td: 0.24 + rnd() * 0.08, rise: 0.25 + rnd() * 0.2, ph: rnd() * TAU, big: true }; add(par);
      const buds = c % 5 === 4 ? 1 : 3 + (c % 2);   // the small puffs it breaks into (and now and then a ball nearly plain, as cotton)
      for (let j = 0; j < buds; j++) {
        unit(v0); if (v0.x * d[0] + v0.y * d[1] + v0.z * d[2] < -0.2) v0.multiplyScalar(-1);   // budding outward, mostly,
        v0.y += 0.55; v0.normalize();                   // and upward, as cloud heads rise
        const tj = 0.03 + rnd() * 0.07;
        add({ d, from, to, rad: rad * (0.36 + rnd() * 0.26), off: [v0.x, v0.y, v0.z], reach: rad * (0.45 + rnd() * 0.3), t0: t0 + tj, tb: tb + tj, zap, ts: ts + 0.05 + rnd() * 0.25, td: 0.2 + rnd() * 0.12, rise: 0.25 + rnd() * 0.3, ph: rnd() * TAU, fly: 1.2 + rnd() * 1.2, par });
      }
    }
    // and little ones thrown clear, quick: a ball with a bud or two, so each is a puff and not a bead
    while (P.length < 112) {
      unit(v0); const d = [v0.x, v0.y, v0.z], to = 1.9 + rnd() * 0.9, rad = 0.1 + rnd() * 0.1, t0 = rnd() * 0.1, ts = 1.3 + rnd() * 0.7, td = 0.2 + rnd() * 0.15;
      add({ d, from: 0.7, to, rad, off: null, t0, ts, td, rise: 0.4, ph: rnd() * TAU, quick: true });
      for (let j = 0; j < 2; j++) { unit(v0); add({ d, from: 0.7, to, rad: rad * (0.55 + rnd() * 0.25), off: [v0.x, v0.y, v0.z], reach: rad * 0.8, t0, ts: ts + 0.03, td, rise: 0.4, ph: rnd() * TAU, quick: true, fly: 0.6 }); }
    }
    for (const p of P) { p.ts = 1 + (p.ts - 1) * 0.5; p.td *= 0.65; if (p.tb === undefined) p.tb = 1 + p.t0; }   // it all goes in half the time it was laid out for, and quicker; the rest are born as it lands
    // and it breaks up early: each big ball goes soon after the landing, quickly, while the small puffs it carried
    // come away from it as it goes and linger a moment longer, so the cloud is small puffs by the time it whitens
    for (const p of P) if (p.big) { p.ts = 1.16 + rnd() * 0.12; p.td = 0.12 + rnd() * 0.04; }
    for (const p of P) if (p.par) { p.tbreak = p.par.ts; p.ts = p.par.ts + 0.1 + rnd() * 0.16; p.td = 0.12 + rnd() * 0.06; }
  }

  // a bolt: jagged from a to b, each stretch bent aside by a share of its length, time and again
  const pts = new Float32Array(3 * 80);
  function jag(a, b, rnd, depth, bend) {
    let n = 2; pts[0] = a.x; pts[1] = a.y; pts[2] = a.z; pts[3] = b.x; pts[4] = b.y; pts[5] = b.z;
    for (let d = 0; d < depth; d++) {
      for (let i = n - 1; i >= 1; i--) {                  // open the list out, from its end
        const j = i * 2; pts[j * 3] = pts[i * 3]; pts[j * 3 + 1] = pts[i * 3 + 1]; pts[j * 3 + 2] = pts[i * 3 + 2];
      }
      n = n * 2 - 1;
      for (let i = 1; i < n; i += 2) {
        const ax = pts[(i - 1) * 3], ay = pts[(i - 1) * 3 + 1], az = pts[(i - 1) * 3 + 2], bx = pts[(i + 1) * 3], by = pts[(i + 1) * 3 + 1], bz = pts[(i + 1) * 3 + 2];
        const l = Math.hypot(bx - ax, by - ay, bz - az) * bend;
        pts[i * 3] = (ax + bx) / 2 + (rnd() - 0.5) * l; pts[i * 3 + 1] = (ay + by) / 2 + (rnd() - 0.5) * l; pts[i * 3 + 2] = (az + bz) / 2 + (rnd() - 0.5) * l;
      }
    }
    return n;
  }
  let nv = 0, ni = 0;
  // the points in pts as a strip turned to the camera: w0 wide at its start, w1 at its end
  function strip(n, w0, w1, c, gain) {
    const B = built, P = B.bPos.array, Cc = B.bCol.array, I = B.bIdx;
    if (nv + n * 2 > BOLT_VERTS) return;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      v0.set(pts[b * 3] - pts[a * 3], pts[b * 3 + 1] - pts[a * 3 + 1], pts[b * 3 + 2] - pts[a * 3 + 2]);
      v1.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
      v2.copy(camL).sub(v1); v0.cross(v2); const l = v0.length() || 1, w = Math.max(minW, w0 + (w1 - w0) * (i / (n - 1))) / l;
      for (let s = -1; s <= 1; s += 2) {
        const o = nv * 3, oc = nv * 4;
        P[o] = v1.x + v0.x * w * s; P[o + 1] = v1.y + v0.y * w * s; P[o + 2] = v1.z + v0.z * w * s;
        Cc[oc] = c.r * gain; Cc[oc + 1] = c.g * gain; Cc[oc + 2] = c.b * gain; Cc[oc + 3] = s;
        nv++;
      }
      if (i > 0) { const q = nv - 4; I[ni++] = q; I[ni++] = q + 1; I[ni++] = q + 2; I[ni++] = q + 1; I[ni++] = q + 3; I[ni++] = q + 2; }
    }
  }
  const ball = (out, rnd, r) => { const z = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - z * z); return out.set(Math.cos(a) * s * r, z * r, Math.sin(a) * s * r); };
  function layBolts() {
    const B = built, step = Math.floor(k / STEP), rnd = rng(seed + step * 7919);
    nv = 0; ni = 0;
    const on = k >= 0.4 && k < 1.3;
    if (on) {
      const burst = k >= 0.98 && k < 1.08, n = burst ? 9 : k >= 1.08 ? 2 : 3 + Math.round(span(k, 0.4, 0.9) * 4);   // after the landing, a couple still crackling
      for (let i = 0; i < n; i++) {
        const kind = burst ? 0 : rnd();
        if (kind < 0.5) {                               // out of the cube, into the air
          ball(v3, rnd, 0.62 + rnd() * 0.2); v2.copy(v3).normalize();
          ball(v1, rnd, 0.7); v2.add(v1).normalize().multiplyScalar(burst ? 2.3 + rnd() * 1.2 : 1.5 + rnd() * 0.9);
        } else if (kind < 0.8) {                        // round it: from one side of it to another, bowed out
          ball(v3, rnd, 1.05 + rnd() * 0.2); ball(v2, rnd, 1.05 + rnd() * 0.25);
        } else {                                        // through it: in one side and out of the other
          ball(v3, rnd, 1.7 + rnd() * 0.5); v2.copy(v3).multiplyScalar(-1); ball(v1, rnd, 0.6); v2.add(v1);
        }
        const a = v3.clone(), b = v2.clone(), w = burst ? 0.095 : 0.065 + rnd() * 0.025;
        let n0 = jag(a, b, rnd, 4, 0.42);
        if (kind >= 0.5 && kind < 0.8) for (let j = 1; j < n0 - 1; j++) {   // bowed: pushed out from the cube
          const x = pts[j * 3], y = pts[j * 3 + 1], z = pts[j * 3 + 2], l = Math.hypot(x, y, z) || 1, push = Math.max(1, (1.15 + 0.3 * Math.sin(Math.PI * j / (n0 - 1))) / l);
          pts[j * 3] = x * push; pts[j * 3 + 1] = y * push; pts[j * 3 + 2] = z * push;
        }
        strip(n0, w, w * 0.25, C.bolt, 1);
        const forks = 1 + Math.floor(rnd() * 2);
        for (let f = 0; f < forks; f++) {               // forks, off a point along it
          const j = 3 + Math.floor(rnd() * (n0 - 6)); v3.set(pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2]);
          const fl = 0.35 + rnd() * 0.5; ball(v1, rnd, fl); v2.copy(v3).normalize().multiplyScalar(fl * 0.8).add(v1).add(v3);
          const keep = pts.slice(0, n0 * 3), fa = v3.clone(), fb = v2.clone();
          const nf = jag(fa, fb, rnd, 3, 0.45); strip(nf, w * 0.5, w * 0.12, C.bolt, 1);
          pts.set(keep);
        }
      }
      for (let i = 0; i < 12; i++) {                    // sparks: little orange zigzags, in the air round it
        ball(v3, rnd, 1.0 + rnd() * 1.3); ball(v1, rnd, 0.16); v2.copy(v3).multiplyScalar(1.08 + rnd() * 0.1).add(v1);
        const nf = jag(v3.clone(), v2.clone(), rnd, 1, 0.9); strip(nf, 0.03, 0.006, C.spark, 1.5);
      }
    }
    // landed: sparks thrown out of it, each a streak along its way, falling a little, gone in a third of a second
    const e = k - 1.0;
    if (e >= 0 && e < 0.42) {
      const r2 = rng(seed + 31);
      for (let i = 0; i < 26; i++) {
        ball(v3, r2, 1); const sp = 3.2 + r2() * 4.5, life = 0.2 + r2() * 0.22, x = e / life;
        if (x >= 1) continue;
        const d1 = 0.8 + sp * (1 - Math.pow(1 - Math.min(1, e * 2.6), 2)) / 2.6, d0 = Math.max(0.7, d1 - (0.5 + r2() * 0.4) * (1 - x));
        v1.copy(v3).multiplyScalar(d0); v1.y -= e * e * 1.6; v2.copy(v3).multiplyScalar(d1); v2.y -= e * e * 1.6;
        pts[0] = v1.x; pts[1] = v1.y; pts[2] = v1.z; pts[3] = v2.x; pts[4] = v2.y; pts[5] = v2.z;
        strip(2, 0.006, 0.034 * (1 - x * 0.6), i % 3 ? C.spark : C.flash, 1.5);
      }
    }
    // as the smoke goes: a little dust left floating in the air, lit, not much of it: each mote a speck with a few
    // fine curling hairs, coming and going, rising slowly and swaying
    if (k >= 1.15 && k < END) {
      const r3 = rng(seed + 47);
      for (let i = 0; i < 8; i++) {
        const born = 1.15 + r3() * 0.25, life = 0.45 + r3() * 0.2, rr = 0.95 + r3() * 0.8, ph = r3() * TAU, curl = (r3() - 0.5) * 2.4, sway = (r3() - 0.5) * 0.3; ball(v3, r3, 1); v3.multiplyScalar(rr);
        const x = (k - born) / life;
        if (x < 0 || x >= 1) continue;
        const fade = Math.sin(Math.PI * x), cx = v3.x + sway * x + 0.04 * Math.sin(ph + k * 4), cy = v3.y + 0.3 * x, cz = v3.z;
        pts[0] = cx - 0.012; pts[1] = cy; pts[2] = cz; pts[3] = cx + 0.012; pts[4] = cy; pts[5] = cz;
        strip(2, 0.022 * fade, 0.022 * fade, C.core, 1.3);   // the speck
        for (let hr = 0; hr < 3; hr++) {                 // its hairs
          const a0 = ph + hr * 2.1 + k * 1.2, L = 0.07 + 0.025 * ((hr + i) % 3);
          for (let st = 0; st < 6; st++) { const u = st / 5, an = a0 + curl * u * 2.2; pts[st * 3] = cx + Math.cos(an) * L * u; pts[st * 3 + 1] = cy + Math.sin(an) * L * u; pts[st * 3 + 2] = cz + Math.sin(an * 0.7) * L * u * 0.4; }
          strip(6, 0.006 * fade, 0.0015 * fade, C.core, 1.05);
        }
      }
    }
    B.boltGeo.setDrawRange(0, ni); B.bolts.visible = ni > 0;
    if (ni) { B.bPos.needsUpdate = true; B.bCol.needsUpdate = true; B.boltGeo.index.needsUpdate = true; }
  }

  function laySmoke() {
    const B = built, e = k - 1.0, on = k >= 0.48;
    B.sheetBack.visible = B.sheetFront.visible = on;
    if (!on) return false;
    v3.set(0, 0, 1).applyQuaternion(B.face.quaternion);
    let m = 0;
    for (let i = 0; i < B.puffs.length; i++) {
      const p = B.puffs[i], age = k - p.tb;
      const born = span(age, 0, p.quick ? 0.08 : 0.15), gone = span(k, p.ts, p.ts + p.td);
      if (born <= 0 || gone >= 1) continue;
      // a puff the lightning raised is small on the cube's skin, swelling as the strikes go on, and at the landing
      // it swells the rest of the way; going, it thins away to nothing, and with it its part of the body
      const grow = p.zap ? (e < 0 ? 0.5 + 0.35 * span(age, 0, 0.4) : 0.85 + 0.15 * outCubic(span(e, 0, 0.25))) : 1;
      const s = p.rad * grow * outCubic(born) * (1 + 0.22 * span(e, 0.1, 0.7)) * (1 - 0.5 * gone);
      const thrown = p.zap ? 0.25 * outCubic(span(age, 0, 0.4)) + 0.75 * outCubic(span(e, 0, 0.4)) : outCubic(span(e, 0, p.quick ? 0.3 : 0.4));
      const out = p.from + (p.to - p.from) * thrown + Math.max(0, e - 0.4) * (p.quick ? 0.6 : 0.22) + smooth(span(k, p.ts - 0.15, p.ts + p.td)) * (p.quick ? 0 : 0.35);
      if (p.view) { v0.set(p.d[0] * out, p.d[1] * out, p.d[2]).applyQuaternion(B.face.quaternion); }
      else { v0.set(p.d[0] * out, p.d[1] * out, p.d[2] * out); const tw = v0.dot(v3); if (tw > 1.25) v0.addScaledVector(v3, (1.25 - tw) * 0.75); }   // toward the camera it is held back: nothing flies into the lens
      if (p.off) {                                      // a bud: on its ball until that breaks up, then away from it
        const away = p.tbreak ? smooth(span(k, p.tbreak - 0.04, p.tbreak + 0.22)) : smooth(span(k, p.ts - 0.28, p.ts + p.td)), r = p.reach * (1 + away * p.fly);
        v0.x += p.off[0] * r; v0.y += p.off[1] * r; v0.z += p.off[2] * r;
      }
      v0.y += p.rise * (e > 0 ? e * e * 0.5 : 0) + (p.zap ? 0.12 * Math.min(age, 0.5) : 0);   // rising: what the lightning raised, a little from the first
      const o = B.order[m++];
      o.x = v0.x; o.y = v0.y; o.z = v0.z; o.s = s;
      o.a = smooth(Math.min(1, born * 1.6)) * (1 - smooth(gone));   // come in, and what is left of it
      o.r = p.ph + k * (p.ph > Math.PI ? 0.35 : -0.35); o.sd = p.ph / TAU;
      o.layer = v0.dot(v3) > 0.1 ? 1 : 0;              // in front of the cube's middle, or behind it
    }
    const A = B.aPuff.array;
    for (let j = 0; j < m; j++) {
      const o = B.order[j];
      m0.makeScale(o.s, o.s, o.s).setPosition(o.x, o.y, o.z); B.field.setMatrixAt(j, m0);
      A[j * 4] = o.sd; A[j * 4 + 1] = o.layer; A[j * 4 + 2] = o.a; A[j * 4 + 3] = o.r;
    }
    B.field.count = m; B.field.instanceMatrix.needsUpdate = true; B.aPuff.needsUpdate = true;
    return m > 0;
  }
  // the smoke's field, drawn off the screen before the room is, in its two layers; and its two sheets set square to
  // the camera, one behind the cube's middle and one in front of it, each filling the view
  const cc = new T.Color(), bufSize = new T.Vector2(), fwd = new T.Vector3(), ndc = new T.Vector3();
  function drawSmoke() {
    const B = built;
    if (!renderer) { B.sheetBack.visible = B.sheetFront.visible = false; return; }
    renderer.getDrawingBufferSize(bufSize);
    const w = px ? grid.x : Math.max(2, Math.round(bufSize.x * 0.5)), h = px ? grid.y : Math.max(2, Math.round(bufSize.y * 0.5));   // (pixel art: one texel a block)
    if (B.rtBack.width !== w || B.rtBack.height !== h) { B.rtBack.setSize(w, h); B.rtFront.setSize(w, h); }
    B.fieldRoot.position.copy(B.root.position); B.fieldRoot.scale.setScalar(R); B.fieldRoot.updateMatrixWorld(true);
    B.fieldU.uTime.value = k;
    const was = renderer.getRenderTarget(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc);
    renderer.setClearColor(0x000000, 0);
    if (px) onGrid(true);
    for (const [layer, rt] of [[0, B.rtBack], [1, B.rtFront]]) { B.fieldU.uLayer.value = layer; renderer.setRenderTarget(rt); renderer.clear(true, false, false); renderer.render(B.fieldScene, camera); }
    if (px) onGrid(false);
    renderer.setRenderTarget(was); renderer.setClearColor(cc, ca);
    // the sheets
    camera.updateMatrixWorld(); fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const dz = v1.copy(B.root.position).sub(camera.position).dot(fwd), tan = Math.tan(camera.fov * Math.PI / 360);
    for (const [sh, d] of [[B.sheetBack, dz + R * 0.1], [B.sheetFront, Math.max(camera.near * 1.5, dz - R * 1.25)]]) {
      const hh = 2 * d * tan * 1.04;
      sh.position.copy(camera.position).addScaledVector(fwd, d); sh.quaternion.copy(camera.quaternion); sh.scale.set(hh * camera.aspect, hh, 1);
    }
    ndc.copy(B.root.position).project(camera);
    const fx = px ? grid.sx : 1, fy = px ? grid.sy : 1;   // (pixel art: where it is on the grid, which runs a little past the screen)
    B.smokeU.uCtr.value.set(ndc.x * fx * 0.5 + 0.5, ndc.y * fy * 0.5 + 0.5);
    B.smokeU.uSpan.value = 2 * Math.max(0.01, dz) * tan / R / fy;   // a screen's height (or the grid's), in cube radii, at the cloud
    B.smokeU.uAsp.value = camera.aspect * fy / fx;
  }

  function prime() {                                    // made, and seen once by the renderer (off the screen), so its shaders are ready
    if (built) return;
    built = build(); seed = 1; deal();
    const B = built; B.root.visible = true; B.root.scale.setScalar(1e-5); B.root.position.copy(camera.position).addScaledVector(v0.set(0, 0, -1).applyQuaternion(camera.quaternion), 1);
    B.bolts.visible = B.star.visible = B.ring.visible = B.ribbons.visible = true; B.boltGeo.setDrawRange(0, 3);
    if (renderer) { B.field.count = 0; renderer.compile(B.fieldScene, camera); if (px) renderer.compile(pxScene, camera); B.sheetBack.visible = B.sheetFront.visible = true; B.sheetBack.position.copy(B.root.position); B.sheetFront.position.copy(B.root.position); B.sheetBack.scale.setScalar(1e-5); B.sheetFront.scale.setScalar(1e-5); }
    B.primed = 2;
  }
  function start(now, spin, group, radius) {
    if (!built) built = build();
    target = group; R = radius; t0 = now; pin = null; k = 0; dir = spin < 0 ? -1 : 1; seed = 1 + Math.floor(Math.random() * 1e9);
    built.primed = 0; built.boltKey = -1; deal();
  }
  function follow(group) { if (t0 >= 0 && group) target = group; }   // the show goes on round another group (one cube taking another's place)
  function stop() {
    t0 = -1; pin = null; target = null; light.intensity = 0;
    if (built) { built.root.visible = false; built.sheetBack.visible = built.sheetFront.visible = false; }
  }
  function tick(now) {
    if (built && built.primed && t0 < 0) { if (--built.primed === 0) { built.root.visible = false; built.sheetBack.visible = built.sheetFront.visible = false; } }
    if (t0 < 0) { reachV = 0; return; }
    k = pin !== null ? pin : (now - t0) / 1000;
    if (k > END) { stop(); reachV = 0; return; }
    // how far from the cube the lens should stay sharp: the show's own reach, in the room's measure
    reachV = R * (k < 1 ? 1.6 + span(k, 0.4, 1) * 0.8 : 2.4 + 0.5 * span(k, 1, 1.3)) * (1 - span(k, 1.55, END));
  }
  // the jolt as it lands: the camera thrown aside and back, dying away in a quarter of a second
  function shake(cam) {
    if (t0 < 0 || calm) return;
    const e = k - 1.0;
    if (e < 0 || e > 0.3) return;
    const a = R * 0.085 * Math.pow(1 - e / 0.3, 2), s = Math.floor(e / (STEP / 2)), rnd = rng(seed + 5 + s * 131);
    cam.position.x += (rnd() - 0.5) * 2 * a; cam.position.y += (rnd() - 0.5) * 2 * a;
  }
  // the cube's own part: it squashes and stretches as the mix speeds up, shivers in the lightning, and swells as it lands
  function pose(group) {
    if (t0 < 0 || group !== target) return;
    const amp = calm ? 0.35 : 1;
    if (k < 1.0) {
      const a = (0.02 + 0.075 * span(k, 0, 0.8)) * amp, w = Math.sin(k * 16 + k * k * 34), sx = 1 + a * w, sy = 1 - a * w;
      group.scale.set(group.scale.x * sx, group.scale.y * sy, group.scale.z * sx);
      if (k > 0.4 && !calm) { const rnd = rng(seed + 9 + Math.floor(k / (STEP / 2)) * 733), j = R * 0.035 * span(k, 0.4, 0.9); group.position.x += (rnd() - 0.5) * j; group.position.y += (rnd() - 0.5) * j; }
    } else if (k < 1.5) {
      const e = k - 1.0, s = 1 + 0.2 * amp * Math.exp(-e * 9) * Math.cos(e * 26);
      group.scale.multiplyScalar(s);
    }
  }
  function draw() {
    if (t0 < 0 || !built || !target) return;
    const B = built;
    B.root.visible = true; B.root.position.copy(target.position); B.root.scale.setScalar(R); B.root.quaternion.identity();
    B.face.quaternion.copy(camera.quaternion);
    camL.copy(camera.position).sub(B.root.position).divideScalar(R);   // the camera, in the show's own measure
    B.smokeU.uPx.value = px ? 1 : 0;
    if (px) {                                           // pixel art: the grid, and a block at the cube, so that no bolt is thinner than one
      sizeGrid();
      fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
      const dz = Math.max(0.01, v1.copy(B.root.position).sub(camera.position).dot(fwd)), block = 2 * dz * Math.tan(camera.fov * Math.PI / 360) / grid.y;
      const was = minW; minW = 0.62 * block / R; if (Math.abs(was - minW) > 1e-4) B.boltKey = -1;
    } else minW = 0;
    // smears
    const ribOn = k < 0.78;
    B.ribbons.visible = ribOn;
    if (ribOn) {
      const u = B.ribMat.uniforms;
      u.uSpin.value = dir * (k * 5 + k * k * 21);       // faster and faster
      u.uLen.value = (0.35 + 1.0 * span(k, 0, 0.6)) * dir;
      u.uWide.value = outBack(span(k, 0, 0.12)) * (1 - smooth(span(k, 0.56, 0.78)));
      u.uPull.value = 1 + 0.25 * (1 - outCubic(span(k, 0, 0.2))) - 0.2 * smooth(span(k, 0.55, 0.78));   // gathered in as they go
    }
    // lightning and sparks: bolts on twelves, the thrown sparks every frame
    const key = k >= 1.0 && k < 1.42 ? -2 - k : Math.floor(k / STEP);
    if (key !== B.boltKey) { B.boltKey = key; layBolts(); }
    // the star and the ring
    const e = k - 0.98;
    B.star.visible = e >= 0 && e < 0.26;
    if (B.star.visible) {
      const x = e / 0.26, u = B.starMat.uniforms;
      u.uR0.value = 1.05 + 0.75 * outCubic(x); u.uR1.value = 1.6 + 2.6 * outCubic(Math.min(1, x * 1.6)); u.uW.value = 0.2 * (1 - x) * (1 - x); u.uGain.value = 2.4 - 1.0 * x;
      B.star.position.set(0, 0, -1.25); B.star.rotation.z = (seed % 7) * 0.4 + Math.floor(e / STEP) * 0.2;
    }
    B.ring.visible = e >= 0.02 && e < 0.36;
    if (B.ring.visible) {
      const x = (e - 0.02) / 0.34, u = B.ringMat.uniforms;
      u.uR.value = 0.9 + 2.3 * outCubic(x); u.uTh.value = 0.2 * (1 - x) * (1 - x);
      B.ring.rotation.set(0.42, 0, dir * 0.22);
    }
    // smoke
    if (laySmoke()) drawSmoke(); else B.sheetBack.visible = B.sheetFront.visible = false;
    B.smokeU.uTime.value = k;
    B.smokeU.uW.value = smooth(span(k, 1.18, 1.62));   // the cloud's colour: dark, then into the light, all of it together
    B.smokeU.uFlash.value = k < 1.0 ? 0 : 1 - span(k, 1.0, 1.22);   // the landing's flash, from the landing
    // the light on the cube and the room: flickering blue with the bolts, then the flash, then none
    v0.set(-0.3, 0.5, 1.9).applyQuaternion(camera.quaternion).multiplyScalar(R).add(target.position);
    if (k >= 0.4 && k < 1.0) {
      const rnd = rng(seed + 3 + Math.floor(k / STEP) * 977);
      light.color.copy(C.glow); light.intensity = (0.5 + rnd() * 1.1) * (0.4 + span(k, 0.4, 0.9)) * 0.55;
      v0.x += (rnd() - 0.5) * R * 1.6; v0.y += (rnd() - 0.5) * R * 1.6;
    } else if (k >= 1.0 && k < 1.4) { light.color.copy(C.flash); light.intensity = 1.6 * Math.pow(1 - (k - 1) / 0.4, 2); }
    else light.intensity = 0;
    light.position.copy(v0); light.distance = R * 9;
    B.smokeU.uZap.value = k < 1.0 ? Math.min(1, light.intensity) : k < 1.3 ? (0.3 + 0.5 * rng(seed + 11 + Math.floor(k / STEP) * 577)()) * (1 - span(k, 1.08, 1.3)) : 0;   // the bolts' flicker on the smoke they raise, to the last crackle
  }
  /* pixel art. The grid: whole blocks of d device pixels, as many as cover the picture, centred on it, so that every
     block is the same size; the camera's projection is narrowed to it while the show is drawn on it. */
  const grid = { x: 2, y: 2, d: 1, sx: 1, sy: 1 }, projWas = new T.Matrix4(), projGrid = new T.Matrix4();
  function sizeGrid() {
    renderer.getDrawingBufferSize(bufSize);
    const css = renderer.domElement.clientWidth || bufSize.x, d = Math.max(1, Math.round(px * bufSize.x / css));
    grid.d = d; grid.x = Math.max(2, Math.ceil(bufSize.x / d)); grid.y = Math.max(2, Math.ceil(bufSize.y / d));
    grid.sx = bufSize.x / (grid.x * d); grid.sy = bufSize.y / (grid.y * d);
  }
  function onGrid(on) {
    if (on) { projWas.copy(camera.projectionMatrix); projGrid.makeScale(grid.sx, grid.sy, 1).multiply(projWas); camera.projectionMatrix.copy(projGrid); }
    else camera.projectionMatrix.copy(projWas);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const pxRT = new T.WebGLRenderTarget(2, 2, { type: rtType || T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(2, 2) });
  pxRT.depthTexture.minFilter = pxRT.depthTexture.magFilter = T.NearestFilter;
  // laid over the picture: each block of the show where it is in front of the room, and round each shape, where
  // nothing of it is, a line one block wide in a dark of the colour beside it; in the picture's own colours (sRGB),
  // at 5 bits a channel, as the 16-bit consoles had them
  const pxMat = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tFx: { value: pxRT.texture }, tFxDepth: { value: pxRT.depthTexture }, tDepth: { value: null }, uGrid: { value: new T.Vector2(2, 2) }, uFit: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tFx; uniform sampler2D tFxDepth; uniform sampler2D tDepth; uniform vec2 uGrid; uniform vec2 uFit;
      varying vec2 vUv;
      vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      // a block of the show, if there is one there and it is in front of the room at this pixel
      bool at(vec2 cell, float room, out vec3 c){
        vec2 g = (cell + 0.5) / uGrid;
        vec4 f = texture2D(tFx, g); c = f.rgb;
        return f.a > 0.5 && texture2D(tFxDepth, g).r <= room + 1e-6;
      }
      void main(){
        float room = texture2D(tDepth, vUv).r;
        vec2 cell = floor(((vUv - 0.5) * uFit + 0.5) * uGrid);
        vec3 c, o;
        if (at(cell, room, c)) { gl_FragColor = vec4(floor(srgb(c) * 31.0 + 0.5) / 31.0, 1.0); return; }
        bool line = at(cell + vec2(1.0, 0.0), room, o);
        if (!line) line = at(cell - vec2(1.0, 0.0), room, o);
        if (!line) line = at(cell + vec2(0.0, 1.0), room, o);
        if (!line) line = at(cell - vec2(0.0, 1.0), room, o);
        if (!line) discard;
        gl_FragColor = vec4(floor(srgb(o) * 0.3 * 31.0 + 0.5) / 31.0, 1.0);
      }`,
  });
  const pxQuad = new T.Mesh(new T.PlaneGeometry(2, 2), pxMat); pxQuad.frustumCulled = false;
  const pxFs = new T.Scene(), pxCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); pxFs.add(pxQuad);
  function pixel(p) {                                   // on (a block of p CSS pixels) or off (0), any time
    p = Math.max(0, +p || 0);
    if (p === px) return;
    px = p; minW = 0;
    if (built) { home().add(built.root, built.sheetBack, built.sheetFront); built.boltKey = -1; }
  }
  function drawPixels(out, depth) {
    if (!px || !built || !renderer || !depth || (t0 < 0 && !built.primed)) return;
    sizeGrid();
    if (pxRT.width !== grid.x || pxRT.height !== grid.y) pxRT.setSize(grid.x, grid.y);
    const ca = renderer.getClearAlpha(); renderer.getClearColor(cc);
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(pxRT); renderer.clear(true, true, false);
    onGrid(true); renderer.render(pxScene, camera); onGrid(false);
    renderer.setClearColor(cc, ca);
    const u = pxMat.uniforms; u.tDepth.value = depth; u.uGrid.value.set(grid.x, grid.y); u.uFit.value.set(grid.sx, grid.sy);
    renderer.setRenderTarget(out); renderer.render(pxFs, pxCam);
  }

  function at(v) {                                      // a test's: the show held at k seconds, to be looked at (null: on from there)
    if (v === null || v === undefined) { if (t0 >= 0 && pin !== null) t0 = performance.now() - pin * 1000; pin = null; return; }
    pin = v;
  }
  function dispose() {
    stop(); scene.remove(light);
    if (!built) return;
    built.root.removeFromParent(); built.sheetBack.removeFromParent(); built.sheetFront.removeFromParent();
    for (const g of [built.root, built.fieldRoot, built.sheetBack, built.sheetFront]) g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    built.rtBack.dispose(); built.rtFront.dispose();
    built = null;
    pxRT.depthTexture.dispose(); pxRT.dispose(); pxMat.dispose(); pxQuad.geometry.dispose();
  }
  return { prime, start, stop, follow, tick, shake, pose, draw, at, dispose, pixel, drawPixels, running: () => t0 >= 0, reach: () => reachV, k: () => k, light, pixels: () => px };
}
