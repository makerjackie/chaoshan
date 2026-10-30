import assert from 'node:assert/strict';
import test from 'node:test';
import { PROGRESS_SAVE_KEY, StoryProgress, parseStorySave } from '../src/chapter/progress.ts';
import type { StorageLike } from '../src/journey.ts';

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}
const parse = (value: unknown) => parseStorySave(JSON.stringify(value));

test('old saves without collection fields still load, with empty collections', () => {
  const parsed = parse({ version: 2, recruited: ['ahong'], flags: ['intro', 'ate.tea'] });
  assert.ok(parsed);
  assert.deepEqual([parsed.things, parsed.badges, parsed.visited, parsed.seen], [[], [], [], []]);
  const storage = new MemoryStorage();
  storage.setItem(PROGRESS_SAVE_KEY, JSON.stringify({ version: 2, recruited: ['ahong'], flags: ['intro'] }));
  const progress = new StoryProgress(storage);
  assert.equal(progress.invalidSave, false);
  assert.deepEqual(progress.recruited, ['ahong']);
  assert.equal(progress.hasThing('muji'), false);
});

test('things, badges, visits and seen marks persist, dedupe and survive a reload', () => {
  const storage = new MemoryStorage();
  const progress = new StoryProgress(storage);
  assert.equal(progress.collect('muji'), true);
  assert.equal(progress.collect('muji'), false);
  assert.equal(progress.earn('shishen'), true);
  assert.equal(progress.earn('shishen'), false);
  assert.equal(progress.visit('harbor'), true);
  assert.equal(progress.visit('harbor'), false);
  progress.markSeen(['thing:muji', 'thing:muji', 'badge:shishen']);
  const again = new StoryProgress(storage);
  assert.deepEqual(again.things, ['muji']);
  assert.deepEqual(again.badges, ['shishen']);
  assert.deepEqual(again.visited, ['harbor']);
  assert.equal(again.isSeen('thing:muji'), true);
  assert.equal(again.isSeen('food:tea'), false);
  again.restart();
  assert.deepEqual(new StoryProgress(storage).things, []);
});

test('garbage in the collection fields is dropped', () => {
  const parsed = parse({ version: 2, recruited: [], flags: [], things: ['muji', 4, '', 'muji', { a: 1 }], badges: 'no', visited: null, seen: ['x'.repeat(80), 'food:tea'] });
  assert.ok(parsed);
  assert.deepEqual(parsed.things, ['muji']);
  assert.deepEqual(parsed.badges, []);
  assert.deepEqual(parsed.visited, []);
  assert.deepEqual(parsed.seen, ['food:tea']);
});
