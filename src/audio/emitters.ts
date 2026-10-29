import { Vector3 } from 'three';
import type { AudioEngine, Graph } from './engine';
import { DeviceChain, TunePlayer, tradeSound, tuningSweep } from './era-music';
import { GENERIC_PACK, callLength, type CallId, type CallSyllable, type SoundPack, type TuneId } from './era';
import { sing } from './singer';
import type { Synth } from './synth';
import { clamp, mulberry32 } from './theory';
import { ClipBank, CLIPS, type ClipId, type ClipVoice } from './clips';

/** Sounds that live at a place in the world: a loudspeaker tune on a pole, a radio
 * in a window, ping-pong at the school table, frogs by the river, a mother calling
 * from a balcony. The world lists them (`WorldEmitter`); this field plays the ones
 * near the listener, attenuated by distance and panned to the camera's left/right.
 * Far emitters cost nothing: no nodes exist for them. */

export type EmitterKind = 'tune' | 'clip' | 'pingpong' | 'frogs' | 'kitchen' | 'skipping' | 'bikebell' | 'crossing' | 'cry' | 'goose' | 'pound' | 'teapour'
  | 'rooster' | 'dog' | 'kids' | 'templebell' | 'gull' | 'scooter';

/** What the world declares (mirrors `WorldEmitter` in contracts.ts). */
export interface EmitterSpec {
  kind: string;
  at: Vector3;
  /** Audible within this distance (world units). */
  reach?: number;
  level?: number;
  /** Time-of-day window, 0 afternoon … 1 night. */
  from?: number;
  to?: number;
  tune?: string;
  call?: string;
  /** Recorded loop id for 'clip' emitters. */
  clip?: string;
  /** Plays for `on` seconds, then rests `off` seconds (loudspeaker bursts). */
  cycle?: [number, number];
}

export interface EmitterListener { position: Vector3; forward: Vector3; normal: Vector3 }

/** Distance falloff: full level close by, an inverse-square-ish fall, silent at `reach`. */
export function emitterGain(distance: number, reach: number): number {
  if (!(distance < reach)) return 0;
  const near = reach * 0.18;
  const falloff = 1 / (1 + Math.max(0, (distance - near) / (reach * 0.22)) ** 2);
  const edge = 1 - smooth(clamp((distance - reach * 0.6) / (reach * 0.4)));
  return falloff * edge;
}
const smooth = (t: number) => t * t * (3 - 2 * t);

/** True when `day` is inside the emitter's window (with no window: always). */
export function inWindow(day: number, from = 0, to = 2): boolean { return day >= from && day <= to; }

/** For a cycling emitter: is it playing at `time`? */
export function cycleOn(time: number, cycle: [number, number] | undefined, offset = 0): boolean {
  if (!cycle) return true;
  const period = cycle[0] + cycle[1];
  return ((time + offset) % period + period) % period < cycle[0];
}

const rel = new Vector3();
const right = new Vector3();
/** Pan (-1..1) of a point relative to the listener's right. */
export function panOf(at: Vector3, listener: EmitterListener): number {
  rel.copy(at).sub(listener.position);
  const distance = rel.length();
  if (distance < 0.01) return 0;
  right.crossVectors(listener.forward, listener.normal).normalize();
  return clamp(rel.dot(right) / distance, -1, 1) * 0.75;
}

/** Most tunes that may sound at once (the nearest win). */
export const MAX_TUNES = 2;
/** Most recorded loops at once (beds overlap where places meet: a village by the fields). */
export const MAX_CLIPS = 5;

/** Street calls that have field recordings (picked in turn); the rest are sung by the formant singer. */
const CALL_CLIPS: Partial<Record<CallId, ClipId[]>> = { knife: ['caoguoA', 'caoguoB'], douhua: ['douhuaA', 'douhuaB', 'douhuaC'], icepop: ['dingding'], junk: ['maiya'] };

interface Running { chain: DeviceChain; player: TunePlayer; level: number }
interface Ambient { clock: number; busyUntil: number }

export interface EmitterDebug { kind: string; tune?: string; gain: number; running: boolean }

export class EmitterField {
  private specs: EmitterSpec[] = [];
  private readonly running = new Map<number, Running>();
  private readonly loops = new Map<number, ClipVoice>();
  readonly clips = new ClipBank();
  private callTurn = 0;
  private readonly ambient = new Map<number, Ambient>();
  private readonly random = mulberry32(0xe4a);
  private time = 0;
  private gains: number[] = [];
  /** The last few calls sung (DEV evidence). */
  private readonly recent: EmitterDebug[] = [];
  /** Loudest tune right now (0..1): the gang theme ducks under it. */
  musicLevel = 0;
  listener: EmitterListener | null = null;

  constructor(private readonly engine: AudioEngine, private readonly synth: Synth, readonly pack: SoundPack = GENERIC_PACK) {}

  set(specs: readonly EmitterSpec[]): void {
    this.stopAll();
    this.specs = specs.filter(spec => spec.kind !== 'cry').map(spec => ({ ...spec, at: spec.at.clone() }));
    this.gains = this.specs.map(() => 0);
    this.ambient.clear();
  }

  stopAll(): void {
    for (const run of this.running.values()) run.chain.stop(0.4);
    this.running.clear();
    for (const voice of this.loops.values()) { try { voice.source.stop(); } catch { /* already stopped */ } }
    this.loops.clear();
  }

  /** Per frame. `active` false (menus, dialogue) lowers everything a little. */
  update(g: Graph, dt: number, day: number, active: boolean, extra: { train?: Vector3 | null } = {}): void {
    this.time += dt;
    const listener = this.listener;
    if (!listener) return;
    const now = g.ctx.currentTime;
    const duck = active ? 1 : 0.45;
    // ---- tunes: choose the loudest few
    const wanted: { index: number; gain: number }[] = [];
    this.specs.forEach((spec, index) => {
      const distance = spec.at.distanceTo(listener.position);
      const reach = spec.reach ?? 10;
      let gain = inWindow(day, spec.from, spec.to) ? emitterGain(distance, reach) * (spec.level ?? 1) : 0;
      if ((spec.kind === 'tune' || spec.kind === 'clip') && !cycleOn(this.time, spec.cycle, index * 17)) gain = 0;
      if (spec.kind === 'crossing') gain *= extra.train && extra.train.distanceTo(spec.at) < 8 ? 1 : 0;
      this.gains[index] = gain;
      if (spec.kind === 'tune' && gain > 0.004) wanted.push({ index, gain });
    });
    wanted.sort((a, b) => b.gain - a.gain);
    const keep = new Set(wanted.slice(0, MAX_TUNES).map(entry => entry.index));
    for (const [index, run] of this.running) {
      if (!keep.has(index)) { run.chain.stop(1.5); this.running.delete(index); }
    }
    let loudest = 0;
    for (const index of keep) {
      const spec = this.specs[index];
      const tune = this.pack.tunes[spec.tune as TuneId];
      if (!tune) continue;
      let run = this.running.get(index);
      if (!run) {
        const chain = new DeviceChain(this.engine, g, tune.device);
        const player = new TunePlayer(this.engine, this.synth, tune, 1 + index);
        run = { chain, player, level: 0 };
        this.running.set(index, run);
        // a radio comes on with the dial being turned
        if (tune.device === 'radio' || tune.device === 'transistor') tuningSweep(this.synth, g, chain.bus, now + 0.05);
      }
      const gain = this.gains[index];
      run.level = gain;
      run.chain.set(gain * 0.9 * duck, panOf(spec.at, listener));
      run.player.update(g, run.chain.bus, now);
      loudest = Math.max(loudest, gain);
    }
    // ---- recorded loops: the nearest few play, fading with distance
    const clipWanted = this.specs.map((spec, index) => ({ spec, index, gain: this.gains[index] }))
      .filter(entry => entry.spec.kind === 'clip' && entry.gain > 0.004 && (entry.spec.clip as ClipId) in CLIPS)
      .sort((a, b) => b.gain - a.gain).slice(0, MAX_CLIPS);
    const clipKeep = new Set(clipWanted.map(entry => entry.index));
    for (const [index, voice] of this.loops) {
      if (clipKeep.has(index)) continue;
      voice.level.gain.setTargetAtTime(0, now, 0.4);
      try { voice.source.stop(now + 1.6); } catch { /* already stopped */ }
      this.loops.delete(index);
    }
    for (const { spec, index, gain } of clipWanted) {
      let voice = this.loops.get(index);
      if (!voice) {
        const made = this.clips.play(this.engine, g, spec.clip as ClipId, g.ambient.input, { gain: 0, loop: true, offset: this.random() * 30 });
        if (!made) continue;
        voice = made;
        this.loops.set(index, voice);
      }
      voice.level.gain.setTargetAtTime(gain * duck * CLIPS[spec.clip as ClipId].gain, now, 0.25);
      voice.panner?.pan.setTargetAtTime(panOf(spec.at, listener), now, 0.1);
      loudest = Math.max(loudest, gain * 0.8);
    }
    this.musicLevel = loudest;
    // ---- little ambient happenings
    this.specs.forEach((spec, index) => {
      if (spec.kind === 'tune' || spec.kind === 'clip') return;
      const gain = this.gains[index];
      let state = this.ambient.get(index);
      if (!state) { state = { clock: 1 + this.random() * 6, busyUntil: 0 }; this.ambient.set(index, state); }
      state.clock -= dt;
      if (gain < 0.02 || state.clock > 0 || now < state.busyUntil) return;
      const pan = panOf(spec.at, listener);
      const length = this.happen(g, spec.kind as EmitterKind, now + 0.05, gain * duck, pan);
      state.busyUntil = now + length;
      state.clock = length + this.rest(spec.kind as EmitterKind);
    });
  }

  /** Seconds of quiet after an ambient happening. */
  private rest(kind: EmitterKind): number {
    const r = this.random();
    switch (kind) {
      case 'pingpong': return 2 + r * 5;
      case 'frogs': return 0.3 + r * 2.2;
      case 'kitchen': return 3 + r * 6;
      case 'skipping': return 6 + r * 10;
      case 'bikebell': return 16 + r * 28;
      case 'crossing': return 0;
      case 'goose': return 3 + r * 4;
      case 'pound': return 0.6 + r * 1.5;
      case 'teapour': return 9 + r * 12;
      case 'rooster': return 25 + r * 40;
      case 'dog': return 14 + r * 30;
      case 'kids': return 20 + r * 30;
      case 'templebell': return 40 + r * 40;
      case 'gull': return 3 + r * 9;
      case 'scooter': return 30 + r * 50;
      default: return 10;
    }
  }

  /** Play one ambient happening; returns its length in seconds. */
  private happen(g: Graph, kind: EmitterKind, at: number, gain: number, pan: number): number {
    const s = this.synth, bus = g.ambient, r = this.random;
    if (!this.engine.claim(0.8, 0)) return 0.5;
    // a real recording of it, once one has loaded (the synthesized version below until then)
    const take = this.clips.playTake(this.engine, g, kind, bus.input, { gain, pan, random: r });
    if (take) return take.duration;
    switch (kind) {
      case 'pingpong': { // a rally: tock on the bat, tick on the table
        const hits = 4 + Math.floor(r() * 9);
        let t = at;
        for (let i = 0; i < hits; i++) {
          const side = i % 2 ? 0.25 : -0.25;
          s.tone(g, bus, { start: t, freq: 1650 + r() * 200, attack: 0.001, decay: 0.045, gain: 0.28 * gain, pan: clamp(pan + side, -1, 1) });
          s.noise(g, bus, { start: t, color: 'white', attack: 0.001, decay: 0.01, gain: 0.16 * gain, filter: { type: 'bandpass', freq: 3500, q: 2 }, pan: clamp(pan + side, -1, 1) });
          s.tone(g, bus, { start: t + 0.24, freq: 2300, attack: 0.001, decay: 0.03, gain: 0.16 * gain, pan });
          t += 0.52 + r() * 0.2;
        }
        return t - at;
      }
      case 'frogs': { // a few croaks: a buzzy low pulse train
        const croaks = 1 + Math.floor(r() * 3);
        for (let i = 0; i < croaks; i++) {
          const t = at + i * (0.28 + r() * 0.1), f = 160 + r() * 60;
          for (let p = 0; p < 4; p++) s.tone(g, bus, { start: t + p * 0.035, freq: f, glide: { to: f * 0.85, time: 0.03 }, type: 'sawtooth', attack: 0.002, decay: 0.03, gain: 0.2 * gain, lowpass: 900, pan });
        }
        return croaks * 0.35;
      }
      case 'kitchen': { // dinner on the stove: chopping, a wok sizzle, sometimes the kettle
        const pick = r();
        if (pick < 0.45) {
          const chops = 6 + Math.floor(r() * 8);
          for (let i = 0; i < chops; i++) {
            const t = at + i * (0.17 + r() * 0.04);
            s.tone(g, bus, { start: t, freq: 240, glide: { to: 180, time: 0.03 }, attack: 0.001, decay: 0.05, gain: 0.27 * gain, pan });
            s.noise(g, bus, { start: t, color: 'pink', attack: 0.001, decay: 0.025, gain: 0.15 * gain, filter: { type: 'bandpass', freq: 1800, q: 1.5 }, pan });
          }
          return chops * 0.19;
        }
        if (pick < 0.85) {
          const length = 2.5 + r() * 2.5;
          s.noise(g, bus, { start: at, color: 'white', attack: 0.02, hold: length, decay: 0.8, gain: 0.15 * gain, filter: { type: 'highpass', freq: 2600 }, pan, wet: 0.2 });
          for (let i = 0; i < 10; i++) s.noise(g, bus, { start: at + r() * length, color: 'white', attack: 0.001, decay: 0.02, gain: 0.15 * gain, filter: { type: 'bandpass', freq: 4500, q: 2 }, pan });
          return length + 0.8;
        }
        s.tone(g, bus, { start: at, freq: 1900, glide: { to: 2600, time: 1.2 }, attack: 0.6, hold: 1.2, decay: 0.4, gain: 0.075 * gain, vibrato: { cents: 25, rate: 7 }, pan });
        return 2.4;
      }
      case 'skipping': { // a rope slapping the ground and kids clapping along
        const beats = 10 + Math.floor(r() * 10);
        for (let i = 0; i < beats; i++) {
          const t = at + i * 0.42;
          s.noise(g, bus, { start: t - 0.08, color: 'white', attack: 0.03, decay: 0.06, gain: 0.1 * gain, filter: { type: 'bandpass', freq: 1200, freqEnd: 2600, q: 1 }, pan });
          s.noise(g, bus, { start: t, color: 'pink', attack: 0.001, decay: 0.04, gain: 0.45 * gain, filter: { type: 'bandpass', freq: 700, q: 1 }, pan });
          if (i % 2 === 1) for (const d of [0, 0.012]) s.noise(g, bus, { start: t + 0.21 + d, color: 'white', attack: 0.001, decay: 0.03, gain: 0.25 * gain, filter: { type: 'bandpass', freq: 1400, q: 1.2 }, pan: clamp(pan + 0.2, -1, 1) });
        }
        return beats * 0.42;
      }
      case 'bikebell': {
        if (this.engine.samples.has('bell')) {
          const level = g.ctx.createGain(); level.gain.value = 0.4 * gain;
          let node: AudioNode = level;
          if (typeof g.ctx.createStereoPanner === 'function') { const p = g.ctx.createStereoPanner(); p.pan.value = pan; level.connect(p); node = p; }
          node.connect(bus.input);
          if (this.engine.samples.play(g.ctx, level, 'bell')) return 1.4;
        }
        return tradeSound(s, g, bus, 'bell', at, gain * 0.7, pan);
      }
      case 'goose': { // a lion-head goose: nasal honks, sometimes a flurry
        const honks = 1 + Math.floor(r() * 3);
        for (let i = 0; i < honks; i++) {
          const t = at + i * (0.32 + r() * 0.12), f = 430 + r() * 90;
          s.tone(g, bus, { start: t, freq: f, glide: { to: f * 0.78, time: 0.17 }, type: 'sawtooth', attack: 0.01, decay: 0.2, gain: 0.22 * gain, lowpass: 1800, vibrato: { cents: 60, rate: 26 }, pan });
          s.tone(g, bus, { start: t, freq: f * 2, glide: { to: f * 1.56, time: 0.17 }, type: 'square', attack: 0.01, decay: 0.15, gain: 0.07 * gain, lowpass: 2600, pan });
        }
        return honks * 0.42;
      }
      case 'pound': { // two iron bars beating beef on a wooden block: a fast, even thud-thud
        const hits = 8 + Math.floor(r() * 10);
        for (let i = 0; i < hits; i++) {
          const t = at + i * 0.19 + (i % 2) * 0.012;
          s.tone(g, bus, { start: t, freq: 120 + (i % 2) * 22, glide: { to: 80, time: 0.05 }, attack: 0.001, decay: 0.07, gain: 0.32 * gain, pan });
          s.noise(g, bus, { start: t, color: 'brown', attack: 0.001, decay: 0.05, gain: 0.25 * gain, filter: { type: 'lowpass', freq: 650 }, pan });
          s.noise(g, bus, { start: t, color: 'white', attack: 0.001, decay: 0.012, gain: 0.05 * gain, filter: { type: 'bandpass', freq: 2600, q: 2 }, pan });
        }
        return hits * 0.19;
      }
      case 'teapour': { // kungfu tea: kettle water into the gaiwan, then the thin pour round three cups, cups on the tray
        s.noise(g, bus, { start: at, color: 'white', attack: 0.06, hold: 1.4, decay: 0.3, gain: 0.08 * gain, filter: { type: 'bandpass', freq: 1300, freqEnd: 2200, q: 1.4 }, pan, wet: 0.2 });
        for (let i = 0; i < 3; i++) s.noise(g, bus, { start: at + 2.3 + i * 0.75, color: 'pink', attack: 0.03, hold: 0.45, decay: 0.15, gain: 0.07 * gain, filter: { type: 'bandpass', freq: 2600 + i * 300, q: 2.2 }, pan });
        for (let i = 0; i < 3; i++) s.tone(g, bus, { start: at + 5 + i * 0.22, freq: 2900 + r() * 400, attack: 0.001, decay: 0.09, gain: 0.05 * gain, pan });
        return 5.8;
      }
      case 'crossing': { // the level-crossing bell: ding-ding while the train is near
        for (let i = 0; i < 4; i++) {
          s.tone(g, bus, { start: at + i * 0.36, freq: 1180, attack: 0.001, decay: 0.3, gain: 0.175 * gain, pan });
          s.tone(g, bus, { start: at + i * 0.36, freq: 1180 * 2.7, attack: 0.001, decay: 0.12, gain: 0.05 * gain, pan });
        }
        return 1.44;
      }
      default: return 1;
    }
  }

  /** A sung street call at `at` (or by the listener). Returns its length in seconds (0 if silent). */
  call(g: Graph, id: CallId, at: Vector3 | null, reach = 16, nameIndex = 0): number {
    const call = this.pack.calls[id];
    if (!call) return 0;
    const listener = this.listener;
    const distance = at && listener ? at.distanceTo(listener.position) : 0;
    const gain = at ? emitterGain(distance, reach) : 1;
    if (gain < 0.02) return 0;
    // a real recording of this call, when there is one and it has loaded
    const takes = CALL_CLIPS[id];
    if (takes) {
      const take = takes[this.callTurn++ % takes.length];
      for (const other of takes) this.clips.want(g.ctx, other);
      const tone = g.ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 7000 - clamp(distance / reach) * 4500;
      tone.connect(g.speech.input);
      const voice = this.clips.play(this.engine, g, take, tone, { gain: 1.1 * Math.max(0.12, gain), pan: at && listener ? panOf(at, listener) : 0 });
      if (voice) {
        voice.source.addEventListener('ended', () => tone.disconnect());
        this.recent.push({ kind: 'call', tune: `${id}:${take}`, gain: Math.round(gain * 100) / 100, running: true });
        if (this.recent.length > 6) this.recent.shift();
        return voice.duration;
      }
      tone.disconnect();
    }
    const length = callLength(call.syllables);
    if (!this.engine.claim(length, 1)) return 0;
    let syllables: readonly CallSyllable[] = call.syllables;
    if (id === 'dinner') {
      const name = this.pack.dinnerNames[nameIndex % this.pack.dinnerNames.length];
      syllables = [...name.syllables, ...call.syllables.slice(2)];
    }
    const ctx = g.ctx;
    const pan = at && listener ? panOf(at, listener) : 0;
    const t = ctx.currentTime + 0.05;
    // far calls lose their top end; outdoor walls send a little echo back
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200 - clamp(distance / reach) * 3200;
    const level = ctx.createGain(); level.gain.value = 0.9 * Math.max(0.12, gain);
    const nodes: AudioNode[] = [tone, level];
    tone.connect(level);
    let tail: AudioNode = level;
    if (typeof ctx.createStereoPanner === 'function') { const p = ctx.createStereoPanner(); p.pan.value = pan; level.connect(p); tail = p; nodes.push(p); }
    tail.connect(g.speech.input);
    const send = ctx.createGain(); send.gain.value = 0.35 + clamp(distance / reach) * 0.4;
    tail.connect(send).connect(g.reverbIn); nodes.push(send);
    let start = t;
    if (call.extra) start += tradeSound(this.synth, g, g.ambient, call.extra, t, Math.max(0.15, gain), pan) * (call.extra === 'bell' ? 0.5 : 1);
    const end = sing(this.engine, ctx, tone, call.singer, syllables, { start, gain: 0.45, random: this.random, dispose: nodes });
    this.recent.push({ kind: 'call', tune: id, gain: Math.round(gain * 100) / 100, running: true });
    if (this.recent.length > 6) this.recent.shift();
    return end - t;
  }

  debug(): EmitterDebug[] {
    return this.specs.map((spec, index): EmitterDebug => ({ kind: spec.kind, tune: spec.tune, gain: Math.round(this.gains[index] * 100) / 100, running: this.running.has(index) }))
      .filter(entry => entry.gain > 0 || entry.running).concat(this.recent);
  }
}
