import { Vector3, type PerspectiveCamera } from 'three';
import { uiCopy } from '../ui-copy';
import { ICONS } from './icons';
import { book } from '../chapter/collection';

/** The paper layer of the planet overview: a title strip with a close button, a tag per
 * district (tap once to pick, tap "Go" to travel), a "You" marker, friend markers and a pin for
 * a tapped spot of open ground. World positions are projected every frame by `place`. */

/** One row of the place list: a district with how much of its food and things you have found. */
export interface PlaceRow { key: string; text: string; icon: string; things: [number, number]; foods: [number, number] }

export interface PeopleRow { key: string; text: string; location: string; color: string; initial: string; disabled: boolean }

export interface OverviewTag { key: string; text: string; kind: 'place' | 'person' | 'you' | 'friend' | 'goal' | 'pin'; color?: string; initial?: string }

const projected = new Vector3();

export class OverviewLayer {
  onGo: (key: string) => void = () => {};
  onClose: () => void = () => {};
  onTab: () => void = () => {};
  tab: 'places' | 'people' = 'places';
  /** A place was picked (from the list or from its tag on the globe). */
  onPick: (key: string) => void = () => {};
  /** True when the press that ends in a click was really a drag of the globe (then the click is ignored). */
  dragged: () => boolean = () => false;
  readonly root: HTMLElement;
  private readonly tags = new Map<string, { element: HTMLElement; tag: OverviewTag; go?: HTMLButtonElement }>();
  private readonly tagLayer: HTMLElement;
  private readonly hint: HTMLElement;
  private selected: string | null = null;
  private touch = false;
  private readonly panel: HTMLElement;
  private readonly rowList: HTMLElement;
  private rows = new Map<string, HTMLElement>();
  private placeSignature = '';

  constructor(parent: HTMLElement) {
    this.root = document.createElement('section');
    this.root.className = 'overview';
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="overview-tags"></div>
      <aside class="overview-places paper" data-collapsed="false">
        <button class="places-head" type="button" aria-expanded="true"><span class="places-title"></span><i class="places-caret" aria-hidden="true"></i></button>
        <div class="places-tabs" role="tablist"><button type="button" data-tab="places" role="tab"></button><button type="button" data-tab="people" role="tab"></button></div>
        <ul class="places-list"></ul>
      </aside>
      <header class="overview-strip paper">
        <span class="overview-icon" aria-hidden="true">${ICONS.globe}</span>
        <div><h2 class="overview-title"></h2><p class="overview-hint"></p></div>
        <button class="paper-button overview-close" type="button"></button>
      </header>`;
    parent.append(this.root);
    this.tagLayer = this.root.querySelector('.overview-tags')!;
    this.hint = this.root.querySelector('.overview-hint')!;
    this.panel = this.root.querySelector('.overview-places')!;
    this.rowList = this.root.querySelector('.places-list')!;
    this.root.querySelector('.places-head')!.addEventListener('click', () => this.collapse(this.panel.dataset.collapsed !== 'true'));
    this.collapse(matchMedia('(max-width: 720px), (max-aspect-ratio: 1/1)').matches);
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => button.addEventListener('click', () => {
      this.tab = button.dataset.tab as 'places' | 'people'; this.select(null); this.placeSignature = ''; this.refreshCopy(); this.onTab();
    }));
    this.root.querySelector('.overview-close')!.addEventListener('click', () => this.onClose());
    addEventListener('pointerdown', event => { this.touch = event.pointerType === 'touch'; this.refreshCopy(); }, { capture: true, passive: true });
    this.refreshCopy();
  }

  get open(): boolean { return !this.root.hidden; }
  get selection(): string | null { return this.selected; }

  show(): void { this.root.hidden = false; this.select(null); this.refreshCopy(); this.placeSignature = ''; }
  hide(): void { this.root.hidden = true; this.select(null); }

  refreshCopy(): void {
    this.root.querySelector('.overview-title')!.textContent = uiCopy('planetTitle');
    this.hint.textContent = uiCopy(this.touch || matchMedia('(pointer: coarse)').matches ? 'planetHintTouch' : 'planetHint');
    this.root.querySelector('.overview-close')!.textContent = uiCopy('planetClose');
    for (const { go } of this.tags.values()) if (go) go.textContent = `${uiCopy('planetGo')} →`;
    this.root.querySelector('.places-title')!.textContent = book(this.tab === 'places' ? 'placeListOpen' : 'peopleList');
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => { const active = button.dataset.tab === this.tab; button.textContent = book(button.dataset.tab === 'places' ? 'placeList' : 'peopleList'); button.setAttribute('aria-selected', String(active)); });
    this.placeSignature = '';
  }

  private collapse(on: boolean): void {
    this.panel.dataset.collapsed = String(on);
    this.root.querySelector('.places-head')!.setAttribute('aria-expanded', String(!on));
  }

  /** The list beside the globe: one row per place, rebuilt only when its content changed. */
  setPlaces(rows: PlaceRow[]): void {
    const signature = JSON.stringify(rows);
    if (signature === this.placeSignature) return;
    this.placeSignature = signature;
    this.rows.clear();
    const items = rows.map(row => {
      const item = document.createElement('li');
      item.className = 'place-row';
      item.dataset.key = row.key;
      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'place-main';
      const icon = document.createElement('span');
      icon.className = 'place-icon';
      icon.innerHTML = row.icon;
      const name = document.createElement('span');
      name.className = 'place-name';
      name.textContent = row.text;
      const stats = document.createElement('span');
      stats.className = 'place-stats';
      const stat = (label: string, [n, total]: [number, number]) => {
        if (!total) return;
        const part = document.createElement('span');
        part.className = n >= total ? 'done' : '';
        part.textContent = `${label} ${n}/${total}`;
        stats.append(part);
      };
      stat(book('placeThings'), row.things);
      stat(book('placeFoods'), row.foods);
      main.append(icon, name, stats);
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'place-go';
      go.textContent = book('placeGo');
      main.addEventListener('click', () => { this.select(row.key); this.onPick(row.key); });
      go.addEventListener('click', () => this.onGo(row.key));
      item.append(main, go);
      this.rows.set(row.key, item);
      if (row.key === this.selected) item.classList.add('selected');
      return item;
    });
    this.rowList.replaceChildren(...items);
  }

  setPeople(rows: PeopleRow[]): void {
    const signature = JSON.stringify(rows);
    if (signature === this.placeSignature) return;
    this.placeSignature = signature;
    this.rows.clear();
    this.rowList.replaceChildren(...rows.map(row => {
      const item = document.createElement('li'); item.className = 'place-row'; item.dataset.key = row.key;
      const main = document.createElement('button'); main.type = 'button'; main.className = 'place-main'; main.disabled = row.disabled;
      const icon = document.createElement('span'); icon.className = 'place-icon person-chip'; icon.style.background = row.color; icon.textContent = row.initial;
      const name = document.createElement('span'); name.className = 'place-name'; name.textContent = row.text;
      const location = document.createElement('span'); location.className = 'place-stats'; location.textContent = row.disabled ? book('peopleWithYou') : row.location;
      main.append(icon, name, location);
      const go = document.createElement('button'); go.type = 'button'; go.className = 'place-go'; go.textContent = book('placeGo'); go.disabled = row.disabled;
      main.addEventListener('click', () => { this.select(row.key); this.onPick(row.key); });
      go.addEventListener('click', () => this.onGo(row.key));
      item.append(main, go); this.rows.set(row.key, item); if (row.key === this.selected) item.classList.add('selected'); return item;
    }));
  }

  /** Replace the tag set (places, people, the pin). Tags keep their DOM node across calls. */
  setTags(list: OverviewTag[]): void {
    const keep = new Set(list.map(tag => tag.key));
    for (const [key, entry] of this.tags) if (!keep.has(key)) { entry.element.remove(); this.tags.delete(key); if (this.selected === key) this.selected = null; }
    for (const tag of list) {
      const existing = this.tags.get(tag.key);
      if (existing && existing.tag.kind === tag.kind) {
        existing.tag = tag;
        const label = existing.element.querySelector('.overview-name');
        if (label && label.textContent !== tag.text) label.textContent = tag.text;
        continue;
      }
      existing?.element.remove();
      this.tags.set(tag.key, this.create(tag));
    }
  }

  select(key: string | null): void {
    this.selected = key && this.tags.get(key)?.go ? key : null;
    for (const [tagKey, entry] of this.tags) {
      entry.element.classList.toggle('selected', tagKey === this.selected);
      if (entry.go) entry.go.hidden = tagKey !== this.selected;
    }
    if (this.selected) this.tags.get(this.selected)!.element.style.zIndex = '5';
    for (const [rowKey, row] of this.rows) row.classList.toggle('selected', rowKey === this.selected);
    if (this.selected) this.rows.get(this.selected)?.scrollIntoView({ block: 'nearest' });
  }

  /** Project a tag to the screen; `fade` 0 hides it (far side of the planet). */
  place(key: string, world: Vector3, fade: number, camera: PerspectiveCamera, width: number, height: number): void {
    const entry = this.tags.get(key);
    if (!entry) return;
    projected.copy(world).project(camera);
    const visible = fade > 0.02 && projected.z < 1;
    entry.element.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;
    const x = (projected.x * 0.5 + 0.5) * width, y = (-projected.y * 0.5 + 0.5) * height;
    entry.element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    entry.element.style.opacity = String(Math.min(1, fade));
    if (key !== this.selected) entry.element.style.zIndex = String(Math.round(fade * 4));
    entry.element.classList.toggle('faint', fade < 0.5);
  }

  private create(tag: OverviewTag): { element: HTMLElement; tag: OverviewTag; go?: HTMLButtonElement } {
    const element = document.createElement('div');
    element.className = `overview-tag overview-${tag.kind}`;
    if (tag.color) element.style.setProperty('--friend', tag.color);
    const entry: { element: HTMLElement; tag: OverviewTag; go?: HTMLButtonElement } = { element, tag };
    if (tag.kind === 'place' || tag.kind === 'person' || tag.kind === 'pin') {
      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'overview-name';
      name.textContent = tag.text;
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'overview-go';
      go.textContent = `${uiCopy('planetGo')} →`;
      go.hidden = true;
      name.addEventListener('click', event => {
        event.stopPropagation();
        if (this.dragged()) return;
        if (this.selected === tag.key) this.onGo(tag.key);
        else { this.select(tag.key); this.onPick(tag.key); }
      });
      go.addEventListener('click', event => { event.stopPropagation(); if (!this.dragged()) this.onGo(tag.key); });
      element.append(name, go);
      entry.go = go;
    } else {
      const dot = document.createElement('span');
      dot.className = 'overview-dot';
      dot.textContent = tag.initial ?? '';
      const name = document.createElement('span');
      name.className = 'overview-name';
      name.textContent = tag.text;
      element.append(dot, name);
    }
    this.tagLayer.append(element);
    return entry;
  }
}
