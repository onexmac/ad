/** Rush Mode's rules: see rush.js for the game, the ladder's table and what each call does. */
export type RushCube = "cube2" | "cube3" | "cube4" | "axis" | "puppet" | "ghost" | "crazy" | "sq1" | "mirror" | "skewb";
export type RushFaces = 1 | 2 | 3 | 6;
export type RushState = "title" | "intro" | "play" | "cleared" | "paused" | "over";
export type RushPraise = "NICE!" | "GREAT!" | "AWESOME!" | "UNREAL!";

/** One stage of the ladder. */
export interface RushStage {
  /** 0-based, endless. */
  i: number;
  /** i + 1: the stage's number as the player sees it. */
  n: number;
  /** Which time round the ladder: 0 the first. */
  loop: number;
  cube: RushCube;
  /** How many faces it keeps (6: whole). */
  faces: RushFaces;
  /** Which faces keep their stickers, in rising order (all six when whole): 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z. */
  keep: number[];
  /** Ghost and sq1: no faces to lose, the goal is "back in shape". */
  shape: boolean;
  /** Fully mixed, made but for its top layer (the last face), or this many turns from made. */
  mix: "full" | "last" | number;
  /** What is announced while it mixes. */
  say: "ONE FACE!" | "TWO FACES!" | "BEAT BEAT!" | "CANDY CANE!" | "THINK...";
  /** The HUD's small label. */
  goal: "ONE FACE" | "TWO FACES" | "THREE FACES" | "LAST FACE" | "WHOLE CUBE";
  /** The last of its loop (the 25th). */
  last: boolean;
  /** Beat Beat: its two faces (adjacent) of one colour, lit by turns on the beat; made when both sides are all colour. */
  beat: boolean;
  /** Candy Cane: its faces red and white, swapping on the beat (two adjacent, or three round a corner, the first and
   *  last on one beat); made when each face's stickers are on one side (the first and last: two sides between them). */
  candy: boolean;
  /** The HUD's colours for it, by fives: green, blue for the Beat Beat stages, volt (electric yellow), fire (red, in
   *  flames) and gilt (shining gold) for the 20th, candy (red and white stripes) for the bonus five; every second loop
   *  the other set: orange, purple, bolt (blue lightning), fire, chrome (shining silver), mint. */
  phase: "green" | "blue" | "volt" | "fire" | "chrome" | "orange" | "purple" | "bolt" | "gilt" | "candy" | "mint";
  /** Its tune: the first song, the Beat Beat one, or that one's remix, faster, for the stages that end something. */
  tune: "main" | "deep" | "final";
}

/** A stage as the log keeps it, written when it ends. took: seconds of play on it. */
export interface RushLogLine { n: number; cube: RushCube; faces: RushFaces; took: number; how: "clear" | "timeup" }

/** How a run stands, or ended. reached: n of the last stage to arrive (0 if none did). elapsed: seconds of play in all. */
export interface RushResult {
  cleared: number; bestStreak: number; reached: number; beaten: boolean; elapsed: number; log: RushLogLine[];
  /** The points of the stages made (pointsFor each). */
  score: number;
  /** How near the stage the run ended on came to made (0 to 1), and its points (partialFor): 0 until it is over. */
  near: number; partial: number;
  /** score + partial: what goes on the board. */
  points: number;
  /** An Easy Mode run (4.7.0): no clock running out; finished: all of its stages made. */
  easy: boolean; finished: boolean;
}

/** A run as it can be kept and brought back (makeRun({ from })): plain data. */
export interface RushSnapshot { v: 1; i: number; time: number; owed: number; cleared: number; streak: number; bestStreak: number; beaten: boolean; elapsed: number; took: number; keep: number[] | null; log: RushLogLine[]; score?: number; easy?: boolean }

export type RushEvent =
  | { type: "intro"; stage: RushStage }
  | { type: "start"; stage: RushStage; bonus: number }
  | { type: "hurry" }
  | { type: "calm" }
  | { type: "clear"; stage: RushStage; bonus: number; points: number; score: number; took: number; streak: number; praise: RushPraise; beat: boolean; reroll: boolean }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "timeup"; result: RushResult }
  | { type: "done"; result: RushResult }
  | { type: "quit"; result: RushResult };

/** A run of Rush. Every call returns whether it did anything: in the wrong state it does nothing and returns false. */
export interface RushRun {
  readonly state: RushState;
  /** Seconds left, a float. */
  readonly time: number;
  readonly i: number;
  /** stageAt(i), held. Stage 0 from the moment the run is made. */
  readonly stage: RushStage;
  readonly cleared: number;
  readonly streak: number;
  readonly bestStreak: number;
  /** The last stage of the first loop has been cleared. */
  readonly beaten: boolean;
  /** Seconds of play in all. */
  readonly elapsed: number;
  /** The points of the stages made so far. */
  readonly score: number;
  /** True from 'hurry' to 'calm': the clock in red. */
  readonly hurry: boolean;
  /** Seconds earned and not yet paid: from a stage made to the next START, when they go into the clock. */
  readonly owed: number;
  /** Easy Mode (4.7.0): time counts up, nothing runs out; finished once its last stage is made (finish()). */
  readonly easy: boolean;
  readonly finished: boolean;
  readonly log: readonly RushLogLine[];
  /** Made from a snapshot, and its stage not brought back yet (resume() brings it). */
  readonly away: boolean;
  /** 'title' -> 'intro' on stage 0. */
  begin(): boolean;
  /** 'intro' -> 'play': the mix is over. What is owed goes into the clock ('start' says how much). */
  go(): boolean;
  /** In 'play' only: the clock runs dt seconds. */
  tick(dt: number): boolean;
  /** In 'play': the goal is met. 'cleared', and the bonus owed, paid at the next go(). */
  made(): boolean;
  /** 'cleared' -> 'intro' on the next stage. */
  next(): boolean;
  /** Easy Mode's end: from its last stage made, the run over and finished ({ type: 'done' }). */
  finish(): boolean;
  /** A bench's (eva02's cheat): in 'play', straight to stage j (0-based), forward or back; neither made nor lost. */
  goto(j: number): boolean;
  /** 'play' -> 'paused': the clock stopped. */
  pause(): boolean;
  /** 'paused' -> 'play'; or, made from a snapshot, 'intro' on its stage again. */
  resume(): boolean;
  /** What it takes to bring the run back; null on its title or once over. */
  snapshot(): RushSnapshot | null;
  /** Any state but 'over' -> 'over'. */
  quit(): boolean;
  result(): RushResult;
}

export const RULES: { start: number; clear: number; hurry: number; stages: number };
/** The seconds a stage made pays, by its loop (0 the first): 20, 10, 5, then 1. */
export function clearFor(loop: number): number;
/** The points a stage made is worth, by its loop (0 the first): 20, 30, 40 and on. */
export function pointsFor(loop: number): number;
/** The points of a stage left unmade, near (0 to 1) of the way there: rounded down, never all of it. */
export function partialFor(near: number, loop: number): number;
/** The clock as the HUD shows it: whole seconds, rounded up, on three digits (60 -> "060"). */
export function clockText(t: number): string;
/** Easy Mode's clock, counting up: m:ss, or h:mm:ss past the hour. */
export function upText(t: number): string;
/** How many stages an Easy Mode run has. */
export function EASY_STAGES(): number;
/** Stage i (0-based, endless). keep is chosen with rnd (0..1), so call it once per stage and hold on to the result. */
export function stageAt(i: number, rnd?: () => number): RushStage;
export function makeRun(options?: { onEvent?: (event: RushEvent) => void; rnd?: () => number; from?: RushSnapshot | null; near?: (stage: RushStage) => number; at?: number; easy?: boolean }): RushRun;
