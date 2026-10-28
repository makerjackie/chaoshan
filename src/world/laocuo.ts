import type { Ctx } from './context';
import { CS, paifang, qilouBay, sidianjin, stoneLion, xiashanhu } from './cskit';

/** Granny's old house (laocuo): a 下山虎 facing south over its front yard (阳埕). */
export function buildLaocuo(ctx: Ctx): void {
  const { b } = ctx;
  const frame = b.place(11.5, 0, 180);
  const house = b.on(frame, 0, 0);
  xiashanhu(house, {});
  // TEMP preview of the other kit pieces
  sidianjin(b.on(frame, -8, 1, 0.3), {});
  for (let i = 0; i < 3; i++) qilouBay(b.on(frame, 7 + i * 1.9, 2), { crest: (['arch', 'step', 'scroll'] as const)[i], shop: ['牛肉丸', '粿条', '卤鹅'][i], color: [CS.qilouCream, CS.qilouBlue, CS.qilouPink][i] });
  paifang(b.on(frame, 0, 9), '潮州古城', {});
  stoneLion(b.on(frame, 2, 8), 1);
}
