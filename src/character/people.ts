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
export const HEROES = ['player', 'ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui', 'granny', 'grandpa', 'mom', 'caoguo', 'uncleA', 'uncleB', 'beefman', 'noodleman', 'captain', 'douhua', 'fanke', 'guoaunt', 'gooseaunt', 'oliveaunt', 'oyster', 'pijiao', 'tangcong', 'teafarmer', 'nana', 'actor'] as const;

/** Heroes that are always drawn in full detail: the player and the gang (the six kids). */
export const FULL_DETAIL_HEROES: readonly string[] = ['player', 'ahong', 'ahao', 'ayan', 'ahai', 'ajuan', 'arui'];

/** Which hero files to fetch: both levels of detail, or (phones) the low one for everybody and
 * the full one only for the player and the gang, so a phone does not download what it never draws. */
export type HeroDetail = 'both' | 'bystanders-low';

export async function loadPeople(url = '/models/people.bin.gz', heroes: readonly string[] = HEROES, detail: HeroDetail = LOW_DETAIL ? 'bystanders-low' : 'both'): Promise<PeopleData | null> {
  try {
    loaded = await fetchPeople(url);
  } catch (error) {
    console.warn('people.bin not loaded; using procedural bodies', error);
    loaded = null;
    return null;
  }
  await Promise.all(heroes.map(async name => {
    const full = detail === 'both' || FULL_DETAIL_HEROES.includes(name);
    for (const lo of [false, true]) {
      if (!lo && !full) continue;
      try {
        mergePeople(loaded!, await fetchPeople(`/models/hero-${name}${lo ? '-lo' : ''}.bin.gz`));
      } catch (error) {
        // a missing low variant only means the full mesh is used everywhere
        if (!lo) console.warn(`hero ${name} not loaded`, error);
      }
    }
  }));
  return loaded;
}

export function mergePeople(into: PeopleData, from: PeopleData): void {
  for (const [key, part] of from.parts) into.parts.set(key, part);
  Object.assign(into.rigs, from.rigs);
}
