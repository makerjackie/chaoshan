import type { Ctx } from './context';
import { shade } from './kit';
import { C } from './palette';
import { sign } from './signs';
import { concretePipe, tricycle } from './props90';
import { poplar, grassTuft, bush } from './foliage';
import { subDir } from './layout';
import { scatterDisc } from './scatter';

/** The secret den on the far side: an abandoned building site with big concrete
 * drain pipes, a half-built brick wall, a sand heap, rusty rebar and a broken
 * tricycle. Ayuan hides in the big pipe, where your names are scratched inside.
 * Frame: origin at lat −24, lon 156, +Z toward the north-west. */

export function buildDen(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(-24, 156, 320);
  const k = b.kit(frame, 'den');
  const r = b.random;
  ground.disc(subDir(frame, 0, 0), 4.2, 3.6, '#cdb48a', { frame, lift: 0.015, segments: 22 });
  ground.disc(subDir(frame, 1.8, -1.6), 1.3, 1.0, '#e8d2a0', { lift: 0.025, segments: 12 });
  ground.clear(subDir(frame, 0, 0), 3.8);

  // ---- the big pipe (walk-through), two smaller stacked pipes beside it
  const big = b.on(frame, -0.4, 0.6, 0.15);
  concretePipe(big, 0.72, 2.6, 0.12);
  // names scratched inside the pipe wall
  sign(big.at(0, 0, 0, 0), '阿远到此一游', 0.9, 0.18, 0.1, 0.95, -0.6, { bg: C.concrete, fg: '#5a5a62', font: 'kai', weight: 500, worn: true });
  b.spots.den = big.anchor(1.65, 0, 0, -1, 0);
  b.paths.den_inside = [big.p(0.1, 0.16, 0)];
  const stack = b.on(frame, 1.6, 1.9, 1.4);
  concretePipe(stack, 0.45, 1.8, 0.09, shade(C.concrete, -0.05));

  // ---- half-built brick wall with a gap, sand heap with a shovel, rebar
  const wall = b.on(frame, -1.2, -2.0, -0.2);
  for (let i = 0; i < 6; i++) {
    const h = [1.1, 1.3, 0.9, 0.6, 1.0, 0.7][i];
    wall.s.box(0.48, h, 0.24, -1.2 + i * 0.5, h / 2, 0, i % 2 ? C.redBrick : C.redBrickLight, { jitter: 0.03 });
    wall.c.box(0.48, h, 0.24, -1.2 + i * 0.5, h / 2, 0);
  }
  const sand = b.on(frame, 1.8, -1.6);
  sand.s.ball(0.95, 0, -0.35, 0, '#e8d2a0', { detail: 1, scale: [1.2, 0.75, 1.0] });
  sand.c.cyl(0.9, 0.35, 0, 0, 0, undefined, { seg: 8, rTop: 0.3 });
  sand.s.rod(0.2, 0.2, 0.1, 0.6, 1.0, 0.3, 0.02, C.woodDark, { seg: 4 });
  sand.s.box(0.18, 0.02, 0.24, 0.15, 0.12, 0.05, C.ironLight, { rot: [0.9, 0, 0.3], jitter: 0 });
  const rebar = b.on(frame, 2.7, -0.4);
  for (let i = 0; i < 5; i++) rebar.s.rod(0.1 + i * 0.08, -0.1, -0.1, -0.1 + i * 0.12, 1.2 + (i % 2) * 0.3, 0.2, 0.015, C.rust, { seg: 3, jitter: 0 });
  tricycle(b.on(frame, -2.4, 1.6, 0.9));
  // the "keep out" board, hand-painted
  const board = b.on(frame, 2.6, 1.6, -0.8);
  board.s.rod(0, 0, 0, 0, 1.0, 0, 0.04, C.woodDark, { seg: 4 });
  board.s.box(0.7, 0.4, 0.04, 0, 0.95, 0.03, C.limewash, { rot: [0, 0, 0.08], jitter: 0 });
  sign(board, '工地 危险', 0.62, 0.32, 0, 0.95, 0.055, { bg: C.limewash, fg: '#b63a30', font: 'kai', weight: 700, worn: true }, 0);
  board.c.cyl(0.08, 1.0, 0, 0, 0, undefined, { seg: 4 });

  // ---- the kids' furniture: a dragged-in sofa with a split cushion, tires, a fire ring
  const sofa = b.on(frame, -0.55, -1.05, 0.12);
  const leather = '#8a4f3a', leatherDark = '#6e3c2c';
  sofa.s.box(1.5, 0.28, 0.7, 0, 0.18, 0, leatherDark, { jitter: 0.02 });
  for (const x of [-0.36, 0.36]) sofa.s.box(0.68, 0.14, 0.6, x, 0.38, 0.04, leather, { jitter: 0.03 });
  sofa.s.box(1.5, 0.5, 0.2, 0, 0.55, -0.27, leather, { rot: [-0.12, 0, 0], jitter: 0.02 });
  for (const sd of [-1, 1]) sofa.s.box(0.18, 0.42, 0.7, sd * 0.75, 0.42, 0, leatherDark, { jitter: 0.02 });
  sofa.s.box(0.22, 0.03, 0.16, 0.3, 0.455, 0.05, '#f0d27a', { rot: [0, 0.4, 0], jitter: 0 });
  sofa.s.box(0.3, 0.2, 0.02, -0.4, 0.62, -0.165, '#d9c39a', { rot: [-0.12, 0, 0.1], jitter: 0 });
  sofa.c.box(1.6, 0.6, 0.75, 0, 0.3, 0);
  // a stack of old tires and one rolled over as a stool
  const tires = b.on(frame, -2.75, -0.35);
  for (let i = 0; i < 3; i++) {
    tires.s.cyl(0.36, 0.17, 0.02 * i, i * 0.17, 0, C.coalBlack, { seg: 12, jitter: 0.03 });
    tires.s.cyl(0.18, 0.172, 0.02 * i, i * 0.17, 0, '#24242a', { seg: 10, jitter: 0 });
  }
  tires.c.cyl(0.38, 0.52, 0, 0, 0, undefined, { seg: 8 });
  const tire = b.on(frame, 0.65, -2.0, 0.6);
  tire.s.cyl(0.32, 0.15, 0, 0.32, 0, C.coalBlack, { rot: [Math.PI / 2, 0, 0], seg: 12, jitter: 0 });
  tire.s.cyl(0.16, 0.155, 0, 0.32, 0, '#24242a', { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
  const fire = b.on(frame, -2.05, -1.2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; fire.s.box(0.22, 0.08, 0.12, Math.cos(a) * 0.32, 0.04, Math.sin(a) * 0.32, i % 2 ? C.redBrick : C.redBrickDark, { rot: [0, -a, 0], jitter: 0.04 }); }
  fire.s.cyl(0.26, 0.02, 0, 0.0, 0, '#4a4648', { seg: 10, jitter: 0 });
  for (let i = 0; i < 4; i++) fire.s.rod(-0.18 + i * 0.1, 0.03, -0.12, 0.12 - i * 0.06, 0.06, 0.14, 0.018, i % 2 ? '#2e2a28' : '#5a3b2a', { seg: 4 });
  // the hand-painted sign on the wall, and bottles lined up on it for slingshot practice
  sign(wall, '秘密基地', 0.78, 0.26, -0.5, 0.72, 0.13, { bg: '#e8dcc0', fg: '#2f5fa8', font: 'kai', weight: 800, worn: true }, 0);
  wall.s.box(0.82, 0.3, 0.025, -0.5, 0.72, 0.125, '#c9a46a', { rot: [0, 0, -0.06], jitter: 0 });
  for (const sd of [-1, 1]) wall.s.box(0.03, 0.03, 0.02, -0.5 + sd * 0.36, 0.84, 0.14, C.coal, { jitter: 0 });
  sign(wall, '大人不许进', 0.5, 0.13, -0.42, 0.48, 0.13, { bg: '#e8dcc0', fg: '#b63a30', font: 'kai', weight: 700 }, 0);
  for (const [x, top, c] of [[-1.3, 1.1, '#7fb8a0'], [-1.1, 1.1, '#5f8f4a'], [-0.3, 0.9, '#c9e0e6'], [-0.08, 0.9, '#7f6a3a']] as const) {
    wall.s.cyl(0.04, 0.16, x, top, 0, c, { seg: 7, jitter: 0 });
    wall.s.cyl(0.018, 0.06, x, top + 0.16, 0, c, { seg: 5, jitter: 0 });
  }
  // the treasure tin: comic books, bottle caps and marbles, lid propped open
  const stash = b.on(frame, 0.55, -1.35, -0.3);
  stash.s.box(0.36, 0.16, 0.26, 0, 0.08, 0, '#c94b45', { jitter: 0.02 });
  stash.s.box(0.32, 0.01, 0.22, 0, 0.165, 0, '#e8c547', { jitter: 0 });
  stash.s.box(0.36, 0.24, 0.02, 0, 0.27, -0.14, '#c94b45', { rot: [-0.35, 0, 0], jitter: 0 });
  stash.s.box(0.3, 0.18, 0.012, 0, 0.27, -0.13, '#e8c547', { rot: [-0.35, 0, 0], jitter: 0 });
  const books = ['#e0524a', '#3c78c4', '#f0b43c', '#5f9a46', '#e8dcc0'];
  for (let i = 0; i < 5; i++) stash.s.box(0.13, 0.012, 0.17, 0.3 + (i % 2) * 0.02, 0.006 + i * 0.013, 0.05, books[i], { rot: [0, i * 0.15, 0], jitter: 0 });
  stash.s.box(0.13, 0.012, 0.17, 0.42, 0.006, -0.16, books[1], { rot: [0, 0.9, 0], jitter: 0 });
  for (let i = 0; i < 9; i++) stash.s.cyl(0.018, 0.008, -0.1 + (i % 5) * 0.045, 0.172, -0.05 + Math.floor(i / 5) * 0.06, i % 3 ? '#c9ced6' : '#d9473f', { seg: 6, jitter: 0 });
  for (const [x, z, c] of [[0.05, 0.06, '#5fb0d9'], [0.1, 0.03, '#e86f8f'], [-0.05, 0.08, '#8cc47a']] as const) stash.s.ball(0.018, x, 0.185, z, c, { detail: 0, jitter: 0 });
  // a plank ramp up onto the small pipes for bikes and dares
  const ramp = b.on(frame, 0.55, 2.45, 1.4);
  ramp.s.box(0.32, 0.04, 1.5, 0, 0.4, 0, C.woodLight, { rot: [-0.42, 0, 0], jitter: 0.03 });
  for (let i = 0; i < 4; i++) ramp.s.box(0.34, 0.012, 0.02, 0, 0.15 + i * 0.14, -0.55 + i * 0.33, C.woodDark, { rot: [-0.42, 0, 0], jitter: 0 });
  ramp.s.box(0.3, 0.12, 0.26, 0, 0.06, -0.62, C.redBrick, { jitter: 0.03 });

  // ---- weeds and a tall poplar row behind
  scatterDisc(ctx, subDir(frame, 0, 0), 4.2, 70, { margin: 0.1, minHeight: 13.9, attempts: 4 }, kk => grassTuft(kk, r, r() > 0.5 ? C.leafLight : C.moss));
  scatterDisc(ctx, subDir(frame, 0, 0), 4.5, 6, { margin: 0.4, minHeight: 13.9 }, kk => bush(kk, r));
  for (let i = 0; i < 3; i++) poplar(b.kit(b.placeAt(subDir(frame, -3.6 + i * 2.6, -4.4), r() * 6)), r, { scale: 1.3, leaf: C.poplarLeaf });
  ground.clear(subDir(frame, 0, 0), 5.6);
}
