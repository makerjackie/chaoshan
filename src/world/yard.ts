import { Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { shade, mix } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { bicycle, briquettes, chessTable, clothesline, mazha, pingPongTable, potPlant, recliner, utilityPole, yardSink } from './props90';
import { grassTuft, poplar } from './foliage';
import { subDir, groundAt } from './layout';
import { wire } from './strings';
import { addHalo } from './halos';
import { manhole, slabWalk, treeRing } from './hardscape';

/** The courtyard in front of 3号楼: the big pagoda tree (counting spot for hide and
 * seek), the stone chess table, the concrete ping-pong table, granny's recliner by
 * the clothesline, the two young trees for rubber-band skipping, a yard sink and
 * the compound gate toward the railway crossing. Local frame: origin at lat 6,
 * lon 0, +Z north (toward the block), +X east. */

/** The big pagoda tree (国槐): thick crooked trunk, wide layered canopy. */
export function pagodaTree(k: Kit, r: () => number, s = 1): void {
  const bark = '#7a5a44', barkDark = '#5e4434';
  k.s.cyl(0.36 * s, 0.25, 0, -0.1, 0, barkDark, { seg: 8, rTop: 0.33 * s });
  k.s.taper(0, 0.1, 0, 0.12 * s, 1.5 * s, 0.05 * s, 0.32 * s, 0.24 * s, bark, { seg: 8 });
  k.s.taper(0.12 * s, 1.5 * s, 0.05 * s, -0.5 * s, 2.5 * s, 0.2 * s, 0.22 * s, 0.13 * s, bark, { seg: 7 });
  k.s.taper(0.12 * s, 1.5 * s, 0.05 * s, 0.8 * s, 2.4 * s, -0.25 * s, 0.2 * s, 0.11 * s, bark, { seg: 7 });
  k.s.taper(0.1 * s, 1.9 * s, 0.05 * s, 0.1 * s, 3.0 * s, 0.6 * s, 0.16 * s, 0.09 * s, bark, { seg: 6 });
  // the whitewashed lower trunk (lime against insects) every compound tree had
  k.s.cyl(0.335 * s, 0.7, 0, 0.1, 0, C.limewash, { seg: 8, rTop: 0.3 * s });
  const leaf = C.pagodaLeaf, light = C.pagodaLeafLight, dark = shade(C.pagodaLeaf, -0.12);
  const clumps: [number, number, number, number][] = [
    [0, 3.2, 0, 1.25], [-1.0, 2.75, 0.3, 0.95], [1.05, 2.7, -0.35, 0.95], [0.3, 2.85, 1.0, 0.85], [-0.4, 2.8, -0.95, 0.85],
    [-0.6, 3.6, -0.2, 0.8], [0.7, 3.55, 0.45, 0.75], [1.6, 2.45, 0.4, 0.6], [-1.6, 2.4, -0.5, 0.6], [0.0, 2.45, -1.5, 0.55], [0.2, 4.0, 0.1, 0.6],
  ];
  clumps.forEach(([x, y, z, rr], i) => {
    k.f.ball(rr * s, x * s, y * s, z * s, i % 3 === 0 ? light : i % 3 === 1 ? leaf : dark, { sway: 0.6, swayHeight: 4.5 * s, detail: 1, scale: [1.1, 0.72, 1.1], rot: [0, r() * 3, 0] });
  });
  // pale yellow-white blossom specks of a late-summer pagoda tree
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 0.6 + r() * 1.4, y = 2.6 + r() * 1.4;
    k.f.octa(0.06 * s, Math.cos(a) * d * s, y * s, Math.sin(a) * d * s, '#f3efc8', { sway: 0.6, swayHeight: 4.5 * s });
  }
  k.c.cyl(0.36 * s, 2.0 * s, 0, 0, 0, undefined, { seg: 8 });
}

export function buildYard(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(6, 0, 0);
  const k = b.kit(frame, 'yard');
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'yard');
  const spotAt = (x: number, z: number, fx = 0, fz = 1) => b.on(frame, x, z).anchor(0, 0, 0, fx, fz);
  const r = b.random;

  // ---- ground: packed earth yard; precast slab walks from both stairwells' aprons (z 2.37) to the gate, the
  // main one edged with bricks set on edge; a brick ring round the pagoda tree
  ground.disc(subDir(frame, 0, -1.3), 6.4, 4.4, mix(C.dirt, '#d6c49c', 0.5), { frame, lift: 0.015, segments: 28 });
  slabWalk(ctx, frame, [[-2.0, 2.3], [-1.6, -0.6], [-0.4, -2.6], [0.6, -4.2], [1.3, -5.0], [1.5, -6.2]], 0.9, { teeth: true, teethFrom: 1, zone: 'yard', seed: 11 });
  slabWalk(ctx, frame, [[2.0, 2.3], [1.97, 1.1], [0.9, 0.8], [-0.4, 0.5], [-1.75, 0.3]], 0.9, { zone: 'yard', seed: 23 });
  treeRing(ctx, frame, 1.0, -0.6, 0.85, 'yard');
  manhole(ctx, frame, 0.55, -1.6, 'yard');
  ground.clear(subDir(frame, 0, -1.5), 5.2);

  // ---- the big pagoda tree with the stone chess table under it
  const tree = at(1.0, -0.6);
  pagodaTree(tree, r, 1.05);
  b.spots.tree = tree.anchor(0, 0, -0.55, 0, 1);
  chessTable(at(2.75, -1.25));
  b.npcs.chessA = spotAt(2.75 - 0.72, -1.25, 1, 0);
  b.npcs.chessB = spotAt(2.75 + 0.72, -1.25, -1, 0);
  mazha(at(3.6, -0.3, 0.5), C.plasticRed);

  // ---- ping-pong table (niuniu hides under it during hide and seek)
  const table = at(-2.3, -2.5, 0.25);
  pingPongTable(table);
  b.spots.hide_niuniu = table.anchor(0.15, 0, 0, 0, 1);
  // a paddle and a ball left on it
  table.s.box(0.16, 0.012, 0.13, 0.5, 0.735, 0.2, C.plasticRed, { jitter: 0 });
  table.s.box(0.035, 0.012, 0.12, 0.5, 0.735, 0.07, C.woodLight, { jitter: 0 });
  table.s.ball(0.035, -0.4, 0.75, -0.2, '#f6f3ea', { detail: 0, jitter: 0 });

  // ---- clothesline with big sheets; granny on her bamboo recliner; the bamboo pole
  const line = at(-4.6, 0.4, Math.PI / 2);
  clothesline(line, 3.4, [
    { at: 0.18, w: 0.95, color: C.sheetBlue, stripe: '#7aa8cf' },
    { at: 0.5, w: 1.0, color: C.sheetFloral, stripe: '#e39a7c' },
    { at: 0.82, w: 0.9, color: C.sheetPink, drop: 1.0 },
  ], 1.9);
  b.spots.hide_xiaopang = spotAt(-5.15, 0.55, 1, 0);
  const chair = at(-3.35, 1.25, Math.PI * 0.62);
  recliner(chair);
  b.npcs.granny = chair.anchor(0, 0.36, -0.05, 0, 1);
  // her low table: radio, tea mug, fan
  const side = at(-2.55, 1.85);
  side.s.box(0.4, 0.04, 0.32, 0, 0.42, 0, C.woodLight, { jitter: 0 });
  for (const [x, z] of [[-0.16, -0.12], [0.16, -0.12], [-0.16, 0.12], [0.16, 0.12]]) side.s.box(0.03, 0.42, 0.03, x, 0.21, z, C.woodDark, { jitter: 0 });
  side.s.box(0.22, 0.13, 0.08, -0.04, 0.505, 0, '#8a3b30', { jitter: 0 });
  side.d.box(0.1, 0.07, 0.01, -0.07, 0.51, 0.042, '#e8dcc0', { jitter: 0 });
  side.s.rod(0.05, 0.57, 0, 0.12, 0.8, -0.02, 0.005, C.ironLight, { seg: 3 });
  side.s.cyl(0.04, 0.07, 0.13, 0.44, 0.08, C.enamelWhite, { seg: 8 });
  side.c.box(0.4, 0.5, 0.32, 0, 0.25, 0);
  // the clothes pole you can take (hidden while carried / once used)
  const poleFrame = b.frameOn(frame, -4.6 + 0.3, 0.4 + 1.85);
  const pole = new Part(ctx, frameRoot(ctx, poleFrame), poleFrame, new Vector3(), 31);
  pole.kit.s.rod(0, 0.02, 0, -0.18, 2.9, -0.06, 0.03, '#d8b56a', { seg: 5 });
  for (let i = 1; i < 6; i++) pole.kit.s.cyl(0.034, 0.03, -0.18 * i / 6, 2.9 * i / 6, -0.06 * i / 6, '#b8924a', { seg: 5, rot: [0, 0, 0.062] });
  pole.kit.d.ball(0.05, -0.18, 2.9, -0.06, '#f0d48a', { glow: GLOW.hint, detail: 0, jitter: 0 });
  pole.mount();
  b.spots.pole = spotAt(-4.6 + 0.9, 0.4 + 1.85, -1, 0);
  b.onEvent('pole:taken', () => { pole.group.visible = false; });
  b.onEvent('pole:returned', () => { pole.group.visible = true; });

  // ---- the two young trees for rubber-band skipping, with the chalk circle
  const ta = at(3.7, -3.0), tb = at(5.4, -3.15);
  poplar(ta, r, { scale: 0.85, leaf: C.poplarLeaf, collide: true });
  poplar(tb, r, { scale: 0.9, leaf: C.poplarLeaf, collide: true });
  for (const t of [ta, tb]) t.s.cyl(0.11, 0.55, 0, 0, 0, C.limewash, { seg: 6, rTop: 0.09 });
  // the rubber band tied between them (shown until two friends hold it)
  const bandFrame = b.frameOn(frame, 4.55, -3.07);
  const band = new Part(ctx, frameRoot(ctx, bandFrame), bandFrame, new Vector3(0, 0, 0), 32);
  band.kit.s.cable(-0.8, 0.32, 0.07, 0.8, 0.32, -0.08, 0.08, 0.012, '#f2d04a', 6);
  band.kit.s.cable(-0.8, 0.36, 0.1, 0.8, 0.36, -0.05, 0.06, 0.012, '#f2d04a', 6);
  band.mount();
  // the band stays tied between the trees; while skipping it rises ankle → knee → hip
  b.onEvent('rope:up', () => { band.group.position.y = 0; });
  b.onEvent('rope:down', () => { band.group.position.y = 0; });
  for (const [level, height] of [[1, 0], [2, 0.2], [3, 0.42]] as const) b.onEvent(`rope:${level}`, () => { band.group.position.y = height; });
  b.npcs.amin = spotAt(4.55, -2.55, -0.6, 1);
  b.spots.rope = spotAt(4.55, -1.5, 0, -1);
  // hopscotch chalked on the walk
  const hop = subDir(frame, -0.6, -3.7);
  for (let i = 0; i < 5; i++) {
    const n = subDir(frame, -0.6 + (i === 2 ? 0.25 : 0), -3.25 - i * 0.36);
    ground.disc(n, 0.16, 0.16, C.chalk, { lift: 0.04, segments: 4, yaw: 0.78 });
  }
  void hop;

  // ---- yard sink, bikes against the block, coal, an old bench of planks on bricks
  yardSink(at(5.6, 0.2, -Math.PI / 2));
  bicycle(at(4.0, 1.75, 0.1), C.coal, { basket: true });
  bicycle(at(4.9, 1.65, -0.05), C.ironGreen);
  bicycle(at(-5.6, 2.0, 0.2), '#7a2f2f');
  const bench = at(-1.6, -1.2, 1.2);
  for (const x of [-0.55, 0.55]) bench.s.box(0.24, 0.3, 0.12, x, 0.15, 0, C.redBrick, { jitter: 0.04 });
  bench.s.box(1.5, 0.05, 0.28, 0, 0.32, 0, C.woodLight, { jitter: 0.02 });
  bench.c.box(1.5, 0.35, 0.28, 0, 0.17, 0);
  briquettes(at(-5.9, -1.4, Math.PI / 2), 3, 4, 2);
  potPlant(at(-1.2, 1.9), 'basin');

  // ---- utility poles with wires running to the block, and a bare-bulb yard lamp
  const poles = [at(-6.3, -3.4), at(6.3, -3.6), at(6.0, 1.9)];
  const tops: Vector3[] = [];
  for (const p of poles) { const h = utilityPole(p, 3.4); tops.push(p.p(0, h, 0)); }
  wire(ctx, tops[0], tops[1], 0.4);
  wire(ctx, tops[1], tops[2], 0.25);
  wire(ctx, tops[0], k.p(-3.0, 5.6, 3.2), 0.3);
  wire(ctx, tops[2], k.p(3.0, 5.6, 3.2), 0.2);
  const lampPole = poles[0];
  lampPole.s.rod(0, 2.9, 0, 0.55, 2.95, 0.2, 0.02, C.ironLight, { seg: 4 });
  lampPole.s.cone(0.16, 0.1, 0.55, 2.85, 0.2, C.ironGreen, { seg: 8 });
  lampPole.d.ball(0.06, 0.55, 2.83, 0.2, C.glassWarm, { glow: GLOW.lamps, detail: 0, jitter: 0 });
  addHalo(lampPole.p(0.55, 2.8, 0.2), 0.9, GLOW.lamps);

  // ---- compound gate toward the railway crossing
  const gate = at(1.5, -5.5);
  for (const s of [-1, 1]) {
    gate.s.box(0.5, 2.3, 0.5, s * 1.25, 1.15, 0, C.redBrick, { jitter: 0.02 });
    gate.s.box(0.58, 0.12, 0.58, s * 1.25, 2.34, 0, C.concrete, { jitter: 0 });
    gate.c.box(0.5, 2.3, 0.5, s * 1.25, 1.15, 0);
    // the iron gate leaves, swung wide open
    const leaf = gate.at(s * 1.0, 0, 0.1, s * -1.25);
    for (let i = 0; i < 7; i++) leaf.s.rod(-s * i * 0.13, 0.1, 0, -s * i * 0.13, 1.4, 0, 0.014, C.ironGreen, { seg: 3, jitter: 0 });
    for (const y of [0.15, 0.75, 1.38]) leaf.s.rod(0, y, 0, -s * 0.8, y, 0, 0.018, C.ironGreen, { seg: 3, jitter: 0 });
    // low brick wall running off both ways, one ground-hugging segment at a time
    for (let i = 0; i < 4; i++) {
      const seg = at(1.5 + s * (1.9 + i * 0.8), -5.5);
      seg.s.box(0.82, 1.05, 0.26, 0, 0.52, 0, i % 2 ? C.redBrick : shade(C.redBrick, 0.04), { jitter: 0.02 });
      seg.s.box(0.84, 0.06, 0.32, 0, 1.07, 0, C.concrete, { jitter: 0 });
      seg.s.box(0.84, 0.3, 0.27, 0, -0.1, 0, C.redBrickDark, { jitter: 0 });
      seg.c.box(0.82, 1.1, 0.26, 0, 0.55, 0);
    }
  }
  gate.s.box(2.9, 0.42, 0.14, 0, 2.62, 0, C.ironGreen, { jitter: 0 });
  sign(gate, '向阳家属院', 2.5, 0.34, 0, 2.62, 0.075, { bg: C.ironGreen, fg: '#f3e9c4', font: 'kai', weight: 800 });
  sign(gate.at(0, 0, 0, Math.PI), '向阳家属院', 2.5, 0.34, 0, 2.62, 0.075, { bg: C.ironGreen, fg: '#f3e9c4', font: 'kai', weight: 800 });

  // ---- the neighbourhood notice board by the walk: lost cat, water cut, an outdoor film
  const board = at(-3.1, -3.9, 0.35);
  for (const x of [-0.75, 0.75]) { board.s.box(0.08, 1.7, 0.08, x, 0.85, 0, C.woodDark, { jitter: 0 }); board.c.box(0.1, 1.7, 0.1, x, 0.85, 0); }
  board.s.box(1.7, 0.95, 0.06, 0, 1.25, 0, '#3f6b5a', { jitter: 0 });
  board.s.gable(1.9, 0.22, 0.4, 0, 1.75, 0, C.redBrickDark, { rot: [0, Math.PI / 2, 0] });
  sign(board, '寻猫启事', 0.42, 0.52, -0.5, 1.3, 0.035, { bg: '#f6f2e6', fg: '#3a3a44', font: 'kai', vertical: true, sub: '橘色 胖', weight: 700 }, 0);
  sign(board, '停水通知', 0.46, 0.36, 0.05, 1.42, 0.035, { bg: '#fff3c4', fg: '#3a3a44', font: 'hei', sub: '明日 8-12 时', weight: 700 });
  sign(board, '今晚露天电影', 0.52, 0.34, 0.5, 1.12, 0.035, { bg: '#f2ecd8', fg: '#b63a30', font: 'kai', sub: '操场 8点', weight: 800 });
  // the ice-pop seller's bicycle parked by the gate: a white box on the rack, a quilt inside
  const ice = at(3.4, -4.9, -0.4);
  bicycle(ice, C.coal, { collide: true });
  ice.s.box(0.5, 0.38, 0.4, -0.5, 0.95, 0, C.enamelWhite, { jitter: 0 });
  ice.s.box(0.52, 0.05, 0.42, -0.5, 1.16, 0, '#dfe7ea', { jitter: 0 });
  sign(ice, '冰棍', 0.34, 0.2, -0.5, 0.95, 0.205, { bg: C.enamelWhite, fg: '#2f6fa8', font: 'kai', weight: 900 });
  sign(ice.at(0, 0, 0, Math.PI), '冰棍', 0.34, 0.2, 0.5, 0.95, 0.205, { bg: C.enamelWhite, fg: '#2f6fa8', font: 'kai', weight: 900 });

  // ---- grass at the yard edges and a stray stool or two
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 5.2 + r() * 2.2;
    const n = subDir(frame, Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.9 - 1.3);
    if (!ground.isClear(n, 0.15)) continue;
    grassTuft(b.kit(b.placeAt(n, r() * 6)), r, r() > 0.5 ? C.leafLight : C.leafMid);
  }
  void groundAt;
  // the ice-pop seller's call drifts in from beyond the compound wall
  b.emitter('cry', at(-3.8, -7.4).p(0, 1.3, 0), { call: 'icepop', reach: 16, every: [45, 80], to: 0.7 });

  // ---- ayuan below your window, the yard dog
  b.npcs.ayuan = spotAt(-1.7, 0.0, 0, 1);
  b.npcs.dog = spotAt(0.8, -3.0, 1, 0);
  b.paths.dog = [[0.8, -3.0], [-1.5, -1.8], [-3.0, -0.4], [-1.0, 0.6], [2.0, 0.4], [4.5, -0.8], [3.0, -2.8]].map(([x, z]) => {
    const n = subDir(frame, x, z);
    return groundAt(n, 0);
  });
  b.paths.dog.push(b.paths.dog[0].clone());
}
