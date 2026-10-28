import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PROGRESS_SAVE_KEY, StoryProgress, parseStorySave,
} from '../src/chapter/progress.ts';
import type { StorageLike } from '../src/journey.ts';

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}

const parse = (value: unknown) => parseStorySave(JSON.stringify(value));

test('garbage saves are rejected', () => {
  for (const raw of [null, '', 'nope', '[]', 'null', '3', '"text"']) {
    assert.equal(parseStorySave(raw), null, String(raw));
  }
  assert.equal(parse({}), null);
  assert.equal(parse({ version: 1, recruited: [], flags: [] }), null);
  assert.equal(parse({ version: 2, recruited: 'ayuan', flags: [] }), null);
  assert.equal(parse({ version: 2, recruited: [], flags: 'intro' }), null);
});

test('unknown friend ids are dropped instead of entering the save', () => {
  const parsed = parse({
    version: 2,
    recruited: ['ayuan', 'nobody', 'xiaopang', 'ayuan', 7],
    found: ['ghost', 'daqiang', 'daqiang'],
    flags: ['intro', 3, 'seen:ayuan.intro'],
    scores: { cards: 21, band: '3', seekSeconds: 42, firstFound: 'daqiang', lastFound: 'ghost' },
    nickname: '阿宝', fullname: '陈阿宝',
  });
  assert.ok(parsed);
  assert.deepEqual(parsed.recruited, ['ayuan', 'xiaopang']);
  assert.deepEqual(parsed.found, ['daqiang']);
  assert.deepEqual(parsed.flags, ['intro', 'seen:ayuan.intro']);
  assert.equal(parsed.scores.cards, 21);
  assert.equal(parsed.scores.band, undefined);
  assert.equal(parsed.scores.seekSeconds, 42);
  assert.equal(parsed.scores.firstFound, 'daqiang');
  assert.equal(parsed.scores.lastFound, undefined);
  assert.equal(parsed.nickname, '阿宝');
  assert.equal(parsed.fullname, '陈阿宝');
});

test('recruit, find, flag, score and names persist and parse back', () => {
  const storage = new MemoryStorage();
  const progress = new StoryProgress(storage);
  assert.equal(progress.persistenceAvailable, true);
  assert.equal(progress.hasProgress, false);

  progress.setNames('阿宝', '陈阿宝');
  progress.recruit('ayuan');
  progress.recruit('xiaopang');
  progress.recruit('ayuan');
  progress.find('daqiang');
  progress.find('xiaobo');
  progress.flag('intro');
  progress.flag('intro');
  progress.score('cards', 21);
  progress.score('band', 3);
  progress.score('seekSeconds', 42);

  const reloaded = new StoryProgress(storage);
  assert.deepEqual([...reloaded.recruited], ['ayuan', 'xiaopang']);
  assert.deepEqual([...reloaded.found], ['daqiang', 'xiaobo']);
  assert.equal(reloaded.has('intro'), true);
  assert.equal(reloaded.scores.cards, 21);
  assert.equal(reloaded.scores.band, 3);
  assert.equal(reloaded.scores.seekSeconds, 42);
  assert.equal(reloaded.scores.firstFound, 'daqiang');
  assert.equal(reloaded.scores.lastFound, 'xiaobo');
  assert.equal(reloaded.nickname, '阿宝');
  assert.equal(reloaded.fullname, '陈阿宝');
  assert.equal(reloaded.hasProgress, true);
  assert.deepEqual(parseStorySave(storage.getItem(PROGRESS_SAVE_KEY)), progress.snapshot());

  progress.unflag('intro');
  assert.equal(new StoryProgress(storage).has('intro'), false);
});

test('restart clears the run but keeps the names the player typed', () => {
  const storage = new MemoryStorage();
  const progress = new StoryProgress(storage);
  progress.setNames('阿宝', '陈阿宝');
  progress.recruit('ayuan');
  progress.find('daqiang');
  progress.flag('intro');
  progress.score('cards', 20);

  progress.restart();
  assert.equal(progress.hasProgress, false);
  assert.deepEqual([...progress.recruited], []);
  assert.deepEqual([...progress.found], []);
  assert.deepEqual({ ...progress.scores }, {});
  assert.equal(progress.nickname, '阿宝');
  assert.equal(progress.fullname, '陈阿宝');

  const reloaded = new StoryProgress(storage);
  assert.equal(reloaded.hasProgress, false);
  assert.deepEqual([...reloaded.recruited], []);
  assert.deepEqual([...reloaded.found], []);
  for (const key of ['cards', 'band', 'seekSeconds', 'firstFound', 'lastFound'] as const) {
    assert.equal(reloaded.scores[key], undefined, `${key} survived restart`);
  }
  assert.equal(reloaded.nickname, '阿宝');
  assert.equal(reloaded.fullname, '陈阿宝');
});

test('a corrupted stored save is ignored and flagged', () => {
  const storage = new MemoryStorage();
  storage.setItem(PROGRESS_SAVE_KEY, '{not json');
  const progress = new StoryProgress(storage);
  assert.equal(progress.invalidSave, true);
  assert.deepEqual([...progress.recruited], []);
  assert.equal(progress.hasProgress, false);
});
