import { Vector3 } from 'three';
import { dir, DISTRICTS, PLANET_RADIUS, SEA_RADIUS } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { mulberry32 } from './kit';
import { subDir, walk } from './layout';
import { northAt } from './frame';
import { terrainHeight } from './terrain';
import { noise3 } from './groundPaint';
import { bananaPlant, longan } from './foliage';
import { fieldHut } from './fields';
import { ROADS } from './wild';
import { smoothLine, sampleLine } from './layout';
import { utilityPole } from './props90';
import { wire } from './strings';

/** 土地: the Chaoshan plain is farmed edge to edge — there is no lawn between villages, only
 * paddies, vegetable beds, fish ponds (鱼塘) dug in the low ground, banana patches on the
 * bunds and longan orchards on the rises. Built after every place, village and road, it
 * fills the open lowland that is left over, parcel by parcel. */

const R = PLANET_RADIUS;
/** World units between parcel centres. */
const STEP = 3.3;

/** Where an egret may stand: a field or pond bank. The static bird is gone from the merged
 * world; `fx/egrets.ts` reads these spots and animates living birds on them. */
export interface EgretSpot { position: Vector3; normal: Vector3; facing: Vector3 }
/** Filled by `buildLand` (reset on every build). */
export const EGRET_SPOTS: EgretSpot[] = [];

function addEgretSpot(n: Vector3, r: () => number): void {
  const normal = n.clone().normalize();
  const facing = northAt(normal).applyAxisAngle(normal, r() * Math.PI * 2);
  EGRET_SPOTS.push({ position: normal.clone().multiplyScalar(terrainHeight(normal)), normal, facing });
}

export function buildLand(ctx: Ctx): void {
  const { ground } = ctx;
  EGRET_SPOTS.length = 0;
  roadPoles(ctx);
  let seed = 900;
  const dLat = STEP / R * 180 / Math.PI;
  for (let lat = -78, row = 0; lat <= 78; lat += dLat, row++) {
    const dLon = dLat / Math.max(0.25, Math.cos(lat * Math.PI / 180));
    for (let lon = -180 + (row % 2) * dLon / 2; lon < 180; lon += dLon) {
      const n = dir(lat, lon);
      const h = terrainHeight(n);
      if (h < SEA_RADIUS + 0.35 || !ground.isClear(n, 0.4)) continue;
      const w = n.clone().multiplyScalar(R);
      const use = noise3(w.x * 0.11 + 5, w.y * 0.11, w.z * 0.11);
      // ponds and orchards line up with the fields: north-south
      const heading = 0;
      seed++;
      if (h > R + 0.9) orchard(ctx, n, heading, seed);
      else if (use < 0.3 || (use < 0.45 && nearWater(n))) fishPonds(ctx, lat, lon, 1, 1, heading, seed);
      else if (use > 0.74 && (seed & 3) === 0) bananaPatch(ctx, n, seed);
      else {
        // the shader's fields: keep the parcel open, a few egrets stalking the wet plots
        ground.clear(n, 1.4);
        egrets(ctx, n, seed);
      }
    }
  }
}

function nearWater(n: Vector3): boolean {
  const north = northAt(n);
  for (let i = 0; i < 6; i++) {
    const p = walk(n, north.clone().applyAxisAngle(n, i / 6 * Math.PI * 2), 3.2);
    if (terrainHeight(p) < SEA_RADIUS) return true;
  }
  return false;
}

const POND = ['#5b7867', '#56725f', '#60806c'];
const BANK = ['#a48a69', '#9b8262', '#ad9373'];

/** 鱼塘: rectangular fish ponds in the low ground, dug side by side with earth banks between
 * them, a paddle aerator churning in some and a keeper's hut on the corner. */
export function fishPonds(ctx: Ctx, lat: number, lon: number, cols: number, rows: number, heading: number, seed: number): void {
  const { b, ground } = ctx;
  const r = mulberry32(seed);
  const frame = b.placeAt(dir(lat, lon), heading);
  const W = 2.4, D = 1.8, B = 0.4;
  let built = 0;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = (i - (cols - 1) / 2) * (W + B), z = (j - (rows - 1) / 2) * (D + B);
    const n = subDir(frame, x, z);
    if (terrainHeight(n) < SEA_RADIUS + 0.3 || !ground.isClear(n, 1.1)) continue;
    ground.paved(frame, x - W / 2 - B, x + W / 2 + B, z - D / 2 - B, z + D / 2 + B, BANK, { joints: false, style: { rough: 0.35, halo: 0.35, mottle: 0.5 } });
    ground.paved(frame, x - W / 2, x + W / 2, z - D / 2, z + D / 2, POND, { joints: false, style: { rough: 0.06, halo: 0, mottle: 0.3 } });
    if (r() < 0.55) aerator(b.on(frame, x + (r() - 0.5) * W * 0.5, z + (r() - 0.5) * D * 0.4, r() * 6));
    if (r() < 0.7) addEgretSpot(subDir(frame, x + W / 2 + B * 0.5, z + (r() - 0.5) * D), r);
    ground.clear(n, Math.min(W, D) / 2 + 0.1);
    built++;
  }
  if (built && r() < 0.2) {
    const x = -(cols / 2) * (W + B) - 0.6, z = -(rows / 2) * (D + B) + 0.8;
    const n = subDir(frame, x, z);
    if (terrainHeight(n) > SEA_RADIUS + 0.35 && ground.isClear(n, 0.6)) {
      fieldHut(b.kit(b.frameOn(frame, x, z, Math.PI / 2)));
      ground.clear(n, 0.9);
    }
  }
}

/** 增氧机: a yellow float with two paddle wheels, half in the water. */
function aerator(k: Kit): void {
  k.s.box(0.5, 0.08, 0.16, 0, 0.04, 0, '#e8c13a', { jitter: 0 });
  k.s.box(0.16, 0.12, 0.14, 0, 0.13, 0, '#3d6e9a', { jitter: 0 });
  for (const sx of [-1, 1]) {
    k.s.cyl(0.11, 0.05, sx * 0.3, 0.06, 0, '#d9d4c8', { seg: 6, rot: [0, 0, Math.PI / 2] });
    // white water thrown up by the paddles
    k.d.ball(0.1, sx * 0.3, 0.03, 0.1, '#eef3ee', { detail: 0, scale: [1, 0.35, 1.4], jitter: 0.03 });
  }
}

/** A patch of bananas on a raised bed, the way they grow along every ditch. */
function bananaPatch(ctx: Ctx, n: Vector3, seed: number): void {
  const { b, ground } = ctx;
  const r = mulberry32(seed);
  const north = northAt(n);
  ground.disc(n, 2.4, 1.8, '#9d8463', { yaw: r() * 3, style: { rough: 0.8, halo: 0.4, mottle: 0.6 } });
  for (let i = 0; i < 9; i++) {
    const p = walk(n, north.clone().applyAxisAngle(n, r() * Math.PI * 2), Math.sqrt(r()) * 1.8);
    if (terrainHeight(p) < SEA_RADIUS + 0.3 || !ground.isClear(p, 0.3)) continue;
    bananaPlant(b.kit(b.placeAt(p, r() * 6)), r, 0.8 + r() * 0.35, r() > 0.7);
  }
  ground.clear(n, 2.2);
}

/** 龙眼园: longans in rows on a rise, the grass under them trodden thin. */
function orchard(ctx: Ctx, n: Vector3, heading: number, seed: number): void {
  const { b, ground } = ctx;
  const r = mulberry32(seed);
  const frame = b.placeAt(n, heading);
  ground.disc(n, 2.6, 2.2, '#9c9868', { yaw: heading, style: { rough: 0.9, halo: 0.6, mottle: 0.8 } });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (r() < 0.25) continue;
    const x = (i - 1) * 1.7 + (j % 2) * 0.4, z = (j - 1) * 1.6;
    const p = subDir(frame, x, z);
    if (terrainHeight(p) < SEA_RADIUS + 0.4 || !ground.isClear(p, 0.5)) continue;
    longan(b.kit(b.placeAt(p, r() * 6)), r, 0.8 + r() * 0.2);
    ground.clear(p, 0.6);
  }
}

/** Concrete power poles along the village roads, wires sagging from pole to pole, on
 * whichever side has room. Placed after the villages so they never cost a house plot. */
function roadPoles(ctx: Ctx): void {
  const { b, ground } = ctx;
  for (const road of ROADS) {
    if (road.name.startsWith('field') || road.poles) continue;
    const line = sampleLine(smoothLine(road.points.map(([a, o]) => dir(a, o)), 8), 0.32);
    let tops: Vector3[] = [];
    for (let i = 3; i < line.length - 2; i += 16) {
      const n = line[i], side = new Vector3().crossVectors(n, line[i + 1].clone().sub(n)).normalize();
      let at: Vector3 | null = null;
      for (const s of [-1, 1]) {
        const p = walk(n, side.clone().multiplyScalar(s), road.width / 2 + 0.45);
        // out in the country only: near a place or a village the wires would cut across the camera
        if (terrainHeight(p) > SEA_RADIUS + 0.3 && ground.isClear(p, 1.6) && !nearPlace(p)) { at = p; break; }
      }
      if (!at) { tops = []; continue; }
      const k = b.kit(b.placeAt(at, 0));
      const top = k.p(0, utilityPole(k, 3.1, false), 0);
      if (tops.length && tops[tops.length - 1].distanceTo(top) < 7) wire(ctx, tops[tops.length - 1], top, 0.3);
      tops.push(top);
      ground.clear(at, 0.35);
    }
  }
}

const PLACES = DISTRICTS.filter(d => d.id !== 'fields' && d.id !== 'hanjiang').map(d => ({ n: dir(d.lat, d.lon), reach: d.extent * 0.45 }));
function nearPlace(n: Vector3): boolean {
  return PLACES.some(p => Math.acos(Math.min(1, n.dot(p.n))) * R < p.reach);
}

/** One to three egrets around a field. */
function egrets(ctx: Ctx, n: Vector3, seed: number): void {
  const r = mulberry32(seed * 13);
  const north = northAt(n);
  for (let i = 0, count = 2 + Math.floor(r() * 3); i < count; i++) {
    const p = walk(n, north.clone().applyAxisAngle(n, r() * Math.PI * 2), 0.4 + r() * 1.6);
    if (terrainHeight(p) < SEA_RADIUS + 0.3 || !ctx.ground.isClear(p, 0.3)) continue;
    addEgretSpot(p, r);
  }
}
