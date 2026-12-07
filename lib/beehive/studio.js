// Beehive's photo studio: a seamless cove in dark grey, a softbox over the front left, a strip light behind on
// the right and a low fill, the way the reference product shots are lit. Reflections come from the same lights
// (an environment built from the softboxes), so metal edges catch them like a real render.
// Units are millimetres; the device sits at the origin on the floor.
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export const STUDIO = {
  cove: "#4a4d52", // the sweep's paint, linear-lit to the stage grey
  air: "#2a2c2f", // what is past the sweep (never seen from the start)
};

// The reflections: a dark room with three white panels, prefiltered once.
function envScene() {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(10, 10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.205, 0.215), side: THREE.BackSide }),
  );
  room.position.y = 3;
  s.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.165, 0.17) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.9;
  s.add(floor);
  const panel = (w, h, k, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(...look);
    s.add(m);
  };
  panel(4.2, 3.2, 7, [-1.6, 4.6, 1.8], [0, 0, 0]); // key softbox, above front left
  panel(0.7, 4.4, 5, [4.4, 1.8, -2.2], [0, 0.5, 0]); // strip light, behind on the right: the edge line
  panel(5, 1.2, 1.4, [0.5, 0.4, 4.8], [0, 0.6, 0]); // low fill in front
  panel(1.2, 3, 2.2, [-4.6, 1.4, -1.4], [0, 0.5, 0]); // kicker, behind left
  return s;
}

// The cove: a floor that curves up into a wall all the way round, so every angle has a seamless background.
function cove(paint) {
  const R = 2600,
    flat = 1500,
    bend = 900,
    pts = [new THREE.Vector2(0.01, 0), new THREE.Vector2(flat, 0)];
  for (let i = 1; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2);
    pts.push(new THREE.Vector2(flat + Math.sin(a) * bend, bend - Math.cos(a) * bend));
  }
  pts.push(new THREE.Vector2(flat + bend, 4000));
  void R;
  const g = new THREE.LatheGeometry(pts, 96);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: paint, roughness: 0.92, metalness: 0, side: THREE.BackSide }));
  m.receiveShadow = true;
  return m;
}

export function createStudio(canvasHost) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  const PR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(PR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;
  canvasHost.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(STUDIO.air);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene(), 0.02).texture;
  // three 0.160 has no environmentIntensity on the scene: materials take envMapIntensity instead.

  const room = cove(new THREE.Color(STUDIO.cove));
  scene.add(room);

  // The key: a spot from the softbox's side, wide and soft, so the floor gets a pool of light that falls off.
  const key = new THREE.SpotLight(0xffffff, 2.6e6, 0, Math.PI / 6.2, 0.85, 2);
  key.position.set(-420, 900, 520);
  key.target.position.set(0, 20, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 500;
  key.shadow.camera.far = 2200;
  key.shadow.radius = 18;
  key.shadow.blurSamples = 20;
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.8;
  scene.add(key, key.target);
  // The edge light behind on the right, and the faint fill that keeps the shadows from going black.
  const rim = new THREE.DirectionalLight(0xffffff, 0.9);
  rim.position.set(500, 260, -420);
  scene.add(rim);
  const hemi = new THREE.HemisphereLight(0xdfe3e8, 0x2a2c30, 0.35);
  scene.add(hemi);

  const camera = new THREE.PerspectiveCamera(24, 1, 20, 12000);

  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.updateGtaoMaterial({ radius: 26, distanceExponent: 1.6, thickness: 8, scale: 1.25, samples: 16 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 7, rings: 2, samples: 16 });
  composer.addPass(ao);
  composer.addPass(new OutputPass());

  function setSize(w, h) {
    renderer.setSize(w, h, false);
    composer.setPixelRatio(PR);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    composer,
    setSize,
    render: () => composer.render(),
    shadowsDirty: () => {
      renderer.shadowMap.needsUpdate = true;
    },
    dispose: () => {
      composer.dispose?.();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
