// Red Queen in Spanish (Marcos, 18 Dec: the menu's language key, "same button text as the cubes"): every word the game
// shows passes through t(), keyed by its English; what is written in the page carries data-t (its words) or data-ta
// (its label for a screen reader). The list of changes stays in English, as The Cubes' does.
const KEY = 'red-queen-lang';
export let LANG = (() => {try {return localStorage.getItem(KEY) === 'es' ? 'es' : 'en'} catch {return 'en'}})();
const ES = {
  'Puzzle': 'Problema', 'Puzzle box': 'Caja de problemas', 'Solved': 'Resuelto', 'No moves': 'Sin jugadas',
  'Setting up again': 'Armando de nuevo', 'Fewest': 'Mínimo', 'Material': 'Material', 'Moves': 'Jugadas',
  'Efficiency': 'Eficiencia', 'Repeat': 'Repetir', 'Next': 'Siguiente', '‹ Reset': '‹ Reiniciar', '‹ Previous': '‹ Anterior',
  '‹ Menu': '‹ Menú', 'Home': 'Inicio', 'Back one move': 'Atrás una jugada', 'Next puzzle': 'Siguiente problema',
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
  'Poisoned rook': 'Torre envenenada', 'Lurking rook': 'Torre al acecho', 'Rush hour': 'Hora pico', 'Closing time': 'Hora de cierre',
};
export const t = s => LANG === 'es' ? ES[s] ?? s : s;
// words with numbers in them: the English and the Spanish side by side where they are used
export const tt = (en, es) => LANG === 'es' ? es : en;
export function paint(root = document) {
  document.documentElement.lang = LANG;
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of root.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta));
}
export function setLang(l) {
  LANG = l === 'es' ? 'es' : 'en'; try {localStorage.setItem(KEY, LANG)} catch {}
  paint(); dispatchEvent(new Event('rq-lang'));
}
