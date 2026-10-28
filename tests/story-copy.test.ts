import assert from 'node:assert/strict';
import test from 'node:test';
import { STORY_EN, STORY_ZH, type StoryKey } from '../src/chapter/script.ts';
import { setPlayerNames, storyText } from '../src/chapter/text.ts';
import { UI_COPY } from '../src/ui-copy.ts';

const placeholders = (text: string): string[] => (text.match(/\{(\w+)\}/g) ?? []).sort();
const storyKeys = Object.keys(STORY_ZH) as StoryKey[];

test('Chinese and English story tables cover exactly the same keys', () => {
  assert.deepEqual(Object.keys(STORY_EN).sort(), Object.keys(STORY_ZH).sort());
  for (const key of storyKeys) {
    assert.equal(typeof STORY_ZH[key], 'string', `zh/${key}`);
    assert.ok(STORY_ZH[key].length > 0, `zh/${key} is empty`);
    assert.equal(typeof STORY_EN[key], 'string', `en/${key}`);
    assert.ok(STORY_EN[key].length > 0, `en/${key} is empty`);
  }
});

test('every Chinese placeholder also appears in the English line', () => {
  for (const key of storyKeys) {
    const chinese = new Set(placeholders(STORY_ZH[key]));
    const english = new Set(placeholders(STORY_EN[key]));
    for (const placeholder of chinese) {
      assert.ok(english.has(placeholder), `${key}: ${placeholder} missing from English`);
    }
  }
  // The check above is not vacuous.
  assert.ok(placeholders(STORY_ZH['obj.gather']).includes('{count}'));
  assert.ok(placeholders(STORY_ZH['notice.station']).includes('{total}'));
  assert.ok(placeholders(STORY_ZH['notice.taste']).includes('{food}'));
});

test('every UI copy key has zh and en text with matching placeholders', () => {
  for (const [key, value] of Object.entries(UI_COPY)) {
    assert.equal(typeof value.zh, 'string', `${key}.zh`);
    assert.equal(typeof value.en, 'string', `${key}.en`);
    assert.ok(value.zh.length > 0, `${key}.zh is empty`);
    assert.ok(value.en.length > 0, `${key}.en is empty`);
    assert.equal(value.zh, value.zh.trim(), `${key}.zh has stray whitespace`);
    assert.equal(value.en, value.en.trim(), `${key}.en has stray whitespace`);
    assert.deepEqual(placeholders(value.en), placeholders(value.zh), `${key} placeholders differ`);
  }
  assert.ok(placeholders(UI_COPY.friendsCalled.zh).includes('{count}'));
});

test('storyText fills {nick} and {full} from setPlayerNames', () => {
  setPlayerNames('阿宝', '陈阿宝');
  try {
    assert.equal(storyText('name.player', {}, 'zh'), '阿宝');
    assert.equal(storyText('name.player', {}, 'en'), '阿宝');
    assert.match(storyText('call.player.1', {}, 'zh'), /阿宝/);
    assert.match(storyText('call.player.3', {}, 'zh'), /陈阿宝/);
    assert.match(storyText('call.player.3', {}, 'en'), /陈阿宝/);
    // Character line breaks and explicit values still work.
    assert.ok(storyText('ahong.intro', {}, 'zh').split('|').length > 1);
    assert.equal(storyText('shout.at', { name: '阿豪' }, 'zh'), '阿豪——来去营老爷啰——！');
  } finally {
    setPlayerNames('', '');
  }
  // Empty names fall back to the per-language default, and {full} falls back to {nick}.
  assert.equal(storyText('name.player', {}, 'zh'), '阿弟');
  assert.equal(storyText('name.player', {}, 'en'), 'Adi');
  assert.ok(storyText('call.player.3', {}, 'zh').includes('阿弟'));
});
