/** Rush Mode's rules: see rush.js for the game, the ladder's table and what each call does. */
export type RushCube = "cube2" | "cube3" | "cube4" | "axis" | "puppet" | "ghost" | "crazy" | "sq1";
export type RushFaces = 1 | 2 | 6;
export type RushState = "title" | "intro" | "play" | "cleared" | "over";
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
  say: "ONE FACE!" | "TWO FACES!" | "BEAT BEAT!" | "THINK...";
  /** The HUD's small label. */
  goal: "ONE FACE" | "TWO FACES" | "LAST FACE" | "WHOLE CUBE";
  /** The last of its loop (the 27th). */
  last: boolean;
  /** Beat Beat: its two faces (adjacent) of one colour, lit by turns on the beat; made when both sides are all colour. */
  beat: boolean;
  /** The HUD's colours for it: green to start, blue for the Beat Beat stages, volt (electric yellow), fire (red, in
   *  flames), chrome (shining silver) for the loop's last; every second loop the other set: orange, purple, bolt (blue
   *  lightning), fire, gilt (shining gold). */
  phase: "green" | "blue" | "volt" | "fire" | "chrome" | "orange" | "purple" | "bolt" | "gilt";
  /** Its tune: the first song, the Beat Beat one, or that one's remix, faster, for the stages that end something. */
  tune: "main" | "deep" | "final";
}

/** A stage as the log keeps it, written when it ends. took: seconds of play on it. */
export interface RushLogLine { n: number; cube: RushCube; faces: RushFaces; took: number; how: "clear" | "timeup" }

/** How a run stands, or ended. reached: n of the last stage to arrive (0 if none did). elapsed: seconds of play in all. */
export interface RushResult { cleared: number; bestStreak: number; reached: number; beaten: boolean; elapsed: number; log: RushLogLine[] }

export type RushEvent =
  | { type: "intro"; stage: RushStage }
  | { type: "start"; stage: RushStage; bonus: number }
  | { type: "hurry" }
  | { type: "calm" }
  | { type: "clear"; stage: RushStage; bonus: number; took: number; streak: number; praise: RushPraise; beat: boolean }
  | { type: "timeup"; result: RushResult }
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
  /** True from 'hurry' to 'calm': the clock in red. */
  readonly hurry: boolean;
  /** Seconds earned and not yet paid: from a stage made to the next START, when they go into the clock. */
  readonly owed: number;
  readonly log: readonly RushLogLine[];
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
  /** A bench's (eva02's cheat): in 'play', straight to stage j (0-based), forward or back; neither made nor lost. */
  goto(j: number): boolean;
  /** Any state but 'over' -> 'over'. */
  quit(): boolean;
  result(): RushResult;
}

export const RULES: { start: number; clear: number; hurry: number; stages: number };
/** The seconds a stage made pays, by its loop (0 the first): 20, 10, 5, then 1. */
export function clearFor(loop: number): number;
/** The clock as the HUD shows it: whole seconds, rounded up, on three digits (60 -> "060"). */
export function clockText(t: number): string;
/** Stage i (0-based, endless). keep is chosen with rnd (0..1), so call it once per stage and hold on to the result. */
export function stageAt(i: number, rnd?: () => number): RushStage;
export function makeRun(options?: { onEvent?: (event: RushEvent) => void; rnd?: () => number }): RushRun;
