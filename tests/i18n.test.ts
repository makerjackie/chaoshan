import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LANGUAGE_OPTIONS, LANGUAGE_SAVE_KEY, LANGUAGES, LanguagePreference, initialLanguage, isLanguage, languageTag,
} from '../src/i18n.ts';

test('only Simplified Chinese and English exist', () => {
  assert.deepEqual([...LANGUAGES], ['zh', 'en']);
  assert.deepEqual(LANGUAGE_OPTIONS.map(option => option.code), ['zh', 'en']);
  assert.equal(languageTag('zh'), 'zh-CN');
  assert.equal(languageTag('en'), 'en');
  assert.equal(isLanguage('zh'), true);
  assert.equal(isLanguage('en'), true);
  for (const removed of ['zh-Hant', 'ja', 'ko', 'fr', '', null, 3]) assert.equal(isLanguage(removed), false);
});

test('a saved choice wins; otherwise Chinese browsers get zh and everything else en', () => {
  assert.equal(initialLanguage('zh', 'en-US'), 'zh');
  assert.equal(initialLanguage('en', 'zh-CN'), 'en');
  assert.equal(initialLanguage(null, 'zh-CN'), 'zh');
  assert.equal(initialLanguage(null, 'zh-TW'), 'zh');
  assert.equal(initialLanguage(null, 'zh-Hant-HK'), 'zh');
  assert.equal(initialLanguage(null, 'en-GB'), 'en');
  assert.equal(initialLanguage(null, 'ja-JP'), 'en');
  assert.equal(initialLanguage(null, 'fr-FR'), 'en');
  assert.equal(initialLanguage(null), 'zh');
  // Unsupported stored values fall back to the browser, not to a removed language.
  assert.equal(initialLanguage('ja', 'zh-CN'), 'zh');
  assert.equal(initialLanguage('zh-Hant', 'en-US'), 'en');
});

test('language switches persist only a preference and notify once per real change', () => {
  const values = new Map([['shujia:story:v2', '{"version":2,"recruited":["ahong"],"flags":[]}']]);
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  const preference = new LanguagePreference(storage, 'zh-CN');
  const calls: string[] = [];
  const unsubscribe = preference.subscribe(language => calls.push(language));
  // Clicking the already-selected browser default is still an explicit choice.
  preference.set('zh');
  assert.equal(values.get(LANGUAGE_SAVE_KEY), 'zh');
  assert.deepEqual(calls, []);
  preference.set('en');
  preference.set('en');
  assert.deepEqual(calls, ['en']);
  assert.equal(values.get(LANGUAGE_SAVE_KEY), 'en');
  assert.equal(values.get('shujia:story:v2'), '{"version":2,"recruited":["ahong"],"flags":[]}');
  assert.equal(new LanguagePreference(storage, 'zh-CN').current, 'en');
  unsubscribe();
  preference.set('zh');
  assert.deepEqual(calls, ['en']);
});

test('blocked preference storage keeps a working session language', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const preference = new LanguagePreference(blocked, 'zh-CN');
  assert.doesNotThrow(() => preference.set('en'));
  assert.equal(preference.current, 'en');
  assert.equal(new LanguagePreference(null, 'en-US').current, 'en');
});

test('both explicit choices survive a reload', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  for (const language of ['zh', 'en'] as const) {
    new LanguagePreference(storage, 'ja-JP').set(language);
    assert.equal(new LanguagePreference(storage, 'en-US').current, language);
  }
});
