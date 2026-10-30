import { Vector3 } from 'three';
import { dir, PLANET_RADIUS } from '../chapter/data';
import type { Ctx, Kit } from './context';
import { mix, shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { makeFrame } from './frame';
import { groundAt, sampleLine, smoothLine, subDir } from './layout';
import { CS, tiledRoof } from './cskit';
import { sign } from './signs';

/** 茶山: the tea mountain over the north pole, like Phoenix Mountain (凤凰山): contour
 * terraces of clipped tea hedges ringing the slope, stone steps from the village road to
 * the summit where one old single-trunk dancong tree stands by its stone tablet, and a
 * tea shed with bamboo withering trays and a charcoal roasting stove. Mist drifts up the
 * slope. Terrain: the HILLS entry at lat 70, lon −35 in terrain.ts. */

const ZONE = 'teahill';
const SUMMIT = dir(70, -35);
const ROAD_END = dir(61, -29);
const TEA = ['#3f6b3d', '#4a7a42', '#557f45', '#5e8a4b'];
const TERRACE = '#9a8a62';
const BAMBOO = '#c9a75e', BAMBOO_DARK = '#a8873f';
const DEG = Math.PI / 180;
const SHED = dir(63.5, -19);

/** Point at angular distance `d` (deg) from the summit, at angle `phi` around it. */
function around(u: Vector3, v: Vector3, d: number, phi: number): Vector3 {
  return SUMMIT.clone().multiplyScalar(Math.cos(d * DEG)).addScaledVector(u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v, Math.sin(phi)), Math.sin(d * DEG)).normalize();
}

/** One clipped tea hedge segment, long along local Z. */
function hedge(k: Kit, r: () => number, len: number): void {
  const c = TEA[Math.floor(r() * TEA.length)];
  // flat-topped, clipped: wide and low, long enough to touch its neighbours
  k.f.ball(0.22, 0, 0.15, 0, c, { sway: 0.12, swayHeight: 0.6, detail: 0, scale: [1.1, 0.7, len / 0.34] });
  if (r() > 0.75) k.f.ball(0.08, (r() - 0.5) * 0.12, 0.33, (r() - 0.5) * len * 0.6, mix(c, '#c8e08a', 0.45), { sway: 0.15, swayHeight: 0.6, detail: 0, scale: [1.3, 0.5, 1.3] });
}

/** The old dancong tree: one gnarled trunk, a few twisting limbs, an open crown. */
function oldTeaTree(k: Kit, r: () => number): void {
  const bark = '#7a6650';
  k.s.taper(0, -0.05, 0, 0.12, 0.9, 0.05, 0.16, 0.1, bark, { seg: 6 });
  const tips: [number, number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + 0.4;
    const end: [number, number, number] = [0.12 + Math.cos(a) * 0.7, 1.5 + r() * 0.3, 0.05 + Math.sin(a) * 0.7];
    k.s.taper(0.12, 0.85, 0.05, end[0], end[1], end[2], 0.08, 0.035, bark, { seg: 5 });
    tips.push(end);
  }
  for (const [x, y, z] of tips) {
    k.f.ball(0.45, x, y + 0.15, z, TEA[1], { sway: 0.4, swayHeight: 2.2, detail: 1, scale: [1.2, 0.7, 1.2] });
    k.f.ball(0.3, x * 0.8, y + 0.42, z * 0.8, TEA[3], { sway: 0.4, swayHeight: 2.2, detail: 0, scale: [1.2, 0.7, 1.2] });
  }
  // a few white camellia-like tea flowers
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = tips[i % tips.length];
    k.d.ball(0.035, x + (r() - 0.5) * 0.5, y + 0.05 + r() * 0.4, z + (r() - 0.5) * 0.5, i % 3 ? CS.white : '#f6e7a0', { detail: 0, jitter: 0 });
  }
  k.c.cyl(0.2, 1.2, 0.05, 0, 0.02, undefined, { seg: 6 });
  // the stone tablet and a low ring of stones
  const t = k.at(0.75, 0, 0.55, -0.6);
  t.s.box(0.36, 0.6, 0.1, 0, 0.3, 0, CS.granite, { jitter: 0 });
  t.s.box(0.42, 0.08, 0.14, 0, 0.62, 0, CS.graniteDark, { jitter: 0 });
  sign(t, '宋种', 0.24, 0.42, 0, 0.32, 0.055, { bg: CS.granite, fg: '#3a3a3a', font: 'kai', vertical: true, weight: 800 });
  t.c.box(0.36, 0.66, 0.12, 0, 0.33, 0);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    k.s.ball(0.09 + r() * 0.04, Math.cos(a) * 0.62, 0.03, Math.sin(a) * 0.62, i % 2 ? CS.granite : CS.graniteDark, { detail: 0, scale: [1.3, 0.7, 1] });
  }
}

/** 茶寮: the tea shed, open on +Z: bamboo posts, a grey tiled roof, withering trays on racks,
 * a charcoal stove with a roasting wok, sacks of leaves. */
function teaShed(k: Kit): void {
  const W = 2.2, D = 1.5, H = 1.75;
  k.s.box(W + 0.2, 0.12, D + 0.2, 0, 0.06, -D / 2, '#b9ad94', { jitter: 0.01 });
  for (const [x, z] of [[-W / 2, 0], [W / 2, 0], [-W / 2, -D], [W / 2, -D], [0, -D]] as const) {
    k.s.cyl(0.05, H, x, 0, z, BAMBOO, { seg: 6, jitter: 0 });
    k.c.cyl(0.06, H, x, 0, z, undefined, { seg: 5 });
  }
  // back wall of woven bamboo
  k.s.box(W, H - 0.1, 0.05, 0, (H - 0.1) / 2 + 0.05, -D, '#b99a5a', { jitter: 0 });
  for (let i = 0; i < 10; i++) k.s.box(W, 0.015, 0.06, 0, 0.2 + i * 0.15, -D, i % 2 ? BAMBOO_DARK : '#d0b06a', { jitter: 0 });
  k.c.box(W, H, 0.1, 0, H / 2, -D);
  tiledRoof(k, W, D, H, 0.55, 0, -D / 2, { mosaic: 0, overhang: 0.25 });
  // withering racks: three tiers of big round bamboo trays heaped with leaves
  const rack = k.at(-0.55, 0, -0.95);
  for (const s of [-1, 1]) rack.s.box(0.04, 1.2, 0.04, s * 0.45, 0.6, 0, BAMBOO_DARK, { jitter: 0 });
  for (let t = 0; t < 3; t++) {
    rack.s.cyl(0.42, 0.04, 0, 0.3 + t * 0.38, 0, BAMBOO, { seg: 12, jitter: 0, noFooting: true });
    rack.s.cyl(0.36, 0.04, 0, 0.33 + t * 0.38, 0, t === 0 ? '#5a6b3a' : t === 1 ? '#6b7a42' : '#7f8a4a', { seg: 10, jitter: 0, noFooting: true });
  }
  rack.c.box(0.9, 1.2, 0.84, 0, 0.6, 0);
  // the stove: red clay with a glowing mouth, a big iron wok on top
  const st = k.at(0.55, 0, -0.75);
  st.s.cyl(0.32, 0.55, 0, 0, 0, '#8f3b2a', { seg: 10, rTop: 0.3 });
  st.d.box(0.2, 0.14, 0.02, 0, 0.18, 0.31, '#ff7a2a', { glow: GLOW.stove, jitter: 0 });
  st.s.cyl(0.36, 0.12, 0, 0.53, 0, '#2f2f34', { seg: 12, rTop: 0.42, jitter: 0, noFooting: true });
  st.s.cyl(0.32, 0.03, 0, 0.6, 0, '#4a5530', { seg: 10, jitter: 0, noFooting: true });
  st.c.cyl(0.38, 0.7, 0, 0, 0, undefined, { seg: 8 });
  addHalo(st.p(0, 0.25, 0.4), 0.6, GLOW.stove);
  // sacks of finished tea and a pair of picking baskets
  for (let i = 0; i < 3; i++) k.s.ball(0.18, 0.95 - i * 0.05, 0.2, -0.3 - i * 0.32, '#d8ccaa', { detail: 0, scale: [1, 1.3, 1] });
  for (const x of [-1.2, 1.25]) {
    k.s.cyl(0.15, 0.3, x, 0, 0.35, BAMBOO, { seg: 8, rTop: 0.18 });
    k.s.cyl(0.14, 0.04, x, 0.266, 0.35, TEA[2], { seg: 8, jitter: 0, noFooting: true });
  }
  // the name board
  k.s.box(0.8, 0.22, 0.04, 0, H + 0.1, 0.1, CS.lacquer, { jitter: 0, noFooting: true });
  sign(k, '凤凰单丛', 0.72, 0.17, 0, H + 0.1, 0.125, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 800 });
}

export function buildTeahill(ctx: Ctx): void {
  const { b, ground } = ctx;
  const r = b.random;
  // a basis around the summit: u toward the road end, v sideways
  const u = ROAD_END.clone().projectOnPlane(SUMMIT).normalize();
  const v = new Vector3().crossVectors(SUMMIT, u).normalize();
  const gap = 0.32; // radians either side of the path kept open for the steps

  // ---- terraces: a soil ledge painted along each contour, a row of clipped hedges on it
  const rings = [3.2, 5.4, 7.6, 9.8, 12.0, 14.2];
  for (const [ri, d] of rings.entries()) {
    const span = Math.PI * 2 - gap * 2;
    const circumference = 2 * Math.PI * Math.sin(d * DEG) * PLANET_RADIUS;
    const steps = Math.max(10, Math.round(circumference / 0.55));
    const line: Vector3[] = [];
    for (let i = 0; i <= 40; i++) line.push(around(u, v, d + 0.35, gap + span * i / 40));
    ground.ribbon(line, 0.42, TERRACE, { lift: 0.015, register: false, style: { rough: 0.5, mottle: 0.4, layer: 1 } });
    for (let i = 0; i < steps; i++) {
      const phi = gap + span * (i + 0.5) / steps;
      if (ri >= 5 && Math.abs(Math.sin(phi * 3 + ri)) < 0.15) continue; // ragged lower edge
      const n = around(u, v, d, phi);
      if (n.distanceTo(SHED) * PLANET_RADIUS < 2.4) continue;
      const along = around(u, v, d, phi + 0.02).sub(n);
      const k = b.kit(makeFrame(groundAt(n, -0.02), along), ZONE);
      hedge(k, r, Math.min(0.6, circumference / steps * 1.05));
    }
  }
  ground.clear(SUMMIT, 4.6);

  // ---- stone steps from the road end straight up to the summit
  const path = sampleLine(smoothLine([ROAD_END, around(u, v, 6, 0.04), SUMMIT].map(p => p.clone()), 6), 0.3);
  ground.ribbon(path, 0.62, '#b8ad96', { lift: 0.02, style: { rough: 0.3, layer: 1 } });
  for (let i = 1; i < path.length - 3; i++) {
    const n = path[i], next = path[i + 1];
    const k = b.kit(makeFrame(groundAt(n, 0), next.clone().sub(n)), ZONE);
    k.s.box(0.62, 0.07, 0.24, 0, 0.0, 0, i % 2 ? CS.granite : CS.graniteDark, { jitter: 0.03 });
  }

  // ---- the summit: the old tea tree, a bench to look out from
  const top = b.kit(makeFrame(groundAt(SUMMIT, 0), u.clone().negate()), ZONE);
  oldTeaTree(top, r);
  const bench = top.down(-0.9, 0.7, 0.5);
  bench.s.box(0.8, 0.06, 0.25, 0, 0.3, 0, CS.granite, { jitter: 0 });
  for (const s of [-1, 1]) bench.s.box(0.1, 0.3, 0.2, s * 0.3, 0.15, 0, CS.graniteDark, { jitter: 0 });
  bench.c.box(0.8, 0.34, 0.25, 0, 0.17, 0);

  // ---- the tea shed on its little level beside the road end, the farmer at the stove
  const shedDir = SHED;
  const toPath = ROAD_END.clone().sub(shedDir).projectOnPlane(shedDir);
  const shedFrame = makeFrame(groundAt(shedDir, 0), toPath);
  const shed = b.kit(shedFrame, ZONE);
  ground.disc(subDir(shedFrame, 0, 0.1), 1.9, 1.6, '#c9b98f', { frame: shedFrame, lift: 0.014, segments: 18 });
  ground.clear(shedDir, 2.0);
  teaShed(shed);
  b.npcs.teafarmer = shed.anchor(0.55, 0, -0.1, 0, 1);
  // a straw hat on a post and drying tea spread on a mat out front
  shed.s.rod(-1.45, 0, 0.6, -1.45, 1.1, 0.6, 0.03, BAMBOO_DARK, { seg: 4 });
  shed.s.cone(0.24, 0.13, -1.45, 1.08, 0.6, '#d9c58a', { seg: 10 });
  shed.s.box(1.1, 0.012, 0.7, 0.2, 0.018, 0.95, '#c9a75e', { jitter: 0, noFooting: true });
  for (let i = 0; i < 18; i++) shed.s.ball(0.05, -0.25 + (i % 6) * 0.18, 0.03, 0.72 + Math.floor(i / 6) * 0.2, shade('#6b6a3a', (i % 3) * 0.05), { detail: 0, scale: [1.2, 0.35, 1] });

  // pickers' baskets left at the ends of two rows
  for (const [d, phi] of [[7.6, gap + 0.15], [12.0, Math.PI * 2 - gap - 0.12]] as const) {
    const n = around(u, v, d + 0.5, phi);
    const k = b.kit(makeFrame(groundAt(n, 0), u), ZONE);
    k.s.cyl(0.14, 0.28, 0, 0, 0, BAMBOO, { seg: 8, rTop: 0.17 });
    k.s.cyl(0.13, 0.04, 0, 0.24, 0, TEA[3], { seg: 8, jitter: 0, noFooting: true });
  }
  void C;
}
