import { Vector3 } from 'three';
import type { AudioEngine, Graph } from './engine';
import type { MusicPlayer } from './music';
import type { Synth } from './synth';
import { clamp, createSyllableGenerator, type Syllable } from './theory';
import type { Voice } from './types';
import type { ClipBank } from './clips';

/** The sounds of one summer afternoon, all synthesized:
 * - beds: cicada waves by day, crickets from dusk, a far-off bicycle bell now and then
 * - the shout: a long called vowel with a courtyard echo
 * - story cues: knocks, card slaps, rubber band twangs, giggles, the yard dog, a mother's call
 * - the afternoon track (a recording, docs/ASSETS.md): played through once, then a few minutes of
 *   just the yard, ducked under radios, loudspeakers and conversation */

export type Cue = 'tap' | 'slap' | 'flip' | 'boing' | 'beat' | 'miss' | 'tick' | 'pop' | 'join' | 'found' | 'giggle' | 'bark' | 'call' | 'chime' | 'buy' | 'paper' | 'train' | 'boom' | 'bell' | 'arcade'
  | 'drum' | 'clack' | 'honk' | 'firecracker' | 'firework';

interface Beds {
  /** The recorded cicada loop (CC0), when it has loaded. */
  recording: GainNode;
  cicadaGain: GainNode;
  cicadaFilter: BiquadFilterNode;
  cricketGain: GainNode;
  humGain: GainNode;
  sources: AudioScheduledSourceNode[];
}

/** Where a sound is relative to the listener: pan and level by distance. */
export interface Listener { position: Vector3; forward: Vector3; normal: Vector3 }

const rel = new Vector3();
const right = new Vector3();

export function spatial(at: Vector3 | undefined, listener: Listener | null, reach = 18): { pan: number; gain: number; far: number } {
  if (!at || !listener) return { pan: 0, gain: 1, far: 0 };
  rel.copy(at).sub(listener.position);
  const distance = rel.length();
  right.crossVectors(listener.forward, listener.normal).normalize();
  const pan = distance > 0.01 ? clamp(rel.dot(right) / distance, -1, 1) * 0.8 : 0;
  const gain = 1 / (1 + (distance / 4) ** 1.6);
  return { pan, gain: Math.max(gain, distance < reach ? 0.05 : 0), far: clamp(distance / reach) };
}

/** Seconds of quiet between plays of the afternoon track, and before the first. */
const MUSIC_REST: [number, number] = [110, 170];
const MUSIC_FIRST = 8;
/** The track under the world: well below the cicadas and footsteps (it was 0.4 through the music bus). */
const TRACK_LEVEL = 0.1;

/** Cues with recorded takes (clips.ts TAKES) and the bus they play on. */
const RECORDED_CUES: Partial<Record<Cue, 'sfx' | 'ambient'>> = {
  honk: 'sfx', bark: 'sfx', giggle: 'sfx', drum: 'sfx', clack: 'sfx', firework: 'ambient', firecracker: 'ambient',
};

export class SummerAudio {
  private beds: Beds | null = null;
  private gang = 0;
  private track: AudioBufferSourceNode | null = null;
  private trackOut: GainNode | null = null;
  private trackRest = MUSIC_FIRST;
  private bellClock = 18;
  private trainClock = 0;
  private day = 0;
  private recordingLoop: AudioBufferSourceNode | null = null;
  private radioLevel = 0;
  private radioClock = 0;
  private radioNext: (() => Syllable) | null = null;
  private radioOut: GainNode | null = null;
  listener: Listener | null = null;
  /** Recorded takes for some cues (goose, dog, kids, drum and sticks, fireworks); shared with the emitters. */
  clips: ClipBank | null = null;
  /** 0..1: a radio or loudspeaker tune is playing nearby; the afternoon track steps back. */
  musicDuck = 0;

  /** A transistor radio telling a story (0..1 by distance; 0 silences it). */
  setRadio(level: number): void { this.radioLevel = clamp(level); }

  private radio(g: Graph, dt: number): void {
    const ctx = g.ctx;
    if (!this.radioOut) {
      // small speaker: band-limited, a little hiss underneath
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.8;
      this.radioOut = ctx.createGain(); this.radioOut.gain.value = 0;
      this.radioOut.connect(band).connect(g.ambient.input);
      const hiss = ctx.createBufferSource(); hiss.buffer = this.engine.noise('white'); hiss.loop = true;
      const hissLevel = ctx.createGain(); hissLevel.gain.value = 0.012;
      hiss.connect(hissLevel).connect(this.radioOut); hiss.start();
      this.radioNext = createSyllableGenerator('low', 0x5eed);
    }
    this.radioOut.gain.setTargetAtTime(this.radioLevel * 0.9, ctx.currentTime, 0.4);
    if (this.radioLevel < 0.02 || !this.radioNext) return;
    this.radioClock -= dt;
    if (this.radioClock > 0) return;
    const s = this.radioNext();
    this.radioClock = s.dur * 1.15 + s.gap * 1.3;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(s.freq * 0.95, t); osc.frequency.linearRampToValueAtTime(s.endFreq * 0.95, t + s.dur);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = s.f1; f1.Q.value = 5;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(0.1, t + 0.01); env.gain.exponentialRampToValueAtTime(0.0001, t + s.dur + 0.03);
    osc.connect(f1).connect(env).connect(this.radioOut);
    osc.onended = () => { osc.disconnect(); f1.disconnect(); env.disconnect(); };
    osc.start(t); osc.stop(t + s.dur + 0.05);
  }

  constructor(private readonly engine: AudioEngine, private readonly synth: Synth, private readonly music: MusicPlayer) {}

  setGang(count: number): void { this.gang = Math.max(0, Math.min(6, count)); }

  // ------------------------------------------------------------------- beds
  private build(g: Graph): Beds {
    const { ctx } = g;
    const out = g.ambient.input;
    const sources: AudioScheduledSourceNode[] = [];
    const noise = (color: 'white' | 'pink' | 'brown') => {
      const source = ctx.createBufferSource(); source.buffer = this.engine.noise(color); source.loop = true;
      source.start(0, Math.random() * 3); sources.push(source); return source;
    };
    const osc = (type: OscillatorType, freq: number) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); sources.push(o); return o; };
    // cicadas: a hiss band chopped by a fast pulse, swelling in slow waves
    const cicadaFilter = ctx.createBiquadFilter(); cicadaFilter.type = 'bandpass'; cicadaFilter.frequency.value = 5200; cicadaFilter.Q.value = 3.2;
    const cicadaHigh = ctx.createBiquadFilter(); cicadaHigh.type = 'peaking'; cicadaHigh.frequency.value = 7400; cicadaHigh.gain.value = 6; cicadaHigh.Q.value = 2;
    const chop = ctx.createGain(); chop.gain.value = 0.5;
    const pulse = osc('square', 46); const pulseDepth = ctx.createGain(); pulseDepth.gain.value = 0.5; pulse.connect(pulseDepth).connect(chop.gain);
    const swell = ctx.createGain(); swell.gain.value = 0.55;
    const wave = osc('sine', 0.09); const waveDepth = ctx.createGain(); waveDepth.gain.value = 0.42; wave.connect(waveDepth).connect(swell.gain);
    const cicadaGain = ctx.createGain(); cicadaGain.gain.value = 0;
    noise('white').connect(cicadaFilter).connect(cicadaHigh).connect(chop).connect(swell).connect(cicadaGain).connect(out);
    // a second, farther cicada choir with its own rhythm
    const farFilter = ctx.createBiquadFilter(); farFilter.type = 'bandpass'; farFilter.frequency.value = 4300; farFilter.Q.value = 4;
    const farChop = ctx.createGain(); farChop.gain.value = 0.5;
    const farPulse = osc('square', 31); const farDepth = ctx.createGain(); farDepth.gain.value = 0.5; farPulse.connect(farDepth).connect(farChop.gain);
    const farSwell = ctx.createGain(); farSwell.gain.value = 0.35;
    const farWave = osc('sine', 0.061); const farWaveDepth = ctx.createGain(); farWaveDepth.gain.value = 0.3; farWave.connect(farWaveDepth).connect(farSwell.gain);
    noise('pink').connect(farFilter).connect(farChop).connect(farSwell).connect(cicadaGain);
    // crickets: a high sine pulsed in groups of three
    const cricketGain = ctx.createGain(); cricketGain.gain.value = 0;
    const cricket = osc('sine', 4600);
    const chirp = ctx.createGain(); chirp.gain.value = 0;
    const chirpRate = osc('square', 14); const chirpDepth = ctx.createGain(); chirpDepth.gain.value = 0.5; chirpRate.connect(chirpDepth).connect(chirp.gain);
    const group = ctx.createGain(); group.gain.value = 0;
    const groupRate = osc('square', 1.1); const groupDepth = ctx.createGain(); groupDepth.gain.value = 0.5; groupRate.connect(groupDepth).connect(group.gain);
    cricket.connect(chirp).connect(group).connect(cricketGain).connect(out);
    const cricket2 = osc('sine', 5100);
    const chirp2 = ctx.createGain(); chirp2.gain.value = 0;
    const chirpRate2 = osc('square', 17); const chirpDepth2 = ctx.createGain(); chirpDepth2.gain.value = 0.5; chirpRate2.connect(chirpDepth2).connect(chirp2.gain);
    const group2 = ctx.createGain(); group2.gain.value = 0;
    const groupRate2 = osc('square', 0.73); const groupDepth2 = ctx.createGain(); groupDepth2.gain.value = 0.5; groupRate2.connect(groupDepth2).connect(group2.gain);
    const pan2 = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (pan2) { pan2.pan.value = 0.6; cricket2.connect(chirp2).connect(group2).connect(pan2).connect(cricketGain); }
    else cricket2.connect(chirp2).connect(group2).connect(cricketGain);
    // boiler-house hum / distant town
    const humFilter = ctx.createBiquadFilter(); humFilter.type = 'lowpass'; humFilter.frequency.value = 180;
    const humGain = ctx.createGain(); humGain.gain.value = 0.02;
    noise('brown').connect(humFilter).connect(humGain).connect(out);
    const recording = ctx.createGain(); recording.gain.value = 0;
    recording.connect(out);
    return { recording, cicadaGain, cicadaFilter, cricketGain, humGain, sources };
  }

  /** Called every frame: beds follow the time of day; the theme keeps its schedule. */
  update(g: Graph, dt: number, day: number, active: boolean, duck: boolean): void {
    const beds = this.beds ?? (this.beds = this.build(g));
    this.day = day;
    const t = g.ctx.currentTime;
    // first month in Chaoshan: no cicadas; a few crickets after dark in the mild winter
    const cicada = 0;
    const crickets = clamp((day - 0.6) / 0.25) * 0.015;
    if (!this.recordingLoop && this.engine.samples.has('ambience.cicadas')) this.recordingLoop = this.engine.samples.play(g.ctx, beds.recording, 'ambience.cicadas');
    // the real recording carries the bed once it is ready; the synth choir stays underneath
    const recorded = this.recordingLoop ? 1 : 0;
    beds.recording.gain.setTargetAtTime(recorded * cicada * 4.2 * (active ? 1 : 0.5), t, 1.5);
    beds.cicadaGain.gain.setTargetAtTime(cicada * (recorded ? 0.35 : 1) * (active ? 1 : 0.5), t, 1.5);
    beds.cricketGain.gain.setTargetAtTime(crickets, t, 2);
    beds.humGain.gain.setTargetAtTime(0.02 + 0.02 * clamp(day), t, 3);
    // a far-off bicycle bell, afternoon only
    this.bellClock -= dt;
    if (this.bellClock <= 0) {
      this.bellClock = 14 + Math.random() * 22;
      if (day < 0.75 && active) this.bicycleBell(g, (Math.random() - 0.5) * 1.4, 0.35 + Math.random() * 0.4);
    }
    this.trainClock = Math.max(0, this.trainClock - dt);
    this.radio(g, dt);
    this.afternoonTrack(g, dt, active, duck);
  }

  /** The afternoon track: once through, then a rest. */
  private afternoonTrack(g: Graph, dt: number, active: boolean, duck: boolean): void {
    const ctx = g.ctx;
    // straight to the master: the music bus's room and music-box echo smear a recording
    if (!this.trackOut) { this.trackOut = ctx.createGain(); this.trackOut.gain.value = 0; this.trackOut.connect(g.master); }
    const level = active ? (duck ? 0.5 : 1) * (1 - 0.75 * clamp(this.musicDuck * 1.5)) * (this.day > 0.85 ? 0.6 : 1) : 0;
    this.trackOut.gain.setTargetAtTime(TRACK_LEVEL * level, ctx.currentTime, 1.2);
    if (this.track || !active) return;
    this.trackRest -= dt;
    if (this.trackRest > 0) return;
    const track = this.engine.samples.play(ctx, this.trackOut, 'music.summer');
    if (!track) { this.trackRest = 2; return; }  // still loading
    this.track = track;
    const end = track.onended;
    track.onended = event => {
      end?.call(track, event);
      this.track = null;
      this.trackRest = MUSIC_REST[0] + Math.random() * (MUSIC_REST[1] - MUSIC_REST[0]);
    };
  }

  private bicycleBell(g: Graph, pan: number, gain: number): void {
    const t = g.ctx.currentTime;
    if (this.engine.samples.has('bell')) {
      let node: AudioNode = g.ambient.input;
      if (typeof g.ctx.createStereoPanner === 'function') { const p = g.ctx.createStereoPanner(); p.pan.value = pan; p.connect(g.ambient.input); node = p; }
      const level = g.ctx.createGain(); level.gain.value = 0.35 * gain; level.connect(node);
      if (this.engine.samples.play(g.ctx, level, 'bell')) return;
    }
    for (const k of [0, 0.13]) {
      this.synth.tone(g, g.ambient, { start: t + k, freq: 2350, attack: 0.002, decay: 0.7, gain: 0.03 * gain, pan, wet: 0.4 });
      this.synth.tone(g, g.ambient, { start: t + k, freq: 2350 * 2.43, attack: 0.002, decay: 0.3, gain: 0.012 * gain, pan, wet: 0.4 });
      this.synth.tone(g, g.ambient, { start: t + k, freq: 2350 * 1.51, attack: 0.002, decay: 0.45, gain: 0.015 * gain, pan, wet: 0.4 });
    }
  }

  // ------------------------------------------------------------------- shout
  /** A called-out vowel ("—ah—!") rising then falling, with a courtyard echo. */
  shout(g: Graph, voice: Voice, at?: Vector3): void {
    if (!this.engine.claim(1.2, 2)) return;
    const { pan, gain, far } = spatial(at, this.listener);
    const base = { child: 520, high: 380, mid: 250, low: 165, cat: 600 }[voice] * (0.95 + Math.random() * 0.1);
    const ctx = g.ctx, t = ctx.currentTime;
    const length = 0.55 + Math.random() * 0.25;
    const make = (start: number, level: number, wet: number) => {
      const osc = ctx.createOscillator(); osc.type = voice === 'child' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(base * 0.86, start);
      osc.frequency.linearRampToValueAtTime(base * 1.12, start + length * 0.3);
      osc.frequency.linearRampToValueAtTime(base * 0.9, start + length);
      const vib = ctx.createOscillator(); vib.frequency.value = 6; const vibDepth = ctx.createGain(); vibDepth.gain.value = base * 0.012;
      vib.connect(vibDepth).connect(osc.frequency);
      const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 820 * (voice === 'child' ? 1.25 : 1); f1.Q.value = 4;
      const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1350 * (voice === 'child' ? 1.25 : 1); f2.Q.value = 5;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600 - far * 2600;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(level, start + 0.06);
      env.gain.setValueAtTime(level * 0.9, start + length * 0.75);
      env.gain.exponentialRampToValueAtTime(0.0001, start + length + 0.1);
      osc.connect(f1).connect(env); osc.connect(f2).connect(env);
      let tail: AudioNode = env.connect(lp);
      const nodes: AudioNode[] = [osc, vib, vibDepth, f1, f2, lp, env];
      if (typeof ctx.createStereoPanner === 'function') { const p = ctx.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p; nodes.push(p); }
      tail.connect(g.speech.input);
      const send = ctx.createGain(); send.gain.value = wet; tail.connect(send).connect(g.reverbIn); nodes.push(send);
      osc.onended = () => { for (const node of nodes) node.disconnect(); };
      osc.start(start); vib.start(start); osc.stop(start + length + 0.15); vib.stop(start + length + 0.15);
    };
    const level = 0.22 * Math.max(0.12, gain);
    make(t, level, 0.25);
    make(t + 0.32, level * 0.22, 0.6); // the echo off the block's brick wall
  }

  // -------------------------------------------------------------------- cues
  cue(g: Graph, cue: Cue, at?: Vector3): void {
    const { pan, gain } = spatial(at, this.listener);
    const s = this.synth, t = g.ctx.currentTime, bus = g.sfx, k = Math.max(0.15, gain);
    if (!this.engine.claim(0.6, 2)) return;
    // a recording when one has loaded; the band game's drum and sticks stay dry and centred
    const recorded = RECORDED_CUES[cue];
    if (recorded && this.clips) {
      const dry = cue === 'drum' || cue === 'clack';
      if (this.clips.playTake(this.engine, g, cue, recorded === 'ambient' ? g.ambient.input : bus.input, { gain: dry ? 1 : k, pan: dry ? 0 : pan })) {
        if (cue === 'clack') this.clips.playTake(this.engine, g, 'clack', bus.input, { gain: 0.5, pan: 0.2 });
        return;
      }
    }
    switch (cue) {
      case 'tap': // bamboo on window glass
        s.tone(g, bus, { freq: 1750, attack: 0.001, decay: 0.08, gain: 0.08 * k, pan });
        s.noise(g, bus, { color: 'white', attack: 0.001, decay: 0.03, gain: 0.06 * k, filter: { type: 'bandpass', freq: 3000, q: 2 }, pan });
        s.tone(g, bus, { freq: 420, attack: 0.001, decay: 0.05, gain: 0.05 * k, pan });
        break;
      case 'slap': // a card slapped onto concrete
        s.noise(g, bus, { color: 'white', attack: 0.001, decay: 0.07, gain: 0.32, filter: { type: 'bandpass', freq: 1800, q: 0.8 }, wet: 0.2 });
        s.noise(g, bus, { color: 'brown', attack: 0.001, decay: 0.08, gain: 0.3, filter: { type: 'lowpass', freq: 500 } });
        break;
      case 'flip':
        for (let i = 0; i < 3; i++) s.noise(g, bus, { start: t + i * 0.035, color: 'pink', attack: 0.002, decay: 0.03, gain: 0.08, filter: { type: 'bandpass', freq: 2500 + i * 700, q: 1.2 } });
        this.music.note(g, 'celesta', 84, { start: t + 0.08, velocity: 0.5, wet: 0.3 });
        break;
      case 'boing': // rubber band twang
        s.tone(g, bus, { freq: 210, glide: { to: 150, time: 0.18 }, type: 'triangle', attack: 0.003, decay: 0.3, gain: 0.14, vibrato: { cents: 40, rate: 18 } });
        s.noise(g, bus, { color: 'brown', attack: 0.001, decay: 0.05, gain: 0.12, filter: { type: 'lowpass', freq: 400 } });
        break;
      case 'beat': case 'tick': // a wood block
        s.tone(g, bus, { freq: cue === 'tick' ? 1280 : 980, attack: 0.001, decay: 0.05, gain: 0.08 });
        s.noise(g, bus, { color: 'white', attack: 0.001, decay: 0.015, gain: 0.03, filter: { type: 'bandpass', freq: 2400, q: 3 } });
        break;
      case 'miss':
        s.tone(g, bus, { freq: 160, glide: { to: 90, time: 0.2 }, type: 'sawtooth', attack: 0.004, decay: 0.22, gain: 0.05, lowpass: 600 });
        break;
      case 'pop':
        s.tone(g, bus, { freq: 600, glide: { to: 1300, time: 0.05 }, attack: 0.002, decay: 0.08, gain: 0.09 * k, pan });
        break;
      case 'join': // happy rising arpeggio
        [72, 76, 79, 84].forEach((m, i) => this.music.note(g, 'celesta', m, { start: t + i * 0.07, velocity: 0.55, wet: 0.35 }));
        break;
      case 'found':
        [79, 84].forEach((m, i) => this.music.note(g, 'bell', m, { start: t + i * 0.1, velocity: 0.55, wet: 0.35 }));
        this.giggle(g, t + 0.15, pan, 1);
        break;
      case 'giggle':
        this.giggle(g, t, pan, k);
        break;
      case 'bark':
        for (const d of [0, 0.22]) {
          s.tone(g, bus, { start: t + d, freq: 420, glide: { to: 300, time: 0.08 }, type: 'sawtooth', attack: 0.004, decay: 0.1, gain: 0.07 * k, lowpass: 1500, pan });
          s.noise(g, bus, { start: t + d, color: 'pink', attack: 0.003, decay: 0.08, gain: 0.08 * k, filter: { type: 'bandpass', freq: 900, q: 1.5 }, pan });
        }
        break;
      case 'call': // a far-off grown-up calling from a balcony
        this.shout(g, 'high', at);
        break;
      case 'chime':
        [72, 76, 79].forEach(m => this.music.note(g, 'bell', m, { velocity: 0.45, wet: 0.5 }));
        break;
      case 'buy': // coins on a glass counter
        for (let i = 0; i < 3; i++) s.tone(g, bus, { start: t + i * 0.06, freq: 3100 + i * 240, attack: 0.001, decay: 0.15, gain: 0.04 });
        break;
      case 'paper':
        s.noise(g, bus, { color: 'pink', attack: 0.01, decay: 0.18, gain: 0.08, filter: { type: 'bandpass', freq: 3000, freqEnd: 1500, q: 0.8 } });
        break;
      case 'boom': // the popcorn cooker: a hiss, then a fat bang and pattering kernels
        s.noise(g, bus, { color: 'white', attack: 0.05, hold: 0.25, decay: 0.1, gain: 0.03 * k, filter: { type: 'highpass', freq: 3000 }, pan });
        s.noise(g, bus, { start: t + 0.42, color: 'brown', attack: 0.001, decay: 0.55, gain: 0.5 * k, filter: { type: 'lowpass', freq: 380 }, pan, wet: 0.5 });
        s.tone(g, bus, { start: t + 0.42, freq: 70, glide: { to: 38, time: 0.3 }, attack: 0.001, decay: 0.4, gain: 0.3 * k, pan });
        s.noise(g, bus, { start: t + 0.42, color: 'pink', attack: 0.001, decay: 0.35, gain: 0.35 * k, filter: { type: 'bandpass', freq: 1100, q: 0.6 }, pan, wet: 0.6 });
        s.noise(g, bus, { start: t + 0.42, color: 'white', attack: 0.001, decay: 0.07, gain: 0.22 * k, filter: { type: 'highpass', freq: 2500 }, pan });
        for (let i = 0; i < 10; i++) s.noise(g, bus, { start: t + 0.6 + i * 0.05 + (i % 3) * 0.02, color: 'white', attack: 0.001, decay: 0.02, gain: 0.04 * k, filter: { type: 'bandpass', freq: 2600, q: 2 }, pan });
        break;
      case 'bell': // the factory shift bell: an electric ring
        for (let i = 0; i < 14; i++) {
          s.tone(g, g.ambient, { start: t + i * 0.09, freq: 1480, type: 'square', attack: 0.003, decay: 0.07, gain: 0.06 * k, lowpass: 2600, pan, wet: 0.5 });
          s.tone(g, g.ambient, { start: t + i * 0.09, freq: 740, attack: 0.002, decay: 0.08, gain: 0.04 * k, pan });
        }
        break;
      case 'arcade': // cabinet bleeps through the doorway
        for (let i = 0; i < 4; i++) s.tone(g, bus, { start: t + i * 0.11, freq: [660, 880, 990, 1320][(i * 3 + Math.floor(t * 7)) % 4], type: 'square', attack: 0.002, decay: 0.08, gain: 0.06 * k, lowpass: 3000, pan });
        break;
      case 'drum': // the big yingge drum: a deep skin thump with a slap of the stick
        s.tone(g, bus, { freq: 92, glide: { to: 58, time: 0.18 }, attack: 0.002, decay: 0.42, gain: 0.34, wet: 0.35 });
        s.noise(g, bus, { color: 'brown', attack: 0.001, decay: 0.12, gain: 0.22, filter: { type: 'lowpass', freq: 260 } });
        s.noise(g, bus, { color: 'white', attack: 0.001, decay: 0.02, gain: 0.05, filter: { type: 'bandpass', freq: 1800, q: 2 } });
        break;
      case 'clack': // two hardwood yingge sticks struck together, with a cymbal splash under it
        s.tone(g, bus, { freq: 1350, attack: 0.001, decay: 0.06, gain: 0.12 });
        s.tone(g, bus, { freq: 760, attack: 0.001, decay: 0.08, gain: 0.08 });
        s.noise(g, bus, { color: 'white', attack: 0.001, decay: 0.03, gain: 0.12, filter: { type: 'bandpass', freq: 2600, q: 2.5 } });
        s.noise(g, bus, { color: 'white', attack: 0.002, decay: 0.32, gain: 0.05, filter: { type: 'highpass', freq: 5200 }, wet: 0.3 });
        break;
      case 'honk': // a lion-head goose: a nasal two-tone honk
        for (const d of [0, 0.3]) {
          s.tone(g, bus, { start: t + d, freq: 480, glide: { to: 380, time: 0.16 }, type: 'sawtooth', attack: 0.01, decay: 0.2, gain: 0.07 * k, lowpass: 1700, vibrato: { cents: 60, rate: 26 }, pan });
          s.tone(g, bus, { start: t + d, freq: 960, glide: { to: 760, time: 0.16 }, type: 'square', attack: 0.01, decay: 0.16, gain: 0.025 * k, lowpass: 2400, pan });
        }
        break;
      case 'firecracker': // a string of firecrackers: dense uneven cracks, then smoke
        for (let i = 0; i < 46; i++) {
          const d = i * 0.045 + Math.random() * 0.03;
          s.noise(g, g.ambient, { start: t + d, color: 'white', attack: 0.001, decay: 0.025 + Math.random() * 0.02, gain: (0.09 + Math.random() * 0.08) * k, filter: { type: 'bandpass', freq: 1500 + Math.random() * 2500, q: 0.7 }, pan, wet: 0.35 });
          if (i % 5 === 0) s.noise(g, g.ambient, { start: t + d, color: 'brown', attack: 0.001, decay: 0.08, gain: 0.12 * k, filter: { type: 'lowpass', freq: 300 }, pan });
        }
        break;
      case 'firework': // a rocket whistle, a burst and crackle
        s.tone(g, g.ambient, { freq: 900, glide: { to: 2400, time: 1.1 }, attack: 0.05, hold: 0.9, decay: 0.15, gain: 0.025 * k, pan, wet: 0.4 });
        s.noise(g, g.ambient, { start: t + 1.2, color: 'brown', attack: 0.001, decay: 0.9, gain: 0.4 * k, filter: { type: 'lowpass', freq: 420 }, pan, wet: 0.7 });
        for (let i = 0; i < 18; i++) s.noise(g, g.ambient, { start: t + 1.4 + i * 0.07 + Math.random() * 0.05, color: 'white', attack: 0.001, decay: 0.02, gain: 0.04 * k, filter: { type: 'bandpass', freq: 3500, q: 2 }, pan, wet: 0.6 });
        break;
      case 'train':
        if (this.trainClock > 0) return;
        this.trainClock = 20;
        for (const [d, f] of [[0, 330], [0.45, 277]] as const) {
          s.tone(g, g.ambient, { start: t + d, freq: f, type: 'sawtooth', attack: 0.05, hold: 0.35, decay: 0.4, gain: 0.035 * k, lowpass: 1100, pan, wet: 0.6 });
          s.tone(g, g.ambient, { start: t + d, freq: f * 1.26, type: 'sawtooth', attack: 0.05, hold: 0.35, decay: 0.4, gain: 0.025 * k, lowpass: 1100, pan, wet: 0.6 });
        }
        for (let i = 0; i < 8; i++) s.noise(g, g.ambient, { start: t + 1 + i * 0.32 + (i % 2) * 0.09, color: 'brown', attack: 0.002, decay: 0.07, gain: 0.08 * k, filter: { type: 'bandpass', freq: 600, q: 1 }, pan });
        break;
    }
  }

  /** Children's "hee-hee-hee": quick high syllables falling in pitch. */
  private giggle(g: Graph, start: number, pan: number, k: number): void {
    const ctx = g.ctx;
    const count = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const at = start + i * 0.11;
      const osc = ctx.createOscillator(); osc.type = 'triangle';
      const f = 700 - i * 25 + Math.random() * 40;
      osc.frequency.setValueAtTime(f * 1.15, at); osc.frequency.linearRampToValueAtTime(f, at + 0.07);
      const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 2600; band.Q.value = 2;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, at); env.gain.linearRampToValueAtTime(0.6 * k, at + 0.01); env.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
      const breath = ctx.createBufferSource(); breath.buffer = this.engine.noise('white');
      const breathEnv = ctx.createGain(); breathEnv.gain.setValueAtTime(0.0001, at); breathEnv.gain.linearRampToValueAtTime(0.03 * k, at + 0.005); breathEnv.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
      osc.connect(env); env.connect(band);
      breath.connect(hp).connect(breathEnv).connect(band);
      let tail: AudioNode = band;
      const nodes: AudioNode[] = [osc, band, env, breath, breathEnv, hp];
      if (typeof ctx.createStereoPanner === 'function') { const p = ctx.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p; nodes.push(p); }
      tail.connect(g.speech.input);
      osc.onended = () => { for (const node of nodes) node.disconnect(); };
      osc.start(at); osc.stop(at + 0.1); breath.start(at, Math.random()); breath.stop(at + 0.08);
    }
  }
}
