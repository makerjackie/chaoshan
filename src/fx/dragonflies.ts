import { BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { fxCommonGlsl, fxUniforms, fxWorldUniforms, markEffect } from './shared';
import { buildButterflyInstances, type ButterflyZone } from './butterflies';

/** Red dragonflies (红蜻蜓) over the river and the fields: they hover, dart to a new
 * spot, hover again. More of them come out as the afternoon turns to dusk. */

function dragonflyGeometry(): InstancedBufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  const quad = (corners: [number, number, number][], uvs: [number, number][]) => {
    const base = position.length / 3;
    corners.forEach(corner => position.push(...corner));
    uvs.forEach(coordinate => uv.push(...coordinate));
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  // four long narrow wings (uv.x 0..1 outward, uv.y wing id), a body strip (uv.x = -1)
  for (const [z, w] of [[0.05, 0.36], [-0.03, 0.33]] as const) {
    for (const s of [-1, 1]) {
      quad([[0, 0, z + 0.035], [s * w, 0, z + 0.025], [s * w, 0, z - 0.015], [0, 0, z - 0.03]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  quad([[-0.022, 0, 0.12], [0.022, 0, 0.12], [0.012, 0, -0.32], [-0.012, 0, -0.32]], [[-1, 0], [-1, 0], [-1, 1], [-1, 1]]);
  quad([[0, -0.022, 0.12], [0, 0.022, 0.12], [0, 0.012, -0.32], [0, -0.012, -0.32]], [[-1, 0], [-1, 0], [-1, 1], [-1, 1]]);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  return geometry;
}

const vertexShader = /* glsl */ `
  ${fxCommonGlsl}
  attribute vec3 aHome, aUp, aE1, aE2;
  attribute vec4 aParams;
  varying vec2 vUv;
  varying vec3 vWorld;
  float hash(float n) { return fract(sin(n * 12.9898 + aParams.w * 78.233) * 43758.5453); }
  vec3 spot(float k) {
    float R = aParams.x;
    float a = hash(k) * 6.2832, d = sqrt(hash(k + 0.5)) * R;
    return aHome + aE1 * cos(a) * d + aE2 * sin(a) * d + aUp * (aParams.y + (hash(k + 0.25) - 0.5) * 0.5);
  }
  // hover at a spot, then a quick dart to the next one
  vec3 flight(float t) {
    float k = floor(t), f = fract(t);
    float dart = smoothstep(0.7, 0.92, f);
    vec3 jitter = aUp * sin(t * 23.0) * 0.015 + aE1 * sin(t * 17.0) * 0.02;
    return mix(spot(k), spot(k + 1.0), dart) + jitter;
  }
  void main() {
    float t = uTime * 0.32 * aParams.z + aParams.w * 30.0;
    vec3 p0 = flight(t);
    vec3 ahead = spot(floor(t) + 1.0) - spot(floor(t));
    vec3 forward = normalize(ahead - aUp * dot(ahead, aUp) + aE1 * 1e-3);
    vec3 up = aUp;
    vec3 side = cross(up, forward);
    // fewer of them in the bright afternoon, all of them by dusk
    float show = step(aParams.w, 0.45 + 0.55 * clamp(uDusk * 1.6, 0.0, 1.0));
    vec3 local = position * 0.9 * show;
    if (uv.x >= 0.0) local.y += sin(uTime * 55.0 + aParams.w * 9.0 + uv.y) * 0.03 * abs(local.x) * 4.0;
    vUv = uv;
    vWorld = p0 + side * local.x + up * local.y + forward * local.z;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${fxCommonGlsl}
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vec3 color;
    if (vUv.x < 0.0) {
      // red body, darker toward the tail tip, a dark head
      color = mix(vec3(0.95, 0.24, 0.12), vec3(0.78, 0.14, 0.1), vUv.y);
      if (vUv.y < 0.08) color = vec3(0.35, 0.12, 0.1);
    } else {
      // pale wing with a dark tip spot; thin outline
      color = vec3(0.7, 0.78, 0.84);
      float edge = step(0.82, abs(vUv.y - 0.5) * 2.0);
      if (vUv.x > 0.86) color = vec3(0.3, 0.22, 0.2);
      color = mix(color, vec3(0.45, 0.48, 0.55), edge);
    }
    color *= mix(vec3(1.0), vec3(1.0, 0.84, 0.76), uDusk * 0.7);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createDragonflies(zones: readonly ButterflyZone[]): { mesh: Mesh; count: number } {
  const data = buildButterflyInstances(zones, 29);
  const geometry = dragonflyGeometry();
  const attribute = (array: Float32Array, size: number) => new InstancedBufferAttribute(array, size);
  geometry.setAttribute('aHome', attribute(data.home, 3));
  geometry.setAttribute('aUp', attribute(data.up, 3));
  geometry.setAttribute('aE1', attribute(data.e1, 3));
  geometry.setAttribute('aE2', attribute(data.e2, 3));
  geometry.setAttribute('aParams', attribute(data.params, 4));
  geometry.instanceCount = data.count;
  const material = new ShaderMaterial({
    name: 'SummerDragonflies',
    uniforms: { ...fxWorldUniforms, ...fxUniforms },
    vertexShader,
    fragmentShader,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'Dragonflies';
  mesh.frustumCulled = false;
  markEffect(mesh, { outline: true });
  return { mesh, count: data.count };
}
