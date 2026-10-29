import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { supperTable } from './village-life';
import { CS, lantern, sidianjin, xiashanhu } from './cskit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { placeModel } from './models';
import { tricycle } from './props90';
import { fruitTree, grassTuft } from './foliage';
import { subDir, groundAt } from './layout';
import { C } from './palette';
import { mix } from './kit';
import {
  bambooChair, clayStove, firecrackerPaper, kumquatPot, radishTrays, stoneWell, teaTable, VP, waterJar,
} from './village-props';

/** Granny's old house (阿嬷家): a 下山虎 facing south over its granite front yard (阳埕),
 * where she brews kungfu tea at a low table; a stone well, radish drying on bamboo trays,
 * kumquat pots for the new year, a tricycle, spent firecracker paper. Ahong's family lives
 * in the 四点金 next door to the east. Frame: origin at the front face of granny's house
 * (lat 8.4, lon 0), +Z south into the yard, +X east. */

export function buildLaocuo(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(8.4, 0, 180);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'laocuo');
  const spotAt = (x: number, z: number, fx = 0, fz = 1) => b.on(frame, x, z, 0, 0, 'laocuo').anchor(0, 0, 0, fx, fz);
  const r = b.random;

  // ---- ground: the granite-slab yard in front of both houses, worn earth round it
  ground.disc(subDir(frame, 1.0, 1.7), 6.2, 2.6, mix(C.path, '#d8c8a8', 0.5), { frame, lift: 0.012, segments: 28 });
  ground.paved(frame, -3.4, 3.4, 0.05, 2.9, [CS.granite, '#c4bfb1', '#b0ab9d', '#c9c3b5'], { cell: 0.42, stagger: true, seed: 3 });
  ground.paved(frame, 3.0, 7.0, 0.05, 1.6, [CS.granite, '#c4bfb1', '#aea99b'], { cell: 0.42, stagger: true, seed: 5 });
  ground.clear(subDir(frame, 0, -1.4), 3.4);
  ground.clear(subDir(frame, -0.6, 1.6), 3.5);
  ground.clear(subDir(frame, 3.0, 1.2), 2.2);
  ground.clear(subDir(frame, 4.9, -1.8), 3.6);

  // ---- granny's 下山虎
  const house = at(0, 0);
  xiashanhu(house, { w: 4.4, d: 2.8, gable: 'metal', couplet: 0 });
  // the doorway lamp inside the recess: lit once you are home at night
  house.d.box(0.5, 0.18, 0.02, 0, 1.95, -0.3, '#ffd48a', { glow: GLOW.homePlayer, jitter: 0 });
  addHalo(house.p(0, 1.95, -0.2), 0.7, GLOW.homePlayer);
  // the ancestral hall's back wall stands half a step behind granny's: garden walls close the
  // gap at both ends so nobody (or the camera) gets wedged in it
  for (const s of [-1, 1]) {
    const end = at(s * 2.55, -3.1);
    end.s.box(0.75, 1.7, 0.7, 0, 0.85, 0, CS.plaster, { jitter: 0.01 });
    end.s.box(0.76, 0.4, 0.71, 0, 0.2, 0, CS.granite, { jitter: 0 });
    end.s.box(0.85, 0.08, 0.8, 0, 1.74, 0, CS.tileDark, { jitter: 0 });
    end.c.box(0.75, 1.9, 0.7, 0, 0.95, 0);
  }
  house.c.block(-2.3, -0.6, -3.45, 2.3, 2.6, -2.8);
  // spawn facing the house: the follow camera starts in the yard with granny's house behind you, not over her roof
  b.spawn = spotAt(0, 1.7, 0, -1);
  b.spots.home_door = spotAt(0, 0.55, 0, 1);
  b.npcs.mom = spotAt(0.55, 0.42, -0.3, 1);
  kumquatPot(at(-1.35, 0.32), r, 1.05);
  kumquatPot(at(1.35, 0.32), r, 1.05);
  waterJar(at(-1.85, 0.4));

  // ---- the kungfu-tea corner, west side of the yard: granny in her bamboo chair
  const table = at(-1.75, 1.15);
  teaTable(table);
  clayStove(at(-1.35, 1.55));
  bambooChair(at(-2.35, 1.15, Math.PI / 2), 0.34);
  bambooChair(at(-1.75, 1.75, Math.PI), 0.34);
  bambooChair(at(-1.75, 0.55, 0), 0.34);
  b.npcs.granny = spotAt(-2.35, 1.15, 1, 0);
  b.spots.tea = spotAt(-1.15, 1.05, -1, 0);
  // a woven fan and a thermos on the ground beside her
  const side = at(-2.75, 1.55);
  side.s.cyl(0.07, 0.3, 0, 0, 0, '#c94f5a', { seg: 8 });
  side.s.cyl(0.05, 0.06, 0, 0.3, 0, '#e8dcc0', { seg: 8 });

  // ---- the well and the radish trays on the east side, a tricycle by the neighbours' wall
  stoneWell(at(2.45, 1.75));
  radishTrays(at(-3.1, 2.55, 0.3), r, 2);
  radishTrays(at(1.6, 2.75, -0.15), r, 2);
  const trike = at(3.2, 0.55, -0.35);
  placeModel(ctx, 'tricycle', trike, { height: 1.0, collider: [1.0, 0.9, 1.5], fallback: k => tricycle(k.at(0, 0, 0, -Math.PI / 2)) });
  firecrackerPaper(at(0.9, 2.15), r, 0.75, 46);
  // a string of firecrackers hung on a pole, ready for the gods' sedan
  const cracker = at(-0.95, 2.6);
  cracker.s.rod(0, 0, 0, 0.05, 2.0, 0, 0.025, VP.bambooDark, { seg: 4 });
  for (let i = 0; i < 12; i++) cracker.s.box(0.08, 0.05, 0.05, 0.05 + (i % 2 ? 0.03 : -0.03), 1.92 - i * 0.075, 0.02, CS.red, { jitter: 0, noFooting: true });
  cracker.c.cyl(0.05, 2.0, 0, 0, 0, undefined, { seg: 4 });

  // ---- a longan tree and banana clumps west of the house, a red-flowered kapok far side
  fruitTree(at(-3.5, -0.9), r, '#b48a4a', 1.15);
  for (const [x, z] of [[-3.4, 0.9], [-3.9, -2.3]] as const) bananaClump(at(x, z, r() * 3), r);
  for (let i = 0; i < 16; i++) {
    const n = subDir(frame, (r() - 0.5) * 9, 3.0 + r() * 1.4);
    if (!ground.isClear(n, 0.15)) continue;
    grassTuft(b.kit(b.placeAt(n, r() * 6)), r, r() > 0.5 ? C.leafLight : C.leafMid);
  }

  // ---- Ahong's family: the 四点金 next door
  const next = at(4.9, -0.35);
  sidianjin(next, { w: 4.4, d: 3.4, gable: 'water', couplet: 2 });
  next.d.box(0.55, 0.2, 0.02, 0, 1.92, 0.05, '#ffd48a', { glow: GLOW.homeAhong, jitter: 0 });
  addHalo(next.p(0, 1.92, 0.12), 0.7, GLOW.homeAhong);
  lantern(next, 0, 2.55, 0.35, 0.12, 0.1);
  kumquatPot(at(4.9 - 1.0, 0.0), r, 0.95);
  b.paths.home_ahong = [groundAt(subDir(frame, 4.9, 0.25), 0)];

  // ---- people: Ahong in the yard calling at the door, the village dog
  b.npcs.ahong = spotAt(0.35, 1.95, 0, -1);
  b.npcs.dog = spotAt(1.0, 2.4, -1, 0);
  b.paths.dog = [[1.0, 2.4], [-0.6, 2.9], [-2.0, 2.1], [-0.4, 1.5], [1.8, 1.3], [3.2, 2.2], [2.2, 3.0]].map(([x, z]) => groundAt(subDir(frame, x, z), 0));
  b.paths.dog.push(b.paths.dog[0].clone());
  // supper laid out in the yard from dusk: the porridge you are called home for
  const supperFrame = b.frameOn(frame, 1.55, 1.05);
  const supper = new Part(ctx, frameRoot(ctx, supperFrame), supperFrame, new Vector3(), 71);
  supperTable(supper.kit);
  supper.mount();
  supper.group.visible = false;
  b.onTime(day => { supper.group.visible = day > 0.6; });
  // supper on the stove behind the walls after dark
  b.emitter('kitchen', house.p(-1.2, 1.4, -1.6), { reach: 8, from: 0.62 });
}

/** A clump of banana plants: three stems with big ragged leaves. */
function bananaClump(k: Kit, r: () => number): void {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + r(), d = 0.18;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.1 + r() * 0.5;
    k.s.taper(x, 0, z, x * 1.2, h, z * 1.2, 0.07, 0.05, '#7a9a5a', { seg: 6 });
    for (let j = 0; j < 5; j++) {
      const la = j / 5 * Math.PI * 2 + r();
      k.f.box(0.75, 0.02, 0.24, x + Math.cos(la) * 0.38, h + 0.05 - (j % 2) * 0.12, z + Math.sin(la) * 0.38, j % 2 ? VP.leaf : VP.leafLight,
        { rot: [0, -la, -0.45], sway: 0.6, swayHeight: h + 0.4, jitter: 0.04 });
    }
  }
  k.c.cyl(0.25, 1.2, 0, 0, 0, undefined, { seg: 6 });
}
