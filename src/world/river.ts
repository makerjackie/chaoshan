import { Vector3 } from 'three';
import { dir } from '../chapter/data';
import type { Ctx } from './context';
import { frameRoot, Part } from './context';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { reeds, rock, roundTree } from './foliage';
import { RIVER, RIVER_HALF_WIDTH, riverDistance } from './terrain';
import { groundAt, walk } from './layout';
import { makeFrame } from './frame';
import { sphereTangent } from '../sphere';
import { scatterDisc } from './scatter';

/** The shallow river through the southern fields: a stone slab bridge on the way
 * out of the compound gate, stepping stones, reeds along both banks (Xiaobo's toy
 * car is stuck in them), willows, and a little fishing spot. */

function willow(k: ReturnType<Ctx['b']['kit']>, r: () => number, s = 1): void {
  // a leaning trunk, a rounded crown, and long thin hanging strands all around
  k.s.taper(0, -0.05, 0, 0.2 * s, 1.6 * s, 0.05, 0.17 * s, 0.09 * s, '#6e5644', { seg: 6 });
  k.f.ball(0.62 * s, 0.2 * s, 1.95 * s, 0.05, '#7fb259', { sway: 1, swayHeight: 2.4 * s, detail: 1, scale: [1.15, 0.6, 1.15] });
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + r() * 0.25, d = (0.45 + r() * 0.3) * s;
    const x = 0.2 * s + Math.cos(a) * d, z = 0.05 + Math.sin(a) * d;
    const len = (0.7 + r() * 0.5) * s;
    k.f.box(0.035 * s, len, 0.02, x, 1.9 * s - len / 2, z, i % 3 ? '#9ccb6a' : '#86b85c', { rot: [0, -a, 0], sway: 1.4, swayHeight: 2.0 * s });
  }
  k.c.cyl(0.17 * s, 1.5 * s, 0, 0, 0, undefined, { seg: 6 });
}

export function buildRiver(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;

  // ---- reeds along both banks and willows a little back
  const dirs = RIVER.map(([a, o]) => dir(a, o));
  for (let i = 0; i + 1 < dirs.length; i++) {
    const a = dirs[i], c = dirs[i + 1];
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const n = a.clone().lerp(c, (s + r()) / steps).normalize();
      const t = sphereTangent(n, c.clone().sub(a));
      const side = new Vector3().crossVectors(n, t).normalize();
      for (const sgn of [-1, 1]) {
        if (r() < 0.35) continue;
        const p = walk(n, side.clone().multiplyScalar(sgn), RIVER_HALF_WIDTH + 0.1 + r() * 0.5);
        if (!ground.isClear(p, 0.1)) continue;
        reeds(b.kit(b.placeAt(p, r() * 6)), r, 7);
      }
      if (r() < 0.22) {
        const sgn = r() < 0.5 ? -1 : 1;
        const p = walk(n, side.clone().multiplyScalar(sgn), RIVER_HALF_WIDTH + 1.6 + r() * 0.8);
        if (ground.isClear(p, 0.5)) willow(b.kit(b.placeAt(p, r() * 6)), r, 0.95 + r() * 0.3);
      }
    }
  }

  // ---- the stone slab bridge on the way south from the compound gate
  const bridgeCenter = dir(-39.2, 3.6);
  const across = sphereTangent(bridgeCenter, dir(-30, 3.0).sub(bridgeCenter));
  const bf = makeFrame(groundAt(bridgeCenter, 0), across);
  const bk = b.kit(bf);
  const span = 3.6, width = 1.1, deck = 0.36;
  for (let i = 0; i < 6; i++) {
    const z = -span / 2 + span * (i + 0.5) / 6;
    const g = groundAt(walk(bridgeCenter, across, z), 0).length() - bf.origin.length();
    const top = Math.max(deck, g + 0.12);
    bk.s.box(width, 0.14, span / 6 + 0.01, 0, top - 0.07, z, i % 2 ? C.concrete : shade(C.concrete, -0.05), { jitter: 0.02 });
    bk.c.box(width, 0.14, span / 6 + 0.01, 0, top - 0.07, z);
    if (i > 0 && i < 5) bk.s.box(width * 0.8, Math.max(0.1, top - 0.1), 0.25, 0, (top - 0.1) / 2 - 0.4, z, C.concreteDark, { jitter: 0.02 });
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) bk.s.box(0.09, 0.42, 0.09, s * (width / 2 - 0.04), deck + 0.2, -span / 2 + 0.3 + i * (span - 0.6) / 4, C.concrete, { jitter: 0 });
    bk.s.box(0.08, 0.06, span - 0.5, s * (width / 2 - 0.04), deck + 0.42, 0, C.concrete, { jitter: 0 });
    bk.c.box(0.12, 0.5, span - 0.5, s * (width / 2 - 0.04), deck + 0.25, 0);
    // ramps on both banks
    bk.s.wedge(width, deck, 0.7, 0, -0.02, s * (span / 2 + 0.33), C.concrete, { rot: [0, s > 0 ? Math.PI : 0, 0] });
    bk.c.wedge(width, deck, 0.7, 0, -0.02, s * (span / 2 + 0.33), undefined, { rot: [0, s > 0 ? Math.PI : 0, 0] });
  }
  ground.clear(bridgeCenter, 2.6);

  // ---- stepping stones further east
  const stones = dir(-41.5, 30);
  const st = sphereTangent(stones, dir(-34, 30).sub(stones));
  for (let i = -2; i <= 2; i++) {
    const p = walk(stones, st, i * 0.48);
    const k = b.kit(b.placeAt(p, r() * 6));
    k.s.cyl(0.24, 0.5, 0, -0.32, 0, shade(C.rock, (i % 2) * 0.05), { seg: 7, rTop: 0.2 });
    k.c.cyl(0.24, 0.5, 0, -0.32, 0, undefined, { seg: 7, rTop: 0.2 });
  }

  // ---- xiaobo's spot and the toy car stuck in the reeds
  const carDir = dir(-35.6, 44);
  const carFrame = makeFrame(groundAt(carDir, 0), sphereTangent(carDir, dir(-30, 40).sub(carDir)));
  const root = frameRoot(ctx, carFrame);
  const car = new Part(ctx, root, carFrame, new Vector3(), 51);
  const ck = car.kit.at(0, 0.02, 0, 0.6, 0.1, 0.25);
  ck.s.box(0.16, 0.05, 0.3, 0, 0.06, 0, '#2f6fd1', { jitter: 0 });
  ck.s.box(0.12, 0.05, 0.14, 0, 0.11, -0.02, '#f2f2f2', { jitter: 0 });
  ck.s.box(0.2, 0.012, 0.06, 0, 0.12, -0.14, '#e0524a', { jitter: 0 });
  for (const [x, z] of [[-0.09, 0.1], [0.09, 0.1], [-0.09, -0.1], [0.09, -0.1]]) ck.s.cyl(0.04, 0.03, x, 0.04, z, C.coal, { rot: [0, 0, Math.PI / 2], seg: 8, jitter: 0 });
  ck.d.ball(0.05, 0, 0.18, 0, '#f0d48a', { glow: GLOW.hint, detail: 0, jitter: 0 });
  car.mount();
  b.spots.car = { position: groundAt(carDir, 0), normal: carDir.clone(), forward: carFrame.forward.clone() };
  b.onEvent('car:found', () => { car.group.visible = false; });
  reeds(b.kit(b.placeAt(dir(-35.3, 43.4), 0.3)), r, 9);
  reeds(b.kit(b.placeAt(dir(-35.9, 44.8), 1.2)), r, 9);

  // xiaobo on the bank; a fishing stool with a rod for atmosphere
  const fish = b.kit(b.placeAt(dir(-36.2, -18), 0.2));
  fish.s.box(0.26, 0.2, 0.22, 0, 0.1, 0, '#3e5f8a', { jitter: 0 });
  fish.s.rod(0.1, 0.3, 0, 0.2, 1.4, -1.5, 0.012, '#d8b56a', { seg: 4 });
  fish.s.cable(0.2, 1.4, -1.5, 0.2, -0.2, -1.9, 0.05, 0.004, C.coal, 4);
  fish.s.cyl(0.12, 0.2, 0.35, 0, 0.15, C.enamelWhite, { seg: 8, rTop: 0.15 });
  fish.c.box(0.3, 0.3, 0.3, 0, 0.15, 0);

  // a few rocks and grass on the banks
  scatterDisc(ctx, dir(-40, -40), 6, 6, { margin: 0.3, minHeight: 13.9 }, k => rock(k, r, 0.25 + r() * 0.2));
  scatterDisc(ctx, dir(-36, 60), 6, 5, { margin: 0.3, minHeight: 13.9 }, k => rock(k, r, 0.25 + r() * 0.2));
  scatterDisc(ctx, dir(-48, 10), 5, 3, { margin: 0.8, minHeight: 13.9 }, k => roundTree(k, r, { scale: 1.1 }));
  void riverDistance;
}
