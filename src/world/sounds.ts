import type { Vector3 } from 'three';
import type { Ctx } from './context';

/** The planet's recorded soundscape, placed after every district has set its anchors:
 * opera at the stage, the zheng on the overseas grandpa's radio, string music at
 * granny's tea table, yingge drums at the hall, gongs and firecrackers once the parade
 * is on, the candy man in the village lanes, beef pounding and tea pouring. Clip ids are
 * in src/audio/clips.ts; time windows use the story clock (0 morning … 1 night, the
 * parade starts near 0.56). */
export function buildSounds(ctx: Ctx): void {
  const { b } = ctx;
  const up = (p: Vector3, h: number) => p.clone().addScaledVector(p.clone().normalize(), h);
  const npc = b.npcs, spot = b.spots;
  // the opera troupe rehearses all day, then plays the evening show
  if (npc.actor) b.emitter('clip', up(npc.actor.position, 1.4), { clip: 'opera', reach: 13, cycle: [70, 35] });
  if (npc.actor) b.emitter('clip', up(npc.actor.position, 1.4), { clip: 'opera', reach: 15, level: 1.1, from: 0.6 });
  // a radio playing old Chaozhou zheng at the overseas mansion; string music by granny's tea table
  if (npc.fanke) b.emitter('clip', up(npc.fanke.position, 1.2), { clip: 'zheng', reach: 8, level: 0.8 });
  if (spot.tea) b.emitter('clip', up(spot.tea.position, 1.0), { clip: 'xianshi', reach: 7, level: 0.55, to: 0.8 });
  if (spot.tea) b.emitter('teapour', up(spot.tea.position, 0.6), { reach: 6, to: 0.9 });
  // the troupe's drums practising by the hall, in bursts; then the parade gongs and drums
  if (npc.grandpa) b.emitter('clip', up(npc.grandpa.position, 1), { clip: 'yingge', reach: 12, cycle: [16, 40], to: 0.55 });
  for (const id of ['st_temple', 'st_paifang', 'st_qilou', 'st_bridge', 'st_citang'] as const) {
    const at = spot[id];
    if (!at) continue;
    b.emitter('clip', up(at.position, 1.2), { clip: id === 'st_temple' || id === 'st_citang' ? 'daluogu' : 'yingge', reach: 11, from: 0.57 });
    b.emitter('clip', up(at.position, 0.4), { clip: 'firecrackers', reach: 9, level: 0.7, from: 0.57, cycle: [9, 50] });
  }
  // beef balls being pounded under the arcade
  if (npc.ayan) b.emitter('pound', up(npc.ayan.position, 0.9), { reach: 8, to: 0.85 });
  // the ding-ding candy man somewhere in the village lanes
  if (npc.guoaunt) b.emitter('cry', up(npc.guoaunt.position, 1.4), { call: 'icepop', reach: 14, every: [28, 55], to: 0.75 });
}
