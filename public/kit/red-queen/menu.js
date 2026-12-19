// The settings (Marcos, 17 Dec: "On menu, the right corner on the footer remove the puzzle ui, and have a burger menu
// that expands the footer as a card. With sound, changelog, language (same button text as the cubes)"): on the puzzle
// box the bar's right corner is a burger; a tap grows the bar itself up into a card (the win card's pop, a touch past
// its height and back) holding Sound, Tilt, the list of changes and the language key, and the burger turns into its
// close. A tap outside, a pull down or a swipe right folds it; leaving the box folds it too.
import {soundOn, setSound, musicOn, setMusic, key as note} from './sound.js';
import {haptic} from './haptic.js';
import {LANG, setLang} from './lang.js';
const $ = id => document.getElementById(id), rs = $('rs'), bar = $('bar'), prefs = $('prefs'), key = $('menuKey');
const TILT = 'red-queen-tilt';
let tiltOn = (() => {try {return localStorage.getItem(TILT) !== 'off'} catch {return true}})(), isOpen = false;
window.__rqTiltOff = !tiltOn;
const sw = (el, v) => el.setAttribute('aria-checked', String(v));
// The Cubes' words for it: the key says what you would become
const langKey = () => {
  const es = LANG === 'es', k = $('pLang');
  k.textContent = es ? "I'M A GRINGO" : 'MI HABLO ESPANHOL'; k.setAttribute('aria-label', es ? 'Back to English' : 'Todo en español');
};
sw($('pSound'), soundOn()); sw($('pMusic'), musicOn()); sw($('pTilt'), tiltOn); langKey();
const fit = () => {prefs.style.height = prefs.firstElementChild.offsetHeight + 'px'};
function openMenu() {
  if (isOpen || !rs.classList.contains('at-home') || rs.classList.contains('flying')) return;
  isOpen = true; prefs.inert = false; bar.classList.add('menu'); fit(); key.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  if (!isOpen) return;
  isOpen = false; bar.classList.remove('menu'); prefs.style.height = '0px'; prefs.inert = true; key.setAttribute('aria-expanded', 'false');
}
key.addEventListener('click', () => {note(isOpen ? 'close' : 'open'); haptic(6); isOpen ? closeMenu() : openMenu()});
$('pSound').addEventListener('click', () => {const v = !soundOn(); if (!v) note('off'); setSound(v); sw($('pSound'), v); if (v) note('on'); haptic(6)});
$('pMusic').addEventListener('click', () => {const v = !musicOn(); setMusic(v); sw($('pMusic'), v); note(v ? 'on' : 'off'); haptic(6)});
$('pTilt').addEventListener('click', () => {
  tiltOn = !tiltOn; window.__rqTiltOff = !tiltOn; try {localStorage.setItem(TILT, tiltOn ? 'on' : 'off')} catch {}
  sw($('pTilt'), tiltOn); note(tiltOn ? 'on' : 'off'); haptic(6);
});
addEventListener('rq-lang', langKey); addEventListener('rq-flapped', () => {if (isOpen) fit()});   // the key flaps over with the rest
$('pLang').addEventListener('click', () => {setLang(LANG === 'es' ? 'en' : 'es'); note('lang'); haptic(6); if (isOpen) fit()});
// a tap outside only folds it: the tile or square under the finger is not pressed as well
let eat = 0;
document.addEventListener('pointerdown', e => {
  if (!isOpen || bar.contains(e.target) || e.target.closest?.('.log-dim')) return;
  e.preventDefault(); e.stopPropagation(); closeMenu(); eat = performance.now() + 600;
}, true);
document.addEventListener('click', e => {if (performance.now() < eat && !bar.contains(e.target)) {e.preventDefault(); e.stopPropagation(); eat = 0}}, true);
// Losa Flotante's drag: the card follows the finger on one value, its height. Down shuts it one to one, up stretches
// it against a rubber band; let go past a third (or with a flick) and it folds, short of that it springs back open.
// A right swipe slides the whole card under the finger the same way and folds it past 56 px.
let sx = 0, sy = 0, st = 0, live = false, axis = '', full = 0, last = 0, lastT = 0, vel = 0;
const band = (px, max) => max * (1 - Math.exp(-px * .55 / max));
bar.addEventListener('touchstart', e => {
  if (!isOpen) return; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); live = true; axis = '';
  full = prefs.firstElementChild.offsetHeight; last = sy; lastT = st; vel = 0;
}, {passive: true});
bar.addEventListener('touchmove', e => {
  if (!isOpen || !live) return; const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy, now = performance.now();
  if (!axis) {if (Math.hypot(dx, dy) < 8) return; axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'; bar.classList.add('dragging')}
  if (axis === 'y') {
    vel = (t.clientY - last) / Math.max(1, now - lastT); last = t.clientY; lastT = now;
    prefs.style.height = (dy >= 0 ? Math.max(0, full - dy) : full + band(-dy, 28)) + 'px';
  } else bar.style.transform = `translateX(${dx >= 0 ? dx : -band(-dx, 18)}px)`;
}, {passive: true});
const letGo = e => {
  if (!live) return; live = false; const t = e.changedTouches?.[0]; bar.classList.remove('dragging');
  if (!axis || !t) return; const dx = t.clientX - sx, dy = t.clientY - sy;
  if (axis === 'y') {
    if (dy > full / 3 || (dy > 12 && vel > .5)) {haptic(6); note('close'); closeMenu()} else fit();
  } else {
    bar.style.transform = '';
    if (dx > 56) {haptic(6); note('close'); closeMenu()}
  }
};
bar.addEventListener('touchend', letGo); bar.addEventListener('touchcancel', letGo);
addEventListener('keydown', e => {if (e.key === 'Escape' && isOpen && !document.querySelector('.log-dim.open')) closeMenu()});
new MutationObserver(() => {if (isOpen && (!rs.classList.contains('at-home') || rs.classList.contains('flying'))) closeMenu()})
  .observe(rs, {attributes: true, attributeFilter: ['class']});
addEventListener('resize', () => {if (isOpen) fit()});
