import { Vector3, type Camera } from 'three';
import { chipElement, splitTeochew } from './teochew';

/** Speech bubbles pinned to points in the world: shouts, a grandma's "shh",
 * mothers calling from balconies. Each bubble follows its anchor every frame and
 * clamps to the screen edge with a little arrow when the speaker is off-screen
 * (so a call from the far side of the planet is still readable). */

export type BubbleStyle = 'say' | 'shout' | 'call' | 'whisper';

interface Bubble { element: HTMLElement; anchor: () => Vector3 | null; until: number; style: BubbleStyle; key: string }

const projected = new Vector3();
const toPoint = new Vector3();
const cameraForward = new Vector3();

export class Bubbles {
  private readonly bubbles: Bubble[] = [];
  constructor(private readonly root: HTMLElement) {}

  /** Show `text` above `anchor()` for `seconds`. A bubble with the same key is replaced. */
  show(text: string, anchor: () => Vector3 | null, seconds = 3, style: BubbleStyle = 'say', key = ''): void {
    if (key) this.remove(key);
    const element = document.createElement('div');
    element.className = `bubble bubble-${style}`;
    const span = document.createElement('span');
    const { word, rest } = splitTeochew(text);
    if (word) span.append(chipElement(word, 'teo-chip teo-inline'), rest ? ` ${rest}` : '');
    else span.textContent = text;
    element.append(span);
    this.root.append(element);
    requestAnimationFrame(() => element.classList.add('shown'));
    this.bubbles.push({ element, anchor, until: performance.now() + seconds * 1000, style, key });
  }

  remove(key: string): void {
    for (let i = this.bubbles.length - 1; i >= 0; i--) if (this.bubbles[i].key === key) { this.bubbles[i].element.remove(); this.bubbles.splice(i, 1); }
  }

  clear(): void { for (const bubble of this.bubbles) bubble.element.remove(); this.bubbles.length = 0; }

  update(camera: Camera, width: number, height: number): void {
    const now = performance.now();
    camera.getWorldDirection(cameraForward);
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const bubble = this.bubbles[i];
      if (now > bubble.until) {
        bubble.element.classList.remove('shown');
        bubble.element.classList.add('leaving');
        const element = bubble.element;
        setTimeout(() => element.remove(), 300);
        this.bubbles.splice(i, 1);
        continue;
      }
      const point = bubble.anchor();
      if (!point) { bubble.element.style.visibility = 'hidden'; continue; }
      bubble.element.style.visibility = '';
      toPoint.copy(point).sub(camera.position);
      const behind = toPoint.dot(cameraForward) < 0;
      projected.copy(point).project(camera);
      let x = (projected.x * 0.5 + 0.5) * width;
      let y = (-projected.y * 0.5 + 0.5) * height;
      if (behind) { x = width - x; y = height; }
      // keep clear of the objective card (top left), the buttons (top right) and the bottom HUD
      const margin = Math.min(150, width * 0.22), top = Math.min(150, height * 0.2), bottom = Math.min(170, height * 0.24);
      const off = behind || x < margin || x > width - margin || y < top || y > height - bottom;
      x = Math.min(width - margin, Math.max(margin, x));
      y = Math.min(height - bottom, Math.max(top, y));
      bubble.element.classList.toggle('offscreen', off);
      bubble.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
}
