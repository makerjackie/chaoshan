import { Vector3 } from 'three';
import { dir, SEA_RADIUS } from '../chapter/data';
import type { Ctx } from './context';
import { Kit } from './context';
import { Matrix4 } from 'three';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { makeFrame, northAt } from './frame';
import { walk } from './layout';
import { sphereTangent } from '../sphere';
import { terrainHeight } from './terrain';
import { CS, lantern, xiashanhu } from './cskit';
import { placeModel } from './models';
import { sign } from './signs';
import { bananaPlant, longan, rock } from './foliage';

/** 渔港, the fishing harbor on the back of the planet where the Han river reaches the
 * sea: a granite quay along the bay's north shore with a pier running out to the big
 * red-headed junk (红头船, the boats that carried Teochew people to Nanyang), small
 * fishing boats at anchor, fish drying on bamboo racks, an oyster-shell wall, an
 * oyster-omelette stall, oyster stakes in the tidal flats, and a striped lighthouse on
 * the headland. Ahai waits here for his runaway goose; Ahong comes here at the end. */

const QUAY_R = SEA_RADIUS + 0.38;
const QUAY_LAT = -21.6;
const PIER_LON = 153;

/** A frame at radius `radius` over (lat, lon) facing `toward`. */
function levelFrame(lat: number, lon: number, radius: number, toward: Vector3) {
  const n = dir(lat, lon);
  return makeFrame(n.clone().multiplyScalar(radius), sphereTangent(n, toward.clone().sub(n)));
}

/* ------------------------------------------------------------------ boats */

/** The same kit drawn `s` times smaller (whole boats authored at a comfortable size). */
function scaled(k: Kit, s: number): Kit {
  const m = new Matrix4().makeScale(s, s, s);
  return new Kit(k.frame, k.s.withMatrix(m), k.d.withMatrix(m), k.f.withMatrix(m), k.g.withMatrix(m), k.c.withMatrix(m));
}

/** Procedural red-headed junk at full size: bottom of the hull at y = 0, bow toward +Z. */
export function redJunk(k: Kit): void {
  const black = '#2c2622', red = '#b5342a', wood = '#6b4a35', sail = '#8a5a3a';
  // hull: three tiers narrowing toward the keel
  k.s.box(0.7, 0.36, 3.2, 0, 0.18, -0.1, black, { jitter: 0, noFooting: true });
  k.s.box(1.06, 0.42, 3.5, 0, 0.55, -0.1, black, { jitter: 0, noFooting: true });
  k.s.box(1.18, 0.12, 3.6, 0, 0.82, -0.1, red, { jitter: 0, noFooting: true });
  k.s.box(1.22, 0.04, 3.62, 0, 0.62, -0.1, CS.white, { jitter: 0, noFooting: true });
  k.s.box(1.12, 0.2, 3.5, 0, 0.98, -0.1, wood, { jitter: 0, noFooting: true });
  // the bow: a tall blunt red face with the painted eyes, raked forward
  const bow = k.at(0, 0, 1.65, 0, -0.35, 0);
  bow.s.box(1.0, 0.95, 0.5, 0, 0.75, 0, red, { jitter: 0, noFooting: true });
  bow.s.box(0.7, 0.4, 0.4, 0, 0.25, -0.05, black, { jitter: 0, noFooting: true });
  bow.s.box(1.04, 0.08, 0.54, 0, 1.24, 0, CS.lanternGold, { jitter: 0, noFooting: true });
  for (const sx of [-1, 1]) {
    k.s.ball(0.16, sx * 0.58, 0.95, 1.45, CS.white, { detail: 1, scale: [0.25, 0.8, 1.2], jitter: 0 });
    k.s.ball(0.085, sx * 0.62, 0.95, 1.5, '#1d1a18', { detail: 0, scale: [0.25, 1, 1], jitter: 0 });
    k.s.box(0.03, 0.04, 0.34, sx * 0.62, 1.12, 1.44, '#1d1a18', { rot: [0.25, 0, 0], jitter: 0, noFooting: true });
  }
  k.s.box(0.08, 0.5, 0.08, 0, 1.45, 1.95, red, { rot: [0.5, 0, 0], jitter: 0, noFooting: true });
  // the stern castle: high, red with a gold band, a small window and a rudder
  const stern = k.at(0, 0, -1.75);
  stern.s.box(1.16, 0.9, 0.62, 0, 1.25, 0, red, { jitter: 0, noFooting: true });
  stern.s.box(1.2, 0.08, 0.66, 0, 1.72, 0, CS.lanternGold, { jitter: 0, noFooting: true });
  stern.s.box(1.0, 0.36, 0.04, 0, 1.25, -0.32, CS.lacquer, { jitter: 0, noFooting: true });
  stern.s.ball(0.15, 0, 1.25, -0.34, CS.lanternGold, { detail: 0, scale: [1, 1, 0.2], jitter: 0 });
  stern.s.box(0.06, 0.9, 0.36, 0, 0.35, -0.4, wood, { jitter: 0, noFooting: true });
  lantern(stern, 0.45, 1.72, -0.2, 0.09, 0.08);
  // deck house amidships with a rounded mat roof
  k.s.box(0.82, 0.42, 1.0, 0, 1.3, -0.8, '#a98a5e', { jitter: 0, noFooting: true });
  k.s.barrelZ(0.44, 1.06, 0, 1.5, -0.8, '#5a4a3a', { seg: 8 });
  // three masts with brown batten sails
  const masts: [number, number, number][] = [[1.05, 1.9, 0.95], [0.05, 2.25, 1.25], [-1.2, 1.55, 0.8]];
  for (const [z, h, w] of masts) {
    k.s.cyl(0.05, h, 0, 1.0, z, wood, { seg: 6, rTop: 0.035, noFooting: true });
    // a fore-and-aft batten sail hung from the mast, swung a little to one side
    const sh = h * 0.78, sy = 1.05 + h - sh / 2 - 0.05;
    const sk = k.at(0, 0, z, 0.22);
    sk.s.box(0.025, sh, w, 0.03, sy, -w * 0.42, sail, { jitter: 0, noFooting: true });
    const battens = Math.round(sh / 0.24);
    for (let i = 0; i <= battens; i++) sk.s.box(0.045, 0.03, w + 0.08, 0.03, sy - sh / 2 + i * sh / battens, -w * 0.42, '#5e3c26', { jitter: 0, noFooting: true });
  }
  // the red pennant at the main masthead
  k.s.box(0.02, 0.12, 0.34, 0, 1.0 + 2.25 + 0.02, -0.12, red, { jitter: 0, noFooting: true });
}

/** A small Chaoshan fishing boat: blue-and-white hull, red eye, little wheelhouse, flags. */
export function fishingBoat(k: Kit, hull = '#3f74a8'): void {
  k.s.box(0.36, 0.2, 1.2, 0, 0.1, 0, hull, { jitter: 0, noFooting: true });
  k.s.box(0.54, 0.16, 1.4, 0, 0.27, 0, CS.white, { jitter: 0, noFooting: true });
  k.s.box(0.58, 0.05, 1.44, 0, 0.36, 0, hull, { jitter: 0, noFooting: true });
  k.s.box(0.4, 0.3, 0.3, 0, 0.32, 0.78, CS.white, { rot: [-0.5, 0, 0], jitter: 0, noFooting: true });
  for (const sx of [-1, 1]) k.s.ball(0.05, sx * 0.29, 0.34, 0.6, CS.red, { detail: 0, scale: [0.3, 1, 1.4], jitter: 0 });
  k.s.box(0.36, 0.34, 0.36, 0, 0.55, -0.3, CS.white, { jitter: 0, noFooting: true });
  k.s.box(0.3, 0.1, 0.02, 0, 0.62, -0.115, '#3a4a5a', { jitter: 0, noFooting: true });
  k.s.box(0.42, 0.04, 0.42, 0, 0.74, -0.3, CS.red, { jitter: 0, noFooting: true });
  k.s.rod(0, 0.4, 0.2, 0, 1.2, 0.2, 0.014, '#d8d0c0', { seg: 3, noFooting: true });
  for (let i = 0; i < 3; i++) k.s.box(0.01, 0.08, 0.14, 0, 1.12 - i * 0.12, 0.27, i % 2 ? CS.yellow : CS.red, { jitter: 0, noFooting: true });
  k.s.cyl(0.12, 0.12, 0.05, 0.38, 0.3, '#c9a46a', { seg: 7, rTop: 0.14, noFooting: true });
  k.s.box(0.3, 0.04, 0.3, 0.05, 0.4, -0.65, '#5a7a6a', { jitter: 0.05, noFooting: true });
}

/* ------------------------------------------------------------------ the quay */

function quay(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  // granite quay in slices along the shore, top at QUAY_R, seaward face down to the bed
  const lons: number[] = [];
  for (let lon = 145.5; lon <= 162.5; lon += 1.5) lons.push(lon);
  lons.forEach((lon, i) => {
    const f = levelFrame(QUAY_LAT, lon, QUAY_R, dir(-40, lon));
    const k = b.kit(f, 'harbor');
    const w = 1.5 * 0.244 * Math.cos(QUAY_LAT * Math.PI / 180) + 0.02;
    k.s.box(w, 0.9, 1.05, 0, -0.45, 0, i % 2 ? CS.granite : shade(CS.granite, -0.05), { jitter: 0.004, noFooting: true });
    k.s.box(w, 0.08, 0.16, 0, 0.0, 0.5, CS.graniteDark, { jitter: 0, noFooting: true });
    for (let j = 0; j < 3; j++) k.s.box(w + 0.005, 0.02, 0.02, 0, -0.18 - j * 0.2, 0.53, shade(CS.granite, -0.15), { jitter: 0, noFooting: true });
    k.c.box(w, 0.9, 1.05, 0, -0.45, 0);
    if (i % 3 === 1) {
      // a cast-iron bollard and an old tyre fender
      k.s.cyl(0.07, 0.18, 0.0, 0, 0.38, '#2c2a2a', { seg: 8, noFooting: true });
      k.s.cyl(0.1, 0.04, 0.0, 0.17, 0.38, '#2c2a2a', { seg: 8, noFooting: true });
      k.s.cyl(0.14, 0.06, 0.0, -0.25, 0.54, '#222', { rot: [Math.PI / 2, 0, 0], seg: 10, noFooting: true });
    }
  });
  ground.clear(dir(QUAY_LAT, 154), 2.6);
  ground.clear(dir(QUAY_LAT, 148), 1.8);
  ground.clear(dir(QUAY_LAT, 160), 1.8);

  // the pier out to the junk
  const pierFrom = -23.2, pierTo = -29.6;
  for (let lat = pierFrom; lat > pierTo; lat -= 0.8) {
    const mid = lat - 0.4;
    const f = levelFrame(mid, PIER_LON, QUAY_R, dir(-60, PIER_LON));
    const k = b.kit(f, 'harbor');
    k.s.box(1.15, 0.12, 0.8 * 0.244 + 0.01, 0, -0.06, 0, Math.round(lat * 2) % 2 ? CS.granite : shade(CS.granite, -0.04), { jitter: 0, noFooting: true });
    k.c.box(1.15, 0.14, 0.21, 0, -0.07, 0);
    for (const sx of [-0.45, 0.45]) {
      k.s.cyl(0.09, 0.8, sx, -0.88, 0, CS.graniteDark, { seg: 6, noFooting: true });
      k.s.rod(sx * 1.2, 0, 0, sx * 1.2, 0.22, 0, 0.03, '#2c2a2a', { seg: 5, noFooting: true });
      k.c.box(0.1, 0.5, 0.21, sx * 1.22, 0.25, 0);
    }
  }
  const end = levelFrame(pierTo + 0.3, PIER_LON, QUAY_R, dir(-60, PIER_LON));
  const ek = b.kit(end, 'harbor');
  ek.s.box(1.6, 0.12, 0.5, 0, -0.06, 0.15, CS.granite, { jitter: 0, noFooting: true });
  ek.c.box(1.6, 0.14, 0.5, 0, -0.07, 0.15);
  for (const sx of [-0.7, 0.7]) ek.s.cyl(0.07, 0.2, sx, 0, 0.32, '#2c2a2a', { seg: 8, noFooting: true });
  lantern(ek.at(-0.72, 0, 0.38), 0, 1.2, 0, 0.1, 0.06);
  ek.s.rod(-0.72, 0, 0.38, -0.72, 1.22, 0.38, 0.03, CS.timber, { seg: 5, noFooting: true });
  b.spots.farewell = ek.anchor(0, 0, 0.1, 0, 1);

  // the junk moored along the pier's east side, bow to the sea
  const JS = 0.66;
  const junkFrame = levelFrame(-28.6, PIER_LON + 2.85, SEA_RADIUS - 0.36 * JS, dir(-60, PIER_LON + 2.85));
  const jk = b.kit(junkFrame, 'harbor');
  placeModel(ctx, 'redboat', jk, { height: 3.35 * JS, collider: [1.2 * JS, 1.6 * JS, 3.9 * JS], fallback: k => redJunk(scaled(k, JS)) });
  // mooring lines from the junk to the pier bollards, and a gangplank
  jk.s.cable(-0.4, 0.66, 0.6, -0.55, 0.62, 1.1, 0.06, 0.01, '#c9a46a', 4);
  jk.s.cable(-0.4, 0.66, -0.7, -0.55, 0.62, -1.0, 0.06, 0.01, '#c9a46a', 4);
  jk.s.box(0.4, 0.03, 0.18, -0.5, 0.64, -0.15, CS.timber, { rot: [0, 0, 0.1], jitter: 0, noFooting: true });

  // fishing boats at anchor around the bay
  const boats: [number, number, number, string][] = [[-29.5, 146.5, 30, '#3f74a8'], [-31, 160.5, 200, '#2f8a7a'], [-35.5, 148.5, 300, '#3f74a8'], [-33.5, 165, 120, '#c8402f'], [-24.6, 149.2, 250, '#2f8a7a']];
  for (const [lat, lon, yaw, hull] of boats) {
    const n = dir(lat, lon);
    const f = makeFrame(n.clone().multiplyScalar(SEA_RADIUS - 0.12), sphereTangent(n, northAt(n)));
    placeModel(ctx, 'fishboat', b.kit(f, 'harbor'), { yaw: yaw * Math.PI / 180, height: 0.85, collider: [0.48, 0.5, 1.15], fallback: k => fishingBoat(scaled(k, 0.8), hull) });
  }
}

/* ------------------------------------------------------------- along the shore */

function dryingRack(k: Kit, r: () => number, len = 1.6): void {
  for (const x of [-len / 2, len / 2]) for (const z of [-0.2, 0.2]) k.s.rod(x, 0, z, x, 1.05, z * 0.6, 0.02, '#b8a25e', { seg: 3 });
  for (const y of [0.98, 0.7]) for (const z of [-0.14, 0.14]) k.s.rod(-len / 2, y, z, len / 2, y, z, 0.014, '#a8944f', { seg: 3 });
  for (const y of [0.98, 0.7]) for (let i = 0; i < Math.floor(len / 0.13); i++) {
    const x = -len / 2 + 0.08 + i * 0.13, z = i % 2 ? 0.14 : -0.14;
    k.s.box(0.035, 0.22, 0.07, x, y - 0.12, z, i % 3 ? '#c9cfd2' : '#aeb8bc', { rot: [0, 0, (r() - 0.5) * 0.2], jitter: 0.03 });
  }
  k.c.box(len, 1.1, 0.5, 0, 0.55, 0);
}

/** 蚝壳墙: a garden wall built of oyster shells set in lime mortar. */
function oysterWall(k: Kit, r: () => number, len = 2.2, h = 0.85): void {
  k.s.box(len, h, 0.28, 0, h / 2, 0, '#bdb4a2', { jitter: 0.01 });
  k.s.box(len + 0.06, 0.08, 0.34, 0, h + 0.04, 0, CS.tileDark, { jitter: 0 });
  const cols = Math.floor(len / 0.11), rows = Math.floor(h / 0.1);
  for (const z of [0.15, -0.15]) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (r() < 0.45) continue;
    const x = -len / 2 + 0.06 + i * 0.11 + (j % 2) * 0.05, y = 0.06 + j * 0.1;
    k.s.octa(0.055, x, y, z, r() < 0.5 ? '#e8e2d6' : '#cfc7b8', { scale: [1.2, 0.8, 0.35], rot: [0, 0, r() * 3], jitter: 0.04 });
  }
  k.c.box(len, h + 0.1, 0.3, 0, (h + 0.1) / 2, 0);
}

function lighthouse(ctx: Ctx, lat: number, lon: number): void {
  const k = ctx.b.kit(ctx.b.place(lat, lon, 220), 'harbor');
  k.s.box(1.1, 0.3, 1.1, 0, 0.15, 0, CS.granite, { jitter: 0.01 });
  const bands = 6, h = 2.7;
  for (let i = 0; i < bands; i++) {
    const r0 = 0.42 - 0.12 * i / bands, r1 = 0.42 - 0.12 * (i + 1) / bands;
    k.s.cyl(r0, h / bands, 0, 0.3 + i * h / bands, 0, i % 2 ? CS.white : CS.red, { seg: 12, rTop: r1, noFooting: true });
  }
  const top = 0.3 + h;
  k.s.cyl(0.42, 0.06, 0, top, 0, '#2c2a2a', { seg: 12, noFooting: true });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.s.rod(Math.cos(a) * 0.4, top, Math.sin(a) * 0.4, Math.cos(a) * 0.4, top + 0.22, Math.sin(a) * 0.4, 0.01, '#2c2a2a', { seg: 3, noFooting: true }); }
  k.d.cyl(0.2, 0.34, 0, top + 0.06, 0, '#fff2b0', { seg: 10, glow: GLOW.lighthouse, noFooting: true, jitter: 0 });
  k.s.cone(0.28, 0.26, 0, top + 0.4, 0, CS.red, { seg: 10 });
  k.s.ball(0.05, 0, top + 0.68, 0, '#2c2a2a', { detail: 0 });
  addHalo(k.p(0, top + 0.23, 0), 1.6, GLOW.lighthouse);
  // keeper's hut
  k.s.box(0.8, 0.7, 0.6, 0.75, 0.35, 0.4, CS.white, { jitter: 0.01 });
  k.s.gable(0.9, 0.3, 0.7, 0.75, 0.7, 0.4, CS.red, { rot: [0, Math.PI / 2, 0] });
  k.s.box(0.24, 0.42, 0.02, 0.75, 0.21, 0.71, '#3a5a7a', { jitter: 0 });
  k.c.cyl(0.45, top + 0.5, 0, 0, 0, undefined, { seg: 10 });
  k.c.box(0.8, 1.0, 0.6, 0.75, 0.5, 0.4);
}

function oysterStall(ctx: Ctx, k: Kit): void {
  // a hand cart with a charcoal stove and the big flat iron pan, stools, a striped umbrella
  k.s.box(1.1, 0.06, 0.55, 0, 0.72, 0, '#7a5a3a', { jitter: 0 });
  for (const x of [-0.5, 0.5]) for (const z of [-0.22, 0.22]) k.s.box(0.05, 0.72, 0.05, x, 0.36, z, '#5a4a3a', { jitter: 0 });
  for (const sx of [-1, 1]) k.s.cyl(0.18, 0.04, sx * 0.58, 0.18, 0, '#2c2a2a', { rot: [0, 0, Math.PI / 2], seg: 10 });
  k.s.cyl(0.18, 0.18, -0.2, 0.75, 0, '#4a4440', { seg: 10, noFooting: true });
  k.d.cyl(0.15, 0.04, -0.2, 0.86, 0, '#ff8a3a', { seg: 10, glow: GLOW.stove, noFooting: true, jitter: 0 });
  k.s.cyl(0.26, 0.03, -0.2, 0.93, 0, '#222', { seg: 12, noFooting: true });
  k.s.cyl(0.2, 0.02, -0.2, 0.955, 0, '#d9a441', { seg: 10, noFooting: true });
  for (let i = 0; i < 6; i++) k.s.ball(0.025, -0.2 + Math.cos(i) * 0.12, 0.97, Math.sin(i * 1.7) * 0.1, '#cfc7b8', { detail: 0, scale: [1, 0.5, 1] });
  // bowls of oysters, eggs, a bottle of fish sauce
  k.s.cyl(0.1, 0.06, 0.25, 0.75, -0.1, CS.white, { seg: 8, noFooting: true });
  for (let i = 0; i < 4; i++) k.s.ball(0.03, 0.22 + (i % 2) * 0.06, 0.82, -0.12 + (i > 1 ? 0.05 : 0), '#d8d2c4', { detail: 0 });
  for (let i = 0; i < 3; i++) k.s.ball(0.035, 0.36, 0.79, 0.1 - i * 0.07, '#f0e6d0', { detail: 0, scale: [1, 1.25, 1] });
  k.s.cyl(0.03, 0.14, 0.45, 0.75, 0.15, '#5a3a20', { seg: 6, noFooting: true });
  k.s.cyl(0.015, 2.0, 0.6, 0, -0.3, '#d8d0c0', { seg: 4 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    k.s.box(0.62, 0.02, 0.36, 0.6 + Math.cos(a) * 0.3, 1.86, -0.3 + Math.sin(a) * 0.3, i % 2 ? CS.red : CS.white, { rot: [0, -a, 0.28], jitter: 0 });
  }
  sign(k, '蚝烙', 0.5, 0.2, 0, 0.6, 0.29, { bg: CS.red, fg: CS.white, font: 'kai', weight: 800 });
  for (const [x, z] of [[0.2, 0.75], [-0.4, 0.75]]) {
    k.s.cyl(0.12, 0.25, x, 0, z, '#3f6f8f', { seg: 8 });
  }
  k.c.box(1.2, 0.95, 0.65, 0, 0.47, 0);
  void ctx;
}

function goodsAndNets(ctx: Ctx, k: Kit, r: () => number): void {
  // stacked bamboo baskets, a net hung on two poles, glass floats, a coil of rope
  for (let i = 0; i < 3; i++) k.s.cyl(0.2, 0.22, -0.6 + i * 0.05, i * 0.2, 0, '#c9a46a', { seg: 9, rTop: 0.24 });
  for (const x of [0.4, 1.6]) k.s.rod(x, 0, 0, x, 1.3, 0, 0.025, CS.timber, { seg: 4 });
  for (let i = 0; i < 6; i++) k.s.box(1.2, 0.012, 0.01, 1.0, 1.25 - i * 0.18, 0.02 + (i % 2) * 0.02, '#5a6a5a', { rot: [0, 0, (i % 2 - 0.5) * 0.04], jitter: 0 });
  for (let i = 0; i < 7; i++) k.s.box(0.01, 1.0, 0.01, 0.45 + i * 0.18, 0.78, 0.02, '#5a6a5a', { jitter: 0 });
  for (let i = 0; i < 4; i++) k.d.ball(0.06, 0.6 + i * 0.25, 0.32, 0.04, i % 2 ? '#7fc0b0' : '#e0a62e', { detail: 0, jitter: 0 });
  k.s.cyl(0.18, 0.08, -0.2, 0, 0.5, '#c9a46a', { seg: 10, rTop: 0.16 });
  k.c.box(1.5, 1.3, 0.2, 1.0, 0.65, 0);
  void ctx; void r;
}

export function buildHarbor(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;

  // a sand and shell beach around the bay, under the shallow water too
  ground.disc(dir(-40, 152), 5.3, 5.3, '#d8caa0', { lift: 0.0, segments: 40 });
  ground.disc(dir(-47, 166), 4.4, 4.4, '#cdbf98', { lift: 0.0, segments: 32 });

  quay(ctx);

  // Ahai on the quay with his empty goose basket, looking out over the bay
  const ahaiK = b.kit(levelFrame(-21.4, 150.2, QUAY_R, dir(-30, 156)), 'harbor');
  b.npcs.ahai = ahaiK.anchor(0, 0, 0, 0, 1);
  const basket = ahaiK.at(0.5, 0, 0.1);
  basket.s.cyl(0.2, 0.32, 0, 0, 0, '#c9a46a', { seg: 10, rTop: 0.25, noFooting: true });
  for (let i = 0; i < 4; i++) basket.s.box(0.52, 0.012, 0.012, 0, 0.06 + i * 0.08, 0, '#a8844f', { rot: [0, i * 0.8, 0], jitter: 0, noFooting: true });
  basket.s.rod(-0.24, 0.32, 0, 0.24, 0.32, 0, 0.015, '#8f6a3f', { seg: 3, noFooting: true });
  for (let i = 0; i < 3; i++) basket.s.box(0.08, 0.01, 0.03, -0.2 + i * 0.25, 0.005, 0.3 + i * 0.05, '#f2efe6', { rot: [0, i, 0], jitter: 0, noFooting: true });
  basket.c.box(0.5, 0.4, 0.5, 0, 0.2, 0);

  // the old captain mending nets on a crate by the bollards
  const capK = b.kit(levelFrame(-21.0, 158.8, QUAY_R, dir(-30, 156)), 'harbor');
  capK.s.box(0.4, 0.3, 0.34, 0, 0.15, -0.05, '#7a5a3a', { jitter: 0.02, noFooting: true });
  capK.c.box(0.4, 0.3, 0.34, 0, 0.15, -0.05);
  for (let i = 0; i < 5; i++) capK.s.box(0.9, 0.012, 0.6, 0.55, 0.02 + i * 0.012, 0.25, i % 2 ? '#4f6a5e' : '#5d786a', { rot: [0, 0.3 + i * 0.1, 0], jitter: 0.04, noFooting: true });
  for (let i = 0; i < 3; i++) capK.d.ball(0.05, 0.4 + i * 0.25, 0.06, 0.45, '#e0a62e', { detail: 0, jitter: 0 });
  b.npcs.captain = capK.anchor(0, 0, 0.3, 0, 1);

  // back of the quay: drying racks, an oyster-shell wall, nets and baskets
  dryingRack(b.kit(b.place(-17.2, 152.0, 95), 'harbor'), r, 1.8);
  dryingRack(b.kit(b.place(-16.4, 157.6, 80), 'harbor'), r, 1.5);
  oysterWall(b.kit(b.place(-14.6, 150.5, 180), 'harbor'), r, 2.4);
  oysterWall(b.kit(b.place(-13.6, 160.5, 160), 'harbor'), r, 1.4, 0.75);
  goodsAndNets(ctx, b.kit(b.place(-19.0, 155.2, 180), 'harbor'), r);
  for (const [lat, lon] of [[-18.0, 148.5], [-17.5, 161.5]]) ground.clear(dir(lat, lon), 0.9);

  // the oyster-omelette stall at the east end of the quay
  const stall = b.kit(b.place(-18.2, 162.4, 200), 'harbor');
  oysterStall(ctx, stall);
  b.npcs.oyster = stall.anchor(0, 0, -0.62, 0, 1);
  ground.clear(dir(-18.2, 162.4), 1.4);

  // Ahai's family: a small fisher's 下山虎 back from the quay
  const houseFrame = b.place(-15.2, 146.6, 160);
  const house = b.kit(houseFrame, 'harbor');
  const info = xiashanhu(house, { w: 3.6, d: 3.2, gable: 'water', couplet: 2 });
  b.paths.home_ahai = [house.p(info.door[0], 0, info.door[2] + 0.2)];
  ground.clear(dir(-14.2, 146.3), 2.6);
  ground.paved(houseFrame, -1.6, 1.6, 0.2, 1.6, [CS.granite, shade(CS.granite, -0.05)], { cell: 0.4, lift: 0.02 });

  lighthouse(ctx, -24.8, 170.6);
  ground.clear(dir(-24.8, 170.6), 1.5);

  // oyster stakes (蚝桩) in rows across the eastern tidal flats
  for (let row = 0; row < 4; row++) {
    const start = dir(-45 - row * 1.6, 160.5);
    const east = new Vector3().crossVectors(northAt(start), start).normalize();
    for (let i = 0; i < 9; i++) {
      const n = walk(start, east, i * 0.38 + (row % 2) * 0.18);
      const g = terrainHeight(n);
      if (g > SEA_RADIUS - 0.05) continue;
      const k = b.kit(makeFrame(n.clone().multiplyScalar(g), sphereTangent(n, northAt(n))), 'harbor');
      const h = SEA_RADIUS - g + 0.16 + r() * 0.06;
      k.s.box(0.07, h, 0.07, 0, h / 2, 0, i % 3 ? '#9d988b' : '#7f7a70', { rot: [0, r(), (r() - 0.5) * 0.15], jitter: 0, noFooting: true });
      k.s.octa(0.05, 0, h - 0.02, 0.03, '#e8e2d6', { scale: [1.2, 0.7, 0.5], jitter: 0.05 });
    }
  }

  // a few rocks on the headland and greens behind the houses
  for (const [lat, lon] of [[-27.5, 168], [-23, 173], [-28.8, 171.5]]) rock(b.kit(b.place(lat, lon, r() * 360), 'harbor'), r, 0.35 + r() * 0.2);
  for (const [lat, lon] of [[-12.8, 152.5], [-13.2, 143.5]]) longan(b.kit(b.place(lat, lon, r() * 360), 'harbor'), r, 1.05);
  for (const [lat, lon] of [[-16.8, 141.8], [-12.5, 157.5]]) bananaPlant(b.kit(b.place(lat, lon, r() * 360), 'harbor'), r, 1);
  void C;
}
