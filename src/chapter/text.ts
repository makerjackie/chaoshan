import { getLanguage, type Language } from '../i18n';
import { STORY_EN, STORY_ZH, type StoryKey, type StoryTable } from './script';

const TABLES: Record<Language, StoryTable> = { zh: STORY_ZH, en: STORY_EN };

/** The names the player typed on the title screen (set by main.ts). */
const names = { nick: '', full: '' };
export function setPlayerNames(nick: string, full: string): void { names.nick = nick.trim(); names.full = full.trim(); }
export function playerNick(language: Language = getLanguage()): string { return names.nick || (language === 'zh' ? '阿弟' : 'Adi'); }

/** Story copy in the current language; {nick}/{full} are always available. */
export function storyText(key: StoryKey, values: Record<string, string | number> = {}, language: Language = getLanguage()): string {
  const template = TABLES[language][key] ?? STORY_EN[key];
  const nick = playerNick(language);
  const all: Record<string, string | number> = { nick, full: names.full || nick, ...values };
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(all[name] ?? ''));
}

/** Dialogue entries store lines separated by `|`. */
export function storyLines(key: StoryKey, language: Language = getLanguage()): string[] {
  return storyText(key, {}, language).split('|');
}
