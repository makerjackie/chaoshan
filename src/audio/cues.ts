import { Vector3 } from 'three';
import type { AudioEngine, Graph } from './engine';
import type { ClipBank } from './clips';
import { clamp } from './util';

/** Story cues and the afternoon's background, all from real recordings (docs/ASSETS.md):
 * - story cues play a recorded take when there is one (geese, the yard dog, children laughing, the
 *   yingge drum and sticks, firecrackers, fireworks); every other cue is silent
 * - the afternoon track (a Chaozhou zheng recording): played through once, then a few minutes of
 *   just the village, ducked under loudspeakers and conversation
 * - a far-off bicycle bell now and then (CC0 recording) */

export type Cue = 'tap' | 'slap' | 'flip' | 'boing' | 'beat' | 'miss' | 'tick' | 'pop' | 'join' | 'found' | 'giggle' | 'bark' | 'call' | 'chime' | 'buy' | 'paper' | 'train' | 'boom' | 'bell' | 'arcade'
  | 'drum' | 'clack' | 'honk' | 'firecracker' | 'firework';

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
/** The track under the world: well below the village beds and the footsteps. */
const TRACK_LEVEL = 0.1;

/** Cues that have a recording: which take family, which bus, how loud. Everything else is silent. */
const CUE_TAKES: Partial<Record<Cue, { take: string; bus: 'sfx' | 'ambient'; gain?: number; dry?: boolean }>> = {
  honk: { take: 'honk', bus: 'sfx' }, bark: { take: 'bark', bus: 'sfx' },
  giggle: { take: 'giggle', bus: 'sfx' }, found: { take: 'giggle', bus: 'sfx' },
  drum: { take: 'drum', bus: 'sfx', dry: true }, clack: { take: 'clack', bus: 'sfx', dry: true },
  // the wooden sticks, struck softly, for a tick of the band game or a knock on glass
  tick: { take: 'clack', bus: 'sfx', gain: 0.3, dry: true }, tap: { take: 'clack', bus: 'sfx', gain: 0.3 },
  firework: { take: 'firework', bus: 'ambient' }, firecracker: { take: 'firecracker', bus: 'ambient' },
};

export class CueSounds {
  private track: AudioBufferSourceNode | null = null;
  private trackOut: GainNode | null = null;
  private trackRest = MUSIC_FIRST;
  private bellClock = 18;
  private day = 0;
  listener: Listener | null = null;
  /** The recorded takes, shared with the emitters. */
  clips: ClipBank | null = null;
  /** 0..1: a loudspeaker or opera loop is playing nearby; the afternoon track steps back. */
  musicDuck = 0;

  constructor(private readonly engine: AudioEngine) {}

  /** Called every frame: the track and the far bell keep their schedules. */
  update(g: Graph, dt: number, day: number, active: boolean, duck: boolean): void {
    this.day = day;
    this.bellClock -= dt;
    if (this.bellClock <= 0) {
      this.bellClock = 14 + Math.random() * 22;
      if (day < 0.75 && active) this.bicycleBell(g, (Math.random() - 0.5) * 1.4, 0.35 + Math.random() * 0.4);
    }
    this.afternoonTrack(g, dt, active, duck);
  }

  /** The afternoon track: once through, then a rest. */
  private afternoonTrack(g: Graph, dt: number, active: boolean, duck: boolean): void {
    const ctx = g.ctx;
    // straight to the master: the room reverb smears a recording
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
    if (!this.engine.samples.has('bell')) return;
    let node: AudioNode = g.ambient.input;
    if (typeof g.ctx.createStereoPanner === 'function') { const p = g.ctx.createStereoPanner(); p.pan.value = pan; p.connect(g.ambient.input); node = p; }
    const level = g.ctx.createGain(); level.gain.value = 0.35 * gain; level.connect(node);
    this.engine.samples.play(g.ctx, level, 'bell');
  }

  /** A story cue at `at`: a recording if it has one, otherwise silence. */
  cue(g: Graph, cue: Cue, at?: Vector3): void {
    const recorded = CUE_TAKES[cue];
    if (!recorded || !this.clips) return;
    const { pan, gain } = spatial(at, this.listener);
    const k = Math.max(0.15, gain);
    if (!this.engine.claim(0.6, 2)) return;
    const bus = recorded.bus === 'ambient' ? g.ambient.input : g.sfx.input;
    this.clips.playTake(this.engine, g, recorded.take, bus, { gain: (recorded.gain ?? 1) * (recorded.dry ? 1 : k), pan: recorded.dry ? 0 : pan });
  }
}
