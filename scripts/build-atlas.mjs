#!/usr/bin/env node
// Pack the painted textures (art/textures/*.webp, drawn with the Codex CLI image tool) into the
// world atlas:  node scripts/build-atlas.mjs
// Writes public/textures/world-atlas.webp and src/world/atlas-rects.ts (UV rects by name).
// Leaf cards and the ridge mosaic are painted on pure blue (#0000FF): that becomes alpha
// (hard edged, the materials alpha-test at 0.5) and the colour under it is filled with the
// card's own average so mipmaps do not bleed blue. The bottom-left corner is a white block:
// world geometry without UVs samples (0, 0) there, so untextured parts keep their colour.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const SRC = 'art/textures', TMP = 'release/atlas-tmp', OUT = 'public/textures/world-atlas.webp';
const SIZE = 2048, WHITE = 128, PAD = 8;
/** name, size in the atlas, how to cut it from the painting. */
const ITEMS = [
  // leaf cards: keyed, trimmed to the plant
  { name: 'banana-leaf', key: true, w: 224, h: 640 },
  { name: 'cane-top', key: true, w: 448, h: 448 },
  { name: 'banyan-clump', key: true, w: 448, h: 448 },
  { name: 'leaf-clump', key: true, w: 384, h: 384 },
  { name: 'bamboo-spray', key: true, w: 384, h: 384 },
  { name: 'kapok-branch', key: true, w: 320, h: 320 },
  { name: 'sanjiaomei', key: true, w: 320, h: 320 },
  { name: 'grass-tuft', key: true, w: 256, h: 256 },
  { name: 'qianci-ridge', key: true, w: 768, h: 256 },
  // wall weathering (2026-10-30): rain streaks, damp and moss at the foot, fallen plaster
  { name: 'wall-streaks', key: true, w: 512, h: 256 },
  { name: 'wall-damp', key: true, w: 512, h: 128 },
  { name: 'wall-patch', key: true, w: 192, h: 192 },
  // decals: opaque panels (crop: x, y, w, h in the 1024-wide painting)
  { name: 'eave-frieze', w: 768, h: 256, crop: [0, 64, 1024, 384] },
  { name: 'carved-panel', w: 512, h: 256, crop: [0, 0, 1024, 512] },
  { name: 'gable-qianci', w: 384, h: 256, crop: [0, 96, 1024, 640], keySky: true },
  { name: 'stone-window', w: 256, h: 256 },
  { name: 'round-window', w: 256, h: 256, circle: true },
  { name: 'red-door', w: 192, h: 288, crop: [90, 150, 344, 516] },
  { name: 'wood-shutter', w: 160, h: 288, crop: [96, 120, 320, 600] },
  { name: 'shop-interior', w: 384, h: 320, crop: [0, 112, 1024, 853] },
  { name: 'tile-floor', w: 256, h: 256 },
  { name: 'alu-window', w: 192, h: 232, crop: [20, 40, 730, 890] },
];

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync('public/textures', { recursive: true });
const magick = args => execFileSync('magick', args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();

for (const item of ITEMS) {
  const src = `${SRC}/${item.name}.webp`, out = `${TMP}/${item.name}.png`;
  const args = [src];
  if (item.crop) { const [x, y, w, h] = item.crop; args.push('-crop', `${w}x${h}+${x}+${y}`, '+repage'); }
  if (item.key) {
    // blue screen to alpha; pull the blue spill out of the edge pixels; trim to the plant
    args.push('-fuzz', '28%', '-transparent', '#0000FF', '-channel', 'A', '-threshold', '50%', '+channel');
    if (!['sanjiaomei', 'qianci-ridge', 'wall-patch'].includes(item.name)) args.push('-channel', 'B', '-fx', 'min(b, max(r, g))', '+channel');
    args.push('-trim', '+repage');
  }
  if (item.keySky) args.push('-fuzz', '12%', '-fill', 'none', '-draw', 'color 0,0 floodfill', '-draw', `color ${(item.crop?.[2] ?? 1024) - 1},0 floodfill`, '-channel', 'A', '-threshold', '50%', '+channel');
  args.push('-resize', `${item.w}x${item.h}!`);
  if (item.circle) args.push('(', '-size', `${item.w}x${item.h}`, 'xc:black', '-fill', 'white', '-draw', `circle ${item.w / 2},${item.h / 2} ${item.w / 2},4`, ')', '-alpha', 'off', '-compose', 'CopyOpacity', '-composite');
  args.push(out);
  magick(args);
  if (item.key || item.keySky || item.circle) {
    // fill the colour under transparent pixels with the card's average (clean mipmaps)
    const mean = magick([out, '-alpha', 'off', '-resize', '1x1!', '-format', '#%[hex:p{0,0}]', 'info:']).trim().slice(0, 7);
    magick([out, '-background', mean, '-alpha', 'background', out]);
  }
}

// shelf packing, tallest first; the white block takes the bottom-left corner
const placed = [];
const order = [...ITEMS].sort((a, b) => b.h - a.h || b.w - a.w);
let x = 0, y = 0, shelf = 0;
for (const item of order) {
  if (x + item.w > SIZE) { x = 0; y += shelf + PAD; shelf = 0; }
  if (y + item.h > SIZE - WHITE - PAD && x < WHITE + PAD) x = WHITE + PAD;
  if (y + item.h > SIZE) throw new Error(`atlas full at ${item.name}`);
  placed.push({ ...item, x, y });
  x += item.w + PAD; shelf = Math.max(shelf, item.h);
}
const composite = ['-size', `${SIZE}x${SIZE}`, 'xc:none', '-fill', 'white', '-draw', `rectangle 0,${SIZE - WHITE} ${WHITE - 1},${SIZE - 1}`];
for (const p of placed) composite.push(`${TMP}/${p.name}.png`, '-geometry', `+${p.x}+${p.y}`, '-composite');
// webp keeps the alpha exact (the leaf edges) and the colour at a good quality
magick([...composite, '-define', 'webp:alpha-quality=100', '-define', 'webp:exact=true', '-quality', '84', OUT]);

// UV rects with three's flipY: v runs up from the bottom of the image; inset half a texel
const rect = p => ({ u0: (p.x + 0.5) / SIZE, v0: 1 - (p.y + p.h - 0.5) / SIZE, u1: (p.x + p.w - 0.5) / SIZE, v1: 1 - (p.y + 0.5) / SIZE });
const lines = placed.sort((a, b) => a.name.localeCompare(b.name)).map(p => {
  const r = rect(p);
  return `  '${p.name}': { u0: ${r.u0.toFixed(5)}, v0: ${r.v0.toFixed(5)}, u1: ${r.u1.toFixed(5)}, v1: ${r.v1.toFixed(5)}, aspect: ${(p.w / p.h).toFixed(4)} },`;
});
writeFileSync('src/world/atlas-rects.ts', `// Generated by scripts/build-atlas.mjs from art/textures/*.webp. Do not edit.
/** Where each painting sits in public/textures/world-atlas.webp (UV, v up). \`aspect\` = width / height. */
export interface AtlasRect { u0: number; v0: number; u1: number; v1: number; aspect: number }
export type AtlasName = ${placed.map(p => `'${p.name}'`).join(' | ')};
export const ATLAS: Record<AtlasName, AtlasRect> = {
${lines.join('\n')}
};
`);
rmSync(TMP, { recursive: true, force: true });
console.log(`atlas ${OUT}: ${placed.length} paintings`);
