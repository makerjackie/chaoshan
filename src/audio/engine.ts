import { VoiceBudget, mulberry32 } from './util';
import { SampleBank } from './samples';

/** WebAudio plumbing: lazy context, master chain, buses, a generated room reverb (an effect, not a
 * sound of its own), run-state (enabled / paused / autoplay-locked). Never throws: if the browser has no
 * AudioContext (or the constructor throws) every accessor just reports "not live". */

export interface Bus { input: GainNode }

export interface Graph {
  ctx: AudioContext;
  master: GainNode;
  /** One-shot recordings (steps, story cues). */
  sfx: Bus;
  /** Recorded ambience beds and world happenings. Ducked while menus/dialogue are open. */
  ambient: Bus;
  /** Recorded street calls. */
  speech: Bus;
  /** Anything connected here is convolved with the generated room. */
  reverbIn: GainNode;
}

export interface EngineOptions {
  /** Test hook: supply a context (e.g. OfflineAudioContext) instead of `new AudioContext()`. */
  createContext?: () => AudioContext;
}

export const MASTER_LEVEL = 0.8;
const BUS_LEVEL = { sfx: 0.9, ambient: 0.62, speech: 0.7 };
const BUS_WET = { sfx: 0.16, ambient: 0.3, speech: 0.07 };

function userHasActivated(): boolean {
  const nav = typeof navigator === 'undefined' ? undefined : navigator as Navigator & { userActivation?: { hasBeenActive: boolean } };
  // Browsers without the API cannot tell us; try, and the unlock listeners cover a suspended start.
  return nav?.userActivation ? nav.userActivation.hasBeenActive : true;
}

function contextConstructor(): (new (options?: AudioContextOptions) => AudioContext) | undefined {
  const scope = globalThis as unknown as { AudioContext?: new (options?: AudioContextOptions) => AudioContext; webkitAudioContext?: new (options?: AudioContextOptions) => AudioContext };
  return scope.AudioContext ?? scope.webkitAudioContext;
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  enabled = true;
  started = false;
  paused = false;
  readonly budget = new VoiceBudget(28);
  readonly samples = new SampleBank();
  private graph: Graph | null = null;
  private failed = false;
  private locked = false;
  private offline = false;
  private resumeToken = 0;
  private unlockArmed = false;

  constructor(private readonly options: EngineOptions = {}) {}

  /** Context time, or 0 when there is no context. */
  get time(): number { return this.ctx?.currentTime ?? 0; }

  /** Create the context after a user gesture (idempotent). Returns the graph, or null. */
  ensure(): Graph | null {
    if (this.graph) return this.graph;
    if (this.failed) return null;
    if (!this.started && !userHasActivated()) return null;
    try {
      const Constructor = contextConstructor();
      if (!this.options.createContext && !Constructor) { this.failed = true; return null; }
      const ctx = this.options.createContext ? this.options.createContext() : new Constructor!({ latencyHint: 'interactive' });
      this.ctx = ctx;
      this.offline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
      this.graph = this.build(ctx);
      ctx.onstatechange = () => { if (ctx.state === 'running') this.locked = false; };
      this.applyRunState();
    } catch {
      this.failed = true; this.ctx = null; this.graph = null;
    }
    return this.graph;
  }

  /** The graph when sound may play right now, otherwise null. */
  live(): Graph | null {
    const graph = this.graph ?? this.ensure();
    if (!graph || !this.enabled || this.paused || this.locked || graph.ctx.state === 'closed') return null;
    return graph;
  }

  start(): void {
    this.started = true;
    if (this.ensure()) this.applyRunState();
  }
  setEnabled(enabled: boolean): void { this.enabled = enabled; this.applyRunState(); }
  setPaused(paused: boolean): void { this.paused = paused; this.applyRunState(); }

  dispose(): void {
    const ctx = this.ctx;
    this.graph = null; this.ctx = null; this.failed = true;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
  }

  /** Everything the game plays, as a stream (for recording a clip); null without sound. */
  private tapNode: MediaStreamAudioDestinationNode | null = null;
  tap(): MediaStream | null {
    const graph = this.graph ?? this.ensure();
    if (!graph || typeof graph.ctx.createMediaStreamDestination !== 'function') return null;
    if (!this.tapNode) { this.tapNode = graph.ctx.createMediaStreamDestination(); graph.master.connect(this.tapNode); }
    return this.tapNode.stream;
  }
  untap(): void {
    if (!this.tapNode || !this.graph) return;
    try { this.graph.master.disconnect(this.tapNode); } catch { /* already gone */ }
    this.tapNode = null;
  }

  /** Reserve budget for one logical sound. Priority: 0 background, 1 normal, 2 essential. */
  claim(duration: number, priority = 1): boolean { return this.budget.acquire(this.time, duration, priority); }

  // ---------------------------------------------------------------- run state
  private applyRunState(): void {
    const graph = this.graph, ctx = this.ctx;
    if (!graph || !ctx || ctx.state === 'closed') return;
    const t = ctx.currentTime;
    graph.master.gain.cancelScheduledValues(t);
    graph.master.gain.setTargetAtTime(this.enabled ? MASTER_LEVEL : 0, t, 0.05);
    if (this.offline) return;
    if (this.enabled && !this.paused) { if (ctx.state !== 'running') this.requestResume(); }
    else if (this.paused) void ctx.suspend().catch(() => {});
    else setTimeout(() => { if (!this.enabled && ctx.state === 'running') void ctx.suspend().catch(() => {}); }, 420);
  }

  private requestResume(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
    const token = ++this.resumeToken;
    ctx.resume().then(() => { if (token === this.resumeToken && ctx.state === 'running') this.locked = false; })
      .catch(() => { this.locked = true; this.armUnlock(); });
    // Chrome leaves resume() pending without a gesture: stop scheduling until one arrives.
    setTimeout(() => {
      if (token === this.resumeToken && ctx.state === 'suspended' && this.enabled && !this.paused) { this.locked = true; this.armUnlock(); }
    }, 450);
  }

  private armUnlock(): void {
    if (this.unlockArmed || typeof window === 'undefined') return;
    this.unlockArmed = true;
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const unlock = () => {
      const ctx = this.ctx;
      if (!ctx) { remove(); return; }
      void ctx.resume().then(() => {
        if (ctx.state === 'running') { this.locked = false; remove(); }
      }).catch(() => {});
    };
    const remove = () => { this.unlockArmed = false; for (const name of events) window.removeEventListener(name, unlock, true); };
    for (const name of events) window.addEventListener(name, unlock, true);
  }

  // ---------------------------------------------------------------- graph
  private build(ctx: AudioContext): Graph {
    const master = ctx.createGain();
    master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -20; compressor.knee.value = 18; compressor.ratio.value = 3.2;
    compressor.attack.value = 0.006; compressor.release.value = 0.28;
    master.connect(compressor).connect(ctx.destination);

    // Generated room: pre-delay then a darkening noise tail.
    const reverbIn = ctx.createGain();
    const preDelay = ctx.createDelay(0.1); preDelay.delayTime.value = 0.022;
    const convolver = ctx.createConvolver(); convolver.buffer = makeImpulse(ctx);
    const reverbOut = ctx.createGain(); reverbOut.gain.value = 0.85;
    reverbIn.connect(preDelay).connect(convolver).connect(reverbOut).connect(master);

    const makeBus = (level: number, wet: number): Bus => {
      const input = ctx.createGain(); input.gain.value = level;
      input.connect(master);
      const send = ctx.createGain(); send.gain.value = wet;
      input.connect(send).connect(reverbIn);
      return { input };
    };
    const sfx = makeBus(BUS_LEVEL.sfx, BUS_WET.sfx);
    const ambient = makeBus(BUS_LEVEL.ambient, BUS_WET.ambient);
    const speech = makeBus(BUS_LEVEL.speech, BUS_WET.speech);

    return { ctx, master, sfx, ambient, speech, reverbIn };
  }
}

/** Stereo impulse: early taps plus an exponentially decaying, progressively darker noise tail. */
export function makeImpulse(ctx: BaseAudioContext, seconds = 2.4, decay = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    const rng = mulberry32(101 + channel * 17);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const alpha = 0.9 - 0.8 * Math.min(1, t * 1.15);
      low += ((rng() * 2 - 1) - low) * alpha;
      data[i] = low * (1 - t) ** decay;
    }
    for (const [ms, level] of [[11, 0.6], [23, 0.45], [37, 0.35], [53, 0.25]] as const) {
      const index = Math.floor(rate * (ms + channel * 3) / 1000);
      if (index < length) data[index] += level * (channel ? -1 : 1);
    }
  }
  return buffer;
}
