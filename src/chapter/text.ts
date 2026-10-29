import { getLanguage, type Language } from '../i18n';
import { STORY_EN, STORY_ZH, type StoryKey, type StoryTable } from './script';

const TABLES: Record<Language, StoryTable> = { zh: STORY_ZH, en: STORY_EN };

/** The player has no typed name: the grown-ups call the kid of the family 阿弟 (A-di). */
export function playerNick(language: Language = getLanguage()): string { return language === 'zh' ? '阿弟' : 'A-di'; }

/** Story copy in the current language; {nick} (and {full}, the same) is always the kid's family name. */
export function storyText(key: StoryKey, values: Record<string, string | number> = {}, language: Language = getLanguage()): string {
  const template = TABLES[language][key] ?? STORY_EN[key];
  const nick = playerNick(language);
  const all: Record<string, string | number> = { nick, full: nick, ...values };
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(all[name] ?? ''));
}

/** Dialogue entries store lines separated by `|`. */
export function storyLines(key: StoryKey, language: Language = getLanguage()): string[] {
  return storyText(key, {}, language).split('|');
}
