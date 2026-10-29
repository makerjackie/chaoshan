// Triangles per Chaoshan house builder: npx tsx tests/tools/house-cost.ts
import { Builder } from '../../src/world/context.ts';
import { dir } from '../../src/chapter/data.ts';
import { xiashanhu, sidianjin, qilouBay } from '../../src/world/cskit.ts';

function cost(name: string, build: (b: Builder) => void): void {
  const b = new Builder();
  build(b);
  let t = 0;
  for (const z of b.zones) t += z.solid.triangles + z.detail.triangles + z.foliage.triangles + z.small.triangles;
  console.log(name.padEnd(14), t);
}
cost('xiashanhu', b => xiashanhu(b.kit(b.place(5, 0, 0))));
cost('sidianjin', b => sidianjin(b.kit(b.place(5, 0, 0))));
cost('qilouBay', b => qilouBay(b.kit(b.place(5, 0, 0)), { floors: 3 }));
cost('xiashanhu lite', b => xiashanhu(b.kit(b.place(5, 0, 0)), { lite: true }));
import { gableEnd, tiledRoof, couplets, doorLeaves } from '../../src/world/cskit.ts';
cost('gableEnd', b => gableEnd(b.kit(b.place(5, 0, 0)), 'metal', 1.2, 2, 0.6, 0.1, 0, 0));
cost('roof 5x2 lite', b => tiledRoof(b.kit(b.place(5, 0, 0)), 5, 2, 2, 0.8, 0, 0, { mosaic: 1, ribStep: 0.34 }));
cost('roof no ribs', b => tiledRoof(b.kit(b.place(5, 0, 0)), 5, 2, 2, 0.8, 0, 0, { mosaic: 0, ribs: false }));
cost('couplets', b => couplets(b.kit(b.place(5, 0, 0)), 0, 0, 0.8, 1.5));
cost('doorLeaves', b => doorLeaves(b.kit(b.place(5, 0, 0)), 0, 0, 0.8, 1.5));
import { banyan, tudiShrine } from '../../src/world/foliage.ts';
import { teaTable, bambooChair, firecrackerPaper } from '../../src/world/village-props.ts';
import { mulberry32 } from '../../src/world/kit.ts';
cost('banyan', b => banyan(b.kit(b.place(5, 0, 0)), mulberry32(1), { scale: 1.2, roots: 10 }));
cost('tudiShrine', b => tudiShrine(b.kit(b.place(5, 0, 0))));
cost('teaTable', b => teaTable(b.kit(b.place(5, 0, 0))));
cost('bambooChair', b => bambooChair(b.kit(b.place(5, 0, 0))));
cost('firecracker', b => firecrackerPaper(b.kit(b.place(5, 0, 0)), mulberry32(1), 0.8, 30));
import { jianHouse, louHouse, stoneHouse } from '../../src/world/cunluo.ts';
import { lowShop } from '../../src/world/town-kit.ts';
cost('jianHouse', b => jianHouse(b.kit(b.place(5, 0, 0)), { w: 2.1, d: 3.0, wall: '#eee', gable: 'metal', couplet: 0, door: '#a33' }));
cost('louHouse', b => louHouse(b.kit(b.place(5, 0, 0)), { w: 2.5, d: 2.7, facade: '#eee', floors: 2, couplet: 0, seed: 1 }));
cost('stoneHouse', b => stoneHouse(b.kit(b.place(5, 0, 0)), { w: 2.6, d: 2.6, seed: 2, couplet: 0 }));
cost('lowShop', b => lowShop(b.kit(b.place(5, 0, 0)), { sign: '小卖部', wares: 'none' }));
