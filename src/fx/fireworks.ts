import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three';
import { markEffect, mulberry32 } from './shared';

/** Fireworks over the village: a rocket climbs from a ground point, bursts into a
 * sphere of sparks that drift, fall toward the planet and fade. Up to SHELLS shells
 * fly at once; every spark of every shell lives in one Points mesh updated on the CPU
 * (SHELLS × SPARKS points: one draw call). Colors are festival red, gold and green. */
export const SHELLS = 6;
export const SPARKS = 90;
const RISE = 0.9;
const LIFE = 2.6;
const PALETTES = [['#ff5a3c', '#ffd25e'], ['#ffd25e', '#fff3c4'], ['#ff4f7b', '#ffd25e'], ['#5fe0a0', '#ffd25e'], ['#ff8a3c', '#ff4f4f']];

interface Shell { start: number; from: Vector3; to: Vector3; colors: [Color, Color]; dirs: Vector3[] }

export interface Fireworks {
  points: Points;
  /** Launch one shell from ground point `at` (world space), bursting `height` above it. */
  launch(at: Vector3, height?: number): void;
  update(time: number): void;
  active(): number;
}

export function createFireworks(): Fireworks {
  const count = SHELLS * SPARKS;
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 3));
  geometry.setAttribute('aSize', new BufferAttribute(size, 1));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, vertexColors: true,
    vertexShader: /* glsl */ `
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = min(aSize * 1100.0 / max(1.0, -mv.z), 9.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float d = dot(p, p);
        if (d > 1.0) discard;
        gl_FragColor = vec4(vColor * (1.0 - d * 0.7), 1.0);
      }`,
  });
  const points = new Points(geometry, material);
  points.name = 'Fireworks';
  markEffect(points);
  const shells: (Shell | null)[] = Array.from({ length: SHELLS }, () => null);
  const random = mulberry32(0xf1e);
  let clock = 0;
  const tmp = new Vector3();

  return {
    points,
    launch(at, height = 3.8 + random() * 2.2) {
      const slot = shells.findIndex(shell => !shell || clock - shell.start > RISE + LIFE);
      if (slot < 0) return;
      const up = at.clone().normalize();
      const to = at.clone().addScaledVector(up, height);
      const pair = PALETTES[Math.floor(random() * PALETTES.length)];
      const dirs: Vector3[] = [];
      for (let i = 0; i < SPARKS; i++) {
        // evenly spread directions (golden spiral), a little jitter
        const y = 1 - 2 * (i + 0.5) / SPARKS, r = Math.sqrt(1 - y * y), a = i * 2.39996 + random() * 0.2;
        dirs.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.85 + random() * 0.3));
      }
      shells[slot] = { start: clock, from: at.clone(), to, colors: [new Color(pair[0]), new Color(pair[1])], dirs };
    },
    update(time) {
      clock = time;
      shells.forEach((shell, s) => {
        for (let i = 0; i < SPARKS; i++) {
          const k = (s * SPARKS + i) * 3;
          size[s * SPARKS + i] = 0;
          if (!shell) continue;
          const t = clock - shell.start;
          if (t < 0 || t > RISE + LIFE) continue;
          if (t < RISE) {
            // the rocket: a short trail of the first few sparks climbing
            if (i > 6) continue;
            tmp.lerpVectors(shell.from, shell.to, Math.min(1, (t - i * 0.03) / RISE));
            position[k] = tmp.x; position[k + 1] = tmp.y; position[k + 2] = tmp.z;
            color[k] = 1; color[k + 1] = 0.75; color[k + 2] = 0.4;
            size[s * SPARKS + i] = 0.08 * (1 - i / 7);
            continue;
          }
          const u = (t - RISE) / LIFE;
          const spread = 2.6 * (1 - Math.exp(-(t - RISE) * 2.4));
          const fall = 0.9 * u * u;
          tmp.copy(shell.to).addScaledVector(shell.dirs[i], spread);
          tmp.addScaledVector(shell.to.clone().normalize(), -fall);
          position[k] = tmp.x; position[k + 1] = tmp.y; position[k + 2] = tmp.z;
          const c = i % 3 ? shell.colors[0] : shell.colors[1];
          const fade = Math.max(0, 1 - u) ** 1.4 * (0.75 + 0.25 * Math.sin(t * 40 + i));
          color[k] = c.r * fade * 1.6; color[k + 1] = c.g * fade * 1.6; color[k + 2] = c.b * fade * 1.6;
          size[s * SPARKS + i] = 0.11 * (1 - 0.45 * u);
        }
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      geometry.attributes.aSize.needsUpdate = true;
      points.visible = shells.some(shell => shell && clock - shell.start <= RISE + LIFE);
    },
    active: () => shells.filter(shell => shell && clock - shell.start <= RISE + LIFE).length,
  };
}
