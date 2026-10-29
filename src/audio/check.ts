import { Vector3 } from 'three';
import { GameSound } from './index';
import { AudioEngine } from './engine';
import { Synth } from './synth';
import { EmitterField, type EmitterSpec } from './emitters';
import { GENERIC_PACK, tuneSteps, type CallId, type TuneId } from './era';
import type { Cue } from './summer';
import { CLIPS } from './clips';
import { WORD_RECORDINGS } from './words';

/** DEV page (sound-check.html): renders every era sound offline, through the same code the
 * game runs (emitter field with real-time look-ahead, emulated with OfflineAudioContext.suspend),
 * and reports levels, clipping and spectra. `scripts/sound-check.mjs` drives it and saves WAVs
 * and spectrograms so a person can listen and look. Never loaded by the game. */

export interface Report {
  id: string;
  seconds: number;
  peak: number;
  rmsDb: number;
  /** Loudest and quietest 1 s windows (dBFS). */
  windowMaxDb: number;
  windowMinDb: number;
  /** Fraction of 1 s windows above -45 dBFS. */
  active: number;
  nan: number;
  clipped: number;
  dc: number;
  /** Spectral centroid (Hz) and the share of energy below 150 Hz / above 5 kHz. */
  centroid: number;
  low: number;
  high: number;
  wav: string;
  spectrogram: string;
  /** Recorded loops: dB drop at the loop point (quiet edge vs. the body), a gap the ear hears as a click. */
  seam?: number;
}

const RATE = 32000;
const db = (x: number) => 20 * Math.log10(Math.max(1e-9, x));

function listenerAt(distance: number) {
  return { position: new Vector3(distance, 14, 0), forward: new Vector3(0, 0, 1), normal: new Vector3(0, 1, 0) };
}

/** Render `seconds` of a field holding `spec`, the listener `distance` away, updating every 0.05 s. */
async function renderEmitter(spec: EmitterSpec, seconds: number, distance: number, day = 0.3): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const engine = new AudioEngine({ createContext: () => ctx as unknown as AudioContext });
  engine.start();
  const g = engine.live()!;
  const field = new EmitterField(engine, new Synth(engine), GENERIC_PACK);
  field.set([spec]);
  field.listener = listenerAt(distance);
  const tick = 0.05;
  for (let t = 0; t < seconds - 0.1; t += tick) {
    const at = Math.round(t / tick) * tick;
    ctx.suspend(at).then(() => { field.update(g, tick, day, true); void ctx.resume(); });
  }
  return ctx.startRendering();
}

async function renderCall(call: CallId, distance: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(7 * RATE), RATE);
  const engine = new AudioEngine({ createContext: () => ctx as unknown as AudioContext });
  engine.start();
  const g = engine.live()!;
  const field = new EmitterField(engine, new Synth(engine), GENERIC_PACK);
  field.listener = listenerAt(distance);
  field.call(g, call, new Vector3(0, 14, 0), 16, 1);
  return ctx.startRendering();
}

async function renderCue(cue: Cue): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(4 * RATE), RATE);
  const sound = new GameSound({ createContext: () => ctx as unknown as AudioContext, strict: true });
  sound.start();
  sound.cue(cue);
  return ctx.startRendering();
}

// ------------------------------------------------------------------ analysis
function fftMag(input: Float32Array): Float32Array {
  const n = input.length;
  const re = Float32Array.from(input), im = new Float32Array(n);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(angle * k), wi = Math.sin(angle * k);
        const ar = re[i + k + len / 2], ai = im[i + k + len / 2];
        const tr = ar * wr - ai * wi, ti = ar * wi + ai * wr;
        re[i + k + len / 2] = re[i + k] - tr; im[i + k + len / 2] = im[i + k] - ti;
        re[i + k] += tr; im[i + k] += ti;
      }
    }
  }
  const out = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]);
  return out;
}

function analyse(id: string, buffer: AudioBuffer): Report {
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const n = left.length;
  const mono = new Float32Array(n);
  let peak = 0, sum = 0, nan = 0, clipped = 0, dc = 0;
  for (let i = 0; i < n; i++) {
    const l = left[i], r = right[i];
    if (!Number.isFinite(l) || !Number.isFinite(r)) { nan++; continue; }
    const a = Math.max(Math.abs(l), Math.abs(r));
    peak = Math.max(peak, a);
    if (a >= 0.999) clipped++;
    mono[i] = (l + r) / 2;
    sum += mono[i] * mono[i];
    dc += mono[i];
  }
  const windows: number[] = [];
  for (let start = 0; start + RATE <= n; start += RATE) {
    let s = 0;
    for (let i = start; i < start + RATE; i++) s += mono[i] * mono[i];
    windows.push(db(Math.sqrt(s / RATE)));
  }
  // spectrum: average of 4096-point frames; spectrogram: 512-point frames
  const size = 4096, spectrum = new Float32Array(size / 2);
  let frames = 0;
  for (let start = 0; start + size <= n; start += size) {
    const frame = mono.slice(start, start + size);
    for (let i = 0; i < size; i++) frame[i] *= 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
    const mag = fftMag(frame);
    for (let i = 0; i < mag.length; i++) spectrum[i] += mag[i] * mag[i];
    frames++;
  }
  let energy = 0, weighted = 0, low = 0, high = 0;
  for (let i = 1; i < spectrum.length; i++) {
    const f = (i * RATE) / size;
    energy += spectrum[i]; weighted += spectrum[i] * f;
    if (f < 150) low += spectrum[i];
    if (f > 5000) high += spectrum[i];
  }
  return {
    id, seconds: n / RATE, peak, rmsDb: db(Math.sqrt(sum / n)),
    windowMaxDb: Math.max(...windows), windowMinDb: Math.min(...windows),
    active: windows.filter(w => w > -45).length / Math.max(1, windows.length),
    nan, clipped, dc: dc / n, centroid: frames ? weighted / energy : 0, low: low / energy, high: high / energy,
    wav: toWav(left, right), spectrogram: spectrogram(mono),
  };
}

function spectrogram(mono: Float32Array): string {
  const size = 1024, hop = 256;
  const columns = Math.min(900, Math.floor((mono.length - size) / hop));
  const step = Math.max(1, Math.floor((mono.length - size) / hop / columns));
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = columns; canvas.height = height;
  const c = canvas.getContext('2d')!;
  const image = c.createImageData(columns, height);
  for (let x = 0; x < columns; x++) {
    const start = x * step * hop;
    const frame = mono.slice(start, start + size);
    for (let i = 0; i < size; i++) frame[i] *= 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
    const mag = fftMag(frame);
    for (let y = 0; y < height; y++) {
      // log frequency axis 50 Hz … 12 kHz
      const f = 50 * Math.pow(12000 / 50, 1 - y / (height - 1));
      const bin = Math.min(mag.length - 1, Math.round((f * size) / RATE));
      const v = Math.max(0, Math.min(1, (db(mag[bin] / size * 4) + 90) / 80));
      const o = (y * columns + x) * 4;
      image.data[o] = 255 * Math.min(1, v * 1.6); image.data[o + 1] = 255 * Math.max(0, v * 1.6 - 0.6); image.data[o + 2] = 255 * (v < 0.4 ? v * 2 : 0.8 - v * 0.6); image.data[o + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function toWav(left: Float32Array, right: Float32Array): string {
  const n = left.length;
  const bytes = new ArrayBuffer(44 + n * 4);
  const view = new DataView(bytes);
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + n * 4, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true); view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 4, true); view.setUint16(32, 4, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    view.setInt16(44 + i * 4, Math.max(-1, Math.min(1, left[i] || 0)) * 32767, true);
    view.setInt16(46 + i * 4, Math.max(-1, Math.min(1, right[i] || 0)) * 32767, true);
  }
  let binary = '';
  const array = new Uint8Array(bytes);
  for (let i = 0; i < array.length; i += 0x8000) binary += String.fromCharCode(...array.subarray(i, i + 0x8000));
  return btoa(binary);
}

// --------------------------------------------------------------------- runner
const TUNE_EMITTER: Record<TuneId, EmitterSpec> = {
  march: { kind: 'tune', tune: 'march', at: new Vector3(0, 14, 0), reach: 14 },
  ballad: { kind: 'tune', tune: 'ballad', at: new Vector3(0, 14, 0), reach: 9 },
  opera: { kind: 'tune', tune: 'opera', at: new Vector3(0, 14, 0), reach: 9 },
  disco: { kind: 'tune', tune: 'disco', at: new Vector3(0, 14, 0), reach: 9 },
  film: { kind: 'tune', tune: 'film', at: new Vector3(0, 14, 0), reach: 15, from: 0.8 },
};

async function run(only?: string): Promise<Report[]> {
  const reports: Report[] = [];
  const want = (id: string) => !only || only.split(',').some(prefix => id.startsWith(prefix));
  for (const [id, spec] of Object.entries(TUNE_EMITTER)) {
    if (!want(`tune.${id}`)) continue;
    const tune = GENERIC_PACK.tunes[id as TuneId];
    const seconds = Math.min(40, tuneSteps(tune) * tune.step + 2);
    reports.push(analyse(`tune.${id}`, await renderEmitter(spec, seconds, 2.5, id === 'film' ? 0.9 : 0.3)));
  }
  for (const call of Object.keys(GENERIC_PACK.calls) as CallId[]) if (want(`call.${call}`)) reports.push(analyse(`call.${call}`, await renderCall(call, 4)));
  for (const kind of ['pingpong', 'frogs', 'kitchen', 'skipping', 'crossing'] as const) {
    if (!want(`ambient.${kind}`)) continue;
    const spec: EmitterSpec = { kind, at: new Vector3(0, 14, 0), reach: 9 };
    reports.push(analyse(`ambient.${kind}`, await renderEmitterWithTrain(spec, 14, kind === 'frogs' ? 0.85 : 0.6)));
  }
  for (const cue of ['boom', 'bell', 'arcade', 'call', 'train', 'giggle'] as Cue[]) if (want(`cue.${cue}`)) reports.push(analyse(`cue.${cue}`, await renderCue(cue)));
  // the recordings as the browser decodes them (levels, and the seam of every loop)
  for (const [id, clip] of Object.entries(CLIPS)) {
    if (!want(`clip.${id}`)) continue;
    const buffer = await decodeFile(`/audio/cs/${clip.file}`);
    if (!buffer) continue;
    const report = analyse(`clip.${id}`, buffer);
    if (clip.file.includes('loop')) report.seam = seamDrop(buffer.getChannelData(0));
    reports.push(report);
  }
  for (const [han, word] of Object.entries(WORD_RECORDINGS)) {
    if (!want(`word.${han}`)) continue;
    const buffer = await decodeFile(`/audio/words/${word.file}`);
    if (buffer) reports.push(analyse(`word.${word.file.replace('.mp3', '')}`, buffer));
  }
  return reports;
}

async function decodeFile(url: string): Promise<AudioBuffer | null> {
  const response = await fetch(url);
  if (!response.ok) return null;
  const ctx = new OfflineAudioContext(2, RATE, RATE);
  const decoded = await ctx.decodeAudioData(await response.arrayBuffer());
  const out = new AudioBuffer({ numberOfChannels: 2, length: decoded.length, sampleRate: decoded.sampleRate });
  out.copyToChannel(decoded.getChannelData(0), 0);
  out.copyToChannel(decoded.getChannelData(decoded.numberOfChannels > 1 ? 1 : 0), 1);
  return out;
}

/** How far (dB) the first and last 30 ms of a loop fall under its median 30 ms level. */
function seamDrop(x: Float32Array): number {
  const n = Math.round(0.03 * RATE);
  const level = (start: number) => { let s = 0; for (let i = start; i < start + n; i++) s += x[i] * x[i]; return db(Math.sqrt(s / n)); };
  const levels: number[] = [];
  for (let start = 0; start + n <= x.length; start += n) levels.push(level(start));
  const median = [...levels].sort((a, b) => a - b)[Math.floor(levels.length / 2)];
  return Math.max(0, median - Math.min(levels[0], levels[levels.length - 1]));
}

async function renderEmitterWithTrain(spec: EmitterSpec, seconds: number, day: number): Promise<AudioBuffer> {
  if (spec.kind !== 'crossing') return renderEmitter(spec, seconds, 2.5, day);
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const engine = new AudioEngine({ createContext: () => ctx as unknown as AudioContext });
  engine.start();
  const g = engine.live()!;
  const field = new EmitterField(engine, new Synth(engine), GENERIC_PACK);
  field.set([spec]);
  field.listener = listenerAt(2.5);
  for (let t = 0; t < seconds - 0.1; t += 0.05) {
    const at = Math.round(t / 0.05) * 0.05;
    ctx.suspend(at).then(() => { field.update(g, 0.05, day, true, { train: at < 8 ? new Vector3(1, 14, 0) : null }); void ctx.resume(); });
  }
  return ctx.startRendering();
}

(window as unknown as { soundCheck: typeof run }).soundCheck = run;
document.body.dataset.ready = '1';
