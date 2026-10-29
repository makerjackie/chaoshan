import { Vector3 } from 'three';
import { dir, PLANET_RADIUS, SEA_RADIUS } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { bambooClump, bananaPlant, banyan, bush, flowerPatch, grassTuft, kapok, longan, meadowPatch, rockCluster, roundTree, tudiShrine } from './foliage';
import { dirtColor } from './ground';
import { smoothLine, sampleLine, walk } from './layout';
import { C } from './palette';
import { scatterDisc, scatterPlanet } from './scatter';
import { terrainHeight } from './terrain';
import { utilityPole } from './props90';
import { wire } from './strings';
import { shade } from './kit';

/** Village roads between the districts (lined with longan, banyan, kapok and bamboo,
 * a few telegraph poles, little earth-god shrines at the corners), vegetable plots,
 * and the southern countryside in between: banana, bamboo and fruit groves. */

/** A roadside tree of the Chaoshan countryside. */
function roadTree(ctx: Ctx, at: Vector3, r: () => number): void {
  const k = ctx.b.kit(ctx.b.placeAt(at, r() * 6));
  const roll = r();
  if (roll < 0.42) longan(k, r, 1.0 + r() * 0.2);
  else if (roll < 0.6) kapok(k, r, 0.95 + r() * 0.2);
  else if (roll < 0.78) bambooClump(k, r, 0.85 + r() * 0.2, 5);
  else if (roll < 0.9) banyan(k, r, { scale: 0.9 + r() * 0.15, roots: 8 });
  else bananaPlant(k, r, 1);
}

export interface RoadSpec { name: string; points: [number, number][]; width: number; poplars?: boolean; poles?: boolean }

/** Cast-concrete village road, a little dusty. */
const CEMENT = '#c4bfb3';

export const ROADS: RoadSpec[] = [
  { name: 'laocuo-qilou', width: 0.9, points: [[2, 7], [2, 20], [3, 34], [4, 45]] },
  { name: 'laocuo-temple', width: 0.9, points: [[2, -7], [3, -20], [5, -34], [7, -48]] },
  { name: 'laocuo-bridge', width: 0.85, poplars: true, points: [[-4, 2], [-12, 3], [-20, 4], [-28, 6], [-34, 7]] },
  { name: 'bridge-south', width: 0.7, points: [[-46, 8], [-52, 10], [-58, 16], [-62, 22]] },
  { name: 'qilou-paifang', width: 0.85, poplars: true, points: [[8, 70], [13, 72], [18, 74], [22, 76]] },
  { name: 'paifang-pagoda', width: 0.8, poplars: true, points: [[42, 96], [44, 104], [47, 110]] },
  { name: 'citang-back', width: 0.7, points: [[49, 7], [50, 20], [48, 36], [46, 60], [48, 88], [50, 104]] },
  { name: 'pagoda-harbor', width: 0.75, poplars: true, points: [[44, 122], [34, 134], [22, 142], [8, 150], [-4, 154], [-15, 156]] },
  { name: 'temple-village', width: 0.75, poplars: true, points: [[8, -72], [4, -96], [0, -120], [-2, -142], [-2, -160]] },
  { name: 'village-harbor', width: 0.7, points: [[-4, -180], [-10, 172], [-16, 164], [-19, 160]] },
  { name: 'citang-teahill', width: 0.85, poles: true, points: [[49, -7], [52, -15], [56, -22], [61, -29]] },
  { name: 'laocuo-citang', width: 0.75, points: [[9, -9], [18, -13], [28, -13], [38, -11], [46, -7]] },
  { name: 'temple-fanke', width: 0.75, poplars: true, points: [[14, -64], [22, -72], [30, -84], [35, -96], [37, -104]] },
  { name: 'field-west', width: 0.6, points: [[-62, 22], [-66, 0], [-67, -22], [-66, -40]] },
  { name: 'field-east', width: 0.65, poplars: true, points: [[-62, 24], [-64, 52], [-64, 80], [-60, 104], [-52, 120]] },
];

/** Vegetable plots: ridged beds with stakes and a scarecrow-free simplicity. */
function vegetablePlot(ctx: Ctx, center: Vector3, bearing: number, rows: number, len: number): void {
  const { b, ground } = ctx;
  const frame = b.placeAt(center, bearing);
  const k = b.kit(frame);
  const r = b.random;
  // the plot is a few metres long: every ridge piece and plant sits on the ground under it
  const pieces = Math.max(1, Math.round(len / 0.6));
  for (let i = 0; i < rows; i++) {
    const x = (i - (rows - 1) / 2) * 0.42;
    for (let p = 0; p < pieces; p++) {
      const z = -len / 2 + (p + 0.5) * len / pieces;
      k.s.box(0.3, 0.1, len / pieces + 0.02, x, k.groundY(x, z) + 0.03, z, '#8a6a4a', { jitter: 0.03 });
    }
    const crop = i % 3;
    for (let j = 0; j < Math.floor(len / 0.3); j++) {
      const z = -len / 2 + 0.15 + j * 0.3;
      const g = k.groundY(x, z);
      if (crop === 0) k.f.ball(0.12, x, g + 0.16, z, j % 2 ? '#6fb65a' : '#86c46a', { sway: 0.3, swayHeight: 0.4, detail: 0, scale: [1, 0.6, 1] });
      else if (crop === 1) {
        k.s.rod(x, g + 0.0, z, x, g + 0.75, z, 0.012, '#c9a46a', { seg: 3, jitter: 0 });
        k.f.ball(0.1, x, g + 0.5, z, '#5f9f4f', { sway: 0.4, swayHeight: 0.8, detail: 0, scale: [0.8, 1.5, 0.8] });
        if (r() > 0.5) k.f.ball(0.04, x + 0.05, g + 0.38, z, '#e0524a', { sway: 0.4, swayHeight: 0.8, detail: 0 });
      } else for (let t = 0; t < 3; t++) k.f.blade(0.05, 0.3, x + (t - 1) * 0.05, g + 0.08, z, '#79c27a', { rot: [0, t, 0], sway: 0.5, swayHeight: 0.4 });
    }
  }
  k.c.box(rows * 0.42, 0.15, len, 0, 0.05, 0);
  ground.clear(center, Math.max(rows * 0.21, len / 2) + 0.4);
}

export function buildRoads(ctx: Ctx): void {
  const { ground, b } = ctx;
  const r = b.random;
  // the grass-jelly seller's round: out of the front yard, along the arcade street and up to the archways
  const round = [...ROADS[0].points, [4, 58], [5, 66], ...ROADS.find(road => road.name === 'qilou-paifang')!.points] as [number, number][];
  b.paths.caoguo = sampleLine(smoothLine(round.map(([a, o]) => dir(a, o)), 6), 0.9).map(n => n.clone().multiplyScalar(terrainHeight(n)));
  // street sounds along the roads: the junk collector walking the back road with his clapper,
  // bicycle bells now and then, frogs by the river and in the fields after dark
  const lift = (a: number, o: number, h: number) => { const n = dir(a, o); return n.multiplyScalar(terrainHeight(n) + h); };
  const junk = sampleLine(smoothLine(ROADS.find(road => road.name === 'citang-back')!.points.map(([a, o]) => dir(a, o)), 6), 1.2).map(n => n.clone().multiplyScalar(terrainHeight(n) + 1.4));
  b.emitter('cry', junk[0], { call: 'junk', reach: 16, every: [35, 70], to: 0.8, route: junk });
  for (const [a, o] of [[3, 30], [4, -24], [46, -15], [-27, 2.6], [30, 84], [2, -150]]) b.emitter('bikebell', lift(a, o, 1), { reach: 9, to: 0.8 });
  for (const [a, o] of [[-37, 12], [-36, -14], [-33, 38], [-62, 26], [-60, 60]]) b.emitter('frogs', lift(a, o, 0.2), { reach: 9, from: 0.7 });
  for (const road of ROADS) {
    const line = sampleLine(smoothLine(road.points.map(([a, o]) => dir(a, o)), 8), 0.32);
    // 村道: the roads between the places are cast concrete (村村通), the field tracks stay earth
    if (road.name.startsWith('field') || road.name === 'bridge-south' || road.name === 'citang-teahill') ground.ribbon(line, road.width, dirtColor, { lift: 0.02, style: { group: 'roads', layer: 0 } });
    else ground.ribbon(line, road.width, CEMENT, { lift: 0.02, style: { group: 'cement', layer: 0, rough: 0.15, halo: 0.25, mottle: 0.45, joints: 1.15 } });
    const every = road.poplars ? 11 : 12;
    for (let i = 3; i < line.length - 3; i += every) {
      const n = line[i], next = line[i + 1];
      const side = new Vector3().crossVectors(n, next.clone().sub(n)).normalize();
      for (const sgn of road.poplars ? [Math.floor(i / every) % 2 ? -1 : 1] : [1]) {
        const at = walk(n, side.clone().multiplyScalar(sgn), road.width / 2 + 0.55);
        if (terrainHeight(at) < SEA_RADIUS + 0.3) continue;
                if (!ground.isClear(at, 0.25)) continue;
        if (road.poplars) roadTree(ctx, at, r);
        ground.clear(at, road.poplars ? 0.7 : 0.4);
      }
    }
    if (road.poles) {
      const tops: Vector3[] = [];
      for (let i = 4; i < line.length - 2; i += 18) {
        const n = line[i], next = line[i + 1];
        const side = new Vector3().crossVectors(n, next.clone().sub(n)).normalize();
        const at = walk(n, side, -(road.width / 2 + 0.6));
        if (!ground.isClear(at, 0.2)) continue;
        const k = b.kit(b.placeAt(at, 0));
        const h = utilityPole(k, 3.3, false);
        tops.push(k.p(0, h, 0));
        ground.clear(at, 0.4);
      }
      for (let i = 0; i + 1 < tops.length; i++) wire(ctx, tops[i], tops[i + 1], 0.35);
    }
  }
}

/** 荔枝: a lychee tree heavy with red fruit. */
function lychee(k: Kit, r: () => number): void {
  roundTree(k, r, { scale: 0.95, leaf: '#3f7040', leafAlt: '#5a8a4a', trunk: '#6a5040' });
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, e = r() * 0.9 - 0.4;
    k.f.ball(0.045, Math.cos(a) * Math.cos(e) * 0.72, 1.7 + Math.sin(e) * 0.32, Math.sin(a) * Math.cos(e) * 0.72, i % 3 ? '#c9433a' : '#a83030', { sway: 0.6, swayHeight: 2.4, detail: 0 });
  }
}

/** 稻草垛: a round rice-straw stack with a little straw hat on top. */
function haystack(k: Kit, r: () => number): void {
  const s = 0.8 + r() * 0.35;
  k.s.cyl(0.55 * s, 0.75 * s, 0, 0, 0, '#d9b965', { seg: 10, rTop: 0.5 * s, jitter: 0.03 });
  k.s.cone(0.58 * s, 0.55 * s, 0, 0.72 * s, 0, '#e2c47a', { seg: 10 });
  k.s.cone(0.12 * s, 0.22 * s, 0, 1.22 * s, 0, '#c9a556', { seg: 6 });
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2;
    k.s.box(0.3, 0.012, 0.03, Math.cos(a) * 0.65 * s, 0.01, Math.sin(a) * 0.65 * s, '#e8cf8a', { rot: [0, a + 1.4, 0], jitter: 0.05 });
  }
  k.c.cyl(0.55 * s, 1.1 * s, 0, 0, 0, undefined, { seg: 8 });
}

/** A pile of broken bricks and a bit of half-demolished wall. */
function brokenWall(k: Kit, r: () => number): void {
  const len = 1.4 + r() * 0.8;
  for (let i = 0; i < 6; i++) {
    const h = 0.35 + Math.sin(i * 1.7 + r()) * 0.2 + (i < 3 ? 0.35 : 0);
    k.s.box(len / 6 + 0.01, h, 0.24, -len / 2 + (i + 0.5) * len / 6, h / 2, 0, i % 2 ? C.redBrick : C.redBrickDark, { jitter: 0.03 });
  }
  k.s.box(len * 0.5, 0.45, 0.25, -len * 0.25, 0.48, 0.002, C.limewash, { jitter: 0.02 });
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2, d = 0.3 + r() * 0.5;
    k.s.box(0.2, 0.08, 0.1, Math.cos(a) * d, 0.04, 0.35 + Math.abs(Math.sin(a) * d), i % 2 ? C.redBrick : C.redBrickLight, { rot: [0, r() * 3, 0], jitter: 0.04 });
  }
  k.c.box(len, 0.7, 0.26, 0, 0.35, 0);
}

/** A short line of bamboo clumps and banana plants (the hedge behind every village),
 * starting at `start` along `heading`. */
function bambooRow(ctx: Ctx, start: Vector3, heading: Vector3, count: number): void {
  const { b, ground } = ctx;
  const r = b.random;
  for (let i = 0; i < count; i++) {
    const at = walk(start, heading, i * 1.0 + (r() - 0.5) * 0.2);
    if (terrainHeight(at) < SEA_RADIUS + 0.4 || !ground.isClear(at, 0.45)) continue;
    const k = b.kit(b.placeAt(at, r() * 6));
    if (r() < 0.7) bambooClump(k, r, 0.9 + r() * 0.2, 6); else bananaPlant(k, r, 1.05);
    ground.clear(at, 0.6);
  }
}

export function buildWild(ctx: Ctx): void {
  const r = ctx.b.random;
  // vegetable plots by the river and behind the block
  vegetablePlot(ctx, dir(-30, -12), 0.3, 5, 2.2);
  vegetablePlot(ctx, dir(-28, 30), -0.2, 4, 1.8);
  vegetablePlot(ctx, dir(22, -30), 0.9, 6, 2.4);
  vegetablePlot(ctx, dir(-6, 128), 0.0, 5, 2.0);
  // bamboo hedges across the open land
  scatterPlanet(ctx, 6, { margin: 1.2, minHeight: SEA_RADIUS + 0.5 }, (_k, n) => {
    const heading = new Vector3().randomDirection().projectOnPlane(n).normalize();
    bambooRow(ctx, n, heading, 3 + Math.floor(r() * 3));
  });
  // little groves of longan and lychee
  for (const [lat, lon, fruit] of [[30, 30, '#b58a4f'], [-12, -100, '#c9433a'], [20, 150, '#b58a4f'], [-48, -150, '#c9433a']] as const) {
    const center = dir(lat, lon);
    const north = new Vector3(0, 1, 0).projectOnPlane(center).normalize();
    const east = new Vector3().crossVectors(north, center).normalize();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const at = walk(walk(center, north, (i - 1) * 1.15), east, (j - 1) * 1.15 + (i % 2) * 0.3);
      if (terrainHeight(at) < SEA_RADIUS + 0.4 || !ctx.ground.isClear(at, 0.4)) continue;
      const k = ctx.b.kit(ctx.b.placeAt(at, r() * 6));
      if (fruit === '#b58a4f') longan(k, r, 0.9); else lychee(k, r);
      ctx.ground.clear(at, 0.5);
    }
  }
  scatterPlanet(ctx, 22, { margin: 0.9, minHeight: SEA_RADIUS + 0.5 }, (k) => {
    const roll = r();
    if (roll < 0.35) longan(k, r, 0.95);
    else if (roll < 0.55) roundTree(k, r, { scale: 0.9, leaf: '#4f8048', leafAlt: '#6a9a58' });
    else if (roll < 0.72) bananaPlant(k, r, 1.0);
    else if (roll < 0.86) kapok(k, r, 0.9);
    else banyan(k, r, { scale: 1.0, roots: 9 });
  });
  // a few big village banyans out on their own, and earth-god shrines by the roads
  scatterPlanet(ctx, 3, { margin: 2.2, minHeight: SEA_RADIUS + 0.5 }, k => banyan(k, r, { scale: 1.6, roots: 16 }));
  for (const [lat, lon, yaw] of [[1, 22, 180], [3.5, -28, 180], [-24, 6, 90], [18, 75, 240], [-6, -150, 0], [46, 75, 180], [-56, 112, 300], [52, -20, 90]] as const) {
    const n = dir(lat, lon);
    if (terrainHeight(n) < SEA_RADIUS + 0.4 || !ctx.ground.isClear(n, 0.45)) continue;
    tudiShrine(ctx.b.kit(ctx.b.place(lat, lon, yaw)));
    ctx.ground.clear(n, 0.6);
  }
  scatterPlanet(ctx, 4, { margin: 1.0, minHeight: SEA_RADIUS + 0.5 }, k => haystack(k, r));
  scatterPlanet(ctx, 2, { margin: 1.0, minHeight: SEA_RADIUS + 0.5 }, k => brokenWall(k, r));
  scatterPlanet(ctx, 40, { margin: 0.5, minHeight: SEA_RADIUS + 0.4 }, k => bush(k, r, { berries: r() > 0.85 ? C.red : null }));
  scatterPlanet(ctx, 25, { margin: 0.35, minHeight: SEA_RADIUS + 0.4 }, k => meadowPatch(k, r, 0.7));
  scatterPlanet(ctx, 12, { margin: 0.35, minHeight: SEA_RADIUS + 0.4 }, k => flowerPatch(k, r, 6, 0.4, ['#f6e27a', '#f3efe0', '#e8d9a0']));
  // rocks only up on the hills: the plain is all worked soil
  scatterPlanet(ctx, 6, { margin: 0.6, minHeight: PLANET_RADIUS + 0.9 }, k => rockCluster(k, r, 3 + Math.floor(r() * 3), 0.6, 0.35, '#a99c8c'));
  scatterPlanet(ctx, 450, { margin: 0.1, minHeight: SEA_RADIUS + 0.26, attempts: 4 }, k => grassTuft(k, r, r() > 0.6 ? '#a3ad64' : r() > 0.5 ? C.leafMid : '#c2b97a'));
  // sunflowers along the vegetable plot by the river
  scatterDisc(ctx, dir(-26.5, -12), 1.6, 7, { margin: 0.1, minHeight: SEA_RADIUS + 0.3 }, k => {
    k.s.rod(0, 0, 0, 0, 1.2, 0, 0.02, '#6f9f4a', { seg: 4 });
    k.s.cyl(0.14, 0.04, 0, 1.25, 0.03, '#f2c14a', { rot: [1.2, 0, 0], seg: 10 });
    k.s.cyl(0.07, 0.05, 0, 1.25, 0.05, '#6b4a2a', { rot: [1.2, 0, 0], seg: 8 });
    k.f.ball(0.1, 0.06, 0.6, 0, '#6fb65a', { sway: 0.5, swayHeight: 1.2, detail: 0, scale: [1, 0.3, 0.6] });
  });
  roadEdges(ctx);
  void shade;
}

/** Trodden road edges: pebbles kicked to the side and grass tufts where the
 * wheels never go, so a road meets the meadow instead of just stopping. */
function roadEdges(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  const pebbles = ['#b3ab9c', '#a39b8c', '#c4bcae', '#958e84'];
  for (const line of ground.lines) {
    if (line.width < 0.6) continue;
    let carry = r() * 0.55;
    for (let i = 0; i + 1 < line.points.length; i++) {
      const a = line.points[i], c = line.points[i + 1];
      const length = Math.acos(Math.min(1, a.dot(c))) * PLANET_RADIUS;
      for (; carry < length; carry += 0.4 + r() * 0.3) {
        const t = carry / length;
        if (r() < 0.3) continue;
        const n = a.clone().lerp(c, t).normalize();
        const along = c.clone().sub(a).projectOnPlane(n).normalize();
        const side = new Vector3().crossVectors(n, along).multiplyScalar(r() < 0.5 ? 1 : -1);
        const p = walk(n, side, line.width / 2 + 0.08 + r() * 0.3);
        if (terrainHeight(p) < SEA_RADIUS + 0.3 || !ground.isClear(p, 0.05)) continue;
        const k = b.kitAtPoint(p.clone().multiplyScalar(terrainHeight(p)), along);
        if (r() < 0.55) {
          for (let j = 0, count = 1 + Math.floor(r() * 3); j < count; j++) {
            const size = 0.025 + r() * 0.035;
            k.g.octa(size, (r() - 0.5) * 0.25, size * 0.3, (r() - 0.5) * 0.25, pebbles[Math.floor(r() * pebbles.length)], { scale: [1.3, 0.6, 1], rot: [0, r() * 3, 0], jitter: 0.05 });
          }
        } else grassTuft(k, r, r() > 0.5 ? C.leafMid : C.leafLight);
      }
      carry -= length;
    }
  }
}
