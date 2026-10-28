import { Group, Quaternion, Vector3 } from 'three';
import { dir, RAIL_POLE, TRAIN_LAP_SECONDS } from '../chapter/data';
import type { Ctx } from './context';
import { Part } from './context';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { groundAt } from './layout';
import { makeFrame } from './frame';
import { sign } from './signs';
import { addHalo } from './halos';
import { terrainHeight } from './terrain';
import { sphereOrientation } from '../sphere';

/** The railway: a great circle tilted against the equator, gravel bed, sleepers
 * and rails, a level crossing just outside the compound gate, and a green
 * passenger train that laps the planet. The train never collides: it is scenery. */

const POLE = dir(RAIL_POLE.lat, RAIL_POLE.lon);
/** A reference direction on the circle (where it crosses lon 0, south of the yard). */
const START = (() => {
  const v = new Vector3(0, 0, 1).projectOnPlane(POLE).normalize();
  return v;
})();

/** Unit direction on the rail circle at angle t (radians). */
export function railDir(t: number): Vector3 {
  return START.clone().applyAxisAngle(POLE, t);
}
/** Direction of travel at angle t. */
export function railTangent(t: number): Vector3 {
  return new Vector3().crossVectors(POLE, railDir(t)).normalize();
}
/** Angle on the rail circle closest to a direction. */
export function railAngle(n: Vector3): number {
  const p = n.clone().projectOnPlane(POLE).normalize();
  const side = new Vector3().crossVectors(START, p).dot(POLE);
  return Math.atan2(side, START.dot(p));
}

const BED_LIFT = 0;

/** Surface distance (world units) from a direction to the track centerline. */
export function railDistance(n: Vector3): number {
  return Math.abs(Math.asin(Math.min(1, Math.max(-1, n.clone().normalize().dot(POLE))))) * 14;
}

export function buildRail(ctx: Ctx): void {
  const { b, ground } = ctx;
  const steps = 300;
  const line: Vector3[] = [];
  for (let i = 0; i <= steps; i++) line.push(railDir(i / steps * Math.PI * 2));
  ground.ribbon(line, 1.15, (i, j) => (i * 3 + j) % 4 ? '#a59f94' : '#938d83', { lift: BED_LIFT, strips: 3, style: { rough: 0.5, halo: 0.3, mottle: 1.6 } });
  // sleepers and rails
  const sleeperEvery = 0.34;
  const circumference = Math.PI * 2 * 14;
  const count = Math.round(circumference / sleeperEvery);
  for (let i = 0; i < count; i++) {
    const t = i / count * Math.PI * 2;
    const n = railDir(t);
    const origin = groundAt(n, BED_LIFT + 0.005);
    const k = b.kit(makeFrame(origin, railTangent(t)));
    k.s.box(0.82, 0.05, 0.12, 0, 0.02, 0, i % 5 ? '#6b5444' : '#5d4a3c', { jitter: 0.04 });
  }
  for (const side of [-0.28, 0.28]) {
    const rails: Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * Math.PI * 2;
      rails.push(railDir(t).clone().addScaledVector(new Vector3().crossVectors(railDir(t), railTangent(t)).normalize(), side / 14).normalize());
    }
    ground.ribbon(rails, 0.05, '#8d929e', { lift: BED_LIFT + 0.075, strips: 1, register: false });
  }

  // ---- level crossing south of the gate: barrier arms (raised), a warning post, the keeper's hut
  const crossT = railAngle(dir(-22, 1.5));
  const cn = railDir(crossT);
  const crossing = b.kit(makeFrame(groundAt(cn, 0), railTangent(crossT)));
  b.emitter('crossing', crossing.p(1.3, 1.15, 1.25), { reach: 14 });
  for (const s of [-1, 1]) {
    const post = crossing.down(s * 1.25, s * 0.9);
    post.s.box(0.16, 0.7, 0.16, 0, 0.35, 0, C.concreteDark, { jitter: 0 });
    post.c.box(0.16, 0.7, 0.16, 0, 0.35, 0);
    // raised arm, red and white stripes
    for (let i = 0; i < 6; i++) post.s.box(0.07, 0.3, 0.07, 0, 0.82 + i * 0.3, 0, i % 2 ? C.awningRed : C.awningWhite, { jitter: 0 });
  }
  const warn = crossing.down(1.3, 1.25);
  warn.s.cyl(0.04, 1.6, 0, 0, 0, C.awningWhite, { seg: 6 });
  warn.c.cyl(0.06, 1.6, 0, 0, 0, undefined, { seg: 6 });
  warn.s.box(0.5, 0.06, 0.02, 0, 1.45, 0.03, C.awningRed, { rot: [0, 0, 0.7], jitter: 0 });
  warn.s.box(0.5, 0.06, 0.02, 0, 1.45, 0.03, C.awningRed, { rot: [0, 0, -0.7], jitter: 0 });
  warn.d.ball(0.07, -0.12, 1.15, 0.04, C.red, { glow: GLOW.train, detail: 0, jitter: 0 });
  warn.d.ball(0.07, 0.12, 1.15, 0.04, C.red, { glow: GLOW.train, detail: 0, jitter: 0 });
  // the keeper's hut: limewashed brick on a plinth, a tiled hip roof with deep eaves,
  // windows on the track and the road, a door, a bench, a lamp and a stovepipe
  const crossFrame = makeFrame(groundAt(cn, 0), railTangent(crossT));
  const hut = b.on(crossFrame, -1.9, 1.8, Math.PI / 2);
  const HW = 0.55, HD = 0.5, HH = 1.15;
  hut.s.box(HW * 2 + 0.08, 0.16, HD * 2 + 0.08, 0, 0.06, 0, C.concreteDark, { jitter: 0.02 });
  hut.s.box(HW * 2, HH, HD * 2, 0, 0.14 + HH / 2, 0, C.limewash, { jitter: 0.015 });
  hut.s.box(HW * 2 + 0.01, 0.34, HD * 2 + 0.01, 0, 0.3, 0, '#7a9a88', { jitter: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) hut.s.box(0.06, HH, 0.06, sx * HW, 0.14 + HH / 2, sz * HD, C.redBrickDark, { jitter: 0.02 });
  const roofY = 0.14 + HH;
  hut.s.box(HW * 2 + 0.12, 0.06, HD * 2 + 0.12, 0, roofY + 0.03, 0, C.concrete, { jitter: 0 });
  hut.s.hip(HW * 2 + 0.55, 0.48, HD * 2 + 0.55, 0.25, 0, roofY + 0.06, 0, '#5d6268', { jitter: 0.02 });
  for (let i = 1; i < 4; i++) {
    const t = i / 4, w = (HW * 2 + 0.55) * (1 - t * 0.85), d = (HD * 2 + 0.55) * (1 - t * 0.85);
    hut.s.box(w + 0.02, 0.025, d + 0.02, 0, roofY + 0.06 + 0.48 * t - 0.01, 0, '#4a4e54', { jitter: 0 });
  }
  hut.s.box(0.12, 0.06, 0.28, 0, roofY + 0.56, 0, '#4a4e54', { jitter: 0 });
  // stovepipe through the roof with a little hat
  hut.s.cyl(0.04, 0.6, -0.3, roofY + 0.1, -0.2, '#4a4e54', { seg: 6 });
  hut.s.cone(0.08, 0.06, -0.3, roofY + 0.72, -0.2, '#4a4e54', { seg: 6 });
  // windows: one on the track side (+Z of the hut faces the rails), one toward the road
  const win = (k: typeof hut, x: number, z: number) => {
    k.d.box(0.42, 0.36, 0.02, x, 0.86, z, C.glassBlue, { glow: GLOW.windows, jitter: 0 });
    k.s.frame(0.48, 0.42, 0.04, 0.03, x, 0.86, z - 0.02, C.ironGreen);
    k.s.box(0.02, 0.36, 0.02, x, 0.86, z + 0.02, C.ironGreen, { jitter: 0 });
    k.s.box(0.54, 0.04, 0.08, x, 0.63, z + 0.02, C.concrete, { jitter: 0 });
  };
  win(hut, 0.1, HD + 0.01);
  win(hut.at(HW + 0.01, 0, 0, Math.PI / 2), -0.1, 0);
  // the door on the far side, a crossing bell above it
  const back = hut.at(0, 0, -HD - 0.01, Math.PI);
  back.s.box(0.42, 0.86, 0.03, 0.1, 0.57, 0.01, C.doorGreen, { jitter: 0 });
  back.s.frame(0.48, 0.92, 0.04, 0.03, 0.1, 0.57, -0.01, shade(C.doorGreen, -0.2));
  back.s.ball(0.025, -0.05, 0.6, 0.04, C.brass, { detail: 0, jitter: 0 });
  sign(hut, '道口', 0.36, 0.16, -0.25, 1.08, HD + 0.015, { bg: C.limewash, fg: '#b63a30', font: 'hei', weight: 800 });
  const bellSide = hut.at(-HW - 0.01, 0, 0, -Math.PI / 2);
  bellSide.s.box(0.06, 0.04, 0.12, 0, 1.12, 0.06, C.coal, { jitter: 0 });
  bellSide.s.cyl(0.08, 0.06, 0, 1.0, 0.14, C.awningRed, { seg: 10, rTop: 0.06, rot: [Math.PI, 0, 0] });
  // lamp on a bracket over the track window
  hut.s.rod(0.42, 1.18, HD, 0.42, 1.18, HD + 0.28, 0.012, C.coal, { seg: 3 });
  hut.s.cone(0.1, 0.06, 0.42, 1.12, HD + 0.28, C.ironGreen, { seg: 8 });
  hut.d.ball(0.045, 0.42, 1.09, HD + 0.28, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  addHalo(hut.p(0.42, 1.09, HD + 0.28), 0.55, GLOW.lamps);
  // bench by the wall with a thermos, a broom
  hut.s.box(0.7, 0.04, 0.22, -0.1, 0.3, HD + 0.2, C.woodLight, { jitter: 0.02 });
  for (const x of [-0.38, 0.18]) hut.s.box(0.04, 0.3, 0.18, x, 0.15, HD + 0.2, C.woodDark, { jitter: 0 });
  hut.s.cyl(0.04, 0.22, -0.3, 0.32, HD + 0.2, C.thermosRed, { seg: 8 });
  hut.s.rod(HW + 0.06, 0, -HD + 0.2, HW + 0.02, 0.85, -HD + 0.28, 0.012, '#c9a46a', { seg: 3 });
  hut.s.cone(0.07, 0.2, HW + 0.06, 0.0, -HD + 0.2, '#d8b56a', { seg: 6 });
  hut.c.box(HW * 2 + 0.1, roofY + 0.5, HD * 2 + 0.1, 0, (roofY + 0.5) / 2, 0);
  hut.c.box(0.75, 0.34, 0.26, -0.1, 0.17, HD + 0.2);
  // the hand winch that lowers the arms: a geared box with a crank wheel and cables
  const winch = crossing.down(-1.6, -0.75, Math.PI / 2);
  winch.s.box(0.26, 0.5, 0.2, 0, 0.25, 0, '#4f6a7a', { jitter: 0.02 });
  winch.s.cyl(0.16, 0.03, 0.15, 0.48, 0, C.awningRed, { rot: [0, 0, Math.PI / 2], seg: 12, jitter: 0 });
  winch.s.rod(0.17, 0.48, 0.0, 0.17, 0.62, 0.0, 0.012, C.coal, { seg: 3 });
  winch.s.rod(0.17, 0.62, 0.0, 0.26, 0.62, 0.0, 0.014, C.woodDark, { seg: 3 });
  winch.c.box(0.3, 0.55, 0.24, 0, 0.27, 0);
  for (const s of [-1, 1]) {
    // pivot and counterweight on each barrier post
    const post = crossing.down(s * 1.25, s * 0.9);
    post.s.cyl(0.06, 0.12, 0.09, 0.75, 0, C.coal, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
    post.s.box(0.16, 0.28, 0.2, 0.0, 0.62, -0.18, '#4a4e54', { jitter: 0 });
  }
  // the winch's cable runs to the near arm only (the far arm is linked under the road)
  crossing.s.cable(-1.6, 0.6, -0.75, -1.25, 0.75, -0.9, 0.03, 0.006, C.coal, 3);
  ground.clear(cn, 2.0);

  // ---- the train
  const root = new Group();
  root.name = 'Train';
  ctx.group.add(root);
  const CAR = 1.55, GAP = 0.12;
  const cars: Group[] = [];
  const identity = makeFrame(new Vector3(0, 14, 0), new Vector3(0, 0, 1));
  for (let i = 0; i < 6; i++) {
    const part = new Part(ctx, root, identity, new Vector3(), 60 + i);
    const k = part.kit;
    const loco = i === 0;
    const body = loco ? '#2f5f45' : C.trainGreen;
    // body along local Z (direction of travel = +Z)
    k.s.box(0.7, 0.62, CAR, 0, 0.62, 0, body, { jitter: 0 });
    k.s.box(0.72, 0.07, CAR + 0.01, 0, 0.5, 0, C.trainYellow, { jitter: 0 });
    k.s.box(0.62, 0.1, CAR - 0.05, 0, 0.98, 0, '#9aa1a8', { jitter: 0 });
    k.s.box(0.4, 0.06, CAR - 0.2, 0, 1.05, 0, shade('#9aa1a8', -0.1), { jitter: 0 });
    k.s.box(0.6, 0.12, CAR - 0.2, 0, 0.26, 0, C.coalBlack, { jitter: 0 });
    for (const z of [-CAR / 2 + 0.3, CAR / 2 - 0.3]) for (const s of [-1, 1]) k.s.cyl(0.11, 0.08, s * 0.3, 0.17, z, C.coal, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
    if (loco) {
      k.s.box(0.66, 0.3, 0.3, 0, 0.82, CAR / 2 - 0.1, '#b33b31', { jitter: 0 });
      k.d.box(0.5, 0.18, 0.02, 0, 0.82, CAR / 2 + 0.06, C.glassBlue, { glow: GLOW.train, jitter: 0 });
      k.d.ball(0.06, 0, 0.55, CAR / 2 + 0.03, '#fff3c4', { glow: GLOW.train, detail: 0, jitter: 0 });
    } else {
      for (let w = 0; w < 5; w++) for (const s of [-1, 1]) k.d.box(0.012, 0.2, 0.2, s * 0.355, 0.75, -CAR / 2 + 0.22 + w * 0.28, '#cfe6ef', { glow: GLOW.train, jitter: 0 });
    }
    part.mount();
    cars.push(part.group);
  }
  const up = new Vector3(), fwd = new Vector3(), pos = new Vector3(), q = new Quaternion();
  b.onUpdate(time => {
    const head = (time / TRAIN_LAP_SECONDS) * Math.PI * 2 + 1.2;
    cars.forEach((car, i) => {
      const t = head - i * (CAR + GAP) / 14;
      up.copy(railDir(t));
      fwd.copy(railTangent(t));
      pos.copy(up).multiplyScalar(terrainHeight(up) + BED_LIFT + 0.03);
      q.copy(sphereOrientation(up, fwd));
      car.position.copy(pos);
      car.quaternion.copy(q);
    });
    trainHead.copy(cars[0].position);
  });
  const trainHead = new Vector3();
  b.paths.train = [trainHead];
}
