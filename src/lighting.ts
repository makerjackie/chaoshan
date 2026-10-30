import { Vector3, type Scene, type Mesh, type ShaderMaterial, type DirectionalLight } from 'three';
import { parallelTransport, sphereTangent } from './sphere';

/** Keep the same local sunlight direction on both sides of the planet. A fixed
 * world-space light makes the palette turn dark halfway through exploration. */
export function createPlanetLighting(scene: Scene, sunlight?: DirectionalLight) {
  const lights = new Set<Vector3>();
  scene.traverse(object => {
    const mesh=object as Mesh;
    for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]) {
      if(!(material as ShaderMaterial)?.isShaderMaterial) continue;
      const uniforms=(material as ShaderMaterial).uniforms;
      for(const name of ['uLightPosition','lightPosition']) {
        const value=uniforms[name]?.value;
        if(value?.isVector3) lights.add(value);
      }
    }
  });
  // The real shadow camera uses precisely the same independent sun journey as
  // the palette shaders. Camera orbit and character yaw cannot rotate its map.
  if (sunlight) lights.add(sunlight.position);
  const right=new Vector3(),target=new Vector3(),heading=new Vector3(),previousNormal=new Vector3();
  let initialized=false, hour=12;
  const seedFrame = (normal: Vector3,forward: Vector3) => {
    heading.copy(sphereTangent(normal,forward));
    previousNormal.copy(normal);
    initialized=true;
  };
  const aim = (position: Vector3,normal: Vector3) => {
    right.crossVectors(heading,normal).normalize();
    // Sun travels from east to west; at night its opposite supplies a low moonlight.
    const angle = (hour - 6) / 12 * Math.PI;
    const height = Math.sin(angle);
    const side = -Math.cos(angle);
    target.copy(position).addScaledVector(normal, 8 + 48 * Math.max(0, height))
      .addScaledVector(right, 42 * side).addScaledVector(heading, 18);

  };
  return {
    setHour(value: number) { hour = value; },
    /** Restart and pose restore discard the previous journey's transported
     * orientation and light position before the first visible gameplay frame. */
    reset(position: Vector3,normal: Vector3,forward: Vector3) {
      seedFrame(normal,forward);aim(position,normal);
      for(const light of lights) light.copy(target);
      if (sunlight) {
        sunlight.target.position.copy(position);
        sunlight.shadow.camera.up.copy(normal);
        sunlight.target.updateMatrixWorld();
      }
    },
    update(position: Vector3,normal: Vector3,forward: Vector3,dt: number) {
      // Seed once, then transport the sun's own frame. Camera orbit and avatar
      // turning must not slide every building's light/dark boundary around.
      if (!initialized) seedFrame(normal,forward);
      else heading.copy(parallelTransport(heading,previousNormal,normal));
      previousNormal.copy(normal);
      aim(position,normal);
      const amount = 1-Math.exp(-Math.max(0,dt)*3);
      for(const light of lights) light.lerp(target,amount);
      if (sunlight) {
        sunlight.target.position.lerp(position,amount);
        sunlight.shadow.camera.up.copy(normal);
        sunlight.target.updateMatrixWorld();
      }
    },
  };
}
