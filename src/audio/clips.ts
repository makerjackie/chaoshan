import type { AudioEngine, Graph } from './engine';

/** Field recordings (public/audio/cs/*.mp3, sources in docs/ASSETS.md and public/dev/audio.json):
 * street calls, yingge drums, gongs, firecrackers, opera, the zheng, and the openly licensed
 * everyday sounds (geese, wok, roosters, frogs, harbor, birds). They are fetched
 * only when something near the listener wants them and played through the same
 * distance/pan rules. This is the game's only sound source besides the registered samples:
 * nothing is synthesized, so a clip that is missing or still loading simply stays silent. */

export const CLIPS = {
  /** 「豆花——草粿——」 a grass-jelly seller's call (two takes). */
  caoguoA: { file: 'caoguo-a.mp3', gain: 1.0 },
  caoguoB: { file: 'caoguo-b.mp3', gain: 0.75 },
  /** 「豆花～草粿～」 a seller's loudspeaker call (Douyin, three takes). */
  douhuaA: { file: 'douhua-a.mp3', gain: 0.5 },
  douhuaB: { file: 'douhua-b.mp3', gain: 0.5 },
  douhuaC: { file: 'douhua-c.mp3', gain: 0.5 },
  /** 「豆花——草粿——」 called in Teochew by a street seller (Douyin, 陈煥通). */
  douhuaD: { file: 'douhua-d.mp3', gain: 0.75 },
  /** The ding-ding-candy man striking his iron plate, calling. */
  dingding: { file: 'dingding.mp3', gain: 0.9 },
  /** Malt-candy seller (麦芽糖). */
  maiya: { file: 'maiya.mp3', gain: 0.9 },
  /** A scrap buyer's loudspeaker reciting what he takes (Mandarin, Douyin, 朱哥数码商行). */
  junkHorn: { file: 'junk-horn.mp3', gain: 0.55 },
  /** Yingge troupe drums and cymbals (loop). */
  yingge: { file: 'yingge-loop.mp3', gain: 0.8 },
  /** A crowd chanting 「哈蟹～哈蟹～」 with the yingge troupe (Douyin, 潮汕家乡事). */
  yinggeChant: { file: 'yingge-chant.mp3', gain: 0.7 },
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

  // ---- one-shot recordings for the little happenings and story cues (docs/ASSETS.md §1b)
  gooseA: { file: 'goose-a.mp3', gain: 0.8 },
  gooseB: { file: 'goose-b.mp3', gain: 0.8 },
  gooseC: { file: 'goose-c.mp3', gain: 0.8 },
  /** Meat pounded on a block with heavy bars (the beef-ball shop). */
  pound: { file: 'pound.mp3', gain: 0.7 },
  /** Kungfu tea: kettle water, the pour round the cups (two takes). */
  teaA: { file: 'tea-a.mp3', gain: 1.4 },
  teaB: { file: 'tea-b.mp3', gain: 1.4 },
  wok: { file: 'wok.mp3', gain: 0.55 },
  chop: { file: 'chop.mp3', gain: 1.0 },
  frog: { file: 'frog.mp3', gain: 0.6 },
  dogA: { file: 'dog-a.mp3', gain: 0.55 },
  dogB: { file: 'dog-b.mp3', gain: 0.5 },
  rooster: { file: 'rooster.mp3', gain: 0.6 },
  kidsLaugh: { file: 'kids-laugh.mp3', gain: 0.5 },
  giggle: { file: 'giggle.mp3', gain: 0.6 },
  /** A single stroke of the big yingge drum and two hardwood sticks struck together (the band game). */
  drumHit: { file: 'drum-hit.mp3', gain: 0.5 },
  clack: { file: 'clack.mp3', gain: 0.55 },
  firework: { file: 'firework.mp3', gain: 0.6 },
  templeBell: { file: 'temple-bell.mp3', gain: 0.5 },
  gullA: { file: 'gull-a.mp3', gain: 0.5 },
  gullB: { file: 'gull-b.mp3', gain: 0.5 },

  // ---- ambient beds (loops) for the villages, the old street, the fields and the harbor
  chickens: { file: 'chickens-loop.mp3', gain: 0.7 },
  street: { file: 'street-loop.mp3', gain: 0.45 },
  market: { file: 'market-loop.mp3', gain: 0.6 },
  /** A hawker's recorded loudspeaker call in Teochew. */
  hawker: { file: 'hawker-loop.mp3', gain: 0.6 },
  harbor: { file: 'harbor-loop.mp3', gain: 0.8 },
  waves: { file: 'waves-loop.mp3', gain: 0.9 },
  engine: { file: 'engine-loop.mp3', gain: 0.45 },
  birds: { file: 'birds-loop.mp3', gain: 0.5 },
  bulbul: { file: 'bulbul-loop.mp3', gain: 0.6 },
  frogs: { file: 'frogs-loop.mp3', gain: 0.5 },
  firecrackersFar: { file: 'firecrackers-far.mp3', gain: 0.3 },
  /** A Teochew grandma singing a children's song to the little ones. */
  grandma: { file: 'grandma-song.mp3', gain: 0.7 },
  /** The wooden fish knocked at the temple. */
  muyu: { file: 'muyu-knocks.mp3', gain: 0.55 },

  // ---- third round (docs/ASSETS.md §1b): village life and the festival
  /** Mahjong tiles shuffled and slapped down in a village house on a Sunday afternoon. */
  mahjong: { file: 'mahjong-loop.mp3', gain: 0.6 },
  /** Lion-dance drums and gongs (Hong Kong), heard from a far village once the festival is on. */
  liondance: { file: 'liondance-loop.mp3', gain: 0.55 },
  /** A gentle breeze for the hills. */
  breeze: { file: 'breeze-loop.mp3', gain: 0.35 },
  /** A close string of firecrackers crackling. */
  firecrackerClose: { file: 'firecracker-close.mp3', gain: 0.6 },
  /** A scooter going by on a country road. */
  scooter: { file: 'scooter.mp3', gain: 0.5 },
  /** Plastic slippers on concrete, one step each. Gain 0.125 = the old 0.35 minus 9 dB (too loud while walking). */
  step1: { file: 'step-1.mp3', gain: 0.125 }, step2: { file: 'step-2.mp3', gain: 0.125 },
  step3: { file: 'step-3.mp3', gain: 0.125 }, step4: { file: 'step-4.mp3', gain: 0.125 },
  step5: { file: 'step-5.mp3', gain: 0.125 }, step6: { file: 'step-6.mp3', gain: 0.125 },
  step7: { file: 'step-7.mp3', gain: 0.125 }, step8: { file: 'step-8.mp3', gain: 0.125 },
  /** A foot in shallow water (Freesound 861369, ChristopherJngs, CC0): three steps of one take. */
  splash1: { file: 'splash-1.mp3', gain: 0.35 }, splash2: { file: 'splash-2.mp3', gain: 0.35 }, splash3: { file: 'splash-3.mp3', gain: 0.35 },
  /** A soft knock on a wooden table for buttons and pages (Freesound 704935, AidanSounds, CC0). */
  uiTap: { file: 'ui-tap.mp3', gain: 0.3 },
} as const;
export type ClipId = keyof typeof CLIPS;

/** Recorded takes for the world's little happenings (emitters.ts) and story cues (cues.ts);
 * one is picked at random; while none has loaded the happening is silent. */
export const TAKES: Partial<Record<string, ClipId[]>> = {
  goose: ['gooseA', 'gooseB', 'gooseC'], honk: ['gooseA', 'gooseC'],
  pound: ['pound'], teapour: ['teaA', 'teaB'], kitchen: ['wok', 'chop'], frogs: ['frog'],
  dog: ['dogA', 'dogB'], bark: ['dogA', 'dogB'], rooster: ['rooster'], kids: ['kidsLaugh'], giggle: ['giggle'],
  drum: ['drumHit'], clack: ['clack'], firework: ['firework'], firecracker: ['firecrackerBurst', 'firecrackerClose'],
  templebell: ['templeBell'], gull: ['gullA', 'gullB'],
  scooter: ['scooter'],
  step: ['step1', 'step2', 'step3', 'step4', 'step5', 'step6', 'step7', 'step8'],
  splash: ['splash1', 'splash2', 'splash3'], uitap: ['uiTap'],
};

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

  /** Play one loaded take of a happening or cue (`TAKES[kind]`), asking for the others.
   * Null when none has loaded yet (the caller stays silent). */
  playTake(engine: AudioEngine, g: Graph, kind: string, destination: AudioNode, o: { gain?: number; pan?: number; random?: () => number; rate?: number } = {}): ClipVoice | null {
    const takes = TAKES[kind];
    if (!takes) return null;
    for (const id of takes) this.want(g.ctx, id);
    const loaded = takes.filter(id => this.ready(id));
    if (!loaded.length) return null;
    const id = loaded[Math.floor((o.random ?? Math.random)() * loaded.length) % loaded.length];
    return this.play(engine, g, id, destination, { gain: o.gain, pan: o.pan, rate: o.rate });
  }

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
