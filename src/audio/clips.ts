import type { AudioEngine, Graph } from './engine';

/** Field recordings of Chaoshan (public/audio/cs/*.mp3, sources in docs/ASSETS.md):
 * street calls, yingge drums, gongs, firecrackers, opera, the zheng. They are fetched
 * only when something near the listener wants them and played through the same
 * distance/pan rules as the synthesized emitters. A clip that is missing or still
 * loading simply stays silent (calls fall back to the formant singer). */

export const CLIPS = {
  /** 「豆花——草粿——」 a grass-jelly seller's call (two takes). */
  caoguoA: { file: 'caoguo-a.mp3', gain: 1.0 },
  caoguoB: { file: 'caoguo-b.mp3', gain: 1.0 },
  /** The ding-ding-candy man striking his iron plate, calling. */
  dingding: { file: 'dingding.mp3', gain: 0.9 },
  /** Malt-candy seller (麦芽糖). */
  maiya: { file: 'maiya.mp3', gain: 0.9 },
  /** Yingge troupe drums and cymbals (loop). */
  yingge: { file: 'yingge-loop.mp3', gain: 0.8 },
  /** Chaozhou big gongs and drums (loop). */
  daluogu: { file: 'daluogu-loop.mp3', gain: 0.7 },
  /** Firecracker string (loop) and a short burst. */
  firecrackers: { file: 'firecracker-loop.mp3', gain: 0.55 },
  firecrackerBurst: { file: 'firecracker-burst.mp3', gain: 0.7 },
  /** Teochew opera from an old record (loop at the stage). */
  opera: { file: 'opera-loop.mp3', gain: 0.75 },
  /** Chaozhou zheng, a 1956 recording (granny's radio, the overseas mansion). */
  zheng: { file: 'zheng-loop.mp3', gain: 0.6 },
  /** Chaozhou string ensemble 弦诗乐. */
  xianshi: { file: 'xianshi-loop.mp3', gain: 0.6 },
} as const;
export type ClipId = keyof typeof CLIPS;

interface Entry { state: 'idle' | 'loading' | 'ready' | 'failed'; buffer?: AudioBuffer }

export class ClipBank {
  private readonly entries = new Map<ClipId, Entry>();
  constructor(private readonly base = clipBase()) {}

  /** Start fetching (once). */
  want(ctx: BaseAudioContext, id: ClipId): void {
    let entry = this.entries.get(id);
    if (entry) return;
    entry = { state: 'loading' };
    this.entries.set(id, entry);
    const target = entry;
    fetch(this.base + CLIPS[id].file)
      .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.arrayBuffer(); })
      .then(data => ctx.decodeAudioData(data))
      .then(buffer => { target.buffer = buffer; target.state = 'ready'; })
      .catch(() => { target.state = 'failed'; });
  }

  ready(id: ClipId): AudioBuffer | null { const e = this.entries.get(id); return e?.state === 'ready' ? e.buffer! : null; }

  /** Play a clip once (or looped) into `destination` through a gain and a panner.
   * Returns the nodes so callers can fade them, or null when the clip isn't ready. */
  play(engine: AudioEngine, g: Graph, id: ClipId, destination: AudioNode, o: { gain?: number; pan?: number; loop?: boolean; offset?: number; rate?: number } = {}): ClipVoice | null {
    const buffer = this.ready(id);
    if (!buffer) { this.want(g.ctx, id); return null; }
    if (!o.loop && !engine.claim(Math.min(buffer.duration, 3), 1)) return null;
    const ctx = g.ctx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = !!o.loop;
    if (o.rate) source.playbackRate.value = o.rate;
    const level = ctx.createGain();
    level.gain.value = (o.gain ?? 1) * CLIPS[id].gain;
    source.connect(level);
    let tail: AudioNode = level;
    let panner: StereoPannerNode | null = null;
    if (typeof ctx.createStereoPanner === 'function') { panner = ctx.createStereoPanner(); panner.pan.value = o.pan ?? 0; level.connect(panner); tail = panner; }
    tail.connect(destination);
    const send = ctx.createGain(); send.gain.value = 0.18; tail.connect(send).connect(g.reverbIn);
    source.onended = () => { source.disconnect(); level.disconnect(); panner?.disconnect(); send.disconnect(); };
    source.start(ctx.currentTime + 0.02, (o.offset ?? 0) % buffer.duration);
    return { source, level, panner, duration: buffer.duration };
  }
}

export interface ClipVoice { source: AudioBufferSourceNode; level: GainNode; panner: StereoPannerNode | null; duration: number }

function clipBase(): string {
  const env = (import.meta as { env?: { BASE_URL?: string } }).env;
  return `${env?.BASE_URL ?? '/'}audio/cs/`;
}
