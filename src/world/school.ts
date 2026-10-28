import type { Ctx, Kit } from './context';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { basketballHoop, pingPongTable, pullUpBar, yardSink } from './props90';
import { subDir, groundAt } from './layout';
import { poplar } from './foliage';

/** 向阳小学, closed for the summer: iron railings and gate (open a crack), the
 * gatehouse where Amin hides, a two-storey classroom block with the green
 * wainscot, a dirt playground with hoops, a pull-up bar and a sandpit.
 * Frame: origin at lat 10, lon −58 (the gate), +Z east toward the yard, +X north. */

function classroomBlock(k: Kit, w: number): void {
  const d = 2.0, F = 1.35, P = 0.2;
  k.s.block(-w / 2 - 0.04, -0.6, -d / 2 - 0.04, w / 2 + 0.04, P, d / 2 + 0.04, C.concrete, { jitter: 0.02 });
  k.s.box(w, F * 2, d, 0, P + F, 0, C.limewash, { jitter: 0.015 });
  k.s.box(w + 0.02, 0.85, d + 0.02, 0, P + 0.425, 0, C.wainscot, { jitter: 0 });
  k.s.box(w + 0.08, 0.08, d + 0.08, 0, P + F, 0, C.concrete, { jitter: 0 });
  k.s.box(w + 0.2, 0.12, d + 0.2, 0, P + F * 2 + 0.06, 0, C.concreteDark, { jitter: 0 });
  k.s.box(w + 0.2, 0.25, 0.08, 0, P + F * 2 + 0.2, d / 2 + 0.06, C.limewash, { jitter: 0 });
  k.c.block(-w / 2 - 0.04, -0.6, -d / 2 - 0.04, w / 2 + 0.04, P + F * 2 + 0.3, d / 2 + 0.04);
  const front = k.at(0, 0, d / 2);
  const n = Math.round(w / 1.05);
  for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n;
    if (f === 0 && i === Math.floor(n / 2)) {
      front.d.box(0.8, 1.15, 0.03, x, P + 0.6, 0.015, '#3a4a5a', { jitter: 0 });
      front.s.frame(0.9, 1.25, 0.06, 0.05, x, P + 0.62, -0.01, C.ironGreen);
      continue;
    }
    const y = P + F * f + 0.82;
    front.d.box(0.7, 0.62, 0.02, x, y, 0.015, C.glassGreen, { glow: GLOW.school, jitter: 0 });
    front.s.frame(0.78, 0.7, 0.06, 0.045, x, y, -0.02, C.ironGreen);
    front.s.box(0.03, 0.62, 0.03, x, y, 0.02, C.ironGreen, { jitter: 0 });
  }
  // the clock over the door
  const cx = -w / 2 + (Math.floor(n / 2) + 0.5) * w / n;
  front.s.cyl(0.3, 0.06, cx, P + F * 2 + 0.05, 0.05, C.enamelWhite, { rot: [Math.PI / 2, 0, 0], seg: 14 });
  front.s.box(0.02, 0.2, 0.02, cx, P + F * 2 + 0.12, 0.09, C.coal, { jitter: 0 });
  front.s.box(0.15, 0.02, 0.02, cx + 0.07, P + F * 2 + 0.05, 0.09, C.coal, { jitter: 0 });
  // a blackboard newspaper wall by the door (chalk drawings of flowers and a sun, no slogans)
  const board = front.at(cx + 1.6, 0, 0.12);
  board.s.box(1.3, 0.75, 0.06, 0, P + 0.95, 0, '#2f4a3e', { jitter: 0 });
  board.s.frame(1.38, 0.83, 0.05, 0.04, 0, P + 0.95, -0.02, C.woodDark);
  board.d.ball(0.1, -0.4, P + 1.15, 0.035, '#f3d36a', { detail: 0, scale: [1, 1, 0.1] });
  for (let i = 0; i < 3; i++) board.d.ball(0.05, 0.1 + i * 0.2, P + 0.8, 0.035, ['#f2a0a0', '#f6f2e6', '#a9cde8'][i], { detail: 0, scale: [1, 1, 0.1] });
  for (let i = 0; i < 4; i++) board.d.box(0.5 - i * 0.07, 0.015, 0.01, 0.25, P + 1.2 - i * 0.07, 0.035, C.chalk, { jitter: 0 });
}

export function buildSchool(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(10, -58, 90);
  const k = b.kit(frame, 'school');
  const r = b.random;

  // ---- playground: packed dirt with a chalk running track
  ground.disc(subDir(frame, 0, -4.0), 6.6, 3.6, '#d9b98a', { frame, lift: 0.015, segments: 30, yaw: Math.PI / 2 });
  ground.disc(subDir(frame, 0, -3.9), 4.8, 2.3, '#cfa778', { frame, lift: 0.02, segments: 26, yaw: Math.PI / 2 });
  ground.disc(subDir(frame, 0, -3.9), 4.3, 1.8, '#d9b98a', { frame, lift: 0.025, segments: 26, yaw: Math.PI / 2 });
  ground.clear(subDir(frame, 0, -4.0), 6.2);
  ground.clear(subDir(frame, 0, 1.2), 3.2);

  // ---- fence with brick pillars along z = 0, the gate in the middle (open a crack)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.2 + i * 1.5);
      const pillar = b.on(frame, x, 0);
      pillar.s.box(0.32, 1.35, 0.32, 0, 0.67, 0, C.redBrick, { jitter: 0.02 });
      pillar.s.box(0.38, 0.08, 0.38, 0, 1.38, 0, C.concrete, { jitter: 0 });
      pillar.s.box(0.34, 0.3, 0.34, 0, -0.12, 0, C.redBrickDark, { jitter: 0 });
      pillar.c.box(0.32, 1.35, 0.32, 0, 0.67, 0);
      if (i < 3) {
        const span = b.on(frame, s * (1.2 + (i + 0.5) * 1.5), 0);
        for (let j = 1; j < 10; j++) {
          const bx = -0.75 + 1.5 * j / 10;
          span.s.rod(bx, 0.25, 0, bx, 1.15, 0, 0.014, C.ironGreen, { seg: 3, jitter: 0 });
          span.s.cone(0.03, 0.08, bx, 1.15, 0, C.ironGreen, { seg: 4 });
        }
        for (const y of [0.3, 1.05]) span.s.rod(-0.75, y, 0, 0.75, y, 0, 0.016, C.ironGreen, { seg: 3, jitter: 0 });
        span.s.box(1.5, 0.4, 0.2, 0, 0.05, 0, C.redBrick, { jitter: 0.02 });
        span.c.box(1.5, 1.2, 0.12, 0, 0.6, 0);
      }
    }
    // gate leaves: north one shut, south one ajar
    const leaf = k.at(s * 1.05, 0, 0, s > 0 ? 0 : -0.5);
    for (let j = 0; j < 7; j++) leaf.s.rod(-s * j * 0.14, 0.05, 0, -s * j * 0.14, 1.3, 0, 0.016, C.ironGreen, { seg: 3, jitter: 0 });
    for (const y of [0.1, 0.65, 1.25]) leaf.s.rod(0, y, 0, -s * 0.9, y, 0, 0.02, C.ironGreen, { seg: 3, jitter: 0 });
    if (s > 0) leaf.c.box(0.95, 1.3, 0.08, -0.45, 0.65, 0);
  }
  // arch sign over the gate
  for (const s of [-1, 1]) k.s.rod(s * 1.2, 1.4, 0, s * 1.2, 2.3, 0, 0.04, C.ironGreen, { seg: 5 });
  k.s.box(2.5, 0.42, 0.06, 0, 2.3, 0, '#b63a30', { jitter: 0 });
  sign(k, '向阳小学', 2.2, 0.36, 0, 2.3, 0.035, { bg: '#b63a30', fg: '#fff3c4', font: 'kai', weight: 900 });
  sign(k.at(0, 0, 0, Math.PI), '向阳小学', 2.2, 0.36, 0, 2.3, 0.035, { bg: '#b63a30', fg: '#fff3c4', font: 'kai', weight: 900 });
  // a notice pinned on the gate pillar: “暑假” + date
  sign(k, '暑假通知', 0.28, 0.36, 1.2, 0.95, 0.17, { bg: '#f2ecd8', fg: '#3a3a44', font: 'song', vertical: true, weight: 600 });

  // ---- gatehouse (传达室) inside the gate, north side
  const gh = b.on(frame, 2.3, -1.3);
  gh.s.block(-0.75, -0.4, -0.65, 0.75, 0.1, 0.65, C.concrete, { jitter: 0.02 });
  gh.s.box(1.5, 1.6, 1.3, 0, 0.9, 0, C.limewash, { jitter: 0.02 });
  gh.s.box(1.52, 0.6, 1.32, 0, 0.4, 0, C.wainscot, { jitter: 0 });
  gh.s.box(1.75, 0.1, 1.55, 0, 1.75, 0, C.concreteDark, { jitter: 0 });
  gh.c.block(-0.75, -0.4, -0.65, 0.75, 1.8, 0.65);
  // window facing the gate path (south, -X) and a door facing the playground (-Z)
  const win = gh.at(-0.75, 0, 0, -Math.PI / 2);
  win.d.box(0.8, 0.55, 0.02, 0, 1.05, 0.015, '#3a4256', { glow: GLOW.windows, jitter: 0 });
  win.s.frame(0.88, 0.63, 0.05, 0.04, 0, 1.05, -0.01, C.ironGreen);
  sign(win, '传达室', 0.5, 0.17, 0, 1.52, 0.02, { bg: C.limewash, fg: '#b63a30', font: 'hei', weight: 700 });
  gh.d.box(0.55, 1.1, 0.02, 0.2, 0.65, -0.66, '#4f6e8a', { jitter: 0 });
  b.spots.hide_amin = win.anchor(0, 0, 0.75, 0, -1);
  // the gatekeeper's cane chair by the gatehouse door, facing the gate
  const chair = gh.down(-1.25, 0.5, -Math.PI / 2 - 0.5);
  chair.s.box(0.46, 0.06, 0.42, 0, 0.4, 0, '#c9a46a', { jitter: 0.02 });
  chair.s.box(0.46, 0.5, 0.06, 0, 0.66, -0.19, '#c9a46a', { rot: [-0.12, 0, 0], jitter: 0.02 });
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) chair.s.box(0.04, 0.4, 0.04, x, 0.2, z, '#8a6a42', { jitter: 0 });
  chair.s.cyl(0.06, 0.22, 0.4, 0, 0.25, C.thermosRed, { seg: 8 });
  b.npcs.gatekeeper = chair.anchor(0, 0, 0.02, 0, 1);
  b.paths.amin_window = [win.p(0, 1.05, -0.1)];

  // ---- classroom block at the back of the playground
  classroomBlock(b.on(frame, 0, -7.6), 8.0);

  // ---- playground furniture
  basketballHoop(b.on(frame, -3.6, -3.9, Math.PI / 2));
  basketballHoop(b.on(frame, 3.6, -3.9, -Math.PI / 2));
  pullUpBar(b.on(frame, 4.6, -1.6, 0.0), 1.4, 1.55);
  pullUpBar(b.on(frame, 4.6, -2.6, 0.0), 1.2, 1.25);
  const sand = subDir(frame, -4.6, -1.8);
  ground.disc(sand, 1.0, 0.75, '#efd9a0', { lift: 0.04, segments: 12 });
  const sk = b.kit(b.placeAt(sand, 0.3));
  for (const s of [-1, 1]) sk.s.box(2.1, 0.12, 0.08, 0, 0.06, s * 0.78, C.concrete, { jitter: 0 });
  sk.s.box(0.1, 0.25, 0.5, 0.3, 0.08, 0.1, C.plasticRed, { rot: [0.5, 0.3, 0], jitter: 0 });
  // a football left behind
  const ball = b.kit(b.placeAt(subDir(frame, -1.0, -2.6), 0));
  ball.s.ball(0.13, 0, 0.13, 0, C.enamelWhite, { detail: 1 });
  ball.s.ball(0.05, 0.06, 0.2, 0.08, C.coal, { detail: 0 });
  // 双杠 beside the pull-up bars
  const bars = b.on(frame, 4.5, -3.8, Math.PI / 2);
  for (const z of [-0.22, 0.22]) {
    for (const x of [-0.6, 0.6]) { bars.s.cyl(0.035, 1.05, x, 0, z, C.ironGreen, { seg: 6 }); bars.c.cyl(0.05, 1.05, x, 0, z, undefined, { seg: 5 }); }
    bars.s.rod(-0.75, 1.02, z, 0.75, 1.02, z, 0.028, C.woodLight, { seg: 6 });
  }
  // a football game's goal: two piles of bricks and two schoolbags, chalk on the dirt
  for (const [x, bag] of [[-1.3, '#3c78c4'], [-0.2, '#d9473f']] as const) {
    const g = b.on(frame, x, -5.6, r() * 0.4);
    for (let i = 0; i < 3; i++) g.s.box(0.22, 0.1, 0.11, 0, 0.05 + i * 0.1, 0, i % 2 ? C.redBrick : C.redBrickDark, { rot: [0, i * 0.3, 0], jitter: 0.04 });
    const bg = b.on(frame, x + 0.35, -5.75, r());
    bg.s.box(0.28, 0.22, 0.1, 0, 0.11, 0, bag, { rot: [0.3, 0, 0], jitter: 0.02 });
    bg.s.box(0.2, 0.08, 0.02, 0, 0.12, 0.06, shade(bag, -0.2), { rot: [0.3, 0, 0], jitter: 0 });
  }
  // old desks and chairs stacked by the classroom wall for the summer clean-up
  const desks = b.on(frame, 3.3, -6.2, Math.PI);
  for (let i = 0; i < 3; i++) for (let j = 0; j < (i < 2 ? 2 : 1); j++) {
    const d = desks.at(i * 0.68 - 0.68, j * 0.62, 0, j ? 0.08 : -0.04);
    d.s.box(0.62, 0.04, 0.42, 0, 0.6, 0, C.woodLight, { jitter: 0.03 });
    d.s.box(0.6, 0.18, 0.38, 0, 0.48, 0, shade(C.woodLight, -0.12), { jitter: 0.03 });
    for (const [x, z] of [[-0.27, -0.17], [0.27, -0.17], [-0.27, 0.17], [0.27, 0.17]]) d.s.box(0.035, 0.4, 0.035, x, 0.2, z, C.ironBlue, { jitter: 0 });
  }
  for (let i = 0; i < 3; i++) {
    const c = b.on(frame, 1.5 + i * 0.5, -5.85, Math.PI + r() * 0.4);
    c.s.box(0.32, 0.03, 0.3, 0, 0.32, 0, C.woodLight, { jitter: 0.03 });
    c.s.box(0.32, 0.28, 0.03, 0, 0.5, -0.14, C.woodLight, { jitter: 0.03 });
    for (const [x, z] of [[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]]) c.s.box(0.03, 0.32, 0.03, x, 0.16, z, C.ironBlue, { jitter: 0 });
  }
  desks.c.box(2.1, 1.3, 0.5, 0, 0.6, 0);
  // the school bell: an iron bell under a little frame, its rope tied off
  const bell = b.on(frame, -4.3, -6.3);
  for (const s of [-1, 1]) bell.s.cyl(0.04, 1.9, s * 0.35, 0, 0, C.woodDark, { seg: 5 });
  bell.s.box(0.85, 0.08, 0.1, 0, 1.9, 0, C.woodDark, { jitter: 0 });
  bell.s.cyl(0.16, 0.24, 0, 1.55, 0, '#5a5650', { seg: 10, rTop: 0.08 });
  bell.s.ball(0.04, 0, 1.52, 0, '#3a3a44', { detail: 0 });
  bell.s.rod(0, 1.53, 0, 0.3, 0.9, 0.05, 0.008, C.rope, { seg: 3 });
  bell.c.box(0.8, 1.9, 0.1, 0, 0.95, 0);
  // the concrete ping-pong table and a sink by the classroom
  pingPongTable(b.on(frame, -2.6, -2.0, 0.1));
  b.emitter('pingpong', b.on(frame, -2.6, -2.0).p(0, 0.8, 0), { reach: 8, to: 0.7 });
  yardSink(b.on(frame, -1.2, -6.32));
  // brick-edged flower beds in front of the classrooms
  for (const x of [-2.9, 0.6]) {
    const bed = b.on(frame, x, -6.15);
    for (const s of [-1, 1]) bed.s.box(1.4, 0.16, 0.08, 0, 0.08, s * 0.32, C.redBrick, { jitter: 0.03 });
    for (const s of [-1, 1]) bed.s.box(0.08, 0.16, 0.64, s * 0.7, 0.08, 0, C.redBrick, { jitter: 0.03 });
    bed.s.box(1.32, 0.1, 0.56, 0, 0.05, 0, '#7a5a40', { jitter: 0 });
    for (let i = 0; i < 9; i++) {
      const fx = -0.55 + (i % 5) * 0.27, fz = i < 5 ? -0.12 : 0.13;
      bed.f.rod(fx, 0.1, fz, fx, 0.4 + (i % 3) * 0.06, fz, 0.012, C.leafMid, { seg: 3, sway: 0.4, swayHeight: 0.5 });
      bed.f.ball(0.065, fx, 0.42 + (i % 3) * 0.06, fz, ['#f2c14a', '#e0524a', '#f08ab0', '#f6efe0'][i % 4], { sway: 0.4, swayHeight: 0.5, detail: 0 });
    }
  }
  // chalk hopscotch on the path inside the gate
  const hop = b.on(frame, 0.1, -1.6, Math.PI / 2);
  for (const [x, z] of [[0, 0], [0, 0.42], [-0.21, 0.84], [0.21, 0.84], [0, 1.26], [-0.21, 1.68], [0.21, 1.68]] as const) {
    const w = x === 0 ? 0.4 : 0.38;
    for (const sz of [-1, 1]) hop.d.box(w, 0.006, 0.018, x, 0.012, z + sz * 0.2, C.chalk, { jitter: 0 });
    for (const sx of [-1, 1]) hop.d.box(0.018, 0.006, 0.4, x + sx * w / 2, 0.012, z, C.chalk, { jitter: 0 });
  }
  hop.d.box(0.06, 0.008, 0.06, 0.05, 0.014, 0.9, '#e0524a', { jitter: 0 });

  // poplars along the fence
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poplar(b.kit(b.placeAt(subDir(frame, s * (2.0 + i * 1.6), -0.7), r() * 6)), r, { scale: 1.25, leaf: C.poplarLeaf });

  // xiaobo lives in the teachers' rooms beside the school
  b.paths.home_xiaobo = [groundAt(subDir(frame, -2.0, 1.0), 0)];
  void shade;
}
