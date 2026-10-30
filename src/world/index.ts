import { LOW_DETAIL } from '../performance';
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshDepthMaterial, Ray, RGBADepthPacking, SphereGeometry, Vector3 } from 'three';
import { acceleratedRaycast, computeBoundsTree, type MeshBVH } from 'three-mesh-bvh';
import {
  dir, DISTRICTS, NPC_PLACEMENTS, PLANET_RADIUS, SEA_RADIUS, SPAWN, SPOT_HINTS, type FriendId, type NpcId, type SpotId,
} from '../chapter/data';
import type { SurfaceAnchor, World, WorldAnchors, WorldEvent } from '../contracts';
import { createWaterMaterial } from '../art/water';
import { setTowns, toonShared } from '../art/toon';
import { sphereTangent } from '../sphere';
import { Builder, type Ctx } from './context';
import { installDebugCamera } from './debug';
import { Ground } from './ground';
import { createWorldMaterials, GLOW } from './materials';
import { buildTerrain, type PaintHook } from './terrainMesh';
import { groundPoint, terrainHeight } from './terrain';
import { buildHalos, resetHalos } from './halos';
import { buildLaocuo } from './laocuo';
import { buildCitang } from './citang';
import { buildQilou } from './qilou';
import { buildTemple } from './temple';
import { buildPagoda } from './pagoda';
import { buildRiver } from './river';
import { buildHarbor } from './harbor';
import { buildTeahill } from './teahill';
import { buildFanke } from './fanke';
import { buildPaifang } from './paifang';
import { buildVillage } from './village';
import { buildFields } from './fields';
import { buildRoads, buildWild } from './wild';
import { buildSigns, resetSigns } from './signs';
import { buildCunluo } from './cunluo';
import { buildLaojie } from './laojie';
import { buildCaishichang } from './caishichang';
import { buildLand } from './tudi';
import { buildSounds } from './sounds';
import { loadModels, resetModels } from './models';
import { loadBakedGround } from './groundBaked';
import { loadAtlas } from './atlas';

function setupBounds(mesh: Mesh): void {
  mesh.geometry.computeBoundingBox();
  mesh.geometry.computeBoundingSphere();
  computeBoundsTree.call(mesh.geometry, { targetLeafSize: 8 });
  mesh.raycast = acceleratedRaycast;
}

function hintAnchor(lat: number, lon: number, faceLat?: number, faceLon?: number, lift = 0): SurfaceAnchor {
  const normal = dir(lat, lon);
  const position = groundPoint(normal).addScaledVector(normal, lift);
  const toward = faceLat === undefined ? new Vector3(0, 0, -1) : dir(faceLat, faceLon!).sub(normal);
  return { position, normal, forward: sphereTangent(normal, toward) };
}

export { terrainHeight };

const HOME_CHANNEL: Record<FriendId | 'player', number> = {
  player: GLOW.homePlayer, ahong: GLOW.homeAhong, ahao: GLOW.homeAhao, ayan: GLOW.homeAyan,
  ahai: GLOW.homeAhai, ajuan: GLOW.homeAjuan, arui: GLOW.homeArui,
};
/** Angle over the horizon at which the tallest scenery (pagoda, banyans) still shows. */
const HORIZON_SLACK = Math.acos(PLANET_RADIUS / (PLANET_RADIUS + 6));
const WINDOW_WARM: [number, number, number] = [1.15, 0.8, 0.42];

export async function createWorld(): Promise<World> {
  const group = new Group();
  group.name = 'ChaoshanWorld';
  const dynamicGroup = new Group();
  dynamicGroup.name = 'WorldCharacters';
  resetHalos();
  resetSigns();
  resetModels();

  // production ships the ground paint pre-baked (scripts/bake-ground.ts): fetch it while the world builds
  const bakedGround = loadBakedGround();
  const mats = createWorldMaterials();
  // the painted leaf cards and decals: cards would show as plain quads until it is in
  const atlas = loadAtlas(texture => { for (const m of [mats.solid, mats.detail, mats.foliage, mats.small]) m.uniforms.uAtlas.value = texture; });
  const b = new Builder(11);
  const ground = new Ground(b);
  const paint: PaintHook[] = [];
  const ctx: Ctx = { b, ground, mats, group, dynamicGroup, paint };

  buildLaocuo(ctx);
  buildCitang(ctx);
  buildQilou(ctx);
  buildTemple(ctx);
  buildPagoda(ctx);
  buildTeahill(ctx);
  buildFanke(ctx);
  buildPaifang(ctx);
  buildVillage(ctx);
  buildFields(ctx);
  // roads register their lines before the river and harbor scatter trees and reeds
  buildRoads(ctx);
  buildLaojie(ctx);
  // the wet market claims its lawn before the village streets fill the road frontage
  buildCaishichang(ctx);
  buildCunluo(ctx);
  buildRiver(ctx);
  buildHarbor(ctx);
  buildLand(ctx);
  buildWild(ctx);
  buildSounds(ctx);
  buildSigns(ctx);

  // Night: every window and lamp warms up; friends' own windows are switched one by one.
  const homeLevels = new Map<number, { level: number; target: number }>();
  for (const channel of Object.values(HOME_CHANNEL)) homeLevels.set(channel, { level: 0, target: 0 });
  let day = 0;
  // the parade lanterns and the opera-stage lights stay dark until the parade starts
  let parade = false;
  b.onEvent('parade:start', () => { parade = true; });
  b.onTime(value => {
    day = value;
    const dusk = Math.min(1, Math.max(0, (value - 0.5) / 0.3));
    mats.setGlow(GLOW.parade, [1.25, 0.32, 0.16], parade ? 0.3 + dusk * 0.5 : 0);
    mats.setGlow(GLOW.stage, [1.2, 0.95, 0.7], parade ? 0.6 + dusk * 0.7 : 0.1);
    const night = Math.min(1, Math.max(0, (value - 0.55) / 0.35));
    mats.setGlow(GLOW.windows, WINDOW_WARM, night * 0.85);
    mats.setGlow(GLOW.lamps, [1.25, 0.32, 0.16], Math.min(1, Math.max(0, (value - 0.62) / 0.2)) * 0.75);
    mats.setGlow(GLOW.temple, [1.3, 0.75, 0.35], 0.3 + night * 0.9);
    mats.setGlow(GLOW.pagoda, [1.25, 0.85, 0.45], night * 1.1);
    mats.setGlow(GLOW.shopLights, [1.2, 0.9, 0.55], 0.25 + night * 0.8);
    mats.setGlow(GLOW.homeDaylight, [1.0, 0.95, 0.85], 0.9 * (1 - night) - 0.25 * dusk);
  });
  b.onUpdate((time, dt) => {
    for (const [channel, state] of homeLevels) {
      if (state.level === state.target) continue;
      state.level += Math.sign(state.target - state.level) * Math.min(Math.abs(state.target - state.level), dt * 0.9);
      mats.setGlow(channel, WINDOW_WARM, state.level * 1.1);
    }
    const tvNight = Math.min(1, Math.max(0, (day - 0.45) / 0.3));
    const flicker = 0.75 + 0.25 * Math.sin(time * 13.1) * Math.sin(time * 4.7 + 1.1);
    mats.setGlow(GLOW.tv, [0.55, 0.75, 1.25], (0.15 + 0.75 * tvNight) * flicker);
    mats.setGlow(GLOW.lighthouse, [1.4, 1.1, 0.6], Math.max(0, (day - 0.6) / 0.3) * (0.6 + 0.6 * Math.max(0, Math.sin(time * 1.6))));
    mats.setGlow(GLOW.hint, [1.25, 1.0, 0.55], 0.35 + 0.3 * Math.sin(time * 3.2));
  });

  buildHalos(ctx);
  loadModels();

  // Terrain, chunked for culling; one full copy for collision.
  // facets grow a little with the radius (46 subdivisions at radius 18): the painted ground carries the detail
  const terrain = buildTerrain(Math.round(46 * Math.sqrt(PLANET_RADIUS / 18)), paint);
  // roads, yards and paving painted into one cube texture the terrain samples
  mats.terrain.uniforms.uGroundPaint.value = (await bakedGround) ?? ground.paint.bake();
  // no field patchwork in the middle of a place: the districts' cores and the village blocks
  const cores = DISTRICTS.filter(d => !['fields', 'hanjiang', 'teahill'].includes(d.id)).map(d => ({ dir: dir(d.lat, d.lon), radius: d.extent * Math.PI / 180 * PLANET_RADIUS * 0.62 }));
  setTowns(mats.terrain, [...cores, ...b.towns]);
  await atlas;
  for (const chunk of terrain.chunks) {
    const mesh = new Mesh(chunk, mats.terrain);
    mesh.name = 'Terrain';
    group.add(mesh);
  }
  const water = new Mesh(new SphereGeometry(SEA_RADIUS, 72, 48), createWaterMaterial());
  water.name = 'River';
  group.add(water);

  let triangles = 0;
  /** Casters that only need shadows while their zone is near the sunlit side (see update). */
  const casters: { mesh: Mesh; dir: Vector3 }[] = [];
  /** Every zone mesh, for horizon culling: the planet hides the far side from the follow camera. */
  const zoneMeshes: { mesh: Mesh; dir: Vector3; spread: number; fine: boolean; detail: boolean }[] = [];
  let daylight = true;
  const cutoutDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: mats.foliage.uniforms.uAtlas.value, alphaTest: 0.5 });
  for (const zone of b.zones) {
    for (const [collector, material, name] of [[zone.solid, mats.solid, 'Solid'], [zone.detail, mats.detail, 'Detail'], [zone.foliage, mats.foliage, 'Foliage'], [zone.small, mats.small, 'Small']] as const) {
      const geometry = collector.build();
      if (!geometry) continue;
      const mesh = new Mesh(geometry, material);
      mesh.name = `${name}:${zone.id}`;
      // leaf cards cast leaf-shaped shadows, not squares
      if (geometry.getAttribute('uv') && (material === mats.solid || material === mats.foliage)) mesh.customDepthMaterial = cutoutDepth;
      group.add(mesh);
      triangles += collector.triangles;
      if (material === mats.solid || material === mats.foliage) casters.push({ mesh, dir: zone.dir });
      geometry.computeBoundingSphere();
      const sphere = geometry.boundingSphere!;
      const centre = sphere.center.length();
      zoneMeshes.push({ mesh, dir: sphere.center.clone().normalize(), spread: centre > sphere.radius ? Math.asin(sphere.radius / centre) : Math.PI, fine: material === mats.small, detail: material === mats.detail });
    }
  }

  const spots = {} as Record<SpotId, SurfaceAnchor>;
  // anchors authored off the ground (a pompom up in a tree, a window sill) keep their facing
  // tangent to the sphere at their own position
  const settle = (a: SurfaceAnchor): SurfaceAnchor => {
    const normal = a.position.clone().normalize();
    return { position: a.position, normal, forward: sphereTangent(normal, a.forward) };
  };
  for (const [id, hint] of Object.entries(SPOT_HINTS) as [SpotId, typeof SPOT_HINTS[SpotId]][]) spots[id] = settle(b.spots[id] ?? hintAnchor(hint.lat, hint.lon));
  const npcs = {} as Record<NpcId, SurfaceAnchor>;
  for (const npc of NPC_PLACEMENTS) npcs[npc.id] = settle(b.npcs[npc.id] ?? hintAnchor(npc.lat, npc.lon, npc.faceLat, npc.faceLon));
  const anchors: WorldAnchors = {
    spawn: b.spawn ?? hintAnchor(SPAWN.lat, SPAWN.lon, SPAWN.faceLat, SPAWN.faceLon),
    spots, npcs, paths: b.paths,
  };

  // Collision: terrain + authored structures.
  const collisionMaterial = new MeshBasicMaterial({ side: DoubleSide });
  const terrainCollider = new Mesh(terrain.geometry, collisionMaterial);
  terrainCollider.name = 'TerrainCollider';
  terrainCollider.visible = false;
  setupBounds(terrainCollider);
  const obstacles: Mesh[] = [];
  const structureGeometry = b.structures.build();
  if (structureGeometry) {
    const structures = new Mesh(structureGeometry, new MeshBasicMaterial());
    structures.name = 'Structures';
    structures.visible = false;
    setupBounds(structures);
    obstacles.push(structures);
  }
  const colliderMeshes = [terrainCollider, ...obstacles];

  const ray = new Ray();
  const bvh = terrain.geometry.boundsTree as MeshBVH;
  const debugCamera = installDebugCamera(group);
  const sun = new Vector3();
  const viewDir = new Vector3();
  let camera: { position: Vector3 } | undefined;
  const firstTerrain = group.children.find(child => child.name === 'Terrain') as Mesh;
  const baseHook = firstTerrain.onBeforeRender;
  firstTerrain.onBeforeRender = function (r, sc, c, g, m, gr) { camera = c; baseHook.call(this, r, sc, c, g, m, gr); };
  return {
    group, dynamicGroup, radius: PLANET_RADIUS, groundMeshes: [terrainCollider], obstacleMeshes: obstacles, colliderMeshes,
    spawnNormal: anchors.spawn.normal.clone(), anchors,
    sampleRadius(normal) {
      ray.set(new Vector3(0, 0, 0), normal.clone().normalize());
      const hit = bvh.raycastFirst(ray, DoubleSide);
      return hit ? hit.distance : terrainHeight(normal.clone().normalize());
    },
    isWater(point) { return point.length() < SEA_RADIUS + 0.05 && terrainHeight(point.clone().normalize()) < SEA_RADIUS; },
    setView() {},
    update(time, dt) {
      for (const run of b.hooks.updaters) run(time, dt, camera?.position);
      sun.copy(toonShared.uLightPosition.value).normalize();
      if (camera) {
        const distance = camera.position.length();
        const far = distance > PLANET_RADIUS + 16;
        // horizon culling: a zone is drawn while any part of it (up to TALLEST above the
        // ground) can rise over the horizon seen from the camera
        const reach = Math.acos(Math.min(1, PLANET_RADIUS / Math.max(distance, PLANET_RADIUS))) + HORIZON_SLACK;
        viewDir.copy(camera.position).normalize();
        for (const zone of zoneMeshes) {
          const angle = Math.acos(Math.min(1, Math.max(-1, zone.dir.dot(viewDir))));
          // ground cover (grass, flowers) only near the camera: at a distance it is a few pixels
          // and the small glowing details (windows, lanterns) vanish at title distance in daylight
          const show = zone.fine ? !far && angle < reach * (LOW_DETAIL ? 0.4 : 0.55) + zone.spread
            : zone.detail && far && daylight ? false : angle < reach + zone.spread;
          if (zone.mesh.visible !== show) zone.mesh.visible = show;
        }
      }
      // From the follow camera only nearby zones can show their shadows; from far away
      // (title) every sunlit zone casts.
      const near = camera && camera.position.length() < PLANET_RADIUS + 16;
      if (near) viewDir.copy(camera!.position).normalize();
      for (const caster of casters) {
        const cast = caster.dir.dot(sun) > -0.05 && (near ? caster.dir.dot(viewDir) > 0.5 : !LOW_DETAIL);
        if (caster.mesh.castShadow !== cast) caster.mesh.castShadow = cast;
      }
      debugCamera?.();
    },
    drainSignals() { return b.signals.splice(0); },
    emitters: b.emitters,
    event(id: WorldEvent, instant: boolean) { for (const run of b.hooks.events[id] ?? []) run(instant); },
    setTime(value) { daylight = value < 0.55; for (const run of b.hooks.time) run(value); },
    setHomeLight(id, on) {
      const state = homeLevels.get(HOME_CHANNEL[id]);
      if (state) state.target = on ? 1 : 0;
      for (const run of b.hooks.homes[id] ?? []) run(on);
    },
    stats() {
      const out: Record<string, number> = {
        colliders: colliderMeshes.length, staticTriangles: triangles, structureTriangles: b.structures.positions.length / 9,
        terrainTriangles: terrain.geometry.getAttribute('position').count / 3,
      };
      for (const zone of b.zones) out[`tri:${zone.id}`] = zone.solid.triangles + zone.detail.triangles + zone.foliage.triangles + zone.small.triangles;
      return out;
    },
  };
}
