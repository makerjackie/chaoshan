import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell } from '../humanoid';
import type { GestureFn } from '../animator';

/** Nana: Ahao's grandma, mid sixties. Short grey waves, a floral
 * long-sleeved top, roomy grey trousers and black cloth shoes. She leans out
 * of a window and puts a finger to her lips to shush the street. */
const SKIN = '#eec2a2', SKIN_DARK = '#dba98a';
const HAIR = '#b9b9b7', HAIR_LIGHT = '#d4d3d0', HAIR_DARK = '#949492';
const SHIRT = '#efd9e2', NECK = '#d9b9c6';
const PANTS = '#75767c', SHOE = '#25252a', SOLE = '#e6e1d4';

/** Wavy locks around the rim of the short grey hair. */
const WAVES: [number, number, number][] = [
  [0.0, 0.15, 0.05], [0.09, 0.13, 0.045], [-0.09, 0.13, 0.045],
  [0.16, 0.08, 0.045], [-0.16, 0.08, 0.045],
  [0.19, 0.0, 0.04], [-0.19, 0.0, 0.04],
  [0.15, -0.055, 0.04], [-0.15, -0.055, 0.04],
  [0.06, 0.2, 0.04], [-0.06, 0.2, 0.04],
];

function decorate(c: Ctx): void {
  const { head } = c;

  if (!c.hero) { // a generated hero has its own curls
    skullShell(c, y => (y > 0.12 ? HAIR_LIGHT : HAIR), { grow: 0.019, cutY: 0.02, seg: 18 });
    for (const [x, y, r] of WAVES) {
      const point = c.headPoint(x, head.cy + y, 0.004);
      c.part('head', P.ellipsoid(r, r * 0.82, r, 7, 5), HAIR, { at: point.at, rot: point.rot });
    }
    both(sign => {
      c.part('head', P.ellipsoid(0.043, 0.06, 0.05, 7, 5), HAIR_DARK, { at: [sign * (head.rx - 0.01), head.cy - 0.005, -0.025] });
    });
  }

  // the index finger she raises to her lips (and uses for lots of other things)
  c.part('handR', P.cylinder(0.0105, 0.0125, 0.062, 6), SKIN_DARK, { at: [0, -0.05, 0.057], rot: [1.24, 0, 0] });
  c.part('handR', P.ellipsoid(0.011, 0.011, 0.011, 6, 4), SKIN, { at: [0, -0.026, 0.085] });

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** "Shush": the right hand comes up to her lips, the head tips toward it, and
 * the left fist rests on her hip. */
const work: GestureFn = (g, a) => {
  const t = a.t;
  const settle = 0.5 + 0.5 * Math.sin(t * 1.6);
  a.arm(g, 'R', 1.2, 0.0, -1.2, 2.2 + 0.04 * settle, 0.5, 0);
  g.rot(a.ix.handR, 0.45, 0.0, 0.05);
  a.arm(g, 'L', 0.12, 0.58, 0, 0.55, -1.0, 0);
  g.addRot(a.ix.torso, 0.14, -0.04, 0.02);
  g.addPos(a.ix.head, 0, -0.045, -0.04);
  g.addRot(a.ix.head, 0.14 + 0.015 * settle, -0.12 + 0.05 * Math.sin(t * 0.9), -0.1);
};

export const nana: HumanoidSpec = {
  id: 'nana', build: 'elder', scale: 1.12, hero: 'nana', heroColors: { accent: HAIR },
  skin: SKIN, skinShade: SKIN_DARK, shirt: SHIRT, pants: PANTS, shoes: SHOE,
  outfit: {
    top: { kind: 'shirt', color: SHIRT, sleeve: 'long', trim: NECK, collar: 'mandarin', buttons: NECK, flowers: { petal: '#c95f7a', center: '#f2c94c' } },
    bottom: { kind: 'trousers', color: PANTS },
    shoes: { kind: 'cloth', color: SHOE, sole: SOLE },
  },
  torso: { w: 1.14, d: 1.12, belly: 0.06 }, blush: '#eb9d95', eye: 0.96,
  browColor: HAIR_DARK, browSize: 1.0,
  gait: { freq: 0.84, swing: 0.78, bob: 0.8 },
  decorate, gestures: { work },
  animate(F, a) {
    F.addRot(a.ix.head, 0.01 * Math.sin(a.t * 1.7), 0, 0);
  },
};
