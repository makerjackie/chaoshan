import { getLanguage } from './i18n';

/** Short system lines used by main.ts: page metadata, loading, save and error notices.
 * Story and dialogue copy lives in src/chapter/script.ts. */
const zh = {
  pageTitle: '暑假最后一天 · The Last Day of Summer', description: '暑假最后一天，在一颗家属院那么大的小星球上，天黑前把小伙伴都喊下楼。', canvas: '暑假最后一天的小星球场景',
  loadingExpand: '正在晒被子…', loadingThread: '正在给自行车打气…', loadingPaint: '正在买冰棍…', ready: '大家都在楼下等你。',
  saveUnavailable: '进度暂时无法保存，请保持本页打开。', invalidSave: '旧的进度读不出来，已经从新的旅程开始。',
  contextLost: '画面暂时中断了，重试后会回到你保存的进度。', contextLostNoSave: '画面暂时中断了，当前浏览器无法保存进度。',
  loadError: '小星球没能展开，请重试。', farewell: '好',
} as const;
const en: Record<keyof typeof zh, string> = {
  pageTitle: 'The Last Day of Summer · 暑假最后一天', description: 'The last day of summer on a planet the size of a 1990s Chinese housing compound: call every friend down before dark.', canvas: 'The Last Day of Summer planet scene',
  loadingExpand: 'Hanging out the sheets…', loadingThread: 'Pumping up the bike tires…', loadingPaint: 'Buying popsicles…', ready: 'Everyone is waiting downstairs.',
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
