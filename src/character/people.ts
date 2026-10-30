import { LOW_DETAIL } from '../performance';

/** Bodies and garments modelled in Blender (art/blender/people.py -> public/models/people.bin.gz).
 *
 * Each part is a skinned mesh in the bind pose of a canonical child or adult
 * (+Y up, +Z face, arms and legs straight down, two bones per vertex), with a
 * color slot per vertex, a body region per skin vertex and shape-key deltas.
 * The game refits it to every person's own proportions (see modelBody.ts). */

export interface PeoplePart {
  name: string;
  build: 'child' | 'adult';
  covers: string[];
  /** Body vertices this garment hides, as [start, count, ...] runs. */
  hidden: number[];
  vertices: number;
  position: Float32Array;
  normal: Int8Array;
  bone0: Uint8Array;
  bone1: Uint8Array;
  /** Weight of bone0 in 0..255 (bone1 gets the rest). */
  weight: Uint8Array;
  region: Uint8Array;
  slot: Uint8Array;
  index: Uint16Array;
  deltas: Record<string, Float32Array>;
}

export interface PeopleData {
  bones: string[];
  slots: string[];
  regions: string[];
  /** Canonical bind positions of every bone per build. */
  rigs: Record<string, Record<string, [number, number, number]>>;
  parts: Map<string, PeoplePart>;
}

interface Header {
  version: number;
  /** Positions and deltas are int16 multiples of this. */
  quant: number;
  bones: string[];
  slots: string[];
  regions: string[];
  rigs: PeopleData['rigs'];
  parts: (Omit<PeoplePart, 'position' | 'normal' | 'bone0' | 'bone1' | 'weight' | 'region' | 'slot' | 'index' | 'deltas'> & {
    indices: number;
    position: number; normal: number; bone0: number; bone1: number; weight: number; region: number; slot: number; index: number;
    deltas: Record<string, number>;
  })[];
}

export function parsePeople(buffer: ArrayBuffer): PeopleData {
  const view = new DataView(buffer);
  const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (magic !== 'PPL1') throw new Error('people.bin: bad magic');
  // (version 2: int16 positions)
  const headerLength = view.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, headerLength))) as Header;
  const base = 8 + headerLength;
  const parts = new Map<string, PeoplePart>();
  for (const p of header.parts) {
    const n = p.vertices;
    const deltas: Record<string, Float32Array> = {};
    const q = header.quant;
    const unpack = (offset: number) => Float32Array.from(new Int16Array(buffer, base + offset, n * 3), x => x * q);
    for (const [key, offset] of Object.entries(p.deltas)) deltas[key] = unpack(offset);
    parts.set(`${p.build}|${p.name}`, {
      name: p.name, build: p.build, covers: p.covers, hidden: p.hidden ?? [], vertices: n,
      position: unpack(p.position),
      normal: new Int8Array(buffer, base + p.normal, n * 3),
      bone0: new Uint8Array(buffer, base + p.bone0, n),
      bone1: new Uint8Array(buffer, base + p.bone1, n),
      weight: new Uint8Array(buffer, base + p.weight, n),
      region: new Uint8Array(buffer, base + p.region, n),
      slot: new Uint8Array(buffer, base + p.slot, n),
      index: new Uint16Array(buffer, base + p.index, p.indices),
      deltas,
    });
  }
  return { bones: header.bones, slots: header.slots, regions: header.regions, rigs: header.rigs, parts };
}

let loaded: PeopleData | null = null;

/** Characters built before this (or without the file) use the procedural body. */
export function setPeople(data: PeopleData | null): void { loaded = data; }
export function people(): PeopleData | null { return loaded; }

async function fetchPeople(url: string): Promise<PeopleData> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status}`);
  // gzipped by the build script (the CDN does not compress binary files); a server
  // that adds Content-Encoding hands it over already unpacked
  let buffer = await response.arrayBuffer();
  const head = new Uint8Array(buffer, 0, 2);
  if (head[0] === 0x1f && head[1] === 0x8b) {
    buffer = await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  return parsePeople(buffer);
}

/** Heroes: whole generated characters (art/blender/hero.py), one file each, merged into the people data. */
export const HEROES = ['player', 'ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui', 'granny', 'grandpa', 'mom', 'caoguo', 'uncleA', 'uncleB', 'beefman', 'noodleman', 'captain', 'douhua', 'fanke', 'guoaunt', 'gooseaunt', 'oliveaunt', 'oyster', 'pijiao', 'tangcong', 'teafarmer', 'nana', 'actor', 'marketveg', 'marketfish', 'marketbutcher', 'marketgranny', 'marketmom'] as const;

/** Heroes that are always drawn in full detail: the player and the gang (the six kids). */
export const FULL_DETAIL_HEROES: readonly string[] = ['player', 'ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui'];

/** Which hero files to fetch: both levels of detail, or (phones) the low one for everybody and
 * the full one only for the player and the gang, so a phone does not download what it never draws. */
export type HeroDetail = 'both' | 'bystanders-low';

/** Every named person and the player are heroes, so the game starts from their own files (each carries the
 * bone and slot tables). `people.bin.gz` (generic bodies, garments, hair: 550 KB) is only the fallback for a
 * hero that failed to load, and for the character preview without heroes; it is not fetched otherwise. */
export async function loadPeople(url = '/models/people.bin.gz', heroes: readonly string[] = HEROES, detail: HeroDetail = LOW_DETAIL ? 'bystanders-low' : 'both'): Promise<PeopleData | null> {
  const base: PeopleData = { bones: [], slots: [], regions: [], rigs: {}, parts: new Map() };
  let failed = heroes.length === 0;
  await Promise.all(heroes.map(async name => {
    const full = detail === 'both' || FULL_DETAIL_HEROES.includes(name);
    for (const lo of [false, true]) {
      if (!lo && !full) continue;
      try {
        mergePeople(base, await fetchPeople(`/models/hero-${name}${lo ? '-lo' : ''}.bin.gz`));
      } catch (error) {
        // a missing low variant only means the full mesh is used everywhere
        if (!lo) { failed = true; console.warn(`hero ${name} not loaded`, error); }
      }
    }
    if (!base.parts.has(`hero-${name}|hero:${name}`) && !base.parts.has(`hero-${name}|hero:${name}:lo`)) failed = true;
  }));
  if (failed || !base.bones.length) {
    try {
      const generic = await fetchPeople(url);
      if (!base.bones.length) { base.bones = generic.bones; base.slots = generic.slots; base.regions = generic.regions; }
      for (const [key, part] of generic.parts) if (!base.parts.has(key)) base.parts.set(key, part);
      for (const [key, rig] of Object.entries(generic.rigs)) base.rigs[key] ??= rig;
    } catch (error) {
      console.warn('people.bin not loaded; using procedural bodies', error);
      if (!base.bones.length) { loaded = null; return null; }
    }
  }
  loaded = base;
  return loaded;
}

export function mergePeople(into: PeopleData, from: PeopleData): void {
  if (!into.bones.length) { into.bones = from.bones; into.slots = from.slots; into.regions = from.regions; }
  for (const [key, part] of from.parts) into.parts.set(key, part);
  Object.assign(into.rigs, from.rigs);
}
