import { getLanguage } from './i18n';

/** Short system lines used by main.ts: page metadata, loading, save and error notices.
 * Story and dialogue copy lives in src/chapter/script.ts. */
const zh = {
  pageTitle: '潮汕小星球 · Chaoshan Little Planet', description: '正月营老爷，在一颗潮汕小星球上把少年英歌队喊齐，尝牛肉丸、草粿、卤鹅，学几句潮汕话。', canvas: '潮汕小星球场景',
  loadingExpand: '正在捶牛肉丸…', loadingThread: '正在给嵌瓷贴瓷片…', loadingPaint: '正在蒸红桃粿…', ready: '锣鼓已经在试音了。',
  saveUnavailable: '进度暂时无法保存，请保持本页打开。', invalidSave: '旧的进度读不出来，已经从新的旅程开始。',
  contextLost: '画面暂时中断了，重试后会回到你保存的进度。', contextLostNoSave: '画面暂时中断了，当前浏览器无法保存进度。',
  loadError: '小星球没能展开，请重试。', farewell: '好',
} as const;
const en: Record<keyof typeof zh, string> = {
  pageTitle: 'Chaoshan Little Planet · 潮汕小星球', description: 'Parade day on a tiny Chaoshan planet: round up the kids’ yingge troupe, taste beef balls and grass jelly, learn a few words of Teochew.', canvas: 'Chaoshan Little Planet scene',
  loadingExpand: 'Pounding beef balls…', loadingThread: 'Setting the mosaic shards…', loadingPaint: 'Steaming peach kueh…', ready: 'The drums are warming up.',
  saveUnavailable: 'Progress cannot be saved right now. Please keep this page open.', invalidSave: 'The old save could not be read, so a new journey has begun.',
  contextLost: 'The picture was interrupted. Reload to return to your saved progress.', contextLostNoSave: 'The picture was interrupted, and this browser cannot save progress.',
  loadError: 'The little planet could not unfold. Please try again.', farewell: 'OK',
};
export type GameTextKey = keyof typeof zh;
export const GAME_COPY = { zh, en } as const;

export function gameText(key: GameTextKey, values: Record<string, string | number> = {}): string {
  const language = getLanguage();
  const copy = language === 'zh' ? zh[key] : en[key];
  return copy.replace(/\{(\w+)\}/g, (token, name: string) => String(values[name] ?? token));
}
