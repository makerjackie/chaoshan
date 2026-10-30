import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { GameSound } from '../src/audio/index.ts';
import { SampleBank } from '../src/audio/samples.ts';
import { SOUND_EVENTS, type UiSound, type Voice } from '../src/audio/types.ts';
import type { Cue } from '../src/audio/cues.ts';
import { AudioEngine } from '../src/audio/engine.ts';
import { CLIPS, TAKES, type ClipBank, type ClipId } from '../src/audio/clips.ts';
import { EmitterField, cycleOn, emitterGain, inWindow } from '../src/audio/emitters.ts';
import { VoiceBudget, mulberry32 } from '../src/audio/util.ts';
import { Soundscape, alongRoute } from '../src/chapter/soundscape.ts';
import type { Resident } from '../src/contracts.ts';
import type { NpcId } from '../src/chapter/data.ts';

const VOICES: Voice[] = ['low', 'mid', 'high', 'child', 'cat'];
const UI_SOUNDS: UiSound[] = ['click', 'open', 'close', 'paper', 'start', 'hover', 'toggle', 'shutter', 'stamp'];
const CUES: Cue[] = [
  'tap', 'slap', 'flip', 'boing', 'beat', 'miss', 'tick', 'pop', 'join', 'found', 'giggle',
  'bark', 'call', 'chime', 'buy', 'paper', 'train', 'boom', 'bell', 'arcade', 'drum', 'clack', 'honk', 'firecracker', 'firework',
];

test('every clip is a real file on disk, and nothing in src/audio synthesizes sound', () => {
  for (const [id, clip] of Object.entries(CLIPS)) assert.ok(existsSync(`public/audio/cs/${clip.file}`), `${id}: ${clip.file}`);
  for (const [kind, takes] of Object.entries(TAKES)) for (const id of takes!) assert.ok(id in CLIPS, `${kind}: ${id}`);
  for (const file of readdirSync('src/audio').filter(name => name.endsWith('.ts'))) {
    const text = readFileSync(`src/audio/${file}`, 'utf8');
    assert.ok(!/createOscillator|createWaveShaper|createPeriodicWave/.test(text), `${file} must not create oscillators`);
    if (file !== 'engine.ts') assert.ok(!/createBuffer\(/.test(text), `${file} must not generate buffers`);
  }
});

test('footsteps sit about 9 dB under the old mix', () => {
  for (let i = 1; i <= 8; i++) assert.ok(CLIPS[`step${i}` as ClipId].gain <= 0.35 * 10 ** (-8 / 20), `step${i}`);
});

test('the voice budget caps simultaneous sounds by priority and frees them on time', () => {
  const budget = new VoiceBudget(10);
  let accepted = 0;
  for (let i = 0; i < 30; i++) if (budget.acquire(0, 1, 0)) accepted++;
  assert.equal(accepted, 6, 'background sounds are dropped first');
  accepted = 0;
  for (let i = 0; i < 30; i++) if (budget.acquire(0, 1, 1)) accepted++;
  assert.equal(accepted, 4, 'normal sounds fill up to capacity');
  assert.equal(budget.acquire(0, 1, 1), false);
  assert.equal(budget.acquire(0, 1, 2), true, 'essential sounds still fit');
  assert.equal(budget.active(0.5), 11);
  assert.equal(budget.active(1.5), 0, 'everything ended');
  assert.equal(budget.acquire(1.5, 1, 0), true);
  const a = mulberry32(5), b = mulberry32(5);
  assert.equal(a(), b(), 'seeded');
});

test('sample registry registers without loading and rejects unknown events', () => {
  const bank = new SampleBank();
  assert.equal(bank.has('bell'), false);
  bank.register('bell', '/audio/bicycle-bell-cc0.mp3', { gain: 0.8 });
  assert.equal(bank.has('bell'), true);
  assert.equal(bank.url('bell'), '/audio/bicycle-bell-cc0.mp3');
  assert.equal(bank.ready('bell'), false, 'nothing is fetched until play/preload');
  assert.deepEqual(bank.registered(), ['bell']);
  assert.throws(() => bank.register('nope' as never, '/x.ogg'));
  bank.unregister('bell');
  assert.equal(bank.has('bell'), false);
  assert.deepEqual([...SOUND_EVENTS], ['music.summer', 'bell']);
});

test('GameSound is a safe no-op when WebAudio is unavailable', async () => {
  assert.equal(typeof (globalThis as { AudioContext?: unknown }).AudioContext, 'undefined');
  const sound = new GameSound({ strict: true });
  const frame = { dt: 0.016, moving: 1, grounded: true, sprinting: true, water: true, active: true };
  const position = new Vector3(0, 14, 0);
  const everything = () => {
    sound.start(); sound.setEnabled(false); sound.setEnabled(true); sound.setPaused(true); sound.setPaused(false);
    for (const action of UI_SOUNDS) sound.ui(action);
    sound.update(frame); sound.update({ ...frame, grounded: false }); sound.update({ ...frame, active: false });
    sound.setGang(4); sound.setDay(0.7); sound.update(frame);
    for (const cue of CUES) sound.cue(cue, position);
    for (const voice of VOICES) sound.shout(voice, position);
    assert.equal(sound.sing('knife', position), 0);
    sound.registerSample('bell', '/x.ogg'); sound.unregisterSample('bell');
    sound.dispose();
  };
  assert.doesNotThrow(everything);
  assert.doesNotThrow(everything, 'calls after dispose are still safe');
  assert.equal(sound.live, false);
  assert.equal(sound.started, true);
  assert.equal(sound.enabled, true);
  await sound.preloadSamples();
});

// ---------------------------------------------------------------- fake WebAudio context
function fakeParam() {
  const param = {
    value: 0, calls: 0,
    setValueAtTime() { param.calls++; return param; }, linearRampToValueAtTime() { param.calls++; return param; },
    exponentialRampToValueAtTime() { param.calls++; return param; }, setTargetAtTime() { param.calls++; return param; },
    cancelScheduledValues() { return param; },
  };
  return param;
}

/** A permissive stand-in for the WebAudio graph: enough to run every code path in node. */
function fakeContext() {
  const created: { kind: string; node: Record<string, unknown> }[] = [];
  let disconnects = 0;
  const makeNode = (kind: string) => {
    const store: Record<string, unknown> = { kind };
    const node: Record<string, unknown> = new Proxy(store, {
      get(target, property: string) {
        if (property === 'connect') return (destination: unknown) => destination;
        if (property === 'disconnect') return () => { disconnects++; };
        if (property === 'start' || property === 'stop') return () => {};
        if (property === 'then') return undefined;
        if (!(property in target)) target[property] = fakeParam();
        return target[property];
      },
      set(target, property: string, value) { target[property] = value; return true; },
    });
    created.push({ kind, node });
    return node;
  };
  const ctx: Record<string, unknown> = {
    state: 'running', currentTime: 0, sampleRate: 8000, destination: makeNode('destination'),
    createGain: () => makeNode('gain'), createOscillator: () => makeNode('osc'), createBiquadFilter: () => makeNode('biquad'),
    createDynamicsCompressor: () => makeNode('compressor'), createDelay: () => makeNode('delay'), createConvolver: () => makeNode('convolver'),
    createBufferSource: () => makeNode('source'), createStereoPanner: () => makeNode('panner'),
    createWaveShaper: () => makeNode('shaper'), createPeriodicWave: () => ({}),
    createBuffer: (channels: number, length: number, rate: number) => ({
      duration: length / rate, sampleRate: rate, length, numberOfChannels: channels,
      getChannelData: () => new Float32Array(length),
    }),
    resume: () => Promise.resolve(), suspend: () => Promise.resolve(), close: () => Promise.resolve(),
  };
  return {
    ctx: ctx as unknown as AudioContext,
    raw: ctx,
    count: (kind: string) => created.filter(entry => entry.kind === kind).length,
    nodes: (kind: string) => created.filter(entry => entry.kind === kind).map(entry => entry.node),
    endAll: () => { for (const { node } of created) if (typeof node.onended === 'function') (node.onended as () => void)(); },
    disconnects: () => disconnects,
  };
}

/** Pretend these clips are decoded so playback paths run without fetching. */
function ready(clips: ClipBank, ...ids: ClipId[]): void {
  for (const id of ids) (clips as unknown as { entries: Map<string, unknown> }).entries.set(id, { state: 'ready', buffer: { duration: 0.4 } });
}
const clipsOf = (sound: GameSound): ClipBank => (sound as unknown as { emitters: { clips: ClipBank } }).emitters.clips;

test('with a context: nothing is synthesized, cues and clips are silent until recordings are ready', () => {
  const fake = fakeContext();
  const sound = new GameSound({ createContext: () => fake.ctx, strict: true });
  sound.start();
  assert.equal(sound.live, true);
  assert.ok(fake.count('convolver') === 1 && fake.count('compressor') === 1, 'master chain exists once');
  const frame = { dt: 0.016, moving: 1, grounded: true, sprinting: false, water: false, active: true };
  const position = new Vector3(1, 14, 0);
  assert.doesNotThrow(() => {
    sound.setDay(0.3); sound.setGang(3);
    for (let i = 0; i < 240; i++) sound.update({ ...frame, moving: i % 120 < 60 ? 1 : 0, water: i > 150 && i < 220 });
    for (const action of UI_SOUNDS) sound.ui(action);
    for (const cue of CUES) sound.cue(cue, position);
    for (const voice of VOICES) sound.shout(voice, position);
    sound.setEnabled(false); sound.ui('click'); sound.setEnabled(true);
    sound.setPaused(true); sound.setPaused(false);
  });
  assert.equal(fake.count('osc'), 0, 'no oscillators ever');
  assert.equal(fake.count('source'), 0, 'no recording loaded: no sound');
  sound.dispose();
});

test('footsteps are recorded, quiet, varied, and silent in water', () => {
  const fake = fakeContext();
  const sound = new GameSound({ createContext: () => fake.ctx, strict: true });
  sound.start();
  ready(clipsOf(sound), 'step1', 'step2', 'step3', 'step4', 'step5', 'step6', 'step7', 'step8');
  const frame = { dt: 0.1, moving: 1, grounded: true, sprinting: false, water: false, active: true };
  for (let i = 0; i < 100; i++) { fake.raw.currentTime = i * 0.1; sound.update(frame); }
  const walking = fake.count('source');
  assert.ok(walking >= 15, `a step every ~0.5 s (${walking})`);
  const levels = fake.nodes('gain').map(node => (node.gain as { value: number }).value).filter(v => v > 0 && v < 0.2);
  assert.ok(levels.length >= walking && Math.max(...levels) < 0.2, 'step gains stay below 0.2 (old mix about 0.3)');
  assert.ok(new Set(levels.map(v => v.toFixed(3))).size > 5, 'levels vary from step to step');
  for (let i = 0; i < 100; i++) { fake.raw.currentTime = 20 + i * 0.1; sound.update({ ...frame, water: true }); }
  assert.equal(fake.count('source'), walking, 'no steps in water');
  sound.update({ ...frame, grounded: false });
  assert.equal(fake.count('source'), walking, 'no jump or landing sound');
});

test('a ready recording plays for the cues that have one, and only those', () => {
  const fake = fakeContext();
  const sound = new GameSound({ createContext: () => fake.ctx, strict: true });
  sound.start();
  ready(clipsOf(sound), 'drumHit', 'clack', 'dogA', 'dogB', 'giggle', 'gooseA', 'gooseC', 'firework', 'firecrackerBurst', 'firecrackerClose');
  const played: string[] = [];
  for (const cue of CUES) {
    fake.raw.currentTime += 10;
    const before = fake.count('source');
    sound.cue(cue, new Vector3(1, 14, 0));
    if (fake.count('source') > before) played.push(cue);
  }
  assert.deepEqual(played.sort(), ['bark', 'clack', 'drum', 'firecracker', 'firework', 'found', 'giggle', 'honk', 'tap', 'tick']);
  assert.equal(fake.count('osc'), 0);
});

test('muted and paused states drop sounds instead of queueing them', () => {
  const fake = fakeContext();
  const sound = new GameSound({ createContext: () => fake.ctx, strict: true });
  sound.start();
  ready(clipsOf(sound), 'drumHit');
  sound.setEnabled(false);
  sound.cue('drum');
  assert.equal(fake.count('source'), 0, 'muted: nothing scheduled');
  sound.setEnabled(true);
  sound.setPaused(true);
  sound.cue('drum');
  assert.equal(fake.count('source'), 0, 'paused: nothing scheduled');
  sound.setPaused(false);
  sound.cue('drum');
  assert.equal(fake.count('source'), 1, 'sound returns after resume');
});

test('nothing is created before a user gesture when the browser reports none', () => {
  const fake = fakeContext();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userActivation: { hasBeenActive: false } } });
  try {
    const sound = new GameSound({ createContext: () => fake.ctx, strict: true });
    sound.ui('click');
    sound.update({ dt: 0.016, moving: 0, grounded: true });
    assert.equal(sound.live, false);
    assert.equal(fake.count('gain'), 0, 'no graph before a gesture');
    sound.start(); // start() is itself the gesture handler
    assert.equal(sound.live, true);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
  }
});

test('emitter falloff: full near, quieter with distance, silent at reach; windows and bursts', () => {
  let previous = Infinity;
  for (let d = 0; d <= 12; d += 0.25) {
    const gain = emitterGain(d, 10);
    assert.ok(gain <= previous + 1e-9, `rises at ${d}`);
    assert.ok(gain >= 0 && gain <= 1);
    previous = gain;
  }
  assert.ok(emitterGain(1, 10) > 0.95);
  assert.equal(emitterGain(10, 10), 0);
  assert.equal(emitterGain(Number.NaN, 10), 0);
  assert.ok(inWindow(0.5) && inWindow(0.9, 0.8) && !inWindow(0.5, 0.8) && !inWindow(0.95, 0, 0.9));
  assert.ok(cycleOn(10, [50, 60]) && !cycleOn(70, [50, 60]) && cycleOn(115, [50, 60]) && cycleOn(5, undefined));
});

test('the emitter field plays only what is near, and tears down what you leave', () => {
  const fake = fakeContext();
  const engine = new AudioEngine({ createContext: () => fake.ctx });
  engine.start();
  const g = engine.live()!;
  const field = new EmitterField(engine);
  ready(field.clips, 'street', 'market', 'dingding', 'caoguoA', 'caoguoB');
  const at = (x: number) => new Vector3(x, 14, 0);
  field.set([
    { kind: 'clip', clip: 'street', at: at(0), reach: 10 },
    { kind: 'clip', clip: 'market', at: at(1), reach: 10, from: 0.8 },
    { kind: 'clip', clip: 'street', at: at(60), reach: 10 },
    { kind: 'cry', call: 'icepop', at: at(0) },
  ]);
  field.listener = { position: at(0.5), forward: new Vector3(0, 0, 1), normal: new Vector3(0, 1, 0) };
  for (let i = 0; i < 20; i++) { fake.raw.currentTime = i * 0.1; field.update(g, 0.1, 0.3, true); }
  const running = field.debug().filter(entry => entry.running);
  assert.equal(running.length, 1, 'only the near, in-window loop plays');
  assert.ok(field.musicLevel > 0.3);
  assert.equal(fake.count('osc'), 0);
  field.listener = { position: at(40), forward: new Vector3(0, 0, 1), normal: new Vector3(0, 1, 0) };
  field.update(g, 0.1, 0.3, true);
  assert.equal(field.debug().filter(entry => entry.running).length, 0, 'far away: nothing runs');
  assert.equal(field.musicLevel, 0);
  field.listener = { position: at(0.5), forward: new Vector3(0, 0, 1), normal: new Vector3(0, 1, 0) };
  assert.ok(field.call(g, 'knife', at(1)) > 0, 'a call with a recording plays');
  assert.equal(field.call(g, 'dinner', at(1), 16), 0, 'a call without one is silent');
  assert.equal(field.call(g, 'knife', at(40)), 0, 'a far call is not heard');
});

test('street calls fire near the caller, on their schedule, and never while the story is busy', () => {
  const sung: string[] = [];
  const bubbles: string[] = [];
  const host = {
    sing: (call: string) => { sung.push(call); return 3; },
    bubble: (text: () => string) => { bubbles.push(text()); },
  };
  const peddler = { present: true, position: new Vector3(0, 14, 0), normal: new Vector3(0, 1, 0) } as unknown as Resident;
  const route = [new Vector3(0, 14, 0), new Vector3(10, 14, 0)];
  const scape = new Soundscape([
    { kind: 'cry', call: 'icepop', at: new Vector3(0, 14, 2), every: [30, 30] },
    { kind: 'cry', call: 'dinner', at: new Vector3(0, 14, -2), every: [20, 20], from: 0.6 },
    { kind: 'cry', call: 'junk', at: route[0], route, every: [40, 40], reach: 16 },
    { kind: 'tune', tune: 'march', at: new Vector3() },
  ], new Map([['caoguo', peddler]]) as unknown as Map<NpcId, Resident>, host, mulberry32(3));
  assert.equal(scape.count, 4);
  const near = new Vector3(0, 14, 0);
  for (let i = 0; i < 300; i++) scape.update(0.1, near, 0.3, true);
  assert.equal(sung.length, 0, 'busy story: silence');
  for (let i = 0; i < 1200; i++) scape.update(0.1, near, 0.3, false);
  const count = (call: string) => sung.filter(c => c === call).length;
  assert.ok(count('icepop') >= 3 && count('icepop') <= 5, `icepop ${count('icepop')} in 120 s`);
  assert.ok(count('knife') >= 3, `knife ${count('knife')}`);
  assert.equal(count('dinner'), 0, 'mothers only call at dusk');
  for (let i = 0; i < 600; i++) scape.update(0.1, near, 0.7, false);
  assert.ok(count('dinner') >= 2, 'dusk: kids are called home');
  assert.ok(bubbles.some(text => /转来食糜|home for supper/i.test(text)));
  sung.length = 0;
  for (let i = 0; i < 600; i++) scape.update(0.1, new Vector3(100, 0, 0), 0.3, false);
  assert.equal(sung.length, 0, 'far away: nobody calls');
  const p = alongRoute(route, 15);
  assert.ok(Math.abs(p.x - 5) < 1e-9, 'walks back after the end of the road');
});
