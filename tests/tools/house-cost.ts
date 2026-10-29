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
