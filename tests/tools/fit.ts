// Ground-fit audit: npx tsx tests/tools/fit.ts [--raw]
// Lists posts whose foot floats above the curved ground and long level runs (rails, walls)
// whose clearance changes along their length, worst first, grouped by the line that drew them.
// --raw measures the authored geometry (automatic rod footings off).
import { FIT } from '../../src/world/kit.ts';
import { createWorld } from '../../src/world/index.ts';

FIT.enabled = true;
FIT.noFix = process.argv.includes('--raw');
await createWorld();

type Row = { where: string; count: number; worst: number };
const group = (kind: 'post' | 'run' | 'spot', limit: number) => {
  const rows = new Map<string, Row>();
  for (const r of FIT.records) {
    if (r.kind !== kind || r.gap < limit) continue;
    const row = rows.get(r.where) ?? { where: r.where, count: 0, worst: 0 };
    row.count++; row.worst = Math.max(row.worst, r.gap);
    rows.set(r.where, row);
  }
  return [...rows.values()].sort((a, b) => b.worst - a.worst);
};
const posts = FIT.records.filter(r => r.kind === 'post');
console.log(`posts ${posts.length}, floating > 0.04: ${posts.filter(r => r.gap > 0.04).length}, worst ${Math.max(0, ...posts.map(r => r.gap)).toFixed(3)}`);
for (const r of group('post', 0.04).slice(0, 25)) console.log('post', r.where.padEnd(18), String(r.count).padStart(4), r.worst.toFixed(3));
console.log('runs whose clearance varies > 0.08 along their length:');
for (const r of group('run', 0.08).slice(0, 25)) {
  const worst = FIT.records.filter(x => x.kind === 'run' && x.where === r.where).sort((a, b) => b.gap - a.gap)[0];
  console.log('run ', r.where.padEnd(18), String(r.count).padStart(4), r.worst.toFixed(3), ' clearance along:', worst.along!.map(c => c.toFixed(2)).join(' '));
}
console.log('things set down with k.at(x, 0, z) that float > 0.06 (the solid layer only):');
for (const r of group('spot', 0.06).slice(0, 30)) console.log('spot', r.where.padEnd(18), String(r.count).padStart(4), r.worst.toFixed(3));
