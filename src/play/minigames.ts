import { storyText } from '../chapter/text';
import type { MinigameInput } from '../ui';

/** The three little games, drawn as paper overlays over the live 3D view.
 * Each one only reads `press()` (E / Space / a tap anywhere) and is driven by
 * `update(dt)` from the frame loop, so it pauses with the game. */

export interface Minigame extends MinigameInput {
  update(dt: number): void;
  readonly done: boolean;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/* ------------------------------------------------------------ 拍画片 */

export interface CardsHooks {
  slap(mine: boolean, flipped: boolean): void;
  say(text: string): void;
  /** A new round starts (put the cards back face up). */
  round?(): void;
  finish(score: { me: number; him: number }): void;
}

/** Picture cards: a needle sweeps a power bar; press when it is in the red. Best of three.
 * Ayan declares your first successful slap "doesn't count" (once). */
export class CardsGame implements Minigame {
  done = false;
  private me = 0;
  private him = 0;
  private round = 1;
  private needle = 0;
  private dir = 1;
  private speed = 0.9;
  private zone = { from: 0.62, to: 0.8 };
  private state: 'aim' | 'result' | 'his' | 'over' = 'aim';
  private wait = 0;
  private cheated = false;
  /** Misses in a row: the red zone widens to help (nobody fails forever). */
  private misses = 0;
  private readonly needleEl: HTMLElement;
  private readonly zoneEl: HTMLElement;
  private readonly scoreEl: HTMLElement;
  private readonly roundEl: HTMLElement;
  private readonly cardMine: HTMLElement;
  private readonly cardHis: HTMLElement;
  private readonly messageEl: HTMLElement;

  constructor(private readonly root: HTMLElement, private readonly hooks: CardsHooks) {
    root.replaceChildren();
    const panel = el('div', 'mg-panel mg-cards paper');
    panel.append(el('h3', 'mg-title', storyText('cards.title')));
    this.roundEl = el('p', 'mg-round');
    this.scoreEl = el('p', 'mg-score');
    const table = el('div', 'mg-table');
    this.cardHis = el('div', 'pcard his');
    // the beef ball that has to bounce, and the chopping block with Ayan's two iron bars
    this.cardHis.append(el('span', 'pcard-face'), el('span', 'pcard-back'));
    this.cardMine = el('div', 'pcard mine');
    this.cardMine.append(el('span', 'pcard-face'), el('span', 'pcard-back'));
    table.append(this.cardHis, this.cardMine);
    const bar = el('div', 'mg-bar');
    this.zoneEl = el('span', 'mg-zone');
    this.needleEl = el('span', 'mg-needle');
    bar.append(this.zoneEl, this.needleEl);
    this.messageEl = el('p', 'mg-message', storyText('cards.hint'));
    panel.append(this.roundEl, this.scoreEl, table, bar, this.messageEl);
    root.append(panel);
    this.layout();
  }

  private layout(): void {
    this.roundEl.textContent = storyText('cards.round', { round: this.round });
    this.scoreEl.textContent = storyText('cards.score', { me: this.me, him: this.him });
    this.zoneEl.style.left = `${this.zone.from * 100}%`;
    this.zoneEl.style.width = `${(this.zone.to - this.zone.from) * 100}%`;
  }

  press(): void {
    if (this.state !== 'aim') return;
    const hit = this.needle >= this.zone.from && this.needle <= this.zone.to;
    this.hooks.slap(true, hit);
    this.cardHis.classList.remove('flip', 'shake');
    void this.cardHis.offsetWidth;
    this.cardHis.classList.add(hit ? 'flip' : 'shake');
    this.misses = hit ? 0 : this.misses + 1;
    if (hit && !this.cheated && this.me === 0) {
      // "That one didn't count!"
      this.cheated = true;
      this.messageEl.textContent = storyText('cards.flip');
      this.state = 'result'; this.wait = 1.3;
      setTimeout(() => { if (!this.done) { this.hooks.say(storyText('cards.cheat')); this.messageEl.textContent = storyText('cards.cheat'); } }, 700);
      return;
    }
    if (hit) this.me++; else this.him++;
    this.messageEl.textContent = storyText(hit ? 'cards.flip' : 'cards.miss');
    this.state = 'result'; this.wait = 1.4;
    this.layout();
  }

  update(dt: number): void {
    if (this.done) return;
    if (this.state === 'aim') {
      this.needle += this.dir * this.speed * dt;
      if (this.needle > 1) { this.needle = 1; this.dir = -1; }
      if (this.needle < 0) { this.needle = 0; this.dir = 1; }
      this.needleEl.style.left = `${this.needle * 100}%`;
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.me >= 2 || this.him >= 2) {
      if (this.me >= 2) { this.done = true; this.hooks.finish({ me: this.me, him: this.him }); return; }
      // lost the match: he gloats, start over
      this.hooks.say(storyText('cards.lose'));
      this.messageEl.textContent = storyText('cards.lose');
      this.me = 0; this.him = 0; this.round = 1;
      this.zone = { from: 0.6, to: Math.min(0.95, 0.82 + this.misses * 0.04) };
    } else {
      if (this.cheated && this.round === 1 && this.me === 0 && this.him === 0) this.round = 1;
      else this.round++;
      const width = Math.min(0.45, Math.max(0.12, 0.2 - (this.round - 1) * 0.03) + this.misses * 0.06);
      const start = 0.3 + ((this.round * 0.37) % 0.45);
      this.zone = { from: start, to: Math.min(0.95, start + width) };
      this.speed = 0.9 + this.round * 0.12;
      this.messageEl.textContent = storyText('cards.hint');
    }
    this.cardHis.classList.remove('flip', 'shake');
    this.hooks.round?.();
    this.state = 'aim';
    this.layout();
  }
}

/* ------------------------------------------------------------ 跳皮筋 */

export interface BandHooks {
  beat(hit: boolean, level: number): void;
  tick(index: number): void;
  level(level: number, passed: boolean): void;
  finish(level: number): void;
}

const BEATS = 8;
const WINDOW = 0.16;

export interface BandOptions {
  /** How many tempos to play (the stick drill plays all three, a parade station one). */
  levels?: number;
  /** Copy table prefix: 'band' (drill with Ajuan) or 'yingge' (parade station). */
  keys?: 'band' | 'yingge';
  /** Beat period multiplier (lower is faster). */
  speed?: number;
}

/** Yingge sticks on the drum: dots slide to the center on the beat; press on time.
 * Slow, medium and fast tempos; 6 of 8 to pass; two misses in a row on a tempo
 * and the troupe waves you through anyway. */
export class BandGame implements Minigame {
  done = false;
  private level = 1;
  private time = -1.2;
  private hits = 0;
  private judged = new Set<number>();
  private fails = 0;
  private resting = 0;
  private readonly track: HTMLElement;
  private readonly dots: HTMLElement[] = [];
  private readonly levelEl: HTMLElement;
  private readonly rhymeEl: HTMLElement;
  private readonly messageEl: HTMLElement;
  private readonly syllables: string[];

  private readonly levels: number;
  private readonly keys: 'band' | 'yingge';
  private readonly speed: number;

  constructor(private readonly root: HTMLElement, private readonly hooks: BandHooks, options: BandOptions = {}) {
    this.levels = options.levels ?? 3;
    this.keys = options.keys ?? 'band';
    this.speed = options.speed ?? 1;
    root.replaceChildren();
    const panel = el('div', 'mg-panel mg-band paper');
    panel.append(el('h3', 'mg-title', storyText(`${this.keys}.title`)));
    this.levelEl = el('p', 'mg-round');
    this.track = el('div', 'mg-track');
    this.track.append(el('span', 'mg-target'));
    for (let i = 0; i < BEATS; i++) { const dot = el('span', 'mg-dot'); this.dots.push(dot); this.track.append(dot); }
    this.rhymeEl = el('p', 'mg-rhyme');
    this.syllables = storyText(`${this.keys}.rhyme`).split(/[，,]\s*/);
    this.messageEl = el('p', 'mg-message', storyText(`${this.keys}.hint`));
    panel.append(this.levelEl, this.track, this.rhymeEl, this.messageEl);
    root.append(panel);
    this.layoutLevel();
  }

  private get period(): number { return [0.62, 0.56, 0.5][this.level - 1] * this.speed; }

  private layoutLevel(): void {
    this.levelEl.textContent = this.keys === 'yingge' ? storyText('yingge.level.1')
      : `${storyText('band.title')} · ${storyText(`band.level.${this.level}` as 'band.level.1')}`;
    this.dots.forEach(dot => { dot.className = 'mg-dot'; });
    this.root.style.setProperty('--band-level', String(this.level));
  }

  press(): void {
    if (this.done || this.resting > 0) return;
    const p = this.period;
    const index = Math.round(this.time / p);
    if (index < 0 || index >= BEATS || this.judged.has(index)) return;
    const hit = Math.abs(this.time - index * p) <= WINDOW;
    this.judge(index, hit);
  }

  private judge(index: number, hit: boolean): void {
    this.judged.add(index);
    if (hit) this.hits++;
    this.dots[index].classList.add(hit ? 'hit' : 'miss');
    this.hooks.beat(hit, this.level);
  }

  update(dt: number): void {
    if (this.done) return;
    if (this.resting > 0) {
      this.resting -= dt;
      if (this.resting <= 0) { this.time = -1.0; this.hits = 0; this.judged.clear(); this.layoutLevel(); this.messageEl.textContent = storyText(`${this.keys}.hint`); }
      return;
    }
    const before = this.time;
    this.time += dt;
    const p = this.period;
    // metronome ticks and the rhyme
    const tickBefore = Math.floor(before / p), tickNow = Math.floor(this.time / p);
    if (tickNow > tickBefore && tickNow >= 0 && tickNow < BEATS) {
      this.hooks.tick(tickNow);
      this.rhymeEl.textContent = this.syllables.slice(0, Math.min(this.syllables.length, Math.ceil((tickNow + 1) * this.syllables.length / BEATS))).join('，');
    }
    // unanswered beats count as misses once their window passes
    for (let i = 0; i < BEATS; i++) if (!this.judged.has(i) && this.time > i * p + WINDOW) this.judge(i, false);
    // dots slide from the right toward the target in the middle
    this.dots.forEach((dot, i) => {
      const offset = (i * p - this.time) / (p * 3);
      dot.style.left = `${50 + offset * 50}%`;
      dot.style.opacity = offset < -0.6 || offset > 1.05 ? '0' : '1';
    });
    if (this.time > BEATS * p + 0.4) {
      const passed = this.hits >= 6;
      if (!passed) this.fails++;
      const easy = !passed && this.fails >= 2;
      this.hooks.level(this.level, passed || easy);
      if (passed || easy) {
        this.fails = 0;
        this.messageEl.textContent = storyText(easy ? `${this.keys}.easy` : `${this.keys}.pass`);
        if (this.level >= this.levels) { this.done = true; this.hooks.finish(easy ? 2 : 3); return; }
        this.level++;
      } else this.messageEl.textContent = storyText(`${this.keys}.fail`);
      this.resting = 1.6;
    }
  }
}

/* ------------------------------------------------------------ 工夫茶 */

export interface TeaHooks {
  /** Tea went into cup `cup` (0..2); `drop` for the last drops of the brew. */
  pour(cup: number, drop: boolean): void;
  /** Done: `spread` is the difference between the fullest and the emptiest cup (0..1). */
  finish(spread: number): void;
}

const CUP_X = [0.2, 0.5, 0.8];
const POURS = 9;
const DROPS = 3;

/** Kungfu tea: the spout sweeps back and forth over three little cups. Tap to pour while
 * it is over a cup — nine pours going round (关公巡城), then three last drops of the
 * strongest tea, one per cup (韩信点兵). Three equally full cups is a perfect brew. */
export class TeaGame implements Minigame {
  done = false;
  private t = 0;
  private spout = 0.2;
  private pours = 0;
  private drops = 0;
  private readonly level = [0, 0, 0];
  private readonly strength = [0, 0, 0];
  private readonly spoutEl: HTMLElement;
  private readonly fills: HTMLElement[] = [];
  private readonly messageEl: HTMLElement;
  private readonly countEl: HTMLElement;
  private finishing = -1;

  constructor(private readonly root: HTMLElement, private readonly hooks: TeaHooks) {
    root.replaceChildren();
    const panel = el('div', 'mg-panel mg-tea paper');
    panel.append(el('h3', 'mg-title', storyText('tea.title')));
    this.countEl = el('p', 'mg-round');
    const table = el('div', 'tea-table');
    this.spoutEl = el('span', 'tea-spout');
    table.append(this.spoutEl);
    for (const x of CUP_X) {
      const cup = el('span', 'tea-cup');
      cup.style.left = `${x * 100}%`;
      const fill = el('span', 'tea-fill');
      cup.append(fill);
      table.append(cup);
      this.fills.push(fill);
    }
    this.messageEl = el('p', 'mg-message', storyText('tea.hint'));
    panel.append(this.countEl, table, this.messageEl);
    root.append(panel);
    this.render();
  }

  private cupUnder(): number {
    for (let i = 0; i < 3; i++) if (Math.abs(this.spout - CUP_X[i]) < 0.085) return i;
    return -1;
  }

  press(): void {
    if (this.done || this.finishing >= 0) return;
    const cup = this.cupUnder();
    const drop = this.pours >= POURS;
    if (drop) this.drops++; else this.pours++;
    if (cup >= 0) {
      this.level[cup] = Math.min(1, this.level[cup] + (drop ? 0.08 : 0.27));
      this.strength[cup] += drop ? 1 : 0.2;
      this.hooks.pour(cup, drop);
    } else this.messageEl.textContent = storyText('tea.spill');
    if (this.pours === POURS && this.drops === 0) this.messageEl.textContent = storyText('tea.hint2');
    if (this.drops >= DROPS) this.finishing = 1.4;
    this.render();
  }

  private render(): void {
    this.spoutEl.style.left = `${this.spout * 100}%`;
    this.fills.forEach((fill, i) => {
      fill.style.height = `${Math.round(this.level[i] * 100)}%`;
      fill.style.filter = `brightness(${(1 - Math.min(0.35, this.strength[i] * 0.08)).toFixed(2)})`;
    });
    this.countEl.textContent = this.pours < POURS
      ? storyText('tea.round1', { count: POURS - this.pours })
      : storyText('tea.round2', { count: Math.max(0, DROPS - this.drops) });
  }

  update(dt: number): void {
    if (this.done) return;
    if (this.finishing >= 0) {
      this.finishing -= dt;
      if (this.finishing < 0) {
        this.done = true;
        const spread = Math.max(...this.level) - Math.min(...this.level);
        this.hooks.finish(spread);
      }
      return;
    }
    // the spout goes round: left to right and back, a little faster for the last drops
    this.t += dt * (this.pours >= POURS ? 0.7 : 0.55);
    this.spout = 0.12 + 0.76 * (0.5 - 0.5 * Math.cos(this.t * Math.PI));
    this.render();
  }
}
