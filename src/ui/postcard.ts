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
/** Marks a column of the player's postscript inside the letter layout. */
const PS = '\u0001';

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

export const STAMP_TEXT = "'26 2 12";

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
  /** The player's own line at the foot of the letter (又：…), written on the end card. */
  postscript?: string;
}

/** The ending letter, laid out like a 侨批 (an overseas-Chinese remittance letter): aged
 * paper with red ruled columns written top to bottom, right to left (English runs in
 * ruled lines instead), the group photo tucked in at the foot next to a red-strip
 * envelope, a red 批 seal and a blessing in red brush. */
export function composeEssay(content: EssayContent): HTMLCanvasElement {
  const W = ESSAY_WIDTH, H = ESSAY_HEIGHT;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#f1e4c6'; c.fillRect(0, 0, W, H);
  const next = random(11);
  for (let i = 0; i < 3200; i++) { c.fillStyle = `rgba(120, 85, 40, ${.015 + next() * .04})`; c.fillRect(next() * W, next() * H, 2, 2); }
  // foxing spots and a darker edge, like old paper
  for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(150, 100, 40, ${.04 + next() * .05})`; c.beginPath(); c.arc(next() * W, next() * H, 6 + next() * 22, 0, Math.PI * 2); c.fill(); }
  const edge = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(110, 70, 20, .22)');
  c.fillStyle = edge; c.fillRect(0, 0, W, H);

  const textTop = 120, textBottom = 1230;
  const chinese = content.paragraphs.some(p => /[\u4e00-\u9fff]/.test(p));
  if (chinese) {
    // columns right to left; each paragraph starts a new column; the title is the first column, the byline the last
    let cell = 52, rows = 0, columns: string[] = [];
    for (; cell >= 30; cell -= 2) {
      rows = Math.floor((textBottom - textTop) / cell);
      columns = [content.title];
      for (const paragraph of content.paragraphs) {
        const chars = Array.from('　' + paragraph);
        for (let i = 0; i < chars.length; i += rows) columns.push(chars.slice(i, i + rows).join(''));
      }
      if (content.postscript) {
        const chars = Array.from('又：' + content.postscript);
        for (let i = 0; i < chars.length; i += rows) columns.push(PS + chars.slice(i, i + rows).join(''));
      }
      columns.push(content.byline);
      if (columns.length * cell * 1.32 <= W - 140) break;
    }
    const pitch = cell * 1.32;
    const right = W - 70;
    // red ruled columns across the sheet
    c.strokeStyle = 'rgba(200, 60, 45, .5)'; c.lineWidth = 2;
    const count = Math.floor((W - 140) / pitch);
    for (let k = 0; k <= count; k++) { const x = right - k * pitch; c.beginPath(); c.moveTo(x, textTop - 30); c.lineTo(x, textBottom + 20); c.stroke(); }
    c.strokeRect(right - count * pitch, textTop - 30, count * pitch, textBottom - textTop + 50);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    columns.forEach((column, k) => {
      const x = right - k * pitch - pitch / 2;
      const title = k === 0, sign = k === columns.length - 1, ps = column.startsWith(PS);
      // the postscript is added later in a different ink, a deep blue like a fountain pen
      c.fillStyle = title ? '#8f2e24' : ps ? '#24407a' : '#26242c';
      c.font = `${title ? 800 : ps ? 600 : 500} ${Math.round(cell * (title ? 0.86 : 0.78))}px ${HAND}`;
      const chars = Array.from(ps ? column.slice(PS.length) : column);
      const start = sign ? textBottom - chars.length * cell : textTop;
      chars.forEach((ch, r) => {
        const wobble = Math.sin(k * 7.1 + r * 3.3) * 1.6;
        // punctuation sits in the top-right of its cell when written vertically
        const punct = /[，。、；：！？]/.test(ch);
        c.fillText(ch, x + (punct ? cell * 0.22 : wobble * .4), start + r * cell + cell / 2 + (punct ? -cell * 0.22 : wobble * .4));
      });
    });
  } else {
    // English: red-ruled lines, word-wrapped
    let size = 40, lines: string[] = [];
    for (; size >= 24; size -= 2) {
      c.font = `500 ${size}px ${HAND}`;
      lines = [];
      for (const paragraph of [content.title, ...content.paragraphs, ...(content.postscript ? [`P.S. ${content.postscript}`] : []), content.byline]) {
        let line = '';
        for (const word of paragraph.split(' ')) {
          const nextLine = line ? `${line} ${word}` : word;
          if (c.measureText(nextLine).width > W - 180 && line) { lines.push(line); line = word; } else line = nextLine;
        }
        lines.push(line);
      }
      if (lines.length * size * 1.6 <= textBottom - textTop) break;
    }
    const step = size * 1.6;
    c.strokeStyle = 'rgba(200, 60, 45, .45)'; c.lineWidth = 2;
    for (let y = textTop + step; y < textBottom + 10; y += step) { c.beginPath(); c.moveTo(80, y); c.lineTo(W - 80, y); c.stroke(); }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    lines.forEach((line, r) => {
      c.fillStyle = r === 0 ? '#8f2e24' : '#26242c';
      c.font = `${r === 0 ? 800 : 500} ${size}px ${HAND}`;
      c.fillText(line, 90, textTop + (r + 1) * step - size * 0.3);
    });
  }

  // the group photo, tucked in at an angle
  const foot = 1300;
  if (content.photo) {
    const pw = 560, ph = 336;
    c.save();
    c.translate(70 + pw / 2 + 20, foot + ph / 2 + 30); c.rotate(-.035);
    c.shadowColor = 'rgba(60,40,10,.25)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
    c.fillStyle = '#fbf6ea'; c.fillRect(-pw / 2 - 16, -ph / 2 - 16, pw + 32, ph + 64);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    cover(c, content.photo, -pw / 2, -ph / 2, pw, ph);
    filmGrade(c, -pw / 2, -ph / 2, pw, ph, 5);
    dateStamp(c, STAMP_TEXT, pw / 2 - 18, ph / 2 - 18, 28);
    c.fillStyle = 'rgba(43, 42, 51, .7)'; c.font = `500 24px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText(content.caption, 0, ph / 2 + 36);
    c.restore();
  }
  // the envelope: a long cream envelope with the red address strip (红条封)
  c.save();
  c.translate(W - 230, foot + 230); c.rotate(.06);
  c.shadowColor = 'rgba(60,40,10,.25)'; c.shadowBlur = 14; c.shadowOffsetY = 5;
  c.fillStyle = '#f7efdc'; c.fillRect(-110, -230, 220, 470);
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = '#c8402f'; c.fillRect(-34, -210, 68, 430);
  c.fillStyle = '#fff3d6'; c.font = `700 40px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  Array.from(content.title.replace(/^To /, '')).slice(0, 6).forEach((ch, i) => c.fillText(ch, 0, -150 + i * 56));
  c.fillStyle = 'rgba(43,42,51,.75)'; c.font = `500 22px ${HAND}`;
  Array.from('汕头 · 潮汕小星球').forEach((ch, i) => c.fillText(ch, -72, -170 + i * 30));
  c.restore();
  // the red 批 seal and the blessing
  c.save();
  c.translate(W - 470, H - 220); c.rotate(-.08);
  c.fillStyle = 'rgba(200, 45, 35, .88)'; c.fillRect(-62, -62, 124, 124);
  c.fillStyle = '#f1e4c6'; c.fillRect(-52, -52, 104, 104);
  c.fillStyle = 'rgba(200, 45, 35, .9)'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // one character fills the seal; a word is shrunk to fit inside it
  let seal = 80;
  do { c.font = `900 ${seal}px ${HAND}`; seal -= 4; } while (seal > 20 && c.measureText(content.read).width > 92);
  c.fillText(content.read, 0, 4);
  c.restore();
  c.fillStyle = RED; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = `700 46px ${HAND}`;
  c.fillText(content.teacher, 80, H - 200, W - 620);
  c.font = `600 32px ${HAND}`;
  c.fillText(content.date, 80, H - 140);
  c.fillStyle = 'rgba(43, 42, 51, .45)'; c.font = `500 24px ${SANS}`; c.textAlign = 'right';
  c.fillText('潮汕小星球 · chaoshan.ynot.games', W - 60, H - 50);
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('image encode failed')), 'image/png'));
}

export type SaveResult = 'shared' | 'downloaded' | 'cancelled';

/** Share a recorded clip on phones that can share files, otherwise download it. */
export async function saveClip(blob: Blob, filename: string, title: string): Promise<SaveResult> {
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & { canShare?(data: ShareData): boolean };
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title }); return 'shared'; }
    catch (error) { if ((error as Error).name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'downloaded';
}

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
