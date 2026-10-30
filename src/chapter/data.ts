import { Vector3 } from 'three';

/** Canonical ids and layout for 潮汕小星球. World, residents, gang, story and
 * copy all key off these ids; never rename one without updating every user. */

export const PLANET_RADIUS = 22;
/** Water level of the Han river and the harbor bay (both shallow enough to wade). */
export const SEA_RADIUS = PLANET_RADIUS - 0.38;

/** Unit direction from latitude/longitude in degrees. */
export function dir(lat: number, lon: number): Vector3 {
  const a = lat * Math.PI / 180, b = lon * Math.PI / 180;
  return new Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b));
}

export type DistrictId = 'laocuo' | 'citang' | 'qilou' | 'temple' | 'pagoda' | 'hanjiang' | 'harbor' | 'teahill' | 'fanke' | 'paifang' | 'village' | 'fields' | 'caishichang';

export interface DistrictDef { id: DistrictId; lat: number; lon: number; /** angular radius in degrees */ extent: number }
export const DISTRICTS: readonly DistrictDef[] = [
  { id: 'laocuo', lat: 5, lon: 0, extent: 16 },
  { id: 'citang', lat: 29, lon: 0, extent: 12 },
  { id: 'qilou', lat: 4, lon: 58, extent: 18 },
  { id: 'temple', lat: 8, lon: -60, extent: 18 },
  { id: 'pagoda', lat: 50, lon: 115, extent: 16 },
  { id: 'hanjiang', lat: -40, lon: 0, extent: 30 },
  { id: 'harbor', lat: -28, lon: 156, extent: 20 },
  { id: 'teahill', lat: 68, lon: -35, extent: 20 },
  { id: 'fanke', lat: 40, lon: -112, extent: 14 },
  { id: 'paifang', lat: 31.5, lon: 86, extent: 14 },
  { id: 'village', lat: -1, lon: -172, extent: 18 },
  { id: 'fields', lat: -66, lon: 30, extent: 40 },
  { id: 'caishichang', lat: 8, lon: 31.5, extent: 6 },
];

/** The six members of the kids' yingge troupe you call out, in story order. */
export const FRIENDS = ['ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui'] as const;
export type FriendId = typeof FRIENDS[number];
/** Townsfolk: each says one line (and teaches one Teochew word) when you talk to them;
 * the food sellers also let you taste their food for the handbook. */
export const TOWNSFOLK = [
  'caoguo', 'beefman', 'noodleman', 'gooseaunt', 'tangcong', 'oyster', 'guoaunt', 'oliveaunt',
  'actor', 'fanke', 'pijiao', 'teafarmer', 'captain', 'douhua',
] as const;
export type TownsfolkId = typeof TOWNSFOLK[number];
export type NpcId = FriendId | 'mom' | 'granny' | 'grandpa' | 'nana' | 'uncleA' | 'uncleB' | 'dog' | TownsfolkId;

/** Gang members needed before a friend can be helped. */
export const FRIEND_NEEDS: Record<FriendId, number> = { ahong: 0, ahao: 0, ayan: 0, ahai: 0, ajuan: 2, arui: 3 };

/** Instrument each friend adds to the walking theme (gongs-and-drums ensemble). */
export const FRIEND_INSTRUMENT: Record<FriendId, 'harmonica' | 'drum' | 'bell' | 'bass' | 'marimba' | 'organ'> = {
  ahong: 'harmonica', ahao: 'drum', ayan: 'bass', ahai: 'organ', ajuan: 'bell', arui: 'marimba',
};

/** Accent color per friend (gang chips, letter doodles, photo frame). */
export const FRIEND_COLORS: Record<FriendId, string> = {
  ahong: '#c8402f', ahao: '#e0a62e', ayan: '#3b3b44', ahai: '#2f6f9e', ajuan: '#d6382e', arui: '#e86f8f',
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

/** Hints only: the world builder authors the exact anchors (window sills, shop counters). */
export const NPC_PLACEMENTS: readonly NpcPlacement[] = [
  { id: 'ahong', district: 'laocuo', lat: 1.5, lon: 1.5, faceLat: 10, faceLon: 0, note: 'your cousin in the front yard, shouting at the door; yingge sticks in hand' },
  { id: 'mom', district: 'laocuo', lat: 8.6, lon: -1.6, faceLat: 2, faceLon: 0, note: 'your mom at the door of the old house' },
  { id: 'granny', district: 'laocuo', lat: 4.5, lon: -6.5, faceLat: 4.5, faceLon: -4, note: 'granny at the kungfu-tea table in the front yard' },
  { id: 'dog', district: 'laocuo', lat: 0, lon: -4, faceLat: 3, faceLon: 0, note: 'Ah-Huang the village dog, wanders' },
  { id: 'grandpa', district: 'citang', lat: 25, lon: 2.6, faceLat: 22, faceLon: 0, note: 'grandpa by the big drum at the ancestral hall door, hand on his back' },
  { id: 'ajuan', district: 'citang', lat: 22.5, lon: -3.5, faceLat: 22.5, faceLon: 0, note: 'practising yingge sticks alone by a chalk circle on the hall forecourt' },
  { id: 'ahao', district: 'qilou', lat: 7.2, lon: 50, faceLat: 2, faceLon: 50, note: 'inside his 2F arcade window, doing homework' },
  { id: 'nana', district: 'qilou', lat: 7.2, lon: 49.2, faceLat: 2, faceLon: 49.2, note: 'ahao’s granny, pops up at the same window' },
  { id: 'ayan', district: 'qilou', lat: 1.4, lon: 60, faceLat: 4, faceLon: 60, note: 'pounding beef at the beef-ball shop counter under the arcade' },
  { id: 'beefman', district: 'qilou', lat: 1.0, lon: 61.4, faceLat: 4, faceLon: 61.4, note: 'ayan’s dad, the beef-ball shop owner' },
  { id: 'noodleman', district: 'qilou', lat: 7.0, lon: 55, faceLat: 4, faceLon: 55, note: 'rice-noodle (kway teow) shop under the arcade' },
  { id: 'gooseaunt', district: 'qilou', lat: 7.0, lon: 64, faceLat: 4, faceLon: 64, note: 'braised-goose shop, geese hanging behind her' },
  { id: 'tangcong', district: 'qilou', lat: 3.5, lon: 70, faceLat: 3.5, faceLon: 64, note: 'sugar-onion pancake stall at the corner building' },
  { id: 'pijiao', district: 'qilou', lat: 1.0, lon: 66, faceLat: 4, faceLon: 66, note: 'old letter carrier in front of the former remittance-letter office' },
  { id: 'arui', district: 'temple', lat: 9.5, lon: -52, faceLat: 9.5, faceLon: -56, note: 'crying under the big banyan, her red pompom stuck in the branches' },
  { id: 'uncleA', district: 'temple', lat: 5.5, lon: -51, faceLat: 5.5, faceLon: -53, note: 'old man brewing tea on a stone bench under the banyan' },
  { id: 'uncleB', district: 'temple', lat: 5.5, lon: -55, faceLat: 5.5, faceLon: -53, note: 'his friend across the tea tray' },
  { id: 'actor', district: 'temple', lat: 10, lon: -66, faceLat: 10, faceLon: -60, note: 'a Teochew opera actor in costume by the stage' },
  { id: 'ahai', district: 'harbor', lat: -22, lon: 150, faceLat: -28, faceLon: 154, note: 'on the quay, empty goose basket, looking for his runaway goose' },
  { id: 'captain', district: 'harbor', lat: -24, lon: 160, faceLat: -28, faceLon: 158, note: 'old captain mending nets by the red-headed junk' },
  { id: 'oyster', district: 'harbor', lat: -19, lon: 162, faceLat: -22, faceLon: 160, note: 'oyster-omelette stall at the end of the quay' },
  { id: 'oliveaunt', district: 'pagoda', lat: 46, lon: 110, faceLat: 50, faceLon: 115, note: 'olive seller by the pagoda steps' },
  { id: 'fanke', district: 'fanke', lat: 37, lon: -108, faceLat: 40, faceLon: -112, note: 'the overseas-returned grandpa on his mansion steps' },
  { id: 'teafarmer', district: 'teahill', lat: 63, lon: -30, faceLat: 66, faceLon: -35, note: 'tea farmer roasting leaves at the tea shed' },
  { id: 'guoaunt', district: 'village', lat: 0, lon: -170, faceLat: -2, faceLon: -172, note: 'auntie pressing peach-shaped kueh in wooden molds' },
  { id: 'douhua', district: 'village', lat: -3, lon: -176, faceLat: -1, faceLon: -172, note: 'tofu-pudding seller with his shoulder-pole buckets' },
  { id: 'caoguo', district: 'laocuo', lat: 3, lon: 12, faceLat: 3, faceLon: 20, note: 'the grass-jelly seller walking the road with his shoulder pole, calling out' },
];

export type SpotId =
  | 'home_door' | 'pole' | 'under_ahao' | 'goose' | 'drill' | 'stack' | 'pompom' | 'photo' | 'farewell' | 'tea'
  | 'st_temple' | 'st_paifang' | 'st_qilou' | 'st_bridge' | 'st_citang' | 'market';

export interface AnchorHint { lat: number; lon: number; note: string }
export const SPOT_HINTS: Record<SpotId, AnchorHint> = {
  home_door: { lat: 8.0, lon: 0, note: 'the recessed door of granny’s house — also where you spawn' },
  tea: { lat: 4.5, lon: -5, note: 'granny’s kungfu-tea table (the tea mini-game)' },
  pole: { lat: 6.5, lon: 53, note: 'bamboo laundry pole leaning on an arcade pillar' },
  under_ahao: { lat: 5.6, lon: 50, note: 'arcade walkway spot under ahao’s window' },
  goose: { lat: -40, lon: 128, note: 'the runaway lion-head goose hiding in the banana grove by the river mouth' },
  drill: { lat: 22.5, lon: -1.2, note: 'chalk circle on the ancestral-hall forecourt (needs 2)' },
  stack: { lat: 9.0, lon: -53.4, note: 'chalk circle under the banyan branch (needs 3)' },
  pompom: { lat: 9.6, lon: -54, note: 'the red pompom caught in the banyan branch' },
  photo: { lat: 24.6, lon: 0, note: 'hall steps: face painting and the group photo' },
  farewell: { lat: -27, lon: 152, note: 'end of the quay beside the red-headed junk: ahong watches the water' },
  market: { lat: 8, lon: 31.5, note: 'the morning wet market (菜市场): the aisle between the stalls, facing the road' },
  st_temple: { lat: 7, lon: -56, note: 'parade station 1: the temple square' },
  st_paifang: { lat: 28, lon: 76, note: 'parade station 2: under the first stone archway' },
  st_qilou: { lat: 4, lon: 62, note: 'parade station 3: middle of the arcade street' },
  st_bridge: { lat: -32, lon: 8, note: 'parade station 4: north end of the pontoon bridge' },
  st_citang: { lat: 22, lon: 1.5, note: 'parade station 5: the ancestral-hall forecourt (finale)' },
};

/** Parade stations in walking order. */
export const PARADE: readonly SpotId[] = ['st_temple', 'st_paifang', 'st_qilou', 'st_bridge', 'st_citang'];

/** Where each friend lives (their door lantern lights at night, they run home here). */
export const HOME_DOOR: Record<FriendId, { lat: number; lon: number }> = {
  ahong: { lat: 8, lon: 9 }, ahao: { lat: 6, lon: 48 }, ayan: { lat: 2, lon: 62 },
  ahai: { lat: -18, lon: 148 }, ajuan: { lat: 20, lon: -9 }, arui: { lat: 2, lon: -168 },
};

/** You start just outside granny’s door, facing the front yard. */
export const SPAWN = { lat: 7.4, lon: 0, faceLat: 0, faceLon: 0 };

/** Things you can taste on the planet; each has a card in the handbook (art/cards/<id>.png). */
export const FOODS = [
  'beefball', 'guotiao', 'goose', 'tangcong', 'oyster', 'fishball', 'caoguo', 'douhua',
  'hongtaoguo', 'shuquguo', 'tianguo', 'olive', 'tea', 'springroll', 'laoxianghuang', 'shaguozhou',
] as const;
export type FoodId = typeof FOODS[number];
/** Who gives you a taste of what (shaguozhou is the late supper at home). */
export const FOOD_FROM: Partial<Record<NpcId, FoodId>> = {
  beefman: 'beefball', noodleman: 'guotiao', gooseaunt: 'goose', tangcong: 'tangcong', oyster: 'oyster',
  captain: 'fishball', caoguo: 'caoguo', douhua: 'douhua', guoaunt: 'hongtaoguo', mom: 'shuquguo',
  granny: 'tianguo', oliveaunt: 'olive', teafarmer: 'tea', uncleB: 'springroll', fanke: 'laoxianghuang',
};
