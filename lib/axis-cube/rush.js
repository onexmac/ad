// Rush Mode's rules (eva01): the ladder of stages, the clock, and a run from its title card to TIME'S UP. Rules only:
// nothing here draws, makes a sound or keeps time by itself. The scene calls run.tick(dt) on every frame and tells
// the run what the player did (made the goal, quit); the run answers with events, which the scene hands on
// to the HUD (rush-ui.js) and to the chiptune (rush-sound.js).
//
// The game: a worn cube arrives that has lost the stickers of every face but a few, and the player makes the faces
// it still has, or a last face to finish. Made: the next one, and +30 s (Easy Mode, 4.6.0) paid into the clock as it starts (Marcos, 5 Dec: "It
// should pop almost when the mixed up is done and then go into the clock as everything starts"); +20 s a stage in the
// second loop, +10 from the third on (8 Dec, Easy Mode; till then +20, +10, +5, then +1: 6 Dec, "after we loop, we go
// again but now after each stage player only gets 10s, if the are able to do the loop again then is 5. Then 1"). There is no passing a stage (Marcos, 5 Dec: "No pass allowed."): it
// is made, or the clock runs out on it. The clock starts at 60 s, has no cap, and runs only while a stage is being
// played: while the next cube mixes itself and its goal is announced, it waits.
// At 10 s or less, HURRY UP; at 0, TIME'S UP. Thirty stages make a loop: twenty-five, the 25th a final stage, and five
// of Candy Cane after them as a bonus. Clearing the 30th (the 25th till 4.2.1) is not the end (Marcos, 6 Dec: "After we finish the 25 it
// cannot say you beat rush; let's try: advance re-roll!"): the run rolls on into the next loop, harder and paying less,
// for as long as the clock lasts. The run can be paused, and it is kept while the player is away (snapshot below).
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
// Between them, the HUD's colours and the tunes, by markers, every change on a five (Marcos, 6 Dec: "the music and ui
// changes come in 5s, so fix the arrangement of the cubes so that is true. The beat beat has to start with the beat
// beat of the 2x2"): green and the first song for 1-5; blue and 'deep', the Beat Beat tune, for the Beat Beat five,
// 6-10 (5 Dec: "make it blue the UI around halfway when the beat beat mode starts"); 'volt', electric yellow, and the
// first song back for 11-15 ("Stage 16 should revert back to the first song" when the blue ran to 15); 'fire' for
// 16-19; and the 20th, the crazy's Beat Beat, a final stage in 'gilt', shining gold, on the Beat Beat tune's remix
// (6 Dec: "have beat beat crazy be the 20th and use the golden ui on the 20th with the best beat music (so it feels
// like a final stage, and candy cane like bonus)"). Then 'candy', red and white stripes, for the Candy Cane five, 21-25,
// on the Beat Beat tune, whose beat their colours swap on. 'final', the remix, faster, plays the stage that ends each
// five from the Beat Beat on: 10, 15, 20 and 25 ("a mix of the underground song but more tempo, gotta sound like last
// stage, so 15 will have it, 20 as well"). Every second loop wears another set of colours (ALT below).
// The Mirror Cube's and the Skewb's five (4.2.1; Marcos, 7 Dec: "Add the Mirror Cube and the Skewb before the 4x4,
// and include them in Rush Mode as well"): 6-10, after the first five and before the Beat Beat five, so both come
// before the 4×4 does, here as on the ottoman. They play in the first five's green, to its song, and everything
// after them is five stages further on than the numbers in these notes, which are the ones Marcos gave: the Beat
// Beat five is 11-15, volt 16-20, fire 21-24, the gold final 25, and the Candy Cane five 26-30. Both come part-done,
// being new to the hands (a Skewb turns on its corners). The Mirror Cube's colour is its chrome, all one, so its faces
// are its shape: one face is one side flat, its chrome stickers all on one side (as a colour's are), and its last
// face is the cube back in shape but for its top layer.
// The twenty (6 Dec: "We need to add one more before 20 so crazy is the last of the 20"): the list as it was, the Beat
// Beat five moved up to open at the 6th, and the crazy's own Beat Beat, the one cube that had none, at the 20th. Every
// cube comes four times: one face, two, Beat Beat, the last face. The Candy Cane five (6 Dec: "We could go candy cane on
// 2x2, 3x3, then harder candy canes, then after the second 3x3, axis, and last crazy candy cane"): see GOALS.
// It is all in this one list because it is tuned by playing: move a stage, add one, move a marker, change a number,
// here only.
const LADDER = [
  ['cube2', 1, 'full'], ['cube3', 1, 'full'],
  ['cube2', 2, 'full'], ['cube3', 2, 'full'],
  ['cube2', 'last'],                                      // 1-5
  ['skewb', 1, 3], ['mirror', 1, 3],
  ['skewb', 2, 4], ['mirror', 2, 4],
  ['mirror', 'last'],                                     // 6-10, the Mirror Cube's and the Skewb's (4.2.1)
  'blue', 'deep',
  ['cube2', 'beat', 'full'], ['cube3', 'beat', 'full'],
  ['crazy', 1, 4],
  ['cube4', 'beat', 5],
  'final',
  ['axis', 'beat', 4],                                    // 6-10
  'volt', 'main',
  ['cube3', 'last'],
  ['cube4', 1, 5], ['axis', 1, 4],
  ['cube4', 2, 6],
  'final',
  ['axis', 2, 5],                                         // 11-15
  'fire', 'main',
  ['crazy', 2, 5],
  ['cube4', 'last'], ['axis', 'last'], ['crazy', 'last'],
  'gilt', 'final',
  ['crazy', 'beat', 5],                                   // 16-20
  'candy', 'deep',
  ['cube2', 'candy', 'full'], ['cube3', 'candy', 'full'],
  ['cube3', 'cane', 6],
  ['axis', 'cane', 4],
  'final',
  ['crazy', 'cane', 5],                                   // 21-25
];
// By goal. faces: how many faces the worn cube keeps (6: all). say: what is announced while it mixes: one and two
// faces name the goal, the last face and the whole cube leave the player to see it. goal: the HUD's small label,
// which is always there.
// Candy Cane (Marcos, 6 Dec: "My idea was for the red and white to swap each other one is white one turn the next is
// red and the others the opposite, except for in peeled face"): the faces it keeps are red and white, and on the beat
// they swap, one face's stickers going white as the other's go red; the faces it has lost stay bare. Made as any faces
// are, each kept face's stickers all on one side, though no colour stays with a face long enough to follow it. The
// harder one, 'cane', keeps three faces round a corner, the two outer ones on the same beat, so that those two are told
// apart by nothing at all: they are made when their stickers cover two sides, whichever went where (as Beat Beat's).
const GOALS = {
  1:    { faces: 1, say: 'ONE FACE!',  goal: 'ONE FACE' },
  2:    { faces: 2, say: 'TWO FACES!', goal: 'TWO FACES' },
  beat: { faces: 2, say: 'BEAT BEAT!', goal: 'TWO FACES', beat: true },
  candy: { faces: 2, say: 'CANDY CANE!', goal: 'TWO FACES', candy: true },
  cane: { faces: 3, say: 'CANDY CANE!', goal: 'THREE FACES', candy: true },
  last: { faces: 6, say: 'THINK...',   goal: 'LAST FACE' },
  6:    { faces: 6, say: 'THINK...',   goal: 'WHOLE CUBE' },
};
const DEEPER = 2;                                        // turns added to every number above for each loop after the first
const SHAPED = ['ghost', 'sq1'];                         // these have no faces to lose: their goal is to be back in shape
const PRAISE = ['NICE!', 'GREAT!', 'AWESOME!', 'UNREAL!'];   // by streak: 1, 2, 3, then 4 and up

// The list as stages: stage i of any loop is STAGES[i % 25], in the colours of the last colour marker before it, to
// the tune of the last tune marker.
const STAGES = [], TUNES = ['main', 'deep', 'final'];
{
  let phase = 'green', tune = 'main';
  for (const row of LADDER) {
    if (typeof row === 'string') { if (TUNES.includes(row)) tune = row; else phase = row; continue; }
    const [cube, g, mix] = row; STAGES.push({ cube, mix: g === 'last' ? 'last' : mix, beat: false, candy: false, ...GOALS[g], phase, tune });
  }
}

/** Seconds, but for `stages`: how many make a loop (25), counted from the table so that the two cannot disagree.
 *  clear: what a stage made pays in the first loop; clearFor(loop) for any loop. */
export const RULES = { start: 60, clear: 30, hurry: 10, stages: STAGES.length };
// Easy Mode (4.6.0; Marcos, 8 Dec: "Let's call the update playing in easy mode. Rush mode keep the scoring logic. But
// let's add 30s after each stage, second loop 20, third 10s"): by loop 30, 20, then 10 for as long as the run lasts
// (till 4.6.0: 20, 10, 5, then 1). Only the clock: the points stay as they were (pointsFor).
const CLEARS = [30, 20, 10];
/** The seconds a stage made pays, by its loop (0 the first). */
export const clearFor = (loop) => CLEARS[Math.min(Math.max(0, Math.floor(+loop) || 0), CLEARS.length - 1)];
// The score (Marcos, 7 Dec: "Rush mode has to have global top 10, only difference it doesn't count seconds. Each
// second the player accumulates becomes a point (the first free seconds doesn't count); we don't add 10 on second
// loop, we actually add 30 (20+10) per stage, when we are in the next loop it is 40"): points, not time. A stage made
// is worth the 20 the first loop pays and 10 more for each loop after it, 20, 30, 40, 50 and on, while the clock is
// paid less and less (clearFor); the 60 the clock starts with are worth nothing. And the stage the clock ran out on
// is worth its share of that ("If you can in app count how close it was to finishing the last stage ... 75% it's 15
// points"): how near it came, 0 to 1, in steps the scene counts on the cube, times what it would have paid, rounded
// down, so that only a stage made is ever worth all of it.
/** The points a stage made is worth, by its loop (0 the first): 20, then 10 more a loop. */
export const pointsFor = (loop) => 20 + 10 * Math.max(0, Math.floor(+loop) || 0);
/** The points of a stage left unmade, `near` (0 to 1) of the way there, in loop `loop`. */
export const partialFor = (near, loop) => {
  const n = Number.isFinite(+near) ? Math.min(1, Math.max(0, +near)) : 0, all = pointsFor(loop);
  return Math.min(all - 1, Math.floor(n * all + 1e-9));
};
// The other set of colours, for the second loop and every other one after it (Marcos, 6 Dec: "the ui has the same
// loop, only that we mixed up the colored of the stages with new ones, the one where it starts can go orange, the blue
// section goes deep purple, the lighting goes blue, silver goes gold, then loops back to the og set, and for the 1s
// back to the orange, deep purple..."). The fire keeps its own: he named none for it. Since the 20th went gold, the
// other set's 20th is the silver; and the candy's is mint, green and white.
const ALT = { green: 'orange', blue: 'purple', volt: 'bolt', fire: 'fire', chrome: 'gilt', gilt: 'chrome', candy: 'mint' };

/** The clock as the HUD shows it, on three digits. Rounded up, so that it reads 000 only when it is out. */
export const clockText = (t) => String(Math.max(0, Math.ceil(t) || 0)).padStart(3, '0');
/** Easy Mode's clock (eva01; Marcos, 17 Dec), which counts up: minutes and seconds, 0:42, 12:07, and hours past
 *  the hour, 1:02:03. Rounded down, as a stopwatch reads. */
export const upText = (t) => {
  const s = Math.max(0, Math.floor(+t || 0)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (v) => String(v).padStart(2, '0');
  return (h ? h + ':' + two(m) : String(m)) + ':' + two(s % 60);
};
/** Easy Mode's stages: one loop of the ladder, all thirty. */
export const EASY_STAGES = () => STAGES.length;

// Which faces a worn cube keeps. Any two faces it keeps touch, never two opposite ones (Marcos, 7 Dec: "if they are
// opposites you are almost force to almost make the whole cube"): two opposite faces need every piece of both outer
// layers home, most of a small cube; two that touch are a corner of it, built out from one shared edge.
//   one face     any
//   two faces    an adjacent pair (Beat Beat: both in sight at once, to be seen lighting by turns)
//   Candy Cane   an adjacent pair, or three faces round a corner (the cane)
//   last face, whole   all six
const FACES = [0, 1, 2, 3, 4, 5], PAIRS = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) PAIRS.push([a, b]);
const facing = (set) => set.some((f) => set.includes(f ^ 1));   // two of them are opposite
const CORNERS = [];                                      // three faces round a corner, in rising order (the cane's second on a beat of its own)
for (const x of [0, 1]) for (const y of [2, 3]) for (const z of [4, 5]) CORNERS.push([x, y, z]);
const KEEPS = {                                          // by faces kept, the same in every loop
  1: FACES.map((f) => [f]),
  2: PAIRS.filter((p) => !facing(p)),                    // the 12 adjacent pairs
  3: CORNERS,                                            // the 8 corners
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
    keep: s.faces === 6 ? FACES.slice() : pick(KEEPS[s.faces], rnd).slice(),
    beat: s.beat, candy: s.candy, phase: loop % 2 ? ALT[s.phase] : s.phase, tune: s.tune,
    shape: SHAPED.includes(s.cube),
    mix: s.mix === 'full' || s.mix === 'last' ? s.mix : s.mix + DEEPER * loop,
    say: s.say, goal: s.goal, last,
  };
}

/**
 * A run of Rush, from its title card to its end. One run is one game: for another, make another.
 * onEvent hears what happens, in the order it happens. rnd (0..1) chooses the faces each cube keeps. near(stage):
 * how near the stage in play is to made, 0 to 1, asked once as the run ends on it (TIME'S UP, or quit), for its share
 * of the points (partialFor).
 *
 * Where the run is (run.state), and what moves it on:
 *   'title'    the title card. begin(): the first stage arrives
 *   'intro'    a cube is mixing itself and its goal is being announced, the clock waiting. go(): the mix is over
 *   'play'     the clock runs, by tick(dt) on every frame. made(): the goal is met
 *   'cleared'  made, and its seconds owed (clearFor): the clock is paid them at the next go(). next(): the next stage arrives
 *   'paused'   pause() from 'play': the clock stopped until resume(). A run made from a snapshot starts here, its
 *              cube not yet in hand: its resume() brings the stage again ('intro'), and go() starts it where it was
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
 *   { type: 'clear', stage, bonus, points, score, took, streak, praise, beat, reroll }   bonus: the seconds earned,
 *                                 owed until the next START. points: what the stage was worth (pointsFor), score: the
 *                                 run's points now. reroll: this one was the last of its loop, and the next loop comes
 *                                 (ADVANCE RE-ROLL!). beat: the last of the first loop
 *   { type: 'pause' }, { type: 'resume' }   pause(), and resume() of a run paused in play
 *   { type: 'timeup', result }    the clock is out, once. result: see result()
 *   { type: 'quit', result }      quit(), unless the run was already over
 *
 * To read, never to write: state, time (seconds left, a float, not counting what is owed), owed (seconds earned and
 * not yet paid: from a stage made to the next START), i, stage (stageAt(i), held), cleared, streak,
 * bestStreak, beaten, elapsed (seconds of play in all), hurry (true from 'hurry' to 'calm': the clock in red) and
 * log, which gets a line as each stage ends: { n, cube, faces, took (seconds of play on it), how: 'clear' | 'timeup' }.
 */
// Easy Mode (eva01; Marcos, 17 Dec: "Easy mode is like rush mode but with no time limit. The goal is to see how much
// time a user takes to finish them all"): the same ladder, one loop of it, and no clock running out. `easy`: time
// counts up from 0 while a stage is played, nothing is paid for a stage made, nothing hurries; the thirtieth made, the
// run is done (finish(), saying 'done'). Its board ranks how far a run got, then how little time it took (scene.js).
export function makeRun({ onEvent = () => {}, rnd = Math.random, from = null, near = () => 0, at = 0, easy: easyMode = false } = {}) {
  let easy = !!easyMode, finished = false;
  if (from && typeof from === 'object' && from.easy) easy = true;
  let state = 'title', time = easy ? 0 : RULES.start, i = Math.max(0, Math.floor(+at) || 0), stage = stageAt(i, rnd);   // at: a bench's, a run that starts further on (eva02's own start)
  let cleared = 0, streak = 0, bestStreak = 0, beaten = false, elapsed = 0, hurry = false;
  let score = 0, last = null;                                      // the points of the stages made; how near the last one came, once the run is over
  let took = 0, reached = 0, owed = 0;                             // seconds of play on this stage; the last stage to arrive (its n)
  let away = false;                                                // made from a snapshot, and its stage not yet brought back
  const log = [];
  // from: a snapshot() (Marcos, 6 Dec: "User can leave and the progress is saved till he comes back"). The run comes
  // back paused where it was: the same stage, the same faces kept, the clock and everything counted as they were. A
  // snapshot that does not hold together is no run: the title, as if there were none.
  const num = (v) => Number.isFinite(+v) && +v >= 0;
  if (from && typeof from === 'object' && [from.i, from.time, from.owed, from.cleared, from.streak, from.bestStreak, from.elapsed, from.took].every(num) && (+from.time > 0 || easy)) {
    i = Math.floor(+from.i); stage = stageAt(i, rnd);
    if (Array.isArray(from.keep) && from.keep.length === stage.keep.length && from.keep.every((f) => Number.isInteger(f) && f >= 0 && f < 6)) stage.keep = from.keep.slice();
    time = +from.time; owed = +from.owed; cleared = Math.floor(+from.cleared); streak = Math.floor(+from.streak); bestStreak = Math.floor(+from.bestStreak);
    beaten = !!from.beaten; elapsed = +from.elapsed; took = +from.took; reached = stage.n;
    if (Array.isArray(from.log)) for (const l of from.log) if (l && num(l.n) && num(l.took)) log.push({ n: +l.n, cube: String(l.cube), faces: +l.faces, took: +l.took, how: l.how === 'timeup' ? 'timeup' : 'clear' });
    // (a run kept before there were points: its points counted again from its log, stage by stage)
    score = num(from.score) ? Math.floor(+from.score) : log.reduce((sum, l) => sum + (l.how === 'clear' ? pointsFor(Math.floor((l.n - 1) / STAGES.length)) : 0), 0);
    state = 'paused'; away = true;
  }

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

  // the points: those of the stages made, and once the run is over, the share of the one it ended on
  const result = () => {
    const partial = last ? partialFor(last.near, last.loop) : 0;
    return { cleared, bestStreak, reached, beaten, elapsed, log: log.map((line) => ({ ...line })),
      score, near: last ? last.near : 0, partial, points: score + partial, easy, finished };
  };
  const close = (how) => { log.push({ n: stage.n, cube: stage.cube, faces: stage.faces, took, how }); };
  // how near the stage in play came to made, asked of the scene once, as the run ends on it (none for a stage not
  // being played: one made, or one still arriving)
  const measure = () => {
    let n = 0;
    if (state === 'play' || state === 'paused') { try { n = +near(stage) || 0; } catch { n = 0; } }
    last = { near: Math.min(1, Math.max(0, n)), loop: stage.loop };
  };
  const arrive = (keepTook) => { state = 'intro'; if (!keepTook) took = 0; reached = stage.n; return { type: 'intro', stage }; };
  const onward = () => { i += 1; stage = stageAt(i, rnd); return arrive(); };

  // In every call below the run is put right first and only then told about, so a listener always finds it settled.
  return {
    get state() { return state; }, get time() { return time; }, get i() { return i; }, get stage() { return stage; },
    get cleared() { return cleared; }, get streak() { return streak; },
    get bestStreak() { return bestStreak; }, get beaten() { return beaten; }, get elapsed() { return elapsed; }, get score() { return score; },
    get hurry() { return hurry; }, get log() { return log; }, get owed() { return owed; }, get away() { return away; },
    get easy() { return easy; }, get finished() { return finished; },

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
      if (easy) { time += dt; took += dt; elapsed += dt; return true; }   // (Easy: up, for as long as it takes)
      const step = Math.min(dt, time);                   // a long frame at the very end counts only what was left
      time -= step; took += step; elapsed += step;
      if (time <= 0) {
        time = 0; measure(); close('timeup'); state = 'over';   // 'over' before it is told: no later tick can say it again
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
      state = 'cleared'; owed = easy ? 0 : clearFor(stage.loop); cleared += 1; streak += 1; bestStreak = Math.max(bestStreak, streak);
      const points = pointsFor(stage.loop); score += points;
      if (beat) beaten = true;
      close('clear');
      const done = easy && stage.last;                  // (Easy: the thirtieth, and that is all of them)
      tell({ type: 'clear', stage, bonus: owed, points, score, took, streak, praise: PRAISE[Math.min(streak, PRAISE.length) - 1], beat, reroll: stage.last && !easy, done });
      return true;
    },
    /** Easy Mode's end: from the thirtieth made, 'over', saying 'done' with the result (finished). */
    finish() {
      if (state !== 'cleared' || !easy || !stage.last) return false;
      finished = true; last = null; state = 'over';
      tell({ type: 'done', result: result() });
      return true;
    },
    next() {
      if (state !== 'cleared' || (easy && stage.last)) return false;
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
    /** 'play' -> 'paused': the clock stops where it is (Marcos, 6 Dec: "Allow the user to pause"). Says 'pause'. */
    pause() {
      if (state !== 'play') return false;
      state = 'paused';
      tell({ type: 'pause' });
      return true;
    },
    /** 'paused' -> 'play', saying 'resume'; or, for a run made from a snapshot, its stage brought back: 'intro' (and
     *  then go(), as for any stage, with the seconds of play it had kept). */
    resume() {
      if (state !== 'paused') return false;
      if (away) { away = false; tell(arrive(true)); return true; }
      state = 'play';
      tell({ type: 'resume' });
      return true;
    },
    /** What it takes to bring the run back later (makeRun({ from })), as plain data; null for a run not under way
     *  (on its title, or over). A stage made and not yet followed is kept as the next one, with its seconds owed. */
    snapshot() {
      if (state === 'title' || state === 'over') return null;
      const done = state === 'cleared';
      if (done && easy && stage.last) return null;     // (Easy, all made: nothing left to come back to)
      return { v: 1, easy, i: done ? i + 1 : i, time, owed, cleared, streak, bestStreak, beaten, elapsed, took: done ? 0 : took,
        keep: done ? null : stage.keep.slice(), log: log.map((line) => ({ ...line })), score };
    },
    quit() {
      if (state === 'over') return false;                // already told, as 'timeup' or as 'quit'
      measure(); state = 'over';                         // the stage left unfinished gets no line in the log, but its share of the points
      tell({ type: 'quit', result: result() });
      return true;
    },
    /** How the run stands: { cleared, bestStreak, reached (n of the last stage to arrive), beaten, elapsed, log, score
     *  (the points of the stages made), near and partial (how near the stage it ended on came, and its points: 0
     *  until it is over), points (score + partial) }. A copy. */
    result,
  };
}
