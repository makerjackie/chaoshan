import type { Vector3 } from 'three';
import { SummerAudio, type Cue } from './summer';
import { Ambience } from './ambience';
import { AudioEngine, type EngineOptions, type Graph } from './engine';
import { MusicPlayer } from './music';
import type { SampleOptions } from './samples';
import { Sfx } from './sfx';
import { Synth } from './synth';
import type { SoundEvent, SoundFrame, UiSound, Voice } from './types';
import { Babble } from './voice';
import { EmitterField, type EmitterDebug, type EmitterSpec } from './emitters';
import type { CallId } from './era';
import { setWordsEnabled } from './words';

export type { SoundFrame, UiSound, Voice, SoundEvent } from './types';
export { SOUND_EVENTS } from './types';
export type { SampleOptions } from './samples';
export type { EngineOptions } from './engine';
export type { EmitterSpec, EmitterDebug } from './emitters';
export type { CallId, TuneId, SoundPack } from './era';

export interface GameSoundOptions extends EngineOptions {
  /** Test hook: rethrow errors instead of swallowing them (production never lets audio crash the game). */
  strict?: boolean;
}
export * from './theory';

/** Procedural audio for 潮汕小星球 (engine from Yarn Planet): no files, everything is synthesized with WebAudio.
 *
 * - master bus: gain -> gentle compressor -> destination, with a generated-impulse reverb send
 * - ambience: intermittent music-box phrases (denser with `frame.life`), sea waves near water, light wind
 * - music-box melody per thread kind, footsteps, pickup / reel / taut / connect / revive / finale
 * - UI clicks and per-voice dialogue babble
 *
 * The context is created only after a user gesture (`start()`, or a UI sound once the page has
 * been interacted with) and every method is a safe no-op when WebAudio is unavailable.
 * Real recordings can replace any synthesized event later via `registerSample`; nothing is
 * registered or loaded by default. */
export class GameSound {
  private readonly engine: AudioEngine;
  private readonly synth: Synth;
  private readonly music: MusicPlayer;
  private readonly sfx: Sfx;
  private readonly ambience: Ambience;
  private readonly babble: Babble;
  private readonly summer: SummerAudio;
  private readonly emitters: EmitterField;
  private day = 0;
  private stepClock = 0;
  private stepSide = 1;
  private wasGrounded = true;
  private airborneVertical = 0;

  private readonly strict: boolean;

  constructor(options: GameSoundOptions = {}) {
    this.strict = !!options.strict;
    this.engine = new AudioEngine(options);
    this.synth = new Synth(this.engine);
    this.music = new MusicPlayer(this.engine, this.synth);
    this.sfx = new Sfx(this.engine, this.synth, this.music);
    this.ambience = new Ambience(this.engine, this.music);
    this.babble = new Babble(this.engine);
    this.summer = new SummerAudio(this.engine, this.synth, this.music);
    this.emitters = new EmitterField(this.engine, this.synth);
    this.summer.clips = this.emitters.clips;
  }

  get enabled(): boolean { return this.engine.enabled; }
  get started(): boolean { return this.engine.started; }
  /** True once the context exists and sound can play right now. */
  get live(): boolean { return this.engine.live() !== null; }

  /** Call from a user gesture (the start button). Creates and resumes the audio context. */
  start(): void { this.guard(() => this.engine.start()); }
  setEnabled(enabled: boolean): void { setWordsEnabled(enabled); this.guard(() => this.engine.setEnabled(enabled)); }
  setPaused(paused: boolean): void { this.guard(() => this.engine.setPaused(paused)); }
  dispose(): void { this.guard(() => { this.ambience.stop(this.engine.live()); this.babble.stop(); this.emitters.stopAll(); this.engine.dispose(); }); }

  /** Replace a synthesized event with a recording (decoded lazily on first use; synth until ready). */
  registerSample(event: SoundEvent, url: string, options?: SampleOptions): void { this.engine.samples.register(event, url, options); }
  unregisterSample(event: SoundEvent): void { this.engine.samples.unregister(event); }
  /** Fetch and decode every registered sample now (call after a gesture). */
  async preloadSamples(): Promise<void> {
    const g = this.engine.ensure();
    if (g) await this.engine.samples.preload(g.ctx);
  }

  ui(action: UiSound): void {
    this.play(`ui.${action}` as SoundEvent, 'sfx', g => this.sfx.ui(g, action));
  }

  /** Per-frame driver: ambience, footsteps, jump/land, dialogue babble. */
  update(frame: SoundFrame): void {
    this.guard(() => {
      const g = this.engine.live();
      if (!g) { this.stepClock = 0; return; }
      const active = frame.active ?? true;
      this.babble.update(frame.dt, g);
      this.ambience.update(frame, g);
      if (frame.listener) this.emitters.listener = frame.listener;
      this.emitters.update(g, frame.dt, this.day, active, { train: frame.train });
      this.summer.musicDuck = this.emitters.musicLevel;
      this.summer.update(g, frame.dt, this.day, active, this.babble.speaking);
      if (!active) { this.wasGrounded = frame.grounded; return; }

      // Jump and landing from ground-contact transitions.
      const vertical = frame.verticalSpeed ?? 0;
      if (this.wasGrounded && !frame.grounded && vertical > 1) this.play('jump', 'sfx', gg => this.sfx.jump(gg));
      if (!frame.grounded) this.airborneVertical = Math.min(this.airborneVertical, vertical);
      if (!this.wasGrounded && frame.grounded) {
        const intensity = clamp01(-this.airborneVertical / 6);
        if (this.airborneVertical < -0.8) this.play('land', 'sfx', gg => this.sfx.land(gg, intensity));
        this.airborneVertical = 0;
      }
      this.wasGrounded = frame.grounded;

      if (frame.grounded && frame.moving > 0.1) {
        this.stepClock += frame.dt * (frame.sprinting ? 2.6 : 2.1) * Math.min(1.3, frame.moving);
        if (this.stepClock >= 1) {
          this.stepClock -= 1;
          this.play('step', 'sfx', gg => {
            // real slipper steps on concrete once they have loaded; splashes and the first steps are synthesized
            const side = (this.stepSide = -this.stepSide) * 0.12;
            if (!frame.water && this.emitters.clips.playTake(this.engine, gg, 'step', gg.sfx.input, { gain: frame.sprinting ? 1.2 : 0.9, pan: side })) return;
            this.sfx.footstep(gg, { water: !!frame.water, sprint: !!frame.sprinting });
          });
        }
      } else this.stepClock = Math.min(this.stepClock, 0.6);
    });
  }

  /** The game's sound as a stream while a clip is being recorded. */
  tapForRecording(): MediaStream | null { return this.engine.tap(); }
  untapRecording(): void { this.engine.untap(); }

  /** Start syllable babble in `voice` (safe to call every frame while text is revealing). */
  dialogue(voice: Voice): void { this.guard(() => this.babble.set(voice)); }
  stopDialogue(): void { this.babble.stop(); }

  /** Story cue, panned and attenuated from `at` relative to the listener. */
  cue(cue: Cue, at?: Vector3, listener?: Vector3, forward?: Vector3, normal?: Vector3): void {
    this.guard(() => {
      const g = this.engine.live();
      if (!g) return;
      if (listener && forward && normal) this.summer.listener = { position: listener, forward, normal };
      this.summer.cue(g, cue, at);
    });
  }
  /** A called-out "—ah—!" in `voice`, with an echo. */
  shout(voice: Voice, at?: Vector3, listener?: Vector3, forward?: Vector3, normal?: Vector3): void {
    this.guard(() => {
      const g = this.engine.live();
      if (!g) return;
      if (listener && forward && normal) this.summer.listener = { position: listener, forward, normal };
      this.summer.shout(g, voice, at);
    });
  }
  /** The world's sound emitters (radios, loudspeakers, ping-pong, frogs…). Call once after the world is built. */
  setEmitters(specs: readonly EmitterSpec[]): void { this.guard(() => this.emitters.set(specs)); }
  /** Sing a street call at `at`. Returns its length in seconds, 0 when it was not heard (too far, muted). */
  sing(call: CallId, at: Vector3 | null, reach?: number, nameIndex = 0): number {
    let length = 0;
    this.guard(() => {
      const g = this.engine.live();
      if (g) length = this.emitters.call(g, call, at, reach, nameIndex);
    });
    return length;
  }
  /** DEV: which emitters are audible right now. */
  emitterDebug(): EmitterDebug[] { return this.emitters.debug(); }
  /** Granny's radio, 0..1 by distance. */
  setRadio(level: number): void { this.summer.setRadio(level); }
  /** Friends in the line: one more instrument each. */
  setGang(count: number): void { this.summer.setGang(count); }
  /** 0 afternoon … 1 night: cicadas give way to crickets. */
  setDay(day: number, _position?: Vector3): void { this.day = day; }
  chapterComplete(): void { this.play('chapterComplete', 'music', g => this.music.chapterComplete(g)); }

  // ---------------------------------------------------------------- internals
  /** Play a registered sample if one is ready, otherwise run the synth version. */
  private play(event: SoundEvent, bus: 'sfx' | 'music', synth: (g: Graph) => void): void {
    this.guard(() => {
      const g = this.engine.live();
      if (!g) return;
      if (this.engine.samples.has(event) && this.engine.samples.play(g.ctx, g[bus].input, event)) return;
      synth(g);
    });
  }

  /** Audio must never take the game down. */
  private guard(run: () => void): void {
    try { run(); } catch (error) {
      if (this.strict) throw error;
      if (typeof console !== 'undefined' && (import.meta as { env?: { DEV?: boolean } }).env?.DEV) console.warn('audio', error);
    }
  }
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0.2, value));
