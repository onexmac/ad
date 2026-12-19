// Red Queen in Spanish (Marcos, 17 Dec: the menu's language key, "same button text as the cubes"): every word the game
// shows passes through t(), keyed by its English; what is written in the page carries data-t (its words) or data-ta
// (its label for a screen reader). The list of changes stays in English, as The Cubes' does.
const KEY = 'red-queen-lang';
export let LANG = (() => {try {return localStorage.getItem(KEY) === 'es' ? 'es' : 'en'} catch {return 'en'}})();
const ES = {
  'Puzzle': 'Problema', 'Puzzle box': 'Caja de problemas', 'Solved': 'Resuelto', 'No moves': 'Sin jugadas',
  'Setting up again': 'Armando de nuevo', 'Fewest': 'Mínimo', 'Material': 'Material', 'Moves': 'Jugadas',
  'Efficiency': 'Eficiencia', 'Repeat': 'Repetir', 'Next': 'Siguiente', '‹ Reset': '‹ Reiniciar', '‹ Previous': '‹ Anterior',
  '‹ Menu': '‹ Menú', 'Home': 'Inicio', 'Back one move': 'Atrás una jugada', 'Next puzzle': 'Siguiente problema', 'Bookmark': 'Marcador', 'Bookmarks': 'Marcadores',
  'Eva: show the next step': 'Eva: mostrar el siguiente paso', 'Back to the previous puzzle': 'Volver al problema anterior',
  'Back to the menu': 'Volver al menú', 'Reset (slide left)': 'Reiniciar (deslizá a la izquierda)',
  'Queen taken': 'Reina capturada', 'Pawn taken': 'Peón capturado', 'Queen kicked out': 'Reina expulsada',
  'Pawn kicked out': 'Peón expulsado', 'Queen under attack': 'Reina amenazada', 'Pawn under attack': 'Peón amenazado',
  'Eva is looking…': 'Eva está buscando…', 'Eva · no way through · undo': 'Eva · sin salida · deshacé',
  'Settings': 'Ajustes', 'Close settings': 'Cerrar ajustes', 'Sound': 'Sonido', 'Tilt': 'Inclinación',
  'The light follows the phone': 'La luz sigue al teléfono', 'The board plays along': 'El tablero toca con vos', 'Music': 'Música', 'Flute and piano, in time with you': 'Flauta y piano, a tu ritmo',
  'Changelog': 'Bitácora', 'Version and changes': 'Versión y cambios', 'Every change, newest first': 'Cada cambio, en inglés',
  // the puzzles
  'Double step': 'Doble paso', 'Clear the lane': 'Carril libre', 'Corner the knight': 'Caballo acorralado',
  'Poisoned rook': 'Torre envenenada', 'Lurking rook': 'Torre al acecho', 'Rush hour': 'Hora pico', 'Closing time': 'Hora de cierre', 'Mix': 'Mezcla',
};
// more words, from the puzzles' own list (game.js): the chapters' and themes' names
export function words(m) {Object.assign(ES, m)}
export const t = s => LANG === 'es' ? ES[s] ?? s : s;
// words with numbers in them: the English and the Spanish side by side where they are used
export const tt = (en, es) => LANG === 'es' ? es : en;
export function paint(root = document) {
  document.documentElement.lang = LANG;
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of root.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta));
}
// Changing language flaps the words over (Marcos, 18 Dec: "the change language should flap out the text right to left"):
// every word on screen that changes turns to blank a letter at a time from its right end, then the new words flap in
// from the left, each letter turning through a few others before it lands on its own, a split-flap board's way. The
// words are set at once underneath (what reads them, and what measures them, sees the new ones); only the drawing flaps.
// Quiet, and with reduced motion the words are just there.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const leaves = () => [...document.body.querySelectorAll('*')].filter(el => (!el.children.length || el.hasAttribute('data-flap')) && el.textContent.trim() && el.getClientRects().length && !el.closest('[hidden],[inert],.ld,script,style'));
const UP = 'ABCDEFGHKLNOPRSTUXYZ', LO = 'abcdeghknopqrsuvxyz', NUM = '0123456789';
// a letter turns through others of its own kind (capitals, small letters, figures), so the board keeps its rhythm
const glyph = c => {const g = /[0-9]/.test(c) ? NUM : c === c.toLowerCase() && c !== c.toUpperCase() ? LO : UP; return g[Math.random() * g.length | 0]};
const esc = c => c === '<' ? '&lt;' : c === '&' ? '&amp;' : c;
let flapping = 0;
function flap(el, from, to) {
  const outGap = Math.min(50, 420 / Math.max(1, from.length)), inGap = Math.min(40, 480 / Math.max(1, to.length)), TURN = 40;
  const outEnd = from.length * outGap + 40, spins = [...to].map(() => 2 + (Math.random() * 3 | 0)), t0 = performance.now(), id = el._flap = (el._flap || 0) + 1;
  el._to = to; const end = outEnd + (to.length - 1) * inGap + 4 * TURN + 20; flapping++;
  const frame = now => {
    if (el._flap !== id) {if (!--flapping) dispatchEvent(new Event('rq-flapped')); return}
    const t = now - t0;
    if (t >= end) {el.textContent = to; el._to = undefined; el.removeAttribute('data-flap'); if (!--flapping) dispatchEvent(new Event('rq-flapped')); return}
    let h = '';
    if (t < outEnd) {   // out: the right end goes blank first
      for (let i = 0; i < from.length; i++) {const gone = t >= (from.length - 1 - i) * outGap; h += gone ? `<span class="fx">${esc(from[i])}</span>` : esc(from[i])}
    } else {           // in: from the left, each letter turning a few times, then landing
      const u = t - outEnd;
      for (let i = 0; i < to.length; i++) {const c = to[i], s = u - i * inGap;
        if (c === ' ' || s >= spins[i] * TURN) {h += esc(c); continue}
        h += s < 0 ? `<span class="fx">${esc(c)}</span>` : `<span class="fl">${esc(c)}<i>${glyph(c)}</i></span>`}
    }
    el.innerHTML = h; requestAnimationFrame(frame);
  };
  el.style.setProperty('--fc', getComputedStyle(el).color); el.setAttribute('data-flap', ''); requestAnimationFrame(frame);
}
export function setLang(l) {
  LANG = l === 'es' ? 'es' : 'en'; try {localStorage.setItem(KEY, LANG)} catch {}
  const before = still() ? [] : leaves().map(el => [el, el.textContent]);
  paint(); dispatchEvent(new Event('rq-lang'));
  for (const [el, was0] of before) {const was = el._to ?? was0, now = el.textContent; if (now !== was && el.isConnected) flap(el, was, now)}
}
