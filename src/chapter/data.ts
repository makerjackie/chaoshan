import { Vector3 } from 'three';

/** Canonical ids and layout for 暑假最后一天. World, residents, gang, story and
 * copy all key off these ids; never rename one without updating every user. */

export const PLANET_RADIUS = 14;
/** The river is the only water; its surface sits a little below the land. */
export const SEA_RADIUS = 13.62;

/** Unit direction from latitude/longitude in degrees. */
export function dir(lat: number, lon: number): Vector3 {
  const a = lat * Math.PI / 180, b = lon * Math.PI / 180;
  return new Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b));
}

export type DistrictId = 'yard' | 'block' | 'shop' | 'school' | 'boiler' | 'river' | 'den' | 'factory' | 'cinema' | 'street' | 'hutong' | 'fields';

export interface DistrictDef { id: DistrictId; lat: number; lon: number; /** angular radius in degrees */ extent: number }
export const DISTRICTS: readonly DistrictDef[] = [
  { id: 'yard', lat: 3, lon: 0, extent: 18 },
  { id: 'block', lat: 25, lon: 0, extent: 12 },
  { id: 'shop', lat: 4, lon: 56, extent: 18 },
  { id: 'school', lat: 10, lon: -60, extent: 20 },
  { id: 'boiler', lat: 50, lon: 115, extent: 18 },
  { id: 'river', lat: -40, lon: 0, extent: 30 },
  { id: 'den', lat: -24, lon: 158, extent: 16 },
  { id: 'factory', lat: 66, lon: -35, extent: 20 },
  { id: 'cinema', lat: 40, lon: -112, extent: 14 },
  { id: 'street', lat: 24, lon: 80, extent: 14 },
  { id: 'hutong', lat: -2, lon: -174, extent: 18 },
  { id: 'fields', lat: -64, lon: 30, extent: 40 },
];

/** The six friends you call down, in the order the story introduces them. */
export const FRIENDS = ['ayuan', 'xiaopang', 'daqiang', 'xiaobo', 'amin', 'niuniu'] as const;
export type FriendId = typeof FRIENDS[number];
/** Townsfolk of the new places: each says one line of the era when you talk to them. */
export const TOWNSFOLK = ['barber', 'customer', 'popcorn', 'melonSeller', 'projectionist', 'guard', 'birdman', 'washer', 'marbleA', 'marbleB', 'farmer', 'peddler'] as const;
export type TownsfolkId = typeof TOWNSFOLK[number];
export type NpcId = FriendId | 'mom' | 'granny' | 'nana' | 'aunt' | 'chessA' | 'chessB' | 'dog' | 'repairman' | 'gatekeeper' | 'knitter' | TownsfolkId;

/** Gang members needed before a friend can be helped. */
export const FRIEND_NEEDS: Record<FriendId, number> = { ayuan: 0, xiaopang: 0, daqiang: 0, xiaobo: 0, amin: 2, niuniu: 3 };

/** Instrument each friend adds to the walking theme. */
export const FRIEND_INSTRUMENT: Record<FriendId, 'harmonica' | 'drum' | 'bell' | 'bass' | 'marimba' | 'organ'> = {
  ayuan: 'harmonica', xiaopang: 'drum', daqiang: 'bass', xiaobo: 'organ', amin: 'bell', niuniu: 'marimba',
};

/** Accent color per friend (gang chips, essay doodles, photo frame). */
export const FRIEND_COLORS: Record<FriendId, string> = {
  ayuan: '#3c6fb4', xiaopang: '#e0524a', daqiang: '#4f7a4a', xiaobo: '#8a6bc0', amin: '#e86f8f', niuniu: '#f0b43c',
};

export interface NpcPlacement {
  id: NpcId;
  district: DistrictId;
  lat: number;
  lon: number;
  faceLat: number;
  faceLon: number;
  note: string;
}

/** Hints only: the world builder authors the exact anchors (window sills, steps). */
export const NPC_PLACEMENTS: readonly NpcPlacement[] = [
  { id: 'ayuan', district: 'yard', lat: 15.5, lon: 2.5, faceLat: 25, faceLon: -1.5, note: 'below your window, shouting up' },
  { id: 'xiaopang', district: 'block', lat: 22, lon: 3.2, faceLat: 10, faceLon: 3, note: 'inside his 2F window (sleeping, then at the sill)' },
  { id: 'nana', district: 'block', lat: 22, lon: 2.2, faceLat: 10, faceLon: 2, note: 'xiaopang’s grandma, pops up at the same window' },
  { id: 'mom', district: 'block', lat: 22, lon: -2.6, faceLat: 10, faceLon: -2.6, note: 'your mom on the 3F balcony' },
  { id: 'daqiang', district: 'shop', lat: 1.2, lon: 49, faceLat: 2, faceLon: 40, note: 'on the shop steps with a stack of picture cards' },
  { id: 'aunt', district: 'shop', lat: 4.6, lon: 55.8, faceLat: 3.5, faceLon: 49, note: 'behind the shop counter' },
  { id: 'xiaobo', district: 'river', lat: -30, lon: 28, faceLat: -38, faceLon: 34, note: 'on the riverbank, staring at the reeds' },
  { id: 'amin', district: 'yard', lat: -1, lon: 11, faceLat: 4, faceLon: 4, note: 'between the two rubber-band trees' },
  { id: 'niuniu', district: 'shop', lat: 13.5, lon: 60, faceLat: 9, faceLon: 54, note: 'crying under the bike shed' },
  { id: 'granny', district: 'yard', lat: 9.5, lon: -9, faceLat: 5, faceLon: -2, note: 'your granny on a bamboo recliner by the clothesline' },
  { id: 'chessA', district: 'yard', lat: 5.5, lon: 9.3, faceLat: 5.5, faceLon: 11, note: 'old man at the stone chess table' },
  { id: 'chessB', district: 'yard', lat: 5.5, lon: 12.7, faceLat: 5.5, faceLon: 11, note: 'his opponent' },
  { id: 'dog', district: 'yard', lat: 0, lon: -4, faceLat: 3, faceLon: 0, note: 'Dahuang the yard dog, wanders' },
  { id: 'repairman', district: 'shop', lat: -1, lon: 64, faceLat: -3, faceLon: 64, note: 'the bike repairman at his stall' },
  { id: 'gatekeeper', district: 'school', lat: 7, lon: -60, faceLat: 7, faceLon: -55, note: 'the school gatekeeper dozing by the gatehouse' },
  { id: 'knitter', district: 'block', lat: 18, lon: 6, faceLat: 10, faceLon: 6, note: 'Auntie Wang knitting by stairwell 2' },
  { id: 'barber', district: 'street', lat: 25, lon: 77, faceLat: 22, faceLon: 78, note: 'the barber behind his chair outside the shop' },
  { id: 'customer', district: 'street', lat: 25, lon: 77.8, faceLat: 22, faceLon: 78, note: 'an old man in the barber chair, white cape on' },
  { id: 'popcorn', district: 'street', lat: 21, lon: 84, faceLat: 24, faceLon: 84, note: 'the popcorn man cranking his iron cooker over a fire' },
  { id: 'melonSeller', district: 'street', lat: 27, lon: 72, faceLat: 24, faceLon: 74, note: 'watermelon seller under a big umbrella' },
  { id: 'projectionist', district: 'cinema', lat: 37, lon: -104, faceLat: 40, faceLon: -112, note: 'the projectionist setting up for tonight' },
  { id: 'guard', district: 'factory', lat: 60, lon: -27, faceLat: 56, faceLon: -22, note: 'the factory gate guard with his tea jar' },
  { id: 'birdman', district: 'hutong', lat: 0, lon: -177, faceLat: -4, faceLon: -176, note: 'old man airing his songbird cage' },
  { id: 'washer', district: 'hutong', lat: -4, lon: -170, faceLat: -2, faceLon: -172, note: 'an auntie washing clothes on a washboard' },
  { id: 'marbleA', district: 'hutong', lat: 1.5, lon: -171, faceLat: 1.5, faceLon: -172, note: 'a kid crouched at the marble ring' },
  { id: 'marbleB', district: 'hutong', lat: 1.5, lon: -173, faceLat: 1.5, faceLon: -172, note: 'his rival across the ring' },
  { id: 'peddler', district: 'yard', lat: 3, lon: 12, faceLat: 3, faceLon: 20, note: 'the knife grinder walking the road with his bench on his shoulder' },
  { id: 'farmer', district: 'fields', lat: -61, lon: 20, faceLat: -58, faceLon: 18, note: 'old man watching the melon field from his hut' },
];

export type SpotId =
  | 'home_door' | 'pole' | 'under_xiaopang' | 'block_door' | 'car' | 'rope' | 'stack' | 'shuttle'
  | 'tree' | 'den' | 'popsicle' | 'phone'
  | 'hide_xiaopang' | 'hide_daqiang' | 'hide_xiaobo' | 'hide_amin' | 'hide_niuniu';

export interface AnchorHint { lat: number; lon: number; note: string }
export const SPOT_HINTS: Record<SpotId, AnchorHint> = {
  home_door: { lat: 19.6, lon: -2.4, note: 'your stairwell door (left unit) — also where you spawn' },
  block_door: { lat: 19.6, lon: 2.4, note: 'right stairwell door, friends from the block come out here' },
  pole: { lat: 12.2, lon: -12, note: 'bamboo clothes pole leaning on the clothesline post' },
  under_xiaopang: { lat: 18.6, lon: 3.6, note: 'ground spot under xiaopang’s window' },
  car: { lat: -41, lon: 44, note: 'the toy car stuck in the reeds' },
  rope: { lat: 0.2, lon: 9.2, note: 'chalk circle beside the rubber-band trees (needs 2)' },
  stack: { lat: 10.8, lon: 59.5, note: 'chalk circle at the bike-shed eave (needs 3)' },
  shuttle: { lat: 12, lon: 60.5, note: 'the shuttlecock on the bike-shed roof' },
  tree: { lat: 6.5, lon: 4, note: 'trunk of the big pagoda tree: count here, found kids gather here' },
  den: { lat: -23.5, lon: 156, note: 'mouth of the big concrete pipe in the secret den' },
  popsicle: { lat: 3.6, lon: 53.6, note: 'the shop freezer' },
  phone: { lat: 1.5, lon: 54.5, note: 'public phone on the shop wall' },
  hide_xiaopang: { lat: 11.5, lon: -14.5, note: 'behind the bedsheets on the clothesline (feet show)' },
  hide_daqiang: { lat: 46, lon: 104, note: 'behind the coal heap at the boiler house' },
  hide_xiaobo: { lat: -36.5, lon: 22, note: 'crouched in the reeds by the river' },
  hide_amin: { lat: 12, lon: -50, note: 'inside the school gatehouse (braids show at the window)' },
  hide_niuniu: { lat: 1, lon: -5.5, note: 'under the concrete ping-pong table' },
};

export const HIDE_SPOT: Record<Exclude<FriendId, 'ayuan'>, SpotId> = {
  xiaopang: 'hide_xiaopang', daqiang: 'hide_daqiang', xiaobo: 'hide_xiaobo', amin: 'hide_amin', niuniu: 'hide_niuniu',
};

/** Where each friend lives (their window lights up at night, they run home here). */
export const HOME_DOOR: Record<FriendId, { lat: number; lon: number }> = {
  ayuan: { lat: 19.6, lon: 2.4 }, xiaopang: { lat: 19.6, lon: 2.4 }, daqiang: { lat: 6, lon: 64 },
  xiaobo: { lat: 14, lon: -44 }, amin: { lat: 19.6, lon: -2.4 }, niuniu: { lat: 12, lon: 52 },
};

/** You start just outside your stairwell door, facing the yard. */
export const SPAWN = { lat: 18.6, lon: -2.4, faceLat: 5, faceLon: -1 };

/** The railway is a great circle tilted 22° against the equator (pole at lat 68, lon 0):
 * it crosses south of the yard at lat −22 and north of the den at lat +22. */
export const RAIL_POLE = { lat: 68, lon: 0 };
export const TRAIN_LAP_SECONDS = 95;
