// Rush Mode's rules (eva01): the ladder of stages, the clock, and a run from its title card to TIME'S UP. Rules only:
// nothing here draws, makes a sound or keeps time by itself. The scene calls run.tick(dt) on every frame and tells
// the run what the player did (made the goal, quit); the run answers with events, which the scene hands on
// to the HUD (rush-ui.js) and to the chiptune (rush-sound.js).
//
// The game: a worn cube arrives that has lost the stickers of every face but a few, and the player makes the faces
// it still has, or a last face to finish. Made: the next one, and +20 s paid into the clock as it starts (Marcos, 5 Dec: "It
// should pop almost when the mixed up is done and then go into the clock as everything starts"); +10 s a stage in the
// second loop, +5 in the third, +1 from the fourth on (6 Dec: "after we loop, we go again but now after each stage
// player only gets 10s, if the are able to do the loop again then is 5. Then 1"). There is no passing a stage (Marcos, 5 Dec: "No pass allowed."): it
// is made, or the clock runs out on it. The clock starts at 60 s, has no cap, and runs only while a stage is being
// played: while the next cube mixes itself and its goal is announced, it waits.
// At 10 s or less, HURRY UP; at 0, TIME'S UP. Nineteen stages make a loop. Clearing the 19th beats Rush, and the
// run goes on into the next loop, harder and paying less, for as long as the clock lasts.
//
// Faces are the scene's: 0 +x blue, 1 -x green, 2 +y yellow, 3 -y white, 4 +z orange, 5 -z red. A face and the one
// opposite it differ only in the last bit, so the opposite of f is f ^ 1.

// The ladder, one loop of it, stage by stage, in Marcos's own order (5 Dec: "Let's just use the 2x2, 3x3, (1 face, 2
// faces, then later stages are finish the cube (one face pending), then one face 4x4, then 2x2 full, then the 3x3
// complete, then 1 axis, then one face of the crazy, then 2 of 4x4, then 2 of axis, then crazy, then finish the last
// face of 4x4, then of axis, then finish crazy, then complete 4x4, complete axis, then complete crazy, then whole
// ghost, whole puppet, and last 1 square"), and the Beat Beat stages put in it the same day ("The beat beat mode has
// to go before the crazy face pops, it's a 2x2, and a 3x3 ... Then the first crazy face, then goes beat beat 4x4, then
// beat axis, and then back to the list you had"), and with no whole cube in it since 6 Dec ("Let's remove all the
// complete cube challenges, from rush mode": the 2x2's and 3x3's, the 4x4's, the axis's and the crazy's, and the
// ghost, the puppet and the square, which came only whole). The goals, each cube climbing them:
//   1      one face (the worn cube keeps the stickers of one face only)
//   2      two faces
//   beat   Beat Beat: two faces that touch, both of one colour, lit by turns on the music's beat, one dark as the other
//          lights ("you have to figure out how to make two faces that change every second into each other"); made
//          when both their sides are all colour, whichever sticker went where (the scene lights them and checks it)
//   last   the last face: the cube whole and made but for its top layer, mixed by a few last-layer algorithms; the
//          goal is the whole cube (the scene lays the mix: mix 'last')
//   6      the whole cube, from a mix
// Beside each, how mixed it arrives: 'full', or that many turns from made (the 2x2 and the 3x3 always arrive fully
// mixed, the others part-done, so that they can be finished inside the clock).
// Between them, the HUD's colours (Marcos, 5 Dec: "make it blue the UI around halfway when the beat beat mode starts,
// and when we are in the later stages electric yellow even with sparks"): green to start, 'blue' from the marker on,
// 'volt' from its own, 'fire' from its own, and 'chrome' for the last (Marcos, 6 Dec: "16-20 ui is electric yellow;
// 21 -25 fire; 26 to end shiny silver glow", over an 80s chrome GAME OVER; the sections as they came out once the whole
// cubes left: the Beat Beat five blue, the two-face trio volt, the last faces of the 4x4 and the axis fire, the
// crazy's chrome to end the loop). Every second loop wears another set (ALT below). And the tunes (rush-sound.js), by
// markers of their own: 'main' the first song, 'deep' the Beat Beat one, 'final' its remix, faster, for the stages that end something
// (the same day: "Stage 16 should revert back to the first song", then "a mix of the underground song but more
// tempo, gotta sound like last stage, so 15 will have it, 20 as well, and after 25 that's the song that sounds").
// It is all in this one list because it is tuned by playing: move a stage, add one, move a marker, change a number,
// here only.
const LADDER = [
  ['cube2', 1, 'full'], ['cube3', 1, 'full'],
  ['cube2', 2, 'full'], ['cube3', 2, 'full'],
  ['cube2', 'last'], ['cube3', 'last'],
  ['cube4', 1, 5],
  ['axis', 1, 4],                                         // 8
  'blue', 'deep',
  ['cube2', 'beat', 'full'], ['cube3', 'beat', 'full'],   // 9, 10
  ['crazy', 1, 4],
  ['cube4', 'beat', 5],
  'final',
  ['axis', 'beat', 4],                                    // 13
  'volt', 'main',
  ['cube4', 2, 6], ['axis', 2, 5], ['crazy', 2, 5],       // 14
  'fire',
  ['cube4', 'last'],                                      // 17
  'final',
  ['axis', 'last'],                                       // 18
  'chrome',
  ['crazy', 'last'],                                      // 19
];
// By goal. faces: how many faces the worn cube keeps (6: all). say: what is announced while it mixes: one and two
// faces name the goal, the last face and the whole cube leave the player to see it. goal: the HUD's small label,
// which is always there.
const GOALS = {
  1:    { faces: 1, say: 'ONE FACE!',  goal: 'ONE FACE' },
  2:    { faces: 2, say: 'TWO FACES!', goal: 'TWO FACES' },
  beat: { faces: 2, say: 'BEAT BEAT!', goal: 'TWO FACES', beat: true },
  last: { faces: 6, say: 'THINK...',   goal: 'LAST FACE' },
  6:    { faces: 6, say: 'THINK...',   goal: 'WHOLE CUBE' },
};
const DEEPER = 2;                                        // turns added to every number above for each loop after the first
const SHAPED = ['ghost', 'sq1'];                         // these have no faces to lose: their goal is to be back in shape
const PRAISE = ['NICE!', 'GREAT!', 'AWESOME!', 'UNREAL!'];   // by streak: 1, 2, 3, then 4 and up

// The list as stages: stage i of any loop is STAGES[i % 19], in the colours of the last colour marker before it, to
// the tune of the last tune marker.
const STAGES = [], TUNES = ['main', 'deep', 'final'];
{
  let phase = 'green', tune = 'main';
  for (const row of LADDER) {
    if (typeof row === 'string') { if (TUNES.includes(row)) tune = row; else phase = row; continue; }
    const [cube, g, mix] = row; STAGES.push({ cube, mix: g === 'last' ? 'last' : mix, beat: false, ...GOALS[g], phase, tune });
  }
}

/** Seconds, but for `stages`: how many make a loop (19), counted from the table so that the two cannot disagree.
 *  clear: what a stage made pays in the first loop; clearFor(loop) for any loop. */
export const RULES = { start: 60, clear: 20, hurry: 10, stages: STAGES.length };
const CLEARS = [20, 10, 5, 1];                           // by loop: 20, 10, 5, then 1 for as long as the run lasts
/** The seconds a stage made pays, by its loop (0 the first). */
export const clearFor = (loop) => CLEARS[Math.min(Math.max(0, Math.floor(+loop) || 0), CLEARS.length - 1)];
// The other set of colours, for the second loop and every other one after it (Marcos, 6 Dec: "the ui has the same
// loop, only that we mixed up the colored of the stages with new ones, the one where it starts can go orange, the blue
// section goes deep purple, the lighting goes blue, silver goes gold, then loops back to the og set, and for the 1s
// back to the orange, deep purple..."). The fire keeps its own: he named none for it.
const ALT = { green: 'orange', blue: 'purple', volt: 'bolt', fire: 'fire', chrome: 'gilt' };

/** The clock as the HUD shows it, on three digits. Rounded up, so that it reads 000 only when it is out. */
export const clockText = (t) => String(Math.max(0, Math.ceil(t) || 0)).padStart(3, '0');

// Which faces a worn cube keeps. The same goal comes in an easier form and a harder one: two opposite faces share no
// piece, so each is made without a thought for the other, while two faces that touch share the pieces along their
// edge, which have to be right for both at once.
//   one face     any
//   two faces    an opposite pair in the first loop, an adjacent pair from the second on
//   Beat Beat    an adjacent pair, always: both in sight at once, to be seen lighting by turns
//   last face, whole   all six
const FACES = [0, 1, 2, 3, 4, 5], PAIRS = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) PAIRS.push([a, b]);
const facing = (set) => set.some((f) => set.includes(f ^ 1));   // two of them are opposite
const apart = (set) => !facing(set);
const KEEPS = {                                          // by faces kept: the first loop's sets, then the later loops'
  1: [FACES.map((f) => [f]), FACES.map((f) => [f])],
  2: [PAIRS.filter(facing), PAIRS.filter(apart)],        // the 3 opposite pairs, the 12 adjacent ones
};
// One of a list, by rnd. Whatever rnd gives (1, or something that is no number), the answer is still in the list.
const pick = (list, rnd) => list[Math.min(list.length - 1, Math.max(0, Math.floor(rnd() * list.length))) || 0];

/**
 * Stage i (0-based, endless): the cube that arrives, what is left of it and what is asked.
 * The faces it keeps (`keep`, in rising order) are chosen with rnd, a function that returns 0..1, so call this once
 * per stage and hold on to the result. It is pure given rnd: the same numbers give the same stage. rnd is asked
 * once, and not at all for a whole cube.
 */
export function stageAt(i, rnd = Math.random) {
  i = Number.isFinite(+i) ? Math.max(0, Math.floor(+i)) : 0;
  const N = STAGES.length, loop = Math.floor(i / N), at = i % N, s = STAGES[at], last = at === N - 1;
  return {
    i, n: i + 1, loop, cube: s.cube, faces: s.faces,
    keep: s.faces === 6 ? FACES.slice() : pick(KEEPS[s.faces][loop || s.beat ? 1 : 0], rnd).slice(),
    beat: s.beat, phase: loop % 2 ? ALT[s.phase] : s.phase, tune: s.tune,
    shape: SHAPED.includes(s.cube),
    mix: s.mix === 'full' || s.mix === 'last' ? s.mix : s.mix + DEEPER * loop,
    say: s.say, goal: s.goal, last,
  };
}

/**
 * A run of Rush, from its title card to its end. One run is one game: for another, make another.
 * onEvent hears what happens, in the order it happens. rnd (0..1) chooses the faces each cube keeps.
 *
 * Where the run is (run.state), and what moves it on:
 *   'title'    the title card. begin(): the first stage arrives
 *   'intro'    a cube is mixing itself and its goal is being announced, the clock waiting. go(): the mix is over
 *   'play'     the clock runs, by tick(dt) on every frame. made(): the goal is met
 *   'cleared'  made, and 20 s owed: the clock is paid them at the next go(). next(): the next stage arrives
 *   'over'     the clock ran out, or quit(). Nothing moves it from here
 * Every one of those calls returns whether it did anything. Called in a state it does not belong to, it does
 * nothing, says nothing and returns false: the scene's frames and the player's taps come in any order (the goal
 * made in the frame the clock runs out, a key tapped twice), and whichever comes first is the one that counts.
 *
 * What it says:
 *   { type: 'intro', stage }      a stage arrives (begin, next)
 *   { type: 'start', stage, bonus }   go: START!, and the seconds the stage before it earned, paid into the clock now
 *                                 (0 for the first stage, or one the cheat went to)
 *   { type: 'hurry' }             a tick has found the clock at 10 s or less. Once each time it comes down there
 *   { type: 'calm' }              a bonus paid has lifted the clock back above 10 s (after the 'start')
 *   { type: 'clear', stage, bonus, took, streak, praise, beat }   bonus: the seconds earned, owed until the next
 *                                 START. beat: this one was the last stage of the first loop
 *   { type: 'timeup', result }    the clock is out, once. result: see result()
 *   { type: 'quit', result }      quit(), unless the run was already over
 *
 * To read, never to write: state, time (seconds left, a float, not counting what is owed), owed (seconds earned and
 * not yet paid: from a stage made to the next START), i, stage (stageAt(i), held), cleared, streak,
 * bestStreak, beaten, elapsed (seconds of play in all), hurry (true from 'hurry' to 'calm': the clock in red) and
 * log, which gets a line as each stage ends: { n, cube, faces, took (seconds of play on it), how: 'clear' | 'timeup' }.
 */
export function makeRun({ onEvent = () => {}, rnd = Math.random } = {}) {
  let state = 'title', time = RULES.start, i = 0, stage = stageAt(0, rnd);
  let cleared = 0, streak = 0, bestStreak = 0, beaten = false, elapsed = 0, hurry = false;
  let took = 0, reached = 0, owed = 0;                             // seconds of play on this stage; the last stage to arrive (its n)
  const log = [];

  // A listener may call the run back (next() on hearing 'clear', say). What that call has to say waits its turn
  // behind what is already waiting, so nothing is heard out of order. And a listener that throws does not take the
  // events behind it down with it: they are still told, and then its error goes on up to whoever called.
  const waiting = [];
  let telling = false;
  const tell = (...events) => {
    waiting.push(...events);
    if (telling) return;
    telling = true;
    let failed = null;
    while (waiting.length) { try { onEvent(waiting.shift()); } catch (err) { failed = failed || [err]; } }
    telling = false;
    if (failed) throw failed[0];
  };

  const result = () => ({ cleared, bestStreak, reached, beaten, elapsed, log: log.map((line) => ({ ...line })) });
  const close = (how) => { log.push({ n: stage.n, cube: stage.cube, faces: stage.faces, took, how }); };
  const arrive = () => { state = 'intro'; took = 0; reached = stage.n; return { type: 'intro', stage }; };
  const onward = () => { i += 1; stage = stageAt(i, rnd); return arrive(); };

  // In every call below the run is put right first and only then told about, so a listener always finds it settled.
  return {
    get state() { return state; }, get time() { return time; }, get i() { return i; }, get stage() { return stage; },
    get cleared() { return cleared; }, get streak() { return streak; },
    get bestStreak() { return bestStreak; }, get beaten() { return beaten; }, get elapsed() { return elapsed; },
    get hurry() { return hurry; }, get log() { return log; }, get owed() { return owed; },

    begin() {
      if (state !== 'title') return false;
      tell(arrive());                                    // (stage 0 has been held since the run was made)
      return true;
    },
    go() {
      if (state !== 'intro') return false;
      state = 'play';
      const bonus = owed; time += owed; owed = 0;        // what the stage before earned goes into the clock as this one starts
      const said = [{ type: 'start', stage, bonus }];
      if (hurry && time > RULES.hurry) { hurry = false; said.push({ type: 'calm' }); }
      tell(...said);
      return true;
    },
    tick(dt) {
      if (state !== 'play' || !(dt > 0)) return false;
      const step = Math.min(dt, time);                   // a long frame at the very end counts only what was left
      time -= step; took += step; elapsed += step;
      if (time <= 0) {
        time = 0; close('timeup'); state = 'over';       // 'over' before it is told: no later tick can say it again
        tell({ type: 'timeup', result: result() });
      } else if (!hurry && time <= RULES.hurry) {
        hurry = true;
        tell({ type: 'hurry' });
      }
      return true;
    },
    made() {
      if (state !== 'play') return false;
      const beat = stage.last && stage.loop === 0;
      state = 'cleared'; owed = clearFor(stage.loop); cleared += 1; streak += 1; bestStreak = Math.max(bestStreak, streak);
      if (beat) beaten = true;
      close('clear');
      tell({ type: 'clear', stage, bonus: owed, took, streak, praise: PRAISE[Math.min(streak, PRAISE.length) - 1], beat });
      return true;
    },
    next() {
      if (state !== 'cleared') return false;
      tell(onward());
      return true;
    },
    /** A bench's (eva02's cheat, going back a stage): from a stage being played, straight to stage j (0-based),
     *  forward or back. The stage left is neither made nor lost: no line in the log, no bonus, the clock as it was.
     *  Says 'intro'. */
    goto(j) {
      j = Number.isFinite(+j) ? Math.floor(+j) : -1;
      if (state !== 'play' || j < 0 || j === i) return false;
      i = j; stage = stageAt(i, rnd);
      tell(arrive());
      return true;
    },
    quit() {
      if (state === 'over') return false;                // already told, as 'timeup' or as 'quit'
      state = 'over';                                    // the stage left unfinished gets no line in the log
      tell({ type: 'quit', result: result() });
      return true;
    },
    /** How the run stands: { cleared, bestStreak, reached (n of the last stage to arrive), beaten, elapsed, log }. A copy. */
    result,
  };
}
