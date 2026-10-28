import type { AudioEngine, Bus, Graph } from './engine';
import { midiName, parseSeq, type Device, type Instrument, type SeqEvent, type Tune, type TuneVoice } from './era';
import { sing } from './singer';
import type { Synth } from './synth';
import { midiToFreq, mulberry32 } from './theory';

/** Era music out of a device: a tune scheduler that plays the parts of a `Tune`
 * a fraction of a second ahead, and the filter chain of the loudspeaker, radio,
 * transistor, cassette player or open-air PA it comes out of. One `DeviceChain`
 * per sounding emitter; its `level`/`pan` follow the listener every frame. */

export class DeviceChain {
  /** Instruments play into this. */
  readonly bus: Bus;
  private readonly level: GainNode;
  private readonly panner: StereoPannerNode | null;
  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private stopped = false;

  constructor(private readonly engine: AudioEngine, private readonly g: Graph, readonly device: Device) {
    const ctx = g.ctx;
    const track = <T extends AudioNode>(node: T): T => { this.nodes.push(node); return node; };
    const input = track(ctx.createGain()); input.gain.value = 1;
    this.bus = { input };
    this.level = track(ctx.createGain()); this.level.gain.value = 0;
    this.panner = typeof ctx.createStereoPanner === 'function' ? track(ctx.createStereoPanner()) : null;
    const filter = (type: BiquadFilterType, freq: number, q = 0.7, gain = 0) => {
      const f = track(ctx.createBiquadFilter()); f.type = type; f.frequency.value = freq; f.Q.value = q; f.gain.value = gain; return f;
    };
    const shaper = (drive: number) => {
      if (typeof ctx.createWaveShaper !== 'function') return track(ctx.createGain());
      const s = track(ctx.createWaveShaper());
      const curve = new Float32Array(1025);
      for (let i = 0; i < curve.length; i++) { const x = (i / 512) - 1; curve[i] = Math.tanh(x * drive) / Math.tanh(drive); }
      s.curve = curve;
      return s;
    };
    const lfo = (rate: number, depth: number, target: AudioParam) => {
      const osc = ctx.createOscillator(); osc.frequency.value = rate;
      const amount = track(ctx.createGain()); amount.gain.value = depth;
      osc.connect(amount).connect(target); osc.start(); this.sources.push(osc); this.nodes.push(osc);
    };
    const hiss = (level: number, freq: number, into: AudioNode) => {
      const buffer = engine.noise('pink');
      if (!buffer) return;
      const source = ctx.createBufferSource(); source.buffer = buffer; source.loop = true;
      const tone = filter('highpass', freq);
      const amount = track(ctx.createGain()); amount.gain.value = level;
      source.connect(tone).connect(amount).connect(into); source.start(0, Math.random() * 3);
      this.sources.push(source); this.nodes.push(source);
    };
    /** Tape wow and flutter: a short delay line whose time wobbles. */
    const wow = (from: AudioNode, wowDepth: number, flutterDepth: number) => {
      const delay = track(ctx.createDelay(0.1)); delay.delayTime.value = 0.012;
      lfo(0.55, wowDepth, delay.delayTime);
      lfo(6.7, flutterDepth, delay.delayTime);
      from.connect(delay);
      return delay;
    };
    const echo = (from: AudioNode, time: number, feedback: number, tone: number, mix: number, to: AudioNode) => {
      const delay = track(ctx.createDelay(1)); delay.delayTime.value = time;
      const color = filter('lowpass', tone);
      const loop = track(ctx.createGain()); loop.gain.value = feedback;
      const wet = track(ctx.createGain()); wet.gain.value = mix;
      from.connect(delay); delay.connect(color).connect(loop).connect(delay);
      color.connect(wet).connect(to);
    };

    let out: AudioNode;
    let wetSend = 0.3;
    switch (device) {
      case 'loudspeaker': {
        // a horn on a pole: no bass, a honking midrange, a little breakup, a slap off the far wall
        const hp = filter('highpass', 380, 0.9), honk = filter('peaking', 1900, 1.1, 9), lp = filter('lowpass', 4300, 0.8);
        const drive = shaper(2.4);
        const pre = track(ctx.createGain()); pre.gain.value = 1.6;
        const post = track(ctx.createGain()); post.gain.value = 0.55;
        input.connect(hp).connect(honk).connect(pre).connect(drive).connect(lp).connect(post);
        echo(post, 0.23, 0.32, 2400, 0.42, post);
        out = post; wetSend = 0.55;
        break;
      }
      case 'radio': {
        // a table radio in a window: warm, a bit of hiss, gentle tape wow
        const hp = filter('highpass', 170), lp = filter('lowpass', 4200), warm = filter('peaking', 300, 0.8, 3);
        input.connect(hp).connect(warm);
        const wobble = wow(warm, 0.0016, 0.0002);
        wobble.connect(lp);
        hiss(0.012, 2500, lp);
        out = lp; wetSend = 0.2;
        break;
      }
      case 'transistor': {
        // a pocket transistor: narrow, nasal, AM crackle
        const bp = filter('bandpass', 1350, 0.55), nasal = filter('peaking', 2400, 1.4, 5);
        const drive = shaper(1.8);
        const post = track(ctx.createGain()); post.gain.value = 0.8;
        input.connect(bp).connect(nasal).connect(drive).connect(post);
        hiss(0.02, 1800, post);
        out = post; wetSend = 0.18;
        break;
      }
      case 'cassette': {
        // a cassette deck in the barber's doorway: dull top, wow and flutter, hiss, soft saturation
        const lp = filter('lowpass', 6500, 0.6), hp = filter('highpass', 110);
        const drive = shaper(1.5);
        input.connect(hp).connect(drive);
        const wobble = wow(drive, 0.0011, 0.00035);
        wobble.connect(lp);
        hiss(0.008, 4000, lp);
        out = lp; wetSend = 0.25;
        break;
      }
      case 'cinema': {
        // the open-air PA under the screen: big, a slap echo off the screen and the walls
        const hp = filter('highpass', 90), lp = filter('lowpass', 6800);
        const post = track(ctx.createGain()); post.gain.value = 0.9;
        input.connect(hp).connect(lp).connect(post);
        echo(post, 0.16, 0.25, 3000, 0.35, post);
        out = post; wetSend = 0.65;
        break;
      }
    }
    out.connect(this.level);
    let tail: AudioNode = this.level;
    if (this.panner) { this.level.connect(this.panner); tail = this.panner; }
    tail.connect(g.ambient.input);
    const send = track(ctx.createGain()); send.gain.value = wetSend;
    tail.connect(send).connect(g.reverbIn);
  }

  /** Follow the listener (time constant keeps it smooth). */
  set(level: number, pan: number): void {
    if (this.stopped) return;
    const t = this.g.ctx.currentTime;
    this.level.gain.setTargetAtTime(level, t, 0.25);
    this.panner?.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.25);
  }

  /** Fade out and tear down (after the tail). */
  stop(fade = 1.2): void {
    if (this.stopped) return;
    this.stopped = true;
    const t = this.g.ctx.currentTime;
    this.level.gain.setTargetAtTime(0, t, fade / 4);
    const end = t + fade + 1.5;
    for (const source of this.sources) { try { source.stop(end); } catch { /* already stopped */ } }
    const first = this.sources[0];
    const cleanup = () => { for (const node of this.nodes) node.disconnect(); };
    if (first) first.onended = cleanup;
    else (setTimeout(cleanup, (fade + 1.5) * 1000) as { unref?: () => void }).unref?.();
  }
}

// --------------------------------------------------------------- instruments
/** Play one event of `instrument` into `bus`. `length` in seconds, `velocity` 0..1. */
export function playInstrument(engine: AudioEngine, synth: Synth, g: Graph, bus: Bus, instrument: Instrument, event: SeqEvent, at: number, length: number, velocity: number, voice?: TuneVoice, index = 0): void {
  const v = velocity * (event.accent ? 1.25 : 1);
  const s = synth;
  for (const midi of event.hit ? [0] : event.midi) {
    const f = midiToFreq(midi);
    const chordScale = event.midi.length > 1 ? 1 / Math.sqrt(event.midi.length) : 1;
    const vv = v * chordScale;
    switch (instrument) {
      case 'brass':
        for (const detune of [-7, 6]) s.tone(g, bus, { start: at, freq: f, type: 'sawtooth', detune, attack: 0.025, hold: Math.max(0, length * 0.6), decay: 0.18, gain: 0.07 * vv, lowpass: 2600, vibrato: length > 0.4 ? { cents: 12, rate: 5.5 } : undefined });
        s.tone(g, bus, { start: at, freq: f * 2, type: 'square', attack: 0.04, hold: length * 0.4, decay: 0.12, gain: 0.012 * vv, lowpass: 3600 });
        break;
      case 'accordion':
        for (const detune of [-9, 9]) s.tone(g, bus, { start: at, freq: f, type: 'square', detune, attack: 0.03, hold: length * 0.55, decay: 0.12, gain: 0.03 * vv, lowpass: 2200 });
        break;
      case 'tuba':
        s.tone(g, bus, { start: at, freq: f, type: 'sawtooth', attack: 0.02, hold: length * 0.5, decay: 0.15, gain: 0.12 * vv, lowpass: 520 });
        break;
      case 'snare':
        s.noise(g, bus, { start: at, color: 'white', attack: 0.001, decay: event.accent ? 0.16 : 0.09, gain: 0.12 * v, filter: { type: 'bandpass', freq: 2100, q: 0.8 } });
        s.tone(g, bus, { start: at, freq: 190, glide: { to: 150, time: 0.05 }, attack: 0.001, decay: 0.06, gain: 0.07 * v });
        break;
      case 'bassdrum':
        s.tone(g, bus, { start: at, freq: 90, glide: { to: 55, time: 0.12 }, attack: 0.002, decay: 0.25, gain: 0.22 * v });
        s.noise(g, bus, { start: at, color: 'brown', attack: 0.001, decay: 0.12, gain: 0.12 * v, filter: { type: 'lowpass', freq: 300 } });
        break;
      case 'cymbal':
        s.noise(g, bus, { start: at, color: 'white', attack: 0.002, decay: 0.9, gain: 0.07 * v, filter: { type: 'highpass', freq: 5200 } });
        break;
      case 'epiano':
        s.tone(g, bus, { start: at, freq: f, attack: 0.004, decay: Math.max(0.6, length * 1.6), gain: 0.07 * vv });
        s.tone(g, bus, { start: at, freq: f * 2, attack: 0.003, decay: 0.35, gain: 0.018 * vv });
        s.tone(g, bus, { start: at, freq: f * 7.02, attack: 0.001, decay: 0.05, gain: 0.006 * vv });
        break;
      case 'strings':
        for (const detune of [-11, 0, 10]) s.tone(g, bus, { start: at, freq: f, type: 'sawtooth', detune, attack: Math.min(0.6, length * 0.3), hold: length * 0.6, decay: Math.min(1.2, length * 0.5), gain: 0.012 * vv, lowpass: 1700, vibrato: { cents: 6, rate: 5 } });
        break;
      case 'bass':
        s.tone(g, bus, { start: at, freq: f, type: 'triangle', attack: 0.006, hold: length * 0.4, decay: Math.max(0.2, length * 0.6), gain: 0.14 * vv, lowpass: 650 });
        break;
      case 'voice': {
        const vowels = (voice?.vowels ?? 'a').split(' ');
        sing(engine, g.ctx, bus.input, voice?.singer ?? 'radioSinger', [{ v: vowels[index % vowels.length], note: midiName(midi), dur: Math.max(0.2, length * 0.96) }], { start: at, gain: 0.3 * vv });
        break;
      }
      case 'jinghu':
        // a bowed two-string fiddle: bright, nasal, scooping into each note, wide vibrato
        s.tone(g, bus, { start: at, freq: f * 0.95, glide: { to: f, time: 0.07 }, type: 'sawtooth', attack: 0.03, hold: length * 0.7, decay: 0.12, gain: 0.05 * vv, lowpass: 3800, vibrato: length > 0.3 ? { cents: 38, rate: 6.5 } : undefined });
        s.tone(g, bus, { start: at, freq: f * 2, type: 'square', attack: 0.05, hold: length * 0.5, decay: 0.1, gain: 0.006 * vv, lowpass: 4200 });
        break;
      case 'pluck':
      case 'harp': {
        const buffer = engine.pluck(f);
        if (!buffer) break;
        const source = g.ctx.createBufferSource(); source.buffer = buffer;
        const env = g.ctx.createGain(); env.gain.value = (instrument === 'harp' ? 0.12 : 0.09) * vv;
        const tone = g.ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = instrument === 'harp' ? 2600 : 4200;
        source.connect(tone).connect(env).connect(bus.input);
        source.onended = () => { source.disconnect(); tone.disconnect(); env.disconnect(); };
        source.start(Math.max(at, g.ctx.currentTime), 0, instrument === 'harp' ? 1.3 : 0.7);
        break;
      }
      case 'woodblock': // 梆子: a hard wooden knock
        s.tone(g, bus, { start: at, freq: 1150, attack: 0.001, decay: 0.06, gain: 0.12 * v });
        s.noise(g, bus, { start: at, color: 'white', attack: 0.001, decay: 0.012, gain: 0.04 * v, filter: { type: 'bandpass', freq: 2600, q: 3 } });
        break;
      case 'clapper': // 板: two slats slapped together
        s.noise(g, bus, { start: at, color: 'white', attack: 0.001, decay: 0.035, gain: 0.2 * v, filter: { type: 'bandpass', freq: 2800, q: 1.4 } });
        s.tone(g, bus, { start: at, freq: 2100, attack: 0.001, decay: 0.025, gain: 0.05 * v });
        break;
      case 'gong': // 小锣: the rising "tang"
        s.tone(g, bus, { start: at, freq: 820, glide: { to: 1010, time: 0.22 }, attack: 0.002, decay: 0.75, gain: 0.08 * v });
        s.tone(g, bus, { start: at, freq: 820 * 2.32, glide: { to: 1010 * 2.32, time: 0.22 }, attack: 0.002, decay: 0.35, gain: 0.025 * v });
        break;
      case 'biggong': // 大锣: a low falling wash
        s.tone(g, bus, { start: at, freq: 190, glide: { to: 150, time: 0.9 }, attack: 0.01, decay: 1.8, gain: 0.12 * v });
        s.noise(g, bus, { start: at, color: 'pink', attack: 0.02, decay: 1.4, gain: 0.05 * v, filter: { type: 'bandpass', freq: 700, q: 0.9 } });
        break;
      case 'kick':
        s.tone(g, bus, { start: at, freq: 150, glide: { to: 48, time: 0.09 }, attack: 0.001, decay: 0.22, gain: 0.26 * v });
        break;
      case 'clap':
        for (const d of [0, 0.011, 0.023]) s.noise(g, bus, { start: at + d, color: 'white', attack: 0.001, decay: d > 0.02 ? 0.11 : 0.02, gain: 0.1 * v, filter: { type: 'bandpass', freq: 1250, q: 1.1 } });
        break;
      case 'hat':
        s.noise(g, bus, { start: at, color: 'white', attack: 0.001, decay: 0.035, gain: 0.06 * v, filter: { type: 'highpass', freq: 7200 } });
        break;
      case 'openhat':
        s.noise(g, bus, { start: at, color: 'white', attack: 0.001, decay: 0.22, gain: 0.05 * v, filter: { type: 'highpass', freq: 6800 } });
        break;
      case 'synthbass':
        s.tone(g, bus, { start: at, freq: f, type: 'sawtooth', attack: 0.004, decay: Math.max(0.1, length * 0.9), gain: 0.1 * vv, lowpass: 900 });
        break;
      case 'lead':
        s.tone(g, bus, { start: at, freq: f, type: 'square', attack: 0.008, hold: length * 0.7, decay: 0.12, gain: 0.04 * vv, lowpass: 3200, vibrato: length > 0.35 ? { cents: 14, rate: 6 } : undefined });
        s.tone(g, bus, { start: at, freq: f * 2, type: 'triangle', attack: 0.008, hold: length * 0.5, decay: 0.1, gain: 0.015 * vv });
        break;
      case 'stab':
        s.tone(g, bus, { start: at, freq: f, type: 'sawtooth', attack: 0.004, decay: 0.16, gain: 0.05 * vv, lowpass: 2600 });
        break;
      case 'horn':
        s.tone(g, bus, { start: at, freq: f, type: 'sawtooth', attack: 0.09, hold: length * 0.7, decay: 0.35, gain: 0.06 * vv, lowpass: 1250, vibrato: { cents: 9, rate: 5 } });
        s.tone(g, bus, { start: at, freq: f, type: 'triangle', attack: 0.06, hold: length * 0.7, decay: 0.35, gain: 0.05 * vv });
        break;
      case 'timpani':
        s.tone(g, bus, { start: at, freq: 87, glide: { to: 82, time: 0.4 }, attack: 0.003, decay: event.accent ? 1.4 : 0.5, gain: 0.2 * v });
        s.noise(g, bus, { start: at, color: 'brown', attack: 0.002, decay: 0.2, gain: 0.08 * v, filter: { type: 'lowpass', freq: 400 } });
        break;
    }
  }
}

// ---------------------------------------------------------------- the player
interface PreparedVoice { voice: TuneVoice; events: SeqEvent[]; steps: number; muted: boolean }

/** Steps through a tune in real time, scheduling each part a little ahead. */
export class TunePlayer {
  private readonly voices: PreparedVoice[];
  readonly steps: number;
  private step = 0;
  private next = 0;
  private pass = 0;
  private readonly random: () => number;

  constructor(private readonly engine: AudioEngine, private readonly synth: Synth, readonly tune: Tune, seed = 1) {
    this.random = mulberry32(seed);
    this.voices = tune.voices.map(voice => { const seq = parseSeq(voice.notes); return { voice, events: seq.events, steps: seq.steps, muted: false }; });
    this.steps = Math.max(...this.voices.map(voice => voice.steps));
  }

  /** Schedule everything that starts before `now + ahead`. */
  update(g: Graph, bus: Bus, now: number, ahead = 0.3): number {
    if (this.next < now) this.next = now + 0.05;
    let scheduled = 0;
    const { step: unit, swing = 0 } = this.tune;
    while (this.next < now + ahead) {
      if (this.step === 0) for (const part of this.voices) part.muted = this.pass > 0 && this.random() < (part.voice.rest ?? 0);
      for (const part of this.voices) {
        if (part.muted) continue;
        const local = this.step % part.steps;
        part.events.forEach((event, index) => {
          if (event.start !== local) return;
          const at = this.next + (local % 2 === 1 ? swing * unit : 0) + (this.random() - 0.5) * 0.008;
          const velocity = (part.voice.gain ?? 1) * (0.88 + this.random() * 0.2);
          playInstrument(this.engine, this.synth, g, bus, part.voice.instrument, event, at, event.steps * unit, velocity, part.voice, index);
          scheduled++;
        });
      }
      this.next += unit;
      this.step++;
      if (this.step >= this.steps) { this.step = 0; this.pass++; }
    }
    return scheduled;
  }
}

// ---------------------------------------------------------- one-shot extras
/** The trade's own sound that goes with a call. */
export function tradeSound(synth: Synth, g: Graph, bus: Bus, kind: 'clapper' | 'knock' | 'bell', at: number, gain: number, pan: number): number {
  const s = synth;
  switch (kind) {
    case 'clapper': // the junk man's bamboo clapper: a quick rattle pattern
      [0, 0.12, 0.24, 0.31, 0.38, 0.62].forEach((d, i) => {
        s.noise(g, bus, { start: at + d, color: 'white', attack: 0.001, decay: 0.03, gain: (i === 5 ? 0.16 : 0.11) * gain, filter: { type: 'bandpass', freq: 1900 + (i % 2) * 300, q: 2 }, pan });
        s.tone(g, bus, { start: at + d, freq: 900 + (i % 2) * 120, attack: 0.001, decay: 0.03, gain: 0.05 * gain, pan });
      });
      return 0.8;
    case 'knock': // a wooden block knocked on the quilted ice-pop box
      [0, 0.28, 0.5].forEach(d => {
        s.tone(g, bus, { start: at + d, freq: 520, glide: { to: 430, time: 0.05 }, attack: 0.001, decay: 0.08, gain: 0.12 * gain, pan });
        s.noise(g, bus, { start: at + d, color: 'brown', attack: 0.001, decay: 0.05, gain: 0.08 * gain, filter: { type: 'lowpass', freq: 900 }, pan });
      });
      return 0.75;
    case 'bell':
      for (const d of [0, 0.14]) {
        s.tone(g, bus, { start: at + d, freq: 2350, attack: 0.002, decay: 0.7, gain: 0.05 * gain, pan });
        s.tone(g, bus, { start: at + d, freq: 2350 * 1.51, attack: 0.002, decay: 0.45, gain: 0.025 * gain, pan });
      }
      return 0.6;
  }
}

/** A radio being tuned: a whistle sweeping through static, landing on the station. */
export function tuningSweep(synth: Synth, g: Graph, bus: Bus, at: number): number {
  synth.noise(g, bus, { start: at, color: 'white', attack: 0.05, hold: 0.7, decay: 0.3, gain: 0.05, filter: { type: 'bandpass', freq: 900, freqEnd: 3200, q: 0.9 } });
  synth.tone(g, bus, { start: at + 0.1, freq: 2600, glide: { to: 700, time: 0.6 }, attack: 0.04, hold: 0.3, decay: 0.25, gain: 0.012 });
  synth.tone(g, bus, { start: at + 0.55, freq: 1300, glide: { to: 1900, time: 0.25 }, attack: 0.02, decay: 0.2, gain: 0.008 });
  return 1.1;
}
