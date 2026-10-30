import { Sphere, Vector3 } from 'three';
import type { CharacterPose, Gesture } from '../contracts';
import * as P from './parts';
import { Pose, Rig, SkinBuilder, type Bone, type Place, type Raw } from './skin';
import { INK } from './humanoid';
import type { CharacterMaterials } from './materials';
import { Random, clamp, damp, smoothstep, TAU } from './animator';
import { addModelDog } from './modelDog';

/** Da Huang: a yellow-tan Chinese village dog (中华田园犬), about knee high.
 * Pointed upright ears, a cream muzzle/chest/paws, a tail curled over the back
 * and a tongue that hangs out while he pants in the afternoon heat. */

const FUR = '#d5a04d', FUR_DARK = '#b9833a', CREAM = '#f6e7c7', PINK = '#e58f89', NOSE = '#3b2c26', TONGUE = '#e77f7d';

const STAND = { chest: 0.215, pelvis: 0.195 };

export interface DogBuild { rig: Rig; meshes: ReturnType<SkinBuilder['build']>; height: number; model?: boolean; attachments: Record<string, { bone: Bone; at: [number, number, number] }> }

export function buildDog(materials: CharacterMaterials): DogBuild {
  const rig = new Rig();
  const skin = new SkinBuilder(rig);
  const part = (bone: string | Bone, raw: Raw, color: string, place?: Place) => skin.add('body', typeof bone === 'string' ? rig.bone(bone) : bone, raw, color, place);
  const ink = (bone: string | Bone, raw: Raw, place?: Place) => skin.add('ink', typeof bone === 'string' ? rig.bone(bone) : bone, raw, INK, place);

  const root = rig.add('root', null, [0, 0, 0], 'YXZ');
  const body = rig.add('body', root, [0, 0, 0], 'YXZ');
  const pelvis = rig.add('pelvis', body, [0, STAND.pelvis, -0.105], 'YXZ');
  const chest = rig.add('chest', body, [0, STAND.chest, 0.095], 'YXZ');
  const head = rig.add('head', chest, [0, 0.085, 0.105], 'YXZ');
  rig.add('earL', head, [0.062, 0.085, -0.005], 'XZY');
  rig.add('earR', head, [-0.062, 0.085, -0.005], 'XZY');
  rig.add('eyeL', head, [0.052, 0.055, 0.112], 'XZY');
  rig.add('eyeR', head, [-0.052, 0.055, 0.112], 'XZY');
  rig.add('mouth', head, [0, -0.014, 0.145], 'XZY');
  const tongue = rig.add('tongue', head, [0, -0.03, 0.128], 'XZY');
  const tail = [rig.add('tail1', pelvis, [0, 0.045, -0.085], 'XZY')];
  for (let i = 2; i <= 5; i++) tail.push(rig.add(`tail${i}`, tail[tail.length - 1], [0, 0.072, 0], 'XZY'));
  for (const [name, parent, x] of [['FL', chest, 0.058], ['FR', chest, -0.058], ['BL', pelvis, 0.062], ['BR', pelvis, -0.062]] as const) {
    const upper = rig.add(`leg${name}`, parent, [x, -0.02, name[0] === 'F' ? 0.015 : 0.0], 'XZY');
    const lower = rig.add(`shin${name}`, upper, [0, -0.085, 0], 'XZY');
    rig.add(`paw${name}`, lower, [0, -0.075, 0], 'XZY');
  }

  // body: leaner and a little longer than the cat, cream belly and chest
  part(body, P.ellipsoid(0.09, 0.084, 0.195, 12, 8), FUR, { at: [0, 0.19, 0.0] });
  part(body, P.ellipsoid(0.062, 0.042, 0.135, 10, 7), CREAM, { at: [0, 0.145, 0.0] });
  part(chest, P.ellipsoid(0.095, 0.09, 0.085, 10, 7), FUR);
  part(chest, P.ellipsoid(0.055, 0.062, 0.038, 9, 7), CREAM, { at: [0, -0.005, 0.064] });
  part(chest, P.ellipsoid(0.055, 0.055, 0.06, 9, 7), FUR, { at: [0, 0.055, 0.055], rot: [0.4, 0, 0] });
  part(pelvis, P.ellipsoid(0.092, 0.086, 0.09, 10, 7), FUR);
  part(pelvis, P.ellipsoid(0.045, 0.03, 0.05, 8, 5), CREAM, { at: [0, -0.02, -0.06] });

  // head: broad skull, cream muzzle and jaw, dark nose
  part(head, P.ellipsoid(0.105, 0.095, 0.095, 14, 9), FUR, { at: [0, 0.045, 0.03] });
  part(head, P.ellipsoid(0.05, 0.038, 0.048, 10, 7), CREAM, { at: [0, 0.008, 0.105] });
  part(head, P.ellipsoid(0.055, 0.028, 0.05, 10, 7), CREAM, { at: [0, -0.022, 0.098] });
  part(head, P.ellipsoid(0.019, 0.014, 0.013, 7, 5), NOSE, { at: [0, 0.026, 0.148] });
  for (const sign of [1, -1]) {
    const ear = sign > 0 ? 'earL' : 'earR';
    part(ear, P.lathe([{ r: 0, y: 0.115 }, { r: 0.045, y: 0.018 }, { r: 0.051, y: -0.026 }, { r: 0, y: -0.026 }], 6), FUR, { scale: [1, 1, 0.58] });
    part(ear, P.lathe([{ r: 0, y: 0.084 }, { r: 0.031, y: 0.014 }, { r: 0.033, y: -0.012 }, { r: 0, y: -0.012 }], 6), PINK, { at: [0, 0, 0.015], scale: [1, 1, 0.42] });
    ink(sign > 0 ? 'eyeL' : 'eyeR', P.ellipsoid(0.017, 0.024, 0.012, 8, 5), { rot: [0, sign * 0.5, 0] });
    part(head, P.ellipsoid(0.031, 0.02, 0.03, 7, 5), FUR, { at: [sign * 0.085, -0.012, 0.06] });
    part(head, P.ellipsoid(0.014, 0.026, 0.014, 6, 4), FUR_DARK, { at: [sign * 0.036, 0.108, 0.062], rot: [-0.4, 0, sign * 0.25] });
  }
  ink('mouth', P.halfDisc(8), { scale: [0.021, 0.015, 1] });
  // the panting tongue, hanging out under the muzzle
  part(tongue, P.ellipsoid(0.022, 0.011, 0.045, 8, 5), TONGUE, { at: [0, -0.004, 0.032], rot: [0.12, 0, 0] });
  part(tongue, P.ellipsoid(0.013, 0.008, 0.02, 6, 4), PINK, { at: [0, -0.008, 0.06] });

  // tail: fur with a cream tip, carried in a curl over the back
  tail.forEach((bone, i) => {
    part(bone, P.limb(0.024 - i * 0.002, 0.022 - i * 0.002, 0.072, 8, 2), i === tail.length - 1 ? CREAM : i % 2 ? FUR_DARK : FUR, { rot: [Math.PI, 0, 0] });
    if (i === tail.length - 1) part(bone, P.ellipsoid(0.018, 0.018, 0.018, 7, 5), CREAM, { at: [0, 0.074, 0] });
  });

  // slightly longer legs than the cat, with cream socks and paws
  for (const name of ['FL', 'FR', 'BL', 'BR']) {
    part(`leg${name}`, P.limb(0.038, 0.03, 0.085, 8, 2), FUR);
    part(`shin${name}`, P.limb(0.031, 0.025, 0.075, 8, 2), FUR);
    part(`shin${name}`, P.band(0.03, 0.025, 8), CREAM, { at: [0, -0.058, 0] });
    part(`paw${name}`, P.ellipsoid(0.032, 0.021, 0.045, 9, 6), CREAM, { at: [0, -0.002, 0.014] });
  }

  const bounds = new Sphere(new Vector3(0, 0.24, 0), 0.56);
  const modelSkin = new SkinBuilder(rig);
  const model = addModelDog(rig, modelSkin);
  const meshes = model
    ? modelSkin.build({ body: materials.body }, bounds)
    : skin.build({ body: materials.body, ink: materials.ink }, bounds);
  return {
    rig, meshes, height: 0.5, model,
    attachments: {
      head: { bone: head, at: [0, 0.05, 0.03] },
      hand: { bone: rig.bone('pawFR'), at: [0, 0, 0.02] },
    },
  };
}

const LAYERS: Exclude<Gesture, 'none'>[] = ['wave', 'cheer', 'talk', 'nod', 'shrug', 'work', 'sit', 'lean'];

export class DogAnimator {
  private readonly ix: Record<string, number>;
  private readonly base: Pose;
  private readonly final: Pose;
  private readonly scratch: Pose;
  private readonly random = new Random(0.53);
  private t = 0;
  private phase = 0;
  private move = 0;
  private mood = 0.4;
  private w: Record<string, number> = {};
  private sitW = 0;
  private blinkAt = 1.8;
  private blinkT = -1;
  private earTwitchAt = 3.2;
  private earTwitchT = -1;
  private earSide = 1;
  private lookYaw = 0;
  private lookPitch = 0;
  private lookW = 0;
  private glanceAt = 2;
  private glanceYaw = 0;
  private mouth = 0;
  private pant = 0;
  private wag = 0;

  constructor(private readonly build: DogBuild) {
    this.ix = build.rig.ix;
    this.base = build.rig.makePose();
    this.final = build.rig.makePose();
    this.scratch = build.rig.makePose();
    for (const name of LAYERS) this.w[name] = 0;
  }

  update(input: CharacterPose, look: Vector3 | null): void {
    const dt = clamp(input.dt, 0, 0.1);
    this.t += dt;
    const t = this.t, ix = this.ix, B = this.base.reset();
    this.move = damp(this.move, clamp(input.moving, 0, 1.4), 9, dt);
    const m = this.move;
    const walkW = smoothstep(0.04, 0.3, m);
    this.phase += dt * TAU * (1.0 + 2.1 * clamp(m, 0, 1.4));
    this.mood = damp(this.mood, clamp(input.mood ?? 0.4, -1, 1), 3, dt);
    const mood = this.mood;
    const want = input.gesture ?? 'none';
    let sum = 0;
    for (const name of LAYERS) {
      const target = name === want || (name === 'talk' && input.talking && want === 'none') ? 1 : 0;
      this.w[name] = damp(this.w[name], target, target ? 7 : 5, dt);
      sum += this.w[name];
    }
    const norm = sum > 1 ? 1 / sum : 1;
    this.sitW = this.w.sit * norm;

    // idle: breath, a curled tail that wags even at rest
    const breath = Math.sin(t * 2.6);
    B.scale(ix.body, 1 + 0.01 * breath, 1 + 0.016 * breath, 1);
    const idleW = 1 - walkW;
    this.wag = damp(this.wag, 0.2 + 0.55 * this.w.cheer + 0.16 * this.w.work + 0.12 * clamp(mood, 0, 1), 4, dt);
    const wagSpeed = 3.0 + 6.5 * this.w.cheer + 1.2 * m;
    const sw = Math.sin(t * wagSpeed) * this.wag;
    B.rot(ix.tail1, -0.55, 0, 0.16 * sw);
    B.rot(ix.tail2, 0.5, 0, 0.24 * sw);
    B.rot(ix.tail3, 0.7, 0, 0.3 * sw);
    B.rot(ix.tail4, 0.8, 0, 0.34 * sw);
    B.rot(ix.tail5, 0.8, 0, 0.38 * sw);
    B.addRot(ix.chest, 0.03 * breath * idleW, 0, 0);

    // trot: diagonal pairs, a light spine wiggle and a counter-bobbing head
    if (walkW > 0.002) {
      const A = 0.6 * (0.4 + 0.6 * Math.min(1, m)) * walkW;
      for (const [name, off] of [['FL', 0], ['BR', 0.0], ['FR', Math.PI], ['BL', Math.PI]] as const) {
        const phi = this.phase + off + (name[0] === 'B' ? 0.32 : 0);
        const s = A * Math.sin(phi);
        const flex = (0.35 + 0.7 * Math.max(0, Math.cos(phi))) * walkW;
        B.addRot(ix[`leg${name}`], -s, 0, 0);
        B.addRot(ix[`shin${name}`], flex * (name[0] === 'B' ? 0.8 : 0.6), 0, 0);
        B.addRot(ix[`paw${name}`], (s - flex * 0.5) * 0.5, 0, 0);
      }
      B.addRot(ix.chest, 0, 0.1 * walkW * Math.sin(this.phase), 0.04 * walkW * Math.sin(this.phase));
      B.addRot(ix.pelvis, 0, -0.1 * walkW * Math.sin(this.phase), -0.04 * walkW * Math.sin(this.phase));
      B.addPos(ix.body, 0, 0.009 * walkW * Math.cos(this.phase * 2), 0);
      B.addRot(ix.head, 0.025 * walkW * Math.cos(this.phase * 2), -0.1 * walkW * Math.sin(this.phase), 0);
      B.addRot(ix.tail1, 0.18 * walkW, 0, 0.25 * walkW * Math.sin(this.phase - 1));
    }

    // gesture layers
    const F = this.final.copy(B);
    for (const name of LAYERS) {
      const weight = this.w[name] * norm;
      if (weight < 0.002) continue;
      this.scratch.copy(B);
      this.layer(this.scratch, name, t);
      F.blendDelta(this.scratch, B, weight);
    }

    // head & eyes
    this.updateLook(look, dt);
    F.addRot(ix.head, this.lookPitch * 0.8, this.lookYaw * 0.8, 0);
    F.addRot(ix.chest, 0, this.lookYaw * 0.15, 0);
    // ears: perked and flicking, lowered when glum
    if (this.earTwitchT < 0 && t > this.earTwitchAt) { this.earTwitchT = 0; this.earSide = this.random.next() < 0.5 ? 1 : -1; }
    let twitch = 0;
    if (this.earTwitchT >= 0) {
      this.earTwitchT += dt;
      twitch = Math.sin(clamp(this.earTwitchT / 0.26) * Math.PI * 3) * (1 - clamp(this.earTwitchT / 0.26)) * 0.45;
      if (this.earTwitchT > 0.26) { this.earTwitchT = -1; this.earTwitchAt = t + this.random.range(2.2, 6.5); }
    }
    const flattened = clamp(-mood, 0, 1) * 0.55;
    F.rot(ix.earL, -0.04 - 0.08 * clamp(mood, 0, 1), 0, -0.16 + flattened + (this.earSide > 0 ? twitch : 0));
    F.rot(ix.earR, -0.04 - 0.08 * clamp(mood, 0, 1), 0, 0.16 - flattened + (this.earSide < 0 ? twitch : 0));
    // blink
    if (this.blinkT < 0 && t > this.blinkAt) this.blinkT = 0;
    let lid = 0;
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      lid = Math.sin(clamp(this.blinkT / 0.15) * Math.PI);
      if (this.blinkT > 0.15) { this.blinkT = -1; this.blinkAt = t + this.random.range(1.7, 5.2); }
    }
    const sleepy = 0.3 * this.sitW * (0.5 + 0.5 * Math.sin(t * 0.4));
    const eye = clamp(1 - 0.92 * lid - sleepy, 0.06, 1);
    F.scale(ix.eyeL, 1, eye, 1); F.scale(ix.eyeR, 1, eye, 1);

    // mouth & tongue: panting, with the tongue lolling out
    const talking = !!input.talking || want === 'talk';
    const talkOpen = talking ? 0.45 + 0.45 * Math.sin(t * 9 + Math.sin(t * 3)) : 0;
    const pant = 0.5 + 0.5 * Math.sin(t * 8.5);
    this.pant = damp(this.pant, (1 - 0.55 * this.sitW) * (0.5 + 0.5 * pant), 7, dt);
    this.mouth = damp(this.mouth, Math.max(talkOpen, this.pant * 0.5), 16, dt);
    F.scale(ix.mouth, 1 + 0.18 * this.mouth, 0.7 + 1.1 * this.mouth, 1);
    F.scale(ix.tongue, 0.85 + 0.25 * this.pant, 0.65 + 0.5 * this.pant, 0.8 + 0.35 * this.pant);
    F.rot(ix.tongue, 0.08 + 0.14 * this.pant + this.w.work * 0.55, 0, 0.05 * Math.sin(t * 3.1));

    // ground contact: lowest paw sits on the floor
    this.build.rig.apply(F);
    let lowest = Infinity;
    for (const name of ['pawFL', 'pawFR', 'pawBL', 'pawBR']) {
      const w = this.build.rig.bones[ix[name]].world.elements;
      lowest = Math.min(lowest, w[13] - 0.022 * w[5]);
    }
    const hip = this.build.rig.bones[ix.pelvis].world.elements;
    lowest = Math.min(lowest, hip[13] - 0.09 * hip[5] - 0.005);
    const shift = clamp(-lowest, -0.1, 0.1);
    if (Math.abs(shift) > 1e-5) { F.addPos(ix.body, 0, shift, 0); this.build.rig.apply(F); }
  }

  private layer(g: Pose, name: Exclude<Gesture, 'none'>, t: number): void {
    const ix = this.ix;
    switch (name) {
      case 'sit': {
        const k = this.build.model ? 0.45 : 1;
        g.rot(ix.body, -0.85 * k, 0, 0);
        g.rot(ix.chest, 0.05, 0, 0);
        g.rot(ix.head, 0.78 * k, 0, 0);
        g.rot(ix.pelvis, 0.75 * k, 0, 0);
        for (const side of ['FL', 'FR']) {
          g.rot(ix[`leg${side}`], 0.8 * k, 0, side === 'FL' ? 0.05 : -0.05);
          g.rot(ix[`shin${side}`], 0.0, 0, 0);
          g.rot(ix[`paw${side}`], 0.05, 0, 0);
        }
        for (const side of ['BL', 'BR']) {
          const sign = side === 'BL' ? 1 : -1;
          g.rot(ix[`leg${side}`], -1.45 * k, 0, sign * 0.3 * k);
          g.rot(ix[`shin${side}`], 2.35 * k, 0, 0);
          g.rot(ix[`paw${side}`], -0.9 * k, 0, 0);
        }
        g.addRot(ix.tail1, -0.35, 0, 0.2);
        g.addRot(ix.tail2, 0.05, 0, 0.35);
        g.addRot(ix.tail3, 0.1, 0, 0.35);
        g.addRot(ix.tail4, 0.1, 0, 0.3);
        g.addRot(ix.tail5, 0.05, 0, 0.25);
        break;
      }
      case 'wave': {
        g.rot(ix.legFR, -1.6, 0, -0.35);
        g.rot(ix.shinFR, 0.85 + 0.55 * Math.sin(t * 10), 0, 0);
        g.rot(ix.pawFR, 0.2, 0, 0.25 * Math.sin(t * 10));
        g.addRot(ix.head, 0, 0.08, -0.12);
        g.addRot(ix.chest, -0.14, 0, 0);
        g.addPos(ix.chest, 0, 0.02, 0);
        g.addRot(ix.tail1, 0, 0, 0.3 * Math.sin(t * 12));
        break;
      }
      case 'cheer': {
        if (this.build.model) {
          g.addRot(ix.head, 0.04 * Math.sin(t * 4), 0.14 * Math.sin(t * 2), 0);
          g.addRot(ix.tail1, 0, 0, 0.3 * Math.sin(t * 10));
          break;
        }
        const hop = Math.abs(Math.sin(t * 7.5));
        g.addPos(ix.body, 0, 0.1 * hop, 0);
        g.rot(ix.legFL, -1.75, 0, 0.5); g.rot(ix.legFR, -1.75, 0, -0.5);
        g.rot(ix.shinFL, 0.5, 0, 0); g.rot(ix.shinFR, 0.5, 0, 0);
        g.addRot(ix.chest, -0.32 + 0.1 * hop, 0, 0);
        g.addRot(ix.head, -0.16 + 0.06 * hop, 0, 0.06 * Math.sin(t * 7.5));
        for (const side of ['BL', 'BR']) { g.addRot(ix[`leg${side}`], 0.3 * hop, 0, 0); g.addRot(ix[`shin${side}`], 0.5 * hop, 0, 0); }
        for (const [name, amount] of [['tail1', 0.2], ['tail2', 0.3], ['tail3', 0.38], ['tail4', 0.42], ['tail5', 0.46]] as const) g.addRot(ix[name], 0, 0, amount * Math.sin(t * 15));
        break;
      }
      case 'talk': {
        g.addRot(ix.head, 0.06 * Math.sin(t * 7), 0.06 * Math.sin(t * 2), 0.06 * Math.sin(t * 3));
        break;
      }
      case 'nod': g.addRot(ix.head, 0.4 * Math.max(0, Math.sin(t * 10)), 0, 0); break;
      case 'shrug': {
        g.addRot(ix.head, 0.12, 0, 0.35);
        g.addRot(ix.chest, 0.08, 0, 0);
        break;
      }
      case 'work': {
        if (this.build.model) {
          g.addRot(ix.head, 0.2 + 0.05 * Math.sin(t * 5.2), 0.1 * Math.sin(t * 1.6), 0);
          break;
        }
        // nose to the ground, sniffing: tail still wags slowly
        g.addPos(ix.body, 0, -0.035, 0.025);
        g.rot(ix.chest, 0.36, 0, 0);
        g.rot(ix.head, 0.5 + 0.07 * Math.sin(t * 5.2), 0.12 * Math.sin(t * 1.6), 0);
        for (const side of ['FL', 'FR']) {
          g.addRot(ix[`leg${side}`], 0.18, 0, 0);
          g.addRot(ix[`shin${side}`], 0.2, 0, 0);
        }
        g.rot(ix.tongue, -0.25, 0, 0);
        break;
      }
      case 'lean': {
        // a long stretch: front down and forward, rump up
        const s = 0.5 + 0.5 * Math.sin(t * 0.8);
        g.rot(ix.chest, 0.45 + 0.05 * s, 0, 0);
        g.addPos(ix.chest, 0, -0.07, 0.04);
        g.rot(ix.legFL, -0.9, 0, 0); g.rot(ix.legFR, -0.9, 0, 0);
        g.rot(ix.head, -0.3, 0, 0);
        g.addRot(ix.pelvis, -0.1, 0, 0);
        g.addPos(ix.pelvis, 0, 0.01, 0);
        break;
      }
    }
  }

  private updateLook(look: Vector3 | null, dt: number): void {
    let wantLook = 0, yaw = 0, pitch = 0;
    if (look) {
      const dx = look.x, dy = look.y - 0.32, dz = look.z;
      const horizontal = Math.hypot(dx, dz);
      if (horizontal > 0.05) {
        const a = Math.atan2(dx, dz);
        yaw = clamp(a, -1.1, 1.1);
        pitch = clamp(-Math.atan2(dy, horizontal), -0.6, 0.5);
        wantLook = 1 - smoothstep(1.5, 2.2, Math.abs(a));
      }
    }
    this.lookW = damp(this.lookW, wantLook, 6, dt);
    if (this.t > this.glanceAt) {
      this.glanceYaw = this.random.next() < 0.3 ? 0 : this.random.range(-0.6, 0.6);
      this.glanceAt = this.t + this.random.range(1.5, 4.5);
    }
    const idleLook = (1 - this.lookW) * (1 - this.move);
    this.lookYaw = damp(this.lookYaw, this.lookW * yaw + idleLook * this.glanceYaw, 8, dt);
    this.lookPitch = damp(this.lookPitch, this.lookW * pitch, 8, dt);
  }
}
