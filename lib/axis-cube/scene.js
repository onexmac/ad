// The Cubes: eight puzzles (the 2×2, the 3×3, the 4×4 and the Axis Cube, then the Puppet Cube, the Ghost Cube, the Crazy
// 3×3 and the Square-1) in a home
// library at dusk, a lamp on and an iCube glowing, a low sun coming through the blinds. Plain three.js, no React: the
// page mounts it into one element and the artifact build bundles the same file.
// Words, as Marcos uses them: a flip is the whole cube turning (a slide on it); a clack is a layer turning (an axis,
// from the rings).
//
//   const dispose = mountAxisCube(host);   // builds the canvas and the rings inside host
//
// The room opens looking down at the ottoman, where the puzzles rest on its leather. Tap one: it
// floats up into the light and the camera drops to face it. A grid of rings, laid
// out like its face (3×3, or 2×2 for the 2×2), turns it: swipe sideways across a row
// to turn that horizontal layer, up or down along a column to turn that vertical
// slice; a turn keeps its momentum and snaps onto a quarter turn as it slows. Swipe the
// puzzle itself: it flips about its own vertical or horizontal axis and lands square to
// the screen. Tap a face: it turns to the front. Hold it: it opens and scrambles or
// solves in one go (drag away to cancel). A long swipe straight down on it puts it back on the ottoman.
// Drag anywhere else: look around.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { haptic } from '../histok/haptic';
import { makeSound } from './sound';
import { makeHint } from './hint';
import { GLYPH } from './glyph';
import { makePrefs, keptLang } from './prefs';
import { makeRemixFx3d } from './fx3d';
import { newsFor } from './news';
import { makeCubo } from './cubo.js';


const HUD = `
<canvas id="stage" tabindex="0" aria-label="Cuatro cubos sobre el otomano de una biblioteca, al atardecer. Tocá uno para usarlo; deslizá los aros para girar sus capas; mantenelo para armarlo o desarmarlo; deslizalo hacia abajo para dejarlo."></canvas>
<div class="pad" aria-hidden="true">
  <span class="dot" data-r="0" data-c="0"></span>
  <span class="dot" data-r="0" data-c="1"></span>
  <span class="dot" data-r="0" data-c="2"></span>
  <span class="dot" data-r="1" data-c="0"></span>
  <span class="dot" data-r="1" data-c="1"></span>
  <span class="dot" data-r="1" data-c="2"></span>
  <span class="dot" data-r="2" data-c="0"></span>
  <span class="dot" data-r="2" data-c="1"></span>
  <span class="dot" data-r="2" data-c="2"></span>
</div>
<div class="fallback" id="fallback" hidden></div>`;

// The words (1 Dec, eva02's trial of Spanish): every word the app shows passes through tr(), keyed by its English, and
// comes out in Spanish when the player has asked for it (es.js, fetched as the scene is mounted). The letters' own
// drawers (macBox, pixelCanvas, flapLabel, the screen's text) do it themselves; words set on the page say tr() where
// they are set. What the code reads back (hudText, a key's name) stays English: only what is shown is turned.
let ES = null;
function tr(s, v) {
  let t = ES && Object.prototype.hasOwnProperty.call(ES, s) ? ES[s] : s;
  if (v) for (const k in v) t = t.split('{' + k + '}').join(v[k]);
  return t;
}
let carried = null;   // what the puzzles and the camera were doing when the scene was last taken down, handed to the next mount


/* The scene is built in slices, the page handed back between them, and so are the GPU's programs before the first
   frame: a phone takes a moment over each, and done in one go they held the page up for seconds, the welcome's
   Start with it. So mounting returns at once; what it returns takes the scene down, whenever it is called. */
const QUIT = {};
export function mountAxisCube(host, opts) {
  let stop = null, quit = false;
  build(host, opts, () => quit).then((d) => { if (quit) d(); else stop = d; }, (e) => { if (e !== QUIT) throw e; });
  return function () { quit = true; if (stop) { const d = stop; stop = null; d(); } };
}

async function build(host, opts, quitting) {
  // the language: Spanish if it was asked for (Controls; for now in the Sidebar, eva02), its words in before any is made
  let LANG = !(opts && opts.lab === 'amber') && ((opts && opts.lang) || keptLang()) === 'es' ? 'es' : 'en';   // (it changes in place: setLang; the app's since 3.5.0)
  ES = null;
  if (LANG === 'es') { try { ES = (await import('./es')).ES; } catch { /* English, then */ } }
  // (eva02) A change of language happens where it stands: every word set on the page once is said again in the new
  // one. Words set as the page is made say how to say them again (ariaT, textT); the machine's letters keep their
  // English (pixelCanvas), and what is built of words registers how to redraw or rebuild it (onLang).
  const resay = new Map();                              // element → how its words are said
  const sayOn = (el, fn) => { fn(); const f = resay.get(el); resay.set(el, f ? () => { f(); fn(); } : fn); return el; };
  const varsOf = (v) => (typeof v === 'function' ? v() : v);   // (words inside words: said in the language of the moment)
  const ariaT = (el, w, v) => sayOn(el, () => el.setAttribute('aria-label', tr(w, varsOf(v))));
  const textT = (el, w, v) => sayOn(el, () => { el.textContent = tr(w, varsOf(v)); });
  const onLang = [];
  const pixCanvases = new Set();                        // the machine's letters on the page (pixelCanvas)
  const rgbaCache = new Map(), glyphSprites = new Map();  // (CRTV) colours read once; each letter drawn smooth once for each size and colour
  const PX_ROUND = 0.4, PX_FILLET = 0.4, PX_BRIDGE = 0.55;   // (CRTV) a pixel's open corner rounded, an inside corner filled, a corner-to-corner join's band: in pixels
  const texBase = (opts && opts.texBase) || '/kit/axis-cube/tex/';
  // Three looks of the same room. a, analogue: shot on film, with a lens. b, brush: the same light, inked and painted
  // like an anime background. c, classic: a cel-era night, city light through the blinds, coloured shadows.
  const STYLE = opts && (opts.look === 'b' || opts.look === 'c') ? opts.look : 'a';
  // A lab is a build for trying something before it reaches the app (Eva lingo: eva01 and eva02, once the Sidecar and the
  // Sidebar; see the repo's CLAUDE.md). Their ids here are still 'sidecar' (eva01) and 'sidebar' (eva02). Both open as the app does, on the ottoman with nothing up (Marcos, 30 Nov: "start vanilla").
  // sidecar (the Sidecar, once called Side-B): the workshop, dressed as the app is; a tap on the floor drops the next
  // puzzle still to come (see DROP). sidebar (the Sidebar): the next release, played as the app plays it, only never
  // remembering and every puzzle open. amber: the old high-score snippet, opening on the last turn of a solve, in the
  // screen's amber.
  // eva02 (5 Dec): eva01 as it stands, with a cheat for going through Rush (Marcos: "a cheat mode where I tap the cube
  // to go to the next stage and tap the dots to go back"). It is the Sidecar in all else.
  const CHEAT = !!opts && opts.lab === 'eva02';   // (and its own start: a run begins at stage 7, the Mirror Cube's one face; Marcos, 7 Dec: "Can you update eva02 to check the one face mirror?")
  const LAB = CHEAT ? 'sidecar' : opts && (opts.lab === 'amber' || opts.lab === 'sidecar' || opts.lab === 'sidebar') ? opts.lab : null;
  const MAC = LAB !== 'amber';
  const SIDEBAR = LAB === 'sidebar';                     // the lab that plays as the app does, only never remembering (eva04 since 1 Dec, parked with the CRT trial)
  // What the labs tried and the app took in 3.5.0 (1 Dec): the language in Controls, the bee out on the ottoman and with
  // the ICM on, at its upper left, and RESET that asks first. Everywhere but the amber snippet.
  const TRIED = LAB !== 'amber';
  const PRO = LAB !== 'amber', PRO_YAW = -0.7;        // Super Pro 2x Dots (the app's since 3.5.5; see the grids, further down): its pose's yaw, about 40 degrees
  // (the CRT trial, eva02's on 1 Dec, parked in eva04 that night) the UI as a CRT shows it (Marcos: "Let's apply this crtv approach for elements on ottoman ui,
  // and inside the controls to see how it looks first. Not all the ui yet"): the stylesheet's .crtv, and the machine's
  // letters drawn on their own canvases through the same mask (crtMask)
  const CRTV = SIDEBAR;
  const hostClass = host.className;                    // the page's own, given back as it was when the scene is taken down (a change of language mounts it again: nothing of this one's, a sheet up, left over)
  host.classList.add('axis'); if (MAC) host.classList.add('mac'); if (CRTV) host.classList.add('crtv');
  host.innerHTML = HUD;

  const T = THREE;
  const $ = (s) => host.querySelector(s);
  /* The loader is in the page before this script is: a black screen and a bar that fills on a curve of its own.
     When the room can be shown (drawn a few times, every photograph in) the bar is taken from where it has got to,
     run to its end, and the black lifts. If the room cannot be shown at all the black lifts at once, for the message. */
  // every sound the room makes (lib/axis-cube/sound.js); silent until the first touch. The page can hand its own in,
  // already awake from a tap on the install screen; then it is the page's to dispose of
  const ownSound = !(opts && opts.sound), sound = ownSound ? makeSound() : opts.sound;
  const hint = makeHint();                             // after a turn: was it a step toward solved? (lib/axis-cube/hint.js)
  // How to Play's pages (booklet.js, its glove and all, 160 kB): asked for now, beside the room, never on the first
  // tap (3.0.6). Fetched on the tap they could bring nothing: offline, or on a kept copy of the page older than the
  // twelve hours an old version's files are served for, and a file that failed once fails for good until the app is
  // opened again. Fetched with the room, they come in with it, and the service worker keeps them with the rest.
  const bookletMod = import('./booklet').catch(() => null);
  // The worn cube's mode (Rush, eva01's for now): what the scene tells it; all of them nothing until it is in
  const rushHook = { enter() {}, exit() {}, idle() {}, seq() {}, turned() {}, flipped() {}, touch() {}, tick() {}, busy: () => false, more: () => false, space() {}, titleDrag() {}, titleLet() {}, card: () => false, best: () => null, tv() {}, worn: () => null, cheat: () => false, playing: () => false, title: () => false, hold: () => false, board: () => 'rush' };
  const loaderEl = (opts && opts.loader) || null;
  const t0 = performance.now();
  let pendingPhotos = 0, shown = false, gone = false, shownAt = 0, swapMs = 0;   // swapMs: how long the last change of language took, loading and saying again
  let returning = false;                                // a phone that has opened the app before (its telemetry id is there already): for the new version's flaps
  try { returning = !!localStorage.getItem('axis-cube-tm-id'); } catch { /* no storage */ }
  let onReveal = null;                                  // telemetry's: the time to the first frame
  function reveal(atOnce) {
    shown = true; shownAt = performance.now(); if (onReveal) onReveal();
    if (!atOnce) sound.ready(ownSound);                    // the notes of the end of loading, as the bar runs out and the black lifts (an artifact, with no welcome to tap, leaves its sound to be made by the first touch)
    if (opts && typeof opts.onShown === 'function' && !atOnce) { try { opts.onShown(); } catch (e) { /* the host's own business */ } }
    if (!loaderEl) return;
    const fill = loaderEl.querySelector('.track i');
    // After the welcome's Start the bar starts empty (it waited, still, under the welcome) and is seen to run all the
    // way, however ready the room already was: at least 0.85 s from the press, which reads as a fast load rather than
    // as a bar that was simply there full. Otherwise it runs out from wherever it has got to.
    const go = typeof window.__axisGo === 'number' ? window.__axisGo : -1e9;
    const run = Math.max(0.24, 0.85 - (performance.now() - go) / 1000);
    if (fill && !atOnce) {
      const at = getComputedStyle(fill).transform;
      fill.style.animation = 'none'; fill.style.transform = at && at !== 'none' ? at : 'translateX(-100%)';
      void fill.offsetWidth;
      fill.style.transition = 'transform ' + run.toFixed(2) + 's cubic-bezier(0.3, 0.55, 0.3, 1)'; fill.style.transform = 'translateX(0)';
    }
    setTimeout(() => {
      if (gone) return;
      loaderEl.classList.add('out');
      setTimeout(() => { if (!gone) loaderEl.hidden = true; }, 650);
    }, atOnce ? 0 : run * 1000 + 20);
  }
  function fail(msg) { const el = $('#fallback'); el.hidden = false; el.textContent = msg; reveal(true); }

  const canvas = $('#stage');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  } catch (e) { fail('Este navegador no pudo iniciar WebGL.'); return () => { host.innerHTML = ''; }; }
  if (!renderer.capabilities.isWebGL2) { fail('Hace falta WebGL 2 para ver esta escena.'); renderer.dispose(); return () => { host.innerHTML = ''; }; }
  // A slice of work ends after a few milliseconds (or at once, after something known to be slow), and the page gets a
  // turn: a tap waits at most that long. The turn is taken through a message, not a timer, so that a page opened in
  // the background, where timers are slowed to a second, still builds. If the scene is taken down meanwhile, what
  // there is of it goes (bail), and the build stops.
  const handBack = typeof scheduler !== 'undefined' && scheduler && typeof scheduler.yield === 'function'
    ? () => scheduler.yield()
    : (() => { const ch = new MessageChannel(), waiting = []; ch.port1.onmessage = () => { const go = waiting.shift(); if (go) go(); }; return () => new Promise((go) => { waiting.push(go); ch.port2.postMessage(0); }); })();
  let sliceAt = performance.now();
  let bail = () => {
    try { renderer.dispose(); renderer.forceContextLoss(); } catch { /* already gone */ }
    hint.dispose(); if (ownSound) sound.dispose();
    host.classList.remove('axis', 'mac'); host.innerHTML = '';
  };
  async function slice(now) {
    if (!now && performance.now() - sliceAt < 8) return;
    await handBack();
    sliceAt = performance.now();
    if (quitting()) { bail(); throw QUIT; }
  }

  /* ───────────────────────── helpers ───────────────────────── */
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const clamp = T.MathUtils.clamp;
  const lerp = T.MathUtils.lerp;
  function mulberry(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // What it runs on: an iPhone or iPad (Safari, or the app from the home screen), an Android phone (Chrome), or other.
  // The picture starts from what suits each (PROFILE) and then finds its own level (pace).
  const OS_KIND = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'other';

  /* ───────────────────────── layout of the room ───────────────────────── */
  // a home library, in metres: 3.6 wide, 4.2 deep, 2.6 to the ceiling; the window in the back wall, a sideboard under it
  const ROOM = { xMin: -1.8, xMax: 1.8, yMax: 2.6, zBack: -2.0, zFront: 2.2 };
  const WT = 0.12;                                               // wall thickness
  const WIN = { x0: -0.74, x1: 0.28, y0: 0.96, y1: 2.14 };       // opening in the back wall
  const CURT = { x0: WIN.x0 - 0.21, x1: WIN.x1 + 0.21, y0: WIN.y0 - 0.38, y1: WIN.y1 + 0.10, z: -1.90 };
  const CW = CURT.x1 - CURT.x0, CH = CURT.y1 - CURT.y0;
  const CUBE_HOME = V3(0, 1.3, -0.9);
  const CUBE_SCALE = 0.265;                                      // the room came down to real size; the cube keeps its size on screen
  const G0 = V3(-0.3, 1.8, CURT.z);                              // where the main beam crosses the mask plane: the sun is low
  const SUN_DIR = CUBE_HOME.clone().sub(G0).normalize();         // direction the light travels
  const SUN_POS = G0.clone().addScaledVector(SUN_DIR, -42);
  const kx = SUN_DIR.x / SUN_DIR.z, ky = SUN_DIR.y / SUN_DIR.z;
  const toCurt = (x, y, z) => [x + (CURT.z - z) * kx, y + (CURT.z - z) * ky];
  const zOut = ROOM.zBack - WT - 0.01, zIn = ROOM.zBack + 0.03, zSill = ROOM.zBack + 0.05;
  const OPEN = {                                                  // window opening as seen by the light, on the mask plane
    x0: Math.max(toCurt(WIN.x0, 0, zOut)[0], toCurt(WIN.x0, 0, zIn)[0]),
    x1: Math.min(toCurt(WIN.x1, 0, zOut)[0], toCurt(WIN.x1, 0, zIn)[0]),
    y0: Math.max(toCurt(0, WIN.y0, zOut)[1], toCurt(0, WIN.y0, zSill)[1]),
    y1: Math.min(toCurt(0, WIN.y1, zOut)[1], toCurt(0, WIN.y1, zIn)[1])
  };
  const OPENC = (OPEN.x0 + OPEN.x1) / 2;
  const MUNT = { x: (WIN.x0 + WIN.x1) / 2, y: WIN.y0 + 0.6, t: 0.018, z0: ROOM.zBack - 0.08, z1: ROOM.zBack - 0.04 };
  const BL = { x0: WIN.x0 + 0.012, x1: WIN.x1 - 0.012, z: ROOM.zBack + 0.055, top: WIN.y1 - 0.02, bottom: WIN.y0 + 0.23, pitch: 0.034, depth: 0.025, tilt: 0.85 };
  const SLATS = [];
  for (let y = BL.top - 0.06; y > BL.bottom + 0.02; y -= BL.pitch) SLATS.push(y);
  // Where the puzzles rest on the ottoman's cushion: ten seats in four staggered rows, three, two, three and two,
  // square to the ottoman (SEATS, in its own frame: across, then front to back from its middle). A phone held upright
  // sees the ottoman only about as wide as three cubes, so the two that came later (Marcos, 7 Dec: "Add the Mirror Cube
  // and the Skewb before the 4x4 ... Make room for the ottoman and redraw the impact marks") went into its depth, not
  // its width: four across ran off both sides of the screen. The first four sit in the middle, a diamond: the Axis Cube
  // behind, the 4×4 and the 3×3 either side, the 2×2 in front. The six that come after (EXTRA) take the rest: the four
  // corners of the first three rows, and the Mirror Cube and the Skewb in the front pair. A seat presses its mark into
  // the leather only once a puzzle sits in it (the marks are made from the seats, so they moved with them).
  // The layout is written at the size it was first drawn and then drawn in by REST toward the point the camera
  // looks at from above (REST_AT): the puzzles are that much smaller and closer together. The camera over the
  // ottoman comes in by CAM_IN (SELECT, further down), less than that, so on screen the puzzles are smaller than
  // they were drawn and the ottoman is bigger around them: room for at least two more. In the hand a puzzle is the
  // size it always was (KINDS' scale).
  const REST = 0.68, CAM_IN = 0.78, REST_AT = { x: 0, z: -0.13 };
  const OTT = { x: 0.0, z: -0.12, ry: 0.07, w: 0.68, d: 0.56, shell: 0.30, bend: 0.3 };   // the ottoman (built further down)
  const SEATS = [[-0.17, -0.17], [0, -0.17], [0.17, -0.17], [-0.085, -0.06], [0.085, -0.06], [-0.17, 0.05], [0, 0.05], [0.17, 0.05], [-0.085, 0.16], [0.085, 0.16]]
    .map(([lx, lz]) => ({ x: OTT.x + lx * Math.cos(OTT.ry) + lz * Math.sin(OTT.ry), z: OTT.z - lx * Math.sin(OTT.ry) + lz * Math.cos(OTT.ry) }));
  // Past the first four, the puzzles come one at a time, from the least hard to the hardest: each drops onto the
  // ottoman, still dark, once the one before it is open (2.0.0). The Sidecar is the bench for it: a tap on the floor drops
  // the next, and after the last, brings them all back up. The Sidebar has all eight on the ottoman, all open, to try.
  const EXTRA = ['skewb', 'mirror', 'puppet', 'ghost', 'crazy', 'sq1'];   // the Skewb ahead of the Mirror Cube since 4.5.1 (see LOCKS)
  const BENCH = LAB === 'sidecar';                       // the Sidecar's bench
  const RUSH = !LAB || BENCH;                            // Rush Mode on the worn cube: the app's since 4.0.0 (Marcos, 6 Dec: "Hasshin rush mode! 4.0"), and eva01's and eva02's
  const RUSH_HOME = !LAB || BENCH;
  const EASY = BENCH;                                    // (eva01; Marcos, 17 Dec) Easy Mode, Cubo's: no clock running out, a board of how far and how fast                       // QUIT back to RUSH MODE's title, no top ten: the app's since 4.6.2, eva01's and eva02's (Marcos, 12 Dec: "Hasshin"; see goHome)
  const AFLOAT = RUSH;                                   // Rush's title left floating in the room as the camera goes to the ICM (the frame loop, by the camera): eva01's, the app's since 4.0.4
  const SPOTS = [
    { key: 'cube2', seat: 6, yaw: 0.22, s: 0.066 },
    { key: 'axis', seat: 1, yaw: -0.1, s: 0.078 },
    { key: 'cube3', seat: 4, yaw: -0.28, s: 0.078 },
    { key: 'cube4', seat: 3, yaw: -0.5, s: 0.08 },
    { key: 'mirror', seat: 8, yaw: 0.25, s: 0.074 },    // the two that came in ahead of the 4×4, the front pair
    { key: 'skewb', seat: 9, yaw: -0.2, s: 0.07 },
    { key: 'crazy', seat: 7, yaw: -0.35, s: 0.078 },     // the four after them, each in a corner of its own
    { key: 'sq1', seat: 5, yaw: 0.3, s: 0.078 },
    { key: 'ghost', seat: 2, yaw: -1.12, s: 0.064 },     // turned to show the faces it is known by: the X to the right, the bars on top
    { key: 'puppet', seat: 0, yaw: 0.45, s: 0.074 }
  ].map((sp) => ({ ...sp, x: SEATS[sp.seat].x, z: SEATS[sp.seat].z, s: sp.s * REST }));

  /* ───────────────────────── renderer ───────────────────────── */
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = LAB === 'sidecar' || LAB === 'amber' ? T.PCFSoftShadowMap : T.PCFShadowMap;   // (3.2.2) the kind that takes a radius: shadows softened as they are read
  renderer.toneMapping = T.NoToneMapping;
  renderer.autoClear = false;
  const gl = renderer.getContext();
  const hdrOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const RT_TYPE = hdrOK ? T.HalfFloatType : T.UnsignedByteType;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new T.Scene();
  scene.background = new T.Color(0x000000);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 60);
  // the camera as the room has it each frame, and the matrices that place Rush's title in the room by it (the frame loop)
  const roomCam = { pos: new T.Vector3(), q: new T.Quaternion(), one: new T.Vector3(1, 1, 1), m: new T.Matrix4(), now: new T.Matrix4(), b: new T.Matrix4(), bi: new T.Matrix4(), rel: new T.Matrix4(), out: new T.Matrix4() };
  const tvAt = new T.Vector3(); let tvF = 0;              // RUSH MODE's title: the iCube's screen, where it shines through the dark, and how far the lens has gone to it
  const TITLE_D = 2.05;                                  // how far in front of it the title stands: as far as the cube in hand, which it is laid over

  /* ───────────────────────── canvas textures ───────────────────────── */
  function makeCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function tex(c, opt) {
    opt = opt || {};
    const t = new T.CanvasTexture(c);
    if (opt.srgb !== false) t.colorSpace = T.SRGBColorSpace;
    if (opt.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    if (opt.nomip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
    t.anisotropy = Math.min(8, maxAniso);
    return t;
  }
  const rgb = (a) => 'rgb(' + a.map((v) => Math.round(clamp(v, 0, 255))).join(',') + ')';

  /* The brush and classic looks are painted like animation cels: every surface is one flat colour with a single
     shadow tone, no photographed grain, no reflections. Their materials are made here instead of the physical ones;
     everything a physical material has that paint does not is left out. The ramp is the edge of the shadow: lit
     wherever a surface faces a light by more than a few degrees, with two texels of softness so the edge does not crawl. */
  const TOON = STYLE !== 'a';
  const toonRamp = (() => {
    const n = 64, d = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const v = clamp(((i + 0.5) / n - 0.56) / 0.035, 0, 1); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(v * 255); d[i * 4 + 3] = 255; }
    const t = new T.DataTexture(d, n, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
  })();
  const PHYSICAL_ONLY = ['roughness', 'metalness', 'clearcoat', 'clearcoatRoughness'];
  function M(p, physical) {
    if (!TOON) return physical ? new T.MeshPhysicalMaterial(p) : new T.MeshStandardMaterial(p);
    const q = { gradientMap: toonRamp };
    for (const k in p) if (PHYSICAL_ONLY.indexOf(k) < 0) q[k] = p[k];
    return new T.MeshToonMaterial(q);
  }

  /* The light mask on the plane just inside the blinds: the window opening, less the shadow of every slat, the rails and the muntins. */
  function muntinShadow() {
    const a = toCurt(MUNT.x - MUNT.t, 0, MUNT.z1)[0], b = toCurt(MUNT.x + MUNT.t, 0, MUNT.z0)[0];
    const c = toCurt(0, MUNT.y - MUNT.t, MUNT.z0)[1], d = toCurt(0, MUNT.y + MUNT.t, MUNT.z1)[1];
    return { vx0: a, vx1: b, hy0: c, hy1: d };
  }
  function slatBand(yc, half, thick) {                  // where a slat (or rail) at height yc falls on the mask plane
    const ys = [], zs = [-1, 1];
    for (const sgn of zs) for (const tt of [-thick, thick]) {
      const y = yc - sgn * half * Math.sin(BL.tilt) + tt, z = BL.z + sgn * half * Math.cos(BL.tilt);
      ys.push(toCurt(0, y, z)[1]);
    }
    return [Math.min.apply(null, ys), Math.max.apply(null, ys)];
  }
  const maskCanvas = (function () {
    const big = makeCanvas(512, 512, (g, S) => {
      const cx = (x) => (x - CURT.x0) / CW * S, cy = (y) => (1 - (y - CURT.y0) / CH) * S;
      g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
      g.save();
      g.beginPath(); g.rect(cx(OPEN.x0), cy(OPEN.y1), (OPEN.x1 - OPEN.x0) / CW * S, (OPEN.y1 - OPEN.y0) / CH * S); g.clip();
      g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
      g.fillStyle = '#000';
      SLATS.forEach((y) => { const b = slatBand(y, BL.depth / 2, 0.001); g.fillRect(0, cy(b[1]), S, (b[1] - b[0]) / CH * S); });
      const rail = slatBand(BL.bottom, 0.016, 0.007); g.fillRect(0, cy(rail[1]), S, (rail[1] - rail[0]) / CH * S);
      const head = slatBand(BL.top + 0.03, 0.03, 0.03); g.fillRect(0, cy(head[1]), S, (head[1] - head[0]) / CH * S);
      const m = muntinShadow();
      g.fillRect(cx(m.vx0), 0, (m.vx1 - m.vx0) / CW * S, S);
      g.fillRect(0, cy(m.hy1), S, (m.hy1 - m.hy0) / CH * S);
      g.restore();
    });
    return makeCanvas(192, 192, (g, S) => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, S, S); });
  })();
  await slice();
  const maskTex = tex(maskCanvas, { srgb: false, nomip: true });
  maskTex.wrapS = maskTex.wrapT = T.ClampToEdgeWrapping;
  const globeTex = tex(makeCanvas(512, 256, (g, w, h) => {
    const rnd = mulberry(77), D = [];
    for (let k = 0; k < 14; k++) { const th = rnd() * 6.2832, z = rnd() * 2 - 1, sn = Math.sqrt(1 - z * z); D.push([sn * Math.cos(th), sn * Math.sin(th), z, 1.6 + rnd() * 4.4, rnd() * 6.2832, 1 / (1 + k * 0.35)]); }
    const img = g.createImageData(w, h), px = img.data;
    for (let j = 0; j < h; j++) {
      const lat = (0.5 - (j + 0.5) / h) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let i = 0; i < w; i++) {
        const lon = (i + 0.5) / w * 6.2832, p0 = cl * Math.cos(lon), p1 = cl * Math.sin(lon);
        let f = 0; for (const d of D) f += d[5] * Math.sin((p0 * d[0] + p1 * d[1] + sl * d[2]) * d[3] + d[4]);
        let c;
        if (Math.abs(lat) > 1.27) c = [234, 226, 206];
        else if (f > 0.45) { const t = clamp((f - 0.45) * 1.4, 0, 1); c = [lerp(204, 132, t), lerp(176, 150, t), lerp(108, 84, t)]; }
        else { const t = clamp((0.45 - f) * 0.7, 0, 1); c = [lerp(96, 44, t), lerp(156, 104, t), lerp(162, 140, t)]; }
        const o = (j * w + i) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    g.strokeStyle = 'rgba(60,40,20,0.28)'; g.lineWidth = 1;
    for (let k = 1; k < 12; k++) { g.beginPath(); g.moveTo(k * w / 12, 0); g.lineTo(k * w / 12, h); g.stroke(); }
    for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * h / 6); g.lineTo(w, k * h / 6); g.stroke(); }
    g.fillStyle = 'rgba(210,150,60,0.14)'; g.fillRect(0, 0, w, h);                // aged varnish
  }));

  /* the framed print: an original composition, drawn here */
  await slice();
  const printTex = tex(makeCanvas(512, 704, (g, w, h) => {
    const rnd = mulberry(131);
    g.fillStyle = '#ece2cc'; g.fillRect(0, 0, w, h);
    const X = 58, Y = 60, W = w - 2 * X, H = h * 0.66;
    g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
    g.fillStyle = '#e4d6b8'; g.fillRect(X, Y, W, H);
    // a low sun, three arches walking across, a dark hill, a string of notes
    g.fillStyle = '#c9541e'; g.beginPath(); g.arc(X + W * 0.68, Y + H * 0.3, W * 0.2, 0, 6.2832); g.fill();
    g.fillStyle = '#e0a12e'; g.beginPath(); g.arc(X + W * 0.68, Y + H * 0.3, W * 0.115, 0, 6.2832); g.fill();
    const arch = (x, y, r, t, col) => { g.strokeStyle = col; g.lineWidth = t; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x - r, y + r * 1.5); g.lineTo(x - r, y); g.arc(x, y, r, Math.PI, 0); g.lineTo(x + r, y + r * 1.5); g.stroke(); };
    arch(X + W * 0.27, Y + H * 0.58, W * 0.15, 30, '#1c1a17');
    arch(X + W * 0.27, Y + H * 0.58, W * 0.065, 14, '#1f5d5a');
    arch(X + W * 0.6, Y + H * 0.7, W * 0.11, 22, '#8a2f1c');
    g.fillStyle = '#1c1a17'; g.beginPath(); g.moveTo(X, Y + H * 0.86);
    g.bezierCurveTo(X + W * 0.3, Y + H * 0.7, X + W * 0.55, Y + H * 0.98, X + W, Y + H * 0.78); g.lineTo(X + W, Y + H); g.lineTo(X, Y + H); g.fill();
    g.fillStyle = '#1f5d5a'; g.beginPath(); g.ellipse(X + W * 0.2, Y + H * 0.2, W * 0.1, W * 0.045, -0.5, 0, 6.2832); g.fill();
    g.strokeStyle = '#1c1a17'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X + W * 0.08, Y + H * 0.42);
    for (let k = 1; k <= 9; k++) g.lineTo(X + W * (0.08 + k * 0.095), Y + H * (0.42 + (k % 2 ? -0.035 : 0.03) + (rnd() - 0.5) * 0.02));
    g.stroke();
    for (let k = 0; k < 7; k++) { g.fillStyle = k % 3 ? '#1c1a17' : '#c9541e'; g.beginPath(); g.arc(X + W * (0.1 + k * 0.13), Y + H * (0.1 + 0.05 * Math.sin(k * 1.9)), 5.5, 0, 6.2832); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(60,40,20,0.05)' : 'rgba(255,250,235,0.05)'; g.fillRect(X + rnd() * W, Y + rnd() * H, 1.5, 1.5); }
    g.restore();
    g.fillStyle = '#1c1a17'; g.textAlign = 'center';
    g.font = '900 46px Georgia, "Times New Roman", serif'; g.fillText('JAZZ EN EL VALLE', w / 2, Y + H + 78, w - 110);
    g.font = '600 15px Arial, sans-serif'; g.fillText('F E S T I V A L   D E   V E R A N O   ·   1 9 6 2', w / 2, Y + H + 112, w - 110);
    g.fillStyle = '#c9541e'; g.fillRect(w / 2 - 28, Y + H + 130, 56, 5);
  }));

  /* books: one atlas, a spine per cell (cloth, dust jackets, paperbacks), page edges in the strip at the bottom; titles are made up */
  await slice();
  const BK_N = 32, BK_CW = 40, BK_CH = 320, BK_PAD = 32, BK_W = BK_N * BK_CW, BK_H = BK_CH + BK_PAD;
  const bookTex = tex(makeCanvas(BK_W, BK_H, (g) => {
    const rnd = mulberry(71), pick = (a) => a[(rnd() * a.length) | 0];
    const WORDS = ['Cuentos', 'Historia', 'El mar', 'Poemas', 'Atlas', 'Viajes', 'Ensayos', 'La ciudad', 'Jazz', 'Cine', 'Arquitectura', 'El jardín', 'Diseño', 'Ajedrez', 'Las horas', 'Tipografía',
      'Fotografía', 'Mapas', 'El río', 'Sur', 'Cartas', 'Teatro', 'Música', 'Botánica', 'Los días', 'Geometría', 'El faro', 'Crónicas', 'Pintura', 'Astronomía', 'Novela', 'El viento'];
    const CLOTH = ['#5e1c18', '#1c3428', '#1f2a46', '#4e3c2a', '#6e5119', '#34253a', '#7a664c', '#262626', '#8a4020', '#6a2418', '#5a4026', '#2a3550'];
    const JACKET = ['#d9cdb0', '#e3d8bc', '#cfc09e', '#d6ccb4', '#c8b994', '#ddd0b0', '#b9a888'];
    const PAPER = ['#c95a26', '#1f5f5a', '#c9962a', '#a3261e', '#22406a', '#191715', '#d9cfb6', '#8a3a22', '#6a3450', '#d6c8a6', '#2c4a6a', '#b4442a', '#a87a2a', '#6e2a1c'];
    const INK = ['#1c1a17', '#8a2f1c', '#1f3a5a', '#2b4a36'];
    for (let c = 0; c < BK_N; c++) {
      const x = c * BK_CW, kind = c % 3 === 0 ? 0 : rnd() < 0.55 ? 1 : 2, word = WORDS[c % WORDS.length];
      let fg;
      if (kind === 0) {                                        // cloth, gold bands and a gold title
        g.fillStyle = pick(CLOTH); g.fillRect(x, 0, BK_CW, BK_CH);
        fg = rnd() < 0.7 ? '#c9a45a' : '#e8dcc0'; g.fillStyle = fg;
        for (const y of [24, 31, BK_CH - 38, BK_CH - 31]) g.fillRect(x + 3, y, BK_CW - 6, 2.2);
        g.font = 'italic 700 15px Georgia, serif';
      } else if (kind === 1) {                                 // a paper jacket: cream, a block of colour, dark type
        g.fillStyle = pick(JACKET); g.fillRect(x, 0, BK_CW, BK_CH);
        const col = pick(PAPER);
        if (rnd() < 0.6) { g.fillStyle = col; g.fillRect(x, rnd() < 0.5 ? 0 : BK_CH - 70, BK_CW, 70); }
        else { g.fillStyle = col; g.fillRect(x, 96, BK_CW, 5); g.fillRect(x, BK_CH - 90, BK_CW, 5); }
        fg = pick(INK); g.fillStyle = fg; g.font = '700 14px Georgia, serif';
        g.beginPath(); g.arc(x + BK_CW / 2, BK_CH - 18, 4, 0, 6.2832); g.fill();
      } else {                                                 // a paperback: one flat colour, sans type, a band
        const col = pick(PAPER); g.fillStyle = col; g.fillRect(x, 0, BK_CW, BK_CH);
        const light = ['#d9cfb6', '#d6c8a6', '#c9962a'].indexOf(col) >= 0;
        fg = light ? '#1c1a17' : '#f1e9d6'; g.fillStyle = fg;
        if (rnd() < 0.6) { g.globalAlpha = 0.85; g.fillRect(x, 40 + rnd() * 30, BK_CW, 3 + rnd() * 14); g.globalAlpha = 1; }
        g.fillRect(x + BK_CW / 2 - 5, BK_CH - 24, 10, 10);
        g.font = '900 14px "Arial Narrow", Arial, sans-serif';
      }
      g.save(); g.translate(x + BK_CW / 2 + 5, BK_CH - 62); g.rotate(-Math.PI / 2);
      g.fillStyle = fg; g.fillText(kind === 2 ? word.toUpperCase() : word, 0, 0, BK_CH - 150);
      g.restore();
      for (let k = 0; k < 340; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,240,210,0.06)'; g.fillRect(x + rnd() * BK_CW, rnd() * BK_CH, 1, 1 + rnd() * 2); }
      const sh = g.createLinearGradient(x, 0, x + BK_CW, 0);     // the spine is rounded: it darkens toward both edges
      sh.addColorStop(0, 'rgba(0,0,0,0.42)'); sh.addColorStop(0.2, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(255,240,215,0.06)'); sh.addColorStop(0.8, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.42)');
      g.fillStyle = sh; g.fillRect(x, 0, BK_CW, BK_CH);
      if (kind !== 2 || rnd() < 0.4) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, 0, BK_CW, 3); g.fillRect(x, BK_CH - 3, BK_CW, 3); }
    }
    g.fillStyle = '#e4d9c0'; g.fillRect(0, BK_CH, BK_W, BK_PAD);
    for (let y = BK_CH; y < BK_H; y += 2) { g.fillStyle = 'rgba(120,100,70,0.25)'; g.fillRect(0, y, BK_W, 1); }
  }));

  /* covers: one sheet for the records, the CDs and the magazines; every title is made up */
  const albumArt = [
    (g, w, h) => { g.fillStyle = '#1d3b45'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++) { g.strokeStyle = k % 2 ? '#e0703a' : '#f0c75a'; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, 70 + k * 20 + Math.sin(x / 26 + k) * 12); g.stroke(); } g.fillStyle = '#f4ead4'; g.font = '900 38px "Arial Black", Arial'; g.fillText('ONDA', 20, 50); },
    (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#120a2a'); gr.addColorStop(0.55, '#7a1f6a'); gr.addColorStop(1, '#ff7a3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,90,200,0.8)'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(0, 160 + k * k * 1.2); g.lineTo(w, 160 + k * k * 1.2); g.stroke(); } for (let k = -8; k <= 8; k++) { g.beginPath(); g.moveTo(w / 2 + k * 8, 160); g.lineTo(w / 2 + k * 60, h); g.stroke(); } g.fillStyle = '#ffe6f6'; g.font = 'italic 900 40px Arial'; g.fillText('NEÓN', 64, 100); },
    (g, w, h) => { g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(128, 120, 70, 0, 6.2832); g.fill(); g.fillStyle = '#e8e0d0'; g.fillRect(58, 112, 140, 10); g.fillStyle = '#c8392b'; g.beginPath(); g.arc(180, 70, 14, 0, 6.2832); g.fill(); g.fillStyle = '#1a1a1a'; g.font = '700 22px Georgia'; g.fillText('Retrato', 24, 236); },
    (g, w, h) => { g.fillStyle = '#efe2c0'; g.fillRect(0, 0, w, h); ['#c8392b', '#1f4f7a', '#e0a21b', '#2f6b4e'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(30 + k * 50, 220); g.lineTo(80 + k * 50, 60 + k * 20); g.lineTo(130 + k * 50, 220); g.fill(); }); g.fillStyle = '#222'; g.font = '900 24px Arial'; g.fillText('LOS SURCOS', 24, 40); },
    (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6b04a'); gr.addColorStop(0.6, '#e2542e'); gr.addColorStop(1, '#3a1430'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(150, 150, 46, 0, 6.2832); g.fill(); g.fillStyle = '#1e0c1a'; g.fillRect(70, 110, 6, 140); for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(73, 110, 42, 9, k * 0.45 - 1.2, 0, 6.2832); g.fill(); } g.fillRect(0, 230, w, 26); g.fillStyle = '#fff1d6'; g.font = '800 26px Georgia'; g.fillText('Trópico', 140, 40); },
    (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2f55'); gr.addColorStop(0.5, '#e07a3a'); gr.addColorStop(0.62, '#f4c27a'); gr.addColorStop(0.63, '#3a3a5a'); gr.addColorStop(1, '#1c1c30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(255,210,150,' + (0.5 - k * 0.03) + ')'; g.fillRect(110 - k * 3, 165 + k * 6, 36 + k * 6, 2); } g.fillStyle = '#f4ead4'; g.font = 'italic 700 24px Georgia'; g.fillText('Atardecer', 20, 40); },
    (g, w, h) => { g.fillStyle = '#0f0f10'; g.fillRect(0, 0, w, h); ['#d9662b', '#e0a12e', '#ece4d0', '#1f6f6a', '#b3261e'].forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(128, 136, 96 - k * 17, 0.4 + k * 0.5, 5.2 + k * 0.3); g.stroke(); }); g.fillStyle = '#ece4d0'; g.font = '900 24px "Arial Black", Arial'; g.fillText('ÓRBITA', 16, 36); },
    (g, w, h) => { g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 60, 0, 220); gr.addColorStop(0, '#1d3f6a'); gr.addColorStop(1, '#6fa0b8'); g.fillStyle = gr; g.fillRect(28, 64, 200, 150); g.fillStyle = '#e9dfc8'; for (let k = 0; k < 5; k++) g.fillRect(28, 96 + k * 26, 200, 4); g.fillStyle = '#c9541e'; g.fillRect(150, 64, 26, 150); g.fillStyle = '#1c1a17'; g.font = 'italic 700 26px Georgia, serif'; g.fillText('Bossa azul', 28, 46); g.font = '600 11px Arial'; g.fillText('TRÍO DEL PUERTO', 28, 238); },
    // magazines
    (g, w, h) => { g.fillStyle = '#efe7d6'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 70, 0, h); gr.addColorStop(0, '#d98a3a'); gr.addColorStop(1, '#5a2a3a'); g.fillStyle = gr; g.fillRect(0, 70, w, h - 70); g.fillStyle = '#1c1a17'; g.fillRect(40, 120, 176, 100); g.fillStyle = '#e0a12e'; g.fillRect(52, 132, 60, 76); g.fillStyle = '#b3261e'; g.font = '900 56px "Arial Black", Impact, sans-serif'; g.fillText('RITMO', 10, 56, w - 20); g.fillStyle = '#fff6e0'; g.font = '700 13px Arial'; g.fillText('LOS 50 DISCOS DEL AÑO', 12, 240, w - 24); },
    (g, w, h) => { g.fillStyle = '#e3b21c'; g.fillRect(0, 0, w, h); g.fillStyle = '#141414'; g.fillRect(0, 0, w, 62); g.fillStyle = '#e3b21c'; g.font = '900 30px "Arial Black", Arial'; g.fillText('ALTA FIDELIDAD', 8, 42, w - 16); g.fillStyle = '#141414'; g.fillRect(34, 86, 188, 104); g.fillStyle = '#3a3a3c'; g.fillRect(42, 94, 172, 40); g.fillStyle = '#7ad67a'; g.fillRect(150, 104, 54, 16); g.fillStyle = '#141414'; g.font = '700 14px Arial'; g.fillText('PRUEBA: 12 LECTORES DE CD', 12, 214, w - 24); g.font = '12px Arial'; g.fillText('Guía de parlantes · N.º 87', 12, 236, w - 24); },
    (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b3a66'); gr.addColorStop(1, '#0d1a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#f1e9d6'; g.font = '900 44px "Arial Black", Arial'; g.fillText('PANTALLA', 10, 50, w - 20); g.fillStyle = '#d9662b'; g.fillRect(10, 62, w - 20, 5); g.fillStyle = '#e9dfc8'; g.fillRect(48, 92, 160, 112); g.fillStyle = '#1b3a66'; g.fillRect(58, 102, 140, 78); g.fillStyle = '#e0a12e'; g.font = '700 13px Arial'; g.fillText('ESTRENOS DE INVIERNO', 12, 236, w - 24); },
    (g, w, h) => { g.fillStyle = '#2f5a44'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8c8a0'; g.beginPath(); g.moveTo(0, 200); g.lineTo(90, 96); g.lineTo(150, 160); g.lineTo(200, 112); g.lineTo(w, 190); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#7a8a5a'; g.fillRect(0, 196, w, 60); g.fillStyle = '#f1e9d6'; g.font = 'italic 900 50px Georgia, serif'; g.fillText('Ruta 90', 12, 56, w - 24); g.font = '700 12px Arial'; g.fillText('SEIS CAMINOS DE MONTAÑA', 12, 246, w - 24); }
  ];
  const CV_C = 4, CV_R = 3;
  const coverTex = tex(makeCanvas(CV_C * 256, CV_R * 256, (g) => {
    const rnd = mulberry(47);
    albumArt.forEach((draw, k) => {
      g.save(); g.translate((k % CV_C) * 256, ((k / CV_C) | 0) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
      draw(g, 256, 256);
      g.fillStyle = 'rgba(255,245,225,0.08)'; for (let i = 0; i < 300; i++) g.fillRect(rnd() * 256, rnd() * 256, 1, 1);
      g.strokeStyle = 'rgba(255,250,240,0.22)'; g.lineWidth = 2; g.strokeRect(3, 3, 250, 250);
      g.restore();
    });
  }));
  await slice();
  const recordTex = tex(makeCanvas(512, 512, (g, w) => {
    g.fillStyle = '#0c0c0d'; g.fillRect(0, 0, w, w);
    for (let r = 248; r > 80; r -= 2) { g.strokeStyle = 'rgba(255,255,255,' + (r % 22 < 2 ? 0.0 : 0.035 + 0.02 * Math.sin(r)) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(256, 256, r, 0, 6.2832); g.stroke(); }
    g.fillStyle = '#e2a23a'; g.beginPath(); g.arc(256, 256, 70, 0, 6.2832); g.fill();
    g.fillStyle = '#3a2410'; g.font = '700 16px Georgia'; g.textAlign = 'center'; g.fillText('ATARDECER', 256, 236); g.font = '12px Georgia'; g.fillText('LADO A · 33⅓', 256, 290);
    g.fillStyle = '#0c0c0d'; g.beginPath(); g.arc(256, 256, 5, 0, 6.2832); g.fill();
  }));
  // a compact disc: the play side up is rare, so this is the label side, silver with a ring of type
  await slice();
  const discTex = tex(makeCanvas(256, 256, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w);
    const gr = g.createConicGradient(0.6, 128, 128);
    ['#d9d9de', '#f4f0e6', '#b9c6d8', '#e9d9c0', '#cfd4dc', '#f2ead8', '#b8bcc8', '#d9d9de'].forEach((c, k, a) => gr.addColorStop(k / (a.length - 1), c));
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 126, 0, 6.2832); g.fill();
    g.fillStyle = '#c9541e'; g.beginPath(); g.arc(128, 128, 118, 0.2, 2.2); g.arc(128, 128, 60, 2.2, 0.2, true); g.fill();
    g.fillStyle = '#1c1a17'; g.font = '700 15px Arial'; g.textAlign = 'center'; g.fillText('ÓRBITA', 128, 62); g.font = '9px Arial'; g.fillText('DISCO COMPACTO · 1994', 128, 212);
    g.fillStyle = '#9a9aa2'; g.beginPath(); g.arc(128, 128, 38, 0, 6.2832); g.fill();
    g.fillStyle = '#e6e6ea'; g.beginPath(); g.arc(128, 128, 30, 0, 6.2832); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(128, 128, 15, 0, 6.2832); g.fill();
  }));

  /* the hi-fi: black separates, white lettering, a lit display each (the second canvas is what glows) */
  const ampPaint = (emis) => (g, w, h) => {
    g.fillStyle = emis ? '#000' : '#17181a'; g.fillRect(0, 0, w, h);
    if (!emis) {
      for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(255,255,255,' + (0.012 + 0.012 * Math.sin(y * 1.7)) + ')'; g.fillRect(0, y, w, 1); }   // brushed
      g.fillStyle = '#0c0c0d'; g.fillRect(18, 44, 30, 30); g.fillStyle = '#2a2b2e'; g.fillRect(21, 47, 24, 24);
      g.fillStyle = '#c9c6bd'; g.font = '600 9px Arial, sans-serif'; g.fillText('POWER', 17, 90);
      g.fillStyle = '#060606'; g.beginPath(); g.arc(78, 92, 8, 0, 6.2832); g.fill(); g.fillStyle = '#c9c6bd'; g.fillText('PHONES', 62, 114);
      ['BASS', 'TREBLE', 'BALANCE'].forEach((t, k) => {
        const cx = 140 + k * 52, cy = 80;
        g.fillStyle = '#0a0a0b'; g.beginPath(); g.arc(cx, cy, 15, 0, 6.2832); g.fill(); g.fillStyle = '#2d2e31'; g.beginPath(); g.arc(cx, cy, 12, 0, 6.2832); g.fill();
        g.strokeStyle = '#d8d5cc'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(k - 1) * 11, cy - Math.cos(k - 1) * 11); g.stroke();
        g.fillStyle = '#c9c6bd'; g.fillText(t, cx - g.measureText(t).width / 2, 112);
      });
      ['PHONO', 'CD', 'TUNER', 'TAPE', 'AUX'].forEach((t, k) => {
        const x = 130 + k * 40; g.fillStyle = '#0a0a0b'; g.fillRect(x, 24, 32, 12); g.fillStyle = '#2a2b2e'; g.fillRect(x + 1, 25, 30, 10);
        g.fillStyle = '#c9c6bd'; g.fillText(t, x + 16 - g.measureText(t).width / 2, 48);
      });
      g.fillStyle = '#d8d5cc'; g.font = '700 12px Arial, sans-serif'; g.fillText('AMPLIFICADOR ESTÉREO  A-70', 18, 26);
      g.font = '600 9px Arial, sans-serif'; g.fillText('VOLUME', 424, 122);
      g.strokeStyle = '#8a877e'; g.lineWidth = 1.5;
      for (let k = 0; k <= 10; k++) { const a = -2.3 + k * 0.46; g.beginPath(); g.moveTo(444 + Math.sin(a) * 44, 66 - Math.cos(a) * 44); g.lineTo(444 + Math.sin(a) * 49, 66 - Math.cos(a) * 49); g.stroke(); }
    }
    g.fillStyle = emis ? '#ff3a1a' : '#5a1a10'; g.beginPath(); g.arc(33, 32, 3.2, 0, 6.2832); g.fill();
    g.fillStyle = emis ? '#4dff7a' : '#1c5a2c'; g.fillRect(130 + 40 + 12, 19, 8, 3);
  };
  const cdpPaint = (emis) => (g, w, h) => {
    g.fillStyle = emis ? '#000' : '#17181a'; g.fillRect(0, 0, w, h);
    if (!emis) {
      for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(255,255,255,' + (0.012 + 0.012 * Math.sin(y * 1.7)) + ')'; g.fillRect(0, y, w, 1); }
      g.fillStyle = '#0c0c0d'; g.fillRect(18, 38, 30, 26); g.fillStyle = '#2a2b2e'; g.fillRect(21, 41, 24, 20);
      g.fillStyle = '#060607'; g.fillRect(70, 26, 190, 24); g.fillStyle = '#232427'; g.fillRect(70, 26, 190, 3); g.fillStyle = '#0e0e0f'; g.fillRect(72, 46, 186, 3);   // the tray
      g.fillStyle = '#d8d5cc'; g.font = '700 11px Arial, sans-serif'; g.fillText('LECTOR DE DISCO COMPACTO', 70, 18);
      g.font = '600 8px Arial, sans-serif'; g.fillStyle = '#c9c6bd'; g.fillText('1 BIT · 8× OVERSAMPLING', 70, 64);
      g.fillStyle = '#050505'; g.fillRect(286, 20, 126, 40);
      for (let k = 0; k < 6; k++) { const x = 286 + k * 21; g.fillStyle = '#0a0a0b'; g.fillRect(x, 70, 18, 10); g.fillStyle = '#2d2e31'; g.fillRect(x + 1, 71, 16, 8); }
      for (let k = 0; k < 3; k++) { const x = 430 + k * 26; g.fillStyle = '#0a0a0b'; g.fillRect(x, 26, 22, 14); g.fillStyle = '#34353a'; g.fillRect(x + 1, 27, 20, 12); }
      g.fillStyle = '#c9c6bd'; g.fillText('▶  ❙❙  ■', 438, 52); g.fillText('OPEN/CLOSE', 72, 82);
    }
    g.fillStyle = emis ? '#ffb040' : '#4a3210'; g.font = '700 22px "Courier New", monospace'; g.fillText('3', 294, 47); g.fillText('12:47', 334, 47);
    g.font = '600 7px Arial, sans-serif'; g.fillText('TRACK', 292, 29); g.fillText('MIN   SEC', 336, 29);
    if (emis) { g.fillStyle = '#ffb040'; for (let k = 0; k < 9; k++) g.fillRect(294 + k * 12, 53, 8, 3); }
    g.fillStyle = emis ? '#ff3a1a' : '#5a1a10'; g.beginPath(); g.arc(33, 30, 3, 0, 6.2832); g.fill();
  };
  const hifiMat = (w, h, paint) => {
    const m = M({ map: tex(makeCanvas(w, h, paint(false))), roughness: 0.45, metalness: 0.3,
      emissive: new T.Color(1, 1, 1), emissiveMap: tex(makeCanvas(w, h, paint(true))), emissiveIntensity: 2.2 });
    return m;
  };
  const ampMat = hifiMat(512, 132, ampPaint), cdpMat = hifiMat(512, 96, cdpPaint);
  // the portable CD player's lid, and the cordless phone's face
  await slice();
  const discmanTex = tex(makeCanvas(256, 256, (g, w) => {
    g.fillStyle = '#4a4c52'; g.fillRect(0, 0, w, w);
    const gr = g.createRadialGradient(128, 118, 20, 128, 118, 130); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#111214'; g.lineWidth = 3; g.beginPath(); g.arc(128, 116, 104, 0, 6.2832); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1; g.beginPath(); g.arc(128, 116, 100, 0, 6.2832); g.stroke();
    g.fillStyle = '#0d0e10'; g.beginPath(); g.ellipse(128, 70, 50, 20, 0, 0, 6.2832); g.fill();             // the window in the lid
    g.fillStyle = 'rgba(190,200,215,0.35)'; g.beginPath(); g.ellipse(128, 70, 46, 17, 0, 3.5, 5.6); g.fill();
    g.fillStyle = '#c9c6bd'; g.font = '700 12px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('DISCO COMPACTO PORTÁTIL', 128, 150, 180);
    g.font = '600 9px Arial, sans-serif'; g.fillText('ANTICHOQUE 10 s  ·  MEGA GRAVES', 128, 168, 180);
    g.fillStyle = '#0a0a0b'; g.fillRect(60, 222, 136, 22); g.fillStyle = '#5b6b52'; g.fillRect(64, 225, 60, 16);
    g.fillStyle = '#1a2216'; g.font = '700 12px "Courier New", monospace'; g.textAlign = 'left'; g.fillText('07 2:31', 68, 237);
    for (let k = 0; k < 3; k++) { g.fillStyle = '#3a3b40'; g.fillRect(134 + k * 20, 226, 16, 14); }
  }));
  await slice();
  const phoneTex = tex(makeCanvas(96, 320, (g, w, h) => {
    g.fillStyle = '#2b2a28'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0c0c0c'; for (let k = 0; k < 4; k++) g.fillRect(30, 20 + k * 7, 36, 3);
    g.fillStyle = '#56644a'; g.fillRect(18, 60, 60, 26); g.fillStyle = '#1a2216'; g.font = '700 11px "Courier New", monospace'; g.fillText('CANAL 3', 22, 78);
    g.fillStyle = '#b3261e'; g.fillRect(18, 98, 26, 14); g.fillStyle = '#3a7a4a'; g.fillRect(52, 98, 26, 14);
    const K = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    g.font = '700 13px Arial, sans-serif'; g.textAlign = 'center';
    K.forEach((t, k) => { const x = 16 + (k % 3) * 24, y = 126 + ((k / 3) | 0) * 30; g.fillStyle = '#d8d2c4'; g.beginPath(); g.roundRect(x, y, 18, 20, 5); g.fill(); g.fillStyle = '#1c1a17'; g.fillText(t, x + 9, y + 15); });
    g.fillStyle = '#0c0c0c'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(36 + k * 12, 268, 2, 0, 6.2832); g.fill(); }
    g.fillStyle = '#8a877e'; g.font = '600 8px Arial, sans-serif'; g.fillText('INALÁMBRICO', 48, 296);
  }));
  // a rubber plant's leaf: dark, thick, a pale midrib
  await slice();
  const ficusTex = tex(makeCanvas(128, 256, (g, w, h) => {
    const path = () => { g.beginPath(); g.moveTo(64, 252); g.bezierCurveTo(8, 214, 2, 96, 40, 34); g.quadraticCurveTo(56, 10, 64, 2); g.quadraticCurveTo(72, 10, 88, 34); g.bezierCurveTo(126, 96, 120, 214, 64, 252); g.closePath(); };
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#1f4a22'); gr.addColorStop(0.5, '#2c6a30'); gr.addColorStop(1, '#1b4220');
    path(); g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip();
    g.strokeStyle = 'rgba(150,190,120,0.22)'; g.lineWidth = 1.2;
    for (let k = 0; k < 16; k++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, 240 - k * 14); g.quadraticCurveTo(64 + s * 30, 230 - k * 14, 64 + s * 62, 206 - k * 14); g.stroke(); }
    g.strokeStyle = 'rgba(190,215,150,0.75)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(64, 252); g.lineTo(64, 6); g.stroke();
    g.restore();
  }));
  // what glows: a lamp's glass is one strip, from where its profile starts to where it ends
  const glassTex = (stops) => tex(makeCanvas(4, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); stops.forEach(([p, c]) => gr.addColorStop(p, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }), { nomip: true });

  /* ───────────────────────── materials ───────────────────────── */
  await slice();
  const wallMat = M({ color: 0x5a4d40, roughness: 0.94 });      // dark plaster, olive-brown
  const furnMat = M({ color: 0x6b4630, roughness: 0.5 });       // walnut: the shelving, the sideboard, the tables
  const roseMat = M({ color: 0x4a2414, roughness: 0.38 });      // rosewood plywood: the shells of the chair and the ottoman
  wallMat.userData.envK = 0.2; furnMat.userData.envK = 0.55; roseMat.userData.envK = 0.8;
  const ceilMat = M({ color: 0x6a5e4c, roughness: 0.95 });
  const floorMat = M({ color: 0x6a4426, roughness: 0.6 });
  floorMat.userData.envK = 0.6;
  const paintMat = M({ color: 0x2a2019, roughness: 0.45 });     // the window's joinery, dark like the wood
  const brassMat = M({ color: 0xb08a4a, metalness: 1, roughness: 0.34 });
  const leatherMat = M({ color: 0x9a5a2c, roughness: 0.5 });    // cognac leather
  leatherMat.userData.envK = 0.9;
  const clayMat = M({ color: 0xb4623a, roughness: 0.85 });
  const rugMat = M({ color: 0xa48a62, roughness: 1 });          // jute
  const bookMat = M({ map: bookTex, roughness: 0.72 });
  const coverMat = M({ map: coverTex, roughness: 0.5 });
  const printMat = M({ map: printTex, roughness: 0.6 });
  // small things share three vertex-coloured materials, so a whole shelf of clutter is one draw call
  const matteMat = M({ vertexColors: true, roughness: 0.86, side: T.DoubleSide });
  const glossMat = M({ vertexColors: true, roughness: 0.3 });
  const metalMat = M({ vertexColors: true, roughness: 0.22, metalness: 1 });
  glossMat.userData.envK = 0.9; matteMat.userData.envK = 0.3; metalMat.userData.envK = 1.5;
  const envMats = [brassMat, wallMat, furnMat, roseMat, floorMat, glossMat, metalMat, matteMat, paintMat, leatherMat, coverMat, ampMat, cdpMat];

  /* photo textures (CC0, Poly Haven), swapped in as they arrive; the flat colours stand in until then */
  const loader = new T.TextureLoader();
  let envStale = false;
  function photo(name, srgb, rep, apply) {
    pendingPhotos++;
    loader.load(texBase + name + '.jpg', (t) => {
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, maxAniso);
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.repeat.set(rep[0], rep[1]);
      try { renderer.initTexture(t); } catch { /* sent up when first drawn instead */ }   // decoded and sent up now, in its own turn, not with the others in some later frame
      apply(t); envStale = true; pendingPhotos--;
    }, undefined, () => { pendingPhotos--; });          // a photograph that does not come leaves its flat colour; the room still opens
  }
  // Until its photograph comes, a slot holds a single texel that changes nothing (white, a flat normal, full
  // roughness): the material is made with every slot it will have, so a photograph arriving only swaps a texture and
  // never makes the GPU build a new program, which on a phone holds the page up for a moment each time.
  const texel = (rgba, srgb) => { const t = new T.DataTexture(new Uint8Array(rgba), 1, 1); if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  const STAND_IN = { map: texel([255, 255, 255, 255], true), normalMap: texel([128, 128, 255, 255]), roughnessMap: texel([255, 255, 255, 255]) };
  const set = (mats, key, extra) => {
    mats.forEach((m) => { if (!m[key] && STAND_IN[key]) { m[key] = STAND_IN[key]; m.needsUpdate = true; } });
    return (t) => mats.forEach((m) => { m[key] = t; if (extra) extra(m); m.needsUpdate = true; });
  };
  if (!TOON) {
  // walls: painted plaster, a dark warm olive, a little worn
  photo('plaster_diff', true, [1.6 / 1.8, 3.6 / 1.8], set([wallMat], 'map', (m) => { m.color.set(0x8f7d66); }));
  photo('plaster_nor', false, [1.6 / 1.8, 3.6 / 1.8], set([wallMat], 'normalMap', (m) => { m.normalScale.set(0.8, 0.8); }));
  photo('plaster_rough', false, [1.6 / 1.8, 3.6 / 1.8], set([wallMat], 'roughnessMap', (m) => { m.roughness = 1; }));
  // walnut veneer, its grain running up the uprights (the shelves are cut across it)
  photo('walnut_diff', true, [0.8 / 0.6, 0.8 / 0.6], set([furnMat], 'map', (m) => { m.color.setRGB(1.0, 0.72, 0.5); }));
  photo('walnut_nor', false, [0.8 / 0.6, 0.8 / 0.6], set([furnMat], 'normalMap', (m) => { m.normalScale.set(0.6, 0.6); }));
  photo('walnut_rough', false, [0.8 / 0.6, 0.8 / 0.6], set([furnMat], 'roughnessMap', (m) => { m.roughness = 0.7; }));
  photo('wood_diff', true, [0.8 / 0.5, 0.8 / 0.5], set([roseMat], 'map', (m) => { m.color.set(0xc8a890); }));
  photo('wood_nor', false, [0.8 / 0.5, 0.8 / 0.5], set([roseMat], 'normalMap', (m) => { m.normalScale.set(0.5, 0.5); }));
  photo('wood_rough', false, [0.8 / 0.5, 0.8 / 0.5], set([roseMat], 'roughnessMap', (m) => { m.roughness = 0.6; }));
  // floor: old varnished boards, gone dark
  photo('floor_diff', true, [0.9 / 2.2, 0.9 / 2.2], set([floorMat], 'map', (m) => { m.color.set(0xb09a86); }));
  photo('floor_nor', false, [0.9 / 2.2, 0.9 / 2.2], set([floorMat], 'normalMap'));
  photo('floor_rough', false, [0.9 / 2.2, 0.9 / 2.2], set([floorMat], 'roughnessMap', (m) => { m.roughness = 0.85; }));
  // leather: creased, a little shiny where it is worn. Its sheet has a stitched seam; the cushions map the plain part
  photo('leather_diff', true, [1, 1], set([leatherMat], 'map', (m) => { m.color.setRGB(1.9, 1.25, 0.74); }));
  photo('leather_nor', false, [1, 1], set([leatherMat], 'normalMap', (m) => { m.normalScale.set(1.5, 1.5); }));
  photo('leather_rough', false, [1, 1], set([leatherMat], 'roughnessMap', (m) => { m.roughness = 0.72; }));
  photo('jute_diff', true, [1, 1], set([rugMat], 'map', (m) => { m.color.setRGB(1.0, 0.9, 0.74); }));
  photo('jute_nor', false, [1, 1], set([rugMat], 'normalMap', (m) => { m.normalScale.set(1.8, 1.8); }));
  photo('cotton_nor', false, [2, 2], set([printMat], 'normalMap', (m) => { m.normalScale.set(0.15, 0.15); }));
  } else {
    // painted: lighter and cleaner than the photographed surfaces, as colours mixed for a cel are
    wallMat.color.set(0x9c9076); ceilMat.color.set(0xa39a80); furnMat.color.set(0x8e5c36); roseMat.color.set(0x5e2e1a); floorMat.color.set(0x7c5030);
    paintMat.color.set(0x3c2b20); leatherMat.color.set(0xba672e); rugMat.color.set(0xb99b6a); clayMat.color.set(0xc66b3c); brassMat.color.set(0xcaa252);
  }
  // real printed matter (public domain and open access, each credited in tex/CREDITS.md): the covers sheet, same cells, and the framed print.
  // The drawn ones above stand in until these arrive
  const printed = (m) => (t) => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; m.map = t; m.needsUpdate = true; };
  photo('covers', true, [1, 1], printed(coverMat));
  photo('print', true, [1, 1], printed(printMat));

  /* ───────────────────────── geometry helpers ───────────────────────── */
  await slice();
  function bevelBox(w, h, d, r) {
    const g = new T.BoxGeometry(w, h, d, 3, 3, 3);
    if (r <= 0) return g;
    const p = g.attributes.position, n = g.attributes.normal;
    const Hh = [w / 2, h / 2, d / 2], I = Hh.map((q) => q - r), a = [0, 0, 0], c = V3(), v = V3();
    for (let i = 0; i < p.count; i++) {
      a[0] = p.getX(i); a[1] = p.getY(i); a[2] = p.getZ(i);
      for (let k = 0; k < 3; k++) if (Math.abs(Math.abs(a[k]) - Hh[k]) > 1e-7) a[k] = Math.sign(a[k]) * I[k];
      c.set(clamp(a[0], -I[0], I[0]), clamp(a[1], -I[1], I[1]), clamp(a[2], -I[2], I[2]));
      v.set(a[0], a[1], a[2]).sub(c);
      if (v.lengthSq() < 1e-14) v.fromBufferAttribute(n, i);
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
    }
    return g;
  }
  function boxWU(x0, x1, y0, y1, z0, z1, su, sv, r) {
    su = su || 1.6; sv = sv || 3.6;
    const g = bevelBox(x1 - x0, y1 - y0, z1 - z0, r || 0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
      if (nx >= ny && nx >= nz) uv.setXY(i, p.getZ(i) / su, p.getY(i) / sv);
      else if (ny >= nz) uv.setXY(i, p.getX(i) / su, p.getZ(i) / sv);
      else uv.setXY(i, p.getX(i) / su, p.getY(i) / sv);
    }
    return g;
  }
  function roundedBox(w, h, d, r, sx, sy, sz) {
    const g = new T.BoxGeometry(w, h, d, sx || 5, sy || 5, sz || 5);
    const p = g.attributes.position, n = g.attributes.normal;
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = V3(), c = V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
      v.sub(c);
      if (v.lengthSq() < 1e-12) v.fromBufferAttribute(n, i);
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
    }
    return g;
  }
  /* Everything static is collected per material and merged into one mesh each (flush): a full room, few draw calls.
     at() places a piece of furniture: what is built inside it is built in its own space. */
  const batches = new Map();
  let xf = null;
  const M4 = (x, y, z, ry, rx, rz) => new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), V3(1, 1, 1));
  function at(x, y, z, ry, fn, rx, rz) {
    const prev = xf, m = M4(x, y, z, ry, rx, rz);
    xf = prev ? prev.clone().multiply(m) : m;
    fn();
    xf = prev;
  }
  function put(mat, g) {
    if (!g.index) { const n = g.attributes.position.count, ix = new Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(ix); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && !(k === 'color' && mat.vertexColors)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    if (xf) g.applyMatrix4(xf);
    let list = batches.get(mat);
    if (!list) batches.set(mat, list = []);
    list.push(g);
    return g;
  }
  function addMesh(m) {                                 // a mesh of its own (animated or with its own texture), placed like the rest
    m.updateMatrix();
    if (xf) { m.applyMatrix4(xf); m.updateMatrix(); }
    if (m.castShadow !== false) m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function flush() {
    batches.forEach((list, mat) => {
      const m = new T.Mesh(mergeGeometries(list, false), mat);
      m.castShadow = !(TOON && mat === blindMat);         // painted, the blinds let the sun through whole: a hundred thin stripes of shadow are noise on a cel, one clean shape of light is not
      m.receiveShadow = true; scene.add(m);
      list.forEach((g) => g.dispose());
    });
    batches.clear();
  }
  function addBox(x0, x1, y0, y1, z0, z1, mat, su, sv) {
    const shell = mat === wallMat || mat === ceilMat || mat === floorMat;
    const r = shell ? 0 : Math.min(0.007, 0.22 * Math.min(x1 - x0, y1 - y0, z1 - z0));
    return put(mat, boxWU(x0, x1, y0, y1, z0, z1, su, sv, r));
  }
  const wood = (x0, x1, y0, y1, z0, z1, mat) => addBox(x0, x1, y0, y1, z0, z1, mat || furnMat, 0.8, 0.8);
  const tintC = new T.Color();
  function tint(g, hex) {
    tintC.set(hex);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = tintC.r; a[i * 3 + 1] = tintC.g; a[i * 3 + 2] = tintC.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    return g;
  }
  const matte = (g, hex) => put(matteMat, tint(g, hex));
  const gloss = (g, hex) => put(glossMat, tint(g, hex));
  const metal = (g, hex) => put(metalMat, tint(g, hex));
  const CHROME = 0xc8c8cc, BRASS = 0xb08a4a;
  const mv = (g, x, y, z, ry, rx, rz) => { if (ry || rx || rz) g.applyMatrix4(M4(0, 0, 0, ry, rx, rz)); g.translate(x, y, z); return g; };
  const rbox = (w, h, d, r, x, y, z, ry, rx, rz) => mv(bevelBox(w, h, d, r), x, y, z, ry, rx, rz);
  const lathe = (pts, seg) => new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), seg || 24);
  const cyl = (r0, r1, h, seg, open) => new T.CylinderGeometry(r0, r1, h, seg || 16, 1, !!open);
  const smooth = T.MathUtils.smoothstep;

  /* ───────────────────────── room shell ───────────────────────── */
  (function buildRoom() {
    const R = ROOM;
    // the back wall is one slab with the window cut out of it: no seams for the low sun to leak through
    const ws = new T.Shape(); ws.moveTo(R.xMin, 0); ws.lineTo(R.xMax, 0); ws.lineTo(R.xMax, R.yMax); ws.lineTo(R.xMin, R.yMax); ws.closePath();
    const wh = new T.Path(); wh.moveTo(WIN.x0, WIN.y0); wh.lineTo(WIN.x0, WIN.y1); wh.lineTo(WIN.x1, WIN.y1); wh.lineTo(WIN.x1, WIN.y0); wh.closePath(); ws.holes.push(wh);
    const wg = new T.ExtrudeGeometry(ws, { depth: WT, bevelEnabled: false }); wg.translate(0, 0, R.zBack - WT);
    const wp = wg.attributes.position, wn = wg.attributes.normal, wuv = wg.attributes.uv;
    for (let i = 0; i < wp.count; i++) {
      const nx = Math.abs(wn.getX(i)), ny = Math.abs(wn.getY(i)), nz = Math.abs(wn.getZ(i));
      if (nx >= ny && nx >= nz) wuv.setXY(i, wp.getZ(i) / 1.6, wp.getY(i) / 3.6);
      else if (ny >= nz) wuv.setXY(i, wp.getX(i) / 1.6, wp.getZ(i) / 3.6);
      else wuv.setXY(i, wp.getX(i) / 1.6, wp.getY(i) / 3.6);
    }
    put(wallMat, wg);
    addBox(R.xMin - WT, R.xMin, 0, R.yMax, R.zBack - WT, R.zFront + WT, wallMat);
    addBox(R.xMax, R.xMax + WT, 0, R.yMax, R.zBack - WT, R.zFront + WT, wallMat);
    addBox(R.xMin, R.xMax, 0, R.yMax, R.zFront, R.zFront + WT, wallMat);
    addBox(R.xMin - WT, R.xMax + WT, R.yMax, R.yMax + WT, R.zBack - WT, R.zFront + WT, ceilMat);
    addBox(R.xMin - WT, R.xMax + WT, -WT, 0, R.zBack - WT, R.zFront + WT, floorMat, 0.9, 0.9);
    // baseboard with a quarter-round shoe, and a slim picture rail under the ceiling
    wood(R.xMin, R.xMax, 0, 0.09, R.zBack, R.zBack + 0.016);
    wood(R.xMin, R.xMax, 0, 0.018, R.zBack + 0.016, R.zBack + 0.03);
    wood(R.xMin, R.xMin + 0.016, 0, 0.09, R.zBack, R.zFront);
    wood(R.xMin + 0.016, R.xMin + 0.03, 0, 0.018, R.zBack, R.zFront);
    wood(R.xMax - 0.016, R.xMax, 0, 0.09, R.zBack, R.zFront);
    wood(R.xMax - 0.03, R.xMax - 0.016, 0, 0.018, R.zBack, R.zFront);
    wood(R.xMin, R.xMax, R.yMax - 0.07, R.yMax, R.zBack, R.zBack + 0.018);
    wood(R.xMin, R.xMax, R.yMax - 0.03, R.yMax, R.zBack + 0.018, R.zBack + 0.038);
    wood(R.xMin, R.xMin + 0.018, R.yMax - 0.07, R.yMax, R.zBack, R.zFront);
    wood(R.xMin + 0.018, R.xMin + 0.038, R.yMax - 0.03, R.yMax, R.zBack, R.zFront);
    wood(R.xMax - 0.018, R.xMax, R.yMax - 0.07, R.yMax, R.zBack, R.zFront);
    wood(R.xMax - 0.038, R.xMax - 0.018, R.yMax - 0.03, R.yMax, R.zBack, R.zFront);
    // window frame, sill and muntins
    addBox(WIN.x0 - 0.06, WIN.x0, WIN.y0 - 0.06, WIN.y1 + 0.06, zOut, zIn, paintMat);
    addBox(WIN.x1, WIN.x1 + 0.06, WIN.y0 - 0.06, WIN.y1 + 0.06, zOut, zIn, paintMat);
    addBox(WIN.x0, WIN.x1, WIN.y1, WIN.y1 + 0.06, zOut, zIn, paintMat);
    addBox(WIN.x0 - 0.09, WIN.x1 + 0.09, WIN.y0 - 0.045, WIN.y0, zOut, zSill, paintMat);
    addBox(WIN.x0 - 0.07, WIN.x1 + 0.07, WIN.y0 - 0.1, WIN.y0 - 0.045, R.zBack, R.zBack + 0.018, paintMat);   // apron under the sill
    addBox(MUNT.x - MUNT.t, MUNT.x + MUNT.t, WIN.y0, WIN.y1, MUNT.z0, MUNT.z1, paintMat);
    addBox(WIN.x0, WIN.x1, MUNT.y - MUNT.t, MUNT.y + MUNT.t, MUNT.z0, MUNT.z1, paintMat);
    // a light switch on the right wall past the shelving, an outlet low on the left wall
    addBox(R.xMax - 0.006, R.xMax, 1.14, 1.255, 1.55, 1.622, paintMat, 0.2, 0.2);
    addBox(R.xMax - 0.016, R.xMax - 0.006, 1.185, 1.21, 1.58, 1.592, paintMat, 0.2, 0.2);
    addBox(R.xMin, R.xMin + 0.006, 0.26, 0.375, -0.2, -0.128, paintMat, 0.2, 0.2);
    for (const y of [0.29, 0.335]) for (const dz of [-0.008, 0.008]) matte(rbox(0.002, 0.012, 0.004, 0, R.xMin + 0.0065, y + 0.006, -0.164 + dz), 0x1a1612);
  })();
  await slice();
  const skyTex = tex(makeCanvas(512, 512, (g, w, h) => {
    const rnd = mulberry(17);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe2b0'); gr.addColorStop(0.6, '#ffd08c'); gr.addColorStop(1, '#f4b070');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {                        // a tree outside, out of focus
      const x = w * (0.05 + rnd() * 0.75), y = h * (0.05 + rnd() * 0.7), r = 18 + rnd() * 50;
      const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(70,62,30,0.38)'); rg.addColorStop(1, 'rgba(70,62,30,0)');
      g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(60,45,30,0.35)'; g.lineWidth = 14; g.beginPath(); g.moveTo(w * 0.32, h); g.quadraticCurveTo(w * 0.36, h * 0.6, w * 0.3, h * 0.3); g.stroke();
  }));
  const skyMat = new T.MeshBasicMaterial({ color: 0xffffff, map: skyTex });
  const sky = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), skyMat);
  sky.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, ROOM.zBack - 0.5);
  scene.add(sky);

  /* venetian blinds, tilted half open, raised a hand above the sill */
  await slice();
  const blindMat = M({ color: 0xeadfc6, roughness: 0.42, metalness: 0.15, side: T.DoubleSide, shadowSide: T.DoubleSide,
    emissive: new T.Color(1.0, 0.72, 0.4), emissiveIntensity: 0.08 });
  (function buildBlinds() {
    const W = BL.x1 - BL.x0, xc = (BL.x0 + BL.x1) / 2;
    SLATS.forEach((y, k) => {
      const g = new T.BoxGeometry(W, 0.0012, BL.depth, 1, 1, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.0018 * (1 - Math.pow(p.getZ(i) / (BL.depth / 2), 2)));   // a slight crown
      g.rotateX(BL.tilt + (k === 6 || k === 17 ? 0.18 : 0));            // a couple of slats bent out of line
      g.translate(xc, y, BL.z); put(blindMat, g);
    });
    addBox(BL.x0 - 0.008, BL.x1 + 0.008, BL.top, BL.top + 0.05, BL.z - 0.026, BL.z + 0.026, blindMat);
    addBox(BL.x0, BL.x1, BL.bottom - 0.007, BL.bottom + 0.007, BL.z - 0.016, BL.z + 0.016, blindMat);
    for (const fx of [0.12, 0.5, 0.88]) for (const dz of [-1, 1]) matte(rbox(0.0024, BL.top - BL.bottom, 0.0012, 0, BL.x0 + W * fx, (BL.top + BL.bottom) / 2, BL.z + dz * 0.0135), 0xd9ccb0);
    matte(mv(cyl(0.004, 0.004, 0.62, 8), BL.x1 - 0.03, BL.top - 0.31, BL.z + 0.03), 0xd9ccb0);
    matte(mv(cyl(0.0012, 0.0012, 0.78, 5), BL.x0 + 0.035, BL.top - 0.39, BL.z + 0.03), 0xd9ccb0);        // the lift cord
    matte(mv(lathe([[0, 0], [0.006, 0.004], [0.007, 0.022], [0.003, 0.028], [0, 0.028]], 10), BL.x0 + 0.035, BL.top - 0.805, BL.z + 0.03), 0xe6dccb);
    // on the sill, under the blinds: a succulent, a green bottle, two cassettes
    const sx = WIN.x1 - 0.2, sz = ROOM.zBack - 0.004, sy = WIN.y0;
    put(clayMat, mv(lathe([[0, 0], [0.032, 0], [0.04, 0.07], [0.044, 0.072], [0.044, 0.085], [0.038, 0.085], [0.036, 0.075], [0, 0.075]]), sx, sy, sz));
    for (let k = 0; k < 14; k++) {
      const a = k * 2.39996, r = 0.01 + 0.0022 * k, lf = new T.SphereGeometry(1, 10, 8);
      lf.scale(0.012, 0.006, 0.026 - k * 0.0006);
      gloss(mv(lf, sx + Math.cos(a) * r, sy + 0.085 + 0.012 - k * 0.0006, sz + Math.sin(a) * r, -a + Math.PI / 2, 0.5 - k * 0.02), 0x7f9a7a);
    }
    gloss(mv(lathe([[0, 0], [0.026, 0], [0.028, 0.004], [0.028, 0.1], [0.022, 0.125], [0.011, 0.14], [0.011, 0.175], [0.013, 0.178], [0.013, 0.186], [0, 0.186]], 20), WIN.x0 + 0.16, sy, sz + 0.005), 0x2f5a3a);
    gloss(rbox(0.108, 0.016, 0.068, 0.002, WIN.x0 + 0.34, sy + 0.008, sz + 0.012, 0.3), 0xd8d2c4);
    gloss(rbox(0.108, 0.016, 0.068, 0.002, WIN.x0 + 0.345, sy + 0.0245, sz + 0.01, -0.12), 0x2b2b2b);
  })();

  /* ───────────────────────── leather: the ottoman the puzzles rest on, and the lounge chair ───────────────────────── */
  await slice();
  const dummy = new T.Object3D();
  const rod = (a, b, r0, r1, seg) => {                  // a bar from a to b
    const d = V3().subVectors(b, a), g = cyl(r1 === undefined ? r0 : r1, r0, d.length(), seg || 10);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return g;
  };
  // A cushion is a pillow on a rounded rectangle: steep sides, a crowned top, pulled down at its buttons with creases
  // running out of them. bend lifts its ends to follow the curved shell it sits in. (u, v) run -1..1 across it.
  function cushionField(w, d, H, btns, seed, bend) {
    const rnd = mulberry(seed), ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
    return (u, v) => {
      const x = u * Math.sqrt(1 - 0.2 * v * v) * w / 2, z = v * Math.sqrt(1 - 0.2 * u * u) * d / 2;
      const e = Math.min(1, Math.pow(Math.pow(Math.abs(u), 10) + Math.pow(Math.abs(v), 10), 0.1));
      const body = Math.pow(1 - Math.pow(e, 5), 0.45), top = smooth(body, 0.7, 0.98);
      let y = H * body + H * 0.16 * top * (1 - 0.5 * (u * u + v * v));
      y += top * (0.003 * Math.sin(x * 23 + z * 9 + ph[0]) + 0.002 * Math.sin(z * 31 - x * 12 + ph[1]));
      y += 0.0025 * (1 - top) * body * Math.sin((u + v) * 26 + ph[3]) * Math.sin((u - v) * 21);       // the sides pucker where the welt gathers them
      for (const b of btns) {
        const dx = x - b[0], dz = z - b[1], r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
        y -= top * b[2] * (Math.exp(-r * r / 0.0011) + 0.42 * Math.exp(-r * r / 0.011));
        const ring = (r / 0.055) * Math.exp(1 - r / 0.055);
        y += top * 0.0042 * ring * Math.cos(a * 7 + ph[2] + 2.2 * Math.sin(a * 2 + b[0] * 9));
      }
      return [x, y + (bend || 0) * x * x, z];
    };
  }
  const LEATHER_UV = [0.3, 0.02, 0.66, 0.96];          // the plain part of the hide, clear of its seam
  function gridArrays(f, NU, NV, flipUV) {
    const n = (NU + 1) * (NV + 1), pos = new Float32Array(n * 3), uvs = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) {
      const u = -1 + 2 * j / NU, v = -1 + 2 * i / NV, p = f(u, v), k = i * (NU + 1) + j;
      pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2];
      const a = flipUV ? v : u, b = flipUV ? u : v;
      uvs[k * 2] = LEATHER_UV[0] + (a * 0.5 + 0.5) * LEATHER_UV[2]; uvs[k * 2 + 1] = LEATHER_UV[1] + (b * 0.5 + 0.5) * LEATHER_UV[3];
      if (i < NV && j < NU) { const B = k + NU + 1; idx.push(k, B, k + 1, k + 1, B, B + 1); }
    }
    return { pos, uvs, idx };
  }
  function gridGeo(a) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(a.pos, 3)); g.setAttribute('uv', new T.BufferAttribute(a.uvs, 2)); g.setIndex(a.idx);
    g.computeVertexNormals();
    return g;
  }
  function welt(f, e, r) {                              // the piped seam that runs round a cushion's side
    const pts = [];
    for (let k = 0; k < 160; k++) {
      const a = k / 160 * 6.2832, c = Math.cos(a), s = Math.sin(a);
      const p = f(e * Math.sign(c) * Math.pow(Math.abs(c), 0.2), e * Math.sign(s) * Math.pow(Math.abs(s), 0.2));
      pts.push(V3(p[0], p[1], p[2]));
    }
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 220, r, 6, true), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, LEATHER_UV[0] + 0.05 + uv.getY(i) * 0.04, 0.1 + uv.getX(i) * 0.8);
    return g;
  }
  function button(f, b) {                               // a leather-covered button, down in its hollow
    const u = b[3], v = b[4], p = f(u, v), g = new T.SphereGeometry(0.0115, 14, 8, 0, 6.2832, 0, Math.PI / 2), uv = g.attributes.uv;
    g.scale(1, 0.42, 1);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) * 0.05, 0.5 + uv.getY(i) * 0.05);
    return mv(g, p[0], p[1] - 0.0005, p[2]);
  }
  // buttons are given in metres from the cushion's centre; this adds where they are in (u, v), near enough
  const btnsOf = (w, d, list) => list.map((b) => [b[0], b[1], b[2], b[0] / (w / 2), b[1] / (d / 2)]);
  function cushion(w, d, H, list, seed, bend, NU, NV) {
    const btns = btnsOf(w, d, list), f = cushionField(w, d, H, btns, seed, bend);
    put(leatherMat, gridGeo(gridArrays(f, NU || 44, NV || 36)));
    put(leatherMat, welt(f, 0.955, 0.0034));
    btns.forEach((b) => put(leatherMat, button(f, b)));
  }
  function plyPanel(w, len, th, bend, r) {              // a moulded plywood shell: a rounded board, curved up across its width
    const g = new T.BoxGeometry(w, th, len, 30, 1, 26), p = g.attributes.position, hx = w / 2 - r, hz = len / 2 - r;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i);
      const cx = clamp(x, -hx, hx), cz = clamp(z, -hz, hz), dx = x - cx, dz = z - cz, dl = Math.hypot(dx, dz);
      if (dl > r) { x = cx + dx / dl * r; z = cz + dz / dl * r; }
      p.setXYZ(i, x, p.getY(i) + bend * x * x, z);
    }
    g.computeVertexNormals();
    return g;
  }
  const ALU = 0xb4b6ba, BLACK = 0x141210;
  function starBase(n, R, hubY, topY, rot) {            // a swivel base: a hub, tapered legs down to their glides, a column
    for (let k = 0; k < n; k++) {
      const a = rot + k * 2 * Math.PI / n, len = R - 0.012, g = new T.BoxGeometry(len, 0.02, 0.04, 8, 2, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = clamp(p.getX(i) / len + 0.5, 0, 1), yy = p.getY(i), zz = p.getZ(i) * (1 - 0.5 * t);
        p.setXYZ(i, 0.012 + len * t, yy * (1 - 0.35 * t) * (1 - 0.5 * Math.pow(Math.abs(zz) / 0.02, 2)) + hubY - (hubY - 0.034) * Math.pow(t, 1.25), zz);
      }
      g.computeVertexNormals();
      metal(mv(g, 0, 0, 0, a), ALU);
      matte(mv(cyl(0.012, 0.015, 0.022, 12), Math.cos(a) * (R - 0.012), 0.011, -Math.sin(a) * (R - 0.012)), BLACK);
    }
    metal(mv(lathe([[0, -0.03], [0.03, -0.03], [0.036, -0.02], [0.036, 0.012], [0.026, 0.024], [0.022, 0.03]], 20), 0, hubY, 0), ALU);
    metal(mv(cyl(0.02, 0.02, topY - hubY - 0.02, 16), 0, (topY + hubY + 0.02) / 2, 0), ALU);
    gloss(mv(cyl(0.028, 0.028, 0.03, 16), 0, topY - 0.022, 0), BLACK);
    gloss(rbox(0.2, 0.008, 0.2, 0.003, 0, topY - 0.004, 0, Math.PI / 4), BLACK);
  }
  await slice();
  const RUG = { x: 0.06, z: -0.16, w: 2.2, d: 1.62, h: 0.012 };
  let cushionMesh = null;                                // the ottoman's cushion: the one mesh whose morph targets are the puzzles' dents
  (function buildOttoman() {
    at(OTT.x, RUG.h, OTT.z, OTT.ry, () => {
      starBase(4, 0.29, 0.1, OTT.shell - 0.014, Math.PI / 4);
      put(roseMat, mv(plyPanel(OTT.w + 0.016, OTT.d + 0.016, 0.014, OTT.bend, 0.11), 0, OTT.shell - 0.007, 0));
    });
    // the cushion, built where it stands so that things can be pressed into it
    const btns = btnsOf(OTT.w, OTT.d, [[0, -0.005, 0.02]]);
    const f = cushionField(OTT.w, OTT.d, 0.105, btns, 5, OTT.bend), NU = 132, NV = 110;
    const a = gridArrays(f, NU, NV), pos = a.pos, M = M4(OTT.x, RUG.h + OTT.shell, OTT.z, OTT.ry), v = V3();
    for (let k = 0; k < pos.length; k += 3) { v.set(pos[k], pos[k + 1], pos[k + 2]).applyMatrix4(M); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z; }
    const dg = gridGeo(a), up = dg.attributes.normal.array.filter((q, k) => k % 3 === 1);
    const prev = xf; xf = M;
    put(leatherMat, welt(f, 0.955, 0.0036)); put(leatherMat, button(f, btns[0]));
    xf = prev;
    // things on the cushion press it down: find the lowest point under each footprint, settle it there, slope back out
    const sdf = (sp, x, z) => {
      const c = Math.cos(sp.rot), sn = Math.sin(sp.rot), lx = (x - sp.x) * c - (z - sp.z) * sn, lz = (x - sp.x) * sn + (z - sp.z) * c;
      const qx = Math.abs(lx) - sp.w, qz = Math.abs(lz) - sp.h;
      return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
    };
    const press = (sp, arr) => {
      let lo = Infinity;
      for (let k = 0; k < up.length; k++) if (up[k] > 0.8 && sdf(sp, arr[k * 3], arr[k * 3 + 2]) < 0) lo = Math.min(lo, arr[k * 3 + 1]);
      sp.y = lo - sp.sink;
      for (let k = 0; k < up.length; k++) {
        if (up[k] < 0.5) continue;
        const dd = sdf(sp, arr[k * 3], arr[k * 3 + 2]);
        // under the footprint the leather lies flat; around it, it climbs back in a short curve, a little proud at the lip where the foam is squeezed out
        if (dd < 0.085) arr[k * 3 + 1] = Math.min(arr[k * 3 + 1], sp.y + (dd > 0 ? (sp.sink + 0.012) * smooth(dd, 0, 0.085) + dd * 0.1 : 0));
      }
    };
    const normalsOf = (arr) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(arr, 3)); g.setIndex(a.idx); g.computeVertexNormals(); return g.attributes.normal.array; };
    // each puzzle presses its own hollow, kept as a morph target so the leather can rise again when the puzzle is picked up
    const baseN = dg.attributes.normal.array, mPos = [], mNor = [];
    SPOTS.forEach((sp, m) => {
      const arr = pos.slice(), foot = { x: sp.x, z: sp.z, w: sp.s * 0.97, h: sp.s * 0.97, rot: sp.yaw, sink: 0.021 };
      press(foot, arr);
      sp.y = foot.y; sp.morph = m;
      const nrm = normalsOf(arr);
      for (let k = 0; k < arr.length; k++) { arr[k] -= pos[k]; nrm[k] -= baseN[k]; }
      mPos.push(new T.BufferAttribute(arr, 3)); mNor.push(new T.BufferAttribute(nrm, 3));
    });
    dg.morphAttributes.position = mPos; dg.morphAttributes.normal = mNor; dg.morphTargetsRelative = true;
    const cush = new T.Mesh(dg, leatherMat);
    cush.castShadow = true; cush.receiveShadow = true; scene.add(cush);
    cush.morphTargetInfluences.fill(1);
    cushionMesh = cush;
  })();

  // the lounge chair: three moulded shells (seat, back, headrest) each with its cushion, padded arms, a five-star swivel base
  await slice();
  const CHAIR = { x: 0.8, z: -0.46, ry: -1.12 };
  (function buildChair() {
    at(CHAIR.x, RUG.h, CHAIR.z, CHAIR.ry, () => {
      starBase(5, 0.34, 0.095, 0.262, 0.3);
      const rec = 1.12, upY = Math.sin(rec), upZ = -Math.cos(rec);          // the back leans; (upY, upZ) runs up along it
      at(0, 0.292, 0.03, 0, () => {                                        // seat
        put(roseMat, plyPanel(0.6, 0.54, 0.014, 0.42, 0.1));
        at(0, 0.007, 0.005, 0, () => cushion(0.56, 0.52, 0.1, [[-0.13, 0.02, 0.018], [0.13, 0.02, 0.018]], 11, 0.42));
      }, -0.2);
      const B0 = [0.335, -0.3], B1 = [B0[0] + 0.165 * upY, B0[1] + 0.165 * upZ], B2 = [B1[0] + 0.3 * upY, B1[1] + 0.3 * upZ];
      at(0, B1[0], B1[1], 0, () => {                                       // lower back
        put(roseMat, plyPanel(0.6, 0.33, 0.014, 0.5, 0.09));
        at(0, 0.007, 0, 0, () => cushion(0.56, 0.31, 0.085, [[-0.13, 0, 0.016], [0.13, 0, 0.016]], 12, 0.5, 44, 26));
        for (const sx of [-1, 1]) gloss(rbox(0.036, 0.012, 0.5, 0.004, sx * 0.13, -0.018 + 0.5 * 0.13 * 0.13, -0.15), BLACK);      // the two steel spines that tie back to headrest
      }, rec);
      at(0, B2[0], B2[1], 0, () => {                                       // headrest
        put(roseMat, plyPanel(0.6, 0.22, 0.014, 0.5, 0.08));
        at(0, 0.007, 0, 0, () => cushion(0.56, 0.2, 0.08, [[-0.13, 0, 0.014], [0.13, 0, 0.014]], 13, 0.5, 44, 20));
      }, rec);
      for (const sx of [-1, 1]) {                                          // arms: a curved board, a pad, a bracket down to the seat
        at(sx * 0.352, 0.505, -0.07, 0, () => {
          put(roseMat, mv(plyPanel(0.105, 0.46, 0.012, 0, 0.04), 0, -0.006, 0));
          cushion(0.1, 0.44, 0.04, [], 14 + sx, 0, 14, 40);
        }, -0.1, sx * -0.1);
        gloss(rbox(0.012, 0.19, 0.06, 0.004, sx * 0.318, 0.41, -0.1, 0, 0, sx * 0.28), BLACK);
        gloss(rbox(0.012, 0.06, 0.2, 0.004, sx * 0.318, 0.47, -0.25, 0, -0.9), BLACK);
      }
    });
  })();

  /* ───────────────────────── the library: walnut shelving, books, records, compact discs ───────────────────────── */
  function book(th, hh, dd, c, lying) {                 // its spine looks along +z; pages show on the other edges
    const g = lying ? new T.BoxGeometry(hh, th, dd) : new T.BoxGeometry(th, hh, dd), uv = g.attributes.uv;
    const u0 = c / BK_N, u1 = (c + 1) / BK_N, vb = 1 - BK_CH / BK_H, page = BK_PAD * 0.5 / BK_H;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      if (i >= 16 && i < 20) { if (lying) uv.setXY(i, lerp(u0, u1, 1 - v), lerp(vb, 1, u)); else uv.setXY(i, lerp(u0, u1, u), lerp(vb, 1, v)); }
      else if (lying ? (i >= 8 && i < 16) : i < 8) uv.setXY(i, lerp(u0, u1, 0.5), lerp(vb, 1, 0.155));
      else uv.setXY(i, 0.5, page);
    }
    return g;
  }
  function standBooks(rnd, xa, xb, y, zf, hmax, tall) {  // a run of books standing; runs of one height and one cloth are a series
    let x = xa;
    for (;;) {
      const n = 1 + ((rnd() * rnd() * 7) | 0), c0 = (rnd() * BK_N) | 0, series = rnd() < 0.35;
      const hh = Math.min(hmax, (tall ? 0.23 : 0.175) + rnd() * (tall ? 0.075 : 0.1)), th = 0.014 + rnd() * rnd() * 0.036, dd = 0.12 + rnd() * 0.07 + (tall ? 0.03 : 0), push = rnd() * 0.022;
      for (let k = 0; k < n; k++) {
        const t2 = series ? th : clamp(th * (0.7 + rnd() * 0.7), 0.012, 0.055), h2 = series ? hh : Math.min(hmax, hh * (0.93 + rnd() * 0.12));
        if (x + t2 > xb) return x;
        put(bookMat, mv(book(t2, h2, dd, series ? c0 : (c0 + k * 7) % BK_N), x + t2 / 2, y + h2 / 2, zf - 0.012 - push - dd / 2 - (series ? 0 : rnd() * 0.006)));
        x += t2 + 0.0007;
      }
    }
  }
  function leanBook(rnd, x, y, zf, hmax) {              // one more, fallen against the row to its left
    const th = 0.02 + rnd() * 0.02, hh = Math.min(hmax, 0.2 + rnd() * 0.06), dd = 0.15, a = 0.14 + rnd() * 0.12, g = book(th, hh, dd, (rnd() * BK_N) | 0);
    g.translate(th / 2, hh / 2, 0); g.rotateZ(a); g.translate(x + hh * Math.sin(a) + 0.0015, y, zf - 0.02 - dd / 2);
    put(bookMat, g);
    return x + hh * Math.sin(a) + th * Math.cos(a) + 0.004;
  }
  function flatStack(rnd, cx, y, zf, n, big) {           // books lying on each other, spines out; returns the height of the pile
    let yy = y;
    for (let k = 0; k < n; k++) {
      const th = 0.016 + rnd() * 0.03, len = (big ? 0.26 : 0.2) + rnd() * 0.05 - k * 0.006, dd = (big ? 0.2 : 0.14) + rnd() * 0.04;
      put(bookMat, mv(book(th, len, dd, (rnd() * BK_N) | 0, true), cx + (rnd() - 0.5) * 0.014, yy + th / 2, zf - 0.016 - dd / 2 - rnd() * 0.012, (rnd() - 0.5) * 0.16));
      yy += th;
    }
    return yy;
  }
  await slice();
  const CD_COL = [0xe9e4d8, 0xe9e4d8, 0xf1ecde, 0x141414, 0x141414, 0xd9662b, 0x1f6f6a, 0xb3261e, 0x22406a, 0xd9a62a, 0xe9e4d8, 0x2b2b2b, 0x7a3a5a, 0xdcd6c6, 0x141414, 0xe9e4d8];
  const CD = { t: 0.0104, h: 0.125, d: 0.142 };          // a jewel case
  function cdRow(rnd, xa, xb, y, zf) {                  // jewel cases standing, spines out
    let x = xa;
    while (x + CD.t < xb) {
      if (rnd() < 0.03) { x += 0.006 + rnd() * 0.01; continue; }
      gloss(mv(new T.BoxGeometry(CD.t - 0.0005, CD.h, CD.d), x + CD.t / 2, y + CD.h / 2, zf - 0.014 - CD.d / 2 - rnd() * 0.005), CD_COL[(rnd() * CD_COL.length) | 0]);
      x += CD.t;
    }
    return x;
  }
  function cdPile(rnd, cx, y, zf, n) {                  // and a pile of them lying flat
    for (let k = 0; k < n; k++) gloss(mv(new T.BoxGeometry(CD.d, CD.t - 0.0005, CD.h), cx + (rnd() - 0.5) * 0.008, y + CD.t / 2 + k * CD.t, zf - 0.02 - CD.h / 2 - rnd() * 0.008, (rnd() - 0.5) * 0.14), CD_COL[(rnd() * CD_COL.length) | 0]);
    return y + n * CD.t;
  }
  const LP_COLS = [0x1d3b45, 0xe9dfc8, 0xc8392b, 0x15120f, 0xe0a21b, 0x2f6b4e, 0x7a1f6a, 0xd8d2c4, 0x27557f, 0xe2571c, 0x3a2a22, 0xf1e8d4, 0x8c2f5a, 0x1f6f78, 0xe9dfc8, 0x15120f, 0xd8ceb8, 0x2a2a2a];
  function lpRow(rnd, xa, xb, y, zf, lean) {             // records on edge, packed; the last few fallen against the rest
    let x = xa;
    const end = xb - (lean ? 0.1 + lean * 0.01 : 0.003);
    while (x < end) {
      const w = rnd() < 0.05 ? 0.012 + rnd() * 0.012 : 0.0032 + rnd() * 0.003, hgt = 0.314 + (rnd() < 0.15 ? 0.004 : 0);
      matte(mv(new T.BoxGeometry(w, hgt, 0.314), x + w / 2, y + hgt / 2, zf - 0.008 - 0.157 - rnd() * 0.014), LP_COLS[(rnd() * LP_COLS.length) | 0]);
      x += w + 0.0006;
    }
    for (let k = 0; k < (lean || 0); k++) {
      const th = 0.15 + k * 0.014;
      matte(mv(new T.BoxGeometry(0.005, 0.314, 0.314), x + 0.004 + 0.157 * Math.sin(th) + k * 0.0075, y + 0.157 * Math.cos(th) + 0.0025, zf - 0.17 - rnd() * 0.01, 0, 0, th), LP_COLS[(rnd() * LP_COLS.length) | 0]);
    }
  }
  function coverPlane(cell, w, h) {                     // a printed cover from the sheet, lying in XZ, its top toward -z
    const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((cell % CV_C) + uv.getX(i)) / CV_C, 1 - (((cell / CV_C) | 0) + 1 - uv.getY(i)) / CV_R);
    g.rotateX(-Math.PI / 2);
    return g;
  }
  function sleeve(art, m) {                              // a record in its sleeve; m: where it is, its face looking along +z
    const prev = xf; xf = prev ? prev.clone().multiply(m) : m;
    matte(new T.BoxGeometry(0.315, 0.315, 0.004), 0xd8ceb8);
    put(coverMat, mv(coverPlane(art, 0.313, 0.313), 0, 0, 0.0023, 0, Math.PI / 2));
    xf = prev;
  }
  function cdCase(art, x, y, z, ry, open) {             // a jewel case lying flat, its booklet showing through the lid
    at(x, y, z, ry, () => {
      gloss(rbox(CD.d, CD.t * 0.55, CD.h, 0.001, 0, CD.t * 0.275, 0), 0x18181a);
      gloss(rbox(0.012, CD.t * 0.6, CD.h, 0.001, -CD.d / 2 + 0.006, CD.t * 0.3, 0), 0x0c0c0d);           // the hinge edge
      if (open) {                                        // the lid swung open beside it, the tray's hub showing where the disc was
        at(-CD.d / 2, CD.t * 0.5, 0, 0, () => {
          gloss(rbox(CD.d, 0.003, CD.h, 0.001, -CD.d / 2, 0.0015, 0), 0x2a2a2e);
          put(coverMat, mv(coverPlane(art, 0.12, 0.12), -CD.d / 2 + 0.004, 0.0033, 0));
        }, 0, 0.03);
        gloss(mv(cyl(0.0075, 0.0075, 0.003, 16), 0.006, CD.t * 0.55 + 0.0015, 0), 0x0c0c0d);
        gloss(mv(new T.RingGeometry(0.02, 0.058, 40), 0.006, CD.t * 0.55 + 0.0004, 0, 0, -Math.PI / 2), 0x101011);
      } else {
        put(coverMat, mv(coverPlane(art, 0.12, 0.12), 0.005, CD.t * 0.55 + 0.0006, 0));
        gloss(rbox(CD.d, 0.003, CD.h, 0.001, 0, CD.t * 0.55 + 0.0022, 0), 0x26262a);
        put(coverMat, mv(coverPlane(art, 0.12, 0.12), 0.005, CD.t * 0.55 + 0.004, 0));
      }
    });
  }
  // shelving, built in its own space: it runs along x from xs[0], stands against z = 0 and faces +z
  await slice();
  const SH = { D: 0.34, t: 0.022, base: 0.07, ys: [0.78, 1.12, 1.46, 1.8, 2.14], cap: 2.48 };
  function shelving(xs, lower, seed) {
    const D = SH.D, t = SH.t, L0 = xs[0], L1 = xs[xs.length - 1], rnd = mulberry(seed);
    xs.forEach((x) => wood(clamp(x - t / 2, L0, L1 - t), clamp(x - t / 2, L0, L1 - t) + t, 0, SH.cap, 0, D));
    wood(L0, L1, SH.base, SH.cap, 0, 0.008);
    matte(mv(new T.BoxGeometry(L1 - L0, SH.base, D - 0.04), (L0 + L1) / 2, SH.base / 2, (D - 0.04) / 2), 0x1a130e);          // the plinth, set back
    wood(L0, L1, SH.cap - t, SH.cap, 0, D + 0.004);
    wood(L0, L1, SH.cap, ROOM.yMax, 0, D - 0.012);                                                                       // closed up to the ceiling
    for (let c = 0; c < xs.length - 1; c++) {
      const xa = xs[c] + t / 2, xb = xs[c + 1] - t / 2, kind = lower[c];
      if (!kind) continue;
      SH.ys.forEach((y) => wood(xa, xb, y - t, y, 0.008, D - 0.004));
      wood(xa, xb, SH.base, SH.base + t, 0.008, D - 0.004);
      const y0 = SH.base + t, y1 = SH.ys[0] - t;
      if (kind === 'door') {                             // a pair of doors, a brass knob each
        const mid = (xa + xb) / 2;
        wood(xa + 0.002, mid - 0.0015, y0 + 0.002, y1 - 0.002, D - 0.024, D - 0.004);
        wood(mid + 0.0015, xb - 0.002, y0 + 0.002, y1 - 0.002, D - 0.024, D - 0.004);
        for (const sx of [-1, 1]) put(brassMat, mv(lathe([[0, 0], [0.005, 0], [0.004, 0.008], [0.009, 0.013], [0.01, 0.018], [0.007, 0.022], [0, 0.023]], 14), mid + sx * 0.03, 0.6, D - 0.004, 0, Math.PI / 2));
      } else {                                           // two rows of records
        const ym = y0 + (y1 - y0) / 2 + t / 2;
        wood(xa, xb, ym - t, ym, 0.008, D - 0.004);
        lpRow(rnd, xa + 0.004, xb, y0, D, rnd() < 0.5 ? 4 : 0);
        lpRow(rnd, xa + 0.004, xb, ym, D, rnd() < 0.6 ? 3 : 0);
      }
    }
    return rnd;
  }
  // small things for the shelves
  const vase = (x, y, z, s, col, shape) => (col === BRASS ? (g) => put(brassMat, g) : (g) => gloss(g, col))(mv(lathe((shape === 1
    ? [[0, 0], [0.03, 0], [0.05, 0.03], [0.055, 0.08], [0.035, 0.13], [0.016, 0.16], [0.016, 0.2], [0.022, 0.21], [0.018, 0.21], [0.012, 0.2], [0, 0.2]]
    : shape === 2 ? [[0, 0], [0.035, 0], [0.07, 0.02], [0.085, 0.05], [0.088, 0.062], [0.082, 0.062], [0.066, 0.024], [0.03, 0.01], [0, 0.01]]
      : [[0, 0], [0.032, 0], [0.04, 0.01], [0.044, 0.1], [0.04, 0.15], [0.03, 0.165], [0.026, 0.165], [0.034, 0.145], [0.036, 0.1], [0, 0.02]]).map((q) => [q[0] * s, q[1] * s]), 28), x, y, z));
  function photoFrame(x, y, z, ry, tone) {               // a small standing frame, leaning back on its strut
    at(x, y, z, ry, () => {
      at(0, 0, 0, 0, () => {
        put(brassMat, rbox(0.1, 0.13, 0.008, 0.002, 0, 0.065, 0));
        matte(rbox(0.082, 0.112, 0.002, 0, 0, 0.065, 0.0045), 0xe6dccb);
        matte(rbox(0.06, 0.085, 0.002, 0, 0, 0.068, 0.0052), tone);
      }, -0.2);
      matte(rbox(0.03, 0.1, 0.003, 0, 0, 0.048, -0.035, 0, 0.42), 0x2a1c12);
    });
  }
  const bookend = (x, y, z, dir) => { metal(rbox(0.003, 0.14, 0.1, 0.001, x, y + 0.07, z), 0x2a2a2c); metal(rbox(0.09, 0.002, 0.1, 0.0005, x - dir * 0.045, y + 0.001, z), 0x2a2a2c); };
  // one shelf, between xa and xb, filled by a recipe
  function stock(rnd, kind, xa, xb, y) {
    const D = SH.D, hm = 0.3, a = xa + 0.004, b = xb - 0.004;
    if (kind === 'books') { const x = standBooks(rnd, a, b - 0.09, y, D, hm); if (rnd() < 0.7) leanBook(rnd, x, y, D, 0.26); }
    else if (kind === 'full') standBooks(rnd, a, b, y, D, hm);
    else if (kind === 'tall') { const x = standBooks(rnd, a, b - 0.12, y, D, hm, true); leanBook(rnd, x, y, D, 0.29); }
    else if (kind === 'stackL') { const top = flatStack(rnd, a + 0.14, y, D, 4 + ((rnd() * 3) | 0), true); vase(a + 0.13, top, D - 0.14, 0.7, 0x2b2622, 2); standBooks(rnd, a + 0.3, b, y, D, hm); }
    else if (kind === 'stackR') { const x = standBooks(rnd, a, b - 0.3, y, D, hm); bookend(x + 0.003, y, D - 0.1, -1); const top = flatStack(rnd, b - 0.14, y, D, 3 + ((rnd() * 3) | 0), true); if (rnd() < 0.5) put(brassMat, mv(new T.SphereGeometry(0.028, 20, 14), b - 0.14, top + 0.028, D - 0.13)); }
    else if (kind === 'vase') { const x = standBooks(rnd, a, b - 0.24, y, D, hm); bookend(x + 0.003, y, D - 0.1, -1); vase(b - 0.1, y, D - 0.15, 1.1, 0xc9b99a, 0); }
    else if (kind === 'vaseL') { vase(a + 0.09, y, D - 0.15, 1.15, 0x8a3a1c, 1); standBooks(rnd, a + 0.2, b, y, D, hm); }
    else if (kind === 'frame') { const x = standBooks(rnd, a, b - 0.2, y, D, hm); leanBook(rnd, x, y, D, 0.25); photoFrame(b - 0.07, y, D - 0.1, -0.25, 0x6a5a4a); }
    else if (kind === 'cds') {                           // two tiers of compact discs, a pile on top where the second tier stops
      cdRow(rnd, a, b, y, D);
      const xe = cdRow(rnd, a, a + (b - a) * (0.45 + rnd() * 0.25), y + CD.h, D);
      cdPile(rnd, Math.min(b - 0.075, xe + 0.085), y + CD.h, D, 3 + ((rnd() * 5) | 0));
    } else if (kind === 'cdsBooks') {
      const xm = a + (b - a) * 0.5; cdRow(rnd, a, xm, y, D); cdRow(rnd, a, xm - 0.06, y + CD.h, D);
      standBooks(rnd, xm + 0.004, b, y, D, hm);
    } else if (kind === 'boxes') {                       // archive boxes and a short run of books
      for (let k = 0; k < 2; k++) { matte(rbox(0.11, 0.26, 0.27, 0.003, a + 0.06 + k * 0.116, y + 0.13, D - 0.15), k ? 0x4a3c2c : 0x5a4a36); matte(rbox(0.05, 0.03, 0.002, 0, a + 0.06 + k * 0.116, y + 0.1, D - 0.014), 0xd8ceb8); }
      standBooks(rnd, a + 0.25, b, y, D, hm);
    }
  }
  // back wall, right of the window: two bays, the first one where the phone looks
  await slice();
  const BAY = { x0: 0.52, x1: 1.46 };
  at(BAY.x0, 0, ROOM.zBack, 0, () => {
    const xs = [0, 0.47, 0.94], rnd = shelving(xs, ['door', 'door'], 91), t = SH.t;
    const plan = [['', 'tall'], ['cds', 'books'], ['books', 'cdsBooks'], ['stackR', 'full'], ['full', 'vaseL']];
    plan.forEach((row, r) => row.forEach((kind, c) => { if (kind) stock(rnd, kind, xs[c] + t / 2, xs[c + 1] - t / 2, SH.ys[r]); }));
  });
  // right wall, corner to front: the corner bay is blind behind the other unit
  await slice();
  at(ROOM.xMax, 0, ROOM.zBack, -Math.PI / 2, () => {
    const xs = [0, 0.34, 1.08, 1.82, 2.56, 3.3], rnd = shelving(xs, [null, 'door', 'lp', 'lp', 'door'], 93), t = SH.t;
    const plan = [[null, 'tall', 'stackL', '', 'boxes'], [null, 'books', 'full', 'vase', 'books'], [null, 'full', 'frame', 'books', 'cds'], [null, 'vaseL', 'books', 'stackR', 'full'], [null, 'boxes', 'full', 'books', '']];
    plan.forEach((row, r) => row.forEach((kind, c) => { if (kind) stock(rnd, kind, xs[c] + t / 2, xs[c + 1] - t / 2, SH.ys[r]); }));
    // a globe at eye level, on its own shelf
    at((xs[3] + xs[4]) / 2, SH.ys[0], SH.D - 0.16, 0.5, () => {
      put(furnMat, lathe([[0, 0], [0.07, 0], [0.07, 0.012], [0.032, 0.028], [0.011, 0.05], [0.009, 0.09]], 28));
      const ring = new T.TorusGeometry(0.114, 0.0034, 8, 56, Math.PI); ring.rotateZ(0.41 + Math.PI / 2);
      put(brassMat, mv(ring, 0, 0.2, 0));
      const globeMat = M({ map: globeTex, roughness: 0.36 }); envMats.push(globeMat);
      const ball = new T.Mesh(new T.SphereGeometry(0.105, 48, 32), globeMat); ball.position.y = 0.2; ball.rotation.set(0, 2.2, 0.41, 'YZX');
      addMesh(ball).castShadow = true;
    });
    flatStack(rnd, xs[3] + 0.14, SH.ys[0], SH.D, 3, true);
  });

  /* ───────────────────────── the sideboard under the window, and the hi-fi on it ───────────────────────── */
  await slice();
  const SB = { x0: -1.72, x1: 0.46, z0: ROOM.zBack + 0.012, D: 0.46, y0: 0.2, top: 0.78 };
  // The ICM (3.4.4; eva02's until then), International Cube Machines' personal computer, in the iCube's place: a system unit with
  // two disk drives and the monitor on it, as the first of its kind stood on a desk in 1981, in their real sizes (the
  // unit 50.8 cm across and 14 high, the monitor 38 by 28). Its tube is a 12-inch one, so the iCube's screen is on it at
  // k of its size. The sideboard is 46 cm deep and such a unit 40.6: it is drawn 2 cm less deep, turned 10° toward the
  // room where the iCube is turned 33°, the books beside it moved 5 cm along; its keyboard, 20 cm more, has no room.
  // The monitor stands mx to the right of the unit's middle, which brings its screen near where the iCube's is: with a
  // puzzle in hand the machine is at the frame's left edge, and its screen should be inside it.
  // The iCube (until 3.4.3) is still built in below: ICM = null brings it back.
  const ICM = { x: -0.772, y: SB.top, z: SB.z0 + 0.236, ry: 10 * Math.PI / 180, k: 0.845, mx: 0.055 };
  (function buildSideboard() {
    const rnd = mulberry(61), L = SB.x1 - SB.x0, D = SB.D, y0 = SB.y0, y1 = SB.top, t = 0.02, X = [0, 0.73, 1.46, L];
    at(SB.x0, 0, SB.z0, 0, () => {
      wood(-0.006, L + 0.006, y1 - 0.024, y1, 0, D + 0.008);
      wood(0, L, y0, y0 + t, 0, D);
      wood(0, L, y0 + t, y1 - 0.024, 0, 0.008);
      X.forEach((x) => { const a = clamp(x - t / 2, 0, L - t); wood(a, a + t, y0 + t, y1 - 0.024, 0.008, D); });
      // two sliding doors, one running behind the other, a round finger pull in each
      wood(0.022, 0.75, y0 + t + 0.003, y1 - 0.027, D - 0.02, D - 0.004);
      wood(0.73, 1.45, y0 + t + 0.003, y1 - 0.027, D - 0.038, D - 0.022);
      for (const [px, pz] of [[0.68, D - 0.004], [0.8, D - 0.022]]) {
        gloss(mv(cyl(0.017, 0.017, 0.002, 24), px, 0.5, pz + 0.0004, 0, Math.PI / 2), 0x120c08);
        put(brassMat, mv(new T.TorusGeometry(0.018, 0.0022, 8, 28), px, 0.5, pz + 0.001));
      }
      // the open bay: records, a few fallen over, a box of 45s
      lpRow(rnd, X[2] + t / 2 + 0.004, X[2] + 0.49, y0 + t, D - 0.02, 0);
      matte(rbox(0.19, 0.19, 0.2, 0.003, L - 0.115, y0 + t + 0.095, D - 0.16), 0x5a3c26);
      for (let k = 0; k < 34; k++) matte(mv(new T.BoxGeometry(0.0034, 0.18, 0.18), L - 0.2 + 0.012 + k * 0.0047, y0 + t + 0.1 + (k % 5 === 2 ? 0.006 : 0), D - 0.16), LP_COLS[(rnd() * LP_COLS.length) | 0]);
      // legs: turned, tapered, a brass ferrule at the foot; a rail between them front and back
      for (const lx of [0.09, L / 2, L - 0.09]) for (const lz of [0.06, D - 0.06]) {
        put(furnMat, mv(cyl(0.022, 0.013, y0 - 0.03, 14), lx, 0.03 + (y0 - 0.03) / 2, lz));
        put(brassMat, mv(cyl(0.0135, 0.012, 0.03, 14), lx, 0.015, lz));
      }
      for (const lz of [0.06, D - 0.06]) wood(0.09, L - 0.09, y0 - 0.045, y0 - 0.005, lz - 0.009, lz + 0.009);
    });
  })();
  await slice();
  const acrylMat = M({ color: 0x40362c, roughness: 0.22, transparent: true, opacity: 0.16, depthWrite: false });
  acrylMat.userData.envK = 0.8; envMats.push(acrylMat);
  const recordMat = M({ map: recordTex, roughness: 0.32 }); recordMat.userData.envK = 1.2; envMats.push(recordMat);
  let vinyl = null;
  const TT = { x: -0.24, y: SB.top, z: SB.z0 + 0.25 };
  (function buildHifi() {
    // the turntable: a walnut plinth, a black deck, the platter turning under a smoked lid
    at(TT.x, TT.y, TT.z, 0, () => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) gloss(mv(cyl(0.02, 0.022, 0.012, 14), sx * 0.185, 0.006, sz * 0.145), BLACK);
      put(furnMat, boxWU(-0.225, 0.225, 0.012, 0.052, -0.18, 0.18, 0.8, 0.8, 0.004));
      gloss(rbox(0.444, 0.008, 0.354, 0.003, 0, 0.055, 0), 0x1a1a1c);
      const PX = -0.045, PY = 0.059;
      metal(mv(lathe([[0, 0], [0.153, 0], [0.153, 0.016], [0.15, 0.02], [0, 0.02]], 56), PX, PY, 0), ALU);
      matte(mv(cyl(0.147, 0.147, 0.003, 48), PX, PY + 0.0215, 0), 0x0f0f10);
      const rg = new T.CircleGeometry(0.151, 72); rg.rotateX(-Math.PI / 2);
      vinyl = new T.Mesh(rg, recordMat); vinyl.position.set(PX, PY + 0.0245, 0); addMesh(vinyl);
      metal(mv(cyl(0.0035, 0.0035, 0.014, 10), PX, PY + 0.03, 0), ALU);
      // tonearm: its pivot at the back right, the arm reaching the record's outer tracks, a counterweight behind
      const piv = V3(0.168, PY + 0.05, -0.105), tip = V3(0.035, PY + 0.034, 0.09), back = piv.clone().addScaledVector(V3().subVectors(piv, tip).normalize(), 0.062);
      metal(mv(cyl(0.024, 0.026, 0.012, 20), piv.x, PY + 0.006, piv.z), ALU);
      metal(mv(cyl(0.008, 0.008, 0.04, 12), piv.x, PY + 0.03, piv.z), ALU);
      metal(mv(cyl(0.013, 0.013, 0.014, 16), piv.x, piv.y, piv.z), 0x2a2a2c);
      metal(rod(tip, piv, 0.0036), ALU); metal(rod(piv, back, 0.004), ALU);
      metal(rod(back.clone().lerp(piv, 0.55), back, 0.014, 0.014, 18), 0x3a3a3e);
      gloss(rbox(0.018, 0.007, 0.03, 0.002, tip.x - 0.004, tip.y - 0.002, tip.z + 0.008, -0.62), BLACK);                  // headshell and cartridge
      gloss(rbox(0.012, 0.012, 0.016, 0.002, tip.x - 0.006, tip.y - 0.011, tip.z + 0.012, -0.62), 0x8a2a1c);
      metal(mv(cyl(0.004, 0.004, 0.03, 8), 0.2, PY + 0.02, -0.02), ALU); gloss(rbox(0.03, 0.006, 0.008, 0.002, 0.2, PY + 0.036, -0.02), BLACK);     // the arm rest
      for (let k = 0; k < 2; k++) gloss(rbox(0.03, 0.006, 0.018, 0.002, -0.19 + k * 0.036, PY + 0.003, 0.152), k ? 0x2c2c2e : 0x3a3a3c);                // start/stop, 33/45
      gloss(rbox(0.012, 0.004, 0.09, 0.001, 0.196, PY + 0.001, 0.105), 0x0a0a0a); metal(rbox(0.02, 0.01, 0.012, 0.002, 0.196, PY + 0.006, 0.09), ALU);   // pitch slider
      gloss(mv(new T.SphereGeometry(0.003, 8, 6), -0.205, PY + 0.003, 0.11), 0xff5a2a);
      // the lid: five sheets of smoked acrylic
      const lid = mergeGeometries([rbox(0.444, 0.003, 0.354, 0, 0, 0.09, 0), rbox(0.444, 0.09, 0.003, 0, 0, 0.045, 0.1755), rbox(0.444, 0.09, 0.003, 0, 0, 0.045, -0.1755),
        rbox(0.003, 0.09, 0.354, 0, 0.2205, 0.045, 0), rbox(0.003, 0.09, 0.354, 0, -0.2205, 0.045, 0)]);
      const lm = new T.Mesh(lid, acrylMat); lm.position.y = PY; lm.castShadow = false; addMesh(lm); lm.receiveShadow = false;
      for (const sx of [-1, 1]) gloss(rbox(0.03, 0.02, 0.012, 0.002, sx * 0.15, PY + 0.012, -0.183), BLACK);              // hinges
    });
    // amplifier, the CD player on top of it
    at(0.235, SB.top, SB.z0 + 0.22, 0, () => {
      const unit = (w, h, d, y0, mat) => {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) gloss(mv(cyl(0.016, 0.018, 0.012, 12), sx * (w / 2 - 0.04), y0 + 0.006, sz * (d / 2 - 0.04)), BLACK);
        gloss(rbox(w, h, d, 0.004, 0, y0 + 0.012 + h / 2, 0), 0x151516);
        put(mat, mv(new T.PlaneGeometry(w - 0.008, h - 0.008), 0, y0 + 0.012 + h / 2, d / 2 + 0.0006));
        for (let k = 0; k < 12; k++) matte(rbox(0.16, 0.0006, 0.004, 0, -0.08, y0 + 0.012 + h + 0.0002, -d / 2 + 0.05 + k * 0.012), 0x050505);       // vents
        return y0 + 0.012 + h;
      };
      const y1 = unit(0.43, 0.11, 0.3, 0, ampMat);
      const ky = 0.012 + 0.11 * 0.5, kx = (444 / 512 - 0.5) * 0.422;
      metal(mv(cyl(0.023, 0.024, 0.02, 32), kx, ky, 0.15 + 0.01, 0, Math.PI / 2), 0x38383c);                                 // the volume knob
      matte(rbox(0.002, 0.012, 0.001, 0, kx - 0.008, ky + 0.012, 0.1705, 0, 0, 0.6), 0xe6e2d8);
      const y2 = unit(0.43, 0.085, 0.28, y1, cdpMat);
      cdCase(6, -0.08, y2, 0.02, 0.35); cdCase(1, -0.075, y2 + CD.t, 0.025, 0.1);
      matte(rbox(0.05, 0.016, 0.16, 0.006, 0.12, y2 + 0.008, 0.02, -0.3), 0x1c1c1e);                                         // its remote
      for (let k = 0; k < 8; k++) gloss(rbox(0.008, 0.002, 0.008, 0.001, 0.12 + ((k % 2) - 0.5) * 0.016, y2 + 0.0165, 0.02 - 0.05 + ((k / 2) | 0) * 0.02, -0.3), k === 0 ? 0xb3261e : 0x8a877e);
    });
    // a pair of small speakers: walnut boxes, black cloth grilles
    const speaker = (x, y, z, ry) => at(x, y, z, ry, () => {
      put(furnMat, boxWU(-0.1, 0.1, 0, 0.3, -0.11, 0.1, 0.8, 0.8, 0.005));
      matte(rbox(0.184, 0.284, 0.014, 0.006, 0, 0.15, 0.104), 0x0e0d0c);
      matte(mv(cyl(0.052, 0.052, 0.004, 28), 0, 0.105, 0.1105, 0, Math.PI / 2), 0x121110);
      matte(mv(cyl(0.02, 0.02, 0.004, 20), 0, 0.225, 0.1105, 0, Math.PI / 2), 0x121110);
      put(brassMat, rbox(0.022, 0.006, 0.002, 0.0005, 0, 0.022, 0.1115));
    });
    speaker(SB.x0 + 0.17, SB.top, SB.z0 + 0.2, 0.22);
    // between the speaker and the iCube: three big books lying, a brass bowl on them
    const bkX = SB.x0 + (ICM ? 0.47 : 0.52);             // (the ICM is wider than the iCube)
    const st = flatStack(mulberry(41), bkX, SB.top, SB.z0 + 0.36, 3, true);
    vase(bkX, st, SB.z0 + 0.2, 0.9, BRASS, 2);
    speaker(BAY.x0 + 0.13, SH.ys[0], ROOM.zBack + 0.16, -0.12);
    // by the second speaker: a pile of discs, a photograph
    cdPile(mulberry(9), BAY.x0 + 0.33, SH.ys[0], ROOM.zBack + SH.D, 11);
    photoFrame(BAY.x0 + 0.4, SH.ys[0], ROOM.zBack + 0.1, -0.3, 0x5a4a3c);
    // two sleeves on the floor, leaning on the sideboard where the records are
    sleeve(0, M4(SB.x1 - 0.5, 0.1515, SB.z0 + SB.D + 0.0215, 0, -0.3));
    sleeve(3, M4(SB.x1 - 0.41, 0.1515, SB.z0 + SB.D + 0.0295, 0, -0.3));
  })();

  /* ───────────────────────── the arc lamp over the chair, and the iCube on the sideboard ───────────────────────── */
  await slice();
  const ARC = { x: 1.24, z: -1.13, gx: 0.64, gy: 1.66, gz: -1.3, R: 0.16 };
  // The iCube, in Bondi blue: translucent, so its insides show through the back. It stands on the
  // sideboard under the window, to the left of a puzzle in hand, turned 33° toward the middle of the room: past
  // square to the camera, so the camera sees its face nearly full and a little of the blue shell behind its left side.
  // Its screen carries the top scores, as an arcade machine's do: amber dots on black. Turned so, it is deeper than
  // the sideboard by a hair: its back stands just clear of the wall, and one front corner over the edge by a centimetre.
  // Its right front corner swings toward the turntable; it stands far enough left to keep 4 cm from the lid.
  const ICUBE = { x: -0.78, y: SB.top, z: SB.z0 + 0.2, ry: 33 * Math.PI / 180 };
  const lampGlass = (stops) => {
    const m = M({ color: 0x200a02, roughness: 0.2, side: T.DoubleSide, emissive: new T.Color(1, 1, 1), emissiveMap: glassTex(stops), emissiveIntensity: 2 });
    m.userData.envK = 0.7; envMats.push(m);
    m.onBeforeCompile = (sh) => {                         // lit glass is brightest where it faces you and deepens toward its edge
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= mix(0.3, 1.0, pow(abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.4));');
    };
    return m;
  };
  const globeMat = lampGlass([[0, '#a82e03'], [0.3, '#d23c04'], [0.62, '#f04a06'], [0.86, '#ff5e10'], [1, '#ff8a30']]);
  const bulbMat = new T.MeshBasicMaterial({ color: new T.Color(5, 3.2, 1.5) });
  const lampMats = [globeMat];
  (function buildLamps() {
    const dx = ARC.gx - ARC.x, dz = ARC.gz - ARC.z, reach = Math.hypot(dx, dz), R = ARC.R;
    at(ARC.x, 0, ARC.z, Math.atan2(-dz, dx), () => {
      metal(lathe([[0, 0], [0.16, 0], [0.166, 0.008], [0.16, 0.022], [0.12, 0.04], [0.05, 0.052], [0.02, 0.056], [0.018, 0.09], [0, 0.09]], 48), CHROME);
      const top = ARC.gy + R + 0.05;
      const curve = new T.CatmullRomCurve3([[0, 0.06], [-0.03, 0.6], [-0.035, 1.2], [0.05, 1.7], [0.25, 1.99], [0.47, 2.03], [reach - 0.04, 1.96], [reach, top]].map((q) => V3(q[0], q[1], 0)), false, 'catmullrom', 0.5);
      metal(new T.TubeGeometry(curve, 96, 0.0105, 12), CHROME);
      metal(mv(cyl(0.014, 0.014, 0.05, 12), -0.033, 0.92, 0), CHROME);                               // the sleeve where the arc telescopes
      gloss(mv(lathe([[0, 0.05], [0.012, 0.05], [0.014, 0.03], [0.04, 0.012], [0.046, 0], [0.044, -0.012], [0, -0.012]], 24), reach, ARC.gy + R, 0), BLACK);
      // the globe: orange glass, open underneath, lit from inside
      const phi0 = 0.2, phi1 = 2.22, prof = [];
      for (let k = 0; k <= 30; k++) { const p = lerp(phi0, phi1, k / 30); prof.push([R * Math.sin(p), R * Math.cos(p)]); }
      prof.push([R * Math.sin(phi1) - 0.004, R * Math.cos(phi1) - 0.002]);
      const globe = new T.Mesh(lathe(prof, 56), globeMat); globe.position.set(reach, ARC.gy, 0); addMesh(globe);
      const open = new T.Mesh(new T.CircleGeometry(R * Math.sin(phi1) - 0.006, 40), bulbMat); open.rotation.x = Math.PI / 2; open.position.set(reach, ARC.gy + R * Math.cos(phi1) + 0.012, 0); addMesh(open);
      // its cord, down the stem and off to the wall
      matte(new T.TubeGeometry(new T.CatmullRomCurve3([V3(0.1, 0.02, 0.02), V3(0.2, 0.004, 0.1), V3(0.24, 0.004, 0.3), V3(0.1, 0.004, 0.42)]), 24, 0.003, 5), BLACK);
    });
  })();

  // The iCube, in Bondi blue, laid out as its plastics are. A hood of frosted ice over the face and the front of
  // the top, with the screen in it. A skirt of the same ice all the way round the
  // bottom, carrying the speakers, the CD tray and the power button at the front and a door on the right side. And
  // between them the blue, translucent, over the sides and the round back, the tube and its cage showing through.
  // From the side it is a rounded wedge: the face leans back a little, the top runs back almost level and then falls
  // in one long curve to a back that is deepest low down, and the line between the blue and the skirt climbs from
  // the face to the back. From above, the sides draw in toward the back. On the fall of the back: three vents, and
  // the handle.
  await slice();
  const bondiMat = M({ color: 0x0480a2, roughness: 0.16, transparent: true, opacity: 0.74, side: T.DoubleSide, depthWrite: false, emissive: new T.Color(0, 0.045, 0.06) });
  const bondiRimMat = M({ color: 0x3fb0ac, roughness: 0.2, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false, emissive: new T.Color(0.02, 0.07, 0.07) });   // the blue's front edge, greener where the plastic is thick
  const iceMat = M({ color: 0xcbd4d8, roughness: 0.34, transparent: true, opacity: 0.9, side: T.DoubleSide });
  // the tube's glass: only what it reflects, the room, added over the screen (black adds nothing of its own). It
  // reflects the room as it was caught, lamps and all, and not each light on its own, which only made pin-pricks: its
  // glare is the arc lamp's orange globe, which its curve brings onto it (see the tube). Its room is set once the
  // room has been caught (see captureGlass).
  const crtGlassMat = new T.MeshBasicMaterial({ color: 0x000000, combine: T.AddOperation, reflectivity: 0.3, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  bondiMat.userData.envK = 1.1; bondiRimMat.userData.envK = 1; iceMat.userData.envK = 0.9;
  envMats.push(bondiMat, bondiRimMat, iceMat);
  // The screen keeps the top five as an arcade machine does, in its own coarse pixels (160 × 120) and in one colour,
  // yellow on black, with a tube's glow and its lines. At the top, the game's mark: a cube's face of 3 × 3 squares of
  // 9 × 9 pixels, filled or drawn as an outline. It stands two turns from solved (the middle row and the middle
  // column turned); close up it solves itself, a turn at a time, until every square is filled: each turn empties its
  // line, then fills it again a square at a time, so the line is seen to move. Beside it THE CUBES, TOP 10, PLAYERS. Under them the
  // five, the first one lit up, dark letters on a yellow bar. Until there is a stopwatch to beat them, the five are
  // the machine's own, as on any arcade.
  // The app and the labs but the amber one: the screen's ink is charcoal and its ground cream paper (the stylesheet's --mac-ink and --mac-paper)
  const CRT = MAC ? { w: 160, h: 120, px: 8, ink: '#2a2b2f', off: '#ebe4d1' } : { w: 160, h: 120, px: 8, ink: '#ffcf3d', off: '#070604' };
  // the page's own pixel letters (keys, cards, the version): the screen's ink; dressed as the app is, the paper, darkened to ink
  // by the stylesheet wherever they sit on paper, so one drawing serves both ways round
  const PIX = MAC ? CRT.off : CRT.ink;
  // Each puzzle has its own five, the world's (see "one five for everybody"), else kept on the device (a lab starts
  // from the machine's own every time). Until there are solves to beat them, the five are the machine's own, as on
  // any arcade.
  const two = (v) => String(v).padStart(2, '0');
  // A time in the table is kept as hours, minutes, seconds and hundredths (02:34:48.00), up to 99 hours; a place
  // nobody has taken yet is --:--:-- ---, and any time beats it.
  const LAST = 99 * 3600 + 59 * 60 + 59.99;             // the clock's last: 99:59:59
  // Rush's board (Marcos, 7 Dec: "Rush mode has to have global top 10, only difference it doesn't count seconds"): its
  // rows are points, the more the better, kept as P and the figure ('P345'). Whatever orders rows reads one as its
  // points below nothing (-345), so that the most come first as the fastest times do, and any beats an empty place.
  const isPts = (str) => /^P\d+$/.test(str);
  // Easy Mode's board (eva01; Marcos, 17 Dec: "the leaderboard is how far and how less time it took. Of course more
  // stages even with more time has a better rating"): a row is the stages made and the time, 'E30 00:12:34.56'. Read
  // for order as the stages first, the most best, and then the time, the least best.
  const isEasy = (str) => /^E\d\d \d\d:\d\d:\d\d\.\d\d$/.test(str);
  const easyRow = (st, sec) => 'E' + two(Math.max(0, Math.min(99, Math.floor(st)))) + ' ' + tableTime(sec);
  const tableSec = (str) => { if (isPts(str)) return -str.slice(1); if (isEasy(str)) return (100 - +str.slice(1, 3)) * 1e6 + tableSec(str.slice(4)); const m = /^(\d\d):(\d\d):(\d\d)\.(\d\d)$/.exec(str); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 100 : Infinity; };
  const tableTime = (sec) => { const cs = Math.round(Math.min(LAST, Math.max(0, sec)) * 100), s = Math.floor(cs / 100); return two(Math.floor(s / 3600)) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60) + '.' + two(cs % 100); };
  // What a time shows: hours (one figure), minutes, seconds and hundredths, 0:00:45:07, ten letters (TIME_W), up to
  // 9:59:59:99. The hundredths round as the table's do, so a clock that stops reads what its row will. A place nobody
  // has taken shows -:--:--:--; in the fives it is still kept as EMPTY.
  const SHOWN_LAST = 9 * 3600 + 59 * 60 + 59.99, TIME_W = 10;
  const hms = (sec) => { const cs = Math.round(Math.min(SHOWN_LAST, Math.max(0, sec)) * 100), s = Math.floor(cs / 100); return Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60) + ':' + two(cs % 100); };
  const EMPTY = ['--:--:--', '---'];
  // (Rush's: the points and PTS, as wide as a time, 345 PTS; an empty place --- PTS)
  const shownTime = (str, key) => {
    if (isPts(str)) return (str.slice(1) + ' PTS').padStart(TIME_W);
    if (isEasy(str)) {                                   // (Easy's: the stages, then the time, 30 12:34, or 30 1:02:03 past the hour)
      const t = Math.floor(tableSec(str.slice(4))), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60;
      return (String(+str.slice(1, 3)) + ' ' + (h ? h + ':' + two(m) : String(m)) + ':' + two(t % 60)).padStart(TIME_W);
    }
    if (str === EMPTY[0]) return key === 'rush' ? '--- PTS'.padStart(TIME_W) : key === 'easy' ? '-- --:--'.padStart(TIME_W) : '-:--:--:--';
    const sec = tableSec(str); return Number.isFinite(sec) ? hms(sec) : str;
  };
  const BOARD_NAME = { axis: 'AXIS', cube3: '3X3', cube2: '2X2', mirror: 'MIRROR', skewb: 'SKEWB', ghost: 'GHOST', crazy: 'CRAZY', sq1: 'SQ-1', puppet: 'PUPPET', cube4: '4X4', rush: 'RUSH', ...(EASY ? { easy: 'EASY' } : {}) };
  // a row to and from the scores route, which keeps a puzzle's time in hundredths (cs) and Rush's points (pts); Easy's
  // as one number, the stages short of 100 and then the hundredths, (100 - 30) * 1e8 + 123456, so that the least is best
  // (the route takes it once Easy Mode leaves the lab: a lab sends nothing)
  const fromWorld = (key, v) => (key === 'rush' ? 'P' + v : key === 'easy' ? easyRow(100 - Math.floor(v / 1e8), (v % 1e8) / 100) : tableTime(v / 100));
  const toWorld = (key, str) => (key === 'rush' ? { pts: +str.slice(1) } : key === 'easy' && isEasy(str) ? { cs: (100 - +str.slice(1, 3)) * 1e8 + Math.round(tableSec(str.slice(4)) * 100) } : { cs: Math.round(tableSec(str) * 100) });
  const worldV = (u) => (u.key === 'rush' ? u.pts : u.cs);
  // what a device's five shows before the world's come in, offline, or in a lab
  const START = { cube3: [['02:34:48.37', 'MAC']], cube2: [['00:14:56.41', 'MAC'], ['00:24:03.19', 'MAC']] };
  const STORE = 'axis-cube-top5-v3';                     // the kept fives before hours were kept are left behind: the world's come back in their place
  // The top ten: two pages of five, on every puzzle, empty places and all, so every table scrolls the same way
  const PAGE = 5, MOST = 10;
  const padRows = (rows) => {
    const out = rows.filter((e) => e[0] !== EMPTY[0]).slice(0, MOST).map((e) => e.slice());
    while (out.length < MOST) out.push(EMPTY.slice());
    return out;
  };
  const BOARDS = {};
  for (const key of Object.keys(BOARD_NAME)) BOARDS[key] = padRows(START[key] || []);
  if (!LAB) {
    try {
      const kept = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (kept && typeof kept === 'object') for (const key of Object.keys(BOARDS)) {
        const rows = kept[key], ok = (e) => Array.isArray(e) && (((key === 'rush' ? isPts(e[0]) : key === 'easy' ? isEasy(e[0]) : /^\d\d:\d\d:\d\d\.\d\d$/.test(e[0])) && /^[A-Z]{1,3}$/.test(e[1])) || (e[0] === EMPTY[0] && e[1] === EMPTY[1]));
        if (Array.isArray(rows) && rows.length >= PAGE && rows.length <= MOST && rows.every(ok)) BOARDS[key] = padRows(rows);
      }
    } catch { /* nothing kept, or no storage: the fives as they start */ }
  }
  const keepBoards = () => { if (!LAB) try { localStorage.setItem(STORE, JSON.stringify(BOARDS)); } catch { /* no storage: kept until the page closes */ } };
  let shownKey = 'cube3';                                // the five on the screen: the puzzle in hand's, else the last one held
  // A new entry in a five (see "a new entry"). While its initials are typed it is not in the table yet: it floats over
  // the blurred iCube, with the keyboard. Once kept, it takes its place and its row stays lit; until then the first row is.
  // A time too slow for the top ten (lose, 3.0.5) goes in just the same, YOU LOSE over it: its row lands under the
  // tenth, lit, its place in the world's (place, from the scores route) where the rank would be, -- until it comes.
  const lab = { on: false, placing: false, done: false, key: 'cube3', rank: -1, time: '', letters: '', mine: -1, blink: true, blinkT: 0, merge: -1, lose: false, place: 0, tag: '' };
  // One five for everybody. Given the scores route (opts.scores; lib/axis-cube/scores.ts), the fives are the world's:
  // fetched as the app opens and each time the screen does (Marcos's among them, as entries like anyone's), and an entry
  // is sent as it goes in, the fives coming back as they are now. Offline, or with no database behind the route,
  // they are the device's, as before, and an entry made then is sent the next time the fives are fetched. A lab
  // never sends one.
  const SCORES = (!LAB && opts && opts.scores) || '';
  const UNSENT = 'axis-cube-unsent';
  let boardsLate = null;                                 // fives that came back while an entry was going in: put up after it
  const rowOk = (e) => Array.isArray(e) && Number.isInteger(e[0]) && typeof e[1] === 'string' && /^[A-Z]{1,3}$/.test(e[1]);
  function putBoards(boards) {
    if (lab.on) { boardsLate = boards; return; }
    for (const key of Object.keys(BOARDS)) {
      const theirs = Array.isArray(boards[key]) ? boards[key].filter(rowOk).map((e) => [fromWorld(key, e[0]), e[1]]) : [];
      // and this device's own entries not sent yet: they show until they are (and are sent the next time it can)
      const mine = unsent().filter((u) => u && u.key === key && Number.isInteger(worldV(u)) && typeof u.ini === 'string').map((u) => [fromWorld(key, worldV(u)), u.ini]);
      const all = theirs.concat(mine).sort((a, b) => tableSec(a[0]) - tableSec(b[0]));   // the world's as they are: a time beaten out of them is gone
      BOARDS[key] = padRows(all);
    }
    if (lab.done) {
      const i = BOARDS[lab.key].findIndex((e) => e[0] === lab.time && e[1] === lab.letters);
      if (i >= 0) lab.lose = false;                    // a time out of the ten that the world's ten has after all: its row is there
      lab.mine = lab.lose ? MOST : i;
    }
    keepBoards(); redrawScreen();
  }
  const putLateBoards = () => { if (boardsLate && !lab.on) { const b = boardsLate; boardsLate = null; putBoards(b); } };
  // The entries this device still has to send (3.0.8): each is written here the moment its initials are in, before
  // anything is asked of the network, and taken off only once the server has answered for it; so an app closed, or a
  // phone gone offline, right after YES loses nothing. Each carries a tag of its own, which the server keeps it under:
  // one sent twice (its answer lost on the way) is still one entry. A phone that keeps nothing holds the list in memory.
  let memUnsent = null;
  const unsent = () => { if (memUnsent) return memUnsent.slice(); try { const u = JSON.parse(localStorage.getItem(UNSENT) || '[]'); return Array.isArray(u) ? u : []; } catch { return []; } };
  const keepUnsent = (u) => {
    u = u.slice(-20);
    if (memUnsent) { memUnsent = u; return; }
    try { if (u.length) localStorage.setItem(UNSENT, JSON.stringify(u)); else localStorage.removeItem(UNSENT); } catch { memUnsent = u; }
  };
  const sameEntry = (a, b) => !!a && !!b && (a.tag && b.tag ? a.tag === b.tag : a.key === b.key && worldV(a) === worldV(b) && a.ini === b.ini);
  async function syncOnce() {
    let boards = null;
    // what this device has to send first; a send that fails (offline, the server away) waits for next time, and never
    // keeps the world's fives from being fetched
    try {
      for (let n = 0; n < 25; n++) {
        const sent = unsent()[0]; if (!sent) break;
        const res = await fetch(SCORES, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sent) });
        if (res.status === 429 || res.status >= 500) break;   // too many, or the database away: next time
        const j = await res.json().catch(() => null);
        if (!j || j.live === false) break;                     // no answer to read, or no database yet: they wait
        const left = unsent(), i = left.findIndex((u) => sameEntry(u, sent));   // sent (or refused for good): off the list, whatever was added to it meanwhile staying
        if (i < 0) break;
        left.splice(i, 1); keepUnsent(left);
        if (j.boards) boards = j.boards;
        if (lab.lose && j.place > 0 && sent.key === lab.key && sent.ini === lab.letters && worldV(sent) === worldV({ key: lab.key, ...toWorld(lab.key, lab.time) })) { lab.place = j.place; redrawScreen(); }   // where a time out of the ten stands
      }
    } catch { /* offline: what is unsent waits */ }
    if (!boards) {
      try {
        const j = await (await fetch(SCORES + '?t=' + Date.now(), { cache: 'no-store' })).json();   // a query: past the worker
        if (j && j.live && j.boards) boards = j.boards;
      } catch { /* offline: the device's fives */ }
    }
    if (boards && !gone) putBoards(boards);
  }
  let syncing = Promise.resolve();
  const syncBoards = (entry) => {
    if (!SCORES) return;
    if (entry) keepUnsent(unsent().concat([entry]));   // on the device first, then the network
    syncing = syncing.then(() => syncOnce()).catch(() => {});
  };
  syncBoards();
  function board() {
    const key = lab.on ? lab.key : shownKey;
    const out = lab.done && lab.lose && lab.key === key;   // a time out of the ten: its row under the tenth
    const rows = out ? BOARDS[key].concat([[lab.time, lab.letters]]) : BOARDS[key];
    return { key, rows, lit: lab.done && lab.key === key ? lab.mine : rows[0][0] === EMPTY[0] ? -1 : 0, entry: -1 };   // an empty five lights nothing
  }
  const entryInitials = () => [0, 1, 2].map((i) => lab.letters[i] || (i === lab.letters.length && !lab.blink ? ' ' : '_')).join('');
  // A row of the five: rank, two spaces, the time (10), two spaces, the initials (3): 18 letters, 124 pixels, on a bar
  // of 132 × 13 when lit, centred on the screen.
  const ROW_TW = (3 + TIME_W + 2 + 3) * 7 - 2, ROW_X = Math.round((160 - ROW_TW) / 2), BAR_W = ROW_TW + 8;
  // The merge: once the flying row has settled on its place, it passes into the screen pixel by pixel. Its bar of
  // the screen's pixels is the same grid in both; each pixel has its own moment (a fixed scatter), and as
  // the merge runs it goes out of the flying row and comes on in the screen at once.
  // The scroll through the pages, in the screen's pixels: page 0 at the top with the heading; page p with its first
  // row a little above the middle (ROW_Y + 12·5p, shown at 41), the rows either side of it peeking, faint.
  const ROW_Y = 55;
  const pg = { y: 0, v: 0, page: 0, drag: false, y0: 0 };
  const pageY = (p) => (p > 0 ? ROW_Y + 12 * PAGE * p - 41 : 0);
  const pagesOf = (key) => Math.max(1, Math.ceil((BOARDS[key] || []).length / PAGE));
  function nearestPage(y) {
    let best = 0;
    for (let p = 1; p < pagesOf(shownKey); p++) if (Math.abs(pageY(p) - y) < Math.abs(pageY(best) - y)) best = p;
    return best;
  }
  function toPage(p, now) {                           // go to page p, on the scroll's spring (now: at once)
    pg.page = clamp(p, 0, pagesOf(shownKey) - 1);
    if (now) { pg.y = pageY(pg.page); pg.v = 0; }
  }
  function updateScroll(dt) {
    if (crt.v < 0.01 || pg.drag) return;
    const t = pageY(pg.page), d = t - pg.y;
    if (Math.abs(d) < 0.05 && Math.abs(pg.v) < 0.05) { if (pg.y !== t) { pg.y = t; pg.v = 0; redrawScreen(); } return; }
    const steps = Math.ceil(dt / 0.008), h = dt / steps;
    for (let i = 0; i < steps; i++) { pg.v += (d * 140 - pg.v * 22) * h; pg.y += pg.v * h; }
    redrawScreen();
  }
  // a row's rank: its place in the ten, or for a time out of it (k = MOST) its place in the world's, -- until the
  // scores route says (and while its row merges, so the screen takes over the very letters that flew in)
  const rankOf = (k) => (k < MOST ? String(k + 1) : lab.place > MOST && lab.merge < 0 ? String(lab.place) : '--');
  const rowText = (rank, time, ini) => rank + (rank.length < 2 ? '  ' : ' ') + time + '  ' + ini;
  const mergeAt = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
  function rowLetters(text) {                          // the dark letters of a row on its bar, as bar cells
    const set = new Set();
    for (let c = 0; c < text.length; c++) {
      const rows = GLYPH[text[c]]; if (!rows) continue;
      for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (rows[r] & (16 >> i)) set.add((4 + c * 7 + i) + ',' + (3 + r));
    }
    return set;
  }
  // The mark mixed: which squares are filled (1) and which an outline (0). Then its solve, square by square: at t
  // seconds after the camera sets off for the screen (or, with a new entry, after its row has merged into the
  // screen), square k becomes filled or an outline. The middle row empties and fills again
  // from the left; a pause; the middle column empties and fills again from the top.
  const MARK0 = [1, 0, 1, 0, 1, 0, 1, 0, 1];
  const MARK_SOLVE = [[0.25, 3, 0], [0.25, 4, 0], [0.25, 5, 0], [0.47, 3, 1], [0.65, 4, 0], [0.83, 5, 1],
    [1.55, 1, 0], [1.55, 4, 0], [1.55, 7, 0], [1.77, 1, 1], [1.95, 4, 1], [2.13, 7, 1]];
  const markAt = (n) => { const m = MARK0.slice(); for (let i = 0; i < n; i++) m[MARK_SOLVE[i][1]] = MARK_SOLVE[i][2]; return m; };
  // The app's screen (and the Sidecar's and the Sidebar's): a dark desktop and on it one window of cream paper, its corners rounded off a pixel, an ink line
  // round it a pixel in, and a title bar of stripes with a close box and THE CUBES on a clear patch. Its rows are
  // where the amber table's are, so the row that flies in lands the same way.
  // Cube OS (2.5.0): its menu's CUBE OS takes the camera to the iCube, whose screen is a directory of the
  // eight (and a ninth still to come, 3.0.0), the pixel cube each with its name under it, in the order they open. A locked one has a black bar where its
  // name would be, and shakes its head when tapped; an open one opens into its top ten, the old way, a run of frames
  // growing out of it to the window's size, and there the window's close box is a triangle pointing back: the frames
  // shrink back into it, home to the directory. Since 3.0.3 every way to the screen opens Cube OS (see openScreen).
  const OS = MAC;                                      // everywhere but the amber lab (2.5.0)
  const os = { on: false, page: 'dir', shakeKey: null, shakeT: 0, zoom: null };
  // and a ninth, 'soon' (3.0.0): a folder always blocked, a puzzle still to come. With Rush, the ninth is RUSH, the worn
  // cube's (Marcos, 6 Dec: "On the cube os, the 9th cube is rush"): never blocked, and it opens on Rush's top ten, in
  // points (7 Dec)
  const OS_ORDER = ['cube2', 'cube3', 'skewb', 'mirror', 'cube4', 'axis', 'puppet', 'ghost', 'crazy', 'sq1', RUSH ? 'rush' : 'soon', ...(EASY ? ['easy'] : [])];
  const osName = (key) => BOARD_NAME[key] || '';
  const osP = (key) => (key === 'rush' || key === 'easy' ? MASTER : puzzles.find((q) => q.key === key));   // the folder's cube (RUSH's and EASY's: the worn one)
  const boardKey = (P) => (P.master ? (RUSH ? (EASY ? rushHook.board() : 'rush') : null) : P.key);   // the board a cube in hand opens on (the worn cube's: the mode on its title, or of the run in hand)
  const osShut = (key, P) => !P || (key !== 'rush' && key !== 'easy' && (isLocked(P) || !!P.away));   // (the worn cube is away while a run's cube is out: RUSH is open all the same)
  // The directory in two pages (Marcos, 7 Dec: "Let's do a second page, the first 6 show up in the screen and a bit of the third row, that
  // way the user gets a hint that he can scroll down"): three across, each name with room to spare, in rows 44 apart.
  // The window holds two, and under them the third row's cubes, cut by its bottom edge two thirds of the way down their
  // first squares ("cropped around 2/3 so it's obvious that it has been cut from the screen"): the sign there is more. A slide up on the screen takes it to the second page (the other five); a slide down, back, and on the
  // first page still brings the room back. Each page lands on a spring; past either end, against friction.
  // The app's, eva01's and eva02's since 4.5.6 and 4.5.8 (Marcos, 8 Dec: "Hasshin!")
  const SK_DIA = !LAB || BENCH;                         // the Skewb's dots a diamond, on its cuts (see beginSkewb)
  const OS_TALL = !LAB || BENCH;
  const OS_COLS = OS_TALL ? 3 : 4, OS_ROW = OS_TALL ? 44 : 31;
  const dirPg = { y: 0, v: 0, page: 0, y0: 0, drag: false };
  const dirPages = () => Math.ceil(Math.ceil(OS_ORDER.length / OS_COLS) / 2);
  const dirY = (p) => p * 2 * OS_ROW;
  function dirTo(p, now) { dirPg.page = clamp(p, 0, dirPages() - 1); if (now) { dirPg.y = dirY(dirPg.page); dirPg.v = 0; } }
  function updateDirScroll(dt) {                       // the directory's page, on the same spring as the five's
    if (!OS_TALL || dirPg.drag) return;
    const t = dirY(dirPg.page);
    if (Math.abs(t - dirPg.y) < 0.05 && Math.abs(dirPg.v) < 0.05) { if (dirPg.y !== t) { dirPg.y = t; dirPg.v = 0; redrawScreen(); } return; }
    const steps = Math.ceil(dt / 0.008), h = dt / steps;
    for (let i = 0; i < steps; i++) { dirPg.v += ((t - dirPg.y) * 140 - dirPg.v * 22) * h; dirPg.y += dirPg.v * h; }
    redrawScreen();
  }
  const osCell = (i) => (OS_TALL ? { cx: 32 + 48 * (i % 3), top: 21 + Math.floor(i / 3) * OS_ROW - Math.round(dirPg.y) } : { cx: 25 + 36 * (i % 4), top: 22 + Math.floor(i / 4) * 31 });   // four across since the Mirror Cube and the Skewb (4.2.1): eleven; 36 apart since 4.5.1, when MIRROR came to a row's end (37 put its R on the window's side)
  const OS_PITCH = 6;                                   // the names' letters a pixel apart (7 elsewhere), so PUPPET and GHOST, MIRROR and SKEWB, keep air between them
  // The pixel cube, as the screen's mark is drawn but two by two: squares of s with their corners cut off, three
  // filled and the top right one hollow. Cube OS's button wears it, and so does each puzzle in its directory. fills:
  // which are filled, top left, top right, bottom left, bottom right (the button's turns inside out for a new version).
  function pixCube(put, x, y, s, fills = [1, 0, 1, 1]) {
    for (const [i, j, k] of [[0, 0, 0], [1, 0, 1], [0, 1, 2], [1, 1, 3]]) {
      const full = fills[k];
      const ax = x + i * (s + 2), ay = y + j * (s + 2);
      put(ax + 1, ay, s - 2, 1); put(ax + 1, ay + s - 1, s - 2, 1);   // its top and bottom, short of the corners
      if (full) put(ax, ay + 1, s, s - 2);
      else { put(ax, ay + 1, 1, s - 2); put(ax + s - 1, ay + 1, 1, s - 2); }
    }
  }
  const OS_ICON = OS_TALL ? 9 : 7, OS_ISZ = OS_ICON * 2 + 2, OS_ZOOM = 0.32, OS_WIN = [6, 19, 148, 93];   // the directory's cube: squares of 9, 20 across (of 7, 16 across before 4.5.6, four to a row); the zoom's time; the frames' last one
  const osIcon = (i) => { const { cx, top } = osCell(i); return [cx - OS_ISZ / 2, top, OS_ISZ, OS_ISZ]; };
  function osDir(put) {
    OS_ORDER.forEach((key, i) => {
      const P = osP(key); if (!P && key !== 'soon') return;
      const { cx, top } = osCell(i), shut = osShut(key, P);
      const dx = os.shakeKey === key ? Math.round(3 * Math.sin(os.shakeT * 38) * Math.max(0, 1 - os.shakeT / 0.5)) : 0;
      pixCube((x, y, w, h) => put([x, y, w, h]), cx - OS_ISZ / 2 + dx, top, OS_ICON);
      const name = osName(key), nw = name.length * OS_PITCH - 1, ny = top + OS_ISZ + 4;
      const nx = Math.max(OS_WIN[0] + 4, Math.min(cx - Math.floor(nw / 2), OS_WIN[0] + OS_WIN[2] - 3 - nw));   // under its cube, but never closer than 3 to the window's side (MIRROR, at the right end of its row since 4.5.1)
      if (shut) { put([cx - 17 + dx, ny - 1, 35, 9]); return; }   // locked: a black bar over its name
      for (let ch = 0; ch < name.length; ch++) {
        const rows = GLYPH[name[ch]]; if (!rows) continue;
        for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (rows[r] & (16 >> b)) put([nx + ch * OS_PITCH + b + dx, ny + r, 1, 1]);
      }
    });
  }
  const osRay = new T.Raycaster(), osNdc = new T.Vector2();
  function screenPx(x, y) {                             // where a touch falls on the iCube's screen, in its own pixels
    if (!screenMesh) return null;
    osNdc.set((x - box.x) / box.w * 2 - 1, -((y - box.y) / box.h) * 2 + 1);
    osRay.setFromCamera(osNdc, camera); screenMesh.updateMatrixWorld();
    const hit = osRay.intersectObject(screenMesh, false)[0];
    return hit && hit.uv ? [hit.uv.x * CRT.w, (1 - hit.uv.y) * CRT.h] : null;
  }
  // The zoom: frames from the puzzle's cube out to the window (open, dir 1) or back into it (dir -1), a few at a
  // time, each a step further on, as the old machines opened a folder
  function osZoom(put) {
    const z = os.zoom; if (!z) return;
    const a = osIcon(z.i), b = OS_WIN, N = 9, at = Math.floor((z.t / OS_ZOOM) * (N + 3));
    for (let j = Math.max(0, at - 3); j <= Math.min(N - 1, at); j++) {
      const u = j / (N - 1), f = z.dir > 0 ? u * u * (3 - 2 * u) : 1 - u * u * (3 - 2 * u);
      const r = a.map((v, k) => Math.round(v + (b[k] - v) * f));
      put([r[0], r[1], r[2], 1]); put([r[0], r[1] + r[3] - 1, r[2], 1]); put([r[0], r[1], 1, r[3]]); put([r[0] + r[2] - 1, r[1], 1, r[3]]);
    }
  }
  function osTap(x, y) {                                // a tap on the screen in Cube OS: true if it was Cube OS's
    if (lab.on || lab.placing) return false;            // initials going in: the window stays on its puzzle
    if (os.zoom) return true;                           // opening or closing: wait for it
    const p = screenPx(x, y);
    if (os.page === 'table') {
      if (p && p[0] < 24 && p[1] < 19) {                // the triangle: home, the window shrinking back into its cube
        os.page = 'dir'; os.zoom = { t: 0, dir: -1, i: Math.max(0, OS_ORDER.indexOf(shownKey)) };
        if (OS_TALL) dirTo(Math.floor(os.zoom.i / (OS_COLS * 2)), true);
        redrawScreen(); haptic.select(); sound.select(); return true;
      }
      return false;
    }
    if (!p) return false;                               // off the screen: not Cube OS's (a tap there brings the room back, 3.1.7)
    for (let i = 0; i < OS_ORDER.length; i++) {
      const { cx, top } = osCell(i), key = OS_ORDER[i], P = osP(key);
      if ((!P && key !== 'soon') || Math.abs(p[0] - cx) > (OS_TALL ? 23 : 18) || p[1] < top - 3 || p[1] > top + OS_ISZ + 13) continue;
      if (OS_TALL && (p[1] < 17 || p[1] > 114)) continue;   // (cut off by the window: not there to tap)
      if (osShut(key, P)) { os.shakeKey = key; os.shakeT = 0; sound.refuse(); haptic.error(); }
      else { shownKey = key; os.zoom = { t: 0, dir: 1, i }; redrawScreen(); haptic.select(); sound.select(); }   // it opens into its top ten
      return true;
    }
    return true;                                        // between the blocks: nothing
  }
  function openOS() {                                   // the menu's CUBE OS: the screen, as any other way there opens it
    if (!OS || crt.target === 1) return;
    openScreen(true);
  }
  function updateOS(dt) {
    if (os.zoom) {
      os.zoom.t += dt;
      if (os.zoom.t >= OS_ZOOM) {                       // there: open, the top ten, its pixel cube solving itself again
        if (os.zoom.dir > 0) { os.page = 'table'; toPage(0, true); crt.stepT = 0; crt.step = 0; }
        os.zoom = null;
      }
      redrawScreen();
    }
    if (!os.shakeKey) return;
    os.shakeT += dt;
    if (os.shakeT > 0.5) os.shakeKey = null;
    redrawScreen();
  }
  function macWindow(g, w, h, lit, back) {
    const u = w / CRT.w, v = h / CRT.h, x0 = 3, y0 = 3, x1 = 156, y1 = 116;
    const fill = (col, ax, ay, bw, bh) => { g.fillStyle = col; g.fillRect(ax * u, ay * v, bw * u, bh * v); };
    fill(CRT.ink, 0, 0, CRT.w, CRT.h);
    fill(CRT.off, x0 + 1, y0, x1 - x0 - 1, y1 - y0 + 1); fill(CRT.off, x0, y0 + 1, x1 - x0 + 1, y1 - y0 - 1);
    for (let y = y0 + 4; y <= y0 + 11; y += 2) fill(CRT.ink, x0 + 3, y, x1 - x0 - 5, 1);   // the title bar's stripes
    fill(CRT.off, 46, y0 + 3, 68, 10); fill(CRT.off, 9, y0 + 3, 11, 10);   // clear patches: the title's, the close box's
    const line = (ax, ay, bx2, by2) => lit.push([ax, ay, bx2 - ax + 1, by2 - ay + 1]);
    line(x0 + 2, y0 + 1, x1 - 2, y0 + 1); line(x0 + 2, y1 - 1, x1 - 2, y1 - 1); line(x0 + 1, y0 + 2, x0 + 1, y1 - 2); line(x1 - 1, y0 + 2, x1 - 1, y1 - 2);
    line(x0 + 2, y0 + 13, x1 - 2, y0 + 13);
    if (back) for (let r = 0; r < 7; r++) { const d = Math.abs(r - 3); line(11 + 2 * d, y0 + 4 + r, 17, y0 + 4 + r); }   // Cube OS: a triangle pointing back, home
    else { line(11, y0 + 4, 17, y0 + 4); line(11, y0 + 10, 17, y0 + 10); line(11, y0 + 4, 11, y0 + 10); line(17, y0 + 4, 17, y0 + 10); }
    const TC = tr('THE CUBES');
    for (let c = 0; c < TC.length; c++) { const rows = GLYPH[TC[c]]; if (!rows) continue; for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (rows[r] & (16 >> i)) lit.push([49 + c * 7 + i, y0 + 4 + r, 1, 1]); }
  }
  function drawScreen(g, w, h, step) {
    const lit = [], dark = [];                          // pixels lit; pixels left dark on something lit (the first row's letters)
    if (MAC) macWindow(g, w, h, lit, os.on && os.page === 'table' && !lab.on);   // the triangle home, except while initials go in
    else {
      const bg = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.62);
      bg.addColorStop(0, '#0d0b08'); bg.addColorStop(1, '#000'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    }
    const text = (str, x, y, into) => {                 // a letter every 7 pixels: 5 wide and a gap of 2
      for (let c = 0; c < str.length; c++) {
        const rows = GLYPH[str[c]]; if (!rows) continue;
        for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (rows[r] & (16 >> i)) into.push([x + c * 7 + i, y + r, 1, 1]);
      }
    };
    // what scrolls (the heading and the rows) is moved up by the scroll and cut to the space under the title bar; the
    // rows of the pages either side of the one in view are faint
    const sy = Math.round(pg.y), top = MAC ? 17 : 0, bottom = MAC ? 114 : CRT.h - 1, faint = [];
    const near = nearestPage(pg.y);
    const clip = (into) => (r) => {
      const y0 = Math.max(top, r[1]), y1 = Math.min(bottom + 1, r[1] + r[3]);
      if (y1 > y0) into.push([r[0], y0, r[2], y1 - y0]);
    };
    const pushLit = clip(lit), pushDark = clip(dark), pushFaint = clip(faint);
    const textAt = (str, x, y, put) => {                // as text(), moved by the scroll and cut
      str = tr(str);
      for (let c = 0; c < str.length; c++) {
        const rows = GLYPH[str[c]]; if (!rows) continue;
        for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (rows[r] & (16 >> i)) put([x + c * 7 + i, y + r - sy, 1, 1]);
      }
    };
    const mark = (bx, by) => markAt(step || 0).forEach((full, k) => {   // the mark, solving itself
      const x0 = bx + (k % 3) * 11, y0 = by + Math.floor(k / 3) * 11;
      for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
        const edge = r === 0 || r === 8 || c === 0 || c === 8, corner = (r === 0 || r === 8) && (c === 0 || c === 8);
        if (!corner && (full || edge)) pushLit([x0 + c, y0 + r - sy, 1, 1]);
      }
    });
    if (os.on && os.page === 'dir') { osDir(pushLit); osZoom(pushLit); }   // Cube OS: the directory of the nine
    else {
    // the heading: the mark (31 wide: three squares of 9 and 2 between), 10 of air, and the three words (61 wide)
    const bd = board(), name = BOARD_NAME[bd.key] || '';
    const bx = MAC ? Math.round((CRT.w - (31 + 10 + Math.max(41, name.length * 7 - 2))) / 2) : Math.round((CRT.w - (31 + 10 + 61)) / 2), by = MAC ? 19 : 10, tx = bx + 41;   // the iCube: THE CUBES is the window's title
    mark(bx, by);
    if (MAC) { textAt('TOP 10', tx, by + 5, pushLit); textAt(name, tx, by + 17, pushLit); }
    else { textAt('THE CUBES', tx, by, pushLit); textAt('TOP 10', tx, by + 12, pushLit); textAt('PLAYERS', tx, by + 24, pushLit); }
    // the rows: rank, time, initials; one of them on a bar of light (see board)
    const x = ROW_X;
    bd.rows.forEach((e, k) => {
      const y = ROW_Y + k * 12, ys = y - sy;
      if (ys < top - 12 || ys > bottom + 3) return;     // out of sight
      const inPage = Math.floor(Math.min(k, MOST - 1) / PAGE) === near, onBar = k === bd.lit;   // a row out of the ten goes with the last page
      const ink = inPage ? pushLit : pushFaint, letter = onBar ? pushDark : ink;
      if (onBar && lab.merge >= 0 && lab.merge < 1) {   // merging in: only the pixels whose moment has come
        const letters = rowLetters(rowText(rankOf(k), shownTime(e[0], bd.key), e[1]));
        for (let j = 0; j < 13; j++) for (let i = 0; i < BAR_W; i++) if (mergeAt(i, j) < lab.merge) (letters.has(i + ',' + j) ? pushDark : pushLit)([x - 4 + i, ys - 3 + j, 1, 1]);
        return;
      }
      if (onBar) ink([x - 4, ys - 3, BAR_W, 13]);
      textAt(rankOf(k), x, y, letter); textAt(shownTime(e[0], bd.key), x + 21, y, letter); textAt(k === bd.entry ? entryInitials() : e[1], x + (3 + TIME_W + 2) * 7, y, letter);
    });
    }
    const u = w / CRT.w, v = h / CRT.h;
    g.beginPath();
    for (const [px, py, pw, ph] of lit) g.rect(px * u, py * v, pw * u, ph * v);
    g.fillStyle = CRT.ink;
    if (!MAC) { g.shadowColor = CRT.ink; g.shadowBlur = 14; g.fill(); g.shadowBlur = 0; }   // amber glows; charcoal on paper does not
    g.fill();
    if (faint.length) {                                 // the neighbouring pages' rows: the ink, a third as strong
      g.beginPath();
      for (const [px, py, pw, ph] of faint) g.rect(px * u, py * v, pw * u, ph * v);
      g.save(); g.globalAlpha = 0.3; g.fillStyle = CRT.ink; g.fill(); g.restore();
    }
    g.beginPath();
    for (const [px, py, pw, ph] of dark) g.rect(px * u, py * v, pw * u, ph * v);
    g.fillStyle = CRT.off; g.fill();
    g.fillStyle = MAC ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.26)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);    // the scan lines
    // a tube's picture: darker toward its edges, and its corners rounded off softly into the dark
    const vg = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, MAC ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    const r = w * 0.07, x0 = w * 0.012, y0 = h * 0.016, x1 = w - x0, y1 = h - y0;
    g.beginPath(); g.rect(-w, -h, 3 * w, 3 * h);
    g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath();
    g.save(); g.shadowColor = '#000'; g.shadowBlur = w * 0.02; g.fillStyle = '#000'; g.fill('evenodd'); g.restore();
  }
  const screenCanvas = makeCanvas(CRT.w * CRT.px, CRT.h * CRT.px, (g, w, h) => drawScreen(g, w, h, 0));
  const screenTex = tex(screenCanvas);
  const screenMat = new T.MeshBasicMaterial({ map: screenTex, color: new T.Color().setScalar(MAC ? 1.0 : 1.6) });
  await slice();
  // The tube's face is a cap of a sphere 42 cm round, set back in the opening: its corners 5 cm in, its middle 1.4 cm.
  // A dark funnel runs from the opening down to it. The picture on it swells a little at the middle, as a tube's does.
  // So curved, it catches the arc lamp: seen from in front, the orange globe to the right lies on the glass as a
  // bright blob, the glare, right of the middle.
  const TUBE = { R: 0.42, a: 0.136, b: 0.102, z0: -0.05 };
  TUBE.sag = TUBE.R - Math.sqrt(TUBE.R * TUBE.R - TUBE.a * TUBE.a - TUBE.b * TUBE.b);   // the middle over the corners
  const tubeZ = (x, y) => Math.sqrt(TUBE.R * TUBE.R - x * x - y * y) - (TUBE.R - TUBE.sag);
  let screenMesh = null, glassMesh = null;
  // The ICM (see ICM, by the sideboard). Measured off a photograph of the machine it is after, in parts of each face:
  // the monitor's grey panel sits 7% in from the left, 10% from the right, 13% down and 8% up; the glass takes 63% of
  // the face across, left of a strip with the badge and two knobs; the unit's drives take 63% of its front, 5% from
  // the right; 17 slots at the bottom left, the badge above them.
  function buildICM() {
    const CASE = 0xd6cfbd, LID = 0xcbc4b2, PANEL = 0xa29e93, WALL = 0x8c887e, INK = 0x1b2440;
    const UW = 0.508, UH = 0.132, UD = 0.385, FEET = 0.008, BZ = 0.02;      // the unit: across, its front's height, deep; its feet; its plastic front's thickness
    const MW = 0.38, MHB = 0.264, MD = 0.33, BASE = 0.016, LEAN = 0.09, LIP = 0.008;   // the monitor: its face, how deep, its foot, how far the face leans back, the roll of its edge
    const K = ICM.k, Y0 = FEET + UH + BASE, ZFM = UD / 2 - 0.028;            // the monitor's own floor, and where its face meets it
    const icmRR = (w, h, r, cx, cy) => {
      const sh = new T.Shape(), x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
      sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
      sh.lineTo(x1, y1 - r); sh.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
      sh.lineTo(x0 + r, y1); sh.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
      sh.lineTo(x0, y0 + r); sh.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
      return sh;
    };
    // a rounded rectangle's outline, its bottom on y = 0: round from the bottom right, anticlockwise from in front
    const NC = 6, NR = 4 * (NC + 1);
    const icmRing = (w, h, r) => {
      const out = [], hw = w / 2;
      [[hw - r, r, -Math.PI / 2], [hw - r, h - r, 0], [r - hw, h - r, Math.PI / 2], [r - hw, r, Math.PI]].forEach(([cx, cy, a0]) => {
        for (let i = 0; i <= NC; i++) { const a = a0 + (i / NC) * Math.PI / 2; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      });
      return out;
    };
    // a band between two outlines of as many points each
    const icmBand = (A, B, hex, mat) => {
      const pos = [], idx = [], n = A.length;
      for (let k = 0; k < n; k++) pos.push(A[k].x, A[k].y, A[k].z, B[k].x, B[k].y, B[k].z);
      for (let k = 0; k < n; k++) { const a = 2 * k, b = 2 * ((k + 1) % n); idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return put(mat || matteMat, tint(g, hex));
    };
    // the name, in the machine's own letters: each dot a little short of its row, so the rows read as lines
    const icmWord = (text, cx, cy, z, px, hex) => {
      const x0 = cx - (text.length * 6 - 1) * px / 2, y0 = cy + 3.5 * px;
      for (let c = 0; c < text.length; c++) {
        const rows = GLYPH[text[c]]; if (!rows) continue;
        for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (rows[r] & (16 >> i)) matte(new T.PlaneGeometry(px, px * 0.7).translate(x0 + (c * 6 + i + 0.5) * px, y0 - (r + 0.5) * px, z), hex);
      }
    };
    const icmBadge = (cx, cy, z, w, h, px) => {            // a plate of brushed metal: the name, and two lines of small print under it
      metal(rbox(w, h, 0.0012, 0.0005, cx, cy, z), 0xbfc1c2);
      const top = h > w * 1.1;
      icmWord('ICM', cx, cy + (top ? h * 0.2 : h * 0.12), z + 0.0008, px, INK);
      for (let k = 0; k < 2; k++) matte(new T.PlaneGeometry(w * (k ? 0.5 : 0.68), px * 0.7).translate(cx - (k ? w * 0.09 : 0), cy - (top ? h * 0.16 : h * 0.24) - k * px * 2.2, z + 0.0008), 0x4a4d55);
    };
    at(ICM.x, ICM.y, ICM.z, ICM.ry, () => {
      /* the system unit: a steel lid over the works, a plastic front with the drives' bay cut in it */
      const CW = 0.321, CH = 0.0905, CX = 0.066, CY = FEET + 0.0676, zF = UD / 2;
      const front = icmRR(UW, UH, 0.006, 0, FEET + UH / 2); front.holes.push(icmRR(CW, CH, 0.004, CX, CY));
      matte(new T.ExtrudeGeometry(front, { depth: BZ - 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelOffset: -0.003, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, zF - BZ + 0.003), CASE);
      matte(rbox(UW - 0.004, UH - 0.002, UD - BZ + 0.004, 0.004, 0, FEET + UH / 2, -BZ / 2 + 0.002), LID);
      for (const fx of [-1, 1]) for (const fz of [-1, 1]) gloss(mv(cyl(0.012, 0.013, FEET, 12), fx * (UW / 2 - 0.045), FEET / 2, fz * (UD / 2 - 0.05)), 0x1a1a1a);
      // the bay, and a drive in each half of it: its slot, the latch across the middle of it, a lamp
      matte(new T.PlaneGeometry(CW, CH).translate(CX, CY, zF - 0.0125), 0x060606);
      const DW = (CW - 0.012) / 2, DH = CH - 0.008, zD = zF - 0.007;
      for (const sd of [-1, 1]) {
        const dx = CX + sd * (DW / 2 + 0.002);
        gloss(rbox(DW, DH, 0.004, 0.0015, dx, CY, zD - 0.002), 0x161617);
        matte(rbox(DW - 0.012, 0.0036, 0.001, 0, dx, CY + 0.006, zD + 0.0002), 0x040404);
        matte(rbox(DW - 0.012, 0.0012, 0.0014, 0, dx, CY + 0.0036, zD + 0.0004), 0x505054);
        gloss(rbox(0.04, 0.03, 0.007, 0.002, dx, CY + 0.001, zD + 0.003), 0x1d1d1e);
        gloss(rbox(0.04, 0.007, 0.011, 0.002, dx, CY - 0.0125, zD + 0.004), 0x29292b);
        gloss(rbox(0.006, 0.003, 0.001, 0, dx - DW / 2 + 0.022, CY - 0.027, zD + 0.0004), 0x8c1c12);
      }
      // the slots, and the badge over them
      for (let k = 0; k < 17; k++) matte(rbox(0.003, 0.042, 0.0008, 0, -0.2383 + k * 0.00775, FEET + 0.0298, zF), 0x1c1a16);
      icmBadge(-0.2172, FEET + 0.0782, zF + 0.0006, 0.026, 0.032, 0.0011);
      // the switch, on the right side by the back
      matte(rbox(0.0016, 0.036, 0.05, 0, UW / 2, FEET + 0.084, -UD / 2 + 0.07), 0x141414);
      gloss(rbox(0.012, 0.013, 0.028, 0.002, UW / 2 + 0.005, FEET + 0.088, -UD / 2 + 0.07), 0xc0331c);

      /* the monitor: its foot, set in under it, and its shell, a stack of sections from the face to the back: the face
         leans back and the sections near it with it, the back ones stand; a little smaller toward the back */
      at(ICM.mx, 0, 0, 0, () => {
      matte(rbox(0.3, BASE + 0.004, 0.25, 0.004, 0, FEET + UH + BASE / 2, ZFM - MD / 2), 0xb5ae9c);
      const prof = (t) => { const sk = smooth(t, 0.2, 1); return { z: ZFM - t * MD, lean: LEAN * (1 - smooth(t, 0.04, 0.6)), w: MW * (1 - 0.05 * sk), h: MHB * (1 - 0.07 * sk), r: 0.014 + 0.008 * t }; };
      const secs = [];
      for (let k = 4; k >= 1; k--) { const ph = (k / 4) * Math.PI / 2; secs.push(Object.assign(prof(0), { e: LIP * (1 - Math.cos(ph)), d: LIP * Math.sin(ph) })); }   // the face's edge, rolled over
      [0, 0.04, 0.1, 0.18, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88, 1].forEach((t) => secs.push(Object.assign(prof(t), { e: 0, d: 0 })));
      for (let k = 1; k <= 3; k++) { const ph = (k / 3) * Math.PI / 2; secs.push(Object.assign(prof(1), { e: 0.016 * (1 - Math.cos(ph)), d: -0.016 * Math.sin(ph) })); }   // and the back's
      const pos = [], idx = [];
      secs.forEach((q) => icmRing(q.w - 2 * q.e, q.h - 2 * q.e, Math.max(0.003, q.r - q.e)).forEach(([x, y]) => {
        const yy = y + q.e;
        pos.push(x, Y0 + yy * Math.cos(q.lean) + q.d * Math.sin(q.lean), q.z - yy * Math.sin(q.lean) + q.d * Math.cos(q.lean));
      }));
      for (let i = 0; i < secs.length - 1; i++) for (let m = 0; m < NR; m++) {
        const a = i * NR + m, b = i * NR + ((m + 1) % NR), c = (i + 1) * NR + m, d = (i + 1) * NR + ((m + 1) % NR);
        idx.push(a, c, b, b, c, d);
      }
      const qb = secs[secs.length - 1], last = (secs.length - 1) * NR, tipI = secs.length * NR;
      pos.push(0, Y0 + qb.h / 2, qb.z + qb.d);
      for (let m = 0; m < NR; m++) idx.push(last + m, tipI, last + ((m + 1) % NR));
      const shell = new T.BufferGeometry(); shell.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); shell.setIndex(idx); shell.computeVertexNormals();
      matte(shell, CASE);
      // the vent across the top, toward the back: slats over a dark well
      {
        const pa = prof(0.6), pb = prof(0.93), len = Math.hypot(pa.z - pb.z, pa.h - pb.h), gw = MW * 0.86;
        at(0, Y0 + (pa.h + pb.h) / 2 + 0.0004, (pa.z + pb.z) / 2, 0, () => {
          matte(rbox(gw, 0.0008, len, 0, 0, 0, 0), 0x1b1a17);
          for (let k = 0; k < 15; k++) matte(rbox(gw, 0.0018, 0.0034, 0.0006, 0, 0.0008, lerp(-len / 2, len / 2, (k + 0.5) / 15)), LID);
        }, -Math.atan2(pa.h - pb.h, pa.z - pb.z));
      }
      // The face, in its own leaning plane (y up it from its bottom edge, z out of it): the shell's colour round a
      // grey panel set into it; in the panel the tube, behind a dark funnel, and to its right the badge and two knobs.
      const RW = 0.3154, RH = 0.2086, RCX = -0.0046, RCY = 0.1259, RD = 0.009, RI = 0.004;   // the panel's hollow: its mouth, how deep, how far its walls draw in
      const GW = 0.236, GH = 0.178, GX = -0.0213, GY = 0.132, GR = 0.012;                    // the opening for the tube
      const zR = LIP - RD, zT = zR - 0.004 - TUBE.sag * K;                                   // the panel's floor; the tube's corners (its middle stands 4 mm behind the floor)
      at(0, Y0, ZFM, 0, () => {
        const face = new T.Shape(icmRing(MW - 2 * LIP, MHB - 2 * LIP, 0.006).map(([x, y]) => new T.Vector2(x, y + LIP)));
        const mouth = icmRR(RW, RH, 0.009, RCX, RCY), floorIn = icmRR(RW - 2 * RI, RH - 2 * RI, 0.006, RCX, RCY), open = icmRR(GW, GH, GR, GX, GY);
        face.holes.push(mouth);
        matte(new T.ShapeGeometry(face, 8).translate(0, 0, LIP), CASE);
        icmBand(mouth.getPoints(8).map((q) => V3(q.x, q.y, LIP)), floorIn.getPoints(8).map((q) => V3(q.x, q.y, zR)), WALL);
        const floor = icmRR(RW - 2 * RI, RH - 2 * RI, 0.006, RCX, RCY); floor.holes.push(open);
        matte(new T.ShapeGeometry(floor, 8).translate(0, 0, zR), PANEL);
        const tube = (z0, mat) => {                       // the tube's face (TUBE), as the iCube's is made, at this one's size
          const g = new T.PlaneGeometry(2 * TUBE.a, 2 * TUBE.b, 40, 30), q = g.attributes.position, uv = g.attributes.uv;
          for (let i = 0; i < q.count; i++) {
            const x = q.getX(i) / TUBE.a, y = q.getY(i) / TUBE.b, k = 1 - 0.06 * (1 - (x * x + y * y) / 2);
            q.setZ(i, tubeZ(q.getX(i), q.getY(i)));
            uv.setXY(i, 0.5 + 0.5 * x * k, 0.5 + 0.5 * y * k);
          }
          g.computeVertexNormals();
          const m = new T.Mesh(g, mat); m.position.set(GX, GY, z0); m.scale.setScalar(K); m.castShadow = false; return addMesh(m);
        };
        screenMesh = tube(zT, screenMat);
        glassMesh = tube(zT + 0.001, crtGlassMat);
        // the dark funnel from the opening down to the tube's rim: ray by ray from the middle
        {
          const N = 128, A = GW / 2, B = GH / 2, fp = [], fi = [];
          for (let k = 0; k < N; k++) {
            const t = (k / N) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
            let d = Math.min(A / Math.max(1e-6, Math.abs(c)), B / Math.max(1e-6, Math.abs(sn)));
            let px = d * c, py = d * sn;
            if (Math.abs(px) > A - GR && Math.abs(py) > B - GR) {                // in a corner: onto its round
              const cx = Math.sign(px) * (A - GR), cy = Math.sign(py) * (B - GR), bb = c * cx + sn * cy;
              d = bb + Math.sqrt(Math.max(0, bb * bb - (cx * cx + cy * cy - GR * GR))); px = d * c; py = d * sn;
            }
            const e = 0.995 * Math.min(TUBE.a / Math.max(1e-6, Math.abs(c)), TUBE.b / Math.max(1e-6, Math.abs(sn))), ix = e * c, iy = e * sn;
            fp.push(GX + px, GY + py, zR, GX + ix * K, GY + iy * K, zT + tubeZ(ix, iy) * K - 0.0005);
          }
          for (let k = 0; k < N; k++) { const a = 2 * k, b = 2 * ((k + 1) % N); fi.push(a, b, a + 1, b, b + 1, a + 1); }   // facing out of the opening
          const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); fg.computeVertexNormals();
          gloss(fg, 0x121416);
        }
        // the strip: a line parts it from the tube's side; the badge; contrast and brightness
        const SX = 0.1072;
        matte(rbox(0.0012, RH - 2 * RI - 0.006, 0.0006, 0, SX, RCY, zR), WALL);
        icmBadge(0.1312, 0.184, zR + 0.0006, 0.021, 0.021, 0.00092);
        [0.0889, 0.062].forEach((ky, n) => {
          matte(mv(cyl(0.0112, 0.0112, 0.002, 24), 0.1262, ky, zR + 0.001, 0, Math.PI / 2), 0x2b2a28);
          gloss(mv(cyl(0.0088, 0.0092, 0.011, 24), 0.1262, ky, zR + 0.0065, 0, Math.PI / 2), 0x18181a);
          matte(mv(new T.BoxGeometry(0.0013, 0.0055, 0.0004).translate(0, 0.0048, 0), 0.1262, ky, zR + 0.0121, 0, 0, n ? -0.7 : 0.5), 0xe9e6de);
        });
      }, -LEAN);
      });
    });
  }
  (function buildICube() {
    if (ICM) { buildICM(); return; }
    // Sizes in metres. The shell is a stack of sections from the face (t = 0) to the back (t = 1), each a
    // superellipse, |x/a|^n + |y/b|^n = 1 (a rounded rectangle for a large n, an ellipse for n = 2), wider at the
    // bottom than at the top, squarer at the face and rounder toward the back. Near the face each section leans back
    // with it.
    const H = 0.372, D = 0.42, ZF = 0.2, LEAN = 0.17, HM = 0.33 * H, FEET = 0.01, LIP = 0.012;
    const T_WHITE = 0.018, T_RIM = 0.1, CAP0 = 0.32, CAP1 = 0.5;           // where the hood's edge, the blue's thick front edge and the hood's top end
    const JS = 10, JB = 22, JC = 10, J = JS + JB + JC, NR = 2 * J;            // points up each side: in the skirt, in the blue, under the hood's top
    const sgnPow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    const ell = (s, e) => (s <= 0 ? 1 : s >= 1 ? 0 : Math.pow(1 - Math.pow(s, e), 1 / e));   // 1, falling to 0 in a round end
    const prof = (t) => {
      const w = 0.19 * (1 - 0.18 * t) * ell((t - 0.48) / 0.52, 2.3);
      return {
        t, z: ZF - t * D, lean: LEAN * (1 - smooth(t, 0, 0.55)),
        yb: HM * (1 - ell((t - 0.9) / 0.1, 2)),                                // the bottom is flat, and rounds up only at the very back
        yt: HM + (H * (1 - 0.085 * t) - HM) * ell((t - 0.35) / 0.65, 1.95),    // the top: nearly level, then the long fall
        wb: w, wt: w * (0.975 - 0.26 * t),                                       // the sides lean in toward the top
        nt: 8 - 5.2 * t, nb: 10 - 6 * t,
      };
    };
    const seamY = (t) => H * (0.186 + 0.2 * t);                                 // the top of the skirt
    const capX = (q) => q.wt * (0.18 + 0.68 * ell((q.t - CAP0) / (CAP1 - CAP0), 2));   // the side edge of the hood's top, drawing in to a round end
    // the right half of a section: a from -π/2 (the bottom middle) to π/2 (the top middle)
    const sec = (q, a) => {
      const sn = Math.sin(a), n = sn > 0 ? q.nt : q.nb;
      const Y = sgnPow(sn, 2 / n), X = Math.pow(Math.max(0, Math.cos(a)), 2 / n);
      return [lerp(q.wb, q.wt, (Y + 1) / 2) * X, (q.yb + q.yt) / 2 + ((q.yt - q.yb) / 2) * Y];
    };
    const aAtY = (q, y) => {
      const Y = clamp((y - (q.yb + q.yt) / 2) / Math.max(1e-6, (q.yt - q.yb) / 2), -1, 1);
      return Math.asin(sgnPow(Y, (Y > 0 ? q.nt : q.nb) / 2));
    };
    const aAtX = (q, x) => { let lo = 0, hi = Math.PI / 2; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (sec(q, m)[0] > x) lo = m; else hi = m; } return (lo + hi) / 2; };
    // a point of a section in the iCube's space; d moves it forward, square to the leaning face
    const place = (q, x, y, d) => V3(x, FEET + y * Math.cos(q.lean) + d * Math.sin(q.lean), q.z - y * Math.sin(q.lean) + d * Math.cos(q.lean));
    // The points of each section are spaced so that one of them falls on the top of the skirt and one on the edge of
    // the hood's top: the plastics then part along the mesh's own lines, cleanly.
    const angles = (q) => {
      const as = Math.min(aAtY(q, seamY(q.t)), Math.PI / 2 - 0.3);
      const ac = clamp(aAtX(q, capX(q)), as + 0.1, Math.PI / 2 - 0.05);
      const out = [];
      for (let j = 0; j <= J; j++) out.push(j <= JS ? lerp(-Math.PI / 2, as, j / JS) : j <= JS + JB ? lerp(as, ac, (j - JS) / JB) : lerp(ac, Math.PI / 2, (j - JS - JB) / JC));
      return out;
    };
    const rings = [];
    const addRing = (t, e, d) => {
      const q = prof(t), qq = e ? Object.assign({}, q, { yb: q.yb + e, yt: q.yt - e, wb: q.wb - e, wt: q.wt - e }) : q;
      rings.push({ q, d, half: angles(q).map((a) => sec(qq, a)) });
    };
    for (let k = 4; k >= 1; k--) { const ph = (k / 4) * Math.PI / 2; addRing(0, LIP * (1 - Math.cos(ph)), LIP * Math.sin(ph)); }   // the face's edge, rolled over
    const base = [];
    for (let k = 0; k < 22; k++) base.push(0.6 * (1 - Math.cos((k / 22) * Math.PI / 2)));       // close together at the face
    for (let k = 0; k < 26; k++) base.push(0.6 + 0.4 * Math.sin((k / 26) * Math.PI / 2));       // and round the back's end
    const keep = [T_WHITE, T_RIM, CAP1];
    base.filter((t) => keep.every((s) => Math.abs(t - s) > 0.004)).concat(keep).sort((a, b) => a - b).forEach((t) => addRing(t, 0, 0));
    // the surface: each section round from the bottom middle, up the right, over the top and down the left; the back
    // closes on one point
    const pos = [];
    rings.forEach((r) => {
      for (let j = 0; j <= J; j++) { const p = place(r.q, r.half[j][0], r.half[j][1], r.d); pos.push(p.x, p.y, p.z); }
      for (let j = J - 1; j >= 1; j--) { const p = place(r.q, -r.half[j][0], r.half[j][1], r.d); pos.push(p.x, p.y, p.z); }
    });
    const tip = place(prof(1), 0, HM, 0); pos.push(tip.x, tip.y, tip.z);
    const LIPS = 4, idx = { ice: [], rim: [], blue: [] };
    const plastic = (i, m) => {
      const r = rings[i], r2 = rings[i + 1];
      if (i < LIPS || r.q.t < T_WHITE - 1e-6) return 'ice';                     // the hood's edge round the face
      const j = m < J ? m : 2 * J - 1 - m;
      // the middle of the quad against the skirt's top, for the back, where the skirt runs over the narrowing sections
      const yc = (r.half[j][1] + r.half[j + 1][1] + r2.half[j][1] + r2.half[j + 1][1]) / 4;
      if (j < JS || yc < seamY((r.q.t + r2.q.t) / 2)) return 'ice';
      if (j >= JS + JB && r2.q.t <= CAP1 + 1e-6) return 'ice';                   // the hood's top
      return r.q.t < T_RIM - 1e-6 ? 'rim' : 'blue';
    };
    for (let i = 0; i < rings.length - 1; i++) for (let m = 0; m < NR; m++) {
      const a = i * NR + m, b = i * NR + ((m + 1) % NR), c = (i + 1) * NR + m, d = (i + 1) * NR + ((m + 1) % NR);
      idx[plastic(i, m)].push(a, c, b, b, c, d);
    }
    const last = (rings.length - 1) * NR, tipI = rings.length * NR;
    for (let m = 0; m < NR; m++) idx.ice.push(last + m, tipI, last + ((m + 1) % NR));
    // normals from the whole surface, so that the shading runs on across the parting lines
    const whole = new T.BufferGeometry();
    whole.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    whole.setIndex(idx.ice.concat(idx.rim, idx.blue)); whole.computeVertexNormals();
    const part = (list) => { const g = new T.BufferGeometry(); g.setAttribute('position', whole.attributes.position.clone()); g.setAttribute('normal', whole.attributes.normal.clone()); g.setIndex(list); return g; };
    // shapes on the shell: a point on the top half at a given t and x, or on a side at a given t and height; and the
    // way out from it
    const onTop = (t, x) => { const q = prof(t), p = sec(q, aAtX(q, Math.abs(x))); return place(q, Math.sign(x) * p[0], p[1], 0); };
    const onSide = (t, y, s) => { const q = prof(t), p = sec(q, aAtY(q, y)); return place(q, s * p[0], p[1], 0); };
    const outOf = (f, u, v, up) => {
      const e = 0.0015, du = f(u + e, v).sub(f(u - e, v)), dv = f(u, v + e).sub(f(u, v - e));
      const n = new T.Vector3().crossVectors(du, dv).normalize();
      return n.dot(up) < 0 ? n.negate() : n;
    };
    const top = (t, x, off) => onTop(t, x).add(outOf(onTop, t, x, V3(0, 1, 0)).multiplyScalar(off));
    const right = (t, y, off) => onSide(t, y, 1).add(outOf((a, b) => onSide(a, b, 1), t, y, V3(1, 0, 0)).multiplyScalar(off));
    const rrShape = (w, h, r, cx, cy) => {
      const s = new T.Shape(), x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
      s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
      s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
      s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
      s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
      return s;
    };
    const flat = (shape, z) => new T.ShapeGeometry(shape, 6).translate(0, 0, z);
    const own = (mat, g) => { const m = new T.Mesh(g, mat); return addMesh(m); };
    at(ICUBE.x, ICUBE.y, ICUBE.z, ICUBE.ry, () => {
      // the shell, ice first: the three share a place, so they are drawn in the order they are made, and the blue,
      // which does not hide what is behind it, goes over the ice it covers
      own(iceMat, part(idx.ice)); own(bondiRimMat, part(idx.rim)); own(bondiMat, part(idx.blue));
      // The face, in its own leaning plane (y up it from the bottom edge, z out of it): ice, with the opening for the
      // tube; the opening's edge in a light grey, the tube's black surround, and the screen.
      const SW = 0.305, SH = 0.236, SY = 0.215, SR = 0.012;
      at(0, FEET + LIP * Math.sin(LEAN), ZF + LIP * Math.cos(LEAN), 0, () => {
        const r0 = rings[0], outline = [];
        for (let j = 0; j <= J; j++) outline.push(new T.Vector2(r0.half[j][0], r0.half[j][1]));
        for (let j = J - 1; j >= 1; j--) outline.push(new T.Vector2(-r0.half[j][0], r0.half[j][1]));
        const face = new T.Shape(outline), hole = rrShape(SW, SH, SR, 0, SY);
        face.holes.push(hole);
        own(iceMat, new T.ShapeGeometry(face, 8));
        const edge = hole.getPoints(8), wpos = [], widx = [];
        edge.forEach((p) => wpos.push(p.x, p.y, 0, p.x, p.y, -0.016));
        for (let k = 0; k < edge.length - 1; k++) { const a = 2 * k, b = 2 * k + 2; widx.push(a, a + 1, b, b, a + 1, b + 1); }
        const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wpos, 3)); wg.setIndex(widx); wg.computeVertexNormals();
        matte(wg, 0xa3b0b7);
        const screen = (z0, mat) => {                     // the tube's face (TUBE)
          const g = new T.PlaneGeometry(2 * TUBE.a, 2 * TUBE.b, 40, 30), q = g.attributes.position, uv = g.attributes.uv;
          for (let i = 0; i < q.count; i++) {
            const x = q.getX(i) / TUBE.a, y = q.getY(i) / TUBE.b, k = 1 - 0.06 * (1 - (x * x + y * y) / 2);
            q.setZ(i, tubeZ(q.getX(i), q.getY(i)));
            uv.setXY(i, 0.5 + 0.5 * x * k, 0.5 + 0.5 * y * k);
          }
          g.computeVertexNormals();
          const m = new T.Mesh(g, mat); m.position.set(0, SY + 0.002, z0); m.castShadow = false; return addMesh(m);
        };
        screenMesh = screen(TUBE.z0, screenMat);
        glassMesh = screen(TUBE.z0 + 0.001, crtGlassMat);
        // the dark funnel from the opening, behind its light grey edge, down to the tube's rim: ray by ray from the
        // middle, the opening's rounded rectangle to the tube's edge
        (function funnel() {
          const N = 128, A = SW / 2, B = SH / 2, out = [], inn = [];
          for (let k = 0; k < N; k++) {
            const t = (k / N) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
            let d = Math.min(A / Math.max(1e-6, Math.abs(c)), B / Math.max(1e-6, Math.abs(sn)));
            let px = d * c, py = d * sn;
            if (Math.abs(px) > A - SR && Math.abs(py) > B - SR) {                // in a corner: onto its round
              const cx = Math.sign(px) * (A - SR), cy = Math.sign(py) * (B - SR), bb = c * cx + sn * cy;
              d = bb + Math.sqrt(Math.max(0, bb * bb - (cx * cx + cy * cy - SR * SR))); px = d * c; py = d * sn;
            }
            out.push(px, SY + py, -0.016);
            const e = 0.995 * Math.min(TUBE.a / Math.max(1e-6, Math.abs(c)), TUBE.b / Math.max(1e-6, Math.abs(sn))), ix = e * c, iy = e * sn;
            inn.push(ix, SY + 0.002 + iy, TUBE.z0 + tubeZ(ix, iy) - 0.0005);
          }
          const pos = [], idx = [];
          for (let k = 0; k < N; k++) { pos.push(out[3 * k], out[3 * k + 1], out[3 * k + 2], inn[3 * k], inn[3 * k + 1], inn[3 * k + 2]); }
          for (let k = 0; k < N; k++) { const a = 2 * k, b = 2 * ((k + 1) % N); idx.push(a, b, a + 1, b, b + 1, a + 1); }   // facing out of the opening
          const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
          gloss(fg, 0x15191c);
        })();
        // the line where the hood meets the skirt
        matte(rbox(0.33, 0.0016, 0.0012, 0, 0, seamY(0), 0.0004), 0x9eaaaf);
        // on the skirt: the speakers at the corners, the CD tray in the middle with its slot, the power button
        for (const sx of [-1, 1]) {
          gloss(flat(rrShape(0.062, 0.038, 0.0175, sx * 0.145, 0.037), 0.0008), 0x17869b);
          for (let k = 0; k < 4; k++) matte(rbox(0.046, 0.0014, 0.0006, 0, sx * 0.145, 0.026 + k * 0.0075, 0.0013), 0x0b5664);   // the grille
        }
        gloss(flat(rrShape(0.152, 0.024, 0.007, 0, 0.044), 0.0005), 0x7f8b91);
        gloss(flat(rrShape(0.148, 0.02, 0.005, 0, 0.044), 0.0008), 0xaeb9bd);
        gloss(flat(rrShape(0.026, 0.0036, 0.0018, 0, 0.044), 0.0012), 0x2a3135);
        gloss(new T.CircleGeometry(0.0065, 24).translate(0.093, 0.036, 0.0008), 0xb4bec2);
        gloss(new T.TorusGeometry(0.0065, 0.0009, 6, 24).translate(0.093, 0.036, 0.0009), 0x87939a);
        // inside, seen through the blue: the tube, square at its face and drawing in to the round neck
        const bulb = [], NB = 40;
        for (let k = 0; k <= 16; k++) {
          const d = -0.017 - (k / 16) * 0.3, f = smooth(-d, 0.06, 0.3), sc = 1 - 0.82 * f, n = lerp(5, 2, f);
          for (let m = 0; m < NB; m++) { const a = (m / NB) * Math.PI * 2; bulb.push(0.156 * sc * sgnPow(Math.cos(a), 2 / n), SY + 0.12 * sc * sgnPow(Math.sin(a), 2 / n), d); }
        }
        const bidx = [];
        for (let k = 0; k < 16; k++) for (let m = 0; m < NB; m++) { const a = k * NB + m, b = k * NB + ((m + 1) % NB); bidx.push(a, b, a + NB, b, b + NB, a + NB); }
        const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bulb, 3)); bg.setIndex(bidx); bg.computeVertexNormals();
        matte(bg, 0x161a1d);
        matte(mv(cyl(0.024, 0.024, 0.06, 16), 0, SY, -0.345, 0, Math.PI / 2), 0x2a2f33);
      }, -LEAN);
      // the chassis on the floor of the skirt
      matte(rbox(0.26, 0.008, 0.28, 0.003, 0, FEET + 0.03, ZF - 0.17), 0x7d878b);
      // On the fall of the back, three vents, and below them the handle: a loop of ice round a dark hollow, with the
      // grip across it. Each is drawn along the shell.
      const strip = (pts, r, hex, closed) => matte(new T.TubeGeometry(new T.CatmullRomCurve3(pts, !!closed), pts.length * 3, r, 8, !!closed), hex);
      for (const tv of [0.585, 0.635, 0.685]) {
        const xv = prof(tv).wt * 0.62, pts = [];
        for (let k = 0; k <= 16; k++) pts.push(top(tv, lerp(-xv, xv, k / 16), 0.0008));
        strip(pts, 0.0046, 0x0a3a46);
      }
      const TH = 0.81, A = 0.058, B = 0.033, Lt = onTop(TH + 0.002, 0).distanceTo(onTop(TH - 0.002, 0)) / 0.004;
      const loop = (s, off) => { const pts = []; for (let k = 0; k < 48; k++) { const w = (k / 48) * Math.PI * 2; pts.push(top(TH + sgnPow(Math.sin(w), 2 / 3.2) * B * s / Lt, sgnPow(Math.cos(w), 2 / 3.2) * A * s, off)); } return pts; };
      const rim = loop(0.94, 0.0015), cpos = [], cidx = [], cc = top(TH, 0, 0.0015);
      cpos.push(cc.x, cc.y, cc.z); rim.forEach((p) => cpos.push(p.x, p.y, p.z));
      for (let k = 0; k < rim.length; k++) cidx.push(0, 1 + k, 1 + ((k + 1) % rim.length));
      const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cpos, 3)); cg.setIndex(cidx); cg.computeVertexNormals();
      matte(cg, 0x073946);
      put(glossMat, tint(new T.TubeGeometry(new T.CatmullRomCurve3(loop(1, 0.004), true), 144, 0.0065, 8, true), 0xcdd6d9));
      const grip = []; for (let k = 0; k <= 12; k++) grip.push(top(TH, lerp(-A * 0.86, A * 0.86, k / 12), 0.006));
      put(glossMat, tint(new T.TubeGeometry(new T.CatmullRomCurve3(grip), 36, 0.0085, 10), 0xcdd6d9));
      // the door on the skirt's right side, and the blue round of its latch
      const door = []; for (let k = 0; k < 40; k++) { const w = (k / 40) * Math.PI * 2; door.push(right(0.5 + sgnPow(Math.cos(w), 2 / 5) * 0.13, 0.052 + sgnPow(Math.sin(w), 2 / 5) * 0.035, 0.0008)); }
      strip(door, 0.0017, 0xe2e8ea, true);
      const latch = right(0.52, 0.054, 0.001), ln = outOf((a, b) => onSide(a, b, 1), 0.52, 0.054, V3(1, 0, 0)), lq = new T.Quaternion().setFromUnitVectors(V3(0, 1, 0), ln);
      gloss(cyl(0.013, 0.013, 0.004, 24).applyQuaternion(lq).translate(latch.x, latch.y, latch.z), 0x1a8aa3);
      gloss(cyl(0.0055, 0.0055, 0.005, 16).applyQuaternion(lq).translate(latch.x, latch.y, latch.z), 0x15262c);
      // the foot that folds out under the face, four small feet, and the cord down behind the sideboard
      gloss(rbox(0.1, 0.008, 0.05, 0.003, 0, 0.004, ZF - 0.035), 0x1b8ca4);
      for (const [fx, fz] of [[-0.13, ZF - 0.05], [0.13, ZF - 0.05], [-0.1, ZF - 0.33], [0.1, ZF - 0.33]]) gloss(mv(cyl(0.011, 0.013, 0.01, 12), fx, 0.005, fz), 0xb9c3c6);
      matte(new T.TubeGeometry(new T.CatmullRomCurve3([V3(0.03, FEET + 0.04, ZF - D + 0.03), V3(0.05, FEET + 0.005, ZF - D + 0.005), V3(0.1, -0.02, ZF - D - 0.008), V3(0.18, -0.06, ZF - D - 0.01)]), 20, 0.003, 5), 0xd9dddf);
    });
  })();

  /* ───────────────────────── a rug, a print, a plant ───────────────────────── */
  await slice();
  (function buildRug() {
    // jute, bound at its edge; it does not lie quite flat
    const g = new T.BoxGeometry(RUG.w, RUG.h, RUG.d, 44, 1, 32), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), top = p.getY(i) > 0 ? 1 : 0;
      if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / 0.36, z / 0.36); else uv.setXY(i, (x + z) / 0.36, p.getY(i) / 0.36);
      if (top) p.setY(i, p.getY(i) + 0.001 * Math.sin(x * 5.1 + 1) * Math.sin(z * 4.3) + 0.0006 * Math.sin(x * 13 + z * 9));
    }
    g.computeVertexNormals();
    put(rugMat, mv(g, RUG.x, RUG.h / 2, RUG.z));
    const hw = RUG.w / 2, hd = RUG.d / 2, pts = [], r = 0.03;
    for (const [cx, cz, a0] of [[hw - r, hd - r, 0], [-hw + r, hd - r, 1], [-hw + r, -hd + r, 2], [hw - r, -hd + r, 3]]) for (let k = 0; k <= 4; k++) { const a = (a0 + k / 4) * Math.PI / 2; pts.push(V3(RUG.x + cx + Math.cos(a) * r, RUG.h * 0.6, RUG.z + cz + Math.sin(a) * r)); }
    matte(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true, 'catmullrom', 0.01), 200, 0.0085, 6, true), 0x6a5236);
  })();
  await slice();
  const glassMat = M({ color: 0x000000, roughness: 0.05, metalness: 0, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  glassMat.userData.envK = 1.4; envMats.push(glassMat);
  (function buildPrint() {
    // framed behind glass, on the wall left of the window
    const px = -1.36, py = 1.56, pw = 0.5, ph = pw * 704 / 512, fr = 0.016, z0 = ROOM.zBack;
    put(printMat, mv(new T.PlaneGeometry(pw, ph), px, py, z0 + 0.012));
    matte(rbox(pw + 0.01, ph + 0.01, 0.01, 0, px, py, z0 + 0.005), 0x2a2019);
    for (const b of [[px - pw / 2 - fr, px + pw / 2 + fr, py + ph / 2, py + ph / 2 + fr], [px - pw / 2 - fr, px + pw / 2 + fr, py - ph / 2 - fr, py - ph / 2], [px - pw / 2 - fr, px - pw / 2, py - ph / 2, py + ph / 2], [px + pw / 2, px + pw / 2 + fr, py - ph / 2, py + ph / 2]])
      gloss(rbox(b[1] - b[0], b[3] - b[2], 0.03, 0.003, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, z0 + 0.015), 0x120e0b);
    const gm = new T.Mesh(new T.PlaneGeometry(pw, ph), glassMat); gm.position.set(px, py, z0 + 0.016); scene.add(gm);
  })();
  await slice();
  const leafGeo = (w, h, curl, droop) => {                // a leaf plane with its base at the origin, curled back at the edges and the tip
    const g = new T.PlaneGeometry(w, h, 6, 8); g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / h; p.setZ(i, -curl * x * x * w - droop * y * y * h); }
    g.computeVertexNormals();
    return g;
  };
  const leafMat = M({ map: ficusTex, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.34 });
  leafMat.userData.envK = 0.9; envMats.push(leafMat);
  const barkMat = M({ color: 0x4a3a26, roughness: 0.8 });
  const soilMat = M({ color: 0x1c130c, roughness: 1 });
  (function rubberPlant() {
    // a tall rubber plant by the left wall, three stems out of one glazed planter on a walnut stand
    const x = -1.4, z = -0.24, rnd = mulberry(29), PH = 0.14;
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; put(furnMat, rod(V3(x + Math.cos(a) * 0.17, 0, z + Math.sin(a) * 0.17), V3(x + Math.cos(a) * 0.12, PH + 0.1, z + Math.sin(a) * 0.12), 0.011, 0.016)); }
    put(furnMat, mv(new T.TorusGeometry(0.145, 0.012, 8, 40), x, PH - 0.012, z, 0, Math.PI / 2));
    gloss(mv(lathe([[0, 0.006], [0.12, 0], [0.15, 0.012], [0.172, 0.1], [0.176, 0.29], [0.17, 0.3], [0.158, 0.3], [0.156, 0.28], [0, 0.28]], 48), x, PH, z), 0x8a7a5e);
    put(soilMat, mv(new T.CircleGeometry(0.157, 32), x, PH + 0.262, z, 0, -Math.PI / 2));
    const stems = [[0.0, 0.0, 1.78, 0.1, -0.02], [0.06, 0.05, 1.42, 0.2, 0.16], [-0.05, -0.04, 1.12, -0.06, -0.2]];
    stems.forEach(([ox, oz, top, lx, lz], s) => {
      const base = V3(x + ox, PH + 0.26, z + oz), end = V3(clamp(x + ox + lx, -1.7, 1), top, z + oz + lz);
      const curve = new T.CatmullRomCurve3([base, base.clone().lerp(end, 0.35).add(V3(lx * 0.25, 0, lz * 0.25)), base.clone().lerp(end, 0.72).add(V3(-lx * 0.1, 0, -lz * 0.1)), end]);
      put(barkMat, new T.TubeGeometry(curve, 30, 0.011 - s * 0.0015, 7));
      const n = 16 + ((top - 0.9) * 14 | 0);
      for (let i = 0; i < n; i++) {
        const t = 0.16 + 0.84 * (i / (n - 1)), p = curve.getPoint(t), a = i * 2.39996 + s * 1.3, young = smooth(t, 0.6, 1);
        const el = lerp(0.05, 1.0, young) + (rnd() - 0.5) * 0.4, len = lerp(0.32, 0.2, young) * (0.85 + rnd() * 0.3);
        let ox2 = Math.cos(a), oz2 = Math.sin(a);
        if (p.x + ox2 * len < ROOM.xMin + 0.08) ox2 = Math.abs(ox2) * 0.4;             // nothing grows into the wall
        const dir = V3(ox2 * Math.cos(el), Math.sin(el), oz2 * Math.cos(el)).normalize();
        const nrm = V3(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), side = V3().crossVectors(dir, nrm);
        const lg = leafGeo(len * 0.56, len, 0.1, 0.3 - 0.24 * young);
        lg.applyMatrix4(new T.Matrix4().makeBasis(side, dir, nrm).setPosition(p.x + dir.x * 0.03, p.y + dir.y * 0.03, p.z + dir.z * 0.03));
        put(leafMat, lg);
        put(barkMat, rod(p, p.clone().addScaledVector(dir, 0.034), 0.003, 0.0025, 5));
      }
    });
  })();

  /* ───────────────────────── lived in, in the nineties: a Discman, discs out of their cases, magazines, a cordless phone ───────────────────────── */
  await slice();
  const discmanMat = M({ map: discmanTex, roughness: 0.36 }); discmanMat.userData.envK = 1; envMats.push(discmanMat);
  const discMat = M({ map: discTex, roughness: 0.16, metalness: 0.85 }); discMat.userData.envK = 0.9; envMats.push(discMat);
  const phoneMat = M({ map: phoneTex, roughness: 0.5 });
  const cdDisc = (x, y, z, ry, rx) => { const g = new T.RingGeometry(0.0075, 0.06, 56, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.122, 0.5 - p.getZ(i) / 0.122); put(discMat, mv(g, x, y, z, ry, rx)); };
  function magazines(rnd, x, y, z, ry, covers) {         // a pile of magazines, none square to the next
    let yy = y;
    covers.forEach((cv, k) => {
      const th = 0.004 + rnd() * 0.003, r = ry + (rnd() - 0.5) * 0.5, ox = (rnd() - 0.5) * 0.03, oz = (rnd() - 0.5) * 0.03;
      matte(rbox(0.21, th, 0.275, 0.0008, x + ox, yy + th / 2, z + oz, r), 0xe6dfd0);
      put(coverMat, mv(coverPlane(cv, 0.208, 0.273), x + ox, yy + th + 0.0004, z + oz, r));
      yy += th + 0.0006;
    });
    return yy;
  }
  // A pocket calculator (the Sidebar's first; 3.0.0), from the seventies, on the rug with its LEDs still lit: a cream wedge rising
  // toward its display, a black face, the keys standing off it, each key's top cut from the same drawing as the face.
  // No maker's name on it: its plate is blank. The display shows how many ways a 3×3 can be mixed, 4.3252003 × 10^19.
  const CALC = { W: 0.068, D: 0.13, PW: 0.058, PD: 0.118, px: 6000, SL: 0.06 };   // body; face; drawing pixels a metre; the wedge's slope
  const calcKeys = (() => {
    const k = [], top = [-0.0216, -0.0108, 0, 0.0108, 0.0216], num = [-0.0195, -0.0065, 0.0065, 0.0195];
    const BLK = 0x1c1c1e, BLUE = 0x2f97b5, CREAM = 0xe4d9bd;
    [['√x', 'x²'], ['SIN', 'SIN⁻¹'], ['COS', 'COS⁻¹'], ['TAN', 'TAN⁻¹'], ['', '']].forEach(([t, sub], i) => k.push({ x: top[i], z: -0.0262, w: 0.0086, d: 0.0062, col: i === 4 ? BLUE : BLK, t, sub }));
    [['x⇄y', '→R'], ['R↓', '→P'], ['eˣ', 'LN'], ['STO', 'LOG'], ['RCL', '10ˣ']].forEach(([t, sub], i) => k.push({ x: top[i], z: -0.0164, w: 0.0086, d: 0.0062, col: BLK, t, sub }));
    k.push({ x: -0.0162, z: -0.0066, w: 0.0194, d: 0.0062, col: BLK, t: 'ENTER↑', sub: '' });
    [['CHS', 'π'], ['EEX', ''], ['CLx', 'CLR']].forEach(([t, sub], i) => k.push({ x: top[i + 2], z: -0.0066, w: 0.0086, d: 0.0062, col: BLK, t, sub }));
    [['−', '7', '8', '9'], ['+', '4', '5', '6'], ['×', '1', '2', '3'], ['÷', '0', '·', 'DSP']].forEach((row, r) => row.forEach((t, c) => k.push({ x: num[c], z: 0.0058 + r * 0.0122, w: 0.0098, d: 0.0078, col: CREAM, t, sub: '', dark: true })));
    return k;
  })();
  const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const calcPaint = (emis) => (g, w, h) => {
    const s = CALC.px, X = (x) => (x + CALC.PW / 2) * s, Z = (z) => (z + CALC.PD / 2) * s;
    const hex = (n) => '#' + n.toString(16).padStart(6, '0');
    g.fillStyle = emis ? '#000' : '#18181a'; g.fillRect(0, 0, w, h);
    if (!emis) {
      // the display's window: dark red glass in a black bezel, a sheen across its top
      g.fillStyle = '#060606'; g.fillRect(X(-0.0265), Z(-0.0565), 0.053 * s, 0.0175 * s);
      const gl = g.createLinearGradient(0, Z(-0.055), 0, Z(-0.041)); gl.addColorStop(0, '#2a0806'); gl.addColorStop(1, '#140303');
      g.fillStyle = gl; g.fillRect(X(-0.025), Z(-0.055), 0.05 * s, 0.0145 * s);
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(X(-0.025), Z(-0.055), 0.05 * s, 0.004 * s);
      // two slide switches under it: on/off at the left, degrees/radians at the right
      for (const [x0, on] of [[-0.024, 0.0048], [0.012, 0.0]]) {
        g.fillStyle = '#050505'; g.fillRect(X(x0), Z(-0.0372), 0.012 * s, 0.0022 * s);
        g.fillStyle = '#9a9a96'; g.fillRect(X(x0 + 0.0008 + on), Z(-0.0376), 0.0058 * s, 0.003 * s);
      }
      g.fillStyle = '#8a8a86'; g.font = '600 ' + Math.round(0.0013 * s) + 'px Arial, sans-serif'; g.textAlign = 'center';
      g.fillText('OFF   ON', X(-0.018), Z(-0.0322)); g.fillText('DEG   RAD', X(0.018), Z(-0.0322));
      // the keys' faces (each key's top is cut from here), their second labels in blue on the face under them
      for (const k of calcKeys) {
        const x0 = X(k.x - k.w / 2), z0 = Z(k.z - k.d / 2), kw = k.w * s, kd = k.d * s;
        g.fillStyle = hex(k.col); g.fillRect(x0, z0, kw, kd);
        const sh = g.createLinearGradient(0, z0, 0, z0 + kd); sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(1, 'rgba(0,0,0,0.12)');
        g.fillStyle = sh; g.fillRect(x0, z0, kw, kd);
        if (k.t) {
          const big = k.dark && /^[0-9·−+×÷]$/.test(k.t);
          g.fillStyle = k.dark ? '#1a1a1a' : '#f2f0ea'; g.font = '700 ' + Math.round((big ? 0.0036 : 0.0021) * s) + 'px Arial, sans-serif';
          g.textBaseline = 'middle'; g.fillText(k.t, x0 + kw / 2, z0 + kd * 0.5, kw * 0.9);
        }
        if (k.sub) { g.fillStyle = '#5fa8cc'; g.font = '600 ' + Math.round(0.0016 * s) + 'px Arial, sans-serif'; g.textBaseline = 'top'; g.fillText(k.sub, x0 + kw / 2, z0 + kd + 0.0004 * s, kw); }
      }
      // the plate at the foot: blank, a silver line along it
      g.fillStyle = '#232325'; g.fillRect(X(-0.025), Z(0.0495), 0.05 * s, 0.0055 * s);
      g.fillStyle = '#8f8f8a'; g.fillRect(X(-0.025), Z(0.0495), 0.05 * s, 0.0004 * s);
    }
    // the digits: seven segments each, lit red; dim on the glass, bright in what glows
    const lit = emis ? '#ff3416' : '#5a0e08', cw = 0.0037 * s, ch = 0.0074 * s, t = 0.0007 * s, y0 = Z(-0.0518);
    g.save(); g.fillStyle = lit; if (emis) { g.shadowColor = '#ff2a10'; g.shadowBlur = 0.0012 * s; }
    const seg = (x, y, which) => {
      const sk = (yy) => x - (yy - y) * 0.12;          // the slant of the old displays
      const H = (yy) => g.fillRect(sk(yy) + t * 0.6, yy - t / 2, cw - t * 1.2, t);
      const V = (xx, ya, yb) => { g.beginPath(); g.moveTo(sk(ya) + xx - t / 2, ya + t * 0.5); g.lineTo(sk(ya) + xx + t / 2, ya + t * 0.5); g.lineTo(sk(yb) + xx + t / 2, yb - t * 0.5); g.lineTo(sk(yb) + xx - t / 2, yb - t * 0.5); g.fill(); };
      for (const c of which) {
        if (c === 'a') H(y); if (c === 'g') H(y + ch / 2); if (c === 'd') H(y + ch);
        if (c === 'f') V(0, y, y + ch / 2); if (c === 'b') V(cw, y, y + ch / 2); if (c === 'e') V(0, y + ch / 2, y + ch); if (c === 'c') V(cw, y + ch / 2, y + ch);
      }
    };
    let x = X(-0.0232);
    for (const c of '4.3252003') {
      if (c === '.') { g.fillRect(x - 0.0012 * s - (ch) * 0.12, y0 + ch - t / 2, t * 1.1, t * 1.1); continue; }
      seg(x, y0, SEG7[c]); x += cw + 0.0012 * s;
    }
    x = X(0.0122); for (const c of '19') { seg(x, y0, SEG7[c]); x += cw + 0.0012 * s; }
    g.restore();
  };
  let calcMat = null;
  function calculator(x, y, z, ry) {
    if (!calcMat) {
      const w = Math.round(CALC.PW * CALC.px), h = Math.round(CALC.PD * CALC.px);
      calcMat = M({ map: tex(makeCanvas(w, h, calcPaint(false))), roughness: 0.4, emissive: new T.Color(1, 1, 1), emissiveMap: tex(makeCanvas(w, h, calcPaint(true))), emissiveIntensity: 2.4 });
      calcMat.userData.envK = 0.8; envMats.push(calcMat);
    }
    const faceUV = (g) => {                            // a point of the face takes the drawing's pixel under it
      const p = g.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + CALC.PW / 2) / CALC.PW; uv[i * 2 + 1] = 1 - (p.getZ(i) + CALC.PD / 2) / CALC.PD; }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
    };
    at(x, y, z, ry, () => {
      const body = bevelBox(CALC.W, 0.019, CALC.D, 0.0045), bp = body.attributes.position;
      for (let i = 0; i < bp.count; i++) if (bp.getY(i) > 0) bp.setY(i, bp.getY(i) - bp.getZ(i) * CALC.SL);   // the wedge: its top rises toward the display
      body.computeVertexNormals();
      gloss(mv(body, 0, 0.0095, 0), 0xd9cfb2);
      at(0, 0.0193, 0, 0, () => {
        const r = 0.004, x0 = -CALC.PW / 2, x1 = CALC.PW / 2, y0 = -CALC.PD / 2, y1 = CALC.PD / 2, s = new T.Shape();
        s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
        s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
        s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
        s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
        const face = new T.ShapeGeometry(s, 6); face.rotateX(-Math.PI / 2); put(calcMat, faceUV(face));
        for (const k of calcKeys) {
          const kh = 0.0026;
          gloss(rbox(k.w, kh, k.d, 0.0009, k.x, kh / 2, k.z), k.col);
          const tp = new T.PlaneGeometry(k.w - 0.0018, k.d - 0.0018); tp.rotateX(-Math.PI / 2); tp.translate(k.x, kh + 0.00005, k.z);
          put(calcMat, faceUV(tp));
        }
      }, Math.atan(CALC.SL));
    });
  }
  await slice();
  (function nineties() {
    const rnd = mulberry(303), Y = RUG.h + 0.0016;
    at(0, 0, -0.09, 0, () => {
      // on the rug, in front of the ottoman: the Discman, its headphones, the lead between them
      at(-0.25, Y, 0.44, 0.5, () => {
        gloss(mv(roundedBox(0.134, 0.027, 0.146, 0.012, 6, 3, 6), 0, 0.0135, 0), 0x3c3e44);
        const top = new T.CircleGeometry(0.062, 48); top.rotateX(-Math.PI / 2);
        put(discmanMat, mv(top, 0, 0.0294, -0.004));
        gloss(mv(cyl(0.064, 0.066, 0.004, 48), 0, 0.027, -0.004), 0x4a4c52);
        for (let k = 0; k < 4; k++) gloss(rbox(0.014, 0.005, 0.006, 0.001, -0.03 + k * 0.02, 0.016, 0.0735), k === 0 ? 0xd8d2c4 : 0x8a877e);     // play, stop, skip
        gloss(rbox(0.006, 0.008, 0.02, 0.001, 0.0675, 0.014, 0.02), 0x8a877e);                                                             // the volume wheel
        metal(mv(cyl(0.003, 0.003, 0.012, 8), 0.07, 0.013, -0.03, 0, 0, Math.PI / 2), 0xb08a4a);                                                // the jack
      });
      const hp = V3(-0.02, Y, 0.56);
      at(hp.x, hp.y, hp.z, -0.5, () => {
        const band = new T.TorusGeometry(0.078, 0.0022, 6, 40, Math.PI * 1.08); band.rotateZ(-Math.PI * 0.04);
        metal(mv(band, 0, 0.03, -0.004, 0, -1.28), 0x8a8c90);
        for (const sx of [-1, 1]) {
          at(sx * 0.078, 0.0, 0.0, 0, () => {
            matte(mv(cyl(0.031, 0.033, 0.016, 28), 0, 0.008, 0), 0x17171a);                    // foam pad
            gloss(mv(cyl(0.024, 0.026, 0.01, 24), 0, 0.021, 0), 0x25262a);                     // the driver's cap
            gloss(rbox(0.008, 0.006, 0.03, 0.002, 0, 0.028, -0.012), 0x25262a);
          }, sx * 0.0, sx * -0.12);
        }
      });
      const lead = [V3(-0.25 + 0.07 * Math.cos(0.5) - 0.03 * Math.sin(0.5), Y + 0.013, 0.44 - 0.07 * Math.sin(0.5) - 0.03 * Math.cos(0.5)), V3(-0.16, Y + 0.002, 0.345), V3(-0.11, Y + 0.002, 0.41), V3(-0.17, Y + 0.002, 0.52), V3(-0.13, Y + 0.004, 0.565), V3(-0.108, Y + 0.012, 0.546)];
      matte(new T.TubeGeometry(new T.CatmullRomCurve3(lead), 48, 0.0013, 5), 0x0c0c0c);
      // to the right: three discs out, one case open, its disc on the rug, the booklet of another unfolded
      cdCase(7, 0.3, Y, 0.42, -0.35, true);
      cdDisc(0.2, Y + 0.0012, 0.56, 0.4, 0);
      cdCase(2, 0.42, Y, 0.55, 0.5); cdCase(5, 0.415, Y + CD.t * 0.55 + 0.0052, 0.565, 0.18);
      at(0.56, Y, 0.38, -0.2, () => {                      // a booklet, open face down, tented on its fold
        for (const sx of [-1, 1]) at(0, 0.0218, 0, 0, () => { matte(rbox(0.12, 0.0012, 0.12, 0, sx * 0.0595, 0, 0), 0xe9e2d2); put(coverMat, mv(coverPlane(sx > 0 ? 3 : 6, 0.118, 0.118), sx * 0.0595, 0.0008, 0)); }, 0, sx * -0.18);
      });
      calculator(0.03, Y, 0.37, -0.26);                 // on the open rug between the Discman's lead and the discs, its display toward the couch (the Sidebar's first; 3.0.0)
    });
    // behind the ottoman, by the sideboard: the magazines, a mug gone cold on top
    const mt = magazines(rnd, -0.62, 0.001, -1.22, 0.3, [10, 8, 11, 9, 8]);
    at(-0.6, mt, -1.2, 1.1, () => {
      gloss(lathe([[0, 0], [0.034, 0], [0.038, 0.004], [0.04, 0.085], [0.037, 0.085], [0.035, 0.008], [0, 0.008]], 28), 0xc9541e);
      gloss(mv(new T.CircleGeometry(0.0355, 24), 0, 0.06, 0, 0, -Math.PI / 2), 0x1a0f08);
      const h = new T.TorusGeometry(0.024, 0.0055, 8, 20, Math.PI); h.rotateZ(-Math.PI / 2);
      gloss(mv(h, 0.04, 0.044, 0), 0xc9541e);
    });
    magazines(rnd, 0.3, RUG.h + 0.0015, -0.8, -0.9, [9, 11]);
  })();
  // a side table by the chair's arm, under the arc lamp: the cordless phone on its base, a glass, a paperback face down
  await slice();
  (function sideTable() {
    const sx = 0.5, sz = -1.17, TOP = 0.5;
    at(sx, 0, sz, 0, () => {
      gloss(lathe([[0, 0], [0.16, 0], [0.165, 0.006], [0.15, 0.014], [0.06, 0.03], [0.022, 0.07], [0.017, 0.2], [0.017, 0.44], [0.04, TOP - 0.03], [0.1, TOP - 0.022], [0, TOP - 0.022]], 40), BLACK);
      put(furnMat, mv(lathe([[0, 0], [0.215, 0], [0.228, 0.006], [0.23, 0.016], [0.224, 0.022], [0, 0.022]], 56), 0, TOP - 0.022, 0));
      // the phone: a charging base, the handset lying in it, two antennas
      at(-0.07, TOP, -0.06, 0.5, () => {
        const base = bevelBox(0.1, 0.03, 0.2, 0.006), bp = base.attributes.position;
        for (let i = 0; i < bp.count; i++) if (bp.getY(i) > 0) bp.setY(i, bp.getY(i) + (0.06 - bp.getZ(i)) * 0.09);
        base.computeVertexNormals();
        gloss(mv(base, 0, 0.015, 0), 0x2b2a28);
        at(0, 0.043, 0.0, 0, () => {
          gloss(mv(roundedBox(0.054, 0.026, 0.19, 0.012, 4, 3, 8), 0, 0, 0), 0x333230);
          put(phoneMat, mv(new T.PlaneGeometry(0.044, 0.17), 0, 0.0134, 0, 0, -Math.PI / 2));
          matte(rod(V3(0.018, 0.004, -0.092), V3(0.02, 0.012, -0.15), 0.0035, 0.003, 8), BLACK);
        }, -0.09);
        metal(rod(V3(-0.036, 0.03, -0.085), V3(-0.05, 0.19, -0.11), 0.0022, 0.0015, 6), CHROME);
        gloss(mv(new T.SphereGeometry(0.0025, 8, 6), 0.03, 0.036, 0.085), 0xff3a1a);
      });
      gloss(lathe([[0, 0], [0.03, 0], [0.034, 0.004], [0.036, 0.1], [0.034, 0.1], [0.032, 0.012], [0, 0.012]].map((q) => [q[0], q[1] + TOP]), 24).translate(0.1, 0, -0.08), 0x6a4a2a);
      const bk = book(0.022, 0.18, 0.115, 13, true); put(bookMat, mv(bk, 0.04, TOP + 0.011, 0.11, 2.2));
      cdCase(0, -0.1, TOP, 0.13, -0.6);
    });
  })();
  // by the left wall: a tower of compact discs, a slot each
  await slice();
  (function cdTower() {
    const rnd = mulberry(77), H = 1.06;
    at(ROOM.xMin + 0.012, 0, -1.12, Math.PI / 2, () => {
      gloss(rbox(0.21, 0.02, 0.18, 0.004, 0, 0.01, 0.09), BLACK);
      for (const sx of [-1, 1]) gloss(rbox(0.014, H, 0.15, 0.003, sx * 0.086, 0.02 + H / 2, 0.08), BLACK);
      gloss(rbox(0.186, H, 0.006, 0, 0, 0.02 + H / 2, 0.008), 0x0c0b0a);
      gloss(rbox(0.2, 0.014, 0.165, 0.004, 0, 0.02 + H + 0.007, 0.085), BLACK);
      for (let k = 0; k < 62; k++) {
        const y = 0.034 + k * 0.0166;
        for (const sx of [-1, 1]) gloss(rbox(0.006, 0.002, 0.12, 0, sx * 0.076, y - 0.0012, 0.08), 0x1c1a18);
        if (rnd() < 0.14 || k > 58) continue;
        gloss(mv(new T.BoxGeometry(CD.d, CD.t - 0.0006, CD.h), (rnd() - 0.5) * 0.004, y + CD.t / 2, 0.012 + CD.h / 2 + 0.012 + rnd() * 0.01), CD_COL[(rnd() * CD_COL.length) | 0]);
      }
      cdPile(rnd, 0.01, 0.02 + H + 0.014, 0.16, 4);
    });
  })();
  await slice();
  flush();

  /* ───────────────────────── lights ───────────────────────── */
  // dusk: a low sun through the blinds, dim; the room is lit by the arc lamp and the iCube's screen and falls off to black away from them
  await slice();
  const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(hemi);
  const sun = new T.SpotLight(0xffffff, 10, 0, 0.03, 0.2, 0);
  sun.position.copy(SUN_POS); sun.target.position.copy(G0).addScaledVector(SUN_DIR, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  sun.shadow.camera.near = 36; sun.shadow.camera.far = 50; sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.01; sun.shadow.radius = 7;   // (3.2.2) the blinds' stripes on a cube with soft edges, as a real sun's are
  scene.add(sun, sun.target);
  const fill = new T.DirectionalLight(0xa9bfe6, 0.3); fill.position.set(1.4, 2.4, 4); scene.add(fill);
  const bounce = new T.PointLight(0xff9a55, 2, 4, 2); bounce.position.set(0.3, 0.4, 0.35); scene.add(bounce);       // what the sun's patch on the rug gives back
  // the arc lamp: most of its light falls out of the open underside of the globe, the rest glows through the glass
  const arcSpot = new T.SpotLight(0xffffff, 10, 0, 1.15, 0.9, 2);
  arcSpot.position.set(ARC.gx, ARC.gy - 0.03, ARC.gz); arcSpot.target.position.set(ARC.gx - 0.22, 0, ARC.gz + 0.4);
  arcSpot.castShadow = true; arcSpot.shadow.mapSize.set(1024, 1024); arcSpot.shadow.autoUpdate = false; arcSpot.shadow.needsUpdate = true; arcSpot.shadow.camera.near = 0.2; arcSpot.shadow.camera.far = 6;
  arcSpot.shadow.bias = -0.0008; arcSpot.shadow.normalBias = 0.02; arcSpot.shadow.radius = 5;
  scene.add(arcSpot, arcSpot.target);
  const arcGlow = new T.PointLight(0xffffff, 2, 5, 2); arcGlow.position.set(ARC.gx, ARC.gy, ARC.gz); scene.add(arcGlow);
  // the iCube's screen: yellow on black, so a little warm light, on what is in front of it. A spot just off the middle
  // of the glass, pointing out square to the leaning face, with a cone too wide to see the edge of: the room in front
  // is in it, while the glass and the face round it are behind it, so neither shows it back nor lights up with it.
  const screenLight = new T.SpotLight(0xffd06a, 1, 2.4, Math.PI / 2 - 0.02, 0.25, 2);
  const glassOut = V3(0, Math.sin(0.17), Math.cos(0.17)).applyAxisAngle(V3(0, 1, 0), ICUBE.ry);
  screenLight.position.set(ICUBE.x, ICUBE.y + 0.228, ICUBE.z).addScaledVector(V3(Math.sin(ICUBE.ry), 0, Math.cos(ICUBE.ry)), 0.2);
  if (ICM) {                                             // from the ICM's own glass, wherever that is
    screenMesh.updateMatrixWorld();
    glassOut.set(0, 0, 1).transformDirection(screenMesh.matrixWorld);
    screenLight.position.set(0, 0, TUBE.sag).applyMatrix4(screenMesh.matrixWorld).addScaledVector(glassOut, 0.05);
  }
  screenLight.target.position.copy(screenLight.position).add(glassOut);
  scene.add(screenLight, screenLight.target);

  /* ───────────────────────── the puzzles: an Axis Cube, a 3×3, a 2×2 and a Ghost Cube ───────────────────────── */
  await slice();
  const FACE_N = [V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0), V3(0, -1, 0), V3(0, 0, 1), V3(0, 0, -1)];
  // orange lighter, as saturated, and green a little softer and lighter (Marcos, colour-blind: the two told apart better)
  const FACE_COL = ['#1e96f0', '#2ac672', '#d9f531', '#f4f1ea', '#ff7b3d', '#ef2b45'].map((h) => new T.Color(h));
  const RUSH_RED = new T.Color('#ff1f24');               // (Rush's cubes' red, see wornSticker's fresh)
  const CUT = 1 / 3, GAP = 0.012, STK_M = 0.048, STK_R = 0.05, STK_H = 0.014, STK_RIM = 0.014;
  const MIRROR_COL = new T.Color('#e6e9ee');            // (the Mirror Cube's: its stickers are chrome, chromeMat; this is their colour where paint stands in for it)
  const HOLLOW = 0.082, HOLLOW_R = 0.028, HOLLOW_COL = new T.Color(0.02, 0.02, 0.024), LOST_COL = new T.Color(0.05, 0.047, 0.043);   // the Ghost Cube's stickers are white outlines: how wide the band is, and the dark that shows through

  function polytope(planes) {
    const n = planes.length, verts = [];
    const c23 = V3(), c31 = V3(), c12 = V3();
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      const n1 = planes[i].n, n2 = planes[j].n, n3 = planes[k].n;
      c23.crossVectors(n2, n3);
      const det = n1.dot(c23);
      if (Math.abs(det) < 1e-8) continue;
      c31.crossVectors(n3, n1); c12.crossVectors(n1, n2);
      const p = V3().addScaledVector(c23, planes[i].d).addScaledVector(c31, planes[j].d).addScaledVector(c12, planes[k].d).multiplyScalar(1 / det);
      let ok = true;
      for (let m = 0; m < n; m++) { if (planes[m].n.dot(p) - planes[m].d > 1e-6) { ok = false; break; } }
      if (!ok) continue;
      let dup = false;
      for (const v of verts) { if (v.distanceToSquared(p) < 1e-10) { dup = true; break; } }
      if (!dup) verts.push(p);
    }
    const faces = [];
    for (let m = 0; m < n; m++) {
      const pl = planes[m];
      const pts = verts.filter((v) => Math.abs(pl.n.dot(v) - pl.d) < 1e-5);
      if (pts.length < 3) continue;
      const c = V3(); pts.forEach((p) => c.add(p)); c.multiplyScalar(1 / pts.length);
      let u = null;
      for (const p of pts) { const d = p.clone().sub(c); if (d.lengthSq() > 1e-10) { u = d.normalize(); break; } }
      if (!u) continue;
      const w = V3().crossVectors(pl.n, u);
      const sorted = pts.map((p) => { const d = p.clone().sub(c); return { p, a: Math.atan2(d.dot(w), d.dot(u)) }; }).sort((a, b) => a.a - b.a).map((o) => o.p);
      let area = 0;
      for (let i = 1; i + 1 < sorted.length; i++) area += V3().crossVectors(sorted[i].clone().sub(sorted[0]), sorted[i + 1].clone().sub(sorted[0])).length() * 0.5;
      if (area < 1e-5) continue;
      faces.push({ plane: pl, pts: sorted });
    }
    return { verts, faces };
  }
  function bevelPlanes(poly) {
    const out = [], F = poly.faces;
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const shared = F[i].pts.filter((p) => F[j].pts.indexOf(p) >= 0);
      if (shared.length < 2) continue;
      const n1 = F[i].plane.n, n2 = F[j].plane.n, dot = n1.dot(n2);
      if (dot > 0.92) continue;
      const o1 = F[i].plane.kind === 'outer', o2 = F[j].plane.kind === 'outer';
      const w = (o1 && o2) ? 0.06 : (o1 || o2) ? 0.034 : 0.022;
      const nb = n1.clone().add(n2).normalize();
      out.push({ n: nb, d: nb.dot(shared[0]) - w * Math.sqrt(Math.max(0.02, (1 - dot) / 2)), kind: 'bevel' });
    }
    return out;
  }
  function clip2D(poly, nx, ny, c) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  function inset2D(poly, m) {
    let out = poly.slice();
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      let ex = b[0] - a[0], ey = b[1] - a[1];
      const l = Math.hypot(ex, ey);
      if (l < 1e-9) continue;
      ex /= l; ey /= l;
      out = clip2D(out, -ey, ex, -ey * a[0] + ex * a[1] + m);
      if (out.length < 3) return null;
    }
    const res = [];
    for (const p of out) { const q = res[res.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) res.push(p); }
    if (res.length > 1 && Math.hypot(res[0][0] - res[res.length - 1][0], res[0][1] - res[res.length - 1][1]) < 1e-6) res.pop();
    if (res.length < 3) return null;
    let area = 0;
    for (let i = 0; i < res.length; i++) { const a = res[i], b = res[(i + 1) % res.length]; area += a[0] * b[1] - b[0] * a[1]; }
    return area * 0.5 > 2e-3 ? res : null;
  }
  function roundOutline(poly, r, steps) {
    const out = [], n = poly.length;
    for (let i = 0; i < n; i++) {
      const p0 = poly[(i + n - 1) % n], p = poly[i], p1 = poly[(i + 1) % n];
      const a0 = Math.atan2(-(p[0] - p0[0]), p[1] - p0[1]);
      let a1 = Math.atan2(-(p1[0] - p[0]), p1[1] - p[1]);
      while (a1 < a0) a1 += Math.PI * 2;
      for (let k = 0; k <= steps; k++) { const a = a0 + (a1 - a0) * k / steps; out.push([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    }
    return out;
  }
  function geoFrom(pos, nor, col) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return g;
  }

  const bodyMat = M({ color: 0x0b0b0d, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35 }, true);
  const stickerMat = M({ vertexColors: true, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.18 }, true);
  stickerMat.onBeforeCompile = (sh) => {
    // fluorescent plastic: a little of its own colour comes back even in shade
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.16;');
  };
  envMats.push(bodyMat, stickerMat);
  // the Mirror Cube's stickers: chrome, with the room in them (they take the reflections the cubes take, captureEnv)
  // (the room is dim and warm, so a true mirror of it reads as dark brass: its reflections are lifted well past the
  // other things', a touch of roughness spreads the lamp and the window over more of each face, most of the room's
  // warmth is taken out of what it gives back, and it keeps a little cool light of its own. Its colour is in its
  // geometry, MIRROR_COL, so that in Rush the patch where a lost face's chrome was is a dull dark one, LOST_COL)
  const chromeMat = M({ vertexColors: true, metalness: 1, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.04 }, true);
  // The far side (the app's since 4.4.8; eva01's first): the half of the room behind the camera, which nothing in the game ever looks at, so it was
  // a bare wall, and the Mirror Cube, held up to the camera, showed mostly that. It is painted once instead, highly
  // detailed (Marcos, 7 Dec: "render the opposite side of the room highly detailed, then stretch the image so it
  // works when it's put pre-rendered on top of the mirror for reflections, just for the mirror"; and what is there:
  // "Put a plant, the bookshelf in front, a coffee table with a game boy and a magazine, and the window light is
  // coming through the shades hitting that part of the room"): a picture of the room from where the cube is held,
  // toward that wall, with the camera the room's own render of it had (scripts/axis-cube/mirror/far.py says how it
  // was made). The chrome alone reads it. Its reflected ray is followed to the room's walls, and where it lands in
  // that picture's view, the picture is what it sees: stretched over the walls, floor and ceiling as that camera
  // saw them, so a face turning sweeps across the room behind you as a mirror's would. Toward its edges it gives way
  // to the room's own reflection (captureEnv), and the room's light still sets how bright it is (envMapIntensity).
  // Here the chrome is a true mirror (Marcos: "start with a fully reflective cube and then apply the texture ... That
  // way you can control the texture strength"): sharp, its colours its own, none of the grey light or the taking out
  // of colour the chrome had until then to make the dim room read as silver; uFarMix is how much of the picture it takes
  // over the room's reflection, uFarK how bright the picture is. And a little brushed (Marcos: "I just wanted to add a
  // bit of the brushed metal not delete the reflection"): fine lines across every face, each a touch brighter or
  // darker than the next and tilted a hair, so its highlights draw out across them; they run level on the sides and
  // front to back on top, and fade where they would be finer than the screen's pixels (the cube on the ottoman).
  // uBrush is how much. Followed from the camera, two and a half metres off,
  // a face would show a patch of the picture about the size of the console's screen; it is followed instead from an
  // eye nearer the cube, on the line to the camera (uFarNear of the way), as a cube held close to the face shows it:
  // each face takes in a wide stretch of the room behind you and sweeps across it as it turns. (Worked in the
  // camera's own space, where the camera is the origin.)
  const FAR = !TOON && (!LAB || BENCH);                // the app's, eva01's and eva02's (Marcos, 8 Dec: "Hasshin")
  const farU = FAR ? {
    uFar: { value: texel([0, 0, 0, 255], true) }, uFarOn: { value: 0 },
    uFarEye: { value: V3(0, 1.3, -0.9) },                // the picture's camera: where the cube is held, toward the wall opposite the window
    uFarTan: { value: new T.Vector2(Math.tan(37.5 * Math.PI / 180) * 1899 / 1068, Math.tan(37.5 * Math.PI / 180)) },   // 75° high, as wide as the render it was painted over
    uFarLo: { value: V3(ROOM.xMin, 0, ROOM.zBack) }, uFarHi: { value: V3(ROOM.xMax, ROOM.yMax, ROOM.zFront) },
    uFarMix: { value: 1 }, uFarK: { value: 0.9 }, uFarNear: { value: 0.45 }, uBrush: { value: 1 }, uBrushF: { value: 48 }
  } : null;
  if (FAR) {
    chromeMat.roughness = 0.04; chromeMat.clearcoat = 0;
    loader.load(texBase + 'far_side.jpg', (t) => {
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
      farU.uFar.value = t; farU.uFarOn.value = 1;
      try { renderer.initTexture(t); } catch { /* sent up on its first use instead */ }   // up to the GPU now, never in the middle of a solve
    });
  }
  const FAR_FRAG = `
  #if defined( RE_IndirectSpecular )
  {
    vec3 fr = inverseTransformDirection(reflect(normalize(-vViewPosition - vFarC * (1.0 - uFarNear)), geometryNormal), viewMatrix);
    fr += vec3(equal(fr, vec3(0.0))) * 1e-5;
    vec3 ex = max((uFarLo - vFarW) / fr, (uFarHi - vFarW) / fr);   // how far along it each pair of walls is, the one it leaves by
    vec3 d = vFarW + fr * min(ex.x, min(ex.y, ex.z)) - uFarEye;     // where it lands, from the picture's camera
    if (d.z > 0.05) {
      vec2 uv = vec2(0.5 - d.x / d.z / (2.0 * uFarTan.x), 0.5 + d.y / d.z / (2.0 * uFarTan.y));
      float w = smoothstep(0.0, 0.08, uv.x) * smoothstep(0.0, 0.08, 1.0 - uv.x) * smoothstep(0.0, 0.1, uv.y) * smoothstep(0.0, 0.1, 1.0 - uv.y) * smoothstep(0.05, 0.5, d.z) * uFarOn * uFarMix;
      radiance = mix(radiance, texture2D(uFar, clamp(uv, 0.0, 1.0)).rgb * uFarK * envMapIntensity, w);
    }
  }
  #endif`;
  // the brushing: a line's place across the lines (vBrushS, in the piece's own units, a little over one to a piece)
  // and the way across them as the camera sees it (vBrushA); each line's shade from a few layers of smooth noise
  const BRUSH_VERT = '\tvec3 bAx = abs(objectNormal.y) > 0.7 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);\n\tvBrushS = dot(transformed, bAx);\n\tvBrushA = normalize((modelViewMatrix * vec4(bAx, 0.0)).xyz);';
  const BRUSH_PARS = 'varying float vBrushS;\nvarying vec3 vBrushA;\nuniform float uBrush;\nuniform float uBrushF;\n' +
    'float bHash(float x) { return fract(sin(x * 127.1) * 43758.5453); }\n' +
    'float bNoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(bHash(i), bHash(i + 1.0), f); }\n';
  const BRUSH_FRAG = `
  float brushK = 0.0;
  {
    float bx = vBrushS * uBrushF;
    float ba = clamp(1.5 - fwidth(bx) * 3.0, 0.0, 1.0);        // gone where a line would be finer than a pixel
    float bn = 0.55 * bNoise(bx) + 0.3 * bNoise(bx * 2.7 + 13.0) + 0.15 * bNoise(bx * 7.1 + 29.0);
    brushK = (bn - 0.5) * ba * uBrush;
    normal = normalize(normal + vBrushA * brushK * 0.16);
  }`;
  chromeMat.onBeforeCompile = (sh) => {
    if (FAR) {                                           // the true mirror: the picture over the room's reflection, and nothing laid on after
      Object.assign(sh.uniforms, farU);
      sh.vertexShader = 'varying vec3 vFarW;\nvarying vec3 vFarC;\nvarying float vBrushS;\nvarying vec3 vBrushA;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvFarW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n\tvFarC = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;\n' + BRUSH_VERT);   // (a piece's origin is the cube's middle)
      sh.fragmentShader = BRUSH_PARS + 'varying vec3 vFarW;\nvarying vec3 vFarC;\nuniform float uFarNear;\nuniform sampler2D uFar;\nuniform float uFarOn;\nuniform vec3 uFarEye;\nuniform vec2 uFarTan;\nuniform vec3 uFarLo;\nuniform vec3 uFarHi;\nuniform float uFarMix;\nuniform float uFarK;\n' +
        sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BRUSH_FRAG)
          .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + FAR_FRAG)
          .replace('#include <dithering_fragment>', 'gl_FragColor.rgb = min(gl_FragColor.rgb * (1.0 + brushK * 0.5), vec3(32.0));\n\t#include <dithering_fragment>');   // (a lamp in a mirror this sharp would pass what the picture can hold)
      return;
    }
    silver(sh);
  };
  chromeMat.userData.envK = 3.4; envMats.push(chromeMat);
  // Rush's Mirror Cube keeps the chrome it had before the far side: silver, a little soft, its colour mostly taken out
  // and a grey light laid on (silver()). In Rush the faces kept have to stand out from the dull patches where faces were
  // lost, and the true mirror, dark wherever what it faces is dark, made them as dark as the patches (seen at stage 7,
  // the one face: Marcos, 7 Dec, "Can you update eva02 to check the one face mirror?"). The far side is the Mirror
  // Cube's in your hand, the one played for itself.
  function silver(sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 0.35) * 1.12 + vec3(0.05, 0.055, 0.065) * vColor.g;\n\t#include <dithering_fragment>'); }
  const rushChromeMat = FAR ? M({ vertexColors: true, metalness: 1, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.04 }, true) : chromeMat;
  // Rush's Mirror Cube whiter (the app's since 4.5.2; eva02's first), its lost faces matte, its chrome worn (Marcos, 8 Dec: "On rush can we do
  // the mirror a bit whiter so the reflection doesn't get confused with the black ones, the back faces should be less
  // reflective. And the mirror faces a bit worn"). Whiter: what the chrome shows is lifted from the bottom, so the
  // darkest of the room in it is a light grey, never the black of a lost face; the brightest stays where it was. The
  // patches where faces were lost (LOST_COL, told apart by their colour, chromeK) are no longer metal: dark plastic,
  // rough, with no coat, so they hold no reflection at all. And the chrome the worn cube's (it is the worn cube's mode):
  // scratches, long ones and fine ones, most dark with the dirt in them and some pale where they caught the light,
  // and duller scuffed stretches that blur what it shows. They are drawn on each face in the piece's own space, so
  // they stay on their sticker as it turns, and a scratch finer than a pixel fades rather than flickers.
  const RUSH_WEAR = !LAB || BENCH;                  // the app's, eva01's and eva02's (Marcos, 8 Dec: "Hasshin! Anyway")
  const WEAR_PARS = 'varying vec3 vWearP;\nvarying vec3 vWearN;\n' +
    'float wH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' +
    'vec2 wH2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }\n' +
    'float wN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1.0, 0.0)), f.x), mix(wH(i + vec2(0.0, 1.0)), wH(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
    // a grid of cells, some with a straight scratch about its middle: how much of a pale one (x) and a dark one (y) is here
    'vec2 wScr(vec2 p, float cell, float seed, float dens, float wid) {\n' +
    '  vec2 q = p / cell, c = floor(q), r = vec2(0.0);\n' +
    '  float px = max(fwidth(q.x), fwidth(q.y));\n' +
    '  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {\n' +
    '    vec2 cc = c + vec2(float(i), float(j)), h = wH2(cc + seed), g = wH2(cc + seed + 17.3);\n' +
    '    if (h.x > dens) continue;\n' +
    '    float an = g.x * 3.1416, L = 0.45 + 1.1 * g.y, w = wid * (0.5 + h.y);\n' +
    '    vec2 dir = vec2(cos(an), sin(an)), d = q - cc - g;\n' +
    '    float t = dot(d, dir), dist = length(d - dir * clamp(t, -L, L)), ww = max(w, px * 0.7);\n' +
    '    float k = (1.0 - smoothstep(ww * 0.5, ww + px * 0.5, dist)) * (w / ww) * (1.0 - smoothstep(L * 0.5, L, abs(t)));\n' +
    '    if (fract(h.x * 37.1) < 0.3) r.x = max(r.x, k); else r.y = max(r.y, k);\n' +
    '  }\n' +
    '  return r;\n' +
    '}\n';
  const WEAR_FRAG = `
  float chromeK = smoothstep(0.12, 0.45, vColor.g);            // the chrome, 1; a lost face's patch, 0
  vec3 wA = abs(vWearN);
  float wX = step(wA.y, wA.x) * step(wA.z, wA.x), wY = (1.0 - wX) * step(wA.z, wA.y);
  vec2 wP = wX > 0.5 ? vWearP.yz : wY > 0.5 ? vWearP.xz : vWearP.xy;
  float wF = wX > 0.5 ? sign(vWearN.x) + 2.0 : wY > 0.5 ? sign(vWearN.y) + 6.0 : sign(vWearN.z) + 10.0;   // each face its own
  vec2 wS = max(wScr(wP, 0.16, wF * 7.31, 0.2, 0.014), wScr(wP + 3.7, 0.06, wF * 3.17 + 41.0, 0.15, 0.02) * 0.7);
  float wHaze = smoothstep(0.35, 0.8, wN(wP * 6.0 + wF * 9.1) * 0.65 + wN(wP * 17.0 - wF * 4.3) * 0.35);
  roughnessFactor = mix(0.72, min(roughnessFactor + 0.14 * wHaze + 0.3 * max(wS.x, wS.y), 1.0), chromeK);
  metalnessFactor *= chromeK;
  diffuseColor.rgb *= mix(0.5, 1.0, chromeK);                 // (the patch as black as the plastic around it, not brown in the lamp's light)`;
  function wornSilver(sh) {
    sh.vertexShader = 'varying vec3 vWearP;\nvarying vec3 vWearN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvWearP = transformed;\n\tvWearN = objectNormal;');
    sh.fragmentShader = WEAR_PARS + sh.fragmentShader
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + WEAR_FRAG)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n\tmaterial.clearcoat *= chromeK * (1.0 - 0.6 * wHaze);\n\tmaterial.clearcoatRoughness = min(material.clearcoatRoughness + 0.3 * wHaze, 1.0);\n#endif')
      .replace('#include <dithering_fragment>', 'vec3 sv = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 0.3) + vec3(0.15, 0.155, 0.165);\n\tsv = sv * (1.0 - 0.28 * wS.y) + 0.12 * wS.x;\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, sv, chromeK);\n\t#include <dithering_fragment>');
  }
  if (rushChromeMat !== chromeMat) { rushChromeMat.onBeforeCompile = RUSH_WEAR ? wornSilver : silver; rushChromeMat.userData.envK = 3.4; envMats.push(rushChromeMat); }
  // The teaching cube's own (kind.worn): plastic gone dull and grey with handling, shaded where it is scuffed (its
  // colours are in its geometry), and stickers that have lost most of their gloss. Nothing added to their shaders:
  // the stickers' is the other stickers', the plastic's the plain one.
  const wornBodyMat = M({ vertexColors: true, roughness: 0.66, clearcoat: 0.1, clearcoatRoughness: 0.6 }, true);
  const wornStickerMat = M({ vertexColors: true, roughness: 0.68, clearcoat: 0.05, clearcoatRoughness: 0.7 }, true);   // (dull enough that the room's light overhead does not wash its colours white: they read in hand)
  wornStickerMat.onBeforeCompile = stickerMat.onBeforeCompile; wornStickerMat.userData.envK = 0.35;
  envMats.push(wornBodyMat, wornStickerMat);
  // (eva01) Rush's cubes (spot.clear): stickers that read at a glance in hand, whatever side of them the room's light
  // is on (Marcos, 5 Dec: "Too dark, I can't barely tell which ones are colored"): their own colour given back strongly,
  // as a toy's bright plastic does, and a satin gloss that does not wash them white
  const clearGlow = { value: 0.85 };
  const clearStickerMat = M({ vertexColors: true, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.35 }, true);
  clearStickerMat.onBeforeCompile = (sh) => {
    sh.uniforms.uClearGlow = clearGlow;
    sh.fragmentShader = 'uniform float uClearGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uClearGlow;');
  };
  envMats.push(clearStickerMat);
  const stickersOf = (spot) => (spot && spot.clear ? clearStickerMat : stickerMat);
  // (eva01) Beat Beat's two faces (Marcos, 5 Dec: "one goes dark when the other lights up, both are the same color"):
  // the same clear stickers, each face's on a material of its own, so that one can be lit while the other is put out
  // (uDim: its colour as it is, 1, down to almost the plastic's; uClearGlow: how much of its own colour it gives back;
  // uTint: what its colour is multiplied by, white but for Candy Cane's, whose stickers are white and turn red by it)
  const beatMats = [0, 1].map(() => {
    const glow = { value: clearGlow.value }, dim = { value: 1 }, tint = { value: new T.Color(1, 1, 1) }, m = M({ vertexColors: true, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.35 }, true);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uClearGlow = glow; sh.uniforms.uDim = dim; sh.uniforms.uTint = tint;
      sh.fragmentShader = 'uniform float uClearGlow;\nuniform float uDim;\nuniform vec3 uTint;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\tdiffuseColor.rgb *= uDim * uTint;\n\ttotalEmissiveRadiance += diffuseColor.rgb * uClearGlow;');
    };
    envMats.push(m);
    return { m, glow, dim, tint };
  });
  // Candy Cane's two colours, as tints of its white stickers (the white itself, then the red, or the mint's green)
  const CANDY = { red: new T.Color(RUSH_RED.r / FACE_COL[3].r, RUSH_RED.g / FACE_COL[3].g, RUSH_RED.b / FACE_COL[3].b),
    mint: new T.Color(FACE_COL[1].r / FACE_COL[3].r, FACE_COL[1].g / FACE_COL[3].g, FACE_COL[1].b / FACE_COL[3].b), white: new T.Color(1, 1, 1) };
  // and under each, put out, what a lost face shows (Marcos, 5 Dec: "The black is different for the rest of the
  // unmarked faces. It gotta be the same. No black vs gray"): the dull patch the glue left, in the lost faces' own
  // colour, on the clear stickers' own material, seen only while its face is dark
  const beatMarkMats = [0, 1].map(() => {
    const m = M({ vertexColors: true, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.35 }, true);
    m.onBeforeCompile = clearStickerMat.onBeforeCompile; m.visible = false;
    envMats.push(m);
    return m;
  });
  // (Master Mode) The teaching cube on the floor, in the ottoman's shadow (Marcos, 1 Dec: "it gotta feel a bit hidden,
  // with a line showing it a little bit ... like the [locked] cubes ... but less dark and a bit of rim light"): its
  // light turned down to a fifth and its colour half gone, as a locked cube's on the ottoman is but far less, and along
  // its edges turned toward the arc lamp a thin line of the lamp's warm light. Lifted, it comes out into the light
  // (uMmHide: 1 on the floor, 0 in hand; uMmLampV: toward the lamp, as the eye sees it).
  // Its pull (eva01; Marcos, 3 Dec: "the beat up cube should have a line of light like the locked cubes, and it should
  // also have shiny flares [...] this lines of light that goes through an object to make it desirable, and it should
  // jiggle randomly"). At rest it is Rush's door: every few seconds a shine crosses it, a wide streak and a thin one
  // behind, as on a prize in a game (the line of light along its edges it had went on 5 Dec, below) (uPull: how much
  // of it, 0 in hand and in the app; uPullC, uPullR: its middle and size as the eye sees it; uSweep:
  // where the shine is across it, -1.5 to 1.5). Its hop at random moments is the frame's.
  const mmHide = { value: 0 }, mmLampV = { value: new T.Vector3(0, 1, 0) };
  // (eva01; Marcos, 5 Dec: "fix the lighting of the worn cube [...] do a decolor of some pieces so only some yellow can
  // look well", then "The rim light in the edges, feel forced. It should hit on some side and fade out. Try to use the
  // room elements to cast a real rendered shadow instead of forcing it") on the floor nothing is done to its light: no
  // turning down, no greying, no line along its edges. The shade it is in is the room's (the ottoman's, as the floor's,
  // shadeFloor), and the light on it a real one, floorKey's, cut by the ottoman's shadow (further down). The stickers
  // that are not yellow are bleached in themselves (wornSticker, spot.bleach): the yellows are the colour in it.
  // mmShade: the light it keeps on the floor, its reflections, how much of its colour goes, the line along its edges, and
  // how much more light the shine brings (less on a cube in its own light than on one turned down)
  const mmShade = RUSH ? ['1.0', '1.0', '0.0', '0.0', '0.7'] : ['0.2', '0.3', '0.45', '0.7', '1.6'];
  const pull = { k: { value: 0 }, c: { value: new T.Vector3() }, r: { value: 1 }, sweep: { value: 9 }, next: 0 };
  // (the shine, eva01; Marcos, 5 Dec: "The shine should bring the colors out of the rubik") where the light passes, the
  // cube is out of its shadow and its colours are out: lit, and more themselves than the worn stickers are; a thin
  // glint runs at the light's leading edge
  const HIDE_LIGHT = `
    float mmBand = 0.0, mmGlint = 0.0;
    {
      if (uPull > 0.0) {
        vec3 pl = -vViewPosition - uPullC;
        float pd = dot(pl.xy, vec2(0.8, 0.6)) / uPullR;
        mmBand = uPull * exp(-pow((pd - uSweep) / 0.24, 2.0));
        mmGlint = uPull * exp(-pow((pd - uSweep - 0.2) / 0.03, 2.0));
      }
      float mmH = uMmHide * (1.0 - mmBand);
      float mmK = mix(1.0, ${mmShade[0]}, mmH) * (1.0 + ${mmShade[4]} * mmBand), mmSp = mix(1.0, ${mmShade[1]}, mmH);
      reflectedLight.directDiffuse *= mmK; reflectedLight.indirectDiffuse *= mmK; totalEmissiveRadiance *= mmK;
      reflectedLight.directSpecular *= mmSp; reflectedLight.indirectSpecular *= mmSp;
      #ifdef USE_CLEARCOAT
        clearcoatSpecularDirect *= mmSp; clearcoatSpecularIndirect *= mmSp;
      #endif
      float mmEdge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
      float mmToward = smoothstep(0.1, 0.7, dot(normal, uMmLampV));
      totalEmissiveRadiance += uMmHide * ${mmShade[3]} * mmEdge * mmToward * vec3(1.0, 0.8, 0.56);
      totalEmissiveRadiance += 0.22 * mmGlint * vec3(1.0, 0.97, 0.9);
    }`;
  const HIDE_END = `
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), ${mmShade[2]} * uMmHide * (1.0 - mmBand));
    gl_FragColor.rgb = max(vec3(0.0), mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 1.0 + 0.9 * mmBand));`;
  for (const m of [wornBodyMat, wornStickerMat]) {
    const own = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
    m.onBeforeCompile = (sh, r) => {
      if (own) own.call(m, sh, r);
      sh.uniforms.uMmHide = mmHide; sh.uniforms.uMmLampV = mmLampV;
      sh.uniforms.uPull = pull.k; sh.uniforms.uPullC = pull.c; sh.uniforms.uPullR = pull.r; sh.uniforms.uSweep = pull.sweep;
      sh.fragmentShader = 'uniform float uMmHide;\nuniform vec3 uMmLampV;\nuniform float uPull;\nuniform vec3 uPullC;\nuniform float uPullR;\nuniform float uSweep;\n' + sh.fragmentShader
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + HIDE_LIGHT)
        .replace('#include <dithering_fragment>', HIDE_END + '\n\t#include <dithering_fragment>');
    };
    m.customProgramCacheKey = () => 'mm-hide|' + key;
  }

  /* A puzzle is a cube cut across three turning axes, into three layers each (two on the 2×2). On the Axis Cube
     the axes are tilted inside the cube; on the 3×3 and the 2×2 they are square to its faces. On the Ghost Cube
     one axis runs close to the cube's long diagonal, and in the solved cube the three layers along it are each
     turned by its own angle about it: the outer two about 27° either way from the middle one. So the cuts across
     the layers do not run on from one layer to the next: on a face they break at each layer's edge, which is
     what makes its Xs and its long six-sided pieces. To turn anything else the layers are first brought into
     line (and the cube is then no cube). Each sticker is a thick white frame round black, the shape of its face:
     it is solved by shape alone. Each puzzle keeps its own pieces and its own history of turns, its place on the ottoman and the pose
     it floats in. */
  const ROT = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, 0, 1, 0, -1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1]];
  const mul3 = (A, B) => { const C = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return C; };
  const tr3 = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
  const apply3 = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
  const m4 = new T.Matrix4(), tmpV = V3();
  const cellOf = (p) => apply3(p.M, p.cell0);
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const AX_TILTED = [V3(2, 2, -1).multiplyScalar(1 / 3), V3(2, -1, 2).multiplyScalar(1 / 3), V3(1, -2, -2).multiplyScalar(1 / 3)];
  const AX_SQUARE = [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)];
  const AX_SQ1 = [V3(0, 1, 0), V3(1, 0, 0), V3(0, 0, 1)];   // the Square-1: its layers stacked upright, the slash about x
  // The Skewb (Marcos, 7 Dec: "Add the Mirror Cube and the Skewb before the 4x4"): a cube cut by four planes through
  // its middle, each square to one of its long diagonals, so that a turn takes half of it, four corners and three
  // centres, a third of the way round that diagonal. SK_DIAG: the diagonals, as signs; SK_AXES, the same as unit
  // vectors; SK_ROT[m], a third of a turn about diagonal m (right-handed), a whole-number matrix like ROT's.
  // SKEWB_HOME: where each of its fourteen pieces sits in the solved puzzle, its eight corners and six centres, which
  // also says which side of each cut it lies on (skSide).
  const SK_DIAG = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]];
  const SK_AXES = SK_DIAG.map((s) => V3(s[0], s[1], s[2]).normalize());
  const SK_ROT = SK_DIAG.map((s) => {
    const X = [[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]], R = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R.push(Math.round(0.5 * (X[i][j] + s[i] * s[j]) - (i === j ? 0.5 : 0)));
    return R;
  });
  const SKEWB_HOME = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) SKEWB_HOME.push([x, y, z]);
  for (let a = 0; a < 3; a++) for (const sd of [-1, 1]) { const c = [0, 0, 0]; c[a] = sd; SKEWB_HOME.push(c); }
  const skSide = (m, c) => Math.sign(SK_DIAG[m][0] * c[0] + SK_DIAG[m][1] * c[1] + SK_DIAG[m][2] * c[2]);
  const SK_STEP = 2 * Math.PI / 3;
  // The Mirror Cube: a 3×3 whose mechanism sits off the middle of its shell, a different way along each axis, so
  // every outer layer has a thickness of its own (here from about a fifth of the cube to almost half) and the pieces
  // are told apart by shape alone, every face one mirror. MIRROR_OFF: where the shell's middle is, seen from the
  // mechanism's; the whole puzzle is drawn back by it (P.shift), so the solved cube sits square in the hand.
  const MIRROR_OFF = V3(0.28, -0.2, 0.1);
  // The Ghost Cube's mechanism, measured from a photograph of one: its three faces in view were squared up, and the
  // layers' axis, its place in the cube and each layer's turn were fitted until the seams lay on the photograph's.
  // The axis the layers are stacked on is AX[0]; the other two are the middle layer's.
  const GHOST_UP = V3(-0.607, 0.484, 0.63).normalize();
  const GHOST_E1 = V3().crossVectors(GHOST_UP, V3(0, 1, 0)).normalize(), GHOST_E2 = V3().crossVectors(GHOST_UP, GHOST_E1);
  const GHOST_MID = T.MathUtils.degToRad(63.3);
  const AX_GHOST = [GHOST_UP,
    GHOST_E1.clone().multiplyScalar(Math.cos(GHOST_MID)).addScaledVector(GHOST_E2, Math.sin(GHOST_MID)),
    GHOST_E1.clone().multiplyScalar(-Math.sin(GHOST_MID)).addScaledVector(GHOST_E2, Math.cos(GHOST_MID))];
  // tilt: how it is turned toward the viewer when it floats. The Axis Cube and the Ghost Cube barely, so their
  // mechanisms stay square to the screen under their askew shells; the other two in the usual three-quarter view,
  // top and right face showing. stk: a puzzle's own stickers (see SK below).
  const KINDS = {
    axis: { axes: AX_TILTED, n: 3, tilt: [0.16, -0.22], scale: CUBE_SCALE },
    cube3: { axes: AX_SQUARE, n: 3, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.92 },
    cube2: { axes: AX_SQUARE, n: 2, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.8 },
    // off: where the cube's centre is, seen from the mechanism's. twist: in the solved cube, how far the bottom, the
    // middle and the top layer along AX[0] are turned about it
    // the Crazy 3×3 (the Sidebar lab), Mercury of the Planet series: a circle cut into every face, R its radius (of a
    // half-side, measured from a photograph of the real one), and the one face whose circle turns with it, white
    // (FACE_COL[3]); the other five stay where they are when their face turns
    crazy: { axes: AX_SQUARE, n: 3, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.92, crazy: { R: 0.85, bound: 3 } },
    // the Square-1 (the Sidebar lab): shown with its cut standing straight up the screen, the cube turned 15° on it;
    // looked at from a little above. Its grid is the 2×2's: the rows turn the top and the bottom, the columns slash
    sq1: { axes: AX_SQ1, n: 2, tilt: [0.42, 0], scale: CUBE_SCALE * 0.92, sq1: true },
    // the 4×4 (the Sidebar lab): four layers each way, its cells at -3, -1, 1, 3 so that a turn takes a cell to a cell
    cube4: { axes: AX_SQUARE, n: 4, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.95 },
    // the Puppet Cube (the Sidebar lab), see buildPuppet
    puppet: { axes: AX_SQUARE, n: 3, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.92, puppet: true },
    ghost: { axes: AX_GHOST, n: 3, tilt: [0.16, -0.22], scale: CUBE_SCALE * 0.92, off: V3(0.034, 0.075, -0.038), twist: [-27.5, 0, 26.7].map(T.MathUtils.degToRad), hollow: true, stk: { m: 0.04, r: 0.02, band: 0.078, hr: 0.012 } },
    // the Mirror Cube (Marcos's own, from a photograph of it, made chrome): black plastic, every face a mirror, the
    // stickers closer to the edges than a 3×3's. Solved by shape; a centre's turn on its own axis does not show (plain)
    mirror: { axes: AX_SQUARE, n: 3, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.92, off: MIRROR_OFF, mirror: true, plain: true, stk: { m: 0.03, r: 0.03 } },
    // the Skewb: its grid is the 2×2's, four rings for the four corners of the face toward the viewer (beginSkewb).
    // (SK_DIA, 4.5.8) its four dots a diamond instead, top, right, bottom and left, the cube held straight (Marcos, 8 Dec:
    // "Skewb shouldn't have the dots in diagonal?", then "Yes rotate the dots but keep the skewb straight")
    skewb: { axes: AX_SQUARE, n: 2, tilt: [0.46, -0.6], scale: CUBE_SCALE * 0.86, skewb: true }
  };
  // The Crazy 3×3's stickers, split by a face's circle. discClip: a convex outline cut down to the disc (round it, a
  // 72-sided polygon). minusDisc: a convex outline (anticlockwise) with the disc bitten out of it, the bite's edge
  // following the circle. fillet: an outline's sharp corners rounded off, r at most. freeSticker: a sticker of any
  // outline, its top flat and its rim leaning out to its base, as the others are.
  function discClip(poly, cx, cy, R) {
    let out = poly;
    for (let k = 0; k < 72 && out.length >= 3; k++) { const t = k * Math.PI / 36, c = Math.cos(t), sn = Math.sin(t); out = clip2D(out, -c, -sn, -R - c * cx - sn * cy); }
    return out.length >= 3 ? out : null;
  }
  function minusDisc(S, cx, cy, R) {
    const inside = (q) => Math.hypot(q[0] - cx, q[1] - cy) < R, items = [];
    for (let i = 0; i < S.length; i++) {
      const a = S[i], b = S[(i + 1) % S.length];
      if (!inside(a)) items.push({ p: a, k: 'v' });
      const dx = b[0] - a[0], dy = b[1] - a[1], fx = a[0] - cx, fy = a[1] - cy;
      const qa = dx * dx + dy * dy, qb = 2 * (fx * dx + fy * dy), qc = fx * fx + fy * fy - R * R, disc = qb * qb - 4 * qa * qc;
      if (disc <= 0) continue;
      const sq = Math.sqrt(disc);
      for (const t of [(-qb - sq) / (2 * qa), (-qb + sq) / (2 * qa)]) {
        if (t <= 0 || t >= 1) continue;
        items.push({ p: [a[0] + dx * t, a[1] + dy * t], k: (fx + t * dx) * dx + (fy + t * dy) * dy < 0 ? 'in' : 'out' });
      }
    }
    if (!items.some((q) => q.k === 'in')) return items.length ? S : null;   // clear of the circle, or all inside it
    const res = [];
    for (let i = 0; i < items.length; i++) {
      const q = items[i]; res.push(q.p);
      if (q.k !== 'in') continue;
      let j = i + 1; while (items[j % items.length].k !== 'out') j++;
      const o = items[j % items.length].p;
      const a0 = Math.atan2(q.p[1] - cy, q.p[0] - cx);
      let a1 = Math.atan2(o[1] - cy, o[0] - cx);
      while (a1 > a0) a1 -= Math.PI * 2;                  // round the circle the other way (the disc on the right)
      const steps = Math.max(2, Math.ceil((a0 - a1) / (Math.PI / 60)));
      for (let k = 1; k < steps; k++) { const a = a0 + (a1 - a0) * k / steps; res.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    }
    return res.length >= 3 ? res : null;
  }
  function fillet(poly, r) {
    const n = poly.length, out = [];
    for (let i = 0; i < n; i++) {
      const p = poly[i], a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      if (la < 1e-9 || lb < 1e-9) continue;
      const d1 = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], d2 = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
      const phi = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1])));
      const left = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) > 0;
      if (Math.PI - phi < 0.35 || !left) { out.push(p); continue; }
      const t = Math.min(r / Math.tan(phi / 2), 0.45 * la, 0.45 * lb), rr = t * Math.tan(phi / 2);
      const bx = d1[0] + d2[0], by = d1[1] + d2[1], bl = Math.hypot(bx, by), h = rr / Math.sin(phi / 2);
      const cxx = p[0] + bx / bl * h, cyy = p[1] + by / bl * h;
      const p1 = [p[0] + d1[0] * t, p[1] + d1[1] * t], p2 = [p[0] + d2[0] * t, p[1] + d2[1] * t];
      const a0 = Math.atan2(p1[1] - cyy, p1[0] - cxx);
      let a1 = Math.atan2(p2[1] - cyy, p2[0] - cxx);
      while (a1 < a0) a1 += Math.PI * 2;
      for (let k = 0; k <= 5; k++) { const an = a0 + (a1 - a0) * k / 5; out.push([cxx + rr * Math.cos(an), cyy + rr * Math.sin(an)]); }
    }
    return out;
  }
  function freeSticker(poly, P3, nn, U, W, push) {
    const tris = T.ShapeUtils.triangulateShape(poly.map((q) => new T.Vector2(q[0], q[1])), []);
    for (const t of tris) {
      let a = poly[t[0]], b = poly[t[1]], c = poly[t[2]];
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { const x = b; b = c; c = x; }
      push(P3(a, STK_H), nn); push(P3(b, STK_H), nn); push(P3(c, STK_H), nn);
    }
    const n = poly.length, out = poly.map((p, i) => {         // each corner's outward direction
      const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
      const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      const x = e1[1] / l1 + e2[1] / l2, y = -e1[0] / l1 - e2[0] / l2, l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = poly[i], b = poly[j], oa = out[i], ob = out[j];
      const Av = P3(a, STK_H), Bv = P3(b, STK_H), A2 = P3([a[0] + oa[0] * STK_RIM, a[1] + oa[1] * STK_RIM], 0), B2 = P3([b[0] + ob[0] * STK_RIM, b[1] + ob[1] * STK_RIM], 0);
      const na = V3().addScaledVector(U, oa[0]).addScaledVector(W, oa[1]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
      const nb = V3().addScaledVector(U, ob[0]).addScaledVector(W, ob[1]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
      push(Av, na); push(A2, na); push(B2, nb);
      push(Av, na); push(B2, nb); push(Bv, nb);
    }
  }
  function convexSticker(core, P3, nn, U, W, push, SK) {   // as every other sticker is drawn: rounded, its rim leaning out
    const top = roundOutline(core, SK.r, 6), base = roundOutline(core, SK.r + STK_RIM, 6);
    let mx = 0, my = 0; top.forEach((q) => { mx += q[0]; my += q[1]; }); mx /= top.length; my /= top.length;
    const C = P3([mx, my], STK_H);
    for (let t = 0; t < top.length; t++) {
      const a = top[t], b = top[(t + 1) % top.length], a2 = base[t], b2 = base[(t + 1) % top.length];
      const Av = P3(a, STK_H), Bv = P3(b, STK_H), A2 = P3(a2, 0), B2 = P3(b2, 0);
      push(C, nn); push(Av, nn); push(Bv, nn);
      const na = V3().addScaledVector(U, a[2]).addScaledVector(W, a[3]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
      const nb = V3().addScaledVector(U, b[2]).addScaledVector(W, b[3]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
      push(Av, na); push(A2, na); push(B2, nb);
      push(Av, na); push(B2, nb); push(Bv, nb);
    }
  }
  // The teaching cube's stickers (kind.worn): an old cube, in hands for years. All of it is made here, once, as plain
  // geometry and vertex colours (no picture, nothing done per frame), each sticker from a seed of its own, so it is the
  // same cube every time. A sticker keeps its colour, a little faded and dirtied, and torn it keeps at least five
  // sixths of itself: the cube is read by it. From the bottom up: where it is torn (a corner gone, a bite out of a side) what is under
  // it shows, the plastic dull with old glue or the sticker's own pale foil; the film itself; soft patches of dirt;
  // the paper showing white along a tear; chips and worn stretches along its edge; scratches. Each kind lies a hair
  // above the one before, so no two share a depth.
  // fade, dark: how much of the fading (greyer, dirtier) and of the darkening each colour takes (blue, green, yellow,
  // white, orange, red). Marcos is colour-blind, and to such eyes orange is told from red, and from yellow, mostly by
  // how light it is, and green from white the same way: so orange keeps its colour as it is, yellow all but, red only
  // darkens (away from orange), green takes little, and blue, which nothing is mistaken for, takes it all. White
  // yellows only a little and stays light: yellowing is what takes it toward green, more than dirt does.
  const WORN = { seed: 0x51ed, fade: [1, 0.3, 0.1, 0.3, 0, 0.3], dark: [1, 0.3, 0.1, 0.25, 0, 1], paper: new T.Color('#e6dfcc'), foil: new T.Color('#c6cbc6'), grime: new T.Color('#2a2620'), glue: new T.Color('#2a2824'), cream: new T.Color('#eadfba'), bleach: new T.Color('#bcb7a9') };
  function tornOut(S, cx, cy, R, amp, rnd) {             // minusDisc, the bite's edge ragged as torn paper is. edges: the points along each tear, each with the way into the sticker
    const B = minusDisc(S, cx, cy, R);
    if (!B || B === S) return null;
    const on = (q) => Math.abs(Math.hypot(q[0] - cx, q[1] - cy) - R) < 1e-7, n = B.length;
    let s = 0; while (s < n && on(B[s])) s++;
    if (s === n) return null;
    const poly = [], edges = [];
    for (let i = 0; i < n; i++) {
      const q = B[(s + i) % n];
      if (!on(q)) { poly.push(q); continue; }
      let j = i; while (j + 1 < n && on(B[(s + j + 1) % n])) j++;   // i to j: one run round the circle, from where it enters the sticker to where it leaves
      const e = B[(s + j) % n], a0 = Math.atan2(q[1] - cy, q[0] - cx);
      let a1 = Math.atan2(e[1] - cy, e[0] - cx); while (a1 > a0) a1 -= Math.PI * 2;
      const steps = Math.max(3, Math.round(R * (a0 - a1) / 0.024)), ph = rnd() * 6.28, edge = [];
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, a = a0 + (a1 - a0) * t, rr = R + amp * Math.min(1, 4 * Math.min(t, 1 - t)) * (0.9 * Math.sin(ph + t * 7) + 1.3 * (rnd() - 0.5));
        const p = [cx + rr * Math.cos(a), cy + rr * Math.sin(a), Math.cos(a), Math.sin(a)];
        poly.push(p); edge.push(p);
      }
      edges.push(edge); i = j;
    }
    return { poly, edges };
  }
  function wornSticker(core, r, P3, nn, U, W, col, face, rnd, sp, sn, sc, bleach, fresh) {
    const top = roundOutline(core, r, 6), N = top.length, nc = core.length;
    let mx = 0, my = 0; top.forEach((q) => { mx += q[0]; my += q[1]; }); mx /= N; my /= N;
    let hw = Infinity; top.forEach((q) => { hw = Math.min(hw, (q[0] - mx) * q[2] + (q[1] - my) * q[3]); });   // from its middle to its nearest side: every size below is a part of it
    const vert = (v, nv, c) => { sp.push(v.x, v.y, v.z); sn.push(nv.x, nv.y, nv.z); sc.push(c.r, c.g, c.b); };
    const tri = (a, b, c, ca, cb, cc, h) => {            // a flat triangle at height h, facing out whichever way round it came
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) { let x = b; b = c; c = x; x = cb; cb = cc; cc = x; }
      vert(P3(a, h), nn, ca); vert(P3(b, h), nn, cb); vert(P3(c, h), nn, cc);
    };
    const mix = (a, b, t) => a.clone().lerp(b, t);
    const area = (Q) => { let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
    const fade = WORN.fade[face], base = col.clone();
    if (face === 3) base.lerp(WORN.cream, 0.1 + 0.2 * rnd());       // white, a little yellowed
    const lum = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b;
    base.lerp(new T.Color(lum, lum, lum), 0.16 * fade * rnd()).lerp(WORN.grime, 0.1 * fade * rnd()).multiplyScalar(1 - 0.18 * WORN.dark[face] * rnd());
    // bleached (eva01's floor cube): years in the sun took every colour but its yellow down to a dusty pale with a
    // trace of what it was; its yellows are as they came. (No rnd() here: the tears below stay where they were.)
    if (bleach) { if (face === 2) base.copy(col); else base.lerp(WORN.bleach, 0.84); }
    // fresh (Rush's cubes, spot.clear; Marcos, 5 Dec: "Colors can't be too dark. Clear colors"): the colours as they
    // came, the tears, chips and scratches still on them; the red a purer, brighter one (6 Dec: "The red in the cube
    // looks desaturated, a bit brighter may be": the app's leans pink, and the glow washes it paler still)
    if (fresh) base.copy(face === 5 ? RUSH_RED : col);
    const paper = () => mix(WORN.paper, base, 0.3 * rnd()).multiplyScalar(0.8 + 0.2 * rnd());
    // torn: a disc bitten out of it, its middle out past a corner or a side. A sixth of the sticker at most is lost
    const amp = 0.04 * hw, A0 = area(top), tears = [], foil = face !== 3 && rnd() < 0.4;   // foil: what a tear leaves is the sticker's pale under-layer, not the plastic (no telling on white)
    let S = top;
    for (let t = rnd() < 0.46 ? (rnd() < 0.3 ? 2 : 1) : 0; t > 0; t--) {
      const i = Math.floor(rnd() * nc), a = core[i], b = core[(i + 1) % nc], tear = { cx: 0, cy: 0, R: 0 }, how = rnd();
      if (how < 0.55) {                                   // a corner: the tear reaches d in from its tip, round or all but straight across
        const ox = a[0] - mx, oy = a[1] - my, l = Math.hypot(ox, oy), d = hw * (0.3 + 0.5 * rnd());
        tear.R = hw * (0.6 + 2.4 * rnd() * rnd()); tear.cx = a[0] + ox / l * (r + tear.R - d); tear.cy = a[1] + oy / l * (r + tear.R - d);
      } else {                                            // a side: a bite d deep, or a long shallow strip gone from along it
        const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey), s = 0.2 + 0.6 * rnd(), d = hw * (how < 0.82 ? 0.15 + 0.3 * rnd() : 0.1 + 0.14 * rnd());
        tear.R = hw * (how < 0.82 ? 0.3 + 0.45 * rnd() : 1.2 + 1.6 * rnd()); tear.cx = a[0] + ex * s + ey / l * (r + tear.R - d); tear.cy = a[1] + ey * s - ex / l * (r + tear.R - d);
      }
      const cut = tornOut(S, tear.cx, tear.cy, tear.R, amp, rnd);
      if (!cut || area(cut.poly) < 0.84 * A0) continue;
      const near = (E, q) => E.some((p) => Math.hypot(p[0] - q.cx, p[1] - q.cy) < q.R + 0.2 * hw);
      if (tears.some((q) => q.edges.some((E) => near(E, tear)) || cut.edges.some((E) => near(E, q)))) continue;   // two tears keep clear of each other
      S = cut.poly; tear.edges = cut.edges; tears.push(tear);
    }
    const inTop = (x, y, mg) => {                         // on the sticker as it was cut, mg in from its edge
      let d2 = Infinity, ins = true;
      for (let i = 0; i < nc; i++) {
        const a = core[i], b = core[(i + 1) % nc], ex = b[0] - a[0], ey = b[1] - a[1], px = x - a[0], py = y - a[1];
        if (ex * py - ey * px < 0) ins = false;
        const t = clamp((px * ex + py * ey) / (ex * ex + ey * ey), 0, 1);
        d2 = Math.min(d2, (px - ex * t) * (px - ex * t) + (py - ey * t) * (py - ey * t));
      }
      return ins ? Math.sqrt(d2) >= mg - r : Math.sqrt(d2) <= r - mg;
    };
    const clear = (x, y, mg) => tears.every((q) => Math.hypot(x - q.cx, y - q.cy) > q.R + amp * 1.6 + mg);   // and mg clear of every tear
    const torn = new Set(); tears.forEach((q) => q.edges.forEach((E) => E.forEach((p) => torn.add(p))));
    if (tears.length) {                                   // what a tear leaves: the plastic, dull with old glue, or the foil, a few threads of the colour still on it
      const under = foil ? WORN.foil : WORN.glue, hU = foil ? STK_H * 0.5 : 0.003;
      const g = top.map(() => (foil ? mix(under, base, 0.2 * rnd()).multiplyScalar(0.82 + 0.2 * rnd()) : under.clone().multiplyScalar(0.6 + 0.9 * rnd())));
      for (let i = 0; i < N; i++) tri([mx, my], top[i], top[(i + 1) % N], under, g[i], g[(i + 1) % N], hU);
      if (foil) for (const q of tears) for (const E of q.edges) {
        const m = E[E.length >> 1], tw = (rnd() - 0.5) * 0.9, dx = -(m[2] * Math.cos(tw) - m[3] * Math.sin(tw)), dy = -(m[2] * Math.sin(tw) + m[3] * Math.cos(tw));   // the way the film was pulled: its threads all lie along it
        for (let k = 1; k + 2 < E.length; k++) {
          const a = E[k], b = E[k + 1], s = 0.2 + 0.4 * rnd(), x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s;
          let len = hw * (0.12 + 0.6 * rnd() * rnd());
          if (rnd() < 0.7 || dx * a[2] + dy * a[3] > -0.5) continue;
          while (len > 0.02 * hw && !inTop(x + dx * len, y + dy * len, 0.006)) len *= 0.7;
          tri(a, [a[0] + (b[0] - a[0]) * (s + 0.3), a[1] + (b[1] - a[1]) * (s + 0.3)], [x + dx * len, y + dy * len], base, base, mix(base, under, 0.4), hU + 0.001);
        }
      }
    }
    // the film: its top flat, its rim leaning out to its base as every sticker's does, dirt in the rim, paper where it is torn
    for (const t of T.ShapeUtils.triangulateShape(S.map((q) => new T.Vector2(q[0], q[1])), [])) tri(S[t[0]], S[t[1]], S[t[2]], base, base, base, STK_H);
    const n = S.length, rimC = mix(base, WORN.grime, 0.3), out = S.map((p, i) => {
      if (!torn.has(p)) return [p[2], p[3]];
      const a = S[(i + n - 1) % n], b = S[(i + 1) % n], e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      const x = e1[1] / l1 + e2[1] / l2, y = -e1[0] / l1 - e2[0] / l2, l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    }), rim = S.map((p) => (torn.has(p) ? paper() : rimC));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = S[i], b = S[j], oa = out[i], ob = out[j];
      const Av = P3(a, STK_H), Bv = P3(b, STK_H), A2 = P3([a[0] + oa[0] * STK_RIM, a[1] + oa[1] * STK_RIM], 0), B2 = P3([b[0] + ob[0] * STK_RIM, b[1] + ob[1] * STK_RIM], 0);
      const na = V3().addScaledVector(U, oa[0]).addScaledVector(W, oa[1]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
      const nb = V3().addScaledVector(U, ob[0]).addScaledVector(W, ob[1]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
      vert(Av, na, rim[i]); vert(A2, na, rim[i]); vert(B2, nb, rim[j]);
      vert(Av, na, rim[i]); vert(B2, nb, rim[j]); vert(Bv, nb, rim[j]);
    }
    // dirt: soft patches, their colour running out to the sticker's own at their edge. None lies on another
    const blobs = [];
    for (let k = 0, want = 2 + Math.floor(rnd() * 3); k < 16 && blobs.length < want; k++) {
      const x = mx + (rnd() * 2 - 1) * hw, y = my + (rnd() * 2 - 1) * hw, rad = hw * (0.25 + 0.4 * rnd());
      if (!inTop(x, y, 0.02 * hw) || !clear(x, y, rad) || blobs.some((b) => Math.hypot(b[0] - x, b[1] - y) < b[2] + rad)) continue;
      blobs.push([x, y, rad]);
      const c = rnd() < 0.8 ? mix(base, WORN.grime, (0.1 + 0.18 * rnd()) * (0.4 + 0.6 * fade)) : mix(base, WORN.paper, 0.04 + 0.06 * rnd());
      const ring = [], a0 = rnd() * 6.28;
      for (let i = 0; i < 9; i++) {
        const a = a0 + i * Math.PI * 2 / 9, rr = rad * (0.55 + 0.45 * rnd());
        let t = 1; while (t > 0.1 && !inTop(x + Math.cos(a) * rr * t, y + Math.sin(a) * rr * t, 0.004)) t -= 0.1;
        ring.push([[x + Math.cos(a) * rr * t, y + Math.sin(a) * rr * t], mix(c, base, t)]);   // cut short by the sticker's edge, it keeps the shade it had got to
      }
      for (let i = 0; i < 9; i++) tri([x, y], ring[i][0], ring[(i + 1) % 9][0], c, ring[i][1], ring[(i + 1) % 9][1], STK_H + 0.001);
    }
    for (const q of tears) for (const E of q.edges) {       // the paper, showing along a tear: widest at its middle, nothing at its ends
      const K = E.length - 1, cs = E.map(paper);
      const inn = E.map((p, k) => { const w = hw * (0.05 + 0.13 * rnd()) * Math.pow(Math.sin(Math.PI * Math.min(k / K, 1)), 0.6); return [p[0] + p[2] * w, p[1] + p[3] * w]; });
      for (let k = 0; k < K; k++) { tri(E[k], E[k + 1], inn[k + 1], cs[k], cs[k + 1], cs[k + 1], STK_H + 0.002); tri(E[k], inn[k + 1], inn[k], cs[k], cs[k + 1], cs[k], STK_H + 0.002); }
    }
    for (let k = 3 + Math.floor(rnd() * 5); k > 0; k--) {   // its edge: a chip out of the colour, or a stretch of it worn through to the paper; round a corner, only chips
      const side = rnd() < 0.6, i = side ? 7 * Math.floor(rnd() * nc) + 6 : Math.floor(rnd() * N), a = top[i], b = top[(i + 1) % N];
      const el = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / el, ty = (b[1] - a[1]) / el;
      const w = side ? Math.min(hw * (0.04 + 0.6 * rnd() * rnd()), el * 0.45) : hw * 0.03 * (1 + rnd()), s = side ? w + (el - 2 * w) * rnd() : el * rnd();
      const x = a[0] + tx * s, y = a[1] + ty * s, d = hw * (0.03 + 0.07 * rnd()), K = Math.min(8, Math.max(2, Math.round(w / (0.04 * hw)))), c = paper();
      if (!clear(x, y, w + d)) continue;
      const E = [], I = [];
      for (let q = 0; q <= K; q++) {
        const u = w * (2 * q / K - 1), dd = d * Math.sqrt(Math.sin(Math.PI * Math.min(q / K, 1))) * (0.4 + 0.6 * rnd());
        E.push([x + tx * u, y + ty * u]); I.push([x + tx * u - a[2] * dd, y + ty * u - a[3] * dd]);
      }
      for (let q = 0; q < K; q++) { tri(E[q], E[q + 1], I[q + 1], c, c, c, STK_H + 0.003); tri(E[q], I[q + 1], I[q], c, c, c, STK_H + 0.003); }
    }
    for (let g = Math.floor(rnd() * 3.4); g > 0; g--) {     // scratches, slivers that run together: two or three long ones, or a scuff of many short ones. Pale where they went through the colour, dark where dirt has settled in them
      const a0 = rnd() * Math.PI * 2, x0 = mx + (rnd() * 2 - 1) * hw * 0.8, y0 = my + (rnd() * 2 - 1) * hw * 0.8, pale = rnd() < (face === 3 ? 0.15 : 0.6), scuff = rnd() < 0.35;
      for (let k = scuff ? 5 + Math.floor(rnd() * 4) : 1 + Math.floor(rnd() * 3); k > 0; k--) {
        const a = a0 + (rnd() - 0.5) * 0.25, dx = Math.cos(a), dy = Math.sin(a), x = x0 + (rnd() - 0.5) * (scuff ? 0.4 : 0.5) * hw, y = y0 + (rnd() - 0.5) * (scuff ? 0.4 : 0.5) * hw;
        const w = hw * (0.006 + 0.012 * rnd()), L = hw * (scuff ? 0.2 + 0.3 * rnd() : 0.4 + 1.2 * rnd()), m = 0.2 + 0.6 * rnd(), c = mix(base, pale ? WORN.paper : WORN.grime, scuff ? 0.12 + 0.2 * rnd() : 0.2 + 0.28 * rnd());
        const ok = (t) => inTop(x + dx * t, y + dy * t, 0.03 * hw) && clear(x + dx * t, y + dy * t, 0.03 * hw);
        if (!ok(0)) continue;
        let len = 0; while (len < L && ok(len + 0.08 * hw)) len += 0.08 * hw;
        if (len < 0.25 * hw) continue;
        const e = [x + dx * len, y + dy * len], p = [x + dx * len * m - dy * w, y + dy * len * m + dx * w], q = [x + dx * len * m + dy * w, y + dy * len * m - dx * w];
        tri([x, y], p, q, c, c, c, STK_H + 0.004); tri(e, p, q, c, c, c, STK_H + 0.004);
      }
    }
  }
  // The Square-1. Seen from above, its top and bottom are each four corners (60° wedges, kites) and four edges (30°
  // wedges) round the middle; between them the middle layer, cut in two. One cut runs right through it, upright: the
  // slash. Here the cube stands turned 15° on that cut, so the cut is the plane x = 0 and every wedge's edge lies on
  // a multiple of 30° (from +x toward +z). Faces: top yellow, bottom white, the sides blue, orange, green, red.
  function buildSq1(P, SK) {
    const D = Math.PI / 180;
    const sq = [[15, 0], [105, 4], [195, 1], [285, 5]].map(([a, f]) => ({ n: V3(Math.cos(a * D), 0, Math.sin(a * D)), d: 1, kind: 'outer', face: f }));
    const wedges = [[0, 30], [30, 90], [90, 120], [120, 180], [180, 210], [210, 270], [270, 300], [300, 360]], shapes = [];
    for (const top of [true, false]) for (const [a1, a2] of wedges) {
      shapes.push(sq.concat([
        top ? { n: V3(0, 1, 0), d: 1, kind: 'outer', face: 2 } : { n: V3(0, -1, 0), d: 1, kind: 'outer', face: 3 },
        { n: V3(0, top ? -1 : 1, 0), d: -(CUT + GAP), kind: 'cut' },
        { n: V3(Math.sin(a1 * D), 0, -Math.cos(a1 * D)), d: -GAP, kind: 'cut' },
        { n: V3(-Math.sin(a2 * D), 0, Math.cos(a2 * D)), d: -GAP, kind: 'cut' }]));
    }
    for (const sd of [1, -1]) shapes.push(sq.concat([{ n: V3(0, 1, 0), d: CUT - GAP, kind: 'cut' }, { n: V3(0, -1, 0), d: CUT - GAP, kind: 'cut' }, { n: V3(-sd, 0, 0), d: -GAP, kind: 'cut' }]));
    for (const planes of shapes) {
      const raw = polytope(planes);
      if (raw.faces.length < 4) continue;
      const fin = polytope(planes.concat(bevelPlanes(raw)));
      const bp = [], bn = [], sp = [], sn = [], sc = [], faces = [];
      for (const f of fin.faces) {
        const nn = f.plane.n;
        for (let t = 1; t + 1 < f.pts.length; t++) for (const q of [f.pts[0], f.pts[t], f.pts[t + 1]]) { bp.push(q.x, q.y, q.z); bn.push(nn.x, nn.y, nn.z); }
      }
      for (const f of raw.faces) {
        if (f.plane.kind !== 'outer') continue;
        faces.push(f.plane.face);
        const nn = f.plane.n, col = FACE_COL[f.plane.face];
        const U = (Math.abs(nn.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0)).cross(nn).normalize(), W = V3().crossVectors(nn, U), O = f.pts[0];
        const poly = f.pts.map((q) => { const d = q.clone().sub(O); return [d.dot(U), d.dot(W)]; });
        const core = inset2D(poly, SK.m + SK.r);
        if (!core) continue;
        const P3 = (q, h) => O.clone().addScaledVector(U, q[0]).addScaledVector(W, q[1]).addScaledVector(nn, h);
        convexSticker(core, P3, nn, U, W, (v, nv) => { sp.push(v.x, v.y, v.z); sn.push(nv.x, nv.y, nv.z); sc.push(col.r, col.g, col.b); }, SK);
      }
      const group = new T.Group();
      const body = new T.Mesh(geoFrom(bp, bn), bodyMat); body.castShadow = true; body.receiveShadow = true; group.add(body);
      if (sp.length) { const st = new T.Mesh(geoFrom(sp, sn, sc), stickersOf(P.spot)); st.castShadow = true; st.receiveShadow = true; group.add(st); }
      P.group.add(group);
      const c0 = V3(); fin.verts.forEach((v) => c0.add(v)); c0.multiplyScalar(1 / fin.verts.length);
      P.pieces.push({ group, holder: null, cell0: [Math.sign(c0.y), Math.sign(c0.x), Math.sign(c0.z)], M: [1, 0, 0, 0, 1, 0, 0, 0, 1], qBase: new T.Quaternion(), verts: fin.verts, faces, c0 });
    }
  }
  // The Puppet Cube (MoYu's Puppet Cube I, from its store photographs: a best reading, its hidden sides filled in). A
  // 3×3 whose core sits off the cube's centre, a quarter of a half-side toward one corner, with its cuts a quarter
  // either side of the core: the layers on the far side are twice as thick as the rest, so from that side it looks
  // like a 2×2, and every turn shifts its shape (a thick layer turned comes out past the cube, a thin one leaves a
  // hole). The near corner is fused with its three edges into one block (an L on each near face, round that face's
  // small centre square), and a turn is refused while a block lies across its cut: so the three thick far faces turn
  // (or the two layers on the near side of one, together), and everything else is held by the block. A reading that
  // fused more (the far faces into quarters, as the photographs look) locked it after a turn or two: left out.
  // Cells are by layer, -1 (far, thick), 0, 1 (near), as on any 3×3; the mechanism's frame has the core at 0.
  const PUP_GROUPS = (() => {
    const block = [[1, 1, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0]], out = [block];
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) {
      if ((!i && !j && !k) || block.some((q) => q[0] === i && q[1] === j && q[2] === k)) continue;
      out.push([[i, j, k]]);
    }
    return out;
  })();
  function buildPuppet(P) {
    const LO = [-1.25, -0.25, 0.25], HI = [-0.25, 0.25, 0.75], AXV = [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)];   // a cell's extent along an axis, by its layer
    const bare = new T.Color(0.05, 0.05, 0.055), keep = P.keep;   // (Rush) keep: the faces that still have their colour; the rest are bare plastic
    const side = (nv) => { let best = 0, bd = -2; FACE_N.forEach((f, i) => { const d = f.dot(nv); if (d > bd) { bd = d; best = i; } }); return best; };
    const zone = (nv) => { const f = side(nv); return keep && !keep.has(f) ? bare : FACE_COL[f]; };
    for (const cells of PUP_GROUPS) {
      const has = (c) => cells.some((q) => q[0] === c[0] && q[1] === c[1] && q[2] === c[2]);
      const bp = [], bn = [], bc = [], verts = [], faces = [];
      for (const c of cells) {
        const planes = [];
        for (let a = 0; a < 3; a++) {
          const lo = LO[c[a] + 1], hi = HI[c[a] + 1], up = c.slice(), dn = c.slice();
          up[a] += 1; dn[a] -= 1;
          // a side shared with a cell of the same block runs on into it, so the block shows no seam there
          planes.push(c[a] === 1 ? { n: AXV[a], d: hi, kind: 'outer' } : has(up) ? { n: AXV[a], d: hi + 0.12, kind: 'join' } : { n: AXV[a], d: hi - GAP, kind: 'cut' });
          const na = AXV[a].clone().negate();
          planes.push(c[a] === -1 ? { n: na, d: -lo, kind: 'outer' } : has(dn) ? { n: na, d: -lo + 0.12, kind: 'join' } : { n: na, d: -lo - GAP, kind: 'cut' });
        }
        const raw = polytope(planes);
        if (raw.faces.length < 4) continue;
        const fin = polytope(planes.concat(bevelPlanes(raw)));
        for (const pl of planes) if (pl.kind === 'outer') { const f = side(pl.n); if (keep && keep.has(f) && faces.indexOf(f) < 0) faces.push(f); }
        for (const f of fin.faces) {
          const nn = f.plane.n, col = f.plane.kind === 'cut' ? bare : zone(nn);
          for (let t = 1; t + 1 < f.pts.length; t++) for (const q of [f.pts[0], f.pts[t], f.pts[t + 1]]) { bp.push(q.x, q.y, q.z); bn.push(nn.x, nn.y, nn.z); bc.push(col.r, col.g, col.b); }
        }
        verts.push(...fin.verts);
      }
      const group = new T.Group(), body = new T.Mesh(geoFrom(bp, bn, bc), stickersOf(P.spot));
      body.castShadow = true; body.receiveShadow = true; group.add(body); P.group.add(group);
      P.pieces.push({ group, holder: null, cell0: cells[0], cells0: cells, M: [1, 0, 0, 0, 1, 0, 0, 0, 1], qBase: new T.Quaternion(), verts, faces });   // (faces: only where some are lost, for Rush's check; whole, it is judged by its pieces)
    }
  }
  // a turn of these layers would cut through a block of the Puppet Cube
  function puppetBlocked(P, axis, sides) {
    return P.pieces.some((p) => {
      if (!p.cells0 || p.cells0.length < 2) return false;
      let inn = 0;
      for (const c of p.cells0) if (sides.indexOf(apply3(p.M, c)[axis]) >= 0) inn++;
      return inn > 0 && inn < p.cells0.length;
    });
  }
  // Its pieces turn by twelfths about the upright and by halves about the slash: every way a piece can be turned is
  // one of these 24, and a turn ends snapped to the nearest, so nothing drifts.
  const SQ1_POSE = [];
  for (let k = 0; k < 12; k++) { const r = new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), k * Math.PI / 6); SQ1_POSE.push(r, r.clone().multiply(new T.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI))); }
  function sq1Snap(q) { let best = SQ1_POSE[0], bd = -1; for (const s2 of SQ1_POSE) { const d = Math.abs(s2.dot(q)); if (d > bd) { bd = d; best = s2; } } return q.copy(best); }
  const sqV = V3();
  function sq1Where(p, q) { return sqV.copy(p.c0).applyQuaternion(q || p.qBase); }   // a piece's middle, as it is now
  function sq1Layer(P, which) {                         // 'top', 'bottom', or a half by the cut (1: x > 0, -1): its pieces now
    return P.pieces.filter((p) => { const c = sq1Where(p); return which === 'top' ? c.y > 0.4 : which === 'bottom' ? c.y < -0.4 : which === 'middle' ? Math.abs(c.y) <= 0.4 : c.x * which > 0; });
  }
  function sq1Blocked(P, qs) {                          // a slash is blocked while a piece of the top or the bottom lies across the cut
    for (const p of P.pieces) {
      const q = qs ? qs.get(p) : p.qBase;
      if (Math.abs(sq1Where(p, q).y) < 0.4) continue;
      let lo = Infinity, hi = -Infinity;
      for (const v of p.verts) { const x = sqV.copy(v).applyQuaternion(q).x; if (x < lo) lo = x; if (x > hi) hi = x; }
      if (lo < -0.05 && hi > 0.05) return true;
    }
    return false;
  }
  function sq1Move(P, m) {                              // a move's pieces, axis (of P.axes) and angle
    if (m.layer === 'slash') return { parts: sq1Layer(P, m.side || 1), axis: 1, ang: Math.PI };
    if (m.layer === 'middle') return { parts: sq1Layer(P, 'middle'), axis: 0, ang: Math.PI };
    return { parts: sq1Layer(P, m.layer), axis: 0, ang: m.n * Math.PI / 6 };
  }
  function sq1Apply(P, parts, axis, ang) {
    const q = new T.Quaternion().setFromAxisAngle(P.axes[axis], ang);
    for (const p of parts) { p.qBase.premultiply(q); sq1Snap(p.qBase); p.group.quaternion.copy(p.qBase); }
  }
  function sq1Plan(P) {                                 // a mix's next moves: the top and the bottom turned to where the cut is clear, then a slash
    const tops = new Set(sq1Layer(P, 'top')), bots = new Set(sq1Layer(P, 'bottom')), ok = [];
    const lastSlash = P.sim.last && P.sim.last.sq && P.sim.last.sq.layer === 'slash';
    const qa = new T.Quaternion(), qb = new T.Quaternion();
    for (let a = -5; a <= 6; a++) for (let b = -5; b <= 6; b++) {
      if (!a && !b && lastSlash) continue;
      qa.setFromAxisAngle(P.axes[0], a * Math.PI / 6); qb.setFromAxisAngle(P.axes[0], b * Math.PI / 6);
      const qs = new Map(P.pieces.map((p) => [p, tops.has(p) ? qa.clone().multiply(p.qBase) : bots.has(p) ? qb.clone().multiply(p.qBase) : p.qBase]));
      if (!sq1Blocked(P, qs)) ok.push([a, b]);
    }
    if (!ok.length) return [{ layer: 'top', n: 1 }];
    const [a, b] = ok[Math.floor(Math.random() * ok.length)];
    return [a ? { layer: 'top', n: a } : null, b ? { layer: 'bottom', n: b } : null, Math.random() < 0.25 ? { layer: 'middle' } : null, { layer: 'slash', side: 1 }].filter(Boolean);
  }
  KINDS.cube3.plain = true;                             // (a centre's own turn does not show: see solved)
  KINDS.master = { ...KINDS.cube3, worn: true };        // Master Mode's cube: a plain 3×3, worn by years of hands (worn: its stickers' and its body's look)
  function makePuzzle(spot) {
    // (Rush) spot.kind: a kind of its own (a worn 2×2, a worn 4×4...); spot.keep: the faces that still have their
    // stickers (the rest lost: bare plastic, with the dull mark the glue left)
    const kind = spot.kind || KINDS[spot.key], AX = kind.axes, n = kind.n, keep = spot.keep ? new Set(spot.keep) : null;
    const SK = Object.assign({ m: STK_M, r: STK_R, band: HOLLOW, hr: HOLLOW_R }, kind.stk);   // the stickers: margin to the piece's edge, corner radius, and for a hollow one its band and inner radius
    const P = {
      key: spot.key, spot, n, axes: AX, scale: kind.scale, group: new T.Group(), pieces: [],
      BAS: [AX[0].x, AX[1].x, AX[2].x, AX[0].y, AX[1].y, AX[2].y, AX[0].z, AX[1].z, AX[2].z],
      sim: { history: [], queue: 0, target: 'solved', cur: null, last: null, fast: false, onIdle: null }, qAnim: new T.Quaternion(),
      tilt: new T.Quaternion().setFromEuler(new T.Euler(kind.tilt[0], kind.tilt[1], 0)),
      restQ: new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), spot.yaw), restPos: V3(), playQ: new T.Quaternion(),
      lift: 0, liftV: 0, liftT: 0, ex: 0, exV: 0, exT: 0, press: 0, pressT: 0, pull: 0, pullT: 0,
      twist: kind.twist || null, tw: 1, twV: 0,         // tw: how far its layers are turned out of line, 1 in the solved cube, 0 to turn anything else
      crazy: kind.crazy || null, sq1: !!kind.sq1, puppet: !!kind.puppet, plain: !!kind.plain, keep,
      skewb: !!kind.skewb, mirror: !!kind.mirror, shift: kind.mirror ? kind.off.clone().negate() : null   // (the Mirror Cube's shell drawn back to the middle)
    };
    P.BAS_T = tr3(P.BAS); P.tiltInv = P.tilt.clone().invert(); P.playQ.copy(P.restQ);
    P.tiltOwn = P.tilt.clone(); P.tiltPro = new T.Quaternion().setFromEuler(new T.Euler(kind.tilt[0], PRO_YAW, 0)); P.tiltGoal = P.tiltOwn;   // (Super Pro's: turned further, two sides in view)
    // presented with its mechanism square to the screen: one turning axis up, one to the right, one at the viewer
    const zv = V3().crossVectors(AX[1], AX[0]);
    P.present = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(
      AX[1].x, AX[1].y, AX[1].z, 0, AX[0].x, AX[0].y, AX[0].z, 0, zv.x, zv.y, zv.z, 0, 0, 0, 0, 1));
    const cells = kind.sq1 || kind.puppet || kind.skewb ? [] : n === 4 ? [-3, -1, 1, 3] : n === 3 ? [-1, 0, 1] : [-1, 1];   // the Square-1's and the Puppet's pieces are built apart
    const homes = kind.skewb ? SKEWB_HOME.slice() : [];   // the Skewb's: its corners and centres, cut by its four planes
    for (const i of cells) for (const j of cells) for (const k of cells) homes.push([i, j, k]);
    for (const [i, j, k] of homes) {
      if (!i && !j && !k) continue;
      if (n === 4 && Math.abs(i) < 3 && Math.abs(j) < 3 && Math.abs(k) < 3) continue;   // the 4×4's eight inside: the core holds them
      // a piece is cut with the layers in line, so from the cube as it stands once its own layer has been turned back
      const back = P.twist && P.twist[i + 1] ? new T.Quaternion().setFromAxisAngle(AX[0], -P.twist[i + 1]) : null;
      const planes = FACE_N.map((nn, f) => ({ n: back ? nn.clone().applyQuaternion(back) : nn, d: 1 + (kind.off ? nn.dot(kind.off) : 0), kind: 'outer', face: f }));
      if (kind.skewb) SK_AXES.forEach((d, m) => planes.push({ n: d.clone().multiplyScalar(-skSide(m, [i, j, k])), d: -GAP, kind: 'cut' }));   // on its own side of each cut
      else [i, j, k].forEach((c, a) => {
        const ax = AX[a];
        if (n === 4) {                                  // the 4×4: a cell at -3, -1, 1, 3 runs from c/4 - 1/4 to c/4 + 1/4
          const lo = c / 4 - 0.25, hi = c / 4 + 0.25;
          if (c > -3) planes.push({ n: ax.clone().negate(), d: -(lo + GAP), kind: 'cut' });
          if (c < 3) planes.push({ n: ax.clone(), d: hi - GAP, kind: 'cut' });
        } else if (n === 2) planes.push({ n: c > 0 ? ax.clone().negate() : ax.clone(), d: -GAP, kind: 'cut' });
        else if (c === 1) planes.push({ n: ax.clone().negate(), d: -(CUT + GAP), kind: 'cut' });
        else if (c === -1) planes.push({ n: ax.clone(), d: -(CUT + GAP), kind: 'cut' });
        else { planes.push({ n: ax.clone(), d: CUT - GAP, kind: 'cut' }); planes.push({ n: ax.clone().negate(), d: CUT - GAP, kind: 'cut' }); }
      });
      const raw = polytope(planes);
      if (raw.faces.length < 4) continue;
      const fin = polytope(planes.concat(bevelPlanes(raw)));
      const bp = [], bn = [];
      // the worn cube's plastic: a dull grey black, uneven, and lighter along its edges, where hands have scuffed it most
      const seed = kind.worn ? WORN.seed + 131 * (((i + 1) * 3 + j + 1) * 3 + k + 1) : 0, grit = kind.worn ? mulberry(seed) : null;
      const bc = grit ? [] : null, scuff = grit ? new Map(fin.verts.map((v) => [v, grit()])) : null;
      for (const f of fin.faces) {
        const nn = f.plane.n;
        for (let t = 1; t + 1 < f.pts.length; t++) for (const q of [f.pts[0], f.pts[t], f.pts[t + 1]]) {
          bp.push(q.x, q.y, q.z); bn.push(nn.x, nn.y, nn.z);
          if (bc) { const v = (f.plane.kind === 'bevel' ? 0.024 : 0.009) * (0.7 + 0.7 * scuff.get(q)); bc.push(v, v, v * 1.06); }
        }
      }
      const sp = [], sn = [], sc = [], faces = [], bits = [], own = [], beatSt = spot.beat ? [0, 1].map(() => ({ sp: [], sn: [], sc: [], mp: [], mn: [], mc: [] })) : null;
      const nz = [i, j, k].filter((c) => c !== 0).length, split = !!kind.crazy && nz >= 2;
      for (const f of raw.faces) {
        if (f.plane.kind !== 'outer') continue;
        // (Beat Beat: both its faces in the first one's colour, each on its own stickers. Candy Cane: all its faces white,
        // on the same two materials, its third face, if it has one, on the first's)
        const at = spot.beat ? spot.beat.indexOf(f.plane.face) : -1, beatAt = at >= 0 && spot.candy ? at % 2 : at;
        const asFace = at < 0 ? f.plane.face : spot.candy ? 3 : spot.beat[0];
        const nn = f.plane.n, col = kind.hollow ? FACE_COL[3] : kind.mirror ? MIRROR_COL : FACE_COL[asFace];
        const U = (Math.abs(nn.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0)).cross(nn).normalize(), W = V3().crossVectors(nn, U), O = f.pts[0];
        const poly = f.pts.map((p) => { const d = p.clone().sub(O); return [d.dot(U), d.dot(W)]; });
        const lost = !!keep && !keep.has(f.plane.face);
        own.push(f.plane.face);
        if (!lost) faces.push(f.plane.face);            // (a face it has lost is no face of its: nothing to make there)
        const markTo = (A, N, C, pl = poly) => {        // where its sticker was: a dull patch, a shade off the plastic
          const mark = inset2D(pl, SK.m + SK.r), out = mark && roundOutline(mark, SK.r, 4);
          if (!out) return;
          const Pm = (q) => O.clone().addScaledVector(U, q[0]).addScaledVector(W, q[1]).addScaledVector(nn, 0.0012);
          let mx = 0, my = 0; out.forEach((q) => { mx += q[0]; my += q[1]; }); mx /= out.length; my /= out.length;
          const Cm = Pm([mx, my]);
          for (let t = 0; t < out.length; t++) for (const v of [Cm, Pm(out[t]), Pm(out[(t + 1) % out.length])]) { A.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z); C.push(LOST_COL.r, LOST_COL.g, LOST_COL.b); }
        };
        if (lost) { markTo(sp, sn, sc); continue; }
        if (beatAt >= 0) { const b = beatSt[beatAt]; markTo(b.mp, b.mn, b.mc); }   // (Beat Beat: the same patch, for when its face is put out)
        const to = beatAt >= 0 ? beatSt[beatAt] : { sp, sn, sc };   // (Beat Beat: its stickers on its face's own material)
        if (kind.crazy) {
          const P3c = (q, h) => O.clone().addScaledVector(U, q[0]).addScaledVector(W, q[1]).addScaledVector(nn, h);
          const fc = nn.clone().sub(O), cx = fc.dot(U), cy = fc.dot(W), R = kind.crazy.R;
          const into = (A, N, C) => (v, nv) => { A.push(v.x, v.y, v.z); N.push(nv.x, nv.y, nv.z); C.push(col.r, col.g, col.b); };
          if (split) {                                    // the face's circle bites this square: what is inside it is a piece of its own
            const S1 = inset2D(poly, SK.m), outer = S1 && minusDisc(S1, cx, cy, R + GAP + SK.m);
            if (outer) freeSticker(fillet(outer, SK.r), P3c, nn, U, W, into(to.sp, to.sn, to.sc));
            const inner = discClip(poly, cx, cy, R - GAP), core2 = inner && inset2D(inner, SK.m + SK.r);
            if (core2) {
              const b = { sp: [], sn: [], sc: [], face: f.plane.face, n0: [0, 1, 2].map((a) => Math.round(nn.dot(AX[a]))), beat: beatAt, mp: [], mn: [], mc: [] };
              convexSticker(core2, P3c, nn, U, W, into(b.sp, b.sn, b.sc), SK);
              if (beatAt >= 0) markTo(b.mp, b.mn, b.mc, inner);   // (Beat Beat, the crazy's, 6 Dec: a bit put out shows the bare patch, wherever it has gone)
              bits.push(b);
            }
            continue;
          }
          if (f.plane.face === kind.crazy.bound) {        // the circle that turns with its face: a dark dot at its middle, where the real one has its logo
            const H = STK_H + 0.003, C0 = P3c([cx, cy], H);
            for (let t = 0; t < 24; t++) {
              const a0 = t * Math.PI / 12, a1 = (t + 1) * Math.PI / 12;
              for (const v of [C0, P3c([cx + 0.1 * Math.cos(a0), cy + 0.1 * Math.sin(a0)], H), P3c([cx + 0.1 * Math.cos(a1), cy + 0.1 * Math.sin(a1)], H)]) { sp.push(v.x, v.y, v.z); sn.push(nn.x, nn.y, nn.z); sc.push(HOLLOW_COL.r, HOLLOW_COL.g, HOLLOW_COL.b); }
            }
          }
        }
        const core = inset2D(poly, SK.m + SK.r);
        if (!core) continue;
        if (kind.worn) {                                  // the teaching cube's: years of hands on it (wornSticker)
          wornSticker(core, SK.r, (q, h) => O.clone().addScaledVector(U, q[0]).addScaledVector(W, q[1]).addScaledVector(nn, h), nn, U, W, col, asFace, mulberry(seed + 17 * (f.plane.face + 1)), to.sp, to.sn, to.sc, !!spot.bleach, !!spot.clear);
          continue;
        }
        const top = roundOutline(core, SK.r, 6), base = roundOutline(core, SK.r + STK_RIM, 6);
        const P3 = (q, h) => O.clone().addScaledVector(U, q[0]).addScaledVector(W, q[1]).addScaledVector(nn, h);
        let mx = 0, my = 0; top.forEach((q) => { mx += q[0]; my += q[1]; }); mx /= top.length; my /= top.length;
        const C = P3([mx, my], STK_H);
        const push = (v, nv) => { to.sp.push(v.x, v.y, v.z); to.sn.push(nv.x, nv.y, nv.z); to.sc.push(col.r, col.g, col.b); };
        for (let t = 0; t < top.length; t++) {
          const a = top[t], b = top[(t + 1) % top.length], a2 = base[t], b2 = base[(t + 1) % top.length];
          const Av = P3(a, STK_H), Bv = P3(b, STK_H), A2 = P3(a2, 0), B2 = P3(b2, 0);
          push(C, nn); push(Av, nn); push(Bv, nn);
          const na = V3().addScaledVector(U, a[2]).addScaledVector(W, a[3]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
          const nb = V3().addScaledVector(U, b[2]).addScaledVector(W, b[3]).multiplyScalar(STK_H).addScaledVector(nn, STK_RIM).normalize();
          push(Av, na); push(A2, na); push(B2, nb);
          push(Av, na); push(B2, nb); push(Bv, nb);
        }
        const mid = kind.hollow ? inset2D(poly, SK.m + SK.band + SK.hr) : null;   // a hollow sticker: its middle is the body showing through. Too small a sticker stays whole
        if (mid) {
          const ring = roundOutline(mid, SK.hr, 4), H = STK_H + 0.003;
          let cx = 0, cy = 0; ring.forEach((q) => { cx += q[0]; cy += q[1]; }); cx /= ring.length; cy /= ring.length;
          const Cm = P3([cx, cy], H);
          for (let t = 0; t < ring.length; t++) for (const v of [Cm, P3(ring[t], H), P3(ring[(t + 1) % ring.length], H)]) { sp.push(v.x, v.y, v.z); sn.push(nn.x, nn.y, nn.z); sc.push(HOLLOW_COL.r, HOLLOW_COL.g, HOLLOW_COL.b); }
        }
      }
      const group = new T.Group();
      const body = new T.Mesh(geoFrom(bp, bn, bc), bc ? wornBodyMat : bodyMat); body.castShadow = true; body.receiveShadow = true; group.add(body);
      if (sp.length) { const st = new T.Mesh(geoFrom(sp, sn, sc), kind.mirror && !kind.worn ? (spot.clear ? rushChromeMat : chromeMat) : spot.clear ? clearStickerMat : kind.worn ? wornStickerMat : stickerMat); st.castShadow = true; st.receiveShadow = true; group.add(st); }
      if (beatSt) beatSt.forEach((b, g) => {
        if (b.sp.length) { const st = new T.Mesh(geoFrom(b.sp, b.sn, b.sc), beatMats[g].m); st.castShadow = true; st.receiveShadow = true; group.add(st); }
        if (b.mp.length) { const mk = new T.Mesh(geoFrom(b.mp, b.mn, b.mc), beatMarkMats[g]); mk.castShadow = true; mk.receiveShadow = true; group.add(mk); }
      });
      // where layers turn out of line, a piece hangs in a holder that carries its layer's turn
      const holder = P.twist ? new T.Group() : null;
      if (holder) { holder.add(group); P.group.add(holder); } else P.group.add(group);
      P.pieces.push({ group, holder, cell0: [i, j, k], M: [1, 0, 0, 0, 1, 0, 0, 0, 1], qBase: new T.Quaternion(), verts: fin.verts, faces,
        hub: !!kind.crazy && nz === 1, bound: !!kind.crazy && nz === 1 && own[0] === kind.crazy.bound });
      for (const b of bits) {                           // the Crazy 3×3's pieces inside the circles: a sticker each, going with the square they lie on
        const g = new T.Group(), m = new T.Mesh(geoFrom(b.sp, b.sn, b.sc), b.beat >= 0 ? beatMats[b.beat].m : stickersOf(spot));
        m.castShadow = true; m.receiveShadow = true; g.add(m); P.group.add(g);
        if (b.mp.length) { const mk = new T.Mesh(geoFrom(b.mp, b.mn, b.mc), beatMarkMats[b.beat]); mk.receiveShadow = true; g.add(mk); }
        const verts = []; for (let q = 0; q < b.sp.length; q += 3) verts.push(V3(b.sp[q], b.sp[q + 1], b.sp[q + 2]));
        P.pieces.push({ group: g, holder: null, cell0: [i, j, k], M: [1, 0, 0, 0, 1, 0, 0, 0, 1], qBase: new T.Quaternion(), verts, faces: [b.face], bit: true, n0: b.n0 });
      }
    }
    if (kind.sq1) buildSq1(P, SK);
    if (kind.puppet) buildPuppet(P);
    const core = new T.Mesh(new T.SphereGeometry(kind.puppet ? 0.22 : 0.46, 24, 16), bodyMat); core.castShadow = true; P.group.add(core);
    if (P.shift) { core.position.copy(P.shift); for (const p of P.pieces) p.group.position.copy(P.shift); }
    scene.add(P.group);
    return P;
  }
  function quatFromM(P, M, out) {
    const R = mul3(mul3(P.BAS, M), P.BAS_T);
    m4.set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1);
    return out.setFromRotationMatrix(m4);
  }
  // The pieces a turn takes: those in its layers. On the Crazy 3×3 a face turned whose circle is free leaves the
  // circle where it is: its centre, and every piece inside it on that face.
  function layerParts(P, axis, sides) {
    const parts = P.pieces.filter((p) => (p.cells0 ? p.cells0.some((c) => sides.indexOf(apply3(p.M, c)[axis]) >= 0) : sides.indexOf(cellOf(p)[axis]) >= 0));
    if (!P.crazy) return parts;
    const stay = new Set();
    for (const sd of sides) {
      if (!sd) continue;
      const hub = parts.find((p) => p.hub && cellOf(p)[axis] === sd);
      if (!hub || hub.bound) continue;
      for (const p of parts) if (p === hub || (p.bit && cellOf(p)[axis] === sd && apply3(p.M, p.n0)[axis] === sd)) stay.add(p);
    }
    return stay.size ? parts.filter((p) => !stay.has(p)) : parts;
  }
  // The Skewb's: the half on one side of cut m (side 1 or -1), as the pieces lie now
  const skewbParts = (P, m, side) => P.pieces.filter((p) => skSide(m, cellOf(p)) === side);
  function skewbTurn(parts, m, k) {                     // k thirds of a turn about diagonal m, kept in the pieces' matrices
    const R = ((k % 3) + 3) % 3;
    for (let j = 0; j < R; j++) for (const p of parts) p.M = mul3(SK_ROT[m], p.M);
  }
  function nextMove(P) {
    const sim = P.sim;
    if (P.skewb) {                                      // the Skewb's mix: a third of a turn of one half, never the same diagonal twice running
      if (sim.target === 'scrambled') {
        if (sim.queue <= 0) return null;
        let m;
        do m = Math.floor(Math.random() * 4); while (sim.last && sim.last.sk && sim.last.sk.m === m);
        const h = { sk: { m, side: Math.random() < 0.5 ? -1 : 1 }, dir: Math.random() < 0.5 ? -1 : 1 };
        sim.queue--; sim.history.push(h);
        return { sk: h.sk, dir: h.dir, dur: (sim.fast ? 0.075 : 0.16) * 1.2 };
      }
      if (!sim.history.length) return null;
      const h = sim.history.pop();
      return { sk: h.sk, dir: -h.dir, dur: (sim.fast ? 0.06 : 0.135) * 1.2 };
    }
    if (P.sq1) {                                        // the Square-1's mix, in plans of a turn of the top, one of the bottom and a slash
      if (sim.target === 'scrambled') {
        if (!sim.plan || !sim.plan.length) { if (sim.queue <= 0) return null; sim.plan = sq1Plan(P); sim.queue--; }
        const m = sim.plan.shift(); sim.history.push(m);
        return { sq: m, dur: (sim.fast ? 0.075 : 0.16) * (m.layer === 'slash' ? 1.6 : 1) };
      }
      if (!sim.history.length) return null;
      const h = sim.history.pop();
      return { sq: h.layer === 'slash' || h.layer === 'middle' ? h : { layer: h.layer, n: -h.n }, dur: (sim.fast ? 0.06 : 0.135) * (h.layer === 'slash' ? 1.6 : 1) };
    }
    if (sim.target === 'scrambled') {
      if (sim.queue <= 0) return null;
      let m;
      if (P.puppet) {                                   // the Puppet Cube: only a layer no block lies across, the middle ones too
        const free = [];
        for (let a = 0; a < 3; a++) for (const sd of [-1, 0, 1]) if (!(sim.last && a === sim.last.axis && sd === sim.last.side) && !puppetBlocked(P, a, [sd])) free.push([a, sd]);
        if (!free.length) { sim.queue = 0; return null; }
        const [a, sd] = free[Math.floor(Math.random() * free.length)];
        m = { axis: a, side: sd, dir: Math.random() < 0.5 ? -1 : 1 };
      } else if (sim.only) {                            // (Rush's last face: its top layer only, so nothing under it is touched)
        m = { axis: sim.only.axis, side: sim.only.side, dir: Math.random() < 0.5 ? -1 : 1 };
      } else {
        const SD = P.n === 4 ? (sim.outer ? [-3, 3] : [-3, -1, 1, 3]) : P.master && P.n === 3 ? [-1, 0, 1] : [-1, 1];   // the 4×4 mixes its inner layers too; the teaching cube its middle ones, so its middles (yellow on top or not) are never where they were
        do { m = { axis: Math.floor(Math.random() * 3), side: SD[Math.floor(Math.random() * SD.length)], dir: Math.random() < 0.5 ? -1 : 1 }; }
        while (sim.last && m.axis === sim.last.axis && m.side === sim.last.side);
      }
      sim.queue--; sim.history.push(m);
      return { axis: m.axis, side: m.side, dir: m.dir, dur: sim.fast ? 0.075 : 0.16 };
    }
    if (!sim.history.length) return null;
    const h = sim.history.pop();
    return { axis: h.axis, side: h.side, dir: -h.dir, dur: sim.fast ? 0.06 : 0.135 };
  }
  function stepMoves(P, dt) {
    const sim = P.sim;
    if (!sim.cur) {
      const m = nextMove(P);
      if (!m) { if (sim.onIdle) sim.onIdle(); return; }
      if (sim.pace) m.dur = sim.pace(sim.paceI++);      // a sequence with its own pace (the Sidebar's long press)
      m.t = 0;
      if (m.sq) { const mv = sq1Move(P, m.sq); m.parts = mv.parts; m.axis = mv.axis; m.ang = mv.ang; }
      else if (m.sk) { m.parts = skewbParts(P, m.sk.m, m.sk.side); m.vec = SK_AXES[m.sk.m]; m.ang = m.dir * SK_STEP; m.axis = m.sk.m % 3; m.side = m.sk.side; }
      else m.parts = layerParts(P, m.axis, [m.side]);
      sim.cur = m;
    }
    const m = sim.cur;
    m.t += dt / m.dur;
    const e = m.t >= 1 ? 1 : ease(m.t);
    P.qAnim.setFromAxisAngle(m.vec || P.axes[m.axis], (m.sq || m.sk ? m.ang : m.dir * Math.PI / 2) * e);
    for (const p of m.parts) p.group.quaternion.copy(P.qAnim).multiply(p.qBase);
    if (m.t >= 1) {
      if (m.sq) sq1Apply(P, m.parts, m.axis, m.ang);
      else if (m.sk) { skewbTurn(m.parts, m.sk.m, m.dir); for (const p of m.parts) { quatFromM(P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); } }
      else {
        const R = m.dir > 0 ? ROT[m.axis] : tr3(ROT[m.axis]);
        for (const p of m.parts) { p.M = mul3(R, p.M); quatFromM(P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); }
      }
      sim.last = m; sim.cur = null; P.qAnim.identity();
      sound.step();
    }
  }
  const twistQ = new T.Quaternion();
  const atHome = (P) => (P.sq1 ? P.pieces.every((p) => Math.abs(p.qBase.w) > 0.9999) : P.pieces.every((p) => p.M[0] === 1 && p.M[4] === 1 && p.M[8] === 1));   // every piece where it started, the way it started
  // Solved as it looks: every piece turned the same way as the others, which is the puzzle as it was made, turned as a
  // whole. A solve can end that way: the 2×2's two layers turned alike, or a layer with the middle and the other one.
  // On the 3×3 a centre's turn about its own axis does not show, so there a centre need only be in its place.
  const FACE_INT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function solved(P) {
    if (P.sq1) { const r = P.pieces[0].qBase; return P.pieces.every((p) => Math.abs(p.qBase.dot(r)) > 0.9999); }   // every piece turned alike
    if (P.crazy || P.n === 4 || P.skewb) {              // the Crazy 3×3, the 4×4 and the Skewb: every face one colour (pieces alike in colour can trade places; a Skewb's centre turned on itself does not show)
      const on = new Map();
      for (const p of P.pieces) for (const f of p.faces) {
        const v = apply3(p.M, FACE_INT[f]), g = FACE_INT.findIndex((q) => q[0] === v[0] && q[1] === v[1] && q[2] === v[2]);
        if (on.has(g) && on.get(g) !== f) return false;
        on.set(g, f);
      }
      return true;
    }
    const ref = P.pieces.find((p) => p.cell0.every((c) => c !== 0)).M, plain = P.plain;
    return P.pieces.every((p) => {
      if (plain && p.cell0.filter((c) => c !== 0).length === 1) {
        const a = apply3(p.M, p.cell0), b = apply3(ref, p.cell0);
        return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
      }
      for (let i = 0; i < 9; i++) if (p.M[i] !== ref[i]) return false;
      return true;
    });
  }
  function settle(P) {                                  // where it rests: on its lowest point, in the hollow it makes in the cushion
    let lo = Infinity;
    const out = P.twist && atHome(P);                    // solved, it rests as the cube, its layers turned out of line
    for (const p of P.pieces) {
      const tq = out ? twistQ.setFromAxisAngle(P.axes[0], P.twist[cellOf(p)[0] + 1]) : null;
      for (const v of p.verts) { tmpV.copy(v).applyQuaternion(p.qBase); if (P.shift) tmpV.add(P.shift); if (tq) tmpV.applyQuaternion(tq); tmpV.applyQuaternion(P.restQ); if (tmpV.y < lo) lo = tmpV.y; }
    }
    P.restPos.set(P.spot.x, P.spot.y - lo * P.spot.s, P.spot.z);
  }
  await slice();
  const puzzles = SPOTS.map(makePuzzle);
  // Master Mode's cube: a ninth, a plain 3×3, worn, on the rug between the Discman and the calculator. In eva01, picked
  // up, it teaches the way to solve it (the controller is further down; the method, lib/axis-cube/teach.js). In the app
  // (3.4.9; Marcos, 1 Dec: "Just bring me the worn cube and if the user taps on it it jiggles like the other ones when
  // you tap insert cube, just that for now") it was only there: a tap jiggled it, and that was all (teaser). Since
  // 4.0.0 (Marcos, 6 Dec: "Hasshin rush mode! 4.0") it is Rush Mode's in the app as in eva01 and eva02; only eva04,
  // parked, keeps the teaser.
  const MASTER = LAB === 'amber' ? null : makePuzzle({ key: 'master', x: -0.12, z: 0.215, y: RUG.h + 0.0016, yaw: 0.42, s: 0.078 * REST, bleach: RUSH, keep: RUSH ? [2, 3, 4, 5] : null });
  if (MASTER) { MASTER.master = true; MASTER.teaser = !RUSH; puzzles.push(MASTER); }
  // It is half hidden (Marcos, 1 Dec: a longer shadow of the ottoman over it, so it is not so obvious that it is there;
  // it may fall over whatever else is on the floor; then: the ottoman's own shadow, rendered so it falls on the things
  // below it, a little darker). The ottoman's real shadow there is the arc lamp's, behind it to the right, and that
  // light hardly reaches the floor in front, which the sun's bounce lights, a light with no shadow. So the lamp's
  // shadow is worked out in the room's materials (shadeFloor, made before the first frame): from each point, the way to
  // the lamp's globe; where it passes through the ottoman's seat (its shell and cushion, a slab of their outline), the
  // point is in the ottoman's shadow, softer the further it is from the seat, as a real shadow is. The rug, the Discman,
  // the calculator and the cube all fall in it, the cube coming out of it as it rises; the ottoman itself is left as lit.
  const SEAT = { x: OTT.x, z: OTT.z, ry: OTT.ry, hw: OTT.w / 2 + 0.008, hd: OTT.d / 2 + 0.008, r: 0.11, y0: RUG.h + OTT.shell - 0.014, y1: RUG.h + OTT.shell + 0.085 };
  const f3 = (v) => v.toFixed(4);
  const FLOOR_SHADE = `
    float mmSeat(vec2 p) {                              // how far outside the seat's outline (rounded, turned as the ottoman is): under 0, inside
      vec2 d = p - vec2(${f3(SEAT.x)}, ${f3(SEAT.z)});
      float c = ${f3(Math.cos(SEAT.ry))}, s = ${f3(Math.sin(SEAT.ry))};
      vec2 q = abs(vec2(c * d.x - s * d.y, s * d.x + c * d.y)) - vec2(${f3(SEAT.hw - SEAT.r)}, ${f3(SEAT.hd - SEAT.r)});
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${f3(SEAT.r)};
    }
    float mmFloorShade(vec3 w) {
      if (w.y > ${f3(SEAT.y1)} || (w.y > ${f3(SEAT.y0 - 0.06)} && mmSeat(w.xz) < 0.02)) return 1.0;   // above the seat, or the ottoman itself
      vec3 L = normalize(vec3(${f3(ARC.gx)}, ${f3(ARC.gy)}, ${f3(ARC.gz)}) - w);   // toward the lamp's globe
      float a = 0.0;
      for (int k = 0; k < 3; k++) {                     // the slab's underside, middle and top: where the way to the lamp crosses each
        float yk = mix(${f3(SEAT.y0)}, ${f3(SEAT.y1)}, float(k) * 0.5);
        if (w.y >= yk) continue;
        float t = (yk - w.y) / L.y, soft = 0.012 + 0.11 * t;   // the further from the seat, the softer its edge
        a = max(a, 1.0 - smoothstep(-soft, soft, mmSeat((w + L * t).xz)));
      }
      return 1.0 - 0.64 * a;
    }`;
  function shadeFloor() {
    const done = new Set();
    scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || done.has(m) || !(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial)) continue;
        done.add(m);
        const own = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);   // (its own key kept in the new one: two materials with different shaders never share a program)
        const glow = m === stickerMat || m === wornStickerMat ? ' totalEmissiveRadiance *= mmS;' : '';   // (the stickers' own glow is shaded too; a lamp's or a display's is not)
        m.onBeforeCompile = (sh, r) => {
          if (own) own.call(m, sh, r);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMmW;')
            .replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\n\tvMmW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n\tvMmW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMmW;' + FLOOR_SHADE)
            .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\t{ float mmS = mmFloorShade(vMmW); reflectedLight.directDiffuse *= mmS; reflectedLight.indirectDiffuse *= mmS; reflectedLight.directSpecular *= mmS; reflectedLight.indirectSpecular *= mmS;' + glow + ' }');
        };
        m.customProgramCacheKey = () => 'floor' + (glow ? '+glow|' : '|') + key;
        m.needsUpdate = true;
      }
    });
  }
  puzzles.forEach((P) => { settle(P); P.group.position.copy(P.restPos); P.group.quaternion.copy(P.restQ); P.group.scale.setScalar(P.spot.s); });
  // (eva01) the light on the worn cube (Marcos, 5 Dec, above, at mmShade): a real one, with a shadow of its own. From the
  // lamp's side, behind and to the right, but steeper than the globe is, so it comes over the ottoman's front edge
  // instead of all of it being stopped there: the seat's shadow cuts it across the cube, which it lands on at its near
  // corner and fades out from, into the ottoman's shade. A narrow cone: a little of it on the rug round it, no more
  const floorKey = RUSH && MASTER ? new T.SpotLight(0xffd9a8, 12, 0, 0.18, 1, 2) : null;
  const keyK = { up: { value: 0.12 }, worn: { value: 8 } };   // how much of it the cubes on the ottoman take, and the worn cube
  if (floorKey) {
    const az = 60 * Math.PI / 180, el = 68 * Math.PI / 180, far = 1.6;   // its way from the cube: round from the right toward the back, and up
    floorKey.position.copy(MASTER.restPos).add(V3(far * Math.cos(el) * Math.cos(az), far * Math.sin(el), -far * Math.cos(el) * Math.sin(az)));
    floorKey.target.position.copy(MASTER.restPos);
    floorKey.castShadow = true; floorKey.shadow.mapSize.set(512, 512); floorKey.shadow.autoUpdate = false; floorKey.shadow.needsUpdate = true;
    floorKey.shadow.camera.near = 0.1; floorKey.shadow.camera.far = 4; floorKey.shadow.bias = -0.0006; floorKey.shadow.normalBias = 0.01; floorKey.shadow.radius = 6;
    scene.add(floorKey, floorKey.target);
    // Linked to what it lights, as a film's lights are (it is told from the room's other lamps by its cone). Its way
    // down to the worn cube passes close by the cubes on the ottoman's front, which took it full and shone with it
    // (Marcos, 5 Dec: "you put the rim light on the cubes above. Lower the light, too strong there"): they take a
    // little of it. The worn cube takes more than the rug round it, so the corner the ottoman's shadow leaves it
    // shines as they did ("like that could be interesting in the corner where the shadow doesn't hit").
    const id = Math.cos(floorKey.angle).toFixed(7);
    const link = (m, k) => {
      const own = m.onBeforeCompile, key = m.customProgramCacheKey.call(m);
      m.onBeforeCompile = (sh, r) => {
        if (own) own.call(m, sh, r);
        sh.uniforms.uKeyK = k;
        sh.fragmentShader = 'uniform float uKeyK;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );',
          `getSpotLightInfo( spotLight, geometryPosition, directLight );\n\t\tif ( abs( spotLight.coneCos - ${id} ) < 1e-6 ) directLight.color *= uKeyK;`));
      };
      m.customProgramCacheKey = () => 'key|' + key;
      m.needsUpdate = true;
    };
    link(bodyMat, keyK.up); link(stickerMat, keyK.up); link(chromeMat, keyK.up); if (rushChromeMat !== chromeMat) link(rushChromeMat, keyK.up); link(wornBodyMat, keyK.worn); link(wornStickerMat, keyK.worn); link(clearStickerMat, keyK.up);
    for (const b of beatMats) link(b.m, keyK.up);
    for (const m of beatMarkMats) link(m, keyK.up);
  }
  // Locks (the app, and the Sidebar lab; not the snippet labs, which open on a solve). The 2×2 is open from the start,
  // and each puzzle finished by hand opens the next:
  // the 3×3 after the first, then the Skewb, the Mirror Cube, the 4×4, the Axis Cube, and so on (finished: different puzzles, by
  // hand). A locked one sits on the ottoman as if in shadow, almost black. A tap lifts it into the light, still dark
  // but for a line of light along its edge at the upper right, enough to tell it is a cube, and a card under it says
  // what opens it; OK puts it back. Once open, the dark lifts from it when the ottoman is next in view.
  const LOCKS = !LAB ? { cube3: 1, skewb: 2, mirror: 3, cube4: 4, axis: 5, puppet: 6, ghost: 7, crazy: 8, sq1: 9 } : null;   // the app's; the labs have none (eva01 since 2 Dec, Marcos: "Give me all the cubes unlocked on unit 01", for Super Pro)
  const DONE_KEY = 'axis-cube-finished';
  const finished = new Set();                           // the puzzles finished by hand, kept on the device (a lab keeps nothing)
  if (LOCKS && !LAB) { try { const d = JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); if (Array.isArray(d)) d.forEach((k) => { if (typeof k === 'string') finished.add(k); }); } catch { /* nothing kept: all but the 2×2 locked */ } }
  const KEYS_KEY = 'axis-cube-keys';
  let keys = BENCH ? 4 : 0;                   // opened another way (Marcos's; see secret()). The Sidecar: one cube short of the Axis Cube
  if (LOCKS && !LAB) { try { keys = Math.max(0, Math.min(9, parseInt(localStorage.getItem(KEYS_KEY) || '0', 10) || 0)); } catch { /* none */ } }
  const credits = () => finished.size + keys;
  // The Mirror Cube and the Skewb came in ahead of the 4×4 (4.2.1), so the 4×4 and all after it open two later than
  // they did. Whoever had the 4×4 open already is given those two, once: nothing they had open locks again, and the
  // two new ones drop from the sky onto the ottoman open (Marcos, 7 Dec: "drop them from the sky as if unlocked if
  // the user has unlocked the 4x4 already"). Below that, the count goes on as it was: the Skewb is next after the 3×3 (the Mirror Cube was, until 4.5.1).
  const GIFT_KEY = 'axis-cube-gift';
  if (LOCKS && !LAB) { try { if (!localStorage.getItem(GIFT_KEY)) { if (credits() >= 2) { keys += 2; localStorage.setItem(KEYS_KEY, String(keys)); } localStorage.setItem(GIFT_KEY, '1'); } } catch { /* asked again next time */ } }
  // The Skewb opens before the Mirror Cube since 4.5.1, the easier one first (Marcos, 8 Dec, asked which is easier:
  // "Yes" to that order). Whoever had the Mirror Cube open and not yet the Skewb (two exactly) is given the Skewb,
  // once, so the Mirror Cube doesn't lock again.
  const ORDER_KEY = 'axis-cube-order';
  if (LOCKS && !LAB) { try { if (!localStorage.getItem(ORDER_KEY)) { if (credits() === 2) { keys += 1; localStorage.setItem(KEYS_KEY, String(keys)); } localStorage.setItem(ORDER_KEY, '1'); } } catch { /* asked again next time */ } }
  const isLocked = (P) => !!LOCKS && (LOCKS[P.key] || 0) > credits();
  // How a locked puzzle looks. Held up, in the light, it is all of it turned down to 0.03 (HAND), which leaves glossy
  // black plastic catching the light along its edges. On the ottoman the light is too low for that (turned down there it
  // only goes flat), so it is made of black plastic instead: its colour all but gone (SHADE.diff) and a little of its
  // reflections kept along its edges (faces square to the eye keep less), along its upper side and losing strength down
  // it (SHADE.spec, uTop): less than in the hand, never enough to read the puzzle by. In between, both, as it rises.
  // Held up, a triangle of light in its upper right corner, cut off by a diagonal, brings its colours up there, on the
  // faces turned toward the eye (dark in the seams). The corner is found from the puzzle's own box as it is turned
  // (uK: how far its furthest point reaches up and to the right of its middle; uS: how deep the triangle goes in from it).
  const SHADE = { diff: 0.01, spec: 0.16 }, HAND = 0.03;
  const DIMMER = `
    vec3 lp0 = -vViewPosition - uC;
    float lTop = smoothstep(-0.85, 0.85, lp0.y / uR);
    float lEdge = 1.0 - 0.8 * smoothstep(0.55, 0.95, dot(normal, normalize(vViewPosition)));
    float lSpec = uSpec * mix(1.0, lTop * lTop * lEdge, uTop);
    reflectedLight.directDiffuse *= uDiff; reflectedLight.indirectDiffuse *= uDiff; totalEmissiveRadiance *= uDiff;
    reflectedLight.directSpecular *= lSpec; reflectedLight.indirectSpecular *= lSpec;
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect *= lSpec; clearcoatSpecularIndirect *= lSpec;
    #endif`;
  const GLINT = `
    vec3 lp = -vViewPosition - uC;
    float lTri = uGlint * smoothstep(0.0, 0.25 * uS, dot(lp.xy, vec2(0.7071)) - (uK - uS)) * smoothstep(-0.05, 0.35, normal.z);
    vec3 lc = gl_FragColor.rgb;
    lc = mix(vec3(dot(lc, vec3(0.2126, 0.7152, 0.0722))), lc, mix(0.3, 1.0, max(uOpen, lTri)));   // in shadow its colours go too
    gl_FragColor.rgb = mix(lc * uMul, max(lc * 0.9, pow(diffuseColor.rgb, vec3(0.4545)) * 0.7), lTri);   // in it, at least its own colour, even on a face turned from the light`;
  function lockMat(base, u, name) {
    const m = base.clone(), own = base.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (own) own.call(base, sh, r);
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform float uDiff;\nuniform float uSpec;\nuniform float uTop;\nuniform float uMul;\nuniform float uOpen;\nuniform float uGlint;\nuniform vec3 uC;\nuniform float uR;\nuniform float uK;\nuniform float uS;\n' + sh.fragmentShader
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + DIMMER)
        .replace('#include <dithering_fragment>', GLINT + '\n\t#include <dithering_fragment>');
    };
    m.customProgramCacheKey = () => 'locked-' + name;
    envMats.push(m);
    return m;
  }
  function lockUp(P) {                                  // dressed as locked (made once, worn again if it locks again: the Sidecar starting over)
    if (!isLocked(P) || P.lock) return;
    unbake(P);                                          // its pieces' own meshes take the dress; merged again after
    if (!P.lockKit) {
      const u = { uDiff: { value: 1 }, uSpec: { value: 1 }, uTop: { value: 1 }, uMul: { value: 1 }, uOpen: { value: 0 }, uGlint: { value: 0 }, uC: { value: V3() }, uR: { value: 1 }, uK: { value: 1 }, uS: { value: 0.5 } };
      let rad = 0; for (const pc of P.pieces) for (const v of pc.verts) rad = Math.max(rad, v.length());
      P.lockKit = { u, rad, swap: new Map([[bodyMat, lockMat(bodyMat, u, 'body')], [stickerMat, lockMat(stickerMat, u, 'sticker')], [chromeMat, lockMat(chromeMat, u, 'chrome')]]) };
    }
    const { u, rad, swap } = P.lockKit;
    u.uDiff.value = SHADE.diff; u.uSpec.value = SHADE.spec; u.uTop.value = 1; u.uMul.value = 1; u.uOpen.value = 0; u.uGlint.value = 0;
    P.lock = { u, t: 0, rad, meshes: [] };
    P.group.traverse((o) => { if (o.isMesh && swap.has(o.material)) { P.lock.meshes.push([o, o.material]); o.material = swap.get(o.material); } });
  }
  if (LOCKS) for (const P of puzzles) lockUp(P);
  // A puzzle at rest is drawn whole (2.5.5). Its pieces, 8 to 60 of them and two meshes each, are merged where they
  // stand into one mesh of plastic and one of stickers, and hidden; so seven puzzles waiting on the ottoman are some
  // fifteen things to draw and not four hundred, in the picture and again in every shadow. The pieces come back the
  // moment anything about them changes (poseOf: it is picked up, mixed, turned, pulled apart) or its look does (locked,
  // opened), and it is merged again once it has been still for a few frames, never while a finger is down.
  const bakeM = new T.Matrix4(), bakeInv = new T.Matrix4();
  function poseOf(P) {                                  // a number that changes when any piece moves within its puzzle
    let h = 0, i = 1;
    for (const pc of P.pieces) {
      const q = pc.group.quaternion, v = pc.group.position;
      h += (q.x + 2 * q.y + 3 * q.z + 5 * q.w + 7 * v.x + 11 * v.y + 13 * v.z) * i;
      if (pc.holder) { const r = pc.holder.quaternion; h += (r.x + 2 * r.y + 3 * r.z + 5 * r.w) * i * 1.7; }
      i += 0.37;
    }
    return h;
  }
  function bake(P) {
    if (P.baked) return;
    P.group.updateMatrixWorld(true);
    bakeInv.copy(P.group.matrixWorld).invert();
    const lists = new Map(), kids = P.group.children.slice();
    P.group.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'color' && o.material.vertexColors)) g.deleteAttribute(k);
      g.applyMatrix4(bakeM.multiplyMatrices(bakeInv, o.matrixWorld));
      if (!lists.has(o.material)) lists.set(o.material, []);
      lists.get(o.material).push(g);
    });
    const meshes = [];
    lists.forEach((list, mat) => {
      const m = new T.Mesh(mergeGeometries(list, false), mat); m.castShadow = true; m.receiveShadow = true;
      list.forEach((g) => g.dispose()); meshes.push(m);
    });
    for (const k of kids) k.visible = false;
    for (const m of meshes) P.group.add(m);
    P.baked = { meshes, kids, pose: poseOf(P) };
  }
  function unbake(P) {
    if (!P.baked) return;
    for (const m of P.baked.meshes) { P.group.remove(m); m.geometry.dispose(); }
    for (const k of P.baked.kids) k.visible = true;
    P.baked = null; P.still = 0;
  }
  function tendBakes(busy) {                            // every frame: whose pieces are needed, and who has come to rest
    let made = false;
    for (const P of puzzles) {
      const pose = poseOf(P), live = P === A || (seq.running && seq.P === P) || !!P.sim.cur;
      if (P.baked) { if (live || pose !== P.baked.pose) unbake(P); continue; }
      P.still = !live && pose === P.poseWas ? (P.still || 0) + 1 : 0; P.poseWas = pose;
      if (!made && !busy && !P.away && !P.fall && P.still > 8 && Math.abs(P.lift) < 0.002 && Math.abs(P.liftV) < 0.002) { bake(P); made = true; }   // landed and still; one a frame at most: merging is a few milliseconds
    }
  }
  await slice();
  const beam = { pos: CUBE_HOME.clone() };             // where the floating puzzle stands in the sun, for its shadow in the haze

  /* ───────────────────────── dust ───────────────────────── */
  const DUST_BOX = { min: V3(-1.1, 0.1, -1.9), size: V3(2.6, 2.1, 3.6) };
  const LIGHT_GLSL = `
    uniform sampler2D tMask; uniform vec3 uLightPos; uniform vec3 uSunDir; uniform vec4 uCurt; uniform float uCurtZ;
    uniform vec3 uCubePos; uniform float uCubeR;
    float beamAt(vec3 p){
      float k = (uCurtZ - uLightPos.z) / (p.z - uLightPos.z);
      vec2 q = uLightPos.xy + (p.xy - uLightPos.xy) * k;
      vec2 uv = (q - uCurt.xy) / uCurt.zw;
      float m = textureLod(tMask, uv, 0.0).r * step(uCurtZ, p.z);
      vec3 pc = uCubePos - p;
      float along = dot(pc, -uSunDir);
      vec3 perp = pc + uSunDir * along;
      float sh = along > 0.0 ? smoothstep(uCubeR * 0.72, uCubeR * 1.08, length(perp)) : 1.0;
      return m * sh;
    }`;
  const lightUniforms = {
    tMask: { value: maskTex }, uLightPos: { value: SUN_POS }, uSunDir: { value: SUN_DIR },
    uCurt: { value: new T.Vector4(CURT.x0, CURT.y0, CW, CH) }, uCurtZ: { value: CURT.z },
    uCubePos: { value: beam.pos }, uCubeR: { value: 0.001 }
  };
  // Dust: five sheets of specks drifting across the view, lit only where the sunbeam is (they are multiplied by the
  // light the shaft pass finds in the air along each ray, so nothing shows outside the beam or behind what blocks
  // it). They stand at five distances: the furthest are points, many and slow; each nearer sheet is larger, sparser
  // and a little faster; the nearest are small soft discs, out of focus. Each speck keeps a phase so it brightens and
  // dims as a flake turning would. It is one small texture read five times in the last pass: no particles to move
  // and nothing drawn over the room.
  const dustTex = (() => {
    const S = 512, d = new Uint8Array(S * S * 4), rnd = mulberry(99);
    const stamp = (cx, cy, reach, fn) => {                // write around a point, wrapping at the edges so the sheet tiles
      for (let y = Math.floor(cy - reach); y <= Math.ceil(cy + reach); y++) for (let x = Math.floor(cx - reach); x <= Math.ceil(cx + reach); x++) {
        fn((((y % S) + S) % S * S + ((x % S) + S) % S) * 4, Math.hypot(x + 0.5 - cx, y + 0.5 - cy));
      }
    };
    for (let i = 0; i < 96; i++) {                         // red: the specks, soft round dots; blue under each one: its phase
      const cx = rnd() * S, cy = rnd() * S, sg = 0.7 + rnd() * rnd() * 0.9, v = 80 + rnd() * 175, ph = Math.round(rnd() * 255);
      stamp(cx, cy, sg * 3, (k, r) => { d[k] = Math.min(255, d[k] + v * Math.exp(-r * r / (2 * sg * sg))); d[k + 2] = ph; });
    }
    for (let i = 0; i < 12; i++) {                         // green: a few flat discs, for the dust nearest the lens. Small: a wide blur reads as a smear on the glass
      const cx = rnd() * S, cy = rnd() * S, R = 4.5 + rnd() * 4, v = 50 + rnd() * 70;
      stamp(cx, cy, R + 2, (k, r) => { d[k + 1] = Math.min(255, d[k + 1] + v * (1 - smooth(r, R - 2, R + 1)) * (0.8 + 0.2 * r / R)); });
    }
    for (let k = 3; k < d.length; k += 4) d[k] = 255;
    const t = new T.DataTexture(d, S, S);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  })();

  /* ───────────────────────── post: light shafts, bloom, grade ───────────────────────── */
  await slice();
  const FS_VERT = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const fsGeo = new T.BufferGeometry();
  fsGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const fsMesh = new T.Mesh(fsGeo, null); fsMesh.frustumCulled = false;
  const fsScene = new T.Scene(); fsScene.add(fsMesh);
  const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function pass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
  const fsOpts = { vertexShader: FS_VERT, depthTest: false, depthWrite: false };

  const aoMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tDepth: { value: null }, uProjInv: { value: camera.projectionMatrixInverse }, uProj: { value: camera.projectionMatrix }, uTexel: { value: new T.Vector2() }, uRadius: { value: 0.3 }, uStrength: { value: 1 } },
    fragmentShader: `
      uniform sampler2D tDepth; uniform mat4 uProjInv; uniform mat4 uProj; uniform vec2 uTexel; uniform float uRadius; uniform float uStrength;
      varying vec2 vUv;
      vec3 vpos(vec2 uv){ float d = texture2D(tDepth, uv).r; vec4 p = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main(){
        if (texture2D(tDepth, vUv).r >= 0.99999) { gl_FragColor = vec4(1.0); return; }
        vec3 P = vpos(vUv);
        vec3 pl = vpos(vUv - vec2(uTexel.x, 0.0)), pr = vpos(vUv + vec2(uTexel.x, 0.0));
        vec3 pd = vpos(vUv - vec2(0.0, uTexel.y)), pu = vpos(vUv + vec2(0.0, uTexel.y));
        vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl;
        vec3 dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
        vec3 N = normalize(cross(dx, dy));
        vec2 rad = min(vec2(uProj[0][0], uProj[1][1]) * 0.5 * uRadius / -P.z, vec2(0.12));
        float occ = 0.0, a0 = ign(gl_FragCoord.xy) * 6.2832;
        for (int i = 0; i < 12; i++) {
          float t = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.39996;
          vec3 v = vpos(vUv + vec2(cos(a), sin(a)) * rad * t) - P;
          float dist = length(v);
          occ += max(0.0, dot(N, v) / (dist + 1e-4) - 0.1) * (1.0 - smoothstep(uRadius * 0.45, uRadius, dist));
        }
        gl_FragColor = vec4(vec3(clamp(1.0 - occ / 12.0 * 1.7 * uStrength, 0.0, 1.0)), 1.0);
      }`
  }, fsOpts));
  // The light in the air is soft, so it is marched at half resolution, on its own; a small pass then lays it over the
  // room with the ambient occlusion.
  const shaftMat = new T.ShaderMaterial(Object.assign({
    uniforms: Object.assign({
      tDepth: { value: null }, uProjInv: { value: camera.projectionMatrixInverse }, uViewInv: { value: camera.matrixWorld },
      uCamPos: { value: camera.position }, uSunColor: { value: new T.Color(1, 0.8, 0.5) }, uStrength: { value: 2.5 }, uTime: { value: 0 }, uSMax: { value: 5.2 }, uFrame: { value: 0 }
    }, lightUniforms),
    fragmentShader: LIGHT_GLSL + `
      uniform sampler2D tDepth; uniform mat4 uProjInv; uniform mat4 uViewInv; uniform vec3 uCamPos;
      uniform vec3 uSunColor; uniform float uStrength; uniform float uTime; uniform float uSMax; uniform float uFrame;
      varying vec2 vUv;
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main(){
        float depth = texture2D(tDepth, vUv).r;
        vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0); vp /= vp.w;
        vec3 wp = (uViewInv * vec4(vp.xyz, 1.0)).xyz;
        vec3 rd = wp - uCamPos; float tScene = length(rd); rd /= tScene;
        // the beam is a sheared box behind the blinds: march only where the view ray is inside it
        float s0 = (uCamPos.z - uCurtZ) / uSunDir.z, ds = rd.z / uSunDir.z;
        vec3 a = vec3((uCamPos.xy - uSunDir.xy * s0 - uCurt.xy) / uCurt.zw, s0);
        vec3 b = vec3((rd.xy - uSunDir.xy * ds) / uCurt.zw, ds);
        b = mix(b, vec3(1e-5), vec3(lessThan(abs(b), vec3(1e-5))));
        vec3 tA = (vec3(-0.08, -0.08, 0.0) - a) / b, tB = (vec3(1.08, 1.08, uSMax) - a) / b;
        vec3 tmn = min(tA, tB), tmx = max(tA, tB);
        float t0 = max(max(tmn.x, tmn.y), max(tmn.z, 0.0));
        float t1 = min(min(tmx.x, tmx.y), min(tmx.z, tScene));
        vec3 scat = vec3(0.0);
        if (t1 > t0) {
          const int N = 20;
          float dt = (t1 - t0) / float(N), j = ign(gl_FragCoord.xy + 5.588238 * uFrame), acc = 0.0;
          for (int i = 0; i < N; i++) {
            vec3 p = uCamPos + rd * (t0 + (float(i) + j) * dt);
            float n = 0.5 + 0.25 * (sin(p.x * 2.9 + 1.7 * sin(p.y * 1.3 + uTime * 0.10)) + sin(p.y * 3.7 + p.z * 1.1 + 1.3 * sin(p.z * 1.9 - uTime * 0.07)));
            acc += beamAt(p) * (0.45 + 1.2 * n * n);
          }
          float ct = dot(rd, -uSunDir), g = 0.4;
          float phase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * ct, 1.5) * 0.25;
          scat = uSunColor * uStrength * acc * dt * phase;
        }
        gl_FragColor = vec4(scat, 1.0);
      }`
  }, fsOpts));
  const compMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tColor: { value: null }, tAO: { value: null }, tShaft: { value: null }, uHalfTexel: { value: new T.Vector2() } },
    fragmentShader: `
      uniform sampler2D tColor; uniform sampler2D tAO; uniform sampler2D tShaft; uniform vec2 uHalfTexel; varying vec2 vUv;
      void main(){                                                      // four taps between the half-size texels: a tent that also takes the grain off the march
        vec2 o = uHalfTexel;
        vec4 q = texture2D(tShaft, vUv + vec2(-o.x, -o.y)) + texture2D(tShaft, vUv + vec2(o.x, -o.y)) + texture2D(tShaft, vUv + vec2(-o.x, o.y)) + texture2D(tShaft, vUv + vec2(o.x, o.y));
        float ao = 0.25 * (texture2D(tAO, vUv + vec2(-o.x, -o.y)).r + texture2D(tAO, vUv + vec2(o.x, -o.y)).r + texture2D(tAO, vUv + vec2(-o.x, o.y)).r + texture2D(tAO, vUv + vec2(o.x, o.y)).r);
        gl_FragColor = vec4(texture2D(tColor, vUv).rgb * ao + q.rgb * 0.25, 1.0);
      }`
  }, fsOpts));
  const downMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tSrc: { value: null }, uTexel: { value: new T.Vector2() }, uFirst: { value: 0 }, uThr: { value: 1 } },
    fragmentShader: `
      uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uFirst; uniform float uThr; varying vec2 vUv;
      vec3 S(float x, float y){ return texture2D(tSrc, vUv + vec2(x, y) * uTexel).rgb; }
      void main(){
        vec3 e = S(0.,0.);
        vec3 col = e * 0.125 + (S(-2.,2.) + S(2.,2.) + S(-2.,-2.) + S(2.,-2.)) * 0.03125
                 + (S(0.,2.) + S(-2.,0.) + S(2.,0.) + S(0.,-2.)) * 0.0625 + (S(-1.,1.) + S(1.,1.) + S(-1.,-1.) + S(1.,-1.)) * 0.125;
        if (uFirst > 0.5) { col = min(col, vec3(30.0)); float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col *= smoothstep(uThr * 0.55, uThr * 1.9, l); }
        gl_FragColor = vec4(max(col, 0.0), 1.0);
      }`
  }, fsOpts));
  const upMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tSrc: { value: null }, uTexel: { value: new T.Vector2() } },
    fragmentShader: `
      uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
      vec3 S(float x, float y){ return texture2D(tSrc, vUv + vec2(x, y) * uTexel).rgb; }
      void main(){
        vec3 c = S(-1.,1.) + S(1.,1.) + S(-1.,-1.) + S(1.,-1.) + 2.0 * (S(0.,1.) + S(-1.,0.) + S(1.,0.) + S(0.,-1.)) + 4.0 * S(0.,0.);
        gl_FragColor = vec4(c / 16.0, 1.0);
      }`,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor
  }, fsOpts));
  // The lens: what is nearer or farther than the subject goes soft, by the circle of confusion of a real lens
  // (proportional to |1/focus - 1/depth|). Gathered at half resolution on a golden-angle spiral; bright points
  // weigh more, so out-of-focus lights open into discs. The alpha carries how blurred the pixel is.
  const DEPTH_GLSL = `
    uniform sampler2D tDepth; uniform vec2 uNF; uniform float uFocus; uniform float uAperture; uniform float uMaxPx; uniform float uDead;
    uniform vec2 uSubject; uniform vec2 uTan; uniform float uSubjectR; uniform float uField; uniform vec2 uBack; uniform float uBackOn;
    float backAt(float z){ return smoothstep(uBack.x, uBack.x + uBack.y, z); }   // (labs) behind the ottoman: what may be blurred at all; the ottoman and every cube never are
    float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
    float cocAt(vec2 uv, float z){                                       // sharp at the subject's distance, and softer again to its sides, as an old lens is away from where it was aimed
      float side = max(0.0, length((uv * 2.0 - 1.0 - uSubject) * uTan) * z - uSubjectR);
      float d = max(0.0, abs(1.0 / uFocus - 1.0 / z) - uDead), sd = uField * min(side, 0.7);   // uDead: a depth kept sharp all through (the iCube's face and screen, close up)
      return min(uMaxPx, uAperture * sqrt(d * d + sd * sd));
    }
    float cocDepth(float z){ return min(uMaxPx, uAperture * max(0.0, abs(1.0 / uFocus - 1.0 / z) - uDead)); }   // by depth alone: the Gaussian's mask (the lens's softening toward the sides left out)`;
  const lensUniforms = { tDepth: { value: null }, uNF: { value: new T.Vector2(camera.near, camera.far) }, uFocus: { value: 2.6 }, uAperture: { value: 0 }, uMaxPx: { value: 8 }, uDead: { value: 0 },
    uSubject: { value: new T.Vector2() }, uTan: { value: new T.Vector2(0.46, 0.46) }, uSubjectR: { value: 0.6 }, uField: { value: 0 }, uBack: { value: new T.Vector2(99, 0.3) }, uBackOn: { value: 0 } };
  const subjV = new T.Vector3(), restV = new T.Vector3();
  const dofMat = new T.ShaderMaterial(Object.assign({
    uniforms: Object.assign({ tColor: { value: null }, uTexel: { value: new T.Vector2() }, uStep: { value: 1 } }, lensUniforms),
    fragmentShader: DEPTH_GLSL + `
      uniform sampler2D tColor; uniform vec2 uTexel; uniform float uStep; varying vec2 vUv;
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main(){
        float z0 = viewZ(vUv), c0 = cocAt(vUv, z0);
        vec3 col = texture2D(tColor, vUv).rgb; float tot = 1.0;
        vec2 pq = mod(floor(gl_FragCoord.xy), 2.0);
        float a = (pq.x + 2.0 * pq.y) * 0.6 + ign(gl_FragCoord.xy) * 0.25;   // four turns of the spirals on a 2×2 pattern, which the fill pass then averages
        // (3.1.4) Two spirals of eight. The inner one is the pixel's own blur, filled evenly however small: a blur of a
        // few pixels (the cubes at rest, a little off the focus) is a blur, not the half-size picture it came out as when
        // all sixteen were spread for the widest blur (one tap at 1.2 px, the next at nearly 8: the lines in between
        // came out stepped and wobbly). The outer one reaches the widest blur as before, so what is nearer still spills.
        float R = clamp(c0, 1.0, uMaxPx), r = 1.2;
        for (int i = 0; i < 16; i++) {
          a += 2.39996;
          float ri = i < 8 ? R * sqrt((float(i) + 0.5) / 8.0) : r;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * uTexel * ri;
          vec3 sm = min(texture2D(tColor, uv).rgb, vec3(24.0));
          float zs = viewZ(uv), cs = cocAt(uv, zs);
          if (zs > z0) cs = min(cs, c0 * 2.0);                       // what is behind does not bleed over what is sharp in front
          float m = smoothstep(ri - 0.5, ri + 0.5, cs), w = 1.0 + dot(sm, vec3(0.5));
          col += mix(col / tot, sm, m) * w; tot += w;
          if (i >= 8) r += 2.0 * uStep / r;                         // the outer eight, as far apart as sixteen were
        }
        gl_FragColor = vec4(col / tot, (z0 < uFocus ? c0 : 0.0) / uMaxPx);   // the alpha: how far a blur nearer than the focus spreads (3.1.4: a far one never spreads over what is sharp)
      }`
  }, fsOpts));
  const dofFillMat = new T.ShaderMaterial(Object.assign({                 // the gather is sparse and dithered; a small tent filter fills it in
    uniforms: { tSrc: { value: null }, uTexel: { value: new T.Vector2() } },
    fragmentShader: `
      uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tSrc, vUv) * 0.25;
        c += (texture2D(tSrc, vUv + vec2(1.0, 0.0) * uTexel) + texture2D(tSrc, vUv - vec2(1.0, 0.0) * uTexel) + texture2D(tSrc, vUv + vec2(0.0, 1.0) * uTexel) + texture2D(tSrc, vUv - vec2(0.0, 1.0) * uTexel)) * 0.125;
        c += (texture2D(tSrc, vUv + vec2(1.0, 1.0) * uTexel) + texture2D(tSrc, vUv - vec2(1.0, 1.0) * uTexel) + texture2D(tSrc, vUv + vec2(1.0, -1.0) * uTexel) + texture2D(tSrc, vUv - vec2(1.0, -1.0) * uTexel)) * 0.0625;
        gl_FragColor = c;
      }`
  }, fsOpts));
  // The grade (shared by the final pass and the Sidecar's plate, 3.1.7): HDR in, the film's LDR out, without grain;
  // then the grain. And the motes of dust in the air, over the light that falls through it.
  const GRADE_GLSL = `
    uniform float uExposure; uniform float uVignette; uniform float uTime; uniform float uFade;
    uniform vec3 uTint; uniform vec3 uLift; uniform float uSat; uniform float uContrast; uniform float uBlack;
    uniform float uGrain; uniform vec3 uSplit; uniform vec3 uWarm;
    uniform sampler2D tShaft; uniform sampler2D tDust; uniform float uDust; uniform float uAspect; uniform vec2 uPan;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 gradeOf(vec3 c, vec2 q){
      c *= mix(1.0, smoothstep(0.95, 0.25, length(q) * 1.15), uVignette);
      c = aces(c * uExposure);
      c = pow(c, vec3(1.0 / 2.2));
      c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSat) * uTint;
      c = clamp((c - uBlack) / (1.0 - uBlack), 0.0, 1.0);          // set the black point
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));               // an S-curve on brightness alone: deeper shadows, brighter lights, the colours left as they are
      c = clamp(c * (mix(lum, lum * lum * (3.0 - 2.0 * lum), uContrast) / max(lum, 1e-4)), 0.0, 1.0);
      lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += uSplit * (1.0 - lum) * (1.0 - lum) * smoothstep(0.0, 0.12, lum) + uWarm * lum * lum;   // split toning: one colour into the shadows, another into the lights
      return uLift + c * (1.0 - uLift);
    }
    vec3 grainOf(vec3 c){                                             // film grain: strongest in the midtones, a little different in each layer
      if (uGrain <= 0.0) return c;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec2 gp = gl_FragCoord.xy + fract(uTime) * 91.7;
      vec3 gn = vec3(h21(gp), h21(gp + 17.3), h21(gp + 41.9)) - 0.5;
      gn = mix(vec3(gn.g), gn, 0.45);
      return c + gn * uGrain * (0.3 + 0.7 * smoothstep(0.0, 0.3, lum) * (1.0 - 0.6 * smoothstep(0.55, 1.0, lum)));
    }
      vec4 sheet(vec2 p, float t, float turn, float scale, vec2 drift, float swayT, vec2 at){
        float cs = cos(turn), sn = sin(turn);
        return texture2D(tDust, vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y) * scale + drift * t + 0.016 * vec2(sin(t * swayT), cos(t * swayT * 0.83 + at.x * 5.0)) + at);
      }
      float glint(vec4 s, float t, float rate){ return s.r * (0.55 + 0.45 * sin(t * rate + s.b * 6.2832)); }
      float motes(vec2 p, float t){
        float m = 0.5 * glint(sheet(p, t, 0.0, 5.6, vec2(0.010, -0.030), 0.23, vec2(0.0, 0.0)), t, 0.8);       // furthest: points
        m += 0.7 * glint(sheet(p, t, 0.65, 4.2, vec2(-0.014, -0.034), 0.19, vec2(0.21, 0.63)), t, 0.7);
        m += 1.0 * glint(sheet(p, t, -0.4, 3.1, vec2(0.012, -0.036), 0.21, vec2(0.57, 0.12)), t, 0.6);
        m += 0.75 * glint(sheet(p, t, 1.24, 2.3, vec2(-0.016, -0.034), 0.16, vec2(0.37, 0.81)), t, 0.5);       // near: larger and softer
        m += 0.16 * sheet(p, t, -1.0, 1.7, vec2(0.013, -0.026), 0.13, vec2(0.5, 0.29)).g;                      // nearest the lens: small soft discs
        return m;
      }
  `;
  // The grade. For the analogue look it is film: halation (the bloom comes back red-orange), a trace of colour
  // fringing toward the corners, shadows that lean green-blue under warm lights, and grain that sits in the
  // midtones. The other two looks take the same grade without grain, and are inked and painted afterwards.
  const finalMat = new T.ShaderMaterial(Object.assign({
    uniforms: Object.assign({ tColor: { value: null }, tBlur: { value: null }, tBloom: { value: null }, uBloom: { value: 0.5 }, uExposure: { value: 1 }, uVignette: { value: 0.5 }, uTime: { value: 0 }, uFade: { value: 0 },
      uTint: { value: new T.Color(1, 1, 1) }, uLift: { value: new T.Color(0, 0, 0) }, uSat: { value: 1 }, uContrast: { value: 0 }, uBlack: { value: 0 },
      uDof: { value: 0 }, uHalation: { value: 0 }, uCA: { value: 0 }, uCAMin: { value: 1e-7 }, uGrain: { value: 0.02 }, uSplit: { value: new T.Vector3() }, uWarm: { value: new T.Vector3() },
      tShaft: { value: null }, tDust: { value: dustTex }, uDust: { value: 0 }, uAspect: { value: 1 }, uPan: { value: new T.Vector2() }, uPx: { value: new T.Vector2(1e-3, 1e-3) }, uGauss: { value: 0 } }, lensUniforms),
    fragmentShader: DEPTH_GLSL + GRADE_GLSL + `
      uniform sampler2D tColor; uniform sampler2D tBlur; uniform sampler2D tBloom; uniform float uBloom;
      uniform float uDof; uniform float uHalation; uniform float uCA; uniform float uCAMin;
      uniform vec2 uPx; uniform float uGauss;
      varying vec2 vUv;
      vec3 blurAt(vec2 uv){ vec4 b = texture2D(tBlur, uv); return uGauss > 0.5 ? (b.a > 1e-3 ? b.rgb / b.a : texture2D(tColor, uv).rgb) : b.rgb; }
      // (the motes: see MOTES_GLSL)
      void main(){
        vec2 q = vUv - 0.5;
        vec3 sh = texture2D(tColor, vUv).rgb, c = sh;
        float m = 0.0;                                                  // how far out of focus this pixel is: sharp where in focus, the gathered blur where not
        if (uDof > 0.5) {
          vec4 b = texture2D(tBlur, vUv);
          // (3.1.4) The depth has one sample a pixel, where the colour has four (its smoothed edges): judged by the nearest
          // depth round the pixel, an edge pixel of something sharp stays sharp, its smoothing with it, and the cut to the
          // blur falls a pixel outside, between background and background. And the gathered blur's spread (alpha) only
          // ever comes from something nearer than the focus: a background never eats into the edge of what is sharp.
          if (uGauss > 0.5) m = backAt(viewZ(vUv)) * smoothstep(0.02, 0.25, b.a);   // flat (the Sidecar's): one fixed blur, all of it, behind the ottoman; none on the ottoman or a cube (one depth read)
          else {
            float zn = min(viewZ(vUv), min(min(viewZ(vUv + vec2(uPx.x, 0.0)), viewZ(vUv - vec2(uPx.x, 0.0))), min(viewZ(vUv + vec2(0.0, uPx.y)), viewZ(vUv - vec2(0.0, uPx.y)))));
            m = smoothstep(0.7, 2.6, max(cocAt(vUv, zn), b.a * uMaxPx * 0.8));
            if (uBackOn > 0.5) m *= backAt(zn);                          // (the Sidebar's still) the lens, but never on the ottoman or a cube
          }
          c = mix(sh, blurAt(vUv), m);
        }
        vec2 o = q * dot(q, q) * uCA * 6.0;
        if (dot(o, o) > uCAMin) {                                       // colour fringing: only toward the corners is it wide enough to see
          c.r = mix(texture2D(tColor, vUv + o).r, blurAt(vUv + o).r, m);
          c.b = mix(texture2D(tColor, vUv - o).b, blurAt(vUv - o).b, m);
        }
        if (uDust > 0.0) c += texture2D(tShaft, vUv).rgb * motes(vec2(vUv.x * uAspect, vUv.y) + uPan, uTime) * uDust;
        vec3 bl = texture2D(tBloom, vUv).rgb;
        c += bl * uBloom + bl * vec3(1.0, 0.26, 0.08) * uHalation;
        c = gradeOf(c, q);
        c = grainOf(c);
        gl_FragColor = vec4(clamp(c, 0.0, 1.0) * uFade, 1.0);
      }`
  }, fsOpts));
  // (GAUSS) What is out of focus, at a quarter of the size: four taps of a 4×4 box, weighed by how blurred it is, so
  // that nothing sharp smears round itself; then a Gaussian of nine taps, read as five, across and then down.
  const gDownMat = new T.ShaderMaterial(Object.assign({
    uniforms: Object.assign({ tColor: { value: null }, uTexel: { value: new T.Vector2() } }, lensUniforms),
    fragmentShader: DEPTH_GLSL + `
      uniform sampler2D tColor; uniform vec2 uTexel; varying vec2 vUv;
      void main(){
        vec3 c = 0.25 * (texture2D(tColor, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tColor, vUv + uTexel * vec2(1.0, -1.0)).rgb
                       + texture2D(tColor, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tColor, vUv + uTexel * vec2(1.0, 1.0)).rgb);
        float k = backAt(viewZ(vUv));                                   // only what is behind the ottoman goes into the blur, so nothing in front smears round itself
        gl_FragColor = vec4(min(c, vec3(24.0)) * k, k);
      }`
  }, fsOpts));
  const gBlurMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tSrc: { value: null }, uDir: { value: new T.Vector2() } },
    fragmentShader: `
      uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
      void main(){
        vec4 s = texture2D(tSrc, vUv) * 0.2270270270;
        s += (texture2D(tSrc, vUv + uDir * 1.3846153846) + texture2D(tSrc, vUv - uDir * 1.3846153846)) * 0.3162162162;
        s += (texture2D(tSrc, vUv + uDir * 3.2307692308) + texture2D(tSrc, vUv - uDir * 3.2307692308)) * 0.0702702703;
        gl_FragColor = s;
      }`
  }, fsOpts));
  // (PLATE) The still and the puzzle in hand over it, graded as the final pass grades; then the dust and the grain.
  const plateMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tPlate: { value: null }, tCube: { value: null }, uCube: { value: 0 }, tBloom: { value: null } },
    fragmentShader: GRADE_GLSL + `
      uniform sampler2D tPlate; uniform sampler2D tCube; uniform float uCube; uniform sampler2D tBloom; uniform float uBloom; uniform float uHalation; varying vec2 vUv;
      void main(){
        vec2 q = vUv - 0.5;
        vec3 c = texture2D(tPlate, vUv).rgb;
        if (uCube > 0.5) {
          vec3 bl = texture2D(tBloom, vUv).rgb, glow = bl * uBloom + bl * vec3(1.0, 0.26, 0.08) * uHalation;   // the puzzle's glow, in the light it gives off
          c = 1.0 - (1.0 - c) * exp(-glow * uExposure * 1.2);       // over the still round it
          vec4 k = texture2D(tCube, vUv);
          if (k.a > 0.002) c = mix(c, gradeOf(k.rgb / k.a + glow, q), clamp(k.a, 0.0, 1.0));   // and on it, graded with it, as the full frame grades it
        }
        if (uDust > 0.0) { vec3 d = texture2D(tShaft, vUv).rgb * motes(vec2(vUv.x * uAspect, vUv.y) + uPan, uTime) * uDust; c = 1.0 - (1.0 - c) * exp(-d * uExposure * 1.5); }
        c = grainOf(c);
        gl_FragColor = vec4(clamp(c, 0.0, 1.0) * uFade, 1.0);
      }`
  }, fsOpts));
  for (const n of ['uExposure', 'uVignette', 'uTime', 'uFade', 'uTint', 'uLift', 'uSat', 'uContrast', 'uBlack', 'uGrain', 'uSplit', 'uWarm', 'tShaft', 'tDust', 'uDust', 'uAspect', 'uPan', 'uBloom', 'uHalation']) plateMat.uniforms[n] = finalMat.uniforms[n];   // the very same values
  // Ink and paint, for the brush and classic looks. The surfaces are already flat (their materials are cel paint), so
  // the paint pass only rounds what is left: every pixel takes, from each pair of opposite neighbours, the one closer
  // to its own colour, which keeps edges and loses specks. Ink: a line wherever the depth buffer breaks. The buffer
  // is linear across a flat surface on screen, so its second difference is zero on any plane, small on a crease and
  // large on an edge against something further back. Edges are judged as a share of the distance and creases are
  // kept only close by, so the drawing gets simpler the further away it is. Then the print: grain, and for the
  // classic look the specks of an old film print.
  const styleMat = new T.ShaderMaterial(Object.assign({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, uTexel: { value: new T.Vector2() }, uTime: { value: 0 },
      uPaint: { value: 0 }, uBands: { value: 0 }, uInk: { value: 0 }, uInkPx: { value: 1 }, uInkAng: { value: 0.001 }, uInkCol: { value: new T.Color(0.1, 0.05, 0.03) },
      uNF: { value: new T.Vector2(camera.near, camera.far) }, uPen: { value: 2.4 }, uSil: { value: new T.Vector2(0.012, 0.03) }, uFold: { value: new T.Vector2(2.6, 3.8) },
      uGrain: { value: 0 }, uSpecks: { value: 0 }, uSpeckPx: { value: 2 } },
    fragmentShader: `
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uTexel; uniform float uTime; uniform float uSpeckPx;
      uniform float uPaint; uniform float uBands; uniform float uInk; uniform float uInkPx; uniform float uInkAng; uniform vec3 uInkCol;
      uniform vec2 uNF; uniform float uPen; uniform vec2 uSil; uniform vec2 uFold;
      uniform float uGrain; uniform float uSpecks;
      varying vec2 vUv;
      float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      vec3 pickNear(vec3 c0, vec2 o){ vec3 a = texture2D(tColor, vUv + o).rgb, b = texture2D(tColor, vUv - o).rgb; vec3 da = a - c0, db = b - c0; return dot(da, da) < dot(db, db) ? a : b; }
      void main(){
        vec3 c0 = texture2D(tColor, vUv).rgb, c = c0;
        if (uPaint > 0.0) {
          vec2 r = uTexel * uPaint;
          c += pickNear(c0, r * vec2(1.0, 0.0)) + pickNear(c0, r * vec2(0.0, 1.0)) + pickNear(c0, r * vec2(0.7, 0.7)) + pickNear(c0, r * vec2(-0.7, 0.7))
             + pickNear(c0, r * vec2(0.5, 0.19)) + pickNear(c0, r * vec2(-0.19, 0.5)) + pickNear(c0, r * vec2(0.36, -0.36)) + pickNear(c0, r * vec2(0.19, 0.5) * 1.6);
          c /= 9.0;
        }
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (uBands > 0.0) {                                             // a few flat tones, with a soft step between them
          float t = lum * uBands, f = fract(t);
          float q = (floor(t) + smoothstep(0.32, 0.68, f)) / uBands;
          c *= mix(1.0, q / max(lum, 1e-4), 0.75);
        }
        if (uInk > 0.0) {
          float d0 = texture2D(tDepth, vUv).r;
          float z0 = uNF.x * uNF.y / (uNF.y - d0 * (uNF.y - uNF.x));
          float wpx = max(1.0, floor(uInkPx * clamp(uPen / z0, 0.6, 1.5) + 0.5));   // the pen: bold on what is close, a hairline on what is far. Whole pixels, so both neighbours are read at the same distance
          vec2 dx = vec2(uTexel.x * wpx, 0.0), dy = vec2(0.0, uTexel.y * wpx);
          float lap = abs(texture2D(tDepth, vUv - dx).r + texture2D(tDepth, vUv + dx).r - 2.0 * d0) + abs(texture2D(tDepth, vUv - dy).r + texture2D(tDepth, vUv + dy).r - 2.0 * d0);
          float rel = lap / max(1e-6, 1.0 - d0);                          // how far the surface breaks here, as a share of its distance
          float outline = smoothstep(uSil.x, uSil.y, rel);                // an edge against what is behind it. Far away it takes a bigger step to earn a line, so a shelf of books becomes one shape
          float fold = smoothstep(0.5, 1.2, rel / (uInkAng * wpx)) * (1.0 - smoothstep(uFold.x, uFold.y, z0));   // a crease with no step: drawn only on what is near
          c = mix(c, uInkCol, max(outline, fold) * uInk);
        }
        vec2 gp = gl_FragCoord.xy + fract(uTime) * 91.7;
        c += (h21(gp) - 0.5) * uGrain;
        if (uSpecks > 0.0) {                                            // dust and a scratch on the print, changing twelve times a second
          float fr = floor(uTime * 12.0);
          vec2 fo = vec2(mod(fr * 7.0, 61.0), mod(fr * 13.0, 47.0));
          vec2 cell = floor(gl_FragCoord.xy / uSpeckPx);
          float sa = h21(cell + fo * 17.0), sb = h21(cell.yx * 1.7 + fo.yx * 5.3 + 11.1);   // two coarse hashes make one fine one; the bands stay clear of zero, where a float hash piles up
          c += uSpecks * (vec3(0.5, 0.48, 0.42) * step(0.70, sa) * step(sa, 0.71) * step(0.2, sb) * step(sb, 0.204) - vec3(0.2) * step(0.40, sa) * step(sa, 0.41) * step(0.6, sb) * step(sb, 0.603));
          float sx = h21(fo + 3.7), on = step(0.9, h21(fo.yx + 9.1));
          c += vec3(0.1) * on * uSpecks * smoothstep(uSpeckPx * 0.6, 0.0, abs(gl_FragCoord.x - sx / uTexel.x)) * step(0.4, h21(vec2(floor(gl_FragCoord.y / (uSpeckPx * 6.0)), fo.x)));
        }
        gl_FragColor = vec4(c, 1.0);
      }`
  }, fsOpts));

  let sceneRT = null, compRT = null, aoRT = null, shaftRT = null, dofRT = null, dofRT2 = null, ldrRT = null, bloomRT = [];
  // Two trials (Marcos, 30 Nov: the room costs every frame; fake what can be faked). The Sidecar's: the lens's blur
  // (a gather of sixteen, each with its depth) swapped for a Gaussian blur of what is out of focus, at a quarter of the
  // size, in one pass across and one down, of five taps each, at a fixed strength (GAUSS). The Sidebar's: the room drawn once, whole, lens and all, when the camera
  // comes to rest, and kept as a still (PLATE); each frame then draws only the puzzle in hand over it, and the grain and
  // the dust. Either can be switched off by a tap on its readout, to compare.
  const GAUSS = LAB === 'sidecar', PLATE = !LAB || LAB === 'sidebar';   // (3.2.0) the still is the app's now; the Gaussian stays in the Sidecar
  let gaussOn = GAUSS, gA = null, gB = null, plateRT = null, handRT = null;
  const plate = { on: PLATE, valid: false, bake: false, dirty: true, n: 0, run: 0, pos: V3(), quat: new T.Quaternion() };
  function makeTargets(w, h) {
    if (sceneRT) { sceneRT.depthTexture.dispose(); sceneRT.dispose(); compRT.dispose(); aoRT.dispose(); shaftRT.dispose(); dofRT.dispose(); dofRT2.dispose(); if (ldrRT) ldrRT.dispose(); bloomRT.forEach((r) => r.dispose()); }
    if (gA) { gA.dispose(); gB.dispose(); gA = gB = null; }
    if (plateRT) { plateRT.dispose(); handRT.dispose(); plateRT = handRT = null; }
    if (GAUSS) { gA = new T.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), { type: RT_TYPE, depthBuffer: false }); gB = gA.clone(); }
    if (PLATE) { plateRT = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); handRT = new T.WebGLRenderTarget(w, h, { type: RT_TYPE, samples: PROFILE.msaa }); }
    plate.valid = false; plate.dirty = true;
    const depthTex = new T.DepthTexture(w, h);
    sceneRT = new T.WebGLRenderTarget(w, h, { type: RT_TYPE, samples: PROFILE.msaa, depthTexture: depthTex });
    compRT = new T.WebGLRenderTarget(w, h, { type: RT_TYPE, depthBuffer: false });
    aoRT = new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { depthBuffer: false });
    shaftRT = new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: RT_TYPE, depthBuffer: false });
    dofRT = new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: RT_TYPE, depthBuffer: false });
    dofRT2 = new T.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: RT_TYPE, depthBuffer: false });
    ldrRT = STYLE === 'a' ? null : new T.WebGLRenderTarget(w, h, { depthBuffer: false });
    bloomRT = [];
    let bw = w, bh = h;
    for (let i = 0; i < 6; i++) {
      bw = Math.max(2, Math.floor(bw / 2)); bh = Math.max(2, Math.floor(bh / 2));
      bloomRT.push(new T.WebGLRenderTarget(bw, bh, { type: RT_TYPE, depthBuffer: false }));
      if (Math.min(bw, bh) <= 8) break;
    }
  }

  /* ───────────────────────── reflections on the cube ───────────────────────── */
  const pmrem = new T.PMREMGenerator(renderer);
  const cubeRT = new T.WebGLCubeRenderTarget(128, { type: RT_TYPE });
  const cubeCam = new T.CubeCamera(0.05, 30, cubeRT);
  cubeCam.position.copy(CUBE_HOME);
  if (!TOON) crtGlassMat.envMap = cubeRT.texture;       // until the screen catches its own
  let envRT = null;
  function captureEnv() {
    if (TOON) return;                                    // paint does not reflect
    puzzles.forEach((P) => { P.group.visible = false; }); glassMesh.visible = false;   // the glass reads this very capture
    renderer.autoClear = true;
    cubeCam.update(renderer, scene);
    glassMesh.visible = true;
    renderer.autoClear = false;
    puzzles.forEach((P) => { P.group.visible = !P.away; });
    const next = pmrem.fromCubemap(cubeRT.texture);
    envMats.forEach((m) => { m.envMap = next.texture; m.needsUpdate = true; });
    if (envRT) envRT.dispose();
    envRT = next;
  }

  /* ───────────────────────── the looks ───────────────────────── */
  // The base is the room at dusk with its lamp on: almost no ambient, so what the lamps and the low sun do not
  // reach falls to black. Each look changes what it needs on top of that.
  const LOOK_BASE = { exposure: 1.0, sunCol: [1.0, 0.7, 0.42], sunI: 5.0, hemiSky: [0.3, 0.24, 0.22], hemiGnd: [0.16, 0.09, 0.05], hemiI: 0.16, fillCol: [0.66, 0.75, 0.9], fillI: 0.05, vol: 0.26,
    winCol: [1.0, 0.74, 0.46], winI: 1.1, vignette: 0.7, bloom: 0.34, thr: 1.4, dust: 0.3, bounceCol: [1.0, 0.6, 0.33], bounce: 1.1, env: 0.7,
    arcCol: [1.0, 0.62, 0.32], arcI: 12, arcGlow: 1.8, screenCol: [1.0, 0.82, 0.42], screenI: 0.55, glass: 2.6,
    ao: 1.25, tint: [1.03, 0.985, 0.9], lift: [0.003, 0.0015, 0.0005], sat: 0.9, contrast: 0.55, black: 0.02,
    dof: 0, dofMax: 9, field: 0.2, halation: 0, ca: 0, grain: 0.02, split: [0, 0, 0], warm: [0, 0, 0],
    paint: 0, bands: 0, ink: 0, inkPx: 1.2, inkCol: [0.1, 0.05, 0.03], specks: 0 };
  const LOOKS = {
    // analogue: a fast lens focused on the subject, and negative film: halation, fringing, green-blue in the shadows, grain
    a: { dof: 0.038, dofMax: 8, halation: 0.34, ca: 0.6, grain: 0.05, split: [-0.006, 0.006, 0.012], warm: [0.012, 0.004, -0.014], lift: [0.012, 0.009, 0.007], black: 0.012,
      contrast: 0.5, sat: 0.94, bloom: 0.4, thr: 1.25, vignette: 0.74 },
    // brush: the same dusk, brighter and more saturated as a painted background is, flattened into strokes and a few tones, inked
    // brush: late afternoon as a cel painter would mix it. The shadow side of everything is one lavender-brown tone (the
    // ambient), the sun and the lamps cut flat shapes of light, and nothing falls to black
    b: { dof: 0.012, dofMax: 4, field: 0.12, exposure: 0.92, sunI: 3.0, sunCol: [1.0, 0.86, 0.66], hemiI: 1.15, hemiSky: [0.56, 0.52, 0.78], hemiGnd: [0.46, 0.4, 0.52], fillI: 0.0, bounce: 0.4,
      arcI: 4.5, arcGlow: 0.5, screenI: 0.35, glass: 2.2, ao: 0.55, vol: 0.12, dust: 0.16,
      sat: 1.12, contrast: 0.3, black: 0.0, lift: [0.01, 0.006, 0.012], tint: [1.03, 0.995, 0.95], warm: [0.015, 0.004, -0.012], split: [-0.004, 0.0, 0.014],
      vignette: 0.28, bloom: 0.34, thr: 1.15, halation: 0.1, ca: 0.3, grain: 0.03,
      paint: 1.3, bands: 0, ink: 1, inkPx: 1.5, inkCol: [0.15, 0.08, 0.09] },
    // classic: the same cels at night. Moonlight and the city through the blinds, magenta from the street, the lamps
    // the only warm thing; shadows are deep blue, never black
    c: { sunCol: [0.46, 0.64, 1.0], sunI: 2.6, vol: 0.2, winCol: [0.75, 0.86, 1.0], winI: 0.85, hemiSky: [0.2, 0.3, 0.56], hemiGnd: [0.2, 0.16, 0.34], hemiI: 1.25, fillCol: [1.0, 0.32, 0.72], fillI: 0.5, bounceCol: [0.4, 0.56, 1.0], bounce: 0.25,
      arcCol: [1.0, 0.6, 0.28], arcI: 6.5, arcGlow: 1.1, screenCol: [1.0, 0.8, 0.4], screenI: 0.7, glass: 2.8, ao: 0.6,
      dof: 0.014, dofMax: 5, field: 0.12, exposure: 0.95, sat: 1.18, contrast: 0.5, black: 0.0, lift: [0.0, 0.008, 0.026], tint: [0.98, 1.0, 1.05], split: [-0.014, 0.012, 0.05], warm: [0.03, 0.0, -0.02],
      bloom: 0.6, thr: 0.9, halation: 0.12, ca: 0.7, vignette: 0.42, grain: 0.05, specks: 1, paint: 1.3, bands: 0, ink: 1, inkPx: 1.5, inkCol: [0.04, 0.05, 0.13], dust: 0.2 }
  };
  const LOOK = Object.assign({}, LOOK_BASE, LOOKS[STYLE]);
  if (STYLE === 'c') skyMat.map = tex(makeCanvas(256, 256, (g, w, h) => {      // out of the window at night: a city, out of focus
    const rnd = mulberry(23);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1230'); gr.addColorStop(0.6, '#1b2c5a'); gr.addColorStop(1, '#3a2a5e');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const COLS = ['255,120,190', '90,220,230', '255,190,110', '150,170,255', '255,90,90'];
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, y = h * (0.25 + rnd() * 0.75), r = 5 + rnd() * 13, col = COLS[(rnd() * COLS.length) | 0];
      const rg = g.createRadialGradient(x, y, r * 0.6, x, y, r); rg.addColorStop(0, 'rgba(' + col + ',' + (0.35 + rnd() * 0.4) + ')'); rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }));
  const look = { envDirty: true, lamp: 1 };
  let baseExposure = 1;                                 // the look's own; close to the screen it comes down
  let caBase = 0, haloBase = 0;                         // the look's fringing and red glow; close to the screen they ease off
  function applyLook() {
    plate.dirty = true;
    const L = (k) => LOOK[k], sc = LOOK.sunCol, wc = LOOK.winCol;
    sun.color.setRGB(sc[0], sc[1], sc[2]); sun.intensity = L('sunI');
    hemi.color.setRGB.apply(hemi.color, LOOK.hemiSky); hemi.groundColor.setRGB.apply(hemi.groundColor, LOOK.hemiGnd); hemi.intensity = L('hemiI');
    fill.color.setRGB.apply(fill.color, LOOK.fillCol); fill.intensity = L('fillI'); bounce.color.setRGB.apply(bounce.color, LOOK.bounceCol); bounce.intensity = L('bounce');
    skyMat.color.setRGB(wc[0] * L('winI'), wc[1] * L('winI'), wc[2] * L('winI'));
    shaftMat.uniforms.uSunColor.value.setRGB(sc[0], sc[1], sc[2]); shaftMat.uniforms.uStrength.value = L('vol');
    finalMat.uniforms.uDust.value = L('dust') * 13;
    baseExposure = L('exposure'); finalMat.uniforms.uExposure.value = baseExposure; finalMat.uniforms.uVignette.value = L('vignette'); finalMat.uniforms.uBloom.value = L('bloom');
    downMat.uniforms.uThr.value = L('thr');
    arcSpot.color.setRGB.apply(arcSpot.color, LOOK.arcCol); arcSpot.intensity = L('arcI');
    arcGlow.color.setRGB.apply(arcGlow.color, LOOK.arcCol); arcGlow.intensity = L('arcGlow');
    screenLight.color.setRGB.apply(screenLight.color, LOOK.screenCol); screenLight.intensity = L('screenI');
    lampMats.forEach((m) => { m.emissiveIntensity = L('glass'); });
    envMats.forEach((m) => { m.envMapIntensity = L('env') * (m.userData.envK || 1); });
    aoMat.uniforms.uStrength.value = L('ao'); finalMat.uniforms.uSat.value = L('sat');
    finalMat.uniforms.uTint.value.setRGB.apply(finalMat.uniforms.uTint.value, LOOK.tint);
    finalMat.uniforms.uLift.value.setRGB.apply(finalMat.uniforms.uLift.value, LOOK.lift);
    finalMat.uniforms.uContrast.value = L('contrast'); finalMat.uniforms.uBlack.value = L('black');
    finalMat.uniforms.uDof.value = LOOK.dof > 0 ? 1 : 0; haloBase = L('halation'); finalMat.uniforms.uHalation.value = haloBase;
    finalMat.uniforms.uGrain.value = STYLE === 'a' ? L('grain') : 0;                       // the inked looks get their grain after the ink
    finalMat.uniforms.uSplit.value.fromArray(LOOK.split); finalMat.uniforms.uWarm.value.fromArray(LOOK.warm);
    const su = styleMat.uniforms;
    su.uPaint.value = L('paint'); su.uBands.value = L('bands'); su.uInk.value = L('ink'); su.uInkCol.value.setRGB.apply(su.uInkCol.value, LOOK.inkCol);
    su.uGrain.value = L('grain'); su.uSpecks.value = L('specks');
  }

  /* ───────────────────────── camera and sizing ───────────────────────── */
  const CAM_TARGET = V3(0, 0.98, -0.9);                 // below the cube, so the cube sits in the upper half and the ottoman fills the lower
  const ORBIT = { yaw: 0.42, pitchMin: 0.08, pitchMax: 0.42, rMin: 2.1, rMax: 2.8 };   // how far the room can be looked around; every value keeps the camera inside the walls and clear of the shelving
  const orbit = { yaw: 0, pitch: 0.2, yawT: 0, pitchT: 0.2, r: 2.6 };
  // Where the picture starts on each kind of phone. An iPhone's chip takes the whole of it: every pixel up to two a
  // point, edges smoothed four times over. Android phones run from as fast to several times slower, and smoothing
  // edges costs them more (the smoothed picture has to be written out whole before it can be read): they start a step
  // or two down, smoothed twice over, and come up if they hold. Either way that is only the start: pace finds the
  // level the phone holds 60 frames a second at, and the phone keeps it for the next time (RES_KEY).
  const PROFILE = OS_KIND === 'android'
    ? { start: (navigator.deviceMemory || 4) <= 4 || (navigator.hardwareConcurrency || 4) <= 6 ? 0.72 : 0.85, msaa: 2 }
    : { start: 1, msaa: 4 };
  // (3.1.3) Never below 72%: two steps down at most. At 50%, an iPhone drew the room at a third of its screen's pixels,
  // and every iPhone had gone there, for a rate it still did not hold: the cubes' edges came out in steps. A new key, so
  // every phone measures itself again from the start.
  const RES_KEY = 'axis-cube-res-2', RES_STEP = 0.85, RES_FLOOR = 0.72;
  const resKept = (() => { if (LAB) return null; try { const k = JSON.parse(localStorage.getItem(RES_KEY) || 'null'); return k && typeof k.s === 'number' ? k : null; } catch { return null; } })();
  let resScale = PROFILE.start, resizeDue = false, shadowHold = 8;
  // The canvas fills its frame, and the frame is not the window: the page is a rounded frame on a black screen,
  // clear of the phone's bars (vvv, docs/ux-playbook.md). So everything measured on screen is measured against the
  // canvas's own box, in CSS pixels.
  const box = { x: 0, y: 0, w: 1, h: 1 };
  function measure() {
    const b = canvas.getBoundingClientRect();
    box.x = b.left; box.y = b.top; box.w = Math.max(1, Math.round(b.width)); box.h = Math.max(1, Math.round(b.height));
  }
  function resize() {
    measure();
    const w = box.w, h = box.h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * resScale);
    renderer.setSize(w, h, false);
    makeTargets(renderer.domElement.width, renderer.domElement.height);
    camera.aspect = w / h;
    const tanV = clamp(Math.max(0.46, 0.29 / camera.aspect), 0.2, 0.66);
    camera.fov = 2 * Math.atan(tanV) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    const hp = renderer.domElement.height, pr = renderer.getPixelRatio();
    lensUniforms.uAperture.value = LOOK.dof * hp; lensUniforms.uMaxPx.value = LOOK.dofMax * pr;
    lensUniforms.uTan.value.set(tanV * camera.aspect, tanV); lensUniforms.uField.value = LOOK.field;
    dofMat.uniforms.uStep.value = (Math.pow(LOOK.dofMax * pr, 2) - 1.44) / 32;             // the sixteen taps of the gather reach the widest blur
    finalMat.uniforms.uCAMin.value = Math.pow(0.35 / hp, 2); finalMat.uniforms.uAspect.value = camera.aspect;
    finalMat.uniforms.uPx.value.set(1 / renderer.domElement.width, 1 / hp);                // one pixel of the picture, for the depth round a pixel
    caBase = LOOK.ca * 0.0016; finalMat.uniforms.uCA.value = caBase;
    const inkStep = Math.max(1, LOOK.inkPx * pr * 0.5);                                    // in device pixels, never less than one
    styleMat.uniforms.uPaint.value = LOOK.paint * pr * 0.5; styleMat.uniforms.uInkPx.value = inkStep; styleMat.uniforms.uSpeckPx.value = Math.max(1, Math.round(1.5 * pr));
    styleMat.uniforms.uInkAng.value = 2 * tanV / hp;                                       // the angle one pixel covers
  }
  window.addEventListener('resize', resize);
  // The pace (2.5.5). A phone that cannot draw the picture in time is given a smaller one, a step at a time, until it
  // holds its screen's own rate: 60 frames a second, or 90 or 120 where the browser gives them. Over every few dozen
  // frames it reads their mean and how many came late (a third over the rate's own time).
  //   - Too slow: a step down (RES_STEP), and another, until it holds or reaches the floor. If at the floor nothing
  //     was gained, the smaller picture was not what it needed (the phone is held at 30, as an iPhone saving power
  //     is, or it is short of something else): it goes back to where it began and is left alone.
  //   - A screen faster than 60 that cannot hold its own rate after one step draws every other frame instead: an
  //     even 60 is smoother than an uneven 120.
  //   - Nothing changes while a finger is down or a flip or a clack is moving: a change of size is a hitch of its own.
  //   - The level it settles on is kept on the phone, with the size of its screen (RES_KEY), so the next start is
  //     at that level from the first frame. After three visits that held, a phone below its start tries one step up.
  const pace = { vs: 0, skip: 0, tick: 0, buf: [], settle: 30, frozen: false, want: 0, from: 0, mean0: 0, upFrom: 0, top: 9, n: 0, late: 0, ok: 0, descending: false, cap: 0, capAge: 0, manual: false, skipWant: 0 };
  const resKey = () => box.w + 'x' + box.h + '@' + (window.devicePixelRatio || 1);
  function keepRes() {
    if (LAB) return;
    try { localStorage.setItem(RES_KEY, JSON.stringify({ s: Math.round((pace.want || resScale) * 1000) / 1000, k: resKey(), ok: pace.ok, top: pace.top < 9 ? pace.top : undefined, skip: pace.skip || pace.skipWant || 0, vs: pace.vs, cap: pace.cap || undefined, capAge: pace.cap ? pace.capAge : undefined })); } catch { /* for this visit */ }
  }
  function startRes() {                                 // before the first frame: the level this phone kept, if its screen is as it was
    if (PLATE) return;                                  // (3.2.0) with the still, the picture is set once, at its best: its start (full on an iPhone), never changed
    measure();
    if (!resKept || resKept.k !== resKey()) return;
    resScale = clamp(resKept.s, RES_FLOOR, 1); pace.ok = resKept.ok || 0; if (resKept.top) pace.top = resKept.top;
    if (resKept.skip && resKept.vs) { pace.skip = 1; pace.vs = resKept.vs; }
    if (resKept.cap && (resKept.capAge || 0) < 5) { pace.cap = resKept.cap; pace.capAge = (resKept.capAge || 0) + 1; }   // it was held at a rate no size changed: believed for five visits, then tried again
    if (pace.ok >= 3 && resScale < 1 && resScale / RES_STEP < pace.top - 0.01) { pace.upFrom = resScale; resScale = Math.min(1, resScale / RES_STEP); pace.ok = 0; }   // it has held: one step up, on trial
  }
  const setRes = (v) => { pace.want = clamp(v, RES_FLOOR, 1); pace.settle = 1e9; };   // taken up at the next quiet moment (paceApply)
  function paceApply() {                                // a wanted change of size, once no finger is down and nothing is turning
    // (3.1.7) and only at the ottoman, with nothing in hand and the screen away: a change of size (or of the frame's beat)
    // is a hitch of its own, and it never falls in the middle of a solve
    if ((!pace.want && !pace.skipWant) || ptr.id !== null || rot.phase !== 'idle' || turn.phase !== 'idle' || A || crt.target === 1) return;
    if (pace.skipWant) { pace.skip = 1; pace.skipWant = 0; }
    if (pace.want && Math.abs(pace.want - resScale) > 0.001) { resScale = pace.want; resizeDue = true; }
    pace.want = 0; pace.settle = 14; pace.buf.length = 0;
  }
  function paceFrame(ms) {                              // one frame's time, as it was
    if (PLATE) return;                                  // (the Sidebar) its picture is set once, at its best, and never changes size under the player
    if (ms > 250) return;                               // a pause (the page was away): not a frame
    if (pace.vs) { pace.n++; if (ms > pace.vs * (pace.skip + 1) * 1.35) pace.late++; }
    if (pace.frozen || pace.want) return;
    if (pace.settle > 0) { pace.settle--; return; }
    pace.buf.push(ms);
    if (pace.buf.length < (pace.descending ? 24 : 36)) return;
    const b = pace.buf.slice().sort((x, y) => x - y); pace.buf.length = 0;
    const mean = b.reduce((x, y) => x + y, 0) / b.length;
    if (!pace.vs) { const q = b[Math.floor(b.length * 0.2)]; pace.vs = q < 9.6 ? 8.33 : q < 13 ? 11.11 : 16.67; }   // the screen's own rate, from its quicker frames
    const budget = pace.vs * (pace.skip + 1), late = b.filter((x) => x > budget * 1.35).length / b.length;
    const bad = mean > budget * 1.12 || late > 0.18;
    if (pace.upFrom) {                                  // the step up on trial: kept if it holds, else back for good
      if (bad) { pace.top = resScale; setRes(pace.upFrom); }
      pace.upFrom = 0; if (!bad) keepRes();
      return;
    }
    if (!bad) { if (pace.descending) { pace.descending = false; keepRes(); } if (pace.cap) { pace.cap = 0; keepRes(); } return; }
    if (!pace.descending && pace.cap && Math.abs(mean - pace.cap) < pace.cap * 0.12) { pace.frozen = true; return; }   // held as it was last time: nothing to try
    if (!pace.descending) { pace.descending = true; pace.from = resScale; pace.mean0 = mean; }
    if (pace.vs < 12 && !pace.skip && resScale <= pace.from * RES_STEP + 0.001) {   // a fast screen, one step down already: every other frame, at the size it began with
      pace.skipWant = 1; pace.descending = false; setRes(pace.from); keepRes(); return;   // (taken up with the size, at the ottoman)
    }
    if (resScale > RES_FLOOR + 0.001) { setRes(Math.max(RES_FLOOR, resScale * RES_STEP)); return; }
    // at the floor and still slow: the smaller picture did not buy a steady rate, so it is not kept. Back to where it
    // began, sharp, and remembered (3.1.3; until then it stayed down whenever it had gained a tenth, still uneven)
    pace.descending = false; pace.frozen = true;
    setRes(pace.from); pace.cap = pace.mean0; pace.capAge = 0;
    keepRes();
  }
  function paceEnd() {                                  // the visit is over (or the app is put away): did it hold?
    if (pace.n < 600) return;
    pace.ok = pace.late / pace.n < 0.03 ? pace.ok + 1 : 0; pace.n = 0; pace.late = 0;
    keepRes();
  }
  // The frame moves when the browser's bars do, with no resize of the window. A new size is taken up at the start
  // of the next frame (see resizeDue); a new place only needs measuring.
  const frameWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const w = box.w, h = box.h;
    measure();
    if (box.w !== w || box.h !== h) resizeDue = true;
  }) : null;
  if (frameWatch) frameWatch.observe(canvas);

  /* ───────────────────────── touch ───────────────────────── */
  // The room opens looking down at the ottoman, where the puzzles rest. A tap on one picks it up: it floats
  // into the light, the camera drops to face it and the rings appear.
  //
  // The rings make a grid laid out like the puzzle's face: three by three, or two by two for the 2×2. A swipe
  // sideways turns the horizontal layer of the row it starts in; a swipe up or down turns the vertical slice of
  // the column it starts in. Rows and columns run edge to edge, so a swipe can start far from any ring, and its
  // first few pixels say which of the two it is.
  //
  // A turn follows the finger, keeps its momentum when let go, slows on friction, and once it has lost its force
  // it stamps onto the nearest quarter turn (an underdamped spring, so it lands with a small click). How many
  // quarters a flick travels is up to the physics. Swiping the puzzle itself flips the whole thing the same way,
  // about its own axis: a sideways swipe turns it about its vertical axis, an up or down swipe about its horizontal
  // one (the first few pixels decide which, and the other direction only gives it a small wobble that springs
  // back). It follows the finger, coasts, and stamps onto the next quarter turn, so it always lands square to the
  // rings with a clear layer to turn; the camera leans a little into the flip. Holding it still opens it; when
  // the hold completes it scrambles (or solves) in one go and closes again; dragging away before that cancels.
  // A tap on one of its faces turns that face to the front, square to the rings, ready to be played; two taps, on it
  // or anywhere off the grid of rings, flip it round. A tap on the grid and, right after it, a slide turns two layers
  // as one: the row or column under the finger and the middle one.
  // A long swipe straight down on it puts it back on the ottoman, and the camera rises to choose again.
  const Q = Math.PI / 2, TURN_PX = 105 / 0.95, AIM_PX = 12, FRICTION = 2.6, SNAP_VEL = 2.2, STIFF = 260, DAMP = 2 * Math.sqrt(260) * 0.6, HOLD = 0.8;
  // (TURN_PX and SPIN_K: 5% less turn for the same slide, and so for the same fling, than they were before 1.4.4:
  // a flip was too easy to overshoot)
  const SPIN_K = 0.0105 * 0.95, SPIN_FRICTION = 2.6, SPIN_SNAP_VEL = 2.0, SPIN_STIFF = 170, SPIN_DAMP = 2 * Math.sqrt(170) * 0.6, SWIPE_PX = 9, SWIPE_T = 0.25;
  // The controls (Cube OS, 2.5.0; their scale since 3.1.2): sensitivity, turn force and momentum, each 0 to 100%. The
  // feel as tuned is sensitivity 30%, momentum 50%, turn force 70%, so each has room both ways and goes far enough to
  // be felt (from 2.5.0 to 3.1.1 each was 30% as tuned, and its whole range only halved or doubled it).
  //   sensitivity: how far a slide turns (a flip and a clack alike), 0.4× at 0% to 3× at 100%.
  //   turn force: the speed a release carries, 0.1× at 0% (a flick next to nothing) to 1.8× at 100%.
  //   momentum: how long a fling keeps going (friction, divided), 3× as long at 100%. Under 50% it also caps how far a
  //   fling may carry past where the finger left it (reach, in flips or quarters: 1 under 10%, one more every 10%), and
  //   the snap onto a flip grows firmer (snapK, 2.5× as stiff at 0%, and hardly bouncing) and takes less of the fling's
  //   speed into it. At 0% there is no coasting at all: let go, and it snaps, at most one flip on, however hard the flick.
  //   noRoll (Disable Roll, 3.3.1): a slide up or down right of the line tips the puzzle as one left of it does, instead
  //   of rolling it about its front face (see inRightBand). Off as tuned.
  // Kept for the player (3.3.9, prefs.js): these controls and the audio (further down), in the browser's storage and,
  // where there is a server to set it (opts.prefs), in a cookie as well, for the day the browser empties the storage.
  // The labs keep theirs too, each in its own storage. (The scale before 3.1.2 kept its own key, left behind.)
  const prefs = makePrefs((!LAB && opts && opts.prefs) || '');
  const CTL_BASE = { sens: 30, force: 70, mom: 50, noRoll: false, pro: false };   // pro: Super Pro 2x Dots (below; off until switched on)
  const ctl = { ...CTL_BASE };
  { const k = prefs.kept.ctl; if (k) { for (const n of ['sens', 'force', 'mom']) if (Number.isFinite(k[n])) ctl[n] = Math.max(0, Math.min(100, k[n])); if (typeof k.noRoll === 'boolean') ctl.noRoll = k.noRoll; if (typeof k.pro === 'boolean') ctl.pro = k.pro; } }
  const ramp = (v, at, lo, hi) => (v <= at ? lo + (1 - lo) * v / at : 1 + (hi - 1) * (v - at) / (100 - at));   // lo at 0%, 1 at the tuned value, hi at 100%
  let kSens = 1, kForce = 1, kMom = 1, snapK = 1, snapZ = 0.6, reach = Infinity, snapW = Infinity;
  function applyCtl() {
    kSens = ramp(ctl.sens, CTL_BASE.sens, 0.4, 3);
    kForce = ramp(ctl.force, CTL_BASE.force, 0.1, 1.8);
    kMom = ramp(ctl.mom, CTL_BASE.mom, 0.08, 3);
    const low = Math.max(0, 1 - ctl.mom / CTL_BASE.mom);   // 0 from the tuned momentum up, 1 at none
    snapK = 1 + 1.5 * low; snapZ = 0.6 + 0.3 * low;        // the snap's stiffness (a factor) and its damping ratio
    reach = low > 0 ? 1 + Math.floor(ctl.mom / 10) : Infinity;
    snapW = low > 0 ? 3 + 9 * (1 - low) : Infinity;        // the most speed (rad/s) a release takes into a snap
  }
  applyCtl();
  // Where a release may land at most, by the momentum's reach: the next step on from where the finger let go, in the
  // way it was going, and reach − 1 whole flips (or quarters, or the Square-1's halves) beyond it.
  function reachLimit(ang, dir, step, whole) {
    if (!Number.isFinite(reach) || !dir) return dir > 0 ? Infinity : -Infinity;
    const next = (dir > 0 ? Math.floor(ang / step + 1e-6) + 1 : Math.ceil(ang / step - 1e-6) - 1) * step;
    return next + dir * (reach - 1) * whole;
  }
  const capTo = (target, limit, dir) => (dir > 0 ? Math.min(target, limit) : dir < 0 ? Math.max(target, limit) : target);
  const capW = (w) => (Math.abs(w) > snapW ? Math.sign(w) * snapW : w);
  // Which way a slide goes is read once it has gone this far (LOCK_PX for the whole puzzle; AIM_PX for a ring), from
  // where it started, and split by the two diagonals, an X: within 45 degrees of level it is sideways, within 45 of
  // upright it is up or down, so a slide that drifts half diagonal still goes the way it mostly goes. LOCK_PX is where a
  // touch stops being a tap (SWIPE_PX), so there is no stretch in between that is neither (2.1.1).
  const LOCK_PX = SWIPE_PX;
  const sideways = (mx, my) => Math.abs(mx) >= Math.abs(my);
  // Where a turn that is let go lands: the quarter nearest to where it is headed; but one taken more than COMMIT of
  // the way past the quarter it started from, and not on its way back, goes on to the next, so a short slide that
  // clearly meant to turn does turn.
  // The whole puzzle commits sooner, at a fifth (SPIN_COMMIT, about 31 px of slide; 2.1.2), than a ring's turn does.
  const COMMIT = 0.3, SPIN_COMMIT = 0.2;
  function landing(ang, vel, from, step = Q, commit = COMMIT) {   // step: a quarter, or what a puzzle's own turns go by (the Square-1's)
    let n = Math.round((ang + vel * 0.12) / step);
    const off = ang - from * step;
    if (n === from && Math.abs(off) >= commit * step && vel * off >= 0) n = from + Math.sign(off);
    return n * step;
  }
  // The finger's speed as it lifts, in pixels a second along x (k 1) or y (k 2): read from its last moments by the
  // events' own times, not by when the page got round to them (a slow frame delays that, and a flick read that way
  // seems to have stopped), over 60 ms where it has them; none if it rested 80 ms before lifting.
  function fingerSpeed(k) {
    const s = ptr.trail, n = s.length;
    if (n < 2) return 0;
    const last = s[n - 1];
    if (last[0] - s[n - 2][0] > 80) return 0;
    let j = n - 2;
    while (j > 0 && last[0] - s[j][0] < 60 && s[j][0] - s[j - 1][0] < 50) j--;
    const dt = (last[0] - s[j][0]) / 1000;
    return dt > 0.008 ? (last[k] - s[j][k]) / dt : 0;
  }
  const WOB_K = 0.3, WOB_MAX = 0.16, WOB_STIFF = 140, WOB_DAMP = 2 * Math.sqrt(140) * 0.55;
  const dots = Array.from(host.querySelectorAll('.dot')).map((el) => ({ el, r: +el.dataset.r, c: +el.dataset.c }));
  const puzzlesHave4 = SPOTS.some((sp) => KINDS[sp.key] && KINDS[sp.key].n === 4);
  const line = (kind, i) => ({ pos: kind === 'layer' ? 1 - i : i - 1, dots: dots.filter((d) => (kind === 'layer' ? d.r : d.c) === i) });
  const RINGS = { layer: [0, 1, 2].map((i) => line('layer', i)), slice: [0, 1, 2].map((i) => line('slice', i)) };   // rows top to bottom, columns left to right
  // the 4×4's grid (the Sidebar lab): sixteen rings, four rows and four columns, a layer each (-3, -1, 1, 3)
  const dots4 = [];
  if (puzzlesHave4) {
    const pad = host.querySelector('.pad') || host;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const el = document.createElement('span'); el.className = 'dot d4'; el.dataset.r = r; el.dataset.c = c; pad.append(el); dots4.push({ el, r, c }); }
  }
  const RINGS4 = { layer: [0, 1, 2, 3].map((i) => ({ pos: 3 - 2 * i, dots: dots4.filter((d) => d.r === i) })), slice: [0, 1, 2, 3].map((i) => ({ pos: 2 * i - 3, dots: dots4.filter((d) => d.c === i) })) };
  // Super Pro 2x Dots (3.5.5, tried in eva01 as Super Pro Double Dots; Marcos, 2 Dec: "We shift slightly (not centered) the cube so we can see better two
  // faces. And now below there's no cube swiping, the dots now skew a little (in position, not shape); we move them to
  // the left and we add a whole new set on the right, now we can control two faces at the same time! (Super Pro doesn't
  // work for the 4x4)"). A switch in Controls. On, the puzzle in hand turns further, to about 40 degrees, its front and
  // its right side both well in view; the grid moves to the left, under the front, and leans with it, and a second grid
  // stands on the right, under the right side, leaning the other way. A row of either turns its level layer, as ever
  // (the same layer for both grids' rows at one height, and both light); a column turns the layer standing along that
  // side: on the left, as the grid always has; on the right, the front, the middle or the back, which nothing else turns.
  // Below the cube everything is the dots': a touch there takes the nearest one, never the whole puzzle. The 4×4 too,
  // on trial (its grids of sixteen). Not the Square-1 (one cut only) or Master Mode's cube (taught with the one grid).
  // The Crazy 3×3 gives up its dial under it: the right grid turns its front.
  const dotsR = [];
  if (PRO) {
    const pad = host.querySelector('.pad') || host;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const el = document.createElement('span'); el.className = 'dot dr'; el.dataset.r = r; el.dataset.c = c; pad.append(el); dotsR.push({ el, r, c }); }
  }
  const RINGS_R = { layer: [0, 1, 2].map((i) => ({ pos: 1 - i, dots: dotsR.filter((d) => d.r === i) })), slice: [0, 1, 2].map((i) => ({ pos: i - 1, dots: dotsR.filter((d) => d.c === i) })) };
  // and the 4×4's second grid (Marcos, 2 Dec: "Let's try it for 4x4 to see if it's usable"): sixteen more, the same way
  const dots4R = [];
  if (PRO && puzzlesHave4) {
    const pad = host.querySelector('.pad') || host;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const el = document.createElement('span'); el.className = 'dot d4 d4r'; el.dataset.r = r; el.dataset.c = c; pad.append(el); dots4R.push({ el, r, c }); }
  }
  const RINGS4_R = { layer: [0, 1, 2, 3].map((i) => ({ pos: 3 - 2 * i, dots: dots4R.filter((d) => d.r === i) })), slice: [0, 1, 2, 3].map((i) => ({ pos: 2 * i - 3, dots: dots4R.filter((d) => d.c === i) })) };
  RINGS.twin = RINGS_R; RINGS_R.twin = RINGS; RINGS4.twin = RINGS4_R; RINGS4_R.twin = RINGS4;   // (each grid's other half under Super Pro)
  for (const G of [RINGS, RINGS4, RINGS_R, RINGS4_R]) for (const q of G.layer.concat(G.slice)) q.grid = G;   // (each ring knows its grid: a wide turn takes its neighbour from the same one)
  const proOn = (P) => PRO && ctl.pro && !!P && !P.sq1 && !P.skewb;   // (the Skewb keeps its four corners: one grid)
  let proMoving = 0;
  function proSync() {                                  // Controls saved: the grids (sliding, if it changes in hand) and, eased, the pose
    const on = proOn(A);
    if (A && on !== host.classList.contains('pro')) { host.classList.add('pro-moving'); clearTimeout(proMoving); proMoving = setTimeout(() => host.classList.remove('pro-moving'), 600); }
    host.classList.toggle('pro', on); if (A && A.tiltOwn) A.tiltGoal = on ? A.tiltPro : A.tiltOwn;
  }
  // The Crazy 3×3's dial (the Sidebar lab): a ring round the middle one of the grid, between it and the eight round it.
  // A slide along it turns the face toward the viewer, the one whose circle shows, as a dial turns: the face follows
  // the finger round and lands on a quarter. A slide across it is still the row's or the column's.
  const dialEl = document.createElement('span'); dialEl.className = 'dial'; dialEl.setAttribute('aria-hidden', 'true');
  (host.querySelector('.pad') || host).append(dialEl);
  let A = null, lastA = null;                           // the puzzle in hand, and the last one that was
  const view = { v: 0, vel: 0, target: 0 };             // 0: looking down at the ottoman to choose; 1: facing the puzzle in hand
  const SELECT = { cam: V3(0, 1.52, 0.52), tgt: V3(REST_AT.x, 0.44, REST_AT.z) };   // over the rug, looking down at the puzzles on the ottoman
  SELECT.cam.sub(SELECT.tgt).multiplyScalar(CAM_IN).add(SELECT.tgt);     // in, a little less than the puzzles are smaller: see REST
  const ptr = { id: null, mode: '', x: 0, y: 0, x0: 0, y0: 0, t0: 0, tPrev: 0, v: 0, aim: null, hit: null, armed: false, wide: false, trail: [], grip: SPIN_K, scroll: null, right: false, pull: false, pullV: 0 };
  const bob = { off: V3(), vel: V3() };
  // RUSH MODE's title (or PAUSE) under a finger: the cube in hand goes with it, slower, as what stands farther back
  // does (Marcos, 6 Dec: "Sliding down title screen should do it in a parallax manner with the cube the polygon the
  // the title"): the letters with the finger, the starburst behind them slower (rush-ui.js), the cube slower still.
  // In pixels on the frame, on a spring; P, the cube it is on (kept while it springs back, after it is put down)
  const SLIDE_CUBE = 0.35;
  const slide = { P: null, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, off: V3() };
  const turn = { phase: 'idle', ring: null, rings: [], kind: '', axis: 0, side: 0, sides: [], sgn: 1, ang: 0, vel: 0, target: 0, notch: 0, parts: [], q: new T.Quaternion(), rec: null };
  const hold = { on: false, t: 0, fired: false, remix: false };   // remix: a hold that solved a mixed puzzle, kept on toward REMIX
  // A hold on a mixed puzzle solves it (HOLD). Kept on long after that, to REMIX from the touch, it mixes it again
  // instead, wherever the solve has got to, and the puzzle ends READY, as after a mix (2.6.8). The growl that came
  // with the first hold comes back a moment after the solve sets off and fills toward it.
  const REMIX = 2.0;
  const seq = { running: false, P: null, auto: null };   // auto: a puzzle just picked, to be mixed up once it is in front
  const vT = V3(), camUp = V3(), camRight = V3(), axW = V3(), scr = V3();
  // The whole puzzle's flip, kept in the frame its tilt sits in. base is the square pose it starts from; a flip
  // turns it by ang about one axis of that frame (x for up/down, y for sideways), with w its angular speed, and
  // wob is the small give about the other axis. q is the result. A face tap instead springs q straight to a
  // pose (qsnap), with vel its angular velocity.
  const X_AX = V3(1, 0, 0), Y_AX = V3(0, 1, 0), Z_ROLL = V3(0, 0, -1);   // Z_ROLL: about the front face, the right side going down
  const rot = { phase: 'idle', q: new T.Quaternion(), base: new T.Quaternion(), axis: Y_AX, other: X_AX, ang: 0, w: 0, from: 0, target: 0, notch: 0, wob: 0, wobV: 0, vel: V3(), qTarget: new T.Quaternion(), caught: false, uneven: false, rec: null, recCaught: false };
  // Telemetry (2.4.9): every gesture on a puzzle as one small record, so that where a flip or a clack goes wrong can
  // be found from the players' own hands. Nothing about who plays: a random name for the install, kept on the phone,
  // and one for this visit; no initials, no address. The records gather on the phone and go to the app's telemetry
  // route (telemetry/route.ts) in batches: every 50, and whenever the app is left. What fails to go waits on the phone
  // for the next time, 200 at most. A record: k what it was (flip, clack, dial, put, tap, refuse, lost, pick, solve),
  // o how it ended (ok: it turned; back: it sprang back; square: a caught flip squared; caught: cut by the next one),
  // p the puzzle, m how the touch began, x y where (0 to 1 across the view), dx dy how far (px), ms how long, a how far
  // it had turned on release (in quarters), v the finger's speed, s 1 if it was flung on, c 1 if it caught one in
  // flight, t when (ms into the visit). The labs and the artifacts send nothing.
  const TM = (!LAB && opts && opts.telemetry) || '', TM_Q = 'axis-cube-tm', TM_ID = 'axis-cube-tm-id', TM_MAX = 200, TM_EVERY = 50;
  const tmRand = () => { const b = new Uint8Array(10); crypto.getRandomValues(b); return Array.from(b, (x) => (x % 36).toString(36)).join(''); };
  const tm = { id: '', sid: '', q: [], t0: performance.now(), f: [0, 1, 2].map(() => [0, 0, 0, 0, 0, 0, 0]), boot: 0, booted: false, nav: 0 };   // f: the frames (see tmFrame)
  if (TM) {
    tm.sid = tmRand();
    try {
      tm.id = localStorage.getItem(TM_ID) || '';
      if (!tm.id) { tm.id = tmRand(); localStorage.setItem(TM_ID, tm.id); }
      const kept = JSON.parse(localStorage.getItem(TM_Q) || '[]');
      if (Array.isArray(kept)) tm.q = kept.slice(-TM_MAX);
    } catch { tm.id = tm.id || tmRand(); }
  }
  const tmOS = OS_KIND;
  const tmKeep = () => { try { localStorage.setItem(TM_Q, JSON.stringify(tm.q)); } catch { /* for this visit */ } };
  const tmBack = (r) => { tm.q = r.concat(tm.q).slice(-TM_MAX); tmKeep(); };
  // The frames, for how smoothly it runs on each phone: counted apart while choosing on the ottoman (0), with a puzzle
  // in hand and still (1), and while a flip or a clack is moving (2). Each: how many, their time in all, how many took
  // over 20 ms (one missed at 60 a second), over 34 (two) and over 50, the longest, and how many came under 12 ms (a
  // screen faster than 60). Sent with each batch, with the resolution's scale; the time to the first frame, once.
  function tmFrame(ms, which) {
    const b = tm.f[which];
    b[0]++; b[1] += ms; if (ms > 20) b[2]++; if (ms > 34) b[3]++; if (ms > 50) b[4]++; if (ms > b[5]) b[5] = ms; if (ms < 12) b[6]++;
  }
  function tmSend(leaving) {                           // a batch out: by beacon as the page goes (it outlives the page), else by fetch
    const frames = tm.f[0][0] + tm.f[1][0] + tm.f[2][0];
    if (!TM || (!tm.q.length && frames < 600)) return;
    const r = tm.q.splice(0, leaving ? TM_MAX : TM_EVERY);
    const f = tm.f.map((b) => b.map(Math.round)); tm.f.forEach((b) => b.fill(0));
    const boot = tm.booted ? 0 : tm.boot; if (boot) tm.booted = true;
    const body = JSON.stringify({
      f, rs: Math.round(resScale * 100) / 100, boot, nav: boot ? tm.nav : 0, hz: pace.vs ? Math.round(1000 / pace.vs) : 0, sk: pace.skip,
      id: tm.id, sid: tm.sid, v: (opts && opts.version) || '', os: tmOS, w: innerWidth, h: innerHeight, dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
      pwa: !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone), c: [ctl.sens, ctl.force, ctl.mom], r,
    });
    let sent = false;
    if (leaving && navigator.sendBeacon) { try { sent = navigator.sendBeacon(TM, body); } catch { sent = false; } }
    if (!sent) fetch(TM, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).then((res) => { if (!res.ok && res.status !== 400 && res.status !== 413) tmBack(r); }).catch(() => tmBack(r));
    tmKeep();
  }
  function tmNote(rec) {
    if (!TM) return;
    rec.t = Math.round(performance.now() - tm.t0);
    tm.q.push(rec);
    if (tm.q.length > TM_MAX) tm.q.splice(0, tm.q.length - TM_MAX);
    if (tm.q.length >= TM_EVERY) tmSend(false); else if (tm.q.length % 10 === 0) tmKeep();
  }
  function tmGesture(k, e) {                           // what every gesture's record begins with
    const t0 = ptr.trail.length ? ptr.trail[0][0] : e.timeStamp;
    return { k, p: A ? A.key : '', m: ptr.from || '', x: +((ptr.x0 - box.x) / box.w).toFixed(3), y: +((ptr.y0 - box.y) / box.h).toFixed(3), dx: Math.round(ptr.x - ptr.x0), dy: Math.round(ptr.y - ptr.y0), ms: Math.round(e.timeStamp - t0) };
  }
  function tmBug() {                                   // a bug reported (the bee): marked in this visit, and sent now with what came before it
    if (!TM) return;
    tmNote({ k: 'bug', p: A ? A.key : '' });
    tmSend(true);
  }
  function tmLanded(o) { if (rot.rec) { rot.rec.o = o; rot.rec.q = Math.round(rot.target / Q); tmNote(rot.rec); rot.rec = null; } }
  function tmTurned(o, cut) { if (turn.rec) { turn.rec.o = o; if (cut) turn.rec.cut = 1; tmNote(turn.rec); turn.rec = null; } }
  if (TM && tm.q.length) setTimeout(() => tmSend(false), 6000);   // what last time could not send
  onReveal = () => { if (!tm.boot) { tm.boot = Math.round(performance.now() - t0); tm.nav = Math.round(performance.now()); } };   // from the scene's start, and from the page's
  const qa = new T.Quaternion(), qw = new T.Quaternion();
  const dq = new T.Quaternion(), qe = new T.Quaternion(), eV = V3();
  const POSES = (function () {                          // the 24 ways a mechanism sits square to the screen
    const gens = [new T.Quaternion().setFromAxisAngle(V3(1, 0, 0), Q), new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), Q)], out = [new T.Quaternion()];
    for (let i = 0; i < out.length; i++) for (const g of gens) { const q = g.clone().multiply(out[i]); if (!out.some((o) => Math.abs(o.dot(q)) > 0.999)) out.push(q); }
    return out;
  })();
  const kick = { yaw: 0, pitch: 0 };                    // the camera leaning into a face tap's turn (a swipe leaves it still)
  // Putting it down is deliberate: a pull straight down (within about 20° of vertical) that travels a third of the
  // screen. The first stretch is free, so an ordinary downward spin never starts it; after that the puzzle stops
  // spinning with the finger and sinks toward the ottoman instead, and past the mark, letting go puts it down.
  const DOCK = { lean: 0.38, dead: () => Math.max(80, 0.12 * box.h), arm: () => Math.max(230, 0.34 * box.h) };

  function recoil(k) { if (A) { vT.copy(A.group.position).sub(camera.position).normalize(); bob.vel.addScaledVector(vT, k); } }
  function turnBy(v, h) {                               // advance q by the angular velocity v over h seconds (the face tap's spring)
    const w = v.length();
    if (w * h > 1e-7) rot.q.premultiply(dq.setFromAxisAngle(eV.copy(v).multiplyScalar(1 / w), w * h)).normalize();
  }
  function nearestPose(q) {
    let best = POSES[0], bd = -1;
    for (const p of POSES) { const d = Math.abs(p.dot(q)); if (d > bd) { bd = d; best = p; } }
    return best;
  }
  function composeRot() { rot.q.copy(qw.setFromAxisAngle(rot.other, rot.wob)).multiply(qa.setFromAxisAngle(rot.axis, rot.ang)).multiply(rot.base); }
  // Caught in flight (still spinning, or still settling on its quarter, which takes about half a second): the finger
  // takes it over, and which way it now goes is read again (lockFlip). The same way, it carries on the same flip; another
  // way, a new flip starts from wherever the last one is. (Until 2.1.3 a catch kept the old way, so a slide another way,
  // soon after a flip, only gave the puzzle its little give across the flip and let it spring back: a flip that failed.)
  function beginFlip() {
    rot.recCaught = rot.phase === 'spin' || rot.phase === 'snap';
    if (rot.rec) tmLanded('caught');                    // the last one had not landed yet: the new one cut it
    if (rot.phase === 'spin' || rot.phase === 'snap') { rot.phase = 'drag'; rot.locked = false; rot.caught = true; rot.from = Math.round(rot.ang / Q); return false; }
    rot.caught = false; rot.limit = undefined; rot.dir = 0;
    rot.base.copy(nearestPose(rot.q)); rot.ang = 0; rot.w = 0; rot.from = 0; rot.notch = 0; rot.wob = 0; rot.wobV = 0; rot.vel.set(0, 0, 0);
    rot.phase = 'drag'; rot.locked = false; composeRot();
    return true;
  }
  // which way a slide on the puzzle turns it: across, about the upright; up or down, over toward or away from the eye;
  // but up or down from its right face, about the front face, that face going down (or up) the way the finger goes
  function lockFlip(sideways, right) {
    const axis = sideways ? Y_AX : right ? Z_ROLL : X_AX;
    if (rot.caught && axis !== rot.axis) {              // caught in flight, now going another way: the flip in flight stays where it is,
      rot.base.copy(rot.q); rot.ang = 0; rot.w = 0; rot.from = 0; rot.notch = 0; rot.wob = 0; rot.wobV = 0;   // folded in, and the new one turns from there
      rot.uneven = true;                                // off its square: the landing springs it the rest of the way
    }
    rot.caught = false;
    rot.axis = axis; rot.other = sideways || right ? X_AX : Y_AX; rot.locked = true;
  }
  function startSpinSnap() {
    const half = !!(A && A.sq1), step = half ? Math.PI : Q;   // the Square-1 by halves, so its cut stays upright
    const t = half ? landing(rot.ang, rot.w, 0, Math.PI, SPIN_COMMIT) : landing(rot.ang, rot.w, rot.from, Q, SPIN_COMMIT);
    rot.target = rot.limit !== undefined ? capTo(t, rot.limit, rot.dir) : t;   // no further than the momentum lets it (3.1.2)
    rot.w = capW(rot.w); rot.phase = 'snap';
  }
  // A flip let go: where it may go at most (rot.limit, by the momentum's reach), then on its spin or straight to its snap.
  // With no momentum it never spins.
  function releaseFlip() {
    const step = A && A.sq1 ? Math.PI : Q;
    rot.dir = Math.sign(rot.w) || 0; rot.limit = reachLimit(rot.ang, rot.dir, step, step);
    if (Math.abs(rot.w) > SPIN_SNAP_VEL && ctl.mom > 0) rot.phase = 'spin'; else startSpinSnap();
  }
  function landFlip() {
    const to = nearestPose(qa.setFromAxisAngle(rot.axis, rot.target).multiply(rot.base));
    if (rot.uneven) {                                   // begun from a flip caught in flight: square it on a spring, as a face tap does
      tmLanded('square');
      rot.uneven = false; composeRot(); rot.base.copy(rot.q); rot.qTarget.copy(to); rot.ang = 0; rot.w = 0; rot.wob = 0; rot.wobV = 0; rot.vel.set(0, 0, 0); rot.phase = 'qsnap';
      return;
    }
    tmLanded(Math.abs(rot.target) > 1e-3 ? 'ok' : 'back');
    rot.base.copy(to);
    if (Math.abs(rot.target) > 1e-3) moved();           // it turned (not only sprang back)
    rot.ang = 0; rot.w = 0; rot.phase = 'idle'; composeRot();
    haptic.select(); recoil(0.22); sound.flip();
    if (A && A.master) rushHook.flipped();
  }
  // The whole puzzle turned: a clock that was paused (a tap on it, the puzzle put down, the app left) goes on. Before
  // the first turn of a layer it does not start the clock: only a layer does (startClock, in finishTurn).
  function moved() { if (A && runOf(A).state === 'paused') startClock(A); }
  function updateSpin(dt) {
    if (rot.phase === 'qsnap') {                        // a face tap: spring the whole orientation to the chosen pose
      const steps = Math.ceil(dt / 0.008), h = dt / steps;
      let err = 0;
      for (let k = 0; k < steps; k++) {
        qe.copy(rot.qTarget).multiply(dq.copy(rot.q).invert());
        if (qe.w < 0) qe.set(-qe.x, -qe.y, -qe.z, -qe.w);
        const sn = Math.hypot(qe.x, qe.y, qe.z); err = 2 * Math.atan2(sn, qe.w);
        if (sn > 1e-7) eV.set(qe.x, qe.y, qe.z).multiplyScalar(err / sn); else eV.set(0, 0, 0);
        rot.vel.addScaledVector(eV, SPIN_STIFF * 0.7 * h).addScaledVector(rot.vel, -SPIN_DAMP * 0.84 * h);
        turnBy(rot.vel, h);
      }
      if (err < 0.004 && rot.vel.length() < 0.06) {
        rot.q.copy(rot.qTarget); rot.base.copy(rot.qTarget); rot.vel.set(0, 0, 0); rot.phase = 'idle'; moved();
        haptic.select(); recoil(0.22); sound.flip();
        if (A && A.master) rushHook.flipped();
      }
      return;
    }
    if (rot.phase === 'auto') {                         // a flip made for the player (Master Mode's teacher): eased, in its own time
      rot.auto.t = Math.min(1, rot.auto.t + dt / rot.auto.dur); rot.ang = rot.target * ease(rot.auto.t); composeRot();
      if (rot.auto.t >= 1) landFlip();
      return;
    }
    if (rot.phase === 'idle') return;
    if (rot.phase === 'drag') rot.w *= Math.exp(-8 * dt);                       // the estimate fades if the finger rests
    else if (rot.phase === 'spin') {
      rot.ang += rot.w * dt; rot.w *= Math.exp(-SPIN_FRICTION / kMom * dt);
      const past = rot.limit !== undefined && rot.dir && (rot.ang - rot.limit) * rot.dir >= 0;   // as far as the momentum lets it: it snaps there
      if (past) rot.ang = rot.limit;                    // never past it, however long the frame
      if (Math.abs(rot.w) < SPIN_SNAP_VEL || past) startSpinSnap();
    } else if (rot.phase === 'snap') {
      const steps = Math.ceil(dt / 0.008), h = dt / steps, kS = SPIN_STIFF * snapK, kD = 2 * Math.sqrt(kS) * snapZ;
      for (let k = 0; k < steps; k++) { rot.w += (-kS * (rot.ang - rot.target) - kD * rot.w) * h; rot.ang += rot.w * h; }
    }
    if (rot.phase !== 'drag' && rot.phase !== 'happy') {   // the wobble springs back once the finger is off (the happy one is its own)
      const steps = Math.ceil(dt / 0.008), h = dt / steps;
      for (let k = 0; k < steps; k++) { rot.wobV += (-WOB_STIFF * rot.wob - WOB_DAMP * rot.wobV) * h; rot.wob += rot.wobV * h; }
    }
    const notch = Math.round(rot.ang / Q);                // a tick at every quarter it passes
    if (notch !== rot.notch) { rot.notch = notch; if (rot.phase === 'spin') { haptic.select(); sound.tick(); } }
    if (rot.phase === 'snap' && Math.abs(rot.ang - rot.target) < 0.002 && Math.abs(rot.w) < 0.05 && Math.abs(rot.wob) < 0.002) { landFlip(); return; }
    composeRot();
  }

  function onScreen(P) {                                // a puzzle's centre and radius in CSS pixels, where a touch would report them
    scr.copy(P.group.position).project(camera);
    const cx = box.x + (scr.x + 1) / 2 * box.w, cy = box.y + (1 - scr.y) / 2 * box.h;
    vT.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(P.group.scale.x * 1.7).add(P.group.position).project(camera);
    return { x: cx, y: cy, r: Math.max(40, Math.abs(box.x + (vT.x + 1) / 2 * box.w - cx)) };
  }
  // A puzzle on the couch held down: its name over it, in Cube OS, until the finger lifts (and then it stays where it
  // is: the hold was to read, not to choose). A tap still takes it up.
  const NAMES = { master: 'Rush Mode', cube2: '2x2', cube3: '3x3', axis: 'Axis Cube', ghost: 'Ghost Cube', crazy: 'Crazy 3x3', sq1: 'Square-1', cube4: '4x4', puppet: 'Puppet Cube', mirror: 'Mirror Cube', skewb: 'Skewb' };
  const tipEl = document.createElement('div'); tipEl.className = 'cube-tip'; tipEl.setAttribute('role', 'tooltip'); host.append(tipEl);
  let tipTimer = 0;
  function showTip(P) {
    const c = onScreen(P), hb = host.getBoundingClientRect();
    tipEl.textContent = tr(NAMES[P.key] || P.key);
    const w = tipEl.offsetWidth, x = Math.min(Math.max(c.x - hb.left, w / 2 + 10), hb.width - w / 2 - 10);
    tipEl.style.left = x + 'px'; tipEl.style.top = Math.max(c.y - c.r - hb.top - 6, tipEl.offsetHeight + 10) + 'px';
    tipEl.classList.add('on'); haptic.select();
  }
  function hideTip() { clearTimeout(tipTimer); tipTimer = 0; tipEl.classList.remove('on'); }
  function pickAt(x, y) {                               // the resting puzzle under a tap
    let best = null, bd = Infinity;
    for (const P of puzzles) { if (P.away || P.fall) continue; const c = onScreen(P), d = Math.hypot(x - c.x, y - c.y); if (d < c.r * 1.15 && d < bd) { bd = d; best = P; } }
    return best;
  }
  function aimAt(x, y) {                                // the row and the column a touch falls in, and the ring where they cross
    const out = { layer: null, slice: null, dot: null };
    if (!A) return out;
    if (proOn(A)) return aimPro(x, y, out);
    const at = (d) => { const b = d.el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    if (SK_DIA && A.skewb) {                            // the Skewb's diamond: the nearest of its four dots, out to most of the way to the next
      let best = null, bd = Infinity;
      for (const d of dots) { if ((d.r === 1) === (d.c === 1)) continue; const [cx, cy] = at(d), dd = Math.hypot(x - cx, y - cy); if (dd < bd) { bd = dd; best = d; } }
      const [tx, ty] = at(dots.find((d) => d.r === 0 && d.c === 1)), [mx, my] = at(dots.find((d) => d.r === 1 && d.c === 1));
      if (!best || bd > Math.max(36, Math.hypot(tx - mx, ty - my) * 0.8)) return out;
      out.dot = best; out.layer = RINGS.layer.find((q) => q.dots.includes(best)); out.slice = RINGS.slice.find((q) => q.dots.includes(best));
      return out;
    }
    const live = (list, row) => list.filter((r) => A.n >= 3 || r.pos !== 0 || (A.sq1 && row));   // a 2×2 has no middle row or column; the Square-1 has a middle row
    const RG = A.n === 4 ? RINGS4 : RINGS;
    const rows = live(RG.layer, true).map((r) => ({ r, v: at(r.dots[0])[1] })), cols = live(RG.slice, false).map((r) => ({ r, v: at(r.dots[0])[0] }));
    // the grid answers within its rings and a little past the outer ones, by most of the space between two rings;
    // beyond that, a slide turns the whole puzzle
    const reach = Math.max(36, (rows[1].v - rows[0].v) * 0.7);
    if (x < cols[0].v - reach || x > cols[cols.length - 1].v + reach || y < rows[0].v - reach || y > rows[rows.length - 1].v + reach) return out;
    const within = (list, v) => list.find((q, k) => k === list.length - 1 || v < (q.v + list[k + 1].v) / 2).r;
    out.layer = within(rows, y); out.slice = within(cols, x);
    out.dot = out.layer.dots.find((d) => out.slice.dots.indexOf(d) >= 0);
    return out;
  }
  // Super Pro: the nearest ring of the two grids, from a little above their top rows down; above that, the cube's
  function aimPro(x, y, out) {
    let best = null, bd = Infinity, top = Infinity, gap = 0;
    const four = A.n === 4, G0 = four ? RINGS4 : RINGS;
    for (const [G, list] of four ? [[RINGS4, dots4], [RINGS4_R, dots4R]] : [[RINGS, dots], [RINGS_R, dotsR]]) for (const d of list) {
      if (A.n === 2 && (d.r === 1 || d.c === 1)) continue;   // (a 2×2's grids have no middle)
      const b = d.el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      if (d.r === 0) top = Math.min(top, cy); else if (G === G0 && d.c === 0 && !gap) gap = cy - top;
      const dd = Math.hypot(x - cx, y - cy);
      if (dd < bd) { bd = dd; best = { d, G }; }
    }
    if (!best || y < top - Math.max(36, gap * 0.7)) return out;
    out.dot = best.d; out.layer = best.G.layer.find((q) => q.dots.includes(best.d)); out.slice = best.G.slice.find((q) => q.dots.includes(best.d));
    return out;
  }
  // Super Pro: which way is "right" along one of the two sides in view (right: the right one): the horizontal on that
  // side, pointing to the right of the screen (up × its normal), as the camera's right is for the face toward it
  const proN = V3(), proH = V3(), proB = V3(), proA = V3();
  function proRight(right) {
    proB.setFromMatrixColumn(camera.matrixWorld, 2);   // toward the eye
    let upK = 0, ub = -1;
    for (let k = 0; k < 3; k++) { const d = Math.abs(proA.copy(A.axes[k]).applyQuaternion(A.group.quaternion).dot(camUp)); if (d > ub) { ub = d; upK = k; } }
    let px = right ? -Infinity : Infinity, found = false;
    for (let k = 0; k < 3; k++) {
      if (k === upK) continue;
      for (const s of [1, -1]) {
        proA.copy(A.axes[k]).applyQuaternion(A.group.quaternion).multiplyScalar(s);
        if (proA.dot(proB) <= 0) continue;               // a side facing away
        const x = proA.dot(camRight);
        if (right ? x > px : x < px) { px = x; proN.copy(proA); found = true; }
      }
    }
    return found ? proH.crossVectors(camUp, proN).normalize() : camRight;
  }
  const lightOff = () => { for (const G of [RINGS, RINGS_R, RINGS4, RINGS4_R]) for (const q of G.layer) for (const d of q.dots) d.el.classList.remove('on'); };
  function clearAim() { if (ptr.aim) { ptr.aim.dot.el.classList.remove('aim'); ptr.aim = null; } }
  function record(P, axis, side, n) {                   // keep the history short: fold repeated turns of one layer together
    const sim = P.sim, h = sim.history;
    // turns about one axis do not get in each other's way, so the turn folds into the last turns of its own layer even
    // past others of that axis (a wide turn and its undoing leave the history as it was)
    let sum = n, i = h.length - 1;
    const others = [];
    for (; i >= 0 && h[i].axis === axis; i--) { if (h[i].side === side) sum += h[i].dir; else others.unshift(h[i]); }
    h.length = i + 1; h.push(...others);
    const k = ((sum % 4) + 4) % 4;
    if (k === 1 || k === 2) for (let j = 0; j < k; j++) sim.history.push({ axis, side, dir: 1 });
    else if (k === 3) sim.history.push({ axis, side, dir: -1 });
    sim.target = sim.history.length ? 'scrambled' : 'solved'; sim.queue = 0; sim.last = null;
  }
  // wide: a double tap and a slide on the grid turns two layers as one, the row or column under the finger and the
  // middle one (from the middle row or column, the outer one on the finger's side of it: toward is +1 or -1, as a
  // ring's pos). A 2×2 has no middle: it turns the one layer.
  function beginTurn(kind, r, wide, toward, dot, swipe) {
    if (!A || seq.running || rushHook.busy()) return false;
    if (turn.phase !== 'idle' && finishTurn(true)) return 'solved';   // the turn still settling solved it: this slide starts nothing
    camUp.setFromMatrixColumn(camera.matrixWorld, 1); camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    turn.skDir = null;
    if (A.sq1) return beginSq1(kind, r);
    if (A.skewb) return beginSkewb(kind, r, dot, swipe);
    const pro = proOn(A), ref = kind === 'layer' ? camUp : pro ? proRight(r.grid === RINGS_R || r.grid === RINGS4_R) : camRight;   // (Super Pro: a column runs along its own side)
    let axis = 0, bd = 0;
    for (let k = 0; k < 3; k++) { const d = axW.copy(A.axes[k]).applyQuaternion(A.group.quaternion).dot(ref); if (Math.abs(d) > Math.abs(bd)) { bd = d; axis = k; } }
    const sgn = bd < 0 ? -1 : 1;
    const rings = [r];
    if (wide && A.n === 3) rings.push((r.grid || RINGS)[kind].find((q) => q.pos === (r.pos === 0 ? (toward || 1) : 0)));
    if (wide && A.n === 4) rings.push((r.grid || RINGS4)[kind].find((q) => q.pos === (Math.abs(r.pos) === 3 ? Math.sign(r.pos) : -r.pos)));   // the 4×4: an outer layer with the one inside it; a middle one with the other middle one
    const outer = rings.find((q) => q.pos !== 0) || r;    // the turn's own side, its note: the outer layer's
    if (A.puppet && puppetBlocked(A, axis, rings.map((q) => sgn * q.pos))) return 'blocked';   // a block lies across the cut: no, no
    Object.assign(turn, { kind, ring: r, rings, P: A, axis, sgn, side: sgn * outer.pos, sides: rings.map((q) => sgn * q.pos), ang: 0, vel: 0, notch: 0, limit: undefined, dir: 0, phase: 'drag', step: Q, sq: null });
    turn.parts = layerParts(A, axis, turn.sides);
    for (const q of rings) for (const d of q.dots) d.el.classList.add('on');   // the whole row or column lights up (both, for a wide turn)
    if (pro && kind === 'layer') { const O = (r.grid || RINGS).twin; for (const q of rings) { const o = O.layer.find((z) => z.pos === q.pos); if (o) for (const d of o.dots) d.el.classList.add('on'); } }   // (Super Pro: one layer, both grids' rows)
    startClock(A);                                      // the clock goes from the first swipe on the rings, however it ends: flung round to where it began, or let go short
    return true;
  }
  const wrapPi = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);
  // A touch on the dial: on its ring (a slide along it turns the dial, across it the row or column), or clearly
  // inside it (inside: whichever way it slides, it turns the dial). Its middle and size, or null. ox, oy: where the
  // finger holds the ring from (see the aim), so the angle is read from the finger plus that.
  function dialAt(x, y) {
    const mid = dots.find((d) => d.r === 1 && d.c === 1), side = dots.find((d) => d.r === 1 && d.c === 2);
    if (!mid || !side) return null;
    const b = mid.el.getBoundingClientRect(), b2 = side.el.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2, arm = Math.abs(b2.left + b2.width / 2 - cx);
    const d = Math.hypot(x - cx, y - cy), inside = d < arm * 0.5;
    return arm > 0 && (inside || Math.abs(d - arm * 0.62) < arm * 0.2) ? { cx, cy, arm, a: 0, inside, ox: 0, oy: 0 } : null;
  }
  function beginDial() {                                // the face toward the viewer, as a dial
    if (!A || seq.running || rushHook.busy()) return false;
    if (turn.phase !== 'idle' && finishTurn(true)) return 'solved';
    const back = V3().setFromMatrixColumn(camera.matrixWorld, 2);
    let axis = 0, bd = 0;
    for (let k = 0; k < 3; k++) { const d = axW.copy(A.axes[k]).applyQuaternion(A.group.quaternion).dot(back); if (Math.abs(d) > Math.abs(bd)) { bd = d; axis = k; } }
    const sgn = bd < 0 ? -1 : 1;
    Object.assign(turn, { kind: 'dial', ring: null, rings: [], P: A, axis, sgn, side: sgn, sides: [sgn], ang: 0, vel: 0, notch: 0, limit: undefined, dir: 0, phase: 'drag', step: Q, sq: null });
    turn.parts = layerParts(A, axis, turn.sides);
    dialEl.classList.add('on');
    startClock(A);
    return true;
  }
  function dialSpeed() {                                // radians a second round the dial as the finger lifts (see fingerSpeed)
    const s = ptr.trail, n = s.length;
    if (n < 2 || !ptr.dial) return 0;
    const last = s[n - 1];
    if (last[0] - s[n - 2][0] > 80) return 0;
    let j = n - 2;
    while (j > 0 && last[0] - s[j][0] < 60 && s[j][0] - s[j - 1][0] < 50) j--;
    const dt = (last[0] - s[j][0]) / 1000, ang = (q) => Math.atan2(q[2] + ptr.dial.oy - ptr.dial.cy, q[1] + ptr.dial.ox - ptr.dial.cx);
    return dt > 0.008 ? wrapPi(ang(last) - ang(s[j])) / dt : 0;
  }
  // The Square-1 by the grid: a row turns the top or the bottom (whichever is on that side of the screen) a twelfth at a
  // time; a column slashes that half, a half turn, only while the cut is clear (else it complains, as a lock does).
  function beginSq1(kind, r) {
    const P = A, w = (v) => axW.copy(v).applyQuaternion(P.group.quaternion);
    let axis, sgn, parts, layer, side = 1, step;
    if (kind === 'layer') {
      const up = w(P.axes[0]).dot(camUp);
      layer = r.pos === 0 ? 'middle' : (r.pos > 0) === (up > 0) ? 'top' : 'bottom'; axis = 0; sgn = up < 0 ? -1 : 1;
      step = layer === 'middle' ? Math.PI : Math.PI / 6;   // the middle flips by halves; the top and bottom go by twelfths
      parts = sq1Layer(P, layer);
    } else {
      const right = w(P.axes[1]).dot(camRight);
      if (sq1Blocked(P)) return 'blocked';
      side = (r.pos > 0) === (right > 0) ? 1 : -1; layer = 'slash'; axis = 1; sgn = right < 0 ? -1 : 1; step = Math.PI;
      parts = sq1Layer(P, side);
    }
    Object.assign(turn, { kind, ring: r, rings: [r], P, axis, sgn, side: layer === 'bottom' ? -1 : side, sides: [], ang: 0, vel: 0, notch: 0, limit: undefined, dir: 0, phase: 'drag', step, sq: { layer, side } });
    turn.parts = parts;
    for (const d of r.dots) d.el.classList.add('on');
    startClock(P);
    return true;
  }
  // The Skewb: its four rings are the four corners of the face most toward the viewer, as they lie on the screen. A
  // slide on one turns the half of the puzzle that corner is in, a third of the way round the diagonal through it,
  // the way the slide goes: the face's middle (in that half) goes the way the finger does, along the slide's line.
  const skW = V3(), skN = V3(), skC = V3(), skV = V3(), camFwd = V3();
  function beginSkewb(kind, r, dot, swipe) {
    const P = A, q = P.group.quaternion;
    if (!dot) dot = r.dots[0];
    const right = dot.c === 2 ? 1 : -1, up = dot.r === 0 ? 1 : -1;
    camFwd.setFromMatrixColumn(camera.matrixWorld, 2);   // toward the eye
    let face = 0, fb = -Infinity;                       // the face most toward the viewer
    for (let f = 0; f < 6; f++) { const d = skN.copy(FACE_N[f]).applyQuaternion(q).dot(camFwd); if (d > fb) { fb = d; face = f; } }
    const n = FACE_INT[face], a = Math.floor(face / 2), u = (a + 1) % 3, v = (a + 2) % 3;
    let corner = null, cb = -Infinity;                  // its corner in the ring's quarter of the screen
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const c = [0, 0, 0]; c[a] = n[a]; c[u] = su; c[v] = sv;
      skC.set(c[0] - n[0], c[1] - n[1], c[2] - n[2]).applyQuaternion(q);
      const sc = right * skC.dot(camRight) + up * skC.dot(camUp);
      if (sc > cb) { cb = sc; corner = c; }
    }
    let m = SK_DIAG.findIndex((d) => Math.abs(d[0] * corner[0] + d[1] * corner[1] + d[2] * corner[2]) === 3), side = skSide(m, corner);
    skW.copy(SK_AXES[m]).applyQuaternion(q);            // the diagonal, as it stands
    skN.set(n[0], n[1], n[2]).applyQuaternion(q);       // the face's middle
    skV.crossVectors(skW, skN);                         // which way that middle goes as the half turns forward
    const along = kind === 'layer' ? skV.dot(camRight) : -skV.dot(camUp);   // (a slide down is +y on the screen)
    if (SK_DIA) {
      // (4.5.8) the diamond. The face's cuts are a diamond too, its middle piece's edges, and the four dots stand for
      // that diamond's corners: each dot is where two cuts meet, as each of the 2×2's is on a row and a column. The slide
      // runs along one of the dot's two edges, toward the next dot either way; that edge's cut turns, the corner piece
      // beyond it going round with its half (the face's middle stays), the way the slide goes along the cut.
      const sw = swipe || (kind === 'layer' ? [1, 0] : [0, 1]), swl = Math.hypot(sw[0], sw[1]) || 1;
      const dx0 = dot.c - 1, dy0 = dot.r - 1;            // the dot's way from the middle, on the screen (y down)
      const near = [];                                  // the face's two corners on the dot's side: one beyond each of its edges
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const c = [0, 0, 0]; c[a] = n[a]; c[u] = su; c[v] = sv;
        skC.set(c[0] - n[0], c[1] - n[1], c[2] - n[2]).applyQuaternion(q);
        near.push({ c, by: dx0 * skC.dot(camRight) - dy0 * skC.dot(camUp) });
      }
      near.sort((x, y) => y.by - x.by);
      let best = null;
      for (const { c } of near.slice(0, 2)) {
        const o = [0, 0, 0]; o[a] = n[a]; o[u] = -c[u]; o[v] = -c[v];   // the face's far corner: its diagonal is square to this cut
        const mm = SK_DIAG.findIndex((d) => Math.abs(d[0] * o[0] + d[1] * o[1] + d[2] * o[2]) === 3);
        skW.copy(SK_AXES[mm]).applyQuaternion(q);
        skN.set((n[0] + c[0]) / 2, (n[1] + c[1]) / 2, (n[2] + c[2]) / 2).applyQuaternion(q);   // the cut's middle on the face
        skV.crossVectors(skW, skN);                     // which way it goes as the corner's half turns forward
        const sx = skV.dot(camRight), sy = -skV.dot(camUp), sl = Math.hypot(sx, sy) || 1, fit = Math.abs(sw[0] * sx + sw[1] * sy) / sl / swl;
        if (!best || fit > best.fit) best = { m: mm, side: skSide(mm, c), dir: [sx / sl, sy / sl], fit };
      }
      m = best.m; side = best.side; turn.skDir = best.dir;
    }
    Object.assign(turn, { kind, ring: r, rings: [r], P, axis: m % 3, sgn: turn.skDir ? 1 : along < 0 ? -1 : 1, side, sides: [], ang: 0, vel: 0, notch: 0, limit: undefined, dir: 0, phase: 'drag', step: SK_STEP, sq: null, sk: { m, side }, vec: SK_AXES[m] });
    turn.parts = skewbParts(P, m, side);
    dot.el.classList.add('on');
    turn.dot = dot;
    startClock(P);
    return true;
  }
  function finishSkewb(instant, quiet) {
    const P = turn.P, n = Math.round((instant ? turn.ang : turn.target) / SK_STEP), k = ((n % 3) + 3) % 3;
    tmTurned(k ? 'ok' : 'back', instant);
    if (k) {
      skewbTurn(turn.parts, turn.sk.m, k);
      P.sim.history.push({ sk: { ...turn.sk }, dir: k === 2 ? -1 : 1 });
      P.sim.target = 'scrambled'; P.sim.queue = 0; P.sim.last = null;
      if (!instant) startClock(P);
    }
    for (const p of turn.parts) { quatFromM(P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); }
    const done = k && !quiet ? solvedBy(P) : false;
    if (turn.dot) turn.dot.el.classList.remove('on');
    turn.q.identity(); turn.phase = 'idle'; turn.parts = []; turn.sk = null; turn.vec = null; turn.dot = null; turn.step = Q;
    if (!instant) { haptic.select(); recoil(0.22); sound.turn((turn.axis * 2 + (turn.side > 0 ? 1 : 0)) % 6, k !== 0, P.key, false); }
    return done;
  }
  const isSlash = () => !!turn.sq && (turn.sq.layer === 'slash' || turn.sq.layer === 'middle');   // a half turn or none
  function startSnap() {
    if (isSlash()) {                                    // a slash is a half turn or none, however hard it is flung
      const a = turn.ang, n = Math.abs(a) >= COMMIT * Math.PI && turn.vel * a >= 0 ? Math.sign(a) : Math.max(-1, Math.min(1, Math.round(a / Math.PI)));
      turn.target = n * Math.PI; turn.phase = 'snap'; return;
    }
    const t = landing(turn.ang, turn.vel, 0, turn.step || Q);
    turn.target = turn.limit !== undefined ? capTo(t, turn.limit, turn.dir) : t;   // no further than the momentum lets it (3.1.2)
    turn.vel = capW(turn.vel); turn.phase = 'snap';
  }
  // A turn let go (a clack, the dial): where it may go at most, then on its spin or straight to its snap. With no momentum
  // it never spins; a slash never does.
  function releaseTurn() {
    turn.dir = Math.sign(turn.vel) || 0; turn.limit = reachLimit(turn.ang, turn.dir, turn.step || Q, Q);
    if (Math.abs(turn.vel) > SNAP_VEL && !isSlash() && ctl.mom > 0) turn.phase = 'spin'; else startSnap();
  }
  // A turn that leaves the puzzle solved stops the clock on its time, and the puzzle celebrates: also a turn cut short
  // (quiet: one a mix or a hold cuts short, which says nothing). True when it solved it.
  function solvedBy(P) {
    if (!solved(P)) return false;
    const r = runOf(P), was = r.state;
    if (was === 'timing') stopClock(P, 'done');
    else if (was === 'paused') { r.state = 'done'; r.veil = false; }   // paused as the last turn landed: the time it shows is its time
    else return false;
    celebrate(P); offerEntry(P); tmNote({ k: 'solve', p: P.key, ms: Math.round(runOf(P).t * 1000) });
    return true;
  }
  function finishTurn(instant, quiet) {
    if (turn.phase === 'idle') return false;
    if (turn.sq) return finishSq1(instant, quiet);
    if (turn.sk) return finishSkewb(instant, quiet);
    const n = Math.round((instant ? turn.ang : turn.target) / Q), k = ((n % 4) + 4) % 4;
    tmTurned(k ? 'ok' : 'back', instant);
    const turnIt = () => { for (let j = 0; j < k; j++) for (const p of turn.parts) p.M = mul3(ROT[turn.axis], p.M); };
    const was = turn.P.sim.history.length;
    const judged = !instant && k && !turn.P.crazy && !turn.P.puppet && turn.P.n !== 4 ? hint.judge(turn.P, turnIt) : (turnIt(), null);   // the Crazy 3×3 has no judge yet
    for (const p of turn.parts) { quatFromM(turn.P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); }
    if (k) for (const sd of turn.sides) record(turn.P, turn.axis, sd, k === 3 ? -1 : k);
    // the clock: a turn of a layer by hand; the last one stops it, and the puzzle celebrates. Taken at once too: a quick
    // hand starts its next slide before the last quarter has settled, and that slide can come to nothing
    if (k && !instant) startClock(turn.P);
    const done = k && !quiet ? solvedBy(turn.P) : false;
    // closer: by the puzzle's own measure, or, where that is not exact, by undoing a turn of the known way back
    const closer = !!judged && (judged.closer || (!judged.exact && turn.P.sim.history.length < was));
    turn.q.identity(); for (const q of turn.rings) for (const d of q.dots) d.el.classList.remove('on'); if (PRO) lightOff(); dialEl.classList.remove('on'); turn.phase = 'idle'; turn.parts = [];
    if (!instant) { haptic.select(); recoil(0.22); sound.turn(turn.axis * 2 + (turn.side > 0 ? 1 : 0), k !== 0, turn.P.key, closer); }   // the stamp: a click, a small recoil, and the face's note: up if closer, down if not
    if (k && turn.P.master) rushHook.turned(turn.axis, turn.sides, k);
    return done;
  }
  function finishSq1(instant, quiet) {
    const P = turn.P, step = turn.step, n = Math.round((instant ? turn.ang : turn.target) / step);
    const full = Math.round(2 * Math.PI / step), k = ((n % full) + full) % full;
    tmTurned(k ? 'ok' : 'back', instant);
    for (const p of turn.parts) p.group.quaternion.copy(p.qBase);
    if (k) {
      sq1Apply(P, turn.parts, turn.axis, k * step);
      P.sim.history.push(turn.sq.layer === 'slash' ? { layer: 'slash', side: turn.sq.side } : turn.sq.layer === 'middle' ? { layer: 'middle' } : { layer: turn.sq.layer, n: k > full / 2 ? k - full : k });
      P.sim.target = 'scrambled'; P.sim.queue = 0; P.sim.last = null;
      if (!instant) startClock(P);
    }
    const done = k && !quiet ? solvedBy(P) : false;
    turn.q.identity(); for (const q of turn.rings) for (const d of q.dots) d.el.classList.remove('on'); turn.phase = 'idle'; turn.parts = []; turn.sq = null; turn.step = Q;
    if (!instant) { haptic.select(); recoil(0.22); sound.turn(turn.axis * 2 + (turn.side > 0 ? 1 : 0), k !== 0, P.key, false); }
    if (k && P.master) rushHook.turned(turn.axis, [], k);
    return done;
  }
  function updateTurn(dt) {
    if (turn.phase === 'idle') return;
    if (turn.phase === 'spin') {
      turn.ang += turn.vel * dt; turn.vel *= Math.exp(-FRICTION / kMom * dt);
      const past = turn.limit !== undefined && turn.dir && (turn.ang - turn.limit) * turn.dir >= 0;   // as far as the momentum lets it: it snaps there
      if (past) turn.ang = turn.limit;                  // never past it, however long the frame
      if (Math.abs(turn.vel) < SNAP_VEL || past) startSnap();
    } else if (turn.phase === 'snap') {
      const steps = Math.ceil(dt / 0.008), h = dt / steps, kS = STIFF * snapK, kD = 2 * Math.sqrt(kS) * snapZ;
      for (let k = 0; k < steps; k++) { turn.vel += (-kS * (turn.ang - turn.target) - kD * turn.vel) * h; turn.ang += turn.vel * h; }
      if (Math.abs(turn.ang - turn.target) < 0.002 && Math.abs(turn.vel) < 0.05) { turn.ang = turn.target; finishTurn(false); return; }
    }
    const notch = Math.round(turn.ang / (turn.step || Q));   // a tick at every quarter it passes (every twelfth, the Square-1's top and bottom)
    if (notch !== turn.notch) { turn.notch = notch; if (turn.phase !== 'snap') { haptic.select(); sound.tick(); } }
    turn.q.setFromAxisAngle(turn.vec || turn.P.axes[turn.axis], turn.ang);
    for (const p of turn.parts) p.group.quaternion.copy(turn.q).multiply(p.qBase);
  }
  function runSequence(mix) {                           // open, scramble or solve in one go, close (mix: always scramble)
    if (!A || seq.running || rushHook.busy()) return;
    if (sound.victory) sound.victory(false);            // mixed again: the victory is over
    if (turn.phase !== 'idle') finishTurn(true, true);
    const sim = A.sim;
    if (atHome(A)) sim.history.length = 0;              // solved by hand along another way: it is solved, so it mixes
    if (sim.history.length && !mix) { sim.target = 'solved'; sim.queue = 0; runOf(A).state = 'over'; }
    else { sim.target = 'scrambled'; sim.queue = (A.n === 2 ? 12 : 20) + Math.floor(Math.random() * 5); runOf(A).state = 'mixing'; }
    sim.fast = true; seq.running = true; seq.P = A; A.exT = 1; host.classList.add('busy');
    if (A.master) rushHook.seq();
    sound.wobble(true, !!A.master && rushHook.playing());   // (Rush's: the chip version)
  }
  // The long press (2.6.8; its show worked out in the Sidebar and brought to the app in 3.0.0): the solve a hold sets off
  // takes 1.2 s at least, a move's time stretched to fit (and may be done before REMIX: the remix then mixes it from
  // solved), hurrying a little as REMIX nears. Kept on to REMIX, the mix that follows is the one that lands at three
  // seconds from the touch: the move under way hurried to its end, then a dozen more, each quicker than the last, with
  // the show round it (fx3d.js), built in the room: smears as it speeds up, then lightning that raises a dark smoke, a
  // burst as it lands mixed, the smoke one cloud round it, breaking into small puffs and whitening as it goes, a little
  // lit dust left floating.
  const SOLVE_S = 1.2, REMIX_S = 1.0;
  const remixFx = (() => {                              // its colours are the stylesheet's (--fx-*, globals.css)
    const cs = getComputedStyle(host), tok = (n) => cs.getPropertyValue(n).trim();
    return makeRemixFx3d({ THREE: T, scene, camera, renderer, rtType: RT_TYPE, calm: reduceMotion, colors: { bolt: tok('--fx-bolt'), core: tok('--fx-core'), glow: tok('--fx-glow'), spark: tok('--fx-spark'), flash: tok('--fx-flash'),
      smear: tok('--fx-smear'), smearEdge: tok('--fx-smear-edge'), smoke: tok('--fx-smoke'), smokeMid: tok('--fx-smoke-mid'), smokeShade: tok('--fx-smoke-shade'),
      soot: tok('--fx-soot'), sootMid: tok('--fx-soot-mid'), sootShade: tok('--fx-soot-shade') } });
  })();
  const fxStart = (P) => remixFx.start(performance.now(), Math.random() < 0.5 ? -1 : 1, P.group, P.scale * FX_R);
  const FX_R = 1.45;                                    // the cube's radius as the show takes it, in the cube's own measure (as the lens does)
  function paceSolve(P) {                               // and, held on toward REMIX, it starts to hurry a little before it gets there
    const n = Math.max(1, P.sim.history.length);
    P.sim.pace = () => Math.max(0.075, SOLVE_S / n) * (hold.on && hold.remix ? 1 - 0.45 * smooth(hold.t, REMIX - 0.45, REMIX) : 1); P.sim.paceI = 0;
  }
  function remix(P) {                                   // a hold kept on past its solve (REMIX): mixed again, and READY at the end
    if (!P || P !== A) return;
    if (!(seq.running && seq.P === P)) runSequence(true);   // solved already: the remix mixes it from there
    if (seq.running && seq.P === P) {
      const sim = P.sim, N = P.sq1 ? 4 : 12;
      if (sim.cur && sim.cur.t < 1) sim.cur.dur = 0.06 / Math.max(0.05, 1 - sim.cur.t);   // the turn under way: done in a blink
      sim.target = 'scrambled'; sim.queue = N; sim.plan = null;
      const per = REMIX_S * 0.88 / (P.sq1 ? 12 : N);    // faster and faster: from half again the mean down to a third of it
      sim.pace = (i) => per * (1.5 - Math.min(1, i / ((P.sq1 ? 12 : N) - 1)) * 1.0); sim.paceI = 0;
      runOf(P).state = 'mixing';
      fxStart(P); sound.swoosh();
    }
  }
  const wireIdle = (P) => {
    P.sim.onIdle = () => {
      if (!seq.running || seq.P !== P) return;
      if (P.master && rushHook.more(P)) return;         // (Rush: a mix that left its goal made goes on a little)
      seq.running = false; seq.P = null; P.sim.fast = false; P.sim.pace = null; P.exT = 0; host.classList.remove('busy');
      haptic.complete(); sound.wobble(false);
      if (P !== A) settle(P);                           // mixed on its way down: it rests on its new shape
      const r = runOf(P);
      if (r.state === 'mixing') { r.state = 'ready'; r.t = 0; glowDots(P); } else if (r.state === 'over') r.state = 'mixit';
      if (P.master) rushHook.idle();
    };
  };
  puzzles.forEach(wireIdle);
  // The teaching cube never rests solved on the rug (Marcos, 1 Dec: "on the floor it cannot ever look complete"): it is
  // mixed when the room is made, quietly, all at once (and mixes itself on its way down whenever it goes back solved:
  // see Master Mode's exit). fresh: mixed on the rug, so the teaching starts from the very start.
  if (MASTER) {
    const mix = (rand) => {
      const moves = [];
      for (let i = 0, last = -1; i < 24; i++) {        // no turn straight after one about the same axis: none undone, none doubled
        let axis; do axis = Math.floor(rand() * 3); while (axis === last);
        last = axis; moves.push({ axis, side: [-1, 0, 1][Math.floor(rand() * 3)], dir: rand() < 0.5 ? -1 : 1 });   // the middle layers too: the middles anywhere, the first lesson's way different each time
      }
      return moves;
    };
    // (eva01, bleached but for its yellows, and two of its faces ripped off: blue and green, Marcos, 5 Dec: "The worn cube
    // at least two faces should be ripped completely") always the same mix, the first with three yellows on top, the
    // face in view (on the rug its top is its own up, the yellow face's way when solved), two or three bare places among
    // them, none in the row nearest the eye, where floorKey's light falls, and a yellow on the corner it lights most
    // (on the rug, its cell -1, 1, 1): worked out on the pieces' turns alone. up: of what lies on top, the yellows, the
    // places ripped bare, the bare ones in the near row, and what is on that corner
    const up = (moves) => {
      const M = new Map(MASTER.pieces.map((p) => [p, p.M])), n = { yellow: 0, bare: 0, near: 0, corner: -1 };
      for (const m of moves) {
        const R = m.dir > 0 ? ROT[m.axis] : tr3(ROT[m.axis]);
        for (const p of MASTER.pieces) if (apply3(M.get(p), p.cell0)[m.axis] === m.side) M.set(p, mul3(R, M.get(p)));
      }
      for (const p of MASTER.pieces) {
        const R = mul3(mul3(MASTER.BAS, M.get(p)), MASTER.BAS_T);
        p.cell0.forEach((c, a) => {                     // its outer faces: +x, -x, +y, -y, +z, -z as FACE_N
          if (!c) return;
          const f = 2 * a + (c > 0 ? 0 : 1), nf = FACE_N[f];
          if (apply3(R, [nf.x, nf.y, nf.z])[1] < 0.9) return;
          const at = apply3(M.get(p), p.cell0), bare = !MASTER.keep.has(f);
          if (f === 2) n.yellow++; else if (bare) { n.bare++; if (at[2] === 1) n.near++; }
          if (at[0] === -1 && at[2] === 1) n.corner = f;
        });
      }
      return n;
    };
    let moves = mix(Math.random);
    if (RUSH) for (let s = 1; s < 6000; s++) { moves = mix(mulberry(WORN.seed + s)); const n = up(moves); if (n.yellow === 3 && n.bare >= 2 && n.bare <= 3 && !n.near && n.corner === 2) break; }
    applyMoves(MASTER, moves); MASTER.fresh = true;
  }
  // Mixed up: half a second on, the rings light up twice, so the way to turn it is noticed, and settle back
  // (READY, tapped, lights them sooner). A glow that starts again runs its whole length: an earlier one's end is not its own.
  let glowN = 0;
  function glowDots(P, wait = 500) {
    setTimeout(() => {
      if (gone || A !== P || seq.running) return;
      const n = ++glowN;
      host.classList.remove('dots-glow'); void host.offsetWidth; host.classList.add('dots-glow');
      setTimeout(() => { if (n === glowN) host.classList.remove('dots-glow'); }, 1900);
    }, wait);
  }
  // (4.3.8) Shut again unless its own show is on: a hold that came to nothing because another puzzle's mix was still
  // going on its way down stayed open, as that mix was the room's (Marcos, 7 Dec: "cubes are staying exploded").
  function cancelHold() { hold.on = false; if (A && !(seq.running && seq.P === A)) A.exT = 0; }
  // A tap on a face: find the face under the finger, then of the 24 square poses take the one that turns it most
  // toward the viewer (the closest such pose to where it is now), and let the spin spring carry it there.
  const tapRay = new T.Raycaster(), tapNdc = new T.Vector2(), faceN = V3(), gq = new T.Quaternion();
  // The roll's side (2.5.7): everything to the right of the line where the right face begins, at every height. The
  // line is the puzzle's front-right edge, the one between the face toward the viewer and the face to the right, taken
  // from the cube it fills (half its size each way, so the same on a shaped puzzle as on a 3×3, however its stickers
  // fall) and stood up straight on the screen at the middle of that edge: from the top of the screen to the bottom. A
  // slide up or down that starts to its right, on the right face, beside it, above it or below it at the lower right,
  // rolls the puzzle about its front face as if it began on the right face; one that starts to its left flips it the way
  // the front goes. The rings stay the rings'. Before 2.5.7 the band held only at heights where the right face was found,
  // so the lower right missed, and on the shaped puzzles the face could be lost altogether.
  const edgeP = V3(), edgeQ = new T.Quaternion();
  function rightEdgeX() {
    if (!A) return Infinity;
    camera.updateMatrixWorld(); A.group.updateMatrixWorld(true);   // where it is this frame, drawn or not
    if (A.half === undefined) { let h = 0; for (const pc of A.pieces) for (const v of pc.verts) h = Math.max(h, Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); A.half = h || 1; }
    edgeQ.copy(rot.q).multiply(A.present).invert();     // from the turns' own frame (front +z, right +x) back to the puzzle's
    edgeP.set(A.half, 0, A.half).applyQuaternion(edgeQ);
    A.group.localToWorld(edgeP).project(camera);
    return box.x + (edgeP.x + 1) / 2 * box.w;
  }
  function inRightBand(x) { return x >= rightEdgeX() - 4; }
  function faceTap(x, y) {
    if (!A || A.sq1) return false;                      // the Square-1 keeps its cut upright: only half turns of it as a whole
    tapNdc.set((x - box.x) / box.w * 2 - 1, -((y - box.y) / box.h) * 2 + 1);
    tapRay.setFromCamera(tapNdc, camera);
    const hit = tapRay.intersectObject(A.group, true).find((h) => h.face && h.object.geometry.type !== 'SphereGeometry');
    if (!hit) return false;
    faceN.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    if (faceN.dot(tapRay.ray.direction) > 0) faceN.negate();          // the face seen is the one facing the finger, whatever its winding
    faceN.applyQuaternion(A.group.getWorldQuaternion(gq).invert());
    let best = null, bs = -Infinity;
    for (const pose of POSES) {
      const v = eV.copy(faceN).applyQuaternion(A.present).applyQuaternion(pose).applyQuaternion(A.tilt);
      const score = v.z + 0.02 * Math.abs(pose.dot(rot.q));
      if (score > bs) { bs = score; best = pose; }
    }
    if (Math.abs(best.dot(rot.q)) > 0.9995) return false;   // that face is already the front one
    rot.qTarget.copy(best); rot.vel.set(0, 0, 0); rot.wob = 0; rot.wobV = 0; rot.phase = 'qsnap';
    haptic.select(); sound.swish();
    return true;
  }
  // A tap on the puzzle brings that face to the front; two taps, quickly and in about the same place, turn it round so
  // the face at the back comes to the front, from the side they were on (flipRound). So a tap waits that long to see whether a second follows.
  const DOUBLE_MS = 260, DOUBLE_PX = 44;
  // the screen's double tap, close up (2.5.8), which takes it back: a little more time than a puzzle's
  const ICUBE_DOUBLE_MS = 350;
  let icTap = null;
  const icTwice = (x, y, t) => !!icTap && t - icTap.t < ICUBE_DOUBLE_MS && Math.hypot(x - icTap.x, y - icTap.y) < DOUBLE_PX;
  let tapWait = null;
  function tapPuzzle(x, y) {
    const now = performance.now();
    if (tapWait && now - tapWait.t < DOUBLE_MS && Math.hypot(x - tapWait.x, y - tapWait.y) < DOUBLE_PX) {
      clearTimeout(tapWait.timer); tapWait = null; flipRound(x, y); return;
    }
    if (tapWait) clearTimeout(tapWait.timer);
    const w = { x, y, t: now };
    w.timer = setTimeout(() => { if (tapWait !== w) return; tapWait = null; if (A && !faceTap(x, y)) nudge(); }, DOUBLE_MS);
    tapWait = w;
  }
  // Two taps anywhere off the grid of rings flip the puzzle round as two taps on it do. On the grid, a tap and then,
  // quickly and in about the same place, a touch that slides turns two layers at once (see beginTurn).
  let outsideTap = null, gridTap = null;
  function tapOutside(x, y, now) {                      // now: the event's own time, true however busy the page is
    if (outsideTap && now - outsideTap.t < DOUBLE_MS && Math.hypot(x - outsideTap.x, y - outsideTap.y) < DOUBLE_PX) { outsideTap = null; flipRound(x, y); return true; }
    outsideTap = { x, y, t: now };
    return false;                                       // the first: true once a second has made it a double tap
  }
  // Half a turn, from where the two taps were. To the left or right of the puzzle's column, at any height (beside the
  // grid of dots too), about the upright; in its column above or below it, about the level; on it, the X from its
  // middle (45° either way, as for a slide). The side tapped goes away.
  function flipRound(x, y) {
    if (!A || seq.running) return;
    rot.base.copy(nearestPose(rot.phase === 'qsnap' ? rot.qTarget : rot.q));
    rot.ang = 0; rot.w = 0; rot.wob = 0; rot.wobV = 0; rot.vel.set(0, 0, 0); rot.notch = 0;
    const c = onScreen(A), dx = x - c.x, dy = y - c.y, band = c.r * 0.8;   // how far the puzzle reaches each way on screen
    const across = Math.abs(dx) > band ? true : Math.abs(dy) > band ? false : sideways(dx, dy);
    lockFlip(across);
    rot.target = (across ? dx : dy) < 0 ? -Math.PI : Math.PI;
    rot.phase = 'snap'; composeRot();
    haptic.select(); sound.swish();
  }
  // Solved by hand, the puzzle is happy. It crouches, jumps and turns a whole turn about the upright in the air,
  // lands with a squash, bounces twice, smaller each time, and rocks from side to side, a wag that dies away.
  // Bi-li-li-li-lo-lu-li in the air, in its own voice, and -lup as it lands. About two seconds in all.
  const HAPPY = { crouch: 0.14, air: 0.66, b1: 0.3, b2: 0.18, H: 0.25, dip: 0.035, rock: 1.0 }, ROCK = V3(0, 0, 1);
  const happy = { on: false, t: 0, dir: 1, P: null, y: 0, q: 0, qv: 0, stage: 0, sang: false, spin: false };
  // Finish the Ghost Cube by hand and the picker's song is Cubed from then on (the app keeps it on the device; a lab, for
  // the visit). Until 2.0.8 it was the 4×4's, kept under another name, which no longer counts.
  const CUBED_KEY = 'axis-cube-cubed-ghost';
  let cubedEarned = false;
  if (!LAB) { try { cubedEarned = localStorage.getItem(CUBED_KEY) === '1'; } catch { /* not kept */ } }
  if (cubedEarned && sound.lobbyCubed) sound.lobbyCubed(true);
  function earnCubed() {
    if (cubedEarned) return;
    cubedEarned = true; if (sound.lobbyCubed) sound.lobbyCubed(true);
    if (!LAB) { try { localStorage.setItem(CUBED_KEY, '1'); } catch { /* kept for this visit */ } }
  }
  function celebrate(P) {
    if (P !== A) return;
    if (P.key === 'ghost') earnCubed();
    if (LOCKS && !P.master && !finished.has(P.key)) {   // finished by hand: the next one opens (not the teaching cube)
      finished.add(P.key);
      if (!LAB) { try { localStorage.setItem(DONE_KEY, JSON.stringify([...finished])); } catch { /* kept for this visit */ } }
    }
    rot.base.copy(nearestPose(rot.phase === 'qsnap' ? rot.qTarget : rot.q));
    rot.ang = 0; rot.w = 0; rot.wob = 0; rot.wobV = 0; rot.vel.set(0, 0, 0); rot.notch = 0;
    lockFlip(true); rot.other = ROCK; rot.phase = 'happy'; composeRot();   // its wobble a rock about the line of sight
    Object.assign(happy, { on: true, t: 0, dir: Math.random() < 0.5 ? -1 : 1, P, stage: 0, sang: false, spin: true });
    haptic.select();
  }
  function updateHappy(dt) {
    const H = HAPPY, h = happy;
    let qT = 0;
    if (h.on && (h.P !== A || !A)) {                     // put down or changed mid-way: it stops where it is, square
      if (h.spin && rot.phase === 'happy') { rot.base.copy(nearestPose(rot.q)); rot.ang = 0; rot.wob = 0; rot.wobV = 0; rot.other = X_AX; rot.phase = 'idle'; composeRot(); }
      h.on = false; h.y = 0;
    }
    if (h.on) {
      h.t += dt;
      if (h.spin && rot.phase !== 'happy') h.spin = false;   // taken in hand: the turn is the hand's now
      const t1 = H.crouch, t2 = t1 + H.air, t3 = t2 + H.b1, t4 = t3 + H.b2, t = h.t;
      if (!h.sang && t >= t2 - 0.56) { h.sang = true; sound.cheer(h.P.key); if (sound.victory) sound.victory(true, 0.62); }   // its last note on the landing; then Cubed, the victory song
      if (t < t1) { const u = smooth(t / t1, 0, 1); h.y = -H.dip * u; qT = 0.16 * u; }
      else if (t < t2) {
        const u = (t - t1) / H.air;
        if (h.stage < 1) { h.stage = 1; h.qv -= 4.2; }    // the spring off: a stretch
        h.y = -H.dip * (1 - u) + H.H * 4 * u * (1 - u);
        if (h.spin) { const e = u * u * u * (u * (u * 6 - 15) + 10); rot.ang = h.dir * Math.PI * 2 * e; }
      } else if (t < t3) {
        const u = (t - t2) / H.b1;
        if (h.stage < 2) { h.stage = 2; h.qv += 5.2; haptic.complete(); if (h.spin) rot.ang = h.dir * Math.PI * 2; }   // down: a squash
        h.y = H.H * 0.22 * 4 * u * (1 - u);
      } else if (t < t4) {
        const u = (t - t3) / H.b2;
        if (h.stage < 3) { h.stage = 3; h.qv += 2.4; haptic.select(); }
        h.y = H.H * 0.06 * 4 * u * (1 - u);
      } else {
        if (h.stage < 4) { h.stage = 4; h.qv += 1.0; h.y = 0; }
        if (t > t2 + H.rock && Math.abs(h.q) < 0.004) {
          if (h.spin && rot.phase === 'happy') { rot.ang = 0; rot.wob = 0; rot.wobV = 0; rot.other = X_AX; rot.phase = 'idle'; composeRot(); }
          h.on = false;
        }
      }
      if (h.spin && t >= t2) { const r = t - t2; rot.wob = r < H.rock ? -h.dir * 0.17 * Math.sin(Math.PI * 2 * 2.4 * r) * Math.exp(-2.6 * r) : 0; rot.wobV = 0; }   // the wag, from the landing
    }
    const steps = Math.ceil(dt / 0.008), k = dt / steps;   // the squash: stretched up (below 0) or pressed down (above)
    for (let i = 0; i < steps; i++) { h.qv += (-320 * (h.q - qT) - 13 * h.qv) * k; h.q += h.qv * k; }
  }
  const squashV = V3();
  function squash(P) {                                  // pressed along the upright, as wide again across it
    if (Math.abs(happy.q) < 1e-4) return;
    squashV.copy(Y_AX).applyQuaternion(qw.copy(rot.base).invert()).applyQuaternion(qa.copy(P.present).invert());
    const ax = Math.abs(squashV.x), ay = Math.abs(squashV.y), az = Math.abs(squashV.z), dn = 1 - happy.q, out = 1 + happy.q * 0.5;
    P.group.scale.multiply(squashV.set(lerp(out, dn, ax), lerp(out, dn, ay), lerp(out, dn, az)));
  }
  function nudge() {
    if (!A) return;
    recoil(0.6); bob.vel.y += 0.25;
  }
  function dress(P) {                                   // the puzzle in hand: its pose and the dots for it
    P.tiltGoal = proOn(P) ? P.tiltPro : P.tiltOwn; P.tilt.copy(P.tiltGoal); P.tiltInv.copy(P.tilt).invert();   // (set, not eased)
    host.classList.toggle('pro', proOn(P));
    host.classList.add('play'); host.classList.toggle('two', P.n === 2 && !P.sq1); host.classList.toggle('dia', SK_DIA && !!P.skewb); host.classList.toggle('sq-grid', !!P.sq1); host.classList.toggle('four', P.n === 4); host.classList.toggle('dialing', !!P.crazy);
  }
  function pick(P) {                                    // off the cushion and into the light
    if (!P || A) return false;
    if (P.teaser) { if (!(P.shakeT < 0.55)) { P.shakeT = -0.0001; haptic.select(); } return false; }   // the worn cube, in eva04 (the app's until 4.0.0): a jiggle, as INSERT CUBE gives the others, and nothing more
    if (rot.rec) tmLanded('caught');
    A = lastA = P; P.liftT = 1; view.target = 1; tmNote({ k: 'pick', p: P.key });
    rot.q.identity(); rot.base.identity(); rot.ang = 0; rot.w = 0; rot.wob = 0; rot.wobV = 0; rot.vel.set(0, 0, 0); rot.phase = 'idle';
    dress(P);
    // A puzzle is always played from mixed up: one picked up solved scrambles itself, as a hold does, once it is in
    // front. One left half solved keeps its turns.
    const shut = isLocked(P);
    if (shut) { Object.assign(lockUI, { on: true, P, shown: false }); lockWrap.classList.add('hold'); }   // locked: it only rises, and its card comes up
    else if (!P.sim.history.length || solved(P)) { P.sim.history.length = 0; seq.auto = P; runOf(P).state = 'mixing'; }
    if (!shut && !sitSeen && seq.auto === P) { seq.auto = null; runOf(P).state = 'ready'; Object.assign(sit, { on: true, P, t: 0, shown: false, go: -1 }); }   // the first time: the hint first, the mix after OK (READY until it starts)
    haptic.select(); sound.pick(P.key); if (!P.sq1) hint.warm(P); secret('P' + P.key);
    if (P.master) rushHook.enter();
    return true;
  }
  // The first time a puzzle is picked up on this device (never in a lab), a hint: A Strong Swipe Down Keeps The Cubes
  // Away, with OK. While it is up, the puzzle sinks slowly most of the way back to its hollow on the ottoman, as if it
  // were going back, waits a breath, and rises again; OK, and it hops back up and mixes itself up.
  const SIT_KEY = 'axis-cube-hint-sit';
  let sitSeen = !!LAB && !SIDEBAR;
  if (!LAB) { try { sitSeen = localStorage.getItem(SIT_KEY) === '1'; } catch { /* no storage: shown once a visit */ } }
  const sit = { on: false, P: null, t: 0, shown: false, go: -1, k: 0, cam: 0 };
  const sitWrap = document.createElement('div'); sitWrap.className = 'sit-wrap';
  {
    const card = document.createElement('div'); card.className = 'sit-card'; card.setAttribute('role', 'alertdialog'); ariaT(card, 'Hint');
    const msg = document.createElement('p'); msg.className = 'sit-msg'; textT(msg, 'A Strong Swipe Down\nKeeps The Cubes Away.');
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'sit-ok'; ok.setAttribute('aria-label', 'OK'); ok.append(pixelCanvas('OK', 4, 0, 0));
    ok.addEventListener('click', sitOk);
    card.append(msg, ok); sitWrap.append(card); host.append(sitWrap);
    sitWrap.addEventListener('touchstart', () => {}, { passive: true });
  }
  // the card under a locked puzzle: what opens it, and OK, which puts it back. It takes every touch while it is up
  const lockUI = { on: false, P: null, shown: false };
  const lockWrap = document.createElement('div'); lockWrap.className = 'sit-wrap lock-wrap';
  const lockMsg = document.createElement('p'); lockMsg.className = 'sit-msg';
  {
    const card = document.createElement('div'); card.className = 'sit-card'; card.setAttribute('role', 'alertdialog'); ariaT(card, 'Locked');
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'sit-ok'; ok.setAttribute('aria-label', 'OK'); ok.append(pixelCanvas('OK', 4, 0, 0));
    ok.addEventListener('click', () => { if (lockUI.on && lockUI.P === A) { closeLock(); putDown(); } });
    card.append(lockMsg, ok); lockWrap.append(card); host.append(lockWrap);
    lockWrap.addEventListener('touchstart', () => {}, { passive: true });
    // A pull down puts it back, as it does any puzzle: it sinks as the finger goes down, clicks where it would let go,
    // and goes back to its hollow if let go past that; a hard slide down (LOCK_FLICK) puts it back however short.
    // Anything else tried on it (a tap anywhere but the card) and it complains: the wub-wub, and a shake, no, no.
    const LOCK_FLICK = 900;                             // px/s downward, as the finger lifts
    const lp = { id: null, x0: 0, y0: 0, y: 0, t: 0, v: 0, armed: false, moved: false, card: false };
    lockWrap.addEventListener('pointerdown', (e) => {
      if (!(lockUI.on && lockUI.P === A) || e.target.closest('.sit-ok')) return;
      Object.assign(lp, { id: e.pointerId, x0: e.clientX, y0: e.clientY, y: e.clientY, t: e.timeStamp, v: 0, armed: false, moved: false, card: !!e.target.closest('.sit-card') });
      try { lockWrap.setPointerCapture(e.pointerId); } catch { /* it still gets the touch while it stays on it */ }
      icCancel();                                       // a new touch: a tap on the iCube just before was not only that
      const id = e.pointerId; icubeDown(e.clientX, e.clientY, () => lp.id === id && !lp.moved);   // the iCube: a long press
    });
    lockWrap.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lp.id || !(lockUI.on && lockUI.P === A)) return;
      const mx = e.clientX - lp.x0, my = e.clientY - lp.y0, dt = Math.max(1, e.timeStamp - lp.t);
      lp.v = lerp(lp.v, (e.clientY - lp.y) / dt * 1000, 0.5); lp.y = e.clientY; lp.t = e.timeStamp;
      if (Math.hypot(mx, my) > 12) lp.moved = true;
      const down = my > 0 && Math.abs(mx) < DOCK.lean * my, dead = DOCK.dead(), arm = DOCK.arm(), armed = down && my > arm;
      A.pullT = down ? clamp((my - dead) / (arm - dead), 0, 1.12) : 0;
      if (armed !== lp.armed) { lp.armed = armed; haptic.select(); sound.arm(); }
    });
    const endPull = (e, up) => {
      icubeOff();
      if (e.pointerId !== lp.id) return;
      lp.id = null;
      if (!(lockUI.on && lockUI.P === A)) return;
      A.pullT = 0;
      const mx = e.clientX - lp.x0, my = e.clientY - lp.y0, down = my > 0 && Math.abs(mx) < DOCK.lean * my;
      if (up && down && (lp.armed || (my > 40 && lp.v > LOCK_FLICK))) { closeLock(); putDown(); return; }
      if (up && !lp.moved && !lp.card) { if (onICube(e.clientX, e.clientY)) icTapped(); else complain(); }   // on the iCube: its screen
    };
    lockWrap.addEventListener('pointerup', (e) => endPull(e, true));
    lockWrap.addEventListener('pointercancel', (e) => endPull(e, false));
    // and the iCube's screen still opens (a tap or a long press on it), on that puzzle's ranking: it can be seen
    // before the puzzle is open
  }
  const fuss = { t: -1 };
  function complain() {
    if (fuss.t >= 0 && fuss.t < 0.3) return;            // one at a time: a fist on the screen is not twenty of them
    fuss.t = 0; rot.other = Y_AX;
    sound.refuse(); haptic.error();
  }
  function lockWords(P) {                               // Finish The First Cube To Unlock; Finish 2 More Cubes ...; Finish 1 More Cube ...
    const left = LOCKS[P.key] - credits();
    if (!credits() && P.key === 'cube3') return tr('Finish The First Cube\nTo Unlock.');
    if (!credits() && left > 2) return tr('Finish {n} Cubes\nTo Unlock.', { n: left });
    return tr(left > 1 ? 'Finish {n} More Cubes\nTo Unlock.' : 'Finish {n} More Cube\nTo Unlock.', { n: left });
  }
  function closeLock() { lockUI.on = false; lockWrap.classList.remove('open', 'hold'); host.classList.remove('sit'); }
  const lockV = V3(), lockN = new T.Matrix4();
  function updateLock(dt) {
    if (fuss.t >= 0) {                                   // the shake: about the upright, quick and dying away, half a second
      fuss.t += dt;
      const k = fuss.t, done = k >= 0.5 || !A || rot.phase !== 'idle';
      rot.wob = done ? 0 : 0.2 * Math.sin(2 * Math.PI * 6.5 * k) * Math.exp(-5 * k);
      if (done) { fuss.t = -1; rot.other = X_AX; }
      if (A) composeRot();
    }
    if (!LOCKS) return;
    if (lockUI.on) {
      if (A !== lockUI.P) closeLock();
      else if (!lockUI.shown && view.v > 0.9) { lockUI.shown = true; lockMsg.textContent = lockWords(A); lockWrap.classList.add('open'); host.classList.add('sit'); }   // in place of the rings
    }
    if (lockUI.on && A === lockUI.P) {                   // at the screen the card steps aside and the screen takes the touches; back, it returns
      const away = crt.target === 1;
      lockWrap.classList.toggle('hold', !away); lockWrap.classList.toggle('open', lockUI.shown && !away); host.classList.toggle('sit', lockUI.shown && !away);
    }
    for (const P of puzzles) {
      const L = P.lock; if (!L) continue;
      const g = A === P && isLocked(P) ? view.v : 0;    // held up: how far into the light
      const k = (L.u.uGlint.value += (g - L.u.uGlint.value) * Math.min(1, dt * 5));
      if (isLocked(P)) {                                 // from black plastic on the ottoman to all of it turned down in the light, evenly on the way
        L.u.uDiff.value = Math.pow(SHADE.diff, 1 - k); L.u.uSpec.value = Math.pow(SHADE.spec, 1 - k); L.u.uMul.value = Math.pow(HAND, k); L.u.uTop.value = 1 - k;
      }
      L.u.uC.value.copy(P.group.position).applyMatrix4(camera.matrixWorldInverse);
      L.u.uR.value = L.rad * P.group.scale.x;
      if (k > 0.001) {                                   // the corner up and to the right, as the puzzle is turned: the furthest of its own points that way
        let far = -Infinity, near = Infinity;
        for (const pc of P.pieces) {
          lockN.multiplyMatrices(camera.matrixWorldInverse, pc.group.matrixWorld);
          for (const v of pc.verts) {
            lockV.copy(v).applyMatrix4(lockN).sub(L.u.uC.value);
            const d = (lockV.x + lockV.y) * Math.SQRT1_2;
            if (d > far) far = d; if (d < near) near = d;
          }
        }
        L.u.uK.value = far; L.u.uS.value = 0.62 * (far - near) / 2;   // in from the corner most of the way to the middle of its faces
      }
      if (!isLocked(P) && A !== P && view.v < 0.35) {    // open: the dark lifts, with the ottoman in view
        L.t = Math.min(1, L.t + dt / 1.4);
        const e = L.t * L.t * (3 - 2 * L.t);
        L.u.uDiff.value = SHADE.diff + (1 - SHADE.diff) * e; L.u.uSpec.value = SHADE.spec + (1 - SHADE.spec) * e; L.u.uMul.value = 1; L.u.uOpen.value = e;
        if (L.t >= 1) { unbake(P); for (const [mesh, mat] of L.meshes) mesh.material = mat; P.lock = null; }   // its own light: back to the plastic every puzzle shares (merged again after, in it)
      }
    }
  }
  function sitOk() {                                    // OK: it hops back up, and a moment later mixes
    if (!sit.on || sit.go >= 0) return;
    sitSeen = true; if (!LAB) { try { localStorage.setItem(SIT_KEY, '1'); } catch { /* kept for this visit */ } }
    sitWrap.classList.remove('open'); host.classList.remove('sit');
    if (sit.P === A) { A.liftT = 1; A.pullT = 0; bob.vel.y += 0.9; }
    sit.go = 0.4; haptic.select(); sound.swish();
  }
  function updateSit(dt) {
    if (!sit.on) return;
    if (A !== sit.P) { sit.on = false; sitWrap.classList.remove('open'); host.classList.remove('sit'); return; }   // put down another way: it waits for next time
    sit.t += dt;
    if (sit.go >= 0) {                                    // after OK: the hop, then the mix
      sit.go -= dt;
      if (sit.go < 0) { sit.on = false; seq.auto = sit.P; }
      return;
    }
    if (!sit.shown && view.v > 0.9) { sit.shown = true; sit.t = 0; sitWrap.classList.add('open'); host.classList.add('sit'); }   // in place of the rings
    if (!sit.shown) return;
    // every 3.6 s: a rest, down most of the way to the ottoman over 1.4 s, a breath, and up again over 1.2 s
    const ph = sit.t % 3.6, ease = (u) => u * u * (3 - 2 * u);
    const k = ph < 0.6 ? 0 : ph < 2.0 ? ease((ph - 0.6) / 1.4) : ph < 2.4 ? 1 : 1 - ease(Math.min(1, (ph - 2.4) / 1.2));
    A.liftT = 1 - 0.6 * k; A.pullT = 0.3 * k; sit.k = k;
  }
  function putDown() {                                  // back to its hollow; the camera rises to choose again
    if (!A) return false;                               // even while it mixes: the mix goes on to its end as it goes down
    if (turn.phase !== 'idle' && finishTurn(true)) return false;   // the turn still settling solved it: it stays up, and celebrates
    if (sound.victory) sound.victory(false);            // the victory song ends with the puzzle put down
    if (happy.on) { happy.on = false; happy.y = 0; }    // and its celebration with it: picked up again, it does not go on from where it was cut
    cancelHold(); clearAim(); seq.auto = null;
    if (A.master) rushHook.exit();
    stopClock(A, 'paused');
    if (runOf(A).state === 'mixing' && !seq.running) runOf(A).state = 'ready';   // put down before it began to mix: it is as it was
    settle(A); A.liftT = 0; A.exT = 0; A.pullT = 0;
    rot.phase = 'idle'; rot.w = 0; rot.vel.set(0, 0, 0);
    A = null; view.target = 0; orbit.yawT = 0; orbit.pitchT = 0.2;
    host.classList.remove('play');
    haptic.select(); sound.drop(); secret('D');
    if (pending && crt.target === 0) openScreen();      // put down before the screen came for its solve: the screen comes all the same (3.0.8)
    return true;
  }
  // The screen, close. A tap on the iCube takes the camera to its screen, square on, the screen four fifths of the
  // frame across (or two thirds up and down, on a wide one) so that the iCube's face is seen round it, and the room
  // beyond the iCube fades to dark. A tap, a pull down
  // or a slide to the right brings the room back; the pull and the slide draw it back with the finger first.
  const SCR_W = 0.272, SCR_H = 0.204, SCR_R = 0.016;
  const SCR_K = ICM ? ICM.k : 1;                         // the ICM's tube is smaller
  const crt = { v: 0, vel: 0, target: 0, e: 0, held: false, at: V3(), n: V3(), cam: V3(), edge: [], hit: null, step: 0, stepT: 0, up: V3(), look: V3(), fast: false, k: 0, kv: 0 };
  (function placeScreen() {
    screenMesh.updateMatrixWorld();
    crt.at.set(0, 0, TUBE.sag + 0.001).applyMatrix4(screenMesh.matrixWorld);   // the middle of the tube's face
    crt.up.set(0, 1, 0).transformDirection(screenMesh.matrixWorld);
    crt.n.set(0, 0, 1).transformDirection(screenMesh.matrixWorld);
    // its outline, a rounded rectangle: the dark is cut round it
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], k) => {
      for (let i = 0; i <= 5; i++) {
        const a = (k + i / 5) * Math.PI / 2;
        crt.edge.push(V3(sx * (SCR_W / 2 - SCR_R) + SCR_R * Math.cos(a), sy * (SCR_H / 2 - SCR_R) + SCR_R * Math.sin(a), 0.002).applyMatrix4(screenMesh.matrixWorld));
      }
    });
    // what a tap finds it by: a box round the whole iCube, never drawn
    const hitBox = new T.Mesh(ICM ? new T.BoxGeometry(0.52, 0.43, 0.39) : new T.BoxGeometry(0.4, 0.4, 0.46), new T.MeshBasicMaterial());
    hitBox.position.set(0, ICM ? 0.215 : 0.2, ICM ? 0 : -0.01); hitBox.updateMatrix();
    const mc = ICM || ICUBE;
    hitBox.applyMatrix4(M4(mc.x, mc.y, mc.z, mc.ry)); hitBox.updateMatrixWorld(true);
    crt.hit = hitBox;
  })();
  const shroud = document.createElement('div'); shroud.className = 'shroud'; canvas.after(shroud);
  const scrRay = new T.Raycaster(), scrNdc = new T.Vector2(), shP = V3();
  let shroudOn = false;
  function onICube(x, y) {
    scrNdc.set((x - box.x) / box.w * 2 - 1, -((y - box.y) / box.h) * 2 + 1);
    scrRay.setFromCamera(scrNdc, camera);
    return scrRay.intersectObject(crt.hit, false).length > 0;
  }
  // What the screen's glass reflects: the room as the screen sees it, caught from just in front of the glass the first
  // time the screen is opened (until then, the room as the puzzle sees it). The puzzles are left out, as in the room's
  // own capture: the one in hand steps aside while the screen is close.
  let glassEnv = null;
  function captureGlass() {
    if (TOON || glassEnv) return;
    glassEnv = new T.WebGLCubeRenderTarget(256, { type: RT_TYPE, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    const cam = new T.CubeCamera(0.02, 30, glassEnv);
    cam.position.copy(crt.at).addScaledVector(crt.n, 0.03);
    puzzles.forEach((P) => { P.group.visible = false; }); glassMesh.visible = false;
    renderer.autoClear = true; cam.update(renderer, scene); renderer.autoClear = false;
    puzzles.forEach((P) => { P.group.visible = !P.away; }); glassMesh.visible = true;
    crtGlassMat.envMap = glassEnv.texture; crtGlassMat.needsUpdate = true;
  }
  const ASIDE = V3(0.55, 0.15, 0.35);                   // where the puzzle in hand goes while the screen is close: out of the camera's way
  function openScreen(fromMenu = false) {
    if (crt.target === 1) return false;
    captureGlass();
    crt.target = 1; host.classList.add('crt'); toPage(0, true); dirTo(0, true);
    if (pending) { crt.fast = true; startEntry(pending); pending = null; }   // a new entry: a quick zoom, straight to the keyboard
    else if (LAB === 'amber' && !lab.done && !fromMenu) { crt.fast = true; startEntry(null); }   // the amber snippet offers one anyway, once, so the keyboard can be tried
    // One Cube OS (3.0.3), whichever way the screen is opened (the menu, a pull down from the ottoman, a tap or a press on
    // the iCube, an entry): from the ottoman, its directory; with a puzzle in hand, or an entry for one, that puzzle's top
    // ten inside it, its window's triangle a tap away from the directory. Never the last five seen, left on the screen.
    if (OS) {
      os.on = true; os.shakeKey = null; os.zoom = null;
      if (lab.on) os.page = 'table';
      else if (A && BOARDS[boardKey(A)]) { os.page = 'table'; shownKey = boardKey(A); }   // (Rush's cube: RUSH's top ten; never a table it has none of, which stopped the screen there)
      else os.page = 'dir';
      redrawScreen();
    }
    syncBoards();                                      // the world's fives as they are now
    haptic.select(); sound.swish();
    return true;
  }
  function closeScreen() {
    if (crt.target === 0 || lab.on) return false;       // while an entry is going in nothing closes it, by any way (3.0.8): its initials have to go in, and its row finishes its way
    crt.target = 0; crt.held = false; crt.fast = false; host.classList.remove('crt');
    if (os.on) { os.on = false; os.page = 'dir'; os.shakeKey = null; os.zoom = null; redrawScreen(); }
    haptic.select(); sound.swish();
    return true;
  }
  const redrawScreen = () => { drawScreen(screenCanvas.getContext('2d'), screenCanvas.width, screenCanvas.height, crt.step); screenTex.needsUpdate = true; plate.dirty = true; };

  /* The machine's line, at the top right of the frame in the screen's letters: what the puzzle in hand is doing and,
     once it is being solved, its clock. INSERT CUBE with none in hand; MIXING... while it mixes itself; READY; then
     the clock, hours, minutes and seconds (the hundredths are counted, not shown), from the first swipe on the rings, however it ends (a turn of the whole puzzle does not
     count). The clock stops when the puzzle is put down or the app is left, and goes on at its next turn of a layer.
     A hold that solves it shows GAME OVER while it solves, then MIX IT. Solved by hand, the clock stops on its time. */
  const hud = document.createElement('canvas'); hud.className = 'hud'; hud.setAttribute('aria-live', 'polite'); shroud.after(hud);
  let hudText = '';
  const runOf = (P) => P.run || (P.run = { state: 'ready', t: 0, t0: 0 });
  const clock = (sec) => hms(sec);                     // as a time shows: hours, minutes, seconds, hundredths
  function hudLine() {
    if (crt.target === 1) return lab.on ? (lab.lose ? 'YOU LOSE' : 'CONGRATS!!') : 'BACK';   // close to the screen: the way back (a tap on it), or the cheer for a new entry (or the jeer, for a time out of the ten)
    if (!A) return 'INSERT CUBE';
    if (lockUI.on && lockUI.P === A) return 'LOCKED';
    const r = runOf(A);
    if (A.master && r.state !== 'mixing') return 'RUSH MODE';
    if (r.state === 'mixing') return 'MIXING...';
    if (r.state === 'over') return 'GAME OVER';
    if (r.state === 'mixit') return 'MIX IT';
    if (r.state === 'timing') return clock((performance.now() - r.t0) / 1000);
    if (r.state === 'paused' || r.state === 'done') return clock(r.t);
    return 'READY';
  }
  // The iCube's boxes (the line at the top right, the version): a word on paper in an ink line with its corners rounded
  // off, and an ink lip under it and to its right; inverted (ink, its word and line in paper) for the clock.
  // (CRTV) a canvas of the machine's letters through a CRT's mask: its stripes of red, green and blue, a cell to a
  // triad, and a dark line under every row of cells, multiplied over what is drawn (its own outline kept), in the
  // stylesheet's tokens (--crt-cell, --crt-r, --crt-g, --crt-b, --crt-scan)
  // (CRTV) The machine's pixels as a CRT's beam draws them (Marcos, 1 Dec: "the idea of the crtv approach is to make the
  // app feel smoother whilst keeping the old school pixel design, clearer, not blurrier"): not soft, smooth. The grid of
  // pixels is read as a field (each pixel's value spread to its neighbours' middles, bilinear) and cut at its middle,
  // with an edge one device pixel wide: a straight side stays exactly where the pixels' edge was, an outer corner rounds
  // by half a pixel, a step of a diagonal joins its neighbour into a line. Crisp, and smoother; the pixels still there.
  function rgbaOf(col) {
    if (rgbaCache.has(col)) return rgbaCache.get(col);
    const k = document.createElement('canvas'); k.width = k.height = 1; const q = k.getContext('2d'); q.fillStyle = col; q.fillRect(0, 0, 1, 1);
    const v = q.getImageData(0, 0, 1, 1).data, o = [v[0], v[1], v[2], v[3] / 255]; rgbaCache.set(col, o); return o;
  }
  // Drawn as shapes, edges the canvas's own: each pixel a square whose open corners (nothing beside them, nothing across)
  // are rounded; an inside corner filled with a small curve; two pixels that only touch at a corner joined by a band at
  // 45°, so a staircase reads as the line it stands for and a stroke never breaks.
  function smoothCells(at, w, h, k, col) {               // at(i, j): set or not; k: device pixels to a pixel; a canvas of it in col
    const W = Math.max(1, Math.ceil(w * k)), H = Math.max(1, Math.ceil(h * k)), out = document.createElement('canvas'); out.width = W; out.height = H;
    const q = out.getContext('2d'), v = (i, j) => i >= 0 && j >= 0 && i < w && j < h && !!at(i, j);
    q.fillStyle = Array.isArray(col) ? 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + col[3] + ')' : col;
    const rr = PX_ROUND * k, ff = PX_FILLET * k, bb = PX_BRIDGE * k;
    q.beginPath();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i * k, y = j * k;
      if (v(i, j)) {
        const open = (dx, dy) => !v(i + dx, j) && !v(i, j + dy) && !v(i + dx, j + dy);   // a corner with nothing beside it or across it
        q.roundRect(x, y, k, k, [open(-1, -1) ? rr : 0, open(1, -1) ? rr : 0, open(1, 1) ? rr : 0, open(-1, 1) ? rr : 0]);
        // joined across a corner: to the lower right, and to the lower left
        if (v(i + 1, j + 1) && !v(i + 1, j) && !v(i, j + 1)) { const px = x + k, py = y + k; q.moveTo(px, py); q.lineTo(px + bb, py); q.lineTo(px, py - bb); q.closePath(); q.moveTo(px, py); q.lineTo(px - bb, py); q.lineTo(px, py + bb); q.closePath(); }
        if (v(i - 1, j + 1) && !v(i - 1, j) && !v(i, j + 1)) { const px = x, py = y + k; q.moveTo(px, py); q.lineTo(px - bb, py); q.lineTo(px, py - bb); q.closePath(); q.moveTo(px, py); q.lineTo(px + bb, py); q.lineTo(px, py + bb); q.closePath(); }
      } else {                                           // an inside corner, filled with a little curve
        const fil = (dx, dy, cx, cy) => {
          if (!v(i + dx, j) || !v(i, j + dy)) return;
          const sx = dx < 0 ? 1 : -1, sy = dy < 0 ? 1 : -1;   // from the corner, into the cell
          q.moveTo(cx, cy); q.lineTo(cx + sx * ff, cy); q.quadraticCurveTo(cx, cy, cx, cy + sy * ff); q.closePath();
        };
        fil(-1, -1, x, y); fil(1, -1, x + k, y); fil(1, 1, x + k, y + k); fil(-1, 1, x, y + k);
      }
    }
    q.fill();
    return out;
  }
  // a canvas drawn in whole pixels (k device pixels each, from ox, oy) drawn again smooth: its colours read at each
  // pixel's middle; the most of them laid down first under all the rest, then each other colour over it
  function crtSmooth(c, k, ox = 0, oy = 0) {
    if (!CRTV || !c.width || !c.height || k < 2) return;
    const g = c.getContext('2d'), src = g.getImageData(0, 0, c.width, c.height).data;
    const w = Math.floor((c.width - ox) / k + 0.01), h = Math.floor((c.height - oy) / k + 0.01);
    if (w < 1 || h < 1) return;
    const id = new Int16Array(w * h).fill(-1), cols = [], counts = [], keyOf = new Map();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = (Math.min(c.height - 1, Math.floor(oy + (j + 0.5) * k)) * c.width + Math.min(c.width - 1, Math.floor(ox + (i + 0.5) * k))) * 4;
      if (src[p + 3] < 8) continue;
      const key = src[p] + ',' + src[p + 1] + ',' + src[p + 2] + ',' + src[p + 3];
      let n = keyOf.get(key); if (n === undefined) { n = cols.length; keyOf.set(key, n); cols.push([src[p], src[p + 1], src[p + 2], src[p + 3] / 255]); counts.push(0); }
      id[j * w + i] = n; counts[n]++;
    }
    if (!cols.length) return;
    const order = cols.map((_, n) => n).sort((x, y) => counts[y] - counts[x]);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    order.forEach((n, z) => g.drawImage(smoothCells(z === 0 ? (i, j) => id[j * w + i] >= 0 : (i, j) => id[j * w + i] === n, w, h, k, cols[n]), ox, oy));
    g.restore();
  }
  function glyphSprite(ch, k, col) {                     // a letter of the machine's, smooth, once for each size and colour
    const key = ch + '|' + k + '|' + col;
    let sp = glyphSprites.get(key);
    if (!sp) { const rows = GLYPH[ch] || []; sp = smoothCells((i, j) => !!(rows[j] & (16 >> i)), 5, 7, k, col); glyphSprites.set(key, sp); }
    return sp;
  }
  let crtPat = null;
  function crtMask(c) {
    if (!c.width || !c.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!crtPat || crtPat.dpr !== dpr) {
      const cs = getComputedStyle(host), tk = (n, f) => cs.getPropertyValue(n).trim() || f;
      const cell = Math.max(2, Math.round((parseFloat(tk('--crt-cell', '2')) || 2) * dpr)), cut = Math.round(cell * 0.67);
      const scan = document.createElement('canvas'); scan.width = 1; scan.height = cell;
      const r = scan.getContext('2d'); r.fillStyle = tk('--crt-scan', 'rgba(0,0,0,0)'); r.fillRect(0, cut, 1, cell - cut);
      crtPat = { dpr, scan, keep: document.createElement('canvas') };
    }
    const k = crtPat.keep; k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0);
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(crtPat.scan, 'repeat'); g.fillRect(0, 0, c.width, c.height);   // the screen's lines, multiplied in,
    g.globalCompositeOperation = 'destination-in'; g.drawImage(k, 0, 0);   // its own outline kept
    g.restore();
  }
  // (CRTV) Frames in the machine's pixels (Marcos, 1 Dec: "The key is in the borders ... Strokes in and out of the ui
  // elements are the biggest issue"): a box's line and corners drawn by the browser are smooth, at the screen's own fine
  // pixels, beside letters made of pixels two points wide, and they do not belong together. So each framed box in the
  // trial is drawn again on the letters' grid: its corners stepped a pixel at a time from its own radius, its line a
  // pixel thick, the lip it stands on a pixel or two deep; as nine slices (border-image), so it stretches to any size and
  // its corners never change. Its colours, lip and shade are the stylesheet's (--px-*); pressed or on, another image.
  const PXU = 2, pxImgs = new Map();
  function pxImage(r, line, lip, ink, fill, dpr, ring) {   // r: corner radii in pixels (top left, top right, bottom right, bottom left); ring: [gap, width] of a ring round it, or none
    const [rg, rw] = ring || [0, 0], m = rw ? rg + rw : 0;
    const key = [r.join(), line, lip, ink, fill, dpr, rg, rw].join('|');
    if (pxImgs.has(key)) return pxImgs.get(key);
    const L = Math.max(r[0], r[3], line), R = Math.max(r[1], r[2], line), Tp = Math.max(r[0], r[1], line), B = Math.max(r[2], r[3], line);
    const W0 = L + 1 + R, Hs0 = Tp + 1 + B, W = W0 + 2 * m, Hs = Hs0 + 2 * m, H = Hs + lip;
    const round = (x, y, t) => {                         // in the box grown by t on every side, its corners by t too (x, y from the image's corner)
      const xx = x - m + t, yy = y - m + t, w = W0 + 2 * t, hh = Hs0 + 2 * t;
      if (xx < 0 || yy < 0 || xx >= w || yy >= hh) return false;
      const cn = [[r[0] + t, xx, yy], [r[1] + t, w - 1 - xx, yy], [r[2] + t, w - 1 - xx, hh - 1 - yy], [r[3] + t, xx, hh - 1 - yy]];   // each corner, from its own edges
      for (const [rr, cx, cy] of cn) if (rr > 0 && cx < rr && cy < rr) { const dx = rr - (cx + 0.5), dy = rr - (cy + 0.5); if (dx * dx + dy * dy > rr * rr) return false; }
      return true;
    };
    const inShape = (x, y) => round(x, y, 0), inRing = (x, y) => !!rw && round(x, y, m) && !round(x, y, rg);
    const depth = (x, y) => { for (let d = 1; d <= line; d++) if (!inShape(x - d, y) || !inShape(x + d, y) || !inShape(x, y - d) || !inShape(x, y + d)) return d; return line + 1; };
    const s = PXU * dpr, cw = Math.ceil(W * s), ch = Math.ceil(H * s), mk = () => { const k = document.createElement('canvas'); k.width = cw; k.height = ch; return k; };
    // smooth from its pixels, as the letters are (the paper under all of it, the ink over)
    const isInk = (x, y) => (inShape(x, y) ? !!line && depth(x, y) <= line : inRing(x, y) || (() => { for (let d = 1; d <= lip; d++) if (inShape(x, y - d)) return true; return false; })());
    const isAny = (x, y) => inShape(x, y) || isInk(x, y);
    const c = mk(), g = c.getContext('2d');
    g.drawImage(smoothCells(isAny, W, H, s, fill), 0, 0);
    g.drawImage(smoothCells(isInk, W, H, s, ink), 0, 0);
    const px = (n) => n * PXU + 'px';
    const out = { url: 'url(' + c.toDataURL() + ')', slice: [Tp + m, R + m, B + lip + m, L + m].map((n) => Math.round(n * s)).join(' '), width: [Tp + m, R + m, B + lip + m, L + m].map(px).join(' '), out: [m, m, m + lip, m].map(px).join(' ') };
    pxImgs.set(key, out);
    return out;
  }
  const PXF = ['.log .os-key', '.log-close', '.roll-card', '.roll-switch', '.sw-knob', '.os-alert', '.os-fab', '.os-card', '.update-toast', '.log-es-note',
    '.sit-card', '.sit-ok', '.kb', '.key', '.entry-line', '.confirm', '.confirm-row button', '.confirm-head', '.bee-thanks', '.cube-tip',
    '.bk-card', '.bk-tab', '.bk-anim', '.bk-key', '.bk-hero', '.bk-btn'].join(', ');   // every framed box of Cube OS's
  function pxFrame(el) {
    const cs = getComputedStyle(el), dpr = Math.min(window.devicePixelRatio || 1, 3), tk = (n, f) => cs.getPropertyValue(n).trim() || f;
    if (!el.pxR) {                                      // its own corners and line, read once (before it is dressed)
      const rad = (v) => { const q = String(v).split(' ').map(parseFloat).filter((n) => !isNaN(n)); return Math.round((q.length ? q.reduce((a, b) => a + b, 0) / q.length : 0) / PXU); };
      const bw = parseFloat(cs.borderTopWidth) || 0;
      el.pxR = { r: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(rad), bw, line: bw > 0 ? Math.max(1, Math.round(bw / PXU)) : 0 };
    }
    const { r, bw, line } = el.pxR, lip = parseInt(tk('--px-lip', '0'), 10) || 0, lipOn = parseInt(tk('--px-lip-on', String(lip)), 10) || 0;
    const ink = tk('--px-line', '#000'), fill = tk('--px-fill', '#fff'), fillOn = tk('--px-fill-on', fill), ring = tk('--px-ring', '').split(/\s+/).map((n) => parseInt(n, 10)).filter((n) => !isNaN(n));
    const rg = ring.length === 2 ? ring : null;
    const a = pxImage(r, line, lip, ink, fill, dpr, rg), b = pxImage(r, line, lipOn, ink, fillOn, dpr, rg), st = el.style;
    st.setProperty('--pf', a.url); st.setProperty('--pf-slice', a.slice); st.setProperty('--pf-width', a.width); st.setProperty('--pf-out', a.out);
    st.setProperty('--pf-on', b.url); st.setProperty('--pf-on-slice', b.slice); st.setProperty('--pf-on-width', b.width); st.setProperty('--pf-on-out', b.out);
    st.setProperty('--pf-bw', bw + 'px');
    el.classList.add('pxf');
  }
  function pxFrames(root) { if (!CRTV || !root.querySelectorAll) return; if (root.matches && root.matches(PXF)) pxFrame(root); for (const el of root.querySelectorAll(PXF)) pxFrame(el); }
  function macBox(c, text, S, inv) {
    text = tr(text);
    const dpr = Math.min(window.devicePixelRatio || 1, 3), tw = text.length * 7 - 2, bw = tw + 10, bh = 13, w = (bw + 1) * S, h = (bh + 1) * S;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.style.width = w + 'px'; }
    if (c.height !== Math.round(h * dpr)) { c.height = Math.round(h * dpr); c.style.height = h + 'px'; }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const fg = inv ? CRT.off : CRT.ink, bg = inv ? CRT.ink : CRT.off, px = (x, y, pw, ph) => g.rect(x * S, y * S, pw * S, ph * S);
    g.fillStyle = CRT.ink; g.beginPath(); px(2, bh, bw - 1, 1); px(bw, 2, 1, bh - 1); g.fill();   // the lip
    g.fillStyle = bg; g.beginPath(); px(1, 1, bw - 2, bh - 2); g.fill();
    g.fillStyle = inv ? CRT.off : CRT.ink; g.beginPath(); px(1, 0, bw - 2, 1); px(1, bh - 1, bw - 2, 1); px(0, 1, 1, bh - 2); px(bw - 1, 1, 1, bh - 2); g.fill();
    g.fillStyle = fg; g.beginPath();
    for (let i = 0; i < text.length; i++) { const rows = GLYPH[text[i]]; if (!rows) continue; for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) px(5 + i * 7 + j, 3 + r, 1, 1); }
    g.fill();
    if (CRTV) { crtSmooth(c, S * dpr); crtMask(c); }     // (the trial: smooth, through the screen's lines)
  }
  onLang.push(() => { hudText = ''; drawHud(); });
  const hudTaps = (text) => text === 'BACK' || text === 'INSERT CUBE' || text === 'READY' || text === 'MIX IT' || (/^\d/.test(text) && !!A);   // the clock too: a tap pauses it
  function drawHud() {
    const text = hudLine(); if (text === hudText) return;
    hudText = text;
    if (MAC) {
      macBox(hud, text, 2, /^\d/.test(text));
      if (!/^\d/.test(text)) hud.setAttribute('aria-label', tr(text));
      if (hudTaps(text)) { hud.setAttribute('role', 'button'); hud.tabIndex = 0; } else { hud.removeAttribute('role'); hud.removeAttribute('tabindex'); }
      hud.classList.toggle('tap', hudTaps(text) && text !== 'BACK');
      return;
    }
    const S = 2, pad = 8, dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = (text.length * 7 - 2) * S + pad * 2, h = 7 * S + pad * 2;
    if (hud.width !== Math.round(w * dpr)) { hud.width = Math.round(w * dpr); hud.style.width = w + 'px'; }
    if (hud.height !== Math.round(h * dpr)) { hud.height = Math.round(h * dpr); hud.style.height = h + 'px'; }
    const g = hud.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const chip = /^\d/.test(text);                       // the clock is a bar of light with dark figures; words are lit letters
    if (chip) { g.fillStyle = CRT.ink; g.shadowColor = CRT.ink; g.shadowBlur = 6; g.fillRect(pad - 5, pad - 5, w - 2 * pad + 10, h - 2 * pad + 10); g.shadowBlur = 0; }
    g.beginPath();
    for (let c = 0; c < text.length; c++) {
      const rows = GLYPH[text[c]]; if (!rows) continue;
      for (let r = 0; r < 7; r++) for (let i = 0; i < 5; i++) if (rows[r] & (16 >> i)) g.rect(pad + (c * 7 + i) * S, pad + r * S, S, S);
    }
    if (chip) { g.fillStyle = CRT.off; g.fill(); }
    else {
      g.fillStyle = '#000'; g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 8; g.fill(); g.fill();   // a dark halo, so it reads on a light patch of the room
      g.fillStyle = CRT.ink; g.shadowColor = CRT.ink; g.shadowBlur = 5; g.fill(); g.shadowBlur = 0; g.fill();
    }
    if (!/^\d/.test(text)) hud.setAttribute('aria-label', text);   // the words, not every hundredth of the clock
    if (hudTaps(text)) { hud.setAttribute('role', 'button'); hud.tabIndex = 0; } else { hud.removeAttribute('role'); hud.removeAttribute('tabindex'); }
    hud.classList.toggle('tap', hudTaps(text) && text !== 'BACK');
  }
  const hudPress = () => {
    if (hudText === 'BACK') closeScreen();
    else if (hudText === 'INSERT CUBE') { shakeCubes(); secret('I'); }
    else if (hudText === 'READY' && A) { A.shakeT = -0.0001; glowDots(A, 120); haptic.select(); secret('R'); }   // READY: the puzzle in hand jiggles, as the ottoman's do, and its rings light up twice
    else if (/^\d/.test(hudText) && A) clockTap();
    else if (hudText === 'MIX IT' && A && !seq.running) { haptic.select(); runSequence(true); }   // MIX IT: it mixes itself up, to READY
  };
  hud.addEventListener('click', hudPress);
  /* Paused: the room goes dark under the line at the top right, PAUSE in the middle with its sign above it. The dark
     takes every touch, so nothing reaches the puzzle, and a touch anywhere lifts it: the rings light up twice, and
     the clock waits, stopped, for the first turn of the puzzle or of a layer (moved, finishTurn) to go on. Beside the
     clock, from its first second, a sign of how it stands: ▶ while it runs, ‖ while it is stopped; a tap on it does
     what a tap on the clock does: pauses it, or lifts the dark (or, the dark lifted, brings it back). */
  const pauseWrap = document.createElement('div'); pauseWrap.className = 'pause-wrap'; pauseWrap.setAttribute('role', 'status'); ariaT(pauseWrap, 'Paused');
  pauseWrap.append(pixelCanvas('‖', 7, MAC ? 0 : 12, MAC ? 0 : 9), pixelCanvas('PAUSE', 5, MAC ? 0 : 12, MAC ? 0 : 9));
  hud.before(pauseWrap);
  // the touch that lifts it is the dark's to the end: it is held until the finger leaves, so it turns nothing as it fades
  pauseWrap.addEventListener('pointerdown', () => { if (!pausedOn) return; pauseWrap.classList.add('hold'); unpause(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) pauseWrap.addEventListener(ev, () => pauseWrap.classList.remove('hold'));
  pauseWrap.addEventListener('touchstart', () => {}, { passive: true });
  const playBtn = document.createElement('button'); playBtn.type = 'button'; playBtn.className = 'hud-play'; playBtn.tabIndex = -1;
  hud.after(playBtn);
  let playSign = '';
  function drawPlay(sign) {                             // in a box of its own like the clock's; lit, without the iCube, as the line's words are
    if (sign === playSign) return;
    playSign = sign; playBtn.setAttribute('aria-label', tr(sign === '‖' ? 'Play' : 'Pause'));   // what a tap does
    if (MAC) macBox(playBtn.firstChild || playBtn.appendChild(document.createElement('canvas')), sign, 2, false);
    else playBtn.replaceChildren(pixelCanvas(sign, 2, 8, 5));
  }
  drawPlay('▶');
  onLang.push(() => { const sg = playSign; playSign = ''; drawPlay(sg); });
  playBtn.addEventListener('click', () => clockTap());
  function clockTap() {
    if (!A) return;
    const r = runOf(A);
    if (r.state === 'timing') { stopClock(A, 'paused'); haptic.select(); }
    else if (r.state === 'paused') { if (r.veil) unpause(); else { r.veil = true; haptic.select(); } }
  }
  function unpause() {                                  // the dark lifted: the rings light, and the clock stays as it is until a turn
    const r = A && runOf(A);
    if (!r || r.state !== 'paused' || !r.veil) return;
    r.veil = false; haptic.select(); glowDots(A, 250);
  }
  let pausedOn = false, playOn = false, playAt = '';
  function updatePause() {
    const st = A && crt.target !== 1 && !(lockUI.on && lockUI.P === A) ? runOf(A).state : '';
    const shown = st === 'paused' || st === 'timing', on = st === 'paused' && !!runOf(A).veil;
    if (shown) {
      drawPlay(st === 'paused' ? '‖' : '▶');
      const at = (18 + (parseFloat(hud.style.width) || 0) + (MAC ? 8 : 0)) + 'px'; if (at !== playAt) { playAt = at; playBtn.style.right = at; }
    }
    if (shown !== playOn) { playOn = shown; playBtn.classList.toggle('on', shown); playBtn.tabIndex = shown ? 0 : -1; }
    if (on !== pausedOn) { pausedOn = on; host.classList.toggle('paused', on); }
  }
  hud.addEventListener('keydown', (e) => { if (hudTaps(hudText) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hudPress(); } });
  // A way to open the next locked puzzle without finishing one (Marcos's, kept out of the changelog): a set run of
  // taps and picks, in this order, nothing else between them
  const SECRET = ['I', 'I', 'Pcube2', 'R', 'D', 'I', 'I'];
  let said = [];
  function secret(t) {
    if (!LOCKS) return;
    if (t === 'R' && said[said.length - 1] === 'R') return;   // READY tapped again: the same step
    said.push(t); if (said.length > SECRET.length) said.shift();
    if (said.length === SECRET.length && said.every((x, i) => x === SECRET[i]) && puzzles.some(isLocked)) {
      said = []; keys++;
      if (!LAB) { try { localStorage.setItem(KEYS_KEY, String(keys)); } catch { /* kept for this visit */ } }
    }
  }
  // INSERT CUBE, tapped: the puzzles on the ottoman shake, one after another from left to right, to say where to go
  function shakeCubes() {
    if (A) return;
    const order = puzzles.filter((P) => !P.away && !P.fall && !P.teaser).sort((a, b) => onScreen(a).x - onScreen(b).x);   // (not the worn cube: it is no place to go yet)
    order.forEach((P, i) => { P.shakeT = -0.11 * i; });   // each starts 0.11 s after the one before
    haptic.select();
  }
  const shakeQ = new T.Quaternion(), shakeE = new T.Euler();
  function startClock(P) {                              // a layer has turned: the clock runs, from naught or on from where it stopped
    if (P.master) return;                               // the teaching cube keeps no time
    const r = runOf(P), now = performance.now();
    if (r.state === 'ready') { r.t = 0; r.t0 = now; r.state = 'timing'; }
    else if (r.state === 'paused' && !r.veil) { r.t0 = now - r.t * 1000; r.state = 'timing'; }   // not while the dark is down: not even a turn that was under way
  }
  function stopClock(P, to) { const r = runOf(P); if (r.state === 'timing') { r.t = (performance.now() - r.t0) / 1000; r.state = to; r.veil = to === 'paused'; } }   // paused: the dark comes down
  let checkUpdate = () => {}, updateTick = () => {};   // a new version on the server (see below)
  let updateOffered = () => false, verFlapping = false;   // the two never show at once: a newer version waiting on the server, and this one's flaps on the button
  const onHidden = () => {
    if (document.hidden) { if (A) stopClock(A, 'paused'); tmSend(true); paceEnd(); checkUpdate(false); }
    else { pace.settle = 30; pace.buf.length = 0; syncBoards(); checkUpdate(true); }   // back on screen: what is unsent goes, and the world's fives come in as they are now; the first frames after a pause say nothing of the pace; and is there a newer version?
  };
  document.addEventListener('visibilitychange', onHidden);
  const tmPageHide = () => tmSend(true);
  window.addEventListener('pagehide', tmPageHide);

  /* A new entry in a puzzle's five. A solve by hand brings the screen up once the puzzle has celebrated, a time out
     of the top ten too, under YOU LOSE (a lab offers one anyway, with a sample time, so the keyboard can be tried). Under the screen, a
     keyboard of the screen's letters types the initials: three letters, DEL takes one back, END keeps them. */
  let drawLine = () => {}, openConfirm = () => {}, closeConfirm = () => false, drawChip = () => {}, launchChip = () => {}, placeChip = () => {}, chipC_reset = () => {}, drawChipMerge = () => {};
  const fly = { on: false, p: 0, v: 0, w: 0, wv: 0, landed: false, bx: 0, by: 0, bw: 1 };
  // where row k of the five sits on the screen as the camera sees it now, in the page's pixels: its middle and the
  // width of its bar of light (the table draws it BAR_W of the screen's 160 pixels wide, 12 apart from row 55)
  const rowV = V3();
  function rowOnScreen(rank) {
    const at = (px, py) => {
      let xn = px / CRT.w * 2 - 1, yn = 1 - py / CRT.h * 2;
      const k = 1 - 0.06 * (1 - (xn * xn + yn * yn) / 2); xn /= k; yn /= k;   // the picture's swell, undone
      rowV.set(xn * TUBE.a, yn * TUBE.b, tubeZ(xn * TUBE.a, yn * TUBE.b)).applyMatrix4(screenMesh.matrixWorld).project(camera);
      return [box.x + (rowV.x + 1) / 2 * box.w, box.y + (1 - rowV.y) / 2 * box.h];
    };
    const cx = ROW_X - 4 + BAR_W / 2, cy = ROW_Y + 3.5 + 12 * rank - pg.y, l = at(cx - BAR_W / 2, cy), r = at(cx + BAR_W / 2, cy), c = at(cx, cy);
    return { x: c[0], y: c[1], w: Math.hypot(r[0] - l[0], r[1] - l[1]) };
  }
  {
    const kb = document.createElement('div'); kb.className = 'kb'; kb.setAttribute('role', 'group'); ariaT(kb, 'Initials');
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat(['DEL', 'END']).forEach((k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = k === 'END' ? 'key end' : 'key'; if (k === 'DEL' || k === 'END') ariaT(b, k === 'DEL' ? 'Delete' : 'Done'); else b.setAttribute('aria-label', k);
      const c = document.createElement('canvas'), S = k.length > 1 ? 2 : 3, dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = (k.length * 7 - 2) * S, h = 7 * S;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.beginPath();
      for (let i = 0; i < k.length; i++) { const rows = GLYPH[k[i]]; for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) g.rect((i * 7 + j) * S, r * S, S, S); }
      g.fillStyle = PIX; g.fill();
      b.appendChild(c); b.addEventListener('click', () => typeKey(k)); kb.appendChild(b);
    });
    kb.addEventListener('touchstart', () => {}, { passive: true });   // so that iOS shows a key as pressed
    if (MAC) kb.prepend(macTitle('INITIALS'));            // dressed as the app is: the keys in a window of their own
    hud.after(kb);
    // the entry, not placed yet: its time and the three places for initials, floating over the blurred iCube
    const line = document.createElement('div'); line.className = 'entry-line'; line.setAttribute('aria-live', 'polite');
    const chipC = document.createElement('canvas'); chipC.className = 'chip';
    const ini = document.createElement('canvas'); ini.className = 'ini';
    line.append(chipC, ini); kb.before(line);
    chipC_reset = () => { chipC.style.transform = ''; };
    drawLine = () => { drawPixels(ini, entryInitials(), 3, 10, 6); line.setAttribute('aria-label', shownTime(lab.time).trim() + ' ' + (lab.letters || 'no initials yet')); };
    // a bar of light with dark figures, three times the screen's pixels: the clock while initials are typed, then the
    // whole row (rank, time, initials) with the table's own margins round it, so that it lands on its row exactly
    const GLOW = 6;
    drawChip = (text, padX, padY) => {
      const S = 3, dpr = Math.min(window.devicePixelRatio || 1, 3), tw = (text.length * 7 - 2) * S, th = 7 * S;
      const w = tw + 2 * (padX + GLOW), h = th + 2 * (padY + GLOW);
      chipC.width = Math.round(w * dpr); chipC.height = Math.round(h * dpr); chipC.style.width = w + 'px'; chipC.style.height = h + 'px';
      const g = chipC.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (MAC) {                                         // dressed as the app is: a rim of paper round the ink bar, as the window is round its row
        g.fillStyle = CRT.off; g.fillRect(3, 0, w - 6, h); g.fillRect(0, 3, w, h - 6);
        g.fillStyle = CRT.ink; g.fillRect(GLOW, GLOW, w - 2 * GLOW, h - 2 * GLOW);
      } else { g.fillStyle = CRT.ink; g.shadowColor = CRT.ink; g.shadowBlur = 8; g.fillRect(GLOW, GLOW, w - 2 * GLOW, h - 2 * GLOW); g.shadowBlur = 0; }
      g.beginPath();
      for (let i = 0; i < text.length; i++) { const rows = GLYPH[text[i]]; if (!rows) continue; for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) g.rect(GLOW + padX + (i * 7 + j) * S, GLOW + padY + r * S, S, S); }
      g.fillStyle = CRT.off; g.fill();
    };
    // YES: the row goes into the iCube. It leaves the line and lands on its row of the table on the screen, wherever
    // the camera has that row as it goes in: on a spring, heavy enough to overshoot and squash a little where it lands.
    // A swoosh as it goes, bo-lup as it lands, and there the screen takes it over.
    // the flying row, merging out: only the pixels whose moment has not come
    drawChipMerge = (text, k) => {
      const S = 3, dpr = Math.min(window.devicePixelRatio || 1, 3), g = chipC.getContext('2d'), letters = rowLetters(text);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, chipC.width / dpr, chipC.height / dpr);
      const on = new Path2D(), off = new Path2D();
      for (let j = 0; j < 13; j++) for (let i = 0; i < BAR_W; i++) if (mergeAt(i, j) >= k) (letters.has(i + ',' + j) ? off : on).rect(GLOW + i * S, GLOW + j * S, S, S);
      g.fillStyle = CRT.ink; g.fill(on); g.fillStyle = CRT.off; g.fill(off);
    };
    launchChip = () => {
      chipC.style.transform = '';
      const b = chipC.getBoundingClientRect();
      if (!b.width) { Object.assign(fly, { on: false, p: 1, landed: true }); placedEntry(); return; }
      Object.assign(fly, { on: true, p: 0, v: 0, w: 0, wv: 0, landed: false, bx: b.left + b.width / 2, by: b.top + b.height / 2, bw: b.width - 2 * GLOW });
      sound.swoosh();
    };
    placeChip = (t) => {
      const p = fly.p, arc = -14 * Math.sin(Math.PI * clamp(p, 0, 1)), sc = lerp(1, t.w / fly.bw, p), sq = fly.w;
      chipC.style.transform = 'translate(' + ((t.x - fly.bx) * p).toFixed(1) + 'px,' + ((t.y - fly.by) * p + arc).toFixed(1) + 'px) scale(' + (sc * (1 + sq)).toFixed(3) + ',' + (sc * (1 - sq)).toFixed(3) + ')';
    };
    // END asks first, on a card in the screen's letters: the initials and the time on a bar of light, SAVE?, YES or NO
    const wrap = document.createElement('div'); wrap.className = 'confirm-wrap';
    const card = document.createElement('div'); card.className = 'confirm'; card.setAttribute('role', 'alertdialog'); ariaT(card, 'Save?');
    const head = document.createElement('div'); head.className = 'confirm-head'; const headC = document.createElement('canvas'); head.append(headC);
    const ask = MAC ? macTitle('SAVE?') : pixelCanvas('SAVE?', 4, 0, 0); ask.classList.add('confirm-ask');
    const row = document.createElement('div'); row.className = 'confirm-row';
    const yes = document.createElement('button'); yes.type = 'button'; yes.className = 'confirm-yes'; ariaT(yes, 'Yes'); yes.append(pixelCanvas('YES', 4, 0, 0));
    const no = document.createElement('button'); no.type = 'button'; no.className = 'confirm-no'; ariaT(no, 'Nope, back to the keys'); no.append(pixelCanvas('NOP', 4, 0, 0));   // three letters, as YES: back to the keys, the initials have to go in
    row.append(yes, no); card.append(head, ask, row); wrap.append(card); kb.after(wrap);
    wrap.addEventListener('touchstart', () => {}, { passive: true });
    yes.addEventListener('click', () => keepEntry());
    no.addEventListener('click', () => { if (closeConfirm()) sound.select(); });
    wrap.addEventListener('click', (e) => { if (e.target === wrap && closeConfirm()) sound.select(); });   // a tap beside the card is a no
    openConfirm = () => {
      if (!lab.letters) return;
      drawPixels(headC, lab.letters + '  ' + shownTime(lab.time).trim(), 3, 0, 0);
      wrap.classList.add('open'); haptic.select(); sound.tick();
    };
    closeConfirm = () => { if (!wrap.classList.contains('open')) return false; wrap.classList.remove('open'); haptic.select(); return true; };
  }
  function drawPixels(c, text, S, pad, glow) {          // the machine's letters into a canvas of their size
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = (text.length * 7 - 2) * S + pad * 2, h = 7 * S + pad * 2;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.style.width = w + 'px'; }
    if (c.height !== Math.round(h * dpr)) { c.height = Math.round(h * dpr); c.style.height = h + 'px'; }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.beginPath();
    for (let i = 0; i < text.length; i++) {
      const rows = GLYPH[text[i]]; if (!rows) continue;
      for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) g.rect(pad + (i * 7 + j) * S, pad + r * S, S, S);
    }
    g.fillStyle = PIX;
    if (glow && !MAC) { g.shadowColor = CRT.ink; g.shadowBlur = glow; g.fill(); g.shadowBlur = 0; }
    g.fill();
  }
  // The window's title bar (the app's dress): stripes across, and the title on a clear patch in the middle
  function macTitle(text) {
    const bar = document.createElement('div'); bar.className = 'mac-title';
    const pad = document.createElement('span'); pad.append(pixelCanvas(text, 2, 0, 0)); bar.append(pad);
    return bar;
  }
  /* The version, at the bottom right while a puzzle is chosen, in the machine's letters. A tap opens the list of every
     change, from the app's own changelog: newest first, in the machine's colours. It closes with OK at its foot, a
     pull down from its top, a slide to the right, or a push on past its end. */
  // The machine's letters on a canvas. Each keeps its English (pix.text) and what it shows (pix.shown), so a change of
  // language draws it again in place, or turns it letter by letter (pixFlap). at: what each letter shows mid-turn.
  function paintPix(c, shown, at) {
    const { S, pad, glow } = c.pix, n = shown.length;
    // where each letter goes: seven pixels on for each, as a rule; a canvas can close up its spaces (sp) or its letters
    // (adv) to keep to one line (SUPER PRO 2X DOTS). Placed by what it shows, so letters turning (at) never shift
    const adv = c.pix.adv || 7, sp = c.pix.sp || adv, xs = []; let run = 0;
    for (let i = 0; i < n; i++) { xs.push(run); run += shown[i] === ' ' ? sp : adv; }
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.max(1, (run - (adv - 5)) * S + pad * 2), h = 7 * S + pad * 2;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; }
    c.pix.shown = shown;
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (CRTV && !glow) {                                 // (the trial: each letter smooth, as the beam draws it)
      for (let i = 0; i < n; i++) { const ch = at ? at[i] : shown[i]; if (!GLYPH[ch]) continue; g.drawImage(glyphSprite(ch, S * dpr, PIX), Math.round((pad + xs[i] * S) * dpr), Math.round(pad * dpr)); }
      return;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.beginPath();
    for (let i = 0; i < n; i++) {
      const rows = GLYPH[at ? at[i] : shown[i]]; if (!rows) continue;
      for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) g.rect(pad + (xs[i] + j) * S, pad + r * S, S, S);
    }
    if (glow && !MAC) { g.fillStyle = '#000'; g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = glow + 3; g.fill(); g.fill(); }   // over the room: a dark halo, so they read on a light patch of it
    g.fillStyle = PIX;
    if (glow && !MAC) { g.shadowColor = CRT.ink; g.shadowBlur = glow; g.fill(); g.shadowBlur = 0; }
    g.fill();
  }
  function pixelCanvas(text, S, pad, glow) {
    const c = document.createElement('canvas'); c.pix = { text, S, pad, glow, shown: '' };
    paintPix(c, tr(text)); pixCanvases.add(c);
    return c;
  }
  // Letters as a station's board turns them, left to right: each through a few others, onto nothing (out) or onto its
  // own in the language of the moment (in, the canvas sized to it first)
  const PIX_FL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', PIX_FT = 40;
  function pixFlap(cs, out, done, spread = 340, delay = 0) {
    const runs = cs.map((c) => {
      const sh = out ? c.pix.shown : tr(c.pix.text), n = sh.length, at = out ? [...sh] : new Array(n).fill(' ');
      if (!out) paintPix(c, sh, at);
      return { c, sh, n, at, step: Math.min(30, spread / Math.max(1, n)), turns: [...sh].map(() => 2 + Math.floor(Math.random() * 3)) };
    });
    if (reduceMotion || !runs.length) { for (const r of runs) paintPix(r.c, r.sh, out ? new Array(r.n).fill(' ') : null); done(); return; }
    const t0 = performance.now();
    const frame = (now) => {
      let live = false;
      for (const r of runs) {
        let changed = false;
        for (let i = 0; i < r.n; i++) {
          if (r.sh[i] === ' ') continue;
          const k = Math.floor((now - t0 - delay - i * r.step) / PIX_FT);
          let ch;
          if (k < 0) { live = true; ch = out ? r.sh[i] : ' '; } else if (k < r.turns[i]) { live = true; ch = PIX_FL[(i * 7 + k * 13 + r.n) % PIX_FL.length]; } else ch = out ? ' ' : r.sh[i];
          if (r.at[i] !== ch) { r.at[i] = ch; changed = true; }
        }
        if (changed) paintPix(r.c, r.sh, r.at);
      }
      if (live) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  }
  const VERSION = LAB ? '' : (opts && opts.version) || '';   // a lab is a snippet, not the app: no version, no list of changes
  const APP_VERSION = (opts && opts.version) || '';     // the app's, for Cube OS's menu (tried in the labs, it shows the app's)
  const verNums = (v) => String(v || '').split('.').map((n) => parseInt(n, 10) || 0);
  const verNewer = (a, b) => { const x = verNums(a), y = verNums(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };   // is a past b
  // A new version (3.2.5). An app kept on the home screen is never reloaded unless it is closed for good, so it asks the
  // server for the latest version (opts.latest). Opening, behind the loader, that is the first thing it does: newer, and
  // the room not up yet, it reloads into the new one there and then (once a version, so a stale answer cannot loop it).
  // Coming back on screen, it asks only after a while (RETURN_ASK), in the background: most likely a game is under way,
  // and the return must not feel slowed by a server. Newer then: a little box of Cube OS's drops in from the top (the
  // controls live at the bottom), a pixel reload arrow and the version; a tap reloads past the kept copy. It comes in
  // quietly, no sound, no buzz. A tap (3.2.8): the room fades to black behind it, the box bounces as pressed and its arrow
  // spins, then it fades into the black too, and only then the reload. Which one tells of a new version (Marcos, 1 Dec):
  // found while loading, it is loaded there and then, and Cube OS's button flaps its number in once the room is up;
  // found at a check later, the app already running, nothing is reloaded under the player: this box drops in. Never both
  // at once: the box waits for the flaps to be done, and flaps that would start with a newer one waiting don't. A lab
  // has no server: eva02 tries the box (it drops in a few seconds after the room), eva01 the flaps.
  {
    let el = null, to = '', asked = -1e9, later = 0;
    const RETURN_ASK = 6000;   // six seconds (Marcos, 30 Nov)
    const FRESH_KEY = 'axis-cube-fresh-for';
    const ask = () => {
      const now = performance.now(); if (now - asked < 20000) return; asked = now;   // at most every twenty seconds
      if (LAB) { if (LAB === 'sidebar') to = 'NEXT'; return; }   // eva02's to try; eva01 tries the flaps
      const url = opts && opts.latest; if (!url || !APP_VERSION) return;
      fetch(url + '?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((j) => {
        if (!j || !j.version || !verNewer(j.version, APP_VERSION)) return;
        to = j.version;
        let tried = ''; try { tried = sessionStorage.getItem(FRESH_KEY) || ''; } catch { /* no storage */ }
        if (!shown && tried !== to) { try { sessionStorage.setItem(FRESH_KEY, to); } catch { /* no storage */ } reload(); }   // still behind the loader: straight into the new one
      }).catch(() => { /* offline: next time */ });
    };
    checkUpdate = (back) => { clearTimeout(later); if (back) later = setTimeout(ask, RETURN_ASK); };
    updateOffered = () => !!to;   // back on screen: later, in the background; gone again: not at all
    // the reload arrow, drawn by hand on a grid of 16: a ring two pixels thick, open from twelve to two o'clock, its top
    // end an arrowhead going round, clockwise
    const RELOAD = ['.........#......', '.........##.....', '.....#######....', '...#########....', '..###....##.....', '..##.....#......', '.##.............', '.##..........##.',
      '.##..........##.', '.##..........##.', '.##..........##.', '.##..........##.', '..##........##..', '..###......###..', '...##########...', '.....######.....'];
    const reloadIcon = () => {
      const N = 16, S = 2, c = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 3);
      c.width = N * S * dpr; c.height = N * S * dpr; c.style.width = N * S + 'px'; c.style.height = N * S + 'px';
      const g = c.getContext('2d'); g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); g.fillStyle = CRT.ink;
      RELOAD.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') g.fillRect(x, y, 1, 1); });
      return c;
    };
    const reload = () => { if (LAB) location.reload(); else location.replace(location.pathname + '?fresh=' + Date.now()); };   // past the kept copy: an address with a query is the network's, never the worker's
    let going = false;
    const go = () => {                                   // the room to black, the box pressed and its arrow turning; the box into the black; then the reload
      if (going) return; going = true;
      haptic.select(); sound.select();
      el.classList.remove('press'); el.classList.add('going');
      const veil = document.createElement('div'); veil.className = 'update-veil'; host.append(veil); void veil.offsetWidth; veil.classList.add('on');
      setTimeout(() => el.classList.add('gone'), 520);
      setTimeout(reload, 860);
    };
    updateTick = () => {
      if (going) return;
      const show = !!to && shown && !verFlapping && crt.target === 0 && !host.classList.contains('sheet-up');   // over the play too: it sits at the top, clear of the controls
      if (show && !el) {
        el = document.createElement('button'); el.type = 'button'; el.className = 'update-toast';
        ariaT(el, 'A new version is out: tap to reload');
        const txt = document.createElement('span'); if (to === 'NEXT') textT(txt, 'New version\nTap to reload'); else textT(txt, 'New version {v}\nTap to reload', { v: to });
        el.append(reloadIcon(), txt); host.append(el);
        el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!going) el.classList.add('press'); });
        for (const k of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(k, () => el.classList.remove('press'));
        el.addEventListener('click', (e) => { e.stopPropagation(); go(); });
        void el.offsetWidth;
      }
      if (el && el.classList.contains('on') !== show) el.classList.toggle('on', show);   // quietly
    };
    if (LAB) setTimeout(ask, 6000); else ask();         // opening: the first thing it does, behind the loader
  }
  let logEl = null, logOpen = false, osBack = () => false, osBusy = () => false, bookletOpen = null;   // bookletOpen: the booklet (the Sidecar's start, and a test)
  if (VERSION) {
    const vb = document.createElement('button'); vb.type = 'button'; vb.className = 'ver'; ariaT(vb, 'Version {v}: the changes', { v: VERSION });
    if (MAC) { const c = document.createElement('canvas'); macBox(c, 'V' + VERSION, 2, true); vb.appendChild(c); }   // filled: ink, its number in paper
    else vb.appendChild(pixelCanvas('V' + VERSION, 2, 8, 5));
    vb.addEventListener('click', openLog);
    hud.after(vb);
  }
  // Sound on or off, at the couch's lower left (the version's twin, at the other corner): a speaker with its waves, or
  // crossed out. Every sound, music included; the haptics stay. Kept for the next visit.
  let muted = prefs.kept.muted === true;
  sound.mute(muted);
  // the music's level and the sounds' (Cube OS's audio), 0 to 100 as its bars show them, heard as the square of that
  const aud = { music: 100, sfx: 100 };
  { const k = prefs.kept.aud; if (k) for (const n of Object.keys(aud)) if (Number.isFinite(k[n])) aud[n] = Math.max(0, Math.min(100, k[n])); }
  const keepPrefs = () => prefs.keep({ ctl, aud, muted, lang: LANG });   // the controls, the levels, sound on or off and the language, kept together
  prefs.sync({ ctl, aud, muted, lang: LANG });
  // The language (1 Dec, eva02's trial: Controls, MI HABLO ESPANHOL, and back with I'M A GRINGO), changed where it
  // stands: the other language's words loaded if need be, kept, and every word on the page said again in it. held: the
  // machine's letters the caller turns itself (a board's flap), left as they are.
  async function setLang(next, held) {
    const t0 = performance.now();
    let dict = null;
    if (next === 'es') { try { dict = (await import('./es')).ES; } catch { return false; } }
    if (gone) return false;
    ES = dict; LANG = next; keepPrefs(); prefs.now();
    for (const [el, fn] of resay) { if (el.isConnected) fn(); else resay.delete(el); }
    for (const c of pixCanvases) { if (!c.isConnected) pixCanvases.delete(c); else if (!held || !held.has(c)) paintPix(c, tr(c.pix.text)); }
    for (const f of onLang) f();
    redrawScreen();
    swapMs = performance.now() - t0;
    return true;
  }
  const applyAud = () => { if (sound.levels) sound.levels((aud.music / 100) ** 2, (aud.sfx / 100) ** 2); };
  applyAud();
  const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'mute';
  function drawMute() {
    const sign = muted ? '◄×' : '◄≈';
    mb.setAttribute('aria-label', tr(muted ? 'Sound off: turn it on' : 'Sound on: turn it off')); mb.setAttribute('aria-pressed', String(muted));
    if (MAC) macBox(mb.firstChild || mb.appendChild(document.createElement('canvas')), sign, 2, true);   // filled, as the version is
    else mb.replaceChildren(pixelCanvas(sign, 2, 8, 5));
  }
  drawMute(); onLang.push(drawMute);
  function setMuted(on) {
    muted = on; sound.mute(muted); drawMute();
    if (!muted) sound.select();                         // back on: a bolololip to say so
    keepPrefs();
  }
  mb.addEventListener('click', () => { setMuted(!muted); haptic.select(); });
  hud.after(mb);
  // Cube OS's button (2.5.0): at the ottoman's lower right, the pixel cube with air round it. It opens a
  // menu upward out of itself: CONTROLS, AUDIO, CUBE OS (to the iCube's directory) and the version (the list of
  // changes). Controls and audio are sheets as the list of changes is: they rise over the whole frame, OK at their
  // foot. Their settings are bars of twenty, minus and plus either side. Changed controls are a draft until the sheet
  // is left: then SAVE? asks, YES keeps them, NOP drops them. The audio is heard as it is set, and asks nothing.
  if (OS) {
    host.classList.add('os-fab-on');
    const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'os-fab'; fab.setAttribute('aria-label', 'Cube OS'); fab.setAttribute('aria-expanded', 'false');
    const fabCube = (() => {                            // drawn again when its squares change (a new version's flaps)
      const dpr = Math.min(window.devicePixelRatio || 1, 3), u = Math.max(1, Math.round(1.7 * dpr)), n = 2 * OS_ICON + 2, c = document.createElement('canvas');
      c.width = n * u; c.height = n * u; c.style.width = c.style.height = n * u / dpr + 'px';   // whole device pixels to a pixel of the cube: crisp
      const g = c.getContext('2d');
      const draw = (fills) => { g.clearRect(0, 0, c.width, c.height); g.fillStyle = PIX; pixCube((x, y, w, h) => g.fillRect(x * u, y * u, w * u, h * u), 0, 0, OS_ICON, fills); if (CRTV) crtSmooth(c, u); };
      draw(); c.classList.add('os-fab-cube'); fab.append(c);
      return { c, draw };
    })();
    // The menu opens out of the button in two moves, one running into the other: up first, as wide as the button,
    // then out to the left on a spring. As it widens, its letters come up as a station's board shows them, a flap at
    // a time, the rightmost first: each letter turns through a few others and stops on its own. It folds
    // back the other way, in first and then down. The button makes a button's sound, the letters none.
    const wrap = document.createElement('div'); wrap.className = 'os-wrap';
    const card = document.createElement('div'); card.className = 'os-card'; card.setAttribute('role', 'menu'); card.setAttribute('aria-label', 'Cube OS');
    const inner = document.createElement('div'); inner.className = 'os-card-in'; card.append(inner);
    wrap.append(card); host.append(wrap); host.append(fab);
    const FLAPS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', FLAP_T = 0.04;   // what a flap can show on its way; a turn's time
    const flapRows = [];                                // every label on flaps: { canvas, cells, draw }
    function flapLabel(text, S, own) {                // own: a label of its own, not one of the menu's rows
      const src = text; text = tr(text);
      const dpr = Math.min(window.devicePixelRatio || 1, 3), w = (text.length * 7 - 2) * S, h = 7 * S;
      const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
      const g = c.getContext('2d');
      const L = { canvas: c, S, src, cells: [], set(t) { L.cells = [...t].map((ch, i) => L.cells[i] ? Object.assign(L.cells[i], { ch }) : { ch, from: ' ', to: ' ', left: 0, t: 0, at: 0 }); } };
      L.set(text);
      L.draw = () => {                                  // a turning flap: the new letter's top half over the old one's bottom half, for half a turn
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.beginPath();
        L.cells.forEach((cl, i) => {
          for (let r = 0; r < 7; r++) {
            const rows = GLYPH[r < 4 || cl.t >= FLAP_T / 2 ? cl.to : cl.from]; if (!rows) continue;
            for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) g.rect((i * 7 + j) * S, r * S, S, S);
          }
        });
        g.fillStyle = PIX; g.fill();
        if (CRTV) crtSmooth(c, S * dpr);
      };
      if (!own) flapRows.push(L);
      L.draw();
      return L;
    }
    onLang.push(() => {                                 // the menu's rows in the language of the moment (it is shut: blank, sized afresh)
      for (const L of flapRows) {
        const t = tr(L.src), dpr = Math.min(window.devicePixelRatio || 1, 3), w = (t.length * 7 - 2) * L.S, h = 7 * L.S;
        L.canvas.width = Math.round(w * dpr); L.canvas.height = Math.round(h * dpr); L.canvas.style.width = w + 'px'; L.canvas.style.height = h + 'px';
        L.cells = []; L.set(t); for (const cl of L.cells) { cl.from = cl.to = ' '; } L.draw();
      }
    });
    const blank = () => { for (const L of flapRows) { for (const cl of L.cells) { cl.from = cl.to = ' '; cl.left = 0; cl.t = 0; cl.at = 0; } L.draw(); } };
    const menuOpen = () => wrap.classList.contains('open');
    const mn = { on: false, ph: 0, vh: 0, pw: 0, vw: 0, W: 0, H: 0, raf: 0, last: 0, spots: [] };
    const FAB_W = 56;
    function menuSize() {                               // the menu's own size, and where each letter sits from its right edge (never `measure`: that is the scene's, and a block's function takes over its name)
      mn.W = Math.min(232, host.clientWidth - 28); inner.style.width = mn.W - 4 + 'px';
      mn.H = inner.offsetHeight + 4;
      const ir = inner.getBoundingClientRect();
      mn.spots = flapRows.map((L) => { const r = L.canvas.getBoundingClientRect(); return L.cells.map((_, i) => ir.right - (r.left + (i * 7 + 5) * L.S)); });
    }
    function menuFrame(now) {
      const dt = Math.min(0.033, Math.max(0.001, (now - mn.last) / 1000)); mn.last = now;
      // springs, a step at a time: opening, a little past and back (springy); closing, straight in
      const kh = mn.on ? 300 : 900, ch = mn.on ? 22 : 60, kw = mn.on ? 240 : 900, cw = mn.on ? 20 : 60;
      const th = mn.on ? 1 : mn.pw < 0.2 ? 0 : 1, tw = mn.on ? (mn.ph > 0.85 ? 1 : 0) : 0;   // up, then out; in, then down
      for (let n = Math.ceil(dt / 0.004), h = dt / n, k = 0; k < n; k++) {
        mn.vh += (kh * (th - mn.ph) - ch * mn.vh) * h; mn.ph += mn.vh * h;
        mn.vw += (kw * (tw - mn.pw) - cw * mn.vw) * h; mn.pw += mn.vw * h;
      }
      if (!mn.on) { mn.ph = Math.max(0, mn.ph); mn.pw = Math.max(0, mn.pw); }
      const w = FAB_W + (mn.W - FAB_W) * Math.max(0, mn.pw), hgt = Math.max(0, mn.H * mn.ph);
      card.style.width = w + 'px'; card.style.height = hgt + 'px'; card.style.opacity = String(Math.min(1, mn.ph * 6));
      // the letters: each starts turning once the card's left edge has passed it, and stops on its own after a few turns
      if (mn.on) flapRows.forEach((L, li) => {
        let moved = false;
        L.cells.forEach((cl, i) => {
          if (cl.at === 0 && cl.ch !== ' ' && w - 4 >= mn.spots[li][i]) { cl.at = 1; cl.left = 2 + Math.floor(Math.random() * 3); cl.from = cl.to; cl.to = FLAPS[Math.floor(Math.random() * FLAPS.length)]; cl.t = 0; moved = true; }
          if (cl.at !== 1) return;
          cl.t += dt; moved = true;
          if (cl.t < FLAP_T) return;
          cl.t = 0;
          if (cl.left < 0) { cl.from = cl.to; cl.at = 2; return; }   // its own letter's flap is down: still
          cl.from = cl.to;
          if (cl.left-- > 0) cl.to = FLAPS[Math.floor(Math.random() * FLAPS.length)];
          else { cl.to = cl.ch; cl.left = -1; }        // the last turn: onto its own letter
        });
        if (moved) L.draw();
      });
      const settled = Math.abs(mn.vh) < 0.002 && Math.abs(mn.vw) < 0.002 && Math.abs(mn.ph - th) < 0.001 && Math.abs(mn.pw - tw) < 0.001;
      const flapping = flapRows.some((L) => L.cells.some((cl) => cl.at === 1));
      if (!mn.on && mn.ph <= 0.001 && mn.pw <= 0.001) { card.style.visibility = 'hidden'; blank(); mn.raf = 0; return; }
      if (mn.on && settled && !flapping && tw === 1) { card.style.width = mn.W + 'px'; card.style.height = mn.H + 'px'; mn.raf = 0; return; }
      mn.raf = requestAnimationFrame(menuFrame);
    }
    const runMenu = () => { if (!mn.raf) { mn.last = performance.now(); mn.raf = requestAnimationFrame(menuFrame); } };
    function openMenu() {
      card.style.visibility = 'visible'; menuSize();
      wrap.classList.add('open'); fab.setAttribute('aria-expanded', 'true'); drawAudioSign();
      mn.on = true;
      if (reduceMotion) {                               // at once, its letters already there
        mn.ph = mn.pw = 1; mn.vh = mn.vw = 0; card.style.width = mn.W + 'px'; card.style.height = mn.H + 'px'; card.style.opacity = '1';
        for (const L of flapRows) { for (const cl of L.cells) { cl.from = cl.to = cl.ch; cl.at = 2; } L.draw(); }
        return;
      }
      runMenu();
    }
    function shutMenu() {
      if (!menuOpen()) return false;
      wrap.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); mn.on = false;
      if (reduceMotion) { mn.ph = mn.pw = 0; card.style.visibility = 'hidden'; blank(); return true; }
      runMenu(); return true;
    }
    card.style.visibility = 'hidden';
    const item = (label, aria, fn, vars) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'os-item'; b.setAttribute('role', 'menuitem'); ariaT(b, aria, vars);
      b.append(flapLabel(label, 2).canvas); b.addEventListener('click', fn); inner.append(b); return b;
    };
    item('CONTROLS', 'Controls', () => { shutMenu(); openCtl(); });
    const audioItem = item('AUDIO', 'Audio', () => { shutMenu(); openAud(); });
    const audioSign = flapLabel(muted ? '◄×' : '◄≈', 2); audioSign.canvas.classList.add('os-sign'); audioItem.append(audioSign.canvas);
    function drawAudioSign() { audioSign.set(muted ? '◄×' : '◄≈'); if (!mn.on) return; for (const cl of audioSign.cells) if (cl.at === 2) cl.to = cl.from = cl.ch; audioSign.draw(); }   // the sound on or off, at a glance
    // The booklet (How to Play, to players; 3.0.0): the manual in the box (booklet.js, fetched as the app opens, see
    // bookletMod). The Sidecar starts with it open, already up as the room comes in, and the room's opening waits under it for
    // a touch.
    item('HOW TO PLAY', 'How to play', () => { shutMenu(); openBooklet(); });
    item('CUBE OS', 'Cube OS: the high scores', () => { shutMenu(); haptic.select(); openOS(); });
    if (APP_VERSION) item('V' + APP_VERSION, 'Version {v}: the changes', () => { shutMenu(); openLog(); }, { v: APP_VERSION }).classList.add('os-ver-item');
    let fabLong = false;                                // the touch now ending was a long press (it played the version): no menu for it
    fab.addEventListener('click', () => { if (fabLong) return; haptic.select(); sound.select(); if (menuOpen()) shutMenu(); else openMenu(); });   // a button's bolololip, either way
    wrap.addEventListener('click', (e) => { if (e.target === wrap) { shutMenu(); haptic.select(); } });   // a tap beside the menu
    // A new version on the button (3.3.5). Once the room is up and running at full speed (two seconds after
    // the black starts to lift, and twenty frames in a row without a jolt), on a version this phone has not opened
    // before, the button widens to the left: the cube rides out with its left edge, and in the room it leaves the
    // version comes up on flaps as the menu's letters do, each one once the cube has passed it. On its way the cube
    // pixel flips (Eva lingo): it turns inside out a step at a time, a fifth of a second each: bottom right goes hollow,
    // bottom left goes hollow, and then, together, top left goes hollow as the hollow top right fills, so its fill looks
    // pushed across. Four seconds, then the flaps turn blank, left to right, and the button closes back round the cube
    // at the flaps' pace, the cube passing each one just as it has gone blank; the cube flips back through the same
    // steps in reverse, at its own pace, to how it began. Quiet: no sound, no buzz (nothing has
    // been touched yet). The menu, a puzzle in hand, the iCube or a sheet put it away at once. A first visit shows none.
    // A long press on the button (3.3.6) plays it again, whenever, a buzz as it starts; a tap still opens the menu.
    {
      const SEEN_KEY = 'axis-cube-seen';
      let fresh = false;
      if (LAB === 'sidecar') fresh = !!APP_VERSION;     // eva01: every time it opens, to be tried
      else if (!LAB && APP_VERSION) {
        let seen = ''; try { seen = localStorage.getItem(SEEN_KEY) || ''; } catch { /* no storage */ }
        fresh = seen ? verNewer(APP_VERSION, seen) : returning;
        if (!fresh) { try { localStorage.setItem(SEEN_KEY, APP_VERSION); } catch { /* next time */ } }
      }
      if (APP_VERSION) {
        const cube = fabCube.c, ver = flapLabel('V' + APP_VERSION, 2, true), GAP = 12;
        const SQ = [[3], [2], [0, 1]], fills = [1, 0, 1, 1];   // its steps (the last a push: one goes hollow as the other fills); how its squares stand
        const sq = (k) => { for (const i of SQ[k]) fills[i] = fills[i] ? 0 : 1; fabCube.draw(fills); };
        ver.canvas.classList.add('os-fab-ver');
        const vf = { ph: fresh ? 'wait' : 'idle', pw: 0, vw: 0, t: 0, steady: 0, prev: 0, last: performance.now(), raf: 0, W: FAB_W, b: 2, inset: 0, cw: 0, spots: [] };
        const away = () => menuOpen() || !!A || ['play', 'crt', 'sheet-up'].some((k) => host.classList.contains(k));
        const turn = (cl, dt) => {                       // a cell's flaps, as the menu's turn
          if (cl.at !== 1) return false;
          cl.t += dt; if (cl.t < FLAP_T) return true;
          cl.t = 0;
          if (cl.left < 0) { cl.from = cl.to; cl.at = 2; return true; }
          cl.from = cl.to;
          if (cl.left-- > 0) cl.to = FLAPS[Math.floor(Math.random() * FLAPS.length)]; else { cl.to = cl.ch; cl.left = -1; }
          return true;
        };
        const done = () => { verFlapping = false; vf.ph = 'done'; cancelAnimationFrame(vf.raf); fab.style.width = ''; fab.classList.remove('flap'); ver.canvas.remove(); fills.splice(0, 4, 1, 0, 1, 1); fabCube.draw(); };
        function verStart() {
          const inW = fab.clientWidth, inH = fab.clientHeight;
          vf.b = (fab.offsetWidth - inW) / 2; vf.cw = cube.offsetWidth; vf.inset = (inW - vf.cw) / 2;
          const vw = ver.canvas.offsetWidth || (ver.cells.length * 7 - 2) * 2;
          vf.W = 2 * vf.b + 2 * vf.inset + vf.cw + GAP + vw;
          vf.spots = ver.cells.map((_, i) => vf.b + vf.inset + vw - i * 7 * ver.S);   // each cell's left edge, from the button's right
          fab.style.setProperty('--fab-cube-l', vf.inset + 'px'); fab.style.setProperty('--fab-cube-t', (inH - cube.offsetHeight) / 2 + 'px');
          fab.style.setProperty('--fab-ver-r', vf.inset + 'px');
          for (const cl of ver.cells) { cl.from = cl.to = ' '; cl.at = 0; cl.t = 0; }
          vf.pw = 0; vf.vw = 0; vf.t = 0;
          ver.draw(); fab.classList.add('flap'); fab.append(ver.canvas); verFlapping = true;
          if (!LAB) { try { localStorage.setItem(SEEN_KEY, APP_VERSION); } catch { /* next time */ } }
          vf.step = 0; vf.ot = 0;
          if (reduceMotion) { fab.style.width = vf.W + 'px'; for (const cl of ver.cells) { cl.from = cl.to = cl.ch; cl.at = 2; } ver.draw(); while (vf.step < SQ.length) sq(vf.step++); vf.ph = 'hold'; vf.t = 0; return; }
          vf.ph = 'open';
        }
        function verFrame(now) {                         // (its own name: a function declared in a block takes over one of the same name round it, 2.5.0)
          const raw = now - vf.last, dt = Math.min(0.033, Math.max(0.001, raw / 1000)); vf.last = now;
          vf.raf = requestAnimationFrame(verFrame);
          if (vf.ph === 'wait') {                        // full speed: the black lifted a while ago, and the frames come evenly
            vf.steady = raw < 60 && Math.abs(raw - (vf.prev || raw)) < 8 ? vf.steady + 1 : 0; vf.prev = raw;
            if (updateOffered()) { vf.ph = 'done'; cancelAnimationFrame(vf.raf); return; }   // a newer one is waiting: the box offers it, and these flaps would be for one about to go (seen stays as it was, for when it is the newest)
            if (!shown || away()) { vf.steady = 0; return; }
            const since = now - shownAt;
            if (since < 2000 || (vf.steady < 20 && since < 6000)) return;
            verStart(); return;
          }
          if (away()) { done(); return; }
          let moved = false;
          if (vf.ph === 'open' || vf.ph === 'close') {
            if (vf.ph === 'open') for (let n = Math.ceil(dt / 0.004), h = dt / n, j = 0; j < n; j++) { vf.vw += (240 * (1 - vf.pw) - 20 * vf.vw) * h; vf.pw += vf.vw * h; }   // out on a spring
            else {                                     // in at the flaps' own pace: the cube passes each cell just as it has turned blank (a cell's width every 0.05 s)
              const v = 7 * ver.S / 0.05, from = Math.max(0, FLAP_T + 0.01 - GAP / v);
              vf.pw = Math.max(0, 1 - Math.max(0, vf.t - from) * v / (vf.W - FAB_W));
            }
            const w = FAB_W + (vf.W - FAB_W) * vf.pw; fab.style.width = w + 'px';
            if (vf.ph === 'open') ver.cells.forEach((cl, i) => {   // a cell starts turning once the cube has gone past it
              if (cl.at === 0 && cl.ch !== ' ' && w - vf.b - vf.inset - vf.cw >= vf.spots[i] + 2) { cl.at = 1; cl.left = 2 + Math.floor(Math.random() * 3); cl.from = cl.to; cl.to = FLAPS[Math.floor(Math.random() * FLAPS.length)]; cl.t = 0; }
            });
          }
          if (vf.ph === 'open') { vf.ot += dt; while (vf.step < SQ.length && vf.ot >= 0.1 + vf.step * 0.2) sq(vf.step++); }   // the pixel flip: inside out, a step at a time, as it goes
          if (vf.ph === 'close') {
            vf.t += dt;
            while (vf.step > 0 && vf.t >= 0.1 + (SQ.length - vf.step) * 0.2) sq(--vf.step);   // and the same steps back, in reverse, at its own pace, every 0.2 s
            ver.cells.forEach((cl, i) => { if (cl.at === 2 && cl.to !== ' ' && vf.t >= i * 0.05) { cl.from = cl.to; cl.to = ' '; cl.left = -1; cl.at = 1; cl.t = 0; } });
          }
          for (const cl of ver.cells) moved = turn(cl, dt) || moved;
          if (moved) ver.draw();
          if (vf.ph === 'open' && vf.step === SQ.length && Math.abs(vf.vw) < 0.002 && Math.abs(1 - vf.pw) < 0.001 && ver.cells.every((cl) => cl.at === 2 || cl.ch === ' ')) { fab.style.width = vf.W + 'px'; vf.ph = 'hold'; vf.t = 0; }
          else if (vf.ph === 'hold') { vf.t += dt; if (vf.t > 4) { vf.ph = 'close'; vf.t = 0; if (reduceMotion) done(); } }
          else if (vf.ph === 'close' && vf.step === 0 && vf.pw <= 0) done();
        }
        if (fresh) vf.raf = requestAnimationFrame(verFrame);
        fab.addEventListener('click', () => { if (fabLong) return; if (vf.ph !== 'wait' && vf.ph !== 'done' && vf.ph !== 'idle') done(); });   // the menu takes the button as it is
        {                                                // the long press
          let press = null;
          const drop = () => { if (press) { clearTimeout(press.t); press = null; } };
          fab.addEventListener('pointerdown', (e) => {
            fabLong = false; drop();
            press = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
              press = null;
              if (menuOpen() || away()) return;
              fabLong = true;                            // whatever happens now, letting go opens no menu
              if (vf.ph !== 'idle' && vf.ph !== 'done') return;   // already showing
              haptic.select(); verStart(); vf.last = performance.now(); vf.raf = requestAnimationFrame(verFrame);
            }, 450) };
          });
          fab.addEventListener('pointermove', (e) => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) drop(); });
          for (const k of ['pointerup', 'pointercancel', 'pointerleave']) fab.addEventListener(k, drop);
          fab.addEventListener('contextmenu', (e) => e.preventDefault());   // a long press is ours, not the browser's
        }
      }
    }
    // and, as every overlay, a pull down or a slide to the right sends it away
    let sw = null;
    card.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; });
    card.addEventListener('pointerup', (e) => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (dy > 60 || dx > 60) { shutMenu(); haptic.select(); } });

    // A bar of twenty: a solid bar for each twentieth set, a single dot for each one not
    const SEG = 20;
    function drawMeter(m) {
      const c = m.canvas, dpr = Math.min(window.devicePixelRatio || 1, 3), w = c.clientWidth || 220, h = 26;
      if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.height = h + 'px'; }
      const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = PIX;
      const lit = Math.round(m.get() / (100 / SEG)), cell = w / SEG, bw = Math.max(3, Math.round(cell * 0.55));
      for (let i = 0; i < SEG; i++) {
        const x = Math.round(i * cell + (cell - bw) / 2);
        if (i < lit) g.fillRect(x, 0, bw, h);
        else g.fillRect(x + Math.floor(bw / 2) - 1, Math.round(h / 2) - 1, 3, 3);
      }
    }
    const pixKey = (sign, label, S = 3, vars) => { const k = document.createElement('button'); k.type = 'button'; k.className = 'os-key'; ariaT(k, label, vars); k.append(pixelCanvas(sign, S, 0, 0)); return k; };
    function meterRow(box, label, get, set) {           // its name, then minus, the bar and plus; a press past either end says no
      const row = document.createElement('div'); row.className = 'ctl';
      const head = pixelCanvas(label, 2, 0, 0); head.classList.add('ctl-head');
      const line = document.createElement('div'); line.className = 'ctl-line';
      const minus = pixKey('-', '{x} less', 3, () => ({ x: tr(label) })), plus = pixKey('+', '{x} more', 3, () => ({ x: tr(label) })), canvas = document.createElement('canvas'); canvas.className = 'ctl-meter';
      line.append(minus, canvas, plus); row.append(head, line); box.append(row);
      const m = { canvas, get };
      const step = (d) => { const v = Math.max(0, Math.min(100, get() + d)); if (v === get()) { haptic.error(); return; } set(v); drawMeter(m); haptic.select(); };
      minus.addEventListener('click', () => step(-5)); plus.addEventListener('click', () => step(5));
      return m;
    }
    // a sheet, built the first time it is asked for: its title bar, what it holds, OK under a line at its foot
    let booklet = null;
    bookletOpen = (already) => openBooklet(already);
    function openBooklet(already) {
      if (booklet) { booklet.open(already); return; }
      bookletMod.then((m) => {
        if (gone) return;
        if (!m) { if (!already) { sound.refuse(); haptic.error(); } return; }   // it could not be fetched as the app opened: a no, never nothing
        if (!booklet) booklet = m.makeBooklet(host, { haptic, sound, reduceMotion, tr, smooth: CRTV ? crtSmooth : null });
        booklet.open(already);
      });
    }
    onLang.push(() => { if (booklet && !booklet.isOpen()) { host.querySelectorAll(':scope > .bk').forEach((e) => e.remove()); booklet = null; } });   // How to Play: made again when next asked for
    function osSheet(title, leave) {
      const el = document.createElement('div'); el.className = 'log os-sheet'; el.setAttribute('role', 'dialog'); ariaT(el, title);
      const sc = document.createElement('div'); sc.className = 'log-scroll';
      const t = macTitle(title.toUpperCase()); t.classList.add('log-title');
      const body = document.createElement('div'); body.className = 'os-body';
      const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'log-close'; ok.setAttribute('aria-label', 'OK');
      ok.append(pixelCanvas('OK', 2, 0, 0)); ok.addEventListener('click', () => { if (leave()) sound.select(); });
      const foot = document.createElement('div'); foot.className = 'log-foot'; foot.append(ok);
      sc.append(t, body); el.append(sc, foot); host.append(el);
      sheetGestures(el, sc, leave);
      void el.offsetWidth;                              // placed below the frame first, so that it rises
      return { el, body };
    }
    const sheetUp = (el, meters, quiet) => { el.classList.add('open'); host.classList.add('sheet-up'); requestAnimationFrame(() => meters.forEach(drawMeter)); if (!quiet) { haptic.select(); sound.swish(); } };
    const sheetDown = (el) => { el.style.transition = ''; el.style.transform = ''; el.classList.remove('open', 'asking'); host.classList.remove('sheet-up'); haptic.select(); };

    // CONTROLS: sensitivity, turn force and momentum, as a draft until the sheet is left
    let ctlS = null, ctlOpen = false, draft = { ...ctl }, askFor = null;
    const ctlMeters = [];
    const dirty = () => Object.keys(ctl).some((k) => draft[k] !== ctl[k]);
    function openCtl(quiet) {
      if (!ctlS) {
        ctlS = osSheet('Controls', leaveCtl); ctlS.el.classList.add('ctl-sheet');
        for (const [key, label] of [['sens', 'SENSITIVITY'], ['force', 'TURN FORCE'], ['mom', 'MOMENTUM']]) ctlMeters.push(meterRow(ctlS.body, label, () => draft[key], (v) => { draft[key] = v; sound.tick(); }));
        rollCard = makeRollCard(ctlS.body);
        if (PRO) proCard = makeProCard(ctlS.body);       // Super Pro 2x Dots (3.5.5), under the roll's
        if (TRIED) {                                     // the language (1 Dec): a gringo's Spanish to ask for it, and to go back
          const es = LANG === 'es', lk = pixKey(es ? "I'M A GRINGO" : 'MI HABLO ESPANHOL', es ? 'Back to English' : 'Todo en español', 2);
          lk.classList.add('ctl-reset', 'ctl-lang');
          const pill = document.createElement('span'); pill.className = 'lang-pill'; pill.setAttribute('aria-hidden', 'true'); pill.innerHTML = '<span class="track"><i></i></span>'; lk.append(pill);   // the loading screen's own bar: its line, its track, its fill
          lk.addEventListener('click', () => { haptic.select(); sound.select(); langFlip(lk); });
          ctlS.body.append(lk);
        }
        const reset = pixKey('RESET', 'Reset the controls', 2); reset.classList.add('ctl-small');   // in OK's letters, a size smaller than the keys above it (Marcos, 1 Dec)
        // (eva02) RESET asks first (Marcos, 1 Dec: "Reset in controls should have a confirmation"): in the little window
        // SAVE? uses, saying RESET?. With nothing changed from how they came there is nothing to ask: a no.
        const doReset = () => { draft = { ...CTL_BASE }; ctlMeters.forEach(drawMeter); if (rollCard) rollCard.draw(); if (proCard) proCard.draw(); };
        reset.addEventListener('click', () => {
          if (!TRIED) { doReset(); haptic.select(); sound.select(); return; }
          if (Object.keys(CTL_BASE).every((k) => draft[k] === CTL_BASE[k])) { haptic.error(); sound.refuse(); return; }
          haptic.select(); sound.select(); askFor('reset');
        });
        ctlS.body.append(reset);
        // SAVE? (or RESET?): a little window over the sheet
        const ask = document.createElement('div'); ask.className = 'os-ask';
        const box = document.createElement('div'); box.className = 'os-alert';
        const yes = pixKey('YES', 'Yes, keep them'), no = pixKey('NOP', 'No, drop them'), askQ = pixelCanvas('SAVE?', 3, 0, 0);
        const askRow = document.createElement('div'); askRow.className = 'os-ask-row'; askRow.append(yes, no);
        box.append(askQ, askRow); ask.append(box); ctlS.el.append(ask);
        let askKind = 'save';
        askFor = (kind) => {                             // the window up, with the question in hand and what its keys answer
          askKind = kind; askQ.pix.text = kind === 'reset' ? 'RESET?' : 'SAVE?'; paintPix(askQ, tr(askQ.pix.text));
          yes.setAttribute('aria-label', tr(kind === 'reset' ? 'Yes, reset them' : 'Yes, keep them')); no.setAttribute('aria-label', tr(kind === 'reset' ? 'No, leave them' : 'No, drop them'));
          ctlS.el.style.transition = ''; ctlS.el.style.transform = ''; ctlS.el.classList.add('asking');
        };
        yes.addEventListener('click', () => {
          if (askKind === 'reset') { doReset(); haptic.select(); sound.select(); ctlS.el.classList.remove('asking'); return; }
          Object.assign(ctl, draft); applyCtl(); keepPrefs(); proSync(); sound.select(); shutCtl();
        });
        no.addEventListener('click', () => {
          if (askKind === 'reset') { haptic.select(); ctlS.el.classList.remove('asking'); return; }
          draft = { ...ctl }; shutCtl();
        });
      }
      draft = { ...ctl }; if (rollCard) rollCard.draw(); if (proCard) proCard.draw(); ctlOpen = true; sheetUp(ctlS.el, ctlMeters, quiet);
    }
    function shutCtl() { ctlOpen = false; sheetDown(ctlS.el); if (rollCard) rollCard.fold(); }
    // DISABLE ROLL (3.3.1): a window of its own under the bars, its name, an (i) and an old switch, OFF and ON. The (i)
    // opens the window downward onto How to Play's card for the roll, its drawing playing, its keys and its words; again,
    // it folds away. The switch is part of the draft, kept by SAVE? as the bars are.
    let rollCard = null, proCard = null;
    // Super Pro 2x Dots (3.5.5): a window as the roll's, its name and its switch (off to begin with); kept by SAVE? as the
    // rest are. Saved with a puzzle in hand, the puzzle turns to its new pose and the grids change under it.
    function makeProCard(box) {
      const card = document.createElement('div'); card.className = 'roll-card pro-card';
      const row = document.createElement('div'); row.className = 'roll-row';
      // its name on one line (Marcos, 2 Dec: "Let's call it super pro 2x dots (so it stays in a single Line)"): its
      // spaces half a letter, and where even that is too long its letters a pixel closer; on two lines only where that
      // too is too long (a phone under 360 points). A name, so English in Spanish too, as the cubes' are
      const name = document.createElement('span'); name.className = 'roll-name';
      const one = pixelCanvas('SUPER PRO 2X DOTS', 2, 0, 0), two = document.createElement('span'); one.classList.add('one'); two.className = 'two';
      one.pix.sp = 4; two.append(pixelCanvas('SUPER PRO', 2, 0, 0), pixelCanvas('2X DOTS', 2, 0, 0)); name.append(one, two);
      const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'roll-switch'; sw.setAttribute('role', 'switch'); ariaT(sw, 'Super Pro 2x Dots');
      const on = pixelCanvas('ON', 2, 0, 0), off = pixelCanvas('OFF', 2, 0, 0), knob = document.createElement('span');
      on.classList.add('sw-on'); off.classList.add('sw-off'); knob.className = 'sw-knob'; sw.append(on, off, knob);
      row.append(name, sw); card.append(row); box.append(card);
      let fitW = 0;
      const fit = () => {                                // one line if it fits beside the switch, closer if it must, else two (by the window's own width, once it has one)
        const cs = getComputedStyle(row), room = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - sw.offsetWidth - 10;
        if (!(room > 0) || row.clientWidth === fitW) return;
        fitW = row.clientWidth; card.classList.remove('stack');
        const wide = (adv, sp) => ((('SUPER PRO 2X DOTS'.length - 3) * adv + 3 * sp) - (adv - 5)) * 2;   // (as paintPix lays it out)
        const [adv, sp] = wide(7, 4) <= room ? [7, 4] : wide(6, 3) <= room ? [6, 3] : [7, 4];
        if (adv !== one.pix.adv || sp !== one.pix.sp) { one.pix.adv = adv; one.pix.sp = sp; paintPix(one, one.pix.shown); }
        if (wide(adv, sp) > room) card.classList.add('stack');
      };
      if (window.ResizeObserver) { const ro = new ResizeObserver(fit); ro.observe(row); onGone.push(() => ro.disconnect()); }
      const draw = () => { sw.classList.toggle('on', !!draft.pro); sw.setAttribute('aria-checked', String(!!draft.pro)); fit(); };
      sw.addEventListener('click', () => { draft.pro = !draft.pro; draw(); haptic.select(); sound.tick(); });
      return { draw };
    }
    const INFO = ['....#####....', '..##.....##..', '.#....#....#.', '.#.........#.', '#....##.....#', '#.....#.....#', '#.....#.....#',
      '#.....#.....#', '#....###....#', '.#.........#.', '.#.........#.', '..##.....##..', '....#####....'];
    function makeRollCard(box) {
      const card = document.createElement('div'); card.className = 'roll-card';
      const row = document.createElement('div'); row.className = 'roll-row';
      const name = document.createElement('span'); name.className = 'roll-name';   // on one line, or on two where the window is narrow (under 370 points)
      const one = pixelCanvas('DISABLE ROLL', 2, 0, 0), two = document.createElement('span'); one.classList.add('one'); two.className = 'two';
      two.append(pixelCanvas('DISABLE', 2, 0, 0), pixelCanvas('ROLL', 2, 0, 0)); name.append(one, two);
      const info = document.createElement('button'); info.type = 'button'; info.className = 'roll-info'; ariaT(info, 'What the roll is'); info.setAttribute('aria-expanded', 'false');
      {                                                  // the (i): a ring with an i in it, drawn on a grid of 13
        const S = 2, N = INFO.length, c = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 3);
        c.width = c.height = N * S * dpr; c.style.width = c.style.height = N * S + 'px';
        const g = c.getContext('2d'); g.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); g.fillStyle = PIX;
        INFO.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') g.fillRect(x, y, 1, 1); });
        info.append(c);
      }
      const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'roll-switch'; sw.setAttribute('role', 'switch'); ariaT(sw, 'Disable roll');
      const on = pixelCanvas('ON', 2, 0, 0), off = pixelCanvas('OFF', 2, 0, 0), knob = document.createElement('span');
      on.classList.add('sw-on'); off.classList.add('sw-off'); knob.className = 'sw-knob'; sw.append(on, off, knob);
      row.append(name, info, sw);
      const more = document.createElement('div'); more.className = 'roll-more';
      const inner = document.createElement('div'); inner.className = 'roll-more-in'; more.append(inner);
      card.append(row, more); box.append(card);
      const draw = () => { sw.classList.toggle('on', !!draft.noRoll); sw.setAttribute('aria-checked', String(!!draft.noRoll)); };
      sw.addEventListener('click', () => { draft.noRoll = !draft.noRoll; draw(); haptic.select(); sound.tick(); });
      let open = false, demo = null, asked = false;
      const settle = () => { if (open) { more.style.height = 'auto'; card.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' }); } else if (demo) demo.play(false); };
      more.addEventListener('transitionend', (e) => { if (e.target === more && e.propertyName === 'height') settle(); });
      const unfold = () => {
        more.style.height = more.scrollHeight + 'px';
        if (reduceMotion) settle();
      };
      info.addEventListener('click', () => {
        open = !open; info.classList.toggle('on', open); info.setAttribute('aria-expanded', String(open)); haptic.select(); sound.select();
        if (open) {
          if (demo) { demo.play(true); unfold(); return; }
          if (asked) return; asked = true;
          bookletMod.then((m) => {                       // How to Play's drawings: fetched with the room (3.0.6)
            asked = false;
            if (!m || !m.cardDemo) { open = false; info.classList.remove('on'); info.setAttribute('aria-expanded', 'false'); sound.refuse(); haptic.error(); return; }
            demo = m.cardDemo(inner, 'roll', { reduceMotion, tr });
            if (open) { demo.play(true); unfold(); }
          });
        } else {
          more.style.height = more.scrollHeight + 'px'; void more.offsetHeight; more.style.height = '0px';
          if (reduceMotion) settle();
        }
      });
      const fold = () => { open = false; info.classList.remove('on'); info.setAttribute('aria-expanded', 'false'); more.style.height = '0px'; if (demo) demo.play(false); };   // the sheet put away: closed again, at once
      onLang.push(() => {                                // How to Play's card for the roll, made again in the language of the moment (now if it is open)
        if (!demo) return;
        demo.play(false); inner.replaceChildren(); demo = null;
        if (open) bookletMod.then((m) => { if (!m || !m.cardDemo || demo) return; demo = m.cardDemo(inner, 'roll', { reduceMotion, tr }); if (open) { demo.play(true); more.style.height = 'auto'; } });
      });
      return { draw, fold };
    }
    function leaveCtl() {                                // out of the sheet: first SAVE?, if anything changed
      if (!ctlOpen) return false;
      if (dirty()) { askFor('save'); haptic.select(); return false; }
      shutCtl(); return true;
    }

    // AUDIO: the music and the sounds, each its bar, and MUTE ALL; heard at once, kept at once
    let audS = null, audOpen = false, muteKey = null;
    const audMeters = [];
    const keepAud = keepPrefs;
    function drawMuteKey() { muteKey.classList.toggle('on', muted); muteKey.setAttribute('aria-pressed', String(muted)); }
    function openAud() {
      if (!audS) {
        audS = osSheet('Audio', leaveAud);
        const set = (key) => (v) => {                    // a level moved: heard now, and the sound back on if it was off
          aud[key] = v; applyAud(); keepAud();
          if (muted) { setMuted(false); drawMuteKey(); }
          if (key === 'sfx') sound.tick();
        };
        audMeters.push(meterRow(audS.body, 'MUSIC', () => aud.music, set('music')), meterRow(audS.body, 'SFX', () => aud.sfx, set('sfx')));
        muteKey = pixKey('MUTE ALL', 'Mute all', 2); muteKey.classList.add('ctl-reset', 'os-toggle');
        muteKey.addEventListener('click', () => { setMuted(!muted); drawMuteKey(); haptic.select(); });
        audS.body.append(muteKey);
      }
      drawMuteKey(); audOpen = true; sheetUp(audS.el, audMeters);
    }
    function leaveAud() { if (!audOpen) return false; audOpen = false; sheetDown(audS.el); return true; }

    // The language, changed where it stands (Marcos, 1 Dec): Controls stays up; the rest of it dims and holds still,
    // every touch held off; the sheet's words flap out, left to right, as a pill grows across the key, full once the
    // other language is in; then the pill draws off to the right as the new words flap in, left to right (each key
    // going to its new width on a spring), and the rest comes back.
    const shield = document.createElement('div'); shield.className = 'lang-shield'; host.append(shield);
    let flipping = false;
    async function langFlip(lk) {
      if (flipping) return;
      flipping = true; host.classList.add('lang-busy');
      const next = LANG === 'es' ? 'en' : 'es', lkc = lk.querySelector('canvas'), pill = lk.querySelector('.lang-pill');
      const words = [...ctlS.el.querySelectorAll('canvas')].filter((c) => c.pix && /[A-ZÁÉÍÓÚÑ]/.test(c.pix.shown) && c.getClientRects().length);
      const rest = [...ctlS.body.children].filter((e) => e !== lk).concat([...ctlS.el.querySelectorAll('.log-title, .log-foot')]);
      const dims = rest.map((e) => e.animate([{ opacity: 1 }, { opacity: 0.35 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }));
      // the pill is the loading screen's bar (its line, its track, its fill): it grows out from the left as the words go,
      // fills as the loader's does, and once the other language is in draws off to the right as the new words come
      const PILL = 'cubic-bezier(0.45, 0, 0.25, 1)', clip = (l, r) => ({ clipPath: `inset(-2px ${r}% -2px ${l}% round 6px)` }), fill = pill.querySelector('i'), ms = (t) => (reduceMotion ? 1 : t);
      const grow = pill.animate([clip(0, 100), clip(0, 0)], { duration: ms(420), delay: ms(140), easing: PILL, fill: 'both' });
      const load = fill.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], { duration: ms(640), delay: ms(200), easing: 'cubic-bezier(0.08, 0.72, 0.12, 1)', fill: 'both' });
      grow.id = 'lang-grow'; const outDone = new Promise((r) => pixFlap(words, true, r));
      const [ok] = await Promise.all([setLang(next, new Set(words)), grow.finished, load.finished, outDone]);
      if (ok) {
        lkc.pix.text = next === 'es' ? "I'M A GRINGO" : 'MI HABLO ESPANHOL';
        lk.setAttribute('aria-label', next === 'es' ? 'Back to English' : 'Todo en español');
      } else { sound.refuse(); haptic.error(); }
      // each key to its new width with its new words (REINICIAR is wider than RESET), on a spring
      const boxes = [...new Set(words.map((c) => c.closest('button')).filter((b) => b && b !== lk))], was = boxes.map((b) => b.getBoundingClientRect().width);
      const inDone = new Promise((r) => pixFlap(words, false, r, 300, reduceMotion ? 0 : 200));   // (a beat behind the bar: each letter comes in once the bar has drawn past it)
      boxes.forEach((b, i) => { const w = b.getBoundingClientRect().width; if (Math.abs(w - was[i]) > 0.5 && !reduceMotion) b.animate([{ width: was[i] + 'px' }, { width: w + 'px' }], { duration: 420, easing: 'cubic-bezier(0.3, 1.25, 0.45, 1)' }); });
      const shrink = pill.animate([clip(0, 0), clip(100, 0)], { duration: ms(480), easing: PILL, fill: 'forwards' });
      shrink.id = 'lang-shrink'; grow.cancel();
      await Promise.all([shrink.finished, inDone]);
      shrink.cancel(); load.cancel();
      await Promise.all(dims.map((d) => { d.reverse(); return d.finished; }));
      dims.forEach((d) => d.cancel());
      host.classList.remove('lang-busy'); flipping = false;
      if (ok) haptic.complete();
    }
    // Escape, from the keyboard: the sheet that is up, or the menu
    osBack = () => (booklet && booklet.isOpen() ? booklet.close() : ctlOpen ? (leaveCtl(), true) : audOpen ? leaveAud() : shutMenu());
    osBusy = () => menuOpen() || logOpen || ctlOpen || audOpen || !!(booklet && booklet.isOpen());   // a card or the menu up: an entry waits for it to go
  }
  // The bee (the app and the Sidebar, 2.6.5), for reporting a bug: a little pixel bee at the upper left while a puzzle is
  // in hand (the lower right until 3.0.9). A press lifts it: a dot stays where the finger came down, and the bee drops
  // from there, well below the finger, in a round window of Cube OS's, while a yellow ring round the window grows from
  // twelve o'clock. Held, the ring goes all the way round and the report is made. Let go sooner and the
  // ring still grows to three o'clock and falls back, so a tap shows what a hold would do; then the bee goes back
  // down to its corner.
  let beeState = null, beeK = 0;                       // beeK: how far the bee's hold has come, for its growl (the frame's sound.charge)
  if (!LAB || TRIED) {
    // The bee (the app and the Sidebar), for reporting a bug: a little pixel bee at the upper left while a puzzle is in
    // hand. Its stripes, its outline and the block in the middle of its body
    // are black, and its wings and the rest of its body hollow. A press fills the body's hollow with yellow and the bee
    // itself goes off a yellow dot that is always under it, and a round window of Cube OS's grows out of it as it
    // drops (and shrinks back into it on the way home), well below the finger, with a yellow ring inside it that grows from twelve o'clock. A report has to be
    // meant, as a mix is: the finger stays down and still for two seconds while the ring goes round, growling as a
    // mix's hold does, with a tick at each quarter; lifted or slid away sooner, the ring falls back and nothing is sent.
    // A tap still takes the ring to three o'clock and back, to show what a hold would do; then the bee goes back up
    // to its corner and empties again. While it is held its wings beat, two frames, up and down, as an old game's would.
    // k ink, m the block in the middle (ink), e its eye, w inside its wings (hollow), y the rest of its body: hollow, or yellow pressed
    const BEE_WINGS = [
      ['....kk.kk....', '...kwwkwwk...', '...kwwkwwk...', '....kkkkk....'],   // up
      ['.............', '..kkk.kkk....', '.kwwwkwwwk...', '..kkkkkkk....'],   // down
    ];
    const BEE_BODY = [
      '..kkkkkkkk...',
      '.kyykmmkyyk..',
      'kyeykmmkyykk.',
      'kyyykmmkyyk.k',
      '.kyykmmkyyk..',
      '..kkkkkkkk...',
    ];
    const BEE_ART = BEE_WINGS[0].concat(BEE_BODY);      // its size, and its look at rest
    const cs = getComputedStyle(host);
    const tok = (n, f) => cs.getPropertyValue(n).trim() || f;
    const INK = tok('--mac-ink', '#2a2b2f'), YELLOW = tok('--bee-yellow', '#f2c21b');
    const BEE_U = 3, beeC = document.createElement('canvas');
    let beeWing = 0, beeBody = null, beeA = 1;          // beeA: how far its yellow has filled in (it fades in and out)
    function paintBee(body, wing = 0) {                 // in whole device pixels; body: null (hollow) or the yellow; wing: 0 up, 1 down
      beeBody = body; beeWing = wing;
      const art = BEE_WINGS[wing].concat(BEE_BODY);
      const dpr = Math.min(window.devicePixelRatio || 1, 3), d = Math.max(1, Math.round(BEE_U * dpr));
      const W = BEE_ART[0].length, H = BEE_ART.length;
      if (beeC.width !== W * d) { beeC.width = W * d; beeC.height = H * d; beeC.style.width = (W * d) / dpr + 'px'; beeC.style.height = (H * d) / dpr + 'px'; }
      const g = beeC.getContext('2d'); g.clearRect(0, 0, beeC.width, beeC.height);
      const col = { k: INK, m: INK, e: INK, w: null, y: body };
      art.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && col[ch]) { g.globalAlpha = ch === 'y' ? beeA : 1; g.fillStyle = col[ch]; g.fillRect(x * d, y * d, d, d); } }));
      g.globalAlpha = 1;
      if (CRTV) { crtSmooth(beeC, d); crtMask(beeC); }
    }
    paintBee(null);
    const bee = document.createElement('button'); bee.type = 'button'; bee.className = 'bee'; ariaT(bee, 'Report a bug: press and hold');
    bee.append(beeC);
    const dot = document.createElement('div'); dot.className = 'bee-dot'; dot.setAttribute('aria-hidden', 'true');
    const pod = document.createElement('div'); pod.className = 'bee-pod'; pod.setAttribute('aria-hidden', 'true');
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), ring = document.createElementNS(NS, 'circle');
    // the window: a circle of paper (106 across), and inside it, past a little air, the ring (80 across) round the bee
    svg.setAttribute('viewBox', '0 0 106 106');
    ring.setAttribute('cx', '53'); ring.setAttribute('cy', '53'); ring.setAttribute('r', '40'); ring.setAttribute('pathLength', '100'); ring.setAttribute('transform', 'rotate(-90 53 53)');   // from twelve o'clock, clockwise
    svg.append(ring);
    const face = document.createElement('div'); face.className = 'face';
    pod.append(face, svg);
    // after a report, once the finger is lifted: a small box at the lower middle, for a moment
    const thanks = document.createElement('div'); thanks.className = 'bee-thanks'; thanks.setAttribute('role', 'status'); textT(thanks, 'Gracias for the bug report.');
    function thank() { thanks.classList.add('on'); clearTimeout(st.thanksOff); st.thanksOff = setTimeout(() => thanks.classList.remove('on'), 2200); }
    // A player's first report ever asks whether it was meant, in a hint's card: BUG sends it (and thanks), NOP lets it
    // go. Either way it is asked once: the phone keeps that it was (a lab asks once a visit).
    const BEE_ASKED_KEY = 'axis-cube-bee-asked';
    let beeAsked = false;
    if (!LAB) { try { beeAsked = localStorage.getItem(BEE_ASKED_KEY) === '1'; } catch { /* asked once a visit */ } }
    const askWrap = document.createElement('div'); askWrap.className = 'sit-wrap bee-ask';
    {
      const card = document.createElement('div'); card.className = 'sit-card'; card.setAttribute('role', 'alertdialog'); ariaT(card, 'Your first bug report');
      const msg = document.createElement('p'); msg.className = 'sit-msg'; textT(msg, 'This is your first\nbug report. Did you mean\nit, or did you just like\nhow the bee flies?');
      const row = document.createElement('div'); row.className = 'bee-ask-row';
      const key = (word, label, fn, light) => { const k = document.createElement('button'); k.type = 'button'; k.className = light ? 'sit-ok light' : 'sit-ok'; ariaT(k, label); k.append(pixelCanvas(word, 3, 0, 0)); k.addEventListener('click', fn); row.append(k); };   // BUG in ink, NOP in paper (2.6.6)
      const answer = (meant) => {
        askWrap.classList.remove('open'); beeAsked = true; haptic.select();
        if (!LAB) { try { localStorage.setItem(BEE_ASKED_KEY, '1'); } catch { /* asked again next visit */ } }
        if (meant) { sound.select(); tmBug(); setTimeout(thank, 250); }   // meant: sent, and thanks
      };
      key('BUG', 'Bug: send it', () => answer(true));
      key('NOP', 'Nop: I just liked the bee', () => answer(false), true);
      card.append(msg, row); askWrap.append(card);
      askWrap.addEventListener('touchstart', () => {}, { passive: true });
    }
    function afterRelease() {
      const what = st.after; st.after = null; clearTimeout(st.thanksAt);
      if (what === 'thanks') thank();
      else if (what === 'ask') { if (st.on) st.askHome = true; else askWrap.classList.add('open'); }   // the question once the bee is home, clear of its window
    }
    host.append(dot, pod, bee, thanks, askWrap);        // the dot under the bee (seen once it is up), the window, the bee over both; the thanks, and the question
    function placeDot() {                               // the dot at the bee's home, its middle under the bee's
      if (st.on) return;
      const r = host.getBoundingClientRect(), br = bee.getBoundingClientRect();
      if (br.width) dot.style.transform = `translate(${br.left + br.width / 2 - r.left}px, ${br.top + br.height / 2 - r.top}px)`;
    }
    window.addEventListener('resize', placeDot);
    // (the labs) the bee on the ottoman and with the ICM on too, at the same upper left as in hand. Where it is: 'hand',
    // 'corner' (out of hand), or '' (not out)
    if (TRIED) host.classList.add('bee-out');
    const beeWhere = () => { const play = host.classList.contains('play') && !host.classList.contains('crt'); return play ? 'hand' : TRIED ? 'corner' : ''; };
    const HOLD_S = 2.0, HINT = 0.25, LIFT = 118, EDGE = 62, SLIDE = 28;   // a full hold; three o'clock; how far down; how near an edge the window's middle may come; how far the finger may wander
    // x, y: the middle of the bee (and of its window), from (x0, y0), its middle at rest in its corner; s: the window's size
    // (0 to 1, from behind the bee), vs its speed
    const st = { on: false, held: false, hint: false, done: false, up: false, p: 0, fill: 0, x: 0, y: 0, s: 0, vs: 0, vx: 0, vy: 0, x0: 0, y0: 0, tx: 0, ty: 0, raf: 0, last: 0, id: null, fx: 0, fy: 0, q: 0, after: null };
    function draw() {
      ring.setAttribute('stroke-dasharray', (st.p * 100).toFixed(2) + ' 100');
      ring.style.opacity = st.p > 0.004 ? '1' : '0';
      const s = Math.max(0, st.s);
      pod.style.transform = `translate(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px) scale(${s.toFixed(3)})`;   // the window grows out of the bee and shrinks back into it, about its middle (the bee's)
      pod.style.opacity = Math.min(1, s / 0.2).toFixed(3);   // only its last speck, behind the bee, fades
      bee.style.transform = `translate(${(st.x - st.x0).toFixed(1)}px, ${(st.y - st.y0).toFixed(1)}px)`;   // the same bee, moved
    }
    function stop() {
      st.on = false; cancelAnimationFrame(st.raf); st.raf = 0;
      pod.classList.remove('on'); bee.classList.remove('lifted', 'done'); bee.style.transform = ''; beeK = 0;
      st.fill = 0; beeA = 1; paintBee(null);            // home: hollow again
      if (st.askHome) { st.askHome = false; askWrap.classList.add('open'); }
    }
    function report() {                                 // the hold went all the way round: a bug, marked in this visit's telemetry and sent at once with the gestures before it
      st.done = true; bee.classList.add('done'); pod.classList.add('done'); haptic.complete(); sound.select();
      st.after = beeAsked ? 'thanks' : 'ask';           // the first report ever asks first, and sends only on BUG
      if (beeAsked) tmBug();
      clearTimeout(st.thanksAt); st.thanksAt = setTimeout(afterRelease, 4000);   // on the finger's release (or in 4 s, if that is never heard)
      st.flap = 0; paintBee(beeBody, 0);                // done: its wings still
      setTimeout(() => { st.done = false; st.held = false; st.hint = false; st.up = false; st.p = 0; bee.classList.remove('done'); pod.classList.remove('done'); }, 700);   // the ring goes with the flash, and the bee home
    }
    function beeFrame(now) {
      const dt = Math.min(0.033, Math.max(0.001, (now - st.last) / 1000)); st.last = now;
      if (beeWhere() !== st.where) { stop(); return; }    // put down, picked up, or away to the screen: its corner changed, home at once
      // the ring: round with the hold; to three o'clock at least on a tap; then back down
      if (!st.done) {
        if (st.held) {
          st.flap = (st.flap || 0) + dt;
          const wing = Math.floor(st.flap / 0.09) % 2;   // its wings beat while it is held: a frame every 90 ms
          if (wing !== beeWing) paintBee(beeBody, wing);
          st.p = Math.min(1, st.p + dt / HOLD_S);
          const q = Math.floor(st.p * 4 + 1e-6); if (q > st.q && q < 4) { st.q = q; haptic.select(); }   // a tick at three, six and nine o'clock
          if (st.p >= 1) report();
        }
        else if (st.hint) { st.p = Math.min(HINT, st.p + dt / HOLD_S); if (st.p >= HINT) st.hint = false; }
        else { st.p = Math.max(0, st.p - dt * (HINT / 0.3)); if (st.p <= 0) st.up = false; }   // falls back in 0.3 s from three o'clock, and the bee goes home
      }
      // the bee and its window: up on a spring, a little past and back; home again stiffer, straight in. The window grows
      // out of the bee on the same spring (a little past its size and back) and shrinks back into it on the way home, on
      // the bee's own, so it is a speck behind the bee when the bee lands
      const tx = st.up ? st.tx : st.x0, ty = st.up ? st.ty : st.y0, ts = st.up ? 1 : 0, k = st.up ? 380 : 700, c = st.up ? 22 : 52;
      for (let n = Math.ceil(dt / 0.004), h = dt / n, i = 0; i < n; i++) {
        st.vx += (k * (tx - st.x) - c * st.vx) * h; st.x += st.vx * h;
        st.vy += (k * (ty - st.y) - c * st.vy) * h; st.y += st.vy * h;
        st.vs += (k * (ts - st.s) - c * st.vs) * h; st.s += st.vs * h;
      }
      if (!st.up && st.s < 0) { st.s = 0; st.vs = 0; }
      // its yellow fills in as it goes up (0.15 s) and fades out as it comes home (0.2 s), hollow by the time it lands
      const fill = st.up || st.held ? Math.min(1, (st.fill || 0) + dt / 0.15) : Math.max(0, (st.fill || 0) - dt / 0.2);
      if (fill !== st.fill) { st.fill = fill; beeA = fill; paintBee(fill > 0 ? YELLOW : null, beeWing); }
      beeK = st.held && !st.done ? st.p : 0;
      draw();
      if (!st.up && !st.held && st.p <= 0 && st.s <= 0.005 && !(st.fill > 0) && Math.hypot(st.x - st.x0, st.y - st.y0) < 1) { stop(); return; }
      st.raf = requestAnimationFrame(beeFrame);
    }
    bee.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { bee.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
      const r = host.getBoundingClientRect();
      if (!st.on) {                                     // from its corner: where it rests, and where it goes
        placeDot(); st.where = beeWhere();
        const br = bee.getBoundingClientRect();
        st.x0 = br.left + br.width / 2 - r.left; st.y0 = br.top + br.height / 2 - r.top;
        st.tx = clamp(st.x0, EDGE, r.width - EDGE); st.ty = Math.min(r.height - EDGE - 40, st.y0 + LIFT);   // well below the finger, clear of the frame's edges (3.0.9: from the upper left, down)
        st.x = st.x0; st.y = st.y0; st.s = 0; st.vs = 0; st.vx = st.vy = 0; st.p = 0;
      }
      st.held = true; st.hint = false; st.done = false; st.up = true; st.id = e.pointerId; st.fx = e.clientX; st.fy = e.clientY; st.q = Math.floor(st.p * 4);
      beeA = st.fill || 0; paintBee(YELLOW, beeWing);    // the hollow fills, fading in (beeFrame)
      pod.classList.add('on'); bee.classList.add('lifted');
      haptic.select(); sound.tick();
      if (!st.on) { st.on = true; st.last = performance.now(); draw(); st.raf = requestAnimationFrame(beeFrame); }
    });
    // Let go: by any end of that touch, wherever it is heard (the bee moves out from under the finger, so the window
    // is listened to as well), or by the finger sliding away; then the ring falls back unless it was already round.
    const letGo = () => { if (!st.held) return; st.held = false; st.id = null; beeK = 0; st.flap = 0; if (beeWing) paintBee(beeBody, 0); if (!st.done && st.p < HINT) st.hint = true; };   // let go: its wings fold up
    const endOf = (e) => {
      if (st.after && (e.type === 'pointerup' || e.type === 'pointercancel')) afterRelease();   // the finger that made a report is lifted: thanks, or the first time, the question
      if (st.held && (st.id === null || e.pointerId === st.id)) letGo();
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) bee.addEventListener(t, endOf);
    window.addEventListener('pointerup', endOf, true); window.addEventListener('pointercancel', endOf, true);
    window.addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
    window.addEventListener('pointermove', (e) => { if (st.held && e.pointerId === st.id && Math.hypot(e.clientX - st.fx, e.clientY - st.fy) > SLIDE) letGo(); }, true);
    bee.addEventListener('click', (e) => e.preventDefault());
    bee.addEventListener('contextmenu', (e) => e.preventDefault());   // a long press is the bee's, not the browser's
    placeDot(); requestAnimationFrame(placeDot);
    beeState = st;
  }
  // The changelog read for the list. Each version: INPUT, what Marcos said (his ask or his bug report); OUTPUT, Claude's
  // line; and the details.
  function inlineMd(el, str) {                          // **bold**, `code`, and a link's text
    const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\([^)]+\)/g; let at = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > at) el.append(str.slice(at, m.index));
      const n = document.createElement(m[1] ? 'strong' : m[2] ? 'code' : 'span'); n.textContent = m[1] || m[2] || m[3]; el.append(n);
      at = re.lastIndex;
    }
    if (at < str.length) el.append(str.slice(at));
  }
  function mdBlock(lines, box) {                       // paragraphs and nested points
    let stack = [];
    for (const l of lines) {
      if (!l.trim()) continue;
      const li = /^(\s*)- (.*)$/.exec(l);
      if (li) {
        const depth = Math.floor(li[1].length / 2);
        while (stack.length > depth + 1) stack.pop();
        while (stack.length < depth + 1) { const ul = document.createElement('ul'), up = stack[stack.length - 1]; ((up && up.lastElementChild) || up || box).append(ul); stack.push(ul); }
        const item = document.createElement('li'); inlineMd(item, li[2]); stack[stack.length - 1].append(item);
      } else { stack = []; const p = document.createElement('p'); inlineMd(p, l.trim()); box.append(p); }
    }
  }
  function parseLog(md) {
    const out = []; let cur = null, inBug = false;
    for (const l of md.split('\n')) {
      const h = /^## (\d+\.\d+\.\d+) · (.+)$/.exec(l);
      if (h) { cur = { ver: h[1], date: h[2], said: [], claude: [], more: [] }; out.push(cur); inBug = false; continue; }
      if (/^## /.test(l)) { cur = null; continue; }
      if (!cur) continue;
      let m;
      if ((m = /^\*\*Claude:\*\*\s*(.*)$/.exec(l))) { cur.claude.push(m[1]); inBug = false; }
      else if ((m = /^(?:Asked by|Lo pidió) Marcos,? (.*?): "(.*)"\s*$/.exec(l))) { cur.said.push({ text: m[2], bug: false }); inBug = false; }   // (an entry in Spanish, 3.5.0: its own words for the same marks)
      else if ((m = /^- \*\*(?:Bug fix|Bicho arreglado)\.\*\* Marcos,? (.*?): "(.*)"\s*$/.exec(l))) { cur.said.push({ text: m[2], bug: true }); inBug = true; }
      else if (inBug && /^\s{2,}- /.test(l)) cur.more.push(l.replace(/^\s{2}/, ''));   // the bug's cause and don't, as details
      else { if (/^\S/.test(l)) inBug = false; cur.more.push(l); }
    }
    return out;
  }
  // One long list, newest first, in the machine's own letters (Cube OS, the stylesheet's @font-face): each version's
  // number (the newest with its date) and Claude's line, the output. A tap on the line unfolds what Marcos said, the
  // input, above it in grey: it fades in as the line is pushed down, and the line gets its OUTPUT title. Another tap
  // folds it back. The details stay in the file.
  function logEntries(md) {
    const frag = document.createDocumentFragment();
    parseLog(md).forEach((e, i) => {
      const a = document.createElement('article'); a.className = 'rel';
      const t = document.createElement('h3'), v = document.createElement('span'), d = document.createElement('span');
      v.className = 'num'; v.textContent = e.ver; d.textContent = i === 0 ? e.date : ''; t.append(v, d); a.append(t);   // only the newest says when; the file keeps every date
      const claude = e.claude.length ? e.claude : (e.more.map((l) => /^- (.*)$/.exec(l)).filter(Boolean).slice(0, 1).map((m) => m[1]));
      const out = document.createElement('div'); out.className = 'claude';
      const fold = (el) => { const w = document.createElement('div'); w.className = 'fold'; const inner = document.createElement('div'); inner.append(el); w.append(inner); return w; };
      if (e.said.length) {
        const said = document.createElement('div');
        for (const q of e.said) { const p = document.createElement('p'); const b = document.createElement('b'); b.textContent = q.bug ? 'Input (bug)' : 'Input'; p.append(b, q.text); said.append(p); }   // his words as they are, without quotes
        const sw = fold(said); sw.classList.add('said'); a.append(sw);
        const ttl = document.createElement('b'); ttl.textContent = 'Output';
        const tw = fold(ttl); tw.classList.add('ttl'); out.append(tw);
        out.setAttribute('role', 'button'); out.tabIndex = 0; out.setAttribute('aria-expanded', 'false');
        const flip = () => { const open = a.classList.toggle('open'); out.setAttribute('aria-expanded', String(open)); haptic.select(); };
        out.addEventListener('click', flip);   // the native click: a touch that stops the scroll opens nothing
        out.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); } });
      }
      for (const c of claude) { const p = document.createElement('p'); inlineMd(p, c); out.append(p); }
      a.append(out);
      frag.append(a);
    });
    return frag;
  }
  onLang.push(() => { if (logEl && !logOpen) { logEl.remove(); logEl = null; } });   // the list of changes: made again when next opened (its note, or none)
  function openLog() {
    if (!logEl) {
      logEl = document.createElement('div'); logEl.className = 'log'; logEl.setAttribute('role', 'dialog'); logEl.setAttribute('aria-label', tr('Changes'));
      const sc = document.createElement('div'); sc.className = 'log-scroll';
      const title = MAC ? macTitle('CHANGES') : pixelCanvas('CHANGES', 3, 0, 6); title.classList.add('log-title');
      const body = document.createElement('div'); body.className = 'log-body'; body.textContent = tr('LOADING...');
      const close = document.createElement('button'); close.type = 'button'; close.className = 'log-close'; close.setAttribute('aria-label', 'OK');
      close.append(pixelCanvas('OK', 2, 0, 0)); close.addEventListener('click', () => { if (closeLog()) sound.select(); });   // a button's bolololip
      // OK sits under a line drawn across the text's width: the list scrolls under it, never into the paper round it
      const foot = document.createElement('div'); foot.className = 'log-foot'; foot.append(close);
      sc.append(title, body); logEl.append(sc, foot); host.append(logEl);
      sheetGestures(logEl, sc, closeLog);
      const src = (opts && opts.changelog) || '', fill = (md) => {
        body.textContent = '';
        if (LANG === 'es') {                              // the bitácora stays in English, and owns up to it: what translating it would take, from its own length
          const k = md.length / 4, tok = Math.round(k * 2.2 / 1000), min = Math.max(1, Math.round(k * 1.2 / 45 / 60));   // (a token about four letters; read once, and written again a fifth longer, at about 45 a second)
          body.append(Object.assign(document.createElement('p'), { className: 'log-es-note', textContent: tr('BITACORA_NOTE', { tok, min }) }));
        }
        body.append(logEntries(md));
      };
      if (/^(\/|https?:)/.test(src)) fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then(fill).catch(() => { body.textContent = tr('The list could not be loaded.'); });
      else fill(src);
      void logEl.offsetWidth;                           // placed below the frame first, so that it rises
    }
    logEl.classList.add('open'); logOpen = true; host.classList.add('sheet-up'); haptic.select(); sound.swish();
  }
  function closeLog() {
    if (!logOpen) return false;
    logOpen = false; logEl.style.transition = ''; logEl.style.transform = ''; logEl.classList.remove('open'); host.classList.remove('sheet-up'); haptic.select();
    return true;
  }
  // What's New (3.5.9; Marcos, 5 Dec: "When a user comes let's have a what's new pop up at the start"). Back on a version
  // this phone hasn't opened, once the room is up and nothing else is, the card of the list of changes rises with the
  // biggest things since the last visit (within the last 0.5.0), or those of the last 1.0.0 (away longer, or back from
  // before What's New was: everyone on 3.5.9's first day): written once in news.js, never made up here. Quiet as it comes (nothing has been touched
  // yet); OK, a pull down, a slide right or a push past its end put it away, and then the button's flaps have their
  // turn. A first visit gets it too, the last 1.0.0's (3.6.0; Marcos, 5 Dec, asked: "First-timers too"); a lab never.
  const NEWS_KEY = 'axis-cube-news';
  // newsDue: a card still to come or up. The drops wait for it (updateDrops), and come the moment it is put away (4.3.8;
  // Marcos, 7 Dec: "as soon as the user press ok have the cubes drop"): before, they fell behind it.
  let newsEl = null, newsOpen = false, newsDue = false;
  function closeNews() {
    if (!newsOpen) return false;
    newsOpen = false; newsDue = false; newsEl.style.transition = ''; newsEl.style.transform = ''; newsEl.classList.remove('open'); host.classList.remove('sheet-up'); haptic.select();
    dropNow();
    return true;
  }
  // Candy Cane (4.3.8; Marcos, 7 Dec: "Can we use the candy cane interface for the what's new this time. Since we are
  // giving away two new cubes"): when the newest thing on it says so (news.js, look), the card wears Rush's Candy Cane
  // five: a frame of red and white stripes going round as a barber's pole does, its title in Rush's letters in
  // peppermint, red bars, on the dark of the candy's panels (globals.css, .news-candy). The stripes' tile is the one
  // rush-ui.js draws for its rings (cane()), from the same tokens: eight pixels square, four of the red and four of the
  // white on the slant. eva01 shows the card every time it opens, to be looked at (a bench's, it stays there).
  const RUSH_PX_EM = 1400 / 75;                         // (rush-ui.js, EM: Jersey 10's size for a pixel of one point)
  function caneTile(el) {
    const cs = getComputedStyle(el), c = cs.getPropertyValue('--rush-candy').trim(), w = cs.getPropertyValue('--rush-candy-w').trim(), N = 8, Px = 4;
    let r = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) r += "<rect x='" + x * Px + "' y='" + y * Px + "' width='" + Px + "' height='" + Px + "' fill='" + ((x + y) % N < 4 ? c : w) + "'/>";
    return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + N * Px + "' height='" + N * Px + "' shape-rendering='crispEdges'>" + r + '</svg>') + '")';
  }
  function rushWord(text, p) {                          // a word as Rush's are (rush-ui.js, word(): its letters four times, rush.css draws them)
    const mk = (cls, into) => { const e = document.createElement('div'); e.className = cls; if (into) into.append(e); return e; };
    const el = mk('rush-w rush-shine news-w'), ex = mk('rush-ex', mk('rush-sp', el));
    const t = (into, cls) => { const e = document.createElement('span'); e.className = 'rush-t' + (cls ? ' ' + cls : ''); e.textContent = text; into.append(e); return e; };
    t(ex, 'rush-gh'); for (const sl of ['rush-s1', 'rush-s2', 'rush-s3']) t(mk('rush-sl ' + sl, ex)).setAttribute('aria-hidden', 'true');
    el.style.fontSize = p * RUSH_PX_EM + 'px'; el.style.setProperty('--p', p + 'px');
    return el;
  }
  if ((!LAB || BENCH) && APP_VERSION) {
    let told = ''; try { if (!LAB) told = localStorage.getItem(NEWS_KEY) || ''; } catch { /* no storage */ }
    // the last version whose What's New it had (every version opened is one, with lines or none); none yet, whether
    // back from before there was one or here for the first time: the last 1.0.0
    const news = newsFor(APP_VERSION, told);
    // eva01's own line on top: Easy Mode, with Cubo in one bit beside it (Marcos, 17 Dec: "Can we try on what's new to
    // make a pixel monochrome version of cubo?"). A bench's: news.js gets it when Easy Mode ships.
    if (BENCH) news.items = [{ v: 'NEW', lab: true, cubo: true,
      en: ['EASY MODE', 'Meet Cubo. Under Rush, a mode with no clock: all 30 stages, as slow as you like, and your time on its own top ten. Give up and he cries.'],
      es: ['MODO FÁCIL', 'Les presento a Cubo. Debajo de Rush, un modo sin reloj: los 30 niveles, a tu paso, y tu tiempo en su propio top 10. Si te rendís, llora.'] }, ...news.items];
    const tell = () => { if (LAB) return; try { localStorage.setItem(NEWS_KEY, APP_VERSION); } catch { /* shown again next time */ } };
    if (!news.items.length) tell();
    else {
      newsDue = true;
      const make = () => {
        // its look and its title are the newest thing's, when it has them (news.js: look, head; Candy Cane's FELIZ /
        // NAVIDAD, Marcos, 7 Dec: "Instead of what's new have it say feliz Navidad (two lines)"), a word a line
        const top = news.items[0], candy = top.look === 'candy', head = candy && top.head ? top.head : null;
        newsEl = document.createElement('div'); newsEl.className = 'log news' + (candy ? ' news-candy' : ''); newsEl.setAttribute('role', 'dialog'); newsEl.setAttribute('aria-label', head ? head.join(' ') : tr("What's new"));
        if (candy) newsEl.style.setProperty('--news-cane', caneTile(host));
        const sc = document.createElement('div'); sc.className = 'log-scroll';
        let title;
        if (candy) { title = document.createElement('div'); title.className = 'news-head'; for (const l of head || [tr("WHAT'S NEW")]) title.append(rushWord(l, head ? 4 : 3)); }
        else { title = MAC ? macTitle("WHAT'S NEW") : pixelCanvas("WHAT'S NEW", 3, 0, 6); title.classList.add('log-title'); }
        const body = document.createElement('div'); body.className = 'log-body';
        const lede = document.createElement('p'); lede.className = 'news-lede' + (top.sub ? ' news-sub' : '');
        lede.textContent = top.sub ? top.sub[LANG === 'es' ? 'es' : 'en'] : news.since ? tr('Since your last visit (V{v}):', { v: news.since }) : tr('The biggest things lately:');   // (the newest thing's own line under the title, when it has one)
        body.append(lede);
        for (const e of news.items) {
          const [name, line] = e[LANG === 'es' ? 'es' : 'en'];
          const a = document.createElement('article'); a.className = 'rel';
          const t = document.createElement('h3'), n = document.createElement('span'), v = document.createElement('span');
          n.className = 'num'; n.textContent = name; v.className = 'v'; v.textContent = e.lab ? e.v : 'V' + e.v; t.append(n, v);
          const p = document.createElement('p'); p.textContent = line;
          if (e.cubo) {                                 // (Cubo in the card's ink, beside his line, clacking now and then)
            const row = document.createElement('div'), cb = makeCubo(document, { u: 3, mono: true, still: reduceMotion }); row.className = 'news-cubo';
            cb.idle(true); row.append(cb.el, p); a.append(t, row);
          } else a.append(t, p);
          body.append(a);
        }
        const close = document.createElement('button'); close.type = 'button'; close.className = 'log-close'; close.setAttribute('aria-label', 'OK');
        close.append(pixelCanvas('OK', 2, 0, 0)); close.addEventListener('click', () => { if (closeNews()) sound.select(); });   // a button's bolololip
        const foot = document.createElement('div'); foot.className = 'log-foot'; foot.append(close);
        sc.append(title, body); newsEl.append(sc, foot); host.append(newsEl);
        sheetGestures(newsEl, sc, closeNews);
        void newsEl.offsetWidth;                         // placed below the frame first, so that it rises
      };
      // once the room has been up a moment, with nothing in hand and nothing over it (the menu, a card, the ICM)
      const wait = () => {
        if (gone) return;
        const free = shown && performance.now() - shownAt > 900 && !A && crt.target === 0 && !osBusy() && !host.classList.contains('sheet-up');
        if (!free) { setTimeout(wait, 300); return; }
        if (!newsEl) make();
        newsEl.classList.add('open'); newsOpen = true; host.classList.add('sheet-up'); tell();
      };
      setTimeout(wait, 300);
      const back = osBack; osBack = () => (newsOpen ? closeNews() : back());   // (Escape, as the other cards)
      onLang.push(() => { if (newsEl && !newsOpen) { newsEl.remove(); newsEl = null; } });   // made again in the language of the moment, if it is still to come
    }
  }
  function sheetGestures(el, sc, leave) {              // pull down from its top, slide right, or push on past its end: it follows, and goes past a mark
    let g = null;                                       // leave: true if it went; false (it asks first, say) and it springs back
    el.addEventListener('touchstart', (e) => {
      if (el.classList.contains('asking')) { g = null; return; }
      const t = e.touches[0];
      g = { x: t.clientX, y: t.clientY, top: sc.scrollTop <= 0, end: sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 1, mode: '', d: 0 };
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!g) return;
      const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.mode) {
        if (Math.hypot(dx, dy) < 8) return;
        g.mode = dx > Math.abs(dy) ? 'side' : g.top && dy > 0 ? 'down' : g.end && dy < 0 ? 'past' : 'scroll';
      }
      if (g.mode === 'scroll') return;
      e.preventDefault();
      g.d = Math.max(0, g.mode === 'side' ? dx : g.mode === 'down' ? dy : -dy);
      el.style.transition = 'none';
      el.style.transform = g.mode === 'side' ? 'translateX(' + g.d + 'px)' : g.mode === 'down' ? 'translateY(' + g.d * 0.7 + 'px)' : 'translateY(' + -Math.min(48, g.d * 0.25) + 'px)';
    }, { passive: false });
    const end = () => {
      if (!g) return;
      const go = g.mode && g.mode !== 'scroll' && g.d > (g.mode === 'past' ? 110 : 80);
      if (!(go && leave())) { el.style.transition = ''; el.style.transform = ''; }
      g = null;
    };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }

  // The drop. A puzzle still to come is away: not on the ottoman, its hollow not pressed. When it comes it falls from
  // above the frame, upright, and the leather gives under it: the hollow it will sit in is pressed as it sinks the
  // depth of that hollow (SINK), and a little past it as the foam takes the blow; the foam throws it back up, a mild
  // bounce, and it settles into its place. The leather follows a push at once but takes a moment to rise again, so
  // the hollow is still there to land back in. First, the jingle of a puzzle finished by hand, as if for the one
  // before it; on its last note the new one sets off. Going back up (the Sidecar), it rises out of its hollow and away.
  const DROP = { H: 0.6, G: 5, K: 82000, C: 262, SINK: 0.021, step: 1 / 3000, gap: 1.4, beat: 0.7, sing: 0.62 };   // H: from just out of the frame; sing: the jingle's length
  // The app keeps which have dropped already (they are simply there the next time); the Sidecar starts with none down
  const DROPPED_KEY = 'axis-cube-dropped', dropped = new Set();
  if (!LAB) { try { const d = JSON.parse(localStorage.getItem(DROPPED_KEY) || '[]'); if (Array.isArray(d)) d.forEach((k) => { if (typeof k === 'string') dropped.add(k); }); } catch { /* none kept */ } }
  if (LOCKS) for (const P of puzzles) if (EXTRA.includes(P.key) && !dropped.has(P.key)) { P.away = true; P.group.visible = false; }
  // eva01's gift (a bench's: it stays there): with the card coming, the Mirror Cube and the Skewb wait up above, and
  // drop as the card is put away, as a player's do in the app (dropNow), every time it opens
  const BENCH_GIFT = BENCH && newsDue ? ['skewb', 'mirror'] : [];
  for (const P of puzzles) if (BENCH_GIFT.includes(P.key)) { P.away = true; P.group.visible = false; }
  const dropDue = (P) => !!LOCKS && P.away && !P.fall && EXTRA.includes(P.key) && credits() >= LOCKS[P.key] - 1;   // the one before it is open
  let couchT = 0;
  function dropIn(P, wait) { P.fall = { mode: 'drop', wait: wait || 0, y: DROP.H, v: 0, dent: 0, hit: false, still: 0, sang: false }; }
  function riseOut(P, wait) { if (P.fall && P.fall.mode === 'rise') return; P.fall = { mode: 'rise', wait: wait || 0, y: P.fall ? P.fall.y : 0, v: 0, dent: P.fall ? P.fall.dent : 1 }; }
  // The Sidecar's floor (a shortcut for trying it: the Sidecar only, never the app): each tap is as if the newest cube open had just been finished by hand. The next one opens (its dark
  // lifts) and the one after drops, as in the app; finishing the Ghost Cube makes Cubed the ottoman's song. Once all eight are
  // open, a tap starts it over: the four go back up, the Axis Cube locks again, and the lobby's song comes back.
  const byKey = (k) => puzzles.find((P) => P.key === k);
  function floorTap() {
    if (!LOCKS) return;                                 // (nothing locked, nothing to drop)
    if (puzzles.some((P) => P.fall)) return;
    const open = puzzles.filter((P) => !isLocked(P) && !P.away && !finished.has(P.key)).sort((a, b) => (LOCKS[b.key] || 0) - (LOCKS[a.key] || 0));
    const allOpen = EXTRA.every((k) => byKey(k) && !byKey(k).away && !isLocked(byKey(k)));
    if (allOpen || !open.length) { benchOver(); return; }
    const P = open[0];
    finished.add(P.key);
    if (P.key === 'ghost') earnCubed();
    haptic.select();
    if (!EXTRA.some((k) => byKey(k) && dropDue(byKey(k)))) sound.cheer(P.key);   // nothing to drop: the jingle alone
  }
  function benchOver() {
    EXTRA.slice().reverse().forEach((k, i) => { const P = byKey(k); if (P && P !== A && !P.away) riseOut(P, i * 0.09); });
    finished.clear(); keys = 4;
    for (const P of puzzles) lockUp(P);
    cubedEarned = false; if (sound.lobbyCubed) sound.lobbyCubed(false);
  }
  // the card put away (closeNews): what is due drops now, one after another, the first as the card goes down
  function dropNow() {
    const due = LOCKS ? EXTRA.map(byKey).filter((P) => P && dropDue(P)) : BENCH_GIFT.map(byKey).filter((P) => P && P.away && !P.fall);
    due.forEach((P, i) => dropIn(P, 0.3 + i * DROP.gap)); couchT = 0;
  }
  function updateDrops(dt) {
    dt *= api.drops.slow;                               // a test can slow the drop down, or hold it still
    // the app: the ones now due come when the ottoman is in view and left alone a moment, one after another; and only
    // once the sound can be heard (the jingle is part of it), or, if it can't be yet, silently after four seconds.
    // Never while What's New is to come or up: they wait for it, and come as it goes (dropNow).
    if (LOCKS) {
      const due = EXTRA.map((k) => puzzles.find((P) => P.key === k)).filter((P) => P && dropDue(P));
      const couch = shown && !A && view.v < 0.02 && crt.target === 0 && crt.e < 0.01 && !lockUI.on && !newsDue && !host.classList.contains('sheet-up');
      const heard = !sound.ticking || sound.ticking();
      couchT = due.length && couch ? couchT + dt : 0;
      if (couchT > DROP.beat && (heard || couchT > 4)) { due.forEach((P, i) => dropIn(P, i * DROP.gap)); couchT = 0; }
    }
    for (const P of puzzles) {
      const F = P.fall; if (!F) continue;
      if (F.wait > 0) { F.wait -= dt; continue; }
      if (F.mode === 'drop' && !F.sang) { F.sang = true; sound.cheer(P.key); F.wait = DROP.sing; continue; }   // the jingle, then the drop
      if (F.mode === 'drop') {
        if (P.away) { P.away = false; P.group.visible = true; }
        const n = Math.ceil(dt / DROP.step), h = dt / n;
        for (let i = 0; i < n; i++) {                    // falling, then on the foam: a stiff spring, well damped
          const a = -DROP.G + (F.y < 0 ? -DROP.K * F.y - DROP.C * F.v : 0);
          F.v += a * h; F.y += F.v * h;
        }
        if (!F.hit && F.y < DROP.SINK) { F.hit = true; sound.land(); haptic.select(); }
        F.still = Math.abs(F.y) < 0.0004 && Math.abs(F.v) < 0.01 ? F.still + dt : 0;
        if (F.still > 0.15) {
          P.fall = null;
          if (!LAB && !dropped.has(P.key)) { dropped.add(P.key); try { localStorage.setItem(DROPPED_KEY, JSON.stringify([...dropped])); } catch { /* it drops again next time */ } }
          continue;
        }
      } else {
        F.v += 3.2 * dt; F.y += F.v * dt;                // up out of its hollow, gathering speed
        if (F.y > DROP.H) { P.fall = null; P.away = true; P.group.visible = false; continue; }
      }
      const to = clamp(1 - F.y / DROP.SINK, 0, 1.8);    // the hollow: as deep as the puzzle has sunk into the leather
      F.dent = to > F.dent ? to : F.dent + (to - F.dent) * Math.min(1, dt * 9);
    }
  }

  // The Sidebar opens as if the puzzle in hand were just being finished: the 3×3 in hand, one turn from solved, its
  // clock past a minute. A moment after the room comes in, the last turn goes home, the clock stops on a time good for
  // the top five, and the camera goes to the iCube's screen, where the new entry is typed. Put the puzzle down (or take
  // another) and the hands have it.
  const fin = { stage: 0, t: 0, P: null, touched: false };
  function labFinaleSetup() {
    const P = puzzles.find((q) => q.key === 'cube3'); if (!P) return;
    applyMoves(P, [{ axis: 1, side: 1, dir: 1 }]);
    pick(P);
    view.v = 1; view.vel = 0; P.lift = 1; P.liftV = 0;    // already in hand when the room comes in
    Object.assign(fin, { stage: 1, t: 0, P, touched: false });
  }
  function labFinale(dt) {
    if (!fin.stage || !shown) return;
    const P = fin.P;
    if (A !== P) { fin.stage = 0; return; }
    fin.t += dt;
    if (fin.stage === 1) { const r = runOf(P); r.state = 'timing'; r.t0 = performance.now() - 64.6 * 1000; Object.assign(fin, { stage: 2, t: 0 }); }
    else if (fin.stage === 2) {
      if (host.classList.contains('sheet-up') && runOf(P).state === 'timing') { runOf(P).t0 = performance.now() - 64.6 * 1000; fin.t = 0; return; }   // the Sidecar's instructions (or any card) up: its clock waits under them
      if (runOf(P).state === 'done') fin.stage = 0;     // his own last turn: the celebration is on, and the entry after it
      else if (!fin.touched) fin.t = 0;                  // a first touch first: before one, a browser lets nothing be heard
      // then the audio's clock moving (an iPhone can take seconds to start it, and the cheer and Cubed would come that
      // late), six seconds at most
      else if (fin.t > 1.2 && turn.phase === 'idle' && (fin.t > 6 || !sound.ticking || sound.ticking())) { P.sim.target = 'solved'; P.sim.queue = 0; fin.stage = 3; }
    }
    else if (fin.stage === 3 && !P.sim.cur && !P.sim.history.length && atHome(P)) {
      stopClock(P, 'done'); runOf(P).t = 66.84;          // a time that makes the five, whatever the frame rate made of the last seconds
      celebrate(P); offerEntry(P); fin.stage = 0;
    }
  }
  // Every solve by hand goes in: once the cube has celebrated and settled, a beat, and the screen. Put down before
  // that, the chance is gone. A time too slow for its puzzle's top ten goes in just the same (3.0.5), the screen
  // saying YOU LOSE; it is kept in the world's fifty and its row lands under the tenth. The Sidecar makes one whatever
  // the time, with a sample time if it is slow.
  // Nothing loses it (3.0.8). From the solve until its initials are in, the time is kept on the device (PENDING_KEY):
  // if the app is closed, reloaded or put out by the phone before then, the screen comes up for it the next time the
  // app opens. Putting the cube down brings the screen at once; a card or the menu in the way is waited for; a
  // celebration that would not end is not waited for past eight seconds; and a screen already up close takes the entry
  // where it is. Once it is on, nothing closes the screen until the initials are in (closeScreen).
  let pending = null;
  const PENDING_KEY = 'axis-cube-pending';
  const keepPending = (p) => {
    if (LAB) return;
    try { if (p) localStorage.setItem(PENDING_KEY, JSON.stringify(p.pts != null ? { key: p.key, pts: p.pts } : p.easy ? { key: p.key, st: p.easy.st, cs: Math.round(p.easy.sec * 100) } : { key: p.key, cs: Math.round(p.sec * 100) })); else localStorage.removeItem(PENDING_KEY); } catch { /* kept for this visit only */ }
  };
  if (!LAB) {
    try {
      const k = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null');
      if (k && k.key === 'easy' && BOARDS.easy && Number.isInteger(k.st) && k.st > 0 && Number.isInteger(k.cs) && k.cs >= 0) pending = { P: null, key: 'easy', easy: { st: k.st, sec: k.cs / 100 }, t: -1.5, wait: 0 };   // (an Easy run's)
      else if (k && typeof k.key === 'string' && BOARDS[k.key] && Number.isInteger(k.cs) && k.cs > 0 && k.cs <= LAST * 100) pending = { P: null, key: k.key, sec: k.cs / 100, t: -1.5, wait: 0 };   // two seconds after the room is in
      else if (k && k.key === 'rush' && RUSH && Number.isInteger(k.pts) && k.pts > 0) pending = { P: null, key: 'rush', pts: k.pts, t: -1.5, wait: 0 };   // (a Rush run's points)
    } catch { /* nothing kept */ }
  }
  const rankIn = (key, sec) => BOARDS[key].findIndex((e) => sec < tableSec(e[0]));
  function offerEntry(P) {
    let sec = runOf(P).t;
    if (rankIn(P.key, sec) < 0 && LAB === 'amber') sec = 67.42;
    pending = { P, key: P.key, sec, t: 0, wait: 0 };
    keepPending(pending); tmNote({ k: 'entry', p: P.key, m: 'offer', ms: Math.round(sec * 1000) });
  }
  // A Rush run over, by the clock or by QUIT: its points go in as a solve's time does ("Initials and everything"),
  // once its results are put away (the cube down: see updatePending). A run worth nothing has nothing to put in.
  function offerPoints(pts) {
    if (!(pts > 0) || !BOARDS.rush) return;
    pending = { P: null, key: 'rush', pts: Math.floor(pts), t: 0, wait: 0 };
    keepPending(pending); tmNote({ k: 'entry', p: 'rush', m: 'offer' });
  }
  // An Easy run over, all thirty or given up (eva01): how far it got and how long it took go in the same way. One
  // that made no stage has nothing to put in.
  function offerEasy(st, sec) {
    if (!(st > 0) || !BOARDS.easy) return;
    pending = { P: null, key: 'easy', easy: { st: Math.floor(st), sec: Math.max(0, +sec || 0) }, t: 0, wait: 0 };
    keepPending(pending); tmNote({ k: 'entry', p: 'easy', m: 'offer' });
  }
  function updatePending(dt) {
    if (!pending || !shown || lab.on) return;
    if (crt.target === 1) {                             // the screen already up close (opened as the last turn landed): the entry starts on it
      if (crt.e > 0.6 && !crt.held) { const p = pending; pending = null; crt.fast = true; startEntry(p); if (OS) { os.on = true; os.page = 'table'; os.zoom = null; os.shakeKey = null; redrawScreen(); } }
      return;
    }
    pending.wait += dt;
    const jumping = happy.on && !!A && happy.P === A && pending.wait < 8;   // its celebration, while it lasts (never past eight seconds)
    if (jumping || osBusy() || sit.on || lockUI.on || rushHook.hold()) { pending.t = Math.min(pending.t, 0); return; }   // (and a Rush run in hand, its results up: they are put away first)
    if ((pending.t += dt) > 0.5) openScreen();
  }
  function startEntry(p) {
    if (lab.on) return;
    const key = p ? p.key : 'cube3', pts = p && p.pts != null ? p.pts : null, ez = p && p.easy ? p.easy : null, sec = p ? p.sec : 67.42;   // (Rush's: points, not a time; Easy's: stages and a time)
    const time = pts != null ? 'P' + pts : ez ? easyRow(ez.st, ez.sec) : tableTime(sec), rank = rankIn(key, tableSec(time)), lose = rank < 0;
    shownKey = key;
    if (p) tmNote({ k: 'entry', p: key, m: lose ? 'open-lose' : 'open' });
    Object.assign(lab, { on: true, done: false, key, rank: lose ? MOST : rank, lose, place: 0, tag: Math.random().toString(36).slice(2, 10).padEnd(8, '0'), time, letters: '', blink: true, blinkT: performance.now() });
    toPage(Math.floor(Math.min(lab.rank, MOST - 1) / PAGE), true);   // the page its row goes into (out of the ten: the last, under its tenth)
    // the keyboard, the clock's bar and the places for initials come with the quick zoom; the mark waits mixed for YES
    drawChip(pts != null || ez ? shownTime(time, key).trim() : clock(sec), 5, 5); drawLine(); redrawScreen(); chipC_reset();
    host.classList.add('entry');
  }
  function typeKey(k) {
    if (!lab.on) return;
    if (k === 'END') { openConfirm(); return; }
    if (k === 'DEL') { if (!lab.letters) return; lab.letters = lab.letters.slice(0, -1); }
    else if (lab.letters.length < 3) lab.letters += k;
    else return;
    lab.blink = true; lab.blinkT = performance.now();
    haptic.select(); sound.tick(); drawLine();
  }
  // YES: the keyboard goes, the iCube comes clear and the camera goes in to the screen, and the entry, now its row of the
  // table, goes into the iCube with it (see launchChip). The mark on the screen solves itself as the camera goes.
  function keepEntry() {
    if (!lab.on || !lab.letters || lab.placing) return;
    lab.placing = true; crt.stepT = 0;
    closeConfirm(); haptic.complete();
    if (sound.victory) sound.victory(false);            // the initials are in: the victory song gives way to the screen's
    host.classList.add('placing'); host.classList.remove('entry');
    drawChip(rowText(rankOf(lab.rank), shownTime(lab.time, lab.key), lab.letters.padEnd(3, ' ')), 12, 9);
    launchChip();
  }
  function placedEntry() {                             // arriving on its row: the merge begins, its 8-bit run on the bo-lup's second note
    if (!lab.placing || lab.merge >= 0) return;
    if (!lab.lose) { const rows = BOARDS[lab.key]; rows.splice(lab.rank, 0, [lab.time, lab.letters]); BOARDS[lab.key] = padRows(rows); keepBoards(); }   // out of the ten: its row stays under it (see board)
    Object.assign(lab, { done: true, mine: lab.rank, merge: 0 });
    sound.merge(0.075);
    syncBoards({ key: lab.key, ...toWorld(lab.key, lab.time), ini: lab.letters, tag: lab.tag });   // to the world's five, by way of the device's own list
    keepPending(null); tmNote({ k: 'entry', p: lab.key, m: 'kept' });   // its initials are in: nothing left to bring back
  }
  function mergedEntry() {                             // merged: the row is the screen's own
    Object.assign(lab, { on: false, placing: false, merge: -1 }); fly.on = false;
    redrawScreen(); host.classList.remove('placing'); chipC_reset();
    putLateBoards();                                   // the world's five, if it came back while the row went in
  }
  // a keyboard of the computer's own types the initials too: letters, Backspace, Enter (then Enter again, or Escape)
  const onKey = (e) => {
    if (!lab.on || crt.target !== 1) return;
    const confirming = host.querySelector('.confirm-wrap.open');
    if (e.key === 'Enter') { e.preventDefault(); if (confirming) keepEntry(); else typeKey('END'); }
    else if (e.key === 'Escape' && confirming) { e.preventDefault(); e.stopPropagation(); closeConfirm(); }
    else if (confirming) return;
    else if (e.key === 'Backspace') { e.preventDefault(); typeKey('DEL'); }
    else if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); typeKey(e.key.toUpperCase()); }
  };
  window.addEventListener('keydown', onKey, true);
  // The dark round the iCube: a soft ellipse, clear over the screen and its bezel, darkening across the iCube's face, and
  // beyond it only so far that the room still shows, out of focus (the lens opens up close to the screen, see the
  // aperture). The scene places it on the screen as it is seen now; the stylesheet draws it.
  const SHROUD = 0.45;                                  // how dark it gets beyond the iCube (the exposure darkens it too)
  function updateShroud() {
    const k = smooth(crt.e, 0.05, 0.85);
    if (k < 0.002) { if (shroudOn) { shroudOn = false; shroud.style.opacity = '0'; } return; }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of crt.edge) {
      shP.copy(q).project(camera);
      const x = (shP.x + 1) / 2 * box.w, y = (1 - shP.y) / 2 * box.h;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const st = shroud.style;
    st.setProperty('--cx', ((x0 + x1) / 2).toFixed(1) + 'px'); st.setProperty('--cy', ((y0 + y1) / 2 + (y1 - y0) * 0.12).toFixed(1) + 'px');
    st.setProperty('--rx', ((x1 - x0) * 0.78).toFixed(1) + 'px'); st.setProperty('--ry', ((y1 - y0) * 0.95).toFixed(1) + 'px');
    st.opacity = (k * SHROUD).toFixed(3);
    shroudOn = true;
  }

  // The iCube's screen comes close with a puzzle in hand by a tap on the iCube (2.6.7), or a long press on it
  // (ICUBE_HOLD); from the ottoman, by a pull down (PULL_MARK, below). The tap is waited on for a double tap's time
  // (DOUBLE_MS) first, as a second tap there is still the double tap that turns the puzzle round, and any new touch
  // (that second tap, or a slide) calls it off. The double tap and the slide down on the iCube are gone (2.6.7).
  const ICUBE_HOLD = 0.45;
  const icd = { on: false, timer: 0 };
  function icubeDown(x, y, owner) {                     // owner: whose touch it is, asked again when the press has lasted
    clearTimeout(icd.timer);
    icd.on = crt.target === 0 && onICube(x, y);
    if (icd.on) icd.timer = setTimeout(() => { if (icd.on && owner()) { icd.on = false; haptic.select(); openScreen(); } }, ICUBE_HOLD * 1000);
  }
  const icubeOff = () => { icd.on = false; clearTimeout(icd.timer); };
  let icOpen = 0;                                       // the tap's wait
  function icCancel() { clearTimeout(icOpen); icOpen = 0; }
  function icTapped() {                                 // a tap on the iCube, a puzzle in hand: its screen, once nothing else has come
    icCancel();
    icOpen = setTimeout(() => { icOpen = 0; if (A && crt.target === 0 && ptr.id === null) openScreen(); }, DOUBLE_MS);
  }
  // From the ottoman, a pull down anywhere off the puzzles (above the ottoman, or on its leather between them) draws the
  // iCube up with the finger (2.6.0), as a pull down on its screen draws the room back: the camera sets off toward it,
  // a third of the way at most, and let go past PULL_MARK (or flung down) it comes all the way; short of that, back.
  const PULL_MARK = 64, PULL_FLICK = 500, PULL_K = 0.35, PULL_PX = 320;
  const TITLE_DEAD = 10, TITLE_MARK = 96;              // RUSH MODE's title: how far a finger goes before it moves, and past where let go it is gone
  canvas.addEventListener('pointerdown', () => { if (fin.stage === 2) { fin.touched = true; fin.t = 0; } }, true);   // a lab's opening on a solve: a touch, and the time from it
  canvas.addEventListener('pointerdown', (e) => {
    if (rushHook.busy() && !rushHook.card()) return;     // the teacher is showing a step: hands off (Rush's PAUSE still goes away under a pull down)
    rushHook.touch();                                    // (and a nudge it was giving the cube stops under the finger)
    icCancel();                                        // a new touch: a tap on the iCube just before was not only that
    measure();                                         // where the canvas is now: its frame can have moved since the last resize
    if (ptr.id !== null) return;
    ptr.id = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    ptr.x = ptr.x0 = e.clientX; ptr.y = ptr.y0 = e.clientY; ptr.t0 = ptr.tPrev = performance.now(); ptr.v = 0; ptr.armed = false; ptr.hit = null; ptr.dial = null;
    ptr.trail = [[e.timeStamp, e.clientX, e.clientY]]; ptr.grip = SPIN_K * kSens; ptr.pull = false;
    icubeOff();
    if (crt.target !== 1) { const id = e.pointerId; icubeDown(e.clientX, e.clientY, () => ptr.id === id && Math.hypot(ptr.x - ptr.x0, ptr.y - ptr.y0) < 10 && (ptr.mode === 'tap' || ptr.mode === 'outside' || ptr.mode === 'look' || ptr.mode === 'hold' || (ptr.mode === 'title' && rushHook.title()))); }
    if (crt.target === 1) { ptr.mode = 'screen'; crt.held = true; ptr.scroll = null; pg.y0 = pg.y; dirPg.y0 = dirPg.y; }    // close on the screen: a touch scrolls the five, or is for coming back
    else if (!A) {
      ptr.mode = 'tap'; ptr.hit = pickAt(e.clientX, e.clientY); ptr.tipped = false; hideTip();
      ptr.pull = !ptr.hit && view.target === 0;          // off the puzzles: a pull down from here brings the iCube up
      if (ptr.hit && !ptr.hit.teaser) tipTimer = setTimeout(() => { if (ptr.mode === 'tap' && ptr.hit && !A) { ptr.tipped = true; showTip(ptr.hit); } }, 380);   // (the worn cube keeps its name to itself, for now)
    }
    else if (A.master && rushHook.card()) { ptr.mode = 'title'; ptr.way = crt.e < 1e-3 ? null : 'none'; }   // RUSH MODE or PAUSE up: a pull down or a slide to the right takes it away, and the cube down (a run kept, paused), as any card (on the title, a tap on the iCube is still its screen)
    else {
      const c = onScreen(A), onIt = Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.r;
      ptr.right = !ctl.noRoll && inRightBand(e.clientX);   // Disable Roll: the right of the line tips, as the left does
      if (onIt && (seq.running || A.master)) { ptr.mode = 'spin'; beginFlip(); }   // (the teaching cube, mixed: a touch on it only ever flips it. No hold that gives up, no tap that turns a face round)
      else if (onIt) { ptr.mode = 'hold'; Object.assign(hold, { on: true, t: 0, fired: false, remix: false }); }
      else {
        const disc = A.crazy && !seq.running && !proOn(A) ? dialAt(e.clientX, e.clientY) : null;   // (Super Pro: no dial, the right grid turns the front)
        const aim = seq.running || (disc && disc.inside) ? null : aimAt(e.clientX, e.clientY);
        if (disc && disc.inside) { ptr.mode = 'aim'; ptr.aim = null; ptr.dial = disc; ptr.wide = false; gridTap = null; }   // inside the dial: it is the dial's
        else if (aim && aim.dot) {
          ptr.mode = 'aim'; ptr.aim = aim; aim.dot.el.classList.add('aim'); ptr.dial = A.crazy && !proOn(A) ? dialAt(e.clientX, e.clientY) : null;
          ptr.wide = !!gridTap && e.timeStamp - gridTap.t < DOUBLE_MS && Math.hypot(e.clientX - gridTap.x, e.clientY - gridTap.y) < DOUBLE_PX;
          gridTap = null;
        }
        else ptr.mode = seq.running ? 'look' : 'outside';                 // outside the rings: a slide turns the whole puzzle, as on it
      }
    }
    ptr.from = ptr.mode;                                 // for telemetry: how the touch began
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== ptr.id) return;
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];   // every point the finger passed, with its time
    for (const c of evs.length ? evs : [e]) ptr.trail.push([c.timeStamp, c.clientX, c.clientY]);
    if (ptr.trail.length > 32) ptr.trail.splice(0, ptr.trail.length - 32);
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    ptr.x = e.clientX; ptr.y = e.clientY;
    const now = performance.now(), dtm = Math.max(0.004, (now - ptr.tPrev) / 1000); ptr.tPrev = now;
    const mx = ptr.x - ptr.x0, my = ptr.y - ptr.y0;
    if (ptr.pull && ptr.mode === 'tap' && Math.hypot(mx, my) >= 10) {   // which way it went: down, the iCube's; any other way, nothing
      ptr.pull = false;
      if (my > 0 && Math.abs(mx) < 0.7 * my && crt.target === 0 && !A) { ptr.mode = 'pull'; ptr.pullV = crt.v; icubeOff(); crt.held = true; crt.vel = 0; captureGlass(); }
    }
    if (ptr.mode === 'pull') { crt.v = ptr.pullV + (1 - ptr.pullV) * PULL_K * clamp(my / PULL_PX, 0, 1); return; }
    if (ptr.mode === 'tap') { if (Math.hypot(mx, my) > 12) { ptr.hit = null; hideTip(); } return; }
    if (ptr.mode === 'title') {                          // the first 10 px say which way: down or to the right, the title goes with the finger from there; any other way, nothing
      if (!ptr.way) {
        if (Math.hypot(mx, my) < TITLE_DEAD) return;
        ptr.way = my > 0 && Math.abs(mx) < 0.7 * my ? 'down' : mx > 0 && Math.abs(my) < 0.7 * mx ? 'right' : 'none';
        if (ptr.way !== 'none') icubeOff();
      }
      if (ptr.way === 'down') rushHook.titleDrag(0, Math.max(0, my - TITLE_DEAD));
      else if (ptr.way === 'right') rushHook.titleDrag(Math.max(0, mx - TITLE_DEAD), 0);
      return;
    }
    if (ptr.mode === 'screen') {
      // up and down, with more than a page: the five scrolls, its page snapping when let go (down on the first page is
      // still the way back); otherwise a pull down or a slide to the right draws the room back with the finger. While
      // initials are typed, neither: the entry stays until its initials are in
      if (ptr.scroll === null && Math.hypot(mx, my) > 8) {
        if (OS_TALL && os.on && os.page === 'dir') ptr.scroll = !os.zoom && Math.abs(my) > Math.abs(mx) && (my < 0 || dirPg.y0 > 0.5) ? 'dir' : false;   // (4.5.6) the directory's pages
        else ptr.scroll = !lab.on && !(os.on && os.page === 'dir') && pagesOf(shownKey) > 1 && Math.abs(my) > Math.abs(mx) && (my < 0 || pg.y0 > 0.5);
      }
      if (ptr.scroll === 'dir') {
        const k = 12 / Math.max(1, rowOnScreen(1).y - rowOnScreen(0).y), last = dirY(dirPages() - 1);
        let y = dirPg.y0 - my * k;
        if (y < 0) y *= 0.35; else if (y > last) y = last + (y - last) * 0.35;   // past either end, against friction
        dirPg.y = y; dirPg.v = 0; dirPg.drag = true; redrawScreen();
        return;
      }
      if (ptr.scroll) {
        const k = 12 / Math.max(1, rowOnScreen(1).y - rowOnScreen(0).y), last = pageY(pagesOf(shownKey) - 1);
        let y = pg.y0 - my * k;
        if (y < 0) y *= 0.35; else if (y > last) y = last + (y - last) * 0.35;   // past either end, against friction
        pg.y = y; pg.v = 0; pg.drag = true; redrawScreen();
        return;
      }
      if (!lab.on) { crt.v = 1 - 0.35 * Math.min(1, Math.max(0, mx, my) / 320); crt.vel = 0; }
      return;
    }
    if (!A) return;
    if (ptr.mode === 'outside') {                         // a touch beside the grid: once it slides, it turns the puzzle round
      if (Math.hypot(mx, my) < SWIPE_PX) return;
      ptr.mode = 'spin'; beginFlip();                       // which way it turns is read a little further on
      return;
    }
    if (ptr.mode === 'aim') {                              // the first few pixels say which way the swipe goes
      if (Math.hypot(mx, my) < AIM_PX) return;
      if (ptr.dial) {                                      // on the dial's ring: along it, the dial; across it, the row or column as ever. Inside it: the dial
        const D = ptr.dial, ux = ptr.x0 - D.cx, uy = ptr.y0 - D.cy, ul = Math.hypot(ux, uy) || 1;
        const along = Math.abs((mx * uy - my * ux) / ul), across = Math.abs((mx * ux + my * uy) / ul);
        if (D.inside) {                                    // held from the ring where the slide is heading: the point on it square to the slide, on the
          const ml = Math.hypot(mx, my) || 1, px = -my / ml, py = mx / ml;   // touch's side of the middle, so even a slide straight across turns it,
          const off = ux * px + uy * py;                   // smoothly. From the middle itself, the upper or the right one: right and down turn it clockwise
          const side = Math.abs(off) > D.arm * 0.12 ? Math.sign(off) : px - py >= 0 ? 1 : -1;
          const RR = D.arm * 0.62;
          D.ox = D.cx + px * side * RR - ptr.x0; D.oy = D.cy + py * side * RR - ptr.y0;
        }
        const dl = D.inside || along > across ? beginDial() : false;
        if (dl === 'solved' || (D.inside && !dl)) { clearAim(); ptr.mode = 'none'; return; }
        if (dl) {
          clearAim(); ptr.mode = 'dial';
          const a0 = Math.atan2(ptr.y0 + D.oy - D.cy, ptr.x0 + D.ox - D.cx);
          D.a = Math.atan2(ptr.y + D.oy - D.cy, ptr.x + D.ox - D.cx);
          turn.ang = -turn.sgn * wrapPi(D.a - a0);
          return;
        }
      }
      const kind = sideways(mx, my) ? 'layer' : 'slice', r = ptr.aim[kind];
      let toward = 1;
      if (ptr.wide && r && r.pos === 0) {                  // from the middle: the outer one on the finger's side
        const b = (proOn(A) ? ptr.aim.dot : r.dots[0]).el.getBoundingClientRect(), mid = kind === 'layer' ? b.top + b.height / 2 : b.left + b.width / 2;   // (Super Pro's rows lean: the middle where the finger is)
        toward = kind === 'layer' ? (ptr.y0 < mid ? 1 : -1) : (ptr.x0 > mid ? 1 : -1);
      }
      const onDot = ptr.aim.dot;                           // (the Skewb turns by the ring itself, not its row or column)
      clearAim();
      const got = r ? beginTurn(kind, r, ptr.wide, toward, onDot, [mx, my]) : false;
      if (got === 'blocked') { complain(); tmNote(tmGesture('refuse', e)); ptr.mode = 'none'; }   // the Square-1's slash, with the cut not clear: no, no
      else if (got === 'solved') ptr.mode = 'none';                 // the last turn landed it solved: nothing more
      else if (got) {
        const d = turn.skDir ? mx * turn.skDir[0] + my * turn.skDir[1] : kind === 'layer' ? mx : my;
        ptr.mode = 'turn'; turn.ang = turn.sgn * d * kSens / TURN_PX * Q;
        ptr.v = d / Math.max(0.016, (now - ptr.t0) / 1000);
      } else {                                              // nothing to turn that way: the puzzle turns round instead
        ptr.mode = 'spin'; beginFlip();
      }
    } else if (ptr.mode === 'dial' && turn.phase === 'drag') {
      const a = Math.atan2(ptr.y + ptr.dial.oy - ptr.dial.cy, ptr.x + ptr.dial.ox - ptr.dial.cx);
      turn.ang += -turn.sgn * wrapPi(a - ptr.dial.a); ptr.dial.a = a;
    } else if (ptr.mode === 'turn' && turn.phase === 'drag') {
      const d = turn.skDir ? dx * turn.skDir[0] + dy * turn.skDir[1] : turn.kind === 'layer' ? dx : dy;
      turn.ang += turn.sgn * d * kSens / TURN_PX * Q;
      ptr.v = lerp(ptr.v, d / dtm, 0.5);
    } else if (ptr.mode === 'hold') {
      if (hold.on && !hold.fired) {
        // a hold is a finger that stays put: as soon as it drags, the hold is off and the puzzle spins with it
        // (a little more travel is allowed once the hold has taken, so a resting finger can tremble)
        if (Math.hypot(mx, my) > (hold.t < SWIPE_T ? SWIPE_PX : SWIPE_PX * 2)) { cancelHold(); ptr.mode = 'spin'; beginFlip(); }
      }
      else if (hold.remix && Math.hypot(mx, my) > SWIPE_PX * 2) hold.remix = false;   // slid away while it solves: the solve stands
    } else if (ptr.mode === 'spin') {
      const down = my > 0 && Math.abs(mx) < DOCK.lean * my, dead = DOCK.dead(), arm = DOCK.arm();   // a mix running or not
      const pull = down ? clamp((my - dead) / (arm - dead), 0, 1.12) : 0, armed = down && my > arm;
      const fresh = !rot.locked;                        // once its way is read, the flip takes all the travel since the touch
      if (fresh) { if (Math.hypot(mx, my) < LOCK_PX) return; lockFlip(sideways(mx, my), ptr.right); }
      const grip = SPIN_K * kSens * (1 - 0.88 * Math.min(1, pull));           // the more it is pulled down, the less it flips
      const across = rot.axis === Y_AX, d = (across ? dx : dy) * grip;
      const go = fresh ? (across ? mx : my) * grip : d, c = (fresh ? (across ? my : mx) : (across ? dy : dx)) * grip;
      rot.ang += go; ptr.grip = grip;
      rot.wob = clamp(rot.wob + c * WOB_K, -WOB_MAX, WOB_MAX);         // across the flip, only a little give
      rot.w = lerp(rot.w, d / dtm, 0.45);
      composeRot();
      A.pullT = pull;
      if (armed !== ptr.armed) { ptr.armed = armed; haptic.select(); sound.arm(); }
    } else if (ptr.mode === 'look') {
      // beside the puzzle while it mixes: a slide looks round the room, but a pull straight down is the one that puts it back
      if (!ptr.armed && Math.hypot(mx, my) >= LOCK_PX && my > 0 && Math.abs(mx) < DOCK.lean * my) { ptr.armed = false; ptr.mode = 'spin'; beginFlip(); return; }
      orbit.yawT = clamp(orbit.yawT - dx * 0.0042, -ORBIT.yaw, ORBIT.yaw);
      orbit.pitchT = clamp(orbit.pitchT + dy * 0.003, ORBIT.pitchMin, ORBIT.pitchMax);
    }
  });
  function release(e) {
    if (e.pointerId !== ptr.id) return;
    icubeOff();
    const up = e.type === 'pointerup';
    if (up) ptr.trail.push([e.timeStamp, e.clientX, e.clientY]);
    const still = Math.hypot(ptr.x - ptr.x0, ptr.y - ptr.y0) < 12;
    if (up && !still && A && (ptr.mode === 'aim' || ptr.mode === 'outside' || (ptr.mode === 'hold' && hold.on && !hold.fired))) tmNote(tmGesture('lost', e));   // a slide on a puzzle that became nothing
    if (ptr.mode === 'screen') {
      crt.held = false;
      if (ptr.scroll === 'dir') {                       // (4.5.6) let go of the directory: the page it is nearest, or the next the way it was flung
        dirPg.drag = false;
        const k = 12 / Math.max(1, rowOnScreen(1).y - rowOnScreen(0).y), vy = up ? fingerSpeed(2) : 0;
        dirTo(Math.round((dirPg.y + clamp(-vy * k * 0.18, -60, 60)) / dirY(1)));
      }
      else if (ptr.scroll) {                            // let go of the five: the page it is nearest, or the next one the way it was flung
        pg.drag = false;
        const k = 12 / Math.max(1, rowOnScreen(1).y - rowOnScreen(0).y), vy = up ? fingerSpeed(2) : 0;
        const fling = clamp(-vy * k * 0.18, -60, 60);
        toPage(nearestPage(pg.y + fling));
      }
      else if (up && still && !lab.on && icTwice(ptr.x, ptr.y, e.timeStamp)) { icTap = null; haptic.select(); closeScreen(); }   // a double tap on the screen takes it back (2.5.8)
      else {
        if (up && still) icTap = { x: ptr.x, y: ptr.y, t: e.timeStamp };
        if (up && still && os.on && osTap(ptr.x, ptr.y)) { /* Cube OS took it */ }
        else if (up && still && !lab.on && !screenPx(ptr.x, ptr.y)) { icTap = null; haptic.select(); closeScreen(); }   // a tap away from the screen (the iCube's shell, the room round it) brings the room back (3.1.7)
        else if (up && !lab.on && Math.max(ptr.x - ptr.x0, ptr.y - ptr.y0) > 64) closeScreen();   // a slide away (down, or to the right) takes it back; a single tap on the iCube does not (2.1.6). Short of that it springs back, and while initials are typed nothing closes it
      }
    }
    else if (ptr.mode === 'pull') {                       // the iCube drawn up: past the mark, or flung down, it comes; else back
      crt.held = false;
      const my = ptr.y - ptr.y0, vy = up ? fingerSpeed(2) : 0;
      if (up && crt.target === 0 && !A && (my > PULL_MARK || (my > 24 && vy > PULL_FLICK))) openScreen();
    }
    else if (ptr.mode === 'title') {                     // let go: past the mark, or flung, the title flies off the way it went and the cube goes down; short of it, back on a spring
      const down = ptr.way === 'down', d = down ? ptr.y - ptr.y0 : ptr.x - ptr.x0, v = up ? fingerSpeed(down ? 2 : 1) : 0;
      if (ptr.way === 'down' || ptr.way === 'right') {
        const out = up && (d > TITLE_MARK || (d > 24 && v > PULL_FLICK));
        rushHook.titleLet(out, () => { if (A && A.master && rushHook.card() && putDown()) tmNote(tmGesture('put', e)); });
      }
      else if (up && still && crt.target === 0 && rushHook.title() && onICube(ptr.x, ptr.y)) icTapped();
    }
    else if (ptr.mode === 'tap' && ptr.tipped) hideTip();   // held to read its name: it stays where it is
    else if (ptr.mode === 'tap') { hideTip(); if (ptr.hit && up) pick(ptr.hit); else if (up && still && BENCH && LOCKS && !A && !onICube(ptr.x, ptr.y)) floorTap(); }
    else if (!A) { /* it was put down mid-gesture */ }
    else if (ptr.mode === 'outside' || ptr.mode === 'look') {   // 'look': beside the puzzle while it mixes itself up
      if (up && still) {
        const twice = ptr.mode === 'outside' && tapOutside(ptr.x, ptr.y, e.timeStamp);   // the second of two: the puzzle turns round
        if (!twice && crt.target === 0 && onICube(ptr.x, ptr.y)) icTapped();               // on the iCube: its screen, unless a second tap or a slide comes (2.6.7)
      }
    }
    else if (ptr.mode === 'aim') { if (up && still && !ptr.wide && !(CHEAT && rushHook.cheat(-1))) gridTap = { x: ptr.x, y: ptr.y, t: e.timeStamp }; }   // a tap on the grid: a slide right after it is wide (eva02, in Rush: back a stage)
    else if (ptr.mode === 'dial' && turn.phase === 'drag') {
      turn.vel = -turn.sgn * (up ? dialSpeed() * kForce : 0);       // how fast it was going round as it lifted
      releaseTurn();
      turn.rec = Object.assign(tmGesture('dial', e), { a: +(turn.ang / (turn.step || Q)).toFixed(2), v: Math.round(turn.vel * 100) / 100, s: turn.phase === 'spin' ? 1 : 0 });
    }
    else if (ptr.mode === 'turn' && turn.phase === 'drag') {
      ptr.v = up ? fingerSpeed(turn.kind === 'layer' ? 1 : 2) : 0;   // its speed as it lifts
      turn.vel = turn.sgn * ptr.v * kSens * kForce / TURN_PX * Q;
      releaseTurn();
      turn.rec = Object.assign(tmGesture('clack', e), { a: +(turn.ang / (turn.step || Q)).toFixed(2), v: Math.round(ptr.v), s: turn.phase === 'spin' ? 1 : 0, r: turn.kind === 'layer' ? 'row' : 'col' });
    } else if (ptr.mode === 'spin') {
      A.pullT = 0;
      if (CHEAT && up && still && performance.now() - ptr.t0 < 300 && rushHook.cheat(1)) { rot.w = 0; releaseFlip(); }   // (eva02, in Rush: a tap on the cube, the next stage)
      else if (ptr.armed && up && putDown()) tmNote(tmGesture('put', e));
      else {
        rot.w = up ? fingerSpeed(rot.axis === Y_AX ? 1 : 2) * ptr.grip * kForce : 0;   // its speed as it lifts
        releaseFlip();
        rot.rec = Object.assign(tmGesture('flip', e), { ax: rot.axis === Y_AX ? 'y' : rot.axis === X_AX ? 'x' : 'z', a: +(rot.ang / Q - rot.from).toFixed(2), v: Math.round(rot.w * 100) / 100, s: rot.phase === 'spin' ? 1 : 0, c: rot.recCaught ? 1 : 0 });
      }
    } else if (ptr.mode === 'hold' && hold.on && !hold.fired) {
      const quick = hold.t < 0.3;                         // measured on the hold's own clock: a tap is a press the puzzle had barely begun to open for
      cancelHold(); if (quick) { tapPuzzle(ptr.x, ptr.y); tmNote(tmGesture('tap', e)); }
    }
    hold.on = false; clearAim();
    ptr.id = null; ptr.mode = ''; ptr.hit = null; ptr.armed = false; ptr.wide = false; canvas.classList.remove('dragging');
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); orbit.r = clamp(orbit.r + e.deltaY * 0.0015, ORBIT.rMin, ORBIT.rMax); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (osBack() || closeLog() || closeScreen() || putDown()) e.preventDefault(); }
    else if (A && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); runSequence(); }
    else if (!A && e.key >= '1' && e.key <= String(puzzles.length)) { e.preventDefault(); pick(puzzles[+e.key - 1]); }
  });

  /* ───────────────────────── frame ───────────────────────── */
  const pieceDir = V3(), sway = new T.Quaternion(), swayE = new T.Euler(), home = V3(), camPlay = V3(), camSel = V3(), camTgt = V3(), mmVia = V3();
  let last = performance.now(), frames = 0;
  function frame(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    if (pace.skip && (pace.tick++ & 1)) return;           // a fast screen that cannot hold its own rate: every other frame, evenly (see pace)
    paceApply();
    if (resizeDue) { resizeDue = false; resize(); }      // a change of resolution clears the canvas, so it is made before this frame is drawn, never after one
    if (TM && shown && now - last < 1000) tmFrame(now - last, !A ? 0 : rot.phase !== 'idle' || turn.phase !== 'idle' ? 2 : 1);   // telemetry: this frame's time, as it was (not clamped)
    if (shown && !document.hidden && !pace.manual && !(remixFx && remixFx.running())) paceFrame(now - last);   // the remix's show is not the phone's pace: its frames are not counted
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    const t = now / 1000;
    const amp = reduceMotion ? 0.4 : 1;
    // A screen of the page's own can be in front (the welcome, the install screen): the room is built behind it all
    // the same, but the loader is not lifted until it is gone, and once the room is ready it is not drawn either
    const held = !!(opts && typeof opts.hold === 'function' && opts.hold());
    if (!shown && frames >= 3 && pendingPhotos === 0) host.dataset.room = 'ready';      // for the page: the room is ready to come in
    if (held && !shown && frames >= 3 && pendingPhotos === 0 && (!PLATE || !plate.on || plate.run >= 8 || frames >= 120)) return;   // (3.2.7) the still is taken behind the screen too, then nothing more is drawn
    if (!held && !shown && frames >= 3 && pendingPhotos === 0 && stillReady(now)) reveal();       // the screen in front has just gone and the room was waiting: the bar starts its run now, while this frame is drawn

    // look
    if (envStale) { envStale = false; look.envDirty = true; }
    if (look.envDirty) { captureEnv(); look.envDirty = false; }

    // a solve that made its five: the screen, once the cube has settled; and the five on the screen, the puzzle in hand's
    updatePending(dt); updateSit(dt); updateLock(dt); updateScroll(dt); updateDirScroll(dt); updateDrops(dt); updateOS(dt);
    if (A && !A.master && !lab.on && !os.on && shownKey !== A.key) { shownKey = A.key; toPage(0, true); redrawScreen(); }   // in Cube OS the screen shows what was opened there
    // a mix still running on a puzzle put down: it goes on to its end, on the way down
    if (seq.running && seq.P && seq.P !== A) stepMoves(seq.P, dt);
    // the puzzle in hand: rings, spin, sequences, hold
    if (A) {
      if (!seq.running) updateTurn(dt);
      updateHappy(dt); updateSpin(dt);
      stepMoves(A, dt);

      if (fin.stage) labFinale(dt);
      if (seq.auto === A && view.v > 0.92 && !seq.running) { seq.auto = null; cancelHold(); runSequence(true); }
      if (hold.on && !hold.fired) {
        hold.t += dt;
        const k = clamp((hold.t - 0.12) / (HOLD - 0.12), 0, 1);
        A.exT = 0.7 * k * k;
        if (hold.t >= HOLD) { hold.fired = true; hold.remix = !atHome(A) && A.sim.history.length > 0; haptic.complete(); runSequence(); if (hold.remix) { paceSolve(A); remixFx.prime(); } }   // mixed: this hold solves it
      }
      else if (hold.on && hold.remix) {                 // and held on: at REMIX, mixed again
        hold.t += dt;
        if (hold.t >= REMIX) { hold.remix = false; haptic.complete(); remix(A); }
      }
    }
    if (!A && remixFx && remixFx.running()) remixFx.stop();   // put down: the show is over
    if (remixFx) remixFx.tick(now);
    // what is heard of all that: the growl of a hold filling, and the air of whatever is spinning
    sound.charge(Math.max(beeK, A && hold.on && !hold.fired ? clamp((hold.t - 0.12) / (HOLD - 0.12), 0, 1) : 0, A && hold.on && hold.remix ? clamp((hold.t - HOLD - 0.3) / (REMIX - HOLD - 0.3), 0, 1) : 0));   // the bee's hold growls as a mix's does
    sound.wind(A ? clamp((Math.max(rot.phase === 'idle' ? 0 : rot.phase === 'qsnap' ? rot.vel.length() : Math.abs(rot.w), turn.phase === 'idle' ? 0 : Math.abs(turn.vel)) - 2.5) / 13, 0, 1) : 0);
    // and the music: the lo-fi loop while the puzzles wait on the ottoman to be chosen, and the same song as a chip
    // tune whenever the high scores' screen is up close (from the ottoman, or after a solve), and very faintly, a fifth
    // of the way up, while a puzzle is held
    // (in Rush, which has its own, none: Marcos, 5 Dec, "in rush mode the background music from the icm shouldn't
    // sound"; but on its title the chip tune, as the ICM's screen plays it: "When opening the title screen of rush mode
    // should have the icm chiptune on")
    const rushTitle = rushHook.title();
    if (sound.music) sound.music(shown && !held && (rushTitle || !rushHook.playing()) ? (rushTitle || crt.target === 1 ? 0.8 : !A ? 1 : 0.2) : 0, rushTitle || crt.target === 1 || !!A);
    bob.vel.addScaledVector(bob.off, -26 * dt).multiplyScalar(Math.exp(-3.4 * dt));
    bob.off.addScaledVector(bob.vel, dt);
    if (slide.P) {                                       // the title's slide, on the cube: a spring a touch looser than the title's (it stands farther back)
      if (slide.P !== A || !rushHook.card()) slide.tx = slide.ty = 0;   // put down, or the card gone some other way: back to nothing
      const h = Math.min(dt, 1 / 30);
      slide.vx += ((slide.tx - slide.x) * 300 - slide.vx * 26) * h; slide.x += slide.vx * h;
      slide.vy += ((slide.ty - slide.y) * 300 - slide.vy * 26) * h; slide.y += slide.vy * h;
      if (!slide.tx && !slide.ty && Math.abs(slide.x) + Math.abs(slide.y) < 0.3 && Math.abs(slide.vx) + Math.abs(slide.vy) < 3) Object.assign(slide, { P: null, x: 0, y: 0, vx: 0, vy: 0 });
    }

    // camera: over the ottoman to choose, in front of the puzzle to play, and the way between
    orbit.yaw += (orbit.yawT - orbit.yaw) * Math.min(1, dt * 6); orbit.pitch += (orbit.pitchT - orbit.pitch) * Math.min(1, dt * 6);
    if (!A) eV.set(0, 0, 0);                             // the flip as the screen sees it: the camera leans a little the same way
    else if (rot.phase === 'qsnap') eV.copy(rot.vel).applyQuaternion(A.tilt);
    else eV.copy(rot.axis).multiplyScalar(rot.w).applyQuaternion(A.tilt);
    const lean = reduceMotion || PLATE || rot.phase !== 'qsnap' ? 0 : 1;   // a swipe's flip leaves the camera still; a face tap's turn leans it (not in the Sidebar: its still is taken from one place)
    const breath = reduceMotion || PLATE ? 0 : 1;          // the camera's slow drift; none in the Sidebar, so a live frame and the still line up
    kick.yaw += (clamp(-eV.y * 0.02, -0.06, 0.06) * lean - kick.yaw) * Math.min(1, dt * 4);
    kick.pitch += (clamp(eV.x * 0.012, -0.035, 0.035) * lean - kick.pitch) * Math.min(1, dt * 4);
    const yaw = clamp(orbit.yaw + kick.yaw, -ORBIT.yaw, ORBIT.yaw) + breath * Math.sin(t * 0.17) * 0.018;
    const pitch = clamp(orbit.pitch + kick.pitch, ORBIT.pitchMin, ORBIT.pitchMax) + breath * Math.sin(t * 0.13 + 1) * 0.008;
    camPlay.set(CAM_TARGET.x + orbit.r * Math.sin(yaw) * Math.cos(pitch), CAM_TARGET.y + orbit.r * Math.sin(pitch), CAM_TARGET.z + orbit.r * Math.cos(yaw) * Math.cos(pitch));
    camSel.set(SELECT.cam.x + breath * Math.sin(t * 0.21) * 0.014 * CAM_IN * amp, SELECT.cam.y, SELECT.cam.z + breath * Math.sin(t * 0.17 + 1) * 0.012 * CAM_IN * amp);
    view.vel += ((view.target - view.v) * 22 - view.vel * 8.6) * dt; view.v += view.vel * dt;
    const ve = smooth(clamp(view.v, 0, 1), 0, 1);
    camera.position.lerpVectors(camSel, camPlay, ve);
    camera.lookAt(camTgt.lerpVectors(SELECT.tgt, CAM_TARGET, ve));
    // the first-time hint's dip: the camera goes down with the puzzle, so it feels like going back
    sit.cam += ((sit.on && sit.shown && sit.go < 0 ? sit.k : 0) - sit.cam) * Math.min(1, dt * 5);
    if (sit.cam > 1e-4) { camera.position.y -= 0.34 * sit.cam; camTgt.y -= 0.46 * sit.cam; camera.lookAt(camTgt); }
    if (AFLOAT) { roomCam.pos.copy(camera.position); roomCam.q.copy(camera.quaternion); }   // the camera as the room has it, before the screen draws it away
    // the screen, close: the camera goes square on to it, near enough for it to fill the frame
    if (!crt.held) { const ks = crt.fast ? 95 : 30, kd = crt.fast ? 18.5 : 10.4; crt.vel += ((crt.target - crt.v) * ks - crt.vel * kd) * dt; crt.v += crt.vel * dt; }
    crt.e = smooth(clamp(crt.v, 0, 1), 0, 1);
    if (crt.e > 1e-4) {
      const tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * camera.aspect;
      let dist = SCR_K * Math.max(SCR_W / 2 / (0.8 * tanH), SCR_H / 2 / (0.66 * tanV));
      {                                                  // typing: the screen higher, the keyboard under it; else in to the screen, square on and closer
        const kT = lab.on && !lab.placing ? 0 : 1;
        crt.kv += ((kT - crt.k) * 60 - crt.kv * 13) * dt; crt.k += crt.kv * dt;
        dist *= lerp(1, 0.9, crt.k);
      }
      crt.cam.copy(crt.at).addScaledVector(crt.n, dist); crt.look.copy(crt.at);
      { const lift = 0.19 * 2 * dist * tanV * (1 - crt.k); crt.cam.addScaledVector(crt.up, -lift); crt.look.addScaledVector(crt.up, -lift); }
      camera.position.lerp(crt.cam, crt.e); camera.lookAt(camTgt.lerp(crt.look, crt.e));
    }
    if (PLATE) {                                         // the still: taken once all is at rest for three frames; while it holds, the camera holds where it was taken
      const st = plate.on && plateStill(), redrawn = plate.dirty; plate.dirty = false;
      if (!st) { if (plate.valid) shadowHold = Math.max(shadowHold, 2); plate.valid = false; plate.n = 0; }
      else { if (redrawn) plate.valid = false; if (!plate.valid) plate.n++; }   // (3.2.7) something redrawn with the room at rest (the screen, as the world's fives come in; the look): taken again at once, one heavy frame, not four
      plate.bake = st && !plate.valid && plate.n >= 3;
      plate.run = plate.valid ? plate.run + 1 : 0;       // frames drawn on the still since it was taken: the loader waits for a few
      if (plate.valid) { camera.position.copy(plate.pos); camera.quaternion.copy(plate.quat); }
    }
    // Rush's title in the room (Marcos, 6 Dec: "If player taps icm on rush mode title screen the title screen
    // should float in place where is at, camera leaves it behind when zooming in into the icm"). The title is a plane
    // in the room, TITLE_D in front of the camera as the room has it (as far as the cube in hand is, which it is laid
    // over), square on to it: while the room's camera holds it, it is where it always is, wherever the camera breathes
    // or turns; as the camera goes to the screen, it stays there and the camera leaves it behind, past its left edge.
    // The sheet's space (pixels from the frame's centre, y down, z toward the eye; rush-ui.js, space()) goes into the
    // room camera's by B, from there into the camera's as it is now, and back by B's inverse.
    if (AFLOAT) {
      if (crt.e > 1e-3 && rushHook.title()) {   // (under a thousandth, under a pixel from where it was: flat again, and START back)
        const f = box.h / 2 / Math.tan(camera.fov * Math.PI / 360), k = f / TITLE_D;
        roomCam.m.compose(roomCam.pos, roomCam.q, roomCam.one); roomCam.now.compose(camera.position, camera.quaternion, roomCam.one);
        roomCam.b.set(1 / k, 0, 0, 0, 0, -1 / k, 0, 0, 0, 0, 1 / k, -TITLE_D, 0, 0, 0, 1);
        roomCam.bi.set(k, 0, 0, 0, 0, -k, 0, 0, 0, 0, k, TITLE_D * k, 0, 0, 0, 1);
        roomCam.rel.copy(roomCam.now).invert().multiply(roomCam.m);
        roomCam.out.copy(roomCam.bi).multiply(roomCam.rel).multiply(roomCam.b);
        rushHook.space(roomCam.out.elements, f, 1 - crt.e);
      } else rushHook.space(null);
    }
    // RUSH MODE's title: the iCube shines through the dark like an old TV in a room with the lights off (Marcos, 6 Dec:
    // "better focus on the icm, like old tv shining through"). Its screen's outline on the frame, as fractions of it:
    // the dark opens there and the TV's light spills round it (rush-ui.js, tv)
    if (rushHook.title() && crt.e < 0.999) {
      camera.updateMatrixWorld();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of crt.edge) { tvAt.copy(q).project(camera); const x = (tvAt.x + 1) / 2, y = (1 - tvAt.y) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      rushHook.tv({ x0, y0, x1, y1, k: 1 - crt.e });
    } else rushHook.tv(null);
    // close up, the screen is what the camera exposes for, as a camera pointed at a screen does: the screen brighter,
    // the exposure down, so the screen glows and the room round it falls darker
    screenMat.color.setScalar(MAC ? lerp(1.0, 1.3, crt.e) : lerp(1.6, 2.4, crt.e));   // paper is bright already
    finalMat.uniforms.uExposure.value = baseExposure * lerp(1, 0.58, crt.e);
    // the mark solves itself from the moment the camera sets off, a square at a time (MARK_SOLVE); with a new entry,
    // once the row has dropped into the screen and merged; closed, it is mixed again
    crt.stepT = crt.target === 1 && !lab.on ? crt.stepT + dt : 0;
    let step = crt.step;
    if (crt.e < 0.01) step = 0;
    else if (crt.target === 1) { step = 0; while (step < MARK_SOLVE.length && MARK_SOLVE[step][0] <= crt.stepT) step++; }
    if (step !== crt.step) { crt.step = step; redrawScreen(); }
    if (lab.on && crt.e > 0.01) {                        // the place being typed blinks
      const bl = Math.floor((performance.now() - lab.blinkT) / 400) % 2 === 0;
      if (bl !== lab.blink) { lab.blink = bl; drawLine(); }
    }
    if (fly.on) {                                        // the row's way into the iCube: a spring with a little weight, hardly past its mark, and the merge as it arrives
      const sub = Math.ceil(dt / 0.008), h = dt / sub;
      for (let k = 0; k < sub; k++) {
        fly.v += (120 * (1 - fly.p) - 18 * fly.v) * h; fly.p += fly.v * h;
        fly.wv += (-520 * fly.w - 16 * fly.wv) * h; fly.w += fly.wv * h;
      }
      if (!fly.landed && fly.p >= 0.96) { fly.landed = true; fly.wv = 0.8; sound.bolup(); haptic.select(); placedEntry(); }   // arriving: bo-lup, and it starts going in
      camera.updateMatrixWorld(); placeChip(rowOnScreen(lab.done ? lab.mine : lab.rank));
      if (fly.landed && Math.abs(1 - fly.p) < 0.003 && Math.abs(fly.v) < 0.03 && Math.abs(fly.w) < 0.003) fly.on = false;
    }
    if (lab.merge >= 0) {                                // the merge, 0.3 s: pixel by pixel, out of the flying row and into the screen
      lab.merge = Math.min(1, lab.merge + dt / 0.3);
      camera.updateMatrixWorld(); placeChip(rowOnScreen(lab.mine));
      drawChipMerge(rowText(rankOf(lab.mine), shownTime(lab.time, lab.key), lab.letters.padEnd(3, ' ')), lab.merge); redrawScreen();
      if (lab.merge >= 1) mergedEntry();
    }
    if (remixFx) remixFx.shake(camera);                  // the jolt as a remix lands
    drawHud(); updatePause();
    if (api.peek) { camera.position.fromArray(api.peek.from); camera.lookAt(camTgt.fromArray(api.peek.at)); }   // a test's own view of something in the room
    camera.updateMatrixWorld();
    updateShroud();

    // the puzzles: at rest in their hollows, or up in the light facing the camera, and the way between
    swayE.set(Math.sin(t * 0.37) * 0.02 * amp, Math.sin(t * 0.29 + 1) * 0.025 * amp, 0); sway.setFromEuler(swayE);
    for (const P of puzzles) {
      P.liftV += ((P.liftT - P.lift) * 30 - P.liftV * 9.5) * dt; P.lift += P.liftV * dt;
      if (P.lift > 0.5) P.air = true; else if (P.air && P.liftT === 0 && P.lift < 0.07) { P.air = false; sound.land(); }   // back on the cushion
      const k = smooth(clamp(P.lift, 0, 1), 0, 1);
      // pressed: only once the finger has rested on it as long as a hold's growl waits (0.12 s), so a swipe, which moves
      // before that, never makes it shrink and spring back as it sets off
      P.pressT = (P === A && hold.on && !hold.fired && hold.t > 0.12) || ptr.hit === P ? 1 : 0;
      P.press += (P.pressT - P.press) * Math.min(1, dt * 18);
      P.pull += (P.pullT - P.pull) * Math.min(1, dt * 14);
      if (P === A && P.tiltGoal && P.tilt.angleTo(P.tiltGoal) > 1e-4) { P.tilt.slerp(P.tiltGoal, 1 - Math.exp(-dt * 9)); P.tiltInv.copy(P.tilt).invert(); }   // (Super Pro switched with it in hand: it turns over, not jumps)
      if (P === A) P.playQ.copy(camera.quaternion).multiply(sway).multiply(P.tilt).multiply(rot.q).multiply(P.present);
      home.set(CUBE_HOME.x + Math.sin(t * 0.41) * 0.012 * amp, CUBE_HOME.y + (Math.sin(t * 0.9) * 0.03 + Math.sin(t * 0.53 + 1) * 0.015) * amp - P.pull * 0.3, CUBE_HOME.z);
      if (P === A) { home.add(bob.off); home.y += happy.y; if (crt.e > 0) home.addScaledVector(ASIDE, crt.e); }
      if (P === slide.P) {                               // pixels on the frame to metres where the cube is
        const m = camera.position.distanceTo(home) * 2 * Math.tan(camera.fov * Math.PI / 360) / box.h;
        home.add(slide.off.set(slide.x * m, -slide.y * m, 0).applyQuaternion(camera.quaternion));
      }
      if (P.master) {
        // the worn cube rises in front of the ottoman, never through it (Marcos, 1 Dec): up over its spot first, then over to
        // the hand, on a curve whose middle stands above the spot and a little toward the camera
        const u = 1 - k; mmVia.set(P.restPos.x, home.y, P.restPos.z + 0.1);
        P.group.position.copy(P.restPos).multiplyScalar(u * u).addScaledVector(mmVia, 2 * u * k).addScaledVector(home, k * k);
      } else P.group.position.lerpVectors(P.restPos, home, k);
      P.group.quaternion.slerpQuaternions(P.restQ, P.playQ, k);
      P.group.scale.setScalar(lerp(P.spot.s, P.scale, k) * (1 - (k > 0.5 ? 0.035 : 0.06) * P.press) * (1 - 0.1 * Math.min(1, P.pull)) * (P.pop === undefined ? 1 : P.pop));   // (pop: Rush's cube, going and coming)
      if (P.shakeT !== undefined && P.shakeT < 0.55) {     // a shake: a little hop and a wiggle side to side, dying away in 0.55 s
        const was = P.shakeT; P.shakeT += dt;
        if (was < 0 && P.shakeT >= 0 && !P.shakeQuiet) sound.tick();
        if (P.shakeT > 0) {
          const u = P.shakeT / 0.55, fade = (1 - u) * (1 - u);
          P.group.position.y += 0.022 * Math.sin(Math.PI * Math.min(1, u * 2.2)) * (u < 0.46 ? 1 : 0);
          shakeE.set(0, 0.1 * Math.sin(u * Math.PI * 6) * fade, 0.16 * Math.sin(u * Math.PI * 6 + 0.6) * fade);
          P.group.quaternion.multiply(shakeQ.setFromEuler(shakeE));
        }
      }
      if (P === A && happy.on) squash(P);
      if (P === A && remixFx) remixFx.pose(P.group);
      P.exV += ((P.exT - P.ex) * 90 - P.exV * 13) * dt; P.ex += P.exV * dt;
      const ex = Math.max(0, P.ex);
      if (P.twist) {
        // Solved and left alone, the layers stand turned out of line and the puzzle is a cube. Anything but a turn of
        // those layers themselves needs them in line first, so they spring into line as it starts, quickly; and
        // they spring back out when the last piece is home again.
        const across = (turn.phase !== 'idle' && turn.P === P && turn.axis !== 0) || !!P.sim.cur || (seq.running && seq.P === P);
        const to = !across && atHome(P) ? 1 : 0, stiff = to ? 420 : 1500, damp = to ? 26 : 70;
        const steps = Math.ceil(dt / 0.008), h = dt / steps;
        for (let q = 0; q < steps; q++) { P.twV += ((to - P.tw) * stiff - P.twV * damp) * h; P.tw += P.twV * h; }
        for (const p of P.pieces) p.holder.quaternion.setFromAxisAngle(P.axes[0], P.twist[cellOf(p)[0] + 1] * P.tw);
      }
      for (const p of P.pieces) {
        if (ex < 1e-4) { if (P.shift) p.group.position.copy(P.shift); else p.group.position.set(0, 0, 0); continue; }
        const c = P.sq1 ? (sq1Where(p), [sqV.y * 1.5, sqV.x * 1.5, sqV.z * 1.5]) : P.n === 4 ? cellOf(p).map((v) => v / 2.4) : cellOf(p);
        pieceDir.set(0, 0, 0).addScaledVector(P.axes[0], c[0]).addScaledVector(P.axes[1], c[1]).addScaledVector(P.axes[2], c[2]).multiplyScalar(ex * 0.44);
        if (P.sim.cur && P.sim.cur.parts.indexOf(p) >= 0) pieceDir.applyQuaternion(P.qAnim);
        else if (turn.phase !== 'idle' && turn.parts.indexOf(p) >= 0) pieceDir.applyQuaternion(turn.q);
        p.group.position.copy(pieceDir); if (P.shift) p.group.position.add(P.shift);
      }
      if (P.fall) P.group.position.y += P.fall.y;        // dropping in (or going back up, on the Sidecar)
      const dent = P.away ? 0 : P.fall ? P.fall.dent : 1;
      if (P.spot.morph !== undefined) cushionMesh.morphTargetInfluences[P.spot.morph] = dent * (1 - smooth(P.lift, 0.02, 0.45));   // the cushion rises again as it leaves
    }
    if (remixFx) remixFx.draw();
    // the lens is aimed at the puzzle in hand, or at the three at rest: sharp at its distance and within its own size, softer to every side of it
    camera.updateMatrixWorld();
    subjV.copy(api.peek ? camTgt : A ? A.group.position : puzzles[1].group.position);
    tvF += ((rushHook.title() ? 1 : 0) - tvF) * Math.min(1, dt * 3);   // RUSH MODE's title: the lens on the iCube, shining through the dark (the cube in hand, under the title, goes soft)
    const onScr = Math.max(crt.e, tvF);
    if (onScr > 0) subjV.lerp(eV.copy(crt.at).addScaledVector(crt.n, -SCR_K * TUBE.sag / 2), onScr);   // close on the screen, it is the screen: focused through the depth of its curve
    subjV.applyMatrix4(camera.matrixWorldInverse);
    const focus = Math.max(0.3, -subjV.z), fk = Math.max(Math.min(1, dt * 5), crt.e);   // on the way to the screen, the focus keeps up
    const subjR = lerp(A ? A.group.scale.x * (1.45 + Math.max(0, A.ex) * 0.5) : puzzles.reduce((m, P) => (P.away || P.fall ? m : Math.max(m, P.group.position.distanceTo(puzzles[1].group.position) + P.group.scale.x * 1.45)), 0), 0.2, onScr);
    lensUniforms.uFocus.value += (focus - lensUniforms.uFocus.value) * fk;
    lensUniforms.uSubject.value.x += (subjV.x / (focus * lensUniforms.uTan.value.x) - lensUniforms.uSubject.value.x) * fk;
    lensUniforms.uSubject.value.y += (subjV.y / (focus * lensUniforms.uTan.value.y) - lensUniforms.uSubject.value.y) * fk;
    const fxR = remixFx ? remixFx.reach() : 0;           // the remix's show is part of the subject: sharp as far as it reaches, to the sides and in depth
    lensUniforms.uSubjectR.value += (Math.max(subjR, fxR) - lensUniforms.uSubjectR.value) * fk;
    lensUniforms.uAperture.value = LOOK.dof * renderer.domElement.height * lerp(0.55 * CAM_IN, 1, ve) * lerp(1, 1.8, crt.e);   // and wide open close to the screen, so the room round the iCube melts into bokeh    // stopped down a little for the close view from above, and by REST more: closer in, the same lens would blur more
    // close on the screen its text reads crisp: the whole depth of the iCube's face and tube (5 cm either side of the focus)
    // stays sharp while the room beyond still melts, and the fringing and the red glow of the lens fall away over the screen
    // (3.1.4) and with none in hand, the cubes at rest are all of them sharp: the depth they span on the ottoman, nearest
    // to farthest with their own size, is kept in focus, and only the room round them goes soft. It fades as the camera
    // comes down to a puzzle picked up, which is then the subject alone
    let rest = 0;
    if (view.v < 0.999) for (const P of puzzles) {
      if (P.away || P.fall || P === A) continue;
      const z = -restV.copy(P.group.position).applyMatrix4(camera.matrixWorldInverse).z, r = P.group.scale.x * 0.95;
      if (z > 0.3) rest = Math.max(rest, Math.abs(1 / focus - 1 / Math.max(0.3, z - r)), Math.abs(1 / focus - 1 / (z + r)));
    }
    if (GAUSS || PLATE) {                                // (labs) behind the ottoman: its middle's distance and half its diagonal, and a quarter metre to fade in
      const zO = -restV.set(OTT.x, 0.4, OTT.z).applyMatrix4(camera.matrixWorldInverse).z;
      lensUniforms.uBack.value.set(GAUSS ? Math.max(zO + 0.45, lensUniforms.uFocus.value + 0.2) : zO + 0.45, 0.25);   // (the Sidecar's flat blur, which is all or nothing: never nearer than a little past what it is aimed at, so up close on the ICM, itself behind the ottoman, the screen stays sharp and only the room past it goes soft)
      lensUniforms.uBackOn.value = (GAUSS && gaussOn) || (PLATE && plate.on) ? 1 : 0;
    }
    rushHook.tick(dt);
    if (MASTER) {                                       // the worn cube on the floor, in shadow; out of it as it is lifted
      const W = rushHook.worn() || MASTER;                // (Rush: the stage's cube, while one is out)
      mmHide.value = 1 - smooth(W.lift, 0, 0.4);
      if (RUSH) {                                       // its pull (eva01; the app's since 4.0.0): the line of light, the shine every 6 s or so, a hop now and then
        const rest = W === MASTER && MASTER.group.visible && !MASTER.away ? mmHide.value : 0;
        pull.k.value = rest;
        if (rest > 0) {
          pull.c.value.copy(MASTER.group.position).applyMatrix4(camera.matrixWorldInverse); pull.r.value = MASTER.group.scale.x * 1.75;
          const ph = (t % 6.2) / 1.5; pull.sweep.value = pull.pin !== undefined ? pull.pin : ph < 1 ? -1.9 + 3.8 * ph : 9;   // (pin: a test's, the shine held where it is put)
          if (!pull.next) pull.next = t + 3 + Math.random() * 4;
          if (t > pull.next && rest > 0.99 && !A && view.target === 0 && crt.target === 0 && !reduceMotion) { MASTER.shakeQuiet = true; MASTER.shakeT = -0.0001; pull.next = t + 5 + Math.random() * 8; }
        }
      }
      if (mmHide.value > 0) mmLampV.value.set(ARC.gx, ARC.gy, ARC.gz).sub(W.group.position).normalize().transformDirection(camera.matrixWorldInverse);
    }
    // (Master Mode) the teaching cube is read for its colours: the whole of it sharp, nearest corner to farthest, turning layers and all
    const mmDepth = A && A.master ? 1 / Math.max(0.2, focus - A.group.scale.x * 1.6) - 1 / focus : 0;
    lensUniforms.uDead.value = Math.max(crt.e * (1 / focus - 1 / (focus + 0.05)), fxR > 0 ? 1 / Math.max(0.2, focus - fxR) - 1 / focus : 0, rest * (1 - smooth(view.v, 0, 0.6)), mmDepth);
    finalMat.uniforms.uCA.value = caBase * (1 - 0.85 * crt.e); finalMat.uniforms.uHalation.value = haloBase * (1 - 0.6 * crt.e);
    const B = A || lastA;
    if (B) { beam.pos.copy(B.group.position); lightUniforms.uCubeR.value = B.group.scale.x * (1.25 + Math.max(0, B.ex) * 0.4); }

    // props
    vinyl.rotation.y = -t * 3.49;                        // 33⅓ turns a minute
    shaftMat.uniforms.uTime.value = t; shaftMat.uniforms.uFrame.value = reduceMotion ? 0 : frames % 64; finalMat.uniforms.uTime.value = t;
    finalMat.uniforms.uFade.value = Math.min(1, finalMat.uniforms.uFade.value + dt * 1.6);

    if (api.dry) { frames++; api.frames = frames; if (!shown && !held) reveal(); return; }   // a test can run the motion without drawing it
    // the dust slides with where the camera looks, so it reads as air in the room and not as marks on the glass
    camera.getWorldDirection(subjV);
    finalMat.uniforms.uPan.value.set(Math.atan2(subjV.x, -subjV.z), Math.asin(clamp(subjV.y, -1, 1))).multiplyScalar(0.5 / lensUniforms.uTan.value.y);
    // shadows are drawn again only while something that casts one is moving: both lights then, one each frame in turn;
    // with every puzzle at rest they are left as they are
    // (2.5.5) A puzzle in hand that only floats there does not count: its shadow, far below it and out of focus,
    // waits for it to flip, clack, burst or travel. Until then a shadow was drawn on every frame a puzzle was held.
    const travelling = Math.abs(view.target - view.v) > 0.004 || Math.abs(view.vel) > 0.004 || (crt.e > 0.001 && crt.e < 0.999);
    // (3.1.7) What the puzzle in hand does in hand (a flip, a clack, a hold, a burst, its mix, its jump) no longer redraws
    // the shadows: its shadow is far below it and out of focus, and the two maps drawn again on every other frame made the
    // heaviest frames fall exactly in the middle of a solve. They are drawn again when it travels, and for the puzzles at rest.
    const moving = travelling || (seq.running && seq.P !== A) || puzzles.some((P) => P !== A && (P.fall || P.sim.cur || Math.abs(P.lift - P.liftT) > 0.002 || Math.abs(P.liftV) > 0.002 || (P.shakeT !== undefined && P.shakeT < 0.55)))
      || (!!A && (Math.abs(A.lift - A.liftT) > 0.002 || Math.abs(A.liftV) > 0.002));
    tendBakes(ptr.id !== null || rot.phase !== 'idle' || turn.phase !== 'idle' || travelling);
    if (moving) shadowHold = 6;
    if (PLATE) for (const P of puzzles) {               // (the Sidebar) the puzzle in hand casts no shadow: the maps hold the room, drawn again only as it leaves or comes back, never a stale copy of it at an old turn
      const cast = !(P === A && view.target === 1);
      if (P.casting === cast) continue;
      P.casting = cast; shadowHold = Math.max(shadowHold, 2);
      P.group.traverse((o) => { if (!o.isMesh) return; if (o.userData.cast0 === undefined) o.userData.cast0 = o.castShadow; o.castShadow = cast && o.userData.cast0; });
    }
    if (shadowHold > 0 && !(PLATE && (plate.valid || plate.bake))) { shadowHold--; (frames & 1 ? sun : arcSpot).shadow.needsUpdate = true; if (floorKey) floorKey.shadow.needsUpdate = true; }
    if (PLATE && plate.on && (plate.valid || plate.bake)) drawPlated(t); else drawRoom(null, t);
    updateTick();

    frames++; api.frames = frames;
    if (!shown && !held && ((frames >= 3 && pendingPhotos === 0 && stillReady(now)) || now - t0 > 9000)) reveal();
  }

  // render: scene → light shafts → lens → bloom → grade → ink and paint, onto the screen (out null) or a target
  function drawRoom(out, t) {
    renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera);
    aoMat.uniforms.tDepth.value = sceneRT.depthTexture; aoMat.uniforms.uTexel.value.set(1 / sceneRT.width, 1 / sceneRT.height);
    pass(aoMat, aoRT);
    shaftMat.uniforms.tDepth.value = sceneRT.depthTexture;
    pass(shaftMat, shaftRT);
    compMat.uniforms.tColor.value = sceneRT.texture; compMat.uniforms.tAO.value = aoRT.texture; compMat.uniforms.tShaft.value = shaftRT.texture;
    compMat.uniforms.uHalfTexel.value.set(0.5 / aoRT.width, 0.5 / aoRT.height);
    pass(compMat, compRT);
    lensUniforms.tDepth.value = sceneRT.depthTexture;
    let blur = dofRT2;
    finalMat.uniforms.uGauss.value = GAUSS && gaussOn ? 1 : 0;
    if (LOOK.dof > 0 && GAUSS && gaussOn) {
      gDownMat.uniforms.tColor.value = compRT.texture; gDownMat.uniforms.uTexel.value.set(1 / compRT.width, 1 / compRT.height);
      pass(gDownMat, gA);
      gBlurMat.uniforms.tSrc.value = gA.texture; gBlurMat.uniforms.uDir.value.set(1 / gA.width, 0); pass(gBlurMat, gB);   // once across and once down, the taps a texel apart (spread wider, they streak)
      gBlurMat.uniforms.tSrc.value = gB.texture; gBlurMat.uniforms.uDir.value.set(0, 1 / gA.height); pass(gBlurMat, gA);
      blur = gA;
    } else if (LOOK.dof > 0) {
      dofMat.uniforms.tColor.value = compRT.texture; dofMat.uniforms.uTexel.value.set(1 / compRT.width, 1 / compRT.height);
      pass(dofMat, dofRT);
      dofFillMat.uniforms.tSrc.value = dofRT.texture; dofFillMat.uniforms.uTexel.value.set(1 / dofRT.width, 1 / dofRT.height);
      pass(dofFillMat, dofRT2);
    }
    let src = compRT;
    for (let i = 0; i < bloomRT.length; i++) {
      downMat.uniforms.tSrc.value = src.texture; downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); downMat.uniforms.uFirst.value = i === 0 ? 1 : 0;
      pass(downMat, bloomRT[i]); src = bloomRT[i];
    }
    for (let i = bloomRT.length - 2; i >= 0; i--) {
      upMat.uniforms.tSrc.value = bloomRT[i + 1].texture; upMat.uniforms.uTexel.value.set(1 / bloomRT[i + 1].width, 1 / bloomRT[i + 1].height);
      pass(upMat, bloomRT[i]);
    }
    finalMat.uniforms.tColor.value = compRT.texture; finalMat.uniforms.tBlur.value = blur.texture; finalMat.uniforms.tBloom.value = bloomRT[0].texture; finalMat.uniforms.tShaft.value = shaftRT.texture;
    pass(finalMat, ldrRT || out);
    if (ldrRT) {
      styleMat.uniforms.tColor.value = ldrRT.texture; styleMat.uniforms.tDepth.value = sceneRT.depthTexture;
      styleMat.uniforms.uTexel.value.set(1 / ldrRT.width, 1 / ldrRT.height); styleMat.uniforms.uTime.value = t;
      pass(styleMat, out);
    }
    if (remixFx) remixFx.drawPixels(out, sceneRT.depthTexture);   // (Rush: the remix's show in pixel art, last, over all of it)
  }
  // (PLATE) At rest: is anything in the room moving but the puzzle in hand?
  function plateStill() {
    return (shown || (frames >= 2 && pendingPhotos === 0)) && crt.e < 1e-4 && crt.target === 0 && Math.abs(view.target - view.v) < 1e-3 && Math.abs(view.vel) < 2e-3 && sit.cam < 1e-4 && !sit.on
      && Math.abs(orbit.yaw - orbit.yawT) < 1e-4 && Math.abs(orbit.pitch - orbit.pitchT) < 1e-4 && Math.abs(kick.yaw) < 1e-3 && Math.abs(kick.pitch) < 1e-3
      && !(remixFx && remixFx.running()) && !(seq.running && seq.P !== A) && !resizeDue && !fin.stage
      && puzzles.every((P) => (P === A ? Math.abs(P.lift - P.liftT) < 0.002 && Math.abs(P.liftV) < 0.002
        : !(P.fall || P.sim.cur || Math.abs(P.lift - P.liftT) > 0.002 || Math.abs(P.liftV) > 0.002 || (P.shakeT !== undefined && P.shakeT < 0.55))));
  }
  // (3.2.0, 3.2.7) The loader lifts on the still, taken behind it and drawn on for a few frames (the first frames over it
  // cost more), with How to Play's pages in: never on a live frame first, nor while the still is being taken again (the
  // frame changing size as it opens). A room that never comes to rest lifts it 2.5 s after it was ready all the same.
  let roomReadyAt = 0, bookletIn = false;
  bookletMod.then(() => { bookletIn = true; });
  const stillReady = (now) => { if (!roomReadyAt) roomReadyAt = now; return now - roomReadyAt > 2500 || (bookletIn && (!PLATE || !plate.on || plate.run >= 8)); };
  const hiddenForCube = [];
  function drawPlated(t) {
    if (plate.bake) {                                  // the still: the whole room, lens and all, without the puzzle in hand, the grain or the dust
      const u = finalMat.uniforms, g = u.uGrain.value, d = u.uDust.value, f = u.uFade.value;
      u.uGrain.value = 0; u.uDust.value = 0; u.uFade.value = 1;
      const hideA = !!A && A.group.visible; if (hideA) A.group.visible = false;
      drawRoom(plateRT, t);
      if (hideA) A.group.visible = true;
      u.uGrain.value = g; u.uDust.value = d; u.uFade.value = f;
      Object.assign(plate, { valid: true, bake: false, dirty: false }); plate.pos.copy(camera.position); plate.quat.copy(camera.quaternion);
    }
    let cube = 0;
    if (A) {                                           // the puzzle in hand, alone, on a clear target
      hiddenForCube.length = 0;
      for (const o of scene.children) if (o.visible && !o.isLight && o !== A.group) { o.visible = false; hiddenForCube.push(o); }
      const bg = scene.background; scene.background = null;
      renderer.setRenderTarget(handRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); renderer.setClearColor(0x000000, 1);
      scene.background = bg; for (const o of hiddenForCube) o.visible = true;
      cube = 1;
    }
    if (cube) {                                        // its glow: the bloom chain, run on the puzzle alone (the rim of light on its edges, its halation)
      let src = handRT;
      for (let i = 0; i < bloomRT.length; i++) {
        downMat.uniforms.tSrc.value = src.texture; downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); downMat.uniforms.uFirst.value = i === 0 ? 1 : 0;
        pass(downMat, bloomRT[i]); src = bloomRT[i];
      }
      for (let i = bloomRT.length - 2; i >= 0; i--) {
        upMat.uniforms.tSrc.value = bloomRT[i + 1].texture; upMat.uniforms.uTexel.value.set(1 / bloomRT[i + 1].width, 1 / bloomRT[i + 1].height);
        pass(upMat, bloomRT[i]);
      }
    }
    plateMat.uniforms.tPlate.value = plateRT.texture; plateMat.uniforms.tCube.value = handRT.texture; plateMat.uniforms.uCube.value = cube; plateMat.uniforms.tBloom.value = bloomRT[0].texture;
    pass(plateMat, null);
  }
  function applyMoves(P, moves) {   // lay a list of turns down at once
    for (const m of moves) {
      if (m.sk) {                                       // (the Skewb's: a third of a turn of one half)
        const parts = skewbParts(P, m.sk.m, m.sk.side);
        skewbTurn(parts, m.sk.m, m.dir); parts.forEach((p) => { quatFromM(P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); });
        P.sim.history.push({ sk: { ...m.sk }, dir: m.dir }); continue;
      }
      if (m.axis == null || !ROT[m.axis]) continue;     // (a turn of no layer: the Square-1's, carried without its kind)
      const R = m.dir > 0 ? ROT[m.axis] : tr3(ROT[m.axis]);
      layerParts(P, m.axis, [m.side]).forEach((p) => { p.M = mul3(R, p.M); quatFromM(P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); });
      P.sim.history.push({ axis: m.axis, side: m.side, dir: m.dir });
    }
    if (moves.length) { P.sim.target = 'scrambled'; P.sim.queue = 0; }
    if (P !== A) settle(P);
  }
  function jump(n, P) {         // apply n random turns at once (used to check a scrambled shape)
    const moves = [];
    for (let i = 0; i < n; i++) moves.push({ axis: Math.floor(Math.random() * 3), side: Math.random() < 0.5 ? -1 : 1, dir: Math.random() < 0.5 ? -1 : 1 });
    applyMoves(P || A || puzzles[1], moves);
  }
  /* Rush Mode (eva01): the worn cube's own mode. Master Mode, the teacher that lived here until 4 Dec, is kept out of
     the tree: main as it stood at 3.5.6 (commit af5a97e) is the last build with it, lib/axis-cube/teach.js, its box
     and its Spanish. */

  const onGone = [];                                    // what to undo when the scene is taken down

  // The faces it still has are made when every sticker of each colour it kept lies on one face (pieces alike in
  // what they kept can trade places, as on the 4×4)
  // Beat Beat's goal: its stickers are all of one colour, so it is made when they cover two sides, whichever sticker
  // went where. They are as many as two sides hold, so on two sides and no more, both are full.
  function beatMade(P) {
    const ways = new Set();
    for (const p of P.pieces) for (const f of p.faces) {
      const R = mul3(mul3(P.BAS, p.M), P.BAS_T), n = FACE_N[f];
      ways.add([R[0] * n.x + R[1] * n.y + R[2] * n.z, R[3] * n.x + R[4] * n.y + R[5] * n.z, R[6] * n.x + R[7] * n.y + R[8] * n.z].map((v) => Math.round(v * 8)).join());
      if (ways.size > 2) return false;
    }
    return ways.size === 2;
  }
  // Candy Cane's: its faces in two lots by their beat (P.candyG, face -> 0 or 1; P.candyN, how many faces in each),
  // each lot's stickers on as many sides as it has faces, whichever went where
  function candyMade(P) {
    const ways = [new Set(), new Set()];
    for (const p of P.pieces) for (const f of p.faces) {
      const g = P.candyG[f]; if (g == null) continue;
      const R = mul3(mul3(P.BAS, p.M), P.BAS_T), n = FACE_N[f];
      ways[g].add([R[0] * n.x + R[1] * n.y + R[2] * n.z, R[3] * n.x + R[4] * n.y + R[5] * n.z, R[6] * n.x + R[7] * n.y + R[8] * n.z].map((v) => Math.round(v * 8)).join());
      if (ways[g].size > P.candyN[g]) return false;
    }
    return ways[0].size === P.candyN[0] && ways[1].size === P.candyN[1];
  }
  function facesMade(P) {
    const way = new Map();
    for (const p of P.pieces) for (const f of p.faces) {
      const R = mul3(mul3(P.BAS, p.M), P.BAS_T), n = FACE_N[f];
      const k = [R[0] * n.x + R[1] * n.y + R[2] * n.z, R[3] * n.x + R[4] * n.y + R[5] * n.z, R[6] * n.x + R[7] * n.y + R[8] * n.z].map((v) => Math.round(v * 8)).join();
      if (way.has(f) && way.get(f) !== k) return false;
      way.set(f, k);
    }
    return true;
  }
  // How near a Rush cube is to its goal, in steps (Marcos, 7 Dec: "count how close it was to finishing the last stage
  // (in steps)"): each sticker it kept is a step, taken once it lies where the goal wants it. The goal wants each
  // colour on sides of its own: a face's stickers on one side, Beat Beat's on two, each of Candy Cane's lots on as many
  // as it has faces, and no side shared. So the steps taken are the most stickers that can be counted on sides given
  // out that way: { got, of }. Made, they are all taken; the same count serves the whole cube of a last face.
  function goalSteps(P) {
    const lots = new Map();
    let of = 0;
    for (const p of P.pieces) for (const f of p.faces || []) {
      const g = P.candy ? P.candyG[f] : P.beat ? 0 : f;
      if (g == null || !p.M) continue;
      const R = mul3(mul3(P.BAS, p.M), P.BAS_T), n = FACE_N[f];
      const side = [R[0] * n.x + R[1] * n.y + R[2] * n.z, R[3] * n.x + R[4] * n.y + R[5] * n.z, R[6] * n.x + R[7] * n.y + R[8] * n.z].map((v) => Math.round(v * 8)).join();
      let L = lots.get(g);
      if (!L) lots.set(g, (L = { k: P.candy ? P.candyN[g] : P.beat ? 2 : 1, n: new Map() }));
      L.n.set(side, (L.n.get(side) || 0) + 1); of += 1;
    }
    // each lot its sides (k at most, none taken by another), searched through for the most; a lot can never count
    // more than its k fullest sides, which cuts the search short
    const list = [...lots.values()].map((L) => ({ ...L, top: [...L.n.values()].sort((a, b) => b - a).slice(0, L.k).reduce((a, b) => a + b, 0) }));
    const rest = list.map((_, i) => list.slice(i).reduce((a, L) => a + L.top, 0));
    let got = 0;
    const used = new Set();
    const lot = (i, sum) => {
      if (sum + (rest[i] || 0) <= got) return;
      if (i === list.length) { got = sum; return; }
      const L = list[i], free = [...L.n.keys()].filter((sd) => !used.has(sd));
      const take = (j, left, add) => {
        if (!left || j === free.length) { lot(i + 1, sum + add); return; }
        used.add(free[j]); take(j + 1, left - 1, add + L.n.get(free[j])); used.delete(free[j]);
        take(j + 1, left, add);
      };
      take(0, L.k, 0);
    };
    lot(0, 0);
    return { got, of };
  }
  // Marcos, 3 and 4 Dec: 60 seconds on the clock ("060"), a stage at a time: a worn cube that has lost all its faces but
  // a few, to be made; +20 for each one made, no cap, and no passing a stage (5 Dec: "No pass allowed."); between
  // stages the next cube mixes itself with the clock stopped, the goal is said, then START!. At 10 seconds, HURRY UP;
  // at none, TIME'S UP. The rules are
  // rush.js's, the words on the screen rush-ui.js's, the tune rush-sound.js's; here, the cubes: each stage's is made as
  // it is called for (worn, of its kind, its lost faces bare) and is watched for its goal at every turn. It arrives as
  // he asked ("the cube mixes itself up and morphs into the next one while is being mixed"): the cube in hand turns
  // on itself, fast, inside the remix's show (fx3d.js); HAND seconds in, behind the smears and the lightning, the next
  // one is there in its place, still turning, and it lands mixed as the show bursts, a second from the start. A cube
  // that comes fully mixed was mixed as it was made: the turns seen are only the last few. The worn cube itself waits
  // out of sight meanwhile, and is back on the floor when the run is put down. Which cubes can lose faces: CAN_LOSE; the rest come whole.
  const rushMod = RUSH && MASTER ? Promise.all([import('./rush'), import('./rush-ui'), import('./rush-sound')]).catch(() => null) : null;
  if (rushMod) rushMod.then((mods) => {
    if (!mods || gone) return;
    const [Rush, RushUI, RushSound] = mods, BEST_KEY = 'axis-cube-rush-points', STAGES_KEY = 'axis-cube-rush-best';
    const CAN_LOSE = { cube2: 1, cube3: 1, cube4: 1, axis: 1, puppet: 1, crazy: 1, skewb: 1, mirror: 1 }, WORN = { cube2: 1, cube3: 1, cube4: 1, axis: 1 };   // (the Ghost has no colours and the Square-1 is a shape: they come whole)
    // The best run on this device, in points (7 Dec; till then, stages cleared: a best kept that way is counted again
    // as the points of as many stages, all it is sure to have been worth)
    let best = null;
    const keepBest = (pts) => { if (!(pts > (best || 0))) return false; best = pts; try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* kept for this visit */ } return true; };
    try {
      const b = parseInt(localStorage.getItem(BEST_KEY) || '', 10), old = parseInt(localStorage.getItem(STAGES_KEY) || '', 10);
      if (b > 0) best = b;
      else if (old > 0) { let pts = 0; for (let k = 0; k < Math.min(old, 999); k++) pts += Rush.pointsFor(Math.floor(k / Rush.RULES.stages)); keepBest(pts); }
    } catch { /* none kept */ }
    // Easy Mode (eva01): which mode the title has in its middle (this visit's: it opens on Rush), and the best Easy run
    // on this device, { st, sec }: more stages, or as many in less time
    let mode = 'rush', easyBest = null;
    const EASY_BEST = 'axis-cube-easy-best';
    try { const e = JSON.parse(localStorage.getItem(EASY_BEST) || 'null'); if (e && e.st > 0 && e.sec >= 0) easyBest = { st: Math.floor(e.st), sec: +e.sec }; } catch { /* none kept */ }
    const keepEasy = (st, sec) => {
      if (!(st > 0) || (easyBest && (st < easyBest.st || (st === easyBest.st && sec >= easyBest.sec)))) return false;
      easyBest = { st, sec }; try { localStorage.setItem(EASY_BEST, JSON.stringify(easyBest)); } catch { /* kept for this visit */ } return true;
    };
    const clockOf = (r, t = r.time) => (r.easy ? Rush.upText(t) : Rush.clockText(t));
    const titleNow = () => ui.title(EASY ? { best, easyBest, mode } : { best });
    // How near the stage in hand came, for the points of the one a run ends on (rush.js, partialFor): the steps taken
    // since it started (goalSteps), of those it had left then, so that the stickers a mix leaves in place by chance are
    // worth nothing. Its start is kept with a run left for later; a run quit before its cube is back has the last
    // measure kept with it.
    let stepBase = 0;
    const nearOf = (P) => { const { got, of } = goalSteps(P), left = of - stepBase; return left > 0 ? clamp((got - stepBase) / left, 0, 1) : 0; };
    const nearNow = () => (cube && A === cube && !swap && run && !run.away ? nearOf(cube) : keptCube && Number.isFinite(keptCube.near) ? keptCube.near : 0);
    // A run kept while the player is away (Marcos, 6 Dec: "User can leave and the progress is saved till he comes
    // back"): the run's snapshot (rush.js) and, while a stage is in hand, its cube as it was turned, each piece's
    // turn. Written as it goes (every few seconds of play, every turn, a pause, a stage made or started, the page
    // hidden, the cube put down), forgotten when the run ends. Picked up again, the Rush cube comes back to it paused.
    const RUN_KEY = 'axis-cube-rush-run';
    let keptCube = null, restoreM = null, saveT = 0;     // the cube from the kept run, until its stage is back; the one to lay down as it comes
    function saveRun() {
      if (!run) return;
      const snap = run.snapshot();
      try {
        if (!snap) { localStorage.removeItem(RUN_KEY); return; }
        const inHand = (run.state === 'play' || run.state === 'paused') && !run.away && cube && A === cube && !swap;
        const c = inHand ? { cube: run.stage.cube, M: cube.pieces.map((q) => q.M.slice()), base: stepBase, near: nearOf(cube) } : run.away ? keptCube : null;
        localStorage.setItem(RUN_KEY, JSON.stringify({ run: snap, cube: c }));
      } catch { /* kept for this visit only */ }
    }
    function forgetRun() { keptCube = null; restoreM = null; try { localStorage.removeItem(RUN_KEY); } catch { /* nothing kept */ } }
    function keptRun() { try { const k = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); return k && typeof k === 'object' && k.run ? k : null; } catch { return null; } }
    const rs = sound.rushKit ? RushSound.makeRushSound(sound.rushKit()) : null;
    // the announcer (rush-sound.js, VOICE): the take from the app's files, or carried in the page (an artifact)
    if (rs && rs.voice) rs.voice((opts && opts.rushVoice) || '/kit/axis-cube/rush-voice.mp3');
    const SAYS = { 'ONE FACE': 'oneFace', 'TWO FACES': 'twoFaces', 'LAST FACE': 'lastFace', 'WHOLE CUBE': 'wholeCube' };   // what it calls between stages, by goal (Beat Beat its own)
    const PRAISE = { 'NICE!': 'nice', 'GREAT!': 'great', 'AWESOME!': 'awesome', 'UNREAL!': 'unreal' };
    const HAND = 0.55, LAND = 1.0, SHOWN = 6;            // the morph: when the next cube is there, when it lands, and the turns seen of a cube that comes fully mixed
    const RUSH_PX = 4;                                   // the morph's show in Rush, in pixel art: a block as big as the HUD's pixel (Marcos, 5 Dec: "16bit pixel art")
    let run = null, cube = null, swap = null, later = [], on = false, titleUp = false;   // cube: the stage's, in hand; swap: one cube taking another's place; later: things to do in a moment
    const BONUS_LEAD = 0.4;                              // the +20 a stage made earns pops this long before the next cube's mix ends
    let paying = 0, payAt = 0, calmLater = false;        // seconds paid at START and not yet landed in the clock (held back from its digits), when they land (the HUD's clock: performance.now), a calm waiting for them
    const after = (s, fn) => later.push({ t: s, fn });
    const whole = (st) => st.shape || st.faces === 6 || !CAN_LOSE[st.cube];
    const made = (P) => (P.rushWhole ? solved(P) : P.candy ? candyMade(P) : P.beat ? beatMade(P) : facesMade(P));
    function stageCube(st) {
      const sp = MASTER.spot, beat = (st.beat || st.candy) && !whole(st) ? st.keep.slice() : null, candy = !!beat && !!st.candy;
      const P = makePuzzle({ key: 'master', kind: { ...KINDS[st.cube], worn: !!WORN[st.cube] }, keep: whole(st) ? null : st.keep, clear: true, beat, candy, x: sp.x, z: sp.z, y: sp.y, yaw: sp.yaw, s: sp.s });
      P.master = true; P.rushWhole = whole(st); P.beat = !!beat && !candy; P.lift = 1; P.liftT = 1; P.air = true; P.pop = 0;
      // The 4×4's faces are mixed by its outer layers only (Marcos, 7 Dec: "People find the 4x4 face too hard"): an
      // inner slice carries a face's middle four off it, and finding those again by the inner rows of dots is what
      // made them hard. Turned by its outer layers, the middles stay home and only the rim is mixed, a 3×3's face
      // mixed by its face turns. (Its last face turns its top layer only, as it did.)
      if (P.n === 4 && !P.rushWhole) P.sim.outer = true;
      if (candy) { P.candy = st.phase === 'mint' ? 'mint' : 'red'; P.candyG = {}; P.candyN = [0, 0]; beat.forEach((f, k) => { P.candyG[f] = k % 2; P.candyN[k % 2] += 1; }); }
      P.group.scale.setScalar(0);                        // (made mid-frame, after the puzzles were placed: without this it showed for one frame at full size, in front of the camera)
      P.pieces.forEach((p) => quatFromM(P, p.M, p.qBase)); wireIdle(P);
      if (st.mix === 'full' && P.skewb) {                // (the Skewb: its own turns, a corner a third of the way round)
        let m0 = -1;
        for (let i = 0; i < 12; i++) {
          let m; do { m = Math.floor(Math.random() * 4); } while (m === m0); m0 = m;
          const side = Math.random() < 0.5 ? 1 : -1, dir = Math.random() < 0.5 ? 1 : -1, parts = skewbParts(P, m, side);
          skewbTurn(parts, m, dir); parts.forEach((p) => { quatFromM(P, p.M, p.qBase); p.group.quaternion.copy(p.qBase); });
          P.sim.history.push({ sk: { m, side }, dir });
        }
        P.sim.target = 'scrambled'; P.sim.queue = 0;
      } else if (st.mix === 'full' && !P.sq1 && !P.puppet) {     // (the 2×2 and the 3×3: their middle layers too, so no middle is where it was)
        const SD = P.n === 3 ? [-1, 0, 1] : [-1, 1], moves = [];
        for (let i = 0; i < (P.n === 2 ? 14 : 26); i++) {
          let m; do { m = { axis: Math.floor(Math.random() * 3), side: SD[Math.floor(Math.random() * SD.length)], dir: Math.random() < 0.5 ? -1 : 1 }; } while (i && m.axis === moves[i - 1].axis && m.side === moves[i - 1].side);
          moves.push(m);
        }
        applyMoves(P, moves);
      }
      if (st.mix === 'last') { const moves = lastFace(P); if (moves) applyMoves(P, moves); }
      const R0 = restoreM; restoreM = null;              // (a kept run's stage: its cube as it was left, if it is that cube)
      if (R0 && R0.cube === st.cube && Array.isArray(R0.M) && R0.M.length === P.pieces.length && R0.M.every((m) => Array.isArray(m) && m.length === 9 && m.every((v) => v === 0 || v === 1 || v === -1))) {
        P.pieces.forEach((q, k) => { q.M = R0.M[k].slice(); quatFromM(P, q.M, q.qBase); q.group.quaternion.copy(q.qBase); });
        P.sim.target = 'scrambled'; P.sim.queue = 0; P.kept = true; P.keptBase = Number.isFinite(R0.base) ? R0.base : null;
      }
      settle(P); puzzles.push(P);
      return P;
    }
    // The last face (Marcos, 5 Dec: "finish the cube (one face pending)"): the cube made but for its top layer, mixed
    // by a few last-layer algorithms, each after a turn of the top. Tried on the cube's own pieces first (on the Crazy
    // 3x3 a free circle stays as its face turns, so not every algorithm leaves the rest as it was there), and kept only
    // when everything under the top layer is as it was and the top is more than a turn of it from made.
    const LL = ["R U R' U R U2 R'", "R U2 R' U' R U' R'", "R U R' U' R' F R2 U' R' U' R U R' F'", "F R U R' U' F'", "R U' L' U R' U' L", "R U R' F' R U R' U' R' F R2 U' R'"];
    const FACE_AX = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
    const alg = (s, o) => s.split(' ').flatMap((t) => {   // standard notation: clockwise as seen from outside, -90° about the face's own axis
      const [axis, sg] = FACE_AX[t[0]], cw = sg > 0 ? -1 : 1, dir = t.includes("'") ? -cw : cw;
      return (t.includes('2') ? [0, 0] : [0]).map(() => ({ axis, side: sg * o, dir }));
    });
    const turnM = (P, m) => { const R = m.dir > 0 ? ROT[m.axis] : tr3(ROT[m.axis]); layerParts(P, m.axis, [m.side]).forEach((p) => { p.M = mul3(R, p.M); }); };
    const atHome = (p) => p.M.every((v, i) => v === (i % 4 === 0 ? 1 : 0));
    function lastFace(P) {
      const o = P.n === 4 ? 3 : 1, at0 = (p) => (p.cells0 || [p.cell0]);
      const top = P.pieces.filter((p) => at0(p).some((c) => c[1] === o));
      const loose = top.filter((p) => at0(p).some((c) => c.filter((v) => Math.abs(v) === o).length >= 2));   // the top's corners and edges (its middle turns in place)
      const kept = P.pieces.map((p) => p.M.slice()), back = () => P.pieces.forEach((p, i) => { p.M = kept[i].slice(); });
      for (let tries = 0; tries < 60; tries++) {
        const moves = [];
        for (let k = 0, n = 2 + (Math.random() < 0.5 ? 1 : 0); k < n; k++) {
          const u = Math.floor(Math.random() * 4);
          for (let j = 0; j < (u === 2 ? 2 : u ? 1 : 0); j++) moves.push({ axis: 1, side: o, dir: u === 3 ? 1 : -1 });
          moves.push(...alg(LL[Math.floor(Math.random() * LL.length)], o));
        }
        moves.forEach((m) => turnM(P, m));
        const under = P.pieces.every((p) => top.includes(p) || atHome(p));
        let off = 0;
        if (under) { off = Infinity; for (let u = 0; u < 4; u++) { off = Math.min(off, loose.filter((p) => !atHome(p)).length); turnM(P, { axis: 1, side: o, dir: 1 }); } }
        back();
        if (under && off >= 2) return moves;
      }
      return null;
    }
    function dropCube(P) {
      if (!P || P === MASTER) return;
      if (seq.P === P) { seq.running = false; seq.P = null; host.classList.remove('busy'); sound.wobble(false); }   // a cube taken away never holds the room's mix (it would never end: every touch after it only a flip)
      if (P.baked) unbake(P);
      const i = puzzles.indexOf(P); if (i >= 0) puzzles.splice(i, 1);
      scene.remove(P.group); P.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    function stir(P) {                                   // it turns on itself, fast, in the show: nothing of these turns is kept
      if (A !== P || seq.running) return;
      runSequence(true);
      if (!seq.running) return;
      P.sim.queue = 99; P.sim.pace = () => 0.055; P.sim.paceI = 0;
      fxStart(P); sound.swoosh();
    }
    function mixIt(P, st) {                             // the stage's mix, done as the show lands: so many turns from made, or the last few of a full one
      // Every way out of here that sets off no mix shuts the cube itself (4.3.8; Marcos, 7 Dec: "cubes are staying
      // exploded"): it comes in open, as the one it takes over from was, and only the end of a mix shut it, so a run
      // picked up again played its stage on a cube left open.
      if (P.kept) {                                     // (a kept run's cube, back as it was left: no turns, it starts as the show lands)
        P.kept = false; P.exT = 0;
        after(LAND - HAND, () => { if (run && run.state === 'intro' && A === P && !swap) { P.sim.only = null; run.go(); } });
        return;
      }
      if (A !== P || seq.running) { P.exT = 0; return; }
      runSequence(true);
      if (!seq.running) { P.exT = 0; return; }
      const n = typeof st.mix === 'number' ? st.mix : st.mix === 'last' ? 3 : SHOWN, per = Math.min(0.075, (LAND - HAND) / n);
      if (st.mix === 'last') P.sim.only = { axis: 1, side: P.n === 4 ? 3 : 1 };   // (seen: turns of the top only)
      P.sim.queue = n; P.sim.pace = () => per; P.sim.paceI = 0;
      if (run && run.owed > 0) after(Math.max(0, n * per - BONUS_LEAD), () => { if (run && run.state === 'intro' && run.owed > 0) { ui.bonus(run.owed); if (rs) rs.say('extended'); } });   // what the stage before earned, as the mix ends
    }
    function bring(st) {                                // the stage's cube: made now, out of sight, and the one in hand starts to turn
      const old = A, P = stageCube(st);
      if (turn.phase !== 'idle') finishTurn(true, true);
      cancelHold(); clearAim();
      stir(old);
      swap = { old, neu: P, t: 0, st };
    }
    function handOver() {                               // HAND seconds in: the next cube is there, where the other was and as open as it was
      const o = swap.old, P = swap.neu, st = swap.st, home = P === MASTER;   // (home: QUIT's, the worn cube back for the title)
      swap = null;
      if (seq.running && seq.P === o) { o.sim.queue = 0; o.sim.cur = null; o.sim.pace = null; o.sim.fast = false; seq.running = false; seq.P = null; }
      if (home) { Object.assign(P, { away: false, lift: 1, liftT: 1, liftV: 0, air: true }); P.group.visible = true; runOf(P).state = 'ready'; }
      P.ex = o.ex; P.exV = o.exV; P.exT = home ? 0 : 1; P.pop = 1;   // (the worn cube shuts as it comes: no mix will)
      if (o === MASTER) {                               // the worn cube waits out of sight, shut, as it was
        o.pieces.forEach((q) => q.group.quaternion.copy(q.qBase));
        Object.assign(o, { away: true, lift: 0, liftT: 0, liftV: 0, ex: 0, exV: 0, exT: 0 }); o.group.visible = false; runOf(o).state = 'ready';
      } else dropCube(o);
      A = lastA = P; cube = home ? null : P;
      remixFx.follow(P.group);                           // the show stays with the cube in hand (it went down to the floor with the worn cube; Marcos, 5 Dec: "Why the smoke happens down?")
      rot.q.identity(); rot.base.identity(); rot.ang = 0; rot.w = 0; rot.wob = 0; rot.wobV = 0; rot.vel.set(0, 0, 0); rot.phase = 'idle';
      if (home) return;
      dress(P); hint.warm(P);
      mixIt(P, st);
    }
    // Beat Beat (rush.js): its two faces lit by turns, one face's stickers lit while the other's are gone, swapping
    // every two beats of the tune (a second at the Beat Beat tune's 120 to the minute, on its kick and on its snare;
    // 0.8 s at its HURRY UP 150), or by a clock of its own when there is no tune to follow. The one put out is a bare
    // face, as those the worn cube has lost (Marcos, 5 Dec: "The dark spots should be the same as the normal uncolored
    // faces so it becomes harder"; then "No black vs gray"): its stickers not drawn, the lost faces' dull patch in their
    // place (beatMarkMats). The one coming on flashes as it lights; once the stage is made, both are lit.
    let beatT = 0;
    // Candy Cane (rush.js) swaps on the same beat: one lot of its faces white as the other goes red, and back, each
    // lighting up as it changes; nothing put out, the lost faces bare as ever.
    function beatLight(dt) {
      if (!cube || !(cube.beat || cube.candy)) { beatT = 0; return; }
      beatT += dt;
      const b = rs && rs.pulse ? rs.pulse() : null, x = b != null ? b / 2 : beatT, on = Math.floor(x) & 1, into = x - Math.floor(x);
      const done = !!run && run.state === 'cleared';
      if (cube.candy) {
        beatMats.forEach((m, g) => {
          m.m.visible = true; m.dim.value = 1; beatMarkMats[g].visible = false;
          m.tint.value.copy(g === on ? CANDY.white : CANDY[cube.candy]);
          m.glow.value = clearGlow.value * (into < 0.08 ? 1.5 : 1);
        });
        return;
      }
      beatMats.forEach((m, g) => {
        const lit = done || g === on;
        m.m.visible = lit; m.dim.value = 1; m.tint.value.copy(CANDY.white); beatMarkMats[g].visible = !lit;
        m.glow.value = lit ? clearGlow.value * (!done && into < 0.08 ? 1.7 : 1) : 0;
      });
    }
    let mute = false;                                   // (the bench's jump: stages gone through unseen)
    function win() {                                    // the stage made without the solving: the bench's, a test's, and eva02's cheat
      if (!cube || !run || run.state !== 'play' || A !== cube) return false;
      if (turn.phase !== 'idle') finishTurn(true, true);
      if (!cube.sq1) cube.pieces.forEach((q) => { q.M = [1, 0, 0, 0, 1, 0, 0, 0, 1]; quatFromM(cube, q.M, q.qBase); q.group.quaternion.copy(q.qBase); });
      cube.sim.history.length = 0;
      return run.made();
    }
    function calm() { calmLater = false; ui.hurry(false); if (rs) rs.hurry(false); }
    // QUIT (4.6.2; Marcos, 12 Dec: "In rush mode if I press quit don't take me to put highscore. Send them
    // to the title screen"): the run is let go and its points go to no top ten (the best on this device still counts
    // them). The stage's cube in hand turns back into the worn cube, in the show the stages come in with, and RUSH MODE
    // is up again over it with its START, which waits for the worn cube (onStart: not while a cube is coming).
    function goHome() {
      if (turn.phase !== 'idle') finishTurn(true, true);
      later.length = 0; paying = 0; calmLater = false; run = null; titleUp = true;
      if (rs) { rs.hurry(false); rs.music(false); }
      const P = cube;
      if (P && A === P && P !== MASTER && !swap) { cancelHold(); clearAim(); stir(P); swap = { old: P, neu: MASTER, t: 0, st: null }; }
      else if (A) runOf(A).state = 'ready';            // (a run picked up again and quit before its cube was back: the worn cube is already in hand)
      titleNow(); if (rs) rs.say('rush', 0.2);
    }
    function pauseRun() {                               // the clock's panel tapped, or the page hidden: only a stage being played pauses
      if (!run || !on || run.state !== 'play' || (swap && !swap.floor)) return false;
      if (turn.phase !== 'idle') finishTurn(true, true);
      return run.pause();
    }
    function onEvent(ev) {
      if (mute) return;
      if (ev.type === 'intro') {
        ui.intro(ev.stage); bring(ev.stage);
        if (rs) { rs.tune(ev.stage.tune); rs.say(ev.stage.beat ? 'beatBeat' : ev.stage.candy ? null : SAYS[ev.stage.goal], 0.25); }   // (Candy Cane has no line of its own yet)   // (the tunes by fives, rush.js; the call as its words come up)
      }
      else if (ev.type === 'start') {
        stepBase = cube && Number.isFinite(cube.keptBase) ? cube.keptBase : cube ? goalSteps(cube).got : 0;   // (a kept cube: the start it had)
        if (cube) cube.keptBase = null;
        const ms = ui.go(ev.stage, { bonus: ev.bonus }); if (rs) { rs.start(); rs.say('start'); } haptic.complete();
        if (ms > 0) { paying = ev.bonus; payAt = performance.now() + ms; }   // the digits take the bonus as it lands (tick)
        saveRun();
      }
      else if (ev.type === 'pause') {
        paying = 0; calmLater = false;
        ui.pause({ time: clockOf(run), stage: run.stage, hot: !run.easy && run.hurry }); if (rs) { rs.hurry(false); rs.music(false); }
        haptic.select(); saveRun();
      }
      else if (ev.type === 'resume') { ui.unpause(); if (rs) { rs.music(true); rs.hurry(run.hurry); } haptic.select(); }
      else if (ev.type === 'hurry') { ui.hurry(true); if (rs) { rs.hurry(true); rs.say('hurry'); } }
      else if (ev.type === 'calm') { if (paying) calmLater = true; else calm(); }
      else if (ev.type === 'clear') {
        ui.clear({ praise: ev.praise, streak: ev.streak }); if (rs) { rs.clear(); rs.say(PRAISE[ev.praise]); } haptic.complete();
        if (A) { A.shakeQuiet = true; A.shakeT = -0.0001; }   // a hop for it (the sparkle is its sound)
        saveRun();
        // the loop's last: ADVANCE RE-ROLL! and the fanfare, then on into the next loop (no YOU BEAT RUSH MODE!: it goes on)
        // (the cyber screen waits for its CONTINUE: then onGo, and the next loop's first stage)
        if (ev.done) after(0.9, () => run && run.finish());   // (Easy: the thirtieth made, the run is done)
        else if (ev.reroll) after(0.9, () => {
          const r0 = run, go = () => { if (run && run === r0) { haptic.select(); after(0.2, () => run && run === r0 && run.next()); } };
          const ms = ui.reroll({ loop: ev.stage.loop + 1, pays: Rush.clearFor(ev.stage.loop + 1), time: run ? run.time : 0, cleared: run ? run.cleared : 0, played: run ? run.elapsed : 0, next: ev.stage.n + 1, onGo: go });
          if (rs) rs.beat(0); if (ms >= 0) after(ms / 1000 + 0.2, () => run && run.next());
        });
        else after(0.8, () => run && run.next());
      }
      else if (ev.type === 'done') {                    // Easy, all thirty: the fanfare, ALL CLEAR!, and how long it took to the board
        const res = ev.result, record = keepEasy(res.cleared, res.elapsed);
        if (rs) { rs.music(false); rs.beat(0); }
        if (turn.phase !== 'idle') finishTurn(true, true);
        haptic.complete(); ui.over({ ...res, record, of: Rush.EASY_STAGES() }); forgetRun();
        offerEasy(res.cleared, res.elapsed);
      }
      else if (ev.type === 'timeup') {
        const res = ev.result, record = keepBest(res.points);
        ui.hurry(false); if (rs) { rs.hurry(false); rs.over(); rs.say('timesUp'); }
        if (turn.phase !== 'idle') finishTurn(true, true);
        haptic.error(); ui.over({ ...res, record, best }); forgetRun();
        offerPoints(res.points);                         // to the top ten, once the results are put away
      }
    }
    const ui = RushUI.makeRushUI(host, {
      tr, reduceMotion, easy: EASY,
      onStart(m) { if (!on || swap || seq.running || (run && run.state !== 'over')) return; titleUp = false; later.length = 0; remixFx.prime(); run = Rush.makeRun({ onEvent, near: nearNow, at: CHEAT ? 6 : 0, easy: EASY && (m || mode) === 'easy' }); ui.easy(run.easy); paying = 0; calmLater = false; if (rs) { if (rs.tune) rs.tune('main'); rs.music(true); } ui.clock(clockOf(run), false); run.begin(); },
      onMode(m) { mode = m === 'easy' ? 'easy' : 'rush'; haptic.select(); },   // (eva01) the title's modes swapped
      onDone() { putDown(); },
      onPause() { pauseRun(); },
      onContinue() {
        if (!run || !on || run.state !== 'paused' || (swap && !swap.floor) || seq.running) return;
        if (run.away) { restoreM = keptCube; keptCube = null; remixFx.prime(); paying = 0; calmLater = false; if (rs) { rs.tune(run.stage.tune); rs.music(true); } }
        run.resume();
      },
      onQuit() {                                         // the run ended here: a record kept if it is one, the cube put down, and its points to the top ten
        if (!run || run.state !== 'paused') return;
        mute = true; run.quit(); mute = false;
        const res = run.result();
        if (run.easy) {                                  // Easy, given up (eva01): how far it got and how long, its results, then to the board
          forgetRun(); const record = keepEasy(res.cleared, res.elapsed);
          if (rs) { rs.music(false); rs.over(); }
          ui.over({ ...res, record, of: Rush.EASY_STAGES() }); offerEasy(res.cleared, res.elapsed);
          return;
        }
        keepBest(res.points);
        forgetRun();
        if (RUSH_HOME) { goHome(); return; }
        putDown(); offerPoints(res.points);
      },
    });
    const onHidden = () => { if (document.hidden) { pauseRun(); saveRun(); } };   // (a phone put away, another app: the clock stops there)
    const onLeave = () => saveRun();
    document.addEventListener('visibilitychange', onHidden); window.addEventListener('pagehide', onLeave);
    onGone.push(() => { document.removeEventListener('visibilitychange', onHidden); window.removeEventListener('pagehide', onLeave); });
    Object.assign(rushHook, {
      playing: () => on,
      title: () => on && titleUp,                        // RUSH MODE and its START up, no run yet
      board: () => (run && run.state !== 'title' ? (run.easy ? 'easy' : 'rush') : mode),   // (eva01) the worn cube's board: the run's mode, else the title's
      best: () => best,                                  // the best run on this device, in points (the title's)
      hold: () => on && !!run,                           // a run in hand, under way or its results up: an entry waiting for the screen waits for it
      space(m, f, veil) { ui.space(m && on && titleUp ? { m, f, veil } : null); },   // (eva01) the title as a plane in the room (the frame loop)
      card: () => on && (titleUp || (!!run && run.state === 'paused' && !(swap && !swap.floor))),   // RUSH MODE or PAUSE up: a card a pull down takes away
      tv(r) { ui.tv(r && on && titleUp ? r : null); },   // the iCube's screen on the frame, shining through the title's dark
      titleDrag(x, y) {                                 // that card under a finger, and let go (out: gone, then done)
        if (!rushHook.card()) return;
        ui.drag(x, y);
        if (A) { slide.P = A; slide.tx = x * SLIDE_CUBE; slide.ty = y * SLIDE_CUBE; }
      },
      titleLet(out, done) {
        if (!rushHook.card()) return;
        if (!out) { slide.tx = slide.ty = 0; ui.letGo(false); return; }
        const down = slide.ty >= slide.tx, on = (down ? box.h : box.w) * SLIDE_CUBE * 0.5;   // as the title flies off, the cube on the way it went (half what its parallax would take it), and from there down to its place
        if (down) slide.ty = Math.max(slide.ty, on); else slide.tx = Math.max(slide.tx, on);
        ui.letGo(true, () => { slide.tx = slide.ty = 0; if (done) done(); });
      },
      enter() {                                          // (no mix of its own on the way up: the run's first stage brings one)
        on = true; titleUp = true; seq.auto = null; if (A) runOf(A).state = 'ready'; host.classList.add('rush'); remixFx.pixel(RUSH_PX);
        const k = keptRun(), back = k ? Rush.makeRun({ onEvent, from: k.run, near: nearNow }) : null;   // a run kept from before: back to it, paused
        if (back && back.state === 'paused' && (!back.easy || EASY)) {
          run = back; keptCube = k.cube || null; titleUp = false; later.length = 0; if (run.easy) mode = 'easy';
          ui.easy(run.easy); ui.clock(clockOf(run), false); ui.pause({ time: clockOf(run), stage: run.stage, hot: !run.easy && run.time <= Rush.RULES.hurry });
          if (rs) rs.say('rush', 0.2);
          return;
        }
        if (k) forgetRun();
        titleNow(); if (rs) rs.say('rush', 0.2);
      },
      exit() {                                           // put down: a run under way is kept, paused, for when the cube is picked up again; the cube in hand goes down as it is, and is the worn cube again once it lands
        if (run && run.state === 'play') { mute = true; run.pause(); mute = false; }
        if (run && run.state !== 'over') saveRun();
        if (seq.running && seq.P === A) { A.sim.queue = 0; A.sim.pace = null; }   // its show ends with the turn under way: the room is free at once
        on = false; titleUp = false; host.classList.remove('rush'); later.length = 0; paying = 0; calmLater = false; remixFx.pixel(0);
        if (rs) { rs.hurry(false); rs.music(false); }
        ui.hide();
        if (swap && !swap.floor) {                       // put down as the next cube was on its way: it never comes, and the one in hand ends its turn and goes down
          if (seq.running && seq.P === swap.old) { swap.old.sim.queue = 0; swap.old.sim.pace = null; }
          dropCube(swap.neu); swap = null;
        }
      },
      worn: () => cube,
      cheat(dir) {                                       // eva02: a tap on the cube, the stage made (as if solved: its praise, its +20, the next); on the dots, the stage before
        if (!CHEAT || !run || run.state !== 'play' || swap || !cube || A !== cube || seq.running) return false;
        if (turn.phase !== 'idle') finishTurn(true, true);
        if (!(dir > 0 ? win() : run.goto(run.i - 1))) return false;
        haptic.select();
        return true;
      },
      idle() { if (!swap && run && run.state === 'intro' && A === cube) { cube.sim.only = null; run.go(); } },
      more(P) { if (on && A === P && !swap && run && run.state === 'intro' && P === cube && made(P)) { P.sim.queue = 2; return true; } return false; },   // (a mix that left its goal made goes on a little: in hand, never once it is put down, or it would go on for ever)
      turned() { if (run && run.state === 'play' && A === cube) { if (made(A)) run.made(); else saveRun(); } },
      busy: () => (!!swap && !swap.floor) || (!!run && on && (run.state === 'over' || run.state === 'cleared' || run.state === 'paused')),   // hands off while a cube arrives, in the beat after one is made, while paused, and once the run is over
      tick(dt) {
        for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const f = later[i].fn; later.splice(i, 1); f(); }
        if (swap && swap.floor) {                        // down again: the stage's cube goes, and the worn cube is there as it was
          if (swap.old && A === swap.old) { swap.old.pop = 1; swap = null; }   // (picked up as it went: it stays)
          else {
            swap.t += dt;
            const a = Math.min(1, swap.t / 0.14), b = clamp((swap.t - 0.14) / 0.26, 0, 1);
            if (swap.old) {
              swap.old.pop = 1 - a * a;
              if (a >= 1) { dropCube(swap.old); swap.old = null; cube = null; run = null; MASTER.away = false; MASTER.group.visible = true; MASTER.pop = 0; settle(MASTER); }
            } else { MASTER.pop = b >= 1 ? 1 : 1 + 0.14 * Math.sin(b * Math.PI) - (1 - b) * (1 - b); if (b >= 1) swap = null; }
          }
        } else if (swap) { swap.t += dt; if (swap.t >= HAND) handOver(); }
        // the clock holds while the screen is up (4.3.8; Marcos, 7 Dec: "the time keeps running if the player touches the
        // icm"): a look at the top ten costs nothing, and it goes on as the camera comes away
        if (run && run.state === 'play' && crt.target === 0) { run.tick(dt); if ((saveT += dt) > 2) { saveT = 0; saveRun(); } }
        if (paying && performance.now() >= payAt) { paying = 0; if (calmLater) calm(); }
        beatLight(dt);
        if (run && on && run.state !== 'over' && run.state !== 'title') { if (run.easy) ui.clock(Rush.upText(run.time), false); else ui.clock(Rush.clockText(Math.max(0, run.time - paying)), paying ? null : run.hurry); }
        if (!on && !swap && cube && !A && !(seq.running && seq.P === cube) && cube.lift < 0.03 && Math.abs(cube.liftV) < 0.05) swap = { old: cube, neu: MASTER, t: 0, floor: true };
      },
      api: {                                             // the bench's (and a test's): the run, its cube, and a stage made without the solving
        run: () => run, cube: () => cube, made: () => !!cube && made(cube), ui: () => ui, best: () => best, swapping: () => !!swap,
        near: () => nearNow(), steps: () => (cube ? { ...goalSteps(cube), base: stepBase } : null),
        beat: () => beatMats.map((m) => (m.m.visible ? 1 : 0)), sound: () => (rs ? { ...rs.now(), pulse: rs.pulse() } : null),
        win,
        jump(n) {                                        // to stage n, from a stage being played: the ones between count as made, unseen
          if (!run || run.state !== 'play' || !(n > run.stage.n)) return false;
          mute = true; while (run.stage.n < n - 1) { run.made(); run.next(); run.go(); } mute = false;
          return win();
        },
      },
    });
    onGone.push(() => { ui.dispose(); if (rs) rs.dispose(); });
    if (A === MASTER) rushHook.enter();
  });
  if (CRTV) {                                           // (the trial's frames: what is there, what comes later, and again when the screen's size changes)
    pxFrames(host);
    const mo = new MutationObserver((ms) => { for (const m of ms) for (const nd of m.addedNodes) if (nd.nodeType === 1) pxFrames(nd); });
    mo.observe(host, { childList: true, subtree: true });
    const reframe = () => { for (const el of host.querySelectorAll('.pxf')) el.pxR = null; pxFrames(host); };
    window.addEventListener('resize', reframe);
    onGone.push(() => { mo.disconnect(); window.removeEventListener('resize', reframe); });
  }
  const api = {                                         // QA hook: drive the scene from a test
    frames: 0, dry: false, style: STYLE, toon: TOON, shown: () => shown, cam: camera, orbit, look, puzzles, view, turn, rot, happy, fin, kick, ptr, hold, seq, poses: POSES.length, aimAt, onScreen, jump, putDown, faceTap, applyMoves,
    active: () => A, pick: (key) => pick(puzzles.find((P) => P.key === key)), flipRound: (x, y) => flipRound(x, y),
    locks: { finished, keys: () => keys, solved: (key) => solved(puzzles.find((P) => P.key === key)), atHome: (key) => atHome(puzzles.find((P) => P.key === key)), hudPress: () => hudPress(), hudText: () => hudText, locked: (key) => isLocked(puzzles.find((P) => P.key === key)), words: (key) => (LOCKS ? lockWords(puzzles.find((P) => P.key === key)) : '') },
    seats: () => SEATS.map((st) => { scr.set(st.x, puzzles[0].restPos.y, st.z).project(camera); return { x: box.x + (scr.x + 1) / 2 * box.w, y: box.y + (1 - scr.y) / 2 * box.h, taken: SPOTS.some((sp) => SEATS[sp.seat] === st) }; }), toggle: runSequence, sound, makeSound, hint,
    screen: { open: openScreen, close: closeScreen, state: crt, onICube, canvas: screenCanvas, lab, type: (k) => typeKey(k), fly, scroll: pg, rows: () => (BOARDS[shownKey] || []).length,
      offer: (sec) => { if (!A) return false; runOf(A).t = sec; offerEntry(A); return true; },   // a solve in sec seconds, as offered after it
      keep: () => keepEntry(),
      rowOnScreen }, hud: () => hudLine(),
    band: (x) => inRightBand(x), edgeX: () => rightEdgeX(),
    os: { state: os, dir: dirPg, open: () => openOS(), px: (x, y) => screenPx(x, y), booklet: () => bookletOpen && bookletOpen() },
    tm: { state: tm, send: (leaving) => tmSend(!!leaving), bug: () => tmBug() },   // telemetry: what is waiting, a send now, and a bug report as the bee makes it
    floorKey, keyK, clearGlow, gl: renderer,                              // (floorKey: eva01's light on the worn cube, to try it from a test) for a performance check: its counts of calls and triangles
    bee: () => beeState,                                 // the bee (the app and the Sidebar): its state
    fx: remixFx && { at: (k) => { if (!A) return false; if (!remixFx.running()) fxStart(A); remixFx.at(k); return true; }, stop: () => remixFx.stop(), running: () => remixFx.running(), k: () => remixFx.k(), light: remixFx.light, pixels: () => remixFx.pixels() },   // the Sidebar's remix show: held at k seconds, to look at a frame of it
    bakeMs: (key) => { const P = puzzles.find((q) => q.key === key); if (!P) return -1; unbake(P); const t = performance.now(); bake(P); return performance.now() - t; },   // how long a merge takes
    pace: { state: pace, frame: (ms) => paceFrame(ms), apply: () => paceApply(), scale: () => resScale, end: () => paceEnd() },
    rush: rushHook, pull, lens: () => ({ focus: lensUniforms.uFocus.value, back: lensUniforms.uBack.value.toArray(), on: lensUniforms.uBackOn.value, dead: lensUniforms.uDead.value, ap: lensUniforms.uAperture.value }),   // (a test: where the lens is aimed, and from where the labs blur)
    far: farU,                                          // (eva01) the Mirror Cube's far side: its uniforms, to try it from a test
    plate, gauss: (v) => { if (v !== undefined) gaussOn = !!v; return gaussOn; },   // the labs' trials
    lang: { now: () => LANG, swap: () => setLang(LANG === 'es' ? 'en' : 'es'), ms: () => swapMs },   // the language: now, a change of it (no show), and how long the last one took
    ctl: { get: () => ({ ...ctl }), set: (v) => { Object.assign(ctl, v); applyCtl(); return { kSens, kForce, kMom, snapK, snapZ, reach, snapW }; } },   // the controls, set as YES would (not kept)   // and the pace, fed by hand (state.manual)
    icube: () => icd.on,
    drops: { slow: 1, floorTap: () => floorTap(), state: (key) => { const P = puzzles.find((q) => q.key === key); return P ? { away: !!P.away, fall: P.fall ? { ...P.fall } : null } : null; } },
    setExplode: (v) => { if (A) { A.exT = v; A.ex = v; A.exV = 0; } },
    dial: (ang, vel) => {                               // the dial turned by ang (radians, anticlockwise as seen) and let go at vel
      if (!beginDial()) return false;
      turn.ang = ang; turn.vel = vel || 0;
      releaseTurn();
      return true;
    },
    skewb: (row, col, kind, pxPerSec, px) => {         // (a test) a swipe on one of the Skewb's four rings (row, col: 0 or 2), as flick
      if (!A || !A.skewb) return false;
      const sw = Array.isArray(kind) ? kind : null; if (sw) kind = 'layer';   // (the diamond's: a slide [x, y] on the screen)
      const d = dots.find((q) => q.r === row && q.c === col), r = RINGS[kind].find((q) => q.dots.includes(d));
      const got = beginTurn(kind, r, false, 1, d, sw);
      if (got !== true) return got;
      turn.ang = turn.sgn * (px || 0) / TURN_PX * Q; turn.vel = turn.sgn * pxPerSec / TURN_PX * Q;
      releaseTurn();
      return true;
    },
    flick: (kind, pos, pxPerSec, px, wide, toward) => {   // a swipe on a ring: px of drag, then a release at pxPerSec (wide: with the middle)
      const r = (A && A.n === 4 ? RINGS4 : RINGS)[kind].find((q) => q.pos === pos);
      if (!r) return false;
      const got = beginTurn(kind, r, wide, toward);
      if (got !== true) return got;
      turn.ang = turn.sgn * (px || 0) / TURN_PX * Q; turn.vel = turn.sgn * pxPerSec / TURN_PX * Q;
      releaseTurn();
      return true;
    }
  };
  window.__axis = api;
  puzzles.forEach((P) => P.pieces.forEach((p) => quatFromM(P, p.M, p.qBase)));
  if (carried) {                                        // the look was changed: the puzzles stay as they were left, and so does the camera
    puzzles.forEach((P, i) => { if (carried.moves[i] && carried.moves[i].length) applyMoves(P, carried.moves[i]); });
    orbit.yaw = orbit.yawT = carried.yaw; orbit.pitch = orbit.pitchT = carried.pitch; orbit.r = carried.r;
    carried = null;
  }
  applyLook();
  startRes();
  resize();
  let disposed = false, rafId = 0;
  function dispose() {
    disposed = true; gone = true; for (const f of onGone) f();
    carried = { moves: puzzles.map((P) => P.sim.history.map((m) => (m.sk ? { sk: { ...m.sk }, dir: m.dir } : { axis: m.axis, side: m.side, dir: m.dir }))), yaw: orbit.yawT, pitch: orbit.pitchT, r: orbit.r };
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onHidden);
    window.removeEventListener('pagehide', tmPageHide); tmSend(true); paceEnd(); prefs.dispose();
    window.removeEventListener('keydown', onKey, true);
    if (frameWatch) frameWatch.disconnect();
    if (ownSound) sound.dispose(); else sound.quiet();
    hint.dispose(); if (remixFx) remixFx.dispose();
    if (window.__axis === api) delete window.__axis;
    if (sceneRT) { sceneRT.depthTexture.dispose(); sceneRT.dispose(); compRT.dispose(); aoRT.dispose(); shaftRT.dispose(); dofRT.dispose(); dofRT2.dispose(); if (ldrRT) ldrRT.dispose(); bloomRT.forEach((r) => r.dispose()); }
    if (gA) { gA.dispose(); gB.dispose(); } if (plateRT) { plateRT.dispose(); handRT.dispose(); }
    cubeRT.dispose(); if (envRT) envRT.dispose(); if (glassEnv) glassEnv.dispose(); pmrem.dispose();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    renderer.dispose(); renderer.forceContextLoss();
    host.className = hostClass;
    host.innerHTML = '';
  }
  bail = dispose;

  /* Before the first frame, everything the GPU will need is made, one thing at a time with the page handed back in
     between: the reflections' stand-in, the textures, the program of each thing in the room as it is drawn, and the
     passes after it. The first frame then only draws. */
  async function warm() {
    if (MASTER) shadeFloor();                           // (Master Mode's cube in the ottoman's shadow: before anything is made)
    // the reflections get a stand-in of the same kind and size as the real ones, so the materials that reflect are
    // made with it and the first capture of the room only swaps it
    if (!TOON) {
      const blank = new T.WebGLCubeRenderTarget(128, { type: RT_TYPE });
      blank.clear(renderer, true, true, false);
      const first = pmrem.fromCubemap(blank.texture);
      blank.dispose();
      envMats.forEach((m) => { m.envMap = first.texture; m.needsUpdate = true; });
      envRT = first;
      await slice(true);
    }
    const mats = new Set(), texs = new Set(), things = [];
    scene.traverse((o) => { if (o.material) { things.push(o); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m)); } });
    const texOf = (v) => { if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0) texs.add(v); };
    mats.forEach((m) => { for (const k in m) texOf(m[k]); if (m.uniforms) for (const k in m.uniforms) texOf(m.uniforms[k] && m.uniforms[k].value); });
    for (const t of texs) { renderer.initTexture(t); await slice(); }
    // Making a program only queues it with the GPU, which compiles it in its own time, and the page then waits for
    // all of them at the first frame that draws with them. So each one is waited for here, alone, before the next:
    // where the GPU can say when a program is done without making the page wait (KHR_parallel_shader_compile), the
    // page asks it now and then and gets on with other things; where it can't, asking for the program's uniforms
    // makes the page wait for that one program only.
    const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
    const later = (ms) => new Promise((go) => setTimeout(go, ms));
    const compile = async (o, cam, into, target) => {
      const n = renderer.info.programs.length;
      renderer.setRenderTarget(target); renderer.compile(o, cam, into);
      const fresh = renderer.info.programs.slice(n);
      for (const p of fresh) {
        if (parallel) { while (!p.isReady()) await later(8); if (quitting()) { bail(); throw QUIT; } }
        p.getUniforms();
        await slice(true);
      }
      if (!fresh.length) await slice();
    };
    const passes = [[aoMat, aoRT], [shaftMat, shaftRT], [compMat, compRT], [dofMat, dofRT], [dofFillMat, dofRT2], [downMat, bloomRT[1] || null], [upMat, bloomRT[0] || null], [finalMat, ldrRT]];
    if (ldrRT) passes.push([styleMat, null]);
    if (parallel) {
      // (2.5.5) Where the GPU makes programs in its own time, all of them are asked for first, the page handed back
      // between each, and then waited for together: it makes several at once, where one at a time it made one.
      const n0 = renderer.info.programs.length;
      for (const o of things) { renderer.setRenderTarget(sceneRT); renderer.compile(o, camera, scene); await slice(); }
      for (const [m, target] of passes) { fsMesh.material = m; renderer.setRenderTarget(target); renderer.compile(fsScene, fsCam, fsScene); await slice(); }
      for (const pr of renderer.info.programs.slice(n0)) {
        while (!pr.isReady()) { await later(8); if (quitting()) { bail(); throw QUIT; } }
        pr.getUniforms(); await slice();
      }
    } else {
      for (const o of things) await compile(o, camera, scene, sceneRT);
      for (const [m, target] of passes) { fsMesh.material = m; await compile(fsScene, fsCam, fsScene, target); }
    }
    renderer.setRenderTarget(null);
    // and the first capture of the room for the reflections, so that the first frame has only itself to draw
    if (look.envDirty) { captureEnv(); look.envDirty = false; envStale = false; await slice(true); }
    // and the puzzles on the ottoman merged, each into its two meshes (bake)
    for (const P of puzzles) if (P !== A && !P.away) { bake(P); await slice(); }
  }
  await warm();
  if (LAB === 'amber') labFinaleSetup();                 // the amber snippet opens on the last turn of a solve; the Sidecar and the Sidebar open as the app does
  rafId = requestAnimationFrame(frame);
  return dispose;
}
