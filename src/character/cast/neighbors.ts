import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import * as P from '../parts';
import { both, stringBones } from './common';
import type { Ctx, HumanoidSpec } from '../humanoid';
import { skullShell, torsoSection } from '../humanoid';
import type { GestureFn } from '../animator';

/** Three grown-ups who keep the compound running: the bicycle repairman at his
 * stall, the gatekeeper dozing over a newspaper in the gatehouse, and the
 * knitter on her low stool. Each one carries the prop that identifies them from
 * a distance, so they read in a single line of silhouettes. */

/** Point on the front of the torso at (x, y), facing outward. */
function frontPoint(spec: HumanoidSpec, x: number, y: number, lift = 0.006): { at: [number, number, number]; rot: [number, number, number] } {
  const [rx, rz] = torsoSection(spec, y);
  const a = Math.asin(Math.max(-0.95, Math.min(0.95, x / rx)));
  return { at: [x, y, rz * Math.cos(a) + lift], rot: [0, a, 0] };
}

// --------------------------------------------------------------- repairman

const R_SKIN = '#c89266', R_SKIN_DARK = '#b27c52';
const R_HAIR = '#8b8680', R_HAIR_DARK = '#6f6a64';
const R_JACKET = '#6f8ba3', R_JACKET_LIGHT = '#829cb1', R_JACKET_DARK = '#59738a';
const R_PANTS = '#3d4350', R_SHOE = '#23252a', R_SOLE = '#3a3d43';
const R_CAP = '#7b7d7e', R_CAP_DARK = '#626466';
const R_OIL = '#37342f', R_STEEL = '#b5babd', R_STEEL_DARK = '#7d8388';

function repairmanDecorate(c: Ctx): void {
  const { head, spec } = c;

  // grey hair at the temples and nape, mostly hidden by the cap
  both(sign => {
    c.part('head', P.ellipsoid(0.04, 0.055, 0.05, 7, 5), R_HAIR, { at: [sign * (head.rx - 0.012), head.cy + 0.01, -0.02] });
    c.part('head', P.ellipsoid(0.022, 0.046, 0.03, 6, 4), R_HAIR_DARK, { at: [sign * (head.rx - 0.002), head.cy - 0.03, 0.018], rot: [0, 0, sign * 0.12] });
  });
  c.part('head', P.ellipsoid(0.16, 0.056, 0.075, 10, 6), R_HAIR, { at: [0, head.cy - 0.048, -head.rz + 0.05] });

  // grey flat cap (鸭舌帽) with a stiff short brim
  const cap = c.bone('cap', 'head', [0, head.cy + 0.145, -0.005], 'XZY');
  c.part(cap, P.dome(0.255, 0.1, 0.245, 16, 6), R_CAP);
  c.part(cap, P.cylinder(0.252, 0.256, 0.028, 16, false), R_CAP_DARK, { at: [0, 0.0, 0] });
  c.part(cap, P.ellipsoid(0.135, 0.016, 0.115, 12, 5), R_CAP_DARK, { at: [0, -0.012, 0.18], rot: [0.1, 0, 0] });
  c.part(cap, P.ellipsoid(0.012, 0.012, 0.012, 6, 4), R_CAP_DARK, { at: [0, 0.095, -0.02] });

  // oil stains: flat dark discs pressed onto the cloth
  const stains: [number, number, number][] = [
    [-0.055, 0.2, 0.015], [0.07, 0.13, 0.011], [0.025, 0.045, 0.02],
    [-0.115, 0.04, 0.009], [0.105, -0.01, 0.012],
  ];
  for (const [x, y, r] of stains) {
    const p = frontPoint(spec, x, y, 0.007);
    c.part('torso', P.disc(r, 9), R_OIL, { at: p.at, rot: p.rot, scale: [1.25, 0.75, 1] });
  }
  c.part('armL', P.disc(0.013, 8), R_OIL, { at: [0, -0.045, 0.056], rot: [0, 0.15, 0.2], scale: [1.3, 0.8, 1] });

  // small wrench in the right hand: a cylinder handle with a box jaw. The
  // solved bone keeps it angled out of the fist so it reads from the front.
  const wrench = c.bone('wrench', 'root', [0, 0, 0], 'XYZ');
  const wrenchGrip = new Matrix4().compose(
    new Vector3(0, -0.04, 0.02),
    new Quaternion().setFromEuler(new Euler(0.95, 0, 0.4, 'XYZ')),
    new Vector3(1, 1, 1),
  );
  wrench.solve = rig => { wrench.world.multiplyMatrices(rig.bone('handR').world, wrenchGrip); };
  c.part(wrench, P.cylinder(0.011, 0.013, 0.16, 8), R_STEEL, { at: [0, 0.035, 0] });
  c.part(wrench, P.box(0.055, 0.034, 0.024), R_STEEL, { at: [0, 0.125, 0] });
  c.part(wrench, P.box(0.017, 0.03, 0.026), R_STEEL_DARK, { at: [0.019, 0.149, 0] });
  c.part(wrench, P.box(0.017, 0.03, 0.026), R_STEEL_DARK, { at: [-0.019, 0.149, 0] });
  c.part(wrench, P.cylinder(0.008, 0.008, 0.05, 6), R_STEEL_DARK, { at: [0, -0.06, 0] });

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** Bent over a bicycle pump: both hands push the handle down and pull it up
 * while the back and head nod with the stroke. */
const repairmanWork: GestureFn = (g, a) => {
  const t = a.t * 3.6;
  const pump = 0.5 + 0.5 * Math.sin(t);
  // a slight crouch; the ground plant keeps the soles planted
  g.addPos(a.ix.body, 0, -0.03, 0);
  for (const side of ['L', 'R'] as const) a.leg(g, side, 0.24, 0.48, -0.1);
  a.arm(g, 'L', 0.5 + 0.3 * pump, -0.08, -0.12, 0.62 - 0.12 * pump, -0.55, 0);
  a.arm(g, 'R', 0.5 + 0.3 * pump, -0.08, -0.12, 0.62 - 0.12 * pump, -0.55, 0);
  g.rot(a.ix.handL, 0.2, 0.12, -0.12);
  g.rot(a.ix.handR, 0.2, -0.12, 0.12);
  g.addRot(a.ix.torso, 0.52 + 0.06 * Math.sin(t - 0.5), 0, 0);
  g.addRot(a.ix.head, 0.3 + 0.04 * pump, 0.02 * Math.sin(t * 0.5), 0);
};

export const repairman: HumanoidSpec = {
  id: 'repairman', build: 'adult', scale: 1.16,
  skin: R_SKIN, skinShade: R_SKIN_DARK, shirt: R_JACKET, pants: R_PANTS, shoes: R_SHOE,
  outfit: {
    top: { kind: 'shirt', color: R_JACKET, sleeve: 'rolled', collar: 'shirt', buttons: R_JACKET_LIGHT, pocket: true, trim: R_JACKET_DARK, hem: -0.07 },
    bottom: { kind: 'trousers', color: R_PANTS },
    shoes: { kind: 'canvas', color: R_SHOE, sole: R_SOLE },
  },
  torso: { w: 1.06, d: 1.02, belly: 0.03 }, blush: null,
  browColor: R_HAIR_DARK, browSize: 1.05, eye: 0.94, noseScale: 1.05, arm: 1.04,
  gait: { freq: 0.9, swing: 0.86, bob: 0.86 },
  decorate: repairmanDecorate, gestures: { work: repairmanWork },
  animate(F, a) {
    F.addRot(a.ix.head, 0.015 * Math.sin(a.t * 1.2), 0, 0.01 * Math.sin(a.t * 0.8));
    if (a.has('cap')) F.addRot(a.ix.cap, 0.008 * Math.sin(a.t * 1.45), 0, 0);
  },
};

// -------------------------------------------------------------- gatekeeper

const G_SKIN = '#e3b28e', G_SKIN_DARK = '#cfa07c';
const G_HAIR = '#e6e4de', G_HAIR_SHADE = '#c8c5bd';
const G_SHIRT = '#f7f3e8', G_SHIRT_SHADE = '#e3ddce';
const G_PANTS = '#787980', G_SHOE = '#26262b', G_SOLE = '#e6e1d4';
const G_PAPER = '#efe8d6', G_PAPER_SHADE = '#d8cfba';
const G_BELT = '#3e3f46';

const paperPitch = new Euler();
const paperTilt = new Quaternion();
const paperSpin = new Quaternion();
const paperTorsoPos = new Vector3();
const paperMid = new Vector3();
const paperRest = new Vector3();
const paperUp = new Vector3();
const paperForward = new Vector3();
const paperSide = new Vector3();
const paperScale = new Vector3();

function gatekeeperDecorate(c: Ctx): void {
  const { head } = c;

  // bald crown, a fringe of white hair around the sides and back
  skullShell(c, y => (y > 0.1 ? G_HAIR : G_HAIR_SHADE), { grow: 0.012, cutY: 0.03, seg: 18, arc: [Math.PI * 0.46, Math.PI * 1.08] });
  both(sign => {
    c.part('head', P.ellipsoid(0.042, 0.06, 0.052, 8, 6), G_HAIR, { at: [sign * (head.rx - 0.008), head.cy + 0.005, -0.045] });
    c.part('head', P.ellipsoid(0.024, 0.04, 0.035, 6, 5), G_HAIR_SHADE, { at: [sign * (head.rx - 0.002), head.cy - 0.035, -0.005], rot: [0, 0, sign * 0.16] });
  });
  c.part('head', P.ellipsoid(0.155, 0.062, 0.07, 10, 6), G_HAIR, { at: [0, head.cy - 0.055, -head.rz + 0.05] });

  // big round spectacles pushed up onto the forehead (ink)
  for (const sign of [1, -1]) {
    const point = c.headPoint(sign * 0.1, head.cy + 0.135, 0.024);
    c.ink('head', P.torus(0.066, 0.0085, 18, 4), { at: point.at, rot: point.rot });
    c.ink('head', P.box(0.012, 0.012, 0.135), { at: [sign * (head.rx - 0.005), head.cy + 0.14, 0.02] });
  }
  const bridge = c.headPoint(0, head.cy + 0.14, 0.026);
  c.ink('head', P.box(0.055, 0.01, 0.01), { at: bridge.at, rot: bridge.rot });

  // a folded newspaper, printed on both outer faces. Its bone is solved from
  // the hands (see below) so it rests on his lap and rises when he reads.
  const paper = c.bone('paper', 'root', [0, 0, 0], 'XYZ');
  c.part(paper, P.box(0.32, 0.2, 0.016), G_PAPER);
  c.part(paper, P.box(0.006, 0.195, 0.018), G_PAPER_SHADE, { at: [0, 0, 0] });
  for (const face of [1, -1]) {
    const z = face * 0.009;
    const rot: [number, number, number] = [0, face > 0 ? 0 : Math.PI, 0];
    c.ink(paper, P.box(0.11, 0.024, 0.002), { at: [-0.065, 0.072, z], rot });
    for (let k = 0; k < 4; k++) {
      const width = k === 3 ? 0.08 : 0.115 - 0.009 * (k % 2);
      c.ink(paper, P.box(width, 0.006, 0.002), { at: [-0.065, 0.036 - k * 0.02, z], rot });
      c.ink(paper, P.box(0.096, 0.006, 0.002), { at: [0.072, 0.036 - k * 0.02, z], rot });
    }
  }
  const torsoWorld = () => c.rig.bone('torso').world;
  c.state.paperLift = 0;
  c.state.paperSit = 0;
  paper.solve = rig => {
    const torso = torsoWorld();
    const left = rig.bone('handL').world, right = rig.bone('handR').world;
    torso.decompose(paperTorsoPos, paperSpin, paperScale);
    paperUp.set(0, 1, 0).applyQuaternion(paperSpin);
    paperForward.set(0, 0, 1).applyQuaternion(paperSpin);
    paperSide.set(1, 0, 0).applyQuaternion(paperSpin);
    // when he is on his feet the folded paper is tucked under his left arm
    paperRest.setFromMatrixPosition(left).addScaledVector(paperSide, 0.14).addScaledVector(paperForward, 0.02).addScaledVector(paperUp, -0.02);
    // seated, it lies on his lap
    const sit = Math.max(0, Math.min(1, c.state.paperSit ?? 0));
    paperMid.set(0, 0.02, 0.16).applyMatrix4(torso);
    paperRest.lerpVectors(paperRest, paperMid, sit);
    // reading, both hands raise it in front of his face
    const lift = Math.max(0, Math.min(1, c.state.paperLift ?? 0));
    const S = c.spec.scale;
    paperMid.set(
      (left.elements[12] + right.elements[12]) * 0.5,
      (left.elements[13] + right.elements[13]) * 0.5,
      (left.elements[14] + right.elements[14]) * 0.5,
    );
    // the hands hold the lower edge, so the sheet rises above them and leans
    // slightly away from his face
    paperMid.addScaledVector(paperUp, 0.1 * lift * S);
    paperMid.addScaledVector(paperForward, 0.085 * lift * S);
    paperRest.lerpVectors(paperRest, paperMid, lift);
    // flat when held or resting, upright and tipped away when reading
    paperPitch.set(-0.15 * (1 - lift) * (1 - sit) - 1.3 * sit * (1 - lift) + 0.55 * lift, 0, 0, 'XYZ');
    paperTilt.setFromEuler(paperPitch);
    paperSpin.multiply(paperTilt);
    paperScale.setScalar(S);
    paper.world.compose(paperRest, paperSpin, paperScale);
  };

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** Reading the paper: both hands lift it in front of his face and the page
 * trembles a little as he follows the columns. */
const gatekeeperWork: GestureFn = (g, a) => {
  const t = a.t;
  const settle = Math.sin(t * 1.3);
  a.arm(g, 'L', 0.85, 0.3, -0.25, 2.0, -0.28, 0);
  a.arm(g, 'R', 0.85, 0.3, -0.25, 2.0, -0.28, 0);
  g.rot(a.ix.handL, 0.28, 0.2, -0.08);
  g.rot(a.ix.handR, 0.28, -0.2, 0.08);
  g.addRot(a.ix.torso, 0.07, 0, 0);
  g.addPos(a.ix.head, 0, -0.015, -0.01);
  g.addRot(a.ix.head, 0.3 + 0.015 * settle, 0.015 * Math.sin(t * 0.6), 0);
};

/** Sitting on his chair, hands resting on the folded paper in his lap. */
const gatekeeperSit: GestureFn = (g, a) => {
  const t = a.t;
  const seat = a.spec.seat ?? 0.4;
  g.addPos(a.ix.body, 0, seat + 0.055 - (a.state.hipY ?? 0.3), 0);
  for (const [side, off] of [['L', 0], ['R', 1.7]] as const) {
    a.leg(g, side, 1.5, 1.5 + 0.04 * Math.sin(t * 2.4 + off), 0.15);
    g.rot(a.ix[`thigh${side}`], -1.5, 0, side === 'L' ? 0.1 : -0.1);
  }
  a.arm(g, 'L', 0.32, 0.2, 0.08, 0.28, -0.2, 0);
  a.arm(g, 'R', 0.32, 0.2, 0.08, 0.28, -0.2, 0);
  g.rot(a.ix.handL, 0.1, 0.15, -0.12);
  g.rot(a.ix.handR, 0.1, -0.15, 0.12);
  g.addRot(a.ix.torso, 0.1, 0, 0);
  g.addRot(a.ix.head, 0.08 + 0.015 * Math.sin(t * 1.2), 0, 0);
};

export const gatekeeper: HumanoidSpec = {
  id: 'gatekeeper', build: 'adult', scale: 1.12,
  skin: G_SKIN, skinShade: G_SKIN_DARK, shirt: G_SHIRT, pants: G_PANTS, shoes: G_SHOE,
  outfit: {
    top: { kind: 'shirt', color: G_SHIRT, sleeve: 'short', collar: 'shirt', buttons: '#e8e2d4', pocket: true, trim: G_SHIRT_SHADE, tucked: true },
    bottom: { kind: 'trousers', color: G_PANTS, belt: G_BELT },
    shoes: { kind: 'cloth', color: G_SHOE, sole: G_SOLE },
  },
  torso: { w: 0.9, d: 0.92, belly: 0.005 }, seat: 0.4, arm: 0.9, leg: 0.94,
  blush: '#d9988a', browColor: G_HAIR, browSize: 1.15, eye: 0.9, noseScale: 1.12,
  gait: { freq: 0.72, swing: 0.7, bob: 0.72 },
  decorate: gatekeeperDecorate, gestures: { work: gatekeeperWork, sit: gatekeeperSit },
  animate(F, a) {
    a.state.paperLift = a.w.work;
    a.state.paperSit = a.w.sit;
    F.addRot(a.ix.head, 0.02 * Math.sin(a.t * 1.1), 0, 0.01 * Math.sin(a.t * 0.7));
  },
};

// ------------------------------------------------------------------ knitter

const K_SKIN = '#f0c3a3', K_SKIN_DARK = '#ddaa8c';
const K_HAIR = '#3b2b28', K_HAIR_LIGHT = '#51403a', K_HAIR_DARK = '#2c201e';
const K_BLOUSE = '#b9d8a8', K_BLOUSE_LIGHT = '#cfe6c1', K_BLOUSE_DARK = '#9bbd8a';
const K_PANTS = '#2e2f36', K_SANDAL = '#cfa477';
const K_YARN = '#bf453f', K_YARN_DARK = '#9c3733', K_NEEDLE = '#8a6a45', K_NEEDLE_TIP = '#5c4630';

/** Curls that build the shoulder-length perm. [x, y, radius] in skull-center
 * coordinates, front and sides. */
const K_CURLS: [number, number, number][] = [
  [0, 0.225, 0.05], [0.085, 0.215, 0.052], [-0.085, 0.215, 0.052],
  [0.16, 0.175, 0.052], [-0.16, 0.175, 0.052],
  [0.205, 0.11, 0.05], [-0.205, 0.11, 0.05],
  [0.22, 0.04, 0.048], [-0.22, 0.04, 0.048],
  [0.205, -0.03, 0.046], [-0.205, -0.03, 0.046],
  [0.17, -0.09, 0.044], [-0.17, -0.09, 0.044],
];

const needlePos = new Vector3();
const needleOrigin = new Vector3();
const needleForward = new Vector3();
const needleSpin = new Quaternion();
const needleTilt = new Quaternion();
const needleEuler = new Euler();
const needleTorsoScale = new Vector3();
const needleScale = new Vector3();

function knitterDecorate(c: Ctx): void {
  const { head } = c;

  // shoulder-length dark perm: a close shell, a crown of curls and longer side locks
  skullShell(c, y => (y > 0.14 ? K_HAIR_LIGHT : K_HAIR), { grow: 0.022, cutY: 0.04, seg: 20 });
  K_CURLS.forEach(([x, y, r], i) => {
    const p = c.headPoint(x, head.cy + y, 0.004);
    c.part('head', P.ellipsoid(r, r * 0.86, r, 6, 4), i % 3 === 0 ? K_HAIR_LIGHT : K_HAIR, { at: p.at, rot: p.rot });
  });
  both(sign => {
    c.part('head', P.ellipsoid(0.055, 0.115, 0.06, 9, 7), K_HAIR, { at: [sign * (head.rx - 0.008), head.cy - 0.09, -0.025] });
    c.part('head', P.ellipsoid(0.045, 0.055, 0.05, 7, 5), K_HAIR_DARK, { at: [sign * (head.rx + 0.005), head.cy - 0.165, -0.035], rot: [0, 0, sign * 0.16] });
  });
  c.part('head', P.ellipsoid(0.19, 0.14, 0.08, 10, 6), K_HAIR, { at: [0, head.cy - 0.085, -head.rz + 0.015] });
  c.part('head', P.ellipsoid(0.16, 0.05, 0.06, 9, 5), K_HAIR_LIGHT, { at: [0, head.cy + 0.15, -0.04] });

  // a red ball of yarn on her lap, with a strand running to her needles
  const yarn = c.bone('yarn', 'torso', [0.14, -0.045, 0.19], 'XZY');
  c.part(yarn, P.ellipsoid(0.055, 0.05, 0.055, 11, 8), K_YARN);
  c.part(yarn, P.torus(0.043, 0.007, 12, 4), K_YARN_DARK, { at: [0, 0, 0.012], rot: [0.5, 0.2, 0.25] });
  c.part(yarn, P.torus(0.038, 0.006, 12, 4), K_YARN_DARK, { at: [0, 0.004, 0], rot: [1.25, 0.35, 0] });
  stringBones(c, {
    prefix: 'yarnStrand', segments: 5, radius: 0.0038, channel: 'body', color: K_YARN,
    from(out) { out.setFromMatrixPosition(c.rig.bone('yarn').world); },
    to(out) {
      const left = c.rig.bone('handL').world, right = c.rig.bone('handR').world;
      out.set(
        (left.elements[12] + right.elements[12]) * 0.5,
        (left.elements[13] + right.elements[13]) * 0.5 - 0.015,
        (left.elements[14] + right.elements[14]) * 0.5,
      );
    },
    sag: length => 0.012 + length * 0.06,
  });

  // two thin knitting needles, one in each fist; the bones are solved to the
  // hands so the needles can keep a natural crossing attitude.
  for (const [side, sign] of [['L', 1], ['R', -1]] as const) {
    const bone = c.bone(`needle${side}`, 'root', [0, 0, 0], 'XYZ');
    const hand = `hand${side}`;
    bone.solve = rig => {
      const m = rig.bone(hand).world;
      needlePos.setFromMatrixPosition(m);
      needleEuler.set(0.95, 0, sign * 1.0, 'XYZ');
      needleTilt.setFromEuler(needleEuler);
      rig.bone('torso').world.decompose(needleOrigin, needleSpin, needleTorsoScale);
      needleForward.set(0, 0, 1).applyQuaternion(needleSpin);
      needlePos.addScaledVector(needleForward, 0.035 * c.spec.scale);
      needleSpin.multiply(needleTilt);
      needleScale.setScalar(c.spec.scale);
      bone.world.compose(needlePos, needleSpin, needleScale);
    };
    c.part(bone, P.cylinder(0.007, 0.007, 0.26, 6), K_NEEDLE, { at: [0, 0.11, 0] });
    c.part(bone, P.ellipsoid(0.013, 0.015, 0.013, 6, 4), K_NEEDLE_TIP, { at: [0, -0.02, 0] });
    c.part(bone, P.cone(0.008, 0.024, 6), K_NEEDLE_TIP, { at: [0, 0.252, 0] });
  }

  c.attach('head', 'head', [0, head.cy, 0]);
  c.attach('hand', 'handR', [0, -0.05, 0]);
}

/** Knitting: both forearms trace small alternating circles in front of her,
 * needles crossing as the stitches go round. */
const knitterWork: GestureFn = (g, a) => {
  const t = a.t * 2.6;
  const circleL = Math.cos(t), circleR = Math.cos(t + Math.PI);
  const liftL = Math.sin(t), liftR = Math.sin(t + Math.PI);
  a.arm(g, 'L', 1.12 + 0.05 * liftL, -0.05 + 0.03 * circleL, -0.1, 1.72, -0.85, 0);
  a.arm(g, 'R', 1.12 + 0.05 * liftR, -0.05 + 0.03 * circleR, -0.1, 1.72, -0.85, 0);
  g.addRot(a.ix.foreL, 0.1 * liftL, 0.07 * circleL, 0.11 * circleL);
  g.addRot(a.ix.foreR, 0.1 * liftR, 0.07 * circleR, 0.11 * circleR);
  g.addRot(a.ix.handL, 0.08 * Math.sin(t * 2), 0.05 * circleR, 0.06 * circleL);
  g.addRot(a.ix.handR, 0.08 * Math.sin(t * 2 + Math.PI), 0.05 * circleL, 0.06 * circleR);
  g.addRot(a.ix.torso, 0.13, 0.02 * Math.sin(t * 0.5), 0);
  g.addRot(a.ix.head, 0.2 + 0.02 * Math.sin(t * 0.5), 0, 0.01 * Math.sin(t * 0.3));
};

export const knitter: HumanoidSpec = {
  id: 'knitter', build: 'adult', scale: 1.14,
  skin: K_SKIN, skinShade: K_SKIN_DARK, shirt: K_BLOUSE, pants: K_PANTS, shoes: K_SANDAL,
  outfit: {
    top: { kind: 'shirt', color: K_BLOUSE, sleeve: 'short', collar: 'shirt', buttons: K_BLOUSE_LIGHT, trim: K_BLOUSE_DARK },
    bottom: { kind: 'trousers', color: K_PANTS },
    shoes: { kind: 'sandal', color: K_SANDAL },
  },
  torso: { w: 1.08, d: 1.04, belly: 0.03 }, seat: 0.28,
  blush: '#eb9c94', browColor: K_HAIR, browSize: 1.0, eye: 1.0,
  gait: { freq: 0.92, swing: 0.86, bob: 0.88 },
  decorate: knitterDecorate, gestures: { work: knitterWork },
  animate(F, a) {
    F.addRot(a.ix.head, 0.02 * Math.sin(a.t * 1.4), 0.015 * Math.sin(a.t * 0.6), 0);
    // the needles twitch a little with the stitches
    const knit = a.w.work;
    if (knit > 0.01) {
      if (a.has('needleL')) F.addRot(a.ix.needleL, 0.03 * Math.sin(a.t * 3.2) * knit, 0, 0.04 * Math.sin(a.t * 3.2 + 1) * knit);
      if (a.has('needleR')) F.addRot(a.ix.needleR, 0.03 * Math.sin(a.t * 3.2 + Math.PI) * knit, 0, 0.04 * Math.sin(a.t * 3.2 + 2) * knit);
    }
  },
};
