// eva04 (once eva02), the knight on a turntable (Marcos, 17 Dec: "Do a 360 view of the knight from the image and then the 3d from that
// reference ... Let's use eva02 to see a 3d viewer of the output"): a bench for the piece, never the game. The knight
// the game carries (carved), the one woven from the photographs (when the lab is built with it), and the photographs
// themselves, turned by hand or on their own, in the game's boxwood and the game's room.
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as assets from './assets3d.js';
import * as extra from './knights.js';

const dark = matchMedia('(prefers-color-scheme: dark)');
const {frame} = VVV.mountVvv(document.body, {fit: 'tall', radius: 44});
frame.append(...document.querySelectorAll('body > .bench'));
const stage = frame.querySelector('.stage'), canvas = stage.querySelector('canvas');
const r = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .95;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .05, 50);
cam.position.set(3.3, 1.7, 3.3);
const orbit = new OrbitControls(cam, canvas);
orbit.target.set(0, .45, 0); orbit.enableDamping = true; orbit.autoRotate = true; orbit.autoRotateSpeed = 3;
orbit.minDistance = 1.4; orbit.maxDistance = 8; orbit.enablePan = false;
const sun = new THREE.DirectionalLight(0xfffaf2, 2.6); sun.position.set(-2.5, 4, 1.5); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, {left: -1, right: 1, top: 1, bottom: -1}); sun.shadow.radius = 6;
scene.add(sun, new THREE.HemisphereLight(0xcfe0ff, 0x9a7650, .35));
const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({opacity: .22}));
floor.receiveShadow = true; scene.add(floor);

const b64 = s => {const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer};
const room = {};
function wear() {
  const k = dark.matches ? 'room' : 'room-sun';
  room[k] ??= (() => {const hl = new HDRLoader(), t = new THREE.DataTexture(); hl._applyTexData(t, hl.parse(b64(assets.files[`tex/${k}.hdr`])));
    t.needsUpdate = true; t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(r), e = pm.fromEquirectangular(t).texture; pm.dispose(); return e})();
  scene.environment = room[k]; scene.environmentIntensity = .5;
  sun.intensity = dark.matches ? 2 : 2.6; floor.material.opacity = dark.matches ? .4 : .22;
}
wear(); dark.addEventListener('change', wear);

// the game's boxwood: white maple scanned, stained, waxed; its grain runs up the piece as on a lathe
const tl = new THREE.TextureLoader(), tex = (n, srgb) => {const t = tl.load(`tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t};
const box = new THREE.MeshPhysicalMaterial({map: tex('white_maple_veneer-diff', true), normalMap: tex('white_maple_veneer-nor_gl'), roughnessMap: tex('white_maple_veneer-rough'),
  color: new THREE.Color(.93, .76, .5), roughness: .48, normalScale: new THREE.Vector2(.3, .3), clearcoat: .7, clearcoatRoughness: .22,
  sheen: .15, sheenRoughness: .6, sheenColor: new THREE.Color(1, .92, .8), envMapIntensity: .4, specularIntensity: .6});
function turnedUV(geo, k = .9) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {const x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv[i * 2] = y * k; uv[i * 2 + 1] = (Math.atan2(x, z) / (2 * Math.PI) + .5) * 1.4}
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
// a model stood on its foot at the middle of the turntable, as tall as the game's knight
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), H = .937;
const load = buf => new Promise((ok, no) => loader.parse(buf, '', g => ok(g.scene), no));
async function stand(buf, turn = 0) {
  const s = await load(buf); s.rotation.y = turn;
  s.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(s); s.scale.multiplyScalar(H / (bb.max.y - bb.min.y));
  s.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(s); const c = bb.getCenter(new THREE.Vector3());
  s.position.sub(new THREE.Vector3(c.x, bb.min.y, c.z)); s.updateMatrixWorld(true);
  // each mesh baked where it stands, so the grain is laid in the turntable's own units
  const g = new THREE.Group(), meshes = []; s.traverse(o => {if (o.isMesh) meshes.push(o)});
  for (const o of meshes) {
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); if (!geo.attributes.normal) geo.computeVertexNormals(); turnedUV(geo);
    const m = new THREE.Mesh(geo, box); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}
const models = {carved: stand(b64(assets.files['models/piece-n.glb']))};
if (extra.woven) models.woven = stand(b64(extra.woven), (extra.turn || 0) * Math.PI / 180);
else document.querySelector('[data-view="woven"]').disabled = true;

// the photographs: the one the knight was traced from and the sides woven from it
const strip = frame.querySelector('.photos');
for (const [name, src] of extra.photos || []) strip.insertAdjacentHTML('beforeend', `<figure><img src="${src}" alt="" draggable="false"><figcaption>${name}</figcaption></figure>`);

let shown = null, view = 'carved';
async function show(v) {
  view = v; frame.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  frame.classList.toggle('on-photos', v === 'photos');
  if (v === 'photos') return;
  const g = await models[v]; if (view !== v) return;
  if (shown) scene.remove(shown); shown = g; scene.add(g);
}
frame.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
const spin = frame.querySelector('[data-spin]');
spin.addEventListener('click', () => {orbit.autoRotate = !orbit.autoRotate; spin.setAttribute('aria-pressed', orbit.autoRotate)});
canvas.addEventListener('pointerdown', () => {orbit.autoRotate = false; spin.setAttribute('aria-pressed', false)});
show(extra.woven ? 'woven' : 'carved');   // the lab opens on what it was built to show

function size() {const w = stage.clientWidth, h = stage.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix()}
new ResizeObserver(size).observe(stage); size();
r.setAnimationLoop(() => {orbit.update(); r.render(scene, cam)});
window.__knightIn = true; window.__orbit = {orbit, cam};   // a test's hand on the turntable
