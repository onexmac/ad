// The settings (Marcos, 18 Dec: "On menu, the right corner on the footer remove the puzzle ui, and have a burger menu
// that expands the footer as a card. With sound, changelog, language (same button text as the cubes)"): on the puzzle
// box the bar's right corner is a burger; a tap grows the bar itself up into a card (the win card's pop, a touch past
// its height and back) holding Sound, Tilt, the list of changes and the language key, and the burger turns into its
// close. A tap outside, a pull down or a swipe right folds it; leaving the box folds it too.
import {soundOn, setSound, tick} from './sound.js';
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
sw($('pSound'), soundOn()); sw($('pTilt'), tiltOn); langKey();
const fit = () => {prefs.style.height = prefs.firstElementChild.offsetHeight + 'px'};
function openMenu() {
  if (isOpen || !rs.classList.contains('at-home') || rs.classList.contains('flying')) return;
  isOpen = true; prefs.inert = false; bar.classList.add('menu'); fit(); key.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  if (!isOpen) return;
  isOpen = false; bar.classList.remove('menu'); prefs.style.height = '0px'; prefs.inert = true; key.setAttribute('aria-expanded', 'false');
}
key.addEventListener('click', () => {tick(); isOpen ? closeMenu() : openMenu()});
$('pSound').addEventListener('click', () => {const v = !soundOn(); setSound(v); sw($('pSound'), v); if (v) tick()});
$('pTilt').addEventListener('click', () => {
  tiltOn = !tiltOn; window.__rqTiltOff = !tiltOn; try {localStorage.setItem(TILT, tiltOn ? 'on' : 'off')} catch {}
  sw($('pTilt'), tiltOn); tick();
});
$('pLang').addEventListener('click', () => {setLang(LANG === 'es' ? 'en' : 'es'); langKey(); tick(); if (isOpen) fit()});
// a tap outside only folds it: the tile or square under the finger is not pressed as well
let eat = 0;
document.addEventListener('pointerdown', e => {
  if (!isOpen || bar.contains(e.target) || e.target.closest?.('.log-dim')) return;
  e.preventDefault(); e.stopPropagation(); closeMenu(); eat = performance.now() + 600;
}, true);
document.addEventListener('click', e => {if (performance.now() < eat && !bar.contains(e.target)) {e.preventDefault(); e.stopPropagation(); eat = 0}}, true);
let sx = 0, sy = 0, live = false;
bar.addEventListener('touchstart', e => {if (!isOpen) return; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; live = true}, {passive: true});
bar.addEventListener('touchmove', e => {
  if (!isOpen || !live) return; const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if ((dy > 36 && dy > Math.abs(dx)) || (dx > 56 && dx > Math.abs(dy))) {live = false; closeMenu()}
}, {passive: true});
addEventListener('keydown', e => {if (e.key === 'Escape' && isOpen && !document.querySelector('.log-dim.open')) closeMenu()});
new MutationObserver(() => {if (isOpen && (!rs.classList.contains('at-home') || rs.classList.contains('flying'))) closeMenu()})
  .observe(rs, {attributes: true, attributeFilter: ['class']});
addEventListener('resize', () => {if (isOpen) fit()});
