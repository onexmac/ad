/** A stage of a run, as lib/axis-cube/rush.js's stageAt() gives it: the interface reads only these. */
export interface RushStage {
  /** The stage's number, from 1: shown as STAGE 03. */
  n: number;
  /** What is announced between stages: 'ONE FACE!' | 'TWO FACES!' | 'BEAT BEAT!' | 'CANDY CANE!' | 'THINK...'. */
  say: string;
  /** The HUD's small label, always: 'ONE FACE' | 'TWO FACES' | 'THREE FACES' | 'LAST FACE' | 'WHOLE CUBE'. */
  goal: string;
}

/** How a run ended, as run.result() gives it. */
export interface RushResult {
  cleared: number;
  bestStreak: number;
  reached?: number;
  beaten?: boolean;
  elapsed?: number;
  /** The time each stage took, in seconds; the one the clock ran out on is 'timeup'. */
  log: Array<{ n: number; cube?: string; faces?: number; took: number; how: "clear" | "timeup" }>;
  /** The run's points: those of the stages made and the share of the stage it ended on (partial, near 0 to 1). */
  points?: number;
  partial?: number;
  near?: number;
  /** Whether this run is a record. Left out, it is one when it made more points than the best the title card was told of. */
  record?: boolean;
}

export interface RushUI {
  /** The title: RUSH MODE on its starburst, the best run on this device (in points, or null), a START key (onStart). */
  title(o?: { best?: number | null; easyBest?: { st: number; sec: number } | null; mode?: 'rush' | 'easy' }): void;
  /** An Easy Mode run under way (or not): its first colours in blues and blue-grey. */
  easy(on: boolean): void;
  /** Between stages, the clock stopped: STAGE 03 and stage.say, big, while the cube mixes. */
  intro(stage: RushStage): void;
  /** START! (about 0.7 s, then gone); the HUD is live: clock, stage label, goal. With a bonus, the +20 flies into the
   *  clock; returns the ms until it lands (0 without one), for the digits to take the seconds only then. */
  go(stage: RushStage, o?: { bonus?: number }): number;
  /** Near the end of the next cube's mix: TIME EXTENDED! hung from the clock's panel and +20 under it, held until go() pays it. */
  bonus(n: number): void;
  /** Every frame, with clockText(run.time). It writes to the page only when the text (or its colour) changes. */
  clock(text: string, hurry?: boolean): void;
  /** A stage made: the word of praise pops, chips thrown (its +20 comes with the next stage: bonus(), go()). */
  clear(o: { praise: string; streak: number }): void;
  /** HURRY UP! once, the clock red and beating; off: back to calm. */
  hurry(on: boolean): void;
  /** TIME'S UP! and then the results panel, with an OK key (onDone). */
  over(result: RushResult): void;
  /** The clock stopped: one panel, PAUSE, the clock (`time`, as the HUD shows it) in the title's letters, the stage,
   *  CONTINUE (onContinue) and QUIT (onQuit). `stage` puts its colours up (a run kept from before). */
  pause(o?: { time?: string; stage?: RushStage & { phase?: string } | null; hot?: boolean }): void;
  /** The pause panel away. */
  unpause(): void;
  /** A loop cleared: ADVANCE RE-ROLL!, its titles mixed up, then LOOP 02 and the seconds a stage pays now (`loop`: the
   *  next loop, 0-based; `pays`). Lifts by itself; returns how long it is up, in ms. */
  /** How long the loop's end is up, in ms; -1 when it waits for CONTINUE (given `onGo`, the cyber screen), which then calls onGo. */
  reroll(o?: { loop?: number; pays?: number; time?: number; cleared?: number; played?: number; next?: number; onGo?: () => void }): number;
  /** The title as a plane in the room as the camera leaves it: `m` (column-major, matrix3d's order), the
   *  perspective `f` in pixels, `veil` the dark left behind it; null puts it back flat. */
  space(s: { m: ArrayLike<number>; f: number; veil: number } | null): void;
  /** On the title: the iCube's screen on the frame (fractions of it), where the dark opens and its light spills; `k`
   *  how much. Null, none. */
  tv(r: { x0: number; y0: number; x1: number; y1: number; k: number } | null): void;
  /** The title (or PAUSE) under a finger, `x` to the right or `y` down, in pixels. */
  drag(x: number, y: number): void;
  /** The finger off the title: `out`, it flies off and then `done`; else back to its place. */
  letGo(out: boolean, done?: () => void): void;
  /** Everything off, nothing left waiting. Any method shows it again. */
  hide(): void;
  /** Off, and everything it added to the page taken away. */
  dispose(): void;
  /** The one element it put in the host. */
  readonly el: HTMLElement;
}

/**
 * The cartridge HUD of Rush Mode, all in pixels (Jersey 10 at whole pixels, green katakana, square-halftone starbursts in sprite frames, panels with corners in steps), inside
 * `host` (the app's frame, .axis). Words pass through `tr`; with `reduceMotion` things appear and go without travel or
 * flashing. Only its keys take touches. Styles and faces: rush.css.
 */
export function makeRushUI(
  host: HTMLElement,
  opts?: { tr?: (s: string) => string; reduceMotion?: boolean; sign?: 'cyber' | 'card' | 'neon' | 'stripes' | 'tiles' | 'stack' | 'marquee'; onStart?: (mode?: 'rush' | 'easy') => void; onDone?: () => void;
    /** The clock's panel tapped: pause, if a stage is being played. */
    onPause?: () => void; onContinue?: () => void; onQuit?: () => void; onMode?: (mode: 'rush' | 'easy') => void; easy?: boolean },
): RushUI;
