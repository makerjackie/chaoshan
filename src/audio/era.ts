/** The sounds of the era as data: tunes that come out of loudspeakers, radios and
 * cassette players, and the calls (吆喝) of the people who walk the streets.
 *
 * Everything here is an original composition written in a period *style*: no real
 * song, broadcast or melody. A hometown pack (another city, another decade) swaps
 * this whole table; the players in era-music.ts / singer.ts / emitters.ts only read it.
 *
 * Note strings: tokens separated by spaces. `C4`, `F#4`, `Bb3` (C4 = midi 60), a chord
 * `C4+E4+G4`, a rest `-`, a percussion hit `x` (soft) or `X` (accent). `:n` holds the
 * token for n steps (default 1). `|` is a bar line and is ignored. */

export type Instrument =
  | 'brass' | 'accordion' | 'tuba' | 'snare' | 'bassdrum' | 'cymbal'
  | 'epiano' | 'strings' | 'bass' | 'voice'
  | 'jinghu' | 'pluck' | 'woodblock' | 'clapper' | 'gong' | 'biggong'
  | 'kick' | 'clap' | 'hat' | 'openhat' | 'synthbass' | 'lead' | 'stab'
  | 'horn' | 'timpani' | 'harp';

/** The thing the tune comes out of. Each has its own filter chain. */
export type Device = 'loudspeaker' | 'radio' | 'transistor' | 'cassette' | 'cinema';

export interface TuneVoice {
  instrument: Instrument;
  notes: string;
  /** 0..1 loudness of the part. */
  gain?: number;
  /** Singing parts: which singer, which vowel(s) to hum. */
  singer?: SingerId;
  vowels?: string;
  /** Chance (0..1) that the part sits out a whole pass of the loop (variation). */
  rest?: number;
}

export interface Tune {
  /** Seconds per step. */
  step: number;
  device: Device;
  voices: TuneVoice[];
  /** Delay every odd step by this fraction of a step. */
  swing?: number;
}

export type TuneId = 'march' | 'ballad' | 'opera' | 'disco' | 'film';

// ------------------------------------------------------------------ parsing
export interface SeqEvent { start: number; steps: number; midi: number[]; accent: boolean; hit: boolean }

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C4" -> 60, "F#4" -> 66, "Bb3" -> 58. NaN for anything else. */
export function noteMidi(name: string): number {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(name.trim());
  if (!match) return Number.NaN;
  return 12 * (Number(match[3]) + 1) + NOTE_INDEX[match[1]] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
}

/** Parse a note string into timed events (rests are dropped, but advance time). */
export function parseSeq(text: string): { events: SeqEvent[]; steps: number } {
  const events: SeqEvent[] = [];
  let cursor = 0;
  for (const raw of text.split(/\s+/)) {
    const token = raw.trim();
    if (!token || token === '|') continue;
    const [body, holdText] = token.split(':');
    const steps = holdText === undefined ? 1 : Number(holdText);
    if (!(steps > 0)) throw new Error(`Bad duration in "${token}"`);
    if (body !== '-') {
      if (body === 'x' || body === 'X') events.push({ start: cursor, steps, midi: [], accent: body === 'X', hit: true });
      else {
        const midi = body.split('+').map(noteMidi);
        if (midi.some(Number.isNaN)) throw new Error(`Bad note "${token}"`);
        events.push({ start: cursor, steps, midi, accent: false, hit: false });
      }
    }
    cursor += steps;
  }
  return { events, steps: cursor };
}

/** Loop length of a tune in steps: every voice must divide it. */
export function tuneSteps(tune: Tune): number {
  return Math.max(...tune.voices.map(voice => parseSeq(voice.notes).steps));
}

// --------------------------------------------------------- accompaniment helpers
type Chord = [number, number, number];
const CHORD_SHAPES: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] };
/** "Bb" -> [Bb, D, F] above `octave`'s C. */
function chord(name: string, octave: number): Chord {
  const match = /^([A-G](?:#|b)?)(m|7)?$/.exec(name);
  if (!match) throw new Error(`Bad chord ${name}`);
  const root = noteMidi(`${match[1]}${octave}`);
  const shape = CHORD_SHAPES[match[2] ?? ''];
  return [root + shape[0], root + shape[1], root + shape[2]];
}
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
/** 60 -> "C4" (inverse of noteMidi). */
export const midiName = (midi: number): string => `${NAMES[((Math.round(midi) % 12) + 12) % 12]}${Math.floor(Math.round(midi) / 12) - 1}`;
const nameOf = midiName;

/** Expand a chord chart ("F:4 Bb:4 …", durations in steps) with a per-chord pattern function. */
function comp(chart: string, octave: number, pattern: (c: Chord, steps: number) => string): string {
  return chart.trim().split(/\s+/).map(token => {
    const [name, hold] = token.split(':');
    return pattern(chord(name, octave), Number(hold ?? 4));
  }).join(' | ');
}
const hold = (c: Chord, steps: number) => `${c.map(nameOf).join('+')}:${steps}`;
const root = (c: Chord, steps: number) => `${nameOf(c[0])}:${steps}`;
const repeat = (bar: string, count: number) => Array.from({ length: count }, () => bar).join(' | ');

// --------------------------------------------------------------------- tunes
// 大喇叭: a bright brass-band march in F, oom-pah under it. A B A, 24 bars of 2/4.
const MARCH_A = 'C5:2 A4 C5 | F5:2 E5 D5 | C5:2 A4 F4 | G4:4 | A4 Bb4 C5 D5 | C5 A4 F4 A4 | G4 E4 C4 E4 | F4:4';
const MARCH_B = 'D5:2 D5 E5 | F5:2 D5 Bb4 | C5:2 C5 D5 | E5 C5 G4 C5 | D5:2 Bb4 D5 | C5:2 A4 F4 | G4 A4 Bb4 E4 | F4:2 -:2';
const MARCH_CHART_A = 'F:4 Bb:4 F:4 C:4 F:4 F:4 C:4 F:4';
const MARCH_CHART_B = 'Bb:4 Bb:4 F:4 C:4 Bb:4 F:4 C:4 F:4';
const MARCH_CHART = `${MARCH_CHART_A} ${MARCH_CHART_B} ${MARCH_CHART_A}`;

// 窗台收音机: a slow ballad in D, e-piano arpeggios and a string pad under a hummed tune.
const BALLAD_CHART = 'D:8 Bm:8 G:8 A:8 D:8 F#m:8 G:4 A:4 D:8';
const BALLAD_TUNE = 'F#4:3 E4 D4:2 E4:2 | F#4:2 A4:2 B4:3 A4 | B4:2 A4 F#4 E4:2 D4:2 | E4:6 -:2 | '
  + 'F#4:3 A4 D5:2 C#5 B4 | A4:3 F#4 A4:4 | B4:2 A4:2 G4:2 E4:2 | D4:6 -:2';

// 戏匣子: an opera-style piece: clapper and gongs open, the fiddle plays, a singer answers.
const OPERA_INTRO = 'X x x x | X:2 x x';
const OPERA_FIDDLE = 'A5 B5 A5:2 F#5 E5 D5:2 | E5 F#5 A5 B5 A5:4 | D6:2 B5 A5 B5 A5 F#5:2 | E5:3 F#5 E5 D5 B4:2 | A4:2 B4 D5 E5:2 F#5 E5 | D5:8';
const OPERA_SONG = 'A5:4 B5:2 A5:2 | F#5:6 E5:2 | D5:3 E5 F#5:2 A5:2 | E5:8';

// 录音机: a 90s dance-pop groove in A minor on 16th steps. Lead, break, lead.
const DISCO_CHART = 'Am:16 F:16 G:16 Em:16 Am:16 F:16 G:16 E:16';
const DISCO_LEAD_1 = 'A4:2 C5:2 E5:4 D5:2 C5:2 B4:2 C5:2 | A4:6 -:2 F4:2 A4:2 C5:2 A4:2 | B4:2 D5:2 G5:4 F5:2 E5:2 D5:2 B4:2 | E5:8 -:4 E5:2 G5:2';
const DISCO_LEAD_2 = 'A5:4 G5:2 E5:2 C5:4 E5:4 | F5:4 E5:2 C5:2 A4:4 C5:2 D5:2 | E5:2 D5:2 B4:2 G4:2 B4:4 D5:4 | G#4:8 B4:4 E5:4';
const DISCO_END = 'A5:4 G5:2 E5:2 C5:4 E5:4 | F5:4 E5:2 C5:2 A4:4 C5:2 D5:2 | E5:2 D5:2 B4:2 G4:2 B4:4 D5:4 | A4:12 -:4';

// 露天电影: a sweeping film cue in C: strings, a horn tune, harp runs and a timpani roll.
const FILM_CHART = 'C:8 Am:8 F:8 G:8 C:8 E:8 Am:8 F:4 G:4 C:8';
const FILM_HORN = 'G4:4 C5:2 D5:2 | E5:6 D5 C5 | A4:4 C5:2 F5:2 | E5:4 D5:4 | G4:4 C5:2 E5:2 | B4:4 G#4:4 | A4:3 B4 C5:2 E5:2 | D5:4 F5:4 | E5:8';

export const GENERIC_TUNES: Record<TuneId, Tune> = {
  march: {
    step: 0.25, device: 'loudspeaker',
    voices: [
      { instrument: 'brass', notes: `${MARCH_A} | ${MARCH_B} | ${MARCH_A}`, gain: 1 },
      { instrument: 'accordion', notes: comp(MARCH_CHART, 4, c => `- ${hold(c, 1)} - ${hold(c, 1)}`), gain: 0.55, rest: 0.25 },
      { instrument: 'tuba', notes: comp(MARCH_CHART, 2, c => `${nameOf(c[0])} - ${nameOf(c[2])} -`), gain: 0.8 },
      { instrument: 'snare', notes: repeat('X - x x', 24), gain: 0.55 },
      { instrument: 'bassdrum', notes: repeat('x - - -', 24), gain: 0.6 },
      { instrument: 'cymbal', notes: 'X -:31 | X -:31 | X -:31', gain: 0.35 },
    ],
  },
  ballad: {
    step: 0.375, device: 'radio', swing: 0.08,
    voices: [
      { instrument: 'voice', notes: BALLAD_TUNE, singer: 'radioSinger', vowels: 'a u o a i a u a', gain: 1.4 },
      { instrument: 'epiano', notes: comp(BALLAD_CHART, 4, (c, steps) => {
        const p = [c[0] - 12, c[2] - 12, c[0], c[1], c[2], c[1], c[0], c[2] - 12];
        return p.slice(0, steps).map(nameOf).join(' ');
      }), gain: 0.55 },
      { instrument: 'strings', notes: comp(BALLAD_CHART, 4, hold), gain: 0.45 },
      { instrument: 'bass', notes: comp(BALLAD_CHART, 2, (c, steps) => steps >= 8 ? `${nameOf(c[0])}:6 ${nameOf(c[2] - 12)}:2` : root(c, steps)), gain: 0.32 },
    ],
  },
  opera: {
    step: 0.21, device: 'transistor',
    voices: [
      { instrument: 'jinghu', notes: `-:8 | ${OPERA_FIDDLE} | ${OPERA_SONG} | -:8`, gain: 0.85 },
      { instrument: 'voice', notes: `-:8 | -:48 | ${OPERA_SONG} | -:8`, singer: 'operaSinger', vowels: 'a i a o a', gain: 0.85 },
      { instrument: 'pluck', notes: `-:8 | ${OPERA_FIDDLE} | -:32 | -:8`, gain: 0.35, rest: 0.4 },
      { instrument: 'clapper', notes: `${OPERA_INTRO} | ${repeat('X - x -', 20)} | ${OPERA_INTRO}`, gain: 0.8 },
      { instrument: 'woodblock', notes: `x x x x x x x x | ${repeat('- x - x', 20)} | x x x x x x x x`, gain: 0.45 },
      { instrument: 'gong', notes: `-:4 X:4 | ${repeat('-', 76)} | X:4 | -:4 X:4`, gain: 0.7 },
      { instrument: 'cymbal', notes: `-:6 X:2 | ${repeat('-', 80)} | -:6 X:2`, gain: 0.45 },
      { instrument: 'biggong', notes: `-:88 X:8`, gain: 0.6 },
    ],
  },
  disco: {
    step: 0.121, device: 'cassette',
    voices: [
      { instrument: 'lead', notes: `${DISCO_LEAD_1} | ${DISCO_LEAD_2} | -:64 | ${DISCO_END}`, gain: 0.9 },
      { instrument: 'stab', notes: comp(`${DISCO_CHART} ${DISCO_CHART}`, 4, c => `${hold(c, 3)} ${hold(c, 3)} - ${hold(c, 2)} -:3 ${hold(c, 2)} -:2`), gain: 0.4 },
      { instrument: 'synthbass', notes: comp(`${DISCO_CHART} ${DISCO_CHART}`, 2, c => repeat(`${nameOf(c[0])} - ${nameOf(c[0] + 12)} -`, 4)), gain: 0.45 },
      { instrument: 'kick', notes: repeat('X - - - x - - - X - - - x - - -', 16), gain: 0.5 },
      { instrument: 'clap', notes: repeat('- - - - X - - - - - - - X - - -', 16), gain: 0.6 },
      { instrument: 'hat', notes: repeat('x - X - x - X - x - X - x - X x', 16), gain: 0.35 },
      { instrument: 'openhat', notes: repeat('- - - - - - - - - - - - - - X -', 16), gain: 0.3, rest: 0.5 },
    ],
  },
  film: {
    step: 0.45, device: 'cinema',
    voices: [
      { instrument: 'horn', notes: FILM_HORN, gain: 1.1 },
      { instrument: 'strings', notes: comp(FILM_CHART, 4, hold), gain: 0.65 },
      { instrument: 'bass', notes: comp(FILM_CHART, 2, root), gain: 0.3 },
      { instrument: 'harp', notes: `${comp('C:8', 4, c => [c[0], c[1], c[2], c[0] + 12, c[1] + 12, c[2] + 12, c[0] + 24].map(nameOf).join(' ') + ' -')} | -:24 | ${comp('C:8', 4, c => [c[0], c[1], c[2], c[0] + 12, c[1] + 12, c[2] + 12, c[0] + 24].map(nameOf).join(' ') + ' -')} | -:32`, gain: 0.45 },
      { instrument: 'timpani', notes: `X:8 | -:48 | x x x x X:2 x x | X:8`, gain: 0.55 },
    ],
  },
};

// ---------------------------------------------------------------------- calls
/** Who sings: formant scale, base pitch shift and voice character. */
export type SingerId = 'man' | 'oldman' | 'woman' | 'radioSinger' | 'operaSinger';

/** One sung syllable: optional onset consonant (pinyin initial), a pinyin final, a pitch and a length. */
export interface CallSyllable {
  /** Pinyin initial: b p m f d t n l g k h j q x zh ch sh r z c s y w, or none. */
  on?: string;
  /** Pinyin final, e.g. 'a', 'ian', 'iang', 'ii' (the buzzed vowel after z/c/s/zh/ch/sh). */
  v: string;
  note: string;
  /** Seconds. */
  dur: number;
  /** Semitones the pitch falls (negative) or rises at the end of a long note. */
  bend?: number;
  /** Silence after this syllable, seconds. */
  gap?: number;
}

export type CallId = 'knife' | 'icepop' | 'popcorn' | 'melon' | 'junk' | 'bike' | 'dinner' | 'douhua';

export interface Call {
  singer: SingerId;
  /** Story text key of the subtitle bubble. */
  text: string;
  syllables: CallSyllable[];
  /** A sound that goes with the trade: the junk man's clapper, the ice-pop box knock. */
  extra?: 'clapper' | 'knock' | 'bell';
}

/** Kids' names a mother calls at dusk (阿杰、阿妹、阿明、阿珠); each fills the first two syllables of 'dinner'.
 * Pitches follow the Teochew citation tones loosely (1 mid level, 2 high fall, 5 high level, 6 rise, 7 low). */
export const DINNER_NAMES: { key: string; syllables: [CallSyllable, CallSyllable] }[] = [
  { key: 'kid.1', syllables: [{ v: 'a', note: 'D4', dur: 0.3 }, { on: 'g', v: 'ie', note: 'F4', dur: 0.95, bend: -2, gap: 0.3 }] },
  { key: 'kid.2', syllables: [{ v: 'a', note: 'D4', dur: 0.3 }, { on: 'm', v: 'uE', note: 'A3', dur: 0.95, bend: -1, gap: 0.3 }] },
  { key: 'kid.3', syllables: [{ v: 'a', note: 'D4', dur: 0.3 }, { on: 'm', v: 'eng', note: 'F4', dur: 0.95, bend: -1, gap: 0.3 }] },
  { key: 'kid.4', syllables: [{ v: 'a', note: 'D4', dur: 0.3 }, { on: 'z', v: 'u', note: 'D4', dur: 0.95, bend: -2, gap: 0.3 }] },
];

/** The street calls of a Chaoshan village, sung in Teochew syllables (the bubbles carry the text).
 * Ids are the engine's slots: knife = the grass-jelly seller, icepop = the ding-ding candy man,
 * popcorn = the beef-ball shop, melon = the sugar-onion pancake man, junk = malt candy for scrap,
 * bike = the knife grinder who also mends umbrellas, dinner = a mother calling at dusk, douhua = the
 * tofu-pudding seller in the far village. */
export const GENERIC_CALLS: Record<CallId, Call> = {
  knife: { singer: 'oldman', text: 'caoguo.call', syllables: [
    // 豆腐——草粿啊—— dao7 hu7 / cao2 guê2 a
    { on: 'd', v: 'ao', note: 'A3', dur: 0.36 }, { on: 'h', v: 'u', note: 'A3', dur: 0.95, bend: -1, gap: 0.3 },
    { on: 'c', v: 'ao', note: 'F4', dur: 0.4, bend: -2 }, { on: 'g', v: 'uE', note: 'E4', dur: 0.55, bend: -2 }, { v: 'a', note: 'C4', dur: 1.3, bend: -3 },
  ] },
  douhua: { singer: 'man', text: 'douhua.call', syllables: [
    // 豆花——草粿—— dao7 huê1 / cao2 guê2 (the recording replaces this once loaded)
    { on: 'd', v: 'ao', note: 'D4', dur: 0.32 }, { on: 'h', v: 'uE', note: 'D4', dur: 0.9, bend: -1, gap: 0.5 },
    { on: 'c', v: 'ao', note: 'F4', dur: 0.36, bend: -2 }, { on: 'g', v: 'uE', note: 'E4', dur: 0.95, bend: -3 },
  ] },
  icepop: { singer: 'man', text: 'cry.icepop', extra: 'bell', syllables: [
    // 叮叮糖—— deng1 deng1 teng5
    { on: 'd', v: 'eng', note: 'D4', dur: 0.3 }, { on: 'd', v: 'eng', note: 'D4', dur: 0.3 }, { on: 't', v: 'eng', note: 'F4', dur: 1.3, bend: -2 },
  ] },
  popcorn: { singer: 'man', text: 'cry.popcorn', syllables: [
    // 牛肉丸—— gu5 bhah4 in5, 手捶个—— ciu2 cui5 gai5
    { on: 'g', v: 'u', note: 'F4', dur: 0.32 }, { on: 'b', v: 'a', note: 'C4', dur: 0.18 }, { v: 'ing', note: 'F4', dur: 1.0, bend: -1, gap: 0.25 },
    { on: 'c', v: 'iu', note: 'F4', dur: 0.32, bend: -2 }, { on: 'c', v: 'ui', note: 'F4', dur: 0.32 }, { on: 'g', v: 'ai', note: 'E4', dur: 1.1, bend: -3 },
  ] },
  melon: { singer: 'oldman', text: 'cry.melon', syllables: [
    // 糖葱——薄饼—— teng5 cang1 / boh8 bian2
    { on: 't', v: 'eng', note: 'F4', dur: 0.36 }, { on: 'c', v: 'ang', note: 'D4', dur: 1.0, bend: -1, gap: 0.28 },
    { on: 'b', v: 'o', note: 'F4', dur: 0.22 }, { on: 'b', v: 'ian', note: 'F4', dur: 1.25, bend: -4 },
  ] },
  junk: { singer: 'oldman', text: 'cry.junk', extra: 'clapper', syllables: [
    // 麦芽糖——旧铜沤铁来换—— bhêh8 ghê5 teng5 / gu7 dang5 ... lai5 uan6
    { on: 'b', v: 'e', note: 'F4', dur: 0.22 }, { on: 'g', v: 'e', note: 'F4', dur: 0.3 }, { on: 't', v: 'eng', note: 'F4', dur: 0.95, bend: -2, gap: 0.25 },
    { on: 'g', v: 'u', note: 'A3', dur: 0.3 }, { on: 'd', v: 'ang', note: 'E4', dur: 0.3 }, { on: 'l', v: 'ai', note: 'E4', dur: 0.3 }, { v: 'uan', note: 'C4', dur: 1.1, bend: 2 },
  ] },
  bike: { singer: 'man', text: 'cry.bike', extra: 'clapper', syllables: [
    // 磨铰刀——补雨伞—— bua5 ga1 do1 / bou2 hou6 suan3
    { on: 'b', v: 'ua', note: 'F4', dur: 0.3 }, { on: 'g', v: 'a', note: 'D4', dur: 0.3 }, { on: 'd', v: 'o', note: 'D4', dur: 0.95, bend: -1, gap: 0.28 },
    { on: 'b', v: 'ou', note: 'F4', dur: 0.3, bend: -2 }, { on: 'h', v: 'ou', note: 'C4', dur: 0.3, bend: 2 }, { on: 's', v: 'uan', note: 'A3', dur: 1.15, bend: -1 },
  ] },
  dinner: { singer: 'woman', text: 'cry.dinner', syllables: [
    // the first two syllables are the child's name (DINNER_NAMES); then 转来食糜啰 deng2 lai5 ziah8 muê5 lo1
    { v: 'a', note: 'D4', dur: 0.3 }, { on: 'd', v: 'i', note: 'C4', dur: 0.95, bend: 2, gap: 0.3 },
    { on: 'd', v: 'eng', note: 'F4', dur: 0.3, bend: -2 }, { on: 'l', v: 'ai', note: 'F4', dur: 0.3 }, { on: 'z', v: 'ia', note: 'F4', dur: 0.2 },
    { on: 'm', v: 'uE', note: 'F4', dur: 0.4 }, { on: 'l', v: 'o', note: 'D4', dur: 1.25, bend: -2 },
  ] },
};

/** Total sung length of a call in seconds. */
export function callLength(syllables: readonly CallSyllable[]): number {
  return syllables.reduce((sum, s) => sum + s.dur + (s.gap ?? 0), 0);
}

/** A hometown's sounds. Swap this for another place and time. */
export interface SoundPack {
  tunes: Record<TuneId, Tune>;
  calls: Record<CallId, Call>;
  dinnerNames: typeof DINNER_NAMES;
}
export const GENERIC_PACK: SoundPack = { tunes: GENERIC_TUNES, calls: GENERIC_CALLS, dinnerNames: DINNER_NAMES };
