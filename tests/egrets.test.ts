import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { dir, PLANET_RADIUS } from '../src/chapter/data.ts';
import { EgretSim, egretParts, SCARE_RADIUS, type SpotLike } from '../src/fx/egrets.ts';

const ground = () => PLANET_RADIUS;
function spots(): SpotLike[] {
  const list: SpotLike[] = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {
    const normal = dir(-10 + j * 3.2, i * 2.6);
    const facing = new Vector3(0, 1, 0).cross(normal).normalize();
    list.push({ normal, position: normal.clone().multiplyScalar(PLANET_RADIUS), facing });
  }
  return list;
}

test('egret model stays within the triangle budget', () => {
  const p = egretParts();
  const tris = Object.values(p).reduce((sum, g) => sum + g.attributes.position.count / 3, 0);
  assert.ok(tris <= 150, `triangles ${tris}`);
});

test('egrets are deterministic and never share a spot', () => {
  const a = new EgretSim(spots(), { height: ground }), b = new EgretSim(spots(), { height: ground });
  a.run(30); b.run(30);
  assert.deepEqual(a.birds.map(x => x.pos.toArray()), b.birds.map(x => x.pos.toArray()));
  const used = new Set<number>();
  for (const bird of a.birds) if (bird.mode === 'stand') { assert.ok(!used.has(bird.spot)); used.add(bird.spot); }
});

test('an approaching player flushes egrets: low arc over the surface, landing on a free spot', () => {
  const sim = new EgretSim(spots(), { height: ground });
  const bird = sim.birds[0];
  const start = bird.pos.clone(), startSpot = bird.spot;
  const player = start.clone().addScaledVector(bird.fwd, 2);
  sim.update(1 / 30, player);
  assert.ok(bird.mode === 'fly' || bird.wait > 0, 'takes off');
  let maxAlt = 0;
  for (let t = 0; t < 12; t++) {
    for (let k = 0; k < 30; k++) {
      sim.update(1 / 30);
      for (const x of sim.birds) {
        assert.ok(Number.isFinite(x.pos.x));
        assert.ok(x.pos.length() >= PLANET_RADIUS - 1e-6, 'never inside the planet');
      }
      if (bird.mode === 'fly') maxAlt = Math.max(maxAlt, bird.pos.length() - PLANET_RADIUS);
    }
  }
  assert.equal(bird.mode, 'stand');
  assert.notEqual(bird.spot, startSpot);
  const hop = bird.pos.distanceTo(start);
  assert.ok(hop >= 3 && hop <= 28, `hop ${hop}`);
  assert.ok(maxAlt >= 1.5 && maxAlt <= 5.5, `altitude ${maxAlt}`);
  assert.ok(sim.birds.every(x => x.mode === 'fly' || sim.taken[x.spot] === x.id));
  assert.ok(SCARE_RADIUS >= 3);
});

test('the countryside keeps moving without the player', () => {
  const sim = new EgretSim(spots(), { height: ground });
  let flights = 0, was = 0;
  for (let t = 0; t < 120 * 30; t++) {
    sim.update(1 / 30);
    const flying = sim.birds.filter(x => x.mode === 'fly').length;
    if (flying > 0 && was === 0) flights++;
    was = flying;
  }
  assert.ok(flights >= 3, `flights ${flights}`);
});
