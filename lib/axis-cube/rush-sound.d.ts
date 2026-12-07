/** What Rush Mode's sounds play through: `sound.rushKit()` hands it over (see sound.js). */
export interface RushKit {
  /** The audio context, or null until the page has been touched: it is made late, so it is asked for each time. */
  ctx(): BaseAudioContext | null;
  /** The sounds' bus (the stings go here). Null until there is a context. */
  readonly out: GainNode | null;
  /** The music's bus (the tune goes here). Null until there is a context. */
  readonly mus: GainNode | null;
  /** Whether the audio's clock moves: a sound is only ever put on one that does. */
  ticking(): boolean;
  /** Whether every sound is off. Optional: while it is, nothing is made at all. */
  muted?(): boolean;
}

/** What `renderFor` reports back, for a test. */
export interface RushRender {
  /** When the first note falls, in seconds. */
  start: number;
  /** The tempo calm and in the frenzy, and how many semitones the frenzy is lifted. */
  bpm: { calm: number; frenzy: number };
  lift: number;
  /** Every moment a note or a drum starts, in order, each once. */
  onsets: number[];
  /** Each change of speed: when it was asked for, the beat it landed on (`at`), and what the tune then played. */
  changes: { asked: number; at: number; hurry: boolean; beats: number; bar: number; round: number }[];
}

/** Rush Mode's chiptune and its stings: see rush-sound.js for what each one is. */
export interface RushSound {
  /** The Rush tune, on or off. Off: it fades out at once, well within a beat. */
  music(on: boolean): void;
  /** Its frenzy: a third faster, a whole tone up, busier. It changes on a beat, never in the middle of a note. */
  hurry(on: boolean): void;
  /** Which tune: 'main', 'deep' (Beat Beat's: E minor, 120, half time, a chip wobble in its drop) or 'final' (its remix: 160, driving, the stages that end something). Changes on a beat. */
  tune(name: "main" | "deep" | "final"): void;
  /** Where the tune is, in beats from its top, as heard now; null when nothing is playing on a moving clock. */
  pulse(): number | null;
  /** START!: a short bright fanfare. */
  start(): void;
  /** A stage cleared: a sparkle, never the same twice running. */
  clear(): void;
  /** TIME'S UP: the tune stops dead, then a falling phrase. */
  over(): void;
  /** Rush beaten: a real fanfare, about three seconds, `delay` seconds from now (after the announcer); the tune steps aside for it. */
  beat(delay?: number): void;
  /** Where the announcer's take is: an address, or the take itself as a data: URL. Fetched now, made ready (and old) once there is a context. */
  voice(url: string): void;
  /** The announcer says one line, `delay` seconds from now; a new line cuts the last, and the tune steps back under it.
   *  Returns its length in seconds (0: not heard: no take yet, muted, or a still clock). */
  say(name: "rush" | "oneFace" | "twoFaces" | "beatBeat" | "lastFace" | "wholeCube" | "think" | "start" | "extended" | "hurry" | "timesUp" | "nice" | "great" | "awesome" | "unreal" | "beaten", delay?: number): number;
  /**
   * For a test with an offline context: that many seconds of the tune, scheduled at once through the same steps
   * the timer takes. `changes` are `[seconds, hurry]` pairs, as if `hurry()` were called then; `round` and `bar`
   * say where in the tune it starts.
   */
  renderFor(secs: number, opts?: { hurry?: boolean; changes?: [number, boolean][]; round?: number; bar?: number; tune?: "main" | "deep" | "final" }): RushRender | null;
  /** For a test: what is playing, and how much of it is still running (its timer, its notes not yet ended). */
  now(): { on: boolean; playing: boolean; hurry: boolean; tune: "main" | "deep" | "final"; bar: number; round: number; timers: number; voices: number; groups: number };
  dispose(): void;
}

export function makeRushSound(kit: RushKit): RushSound;
