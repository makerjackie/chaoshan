import { dir, PLANET_RADIUS } from '../chapter/data';
import type { Ctx } from './context';
import { CS, qilouBay } from './cskit';
import { plazaEastMouth } from './qilou';
import { mulberry32 } from './kit';
import { GLOW } from './materials';
import { lowShop, lanternString, type LowShopOptions } from './town-kit';
import { PAVING } from './cunluo';
import { makeFrame } from './frame';
import { slerp } from './layout';

/** 老街: the old market street running east from the arcade street toward the harbor.
 * Low shopfronts with black-and-gold signs face each other across a granite-slab street,
 * a two-storey arcade bay every few shops, lantern strings across. Built before the
 * village blocks so they keep clear of it. */

const SHOPS: (LowShopOptions & { two?: boolean })[] = [
  { sign: '杂咸', wares: 'none', banner: '橄榄菜' },
  { sign: '茶米', wares: 'tea' },
  { sign: '老药材', wares: 'none', wall: '#e6dcc6' },
  { sign: '纸料', wares: 'papercut', banner: '金纸香烛' },
  { two: true },
  { sign: '鱼丸', wares: 'none', banner: '手打' },
  { sign: '木雕', wares: 'carving' },
  { sign: '灯笼', wares: 'lanterns' },
  { sign: '茶具', wares: 'teapots', wall: '#ddd2bb' },
  { two: true },
  { sign: '腐乳', wares: 'none' },
  { sign: '糖葱', wares: 'none', banner: '老字号' },
  { sign: '布行', wares: 'none', wall: '#e6dcc6' },
  { sign: '剪纸', wares: 'papercut' },
];
const BAY = [CS.qilouCream, CS.qilouBlue, CS.qilouPink, CS.qilouGreen, CS.qilouGrey];

export function buildLaojie(ctx: Ctx, from: [number, number] = plazaEastMouth(), to: [number, number] = [2, 128], zone = 'laojie'): void {
  const { b, ground } = ctx;
  const r = mulberry32(77);
  const a = dir(...from), c = dir(...to);
  const length = a.angleTo(c) * PLANET_RADIUS;
  const HALF = 1.05, W = 1.8, GAP = 0.08;
  const n = Math.floor(length / (W + GAP));
  let shop = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const p = slerp(a, c, t);
    const along = slerp(a, c, Math.min(1, t + 0.01)).sub(slerp(a, c, Math.max(0, t - 0.01))).normalize();
    const frame = makeFrame(p.clone().multiplyScalar(PLANET_RADIUS), along);
    // the street: granite slabs, worn earth either side
    ground.paved(frame, -HALF - 0.2, HALF + 0.2, -(W + GAP) / 2, (W + GAP) / 2, PAVING.granite, { cell: 0.45, stagger: true, seed: i, style: { rough: 0.1, halo: 0.12, mottle: 0.3 } });
    for (const side of [-1, 1]) {
      // leave a gap for the village lanes now and then
      if ((i + (side > 0 ? 2 : 0)) % 7 === 3) continue;
      const plan = SHOPS[shop++ % SHOPS.length];
      const k = b.on(frame, side * HALF, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, zone).bent();
      if (plan.two) {
        qilouBay(k, { w: W, depth: 1.0, floors: 2, color: BAY[Math.floor(r() * BAY.length)], crest: r() > 0.5 ? 'arch' : 'step', shutters: r() > 0.5 ? CS.shutterGreen : CS.shutterBlue, glow: GLOW.windows });
        k.s.box(W - 0.04, 3.0, 2.2, 0, 1.5, -2.23, CS.qilouGrey, { jitter: 0 });
        k.c.box(W, 3.2, 3.2, 0, 1.6, -1.6);
      } else {
        lowShop(k, { ...plan, w: W - 0.05, d: 2.0, h: 1.6 });
      }
    }
    if (i % 4 === 2) lanternString(ctx, b.on(frame, -HALF + 0.1, 0).p(0, 2.2, 0), b.on(frame, HALF - 0.1, 0).p(0, 2.2, 0), 4, 0.25, GLOW.parade, zone);
    ground.clear(p, 2.6);
  }
  ground.lines.push({ points: [a, c], width: 2 * HALF });
}

