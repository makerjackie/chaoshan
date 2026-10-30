import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, OctahedronGeometry, PlaneGeometry,
  Quaternion, Scene, Vector3, type PerspectiveCamera,
} from 'three';
import { dir } from './chapter/data';
import { THINGS, book, pick, type ThingDef } from './chapter/collection';
import type { Action } from './chapter/director';
import { nearestStand, type StandProbe } from './overview/places';

/** World pickups for the 物件 tab: a small gold glint with a bob at each hidden Chaoshan thing.
 * Two instanced meshes (a spinning gem and a soft glow quad, ~10 triangles each marker), never part of the
 * merged world geometry and never a collider. A marker shows within `SEE` units of the player, E / tap
 * picks it up within `REACH`, and every story action wins over it when both are in reach. */

export const SEE = 6.5;
export const REACH = 1.7;
const SINK = 0.5;

export interface PickupSpot { thing: ThingDef; position: Vector3; normal: Vector3 }

function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,236,170,1)');
  grad.addColorStop(0.2, 'rgba(255,214,120,.7)');
  grad.addColorStop(0.55, 'rgba(255,200,90,.18)');
  grad.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const texture = new CanvasTexture(canvas);
  return texture;
}

/** Ground spots for every thing: the wanted lat/lon, moved to the nearest place the player can stand. */
export function placePickups(probe: StandProbe, radius: number): PickupSpot[] {
  const out: PickupSpot[] = [];
  for (const thing of THINGS) {
    const wanted = dir(thing.lat, thing.lon);
    const stand = nearestStand(probe, wanted, radius, 2.8);
    if (!stand) continue;
    out.push({ thing, position: stand, normal: stand.clone().normalize() });
  }
  return out;
}

export class Collectibles {
  readonly spots: PickupSpot[];
  private readonly gems: InstancedMesh;
  private readonly glows: InstancedMesh;
  private readonly dummy = new Object3D();
  private readonly spin = new Quaternion();
  private readonly up = new Vector3(0, 1, 0);
  private readonly tilt = new Quaternion();
  private enabled = true;
  onFound: (thing: ThingDef) => void = () => {};

  constructor(scene: Scene, probe: StandProbe, radius: number, private readonly has: (id: string) => boolean) {
    this.spots = placePickups(probe, radius);
    const gemMaterial = new MeshBasicMaterial({ color: new Color('#f2c14e'), transparent: true, depthWrite: false });
    this.gems = new InstancedMesh(new OctahedronGeometry(0.13, 0), gemMaterial, Math.max(1, this.spots.length));
    const glowMaterial = new MeshBasicMaterial({ map: glowTexture(), color: new Color('#ffd978'), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
    this.glows = new InstancedMesh(new PlaneGeometry(1.15, 1.15), glowMaterial, Math.max(1, this.spots.length));
    for (const mesh of [this.gems, this.glows]) {
      mesh.name = 'pickup';
      mesh.frustumCulled = false;
      mesh.renderOrder = 8;
      mesh.count = 0;
      scene.add(mesh);
    }
  }

  setEnabled(on: boolean): void { this.enabled = on; if (!on) { this.gems.count = 0; this.glows.count = 0; } }

  private distanceTo(spot: PickupSpot, from: Vector3): number { return spot.position.distanceTo(from); }

  /** Place the markers still to be found that are near enough to see. */
  update(time: number, player: Vector3, camera: PerspectiveCamera): void {
    if (!this.enabled) return;
    let n = 0;
    for (const spot of this.spots) {
      if (this.has(spot.thing.id)) continue;
      const d = this.distanceTo(spot, player);
      if (d > SEE) continue;
      const fade = Math.min(1, (SEE - d) / 1.8);
      const phase = time * 1.7 + spot.thing.lat;
      const lift = 0.5 + Math.sin(phase) * 0.07;
      this.spin.setFromAxisAngle(this.up, time * 1.3 + spot.thing.lon);
      this.tilt.setFromUnitVectors(this.up, spot.normal).multiply(this.spin);
      this.dummy.position.copy(spot.position).addScaledVector(spot.normal, lift);
      this.dummy.quaternion.copy(this.tilt);
      this.dummy.scale.setScalar(fade);
      this.dummy.updateMatrix();
      this.gems.setMatrixAt(n, this.dummy.matrix);
      this.dummy.quaternion.copy(camera.quaternion);
      this.dummy.scale.setScalar(fade * (1 + Math.sin(phase * 1.6) * 0.12));
      this.dummy.updateMatrix();
      this.glows.setMatrixAt(n, this.dummy.matrix);
      n++;
    }
    this.gems.count = this.glows.count = n;
    this.gems.instanceMatrix.needsUpdate = this.glows.instanceMatrix.needsUpdate = true;
  }

  /** E / tap actions for markers in reach. */
  actions(player: Vector3): Action[] {
    const out: Action[] = [];
    if (!this.enabled) return out;
    for (const spot of this.spots) {
      if (this.has(spot.thing.id)) continue;
      if (this.distanceTo(spot, player) > REACH + SINK) continue;
      out.push({
        subject: book('thingUnknown'), action: book('thingPick'),
        position: spot.position, radius: REACH,
        // below every story action's priority, and a little further away than it looks: talk wins
        priority: -0.8,
        run: () => this.onFound(spot.thing),
      });
    }
    return out;
  }

  /** Debug / tests. */
  find(id: string): PickupSpot | undefined { return this.spots.find(spot => spot.thing.id === id); }
  describe(): { id: string; name: string; lat: number; lon: number; found: boolean }[] {
    return this.spots.map(spot => {
      const lat = Math.asin(spot.normal.y) * 180 / Math.PI, lon = Math.atan2(spot.normal.x, spot.normal.z) * 180 / Math.PI;
      return { id: spot.thing.id, name: pick(spot.thing.name), lat: +lat.toFixed(1), lon: +lon.toFixed(1), found: this.has(spot.thing.id) };
    });
  }
}
