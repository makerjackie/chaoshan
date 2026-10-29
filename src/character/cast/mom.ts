import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell } from '../humanoid';

/** Mom: early forties, tight dark perm, a light-blue dotted blouse, grey
 * trousers, a floral apron and brown slippers. She helps Grandma at the old house
 * all day and calls you home for supper at dusk. */
const SKIN = '#efc1a1';
const HAIR = '#352a28', HAIR_LIGHT = '#4a3a36';
const BLOUSE = '#a9cde6', BLOUSE_DARK = '#8fb6d3', DOT = '#f8f5ec';
const PANTS = '#4c4f58', SLIPPER = '#8c5d3d';
const APRON = '#f4e7cf', APRON_DARK = '#dfc9a7', TIE = '#c9a877';
const FLOWERS = ['#e98b9c', '#f2c455', '#93c47d', '#e98b9c', '#f2c455'];

/** Curls sitting on the skull surface, in skull-center-relative coordinates. */
const CURLS: [number, number, number][] = [
  [0, 0.225, 0.05], [0.08, 0.21, 0.052], [-0.08, 0.21, 0.052],
  [0.155, 0.17, 0.052], [-0.155, 0.17, 0.052],
  [0.2, 0.105, 0.05], [-0.2, 0.105, 0.05], [0.215, 0.035, 0.045],
  [-0.215, 0.035, 0.045], [0.18, -0.025, 0.043], [-0.18, -0.025, 0.043],
  [0.11, 0.045, 0.045], [-0.11, 0.045, 0.045],
];

function decorate(c: Ctx): void {
  const { head } = c;

  // short dark perm: a close shell plus a dozen little curls (a generated hero has its own)
  if (c.hero) { c.attach('head', 'head', [0, head.cy, 0]); c.attach('hand', 'handR', [0, -0.05, 0]); return; }
  skullShell(c, y => (y > 0.15 ? HAIR_LIGHT : HAIR), { grow: 0.018, cutY: 0.025, seg: 18 });
  for (const [x, y, r] of CURLS) {
    const point = c.headPoint(x, head.cy + y, 0.004);
    c.part('head', P.ellipsoid(r, r * 0.86, r, 7, 5), HAIR, { at: point.at, rot: point.rot });
  }
  both(sign => {
    c.part('head', P.ellipsoid(0.042, 0.065, 0.05, 7, 5), HAIR, { at: [sign * (head.rx - 0.012), head.cy - 0.005, -0.02] });
  });

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

export const mom: HumanoidSpec = {
  id: 'mom', build: 'adult', scale: 1.23, hero: 'mom', heroColors: { stripe: APRON, accent: HAIR },
  skin: SKIN, shirt: BLOUSE, pants: PANTS, shoes: SLIPPER,
  outfit: {
    top: { kind: 'shirt', color: BLOUSE, sleeve: 'long', collar: 'shirt', buttons: DOT, trim: BLOUSE_DARK, flowers: { petal: DOT, center: DOT } },
    apron: { color: APRON, tie: TIE, length: 0.2, pocket: APRON_DARK, flowers: { petal: FLOWERS[0], center: '#fff4d8' } },
    bottom: { kind: 'trousers', color: PANTS },
    shoes: { kind: 'sandal', color: SLIPPER },
  },
  torso: { w: 1.06, d: 1.04, belly: 0.02 }, blush: '#ef9a93', eye: 1.02,
  gait: { freq: 0.95, swing: 0.9, bob: 0.9 },
  decorate,
};
