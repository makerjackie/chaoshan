import { Vector3 } from 'three';
import { FOOD_FROM, FRIENDS, FRIEND_COLORS, FRIEND_NEEDS, PARADE, TOWNSFOLK, type FoodId, type FriendId, type NpcId, type SpotId } from './data';
import { STORY_ZH, type StoryKey } from './script';

const hasStoryKey = (key: string): key is StoryKey => key in STORY_ZH;
import { storyLines, storyText } from './text';
import { getLanguage } from '../i18n';
import type { StoryProgress } from './progress';
import type { Gesture, Resident, SurfaceAnchor, World } from '../contracts';
import type { Gang } from '../gang';
import { setHolding } from '../residents';
import { BandGame, CardsGame, TeaGame, type Minigame } from '../play/minigames';
import type { BubbleStyle } from '../ui/bubbles';
import type { CallId, Voice } from '../audio';
import { Soundscape } from './soundscape';

/** The day of the parade, start to finish. Owns story state (via StoryProgress), decides
 * what E does wherever you stand, and runs the scripted beats: calling the troupe out,
 * the mini-games, face paint and the group photo, the yingge parade through five
 * stations, the farewell at the harbor, the evening calls and the walk home.
 * Presentation goes through `StoryHost` (camera, UI, player). */

export type Carry = 'pole' | 'goose' | 'pompom' | 'food' | null;
export type Phase = 'intro' | 'gather' | 'photo' | 'parade' | 'farewell' | 'calls' | 'done';
export type Shot = 'photo' | 'tree' | 'stack' | 'rope' | 'den' | 'cards' | 'intro';
export type SoundCue = 'tap' | 'slap' | 'flip' | 'boing' | 'beat' | 'miss' | 'tick' | 'pop' | 'join' | 'found' | 'giggle' | 'bark' | 'call' | 'chime' | 'buy' | 'paper' | 'train' | 'boom' | 'bell' | 'arcade'
  | 'drum' | 'clack' | 'honk' | 'firecracker' | 'firework';

export interface StorySound {
  cue(cue: SoundCue, at?: Vector3): void;
  shout(voice: Voice, at?: Vector3): void;
  setGang(count: number): void;
  /** Sing a street call at `at`; returns its length in seconds (0 when unheard). */
  sing?(call: CallId, at: Vector3 | null, reach?: number, nameIndex?: number): number;
}

export interface StoryHost {
  readonly sound: StorySound;
  /** Modal dialogue; the camera frames `speaker` when given. */
  dialogue(name: () => string, lines: () => string[], voice: Voice, onDone: () => void, speaker?: Resident): void;
  bubble(text: () => string, anchor: () => Vector3 | null, seconds?: number, style?: BubbleStyle, key?: string): void;
  notice(text: () => string, seconds?: number): void;
  caption(text: () => string, seconds: number): void;
  minigame(game: Minigame | null): void;
  readonly minigameRoot: HTMLElement;
  /** Hold a framed cinematic shot (null releases back to the follow camera). */
  shot(kind: Shot | null, focus?: Vector3, facing?: Vector3): void;
  flash(): void;
  /** Take the group photo from the current camera (delivered after the next render). */
  capturePhoto(done: (photo: HTMLCanvasElement) => void): void;
  fade(seconds: number, middle: () => void): void;
  playerPose(): { position: Vector3; normal: Vector3; forward: Vector3 };
  movePlayer(anchor: SurfaceAnchor): void;
  playerGesture(gesture: Gesture, seconds: number): void;
  setCarrying(item: Carry): void;
  /** The day is over: night planet, the letter card. */
  ending(): void;
  /** Yingge costume and face paint on the troupe and the player (photo onward). */
  costume?(on: boolean): void;
  /** A taste of something went into the handbook. */
  tasted?(food: FoodId): void;
  /** Launch `count` firework shells over a ground point. */
  fireworks?(at: Vector3, count: number): void;
  /** Two picture cards lying on the ground for the card game (null clears them). */
  cards(at: Vector3 | null): { flip(): void; shake(): void; reset(): void } | null;
}

export interface Action {
  subject: string;
  action: string;
  position: Vector3;
  radius: number;
  /** Shown but not usable (e.g. "2 more friends needed"). */
  disabled?: boolean;
  /** Wins over plain talk when both are in reach (world units of preference). */
  priority?: number;
  run(): void;
}

const VOICE: Record<NpcId | 'player', Voice> = {
  player: 'child', ahong: 'mid', ahao: 'child', ayan: 'child', ahai: 'child', ajuan: 'high', arui: 'high',
  mom: 'high', granny: 'high', grandpa: 'low', nana: 'high', uncleA: 'low', uncleB: 'low', dog: 'cat',
  caoguo: 'low', beefman: 'low', noodleman: 'mid', gooseaunt: 'high', tangcong: 'low', oyster: 'high', guoaunt: 'high',
  oliveaunt: 'high', actor: 'mid', fanke: 'low', pijiao: 'low', teafarmer: 'mid', captain: 'low', douhua: 'mid',
};

/** Letter lines for townsfolk you stopped to talk to, in order of preference. */
const ESSAY_WANDER: [NpcId, StoryKey][] = [
  ['caoguo', 'essay.caoguo'], ['actor', 'essay.actor'], ['fanke', 'essay.fanke'], ['captain', 'essay.captain'],
  ['teafarmer', 'essay.teafarmer'], ['pijiao', 'essay.pijiao'], ['oliveaunt', 'essay.olive'], ['guoaunt', 'essay.guo'],
];

/** Who calls each friend home, from where. */
const CALL_ORDER: FriendId[] = ['ahao', 'arui', 'ayan', 'ahai', 'ajuan', 'ahong'];

const FOODS_EATEN = (p: StoryProgress) => p.flagList.filter(flag => flag.startsWith('ate.')).length;

export class StoryDirector {
  carrying: Carry = null;
  /** 0 = 14:30 … 1 = night. Eases toward `dayTarget`. */
  day = 0.02;
  /** Debug/recording only: pin the time of day. */
  dayOverride: number | null = null;
  private pending: { at: number; run: () => void }[] = [];
  private clock = 0;
  private busy = false;
  private callIndex = 0;
  private callTimer = 0;
  private playerCalls = 0;
  private playerCallTimer = 0;
  private ahongGangLine = 0;
  private banterSeen = new Set<string>();
  private banterClock = 0;
  private readonly soundscape: Soundscape;
  photo: HTMLCanvasElement | null = null;
  /** Fired when anything the HUD shows may have changed. */
  onChange: () => void = () => {};

  constructor(
    private readonly world: World,
    private readonly residents: Map<NpcId, Resident>,
    private readonly gang: Gang,
    private readonly progress: StoryProgress,
    private readonly host: StoryHost,
  ) {
    this.soundscape = new Soundscape(world.emitters ?? [], residents, {
      sing: (call, at, reach, name) => host.sound.sing?.(call, at, reach, name) ?? 0,
      bubble: (text, anchor, seconds, style, key) => host.bubble(text, anchor, seconds, style, key),
    });
  }

  // ------------------------------------------------------------------ state

  get phase(): Phase {
    const p = this.progress;
    if (!p.has('intro')) return 'intro';
    if (p.recruited.length < FRIENDS.length) return 'gather';
    if (!p.has('photo')) return 'photo';
    if (this.stationsDone < PARADE.length) return 'parade';
    if (!p.has('farewell')) return 'farewell';
    if (!p.has('home')) return 'calls';
    return 'done';
  }
  get busyNow(): boolean { return this.busy; }
  /** Parade stations already played, in order. */
  get stationsDone(): number { let n = 0; while (n < PARADE.length && this.progress.has(`station.${PARADE[n]}`)) n++; return n; }
  get recruited(): readonly FriendId[] { return this.progress.recruited; }
  get dayTarget(): number {
    switch (this.phase) {
      case 'intro': return 0.02;
      case 'gather': return 0.04 + this.progress.recruited.length * 0.08;
      case 'photo': return 0.52;
      case 'parade': return 0.58 + this.stationsDone * 0.05;
      case 'farewell': return 0.84;
      case 'calls': return 0.9;
      case 'done': return 1;
    }
  }
  private r(id: NpcId): Resident { return this.residents.get(id)!; }
  private spot(id: SpotId): SurfaceAnchor { return this.world.anchors.spots[id]; }
  private name(id: NpcId): string { return storyText(`name.${id}` as StoryKey); }
  private head(resident: Resident): () => Vector3 { return () => resident.position.clone().addScaledVector(resident.normal, resident.height + 0.35); }
  private playerHead(): () => Vector3 { return () => { const p = this.host.playerPose(); return p.position.clone().addScaledVector(p.normal, 1.45); }; }
  private after(seconds: number, run: () => void): void { this.pending.push({ at: this.clock + seconds, run }); }

  // --------------------------------------------------------------- restore

  /** Put everyone where the saved story says they are. */
  restore(): void {
    const phase = this.phase;
    this.day = this.dayTarget;
    for (const id of ['nana', 'mom'] as NpcId[]) this.r(id).vanish();
    setHolding(this.r('ahai'), this.progress.recruited.includes('ahai'));
    setHolding(this.r('arui'), this.progress.recruited.includes('arui'));
    if (this.progress.has('ahao.awake') || this.progress.recruited.includes('ahao')) this.world.event('ahao:awake', true);
    if (this.progress.recruited.includes('arui')) this.world.event('pompom:down', true);
    if (this.progress.recruited.includes('ahai') || this.progress.has('goose:found')) this.world.event('goose:found', true);
    const pose = this.host.playerPose();
    this.gang.reset(pose.position, pose.normal, pose.forward);
    if (this.progress.has('goose:found') && !this.progress.recruited.includes('ahai')) { this.carrying = 'goose'; this.host.setCarrying('goose'); }
    if (this.progress.has('photo')) this.host.costume?.(true);
    if (this.progress.has('photo')) {
      this.world.event('parade:start', true);
      for (let i = 0; i < this.stationsDone; i++) this.world.event(`station:${PARADE[i]}` as 'station:st_temple', true);
    }
    if (phase === 'intro') { this.r('mom').place(this.world.anchors.npcs.mom, 'home'); this.r('mom').appear(true); return; }
    if (phase === 'gather' || phase === 'photo') {
      for (const id of this.progress.recruited) this.gang.add(id, this.r(id));
    } else if (phase === 'parade') {
      for (const id of FRIENDS) this.gang.add(id, this.r(id));
    } else if (phase === 'farewell') {
      for (const id of FRIENDS) if (id !== 'ahong') this.gang.add(id, this.r(id));
      this.r('ahong').place(this.spot('farewell'), 'home');
    } else if (phase === 'calls') {
      for (const id of FRIENDS) this.gang.add(id, this.r(id));
    } else {
      for (const id of FRIENDS) { this.r(id).vanish(); if (id !== 'ahong') this.world.setHomeLight(id, true); }
      this.world.setHomeLight('player', true);
    }
    this.host.sound.setGang(this.gang.size);
  }

  /** First frame of play after the title: the intro, or a gentle reminder. */
  begin(): void {
    if (this.phase === 'intro') this.playIntro();
    else if (this.phase === 'calls') { this.callIndex = 0; this.callTimer = 3; }
  }

  // ------------------------------------------------------------- objective

  objective(playerPosition: Vector3): { title: string; detail: string; target: Vector3 | null; targetName: string | null } {
    const make = (key: StoryKey, target: Vector3 | null = null, targetName: string | null = null, values: Record<string, number> = {}) => ({
      title: storyText(key, values), detail: storyText(`${key}.detail` as StoryKey), target, targetName,
    });
    const phase = this.phase;
    if (phase === 'intro') return make('obj.ahao');
    if (phase === 'gather') {
      if (this.carrying === 'pole') return make('obj.pole', this.spot('under_ahao').position, this.name('ahao'));
      if (this.carrying === 'goose') return make('obj.gooseBack', this.r('ahai').position, this.name('ahai'));
      if (this.progress.has('ahao.hushed') && !this.progress.recruited.includes('ahao')) return make('obj.hushed', this.r('noodleman').position, this.name('noodleman'));
      if (this.progress.has('ahai.asked') && !this.progress.recruited.includes('ahai')) return make('obj.goose', this.spot('goose').position, storyText('spot.goose'));
      // nearest friend still at home that we can actually help now
      const waiting = FRIENDS.filter(id => !this.progress.recruited.includes(id));
      const ready = waiting.filter(id => this.gang.size >= FRIEND_NEEDS[id]);
      const pool = ready.length ? ready : waiting;
      pool.sort((a, b) => this.r(a).position.distanceTo(playerPosition) - this.r(b).position.distanceTo(playerPosition));
      const next = pool[0];
      return { ...make('obj.gather', null, null, { count: this.progress.recruited.length }), target: next ? this.r(next).position : null, targetName: next ? this.name(next) : null };
    }
    if (phase === 'photo') return make('obj.photo', this.spot('photo').position, storyText('spot.photo'));
    if (phase === 'parade') {
      const next = PARADE[this.stationsDone];
      return make('obj.parade', this.spot(next).position, storyText(`spot.${next}` as StoryKey), { count: this.stationsDone, total: PARADE.length });
    }
    if (phase === 'farewell') return make('obj.farewell', this.spot('farewell').position, storyText('spot.farewell'));
    if (phase === 'calls') return this.playerCalls > 0 ? make('obj.home', this.spot('home_door').position, storyText('spot.home_door')) : make('obj.calls');
    return make('obj.done');
  }

  /** Notebook rows: every friend and whether they are out yet. */
  journal(): { id: string; district: string; title: string; color: string; status: 'locked' | 'available' | 'done' }[] {
    return FRIENDS.map(id => ({
      id, district: storyText(`place.${({ ahong: 'laocuo', ahao: 'qilou', ayan: 'qilou', ahai: 'harbor', ajuan: 'citang', arui: 'temple' } as const)[id]}` as StoryKey),
      title: this.name(id), color: FRIEND_COLORS[id],
      status: this.progress.recruited.includes(id) ? 'done' as const : this.gang.size < FRIEND_NEEDS[id] ? 'locked' as const : 'available' as const,
    }));
  }

  /** Residents with something to do show a floating marker. */
  hasNews(id: NpcId): boolean {
    const phase = this.phase;
    if (phase === 'gather') {
      if ((FRIENDS as readonly string[]).includes(id)) return !this.progress.recruited.includes(id as FriendId) && !this.gang.has(id as FriendId);
      if (id === 'noodleman') return this.progress.has('ahao.hushed') && !this.progress.has('noodle.hint') && !this.progress.recruited.includes('ahao');
    }
    if (phase === 'farewell') return id === 'ahong';
    return false;
  }

  // --------------------------------------------------------------- actions

  /** Everything E could do near the player right now. */
  actions(playerPosition: Vector3): Action[] {
    if (this.busy) return [];
    const out: Action[] = [];
    const phase = this.phase;
    const near = (position: Vector3, radius: number) => position.distanceTo(playerPosition) < radius + 2;
    const spot = (id: SpotId) => this.spot(id).position;
    const talk = (id: NpcId, key: StoryKey | (() => StoryKey), after?: () => void, prompt: StoryKey = 'prompt.talk'): Action => ({
      subject: this.name(id), action: storyText(prompt), position: this.r(id).position, radius: this.r(id).talkDistance,
      run: () => this.say(id, typeof key === 'function' ? key() : key, after),
    });

    if (phase === 'gather') {
      const has = (id: FriendId) => this.progress.recruited.includes(id);
      // ahao under his window
      if (!has('ahao') && near(spot('under_ahao'), 1.8)) {
        out.push(this.carrying === 'pole'
          ? { subject: storyText('spot.under_ahao'), action: storyText('prompt.knock'), position: spot('under_ahao'), radius: 1.8, priority: 2, run: () => this.knock() }
          : { subject: this.name('ahao'), action: storyText('prompt.shout'), position: spot('under_ahao'), radius: 1.8, priority: this.progress.has('ahao.hushed') ? 0 : 1, run: () => this.callAhao() });
      }
      if (this.carrying === null && !has('ahao') && near(spot('pole'), 1.3)) {
        out.push({ subject: storyText('spot.pole'), action: storyText('prompt.take'), position: spot('pole'), radius: 1.3, priority: this.progress.has('ahao.hushed') ? 2 : 0, run: () => this.takePole() });
      } else if (this.carrying === 'pole' && near(spot('pole'), 1.3)) {
        out.push({ subject: storyText('spot.pole'), action: storyText('prompt.drop'), position: spot('pole'), radius: 1.3, run: () => this.dropPole() });
      }
      if (!has('ayan')) out.push({ subject: this.name('ayan'), action: storyText(this.progress.has('ayan.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('ayan').position, radius: 2.2, priority: 1, run: () => this.callAyan() });
      if (!has('ahai')) {
        out.push(this.carrying === 'goose'
          ? { subject: this.name('ahai'), action: storyText('prompt.give'), position: this.r('ahai').position, radius: 2.2, priority: 1, run: () => this.giveGoose() }
          : { subject: this.name('ahai'), action: storyText(this.progress.has('ahai.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('ahai').position, radius: 2.2, priority: 1, run: () => this.callAhai() });
        if ((this.carrying === null || this.carrying === 'food') && this.progress.has('ahai.asked') && !this.progress.has('goose:found') && near(spot('goose'), 1.4)) out.push({ subject: storyText('spot.goose'), action: storyText('prompt.pick'), position: spot('goose'), radius: 1.4, run: () => this.pickGoose() });
      }
      if (!has('ajuan')) {
        out.push({ subject: this.name('ajuan'), action: storyText(this.progress.has('ajuan.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('ajuan').position, radius: 2.0, priority: 1, run: () => this.callAjuan() });
        const enough = this.gang.size >= FRIEND_NEEDS.ajuan;
        if (this.progress.has('ajuan.asked')) out.push({ subject: storyText('spot.drill'), action: enough ? storyText('prompt.band') : storyText('prompt.needMore', { count: FRIEND_NEEDS.ajuan - this.gang.size }), position: spot('drill'), radius: 1.3, disabled: !enough, priority: enough ? 1.5 : 0, run: () => this.playBand() });
      }
      if (!has('arui')) {
        out.push({ subject: this.name('arui'), action: storyText(this.progress.has('arui.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('arui').position, radius: 2.0, priority: 1, run: () => this.callArui() });
        const enough = this.gang.size >= FRIEND_NEEDS.arui;
        if (this.progress.has('arui.asked')) out.push({ subject: storyText('spot.stack'), action: enough ? storyText('prompt.stack') : storyText('prompt.needMore', { count: FRIEND_NEEDS.arui - this.gang.size }), position: spot('stack'), radius: 1.4, disabled: !enough, priority: enough ? 1.5 : 0, run: () => this.stackUp() });
      }
      out.push(talk('noodleman', () => this.progress.has('ahao.hushed') && !has('ahao') ? (this.carrying === 'pole' ? 'noodleman.pole' : 'noodleman.hint') : 'noodleman.default',
        () => { if (this.progress.has('ahao.hushed') && !has('ahao')) this.progress.flag('noodle.hint'); else this.taste('noodleman'); }));
    }
    if (phase === 'photo') out.push({ subject: storyText('spot.photo'), action: storyText('prompt.photo'), position: spot('photo'), radius: 2.0, priority: 1, run: () => this.groupPhoto() });
    if (phase === 'parade') {
      const next = PARADE[this.stationsDone];
      out.push({ subject: storyText(`spot.${next}` as StoryKey), action: storyText('prompt.yingge'), position: spot(next), radius: 2.4, priority: 2, run: () => this.paradeStation(next) });
    }
    if (phase === 'farewell') out.push({ subject: this.name('ahong'), action: storyText('prompt.talk'), position: this.r('ahong').position, radius: 2.0, priority: 2, run: () => this.farewell() });
    if (phase !== 'calls' && phase !== 'done' && phase !== 'intro') {
      out.push(talk('granny', () => this.day > 0.8 ? 'granny.evening' : 'granny.default', () => this.taste('granny')));
      out.push({ subject: storyText('spot.tea'), action: storyText('prompt.tea'), position: spot('tea'), radius: 1.1, run: () => this.say('granny', this.progress.has('tea.brewed') ? 'granny.default' : 'granny.tea', () => this.playTea()) });
      out.push(talk('grandpa', () => phase === 'gather' ? 'grandpa.gather' : 'grandpa.default', () => this.taste('grandpa')));
    }
    if (phase === 'calls' && this.playerCalls > 0) out.push({ subject: storyText('spot.home_door'), action: storyText('prompt.home'), position: spot('home_door'), radius: 1.5, priority: 1, run: () => this.goHome() });
    if (phase !== 'calls' && phase !== 'done') {
      out.push(talk('uncleA', 'uncleA.default', () => this.progress.flag('met.uncleA')));
      out.push(talk('uncleB', 'uncleB.default', () => { this.progress.flag('met.uncleB'); this.taste('uncleB'); }));
      if (phase !== 'intro') out.push(talk('mom', 'mom.default', () => this.taste('mom')));
    }
    if (phase === 'calls' || phase === 'done') out.push(talk('granny', 'granny.evening'));
    for (const id of TOWNSFOLK) {
      if (id === 'noodleman' && phase === 'gather') continue;
      out.push(talk(id, () => (this.day > 0.72 && hasStoryKey(`${id}.evening`) ? `${id}.evening` : `${id}.default`) as StoryKey, () => { this.progress.flag(`met.${id}`); this.taste(id); }));
    }
    out.push({ subject: this.name('dog'), action: storyText('prompt.talk'), position: this.r('dog').position, radius: 1.3, run: () => { this.host.sound.cue('bark', this.r('dog').position); this.r('dog').perform('cheer', 1.5); this.host.bubble(() => storyText('dog.default'), this.head(this.r('dog')), 1.4, 'say'); } });
    return out.filter(action => action.position.distanceTo(playerPosition) < action.radius + 0.0001 && (!this.residentAction(action) || this.residentAction(action)!.present));
  }

  private residentAction(action: Action): Resident | undefined {
    for (const resident of this.residents.values()) if (resident.position === action.position) return resident;
    return undefined;
  }

  /** Dialogue with a resident (or a spot) that marks the key seen. */
  private say(id: NpcId, key: StoryKey, after?: () => void): void {
    const resident = this.r(id);
    this.host.dialogue(() => this.name(id), () => storyLines(key), VOICE[id], () => { this.progress.flag(`seen:${key}`); after?.(); this.onChange(); }, resident);
  }

  /** The first step into granny's house: she calls in from her tea table in the yard (no camera move). */
  enteredHome(): void {
    const phase = this.phase;
    if (this.busy || phase === 'intro' || phase === 'calls' || phase === 'done' || this.progress.has('seen:granny.inside')) return;
    this.progress.flag('seen:granny.inside');
    this.host.dialogue(() => this.name('granny'), () => storyLines('granny.inside'), VOICE.granny, () => this.onChange());
  }

  /** Kungfu tea at granny's table: pour round the three cups, then the last drops. */
  private playTea(): void {
    this.busy = true;
    const game = new TeaGame(this.host.minigameRoot, {
      pour: (_cup, drop) => this.host.sound.cue(drop ? 'tick' : 'pop', this.spot('tea').position),
      finish: spread => {
        this.host.minigame(null);
        this.busy = false;
        this.progress.flag('tea.brewed');
        this.say('granny', spread < 0.18 ? 'tea.good' : 'tea.ok', () => {
          if (!this.progress.has('ate.tea')) {
            this.progress.flag('ate.tea');
            this.host.sound.cue('buy');
            this.host.notice(() => storyText('notice.taste', { food: storyText('food.tea') }), 3);
            this.host.tasted?.('tea');
          }
          this.taste('granny');
          this.onChange();
        });
      },
    });
    this.host.minigame(game);
  }

  /** A taste of whatever this person sells or cooks (once per food), into the handbook. */
  private taste(id: NpcId): void {
    const food = FOOD_FROM[id];
    if (!food || this.progress.has(`ate.${food}`) || this.day > 0.95) return;
    this.progress.flag(`ate.${food}`);
    if (this.carrying === null) {
      this.carrying = 'food';
      this.host.setCarrying('food');
      this.after(6, () => { if (this.carrying === 'food') { this.carrying = null; this.host.setCarrying(null); } });
    }
    this.host.sound.cue('buy');
    this.host.notice(() => storyText('notice.taste', { food: storyText(`food.${food}` as StoryKey) }), 3);
    this.host.tasted?.(food);
    this.onChange();
  }

  /** The player cups their hands and shouts (at someone, or at nobody in particular). */
  private shoutAt(name: string): void {
    // hold still for the beat between the shout and the answer (no second E, no other talk)
    this.busy = true;
    this.after(1.15, () => { this.busy = false; });
    this.host.playerGesture('shout', 1.4);
    this.host.sound.shout('child', this.host.playerPose().position);
    this.host.bubble(() => storyText('shout.at', { name }), this.playerHead(), 2.2, 'shout', 'player-shout');
  }

  // -------------------------------------------------------------- the intro

  private playIntro(): void {
    this.busy = true;
    const ahong = this.r('ahong'), mom = this.r('mom');
    mom.place(this.world.anchors.npcs.mom, 'home'); mom.appear(true);
    // open on Ahong in the yard, calling up at your window
    this.host.shot('intro', ahong.position, this.spot('home_door').position.clone().sub(ahong.position));
    ahong.perform('shout', 2.4);
    this.host.sound.shout('child', ahong.position);
    this.host.bubble(() => storyText('intro.call'), this.head(ahong), 3, 'shout', 'ahong-intro');
    this.after(2.8, () => {
      mom.perform('talk', 2.5);
      this.host.sound.shout('high', mom.position);
      this.host.bubble(() => storyText('intro.mom'), this.head(mom), 3.4, 'call', 'mom-intro');
    });
    this.after(5.6, () => this.host.shot(null));
    this.after(6.0, () => {
      this.busy = false;
      this.say('ahong', 'ahong.intro', () => {
        this.progress.flag('intro');
        this.recruit('ahong');
        this.after(4, () => mom.vanish());
      });
    });
  }

  /** A friend comes down and falls in line. */
  private recruit(id: FriendId, comeFrom?: SurfaceAnchor): void {
    const resident = this.r(id);
    resident.appear(!comeFrom);
    if (comeFrom) resident.place(comeFrom, 'follow');
    this.progress.recruit(id);
    this.gang.join(id, resident);
    this.host.sound.cue('join', resident.position);
    this.host.sound.setGang(this.gang.size);
    resident.perform('cheer', 1.6);
    this.onChange();
    if (this.progress.recruited.length === FRIENDS.length) {
      this.after(2.2, () => {
        this.host.bubble(() => storyText('photo.gather').split('|')[0], this.head(this.r('ahong')), 3, 'shout', 'all-here');
        this.host.sound.cue('chime');
      });
    }
  }

  // --------------------------------------------------------------- ahao

  private callAhao(): void {
    this.shoutAt(this.name('ahao'));
    const nana = this.r('nana');
    this.busy = true;
    this.after(1.3, () => {
      nana.appear(false); nana.place(this.world.anchors.npcs.nana, 'home');
      nana.perform('work', 3);
      this.host.sound.cue('pop', nana.position);
      if (this.progress.has('ahao.hushed')) {
        this.host.bubble(() => storyText('nana.again'), this.head(nana), 2.6, 'call', 'nana');
        this.after(2.8, () => { nana.vanish(); this.busy = false; });
        return;
      }
      this.busy = false;
      this.say('nana', 'nana.hush', () => {
        this.progress.flag('ahao.hushed');
        this.after(0.5, () => nana.vanish());
      });
    });
  }

  private takePole(): void {
    this.carrying = 'pole';
    this.host.setCarrying('pole');
    this.world.event('pole:taken', false);
    this.host.sound.cue('pop');
    this.host.notice(() => storyText('notice.pole'), 3);
    this.onChange();
  }

  private dropPole(): void {
    this.carrying = null;
    this.host.setCarrying(null);
    this.world.event('pole:returned', false);
    this.host.notice(() => storyText('notice.poleBack'), 2);
    this.onChange();
  }

  private knock(): void {
    this.busy = true;
    this.host.playerGesture('shout', 0.2);
    const at = this.spot('under_ahao').position;
    for (let i = 0; i < 3; i++) this.after(0.25 + i * 0.35, () => this.host.sound.cue('tap', at));
    const ahao = this.r('ahao');
    this.after(1.6, () => {
      this.world.event('ahao:awake', false);
      this.progress.flag('ahao.awake');
      ahao.perform('wave', 1.5);
      this.busy = false;
      this.say('ahao', 'ahao.awake', () => {
        this.dropPole();
        ahao.vanish();
        this.busy = true;
        this.after(2.4, () => {
          this.busy = false;
          this.recruit('ahao', this.spot('under_ahao'));
          this.host.bubble(() => storyText('ahao.join'), this.head(ahao), 3, 'say');
        });
      });
    });
  }

  // ---------------------------------------------------------------- ayan

  private callAyan(): void {
    const first = !this.progress.has('ayan.asked');
    if (first) this.shoutAt(this.name('ayan'));
    this.after(first ? 1.2 : 0, () => this.say('ayan', first ? 'ayan.challenge' : 'ayan.again', () => {
      this.progress.flag('ayan.asked');
      this.playCards();
    }));
  }

  private playCards(): void {
    const ayan = this.r('ayan');
    const me = this.host.playerPose().position;
    this.host.shot('cards', ayan.position, me.clone().sub(ayan.position));
    const cards = this.host.cards(ayan.position.clone().lerp(me, 0.5));
    ayan.perform('hide', 999);
    const game = new CardsGame(this.host.minigameRoot, {
      slap: (_mine, flipped) => {
        this.host.playerGesture('slap', 0.7);
        this.host.sound.cue('slap');
        this.after(0.25, () => { if (flipped) { cards?.flip(); this.host.sound.cue('flip'); } else cards?.shake(); });
        ayan.perform(flipped ? 'shrug' : 'cheer', 1.0);
        this.after(1.1, () => ayan.perform('hide', 999));
      },
      say: text => this.host.bubble(() => text, this.head(ayan), 2.2, 'say', 'ayan-say'),
      round: () => cards?.reset(),
      finish: score => {
        this.progress.score('cards', score.him === 0 ? 20 : 21);
        this.after(1.0, () => {
          this.host.cards(null);
          ayan.perform('none', 0.1);
          this.host.minigame(null);
          this.host.shot(null);
          this.say('ayan', 'ayan.win', () => this.recruit('ayan'));
        });
      },
    });
    this.host.minigame(game);
  }

  // ----------------------------------------------------------------- ahai

  private callAhai(): void {
    const first = !this.progress.has('ahai.asked');
    if (first) this.shoutAt(this.name('ahai'));
    this.after(first ? 1.2 : 0, () => this.say('ahai', first ? 'ahai.lost' : 'ahai.waiting', () => this.progress.flag('ahai.asked')));
  }

  private pickGoose(): void {
    this.carrying = 'goose';
    this.host.setCarrying('goose');
    this.progress.flag('goose:found');
    this.world.event('goose:found', false);
    this.host.sound.cue('honk');
    this.host.notice(() => storyText('notice.goose'), 3.5);
    this.onChange();
  }

  private giveGoose(): void {
    setHolding(this.r('ahai'), true);
    this.say('ahai', 'ahai.thanks', () => {
      this.carrying = null;
      this.host.setCarrying(null);
      this.recruit('ahai');
    });
  }

  // ------------------------------------------------------------------- ajuan

  private callAjuan(): void {
    const first = !this.progress.has('ajuan.asked');
    if (first) this.shoutAt(this.name('ajuan'));
    const key: StoryKey = this.gang.size >= FRIEND_NEEDS.ajuan ? 'ajuan.ready' : 'ajuan.need';
    this.after(first ? 1.2 : 0, () => this.say('ajuan', key, () => this.progress.flag('ajuan.asked')));
  }

  /** Two friends hold the rubber band between the trees; you and Ajuan skip. */
  private playBand(): void {
    this.busy = true;
    const ajuan = this.r('ajuan');
    const holders = this.gang.residents().slice(0, 2);
    const rope = this.spot('drill');
    const side = new Vector3().crossVectors(rope.normal, rope.forward).normalize();
    const center = rope.position.clone().addScaledVector(rope.forward, 1.5);
    const at = (s: number) => { const p = center.clone().addScaledVector(side, s); return p.normalize().multiplyScalar(this.world.sampleRadius(p)); };
    this.host.fade(0.5, () => {
      this.gang.active = false;
      holders.forEach((resident, i) => {
        const p = at(i === 0 ? -1.3 : 1.3).addScaledVector(rope.forward, -0.25);
        resident.place({ position: p, normal: p.clone().normalize(), forward: side.clone().multiplyScalar(i === 0 ? 1 : -1) }, 'pose');
        resident.perform('carry', 999);
      });
      this.world.event('drill:up', true);
      const me = at(-0.3);
      this.host.movePlayer({ position: me, normal: me.clone().normalize(), forward: rope.forward.clone().negate() });
      const her = at(0.3);
      ajuan.place({ position: her, normal: her.clone().normalize(), forward: rope.forward.clone().negate() }, 'pose');
      this.host.shot('rope', center.clone(), rope.forward.clone().negate());
    });
    this.after(0.9, () => {
      const game = new BandGame(this.host.minigameRoot, {
        tick: () => this.host.sound.cue('tick'),
        beat: hit => {
          this.host.sound.cue(hit ? 'clack' : 'miss');
          if (hit) { this.host.playerGesture('hop', 0.45); ajuan.perform('hop', 0.45); }
        },
        level: (level, passed) => {
          this.host.sound.cue(passed ? 'chime' : 'miss');
          if (passed && level < 3) this.world.event(`drill:${level + 1}` as 'drill:2', false);
        },
        finish: level => {
          this.progress.score('band', level);
          this.after(0.8, () => {
            this.host.minigame(null);
            for (const resident of holders) resident.perform('none', 0.1);
            this.world.event('drill:down', true);
            this.gang.active = true;
            this.host.shot(null);
            this.busy = false;
            this.say('ajuan', 'ajuan.win', () => this.recruit('ajuan'));
          });
        },
      });
      this.host.minigame(game);
    });
  }

  // ----------------------------------------------------------------- arui

  private callArui(): void {
    const first = !this.progress.has('arui.asked');
    if (first) this.shoutAt(this.name('arui'));
    const key: StoryKey = first ? 'arui.cry' : this.gang.size >= FRIEND_NEEDS.arui ? 'arui.ready' : 'arui.need';
    this.after(first ? 1.2 : 0, () => this.say('arui', key, () => this.progress.flag('arui.asked')));
  }

  /** Two friends crouch, the third climbs onto their backs and knocks the shuttlecock down. */
  private stackUp(): void {
    this.busy = true;
    const [a, b, top] = this.gang.residents();
    const stack = this.spot('stack');
    const side = new Vector3().crossVectors(stack.normal, stack.forward).normalize();
    this.host.fade(0.5, () => {
      this.gang.active = false;
      const base = stack.position.clone().addScaledVector(stack.forward, 0.35);
      const pa = base.clone().addScaledVector(side, -0.22), pb = base.clone().addScaledVector(side, 0.22);
      a.place({ position: pa, normal: pa.clone().normalize(), forward: stack.forward.clone() }, 'pose'); a.perform('hide', 999);
      b.place({ position: pb, normal: pb.clone().normalize(), forward: stack.forward.clone() }, 'pose'); b.perform('hide', 999);
      const up = base.clone().addScaledVector(stack.normal, 0.42);
      top.place({ position: up, normal: stack.normal.clone(), forward: stack.forward.clone() }, 'pose'); top.perform('cheer', 999);
      const me = stack.position.clone().addScaledVector(stack.forward, -1.2).addScaledVector(side, 0.8);
      this.host.movePlayer({ position: me, normal: me.clone().normalize(), forward: stack.forward.clone() });
      this.host.shot('stack', base.clone().addScaledVector(stack.normal, 1.2), stack.forward.clone());
    });
    this.after(1.2, () => this.host.bubble(() => storyText('stack.go'), this.head(top), 2, 'shout'));
    this.after(2.6, () => {
      this.host.sound.cue('pop', this.spot('pompom').position);
      this.world.event('pompom:down', false);
      this.host.notice(() => storyText('notice.pompom'), 3);
    });
    this.after(3.8, () => {
      for (const resident of [a, b, top]) resident.perform('none', 0.1);
      this.gang.active = true;
      this.host.shot(null);
      this.busy = false;
      setHolding(this.r('arui'), true);
      this.say('arui', 'arui.thanks', () => this.recruit('arui'));
    });
  }

  // ------------------------------------------------------ group photo + count

  private groupPhoto(): void {
    this.busy = true;
    const tree = this.spot('photo');
    const side = new Vector3().crossVectors(tree.normal, tree.forward).normalize();
    const order: FriendId[] = ['arui', 'ahao', 'ahong', 'ajuan', 'ayan', 'ahai'];
    const front = tree.forward.clone().negate();
    this.host.fade(0.6, () => {
      this.gang.active = false;
      if (this.carrying) { if (this.carrying === 'pole') this.world.event('pole:returned', true); this.carrying = null; this.host.setCarrying(null); }
      this.host.costume?.(true);
      const center = tree.position.clone().addScaledVector(front, 0.7);
      const slots = [-1.5, -1.0, -0.5, 0.5, 1.0, 1.5];
      order.forEach((id, i) => {
        const at = center.clone().addScaledVector(side, slots[i]).addScaledVector(front, Math.abs(slots[i]) * 0.12);
        this.r(id).place({ position: at, normal: at.clone().normalize(), forward: front.clone() }, 'pose');
      });
      this.host.movePlayer({ position: center.clone(), normal: center.clone().normalize(), forward: front.clone() });
      this.host.shot('photo', center.clone().addScaledVector(tree.normal, 0.65), front.clone());
    });
    this.after(1.0, () => this.say('ahong', 'photo.gather', () => {
      const ahong = this.r('ahong');
      this.host.bubble(() => storyText('photo.cheese'), this.head(ahong), 3.0, 'shout');
      for (let i = 0; i < 3; i++) this.after(0.6 + i * 0.6, () => this.host.sound.cue('tick'));
      this.after(2.4, () => {
        for (const id of FRIENDS) this.r(id).perform('cheer', 1.6);
        this.host.playerGesture('cheer', 1.6);
      });
      this.after(2.75, () => {
        this.host.flash();
        this.host.sound.cue('chime');
        this.host.capturePhoto(photo => { this.photo = photo; });
        this.progress.flag('photo');
      });
      this.after(4.6, () => this.say('ahong', 'photo.after', () => this.startParade()));
    }));
  }

  private startParade(): void {
    this.host.fade(0.6, () => {
      for (const id of FRIENDS) this.r(id).perform('none', 0.1);
      this.gang.active = true;
      this.host.shot(null);
      this.world.event('parade:start', false);
    });
    this.after(0.8, () => {
      this.busy = false;
      this.host.sound.cue('boom', this.spot('photo').position);
      this.host.notice(() => storyText('notice.parade'), 4);
      this.onChange();
    });
  }

  // -------------------------------------------------------------- the parade

  /** The troupe lines up in two files at a station and plays one yingge set. */
  private paradeStation(id: SpotId): void {
    this.busy = true;
    const station = this.spot(id);
    const side = new Vector3().crossVectors(station.normal, station.forward).normalize();
    const crew = this.gang.residents();
    const center = station.position.clone();
    const ground = (p: Vector3) => p.normalize().multiplyScalar(this.world.sampleRadius(p));
    this.host.fade(0.5, () => {
      this.gang.active = false;
      crew.forEach((resident, i) => {
        const row = Math.floor(i / 2), file = i % 2 ? 1 : -1;
        const p = ground(center.clone().addScaledVector(side, file * 0.75).addScaledVector(station.forward, 0.9 + row * 0.85));
        resident.place({ position: p, normal: p.clone().normalize(), forward: station.forward.clone().negate() }, 'pose');
      });
      const me = ground(center.clone().addScaledVector(station.forward, -0.1));
      this.host.movePlayer({ position: me, normal: me.clone().normalize(), forward: station.forward.clone().negate() });
      this.host.shot('rope', center.clone().addScaledVector(station.forward, 1.4), station.forward.clone().negate());
    });
    this.after(0.9, () => {
      const game = new BandGame(this.host.minigameRoot, {
        tick: () => this.host.sound.cue('drum'),
        beat: hit => {
          this.host.sound.cue(hit ? 'clack' : 'miss');
          if (hit) {
            this.host.playerGesture('slap', 0.3);
            for (const resident of crew) resident.perform('slap', 0.3);
          }
        },
        level: (_level, passed) => this.host.sound.cue(passed ? 'chime' : 'miss'),
        finish: () => {
          this.progress.flag(`station.${id}`);
          this.world.event(`station:${id}` as 'station:st_temple', false);
          this.host.sound.cue('boom', center);
          this.after(0.4, () => this.host.sound.cue('firecracker', center));
          this.host.fireworks?.(center, this.stationsDone >= PARADE.length ? 6 : 2);
          this.host.bubble(() => storyText('parade.cheer'), this.head(crew[0] ?? this.r('ahong')), 3, 'shout', 'parade-cheer');
          for (const resident of crew) resident.perform('cheer', 1.6);
          this.after(1.6, () => {
            this.host.minigame(null);
            this.gang.active = true;
            this.host.shot(null);
            this.busy = false;
            if (this.stationsDone >= PARADE.length) this.paradeDone();
            else this.host.notice(() => storyText('notice.station', { count: this.stationsDone, total: PARADE.length }), 3);
            this.onChange();
          });
        },
      }, { levels: 1, keys: 'yingge', speed: 0.8 + this.stationsDone * 0.04 });
      this.host.minigame(game);
    });
  }

  /** After the last station Ahong slips away to the harbor. */
  private paradeDone(): void {
    const ahong = this.r('ahong');
    this.say('grandpa', 'grandpa.parade', () => {
      this.gang.leave('ahong');
      this.host.sound.setGang(this.gang.size);
      // nothing to do until he is gone (no farewell prompt at the hall during the fade)
      this.busy = true;
      this.host.fade(0.5, () => ahong.place(this.spot('farewell'), 'home'));
      this.after(0.8, () => { this.busy = false; this.host.notice(() => storyText('notice.ahongGone'), 4); this.onChange(); });
      this.onChange();
    });
  }

  private farewell(): void {
    const ahong = this.r('ahong');
    ahong.mode = 'home';
    ahong.perform('none', 0.1);
    this.host.shot('den', ahong.position, this.host.playerPose().position.clone().sub(ahong.position));
    this.say('ahong', 'ahong.farewell', () => {
      this.host.shot(null);
      this.progress.flag('farewell');
      this.host.notice(() => storyText('notice.sticks'), 4);
      this.host.fireworks?.(ahong.position, 5);
      this.gang.join('ahong', ahong);
      this.host.sound.setGang(this.gang.size);
      this.callIndex = 0;
      this.callTimer = 6;
      this.onChange();
    });
  }

  // --------------------------------------------------------- evening calls

  private callHome(id: FriendId): void {
    const resident = this.r(id);
    const door = this.world.anchors.paths[`home_${id}`]?.[0] ?? this.spot('home_door').position;
    this.host.sound.cue('call', door);
    this.host.bubble(() => storyText(`call.${id}` as StoryKey), () => door.clone().addScaledVector(door.clone().normalize(), 2.4), 4, 'call', `call-${id}`);
    this.after(1.6, () => {
      this.host.bubble(() => storyText(`reply.${id}` as StoryKey), this.head(resident), 3.2, 'say', `reply-${id}`);
      resident.perform('wave', 1.6);
    });
    this.after(3.4, () => {
      this.gang.leave(id);
      this.host.sound.setGang(this.gang.size);
      resident.walkTo(door, 2.8, () => resident.vanish());
      this.after(4.5, () => { if (resident.present) resident.vanish(); if (id !== 'ahong') this.world.setHomeLight(id, true); });
      this.onChange();
    });
  }

  private callPlayer(): void {
    this.playerCalls++;
    const mom = this.r('mom');
    if (this.playerCalls === 1) { mom.appear(false); mom.place(this.world.anchors.npcs.mom, 'home'); }
    mom.perform('talk', 3);
    this.host.sound.cue('call', mom.position);
    const key = `call.player.${Math.min(3, this.playerCalls)}` as StoryKey;
    this.host.bubble(() => storyText(key), this.head(mom), 5, 'call', 'mom-call');
    this.world.setHomeLight('player', true);
    this.playerCallTimer = 32;
    this.onChange();
  }

  private goHome(): void {
    this.busy = true;
    this.progress.flag('home');
    this.progress.flag('ate.shaguozhou');
    this.r('mom').vanish();
    this.onChange();
    this.host.ending();
  }

  /** Lines of the letter to Ahong, from what actually happened. */
  essay(): string[] {
    const p = this.progress;
    const first = p.recruited[1] ?? 'ahao', last = p.recruited[p.recruited.length - 1] ?? 'arui';
    const lines: string[] = [storyText('essay.open'), storyText('essay.move')];
    lines.push(storyText('essay.order', { first: this.name(first), last: this.name(last) }));
    const byFriend: Partial<Record<FriendId, string>> = {
      ahao: storyText('essay.ahao'), ayan: storyText(p.scores.cards === 20 ? 'essay.cards.20' : 'essay.cards.21'), ahai: storyText('essay.ahai'),
      ajuan: storyText((p.scores.band ?? 2) >= 3 ? 'essay.band.3' : 'essay.band.2'), arui: storyText('essay.arui'),
    };
    const gap = getLanguage() === 'zh' ? '' : ' ';
    lines.push(p.recruited.filter(id => id !== 'ahong').map(id => byFriend[id]).filter(Boolean).join(gap));
    const eaten = FOODS_EATEN(p);
    lines.push(storyText(eaten >= 10 ? 'essay.food.many' : eaten >= 4 ? 'essay.food.some' : 'essay.food.few', { count: eaten }));
    const wandered = ESSAY_WANDER.filter(([id]) => p.has(`met.${id}`)).slice(0, 2).map(([, key]) => storyText(key));
    if (wandered.length) lines.push(wandered.join(gap));
    lines.push(storyText('essay.parade'), storyText('essay.ahong'), storyText('essay.close'));
    return lines;
  }

  // ------------------------------------------------------------------ shouts

  /** Space: shout at nobody in particular. The gang shouts along; neighbors complain. */
  freeShout(playerPosition: Vector3): void {
    if (this.busy) return;
    const n = 1 + Math.floor(Math.random() * 4);
    this.host.playerGesture('shout', 1.2);
    this.host.sound.shout('child', playerPosition);
    this.host.bubble(() => storyText(`shout.free.${n}` as StoryKey), this.playerHead(), 1.8, 'shout', 'player-shout');
    this.gang.residents().forEach((resident, i) => {
      this.after(0.35 + i * 0.18, () => {
        resident.perform('shout', 1.0);
        if (i < 3) this.host.bubble(() => storyText(`shout.gang.${1 + (i % 2)}` as StoryKey), this.head(resident), 1.4, 'shout', `gang-${i}`);
        this.host.sound.shout(VOICE[resident.id], resident.position);
      });
    });
    const block = this.spot('home_door').position;
    if (playerPosition.distanceTo(block) < 7 && Math.random() < 0.6 && this.day < 0.85) {
      this.after(1.4, () => {
        const k = 1 + Math.floor(Math.random() * 4);
        const window = block.clone().addScaledVector(block.clone().normalize(), 2.5 + Math.random() * 2.5).add(new Vector3((Math.random() - 0.5) * 4, 0, 0));
        this.host.sound.shout('low', window);
        this.host.bubble(() => storyText(`shout.neighbor.${k}` as StoryKey), () => window, 2.2, 'call', 'neighbor');
      });
    }
    const dog = this.r('dog');
    if (dog.position.distanceTo(playerPosition) < 6) this.after(0.6, () => { this.host.sound.cue('bark', dog.position); dog.perform('cheer', 1.2); });
  }

  // ------------------------------------------------------------------- tick

  update(dt: number, playerPosition: Vector3): void {
    this.clock += dt;
    const target = this.dayOverride ?? this.dayTarget;
    this.day += (target - this.day) * (1 - Math.exp(-dt * (this.dayOverride === null ? 0.18 : 3)));
    const due = this.pending.filter(item => item.at <= this.clock);
    if (due.length) {
      this.pending = this.pending.filter(item => item.at > this.clock);
      for (const item of due) item.run();
    }
    const phase = this.phase;
    // street calls: the knife grinder, popcorn, melons, ice pops, the junk man, mothers at dusk
    this.soundscape.update(dt, playerPosition, this.day, this.busy);
    // first time the gang passes a place, someone has something to say about it
    this.banterClock -= dt;
    if (this.banterClock <= 0 && !this.busy && this.gang.size > 0 && (phase === 'gather' || phase === 'photo' || phase === 'parade' || phase === 'farewell')) {
      this.banterClock = 1.5;
      const npc = this.world.anchors.npcs, spots = this.world.anchors.spots;
      const places: { key: string; at: Vector3; who: FriendId[] }[] = [
        { key: 'temple', at: npc.uncleA.position, who: ['arui', 'ajuan', 'ahong'] },
        { key: 'river', at: spots.st_bridge.position, who: ['ahai', 'arui', 'ahao'] },
        { key: 'qilou', at: npc.ayan.position, who: ['ahao', 'arui', 'ahong'] },
        { key: 'pagoda', at: npc.oliveaunt.position, who: ['ayan', 'ahao', 'ahong'] },
        { key: 'harbor', at: npc.captain.position, who: ['ahai', 'ayan'] },
        { key: 'teahill', at: npc.teafarmer.position, who: ['ayan', 'ahong', 'ahao'] },
        { key: 'fanke', at: npc.fanke.position, who: ['ajuan', 'arui', 'ahao'] },
        { key: 'paifang', at: spots.st_paifang.position, who: ['arui', 'ahao', 'ajuan'] },
        { key: 'village', at: npc.guoaunt.position, who: ['ahai', 'ajuan', 'ahong'] },
        { key: 'fields', at: spots.goose.position, who: ['ahong', 'ayan', 'ahai'] },
        { key: 'caishichang', at: spots.market.position, who: ['ahong', 'ajuan', 'ahao'] },
      ];
      for (const place of places) {
        if (this.banterSeen.has(place.key) || place.at.distanceTo(playerPosition) > 4.5) continue;
        const speaker = place.who.find(id => this.gang.has(id));
        if (!speaker) continue;
        this.banterSeen.add(place.key);
        const resident = this.r(speaker);
        this.host.bubble(() => storyText(`place.banter.${place.key}` as StoryKey), this.head(resident), 4.2, 'say', 'banter');
        this.ahongGangLine = Math.max(this.ahongGangLine, 20);
        break;
      }
    }
    if (phase === 'gather' && this.gang.has('ahong') && !this.busy) {
      this.ahongGangLine -= dt;
      if (this.ahongGangLine <= 0) {
        this.ahongGangLine = 55 + Math.random() * 30;
        if (this.clock > 30) {
          const keys: StoryKey[] = ['ahong.gang.2', 'ahong.gang.3', 'ahao.gang', 'ayan.gang', 'ahai.gang', 'arui.gang', 'ajuan.gang'];
          const speakers: FriendId[] = ['ahong', 'ahong', 'ahao', 'ayan', 'ahai', 'arui', 'ajuan'];
          const options = keys.map((key, i) => ({ key, id: speakers[i] })).filter(o => this.gang.has(o.id));
          const pick = options[Math.floor(Math.random() * options.length)];
          if (pick) this.host.bubble(() => storyText(pick.key).split('|')[0], this.head(this.r(pick.id)), 4, 'say', 'gang-line');
        }
      }
    }
    if (phase === 'calls' && !this.busy) {
      this.callTimer -= dt;
      if (this.callTimer <= 0 && this.callIndex < CALL_ORDER.length) {
        this.callHome(CALL_ORDER[this.callIndex++]);
        this.callTimer = this.callIndex < CALL_ORDER.length ? 9 : 8;
      } else if (this.callTimer <= 0 && this.callIndex >= CALL_ORDER.length && this.playerCalls === 0) this.callPlayer();
      if (this.playerCalls > 0 && this.playerCalls < 3) {
        this.playerCallTimer -= dt;
        if (this.playerCallTimer <= 0) this.callPlayer();
      }
    }
  }

  /** The essay card was closed: let the player walk the night. */
  release(): void { this.busy = false; }

  /** Restart from the title (keeps the typed names). */
  restart(): void { this.progress.restart(); }
}
