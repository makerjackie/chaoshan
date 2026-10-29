// Character heights with and without the generated heroes: npx tsx tests/tools/cast-heights.ts id,id
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { HEROES, mergePeople, parsePeople, setPeople } from '../../src/character/people.ts';
import { createCharacter } from '../../src/character/index.ts';
import type { NpcId } from '../../src/chapter/data.ts';

const read = (name: string) => {
  const file = gunzipSync(readFileSync(new URL(`../../public/models/${name}`, import.meta.url)));
  return parsePeople(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
};
const ids = (process.argv[2] ?? 'granny,grandpa,mom').split(',') as NpcId[];
setPeople(read('people.bin.gz'));
const before = ids.map(id => createCharacter(id).height);
const data = read('people.bin.gz');
for (const hero of HEROES) mergePeople(data, read(`hero-${hero}.bin.gz`));
setPeople(data);
ids.forEach((id, i) => console.log(id.padEnd(9), 'modelled', before[i].toFixed(3), 'hero', createCharacter(id).height.toFixed(3)));
