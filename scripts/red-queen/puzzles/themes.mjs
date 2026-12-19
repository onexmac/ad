// Red Queen's 200 puzzles (Marcos, 18 Dec: "let's make 200 puzzles first sections are kinder. School. University. Then
// each section is by theme. And again it mixed up every 20 puzzles into a similar difficulty of a different variation.
// And then it bumps difficulty and add 4 more variants of similar difficulty"): ten chapters of twenty, each four
// themes of four puzzles and a mix of four, each chapter harder than the last (forced: the moves white needs against
// black's best defence). A theme is a set of pieces and a thing the best line must do.
// Pieces: white R B N Q, black r b n q, '#' stones, and rising blocks (rise: how many; a puzzle with blocks has no black).
import {attackLines} from '../../../public/kit/red-queen/engine.js';
const P = {n: 4, rows: 5, hero: 'P', forward: [0, -1]};
export const CHAPTERS = [
  {name: 'Kinder', es: 'Kínder', F: [5, 6]},
  {name: 'School', es: 'Escuela', F: [6, 8]},
  {name: 'University', es: 'Universidad', F: [7, 10]},
  {name: 'Pairs', es: 'Parejas', F: [8, 11]},
  {name: 'Intrigue', es: 'Intriga', F: [9, 12]},
  {name: 'Pressure', es: 'Presión', F: [10, 13]},
  {name: 'Crowds', es: 'Multitudes', F: [11, 14]},
  {name: 'Hunters', es: 'Cazadores', F: [12, 15]},
  {name: 'Gridlock', es: 'Embotellamiento', F: [13, 17]},
  {name: 'Grandmaster', es: 'Gran maestro', F: [14, 20]},
];
// the best line's facts (line: [from, to] moves, boards: the board before each move and after the last)
const by = (r, f) => r.line.filter(([a, b], k) => f(r.boards[k][a], r.boards[k][b], a, b, k));
const isB = t => /^[nbrq]$/.test(t);
export const has = {
  pawnTakes: r => by(r, (t, v) => t === '*' && isB(v)).length > 0,
  dbl: r => by(r, (t, v, a, b) => t === '*' && a - b === 8).length > 0,
  helpers: (r, k = 1) => by(r, t => /[RBNQ]/.test(t)).length >= k,
  takesWith: (r, w) => by(r, (t, v) => t === w && isB(v)).length > 0,
  queenRoad: (r, k) => by(r, t => t === '@').length >= k,
  lostOne: r => r.lose >= 1,
  takeAll: (r, n) => r.take >= n,
  // one of your pieces stands where black can take it from the start, and the win leaves it there or uses it anyway
  hanging: r => attackLines(r.boards[0], P).some(l => /[RBNQ]/.test(r.boards[0][l.squares.at(-1)])),
};
const W = (...a) => a, none = [];
// chapter: where it lives; w/b: pieces (a function may pick); stones [min,max]; rise [min,max]; file: whites put in the
// pawn's file; ok: what the best line must do
export const THEMES = [
  // Kinder
  {id: 'first-steps', name: 'First steps', es: 'Primeros pasos', ch: 0, w: none, b: none, stones: [1, 4], ok: r => r.forced >= 5},
  {id: 'double-step', name: 'Double step', es: 'Doble paso', ch: 0, w: () => pick([[], [], ['R'], ['B'], ['N']]), b: () => [pick(['b', 'r', 'n'])], stones: [0, 2], ok: r => has.dbl(r)},
  {id: 'make-way', name: 'Make way', es: 'Abran paso', ch: 0, w: () => pick([['N'], ['B'], ['R'], ['N', 'B']]), b: none, stones: [0, 3], file: 1, ok: r => has.helpers(r)},
  {id: 'first-bite', name: 'First bite', es: 'Primer bocado', ch: 0, w: none, b: () => [pick(['b', 'r', 'n'])], stones: [0, 3], ok: r => has.pawnTakes(r)},
  // School
  {id: 'clear-the-lane', name: 'Clear the lane', es: 'Carril libre', ch: 1, w: () => pick([['N', 'B'], ['R', 'N'], ['B', 'R']]), b: () => [pick(['r', 'b', 'n'])], stones: [1, 3], file: 2, ok: r => has.helpers(r, 2)},
  {id: 'knights-errand', name: "Knight's errand", es: 'El mandado del caballo', ch: 1, w: () => pick([['N'], ['N', 'B']]), b: () => [pick(['b', 'r', 'n'])], stones: [0, 3], ok: r => has.takesWith(r, 'N')},
  {id: 'long-way-home', name: 'Long way home', es: 'El camino largo', ch: 1, w: () => pick([[], ['N'], ['B']]), b: none, stones: [3, 6], ok: r => has.queenRoad(r, 2)},
  {id: 'bishops-diagonal', name: "Bishop's diagonal", es: 'La diagonal del alfil', ch: 1, w: () => pick([['B'], ['B', 'N']]), b: () => [pick(['r', 'n', 'b'])], stones: [0, 3], ok: r => has.takesWith(r, 'B')},
  // University (with the first hand-made ones)
  {id: 'corner-the-knight', name: 'Corner the knight', es: 'Caballo acorralado', ch: 2, w: () => pick([['R'], ['R', 'B']]), b: ['n'], stones: [1, 3], ok: r => r.take >= 1},
  {id: 'poisoned-rook', name: 'Poisoned rook', es: 'Torre envenenada', ch: 2, w: ['R', 'N'], b: () => [pick(['b', 'n'])], stones: [1, 2], hang: 'R', ok: r => r.lose === 0},
  {id: 'lurking-rook', name: 'Lurking rook', es: 'Torre al acecho', ch: 2, w: () => pick([['N', 'R'], ['N', 'B'], ['R', 'B']]), b: ['r'], stones: [1, 2], ok: r => true},
  {id: 'closing-time', name: 'Closing time', es: 'Hora de cierre', ch: 2, w: () => pick([['N', 'R'], ['R', 'B'], ['N', 'B'], ['R']]), b: none, stones: [0, 1], rise: [2, 3], ok: r => true},
  // Pairs
  {id: 'two-rooks', name: 'Two rooks', es: 'Dos torres', ch: 3, w: ['R', 'R'], b: () => pick([['n'], ['b'], ['n', 'b']]), stones: [1, 3], ok: r => has.helpers(r, 2)},
  {id: 'bishop-pair', name: 'Bishop pair', es: 'Pareja de alfiles', ch: 3, w: ['B', 'B'], b: () => pick([['r'], ['n'], ['r', 'n']]), stones: [1, 3], ok: r => has.helpers(r, 2)},
  {id: 'twin-knights', name: 'Twin knights', es: 'Caballos gemelos', ch: 3, w: ['N', 'N'], b: () => pick([['r'], ['b'], ['r', 'b']]), stones: [1, 3], ok: r => has.helpers(r, 2)},
  {id: 'queens-help', name: "The queen's help", es: 'La ayuda de la reina', ch: 3, w: ['Q'], b: () => pick([['r', 'b'], ['n', 'r'], ['b', 'n']]), stones: [1, 3], ok: r => has.takesWith(r, 'Q')},
  // Intrigue
  {id: 'black-queen', name: 'Black queen', es: 'Reina negra', ch: 4, w: () => pick([['R', 'N'], ['B', 'N'], ['R', 'B']]), b: ['q'], stones: [1, 3], ok: r => true},
  {id: 'two-guards', name: 'Two guards', es: 'Dos guardias', ch: 4, w: () => pick([['R', 'N'], ['B', 'N'], ['R', 'B']]), b: () => pick([['r', 'n'], ['b', 'n'], ['r', 'b']]), stones: [1, 2], ok: r => true},
  {id: 'stone-maze', name: 'Stone maze', es: 'Laberinto de piedra', ch: 4, w: () => pick([['N'], ['R'], ['B']]), b: () => [pick(['r', 'n', 'b'])], stones: [4, 6], ok: r => true},
  {id: 'hanging-piece', name: 'Hanging piece', es: 'Pieza colgada', ch: 4, w: () => pick([['R', 'N'], ['B', 'N'], ['R', 'B'], ['N', 'N']]), b: () => pick([['r'], ['b'], ['n'], ['r', 'n']]), stones: [0, 2], ok: r => has.hanging(r)},
  // Pressure
  {id: 'rising-tide', name: 'Rising tide', es: 'Marea alta', ch: 5, w: () => pick([['R', 'N'], ['N', 'B'], ['R', 'B'], ['R', 'N', 'B']]), b: none, stones: [0, 2], rise: [3, 4], late: true, ok: r => true},
  {id: 'knight-maze', name: 'Knight maze', es: 'Laberinto del caballo', ch: 5, w: ['N'], b: () => pick([['r'], ['b'], ['n'], ['r', 'b']]), stones: [3, 5], ok: r => has.helpers(r, 3)},
  {id: 'hunt', name: 'The hunt', es: 'La cacería', ch: 5, w: () => pick([['R'], ['N'], ['B'], ['Q']]), b: () => pick([['r', 'n'], ['b', 'n'], ['r', 'b'], ['n', 'n']]), stones: [2, 4], ok: r => has.takeAll(r, 2)},
  {id: 'shield-wall', name: 'Shield wall', es: 'Muro de escudos', ch: 5, w: () => pick([['N', 'B'], ['N', 'R'], ['R', 'B']]), b: () => pick([['r'], ['b'], ['q']]), stones: [1, 3], ok: r => has.helpers(r, 2)},
  // Crowds
  {id: 'siege', name: 'Siege', es: 'Asedio', ch: 6, w: () => pick([['R', 'N'], ['N', 'B'], ['R', 'B']]), b: () => pick([['r', 'b', 'n'], ['n', 'n', 'b'], ['r', 'n', 'n']]), stones: [3, 5], ok: r => true},
  {id: 'last-train', name: 'Last train', es: 'El último tren', ch: 6, w: () => pick([['R', 'N', 'B'], ['N', 'N', 'R'], ['B', 'R', 'R']]), b: none, stones: [2, 4], rise: [2, 3], late: true, ok: r => true},
  {id: 'queens-road', name: "The queen's road", es: 'El camino de la reina', ch: 6, w: () => pick([['N'], ['R'], ['B'], ['N', 'B']]), b: () => pick([['r', 'b'], ['r', 'n'], ['q']]), stones: [2, 4], ok: r => has.queenRoad(r, 2)},
  {id: 'double-trouble', name: 'Double trouble', es: 'Doble problema', ch: 6, w: () => pick([['R', 'N'], ['B', 'N'], ['R', 'B'], ['R', 'R']]), b: () => pick([['r', 'r'], ['b', 'b'], ['n', 'n']]), stones: [1, 3], ok: r => true},
  // Hunters
  {id: 'knight-hunt', name: 'Knight hunt', es: 'Caza de caballos', ch: 7, w: () => pick([['R', 'B'], ['R', 'R'], ['Q']]), b: ['n', 'n'], stones: [1, 3], ok: r => has.takeAll(r, 2)},
  {id: 'bishop-hunt', name: 'Bishop hunt', es: 'Caza de alfiles', ch: 7, w: () => pick([['R', 'N'], ['N', 'N'], ['Q']]), b: ['b', 'b'], stones: [1, 3], ok: r => has.takeAll(r, 1)},
  {id: 'rook-hunt', name: 'Rook hunt', es: 'Caza de torres', ch: 7, w: () => pick([['N', 'B'], ['B', 'B'], ['N', 'N'], ['N']]), b: () => pick([['r'], ['r', 'r']]), stones: [2, 4], fixed: true, ok: r => has.takeAll(r, 1)},
  {id: 'clean-sweep', name: 'Clean sweep', es: 'Barrida', ch: 7, w: () => pick([['R', 'N'], ['Q'], ['R', 'B'], ['N', 'B']]), b: () => pick([['r', 'b'], ['n', 'b'], ['n', 'r'], ['n', 'n']]), stones: [3, 5], fixed: true, ok: r => has.takeAll(r, 2)},
  // Gridlock (with the hand-made rush hours)
  {id: 'rush-hour', name: 'Rush hour', es: 'Hora pico', ch: 8, w: () => Array.from({length: 6 + (Math.random() * 5 | 0)}, () => pick(['R', 'N', 'B', 'R', 'N'])), b: none, stones: [2, 5], ok: r => true},
  {id: 'cavalry', name: 'Cavalry', es: 'Caballería', ch: 8, w: () => pick([['N', 'N'], ['N', 'N', 'N'], ['N', 'N', 'B']]), b: () => pick([['r'], ['b'], ['r', 'b'], ['b', 'b'], ['r', 'n']]), stones: [2, 4], fixed: true, ok: r => true},
  {id: 'fortress', name: 'Fortress', es: 'Fortaleza', ch: 8, w: () => pick([['R', 'N'], ['B', 'N'], ['R', 'B'], ['N', 'N']]), b: () => pick([['r', 'b'], ['r', 'n'], ['q']]), stones: [4, 6], ok: r => true},
  {id: 'gauntlet', name: 'Gauntlet', es: 'Fuego cruzado', ch: 8, w: () => pick([['R', 'N'], ['R', 'B'], ['N', 'N'], ['N', 'B']]), b: () => pick([['r', 'b'], ['q'], ['r', 'n'], ['b', 'n']]), stones: [3, 5], fixed: true, ok: r => true},
  // Grandmaster
  {id: 'black-court', name: 'Black court', es: 'Corte negra', ch: 9, w: () => pick([['R', 'N'], ['R', 'B'], ['N', 'B'], ['R', 'N', 'B'], ['N', 'N', 'B']]), b: () => pick([['q'], ['q'], ['q', 'n']]), stones: [4, 6], fixed: true, ok: r => r.lose > 0 || true},
  {id: 'labyrinth', name: 'Labyrinth', es: 'Laberinto', ch: 9, w: () => pick([['N', 'B'], ['R', 'N'], ['N', 'N']]), b: () => pick([['r', 'b'], ['n', 'b'], ['r', 'n']]), stones: [4, 6], ok: r => true},
  {id: 'endgame', name: 'Endgame', es: 'Final', ch: 9, w: () => pick([['R', 'B'], ['N', 'B'], ['R', 'N'], ['R']]), b: () => pick([['r', 'b'], ['q'], ['r', 'n']]), stones: [3, 5], fixed: true, ok: r => true},
  {id: 'red-queen', name: 'Red queen', es: 'Reina roja', ch: 9, w: () => pick([['R', 'N'], ['N', 'B'], ['Q', 'N'], ['R', 'B']]), b: () => pick([['r', 'b'], ['q', 'n'], ['q', 'b'], ['r', 'n']]), stones: [3, 5], fixed: true, ok: r => true},
];
export function pick(a) {return a[Math.random() * a.length | 0]}
// From the fourth chapter on, black's games get big fast: every puzzle's whole game is solved on the phone as it opens
// (table-worker.js), so it has to stay small. Stones keep it so, and they make better puzzles than loose pieces do.
for (const t of THEMES) if (t.ch >= 3 && t.b !== none && !t.fixed) t.stones = [Math.min(5, t.stones[0] + 2), Math.min(6, t.stones[1] + 2)];
