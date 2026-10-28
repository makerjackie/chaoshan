// Prints the hero player's rig anchors: npx tsx tests/tools/hero-anchors.ts
import '../people-data.ts';
import { heroOf } from '../../src/character/modelBody.ts';
const hero = heroOf('player');
for (const [k, v] of Object.entries(hero?.rig ?? {})) console.log(k.padEnd(8), v.map(n => n.toFixed(3)).join(' '));
