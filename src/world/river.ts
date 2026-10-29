import { Vector3 } from 'three';
import { dir, PLANET_RADIUS, SEA_RADIUS } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { shade } from './kit';
import { C } from './palette';
import { bambooClump, bananaPlant, banyan, longan, reeds, rock } from './foliage';
import { RIVER, RIVER_HALF_WIDTH, terrainHeight } from './terrain';
import { walk } from './layout';
import { makeFrame, northAt } from './frame';
import { sphereTangent } from '../sphere';
import { scatterDisc } from './scatter';
import { CS, lantern, tiledRoof } from './cskit';
import { sign } from './signs';

/** 韩江, the Han river, looping through the southern fields to the harbor bay. Its banks
 * carry reeds, bamboo, banana and banyan; bamboo rafts and a canopied sampan sit on the
 * water; and south of granny's house it is crossed by a pontoon bridge after the
 * Guangji bridge (广济桥, "eighteen boats, twenty-four piers"): stone piers with
 * pavilions at both ends and a run of boats tied together under a plank deck. */

/** Bridge axis: centered on the widened reach at lat -41 lon 7.5, running north–south. */
const BRIDGE = { lat: -41, lon: 7.5 };
/** Half length of the bridge proper (the piers' outer ends), world units along the axis. */
const PIER_OUT = 2.85, PIER_IN = 1.85;
/** Deck heights (radius): stone piers, boat deck. */
const R_PIER = PLANET_RADIUS + 0.18, R_BOAT = SEA_RADIUS + 0.36;

/** Deck radius at a distance s along the bridge (north positive). */
function deckRadius(s: number, groundAt: (s: number) => number): number {
  const a = Math.abs(s);
  if (a <= PIER_IN - 0.3) return R_BOAT;
  if (a <= PIER_IN) return R_BOAT + (R_PIER - R_BOAT) * (a - (PIER_IN - 0.3)) / 0.3;
  if (a <= PIER_OUT) return R_PIER;
  // ramp down to the bank
  const end = PIER_OUT + 0.9;
  const g = groundAt(Math.sign(s) * end) + 0.02;
  return R_PIER + (g - R_PIER) * Math.min(1, (a - PIER_OUT) / 0.9);
}

function pavilion(k: Kit, name: string): void {
  // four red columns on granite bases either side of the walkway, a swallowtail roof
  for (const x of [-0.62, 0.62]) for (const z of [-0.42, 0.42]) {
    k.s.box(0.16, 0.08, 0.16, x, 0.04, z, CS.granite, { jitter: 0, noFooting: true });
    k.s.cyl(0.055, 1.28, x, 0.06, z, '#a3372b', { seg: 8, noFooting: true });
    k.c.box(0.14, 1.3, 0.14, x, 0.7, z);
  }
  // beams and a lattice frieze
  for (const z of [-0.42, 0.42]) {
    k.s.box(1.42, 0.1, 0.1, 0, 1.36, z, '#7a2a22', { jitter: 0 });
    k.s.box(1.2, 0.12, 0.03, 0, 1.24, z, CS.gold, { jitter: 0 });
  }
  for (const x of [-0.62, 0.62]) k.s.box(0.1, 0.1, 0.94, x, 1.36, 0, '#7a2a22', { jitter: 0 });
  tiledRoof(k, 1.55, 1.05, 1.41, 0.46, 0, 0, { swallow: true, mosaic: 1, overhang: 0.2 });
  for (const zf of [1, -1]) {
    k.s.box(0.46, 0.2, 0.04, 0, 1.13, zf * 0.44, CS.lacquer, { jitter: 0 });
    sign(k, name, 0.42, 0.16, 0, 1.13, zf * 0.465, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 800 }, zf > 0 ? 0 : Math.PI);
  }
  for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) lantern(k, x, 1.36, z, 0.08, 0.08);
}

/** A tied boat (梭船) of the pontoon run, lying across the axis: a long narrow hull. */
function pontoonBoat(k: Kit, r: () => number, i: number): void {
  const len = 1.55 + (i % 3) * 0.06, beam = 0.17;
  const hull = i % 2 ? '#5a3f2e' : '#4d3628';
  // hull below the deck, bow and stern tapering up
  k.s.box(len - 0.3, 0.3, beam, 0, -0.15, 0, hull, { jitter: 0.01, noFooting: true });
  for (const sx of [-1, 1]) k.s.box(0.34, 0.16, beam * 0.8, sx * (len / 2 - 0.12), -0.03, 0, shade(hull, 0.06), { rot: [0, 0, sx * 0.4], jitter: 0, noFooting: true });
  k.s.box(len - 0.32, 0.04, beam + 0.02, 0, -0.01, 0, '#c9a46a', { jitter: 0, noFooting: true });
  if (r() < 0.5) k.s.box(0.05, 0.05, beam + 0.03, (r() - 0.5) * len * 0.6, -0.12, 0, '#c9a46a', { jitter: 0, noFooting: true });
}

function buildBridge(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  const center = dir(BRIDGE.lat, BRIDGE.lon);
  const north = northAt(center);
  const at = (s: number) => walk(center, north, s);
  const groundR = (s: number) => terrainHeight(at(s));
  const frameAt = (s: number, radius: number) => makeFrame(at(s).multiplyScalar(radius), sphereTangent(at(s), north));
  // keep everything else off the bridge
  for (let s = -PIER_OUT - 1; s <= PIER_OUT + 1; s += 0.7) ground.clear(at(s), 1.3);

  // ---- the deck in short slices following the profile
  const step = 0.2;
  for (let s = -PIER_OUT - 0.9; s < PIER_OUT + 0.9 - 1e-6; s += step) {
    const s0 = s, s1 = s + step, sm = (s0 + s1) / 2;
    const r0 = deckRadius(s0, groundR), r1 = deckRadius(s1, groundR), rm = (r0 + r1) / 2;
    const pitch = -Math.atan2(r1 - r0, step);
    const k = b.kit(frameAt(sm, rm));
    const onBoats = Math.abs(sm) < PIER_IN - 0.3;
    const width = onBoats ? 1.0 : 1.12;
    const color = onBoats ? (Math.round(sm / step) % 2 ? '#b98a5a' : '#a97c50') : Math.round(sm / step) % 2 ? CS.granite : shade(CS.granite, -0.04);
    k.s.box(width, 0.08, step + 0.012, 0, -0.04, 0, color, { rot: [pitch, 0, 0], jitter: 0, noFooting: true });
    k.c.box(width, 0.12, step + 0.02, 0, -0.06, 0, undefined, { rot: [pitch, 0, 0] });
    if (onBoats) {
      // plank seams and the rope rail on posts
      k.s.box(width + 0.02, 0.012, 0.012, 0, 0.002, step / 2, '#6b4a35', { jitter: 0, noFooting: true });
      if (Math.round(sm / step) % 2 === 0) for (const x of [-0.5, 0.5]) k.s.rod(x, 0, 0, x, 0.42, 0, 0.022, CS.timber, { seg: 4, jitter: 0, noFooting: true });
      for (const x of [-0.5, 0.5]) k.s.box(0.025, 0.025, step + 0.01, x, 0.4, 0, '#c9a46a', { rot: [pitch, 0, 0], jitter: 0, noFooting: true });
      for (const x of [-0.5, 0.5]) k.c.box(0.06, 0.5, step + 0.02, x, 0.25, 0);
    } else if (Math.abs(sm) <= PIER_OUT) {
      // granite balustrade on the piers
      for (const x of [-0.6, 0.6]) {
        k.s.box(0.08, 0.32, step + 0.01, x, 0.16, 0, CS.granite, { jitter: 0, noFooting: true });
        k.s.box(0.12, 0.05, step + 0.012, x, 0.34, 0, CS.graniteDark, { jitter: 0, noFooting: true });
        k.c.box(0.12, 0.6, step + 0.02, x, 0.3, 0);
      }
    }
  }

  // ---- the two stone piers (洲) with pointed cutwaters, and their pavilions
  for (const sgn of [-1, 1]) {
    const sm = sgn * (PIER_IN + PIER_OUT) / 2, len = PIER_OUT - PIER_IN;
    const k = b.kit(frameAt(sm, R_PIER));
    const depth = R_PIER - (SEA_RADIUS - 0.45);
    k.s.box(1.5, depth, len, 0, -depth / 2 - 0.08, 0, CS.graniteDark, { jitter: 0.01, noFooting: true });
    for (let i = 0; i < 4; i++) k.s.box(1.52, 0.03, len + 0.02, 0, -0.2 - i * 0.22, 0, shade(CS.granite, -0.1), { jitter: 0, noFooting: true });
    // cutwaters pointing up- and downstream (east, west)
    for (const sx of [-1, 1]) {
      k.s.box(0.62, depth, 0.62, sx * 0.85, -depth / 2 - 0.08, 0, CS.graniteDark, { rot: [0, Math.PI / 4, 0], jitter: 0, noFooting: true });
      k.c.box(0.8, depth, len, sx * 0.9, -depth / 2, 0);
    }
    k.s.box(1.5, 0.06, len, 0, -0.08, 0, CS.granite, { jitter: 0, noFooting: true });
    pavilion(k.at(0, 0, 0), sgn > 0 ? '浮桥' : '韩江');
    // a stone lion post at the outer ends of the balustrade
    const end = b.kit(frameAt(sgn * (PIER_OUT - 0.08), R_PIER));
    for (const x of [-0.6, 0.6]) {
      end.s.box(0.16, 0.5, 0.16, x, 0.25, 0, CS.granite, { jitter: 0, noFooting: true });
      end.s.ball(0.1, x, 0.6, 0, CS.granite, { detail: 0, scale: [1, 1.1, 1.2] });
    }
  }

  // ---- the boats under the deck
  const boats = 15;
  for (let i = 0; i < boats; i++) {
    const s = -PIER_IN + 0.3 + (i + 0.5) * (2 * PIER_IN - 0.6) / boats;
    const k = b.kit(frameAt(s, R_BOAT - 0.04));
    pontoonBoat(k.at(0, 0, 0, (r() - 0.5) * 0.06), r, i);
  }
  // mooring ropes from the end boats to the piers
  for (const sgn of [-1, 1]) {
    const k = b.kit(frameAt(sgn * (PIER_IN - 0.3), R_BOAT));
    for (const x of [-0.7, 0.7]) k.s.cable(x, -0.05, 0, x * 1.05, R_PIER - R_BOAT - 0.1, sgn * 0.4, 0.06, 0.012, '#c9a46a', 4);
  }

  // ---- washing steps (埠头) into the river beside the north pier
  for (const sx of [-1, 1]) {
    const base = walk(at(PIER_OUT - 0.2), new Vector3().crossVectors(at(PIER_OUT - 0.2), north).normalize(), sx * 1.6);
    const facing = sphereTangent(base, north.clone().negate());
    for (let i = 0; i < 4; i++) {
      const n = walk(base, facing, i * 0.32);
      const top = PLANET_RADIUS + 0.05 - i * 0.12;
      const k = b.kit(makeFrame(n.clone().multiplyScalar(top), facing));
      k.s.box(0.9, 0.5, 0.34, 0, -0.25, 0, i % 2 ? CS.granite : shade(CS.granite, -0.05), { jitter: 0.01, noFooting: true });
      k.c.box(0.9, 0.5, 0.34, 0, -0.25, 0);
    }
    const kb = b.kit(makeFrame(walk(base, facing, 0.6).multiplyScalar(PLANET_RADIUS - 0.05), facing));
    kb.s.cyl(0.13, 0.2, 0.25, 0, 0, '#3f6f8f', { seg: 8, rTop: 0.16, noFooting: true });
  }

  // parade station 4: the north bridgehead, the troupe lining up up the road
  // far enough up the road that the camera and the two files of dancers stand clear of the pavilion roof
  const head = at(PIER_OUT + 3.4);
  b.spots.st_bridge = { position: head.clone().multiplyScalar(terrainHeight(head)), normal: head.clone(), forward: sphereTangent(head, north) };
}

/** A bamboo raft (竹排) floating at a river point: seven culms, cross ties, a pole and a basket. */
function raft(ctx: Ctx, n: Vector3, heading: Vector3): void {
  const k = ctx.b.kit(makeFrame(n.clone().multiplyScalar(SEA_RADIUS + 0.02), sphereTangent(n, heading)));
  for (let i = 0; i < 7; i++) k.s.barrelZ(0.045, 1.6 - Math.abs(i - 3) * 0.04, (i - 3) * 0.09, 0, 0, i % 2 ? '#b8a25e' : '#a8944f', { seg: 6 });
  for (const z of [-0.55, 0, 0.55]) k.s.box(0.7, 0.03, 0.04, 0, 0.045, z, '#7a6a3a', { jitter: 0, noFooting: true });
  k.s.rod(0.2, 0.05, -0.5, -0.25, 1.4, 0.7, 0.018, '#c9b06a', { seg: 4, noFooting: true });
  k.s.cyl(0.12, 0.14, -0.12, 0.05, 0.3, '#c9a46a', { seg: 8, rTop: 0.15, noFooting: true });
}

/** A small canopied sampan (乌篷 style) at anchor. */
function sampan(ctx: Ctx, n: Vector3, heading: Vector3): void {
  const k = ctx.b.kit(makeFrame(n.clone().multiplyScalar(SEA_RADIUS), sphereTangent(n, heading)));
  const hull = '#5a4030';
  k.s.box(0.5, 0.2, 1.3, 0, 0.0, 0, hull, { jitter: 0.01, noFooting: true });
  for (const sz of [-1, 1]) k.s.box(0.36, 0.16, 0.36, 0, 0.06, sz * 0.75, shade(hull, 0.05), { rot: [sz * 0.4, 0, 0], jitter: 0, noFooting: true });
  k.s.box(0.46, 0.03, 1.2, 0, 0.1, 0, '#8a6a4a', { jitter: 0, noFooting: true });
  // arched bamboo canopy
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4;
    k.s.box(0.2, 0.025, 0.7, Math.sin(a) * 0.22, 0.12 + Math.cos(a) * 0.3, -0.1, '#3b3530', { rot: [0, 0, -a], jitter: 0, noFooting: true });
  }
  k.s.rod(0.1, 0.1, 0.6, 0.35, 0.8, 1.3, 0.016, '#c9b06a', { seg: 3, noFooting: true });
}

export function buildRiver(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;

  buildBridge(ctx);

  // ---- banks: reeds at the water's edge, bamboo, banana, banyan and longan a little back
  const dirs = RIVER.map(([a, o]) => dir(a, o));
  for (let i = 0; i + 1 < dirs.length; i++) {
    const a = dirs[i], c = dirs[i + 1];
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const n = a.clone().lerp(c, (s + r()) / steps).normalize();
      const t = sphereTangent(n, c.clone().sub(a));
      const side = new Vector3().crossVectors(n, t).normalize();
      for (const sgn of [-1, 1]) {
        if (r() < 0.4) continue;
        const p = walk(n, side.clone().multiplyScalar(sgn), RIVER_HALF_WIDTH + 0.1 + r() * 0.5);
        if (!ground.isClear(p, 0.1)) continue;
        reeds(b.kit(b.placeAt(p, r() * 6)), r, 7);
      }
      if (r() < 0.3) {
        const sgn = r() < 0.5 ? -1 : 1;
        const p = walk(n, side.clone().multiplyScalar(sgn), RIVER_HALF_WIDTH + 1.7 + r() * 0.9);
        if (!ground.isClear(p, 0.6) || terrainHeight(p) < SEA_RADIUS + 0.3) continue;
        const k = b.kit(b.placeAt(p, r() * 6));
        const roll = r();
        if (roll < 0.4) bambooClump(k, r, 0.9 + r() * 0.25, 6);
        else if (roll < 0.68) { bananaPlant(k, r, 1); bananaPlant(k.down(0.5, 0.3, 1), r, 0.85); }
        else if (roll < 0.84) banyan(k, r, { scale: 1.0 + r() * 0.2 });
        else longan(k, r, 1);
        ground.clear(p, 1.0);
      }
    }
  }

  // ---- stepping stones further east
  const stones = dir(-41.5, 30);
  const st = sphereTangent(stones, dir(-34, 30).sub(stones));
  for (let i = -2; i <= 2; i++) {
    const p = walk(stones, st, i * 0.48);
    const k = b.kit(b.placeAt(p, r() * 6));
    k.s.cyl(0.24, 0.5, 0, -0.32, 0, shade(C.rock, (i % 2) * 0.05), { seg: 7, rTop: 0.2 });
    k.c.cyl(0.24, 0.5, 0, -0.32, 0, undefined, { seg: 7, rTop: 0.2 });
  }

  // ---- life on the water: bamboo rafts and a sampan at anchor
  raft(ctx, dir(-37.6, -17), dir(-38, -8).sub(dir(-37, -26)));
  raft(ctx, dir(-40.2, 44), dir(-35, 56).sub(dir(-40, 40)));
  sampan(ctx, dir(-43.3, -60), dir(-41, -44).sub(dir(-44, -64)));
  sampan(ctx, dir(-37.8, 80), dir(-38, 88).sub(dir(-34, 72)));

  // a fisherman's stool and rod on the bank west of the bridge
  const fish = b.kit(b.placeAt(dir(-35.6, -20), 0.2));
  fish.s.box(0.26, 0.2, 0.22, 0, 0.1, 0, '#3e5f8a', { jitter: 0 });
  fish.s.rod(0.1, 0.3, 0, 0.2, 1.4, -1.5, 0.012, '#d8b56a', { seg: 4 });
  fish.s.cable(0.2, 1.4, -1.5, 0.2, -0.2, -1.9, 0.05, 0.004, C.coal, 4);
  fish.s.cyl(0.12, 0.2, 0.35, 0, 0.15, '#c9a46a', { seg: 8, rTop: 0.15 });
  fish.c.box(0.3, 0.3, 0.3, 0, 0.15, 0);

  scatterDisc(ctx, dir(-40, -40), 6, 6, { margin: 0.3, minHeight: PLANET_RADIUS - 0.1 }, k => rock(k, r, 0.25 + r() * 0.2));
  scatterDisc(ctx, dir(-36, 60), 6, 5, { margin: 0.3, minHeight: PLANET_RADIUS - 0.1 }, k => rock(k, r, 0.25 + r() * 0.2));
}
