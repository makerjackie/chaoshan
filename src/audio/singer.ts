import type { AudioEngine } from './engine';
import { noteMidi, type CallSyllable, type SingerId } from './era';
import { midiToFreq } from './theory';

/** A formant "singing voice": a glottal pulse (rich harmonic oscillator) plus a little
 * breath noise, shaped by four parallel band-pass formants that glide from vowel to
 * vowel. Pinyin finals become vowel paths (ia, iao, ang…), initials become a short
 * noise burst, a click or a soft voiced onset. One graph per phrase: the pitch,
 * formants and loudness are all automated, so a whole call costs a handful of nodes. */

/** Formants (Hz) and relative band gains of an adult male voice. */
export type Formants = readonly [number, number, number, number];
export const VOWELS: Record<string, Formants> = {
  a: [760, 1220, 2600, 3500],
  o: [560, 880, 2550, 3400],
  e: [480, 1250, 2500, 3400], // Mandarin 'e' (ɤ)
  E: [460, 1900, 2550, 3450], // the e in ei / ie / ian
  i: [280, 2250, 3000, 3700],
  u: [310, 760, 2400, 3300],
  v: [290, 1900, 2400, 3300], // ü
  ii: [380, 1450, 2600, 3500], // the buzzed vowel of zi / ci / si / chi / shi
  N: [280, 1500, 2450, 3300], // nasal coda n
  G: [300, 1050, 2400, 3300], // nasal coda ng
};
const BAND_GAIN = [1, 0.8, 0.5, 0.28];
const BAND_Q = [5, 8, 10, 12];

/** Vowel targets for a pinyin final, with its nasal coda. */
export function finalPath(final: string): { vowels: string[]; coda: 'N' | 'G' | null } {
  let body = final, coda: 'N' | 'G' | null = null;
  if (body.endsWith('ng') && body.length > 2) { coda = 'G'; body = body.slice(0, -2); }
  else if (body.endsWith('n') && body.length > 1) { coda = 'N'; body = body.slice(0, -1); }
  const special: Record<string, string[]> = {
    ii: ['ii'], ai: ['a', 'i'], ei: ['E', 'i'], ao: ['a', 'o'], ou: ['o', 'u'], ia: ['i', 'a'], ie: ['i', 'E'],
    ua: ['u', 'a'], uo: ['u', 'o'], iao: ['i', 'a', 'o'], iu: ['i', 'o', 'u'], ui: ['u', 'E', 'i'], ue: ['v', 'E'],
    // finals whose vowel changes before a nasal: ian (iEn), uan, un (uen), in, ing, ong, eng
    ia_N: ['i', 'E'], i_N: ['i'], u_N: ['u', 'e'], ua_N: ['u', 'a'], i_G: ['i'], o_G: ['u'], e_G: ['e'],
  };
  const keyed = coda ? `${body}_${coda}` : body;
  const vowels = special[keyed] ?? special[body] ?? body.split('').map(letter => (letter === 'ü' ? 'v' : letter));
  for (const vowel of vowels) if (!VOWELS[vowel]) throw new Error(`Unknown vowel "${vowel}" in final "${final}"`);
  return { vowels, coda };
}

/** How an initial consonant starts the syllable. */
export function onsetKind(initial = ''): { kind: 'none' | 'fricative' | 'plosive' | 'voiced'; band: number; length: number } {
  if (!initial || initial === 'y' || initial === 'w') return { kind: 'none', band: 0, length: 0 };
  if (['s', 'z', 'c'].includes(initial)) return { kind: 'fricative', band: 6200, length: initial === 'z' ? 0.03 : 0.07 };
  if (['sh', 'zh', 'ch', 'x', 'j', 'q', 'r'].includes(initial)) return { kind: 'fricative', band: 3600, length: ['zh', 'j'].includes(initial) ? 0.035 : 0.07 };
  if (initial === 'f') return { kind: 'fricative', band: 4800, length: 0.06 };
  if (initial === 'h') return { kind: 'fricative', band: 1600, length: 0.06 };
  if (['b', 'd', 'g', 'p', 't', 'k'].includes(initial)) return { kind: 'plosive', band: initial === 'b' || initial === 'p' ? 900 : initial === 'd' || initial === 't' ? 3200 : 1800, length: ['p', 't', 'k'].includes(initial) ? 0.04 : 0.015 };
  return { kind: 'voiced', band: 0, length: 0.05 }; // m n l
}

export interface SingerProfile {
  /** Formant scale (women and children have shorter vocal tracts). */
  formant: number;
  /** Semitones added to every written note. */
  transpose: number;
  breath: number;
  /** Vibrato depth in cents and rate in Hz. */
  vibrato: [number, number];
  /** Random pitch wobble in cents (age, effort). */
  wobble: number;
  /** Brightness: how loud the upper formants are (a projecting street call is bright). */
  bright: number;
  gain: number;
}
export const SINGERS: Record<SingerId, SingerProfile> = {
  man: { formant: 1, transpose: 0, breath: 0.08, vibrato: [22, 5.4], wobble: 8, bright: 1.25, gain: 1 },
  oldman: { formant: 0.97, transpose: -1, breath: 0.16, vibrato: [34, 4.8], wobble: 18, bright: 1.05, gain: 0.95 },
  woman: { formant: 1.17, transpose: 0, breath: 0.1, vibrato: [24, 5.6], wobble: 9, bright: 1.2, gain: 0.95 },
  radioSinger: { formant: 1.18, transpose: 0, breath: 0.14, vibrato: [18, 5.2], wobble: 4, bright: 0.85, gain: 0.8 },
  operaSinger: { formant: 1.2, transpose: 0, breath: 0.06, vibrato: [70, 6.2], wobble: 6, bright: 1.4, gain: 0.85 },
};

/** Phrase timing: start time of each syllable from `start`. */
export function syllableTimes(syllables: readonly CallSyllable[], start = 0): number[] {
  const times: number[] = [];
  let t = start;
  for (const s of syllables) { times.push(t); t += s.dur + (s.gap ?? 0); }
  return times;
}

let glottalWave: PeriodicWave | null = null;
let glottalContext: BaseAudioContext | null = null;
function glottal(ctx: BaseAudioContext): PeriodicWave | null {
  if (typeof (ctx as AudioContext).createPeriodicWave !== 'function') return null;
  if (glottalWave && glottalContext === ctx) return glottalWave;
  const n = 48;
  const real = new Float32Array(n), imag = new Float32Array(n);
  // glottal source: harmonics falling ~ -10 dB/octave, alternating phase
  for (let k = 1; k < n; k++) imag[k] = (k % 2 ? 1 : -0.8) / Math.pow(k, 1.2);
  glottalWave = (ctx as AudioContext).createPeriodicWave(real, imag);
  glottalContext = ctx;
  return glottalWave;
}

export interface SingOptions {
  start: number;
  /** Linear output level. */
  gain: number;
  /** Extra semitones (a woman singing the man's call an octave up…). */
  transpose?: number;
  /** Deterministic random for wobble. */
  random?: () => number;
  /** Extra nodes (the caller's filters/panner) to disconnect when the phrase ends. */
  dispose?: AudioNode[];
}

/** Sing `syllables` into `out`. Returns the end time. Every node disconnects itself when done. */
export function sing(engine: AudioEngine, ctx: BaseAudioContext, out: AudioNode, singer: SingerId, syllables: readonly CallSyllable[], options: SingOptions): number {
  const profile = SINGERS[singer];
  const random = options.random ?? Math.random;
  const times = syllableTimes(syllables, options.start);
  const last = syllables.length - 1;
  const end = times[last] + syllables[last].dur + 0.12;
  const nodes: AudioNode[] = [];
  const track = <T extends AudioNode>(node: T): T => { nodes.push(node); return node; };

  // ---- sources
  const osc = track(ctx.createOscillator());
  const wave = glottal(ctx);
  if (wave && typeof osc.setPeriodicWave === 'function') osc.setPeriodicWave(wave); else osc.type = 'sawtooth';
  const vibrato = track(ctx.createOscillator()); vibrato.frequency.value = profile.vibrato[1] * (0.95 + random() * 0.1);
  const vibratoDepth = track(ctx.createGain()); vibratoDepth.gain.value = 0;
  vibrato.connect(vibratoDepth).connect(osc.detune);
  const voiced = track(ctx.createGain()); voiced.gain.value = 1;
  osc.connect(voiced);
  const breath = track(ctx.createBufferSource());
  const noiseBuffer = engine.noise('white');
  if (noiseBuffer) { breath.buffer = noiseBuffer; breath.loop = true; }
  const breathLevel = track(ctx.createGain()); breathLevel.gain.value = profile.breath;
  const breathTone = track(ctx.createBiquadFilter()); breathTone.type = 'highpass'; breathTone.frequency.value = 900;
  breath.connect(breathTone).connect(breathLevel);

  // ---- formant bank
  const sum = track(ctx.createGain()); sum.gain.value = 1;
  const bands = BAND_GAIN.map((level, index) => {
    const filter = track(ctx.createBiquadFilter()); filter.type = 'bandpass'; filter.Q.value = BAND_Q[index];
    const gain = track(ctx.createGain()); gain.gain.value = level * (index >= 1 ? profile.bright : 1) * (index === 0 ? 0.8 : 1.8);
    voiced.connect(filter); breathLevel.connect(filter);
    filter.connect(gain).connect(sum);
    return filter;
  });
  // a little direct low end so the voice has body under the formants
  const body = track(ctx.createBiquadFilter()); body.type = 'lowpass'; body.frequency.value = 380;
  const bodyGain = track(ctx.createGain()); bodyGain.gain.value = 0.05;
  voiced.connect(body).connect(bodyGain).connect(sum);
  const amp = track(ctx.createGain()); amp.gain.value = 0;
  sum.connect(amp).connect(out);

  // consonant noise bursts go straight to the output, shaped per syllable
  const hiss = track(ctx.createBufferSource());
  if (noiseBuffer) { hiss.buffer = noiseBuffer; hiss.loop = true; }
  const hissBand = track(ctx.createBiquadFilter()); hissBand.type = 'bandpass'; hissBand.Q.value = 1.6; hissBand.frequency.value = 4000;
  const hissAmp = track(ctx.createGain()); hissAmp.gain.value = 0;
  hiss.connect(hissBand).connect(hissAmp).connect(out);

  const level = options.gain * profile.gain;
  const scale = profile.formant;
  const setFormants = (vowel: string, at: number, glide: number) => {
    const f = VOWELS[vowel];
    bands.forEach((band, index) => band.frequency.setTargetAtTime(f[index] * scale, at, glide));
  };
  const first = VOWELS[finalPath(syllables[0].v).vowels[0]];
  bands.forEach((band, index) => band.frequency.setValueAtTime(first[index] * scale, options.start));
  amp.gain.setValueAtTime(0, options.start);
  hissAmp.gain.setValueAtTime(0, options.start);
  vibratoDepth.gain.setValueAtTime(0, options.start);

  syllables.forEach((syllable, index) => {
    const t0 = times[index];
    const onset = onsetKind(syllable.on);
    const { vowels, coda } = finalPath(syllable.v);
    const midi = noteMidi(syllable.note) + profile.transpose + (options.transpose ?? 0);
    const f = midiToFreq(midi) * Math.pow(2, ((random() - 0.5) * profile.wobble) / 1200);
    const vowelStart = t0 + onset.length;
    const tail = t0 + syllable.dur;
    // pitch: scoop up into the note, hold, then bend at the end of long notes
    osc.frequency.setValueAtTime(f * (onset.kind === 'voiced' ? 0.93 : 0.96), vowelStart);
    osc.frequency.exponentialRampToValueAtTime(f, vowelStart + 0.07);
    if (syllable.bend && syllable.dur > 0.4) {
      osc.frequency.setValueAtTime(f, tail - Math.min(0.45, syllable.dur * 0.45));
      osc.frequency.exponentialRampToValueAtTime(f * Math.pow(2, syllable.bend / 12), tail);
    }
    // vibrato blooms on long notes only
    vibratoDepth.gain.setTargetAtTime(0, t0, 0.02);
    if (syllable.dur > 0.5) vibratoDepth.gain.setTargetAtTime(profile.vibrato[0], vowelStart + 0.25, 0.15);
    // formants: walk the vowel path over the first 70% of the vowel, nasal coda at the end
    const vowelLength = Math.max(0.05, syllable.dur - onset.length);
    const pathEnd = coda ? 0.7 : 0.85;
    vowels.forEach((vowel, k) => {
      const at = vowelStart + (vowels.length === 1 ? 0 : (k / (vowels.length - 1)) * vowelLength * (pathEnd - 0.15));
      setFormants(vowel, at, k === 0 ? 0.012 : 0.035);
    });
    if (coda) setFormants(coda, vowelStart + vowelLength * pathEnd, 0.03);
    // loudness
    const peak = level * (syllable.dur > 0.6 ? 1 : 0.85);
    if (onset.kind === 'voiced') {
      amp.gain.setTargetAtTime(peak * 0.35, t0, 0.01);
      amp.gain.setTargetAtTime(peak, vowelStart, 0.03);
    } else {
      amp.gain.setTargetAtTime(0.0, t0, 0.008);
      amp.gain.setTargetAtTime(peak, vowelStart, onset.kind === 'plosive' ? 0.008 : 0.025);
    }
    if (coda) amp.gain.setTargetAtTime(peak * 0.55, vowelStart + vowelLength * pathEnd, 0.05);
    const isLast = index === last;
    const gap = syllable.gap ?? 0;
    if (isLast || gap > 0) amp.gain.setTargetAtTime(0, tail - (isLast ? 0.12 : 0.06), isLast ? 0.08 : 0.03);
    // consonant noise
    if (onset.kind === 'fricative' || onset.kind === 'plosive') {
      hissBand.frequency.setValueAtTime(onset.band * (scale > 1.1 ? 1.1 : 1), t0);
      const burst = level * (onset.kind === 'fricative' ? 0.5 : 0.8);
      hissAmp.gain.setTargetAtTime(burst, t0, 0.006);
      hissAmp.gain.setTargetAtTime(0, t0 + Math.max(0.01, onset.length * 0.7), onset.kind === 'plosive' ? 0.004 : 0.015);
    }
  });

  osc.start(options.start); vibrato.start(options.start); breath.start(options.start, Math.random() * 2); hiss.start(options.start, Math.random() * 2);
  osc.stop(end + 0.3); vibrato.stop(end + 0.3); breath.stop(end + 0.3); hiss.stop(end + 0.3);
  osc.onended = () => { for (const node of [...nodes, ...(options.dispose ?? [])]) node.disconnect(); };
  return end;
}
