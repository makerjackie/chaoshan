import { BufferAttribute, BufferGeometry, CanvasTexture, LinearMipmapLinearFilter, Mesh, SRGBColorSpace, Vector3 } from 'three';
import { createToonMaterial } from '../art/toon';
import type { Ctx, Kit } from './context';

/** Painted Chinese sign boards (小卖部, 修车, 公用电话…). Signs register a quad while
 * the world is authored; one canvas atlas and one mesh draw them all. Text is drawn
 * with system fonts, so nothing is downloaded. Callers build the board itself
 * (frame, posts) from ordinary kit boxes; the quad sits a hair in front of it. */

export interface SignStyle {
  bg: string;
  fg: string;
  /** Painted frame line inside the edge. */
  border?: string | null;
  font?: 'kai' | 'hei' | 'song';
  /** Stack the characters top to bottom. */
  vertical?: boolean;
  /** Extra small line under the main text. */
  sub?: string;
  /** Faded paint (weathered boards). */
  worn?: boolean;
  weight?: number;
}

interface Sign { text: string; corners: Vector3[]; normal: Vector3; w: number; h: number; style: SignStyle }

let registry: Sign[] = [];
export function resetSigns(): void { registry = []; }

const FONTS = {
  kai: '"Kaiti SC", "STKaiti", "KaiTi", "楷体", "BiauKai", "Noto Serif SC", serif',
  hei: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  song: '"Songti SC", "STSong", "SimSun", "Noto Serif SC", serif',
};

/** Register a sign of size w×h (world units) centered at local (x, y, z) on a kit,
 * facing the kit's +Z (rotate with `yaw` around local Y). */
export function sign(k: Kit, text: string, w: number, h: number, x: number, y: number, z: number, style: SignStyle, yaw = 0): void {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const local = (dx: number, dy: number) => k.p(x + dx * c, y + dy, z - dx * s);
  const corners = [local(-w / 2, -h / 2), local(w / 2, -h / 2), local(w / 2, h / 2), local(-w / 2, h / 2)];
  const normal = new Vector3().subVectors(corners[1], corners[0]).cross(new Vector3().subVectors(corners[3], corners[0])).normalize();
  registry.push({ text, corners, normal, w, h, style });
}

const PX = 150;

function drawSign(g: CanvasRenderingContext2D, sx: number, sy: number, pw: number, ph: number, item: Sign): void {
  const { style, text } = item;
  g.save();
  g.translate(sx, sy);
  g.fillStyle = style.bg;
  g.fillRect(0, 0, pw, ph);
  if (style.worn) {
    // a few lighter scuffs and a darker lower edge
    g.globalAlpha = 0.12;
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) g.fillRect((i * 97) % pw, ((i * 53) % ph) * 0.8, pw * 0.18, 3);
    g.globalAlpha = 0.15; g.fillStyle = '#000000'; g.fillRect(0, ph * 0.86, pw, ph * 0.14);
    g.globalAlpha = 1;
  }
  const inset = Math.min(pw, ph) * 0.08;
  if (style.border) {
    g.strokeStyle = style.border;
    g.lineWidth = Math.max(3, Math.min(pw, ph) * 0.035);
    g.strokeRect(inset, inset, pw - inset * 2, ph - inset * 2);
  }
  g.fillStyle = style.fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const family = FONTS[style.font ?? 'kai'];
  const weight = style.weight ?? 700;
  const chars = [...text];
  const subH = style.sub ? ph * 0.24 : 0;
  const areaW = pw - inset * 2.6, areaH = ph - inset * 2.6 - subH;
  if (style.vertical) {
    const size = Math.min(areaW * 0.86, areaH / chars.length * 0.92);
    g.font = `${weight} ${size}px ${family}`;
    chars.forEach((ch, i) => g.fillText(ch, pw / 2, inset * 1.3 + areaH * (i + 0.5) / chars.length + (ph - inset * 2.6 - areaH) / 2));
  } else {
    let size = Math.min(areaH * 0.82, areaW / chars.length * 0.98);
    g.font = `${weight} ${size}px ${family}`;
    const measured = g.measureText(text).width;
    if (measured > areaW) { size *= areaW / measured; g.font = `${weight} ${size}px ${family}`; }
    g.fillText(text, pw / 2, inset * 1.3 + areaH / 2);
  }
  if (style.sub) {
    g.font = `500 ${subH * 0.62}px ${FONTS.hei}`;
    g.fillText(style.sub, pw / 2, ph - inset * 1.2 - subH / 2);
  }
  g.restore();
}

/** Pack every registered sign into one atlas and build the mesh. */
export function buildSigns(ctx: Ctx): Mesh | null {
  if (!registry.length || typeof document === 'undefined') return null;
  const width = 2048;
  const cells: { item: Sign; x: number; y: number; w: number; h: number }[] = [];
  let x = 0, y = 0, row = 0;
  for (const item of registry) {
    const w = Math.min(width, Math.round(item.w * PX)), h = Math.max(24, Math.round(item.h * PX));
    if (x + w > width) { x = 0; y += row + 4; row = 0; }
    cells.push({ item, x, y, w, h });
    x += w + 4; row = Math.max(row, h);
  }
  let height = 64;
  while (height < y + row) height *= 2;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) return null;
  for (const cell of cells) drawSign(g, cell.x, cell.y, cell.w, cell.h, cell.item);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [];
  for (const cell of cells) {
    const [a, b, c, d] = cell.item.corners.map(p => p.clone().addScaledVector(cell.item.normal, 0.004));
    const u0 = cell.x / width, u1 = (cell.x + cell.w) / width, v0 = 1 - (cell.y + cell.h) / height, v1 = 1 - cell.y / height;
    for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]] as const) {
      positions.push(p.x, p.y, p.z); normals.push(cell.item.normal.x, cell.item.normal.y, cell.item.normal.z); uvs.push(u, v);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.computeBoundingSphere();
  const mesh = new Mesh(geometry, createToonMaterial({ map: texture, name: 'Signs', castShadow: false }));
  mesh.name = 'Signs';
  ctx.group.add(mesh);
  return mesh;
}
