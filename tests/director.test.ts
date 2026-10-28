import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { FRIENDS, PARADE, type NpcId } from '../src/chapter/data.ts';
import { StoryDirector, type StoryHost, type StorySound } from '../src/chapter/director.ts';
import { StoryProgress } from '../src/chapter/progress.ts';
import { storyLines, storyText } from '../src/chapter/text.ts';
import type { StorageLike } from '../src/journey.ts';
import type { Resident, SurfaceAnchor, World } from '../src/contracts.ts';
import type { Minigame } from '../src/play/minigames.ts';
import type { BubbleStyle } from '../src/ui/bubbles.ts';
import type { Voice } from '../src/audio/index.ts';
import { Gang } from '../src/gang/index.ts';
import { createResidents } from '../src/residents/index.ts';
import { createWorld } from '../src/world/index.ts';

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

class FakeHost implements StoryHost {
  position: Vector3;
  normal: Vector3;
  forward: Vector3;
  readonly dialogues: { name: string; lines: string[]; voice: Voice; speaker?: Resident }[] = [];
  readonly bubbles: string[] = [];
  readonly notices: string[] = [];
  readonly captions: string[] = [];
  readonly shots: string[] = [];
  readonly gestures: string[] = [];
  readonly carrying: string[] = [];
  readonly cues: string[] = [];
  readonly shouts: Voice[] = [];
  readonly gangCounts: number[] = [];
  readonly sound: StorySound;
  readonly minigameRoot = null as unknown as HTMLElement;
  lastMinigame: Minigame | null = null;
  photo: HTMLCanvasElement | null = null;
  ended = false;
  flashed = 0;

  constructor(position: Vector3, normal: Vector3, forward: Vector3) {
    this.position = position.clone();
    this.normal = normal.clone();
    this.forward = forward.clone();
    this.sound = {
      cue: (cue, _at) => { this.cues.push(cue); },
      shout: (voice, _at) => { this.shouts.push(voice); },
      setGang: count => { this.gangCounts.push(count); },
    };
  }

  dialogue(name: () => string, lines: () => string[], voice: Voice, onDone: () => void, speaker?: Resident): void {
    // Closing a dialogue immediately is exactly how a player would skip through it.
    this.dialogues.push({ name: name(), lines: lines(), voice, speaker });
    onDone();
  }
  bubble(text: () => string, _anchor: () => Vector3 | null, _seconds?: number, _style?: BubbleStyle, _key?: string): void { this.bubbles.push(text()); }
  notice(text: () => string, _seconds?: number): void { this.notices.push(text()); }
  caption(text: () => string, _seconds: number): void { this.captions.push(text()); }
  minigame(game: Minigame | null): void { this.lastMinigame = game; }
  shot(kind: string | null): void { if (kind) this.shots.push(kind); }
  flash(): void { this.flashed++; }
  capturePhoto(done: (photo: HTMLCanvasElement) => void): void { done({} as HTMLCanvasElement); }
  fade(_seconds: number, middle: () => void): void { middle(); }
  playerPose(): { position: Vector3; normal: Vector3; forward: Vector3 } {
    return { position: this.position.clone(), normal: this.normal.clone(), forward: this.forward.clone() };
  }
  movePlayer(anchor: SurfaceAnchor): void {
    this.position.copy(anchor.position);
    this.normal.copy(anchor.normal);
    this.forward.copy(anchor.forward);
  }
  playerGesture(gesture: string, _seconds: number): void { this.gestures.push(gesture); }
  setCarrying(item: string | null): void { this.carrying.push(String(item)); }
  ending(): void { this.ended = true; }
}

interface Harness {
  world: World;
  residents: Map<NpcId, Resident>;
  gang: Gang;
  progress: StoryProgress;
  host: FakeHost;
  director: StoryDirector;
}

let worldPromise: Promise<World> | undefined;
const worldOnce = (): Promise<World> => worldPromise ??= createWorld();

async function harness(): Promise<Harness> {
  const world = await worldOnce();
  const residents = new Map(createResidents(world).map(resident => [resident.id, resident]));
  const gang = new Gang();
  const progress = new StoryProgress(new MemoryStorage());
  const spawn = world.anchors.spawn;
  const host = new FakeHost(spawn.position, spawn.normal, spawn.forward);
  const director = new StoryDirector(world, residents, gang, progress, host);
  return { world, residents, gang, progress, host, director };
}

test('the intro plays after about six seconds and recruits Ahong', async () => {
  const { director, progress, gang, host } = await harness();
  assert.equal(director.phase, 'intro');
  assert.deepEqual([...progress.recruited], []);
  director.begin();
  for (let t = 0; t < 7; t += 1 / 60) director.update(1 / 60, host.position);
  assert.ok(progress.has('intro'), 'intro flag was not set');
  assert.deepEqual([...progress.recruited], ['ahong']);
  assert.equal(gang.size, 1);
  assert.equal(gang.has('ahong'), true);
  assert.equal(director.phase, 'gather');
  const intro = host.dialogues.find(entry => entry.name === storyText('name.ahong') && entry.lines.length === storyLines('ahong.intro').length);
  assert.ok(intro, `Ahong intro dialogue missing: ${host.dialogues.map(entry => entry.name).join(', ')}`);
  assert.ok(host.gangCounts.includes(1));
});

test('actions near Ayan offer the shout prompt, and the day grows with recruits', async () => {
  const { world, director, progress } = await harness();
  progress.flag('intro');
  assert.equal(director.phase, 'gather');
  const anchor = world.anchors.npcs.ayan;
  const actions = director.actions(anchor.position);
  const shout = actions.find(action => action.action === storyText('prompt.shout'));
  assert.ok(shout, `no shout prompt: ${actions.map(action => `${action.subject}:${action.action}`).join(' | ')}`);
  assert.equal(shout.subject, storyText('name.ayan'));
  assert.equal(shout.disabled, undefined);

  const before = director.dayTarget;
  progress.recruit('ahao');
  assert.ok(director.dayTarget > before, `dayTarget did not grow: ${before} -> ${director.dayTarget}`);
  progress.recruit('ayan');
  assert.ok(director.dayTarget > before + 0.08);
});

test('essay lines are non-empty strings', async () => {
  const { director, progress } = await harness();
  progress.flag('intro');
  progress.recruit('ahong');
  progress.recruit('ahao');
  progress.recruit('ayan');
  progress.recruit('ahai');
  progress.flag('ate.beefball');
  progress.flag('met.caoguo');
  progress.score('cards', 20);
  progress.score('band', 3);
  const essay = director.essay();
  assert.ok(essay.length >= 5);
  for (const line of essay) {
    assert.equal(typeof line, 'string');
    assert.ok(line.trim().length > 0, `empty essay line in ${JSON.stringify(essay)}`);
  }
});

test('objective() works in every story phase', async () => {
  const { director, progress, host } = await harness();
  const position = host.position.clone();
  const seen: string[] = [];
  const check = () => {
    seen.push(director.phase);
    const objective = director.objective(position);
    assert.equal(typeof objective.title, 'string');
    assert.equal(typeof objective.detail, 'string');
    assert.ok(objective.title.trim().length > 0, `${director.phase}: empty title`);
    assert.ok(objective.detail.trim().length > 0, `${director.phase}: empty detail`);
  };

  check(); // intro
  progress.flag('intro');
  check(); // gather
  director.carrying = 'pole';
  check(); // gather with the pole
  director.carrying = null;
  for (const id of FRIENDS) progress.recruit(id);
  check(); // photo (everyone is out, no face paint yet)
  progress.flag('photo');
  check(); // parade, first station
  for (const id of PARADE.slice(0, 3)) progress.flag(`station.${id}`);
  assert.equal(director.stationsDone, 3);
  check(); // parade, fourth station
  // stations count only in order: a later one without the earlier ones does not finish the parade
  progress.flag(`station.${PARADE[4]}`);
  assert.equal(director.phase, 'parade');
  progress.flag(`station.${PARADE[3]}`);
  check(); // farewell
  progress.flag('farewell');
  check(); // calls
  progress.flag('home');
  check(); // done

  assert.deepEqual([...new Set(seen)], ['intro', 'gather', 'photo', 'parade', 'farewell', 'calls', 'done']);
});
