import { Matrix4 } from 'three';
import * as P from '../parts';
import type { Ctx } from '../humanoid';

/** A rigid basket follows the hand without stretching the generated body mesh. */
export function marketBasket(c: Ctx, red: boolean): void {
  const bone = c.bone('marketBasket', 'handR', [0, -0.05, 0.02], 'XZY');
  bone.design = new Matrix4().makeScale(0.62, 0.62, 0.62);
  const color = red ? '#c93430' : '#bc9258';
  if (red) c.part(bone, P.box(0.29, 0.16, 0.18), color, { at: [0, -0.23, 0] });
  else c.part(bone, P.cylinder(0.15, 0.12, 0.16, 10), color, { at: [0, -0.23, 0] });
  c.part(bone, P.torus(0.12, 0.012, 12, 4, Math.PI), red ? '#aa2926' : '#8b693c', { at: [0, -0.15, 0] });
}
