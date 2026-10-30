/** Native-speaker Teochew word recordings (public/audio/words/*.mp3) from Lingua Libre on
 * Wikimedia Commons (CC0 / CC BY-SA 4.0, speakers in docs/ASSETS.md). Keyed by the simplified
 * characters the story and the handbook show; `said` is what the speaker actually says when it
 * differs (潮州粿條 for 粿条). Words with no real recording have no entry: nothing plays. */

export interface WordRecording { file: string; said?: string }

export const WORD_RECORDINGS: Record<string, WordRecording> = {
  蚝烙: { file: 'oyster.mp3' },
  孥仔: { file: 'nougian.mp3', said: '孥囝' },
  牛肉丸: { file: 'beefball.mp3' },
  卤鹅: { file: 'goose.mp3' },
  红桃粿: { file: 'hongtaoguo.mp3' },
  鼠曲粿: { file: 'shuquguo.mp3' },
  甜粿: { file: 'tianguo.mp3' },
  粿条: { file: 'guotiao.mp3', said: '潮州粿條' },
  工夫茶: { file: 'gongfucha.mp3' },
  转来: { file: 'dengrai.mp3' },
  潮汕话: { file: 'chaoshanhua.mp3' },
  多谢: { file: 'duoxie.mp3', said: '㩼谢' },
  食未: { file: 'ziahbhue.mp3', said: '食饱未' },
};

/** Handbook food cards that have a recording of their Teochew name. */
export const FOOD_WORDS: Record<string, string> = {
  beefball: '牛肉丸', goose: '卤鹅', oyster: '蚝烙', hongtaoguo: '红桃粿', shuquguo: '鼠曲粿', tianguo: '甜粿', guotiao: '粿条',
};

let enabled = true;
let current: HTMLAudioElement | null = null;

/** Follows the game's sound switch (GameSound.setEnabled). */
export function setWordsEnabled(on: boolean): void { enabled = on; if (!on) current?.pause(); }

export function hasWordRecording(han: string): boolean { return han in WORD_RECORDINGS; }

/** Play the recording of a word (no-op without one, with sound off, or outside a browser). */
export function playWord(han: string): boolean {
  const rec = WORD_RECORDINGS[han];
  if (!rec || !enabled || typeof Audio === 'undefined') return false;
  current?.pause();
  const env = (import.meta as { env?: { BASE_URL?: string } }).env;
  current = new Audio(`${env?.BASE_URL ?? '/'}audio/words/${rec.file}`);
  current.volume = 0.9;
  current.play().catch(() => { /* blocked or missing: stay silent */ });
  return true;
}
