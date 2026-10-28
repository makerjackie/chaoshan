import { Vector3 } from 'three';
import { FRIENDS, FRIEND_COLORS, FRIEND_NEEDS, HIDE_SPOT, TOWNSFOLK, type FriendId, type NpcId, type SpotId } from './data';
import { STORY_ZH, type StoryKey } from './script';

const hasStoryKey = (key: string): key is StoryKey => key in STORY_ZH;
import { storyLines, storyText } from './text';
import { getLanguage } from '../i18n';
import type { StoryProgress } from './progress';
import type { Gesture, Resident, SurfaceAnchor, World } from '../contracts';
import type { Gang } from '../gang';
import { setHolding } from '../residents';
import { BandGame, CardsGame, CountGame, type Minigame } from '../play/minigames';
import type { BubbleStyle } from '../ui/bubbles';
import type { CallId, Voice } from '../audio';
import { Soundscape } from './soundscape';

/** The afternoon, start to finish. Owns story state (via StoryProgress), decides
 * what E does wherever you stand, and runs the scripted beats: friends coming
 * down, the mini-games, the group photo, hide and seek, the evening calls and
 * the walk home. Presentation goes through `StoryHost` (camera, UI, player). */

export type Carry = 'pole' | 'car' | 'shuttle' | 'popsicle' | null;
export type Phase = 'intro' | 'gather' | 'photo' | 'seek' | 'den' | 'calls' | 'done';
export type Shot = 'photo' | 'tree' | 'stack' | 'rope' | 'den' | 'cards' | 'intro';
export type SoundCue = 'tap' | 'slap' | 'flip' | 'boing' | 'beat' | 'miss' | 'tick' | 'pop' | 'join' | 'found' | 'giggle' | 'bark' | 'call' | 'chime' | 'buy' | 'paper' | 'train' | 'boom' | 'bell' | 'arcade';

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
  /** The day is over: night planet, essay card. */
  ending(): void;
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
  player: 'child', ayuan: 'child', xiaopang: 'child', daqiang: 'mid', xiaobo: 'child', amin: 'high', niuniu: 'high',
  mom: 'high', granny: 'high', nana: 'high', aunt: 'mid', chessA: 'low', chessB: 'low', dog: 'cat',
  repairman: 'low', gatekeeper: 'low', knitter: 'high',
  barber: 'mid', customer: 'low', popcorn: 'low', melonSeller: 'mid', projectionist: 'mid', guard: 'low',
  birdman: 'low', washer: 'high', marbleA: 'child', marbleB: 'child', farmer: 'low', peddler: 'low',
};

/** Essay lines for townsfolk you stopped to talk to, in order of preference. */
const ESSAY_WANDER: [NpcId, StoryKey][] = [
  ['popcorn', 'essay.popcorn'], ['projectionist', 'essay.cinema'], ['peddler', 'essay.peddler'], ['marbleA', 'essay.marbles'],
  ['marbleB', 'essay.marbles'], ['melonSeller', 'essay.melon'], ['farmer', 'essay.farmer'], ['birdman', 'essay.bird'],
  ['barber', 'essay.barber'], ['guard', 'essay.factory'],
];

/** Who calls each friend home, from where. */
const CALL_ORDER: FriendId[] = ['xiaopang', 'niuniu', 'daqiang', 'xiaobo', 'amin', 'ayuan'];

export class StoryDirector {
  carrying: Carry = null;
  /** 0 = 14:30 … 1 = night. Eases toward `dayTarget`. */
  day = 0.02;
  /** Debug/recording only: pin the time of day. */
  dayOverride: number | null = null;
  private pending: { at: number; run: () => void }[] = [];
  private clock = 0;
  private busy = false;
  private seekClock = 0;
  private callIndex = 0;
  private callTimer = 0;
  private playerCalls = 0;
  private playerCallTimer = 0;
  private giggleTimer = 4;
  private ayuanGangLine = 0;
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
    if (!p.has('counted')) return 'photo';
    if (p.found.length < 5) return 'seek';
    if (!p.has('den')) return 'den';
    if (!p.has('home')) return 'calls';
    return 'done';
  }
  get busyNow(): boolean { return this.busy; }
  get recruited(): readonly FriendId[] { return this.progress.recruited; }
  get dayTarget(): number {
    switch (this.phase) {
      case 'intro': return 0.02;
      case 'gather': return 0.04 + this.progress.recruited.length * 0.085;
      case 'photo': return 0.56;
      case 'seek': return 0.6 + this.progress.found.length * 0.035;
      case 'den': return 0.8;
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
    setHolding(this.r('xiaobo'), this.progress.recruited.includes('xiaobo'));
    setHolding(this.r('niuniu'), this.progress.recruited.includes('niuniu'));
    if (this.progress.has('xiaopang.awake') || this.progress.recruited.includes('xiaopang')) this.world.event('xiaopang:awake', true);
    if (this.progress.recruited.includes('niuniu')) this.world.event('shuttle:down', true);
    if (this.progress.recruited.includes('xiaobo') || this.progress.has('car:found')) this.world.event('car:found', true);
    const pose = this.host.playerPose();
    this.gang.reset(pose.position, pose.normal, pose.forward);
    if (this.progress.has('car:found') && !this.progress.recruited.includes('xiaobo')) { this.carrying = 'car'; this.host.setCarrying('car'); }
    if (phase === 'intro') { this.r('mom').place(this.world.anchors.npcs.mom, 'home'); this.r('mom').appear(true); return; }
    if (phase === 'gather' || phase === 'photo') {
      for (const id of this.progress.recruited) this.gang.add(id, this.r(id));
    } else if (phase === 'seek') {
      for (const id of FRIENDS) {
        if (id === 'ayuan') this.r(id).place(this.spot('den'), 'hidden');
        else if (this.progress.found.includes(id)) this.gang.add(id, this.r(id));
        else this.r(id).place(this.spot(HIDE_SPOT[id]), 'hidden');
      }
      this.world.event('seek:start', true);
    } else if (phase === 'den') {
      for (const id of FRIENDS) if (id !== 'ayuan') this.gang.add(id, this.r(id));
      this.r('ayuan').place(this.spot('den'), 'hidden');
    } else if (phase === 'calls') {
      for (const id of FRIENDS) this.gang.add(id, this.r(id));
    } else {
      for (const id of FRIENDS) { this.r(id).vanish(); if (id !== 'ayuan') this.world.setHomeLight(id, true); }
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
    if (phase === 'intro') return make('obj.xiaopang');
    if (phase === 'gather') {
      if (this.carrying === 'pole') return make('obj.pole', this.spot('under_xiaopang').position, this.name('xiaopang'));
      if (this.carrying === 'car') return make('obj.carBack', this.r('xiaobo').position, this.name('xiaobo'));
      if (this.progress.has('xiaopang.hushed') && !this.progress.recruited.includes('xiaopang')) return make('obj.hushed', this.r('granny').position, this.name('granny'));
      if (this.progress.has('xiaobo.asked') && !this.progress.recruited.includes('xiaobo')) return make('obj.car', this.spot('car').position, storyText('spot.car'));
      // nearest friend still at home that we can actually help now
      const waiting = FRIENDS.filter(id => !this.progress.recruited.includes(id));
      const ready = waiting.filter(id => this.gang.size >= FRIEND_NEEDS[id]);
      const pool = ready.length ? ready : waiting;
      pool.sort((a, b) => this.r(a).position.distanceTo(playerPosition) - this.r(b).position.distanceTo(playerPosition));
      const next = pool[0];
      return { ...make('obj.gather', null, null, { count: this.progress.recruited.length }), target: next ? this.r(next).position : null, targetName: next ? this.name(next) : null };
    }
    if (phase === 'photo') return make('obj.photo', this.spot('tree').position, storyText('spot.tree'));
    if (phase === 'seek') {
      const hint = this.seekClock > 50 ? FRIENDS.find(id => id !== 'ayuan' && !this.progress.found.includes(id)) : undefined;
      return { ...make('obj.seek', hint ? this.r(hint).position : null, hint ? '？' : null, { count: this.progress.found.length }) };
    }
    if (phase === 'den') return make('obj.den', this.spot('den').position, storyText('place.den'));
    if (phase === 'calls') return this.playerCalls > 0 ? make('obj.home', this.spot('home_door').position, storyText('spot.home_door')) : make('obj.calls');
    return make('obj.done');
  }

  /** Notebook rows: every friend and whether they are out yet. */
  journal(): { id: string; district: string; title: string; color: string; status: 'locked' | 'available' | 'done' }[] {
    return FRIENDS.map(id => ({
      id, district: storyText(`place.${({ ayuan: 'yard', xiaopang: 'block', daqiang: 'shop', xiaobo: 'river', amin: 'yard', niuniu: 'shop' } as const)[id]}` as StoryKey),
      title: this.name(id), color: FRIEND_COLORS[id],
      status: this.progress.recruited.includes(id) ? 'done' as const : this.gang.size < FRIEND_NEEDS[id] ? 'locked' as const : 'available' as const,
    }));
  }

  /** Residents with something to do show a floating marker. */
  hasNews(id: NpcId): boolean {
    const phase = this.phase;
    if (phase === 'gather') {
      if ((FRIENDS as readonly string[]).includes(id)) return !this.progress.recruited.includes(id as FriendId) && !this.gang.has(id as FriendId);
      if (id === 'granny') return this.progress.has('xiaopang.hushed') && !this.progress.has('granny.hint') && !this.progress.recruited.includes('xiaopang');
    }
    if (phase === 'den') return id === 'ayuan';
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
      // xiaopang under his window
      if (!has('xiaopang') && near(spot('under_xiaopang'), 1.8)) {
        out.push(this.carrying === 'pole'
          ? { subject: storyText('spot.under_xiaopang'), action: storyText('prompt.knock'), position: spot('under_xiaopang'), radius: 1.8, run: () => this.knock() }
          : { subject: this.name('xiaopang'), action: storyText('prompt.shout'), position: spot('under_xiaopang'), radius: 1.8, run: () => this.callXiaopang() });
      }
      if (this.carrying === null && !has('xiaopang') && near(spot('pole'), 1.3)) {
        out.push({ subject: storyText('spot.pole'), action: storyText('prompt.take'), position: spot('pole'), radius: 1.3, run: () => this.takePole() });
      } else if (this.carrying === 'pole' && near(spot('pole'), 1.3)) {
        out.push({ subject: storyText('spot.pole'), action: storyText('prompt.drop'), position: spot('pole'), radius: 1.3, run: () => this.dropPole() });
      }
      if (!has('daqiang')) out.push({ subject: this.name('daqiang'), action: storyText(this.progress.has('daqiang.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('daqiang').position, radius: 2.2, run: () => this.callDaqiang() });
      if (!has('xiaobo')) {
        out.push(this.carrying === 'car'
          ? { subject: this.name('xiaobo'), action: storyText('prompt.give'), position: this.r('xiaobo').position, radius: 2.2, run: () => this.giveCar() }
          : { subject: this.name('xiaobo'), action: storyText(this.progress.has('xiaobo.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('xiaobo').position, radius: 2.2, run: () => this.callXiaobo() });
        if (this.carrying === null && !this.progress.has('car:found') && near(spot('car'), 1.3)) out.push({ subject: storyText('spot.car'), action: storyText('prompt.pick'), position: spot('car'), radius: 1.3, run: () => this.pickCar() });
      }
      if (!has('amin')) {
        out.push({ subject: this.name('amin'), action: storyText(this.progress.has('amin.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('amin').position, radius: 2.0, run: () => this.callAmin() });
        const enough = this.gang.size >= FRIEND_NEEDS.amin;
        if (this.progress.has('amin.asked')) out.push({ subject: storyText('spot.rope'), action: enough ? storyText('prompt.band') : storyText('prompt.needMore', { count: FRIEND_NEEDS.amin - this.gang.size }), position: spot('rope'), radius: 1.3, disabled: !enough, priority: enough ? 1.5 : 0, run: () => this.playBand() });
      }
      if (!has('niuniu')) {
        out.push({ subject: this.name('niuniu'), action: storyText(this.progress.has('niuniu.asked') ? 'prompt.talk' : 'prompt.shout'), position: this.r('niuniu').position, radius: 2.0, run: () => this.callNiuniu() });
        const enough = this.gang.size >= FRIEND_NEEDS.niuniu;
        if (this.progress.has('niuniu.asked')) out.push({ subject: storyText('spot.stack'), action: enough ? storyText('prompt.stack') : storyText('prompt.needMore', { count: FRIEND_NEEDS.niuniu - this.gang.size }), position: spot('stack'), radius: 1.4, disabled: !enough, priority: enough ? 1.5 : 0, run: () => this.stackUp() });
      }
      out.push(talk('granny', () => this.progress.has('xiaopang.hushed') && !has('xiaopang') ? (this.carrying === 'pole' ? 'granny.pole' : 'granny.hint') : 'granny.default', () => { if (this.progress.has('xiaopang.hushed')) this.progress.flag('granny.hint'); }));
    }
    if (phase === 'photo') out.push({ subject: storyText('spot.tree'), action: storyText('prompt.photo'), position: spot('tree'), radius: 2.0, run: () => this.groupPhoto() });
    if (phase === 'seek') {
      for (const id of FRIENDS) {
        if (id === 'ayuan' || this.progress.found.includes(id)) continue;
        out.push({ subject: '？', action: storyText('prompt.found'), position: this.r(id).position, radius: 1.5, run: () => this.found(id) });
      }
      out.push({ subject: this.name('ayuan'), action: storyText('prompt.found'), position: this.r('ayuan').position, radius: 1.6, run: () => this.say('ayuan', 'seek.ayuan.early') });
      out.push(talk('granny', 'granny.seek'));
      out.push(talk('chessA', 'chessA.seek'));
    }
    if (phase === 'den') out.push({ subject: this.name('ayuan'), action: storyText('prompt.found'), position: this.r('ayuan').position, radius: 1.8, run: () => this.den() });
    if (phase === 'calls' && this.playerCalls > 0) out.push({ subject: storyText('spot.home_door'), action: storyText('prompt.home'), position: spot('home_door'), radius: 1.5, run: () => this.goHome() });
    if (phase !== 'calls' && phase !== 'done') {
      out.push(talk('aunt', () => this.day > 0.8 ? 'aunt.evening' : 'aunt.default', () => this.buyPopsicle()));
      out.push(talk('chessB', 'chessB.default'));
      out.push(talk('repairman', 'repairman.default'));
      out.push(talk('gatekeeper', phase === 'seek' && !this.progress.found.includes('amin') ? 'gatekeeper.seek' : 'gatekeeper.default'));
      out.push(talk('knitter', 'knitter.default'));
      if (phase !== 'seek') out.push(talk('chessA', 'chessA.default'));
      out.push({ subject: storyText('spot.phone'), action: storyText('prompt.call'), position: spot('phone'), radius: 1.0, run: () => this.host.dialogue(() => storyText('spot.phone'), () => storyLines('phone.dial'), 'mid', () => {}) });
    }
    if (phase === 'calls' || phase === 'done') { out.push(talk('granny', 'granny.evening')); out.push(talk('knitter', 'knitter.evening')); }
    for (const id of TOWNSFOLK) out.push(talk(id, () => (this.day > 0.72 && hasStoryKey(`${id}.evening`) ? `${id}.evening` : `${id}.default`) as StoryKey, () => this.progress.flag(`met.${id}`)));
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
    const ayuan = this.r('ayuan'), mom = this.r('mom');
    mom.place(this.world.anchors.npcs.mom, 'home'); mom.appear(true);
    // open on Ayuan in the yard, calling up at your window
    this.host.shot('intro', ayuan.position, this.spot('home_door').position.clone().sub(ayuan.position));
    ayuan.perform('shout', 2.4);
    this.host.sound.shout('child', ayuan.position);
    this.host.bubble(() => storyText('intro.call'), this.head(ayuan), 3, 'shout', 'ayuan-intro');
    this.after(2.8, () => {
      mom.perform('talk', 2.5);
      this.host.sound.shout('high', mom.position);
      this.host.bubble(() => storyText('intro.mom'), this.head(mom), 3.4, 'call', 'mom-intro');
    });
    this.after(5.6, () => this.host.shot(null));
    this.after(6.0, () => {
      this.busy = false;
      this.say('ayuan', 'ayuan.intro', () => {
        this.progress.flag('intro');
        this.recruit('ayuan');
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
        this.host.bubble(() => storyText('photo.gather').split('|')[0], this.head(this.r('ayuan')), 3, 'shout', 'all-here');
        this.host.sound.cue('chime');
      });
    }
  }

  // --------------------------------------------------------------- xiaopang

  private callXiaopang(): void {
    this.shoutAt(this.name('xiaopang'));
    const nana = this.r('nana');
    this.busy = true;
    this.after(1.3, () => {
      nana.appear(false); nana.place(this.world.anchors.npcs.nana, 'home');
      nana.perform('work', 3);
      this.host.sound.cue('pop', nana.position);
      if (this.progress.has('xiaopang.hushed')) {
        this.host.bubble(() => storyText('nana.again'), this.head(nana), 2.6, 'call', 'nana');
        this.after(2.8, () => { nana.vanish(); this.busy = false; });
        return;
      }
      this.busy = false;
      this.say('nana', 'nana.hush', () => {
        this.progress.flag('xiaopang.hushed');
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
    const at = this.spot('under_xiaopang').position;
    for (let i = 0; i < 3; i++) this.after(0.25 + i * 0.35, () => this.host.sound.cue('tap', at));
    const xiaopang = this.r('xiaopang');
    this.after(1.6, () => {
      this.world.event('xiaopang:awake', false);
      this.progress.flag('xiaopang.awake');
      xiaopang.perform('wave', 1.5);
      this.busy = false;
      this.say('xiaopang', 'xiaopang.awake', () => {
        this.dropPole();
        xiaopang.vanish();
        this.busy = true;
        this.after(2.4, () => {
          this.busy = false;
          this.recruit('xiaopang', this.spot('block_door'));
          this.host.bubble(() => storyText('xiaopang.join'), this.head(xiaopang), 3, 'say');
        });
      });
    });
  }

  // ---------------------------------------------------------------- daqiang

  private callDaqiang(): void {
    const first = !this.progress.has('daqiang.asked');
    if (first) this.shoutAt(this.name('daqiang'));
    this.after(first ? 1.2 : 0, () => this.say('daqiang', first ? 'daqiang.challenge' : 'daqiang.again', () => {
      this.progress.flag('daqiang.asked');
      this.playCards();
    }));
  }

  private playCards(): void {
    const daqiang = this.r('daqiang');
    const me = this.host.playerPose().position;
    this.host.shot('cards', daqiang.position, me.clone().sub(daqiang.position));
    const cards = this.host.cards(daqiang.position.clone().lerp(me, 0.5));
    daqiang.perform('hide', 999);
    const game = new CardsGame(this.host.minigameRoot, {
      slap: (_mine, flipped) => {
        this.host.playerGesture('slap', 0.7);
        this.host.sound.cue('slap');
        this.after(0.25, () => { if (flipped) { cards?.flip(); this.host.sound.cue('flip'); } else cards?.shake(); });
        daqiang.perform(flipped ? 'shrug' : 'cheer', 1.0);
        this.after(1.1, () => daqiang.perform('hide', 999));
      },
      say: text => this.host.bubble(() => text, this.head(daqiang), 2.2, 'say', 'daqiang-say'),
      round: () => cards?.reset(),
      finish: score => {
        this.progress.score('cards', score.him === 0 ? 20 : 21);
        this.after(1.0, () => {
          this.host.cards(null);
          daqiang.perform('none', 0.1);
          this.host.minigame(null);
          this.host.shot(null);
          this.say('daqiang', 'daqiang.win', () => this.recruit('daqiang'));
        });
      },
    });
    this.host.minigame(game);
  }

  // ----------------------------------------------------------------- xiaobo

  private callXiaobo(): void {
    const first = !this.progress.has('xiaobo.asked');
    if (first) this.shoutAt(this.name('xiaobo'));
    this.after(first ? 1.2 : 0, () => this.say('xiaobo', first ? 'xiaobo.lost' : 'xiaobo.waiting', () => this.progress.flag('xiaobo.asked')));
  }

  private pickCar(): void {
    this.carrying = 'car';
    this.host.setCarrying('car');
    this.progress.flag('car:found');
    this.world.event('car:found', false);
    this.host.sound.cue('pop');
    this.host.notice(() => storyText('notice.car'), 3.5);
    this.onChange();
  }

  private giveCar(): void {
    setHolding(this.r('xiaobo'), true);
    this.say('xiaobo', 'xiaobo.thanks', () => {
      this.carrying = null;
      this.host.setCarrying(null);
      this.recruit('xiaobo');
    });
  }

  // ------------------------------------------------------------------- amin

  private callAmin(): void {
    const first = !this.progress.has('amin.asked');
    if (first) this.shoutAt(this.name('amin'));
    const key: StoryKey = this.gang.size >= FRIEND_NEEDS.amin ? 'amin.ready' : 'amin.need';
    this.after(first ? 1.2 : 0, () => this.say('amin', key, () => this.progress.flag('amin.asked')));
  }

  /** Two friends hold the rubber band between the trees; you and Amin skip. */
  private playBand(): void {
    this.busy = true;
    const amin = this.r('amin');
    const holders = this.gang.residents().slice(0, 2);
    const rope = this.spot('rope');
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
      this.world.event('rope:1', true);
      const me = at(-0.3);
      this.host.movePlayer({ position: me, normal: me.clone().normalize(), forward: rope.forward.clone().negate() });
      const her = at(0.3);
      amin.place({ position: her, normal: her.clone().normalize(), forward: rope.forward.clone().negate() }, 'pose');
      this.host.shot('rope', center.clone(), rope.forward.clone().negate());
    });
    this.after(0.9, () => {
      const game = new BandGame(this.host.minigameRoot, {
        tick: () => this.host.sound.cue('tick'),
        beat: hit => {
          this.host.sound.cue(hit ? 'boing' : 'miss');
          if (hit) { this.host.playerGesture('hop', 0.45); amin.perform('hop', 0.45); }
        },
        level: (level, passed) => {
          this.host.sound.cue(passed ? 'chime' : 'miss');
          if (passed && level < 3) this.world.event(`rope:${level + 1}` as 'rope:2', false);
        },
        finish: level => {
          this.progress.score('band', level);
          this.after(0.8, () => {
            this.host.minigame(null);
            for (const resident of holders) resident.perform('none', 0.1);
            this.world.event('rope:down', true);
            this.gang.active = true;
            this.host.shot(null);
            this.busy = false;
            this.say('amin', 'amin.win', () => this.recruit('amin'));
          });
        },
      });
      this.host.minigame(game);
    });
  }

  // ----------------------------------------------------------------- niuniu

  private callNiuniu(): void {
    const first = !this.progress.has('niuniu.asked');
    if (first) this.shoutAt(this.name('niuniu'));
    const key: StoryKey = first ? 'niuniu.cry' : this.gang.size >= FRIEND_NEEDS.niuniu ? 'niuniu.ready' : 'niuniu.need';
    this.after(first ? 1.2 : 0, () => this.say('niuniu', key, () => this.progress.flag('niuniu.asked')));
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
      this.host.sound.cue('pop', this.spot('shuttle').position);
      this.world.event('shuttle:down', false);
      this.host.notice(() => storyText('notice.shuttle'), 3);
    });
    this.after(3.8, () => {
      for (const resident of [a, b, top]) resident.perform('none', 0.1);
      this.gang.active = true;
      this.host.shot(null);
      this.busy = false;
      setHolding(this.r('niuniu'), true);
      this.say('niuniu', 'niuniu.thanks', () => this.recruit('niuniu'));
    });
  }

  // -------------------------------------------------------------- shopping

  private buyPopsicle(): void {
    if (this.carrying !== null || this.day > 0.8) return;
    this.carrying = 'popsicle';
    this.host.setCarrying('popsicle');
    this.host.sound.cue('buy');
    this.host.notice(() => storyText('notice.popsicle'), 2.5);
    this.after(40, () => { if (this.carrying === 'popsicle') { this.carrying = null; this.host.setCarrying(null); } });
  }

  // ------------------------------------------------------ group photo + count

  private groupPhoto(): void {
    this.busy = true;
    const tree = this.spot('tree');
    const side = new Vector3().crossVectors(tree.normal, tree.forward).normalize();
    const order: FriendId[] = ['niuniu', 'xiaopang', 'ayuan', 'amin', 'daqiang', 'xiaobo'];
    const front = tree.forward.clone().negate();
    this.host.fade(0.6, () => {
      this.gang.active = false;
      if (this.carrying) { if (this.carrying === 'pole') this.world.event('pole:returned', true); this.carrying = null; this.host.setCarrying(null); }
      const center = tree.position.clone().addScaledVector(front, 0.7);
      const slots = [-1.5, -1.0, -0.5, 0.5, 1.0, 1.5];
      order.forEach((id, i) => {
        const at = center.clone().addScaledVector(side, slots[i]).addScaledVector(front, Math.abs(slots[i]) * 0.12);
        this.r(id).place({ position: at, normal: at.clone().normalize(), forward: front.clone() }, 'pose');
      });
      this.host.movePlayer({ position: center.clone(), normal: center.clone().normalize(), forward: front.clone() });
      this.host.shot('photo', center.clone().addScaledVector(tree.normal, 0.65), front.clone());
    });
    this.after(1.0, () => this.say('ayuan', 'photo.gather', () => {
      const ayuan = this.r('ayuan');
      this.host.bubble(() => storyText('photo.cheese'), this.head(ayuan), 3.0, 'shout');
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
      this.after(4.6, () => this.say('ayuan', 'photo.after', () => this.count()));
    }));
  }

  private count(): void {
    const tree = this.spot('tree');
    this.host.fade(0.5, () => {
      // face the trunk, hands over the eyes
      const at = tree.position.clone().addScaledVector(tree.forward, -0.15);
      this.host.movePlayer({ position: at, normal: at.clone().normalize(), forward: tree.forward.clone() });
      this.host.shot('tree', at.clone().addScaledVector(tree.normal, 0.8), tree.forward.clone());
    });
    this.after(0.7, () => {
      this.host.playerGesture('cover', 30);
      const game = new CountGame(this.host.minigameRoot, {
        count: n => {
          this.host.sound.cue('tick');
          if (n === 3) this.hideEveryone();
        },
        finish: () => {
          this.host.minigame(null);
          this.host.playerGesture('none', 0.1);
          this.host.sound.shout('child');
          this.host.bubble(() => storyText('count.ready'), this.playerHead(), 2.2, 'shout');
          this.after(1.8, () => {
            for (const id of ['xiaopang', 'amin'] as FriendId[]) this.host.bubble(() => storyText('count.voices'), this.head(this.r(id)), 2, 'call');
            this.host.sound.shout('high');
          });
          this.progress.flag('counted');
          this.world.event('seek:start', false);
          this.gang.active = true;
          this.host.shot(null);
          this.busy = false;
          this.seekClock = 0;
          this.onChange();
        },
      });
      this.host.minigame(game);
    });
  }

  private hideEveryone(): void {
    for (const id of FRIENDS) {
      const resident = this.gang.leave(id) ?? this.r(id);
      if (id === 'ayuan') resident.place(this.spot('den'), 'hidden');
      else resident.place(this.spot(HIDE_SPOT[id]), 'hidden');
    }
    this.host.sound.setGang(0);
  }

  // ----------------------------------------------------------- hide and seek

  private found(id: FriendId): void {
    const resident = this.r(id);
    this.progress.find(id);
    resident.mode = 'home';
    resident.perform('cheer', 1.4);
    this.host.sound.cue('found', resident.position);
    this.host.bubble(() => storyText(`seek.found.${id}` as StoryKey), this.head(resident), 3, 'say');
    this.host.notice(() => storyText('notice.found', { name: this.name(id), count: this.progress.found.length, total: 5 }), 3);
    this.after(1.0, () => { this.gang.join(id, resident); this.host.sound.setGang(this.gang.size); });
    if (this.progress.found.length === 5) this.progress.score('seekSeconds', Math.round(this.seekClock));
    this.seekClock = 0;
    this.onChange();
  }

  // ------------------------------------------------------------------ the den

  private den(): void {
    const ayuan = this.r('ayuan');
    ayuan.mode = 'home';
    ayuan.perform('none', 0.1);
    this.say('ayuan', 'ayuan.den', () => {
      this.progress.flag('den');
      this.host.notice(() => storyText('notice.note'), 4);
      this.host.sound.cue('paper');
      this.gang.join('ayuan', ayuan);
      this.host.sound.setGang(this.gang.size);
      this.callIndex = 0;
      this.callTimer = 6;
      this.onChange();
    });
  }

  // --------------------------------------------------------- evening calls

  private callHome(id: FriendId): void {
    const resident = this.r(id);
    const door = this.world.anchors.paths[`home_${id}`]?.[0] ?? this.spot('block_door').position;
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
      this.after(4.5, () => { if (resident.present) resident.vanish(); if (id !== 'ayuan') this.world.setHomeLight(id, true); });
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
    this.r('mom').vanish();
    this.onChange();
    this.host.ending();
  }

  /** Lines of the end-of-day essay, from what actually happened. */
  essay(): string[] {
    const p = this.progress;
    const first = p.recruited[1] ?? 'xiaopang', last = p.recruited[p.recruited.length - 1] ?? 'niuniu';
    const lines: string[] = [storyText('essay.open'), storyText('essay.move')];
    lines.push(storyText('essay.order', { first: this.name(first), last: this.name(last) }));
    const middle: string[] = [storyText('essay.xiaopang')];
    middle.push(storyText(p.scores.cards === 20 ? 'essay.cards.20' : 'essay.cards.21'));
    middle.push(storyText('essay.xiaobo'));
    middle.push(storyText((p.scores.band ?? 2) >= 3 ? 'essay.band.3' : 'essay.band.2'));
    middle.push(storyText('essay.niuniu'));
    // keep the order the player did things in, roughly
    const order = p.recruited.filter(id => id !== 'ayuan');
    const byFriend: Partial<Record<FriendId, string>> = { xiaopang: middle[0], daqiang: middle[1], xiaobo: middle[2], amin: middle[3], niuniu: middle[4] };
    const gap = getLanguage() === 'zh' ? '' : ' ';
    lines.push(order.map(id => byFriend[id]).filter(Boolean).join(gap));
    // up to two things you happened on while wandering
    const wandered = ESSAY_WANDER.filter(([id]) => p.has(`met.${id}`)).slice(0, 2).map(([, key]) => storyText(key));
    if (wandered.length) lines.push(wandered.join(gap));
    if (p.scores.firstFound) lines.push(storyText('essay.seek', { first: this.name(p.scores.firstFound) }));
    lines.push(storyText('essay.ayuan'), storyText('essay.close'));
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
    if (phase === 'seek') {
      this.seekClock += dt;
      this.giggleTimer -= dt;
      if (this.giggleTimer <= 0 && !this.busy) {
        this.giggleTimer = 5 + Math.random() * 4;
        // the nearest hidden friend giggles; louder when you are close
        let best: Resident | null = null, distance = Infinity;
        for (const id of FRIENDS) {
          if (id === 'ayuan' || this.progress.found.includes(id)) continue;
          const d = this.r(id).position.distanceTo(playerPosition);
          if (d < distance) { distance = d; best = this.r(id); }
        }
        if (best && distance < 9) {
          this.host.sound.cue('giggle', best.position);
          if (distance < 5) this.host.bubble(() => storyText('seek.giggle'), this.head(best!), 1.5, 'whisper');
        }
      }
    }
    // street calls: the knife grinder, popcorn, melons, ice pops, the junk man, mothers at dusk
    this.soundscape.update(dt, playerPosition, this.day, this.busy);
    // first time the gang passes a place, someone has something to say about it
    this.banterClock -= dt;
    if (this.banterClock <= 0 && !this.busy && this.gang.size > 0 && (phase === 'gather' || phase === 'photo' || phase === 'seek' || phase === 'den')) {
      this.banterClock = 1.5;
      const places: { key: string; at: Vector3; who: FriendId[] }[] = [
        { key: 'school', at: this.world.anchors.npcs.gatekeeper.position, who: ['xiaobo', 'amin', 'ayuan'] },
        { key: 'river', at: this.spot('car').position, who: ['xiaobo', 'niuniu', 'xiaopang'] },
        { key: 'shop', at: this.world.anchors.spots.popsicle.position, who: ['xiaopang', 'niuniu', 'ayuan'] },
        { key: 'boiler', at: this.spot('hide_daqiang').position, who: ['daqiang', 'xiaopang', 'ayuan'] },
        { key: 'den', at: this.spot('den').position, who: ['ayuan', 'daqiang'] },
        { key: 'rail', at: this.world.anchors.paths.train?.[0] ?? this.spot('den').position, who: ['daqiang', 'xiaobo', 'ayuan'] },
        { key: 'factory', at: this.world.anchors.npcs.guard.position, who: ['daqiang', 'ayuan', 'xiaopang'] },
        { key: 'cinema', at: this.world.anchors.npcs.projectionist.position, who: ['amin', 'niuniu', 'xiaopang'] },
        { key: 'street', at: this.world.anchors.npcs.popcorn.position, who: ['niuniu', 'xiaopang', 'amin'] },
        { key: 'hutong', at: this.world.anchors.npcs.birdman.position, who: ['xiaobo', 'amin', 'ayuan'] },
        { key: 'fields', at: this.world.anchors.npcs.farmer.position, who: ['ayuan', 'daqiang', 'xiaobo'] },
      ];
      for (const place of places) {
        if (this.banterSeen.has(place.key) || place.at.distanceTo(playerPosition) > (place.key === 'rail' ? 3.5 : 4.5)) continue;
        const speaker = place.who.find(id => this.gang.has(id));
        if (!speaker) continue;
        this.banterSeen.add(place.key);
        const resident = this.r(speaker);
        this.host.bubble(() => storyText(`place.banter.${place.key}` as StoryKey), this.head(resident), 4.2, 'say', 'banter');
        this.ayuanGangLine = Math.max(this.ayuanGangLine, 20);
        break;
      }
    }
    if (phase === 'gather' && this.gang.has('ayuan') && !this.busy) {
      this.ayuanGangLine -= dt;
      if (this.ayuanGangLine <= 0) {
        this.ayuanGangLine = 55 + Math.random() * 30;
        if (this.clock > 30) {
          const keys: StoryKey[] = ['ayuan.gang.2', 'ayuan.gang.3', 'xiaopang.gang', 'daqiang.gang', 'xiaobo.gang', 'niuniu.gang', 'amin.gang'];
          const speakers: FriendId[] = ['ayuan', 'ayuan', 'xiaopang', 'daqiang', 'xiaobo', 'niuniu', 'amin'];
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
