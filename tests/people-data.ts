// Loads the Blender bodies (public/models/people.bin.gz) and heroes the way the browser does,
// so character tests build the real models instead of the procedural fallback.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { HEROES, mergePeople, parsePeople, setPeople } from '../src/character/people.ts';

const read = (name: string) => {
  const file = gunzipSync(readFileSync(new URL(`../public/models/${name}`, import.meta.url)));
  return parsePeople(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
};
const data = read('people.bin.gz');
for (const hero of HEROES) mergePeople(data, read(`hero-${hero}.bin.gz`));
setPeople(data);
