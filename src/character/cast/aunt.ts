import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell } from '../humanoid';
import type { GestureFn } from '../animator';

/** Aunt: the little shop auntie, mid forties. A short dark perm, a red-and-white
 * checked blouse with dark-blue sleeve covers (袖套), a white apron. She is
 * plump and cracks sunflower seeds behind her counter. */
const SKIN = '#efc2a2', SKIN_DARK = '#dda98a';
const HAIR = '#3a2b28', HAIR_LIGHT = '#513c36';
const RED = '#c8504b', CHECK = '#f4efe3';
const COVER = '#3f4c6b';
const PANTS = '#3f4350', SHOE = '#2c2b31', SOLE = '#efebe0';
const APRON = '#f8f5ed', APRON_SHADE = '#e5dfd3', TIE = '#e2d8c5';

function decorate(c: Ctx): void {
  const { head } = c;

  // short dark perm
  skullShell(c, y => (y > 0.14 ? HAIR_LIGHT : HAIR), { grow: 0.018, cutY: 0.025, seg: 18 });
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const x = Math.sin(a) * 0.2;
    const y = 0.09 + Math.cos(a) * 0.12;
    const point = c.headPoint(x, head.cy + y, 0.004);
    c.part('head', P.ellipsoid(0.048, 0.04, 0.048, 6, 4), k % 2 ? HAIR : HAIR_LIGHT, { at: point.at, rot: point.rot });
  }
  both(sign => c.part('head', P.ellipsoid(0.043, 0.062, 0.05, 7, 5), HAIR, { at: [sign * (head.rx - 0.012), head.cy - 0.005, -0.02] }));

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** Cracking sunflower seeds: the right hand rises to her mouth about every
 * 1.5 seconds, pinches, and drops back to the pocket. */
const work: GestureFn = (g, a) => {
  const cycle = (a.t / 1.5) % 1;
  const lift = 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2);
  a.arm(g, 'R', 0.65 + 0.45 * lift, -0.1 - 0.3 * lift, -1.2 * lift, 1.3 + 0.5 * lift, 0.6 * lift, 0);
  g.rot(a.ix.handR, 0.35 + 0.15 * lift, 0, 0.05);
  a.arm(g, 'L', 0.38, 0.28, 0, 0.85);
  g.rot(a.ix.handL, 0.15, 0, 0);
  g.addRot(a.ix.torso, 0.06 + 0.06 * lift, 0, 0.02 * lift);
  g.addPos(a.ix.head, 0, -0.06 * lift, -0.04 * lift);
  g.addRot(a.ix.head, 0.04 - 0.1 * lift, -0.06 * lift, -0.06 * lift);
};

export const aunt: HumanoidSpec = {
  id: 'gooseaunt', build: 'adult', scale: 1.13,
  skin: SKIN, skinShade: SKIN_DARK, shirt: RED, pants: PANTS, shoes: SHOE,
  outfit: {
    top: { kind: 'shirt', color: RED, sleeve: 'short', collar: 'shirt', stripes: { color: CHECK, every: 0.042, width: 0.011 }, buttons: CHECK },
    apron: { color: APRON, bib: true, tie: TIE, length: 0.23, pocket: APRON_SHADE },
    oversleeves: COVER,
    bottom: { kind: 'trousers', color: PANTS },
    shoes: { kind: 'cloth', color: SHOE, sole: SOLE },
  },
  torso: { w: 1.16, d: 1.12, belly: 0.045 }, blush: '#eb9b92', eye: 0.98,
  gait: { freq: 0.9, swing: 0.84, bob: 0.85 },
  decorate, gestures: { work },
  animate(F, a) {
    // the apron corner and her short perm bob with the walk
    const bounce = a.spring('auntHair', -0.04 * a.accel - 0.08 * a.bobVel, 45, 5);
    F.addRot(a.ix.head, bounce * 0.5, 0, 0.02 * Math.sin(a.t * 0.9));
  },
};
