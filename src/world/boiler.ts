import { Vector3 } from 'three';
import type { Ctx } from './context';
import { shade } from './kit';
import { C } from './palette';
import { GLOW } from './materials';
import { sign } from './signs';
import { briquettes, tricycle } from './props90';
import { subDir } from './layout';
import { Puffs } from './puffs';

/** The boiler house on the northern rise: the tall brick chimney you can see from
 * anywhere, a brick shed with a roof monitor and steel windows, the coal conveyor,
 * the insulated steam main on T-posts, the coal heap Daqiang hides behind, a
 * cinder heap, a water tower with a catwalk, and a coal cart.
 * Frame: origin at lat 50, lon 112, +Z toward the yard side (south-west). */

export function buildBoiler(ctx: Ctx): void {
  const { b, ground } = ctx;
  const frame = b.place(50, 112, 215);
  const k = b.kit(frame, 'boiler');
  const r = b.random;
  ground.disc(subDir(frame, 0, 0), 4.6, 4.0, '#a69d8c', { frame, lift: 0.015, segments: 24 });
  ground.disc(subDir(frame, -1.6, 1.4), 1.6, 1.3, '#55545c', { lift: 0.02, segments: 14 });
  ground.clear(subDir(frame, 0, 0), 4.2);

  // ---- boiler house: tall brick single storey, pilasters, steel windows, a roof monitor
  const house = b.on(frame, 0.6, -1.4);
  const HW = 1.8, HD = 1.2, WALL = 2.5;
  house.s.block(-HW, -0.6, -HD, HW, 0.15, HD, C.concrete, { jitter: 0.02 });
  house.s.box(HW * 2, WALL - 0.15, HD * 2, 0, 0.15 + (WALL - 0.15) / 2, 0, C.redBrick, { jitter: 0.02 });
  for (const sd of [-1, 1]) for (let i = 0; i <= 4; i++) {
    house.s.box(0.2, WALL - 0.15, 0.08, -HW + i * HW / 2, 0.15 + (WALL - 0.15) / 2, sd * (HD + 0.03), C.redBrickDark, { jitter: 0.02 });
  }
  for (const sd of [-1, 1]) house.s.box(0.08, WALL - 0.15, HD * 2 + 0.1, sd * (HW + 0.03), 0.15 + (WALL - 0.15) / 2, 0, C.redBrickDark, { jitter: 0.02 });
  house.s.box(HW * 2 + 0.16, 0.14, HD * 2 + 0.16, 0, WALL, 0, C.concrete, { jitter: 0 });
  // corrugated grey roof, ridge along x, with the louvred monitor on top
  house.s.gable(HD * 2 + 0.5, 0.7, HW * 2 + 0.3, 0, WALL + 0.07, 0, '#8a9096', { rot: [0, Math.PI / 2, 0] });
  const pitch = Math.atan2(0.7, HD + 0.25);
  for (const sd of [-1, 1]) for (let i = 0; i < 14; i++) {
    const x = -HW - 0.1 + (i + 0.5) * (HW * 2 + 0.2) / 14;
    house.s.box(0.05, 0.025, HD + 0.32, x, WALL + 0.07 + 0.35 + 0.02, sd * (HD + 0.25) / 2, '#767c84', { rot: [sd * pitch, 0, 0], jitter: 0 });
  }
  house.s.box(2.4, 0.42, 0.62, 0, WALL + 0.85, 0, '#6d7177', { jitter: 0 });
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) house.d.box(2.3, 0.04, 0.02, 0, WALL + 0.7 + i * 0.09, sd * 0.315, '#2e3038', { glow: GLOW.boiler, rot: [sd * 0.5, 0, 0], jitter: 0 });
  house.s.gable(0.9, 0.22, 2.6, 0, WALL + 1.06, 0, '#5d6268', { rot: [0, Math.PI / 2, 0] });
  house.c.block(-HW, -0.6, -HD, HW, 3.4, HD);
  const hf = house.at(0, 0, HD + 0.01);
  // tall steel-framed windows with small panes (one broken, one patched with board)
  for (let i = 0; i < 3; i++) {
    const x = -1.35 + i * 0.9, y = 1.55, w = 0.62, h = 1.15;
    hf.d.box(w, h, 0.02, x, y, 0.01, '#3a4256', { glow: GLOW.boiler, jitter: 0 });
    hf.s.frame(w + 0.08, h + 0.08, 0.05, 0.045, x, y, -0.01, C.ironGreen);
    for (let c = 1; c < 3; c++) hf.s.box(0.02, h, 0.02, x - w / 2 + c * w / 3, y, 0.03, C.ironGreen, { jitter: 0 });
    for (let rr = 1; rr < 5; rr++) hf.s.box(w, 0.02, 0.02, x, y - h / 2 + rr * h / 5, 0.03, C.ironGreen, { jitter: 0 });
    if (i === 1) hf.s.box(w / 3 - 0.02, h / 5 - 0.02, 0.015, x + w / 3, y + h / 5, 0.035, C.woodLight, { rot: [0, 0, 0.08], jitter: 0 });
    if (i === 0) hf.s.box(w / 3 - 0.03, h / 5 - 0.03, 0.01, x - w / 3, y - h / 5, 0.02, '#1e2028', { jitter: 0 });
    hf.s.box(w + 0.16, 0.05, 0.1, x, y - h / 2 - 0.06, 0.04, C.concrete, { jitter: 0 });
    // soot over the lintel
    hf.d.box(w + 0.1, 0.22, 0.01, x, y + h / 2 + 0.16, 0.005, shade(C.redBrickDark, -0.35), { jitter: 0.05 });
  }
  // steel double door, one leaf swung out, the fire glowing inside
  const dx = 1.35;
  hf.d.box(0.9, 1.4, 0.03, dx, 0.85, 0.0, '#2a2120', { glow: GLOW.boiler, jitter: 0 });
  hf.s.frame(1.02, 1.5, 0.06, 0.06, dx, 0.84, -0.01, '#4a5058');
  hf.s.box(0.44, 1.38, 0.04, dx - 0.22, 0.84, 0.03, '#56606a', { jitter: 0 });
  for (let i = 0; i < 4; i++) for (const xx of [-0.4, -0.04]) hf.s.box(0.025, 0.025, 0.01, dx + xx, 0.3 + i * 0.36, 0.055, '#3e464e', { jitter: 0 });
  const leaf = hf.at(dx + 0.45, 0, 0.02, -1.1);
  leaf.s.box(0.44, 1.38, 0.04, -0.22, 0.84, 0, '#56606a', { jitter: 0 });
  leaf.s.box(0.36, 0.04, 0.045, -0.22, 0.5, 0, '#3e464e', { jitter: 0 });
  leaf.c.box(0.44, 1.4, 0.06, -0.22, 0.7, 0);
  hf.s.box(1.2, 0.08, 0.35, dx, 1.72, 0.17, C.concrete, { jitter: 0 });
  sign(hf, '锅炉房', 0.9, 0.3, -0.45, 0.62, 0.02, { bg: C.limewash, fg: '#3a3a44', font: 'hei', weight: 800, worn: true });
  sign(hf, '闲人免进', 0.42, 0.15, dx, 1.86, 0.06, { bg: '#f2ecd8', fg: '#b63a30', font: 'hei', weight: 700 });
  // shift chalkboard and the pressure gauge by the door
  hf.s.box(0.5, 0.36, 0.03, 0.45, 0.72, 0.02, '#4a3a2a', { jitter: 0 });
  hf.s.box(0.44, 0.3, 0.02, 0.45, 0.72, 0.035, '#2f4a3e', { jitter: 0 });
  for (let i = 0; i < 4; i++) hf.s.box(0.18 + (i % 2) * 0.12, 0.012, 0.005, 0.38 + (i % 2) * 0.04, 0.82 - i * 0.065, 0.047, C.chalk, { jitter: 0 });
  hf.s.cyl(0.08, 0.04, 0.82, 1.2, 0.02, '#c9ced6', { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
  hf.s.cyl(0.065, 0.01, 0.82, 1.2, 0.06, C.enamelWhite, { rot: [Math.PI / 2, 0, 0], seg: 10, jitter: 0 });
  hf.s.box(0.008, 0.05, 0.005, 0.83, 1.21, 0.072, '#b63a30', { rot: [0, 0, -0.6], jitter: 0 });
  hf.s.rod(0.82, 1.12, 0.03, 0.82, 0.95, 0.03, 0.012, '#8a9096', { seg: 4 });

  // ---- the insulated steam main: out of the side wall and off toward the compound on T-posts
  const pipeY = 1.95;
  const side = house.at(HW, 0, 0);
  side.s.rod(0, pipeY, -0.3, 0.6, pipeY, -0.3, 0.09, '#e8e2d4', { seg: 8 });
  const pipe = b.on(frame, 3.05, -1.7);
  pipe.s.ball(0.11, 0, pipeY, 0, '#e8e2d4', { detail: 0 });
  // T-posts each stand on the real ground; the pipe runs post top to post top, then
  // elbows down into a concrete pit where it goes underground toward the compound
  const wk = b.worldKit('boiler');
  let last = pipe.p(0, pipeY, 0);
  for (const z of [0.7, 2.0, 3.2]) {
    const post = b.on(frame, 3.05, -1.7 + z);
    post.s.rod(0, 0, 0, 0, pipeY - 0.1, 0, 0.045, '#5d6268', { seg: 5 });
    post.s.box(0.4, 0.05, 0.08, 0, pipeY - 0.1, 0, '#5d6268', { jitter: 0 });
    post.s.box(0.16, 0.12, 0.16, 0, 0.06, 0, C.concrete, { jitter: 0 });
    post.c.cyl(0.07, pipeY, 0, 0, 0, undefined, { seg: 5 });
    const p = post.p(0, pipeY, 0);
    wk.s.rod(last.x, last.y, last.z, p.x, p.y, p.z, 0.09, '#e8e2d4', { seg: 8 });
    wk.s.ball(0.1, p.x, p.y, p.z, '#c9c1b0', { detail: 0 });
    last = p;
  }
  const pit = b.on(frame, 3.05, -1.7 + 4.0);
  const bend = pit.p(0, pipeY, 0);
  wk.s.rod(last.x, last.y, last.z, bend.x, bend.y, bend.z, 0.09, '#e8e2d4', { seg: 8 });
  wk.s.ball(0.11, bend.x, bend.y, bend.z, '#c9c1b0', { detail: 0 });
  pit.s.rod(0, pipeY, 0, 0, 0.2, 0, 0.09, '#e8e2d4', { seg: 8 });
  pit.s.box(0.6, 0.22, 0.6, 0, 0.08, 0, C.concrete, { jitter: 0.02 });
  pit.s.box(0.44, 0.02, 0.44, 0, 0.2, 0, '#4a4e54', { jitter: 0 });
  pit.c.box(0.6, pipeY, 0.6, 0, pipeY / 2, 0);
  // the valve wheel at the elbow, a weeping joint that steams
  pipe.s.rod(0, pipeY + 0.08, 0.15, 0, pipeY + 0.35, 0.15, 0.02, C.ironLight, { seg: 4 });
  pipe.s.cyl(0.12, 0.02, 0, pipeY + 0.36, 0.15, '#b63a30', { seg: 10, jitter: 0 });
  const steam = new Puffs(ctx, pit.p(0, pipeY + 0.1, -0.55), { count: 5, radius: 0.08, rise: 0.7, drift: 0.2, speed: 0.4, color: '#f4f1ea', seed: 13 });
  steam.set(true, true);

  // ---- the coal conveyor: a steel truss from the heap up into the hopper on the wall
  const conv = b.on(frame, -0.95, 2.3);
  const top = new Vector3(0.3, 2.45, -2.45), bot = new Vector3(0, 0.3, 0);
  for (const sd of [-1, 1]) conv.s.rod(bot.x + sd * 0.2, bot.y, bot.z, top.x + sd * 0.2, top.y, top.z, 0.025, '#4e6a5e', { seg: 4 });
  for (const sd of [-1, 1]) conv.s.rod(bot.x + sd * 0.2, bot.y + 0.18, bot.z, top.x + sd * 0.2, top.y + 0.18, top.z, 0.018, '#4e6a5e', { seg: 4 });
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, p = new Vector3().lerpVectors(bot, top, t);
    conv.s.rod(p.x - 0.2, p.y, p.z, p.x + 0.2, p.y, p.z, 0.015, '#4e6a5e', { seg: 3, jitter: 0 });
    conv.s.rod(p.x - 0.2, p.y, p.z, p.x - 0.2, p.y + 0.18, p.z, 0.012, '#4e6a5e', { seg: 3, jitter: 0 });
    conv.s.rod(p.x + 0.2, p.y, p.z, p.x + 0.2, p.y + 0.18, p.z, 0.012, '#4e6a5e', { seg: 3, jitter: 0 });
    if (i % 2) conv.s.ball(0.06, p.x + (i % 3 - 1) * 0.06, p.y + 0.06, p.z, C.coalBlack, { detail: 0 });
  }
  const mid = new Vector3().lerpVectors(bot, top, 0.5);
  conv.s.box(0.3, 0.03, bot.distanceTo(top), mid.x, mid.y + 0.02, mid.z, '#5a6670', { rot: [-Math.atan2(top.y - bot.y, Math.hypot(top.x - bot.x, top.z - bot.z)), Math.atan2(top.x - bot.x, top.z - bot.z), 0], jitter: 0 });
  for (const t of [0.35, 0.7]) {
    const p = new Vector3().lerpVectors(bot, top, t);
    for (const sd of [-1, 1]) conv.s.rod(p.x + sd * 0.2, 0, p.z, p.x + sd * 0.2, p.y, p.z, 0.022, '#4e6a5e', { seg: 4 });
  }
  conv.s.box(0.5, 0.4, 0.4, top.x, top.y + 0.1, top.z - 0.05, '#5d6268', { jitter: 0.02 });
  conv.s.cyl(0.08, 0.25, bot.x, 0, bot.z, '#5d6268', { seg: 6 });

  // ---- the cinder heap: pale grey slag with rusty clinkers, an iron shovel stuck in
  const cinder = b.on(frame, 2.1, 2.6);
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, d = r() * 0.6;
    cinder.s.ball(0.25 + r() * 0.2, Math.cos(a) * d, 0.05 + (1 - d) * 0.25, Math.sin(a) * d, i % 4 === 0 ? '#9a7a62' : i % 2 ? '#b9b4aa' : '#a7a299', { detail: 0, rot: [r() * 3, r() * 3, 0], scale: [1.1, 0.6, 1.1] });
  }
  cinder.s.rod(0.2, 0.3, 0.1, 0.4, 1.1, 0.25, 0.018, C.woodDark, { seg: 4 });
  cinder.s.box(0.16, 0.02, 0.2, 0.18, 0.22, 0.08, C.ironLight, { rot: [0.9, 0, 0.2], jitter: 0 });
  cinder.c.cyl(0.75, 0.5, 0, 0, 0, undefined, { seg: 8, rTop: 0.3 });

  // ---- the chimney: tapered brick with two white bands and an iron ladder
  const ch = b.on(frame, -1.9, -2.2);
  ch.s.box(1.1, 0.6, 1.1, 0, 0.3, 0, C.concrete, { jitter: 0 });
  ch.s.cyl(0.52, 8.8, 0, 0.55, 0, C.redBrick, { seg: 12, rTop: 0.33 });
  ch.s.cyl(0.36, 0.25, 0, 9.3, 0, C.redBrickDark, { seg: 12, rTop: 0.36 });
  for (const [y, rr] of [[7.6, 0.385], [8.4, 0.36]] as const) ch.s.cyl(rr + 0.02, 0.3, 0, y, 0, C.limewash, { seg: 12, rTop: rr });
  for (let i = 0; i < 26; i++) {
    const y = 0.9 + i * 0.32, rr = 0.52 - (0.19 * (y - 0.55) / 8.8) + 0.05;
    ch.s.rod(-0.08, y, rr, 0.08, y, rr, 0.01, C.rust, { seg: 3, jitter: 0 });
  }
  for (const s of [-1, 1]) ch.s.rod(s * 0.08, 0.9, 0.57, s * 0.08, 9.0, 0.38, 0.012, C.rust, { seg: 3, jitter: 0 });
  ch.c.cyl(0.55, 9.5, 0, 0, 0, undefined, { seg: 10 });
  const smoke = new Puffs(ctx, ch.p(0, 9.55, 0), { count: 10, radius: 0.32, rise: 3.2, drift: 0.8, speed: 0.12, color: '#d9d6d0', seed: 9 });
  smoke.set(true, true);

  // ---- the coal heap (Daqiang hides behind it) and the coal cart
  const heap = b.on(frame, -1.6, 1.4);
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = r() * 0.9;
    heap.s.ball(0.32 + r() * 0.3, Math.cos(a) * d, 0.1 + (1 - d) * 0.45, Math.sin(a) * d, i % 3 ? C.coalBlack : shade(C.coalBlack, 0.12), { detail: 0, rot: [r() * 3, r() * 3, 0], scale: [1.1, 0.7, 1.1] });
  }
  heap.c.cyl(1.25, 1.15, 0, 0, 0, undefined, { seg: 10, rTop: 0.5 });
  b.spots.hide_daqiang = heap.anchor(-0.4, 0, -1.55, 0, 1);
  const cart = b.on(frame, 0.9, 1.6, 0.6);
  cart.s.box(0.8, 0.35, 0.55, 0, 0.5, 0, C.ironBlue, { jitter: 0.02 });
  for (let i = 0; i < 5; i++) cart.s.ball(0.12, -0.25 + i * 0.12, 0.7, (i % 2 - 0.5) * 0.15, C.coalBlack, { detail: 0 });
  for (const s of [-1, 1]) cart.s.cyl(0.2, 0.06, 0.15, 0.2, s * 0.32, C.coal, { rot: [Math.PI / 2, 0, 0], seg: 8, jitter: 0 });
  cart.s.rod(-0.4, 0.55, -0.2, -1.0, 0.75, -0.25, 0.02, C.woodDark, { seg: 4 });
  cart.s.rod(-0.4, 0.55, 0.2, -1.0, 0.75, 0.25, 0.02, C.woodDark, { seg: 4 });
  cart.c.box(0.8, 0.7, 0.6, 0, 0.35, 0);
  briquettes(b.on(frame, 2.6, -0.1, -Math.PI / 2), 4, 5, 3);

  // ---- water tower on four legs
  const tower = b.on(frame, 2.8, -3.0);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
    tower.s.rod(x * 1.2, 0, z * 1.2, x * 0.8, 3.0, z * 0.8, 0.06, C.concreteDark, { seg: 5 });
    tower.c.cyl(0.1, 3.0, x * 1.1, 0, z * 1.1, undefined, { seg: 5 });
  }
  for (const y of [1.0, 2.0]) for (const [ax, az, bx, bz] of [[-0.5, -0.5, 0.5, -0.5], [0.5, -0.5, 0.5, 0.5], [0.5, 0.5, -0.5, 0.5], [-0.5, 0.5, -0.5, -0.5]]) {
    const s = 1.2 - y * 0.13;
    tower.s.rod(ax * s, y, az * s, bx * s, y, bz * s, 0.03, C.concreteDark, { seg: 4 });
  }
  tower.s.cyl(0.85, 1.3, 0, 3.0, 0, C.concrete, { seg: 12 });
  tower.s.cone(0.95, 0.5, 0, 4.3, 0, C.concreteDark, { seg: 12 });
  tower.s.cyl(0.88, 0.1, 0, 3.6, 0, '#b63a30', { seg: 12 });
  // rust streaks, the catwalk ring with its railing, a ladder up one leg, the overflow pipe
  for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.3; tower.d.box(0.06, 0.5 + (i % 3) * 0.2, 0.01, Math.sin(a) * 0.855, 3.7 - (i % 3) * 0.1, Math.cos(a) * 0.855, '#9a7a62', { rot: [0, a, 0], jitter: 0.05 }); }
  tower.s.cyl(1.15, 0.06, 0, 2.95, 0, '#6d7177', { seg: 16, jitter: 0 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; tower.s.rod(Math.sin(a) * 1.12, 3.0, Math.cos(a) * 1.12, Math.sin(a) * 1.12, 3.4, Math.cos(a) * 1.12, 0.012, '#6d7177', { seg: 3, jitter: 0 }); }
  tower.s.cyl(1.13, 0.03, 0, 3.4, 0, '#6d7177', { seg: 16, caps: 'none', jitter: 0 });
  for (const sd of [-1, 1]) tower.s.rod(0.6 + sd * 0.12, 0, 0.75, 0.6 + sd * 0.12, 3.0, 0.75, 0.014, C.rust, { seg: 3, jitter: 0 });
  for (let i = 0; i < 12; i++) tower.s.rod(0.48, 0.25 + i * 0.24, 0.75, 0.72, 0.25 + i * 0.24, 0.75, 0.01, C.rust, { seg: 3, jitter: 0 });
  tower.s.rod(-0.75, 3.2, -0.3, -0.75, 0.05, -0.55, 0.04, C.ironLight, { seg: 5 });
  tower.s.rod(0, 4.8, 0, 0, 5.4, 0, 0.015, C.ironLight, { seg: 3 });

  // ---- a broken tricycle against the wall
  tricycle(b.on(frame, -0.6, 0.4, 2.5));
  void Vector3;
}
