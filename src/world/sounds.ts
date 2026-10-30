import type { Vector3 } from 'three';
import { dir } from '../chapter/data';
import { ZONES, type Ctx } from './context';
import { groundPoint } from './terrain';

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
    // and now and then the crowd chants along with the troupe
    if (id !== 'st_temple' && id !== 'st_citang') b.emitter('clip', up(at.position, 1.4), { clip: 'yinggeChant', reach: 10, cycle: [18, 40], from: 0.57 });
    b.emitter('clip', up(at.position, 0.4), { clip: 'firecrackers', reach: 9, level: 0.7, from: 0.57, cycle: [9, 50] });
  }
  // beef balls being pounded under the arcade
  if (npc.ayan) b.emitter('pound', up(npc.ayan.position, 0.9), { reach: 8, to: 0.85 });
  // the ding-ding candy man somewhere in the village lanes
  if (npc.guoaunt) b.emitter('cry', up(npc.guoaunt.position, 1.4), { call: 'icepop', reach: 14, every: [28, 55], to: 0.75 });

  // ---- everyday recordings (openly licensed, see docs/ASSETS.md): the planet between the story places
  const ground = (lat: number, lon: number, h: number) => up(groundPoint(dir(lat, lon)), h);
  // every village block: hens in the lanes, a rooster now and then (mostly mornings), a dog,
  // kids laughing somewhere, a wok going in the evening
  ZONES.filter(zone => zone.id.startsWith('cun-')).forEach((zone, i) => {
    b.emitter('clip', ground(zone.lat, zone.lon, 0.6), { clip: 'chickens', reach: 9, level: 0.6, to: 0.75 });
    b.emitter('rooster', ground(zone.lat + 3, zone.lon - 4, 1.5), { reach: 16, to: i % 2 ? 0.45 : 0.7 });
    b.emitter('dog', ground(zone.lat - 3, zone.lon + 4, 0.6), { reach: 12 });
    if (i % 2 === 0) b.emitter('kids', ground(zone.lat, zone.lon + 2, 1), { reach: 10, to: 0.7 });
    b.emitter('kitchen', ground(zone.lat - 2, zone.lon, 1.2), { reach: 7, from: 0.55 });
  });
  // granny's house after dark: a Teochew grandma singing to the little ones
  if (spot.home_door) b.emitter('clip', up(spot.home_door.position, 1.2), { clip: 'grandma', reach: 7, level: 0.75, from: 0.72, cycle: [30, 45] });
  // the old market street: traffic and voices, a hawker's loudspeaker, a night-market crowd
  b.emitter('clip', ground(3, 92, 1.4), { clip: 'street', reach: 12, level: 0.8 });
  b.emitter('clip', ground(2.5, 112, 1.4), { clip: 'market', reach: 12, level: 0.9 });
  b.emitter('clip', ground(3, 86, 1.6), { clip: 'hawker', reach: 10, level: 0.8, cycle: [15, 35], to: 0.9 });
  // the morning wet market: haggling voices (recorded crowd, daytime only), hens and a goose in the cages
  if (spot.market) {
    b.emitter('clip', up(spot.market.position, 1.4), { clip: 'market', reach: 10, level: 0.8, to: 0.6 });
    b.emitter('clip', up(spot.market.position, 0.4), { clip: 'chickens', reach: 6, level: 0.5, to: 0.6 });
  }
  // the harbor: the bay lapping, boats idling, gulls over the quay
  b.emitter('clip', ground(-28, 156, 1), { clip: 'harbor', reach: 14 });
  for (const [lat, lon] of [[-36, 150], [-44, 164], [-38, 128]] as const) b.emitter('clip', ground(lat, lon, 0.3), { clip: 'waves', reach: 11 });
  b.emitter('clip', ground(-31, 160, 0.6), { clip: 'engine', reach: 8, level: 0.7, cycle: [20, 40], to: 0.85 });
  for (const [lat, lon] of [[-26, 150], [-34, 162], [-20, 158]] as const) b.emitter('gull', ground(lat, lon, 3), { reach: 14, to: 0.85 });
  // fields and orchards: magpie robins and bulbuls by day, frogs and toads at night
  for (const [lat, lon] of [[-57, 20], [-60, -60], [-64, 100], [-20, 128], [58, 90], [-18, -84]] as const) {
    b.emitter('clip', ground(lat, lon, 2), { clip: lat % 2 ? 'birds' : 'bulbul', reach: 11, level: 0.8, to: 0.6 });
    b.emitter('clip', ground(lat - 3, lon + 5, 0.4), { clip: 'frogs', reach: 10, level: 0.8, from: 0.68 });
  }
  // the temple: the wooden fish knocked in the hall, the bell now and then (before the parade takes over)
  if (spot.st_temple) {
    b.emitter('clip', up(spot.st_temple.position, 1.2), { clip: 'muyu', reach: 6, level: 0.7, to: 0.56, cycle: [12, 20] });
    b.emitter('templebell', up(spot.st_temple.position, 2), { reach: 14, to: 0.56 });
  }
  // mahjong in a front room of every other village through the afternoon
  ZONES.filter(zone => zone.id.startsWith('cun-')).forEach((zone, i) => {
    if (i % 2 === 0) b.emitter('clip', ground(zone.lat + 1.5, zone.lon - 2, 1), { clip: 'mahjong', reach: 6, level: 0.7, from: 0.2, to: 0.8 });
  });
  // scooters going by on the cement roads (silent until the recording has loaded)
  for (const [lat, lon] of [[3, 25], [5, -40], [-20, 5], [8, -100], [30, 140], [48, 30]] as const) b.emitter('scooter', ground(lat, lon, 0.6), { reach: 12, to: 0.85 });
  // wind over the tea hill
  b.emitter('clip', ground(68, -35, 2.5), { clip: 'breeze', reach: 16, level: 0.7 });
  // a lion dance drumming in the far villages once the festival is on
  for (const [lat, lon] of [[22, -160], [22, 122]] as const) b.emitter('clip', ground(lat, lon, 1.2), { clip: 'liondance', reach: 15, level: 0.8, from: 0.45, cycle: [40, 30] });
  // once the festival is on, firecrackers crackle in far villages
  for (const [lat, lon] of [[40, -150], [-10, 130], [60, 40], [-20, -110]] as const) {
    b.emitter('clip', ground(lat, lon, 1), { clip: 'firecrackersFar', reach: 26, level: 0.5, from: 0.5, cycle: [12, 50] });
  }
}
