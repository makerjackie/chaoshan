import { Vector3 } from 'three';
import type { AudioEngine, Graph } from './engine';
import { clamp, mulberry32 } from './util';
import { ClipBank, CLIPS, type ClipId, type ClipVoice } from './clips';

/** Street calls that have a field recording (see clips.ts). */
export type CallId = 'knife' | 'icepop' | 'popcorn' | 'melon' | 'junk' | 'bike' | 'dinner' | 'douhua';

/** Recorded sounds that live at a place in the world: opera at the stage, hens in the lanes, geese,
 * a dog, a rooster. The world lists them (`WorldEmitter`); this field plays the ones near the
 * listener, attenuated by distance and panned to the camera's left/right. Far emitters cost
 * nothing: no nodes exist for them. A kind without a recording (anything not in clips.ts) is silent. */

export type EmitterKind = 'clip' | 'frogs' | 'kitchen' | 'bikebell' | 'cry' | 'goose' | 'pound' | 'teapour'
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

/** Most recorded loops at once (beds overlap where places meet: a village by the fields). */
export const MAX_CLIPS = 5;

/** Street calls that have field recordings (picked in turn); the rest are silent. */
const CALL_CLIPS: Partial<Record<CallId, ClipId[]>> = { knife: ['caoguoA', 'caoguoB'], douhua: ['douhuaA', 'douhuaB', 'douhuaC', 'douhuaD'], icepop: ['dingding'], junk: ['maiya', 'junkHorn'] };

interface Ambient { clock: number; busyUntil: number }

export interface EmitterDebug { kind: string; tune?: string; gain: number; running: boolean }

export class EmitterField {
  private specs: EmitterSpec[] = [];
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

  constructor(private readonly engine: AudioEngine) {}

  set(specs: readonly EmitterSpec[]): void {
    this.stopAll();
    this.specs = specs.filter(spec => spec.kind !== 'cry').map(spec => ({ ...spec, at: spec.at.clone() }));
    this.gains = this.specs.map(() => 0);
    this.ambient.clear();
  }

  stopAll(): void {
    for (const voice of this.loops.values()) { try { voice.source.stop(); } catch { /* already stopped */ } }
    this.loops.clear();
  }

  /** Per frame. `active` false (menus, dialogue) lowers everything a little. */
  update(g: Graph, dt: number, day: number, active: boolean): void {
    this.time += dt;
    const listener = this.listener;
    if (!listener) return;
    const now = g.ctx.currentTime;
    const duck = active ? 1 : 0.45;
    // ---- distance gain of every emitter
    this.specs.forEach((spec, index) => {
      const distance = spec.at.distanceTo(listener.position);
      const reach = spec.reach ?? 10;
      let gain = inWindow(day, spec.from, spec.to) ? emitterGain(distance, reach) * (spec.level ?? 1) : 0;
      if (spec.kind === 'clip' && !cycleOn(this.time, spec.cycle, index * 17)) gain = 0;
      this.gains[index] = gain;
    });
    let loudest = 0;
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
      if (spec.kind === 'clip') return;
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
      case 'frogs': return 0.3 + r * 2.2;
      case 'kitchen': return 3 + r * 6;
      case 'bikebell': return 16 + r * 28;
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

  /** Play one ambient happening from its recorded takes; returns its length in seconds (silent kinds: 1). */
  private happen(g: Graph, kind: EmitterKind, at: number, gain: number, pan: number): number {
    if (kind === 'bikebell') return this.bell(g, gain, pan);
    if (!this.engine.claim(0.8, 0)) return 0.5;
    const take = this.clips.playTake(this.engine, g, kind, g.ambient.input, { gain, pan, random: this.random });
    return take ? take.duration : 1;
  }

  /** The bicycle bell recording (CC0), when it is registered and loaded. */
  private bell(g: Graph, gain: number, pan: number): number {
    if (!this.engine.samples.has('bell')) return 1;
    const level = g.ctx.createGain(); level.gain.value = 0.4 * gain;
    let node: AudioNode = level;
    if (typeof g.ctx.createStereoPanner === 'function') { const p = g.ctx.createStereoPanner(); p.pan.value = pan; level.connect(p); node = p; }
    node.connect(g.ambient.input);
    return this.engine.samples.play(g.ctx, level, 'bell') ? 1.4 : 1;
  }

  /** A street call at `at` (or by the listener). Returns its length in seconds, 0 when it was not heard:
   * calls without a recording (popcorn, melon, bike, dinner) are only shown as a bubble. */
  call(g: Graph, id: CallId, at: Vector3 | null, reach = 16): number {
    const takes = CALL_CLIPS[id];
    if (!takes) return 0;
    const listener = this.listener;
    const distance = at && listener ? at.distanceTo(listener.position) : 0;
    const gain = at ? emitterGain(distance, reach) : 1;
    if (gain < 0.02) return 0;
    const take = takes[this.callTurn++ % takes.length];
    for (const other of takes) this.clips.want(g.ctx, other);
    const tone = g.ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 7000 - clamp(distance / reach) * 4500;
    tone.connect(g.speech.input);
    const voice = this.clips.play(this.engine, g, take, tone, { gain: 0.9 * Math.max(0.12, gain), pan: at && listener ? panOf(at, listener) : 0 });
    if (!voice) { tone.disconnect(); return 0; }
    const done = voice.source.onended;
    voice.source.onended = event => { done?.call(voice.source, event); tone.disconnect(); };
    this.recent.push({ kind: 'call', tune: `${id}:${take}`, gain: Math.round(gain * 100) / 100, running: true });
    if (this.recent.length > 6) this.recent.shift();
    return voice.duration;
  }

  debug(): EmitterDebug[] {
    return this.specs.map((spec, index): EmitterDebug => ({ kind: spec.kind, gain: Math.round(this.gains[index] * 100) / 100, running: this.loops.has(index) }))
      .filter(entry => entry.gain > 0 || entry.running).concat(this.recent);
  }
}
