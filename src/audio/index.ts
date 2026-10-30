import type { Vector3 } from 'three';
import { CueSounds, type Cue } from './cues';
import { AudioEngine, type EngineOptions } from './engine';
import type { SampleOptions } from './samples';
import type { SoundEvent, SoundFrame, UiSound, Voice } from './types';
import { EmitterField, type CallId, type EmitterDebug, type EmitterSpec } from './emitters';
import { setWordsEnabled } from './words';

export type { SoundFrame, UiSound, Voice, SoundEvent } from './types';
export { SOUND_EVENTS } from './types';
export type { SampleOptions } from './samples';
export type { EngineOptions } from './engine';
export type { EmitterSpec, EmitterDebug, CallId } from './emitters';
export type { Cue } from './cues';

export interface GameSoundOptions extends EngineOptions {
  /** Test hook: rethrow errors instead of swallowing them (production never lets audio crash the game). */
  strict?: boolean;
}

/** Audio for 潮汕小星球: real recordings only, nothing is synthesized.
 *
 * - master bus: gain -> gentle compressor -> destination, with a generated-room reverb send
 * - world emitters: recorded loops and happenings placed on the planet (src/world/sounds.ts)
 * - recorded footsteps, story cues, street calls, the afternoon zheng track
 * - UI clicks, jumps, landings, dialogue voices and every cue without a recording are silent
 *
 * The context is created only after a user gesture (`start()`) and every method is a safe no-op
 * when WebAudio is unavailable. A clip that is missing or still loading stays silent. */
/** Pitch of the wooden knock per UI action; actions not listed are silent. */
const UI_TAP: Partial<Record<UiSound, number>> = { click: 1, open: 1.08, close: 0.9, toggle: 1.04, start: 0.95, paper: 1.12, stamp: 0.85 };

export class GameSound {
  private readonly engine: AudioEngine;
  private readonly cues: CueSounds;
  private readonly emitters: EmitterField;
  private day = 0;
  private stepClock = 0;
  private stepSide = 1;

  private readonly strict: boolean;

  constructor(options: GameSoundOptions = {}) {
    this.strict = !!options.strict;
    this.engine = new AudioEngine(options);
    this.cues = new CueSounds(this.engine);
    this.emitters = new EmitterField(this.engine);
    this.cues.clips = this.emitters.clips;
  }

  get enabled(): boolean { return this.engine.enabled; }
  get started(): boolean { return this.engine.started; }
  /** True once the context exists and sound can play right now. */
  get live(): boolean { return this.engine.live() !== null; }

  /** Call from a user gesture (the start button). Creates and resumes the audio context. */
  start(): void { this.guard(() => this.engine.start()); }
  setEnabled(enabled: boolean): void { setWordsEnabled(enabled); this.guard(() => this.engine.setEnabled(enabled)); }
  setPaused(paused: boolean): void { this.guard(() => this.engine.setPaused(paused)); }
  dispose(): void { this.guard(() => { this.emitters.stopAll(); this.engine.dispose(); }); }

  /** Register a recording under a sound event (decoded lazily on first use; silent until ready). */
  registerSample(event: SoundEvent, url: string, options?: SampleOptions): void { this.engine.samples.register(event, url, options); }
  unregisterSample(event: SoundEvent): void { this.engine.samples.unregister(event); }
  /** Fetch and decode every registered sample now (call after a gesture). */
  async preloadSamples(): Promise<void> {
    const g = this.engine.ensure();
    if (g) await this.engine.samples.preload(g.ctx);
  }

  /** Buttons and pages: one recorded knock on wood, pitched a little per action (the others stay silent). */
  ui(action: UiSound): void {
    const rate = UI_TAP[action];
    if (!rate) return;
    this.guard(() => {
      const g = this.engine.live();
      if (g) this.emitters.clips.playTake(this.engine, g, 'uitap', g.sfx.input, { rate: rate * (0.97 + Math.random() * 0.06) });
    });
  }

  /** Per-frame driver: world emitters, the afternoon track, recorded footsteps. */
  update(frame: SoundFrame): void {
    this.guard(() => {
      const g = this.engine.live();
      if (!g) { this.stepClock = 0; return; }
      const active = frame.active ?? true;
      g.ambient.input.gain.setTargetAtTime(active ? 1 : 0.4, g.ctx.currentTime, 0.5);
      if (frame.listener) this.emitters.listener = frame.listener;
      this.emitters.update(g, frame.dt, this.day, active);
      this.cues.musicDuck = this.emitters.musicLevel;
      this.cues.update(g, frame.dt, this.day, active, false);
      if (!active) return;

      if (frame.grounded && frame.moving > 0.1) {
        this.stepClock += frame.dt * (frame.sprinting ? 2.6 : 2.1) * Math.min(1.3, frame.moving);
        if (this.stepClock >= 1) {
          this.stepClock -= 1;
          // real slipper steps on concrete (about 9 dB under the first mix), splashes in water. Each step
          // varies a little in level, pitch and side so the walk does not sound like a loop.
          const side = (this.stepSide = -this.stepSide) * 0.12;
          const level = (frame.sprinting ? 1.1 : 0.85) * (0.85 + Math.random() * 0.25);
          this.emitters.clips.playTake(this.engine, g, frame.water ? 'splash' : 'step', g.sfx.input, { gain: level, pan: side, rate: 0.94 + Math.random() * 0.12 });
        }
      } else this.stepClock = Math.min(this.stepClock, 0.6);
    });
  }

  /** The game's sound as a stream while a clip is being recorded. */
  tapForRecording(): MediaStream | null { return this.engine.tap(); }
  untapRecording(): void { this.engine.untap(); }

  /** Story cue, panned and attenuated from `at` relative to the listener. Cues without a recording are silent. */
  cue(cue: Cue, at?: Vector3, listener?: Vector3, forward?: Vector3, normal?: Vector3): void {
    this.guard(() => {
      const g = this.engine.live();
      if (!g) return;
      if (listener && forward && normal) this.cues.listener = { position: listener, forward, normal };
      this.cues.cue(g, cue, at);
    });
  }
  /** A called-out "—ah—!" used to be a synthesized vowel; it is silent now (no recording). */
  shout(_voice: Voice, _at?: Vector3, _listener?: Vector3, _forward?: Vector3, _normal?: Vector3): void { /* silent by design */ }
  /** The world's recorded emitters (hens, geese, opera, gongs…). Call once after the world is built. */
  setEmitters(specs: readonly EmitterSpec[]): void { this.guard(() => this.emitters.set(specs)); }
  /** Play a street call at `at`. Returns its length in seconds, 0 when it was not heard (no recording, too far, muted). */
  sing(call: CallId, at: Vector3 | null, reach?: number, _nameIndex = 0): number {
    let length = 0;
    this.guard(() => {
      const g = this.engine.live();
      if (g) length = this.emitters.call(g, call, at, reach);
    });
    return length;
  }
  /** DEV: which emitters are audible right now. */
  emitterDebug(): EmitterDebug[] { return this.emitters.debug(); }
  /** Friends in the line (silent: the gang theme was synthesized and is gone). */
  setGang(_count: number): void { /* silent by design */ }
  /** 0 afternoon … 1 night: gates the emitters' time windows and the track's level. */
  setDay(day: number, _position?: Vector3): void { this.day = day; }

  // ---------------------------------------------------------------- internals
  /** Audio must never take the game down. */
  private guard(run: () => void): void {
    try { run(); } catch (error) {
      if (this.strict) throw error;
      if (typeof console !== 'undefined' && (import.meta as { env?: { DEV?: boolean } }).env?.DEV) console.warn('audio', error);
    }
  }
}
