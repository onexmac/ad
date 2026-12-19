// eva01: the board in live 3D (Marcos, 17 Dec: "That's why I wanted a 3d approach"; "it gotta look like I want to lick
// the wood"). The game is untouched: it still lays out, moves and animates its pieces in the page as before, only
// unseen. Every frame this reads where each of them stands (a marker at its foot and one at its crown, so every
// slide, nudge, kick, tip and float the game plays comes through as it is) and stands the real model there, in one
// scene with the tray, lit by a window: shadows fall on the rim, the stones and each other, and the rim hides what
// stands behind it.
//
// The tray itself is the Blender render (Cycles, scanned veneer): no live renderer draws wood that well. The scene
// holds the same tray, unseen, to take the pieces' shadows and to stand in front of what is behind the rim. Two
// canvases, one scene: the one under the page lays every live shadow on the rendered tray, the marks the game draws
// on the squares (targets, dots, names) sit on top of it, as paint on wood; the one over the page draws the pieces
// and stones, hidden where the rim stands in front of them, lit by a panorama of the render's own room.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {RectAreaLightUniformsLib} from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

// ---- loading: every asset is counted, and the loading screen lifts only on a board that is all there (Marcos, 17
// Dec: "Assets must be in place after loading"): the models, every scan of wood, the room, each tray's renders
// each weighed roughly by its size, so the pill fills as the bytes arrive, not the files
const want = new Map(), got = new Map(), pending = [], sum = m => [...m.values()].reduce((a, b) => a + b, 0);
function track(name, p, w = 1) {
  want.set(name, w);
  const done = () => {got.set(name, w); document.dispatchEvent(new CustomEvent('rq-progress', {detail: sum(got) / sum(want)}))};
  p.then(done, done); pending.push(p); return p;
}
const assets = track('models', import('./assets3d.js'), 24);
const bytes = async path => {const b = atob((await assets).files[path]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer};
const E = 52 * Math.PI / 180, sinE = Math.sin(E), cosE = Math.cos(E);
const S = .9, FIELD = 4 * S, DEPTH = 5 * S, FY = .7185;      // FY: where a sprite's foot sits down its frame (sprites.js)
const $ = id => document.getElementById(id);
const board = $('board'), kicks = $('kicks'), under = $('glUnder'), over = $('glOver'), shell = board.parentElement;
const dark = matchMedia('(prefers-color-scheme: dark)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// ---- the light: a window on the left, behind; the room fills the rest
const scene = new THREE.Scene();
const sun = new THREE.DirectionalLight(0xfff1e0, 2.6);
sun.position.set(-6.4, 9, -2.2); sun.castShadow = true;
Object.assign(sun.shadow.camera, {left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 20});
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.blurSamples = 16; sun.shadow.bias = -.0004; sun.shadow.normalBias = .015;
scene.add(sun, sun.target);
// the piece in hand throws its shadow by a lamp that lights nothing, standing where the window is but near: lifted, the
// piece comes closer to it, so its shadow grows, and goes softer and fainter (Marcos, 17 Dec: "when I lift the piece
// its shadow should blur a tiny bit and lose strength"; "lifted is closer to the source so it should be casting a
// bigger shadow and blurrier one"). On the wood, the lamp's shadow is the window's. Layer 1 is the piece in hand; layer
// 31 holds nothing, a shadow switched off.
// its cone wide enough to hold the shadow of a piece held high, thrown well off its square (Marcos, 17 Dec: "the shadow of
// the queen looks cropped here": at .4 the lamp's shadow camera cut it square)
const handSun = new THREE.SpotLight(0xffffff, 0, 0, 1, 0, 0); handSun.castShadow = true;
handSun.shadow.camera.near = .3; handSun.shadow.camera.far = 20;
handSun.shadow.mapSize.set(2048, 2048); handSun.shadow.blurSamples = 16; handSun.shadow.bias = -.0004; handSun.shadow.normalBias = .015;
handSun.shadow.camera.layers.set(31); scene.add(handSun, handSun.target);
let lift = -1, sLift = 0; const handAt = new THREE.Vector3();   // sLift: the lift the hand's shadow shows, eased after it
// (a shadow camera that sees layer 0 alone takes the view's layers instead: layer 30, empty, keeps the window's to its own)   // how high the piece in hand is, 0 on the wood to 1 at full lift; -1 none
const sky = new THREE.HemisphereLight(0xfff4e6, 0x3a2a1c, .05); scene.add(sky);
// the render's two others: a cool fill from the front right, a rim from behind on the right
const fill = new THREE.DirectionalLight(0xe8efff, .45); fill.position.set(2, 4, 9);
const rim = new THREE.DirectionalLight(0xfff4e6, .7); rim.position.set(4, 4.5, -6.5); scene.add(fill, rim);
// the red square turned to light when the puzzle is won (game.js celebrate). Marcos, 17 Dec: "The shining light from the
// square still has a cheap 2d gradient fix ... render that properly in 3d, it's a queen piece and a lighted square".
// The square itself is a panel of light: an area light its own size lying on it, facing up, so the queen standing on
// it and the pieces near it are lit from below as a lamp under them would, evenly, with no hot spot. Its strength is
// the flood layer's --glow. In the scene from the start, off, so lighting it compiles nothing new.
RectAreaLightUniformsLib.init();
const winLamp = new THREE.RectAreaLight(0xff8a64, 0, S * .9, S * .9); scene.add(winLamp);
// where the square's light is, for the shadow catcher: the window's shadow never falls on a light, and fades near it
const glowU = {gc: {value: new THREE.Vector3()}, gg: {value: 0}};
const Q = new URLSearchParams(location.search), q = (k, d) => Q.has(k) ? +Q.get(k) : d;

// ---- the tilt (Marcos, 17 Dec: "I would like the lighting to change based on accelerometer"). Tipping the phone tips
// the board under the room's window: the window's light, the lacquer's glow and every shadow swing with it. The pose
// you hold drifts to level over a few seconds, so only a turn of the hand reads as a tilt. Without a sensor (a
// computer), the pointer leans the light a little instead.
const clamp = v => Math.max(-1, Math.min(1, v));
const tilt = {x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0}; let rest = null, sensing = false;
function orient(e) {
  if (e.beta == null || e.gamma == null) return; sensing = true;
  if (window.__rqTiltOff) {tilt.tx = tilt.ty = 0; return}   // the menu's Tilt off: the light rests where it is when still
  const a = screen.orientation?.angle ?? window.orientation ?? 0;
  let g = e.gamma, b = e.beta;
  if (a === 90) [g, b] = [b, -g]; else if (a === -90 || a === 270) [g, b] = [-b, g];
  if (!rest) rest = [g, b];
  rest[0] += (g - rest[0]) * .004; rest[1] += (b - rest[1]) * .004;
  // the board's right side going down turns the room the other way about it: the window drops toward the left edge
  tilt.tx = clamp(-(g - rest[0]) / 20); tilt.ty = clamp(-(b - rest[1]) / 16);
}
let asked = false;
function ask() {
  if (asked) return; asked = true;
  const D = window.DeviceOrientationEvent;
  if (D?.requestPermission) D.requestPermission().then(r => {if (r === 'granted') addEventListener('deviceorientation', orient)}).catch(() => {});
}
// asked at the page's first touch, whatever it lands on, even the loading screen (index.html: Marcos, 17 Dec: "First
// thing to do when webapp loads is to trigger the accelerometer"); iOS asks only from a touch
if (window.__rqOrient) {asked = true; window.__rqOrient.then(r => {if (r === 'granted') addEventListener('deviceorientation', orient)})}
else if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', orient);
else for (const t of ['touchend', 'click']) addEventListener(t, ask, {passive: true});
addEventListener('pointermove', e => {
  if (sensing || e.pointerType !== 'mouse') return;
  tilt.tx = clamp((e.clientX / innerWidth - .5) * 1.2); tilt.ty = clamp((e.clientY / innerHeight - .5) * 1.2);
}, {passive: true});
if (Q.has('tilt')) {const [x, y] = Q.get('tilt').split(',').map(Number); tilt.tx = tilt.x = x; tilt.ty = tilt.y = y; sensing = true}
function lean(dt) {   // critically damped: the light follows the hand with weight, and never overshoots
  const k = 45, c = 2 * Math.sqrt(k);
  for (let i = 0; i < 4; i++) {
    const h = dt / 4;
    tilt.vx += (k * (tilt.tx - tilt.x) - c * tilt.vx) * h; tilt.x += tilt.vx * h;
    tilt.vy += (k * (tilt.ty - tilt.y) - c * tilt.vy) * h; tilt.y += tilt.vy * h;
  }
}
// how much of each render of the tray: its window at the middle, left, right, toward you, away
const STATES = {c: [0, 0], l: [0, -24], r: [0, 24], f: [18, 0], b: [-18, 0]};
function weights(x, y) {
  const w = {r: Math.max(x, 0), l: Math.max(-x, 0), f: Math.max(y, 0), b: Math.max(-y, 0)};
  w.c = Math.max(0, 1 - w.r - w.l - w.f - w.b); const sum = w.c + w.r + w.l + w.f + w.b;
  for (const k in w) w[k] /= sum; return w;
}
// the window where the render had it (Blender's axes), turned as the tray was turned for each render, in the scene's
const WIN = new THREE.Vector3(-6.4, 2.2, 9.0);
function windowAt(w) {
  const v = new THREE.Vector3();
  for (const [k, [rx, ry]] of Object.entries(STATES)) v.addScaledVector(WIN.clone().applyEuler(new THREE.Euler(rx * Math.PI / 180, ry * Math.PI / 180, 0)), w[k]);
  return new THREE.Vector3(v.x, v.z, -v.y);
}
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60);
// the render's own camera, where the board is played from; `camera` is it, or it turned up toward overhead while the
// board flies between its tile and its place (tip, below)
const playCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60);

function renderer(canvas) {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
  r.setClearColor(0, 0); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = q('exp', .92);
  // PCF, not VSM: the variance map darkened a strip of the tray's floor by the left wall and laid a fine hatch over
  // the squares where no piece stands, worst on real GPUs (Marcos, 17 Dec, on desktop: "There's a rendering bug").
  // PCF still takes the shadow's radius, so the soft edges and the lifted piece's blur stay as they were.
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const pm = new THREE.PMREMGenerator(r); r.env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  return r;
}
const rUnder = renderer(under), rOver = renderer(over);
// the room the tray was rendered in, seen from just above the squares: the window, the fill and the rim in it, so a
// piece's coat shines where the render's would. The light theme's room is the open sky and the sun (room-sun.hdr);
// the other theme's is fetched only when it is first worn
const envs = {}, roomOf = () => dark.matches ? 'room' : 'room-sun';
function roomEnv() {
  const k = roomOf();
  if (!envs[k]) {
    const load = bytes(`tex/${k}.hdr`).then(buf => {
      const hl = new HDRLoader(), t = new THREE.DataTexture(); hl._applyTexData(t, hl.parse(buf)); t.needsUpdate = true;
      t.mapping = THREE.EquirectangularReflectionMapping;
      const out = [rUnder, rOver].map(r => {const pm = new THREE.PMREMGenerator(r), e = pm.fromEquirectangular(t).texture; pm.dispose(); return e});
      t.dispose(); return out;
    });
    envs[k] = Object.keys(envs).length ? load : track('room', load, 2);   // the first room counts toward the loading pill
  }
  envs[k].then(([a, b]) => {if (k === roomOf()) {rUnder.env = a; rOver.env = b; dirty = 6}});
}
roomEnv();
scene.environmentRotation.y = q('envRot', 0) * Math.PI / 180; scene.environmentIntensity = q('envI', .45);

// ---- the woods: scans (Poly Haven, CC0) of real veneer, each with its colour, its grain's relief and its sheen
const tl = new THREE.TextureLoader(), maxAniso = rUnder.capabilities.getMaxAnisotropy();
const tex = (name, srgb) => {let t; track(`tex/${name}`, new Promise(ok => {t = tl.load(`tex/${name}.webp`, () => {dirty = 6; ok()}, undefined, ok)}));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t};
const scans = {};
// a name ending in :dye is that wood under the night's stain: its grain's light and dark only, the colour the dye's
const scan = n => scans[n] ??= (([w, dye]) => ({map: tex(`${w}${dye ? '-dye' : ''}-diff`, true), normalMap: tex(`${w}-nor_gl`), roughnessMap: tex(`${w}-rough`)}))(n.split(':'));
// finished wood: a waxed, buffed coat over the grain
function wood(n, tint, o = {}) {
  return new THREE.MeshPhysicalMaterial({...scan(n), color: new THREE.Color(...tint), roughness: o.rough ?? .62,
    normalScale: new THREE.Vector2(o.relief ?? .55, o.relief ?? .55), clearcoat: o.coat ?? .55, clearcoatRoughness: o.coatRough ?? .28,
    sheen: o.sheen ?? .15, sheenRoughness: .6, sheenColor: new THREE.Color(1, .92, .8), envMapIntensity: q('env', 1) * (o.env ?? .32), specularIntensity: .6});
}
const THEMES = {
  light: {frame: ['teak_veneer', [1.21, 1.28, 1.84]],   // the block in the tray's own colour (Marcos, 17 Dec: "the wooden block should match the color of the board")
          red: ['sapele_veneer_02', [.95, .2, .14]], box: ['white_maple_veneer', [.93, .76, .5]], ebony: ['flamed_black_veneer', [.2, .19, .21]],
          crimson: ['sapele_veneer_02', [.85, .12, .1]], sun: 3.4, sky: .45, shade: [.05, .08, .16], shadeA: .32,   // a shadow in the sun is the sky's blue, and light (Marcos, 17 Dec: "Shadows are too strong")
          // in the sun (Marcos, 17 Dec: "It feels too sunset ... I want it to feel for the light version more like in the sun")
          sunC: 0xfffaf2, skyC: 0xcfe0ff, groundC: 0x9a7650},
  dark: {frame: ['teak_veneer:dye', [.169, .218, .333]],
         red: ['sapele_veneer_02', [.85, .2, .16]], box: ['white_maple_veneer', [1.0, .84, .58]], ebony: ['flamed_black_veneer', [.4, .4, .46]],
         crimson: ['sapele_veneer_02', [1.0, .2, .16]], sun: 2.8, sky: .1, shade: [.01, .02, .05], shadeA: .42,
         sunC: 0xfff1e0, skyC: 0xfff4e6, groundC: 0x3a2a1c},
};
let mats = null;
// the square's light on what stands on it and near it (Marcos, 17 Dec: "it doesn't light properly on the piece"): a light
// lying flat under a piece reaches only what faces down, the collars' undersides, and a lacquered body facing sideways
// stays dark. What the eye takes from a lamp under a piece is the piece glowing up from its foot: each piece's own colour
// takes the square's light by how near the square it stands, how low the point is, and how much it faces down. The
// area light itself stays, for the lacquer's mirror of the square
const glowC = {value: new THREE.Color(1, .55, .36)};
function underlit(m) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, glowU, {glowC});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUw, vUn;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvUw = (modelMatrix * vec4(transformed, 1.)).xyz; vUn = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUw, vUn; uniform vec3 gc, glowC; uniform float gg;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dq = max(abs(vUw.x - gc.x), abs(vUw.z - gc.z)) - .41;
        float ul = gg * (1. - smoothstep(0., .95, dq)) * exp(-max(vUw.y, 0.) / .5) * mix(.5, 1.25, clamp(.5 - .5 * normalize(vUn).y, 0., 1.));
        totalEmissiveRadiance += diffuseColor.rgb * glowC * ul * ${q('under', 1.6).toFixed(3)};`);
  };
  return m;
}
const cloneMat = m => {const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; return c};
// live shadows only on wood that faces the window: what is turned away from it is already dark in the render, and
// there the soft shadow map draws a false band (Marcos, 17 Dec, the tray's front edge: "What is this weird line here?")
function facing(m) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, glowU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFaceN, vWp;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvFaceN = normalize(transformedNormal);')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFaceN, vWp; uniform vec3 gc; uniform float gg;')
      .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',
        '#if NUM_DIR_LIGHTS > 0\n float face = smoothstep(.02, .2, dot(normalize(vFaceN), directionalLights[0].direction));\n#else\n float face = 1.;\n#endif\n float lamp = gg * (1. - smoothstep(.414, .914, max(abs(vWp.x - gc.x), abs(vWp.z - gc.z))));\n gl_FragColor = vec4(color, opacity * face * (1. - clamp(lamp, 0., 1.)) * (1.0 - getShadowMask()));');
  };
  return m;
}
function dress() {
  const t = THEMES[dark.matches ? 'dark' : 'light'];
  const m = k => wood(t[k][0], t[k][1], k === 'box' || k === 'ebony' || k === 'crimson' ? {rough: .48, coat: .7, coatRough: .22, relief: .3, env: .4} : {relief: .3});   // the block's grain quieter (Marcos, 17 Dec: "The veta wood is too visible")
  mats = {block: underlit(m('frame')), box: underlit(m('box')), ebony: underlit(m('ebony')), crimson: underlit(m('crimson')),
    catcher: facing(new THREE.ShadowMaterial({color: new THREE.Color(...t.shade), opacity: q('shade', t.shadeA)})),
    lifted: facing(new THREE.ShadowMaterial({color: new THREE.Color(...t.shade), opacity: q('shade', t.shadeA)}))};
  sun.color.set(t.sunC); sky.color.set(t.skyC); sky.groundColor.set(t.groundC);
  sun.intensity = q('sun', t.sun); sky.intensity = q('sky', t.sky); fill.intensity = q('fill', .45); rim.intensity = q('rim', .7);
}
dress();

// ---- grain: the scans have no UVs to ride on, so each surface takes the wood laid the way a joiner would: boards along
// their length, squares as a parquet, pieces turned with the grain running up them
function boxUV(geo, k, scale = [1, 1, 1], along = () => 'x', off = [0, 0]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * scale[0], y = p.getY(i) * scale[1], z = p.getZ(i) * scale[2], ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) [u, v] = along(x, z) === 'x' ? [x, z] : [z, x];
    else if (ax >= az) [u, v] = [z, y]; else [u, v] = [x, y];
    uv[i * 2] = u * k + off[0]; uv[i * 2 + 1] = v * k + off[1];
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function turnedUV(geo, k = .9) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z) / (2 * Math.PI) + .5;
    uv[i * 2] = y * k; uv[i * 2 + 1] = a * 1.4;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---- the tray: its renders, summed by the tilt's weights (light adds up), drawn under everything on the lower canvas
const LAYERS = ['room', ...Object.keys(STATES)];
const trayMat = new THREE.ShaderMaterial({
  uniforms: Object.fromEntries([...LAYERS.flatMap(k => [[k, {value: null}], [k + 'W', {value: null}]]), ['w', {value: new THREE.Vector4()}], ['wc', {value: 1}],
    ['wt', {value: -1}], ['wo', {value: 1}], ['goal', {value: new THREE.Vector2()}]]),
  vertexShader: 'varying vec2 vUv; void main(){vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);}',
  // the won tray (Marcos, 17 Dec: "real light on the square, render it ... it should also include the frame"): its own
  // renders, the whole tray stained red and the red square a lamp, come in square by square in rings out from the red
  // square, each flapping down from its top edge on a spring, the frame in squares of the same size as the rings reach it
  fragmentShader: `uniform sampler2D room, c, l, r, f, b, roomW, cW, lW, rW, fW, bW; uniform vec4 w; uniform float wc, wt, wo; uniform vec2 goal;
    varying vec2 vUv;
    void main(){
      vec4 base = texture2D(room, vUv);
      vec3 lit = base.rgb + wc * texture2D(c, vUv).rgb + w.x * texture2D(l, vUv).rgb + w.y * texture2D(r, vUv).rgb
               + w.z * texture2D(f, vUv).rgb + w.w * texture2D(b, vUv).rgb;
      if (wt >= 0.) {
        // the squares as the renders lay them: the field from (128, 157.42) to (992, 1008.47) of the 1120 × 1290
        // render, cut at (44, 71) to 1032 × 1058; four columns of 216 px, five rows of 170.21
        vec2 cell = vec2((vUv.x * 1032. + 44. - 128.) / 216., ((1. - vUv.y) * 1058. + 71. - 157.42) / 170.21);
        vec2 ic = floor(cell), fc = cell - ic;
        float d = max(abs(ic.x - goal.x), abs(ic.y - goal.y));
        // each ring a quarter second after the last, its squares turning in one after another around it (Marcos, 17 Dec:
        // "make the tiles grow more cascaded so we can notice the red growing"); game.js celebrate keeps the same clock
        vec2 dv = ic - goal; float sw = fract(atan(dv.y, dv.x) / 6.28318 + 1.);
        float p = clamp((wt - (d < .5 ? .02 : .18 + (d - 1.) * .24 + .16 * sw)) / .55, 0., 1.), q = p - 1.;
        float e = 1. + 2.70158 * q * q * q + 1.70158 * q * q;
        float hw = .5 * mix(.35, 1., e);
        float m = smoothstep(e + .02, e - .02, fc.y) * smoothstep(hw + .02, hw - .02, abs(fc.x - .5)) * min(1., p * 4.);
        if (p >= 1.) m = 1.;
        m *= wo;
        vec4 wb = texture2D(roomW, vUv);
        vec3 won = wb.rgb + wc * texture2D(cW, vUv).rgb + w.x * texture2D(lW, vUv).rgb + w.y * texture2D(rW, vUv).rgb
                 + w.z * texture2D(fW, vUv).rgb + w.w * texture2D(bW, vUv).rgb;
        lit = mix(lit, won, m); base.a = mix(base.a, wb.a, m);
      }
      gl_FragColor = vec4(lit, base.a);
      #include <colorspace_fragment>
    }`,
  transparent: true, toneMapped: false, depthTest: false, depthWrite: false,
});
const trayScene = new THREE.Scene(), trayCam = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
const trayQuad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), trayMat); trayScene.add(trayQuad);
// the tray tipped (frameCamera): the same renders and the same won flap-in, read where the render's camera saw each point
const projMat = new THREE.ShaderMaterial({
  uniforms: {...trayMat.uniforms, play: {value: new THREE.Matrix4()}},
  vertexShader: 'uniform mat4 play; varying vec2 vUv; void main(){vec4 w = modelMatrix * vec4(position, 1.); vUv = (play * w).xy; gl_Position = projectionMatrix * viewMatrix * w;}',
  // past the render's edge there is nothing it saw: the felt beyond it stays the page's own
  fragmentShader: trayMat.fragmentShader.replace('void main(){', 'void main(){\n      if (any(lessThan(vUv, vec2(0.))) || any(greaterThan(vUv, vec2(1.)))) discard;'),
  transparent: true, toneMapped: false, depthTest: true, depthWrite: true,
});
const projScene = new THREE.Scene(), projOf = {};
// the felt under the tray, at its foot: the render's shadow of the tray on it comes along
const projFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), projMat); projScene.add(projFloor);
function projTray(key, g) {
  const grp = projOf[key] ??= (() => {
    const o = new THREE.Group(); g.updateMatrixWorld(true);
    g.traverse(m => {if (m.isMesh) {const n = new THREE.Mesh(m.geometry, projMat); n.matrixAutoUpdate = false; n.matrix.copy(m.matrixWorld); n.renderOrder = 1; o.add(n)}});
    return o;
  })();
  for (const k in projOf) projScene.remove(projOf[k]); projScene.add(grp);
  const box = new THREE.Box3().setFromObject(g); box.getCenter(pivot); projFloor.position.y = box.min.y - .002;
}
let relitKey = '', relit = false;
// each tray's renders, fetched once and kept: the trays the puzzles use (a pawn's pocket and the red square's)
// Two and three pawns (Grandmaster, Bobby Fischer: Marcos, 19 Dec) have trays of their own: their models come with the
// rest, their renders once the board stands, as they are needed only far into the box
const TRAYS = ['01', '02', '10', '021', '0231'], FIRST = 3, relits = {};
const relitOf = (key, tracked = true) => relits[key] ??= (tracked ? track : (n, p) => p)(`relit/${key}`, Promise.all(LAYERS.map(n => new Promise((ok, no) =>
  tl.load(`relit/${key}-${n}.webp`, t => {t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; rUnder.initTexture(t); ok([n, t])}, undefined, no)))), 5);
const theme = () => dark.matches ? 'dark' : 'light';
for (const k of TRAYS.slice(0, FIRST)) relitOf(`${theme()}-${k}`);
function relight() {
  const key = `${theme()}-${trayKey}`;
  if (!trayKey || key === relitKey) return relits[key]; relitKey = key;
  // the won tray's renders follow the tray's own, fetched once it stands; until they are in, the page's flood stands in
  document.documentElement.classList.remove('relit-win');
  return relitOf(key).then(ts => {
    if (key !== relitKey) return;
    for (const [n, t] of ts) trayMat.uniforms[n].value = t;
    if (!relit) {relit = true; document.documentElement.classList.add('relit')}
    dirty = 6;
    relits[key + 'w'] ??= Promise.all(LAYERS.map(n => new Promise((ok, no) =>
      tl.load(`relit/${key}w-${n}.webp`, t => {t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; rUnder.initTexture(t); ok([n, t])}, undefined, no))));
    return relits[key + 'w'].then(ws => {
      if (key !== relitKey) return;
      for (const [n, t] of ws) trayMat.uniforms[n + 'W'].value = t;
      document.documentElement.classList.add('relit-win');
    });
  }).catch(e => console.warn('relit tray', e));
}

// ---- models
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const load = path => bytes(path).then(buf => new Promise((ok, no) => loader.parse(buf, '', g => ok(g.scene), no)));
const trays = {}; let tray = null, trayKey = '';
async function setTray(key) {
  if (!key || key === trayKey) return; trayKey = key;
  const g = trays[key] ??= await load(`models/tray-${key}.glb`).then(s => {
    s.traverse(o => {
      if (!o.isMesh) return;
      // the render already shades the tray by itself; here it only takes the shadows of what stands on it
      o.castShadow = false; o.receiveShadow = true;
    });
    return s;
  });
  if (trayKey !== key) return;
  if (tray) scene.remove(tray); tray = g; scene.add(tray); projTray(key, g); paint(); dirty = 6; await relight();
}
function paint() {
  tray?.traverse(o => {if (o.isMesh) o.material = mats.catcher});
  for (const p of live.values()) p.obj.traverse(o => {if (o.isMesh) o.material = o.userData.body ? mats[p.body] : mats[p.accent]});
}
const kinds = {}; let blockModel = null;
const ready = Promise.all([...'prbnq'].map(k => load(`models/piece-${k}.glb`).then(s => {
  s.traverse(o => {if (o.isMesh) {turnedUV(o.geometry); o.userData.body = o.material.name === 'Body'}}); kinds[k] = s;
})).concat(load('models/block.glb').then(s => {s.traverse(o => {if (o.isMesh) {o.userData.body = true; boxUV(o.geometry, q('bk', .4), [o.scale.x, o.scale.y, o.scale.z])}}); blockModel = s})));

// a soft dark where a piece meets the wood, under its live shadow
const blob = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(.45, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false});
})();
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

// ---- the pieces, one model for each element the game draws
const live = new Map();   // element -> {obj, shadow, key, body, accent, h}
function make(key) {
  const black = key.startsWith('black-'), red = key.startsWith('red-'), k = key === 'block' ? 'block' : key.slice(-1);
  const obj = (k === 'block' ? blockModel : kinds[k]).clone(true);
  const body = key === 'block' ? 'block' : black ? 'ebony' : red ? 'crimson' : 'box', accent = 'box';
  obj.traverse(o => {if (o.isMesh) {o.castShadow = o.receiveShadow = true; o.material = o.userData.body ? (mats[body]) : mats[accent]}});
  const shadow = new THREE.Mesh(blobGeo, blob); shadow.renderOrder = 1; shadow.position.y = .003;
  const s = k === 'block' ? 1.05 : {p: .62, r: .7, b: .68, n: .7, q: .74}[k]; shadow.scale.set(s, 1, s);
  scene.add(obj, shadow); obj.userData.key = key;
  return {obj, shadow, key, body, accent, h: 0, k};
}
// a piece knocked off the board fades out as it tumbles (Marcos, 17 Dec: "it fades as well as roll, you disappear it in
// a snap"): it takes its own copy of its woods, see-through, and its shadow thins out with it
const fades = new Set();
function fade(p, op) {
  if (op >= .999 && !p.faded) return;
  // back to whole: its own woods again, solid, casting (Marcos, 17 Dec: "There's a flicker before the red queen
  // transformation happens ... Also when she is placed": a piece hidden under the one landing on it kept see-through
  // copies of its woods once it showed again, drawn in the see-through pass)
  if (op >= .999) {
    p.obj.traverse(o => {if (o.isMesh) {o.material = o.userData.body ? mats[p.body] : mats[p.accent]; o.castShadow = true}});
    for (const m of p.faded) {fades.delete(m); m.dispose()} p.faded = null; return;
  }
  // hidden outright (under a piece landing on its square): nothing to fade, it is simply not drawn
  if (op <= .02 && !p.faded) return;
  if (!p.faded) {p.faded = []; p.obj.traverse(o => {if (o.isMesh) {const m = cloneMat(o.material); m.transparent = true; fades.add(m); p.faded.push(m); o.material = m}})}
  for (const m of p.faded) m.opacity = op;
  p.obj.traverse(o => {if (o.isMesh) o.castShadow = op > .45});
}
const drop = p => {trail(p, 0); scene.remove(p.obj, p.shadow); for (const m of p.faded || []) {fades.delete(m); m.dispose()}};
// a spin blur: copies of the piece trailing its turn, each fainter, see-through, casting nothing (Marcos, 17 Dec: "spin
// blur into a red queen")
function trail(p, blur, op = 1) {
  const n = 6;
  if (blur < .02) {
    if (p.trail) {for (const t of p.trail) {scene.remove(t.o); for (const m of t.m) {fades.delete(m); m.dispose()}} p.trail = null}
    return;
  }
  p.trail ??= Array.from({length: n}, () => {
    const o = p.obj.clone(true), m = [];
    o.traverse(x => {if (x.isMesh) {x.material = cloneMat(x.material); x.material.transparent = true; x.castShadow = false; fades.add(x.material); m.push(x.material)}});
    scene.add(o); return {o, m};
  });
  p.trail.forEach((t, i) => {
    const k = (i + 1) / n;
    t.o.position.copy(p.obj.position); t.o.scale.copy(p.obj.scale); t.o.rotation.set(0, p.obj.rotation.y - k * blur * 2.4, p.obj.rotation.z);
    for (const m of t.m) m.opacity = op * blur * .6 * (1 - k * .75);
  });
}
const keyOf = fig => fig.classList.contains('block') ? 'block' : (fig.querySelector('img')?.getAttribute('src') || '').match(/pieces\/(.+)-(front|left|right)\.webp/)?.[1];

// ---- the camera: the render's own (52° up, straight down the board, no perspective), laid so the squares fall exactly
// on the page's squares
let scale = 1, origin = [0, 0];
let tip = 0; const pivot = new THREE.Vector3(), turn = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0);
function frameCamera(now) {
  const b = board.getBoundingClientRect(), c = under.getBoundingClientRect();
  if (!b.width || !c.width) return false;
  scale = b.width / FIELD; origin = [b.left + b.width / 2, b.top + b.height / 2];
  const cx = c.left + c.width / 2, cy = c.top + c.height / 2, tx = (cx - origin[0]) / scale, tz = (cy - origin[1]) / (scale * sinE);
  Object.assign(playCam, {left: -c.width / 2 / scale, right: c.width / 2 / scale, top: c.height / 2 / scale, bottom: -c.height / 2 / scale});
  playCam.position.set(tx, 20 * sinE, tz + 20 * cosE); playCam.lookAt(tx, 0, tz); playCam.updateProjectionMatrix(); playCam.updateMatrixWorld();
  // the board tipping (Marcos, 17 Dec: "make the 3d board come from a top view and into the angle it's going to be
  // played, so it matches the preview when tapped"): game.js flies the board between its tile and its place and says
  // how far it is tipped, 0 as played to 1 straight down, the same clock as its flight (window.__rqTip). The camera
  // swings up over the tray about the tray's own middle, so the tray stays where the flight puts it; the pieces and
  // their shadows are drawn through it as always
  tip = relit && window.__rqTip ? window.__rqTip(now) : 0;
  camera.copy(playCam);
  if (Math.abs(tip) > 1e-4) {
    turn.setFromAxisAngle(AX, -tip * (Math.PI / 2 - E));
    camera.position.sub(pivot).applyQuaternion(turn).add(pivot); camera.quaternion.premultiply(turn);
  } else tip = 0;
  camera.updateMatrixWorld();
  // the buffer at the canvas's own size, not its drawn one: a board flying to its tile is scaled, never reallocated
  for (const r of [rUnder, rOver]) {const w = under.offsetWidth, h = under.offsetHeight; if (r.domElement.width !== Math.round(w * r.getPixelRatio())) r.setSize(w, h, false)}
  const sh = shell.getBoundingClientRect();
  Object.assign(trayCam, {left: 0, right: c.width, top: 0, bottom: -c.height}); trayCam.updateProjectionMatrix();
  trayQuad.position.set(sh.left - c.left + sh.width / 2, -(sh.top - c.top + sh.height / 2), 0); trayQuad.scale.set(sh.width, sh.height, 1);
  // tipped, the tray is its 3D model with the renders laid back on it from the render's own camera: a point of the
  // tray takes the colour the render gave it, so at the angle it is played it is the render, pixel for pixel, and on
  // the way up the same wood, lit the same, turns with the model
  const ox = sh.left - c.left, oy = sh.top - c.top;
  projMat.uniforms.play.value.set(c.width / (2 * sh.width), 0, 0, (c.width / 2 - ox) / sh.width, 0, c.height / (2 * sh.height), 0, 1 - (c.height / 2 - oy) / sh.height, 0, 0, 1, 0, 0, 0, 0, 1)
    .multiply(playCam.projectionMatrix).multiply(playCam.matrixWorldInverse);
  return true;
}
// a point on the page, and how high above the wood it stands, to the place on the board beneath it
const ground = (x, y, h) => [(x - origin[0]) / scale, (y + h * cosE * scale - origin[1]) / (scale * sinE)];

// where the finger is: a piece in hand hovers over it
let finger = null;
addEventListener('pointermove', e => {finger = [e.clientX, e.clientY]}, {passive: true});
addEventListener('pointerdown', e => {finger = [e.clientX, e.clientY]}, {passive: true});

let dirty = 6, last = performance.now(), sig = '';
// the knight is set down by hand, never square to the board (Marcos, 17 Dec: "some sort of natural grab for the horse, so
// when we grab him he never lands straight, always at a random angle"): each square holding a knight keeps its turn
// (yawAt, by square, since the board's figures are rebuilt every move); in the hand he turns, eased, from the turn he had
// toward a new one, so he comes down already turned and keeps it; a knight that shows up anywhere else gets one of its own
const yawAt = new Map(), knights = new Set(), isKnight = k => k === 'n';
const askew = () => (Math.random() < .5 ? -1 : 1) * (12 + Math.random() * 23) * Math.PI / 180;
function place(fig, p, dt, mode) {
  const ft = fig.querySelector('.ft')?.getBoundingClientRect(), tp = fig.querySelector('.tp')?.getBoundingClientRect();
  if (!ft || !tp) return;
  const fx = ft.left, fy = ft.top, vx = tp.left - fx, vy = tp.top - fy, rest = (fig.offsetHeight || 1) * FY;
  let sc = Math.hypot(vx, vy) / rest, roll = Math.atan2(vx, -vy), h = 0, yaw = 0, blur = 0;
  const cell = fig.parentElement;
  if (mode === 'hand') {
    const lifted = fig.closest('.lifted'), down = lifted.classList.contains('settle') || lifted.classList.contains('sliding');
    const want = window.__rqH ?? (down || !finger ? 0 : Math.max(0, (finger[1] - fy) / (scale * cosE)));   // __rqH: a test's height
    // it rises to the finger over a few frames, not in one (Marcos, 17 Dec: "Grabbing a piece the shadow snaps at once into
    // grabbed mode, it flickers")
    p.h += (want - p.h) * (down ? 1 - Math.exp(-dt / .07) : 1 - Math.exp(-dt / .09)); h = p.h;
    // the sway follows the finger eased, and lets go of it the same way, so a piece let go of mid-swing comes down without
    // a snap
    const sw = -(parseFloat(lifted.style.getPropertyValue('--sway')) || 0) * Math.PI / 180 * 2.2;
    p.sw = (p.sw ?? 0) + (sw - (p.sw ?? 0)) * (1 - Math.exp(-dt / (down ? .04 : .08)));
    yaw = p.sw; roll = 0; sc = 1;
    if (isKnight(p.k)) {
      if (p.land == null) {const from = board.querySelector('.cell.selected'); p.turn = yawAt.get(+from?.dataset.i)?.yaw ?? 0; p.land = askew()}
      p.turn += (p.land - p.turn) * (1 - Math.exp(-dt / (down ? .05 : .22))); yaw += p.turn;
      // where he is coming down (back home too) takes the turn he lands with
      const at = board.querySelector('.cell.landing-piece'); if (at) yawAt.set(+at.dataset.i, {k: p.key, yaw: p.land});
    }
  } else if (cell?.classList.contains('promoting') || cell?.classList.contains('celebrate')) {
    const r = cell.getBoundingClientRect(); h = Math.max(0, (r.top + r.height / 2 - fy)) / (scale * cosE);
    // the crowning spin and the winner's hop turn her about her own axis (--spin, in turns); fast, she leaves a trail
    const cs = getComputedStyle(fig); yaw = (parseFloat(cs.getPropertyValue('--spin')) || 0) * 2 * Math.PI; blur = parseFloat(cs.getPropertyValue('--blur')) || 0;
  } else if (mode === 'flying' || cell?.classList.contains('arrive')) {
    const r = cell.getBoundingClientRect(), d = Math.hypot(fx - (r.left + r.width / 2), fy - (r.top + r.height / 2));
    h = Math.min(1.1, d / scale * .55);
  }
  if (mode !== 'hand' && isKnight(p.k) && cell?.dataset.i != null) {
    const i = +cell.dataset.i; let y = yawAt.get(i); if (!y || y.k !== p.key) yawAt.set(i, y = {k: p.key, yaw: askew()});
    yaw += y.yaw; knights.add(i);
  }
  const [x, z] = ground(fx, fy, h), op = +getComputedStyle(fig).opacity * (mode === 'flying' ? +getComputedStyle(fig.parentElement).opacity : 1);
  p.obj.position.set(x, h, z); p.obj.rotation.set(0, yaw, -roll); p.obj.scale.setScalar(sc);
  // a rising block grows up out of its slot (game.js raise): its height follows the square's --up, past full and back
  const up = cell?.classList.contains('rising') ? parseFloat(cell.style.getPropertyValue('--up')) : NaN;
  if (up >= 0) p.obj.scale.y = sc * Math.max(.001, up);
  fade(p, op * (1 - .4 * blur)); trail(p, blur, op);   // in the blur the piece itself thins, its trail carrying the rest
  p.hand = mode === 'hand'; if (p.hand && op > .02 && h / .9 > lift) {lift = Math.min(1, h / .9); handAt.set(x, 0, z)}
  p.obj.visible = op > .02; p.shadow.visible = op > .02 && h < 1.5 && p.k !== 'block';
  p.shadow.position.set(x, .003, z); p.shadow.material = blob; p.shadow.scale.setScalar(Math.max(0, 1 - h / .3) * (p.k === 'block' ? 1.05 : .7));   // the dark of a foot on wood: gone once it leaves it
  sig += `${p.key}${x.toFixed(3)},${h.toFixed(3)},${z.toFixed(3)},${roll.toFixed(3)},${yaw.toFixed(3)},${sc.toFixed(3)},${p.obj.scale.y.toFixed(3)},${op > .02},${blur.toFixed(2)};`;
}

let booted = false;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!booted || !tray || !frameCamera(now)) return;
  lean(dt);
  sig = `${scale.toFixed(3)},${origin[0].toFixed(1)},${origin[1].toFixed(1)},${Math.round(tilt.x * 160)},${Math.round(tilt.y * 160)},${tip.toFixed(4)};`;   // a sensor's tremor below a step redraws nothing
  const w = weights(tilt.x, tilt.y);
  trayMat.uniforms.w.value.set(w.l, w.r, w.f, w.b); trayMat.uniforms.wc.value = w.c;
  sun.position.copy(windowAt(w));
  const rx = 18 * (w.f - w.b) * Math.PI / 180, ry = 24 * (w.r - w.l) * Math.PI / 180;
  scene.environmentRotation.set(rx, q('envRot', 0) * Math.PI / 180, -ry);
  const fl = document.getElementById('flood'), fcs = fl?.classList.contains('on') ? getComputedStyle(fl) : null;
  const won = fcs ? parseFloat(fcs.getPropertyValue('--won')) : 1, gl = fcs ? (parseFloat(fcs.getPropertyValue('--glow')) || 0) * (Number.isFinite(won) ? won : 1) : 0;
  winLamp.intensity = gl * q('lampA', 14); glowU.gg.value = gl;
  if (gl > 0) {
    const c = board.querySelector('.cell.goal')?.getBoundingClientRect();
    if (c) {const [x, z] = ground(c.left + c.width / 2, c.top + c.height / 2, 0); winLamp.position.set(x, .012, z); winLamp.lookAt(x, 1, z); glowU.gc.value.set(x, 0, z)}
  }
  sig += `${gl.toFixed(2)};`;
  // the won tray coming in: drawn every frame while its squares flap in, then held
  const t0 = fl?.classList.contains('on') && document.documentElement.classList.contains('relit-win') ? +fl.dataset.t0 : NaN;
  const wt = Number.isFinite(t0) ? window.__rqWt ?? Math.min(2.6, (now - t0) / 1000) : -1;   // __rqWt: a test's clock
  trayMat.uniforms.wt.value = wt;
  trayMat.uniforms.wo.value = wt >= 0 && Number.isFinite(won) ? won : 1;
  if (wt >= 0) trayMat.uniforms.goal.value.set(+fl.dataset.gc, +fl.dataset.gr);
  sig += `${wt.toFixed(3)},${trayMat.uniforms.wo.value.toFixed(3)};`;
  const seen = new Set(); lift = -1; knights.clear();
  const take = (fig, mode) => {
    const key = keyOf(fig); if (!key) return;
    let p = live.get(fig); if (p && p.key !== key) {drop(p); p = null}
    if (!p) {p = make(key); live.set(fig, p)}
    seen.add(fig); place(fig, p, dt, mode);
  };
  for (const fig of board.querySelectorAll('.figure')) take(fig, 'board');
  for (const fig of kicks.querySelectorAll('.figure')) take(fig, 'flying');
  for (const fig of document.querySelectorAll('.lifted .model')) take(fig, 'hand');
  for (const [el, p] of live) if (!seen.has(el)) {drop(p); live.delete(el)}
  for (const i of yawAt.keys()) if (!knights.has(i) && !board.children[i]?.classList.contains('landing-piece')) yawAt.delete(i);
  // the hand's shadow eases into its lifted look, and back out quicker, so it is home by the time the piece is down
  sLift = lift < 0 ? 0 : sLift + (lift - sLift) * (1 - Math.exp(-dt / (lift > sLift ? .14 : .06)));
  sig += `${sLift.toFixed(3)};`;
  // a test's trace of every piece, every frame (window.__rqTrace = [] to start it)
  if (window.__rqTrace) window.__rqTrace.push({t: now, hand: lift, ps: [...live.values()].map(p => `${p.key}${p.hand ? '*' : ''}:${p.obj.visible ? 1 : 0}:${p.faded ? p.faded[0]?.opacity.toFixed(2) : 's'}:${p.obj.position.x.toFixed(2)},${p.obj.position.y.toFixed(2)},${p.obj.position.z.toFixed(2)}:${p.obj.scale.x.toFixed(2)}:${p.obj.rotation.y.toFixed(2)}`)});
  if (sig === lastSig && dirty <= 0) return;
  // a phone is never still: the light following the hand, with nothing else moving, redraws at most 30 times a second,
  // so the hand's tremor never keeps the whole scene drawing every frame (Marcos, 17 Dec: "Some animations are stuttering")
  const core = sig.slice(sig.indexOf(';') + 1);
  if (core === lastCore && dirty <= 0 && now - lastDraw < 32) return;
  if (sig !== lastSig) dirty = 2; lastSig = sig; lastCore = core; lastDraw = now; dirty--;
  draw();
}
let lastSig = '', lastCore = '', lastDraw = 0;
// ---- the glare (Marcos, 17 Dec: "Still the glowing square doesn't feel like light"): a light reads as light by what it
// does to the eye: it spills past its own edges, over what stands in front of it. The square is drawn alone, bright, in
// the scene's own depth, with every piece and the rim black in front of it, so what hides it hides its source; that is
// blurred out at three widths and laid over the board and the pieces as light, on the canvas above the page
const glare = (() => {
  const mk = depth => new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType, depthBuffer: depth});
  const src = mk(true), lv = [0, 1, 2].map(() => [mk(false), mk(false)]);
  const black = new THREE.MeshBasicMaterial({color: 0});
  const emit = new THREE.Mesh(new THREE.PlaneGeometry(S * .9, S * .9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}));
  const eScene = new THREE.Scene(); eScene.add(emit);
  const vs = 'varying vec2 vUv; void main(){vUv = uv; gl_Position = vec4(position.xy, 0., 1.);}';
  const blur = new THREE.ShaderMaterial({uniforms: {src: {value: null}, dir: {value: new THREE.Vector2()}}, vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUv;
      void main(){vec3 c = texture2D(src, vUv).rgb * .227;
        c += (texture2D(src, vUv + dir * 1.385).rgb + texture2D(src, vUv - dir * 1.385).rgb) * .316;
        c += (texture2D(src, vUv + dir * 3.231).rgb + texture2D(src, vUv - dir * 3.231).rgb) * .070;
        gl_FragColor = vec4(c, 1.);}`});
  const comp = new THREE.ShaderMaterial({uniforms: {a: {value: null}, b: {value: null}, c: {value: null}}, vertexShader: vs,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    // the light added, rolled off so it never clips hard, and laid on as premultiplied colour: it lightens what is under it
    fragmentShader: `uniform sampler2D a, b, c; varying vec2 vUv;
      void main(){vec3 l = texture2D(a, vUv).rgb * .25 + texture2D(b, vUv).rgb * .6 + texture2D(c, vUv).rgb * 1.;
        vec3 g = pow(1. - exp(-l), vec3(1. / 2.2));
        gl_FragColor = vec4(g, max(g.r, max(g.g, g.b)));}`});
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur); quad.frustumCulled = false;
  const qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qScene.add(quad);
  const size = new THREE.Vector2(), clear = new THREE.Color();
  return r => {
    r.getDrawingBufferSize(size); const w = Math.max(1, size.x >> 1), h = Math.max(1, size.y >> 1);
    if (src.width !== w || src.height !== h) {src.setSize(w, h); lv.forEach((p, i) => p.forEach(t => t.setSize(Math.max(1, w >> i), Math.max(1, h >> i))))}
    emit.position.copy(glowU.gc.value).setY(.013);
    emit.material.color.copy(glowC.value).lerp(new THREE.Color(1, .8, .62), .2).multiplyScalar(q('glare', .8) * glowU.gg.value);
    const mask = camera.layers.mask, au = r.shadowMap.autoUpdate; camera.layers.enableAll(); r.shadowMap.autoUpdate = false;
    r.getClearColor(clear); const ca = r.getClearAlpha();
    r.setRenderTarget(src); r.setClearColor(0, 1); r.clear();
    scene.overrideMaterial = black; r.render(scene, camera); scene.overrideMaterial = null;
    r.autoClear = false; r.render(eScene, camera); r.autoClear = true;
    let from = src;
    for (const [hp, vp] of lv) {
      quad.material = blur;
      blur.uniforms.src.value = from.texture; blur.uniforms.dir.value.set(1.6 / hp.width, 0); r.setRenderTarget(hp); r.render(qScene, qCam);
      blur.uniforms.src.value = hp.texture; blur.uniforms.dir.value.set(0, 1.6 / vp.height); r.setRenderTarget(vp); r.render(qScene, qCam);
      from = vp;
    }
    r.setRenderTarget(null); r.setClearColor(clear, ca);
    quad.material = comp; comp.uniforms.a.value = lv[0][1].texture; comp.uniforms.b.value = lv[1][1].texture; comp.uniforms.c.value = lv[2][1].texture;
    r.autoClear = false; r.render(qScene, qCam); r.autoClear = true;
    camera.layers.mask = mask; r.shadowMap.autoUpdate = au;
  };
})();
// the tray and its squares under the page's marks, the pieces over them
const rimDepth = new THREE.MeshBasicMaterial({colorWrite: false});
function draw() {
  const tw = [mats.catcher], pw = [mats.box, mats.ebony, mats.crimson, mats.block, ...fades];
  const set = (list, on) => {for (const m of list) {m.colorWrite = on; m.depthWrite = true}};
  set(tw, true); for (const m of pw) {m.colorWrite = false; m.depthWrite = false}
  scene.environment = rUnder.env;
  rUnder.autoClear = true; if (relit) {if (tip) {rUnder.render(projScene, camera); rUnder.clearDepth()} else rUnder.render(trayScene, trayCam); rUnder.autoClear = false}
  const hands = [...live.values()].filter(p => p.hand);
  const layer = m => {for (const p of hands) p.obj.traverse(o => o.layers.mask = m)};
  camera.layers.enable(1);
  layer(2);   // in hand: off the window's own shadow, onto its twin's
  sun.shadow.camera.layers.set(0); sun.shadow.camera.layers.enable(30); handSun.shadow.camera.layers.set(31);
  rUnder.render(scene, camera); rUnder.autoClear = true;
  if (hands.length && lift >= 0) {
    // the piece in hand's shadow alone, drawn over: a touch softer and fainter the higher it goes
    // as it rises the lamp comes in and climbs toward overhead: the shadow grows a little and stays near where it
    // stood, not thrown far off (Marcos: "a tad smaller and closer to the original shadow, not that far apart");
    // at rest the lamp is far and on the window's line, the window's own shadow
    const sd = sun.position.clone().normalize(), k = 1 - .5 * sLift, u = new THREE.Vector3(sd.x * k, sd.y, sd.z * k).normalize();
    handSun.target.position.copy(handAt); handSun.position.copy(handAt).addScaledVector(u, (q('lamp', 4.2) + 16 * (1 - sLift) ** 2) / u.y);
    handSun.target.updateMatrixWorld(); handSun.updateMatrixWorld();
    handSun.shadow.radius = 3 + 5 * sLift; mats.lifted.opacity = mats.catcher.opacity * (1 - .28 * sLift);
    sun.shadow.camera.layers.set(31); handSun.shadow.camera.layers.set(1);
    for (const p of live.values()) p.shadow.visible = false;
    tray?.traverse(o => {if (o.isMesh) o.material = mats.lifted});
    rUnder.autoClear = false; rUnder.render(scene, camera); rUnder.autoClear = true;
    tray?.traverse(o => {if (o.isMesh) o.material = mats.catcher});
    sun.shadow.camera.layers.set(0); sun.shadow.camera.layers.enable(30); handSun.shadow.camera.layers.set(31);
  }
  layer(3);   // over the page, the piece in hand shades what stands below it as any other
  set([...tw, mats.lifted], false); for (const m of pw) {m.colorWrite = true; m.depthWrite = true}
  for (const p of live.values()) p.shadow.visible = false;
  // the rim stands in front of what is behind it (Marcos, 17 Dec: "Block looks off here with the wooden frame": a stone on
  // the square behind the ledge showed its foot over the ledge's wood): over the page the tray is drawn into depth alone,
  // solid, so it goes down before the pieces; as the see-through shadow catcher it went down after them and hid nothing
  tray?.traverse(o => {if (o.isMesh) o.material = rimDepth});
  scene.environment = rOver.env; rOver.render(scene, camera);
  tray?.traverse(o => {if (o.isMesh) o.material = mats.catcher});
  if (glowU.gg.value > .002) glare(rOver);
  for (const m of [...tw, mats.lifted]) m.colorWrite = true;
}

dark.addEventListener('change', () => {dress(); roomEnv(); paint(); relight(); dirty = 6});
document.addEventListener('tray', e => setTray(e.detail));
track('fonts', document.fonts?.ready ?? Promise.resolve());
for (const k of TRAYS) track(`tray-${k}`, load(`models/tray-${k}.glb`).then(s => (s.traverse(o => {if (o.isMesh) {o.castShadow = false; o.receiveShadow = true}}), trays[k] = s)));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
// every shader the game will need, compiled now, behind the loading screen, not on the frame that first needs it (Marcos,
// 17 Dec: "There's a tiny flicker between pawn and queen"; "Some animations are stuttering"): each piece in each wood,
// see-through (a fade, a spin's trail), the shadow of a piece in hand, the tray tipped, the red square's glare. The
// see-through copies are kept, never disposed, so their programs stay for the next piece that fades.
const warmKeep = [];
function warm() {
  const ps = ['p', 'r', 'b', 'n', 'q', 'black-p', 'black-r', 'black-b', 'black-n', 'black-q', 'red-q', 'block'].map(make);
  for (const p of [ps[0], ps[5], ps[10], ps[11]]) fade(p, .5);
  trail(ps[0], .5); trail(ps[10], .5);
  try {
    scene.environment = rUnder.env; rUnder.compile(scene, camera); rUnder.compile(projScene, camera); rUnder.compile(trayScene, trayCam);
    tray?.traverse(o => {if (o.isMesh) o.material = mats.lifted}); rUnder.compile(scene, camera); tray?.traverse(o => {if (o.isMesh) o.material = mats.catcher});
    scene.environment = rOver.env; tray?.traverse(o => {if (o.isMesh) o.material = rimDepth}); rOver.compile(scene, camera); tray?.traverse(o => {if (o.isMesh) o.material = mats.catcher});
    glowU.gg.value = .01; glare(rOver); glowU.gg.value = 0; rOver.clear();
  } catch (e) {console.warn('warm', e)}
  for (const p of ps) {
    scene.remove(p.obj, p.shadow);
    for (const t of p.trail || []) {scene.remove(t.o); for (const m of t.m) {fades.delete(m); warmKeep.push(m)}}
    for (const m of p.faded || []) {fades.delete(m); warmKeep.push(m)}
  }
}
const settled = async () => {let n; do {n = pending.length; await Promise.allSettled(pending)} while (n !== pending.length)};
track('pieces', ready).then(async () => {
  await settled(); await setTray(document.documentElement.dataset.tray);
  warm(); booted = true; dirty = 8;
  setTimeout(() => {for (const k of TRAYS.slice(FIRST)) relitOf(`${theme()}-${k}`, false)}, 4000);
  // the page's own pictures step aside once the board stands in 3D, drawn once already
  await frame(); await frame(); document.documentElement.classList.add('three'); await frame();
}).catch(e => console.error('3D board did not load', e))
  .finally(() => document.dispatchEvent(new CustomEvent('rq-ready')));
requestAnimationFrame(tick);
