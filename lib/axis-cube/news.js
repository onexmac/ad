// What's New (3.5.9; Marcos, 5 Dec: "highlight the biggest features in the changelog ... save them in code so you don't
// have to invent them from scratch"). The biggest things The Cubes has had, written once, each with the version it
// shipped in, newest first. The changelog keeps everything; this keeps only what a player coming back should hear of.
//
// Which ones a player gets (scene.js, the What's New card): on a version they haven't had it for, the ones since their
// last visit if that was within the last 0.5.0 (by the changelog's numbers: 3.5.9 against 3.0.9); away longer, back
// from before there was a What's New, or here for the first time (3.6.0; Marcos: "First-timers too"), the ones in the
// last 1.0.0.
//
// When a version brings something big, add its line at the top, in both languages, the title in capitals. Its look,
// if it has one, dresses the whole card while it is the newest on it ('candy': Rush's Candy Cane, scene.js), and its
// head, if it has one, is the card's title in place of WHAT'S NEW, a line each; and its sub, the line under it.
// A line that stops being true goes (4.0.0: the cube on the floor that "isn't ready to talk yet", 3.4.9, now Rush Mode).
export const NEWS = [
  {
    v: '4.7.0',
    cubo: true,   // Cubo beside it, in one bit, in the card's ink (Marcos, 17 Dec: "Can we try on what's new to make a pixel monochrome version of cubo?"); scene.js
    en: ['EASY MODE', 'Meet Cubo. Under Rush, a mode with no clock: all 30 stages, as slow as you like, and your time on its own top ten. Give up and he cries.'],
    es: ['MODO FÁCIL', 'Les presento a Cubo. Debajo de Rush, un modo sin reloj: los 30 niveles, a tu paso, y tu tiempo en su propio top 10. Si te rendís, llora.'],
  },
  {
    v: '4.6.0',   // its title as Marcos put it (8 Dec: "Update should say: playing in easy mode / jugando en modo fácil")
    en: ['PLAYING IN EASY MODE', 'Rush got kinder: every stage you make puts 30 seconds on the clock, 20 in the second loop and 10 from the third on. The points stay the same.'],
    es: ['JUGANDO EN MODO FÁCIL', 'Rush se ablandó: cada nivel que armés le pone 30 segundos al reloj, 20 en la segunda vuelta y 10 de la tercera en adelante. Los puntos siguen igual.'],
  },
  {
    v: '4.3.4',
    look: 'candy',   // the card in Rush's Candy Cane (Marcos, 7 Dec: "Since we are giving away two new cubes"); scene.js
    head: ['FELIZ', 'NAVIDAD'],
    sub: { en: 'We bring gifts.', es: 'Traemos regalos.' },   // under it, in place of the line over the list (Marcos, 7 Dec: "Subtitle text has to read: we bring gifts. Traemos regalos.")   // its title, a word a line, in both languages (Marcos, 7 Dec: "Instead of what's new have it say feliz Navidad (two lines)")
    en: ['MIRROR CUBE AND SKEWB', 'Two new puzzles before the 4x4: the Mirror Cube in chrome, solved by shape alone, and the Skewb, which turns on its corners. In Rush too, stages 6 to 10.'],
    es: ['MIRROR CUBE Y SKEWB', 'Dos rompecabezas nuevos antes del 4x4: el Mirror Cube en cromo, que se arma solo por la forma, y el Skewb, que gira por las esquinas. También en Rush, niveles 6 al 10.'],
  },
  {
    v: '4.1.9',
    en: ['RUSH TOP 10', 'Rush has its own top ten, for the whole world, in points: 20 a stage, 30 in the second loop, 40 in the third, and a share of the one the clock ran out on. Initials and everything.'],
    es: ['TOP 10 DE RUSH', 'Rush tiene su propio top 10, para todo el mundo, en puntos: 20 por nivel, 30 en la segunda vuelta, 40 en la tercera, y una parte del nivel en que se acabó el reloj. Con iniciales y todo.'],
  },
  {
    v: '4.0.0',
    en: ['RUSH MODE', 'The worn cube on the floor is ready to talk. Pick it up: 60 seconds on the clock, a ladder of worn cubes, +30 for every one you make.'],
    es: ['MODO RUSH', 'El cubo gastado del piso ya habla. Alzalo: 60 segundos en el reloj, una escalera de cubos gastados, +30 por cada uno que armés.'],
  },
  {
    v: '3.5.5',
    en: ['SUPER PRO 2X DOTS', 'Two grids of dots, two faces at a time, and the front face answers a slide. In Controls, for the speedrunners.'],
    es: ['SUPER PRO 2X DOTS', 'Dos rejillas de puntos, dos caras a la vez, y la de enfrente también gira. En Controles, para los speedrunners.'],
  },
  {
    v: '3.5.0',
    en: ['LOS CUBOS EN ESPAÑOL', 'The whole app in the Spanish of Costa Rica, with vos. MI HABLO ESPANHOL, in Controls, switches it on the spot.'],
    es: ['LOS CUBOS EN ESPAÑOL', 'Toda la app en español de acá, con vos. Ya lo encontraste: MI HABLO ESPANHOL, en Controles, la cambia ahí mismo.'],
  },
  {
    v: '3.4.4',
    en: ['THE ICM', 'The iCube retired. The new computer is from International Cube Machines: beige, two floppy drives, and every high score moved over.'],
    es: ['LA ICM', 'La iCube se jubiló. La computadora nueva es de International Cube Machines: beige, dos disqueteras, y todos los récords se mudaron con ella.'],
  },
  {
    v: '3.3.1',
    en: ['DISABLE ROLL', 'For thumbs that stray right of the line: with it on, every slide up or down just tips the cube. In Controls.'],
    es: ['SIN RODAR', 'Para pulgares que se van a la derecha de la línea: encendido, todo deslizar arriba o abajo solo inclina el cubo. En Controles.'],
  },
  {
    v: '3.0.0',
    en: ['THE REMIX', 'Keep holding a mixed cube past the solve and it mixes itself again, with a show: lightning, a burst and a cloud of smoke.'],
    es: ['EL REMIX', 'Seguí sosteniendo un cubo revuelto después de que se resuelve y se revuelve otra vez, con show: rayos, un estallido y una nube de humo.'],
  },
  {
    v: '3.0.0',
    en: ['HOW TO PLAY', 'A little manual in the Cube OS menu, with a gloved hand that shows you every move.'],
    es: ['CÓMO JUGAR', 'Un manualito en el menú de Cube OS, con una mano enguantada que te enseña cada movimiento.'],
  },
  {
    v: '2.6.5',
    en: ['THE BEE', 'Something went wrong? With a cube in hand, hold the bee for two seconds and tell us.'],
    es: ['LA ABEJA', '¿Algo salió mal? Con un cubo en la mano, sostené la abeja dos segundos y nos contás.'],
  },
];

// a version as one number on the changelog's odometer: 3.5.9 is 359 (the second and third numbers are single digits;
// the versions before 1.0.0 went past 9 and are older than any window here)
const at = (v) => { const [a, b, c] = String(v).split('.').map((n) => parseInt(n, 10) || 0); return a * 100 + Math.min(9, b) * 10 + Math.min(9, c); };

/** What's New for a player on version `now` whose last What's New was on `last` ('' if none yet: a first visit, or
 *  back from before there was one): the lines to show (none, and nothing is shown), and since which version they run. */
export function newsFor(now, last) {
  if (!now) return { items: [], since: '' };
  const n = at(now), l = last ? at(last) : -1;
  if (last && l >= n) return { items: [], since: '' };
  const from = l >= 0 && l >= n - 50 ? l : n - 100;     // within the last 0.5.0: since then; else the last 1.0.0
  return { items: NEWS.filter((e) => at(e.v) > from && at(e.v) <= n), since: from === l ? last : '' };
}
