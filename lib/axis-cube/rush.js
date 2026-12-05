// Rush Mode's rules (eva01): the ladder of stages, the clock, and a run from its title card to TIME'S UP. Rules only:
// nothing here draws, makes a sound or keeps time by itself. The scene calls run.tick(dt) on every frame and tells
// the run what the player did (made the goal, quit); the run answers with events, which the scene hands on
// to the HUD (rush-ui.js) and to the chiptune (rush-sound.js).
//
// The game: a worn cube arrives that has lost the stickers of every face but a few, and the player makes the faces
// it still has. Made: +20 s, and the next one. There is no passing a stage (Marcos, 5 Dec: "No pass allowed."): it
// is made, or the clock runs out on it. The clock starts at 60 s, has no cap, and runs only while a stage is being
// played: while the next cube mixes itself and its goal is announced, it waits.
// At 10 s or less, HURRY UP; at 0, TIME'S UP. Twenty-six stages make a loop. Clearing the 26th beats Rush, and the
// run goes on into the next loop, harder, for as long as the clock lasts.
//
// Faces are the scene's: 0 +x blue, 1 -x green, 2 +y yellow, 3 -y white, 4 +z orange, 5 -z red. A face and the one
// opposite it differ only in the last bit, so the opposite of f is f ^ 1.

// The ladder, one loop of it: four laps, each with its goal and the cubes that arrive in it, in the app's own order
// of difficulty. Beside each cube, how mixed it arrives: 'full', or that many turns from made (the 2x2 and the 3x3
// always arrive fully mixed, the others part-done, so that they can be finished inside the clock).
// It is all in this one table because it is tuned by playing: move a cube, add one, change a number, here only.
//   faces  how many faces the worn cube keeps (6: whole)
//   say    what is announced while it mixes: laps 1 and 2 name the goal, laps 3 and 4 leave the player to see it
//   goal   the HUD's small label, which is always there
const LADDER = [
  { faces: 1, say: 'ONE FACE!',  goal: 'ONE FACE',    cubes: [['cube2', 'full'], ['cube3', 'full'], ['cube4', 5], ['axis', 4], ['puppet', 5], ['crazy', 4]] },
  { faces: 2, say: 'TWO FACES!', goal: 'TWO FACES',   cubes: [['cube2', 'full'], ['cube3', 'full'], ['cube4', 6], ['axis', 5], ['puppet', 6], ['crazy', 5]] },
  { faces: 3, say: 'THINK...',   goal: 'THREE FACES', cubes: [['cube2', 'full'], ['cube3', 'full'], ['cube4', 7], ['axis', 6], ['puppet', 7], ['crazy', 6]] },
  { faces: 6, say: 'THINK...',   goal: 'WHOLE CUBE',  cubes: [['cube2', 'full'], ['cube3', 'full'], ['cube4', 6], ['axis', 5], ['puppet', 6], ['ghost', 4], ['crazy', 5], ['sq1', 3]] },
];
const DEEPER = 2;                                        // turns added to every number above for each loop after the first
const SHAPED = ['ghost', 'sq1'];                         // these have no faces to lose: their goal is to be back in shape
const PRAISE = ['NICE!', 'GREAT!', 'AWESOME!', 'UNREAL!'];   // by streak: 1, 2, 3, then 4 and up

// The same table as one list: stage i of any loop is STAGES[i % 26].
const STAGES = LADDER.flatMap((l, k) => l.cubes.map(([cube, mix]) => ({ lap: k + 1, cube, mix, faces: l.faces, say: l.say, goal: l.goal })));

/** Seconds, but for `stages`: how many make a loop (26), counted from the table so that the two cannot disagree. */
export const RULES = { start: 60, clear: 20, hurry: 10, stages: STAGES.length };

/** The clock as the HUD shows it, on three digits. Rounded up, so that it reads 000 only when it is out. */
export const clockText = (t) => String(Math.max(0, Math.ceil(t) || 0)).padStart(3, '0');

// Which faces a worn cube keeps. The same goal comes in an easier form and a harder one: two opposite faces share no
// piece, so each is made without a thought for the other, while two faces that touch share the pieces along their
// edge, which have to be right for both at once.
//   one face     any
//   two faces    an opposite pair in the first loop, an adjacent pair from the second on
//   three faces  an opposite pair and one more (a band) in the first loop, three round one corner from the second on
//   whole        all six
const FACES = [0, 1, 2, 3, 4, 5], PAIRS = [], TRIOS = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { PAIRS.push([a, b]); for (let c = b + 1; c < 6; c++) TRIOS.push([a, b, c]); }
const facing = (set) => set.some((f) => set.includes(f ^ 1));   // two of them are opposite
const apart = (set) => !facing(set);
const KEEPS = {                                          // by faces kept: the first loop's sets, then the later loops'
  1: [FACES.map((f) => [f]), FACES.map((f) => [f])],
  2: [PAIRS.filter(facing), PAIRS.filter(apart)],        // the 3 opposite pairs, the 12 adjacent ones
  3: [TRIOS.filter(facing), TRIOS.filter(apart)],        // the 12 bands, the 8 corners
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
    i, n: i + 1, loop, lap: s.lap, cube: s.cube, faces: s.faces,
    keep: s.faces === 6 ? FACES.slice() : pick(KEEPS[s.faces][loop ? 1 : 0], rnd).slice(),
    shape: SHAPED.includes(s.cube),
    mix: s.mix === 'full' ? 'full' : s.mix + DEEPER * loop,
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
 *   'cleared'  made, and 20 s the richer. next(): the next stage arrives
 *   'over'     the clock ran out, or quit(). Nothing moves it from here
 * Every one of those calls returns whether it did anything. Called in a state it does not belong to, it does
 * nothing, says nothing and returns false: the scene's frames and the player's taps come in any order (the goal
 * made in the frame the clock runs out, a key tapped twice), and whichever comes first is the one that counts.
 *
 * What it says:
 *   { type: 'intro', stage }      a stage arrives (begin, next)
 *   { type: 'start', stage }      go: START!
 *   { type: 'hurry' }             a tick has found the clock at 10 s or less. Once each time it comes down there
 *   { type: 'calm' }              a stage cleared has lifted the clock back above 10 s (after the 'clear')
 *   { type: 'clear', stage, bonus, took, streak, praise, beat }   beat: this one was stage 26 of the first loop
 *   { type: 'timeup', result }    the clock is out, once. result: see result()
 *   { type: 'quit', result }      quit(), unless the run was already over
 *
 * To read, never to write: state, time (seconds left, a float), i, stage (stageAt(i), held), cleared, streak,
 * bestStreak, beaten, elapsed (seconds of play in all), hurry (true from 'hurry' to 'calm': the clock in red) and
 * log, which gets a line as each stage ends: { n, cube, faces, took (seconds of play on it), how: 'clear' | 'timeup' }.
 */
export function makeRun({ onEvent = () => {}, rnd = Math.random } = {}) {
  let state = 'title', time = RULES.start, i = 0, stage = stageAt(0, rnd);
  let cleared = 0, streak = 0, bestStreak = 0, beaten = false, elapsed = 0, hurry = false;
  let took = 0, reached = 0;                             // seconds of play on this stage; the last stage to arrive (its n)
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
    get hurry() { return hurry; }, get log() { return log; },

    begin() {
      if (state !== 'title') return false;
      tell(arrive());                                    // (stage 0 has been held since the run was made)
      return true;
    },
    go() {
      if (state !== 'intro') return false;
      state = 'play';
      tell({ type: 'start', stage });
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
      state = 'cleared'; time += RULES.clear; cleared += 1; streak += 1; bestStreak = Math.max(bestStreak, streak);
      if (beat) beaten = true;
      close('clear');
      const said = [{ type: 'clear', stage, bonus: RULES.clear, took, streak, praise: PRAISE[Math.min(streak, PRAISE.length) - 1], beat }];
      if (hurry && time > RULES.hurry) { hurry = false; said.push({ type: 'calm' }); }
      tell(...said);
      return true;
    },
    next() {
      if (state !== 'cleared') return false;
      tell(onward());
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
