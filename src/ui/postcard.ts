/** Photo capture and the paper keepsakes. `snapshotCanvas` must run in the same
 * task as the WebGL render (the drawing buffer is not preserved); after that the
 * copy is a plain 2D canvas that can be composed and saved at any time.
 * - composePrint: a point-and-shoot film print with the orange date stamp.
 * - composeEssay: 《我的暑假》 on grid composition paper, the group photo taped
 *   on, the teacher's red comment and 阅 at the bottom. */

export interface PostcardMeta { title: string; date: string; caption?: string }
export type PostcardPhoto = HTMLCanvasElement | ImageBitmap;

export const PRINT_WIDTH = 1080;
export const PRINT_HEIGHT = 1350;
export const ESSAY_WIDTH = 1080;
export const ESSAY_HEIGHT = 1920;

const INK = '#2b2a33';
const RED = '#d23a2f';
const HAND = `'Kaiti SC', 'STKaiti', 'KaiTi', '楷体', 'BiauKai', 'Noto Serif SC', serif`;
const SANS = `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif`;
const STAMP = `'Courier New', 'Menlo', monospace`;

/** Copy the live game canvas into a 2D canvas. Call right after rendering. */
export function snapshotCanvas(source: HTMLCanvasElement, maxEdge = 1600): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(1, source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext('2d')?.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function decodePhoto(image: HTMLCanvasElement | Blob): Promise<PostcardPhoto> {
  return image instanceof Blob ? createImageBitmap(image) : image;
}

function random(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
}

/** Draw a photo center-cropped into a rectangle. */
function cover(context: CanvasRenderingContext2D, photo: PostcardPhoto, x: number, y: number, w: number, h: number): void {
  const sw = photo.width || 1, sh = photo.height || 1;
  const scale = Math.max(w / sw, h / sh);
  context.save();
  context.beginPath(); context.rect(x, y, w, h); context.clip();
  context.drawImage(photo, x + (w - sw * scale) / 2, y + (h - sh * scale) / 2, sw * scale, sh * scale);
  context.restore();
}

/** Film look over a rectangle: warm fade, grain, a soft light leak, vignette. */
function filmGrade(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed = 3): void {
  context.save();
  context.beginPath(); context.rect(x, y, w, h); context.clip();
  context.globalCompositeOperation = 'soft-light';
  context.fillStyle = 'rgba(255, 196, 120, .35)'; context.fillRect(x, y, w, h);
  context.globalCompositeOperation = 'screen';
  const leak = context.createRadialGradient(x + w * .95, y + h * .08, 10, x + w * .95, y + h * .08, w * .55);
  leak.addColorStop(0, 'rgba(255, 140, 70, .32)'); leak.addColorStop(1, 'rgba(255, 140, 70, 0)');
  context.fillStyle = leak; context.fillRect(x, y, w, h);
  context.globalCompositeOperation = 'multiply';
  const vignette = context.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * .35, x + w / 2, y + h / 2, Math.max(w, h) * .75);
  vignette.addColorStop(0, 'rgba(255,255,255,0)'); vignette.addColorStop(1, 'rgba(120, 90, 70, .45)');
  context.fillStyle = vignette; context.fillRect(x, y, w, h);
  context.globalCompositeOperation = 'source-over';
  const next = random(seed);
  for (let i = 0; i < 5000; i++) {
    const v = next() > .5 ? 255 : 0;
    context.fillStyle = `rgba(${v},${v},${v},${.03 + next() * .05})`;
    context.fillRect(x + next() * w, y + next() * h, 1.6, 1.6);
  }
  context.restore();
}

/** The orange LED date stamp of a point-and-shoot camera. */
function dateStamp(context: CanvasRenderingContext2D, text: string, right: number, bottom: number, size: number): void {
  context.save();
  context.font = `700 ${size}px ${STAMP}`;
  context.textAlign = 'right'; context.textBaseline = 'alphabetic';
  context.shadowColor = 'rgba(255, 120, 40, .9)'; context.shadowBlur = size * .35;
  context.fillStyle = '#ff9a3c';
  context.fillText(text, right, bottom);
  context.shadowBlur = 0; context.fillStyle = 'rgba(255, 220, 160, .9)';
  context.fillText(text, right, bottom);
  context.restore();
}

export const STAMP_TEXT = "'99 8 31";

/** A 4:5 film print with white border and the date stamp. */
export function composePrint(photo: PostcardPhoto, meta: PostcardMeta): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = PRINT_WIDTH; canvas.height = PRINT_HEIGHT;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#f7f3ea'; context.fillRect(0, 0, PRINT_WIDTH, PRINT_HEIGHT);
  const m = 60, w = PRINT_WIDTH - m * 2, h = PRINT_HEIGHT - 260;
  cover(context, photo, m, m, w, h);
  filmGrade(context, m, m, w, h);
  dateStamp(context, STAMP_TEXT, m + w - 34, m + h - 34, 54);
  context.fillStyle = INK; context.textAlign = 'left'; context.textBaseline = 'alphabetic';
  context.font = `700 64px ${HAND}`;
  context.fillText(meta.title, m + 8, PRINT_HEIGHT - 110, w * .7);
  context.fillStyle = 'rgba(43, 42, 51, .6)'; context.font = `500 32px ${SANS}`;
  context.fillText(meta.caption ?? meta.date, m + 10, PRINT_HEIGHT - 56, w * .8);
  context.textAlign = 'right'; context.font = `600 28px ${SANS}`;
  context.fillText('chaoshan.ynot.games', PRINT_WIDTH - m, PRINT_HEIGHT - 56);
  return canvas;
}

export interface EssayContent {
  title: string;
  byline: string;
  paragraphs: string[];
  teacher: string;
  read: string;
  date: string;
  photo: PostcardPhoto | null;
  caption: string;
}

/** 《我的暑假》 written on 方格纸 (composition grid paper). */
export function composeEssay(content: EssayContent): HTMLCanvasElement {
  const W = ESSAY_WIDTH, H = ESSAY_HEIGHT;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, W, H);
  const next = random(11);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(120, 100, 60, ${.015 + next() * .035})`; c.fillRect(next() * W, next() * H, 2, 2); }
  // header band
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `800 76px ${HAND}`; c.fillText(content.title, W / 2, 130);
  c.fillStyle = 'rgba(43, 42, 51, .65)'; c.font = `500 30px ${HAND}`; c.fillText(content.byline, W / 2, 182);

  // the photo, taped on, a little crooked
  let top = 220;
  if (content.photo) {
    const pw = 600, ph = 360;
    c.save();
    c.translate(W / 2, top + ph / 2 + 20); c.rotate(-.025);
    c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
    c.fillStyle = '#fbf8f0'; c.fillRect(-pw / 2 - 18, -ph / 2 - 18, pw + 36, ph + 70);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    cover(c, content.photo, -pw / 2, -ph / 2, pw, ph);
    filmGrade(c, -pw / 2, -ph / 2, pw, ph, 5);
    dateStamp(c, STAMP_TEXT, pw / 2 - 18, ph / 2 - 18, 30);
    c.fillStyle = 'rgba(43, 42, 51, .7)'; c.font = `500 24px ${HAND}`; c.textAlign = 'center';
    c.fillText(content.caption, 0, ph / 2 + 38);
    for (const [x, y, a] of [[-pw / 2 + 10, -ph / 2 - 12, -.6], [pw / 2 - 10, -ph / 2 - 12, .6]] as const) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = 'rgba(232, 214, 160, .85)'; c.fillRect(-60, -18, 120, 36);
      c.restore();
    }
    c.restore();
    top += ph + 100;
  }

  const bottomLimit = H - 300;
  if (!content.paragraphs.some(p => /[\u4e00-\u9fff]/.test(p))) {
    // English: ruled notebook lines with word wrap
    let size = 38, lines: string[] = [];
    for (; size >= 24; size -= 2) {
      c.font = `500 ${size}px ${HAND}`;
      lines = [];
      for (const paragraph of content.paragraphs) {
        let line = '    ';
        for (const word of paragraph.split(' ')) {
          const next = line.trim() ? `${line} ${word}` : `${line}${word}`;
          if (c.measureText(next).width > W - 160 && line.trim()) { lines.push(line); line = word; } else line = next;
        }
        lines.push(line);
      }
      if (top + lines.length * size * 1.55 <= bottomLimit) break;
    }
    const step = size * 1.55;
    c.strokeStyle = 'rgba(80, 120, 190, .3)'; c.lineWidth = 2;
    for (let y = top + step; y < bottomLimit; y += step) { c.beginPath(); c.moveTo(70, y); c.lineTo(W - 70, y); c.stroke(); }
    c.strokeStyle = 'rgba(210, 70, 60, .4)'; c.beginPath(); c.moveTo(110, top); c.lineTo(110, bottomLimit); c.stroke();
    c.fillStyle = '#26324a'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    lines.forEach((line, r) => c.fillText(line, 80, top + (r + 1) * step - size * 0.28));
  } else {
  // the grid: one character per square cell; cells shrink until the essay fits
  let cell = 54, cols = 0, lines: string[] = [], gap = 8;
  for (; cell >= 34; cell -= 2) {
    gap = Math.round(cell * 0.16);
    cols = Math.floor((W - 140) / cell);
    lines = [];
    for (const paragraph of content.paragraphs) {
      const chars = ['　', '　', ...Array.from(paragraph)];
      for (let i = 0; i < chars.length; i += cols) lines.push(chars.slice(i, i + cols).join(''));
    }
    if (top + lines.length * (cell + gap) <= bottomLimit) break;
  }
  const left = (W - cols * cell) / 2;
  const rows = Math.max(lines.length, Math.floor((bottomLimit - top) / (cell + gap)));
  c.strokeStyle = 'rgba(200, 80, 70, .35)'; c.lineWidth = 2;
  for (let r = 0; r < rows; r++) {
    const y = top + r * (cell + gap);
    for (let k = 0; k <= cols; k++) { c.beginPath(); c.moveTo(left + k * cell, y); c.lineTo(left + k * cell, y + cell); c.stroke(); }
    c.beginPath(); c.moveTo(left, y); c.lineTo(left + cols * cell, y); c.moveTo(left, y + cell); c.lineTo(left + cols * cell, y + cell); c.stroke();
  }
  c.fillStyle = '#26324a'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `500 ${Math.round(cell * 0.76)}px ${HAND}`;
  lines.forEach((line, r) => {
    const y = top + r * (cell + gap) + cell / 2 + 2;
    Array.from(line).forEach((ch, k) => {
      const wobble = Math.sin(r * 7.1 + k * 3.3) * 2;
      c.fillText(ch, left + k * cell + cell / 2 + wobble * .4, y + wobble * .5);
    });
  });
  }

  // teacher's red pen
  const bottom = H - 190;
  c.save();
  c.translate(W - 330, bottom); c.rotate(-.05);
  c.strokeStyle = RED; c.lineWidth = 6;
  c.beginPath(); c.ellipse(0, 10, 92, 92, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = RED; c.font = `800 92px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(content.read, 0, 12);
  c.restore();
  c.fillStyle = RED; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = `600 38px ${HAND}`;
  c.fillText(content.teacher, 70, bottom + 10, W - 520);
  c.font = `600 34px ${HAND}`;
  c.fillText(content.date, 70, bottom + 70);
  c.fillStyle = 'rgba(43, 42, 51, .45)'; c.font = `500 24px ${SANS}`; c.textAlign = 'right';
  c.fillText('暑假最后一天 · shujia.ynot.games', W - 60, H - 50);
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('image encode failed')), 'image/png'));
}

export type SaveResult = 'shared' | 'downloaded' | 'cancelled';

/** Share the PNG on touch devices that support file sharing, otherwise download it. */
export async function savePostcard(canvas: HTMLCanvasElement, filename: string, title: string): Promise<SaveResult> {
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (touch && typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title }); return 'shared'; }
    catch (error) { if ((error as DOMException)?.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
