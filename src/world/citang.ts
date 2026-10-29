import { Shape, Vector3 } from 'three';
import type { Ctx, Kit } from './context';
import { frameRoot, Part } from './context';
import { CS, couplets, doorLeaves, gableEnd, goldPanel, lantern, stoneLion, tiledRoof, xiashanhu } from './cskit';
import { shapePrim } from './kit';
import { GLOW } from './materials';
import { addHalo } from './halos';
import { placeModel } from './models';
import { sign } from './signs';
import { fruitTree, grassTuft } from './foliage';
import { subDir, groundAt } from './layout';
import { C } from './palette';
import { bambooChair, bigDrum, chalkRing, firecrackerPaper, flagpoleStones, kumquatPot, lanternString, VP } from './village-props';

/** The ancestral hall (祠堂) of the village, where the troupe gets its face paint and
 * the parade ends: a three-bay hall on a granite plinth, its back to granny's house and its
 * face north toward the tea mountain (the roads north start at its forecourt), recessed central
 * porch with black-and-gold carved beams and door gods, a stacked swallowtail roof with
 * mosaic dragons, a pair of stone lions, the big yingge drum, flagpole stones and a
 * half-moon pond (半月池) before the granite forecourt (阳埕).
 * Frame: origin on the ground at the front edge of the hall plinth (lat 33, lon 0),
 * +Z north over the forecourt, +X west. The cutscene cameras look in from the forecourt
 * and the open ground beyond the pond, never from granny's roof. */

const W = 5.6, D = 2.6, P = 0.3, H = 2.5;

function hall(k: Kit): void {
  // plinth with a three-step stair in front of the porch
  k.s.block(-W / 2 - 0.12, -0.6, -D - 0.12, W / 2 + 0.12, P, 0.12, CS.granite, { jitter: 0.01 });
  k.s.box(W + 0.26, 0.05, 0.05, 0, P - 0.02, 0.13, CS.graniteDark, { jitter: 0 });
  for (let i = 0; i < 3; i++) k.s.box(1.7, P - i * 0.1, 0.16, 0, (P - i * 0.1) / 2, 0.2 + i * 0.16, i % 2 ? CS.granite : '#c4bfb1', { jitter: 0 });
  const g = k.at(0, P, 0);
  const bay = 0.95, porch = 0.72;
  // side bays flush with the front, central bay recessed into a porch
  for (const s of [-1, 1]) {
    const cx = s * (bay + (W / 2 - bay) / 2), bw = W / 2 - bay;
    g.s.box(bw, H, D, cx, H / 2, -D / 2, CS.plaster, { jitter: 0.01 });
    g.s.box(bw + 0.01, 0.9, D + 0.01, cx, 0.45, -D / 2, CS.granite, { jitter: 0 });
    // a round granite lattice window (花窗) and a painted frieze under the eave
    g.s.cyl(0.36, 0.06, cx, 1.45, 0.0, CS.graniteDark, { seg: 12, rot: [Math.PI / 2, 0, 0], noFooting: true });
    g.d.cyl(0.3, 0.07, cx, 1.45, 0.0, CS.window, { seg: 12, rot: [Math.PI / 2, 0, 0], glow: GLOW.windows, noFooting: true });
    for (let i = -2; i <= 2; i++) g.s.box(0.035, 0.6, 0.04, cx + i * 0.1, 1.45, 0.06, CS.granite, { jitter: 0 });
    for (let i = -2; i <= 2; i++) g.s.box(0.6, 0.035, 0.04, cx, 1.45 + i * 0.1, 0.065, CS.granite, { jitter: 0 });
    g.s.box(bw, 0.34, 0.03, cx, H - 0.3, 0.01, CS.white, { jitter: 0 });
    for (let i = 0; i < 4; i++) g.d.box(bw / 5, 0.22, 0.012, cx - bw * 0.36 + i * bw * 0.24, H - 0.3, 0.03, [CS.blue, CS.green, CS.red, CS.yellow][i], { jitter: 0 });
    // the square granite column at the porch mouth
    g.s.box(0.24, H, 0.24, s * bay, H / 2, -0.06, CS.granite, { jitter: 0 });
    g.s.box(0.32, 0.12, 0.32, s * bay, 0.06, -0.06, CS.graniteDark, { jitter: 0 });
    // porch side wall with a carved stone panel
    g.s.box(0.12, H, porch, s * (bay - 0.18), H / 2, -porch / 2, CS.plasterShade, { jitter: 0 });
    g.s.box(0.04, 0.9, porch * 0.7, s * (bay - 0.25), 1.1, -porch / 2, CS.graniteDark, { jitter: 0 });
  }
  // back wall of the porch with the great door, carved beams over the porch mouth
  g.s.box(2 * bay, H, D - porch, 0, H / 2, -porch - (D - porch) / 2, CS.plaster, { jitter: 0.01 });
  g.s.frame(1.62, 2.22, 0.12, 0.14, 0, 1.11, -porch + 0.06, CS.granite);
  doorLeaves(g, 0, -porch + 0.02, 1.36, 2.02, CS.doorRed, true);
  couplets(g, 0, -porch + 0.07, 1.62, 2.1, 3);
  // the hall's name board above the door
  g.s.box(1.3, 0.42, 0.06, 0, H - 0.08, -porch + 0.07, CS.lacquer, { jitter: 0 });
  g.s.frame(1.38, 0.5, 0.06, 0.05, 0, H - 0.08, -porch + 0.08, CS.gold);
  sign(g, '林氏家庙', 1.18, 0.34, 0, H - 0.08, -porch + 0.11, { bg: CS.lacquer, fg: CS.goldBright, font: 'kai', weight: 900 });
  goldPanel(g, 2 * bay - 0.24, 0.42, 0, H - 0.25, -0.02);
  goldPanel(g, 2 * bay - 0.3, 0.22, 0, H - 0.58, -0.04);
  g.s.box(2 * bay, 0.08, porch, 0, H + 0.02, -porch / 2, CS.lacquer, { jitter: 0 });
  for (const s of [-1, 1]) lantern(g, s * 0.62, H - 0.45, -0.32, 0.21, 0.08);
  addHalo(g.p(0, 1.6, -porch + 0.3), 0.9, GLOW.lamps);
  // roofs: the long main roof, and the raised porch roof stacked on its front slope
  tiledRoof(g, W, D, H, 1.05, 0, -D / 2, { swallow: true, mosaic: 2, overhang: 0.28 });
  tiledRoof(g, 2 * bay + 0.5, 0.9, H + 0.42, 0.55, 0, -0.32, { swallow: true, mosaic: 1, overhang: 0.18 });
  for (const s of [-1, 1]) gableEnd(g.at(s * (W / 2 + 0.02), 0, -D / 2, s * Math.PI / 2), 'fire', D + 0.32, H, 1.05, 0.12, 0, 0);
  k.c.block(-W / 2 - 0.12, -0.6, -D - 0.12, W / 2 + 0.12, P + H + 1.3, 0.12);
  for (let i = 0; i < 3; i++) k.c.box(1.7, P - i * 0.1, 0.16, 0, (P - i * 0.1) / 2, 0.2 + i * 0.16);
}

/** The half-moon pond: a flat half ellipse of water, straight edge at local z 0, arc toward +Z,
 * rimmed with granite. */
function halfMoonPond(k: Kit, rx: number, rz: number): void {
  const prim = shapePrim('halfmoon', () => {
    const s = new Shape();
    s.moveTo(-0.5, 0);
    for (let i = 0; i <= 20; i++) { const a = Math.PI - i / 20 * Math.PI; s.lineTo(0.5 * Math.cos(a), 0.5 * Math.sin(a)); }
    s.lineTo(-0.5, 0);
    return s;
  }, 8);
  k.s.shape(prim, rx * 2, rz * 2, 0.04, 0, 0.035, 0, VP.water, { rot: [Math.PI / 2, 0, 0], noFooting: true });
  // a few lotus pads
  for (const [x, z] of [[-0.7, 0.35], [0.5, 0.5], [0.95, 0.22], [-0.2, 0.62]]) k.s.cyl(0.11, 0.01, x * rx / 1.6, 0.04, z * rz / 0.8, '#5f9a4a', { seg: 7, noFooting: true });
  k.d.ball(0.04, 0.5 * rx / 1.6, 0.08, 0.5 * rz / 0.8, '#f2a7b8', { detail: 0, jitter: 0, noFooting: true });
  // granite rim: the straight edge and the arc
  k.s.box(rx * 2 + 0.2, 0.42, 0.14, 0, 0.01, -0.04, CS.granite, { jitter: 0 });
  k.c.box(rx * 2 + 0.2, 0.6, 0.14, 0, 0.3, -0.04);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI - i / n * Math.PI, a1 = Math.PI - (i + 1) / n * Math.PI;
    const x0 = Math.cos(a0) * (rx + 0.06), z0 = Math.sin(a0) * (rz + 0.06), x1 = Math.cos(a1) * (rx + 0.06), z1 = Math.sin(a1) * (rz + 0.06);
    const len = Math.hypot(x1 - x0, z1 - z0) + 0.03, yaw = -Math.atan2(z1 - z0, x1 - x0);
    k.s.box(len, 0.36, 0.13, (x0 + x1) / 2, 0.04, (z0 + z1) / 2, i % 2 ? CS.granite : '#c4bfb1', { rot: [0, yaw, 0], jitter: 0 });
    k.c.box(len, 0.6, 0.13, (x0 + x1) / 2, 0.3, (z0 + z1) / 2, undefined, { rot: [0, yaw, 0] });
  }
}

export function buildCitang(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(33, 0, 0);
  const at = (x: number, z: number, yaw = 0) => b.on(frame, x, z, yaw, 0, 'citang');
  const spotAt = (x: number, z: number, fx = 0, fz = 1) => b.on(frame, x, z, 0, 0, 'citang').anchor(0, 0, 0, fx, fz);
  const r = b.random;

  // ---- ground: granite forecourt, a worn earth margin
  ground.disc(subDir(frame, 0, 2.6), 5.6, 3.6, '#cfc4ad', { frame, lift: 0.012, segments: 26 });
  ground.paved(frame, -3.3, 3.3, 0.1, 2.75, [CS.granite, '#c4bfb1', '#b5b0a2', '#c9c3b5'], { cell: 0.5, seed: 9 });
  // the outer forecourt beyond the pond (外埕): coarser slabs where the village gathers
  ground.paved(frame, -4.6, 4.6, 2.75, 5.6, ['#c2bcae', '#b8b2a4', '#c9c3b5', '#bdb7a9'], { cell: 0.7, stagger: true, seed: 19, style: { rough: 0.3, halo: 0.25, mottle: 0.4 } });
  ground.clear(subDir(frame, 0, -1.3), 3.6);
  ground.clear(subDir(frame, 0, 1.6), 3.4);

  // ---- the hall
  hall(at(0, 0));
  // stone lions on the forecourt flanking the steps, turned a little toward each other
  for (const s of [-1, 1]) {
    placeModel(ctx, 'stonelion', at(s * 1.35, 0.6), { height: 1.05, yaw: -s * 0.2, collider: [0.55, 1.0, 0.65], fallback: k => stoneLion(k, -s) });
  }

  // ---- the half-moon pond in front of the forecourt, flagpole stones at its horns
  halfMoonPond(at(0, 2.85), 1.6, 0.78);
  for (const s of [-1, 1]) flagpoleStones(at(s * 2.15, 3.05, s * 0.2), 3.6);

  // ---- the yingge drum and grandpa's stool on the east side of the forecourt
  placeModel(ctx, 'drum', at(-2.55, 2.1, 0.5), { height: 1.15, collider: [1.0, 1.1, 1.0], fallback: k => bigDrum(k) });
  bambooChair(at(-3.25, 1.45, Math.PI / 2), 0.34);
  b.npcs.grandpa = spotAt(-3.25, 1.45, 1, 0);
  kumquatPot(at(-2.2, 0.45), r, 0.9);
  kumquatPot(at(2.2, 0.45), r, 0.9);

  // ---- the stick drill: a chalk ring on the east forecourt (local -X) (needs two helpers)
  const ring = chalkRing(ctx, at(-1.55, 1.05), 1.1);
  b.onEvent('drill:down', () => { ring.group.visible = false; });
  b.spots.drill = spotAt(-1.55, 2.5, 0, -1);
  b.npcs.ajuan = spotAt(-0.55, 1.75, -1, -0.2);
  // her spare pair of sticks lying by the ring
  const sticks = at(-0.45, 2.4, -0.4);
  sticks.s.rod(-0.25, 0.03, 0, 0.25, 0.03, 0.02, 0.022, CS.red, { seg: 5, jitter: 0, noFooting: true });
  sticks.s.rod(-0.25, 0.03, 0.08, 0.25, 0.03, 0.1, 0.022, CS.lacquer, { seg: 5, jitter: 0, noFooting: true });

  // ---- face paint, the group photo, and the last parade station
  b.spots.photo = spotAt(0, 0.72, 0, -1);
  b.spots.st_citang = spotAt(2.95, 1.95, -1, 0);
  const paperFrame = b.frameOn(frame, 1.2, 1.95);
  const paper = new Part(ctx, frameRoot(ctx, paperFrame), paperFrame, new Vector3(), 61);
  firecrackerPaper(paper.kit, r, 1.2, 70);
  paper.mount();
  paper.group.visible = false;
  b.onEvent('station:st_citang', () => { paper.group.visible = true; });

  // ---- parade lanterns: one string across the porch, one down each side of the forecourt
  lanternString(at(0, 0.3), -2.95, 0, 2.95, 0, 2.75, 9);
  lanternString(at(-2.95, 1.45), 0, -1.15, 0, 1.15, 2.6, 4, [false, true]);
  lanternString(at(2.95, 1.45), 0, -1.15, 0, 1.15, 2.6, 4, [false, true]);

  // ---- Ajuan's home: a small 下山虎 east of the forecourt, facing west across it
  const home = at(-4.85, 0.9, -Math.PI / 2);
  xiashanhu(home, { w: 3.0, d: 2.3, gable: 'wood', couplet: 1, lanterns: false });
  lantern(home, 0, 2.2, 0.2, 0.12, 0.1, false);
  home.d.ball(0.12, 0, 1.9, 0.2, CS.lantern, { glow: GLOW.homeAjuan, detail: 1, jitter: 0 });
  addHalo(home.p(0, 1.9, 0.25), 0.6, GLOW.homeAjuan);
  b.paths.home_ajuan = [groundAt(subDir(frame, -4.85 + 0.5, 0.9), 0)];

  // ---- trees: an old longan behind the drum, grass at the margins
  fruitTree(at(4.6, -0.7), r, '#b48a4a', 1.2);
  fruitTree(at(3.9, -2.4), r, '#b48a4a', 1.0);
  for (let i = 0; i < 14; i++) {
    const n = subDir(frame, (r() - 0.5) * 10, -0.5 + r() * 4.2);
    if (!ground.isClear(n, 0.2)) continue;
    grassTuft(b.kit(b.placeAt(n, r() * 6)), r, r() > 0.5 ? C.leafLight : C.leafMid);
  }
  // supper cooking at Ajuan's after dark
  b.emitter('kitchen', at(-4.85, 0.9).p(-1.2, 1.2, 0), { reach: 7, from: 0.62 });
}
