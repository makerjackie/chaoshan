// Lists the Blender parts the cast and the wardrobe need (input of art/blender/people.py):
//   npx tsx scripts/people-parts.ts > art/blender/parts.json
import { SPECS } from '../src/character/cast/index.ts';
import { legacyOutfit } from '../src/character/humanoid.ts';
import { outfitPartNames } from '../src/character/modelBody.ts';
import { BOTTOMS, SHOES, TOPS, wardrobeOutfit, type WardrobeState } from '../src/character/outfit.ts';

const need: Record<string, Set<string>> = { child: new Set(), adult: new Set() };
const add = (build: string, outfit: Parameters<typeof outfitPartNames>[0]) => {
  const n = outfitPartNames(outfit);
  for (const name of [n.top, n.bottom, n.shoes, ...n.extras]) if (name) need[build].add(name);
};
for (const spec of Object.values(SPECS)) add(spec.build === 'adult' || spec.build === 'elder' ? 'adult' : 'child', spec.outfit ?? legacyOutfit(spec));
for (const top of Object.keys(TOPS)) for (const bottom of Object.keys(BOTTOMS)) for (const shoes of Object.keys(SHOES)) {
  add('child', wardrobeOutfit({ hair: 'bowl', top, bottom, shoes } as WardrobeState));
}
console.log(JSON.stringify({ child: [...need.child].sort(), adult: [...need.adult].sort() }, null, 1));
