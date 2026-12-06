// Rush Mode's music and its stings. As with the rest of The Cubes' sounds (sound.js), nothing is recorded: every
// note is made on the spot with the Web Audio API. (The one thing recorded is the announcer's voice: see VOICE.) This is the old machine's band: two pulse channels (a lead and a
// thinner one beside it), a triangle that is stepped as that machine's was (the bass, and dropping, the kick and
// the toms) and one-bit noise (the snare, the hats, the crash).
//
// What is heard, and when (the scene says when):
//   the tune      while a run is on. Thirty-two bars in C at 144 to the minute, fifty-three seconds round: the hook
//                 (eight bars over a bass that walks down, C B A G F E D G), the hook again with a full close, a
//                 bridge of longer notes over F G Em Am that climbs out through A flat and B flat, and the hook a
//                 third time. Each time round it is played a little differently: the second pulse changes what it
//                 does (broken chords, a line under the tune, its echo), the lead its tone, the drums their fills,
//                 and a few bars of the tune their turn. Every third time the hook opens without its kick and snare.
//   the frenzy    when the clock is nearly out (hurry): the same tune a third faster (192), a whole tone up (D), the
//                 kick on every beat, the hats and the broken chords in sixteenths, the bass at a gallop. It lands on
//                 a beat, on the hook's first bar, with a crash; what the calm tune was playing is cut there, so no
//                 note of one key is ever left ringing over the other. Back to calm the same way, into the bridge.
//   Beat Beat     for the blue stages and the Candy Cane ones (the scene asks for it: tune('deep')), a tune of its own: sixteen bars in E
//                 minor at 120 to the minute, half time, thirty-two seconds round (see DEEP). Its frenzy is the same
//                 tune at 150, lifted a whole tone, all drop. Its beat is what Beat Beat's faces swap on (pulse())
//   the final     for the stages that end a five (tune('final'): 10, 15, 20 and 25), the Beat Beat tune's remix:
//                 its sixteen bars at 160, the half time gone, driving, a run of sixteenths over the drops (see
//                 playFinal). Its frenzy is the same at 184, lifted a whole tone, all drop
//   start         START!: four quick notes up the chord, the last one held
//   clear         a stage cleared: a sparkle of four high notes and their echo. It is heard every few seconds for
//                 minutes, so it is light, never the one just played, and made of the five notes the calm key and
//                 the frenzy's share (G A B D E), which sit well over either
//   over          TIME'S UP: the tune stops dead; after a breath, four steps down and three low notes to close
//   beat          a loop cleared (ADVANCE RE-ROLL!): three calls climbing over C, F and G, a run up and a long last chord, three seconds.
//                 The tune steps aside for it and comes back after
//   say           the announcer: RUSH MODE!, the stage's goal, START!, TIME EXTENDED!, HURRY UP!, TIME'S UP!, the
//                 praise, YOU BEAT RUSH MODE! (see VOICE). The tune steps back while a line is heard
//
// The rules sound.js learnt hold here too. Nothing is put on an audio clock that stands still: the tune waits for
// it, and a sting asked for meanwhile is dropped, never played late. A step of the tune the page was too late for
// is dropped, and the beat keeps its place. No note slides into its pitch (a drum may fall). The tune goes into the
// music's bus and the stings into the sounds', so the app's levels and its mute hold for them.

const BPM = { calm: 144, frenzy: 192 };
const BPMS = { main: BPM, deep: { calm: 120, frenzy: 150 }, final: { calm: 160, frenzy: 184 } };
const LIFT = 2;                 // semitones the frenzy is lifted: C to D
// How loud each thing is, in one place. `tune` is the whole tune's level: at 0.17 it measures as loud as the picker's
// own chip tune at full, under a turn's clack and its two notes. `sting` is a sting's lead; the rest are the tune's.
const LEVEL = { tune: 0.17, lead: 0.12, arp: 0.05, bass: 0.34, kick: 0.5, snare: 0.17, hat: 0.07, crash: 0.09, sting: 0.11, wob: 0.09, voice: 0.34, duck: 0.4 };
// The announcer (5 Dec; Marcos: "How were the voices done back in the 16bit era? Can we make them in code? Or they
// look too stiff? If so let's take it to weave"). They were real voices, recorded and then squeezed into the cartridge;
// a voice made from code alone is the speech chips' robot, too stiff. So: one take of every line, read by a voice
// model (Weave's Qwen-3 TTS: a deep, shouting arcade announcer) into public/kit/axis-cube/rush-voice.mp3, and made old
// here, as those cartridges made theirs (crush): driven a little hot, down to 11 kHz held in steps (its grit), and
// into four bits a block at a time, as the 16-bit machines' sample chips packed speech: sixteen samples share one
// scale, and each is told as a guess from the one before or not, whichever comes out nearer. Where each line lies in
// the take, in seconds (cut at its silences, and checked by sound: the first RUSH MODE matches the last, and the
// two BEATs each other):
const VOICE = {
  rush: [0, 0.72], oneFace: [1.15, 1.95], twoFaces: [2.32, 3.27], beatBeat: [3.59, 4.67], lastFace: [5.11, 6.2],
  wholeCube: [6.59, 7.49], think: [8.22, 8.5], start: [8.89, 9.32], extended: [9.69, 10.79], hurry: [11.4, 11.93],
  timesUp: [12.47, 13.38], nice: [13.97, 14.39], great: [14.88, 15.21], awesome: [15.68, 16.27], unreal: [16.68, 17.52],
  beaten: [18.12, 19.72],
};
const VOICE_HZ = 11025;         // the old machines' rate for speech
const EVERY = 40;               // ms between looks at the clock
const AHEAD = 0.3;              // how far ahead of it the tune is scheduled at each look (both as sound.js has them)
const LATE = 0.02;              // a step this far behind the clock is dropped
const LEAD = 0.05;              // a change of speed lands on the first beat at least this far ahead
const CUT = 0.008;              // the old notes are faded over this long, just before the beat a change lands on
const FADE = 0.08;              // the tune turned off
const DEAD = 0.012;             // the tune stopped dead: only long enough not to click
const BRIDGE = 16;              // the bar the bridge starts on

// A chord: its bass note, and the second pulse's four notes, kept under the tune (MIDI).
const CHORD = {
  C: { b: 48, v: [64, 67, 72, 76] }, GB: { b: 47, v: [62, 67, 71, 74] }, Am: { b: 45, v: [64, 69, 72, 76] }, EmG: { b: 43, v: [64, 67, 71, 76] },
  F: { b: 53, v: [65, 69, 72, 77] }, CE: { b: 52, v: [64, 67, 72, 76] }, Dm: { b: 50, v: [62, 65, 69, 74] }, G: { b: 43, v: [62, 67, 71, 74] },
  Em: { b: 52, v: [64, 67, 71, 76] }, Ab: { b: 44, v: [63, 68, 72, 75] }, Bb: { b: 46, v: [65, 70, 74, 77] },
};
// up the chord from its bass note, for the bass's run into the next section
for (const c of Object.values(CHORD)) { c.up = []; for (let m = c.b; c.up.length < 4; m++) if (c.v.some((x) => (x - m) % 12 === 0)) c.up.push(m); }
// The chords, bar by bar (two names: half a bar each). Four sections of eight bars: hook, hook, bridge, hook.
const FORM = [
  'C', 'GB', 'Am', 'EmG', 'F', 'CE', 'Dm', 'G',
  'C', 'GB', 'Am', 'EmG', 'F', 'CE', 'Dm G', 'C',
  'F', 'G', 'Em', 'Am', 'F', 'G', 'Ab', 'Bb',
  'C', 'GB', 'Am', 'EmG', 'F', 'CE', 'F G', 'C G',
].map((bar) => bar.split(' '));
const STEPS = FORM.length * 16;
const chordAt = (bar, s) => { const names = FORM[bar]; return CHORD[names[s < 8 ? 0 : names.length - 1]]; };

// The tune, bar by bar: its notes as [the sixteenth it starts on, how many it lasts, the note].
// The hook's six bars. One rhythm for the calls (ta ta ta TAA, then three notes into the next bar) and one for the
// answers (TAA, TAA, TAAA, falling); each call starts a third above the last, and the third reaches the top.
const HOOK = [
  [[0, 2, 79], [2, 2, 76], [4, 2, 79], [6, 4, 84], [10, 2, 84], [12, 2, 86], [14, 2, 88]],   // C     G E G C, C D E
  [[0, 3, 86], [3, 3, 83], [6, 6, 79], [12, 2, 81], [14, 2, 83]],                             // G/B   D B G, A B
  [[0, 2, 84], [2, 2, 81], [4, 2, 84], [6, 4, 88], [10, 2, 88], [12, 2, 86], [14, 2, 84]],   // Am    C A C E, E D C
  [[0, 3, 83], [3, 3, 79], [6, 6, 76], [12, 2, 76], [14, 2, 79]],                             // Em/G  B G E, E G
  [[0, 2, 81], [2, 2, 77], [4, 2, 81], [6, 4, 84], [10, 2, 81], [12, 2, 84], [14, 2, 86]],   // F     A F A C, A C D
  [[0, 3, 88], [3, 3, 84], [6, 6, 79], [12, 2, 79], [14, 2, 84]],                             // C/E   E C G, G C
];
const TUNE = [
  ...HOOK,                                                                                    // left open, on G
  [[0, 3, 86], [3, 3, 84], [6, 2, 81], [8, 3, 77], [11, 3, 81], [14, 2, 84]],                // Dm    D C A, F A C
  [[0, 6, 83], [6, 2, 79], [8, 2, 81], [10, 2, 83], [12, 4, 86]],                             // G     B, G A B D
  ...HOOK,                                                                                    // closed, on C
  [[0, 2, 86], [2, 2, 84], [4, 2, 81], [6, 2, 77], [8, 2, 79], [10, 2, 81], [12, 2, 83], [14, 2, 86]],   // Dm G  a run down and up
  [[0, 3, 84], [3, 3, 79], [6, 4, 84], [12, 2, 84], [14, 2, 86]],                             // C     C G C, C D
  // the bridge: long notes, TAAA da TAAA, coming down by steps; then the hook's own rhythm climbs out
  [[0, 6, 88], [6, 2, 86], [8, 6, 84], [14, 2, 81]],                                          // F     E D C, A
  [[0, 6, 83], [6, 2, 84], [8, 8, 86]],                                                       // G     B C D
  [[0, 6, 86], [6, 2, 84], [8, 6, 83], [14, 2, 79]],                                          // Em    D C B, G
  [[0, 6, 81], [6, 2, 83], [8, 6, 84], [14, 2, 86]],                                          // Am    A B C, D
  [[0, 6, 88], [6, 2, 86], [8, 6, 84], [14, 2, 81]],                                          // F     E D C, A
  [[0, 6, 83], [6, 2, 84], [8, 4, 86], [12, 4, 88]],                                          // G     B C D E
  [[0, 3, 87], [3, 3, 84], [6, 2, 80], [8, 3, 84], [11, 3, 87], [14, 2, 84]],                // Ab    E flat C A flat, C E flat C
  [[0, 3, 86], [3, 3, 82], [6, 2, 77], [8, 2, 79], [10, 2, 82], [12, 2, 84], [14, 2, 86]],   // Bb    D B flat F, and up
  ...HOOK,                                                                                    // and round again
  [[0, 3, 84], [3, 3, 81], [6, 2, 77], [8, 3, 86], [11, 3, 83], [14, 2, 79]],                // F G   C A F, D B G
  [[0, 3, 84], [3, 3, 88], [6, 4, 84], [12, 2, 83], [14, 2, 86]],                             // C G   C E C, B D
];
// Another way to play some bars, taken now and then from the second time round on, so no two rounds are alike.
const HOOK_TURN = {
  1: [[0, 3, 86], [3, 3, 83], [6, 4, 79], [10, 2, 79], [12, 2, 81], [14, 2, 83]],
  3: [[0, 3, 83], [3, 3, 79], [6, 4, 76], [10, 2, 79], [12, 2, 83], [14, 2, 79]],
  5: [[0, 3, 88], [3, 3, 84], [6, 4, 79], [10, 2, 76], [12, 2, 79], [14, 2, 84]],
};
const TURN = {
  7: [[0, 3, 83], [3, 3, 86], [6, 6, 83], [12, 2, 79], [14, 2, 83]],
  15: [[0, 3, 84], [3, 3, 88], [6, 4, 84], [12, 2, 84], [14, 2, 86]],
  17: [[0, 6, 83], [6, 2, 84], [8, 4, 86], [12, 2, 83], [14, 2, 86]],
  19: [[0, 6, 81], [6, 2, 83], [8, 4, 84], [12, 2, 84], [14, 2, 86]],
};
for (const first of [0, 8, 24]) for (const k of [1, 3, 5]) TURN[first + k] = HOOK_TURN[k];

// What the second pulse does while the tune is calm, section by section: [an even time round, an odd one].
// 'arp': the chord broken in eighths; 'wide': broken in threes, longer notes; 'under': the tune's rhythm, a third to
// a sixth under it; 'echo': the tune again, three sixteenths late and soft. In the frenzy it is always sixteenths.
const ROLES = [['arp', 'arp'], ['arp', 'under'], ['wide', 'echo'], ['under', 'arp']];
const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [3, 2, 1, 0, 1, 2, 3, 2], [0, 2, 1, 3, 0, 2, 1, 3]];
const WIDE = { 0: 0, 3: 2, 6: 3, 8: 1, 11: 2, 14: 3 };
const FAST = [[0, 1, 2, 3], [3, 2, 1, 0], [0, 2, 1, 3]];
// the bass in threes, under the bridge: [how far over its low note, how many sixteenths]
const THREES = { 0: [0, 3], 3: [0, 3], 6: [12, 2], 8: [0, 3], 11: [0, 3], 14: [12, 2] };
// The drums' fills, over the last two beats of a section: s a snare, k a kick, h m l the toms from the top.
const FILLS = [
  { 8: 's', 10: 's', 12: 's', 13: 's', 14: 's', 15: 's' },
  { 8: 's', 11: 's', 12: 'k', 14: 's' },
  { 8: 'h', 10: 'h', 12: 'm', 13: 'm', 14: 'l', 15: 'l' },
  { 8: 'k', 10: 'k', 12: 's', 13: 's', 14: 's', 15: 's' },
];
const ROLL = { 12: 's', 13: 's', 14: 's', 15: 's' };
const TOMS = { h: 330, m: 250, l: 185 };

// The sparkles of a stage cleared, from G A B D E; and the fanfare of Rush beaten, on a grid of tenths of a second.
const SPARKLES = [[86, 91, 95, 98], [88, 91, 93, 98], [83, 88, 91, 95], [86, 88, 93, 95], [91, 88, 93, 98], [81, 86, 88, 93]];
const FANFARE = {
  lead: [[0, 1, 67], [1, 1, 72], [2, 1, 76], [3, 3, 79], [6, 1, 69], [7, 1, 72], [8, 1, 77], [9, 3, 81], [12, 1, 71], [13, 1, 74], [14, 1, 79], [15, 3, 83],
    [18, 1, 79], [19, 1, 81], [20, 1, 83], [21, 1, 86], [22, 8, 84]],
  under: [[3, 3, 76], [9, 3, 77], [15, 3, 79], [18, 1, 76], [19, 1, 77], [20, 1, 79], [21, 1, 83],
    [22, 1, 76], [23, 1, 79], [24, 1, 84], [25, 1, 88], [26, 1, 76], [27, 1, 79], [28, 1, 84], [29, 2, 88]],
  bass: [[0, 5, 48], [6, 5, 53], [12, 5, 55], [18, 4, 55], [22, 8, 48]],
  drums: { 0: 'k', 3: 's', 6: 'k', 9: 's', 12: 'k', 15: 's', 18: 's', 19: 's', 20: 's', 21: 's', 22: 'c' },
};

// The Beat Beat tune (Marcos, 5 Dec: "change the tune into a more [underground stage], but a bit more dubstepsy
// (always chiptune)"); an underground feel, its notes its own. Sixteen bars: four of the creep, four of the drop, the
// creep again and the drop again. The creep: the lead in short notes, low and an octave up at once, with rests between
// them, its echo three sixteenths behind as down a tunnel, a kick on one and a soft snare on three, under it a long low
// note a bar. The drop: the wobble, a pulse on the bar's bass note struck again every sixteenth with its width stepping
// (wide, thin: the wub) at the speed the beat asks (WOB), the kick on one and on the and-of-three, the snare hard on
// three (half time), the hats busier, the lead in stabs over it. Nothing but the band's four channels.
const DEEP_ROOT = [40, 40, 36, 38, 40, 40, 36, 38, 40, 40, 43, 42, 40, 43, 38, 35];   // each bar's bass note: E E C D, E E C D, E E G F#, E G D B
const DEEP_STEPS = DEEP_ROOT.length * 16;
const DEEP_DROP = 4;                                     // the first bar of a drop (the frenzy starts there)
const isDrop = (bar) => (bar & 7) >= 4;
const CREEP = [                                          // two bars of the lead, [the sixteenth it starts on, how many, the note]
  [[0, 1, 52], [1, 1, 64], [4, 1, 55], [5, 1, 67], [8, 1, 50], [9, 1, 62], [11, 1, 54], [12, 1, 66]],
  [[0, 1, 52], [1, 1, 64], [4, 1, 59], [5, 1, 71], [8, 1, 57], [9, 1, 69], [12, 2, 55], [14, 2, 54]],
];
const CREEP_TURN = [[0, 1, 52], [2, 1, 64], [4, 1, 62], [6, 1, 59], [8, 1, 57], [10, 1, 55], [12, 1, 54], [13, 1, 52], [14, 1, 50], [15, 1, 47]];   // the creep's last bar, running down into the drop
const STABS = [
  [[2, 1, 64], [3, 1, 67], [6, 2, 71], [14, 1, 69]],
  [[2, 1, 64], [3, 1, 67], [6, 2, 74], [10, 1, 72], [11, 1, 71], [14, 2, 67]],
];
// The wobble's speed in each beat of the drop's four bars: 4 a wub every sixteenth, 2 every eighth, 1 one sweep across
// the beat (thin, half, wide, half), 0 a gap (the drop holds its breath)
const WOB = [[2, 2, 4, 2], [2, 4, 1, 0], [2, 2, 4, 4], [1, 2, 4, 0]];

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
// one of n, the same for the same two numbers: which turn a round takes is settled by the round, not by chance
function pick(a, b, n) {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) % n;
}
// the chord's note a third to a sixth under m: the line the second pulse plays under the tune
function under(m, v) {
  for (let d = 3; d <= 9; d++) if (v.some((x) => (m - d - x) % 12 === 0)) return m - d;
  return m - 12;
}
const line = (bar, round) => (round > 0 && TURN[bar] && pick(round, bar, 2) ? TURN[bar] : TUNE[bar]);

/**
 * @param {{ ctx(): BaseAudioContext | null, out: GainNode | null, mus: GainNode | null, ticking(): boolean, muted?(): boolean }} kit
 *   what sound.js hands over (`sound.rushKit()`): the context (made late, so asked for each time), the sounds' bus
 *   and the music's, and whether the audio's clock moves.
 */
export function makeRushSound(kit) {
  let rig = null, dead = false, timer = 0, wanted = false, want = false, sim = null, lastSparkle = -1, tuneWant = 'main';
  const voices = new Set();                               // every note not yet over
  const groups = new Set();                               // every stretch of the tune with a note not yet over
  const seq = { e: null, round: 0 };                      // the stretch being played, and how many times round it has been

  const off = () => typeof kit.muted === 'function' && !!kit.muted();
  const clock = () => (sim ? sim.t : rig ? rig.ctx.currentTime : 0);

  // The band is made the first time it is wanted and the page has its audio: the tune's way to the music's bus, the
  // stings' to the sounds', the channels' waves and the noise.
  function build() {
    const c = kit.ctx();
    if (dead || !c || !kit.mus || !kit.out) return null;
    if (rig && rig.ctx === c) return rig;
    if (rig) unbuild();
    const inn = c.createGain(), top = c.createBiquadFilter(), out = c.createGain(), sfx = c.createGain();
    top.type = 'lowpass'; top.frequency.value = 9500; top.Q.value = 0.5; out.gain.value = LEVEL.tune;
    inn.connect(top); top.connect(out); out.connect(kit.mus); sfx.connect(kit.out);
    // a pulse, high for `duty` of each cycle, from its harmonics
    const pulse = (duty) => {
      const n = 48, re = new Float32Array(n), im = new Float32Array(n);
      for (let i = 1; i < n; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
      return c.createPeriodicWave(re, im);
    };
    // The triangle as the old machine made it: a staircase of sixteen levels down and sixteen up. The steps give it a
    // faint buzz high above the note, which is what lets a phone's speaker, with nothing under 200 Hz, hear a bass.
    const n = 72, re = new Float32Array(n), im = new Float32Array(n);
    for (let h = 1; h < n; h++) {
      let a = 0, b = 0;
      for (let i = 0; i < 32; i++) {
        const v = ((i < 16 ? 15 - i : i - 16) - 7.5) / 7.5, t0 = (i / 32) * 2 * Math.PI, t1 = ((i + 1) / 32) * 2 * Math.PI;
        a += (v * (Math.sin(h * t1) - Math.sin(h * t0))) / h;
        b += (v * (Math.cos(h * t0) - Math.cos(h * t1))) / h;
      }
      re[h] = a / Math.PI; im[h] = b / Math.PI;
    }
    // one-bit noise, two seconds of it, and always the same two seconds
    const len = Math.floor(c.sampleRate * 2), noise = c.createBuffer(1, len, c.sampleRate), d = noise.getChannelData(0);
    let x = 0x2f6e2b1;
    for (let i = 0; i < len; i++) { x = (Math.imul(x, 1664525) + 1013904223) | 0; d[i] = x < 0 ? -1 : 1; }
    rig = { ctx: c, in: inn, top, out, sfx, p50: pulse(0.5), p25: pulse(0.25), p12: pulse(0.125), tri: c.createPeriodicWave(re, im), noise };
    voicePrep();
    return rig;
  }
  function unbuild() {
    for (const v of [...voices]) { v.src.onended = null; try { v.src.stop(); } catch { /* never started, or over */ } try { v.g.disconnect(); } catch { /* gone */ } }
    voices.clear();
    for (const e of [...groups]) drop(e);
    seq.e = null;
    if (rig) for (const node of [rig.in, rig.top, rig.out, rig.sfx]) { try { node.disconnect(); } catch { /* gone with the context */ } }
    rig = null;
  }

  /* ───────── the announcer ───────── */
  // The take is fetched as soon as Rush asks for it (voice()), and made into sound, and old, once there is an audio
  // context to hold it; a line asked for before then is not heard (never late).
  const vo = { url: '', raw: null, buf: null, ctx: null, busy: false, now: null, owed: null };
  function voiceLoad(url) {
    if (!url || vo.url === url) return;
    Object.assign(vo, { url, raw: null, buf: null, ctx: null });
    const bytes = /^data:/.test(url) ? Promise.resolve().then(() => { const b = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; })
      : fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)));
    bytes.then((b) => { if (vo.url === url) { vo.raw = b; voicePrep(); } }, () => { /* no voice: the stings carry on alone */ });
  }
  function voicePrep() {
    const c = kit.ctx();
    if (dead || !c || !vo.raw || vo.busy || vo.ctx === c || typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext) return;
    vo.busy = true;
    const url = vo.url;
    c.decodeAudioData(vo.raw.slice(0)).then((b) => {
      vo.busy = false; if (vo.url !== url || dead) return;
      vo.buf = crush(c, b); vo.ctx = c;
      const w = vo.owed; vo.owed = null; if (w && c.currentTime < w.until) speak(w.name, 0);   // a line asked for while it was being made: said now, if still in time
    }, () => { vo.busy = false; vo.raw = null; vo.owed = null; });
  }
  // the cartridge's way with a voice (above, at VOICE): hot, held at 11 kHz, four bits a block
  function crush(c, b) {
    const x = b.getChannelData(0), sr = b.sampleRate, n = x.length;
    let peak = 1e-6; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i]));
    const drive = 2.2, norm = 1 / Math.tanh(drive), lp = Math.exp(-2 * Math.PI * 4600 / sr);   // (the hold's own steps would alias what is above its half; most of it goes first)
    const held = new Float32Array(Math.ceil(n * VOICE_HZ / sr) + 1);
    let a = 0, z = 0, k = 0;
    for (let i = 0, ph = 0; i < n; i++) {
      const v = Math.tanh(drive * x[i] / peak) * norm * 0.92;
      a = v + lp * (a - v); z = a + lp * (z - a);           // two poles
      if ((ph += VOICE_HZ / sr) >= 1 || i === 0) { if (i) ph -= 1; held[k++] = z; }
    }
    // four bits a block of sixteen: a step that is a power of two, the block's biggest within seven of them; each
    // sample said whole (filter 0) or as what is left over a guess of 15/16 of the one before (filter 1)
    let prev = 0;
    for (let s0 = 0; s0 < k; s0 += 16) {
      const end = Math.min(k, s0 + 16);
      let best = null;
      for (const f of [0, 15 / 16]) {
        let big = 0, p = prev;
        for (let i = s0; i < end; i++) { big = Math.max(big, Math.abs(held[i] - f * p)); p = held[i]; }
        const step = Math.pow(2, Math.ceil(Math.log2(Math.max(big, 1e-5) / 7)));
        const out = []; let err = 0; p = prev;
        for (let i = s0; i < end; i++) { const q = Math.max(-8, Math.min(7, Math.round((held[i] - f * p) / step))); const y = Math.max(-1, Math.min(1, f * p + q * step)); out.push(y); err += (y - held[i]) ** 2; p = y; }
        if (!best || err < best.err) best = { out, err };
      }
      for (let i = s0; i < end; i++) held[i] = best.out[i - s0];
      prev = held[end - 1];
    }
    const buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = held[Math.min(k - 1, Math.floor(i * VOICE_HZ / sr))];   // and held, step by step, back up to the context's rate
    return buf;
  }

  /* ───────── the notes ───────── */
  // Every note is kept until it is over: `e` is the stretch of the tune it belongs to (none for a sting).
  function keep(src, g, end, e) {
    const v = { src, g, end, e };
    voices.add(v); if (e) e.voices.add(v);
    src.onended = () => forget(v);
  }
  function forget(v) {
    if (!voices.delete(v)) return;
    try { v.g.disconnect(); } catch { /* gone */ }
    const e = v.e;
    if (e) { e.voices.delete(v); if (e.closed && !e.voices.size) drop(e); }
  }
  // shape: [[time after t, level], ...], the first is where it starts. Until then it is shut: a gain is born open,
  // and a burst of noise that the browser starts a sample before its level is set would get through at full
  function env(t, shape) {
    const g = rig.ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(Math.max(shape[0][1], 0.0001), t + shape[0][0]);
    for (let i = 1; i < shape.length; i++) g.gain.exponentialRampToValueAtTime(Math.max(shape[i][1], 0.0001), t + shape[i][0]);
    return g;
  }
  const heard = (t) => { if (sim) sim.onsets.push(t); };
  // a pulse channel's note: on at once, held, off at once. A long one of the lead's is given a little vibrato once
  // it has been held a while (it starts dead on its pitch)
  function tone(e, dest, wave, f, t, dur, L, vib) {
    const c = rig.ctx, o = c.createOscillator(), end = t + dur + 0.04;
    o.setPeriodicWave(wave); o.frequency.value = f;
    const g = env(t, [[0, 0], [0.004, L], [Math.max(0.012, dur - 0.012), L * 0.72], [dur + 0.02, 0]]);
    o.connect(g); g.connect(dest); o.start(t); o.stop(end); keep(o, g, end, e);
    if (vib) {
      const lfo = c.createOscillator(), depth = c.createGain();
      lfo.frequency.value = 6; depth.gain.value = 0;
      depth.gain.setValueAtTime(0, t + 0.16); depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.34);
      lfo.connect(depth); depth.connect(o.frequency); lfo.start(t); lfo.stop(end); keep(lfo, depth, end, e);
    }
    heard(t);
  }
  // a note that rings and dies away, for the sparkles
  function ping(dest, wave, f, t, dur, L) {
    const o = rig.ctx.createOscillator(), end = t + dur + 0.02, g = env(t, [[0, 0], [0.003, L], [dur, 0]]);
    o.setPeriodicWave(wave); o.frequency.value = f;
    o.connect(g); g.connect(dest); o.start(t); o.stop(end); keep(o, g, end, null);
    heard(t);
  }
  // the triangle: a note of the bass, or, falling to `fall`, a kick or a tom
  function tri(e, dest, f, t, dur, L, fall) {
    const o = rig.ctx.createOscillator(), end = t + dur + 0.03;
    o.setPeriodicWave(rig.tri); o.frequency.value = f;
    if (fall) { o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(fall, t + dur * 0.9); }
    const g = env(t, [[0, 0], [0.003, L], [dur * 0.8, L * 0.8], [dur, 0]]);
    o.connect(g); g.connect(dest); o.start(t); o.stop(end); keep(o, g, end, e);
    heard(t);
  }
  // a burst of the noise, from `at` seconds into it, clocked at `rate` of its full speed (slower is coarser).
  // `above` is a high-pass of its own, for a sting; the tune's drums share theirs
  function hiss(e, dest, t, dur, L, rate, at, above) {
    const c = rig.ctx, s = c.createBufferSource(), end = t + dur + 0.02, g = env(t, [[0, L], [dur, 0]]);
    s.buffer = rig.noise; s.loop = true; s.playbackRate.value = rate;
    if (above) { const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = above; s.connect(hp); hp.connect(g); } else s.connect(g);
    g.connect(dest); s.start(t, at % 1.9); s.stop(end); keep(s, g, end, e);
    heard(t);
  }

  /* ───────── the tune ───────── */
  // The tune is played in stretches, each at one speed and in one key, from a start or a change to the next change.
  // All of a stretch's notes pass through one gate of its own, so that a change can cut them on its beat.
  function open(t0, hurry, bar, tune = 'main') {
    const c = rig.ctx, g = c.createGain();
    const above = (f) => { const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = f; hp.connect(g); return hp; };
    g.connect(rig.in);
    const e = { g, hat: above(7000), snare: above(1500), crash: above(5000), t0, n: 0, from: bar * 16, hurry, tune, step: 60 / BPMS[tune][hurry ? 'frenzy' : 'calm'] / 4, voices: new Set(), closed: false };
    groups.add(e);
    return e;
  }
  function drop(e) {
    if (!groups.delete(e)) return;
    for (const node of [e.hat, e.snare, e.crash, e.g]) { try { node.disconnect(); } catch { /* gone */ } }
  }
  // A stretch ends at `at`: its gate closes over the `fade` seconds before, and whatever would have sounded past it
  // is stopped there. On a clock that stands still nothing can be timed, so it is all unplugged at once instead.
  function shut(e, at, fade) {
    e.closed = true;
    if (!sim && !kit.ticking()) {
      for (const v of [...e.voices]) { try { v.src.stop(); } catch { /* never started, or over */ } forget(v); }
      drop(e);
      return;
    }
    const from = Math.max(clock(), at - fade), p = e.g.gain;
    try { p.cancelScheduledValues(from); } catch { /* nothing to cancel */ }
    p.setValueAtTime(1, from); p.linearRampToValueAtTime(0, at);
    for (const v of e.voices) if (v.end > at) { v.end = at; try { v.src.stop(at + 0.002); } catch { /* over already */ } }
    if (!e.voices.size) drop(e);
  }

  const kick = (e, t, v) => tri(e, e.g, 150, t, 0.11, LEVEL.kick * v, 50);
  const tom = (e, t, f, v) => tri(e, e.g, f, t, 0.12, LEVEL.kick * 0.7 * v, f * 0.55);
  const snare = (e, t, v) => { hiss(e, e.snare, t, 0.12, LEVEL.snare * v, 0.5, e.n * 0.237); tri(e, e.g, 230, t, 0.05, LEVEL.kick * 0.4 * v, 120); };
  const hat = (e, t, v, long) => hiss(e, e.hat, t, long ? 0.075 : 0.026, LEVEL.hat * v, 1, e.n * 0.311 + 0.5);
  const crash = (e, t, v) => hiss(e, e.crash, t, 0.55, LEVEL.crash * v, 0.8, e.n * 0.173 + 1);
  function drum(e, what, t, v) {
    if (what === 's') snare(e, t, v); else if (what === 'k') kick(e, t, v); else tom(e, t, TOMS[what], v);
  }

  // One sixteenth of the tune: bar, step s (0..15) of it, at time t.
  function playStep(e, bar, s, t) {
    const hot = e.hurry, round = seq.round, sec = bar >> 3, inSec = bar & 7, k = hot ? LIFT : 0, d = e.step, ch = chordAt(bar, s);
    const first = e.n === 0;                               // the first step after a start or a change of speed
    // The drums. Calm: kick on one, three and three-and, snare on two and four, hats in eighths. The frenzy: the kick
    // on every beat, hats in sixteenths with the off-beat one left open, and ghosts of the snare. A fill closes
    // every section (in the frenzy, a roll every four bars too).
    const bare = !hot && round % 3 === 2 && sec === 0 && inSec < 4;   // every third time round, the hook opens without kick and snare
    const fill = inSec === 7 && s >= 8 ? FILLS[(round * 3 + sec) % FILLS.length] : inSec === 3 && s >= 12 && (hot || bare) ? ROLL : null;
    if (fill) {
      if (fill[s]) drum(e, fill[s], t, 0.75 + (0.25 * (s - 8)) / 7);                // louder as it goes
    } else {
      if (!bare) {
        if (hot ? s % 4 === 0 || (s === 14 && bar & 1) : s === 0 || s === 8 || s === (sec === 2 ? 6 : 10) || (s === 14 && pick(round, bar, 3) === 0)) kick(e, t, s % 8 === 0 ? 1 : 0.8);
        if (s === 4 || s === 12) snare(e, t, 1);
        else if (hot && ((s === 7 && bar & 1) || (s === 15 && !(bar & 1)))) snare(e, t, 0.45);
      }
      if (hot) hat(e, t, s % 4 === 2 ? 1 : s % 2 ? 0.55 : 0.7, s % 4 === 2);
      else if (s % 2 === 0) hat(e, t, s % 4 ? 0.7 : 1, s === 14 && !!(bar & 1) && !bare);
      else if (sec === 2 && (s === 7 || s === 15)) hat(e, t, 0.5, false);
    }
    if (s === 0 && (first || inSec === 0)) crash(e, t, (first ? 1.3 : 1) * (hot ? 1 : 0.7));
    // The bass, on the triangle. Calm: its low note on the beats and the octave between them; in threes under the
    // bridge. The frenzy: a gallop. Over a section's last two beats it runs up the chord into the next.
    const low = ch.b + k;
    let note = null;
    if (inSec === 7 && s >= 8) { if (s % 2 === 0) note = [ch.up[(s - 8) >> 1] + k, 2]; }
    else if (hot) { const q = s & 3; if (q === 0) note = [low + (s & 4 ? 12 : 0), 2]; else if (q >= 2) note = [low, 1]; }
    else if (sec === 2 || (sec === 1 && round & 1)) { if (THREES[s]) note = [low + THREES[s][0], THREES[s][1]]; }
    else if (s % 2 === 0) note = [low + (s & 2 ? 12 : 0), 2];
    if (note) tri(e, e.g, hz(note[0]), t, note[1] * d * 0.86, LEVEL.bass * (note[0] > low ? 0.85 : 1));
    // The second pulse (see ROLES).
    const role = hot ? 'fast' : ROLES[sec][round & 1], turn = (round + sec) % 3;
    if (role === 'fast') tone(e, e.g, rig.p12, hz(ch.v[FAST[turn][s & 3]] + k), t, d * 0.8, LEVEL.arp * 0.9);
    else if (role === 'arp' && s % 2 === 0) tone(e, e.g, rig.p12, hz(ch.v[ARPS[turn][s >> 1]] + k), t, d * 1.2, LEVEL.arp);
    else if (role === 'wide' && WIDE[s] !== undefined) tone(e, e.g, rig.p12, hz(ch.v[WIDE[s]] + k), t, d * 2.2, LEVEL.arp * 1.1);
    // The tune, on the lead: a quarter pulse, or (every other time round, and the other way about in the bridge) the
    // rounder half pulse, which is as loud at a lower level. The frenzy always takes the brighter one.
    const bright = hot || ((round + (sec === 2 ? 1 : 0)) & 1) === 0, L = LEVEL.lead * (bright ? 1 : 0.62);
    for (const [at, len, m] of line(bar, round)) {
      if (at !== s) continue;
      const f = hz(m + k), dur = len * d * 0.92;
      tone(e, e.g, bright ? rig.p25 : rig.p50, f, t, dur, L, !hot && len >= 6);
      if (role === 'under') tone(e, e.g, rig.p12, hz(under(m, ch.v) + k), t, dur, LEVEL.lead * 0.5);
      if (role === 'echo') tone(e, e.g, rig.p12, f, t + 3 * d, Math.min(len, 3) * d * 0.9, LEVEL.lead * 0.4);
    }
  }

  // One sixteenth of the Beat Beat tune (see DEEP_ROOT). The frenzy plays it all as the drop, lifted, the kick on every
  // beat and the hats in sixteenths.
  function playDeep(e, bar, s, t) {
    const hot = e.hurry, k = hot ? LIFT : 0, d = e.step, drop = hot || isDrop(bar), first = e.n === 0, root = DEEP_ROOT[bar] + k;
    if (s === 0 && (first || (bar & 3) === 0 && drop)) crash(e, t, first ? 1.2 : 0.9);
    if (drop) {
      if (s === 0 || s === 10 || (s === 3 && bar & 1) || (hot && s === 4)) kick(e, t, s === 0 ? 1 : 0.85);
      if (s === 8) snare(e, t, 1.1);
      else if (s === 15 && bar & 1) snare(e, t, 0.4);
      if (hot || s % 2 === 0 || (bar & 1 && s >= 12)) hat(e, t, s % 4 === 2 ? 0.9 : 0.55, s === 6 || s === 14);
      const rate = WOB[bar & 3][s >> 2], q = s & 3;
      if (rate) {
        const wide = rate === 4 ? !(q & 1) : q < 2, wave = rate === 1 ? [rig.p12, rig.p25, rig.p50, rig.p25][q] : wide ? rig.p50 : rig.p12;
        const L = LEVEL.wob * (rate === 1 ? 0.7 + 0.1 * q : wide ? 1 : 0.55);
        tone(e, e.g, wave, hz(root), t, d * 0.94, L);
        tone(e, e.g, rig.p25, hz(root + 12), t, d * 0.9, L * 0.35);          // an octave up, soft: what a phone's speaker hears of it
        if (q === 0) tri(e, e.g, hz(root), t, d * 3.6, LEVEL.bass * 0.8);
      }
    } else {
      if (s === 0) { kick(e, t, 0.7); tri(e, e.g, hz(root + 12), t, d * 14, LEVEL.bass * 0.75); }
      if (s === 8) snare(e, t, 0.55);
      if (s % 4 === 2) hat(e, t, 0.5, false);
    }
    const notes = drop ? STABS[bar & 1] : (bar & 3) === 3 ? CREEP_TURN : CREEP[bar & 1];
    for (const [at, len, m] of notes) {
      if (at !== s) continue;
      tone(e, e.g, drop ? rig.p25 : rig.p12, hz(m + k), t, len * d * (drop ? 0.8 : 0.6), LEVEL.lead * (drop ? 0.8 : 0.95));
      if (!drop) tone(e, e.g, rig.p12, hz(m + k), t + 3 * d, len * d * 0.5, LEVEL.lead * 0.35);   // its echo, down the tunnel
    }
  }

  // The final tune (Marcos, 5 Dec: "a mix of the underground song but more tempo, gotta sound like last stage"): the
  // Beat Beat tune's sixteen bars, its notes and its wobble, played as a last level's. At 160 (184 in a hurry, a whole
  // tone up, all drop), the half time gone: a kick on every beat, the snare on two and four, the hats in sixteenths.
  // The creep becomes a run-up: its line an octave up and pushed, the bass at a gallop under it. Over the drops, and
  // over the second run-up, a run of sixteenths up and down each bar's chord. Every fourth bar ends in a snare roll,
  // the round's last bar in a longer one.
  const FINAL_THIRD = { 40: 3, 36: 4, 38: 4, 43: 4, 42: 3, 35: 4 };   // each bar's chord, minor or major, by its bass note
  function playFinal(e, bar, s, t) {
    const hot = e.hurry, k = hot ? LIFT : 0, d = e.step, drop = hot || isDrop(bar), first = e.n === 0, r = DEEP_ROOT[bar], root = r + k, q = s & 3;
    if (s === 0 && (first || (bar & 3) === 0 || drop && !(bar & 1))) crash(e, t, first ? 1.2 : 0.85);
    if (q === 0 || drop && bar & 1 && (s === 10 || s === 14)) kick(e, t, s === 0 ? 1 : 0.9);
    if (bar === 15 && s >= 8) snare(e, t, 0.45 + (s - 8) * 0.08);
    else if ((bar & 3) === 3 && s >= 12) snare(e, t, 0.6 + (s - 12) * 0.12);
    else if (s === 4 || s === 12) snare(e, t, drop ? 1.1 : 0.85);
    hat(e, t, q === 2 ? 0.9 : 0.5, s % 8 === 6);
    if (drop) {
      const rate = WOB[bar & 3][s >> 2];
      if (rate) {
        const wide = rate === 4 ? !(q & 1) : q < 2, wave = rate === 1 ? [rig.p12, rig.p25, rig.p50, rig.p25][q] : wide ? rig.p50 : rig.p12;
        const L = LEVEL.wob * (rate === 1 ? 0.7 + 0.1 * q : wide ? 1 : 0.55);
        tone(e, e.g, wave, hz(root), t, d * 0.94, L);
        tone(e, e.g, rig.p25, hz(root + 12), t, d * 0.9, L * 0.35);
      }
      if (q === 0 || q === 3) tri(e, e.g, hz(root), t, d * (q === 0 ? 2.6 : 0.8), LEVEL.bass * 0.8);
    } else if (q !== 1) tri(e, e.g, hz(root + (q === 2 ? 12 : 0)), t, d * (q === 3 ? 0.8 : 1.6), LEVEL.bass * 0.8);   // the gallop
    const notes = drop ? STABS[bar & 1] : (bar & 3) === 3 ? CREEP_TURN : CREEP[bar & 1];
    for (const [at, len, m] of notes) {
      if (at !== s) continue;
      const f = hz(m + k + (drop ? 0 : 12));
      tone(e, e.g, rig.p25, f, t, len * d * 0.85, LEVEL.lead * 0.85);
      tone(e, e.g, rig.p12, f, t + 2 * d, len * d * 0.5, LEVEL.lead * 0.3);
    }
    if (drop || bar >= 8) {
      const ch = [0, FINAL_THIRD[r] || 3, 7, 12], i = (s >> 2) & 1 ? 3 - q : q;
      tone(e, e.g, rig.p12, hz(root + 24 + ch[i]), t, d * 0.7, LEVEL.arp * (drop ? 1 : 0.8));
    }
  }

  // A time for a note: on a sample of the context, a quarter of one early. However the browser rounds it, the note,
  // its pitch and its loudness then all start on the same sample, so a stretch of the tune sounds the same wherever
  // on the clock it starts.
  const onSample = (t) => (Math.round(t * rig.ctx.sampleRate) - 0.25) / rig.ctx.sampleRate;
  // Everything due up to a little ahead of `now` is put on the clock. A step the page was too late for is dropped:
  // the beat keeps its place. With the sound off the steps go by and nothing is made.
  function pump(now) {
    const e = seq.e, quiet = off();
    if (!e) return;
    const N = e.tune === 'main' ? STEPS : DEEP_STEPS, play = e.tune === 'deep' ? playDeep : e.tune === 'final' ? playFinal : playStep;
    for (;;) {
      const t = e.t0 + e.n * e.step;
      if (t >= now + AHEAD) break;
      const pos = (e.from + e.n) % N;
      if (t >= now - LATE && !quiet) play(e, pos >> 4, pos & 15, onSample(t));
      e.n++;
      if ((e.from + e.n) % N === 0) seq.round++;
    }
  }
  // The speed changes, or the tune: on the first beat far enough ahead, the stretch being played is cut (what was
  // already scheduled past that beat with it) and the next one starts there from the top of a section: the hook for
  // the frenzy, the bridge for the way back; in the Beat Beat tune the drop, and the second creep. Another tune starts
  // from its top (its drop, in a hurry).
  function change(now) {
    const old = seq.e, beat = old.step * 4, tn = tuneWant, fresh = old.tune !== tn;
    const beats = Math.max(0, Math.ceil((now + LEAD - old.t0) / beat - 1e-9)), at = old.t0 + beats * beat;
    shut(old, at, CUT);
    seq.round = fresh ? 0 : seq.round + 1;
    const bar = tn !== 'main' ? (want ? DEEP_DROP : fresh ? 0 : 8) : want || fresh ? 0 : BRIDGE;
    seq.e = open(at, want, bar, tn);
    if (sim) sim.changes.push({ asked: now, at, hurry: want, tune: tn, beats, bar, round: seq.round });
  }
  function tick() {
    const c = kit.ctx();
    if (dead || !c || !kit.ticking() || !build()) return;  // a clock that stands still: nothing is put on it, the tune waits
    const now = c.currentTime;
    if (!seq.e) seq.e = open(now + 0.06, want, 0, tuneWant);
    else if (seq.e.hurry !== want || seq.e.tune !== tuneWant) change(now);
    pump(now);
  }
  function halt(fade) {
    if (timer) { clearInterval(timer); timer = 0; }
    if (rig) { const at = clock() + fade; for (const e of [...groups]) shut(e, at, fade); }
    if (seq.e) { seq.e = null; seq.round++; }              // the next start is a new time round
  }

  // The announcer's line (VOICE), `delay` s from now: one at a time, a new one cutting the last, the tune a step back
  // under it. Its length, or 0 when not heard. Asked for before the take is made (its first line, as Rush comes up), it
  // is owed and said once it is, if within a moment and a half.
  function speak(name, delay = 0) {
    const c = ready(), span = VOICE[name]; if (!c || !span) return 0;
    voicePrep();
    if (!vo.buf || vo.ctx !== c) { if (vo.raw || vo.busy) vo.owed = { name, until: c.currentTime + delay + 1.5 }; return 0; }
    vo.owed = null;
    const t = c.currentTime + 0.01 + delay, len = span[1] - span[0];
    if (vo.now) { try { vo.now.stop(t); } catch { /* over */ } }
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = vo.buf; g.gain.value = LEVEL.voice; src.connect(g); g.connect(rig.sfx);
    src.start(t, span[0], len); keep(src, g, t + len, null); vo.now = src;
    const p = rig.out.gain;
    p.cancelScheduledValues(t); p.setTargetAtTime(LEVEL.tune * LEVEL.duck, t, 0.03); p.setTargetAtTime(LEVEL.tune, t + len, 0.15);
    return len;
  }

  /* ───────── the stings ───────── */
  // A sting is made only on a clock that moves and with the sound on: asked for otherwise, it is dropped.
  function ready() {
    if (dead || off() || !build() || !kit.ticking()) return null;
    return rig.ctx;
  }
  const fresh = (n, last) => { const k = Math.floor(Math.random() * (n - 1)); return k >= last && last >= 0 ? k + 1 : k; };
  const loose = () => 0.9 + Math.random() * 0.2;

  const api = {
    /** The Rush tune, on or off. On: from the top, once the audio's clock moves. Off: it fades out at once. */
    music(on) {
      if (dead) return;
      wanted = !!on;
      if (!wanted) halt(FADE);
      else if (!timer) { timer = setInterval(tick, EVERY); tick(); }
    },
    /** The frenzy, on or off. It is taken up at the scheduler's next look, and lands on a beat (see change). */
    hurry(on) { want = !!on; },
    /** Which tune: 'main', 'deep' (Beat Beat's) or 'final' (its remix). Taken up as the frenzy is, on a beat; a run that starts plays it from its top. */
    tune(name) { tuneWant = name === 'deep' || name === 'final' ? name : 'main'; },
    /** Where the tune is, in beats from its top, as it is heard now; null when nothing is playing on a moving clock. */
    pulse() {
      const e = seq.e;
      if (dead || !e || !rig || sim || !kit.ticking() || rig.ctx.state !== 'running') return null;
      const now = rig.ctx.currentTime - (rig.ctx.outputLatency || rig.ctx.baseLatency || 0);
      return now < e.t0 ? null : (e.from + (now - e.t0) / e.step) / 4;
    },
    /** Where the announcer's take is (an address, or the take itself as a data: URL): fetched now, made ready when it can be. */
    voice(url) { if (!dead) voiceLoad(url); },
    /** The announcer says a line of VOICE's (rush, oneFace, ... beaten), `delay` seconds from now; one line at a time, a
     *  new one cutting the last. The tune steps back under it. Returns how long it lasts (0: not heard: no take yet, muted, a still clock). */
    say: speak,
    /** START!: four quick notes up the chord of the key being played, the last held, with its lower third. */
    start() {
      const c = ready(); if (!c) return;
      const t = onSample(c.currentTime + 0.006), k = want ? LIFT : 0, L = LEVEL.sting * 0.9, d = 0.058, dest = rig.sfx;
      [[79, 76], [84, 79], [88, 84], [91, 88]].forEach(([m, u], i) => {
        const dur = i === 3 ? 0.26 : d * 0.9, v = (0.8 + i * 0.07) * loose();
        tone(null, dest, rig.p25, hz(m + k), t + i * d, dur, L * v);
        tone(null, dest, rig.p12, hz(u + k), t + i * d, dur, L * 0.6 * v);
      });
      tri(null, dest, hz(55 + k), t, d * 2.6, L * 1.4);
      tri(null, dest, hz(60 + k), t + 3 * d, 0.24, L * 1.5);
      hiss(null, dest, t + 3 * d, 0.09, L * 0.5, 1, Math.random() * 1.5, 6000);
    },
    /** A stage cleared: four high notes running up, the top one left ringing, and a soft echo of the last two. */
    clear() {
      const c = ready(); if (!c) return;
      lastSparkle = fresh(SPARKLES.length, lastSparkle);
      const notes = SPARKLES[lastSparkle], t = onSample(c.currentTime + 0.006), L = LEVEL.sting * 1.6, d = 0.05 + Math.random() * 0.008, dest = rig.sfx;
      notes.forEach((m, i) => ping(dest, rig.p12, hz(m), t + i * d, i === 3 ? 0.22 : 0.07, L * (0.75 + i * 0.08) * loose()));
      ping(dest, rig.p12, hz(notes[2]), t + 3 * d + 0.1, 0.06, L * 0.3);
      ping(dest, rig.p12, hz(notes[3]), t + 4 * d + 0.1, 0.16, L * 0.3);
    },
    /** TIME'S UP: the tune stops dead. After a breath, four steps down in thirds, then do, sol and a long low do. */
    over() {
      wanted = false;
      const k = want ? LIFT : 0;
      halt(DEAD);
      want = false; tuneWant = 'main';                     // the next run starts calm, on the first tune
      const c = ready(); if (!c) return;
      const t = onSample(c.currentTime + 0.3), L = LEVEL.sting, s = 0.105, w = 0.16, dest = rig.sfx;
      [79, 78, 77, 76].forEach((m, i) => {
        tone(null, dest, rig.p25, hz(m + k), t + i * s, s * 0.9, L);
        tone(null, dest, rig.p12, hz(m - 3 + k), t + i * s, s * 0.9, L * 0.7);
      });
      [[72, w * 0.9], [67, w * 0.9], [60, 0.6]].forEach(([m, dur], i) => {
        tone(null, dest, rig.p50, hz(m + k), t + 4 * s + i * w, dur, L * 0.6);
        tri(null, dest, hz(m - 12 + k), t + 4 * s + i * w, dur, L * 1.8);
      });
      hiss(null, dest, t + 4 * s + 2 * w, 0.2, L * 0.9, 0.12, Math.random() * 1.5);
    },
    /** Rush beaten: the fanfare (see FANFARE), in the key being played, `delay` seconds from now (after the announcer's
     *  line). The tune steps aside at once and comes back after. */
    beat(delay = 0) {
      const c = ready(); if (!c) return;
      const now = c.currentTime, t = onSample(now + 0.06 + delay), k = want ? LIFT : 0, L = LEVEL.sting * 0.85, s = 0.1, dest = rig.sfx, p = rig.out.gain;
      p.cancelScheduledValues(now); p.setTargetAtTime(0.0001, now, 0.012); p.setTargetAtTime(LEVEL.tune, t + 3.05, 0.12);   // the tune is out of the way before the first note (and the line before it)
      for (const [at, len, m] of FANFARE.lead) tone(null, dest, rig.p25, hz(m + k), t + at * s, len * s * 0.9, L, len >= 8);
      for (const [at, len, m] of FANFARE.under) tone(null, dest, rig.p12, hz(m + k), t + at * s, len * s * 0.85, L * 0.6);
      for (const [at, len, m] of FANFARE.bass) tri(null, dest, hz(m + k), t + at * s, len * s * 0.9, L * 2);
      for (const [at, what] of Object.entries(FANFARE.drums)) {
        const u = t + at * s;
        if (what === 'k') tri(null, dest, 150, u, 0.11, L * 2.6, 50);
        else if (what === 's') hiss(null, dest, u, 0.11, L * (at >= 18 ? 0.7 + (at - 18) * 0.15 : 1.1), 0.5, Math.random() * 1.5, 1500);
        else hiss(null, dest, u, 0.7, L * 0.9, 0.8, Math.random() * 1.5, 5000);
      }
    },
    /**
     * For a test with an offline context: `secs` seconds of the tune, scheduled at once through the same steps the
     * timer takes, on a clock counted here. `changes` are [seconds, hurry] pairs, as if hurry() were called then;
     * `round` and `bar` say where it starts. It reports when each note starts and where each change landed.
     */
    renderFor(secs, { hurry = false, changes = [], round = 0, bar = 0, tune = 'main' } = {}) {
      const c = kit.ctx(), Offline = typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : null;
      if (dead || !c || !Offline || !(c instanceof Offline) || !build()) return null;
      halt(0);
      want = !!hurry; seq.round = round; tuneWant = tune === 'deep' || tune === 'final' ? tune : 'main';
      sim = { t: 0, onsets: [], changes: [] };
      seq.e = open(0.05, want, bar, tuneWant);
      const due = changes.slice().sort((a, b) => a[0] - b[0]);
      for (let t = 0; t < secs; t += EVERY / 1000) {
        sim.t = t;
        while (due.length && due[0][0] <= t) want = !!due.shift()[1];
        if (seq.e.hurry !== want) change(t);
        pump(t);
      }
      const log = sim; sim = null;
      const onsets = [...new Set(log.onsets.map((t) => Math.round(t * 1e5) / 1e5))].sort((a, b) => a - b);
      return { start: 0.05, bpm: { ...BPM }, lift: LIFT, onsets, changes: log.changes };
    },
    /** For a test: what is playing, and what is still running (the timer, the notes not yet over). */
    now() {
      const e = seq.e, pos = e ? (e.from + e.n) % (e.tune === 'main' ? STEPS : DEEP_STEPS) : 0;
      return { on: wanted, playing: !!e, hurry: e ? e.hurry : want, tune: e ? e.tune : tuneWant, bar: pos >> 4, round: seq.round, timers: timer ? 1 : 0, voices: voices.size, groups: groups.size };
    },
    /** Everything let go, without a sound: the timer, every note, the band itself. */
    dispose() {
      wanted = false;
      if (timer) { clearInterval(timer); timer = 0; }
      unbuild();
      dead = true;
    },
  };
  return api;
}
