import { Matrix4 } from 'three';
import * as P from '../parts';
import { both } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell, torsoSection } from '../humanoid';
import type { GestureFn } from '../animator';

/** ChessA: a grandfather at the stone chess table. Bald crown, grey hair at the
 * sides, a white sleeveless vest, trousers rolled at the ankle. He holds a
 * palm-leaf fan in his left hand and reaches out to move a piece with his right. */
const SKIN = '#e9bb98', SKIN_DARK = '#d6a17e';
const HAIR = '#c5c4c1', HAIR_SHADE = '#a7a6a3';
const VEST = '#f4f1e8';
const PANTS = '#6f6d72', PANTS_ROLL = '#8b898c', SHOE = '#26262b', SOLE = '#e6e1d4';
const STRAW = '#ddc78f', STRAW_DARK = '#c2a76b', HANDLE = '#8a6a45';

function fan(c: Ctx, hand: 'handL' | 'handR', name: string): void {
  const bone = c.bone(name, hand, [0, -0.01, 0.02], 'XZY');
  // a real palm-leaf fan is about a forearm long
  bone.design = new Matrix4().makeScale(0.62, 0.62, 0.62);
  c.part(bone, P.cylinder(0.011, 0.013, 0.08, 6), HANDLE, { at: [0, -0.04, 0] });
  c.part(bone, P.lathe([{ r: 0, y: 0.006 }, { r: 0.21, y: 0.006 }, { r: 0.21, y: -0.006 }, { r: 0, y: -0.006 }], 18), STRAW, { at: [0, -0.1, 0], rot: [Math.PI / 2, 0, 0] });
  c.part(bone, P.torus(0.208, 0.012, 18, 5), STRAW_DARK, { at: [0, -0.1, 0] });
  for (const x of [-0.1, 0, 0.1]) c.part(bone, P.box(0.007, 0.33, 0.004), STRAW_DARK, { at: [x, -0.1, 0.008] });
}

function decorate(c: Ctx): void {
  const { head } = c;

  // bald crown, grey hair around the back and sides
  skullShell(c, y => (y > 0.1 ? HAIR : HAIR_SHADE), { grow: 0.014, cutY: 0.025, seg: 16, arc: [Math.PI * 0.48, Math.PI * 1.04] });
  both(sign => {
    c.part('head', P.ellipsoid(0.05, 0.07, 0.06, 8, 6), HAIR, { at: [sign * (head.rx - 0.008), head.cy + 0.02, -0.045] });
    c.part('head', P.ellipsoid(0.026, 0.05, 0.04, 7, 5), HAIR_SHADE, { at: [sign * (head.rx - 0.002), head.cy - 0.02, 0.0], rot: [0, 0, sign * 0.2] });
  });
  c.part('head', P.ellipsoid(0.17, 0.075, 0.08, 10, 6), HAIR, { at: [0, head.cy - 0.035, -head.rz + 0.045] });

  fan(c, 'handL', 'fan');
  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** Reaching forward to slide a chess piece on the board, then settling back. */
const work: GestureFn = (g, a) => {
  const t = a.t * 1.5;
  const reach = 0.5 + 0.5 * Math.sin(t);
  a.arm(g, 'R', 0.9 + 0.45 * reach, 0.14, -0.1, 0.5 + 0.25 * reach);
  g.rot(a.ix.handR, 0.25 + 0.25 * reach, 0, 0);
  a.arm(g, 'L', 0.18, 0.28, 0, 0.7);
  g.rot(a.ix.handL, -0.05, 0, 0.05);
  g.addRot(a.ix.torso, 0.24 + 0.1 * reach, -0.08 * reach, 0);
  g.addRot(a.ix.head, 0.3, -0.12 * reach, 0);
};

export const chessA: HumanoidSpec = {
  id: 'chessA', build: 'elder', scale: 1.1,
  skin: SKIN, skinShade: SKIN_DARK, shirt: VEST, pants: PANTS, shoes: SHOE,
  outfit: {
    top: { kind: 'singlet', color: VEST },
    bottom: { kind: 'rolled', color: PANTS, cuff: PANTS_ROLL },
    shoes: { kind: 'cloth', color: SHOE, sole: SOLE },
  },
  torso: { w: 1.0, d: 1.02, belly: 0.035 }, seat: 0.33,
  blush: '#e39a8c', browColor: HAIR, browSize: 1.3, eye: 0.95,
  gait: { freq: 0.78, swing: 0.75, bob: 0.75 },
  decorate, gestures: { work },
  animate(F, a) {
    F.addRot(a.ix.head, 0.02 * Math.sin(a.t * 1.1), 0, 0.01 * Math.sin(a.t * 0.7));
    if (a.has('fan')) F.addRot(a.ix.fan, 0.02 * Math.sin(a.t * 1.3) + 1.15 * a.w.sit, 0, 0);
  },
};

// --- ChessB: the other grandfather at the stone table -----------------------

const SKIN_B = '#edbf9e', SKIN_B_DARK = '#d9a584';
const CAP = '#6c6f76', CAP_DARK = '#55585e', HAIR_B = '#b6b5b2';
const SHIRT_B = '#d2d6d9', SHIRT_B_DARK = '#b7bcc1', PEN = '#3f5f91';
const PANTS_B = '#4b4e58', SHOE_B = '#26262c';

function decorateB(c: Ctx): void {
  const { head, spec } = c;

  // grey hair peeking out under the flat cap
  both(sign => {
    c.part('head', P.ellipsoid(0.045, 0.062, 0.055, 8, 6), HAIR_B, { at: [sign * (head.rx - 0.012), head.cy - 0.005, -0.03] });
    c.part('head', P.ellipsoid(0.03, 0.045, 0.04, 7, 5), HAIR_B, { at: [sign * (head.rx - 0.004), head.cy + 0.035, -0.005], rot: [0, 0, sign * 0.18] });
  });
  c.part('head', P.ellipsoid(0.17, 0.07, 0.08, 10, 6), HAIR_B, { at: [0, head.cy - 0.045, -head.rz + 0.05] });

  // flat cap (鸭舌帽) with a short stiff brim
  const cap = c.bone('cap', 'head', [0, head.cy + 0.145, -0.005], 'XZY');
  c.part(cap, P.dome(0.255, 0.112, 0.245, 16, 6), CAP);
  c.part(cap, P.cylinder(0.252, 0.255, 0.03, 16, false), CAP_DARK, { at: [0, 0.0, 0] });
  c.part(cap, P.ellipsoid(0.13, 0.017, 0.11, 12, 5), CAP_DARK, { at: [0, -0.012, 0.18], rot: [0.08, 0, 0] });
  c.part(cap, P.ellipsoid(0.012, 0.012, 0.012, 6, 4), CAP_DARK, { at: [0, 0.1, -0.02] });

  // round glasses (ink)
  for (const sign of [1, -1]) {
    const eye = c.headPoint(sign * 0.095, head.cy + 0.015, 0.018);
    c.ink('head', P.torus(0.058, 0.007, 16, 4), { at: eye.at, rot: eye.rot });
    c.ink('head', P.box(0.011, 0.011, 0.13), { at: [sign * (head.rx - 0.006), head.cy + 0.02, 0.035] });
  }
  const bridge = c.headPoint(0, head.cy + 0.02, 0.02);
  c.ink('head', P.box(0.05, 0.009, 0.009), { at: bridge.at, rot: bridge.rot });

  // a pen in the breast pocket
  const [, zp] = torsoSection(spec, 0.185);
  c.part('torso', P.cylinder(0.0055, 0.0055, 0.075, 5), PEN, { at: [0.072, 0.185, zp + 0.016], rot: [0, 0, 0.12] });

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** Scratching his head over a bad position, then tapping the piece he means. */
const workB: GestureFn = (g, a) => {
  const t = a.t * 2.2;
  const scratch = 0.5 + 0.5 * Math.sin(t);
  a.arm(g, 'R', 1.28, 0.46, -0.12, 2.1 + 0.2 * scratch);
  g.rot(a.ix.handR, 0.25, 0, 0.15 + 0.2 * Math.sin(t * 2.2));
  a.arm(g, 'L', 0.38, 0.32, 0, 1.1);
  g.rot(a.ix.handL, -0.1, 0, 0.1);
  g.addRot(a.ix.torso, 0.12, 0.03 * Math.sin(t * 0.5), 0);
  g.addRot(a.ix.head, 0.12 + 0.035 * Math.sin(t * 1.7), 0.05 * Math.sin(t * 0.8), 0.02 * Math.sin(t));
};

export const chessB: HumanoidSpec = {
  id: 'chessB', build: 'elder', scale: 1.1,
  skin: SKIN_B, skinShade: SKIN_B_DARK, shirt: SHIRT_B, pants: PANTS_B, shoes: SHOE_B,
  outfit: {
    top: { kind: 'shirt', color: SHIRT_B, sleeve: 'short', collar: 'shirt', buttons: '#e9e5da', pocket: true, trim: SHIRT_B_DARK, tucked: true },
    bottom: { kind: 'trousers', color: PANTS_B, belt: '#3a3a40' },
    shoes: { kind: 'leather', color: SHOE_B },
  },
  torso: { w: 1.02, d: 1.02, belly: 0.03 }, seat: 0.33,
  blush: '#e39a8c', browColor: HAIR_B, browSize: 1.15, eye: 0.98,
  gait: { freq: 0.8, swing: 0.76, bob: 0.78 },
  decorate: decorateB, gestures: { work: workB },
  animate(F, a) {
    F.addRot(a.ix.head, 0.02 * Math.sin(a.t * 1.2), 0, 0.01 * Math.sin(a.t * 0.8));
    if (a.has('cap')) F.addRot(a.ix.cap, 0.01 * Math.sin(a.t * 1.5), 0, 0);
  },
};
