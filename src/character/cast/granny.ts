import { Matrix4 } from 'three';
import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell, torsoSection } from '../humanoid';
import type { GestureFn } from '../animator';
import type { Bone } from '../skin';

/** Granny: about seventy, white hair in a low bun, black-rimmed reading
 * glasses, silver earrings and a loose black traditional top (大襟衫) with a diagonal
 * buttoned opening. She sits at the kungfu-tea table in the front yard, fanning herself
 * with a palm-leaf fan between brews. */
const SKIN = '#e9c2a3', SKIN_DARK = '#d9a98a';
const HAIR = '#d8d6d2', HAIR_SHADE = '#b9b6b1', BUN = '#c9c6c1';
const TOP = '#2c2b31', TOP_DARK = '#1d1c22', TRIM = '#c9ccd2';
const PANTS = '#2e2f36', SHOE = '#232327', SOLE = '#e6e1d4';
const STRAW = '#ddc78f', STRAW_DARK = '#c2a76b', HANDLE = '#8a6a45';

function fan(c: Ctx, hand: 'handL' | 'handR', name: string): void {
  const bone = c.bone(name, hand, [0, -0.01, 0.02], 'XZY');
  // a real palm-leaf fan is about a forearm long
  bone.design = new Matrix4().makeScale(0.62, 0.62, 0.62);
  c.part(bone, P.cylinder(0.011, 0.013, 0.08, 6), HANDLE, { at: [0, -0.04, 0] });
  // a thin lathe disc gives the leaf two faces; the rim and ribs sit on top
  c.part(bone, P.lathe([{ r: 0, y: 0.006 }, { r: 0.21, y: 0.006 }, { r: 0.21, y: -0.006 }, { r: 0, y: -0.006 }], 18), STRAW, { at: [0, -0.1, 0], rot: [Math.PI / 2, 0, 0] });
  c.part(bone, P.torus(0.208, 0.012, 18, 5), STRAW_DARK, { at: [0, -0.1, 0] });
  for (const x of [-0.1, 0, 0.1]) c.part(bone, P.box(0.007, 0.33, 0.004), STRAW_DARK, { at: [x, -0.1, 0.008] });
  c.part(bone, P.torus(0.045, 0.008, 10, 4), HANDLE, { at: [0, -0.045, 0], rot: [Math.PI / 2, 0, 0] });
}

function decorate(c: Ctx): void {
  const { head } = c;

  // white hair, low bun at the nape (a generated hero has its own; the bun bone still swings)
  const bun = c.bone('bun', 'head', [0, head.cy - 0.105, -head.rz + 0.045], 'XZY');
  if (!c.hero) hair(c, bun);
  glassesAndEarrings(c);
  // the hero's top is sculpted with its frogs; the modelled one gets them here
  if (!c.hero) frogs(c);
  fan(c, 'handR', 'fan');
  // she leans a hand on the recliner arm when sitting
  c.part('handL', P.ellipsoid(0.01, 0.03, 0.022, 6, 4), SKIN_DARK, { at: [0.045, -0.05, 0.01], rot: [0, 0, 0.4] });

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

function hair(c: Ctx, bun: Bone): void {
  const { head } = c;
  skullShell(c, y => (y > 0.13 ? HAIR : HAIR_SHADE), { grow: 0.018, cutY: 0.02, seg: 18 });
  both(sign => {
    c.part('head', P.ellipsoid(0.05, 0.075, 0.06, 8, 6), HAIR, { at: [sign * (head.rx - 0.015), head.cy + 0.01, -0.035] });
    c.part('head', P.ellipsoid(0.045, 0.035, 0.04, 7, 5), HAIR_SHADE, { at: [sign * 0.15, head.cy + 0.11, 0.02], rot: [0, 0, sign * 0.4] });
  });
  c.part(bun, P.ellipsoid(0.082, 0.075, 0.062, 10, 7), BUN, { at: [0, 0, -0.012] });
  c.part(bun, P.torus(0.062, 0.011, 12, 4), HAIR_SHADE, { at: [0, 0, -0.04], rot: [0.2, 0, 0] });
  c.part(bun, P.cylinder(0.006, 0.006, 0.18, 5), HANDLE, { at: [0.01, 0.015, -0.05], rot: [0, 0, Math.PI / 2 - 0.25] });
}

function glassesAndEarrings(c: Ctx): void {
  const { head } = c;

  // black-rimmed reading glasses (ink); on a generated face they ring the drawn eyes
  if (c.hero) {
    for (const [bone, sign] of [['eyeL', 1], ['eyeR', -1]] as const) c.ink(bone, P.torus(0.07, 0.009, 16, 4), { at: [sign * 0.004, 0.006, 0.02], rot: [0, sign * 0.3, 0] });
  }
  for (const sign of c.hero ? [] : [1, -1]) {
    const eye = c.headPoint(sign * 0.095, head.cy + 0.015, 0.018);
    c.ink('head', P.torus(0.061, 0.0075, 16, 4), { at: eye.at, rot: eye.rot });
    c.ink('head', P.box(0.011, 0.011, 0.135), { at: [sign * (head.rx - 0.006), head.cy + 0.02, 0.03] });
  }
  const bridge = c.headPoint(0, head.cy + 0.02, 0.02);
  if (!c.hero) c.ink('head', P.box(0.052, 0.009, 0.009), { at: bridge.at, rot: bridge.rot });

  // silver earrings: a little ring with a drop (under a generated hero's hair)
  for (const sign of c.hero ? [] : [1, -1]) {
    c.part('head', P.torus(0.018, 0.005, 8, 4), TRIM, { at: [sign * (head.rx - 0.004), head.cy - 0.06, -0.01], rot: [0, Math.PI / 2, 0] });
    c.part('head', P.ellipsoid(0.01, 0.014, 0.01, 6, 4), '#e6e8ec', { at: [sign * (head.rx - 0.002), head.cy - 0.085, -0.01] });
  }

}

/** Black top: diagonal front opening from the collar to her right armpit. */
function frogs(c: Ctx): void {
  const { spec } = c;
  const buttons: [number, number][] = [];
  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    buttons.push([-0.135 * t, 0.29 - 0.15 * t]);
  }
  buttons.forEach(([x, y], k) => {
    const [, z] = torsoSection(spec, y);
    c.part('torso', P.ellipsoid(0.011, 0.011, 0.007, 6, 4), TRIM, { at: [x, y, z + 0.006] });
    if (k === 0) return;
    const [x0, y0] = buttons[k - 1];
    const z0 = torsoSection(spec, y0)[1];
    const dx = x - x0, dy = y - y0;
    c.part('torso', P.box(0.006, Math.hypot(dx, dy) + 0.004, 0.006), TOP_DARK, {
      at: [(x + x0) / 2, (y + y0) / 2, (z + z0) / 2 + 0.004],
      rot: [0, 0, Math.atan2(dx, -dy)],
    });
  });
}

/** Slow fanning: the right forearm lifts the palm-leaf fan to her face and the
 * wrist sweeps it lazily across. */
const work: GestureFn = (g, a) => {
  const t = a.t * 1.35;
  a.arm(g, 'R', 1.38 + 0.06 * Math.sin(t), -0.18, -0.4, 1.8, 0.6, 0);
  g.rot(a.ix.handR, 0.3, 0.0, 0.3 + 0.5 * Math.sin(t * 2.0));
  a.arm(g, 'L', 0.18, 0.52, 0, 0.72, -0.85, 0);
  g.addRot(a.ix.torso, 0.18, 0.03 * Math.sin(t), 0);
  g.addRot(a.ix.head, -0.1 + 0.03 * Math.sin(t * 1.3), 0.05 * Math.sin(t * 0.8), 0.02 * Math.sin(t));
};

export const granny: HumanoidSpec = {
  id: 'granny', build: 'elder', scale: 1.08, hero: 'granny', heroColors: { accent: HAIR },
  skin: SKIN, skinShade: SKIN_DARK, shirt: TOP, pants: PANTS, shoes: SHOE,
  outfit: {
    top: { kind: 'jacket', color: TOP, sleeve: 'elbow', collar: 'mandarin', trim: undefined, hem: -0.06 },
    bottom: { kind: 'trousers', color: PANTS },
    shoes: { kind: 'cloth', color: SHOE, sole: SOLE },
  },
  torso: { w: 0.98, d: 1.0, belly: 0.03 }, seat: 0.36,
  blush: '#e59a92', browColor: HAIR_SHADE, browSize: 1.1,
  gait: { freq: 0.78, swing: 0.75, bob: 0.75 },
  decorate, gestures: { work },
  animate(F, a) {
    // the elder build already stoops; a slight list to one side
    F.addRot(a.ix.torso, 0, 0, 0.02);
    const swing = a.spring('bun', -0.05 * a.accel - 0.1 * a.bobVel, 45, 5);
    F.rot(a.ix.bun, swing + 0.015 * Math.sin(a.t * 1.2), 0, 0);
    if (a.has('fan')) F.addRot(a.ix.fan, 0.02 * Math.sin(a.t * 1.4), 0, 0);
  },
};
