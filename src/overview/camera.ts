import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { sphereTangent } from '../sphere';
import { PLANET_RADIUS } from '../chapter/data';

/** The globe camera of the planet overview. It always looks at the planet centre from
 * `distance`, oriented by a quaternion: dragging turns that quaternion about the camera's own
 * axes (a trackball), so there are no poles and no gimbal lock. Flights between the follow
 * camera and the globe slerp the view direction around the planet (never through it) and the
 * camera orientation, with an eased clock. */

export interface CameraPose { position: Vector3; quaternion: Quaternion }

const ease = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Scaled with the planet radius (tuned at 18: 31 / 75 / 54). */
export const OVERVIEW_DISTANCE = { min: 31 * PLANET_RADIUS / 18, max: 75 * PLANET_RADIUS / 18, start: 54 * PLANET_RADIUS / 18 };

function slerpDirection(a: Vector3, b: Vector3, t: number, out: Vector3): Vector3 {
  const dot = Math.min(1, Math.max(-1, a.dot(b)));
  const angle = Math.acos(dot);
  if (angle < 1e-4) return out.copy(a).lerp(b, t).normalize();
  if (Math.PI - angle < 1e-3) return out.copy(a).applyAxisAngle(sphereTangent(a), angle * t);
  const s = Math.sin(angle);
  return out.copy(a).multiplyScalar(Math.sin((1 - t) * angle) / s).addScaledVector(b, Math.sin(t * angle) / s).normalize();
}

/** Orientation of a camera at `direction * distance` looking at the planet centre with `up` on top. */
export function globeQuaternion(direction: Vector3, up: Vector3): Quaternion {
  const eye = direction.clone().normalize();
  const top = sphereTangent(eye, up);
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye, new Vector3(), top));
}

export class OverviewCamera {
  /** Where the globe view sits: camera orientation (looking at the centre) and distance. */
  readonly orientation = new Quaternion();
  distance = OVERVIEW_DISTANCE.start;
  private wantedDistance = OVERVIEW_DISTANCE.start;
  private flight: { from: CameraPose; to: () => CameraPose; time: number; duration: number; done?: () => void } | null = null;

  get flying(): boolean { return this.flight !== null; }

  /** Globe pose for the current orientation and distance. */
  pose(): CameraPose {
    const back = new Vector3(0, 0, 1).applyQuaternion(this.orientation);
    return { position: back.multiplyScalar(this.distance), quaternion: this.orientation.clone() };
  }

  /** Centre the globe on `normal` with `up` toward the top of the screen. */
  aim(normal: Vector3, up: Vector3, distance = this.wantedDistance): void {
    this.orientation.copy(globeQuaternion(normal, up));
    this.distance = this.wantedDistance = distance;
  }

  /** Trackball: a drag moves the surface under the finger (rotate the camera the other way). */
  drag(dx: number, dy: number, viewHeight: number): void {
    if (this.flight) return;
    // degrees per pixel scale with zoom so the ground under the finger keeps up
    const k = (Math.PI * 0.9 / Math.max(240, viewHeight)) * (this.distance / OVERVIEW_DISTANCE.start);
    const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -dx * k);
    const pitch = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -dy * k);
    this.orientation.multiply(yaw).multiply(pitch).normalize();
  }

  zoom(factor: number): void {
    this.wantedDistance = Math.min(OVERVIEW_DISTANCE.max, Math.max(OVERVIEW_DISTANCE.min, this.wantedDistance * factor));
  }

  /** Fly the camera from where it is to a pose (which may move while flying, e.g. the follow camera). */
  fly(camera: PerspectiveCamera, to: () => CameraPose, duration: number, done?: () => void): void {
    this.flight = { from: { position: camera.position.clone(), quaternion: camera.quaternion.clone() }, to, time: 0, duration, done };
  }

  /** Fly to the globe pose centred on `normal` (keeping the current screen-up as much as possible). */
  flyToGlobe(camera: PerspectiveCamera, normal: Vector3, distance: number, duration: number, done?: () => void): void {
    const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const target = { position: normal.clone().normalize().multiplyScalar(distance), quaternion: globeQuaternion(normal, up) };
    this.fly(camera, () => target, duration, () => {
      this.orientation.copy(target.quaternion);
      this.distance = this.wantedDistance = distance;
      done?.();
    });
  }

  /** Advance flights and zoom; writes the camera unless the caller drives it (returns false). */
  update(dt: number, camera: PerspectiveCamera): void {
    if (this.flight) {
      const flight = this.flight;
      flight.time += dt;
      const t = ease(Math.min(1, flight.time / flight.duration));
      const to = flight.to();
      const a = flight.from.position, b = to.position;
      const direction = slerpDirection(a.clone().normalize(), b.clone().normalize(), t, new Vector3());
      // a little arc outward on long flights so the ground never fills the lens mid-way
      const arc = Math.sin(t * Math.PI) * Math.min(6, a.clone().normalize().angleTo(b.clone().normalize()) * 6);
      camera.position.copy(direction).multiplyScalar(a.length() + (b.length() - a.length()) * t + arc);
      camera.quaternion.copy(flight.from.quaternion).slerp(to.quaternion, t);
      camera.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      if (flight.time >= flight.duration) {
        this.flight = null;
        flight.done?.();
      }
      return;
    }
    this.distance += (this.wantedDistance - this.distance) * (1 - Math.exp(-dt * 10));
    const pose = this.pose();
    camera.position.copy(pose.position);
    camera.quaternion.copy(pose.quaternion);
    camera.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  }

  cancel(): void { this.flight = null; }
}
