import { Group, Vector3, type ShaderMaterial } from 'three';
import { dir } from '../chapter/data';
import type { EnvironmentFx, FxFrame, World } from '../contracts';
import { toonShared } from '../art/toon';
import { createBirds } from './birds';
import { createEgrets } from './egrets';
import { EGRET_SPOTS } from '../world/tudi';
import { terrainHeight } from '../world/terrain';
import { createButterflies, type ButterflyZone } from './butterflies';
import { createDragonflies } from './dragonflies';
import { createBurstSystem } from './burst';
import { createDust, createFireflies } from './motes';
import { createPetals, type PetalEmitter } from './petals';
import { fxUniforms } from './shared';

/** Ambient and celebratory effects: birds circling over sea and districts,
 * butterflies over revived flower fields, pollen/dust around the player,
 * fireflies at dusk, falling blossom petals and the connection burst.
 *
 * Everything is GPU-driven (instanced geometry or points positioned in the
 * vertex shader) so the whole layer costs 7 draw calls and almost no CPU.
 * Sketch/color state is decided in the shaders from the shared revival waves
 * (`revivalDetail`), so effects turn from pencil to color together with the world.
 *
 * Optional world hint: `world.anchors.paths.blossomTree = [groundPoint]` places the
 * Old Street blossom tree; otherwise it defaults to dir(15, -118). */
export async function createEnvironmentFx(world: World): Promise<EnvironmentFx> {
  const group = new Group();
  group.name = 'EnvironmentFx';

  const groundOf = (point: Vector3): Vector3 => {
    const normal = point.clone().normalize();
    return normal.multiplyScalar(world.sampleRadius(normal));
  };
  const at = (lat: number, lon: number) => groundOf(dir(lat, lon));
  const anchors = world.anchors;
  const tree = groundOf(anchors.spots.photo.position);
  const zones: ButterflyZone[] = [
    { name: 'vegetable plot', ground: at(-30, -12), count: 8, radius: 2.4, altitude: [0.4, 1.3] },
    { name: 'yard', ground: at(4, -2), count: 5, radius: 3.2, altitude: [0.6, 1.8] },
    { name: 'riverbank', ground: at(-36, 30), count: 7, radius: 3.0, altitude: [0.5, 1.5] },
    { name: 'school field', ground: at(10, -66), count: 5, radius: 3.4, altitude: [0.6, 1.6] },
    { name: 'den weeds', ground: at(-24, 156), count: 5, radius: 2.6, altitude: [0.5, 1.4] },
    { name: 'melon field', ground: at(-62, 22), count: 6, radius: 3.0, altitude: [0.4, 1.3] },
    { name: 'bungalow lane', ground: at(-2, -174), count: 4, radius: 3.0, altitude: [0.6, 1.8] },
    { name: 'orchard', ground: at(30, 30), count: 4, radius: 2.4, altitude: [0.8, 1.8] },
  ];
  // red dragonflies over the water and the open fields
  const dragonZones: ButterflyZone[] = [
    { name: 'river west', ground: at(-40, -60), count: 7, radius: 3.6, altitude: [0.6, 1.6] },
    { name: 'river middle', ground: at(-38, 5), count: 9, radius: 4.0, altitude: [0.6, 1.6] },
    { name: 'river east', ground: at(-36, 70), count: 7, radius: 3.6, altitude: [0.6, 1.6] },
    { name: 'corn field', ground: at(-66, -45), count: 6, radius: 3.4, altitude: [1.2, 2.2] },
    { name: 'school field', ground: at(10, -64), count: 6, radius: 3.6, altitude: [1.0, 2.0] },
    { name: 'yard', ground: at(4, 2), count: 5, radius: 3.4, altitude: [1.4, 2.4] },
    { name: 'cinema field', ground: at(40, -114), count: 6, radius: 3.6, altitude: [1.0, 2.2] },
  ];
  // pale pagoda-tree blossoms drifting down over the yard
  const emitters: PetalEmitter[] = [
    { name: 'pagoda tree', ground: tree, count: 36, radius: 2.4, height: 4.2, fall: [7, 10], gate: 'revival' },
  ];

  const birds = createBirds();
  const egrets = createEgrets(EGRET_SPOTS, terrainHeight);
  const butterflies = createButterflies(zones);
  const dragonflies = createDragonflies(dragonZones);
  const petals = createPetals(emitters);
  const dust = createDust();
  const fireflies = createFireflies();
  const burst = createBurstSystem();
  group.add(birds.mesh, egrets.group, butterflies.mesh, dragonflies.mesh, petals.mesh, dust, fireflies, burst.group);
  // Recording only: ?nobirds keeps the flocks from crossing close to a filmed camera.
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('nobirds')) birds.mesh.visible = false;
  const baseDrawCalls = 6 + (egrets.count ? 5 : 0);

  let ground = world.radius;
  let dusk = 0;
  const api: EnvironmentFx = {
    group,
    update(frame: FxFrame) {
      const player = frame.playerPosition;
      burst.update();
      egrets.update(frame.dt, frame.playerPosition);
      dust.visible = fireflies.visible = !!player;
      if (player) {
        fxUniforms.uPlayer.value.copy(player);
        if (frame.playerNormal) fxUniforms.uPlayerUp.value.copy(frame.playerNormal);
        ground += (player.length() - ground) * (1 - Math.exp(-Math.min(frame.dt, 0.1) * 3));
        (dust.material as ShaderMaterial).uniforms.uGround.value = ground;
        (fireflies.material as ShaderMaterial).uniforms.uGround.value = ground;
      }
    },
    burst(position: Vector3, normal: Vector3, color: string) {
      const n = normal.clone().normalize();
      burst.trigger(position, n, color, world.sampleRadius(n));
    },
    setDusk(amount: number) {
      dusk = Math.min(1, Math.max(0, amount));
      toonShared.uDusk.value = dusk;
    },
    stats() {
      return {
        drawCalls: baseDrawCalls + (burst.active() > 0 ? 2 : 0), birds: birds.count, egrets: egrets.count, butterflies: butterflies.count, dragonflies: dragonflies.count, petals: petals.count, dust: 150, fireflies: 60,
        bursting: burst.active(), dusk,
      };
    },
  };
  if (import.meta.env?.DEV && typeof window !== 'undefined') {
    const look = ((window as unknown as { __unspoolLook?: Record<string, unknown> }).__unspoolLook ??= {});
    look.fx = { ...api, zones, emitters, egrets };
  }
  return api;
}
