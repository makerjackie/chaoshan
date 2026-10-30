import { chipElement, splitTeochew, type TeochewWord } from './ui/teochew';
import { FOOD_WORDS, hasWordRecording, playWord } from './audio/words';

import { renderBadges, renderCards, type BookBadge, type BookItem } from './ui/book';
import { book } from './chapter/collection';
export interface Handbook { foods: BookItem[]; things: BookItem[]; badges: BookBadge[]; words: TeochewWord[] }
type BookTab = 'notes' | 'foods' | 'things' | 'badges';
const BOOK_TABS: { id: BookTab; key: 'tabHandbook' | 'tabFoods' | 'tabThings' | 'tabBadges' }[] = [
  { id: 'notes', key: 'tabHandbook' }, { id: 'foods', key: 'tabFoods' }, { id: 'things', key: 'tabThings' }, { id: 'badges', key: 'tabBadges' },
];
import { FRIENDS } from './chapter/data';
import type { StoryKey } from './chapter/script';
import { storyText } from './chapter/text';
import { DEFAULT_WARDROBE, WARDROBE_CATEGORIES, WARDROBE_OPTIONS, type WardrobeCategory, type WardrobeState } from './character/outfit';
import { getLanguage, LANGUAGE_OPTIONS, languageTag, setLanguage, subscribeLanguage, type Language } from './i18n';
import { resolveCopy, uiCopy, WARDROBE_NAMES, type CopyResolver, type UICopyKey } from './ui-copy';
import { composePrint, decodePhoto, savePostcard, type PostcardMeta } from './ui/postcard';
import { interfaceMarkup } from './ui/template';
import { OverviewLayer } from './ui/overview';

export type { PostcardMeta } from './ui/postcard';
export { snapshotCanvas } from './ui/postcard';

export interface GameInput {
  x: number;
  y: number;
  sprint: boolean;
  /** Always false: kids here run and shout, they don't jump. Kept for the Player API. */
  jump: boolean;
  /** One-frame pulse (Space / touch button). The game loop consumes and resets it. */
  shout: boolean;
}

export type JournalStatus = 'locked' | 'available' | 'done';
export interface JournalEntry { id: string; district: string; title: string; color: string; status: JournalStatus }
export interface PromptState { subject: string; action: string }
export interface GangChip { id: string; name: string; color: string; initial: string }
export interface ChapterEndHandlers { onPostcard(): void; onContinue(): void; onRestart(): void; onSaveEssay(): void; onSavePhoto(): void;
  /** The player's own line for the foot of the letter changed: recompose the letter. */
  onPostscript?(text: string): HTMLCanvasElement | void }
/** A running mini-game takes over E / Space / taps and freezes movement. */
export interface MinigameInput { press(): void }

type PsWho = 'ama' | 'agong' | 'abo' | 'aba' | 'self';
const PS_WHO: PsWho[] = ['ama', 'agong', 'abo', 'aba', 'self'];

type ModalName = 'help' | 'journal' | 'settings' | 'reset' | 'credits' | 'chapter' | 'postcard' | 'wardrobe';
/** Topmost first; Escape and Tab trapping walk this list. */
const MODAL_ORDER: ModalName[] = ['credits', 'reset', 'postcard', 'chapter', 'settings', 'journal', 'help', 'wardrobe'];

/** The wardrobe's link to the game: current look, live changes, turning the view. */
export interface WardrobeHandlers {
  open(): WardrobeState;
  change(state: WardrobeState): void;
  close(): void;
  turn(dx: number): void;
}

const PREFERENCE_KEY = 'chaoshan:ui:v1';
const SHORT_LABELS: Record<Language, string> = { zh: '中文', en: 'EN' };

interface Preferences { sound: boolean; guides: boolean }
function loadPreferences(): Preferences {
  const defaults = { sound: true, guides: true };
  try {
    const value = JSON.parse(localStorage.getItem(PREFERENCE_KEY) ?? 'null');
    if (value && typeof value === 'object') return { sound: value.sound !== false, guides: value.guides !== false };
  } catch { /* storage may be blocked; defaults still work */ }
  return defaults;
}
function savePreferences(preferences: Preferences): void {
  try { localStorage.setItem(PREFERENCE_KEY, JSON.stringify(preferences)); } catch { /* session-only */ }
}

export class GameUI {
  readonly input: GameInput = { x: 0, y: 0, sprint: false, jump: false, shout: false };
  onStart: () => void = () => {};
  onInteract: () => void = () => {};
  onRestart: () => void = () => {};
  onSound: (enabled: boolean) => void = () => {};
  /** F key and the camera button. */
  onPhoto: () => void = () => {};
  onRecord: () => void = () => {};
  onDialogueClose: (canceled: boolean) => void = () => {};
  onDialogueLine: (line: string, index: number) => void = () => {};
  wardrobe: WardrobeHandlers | null = null;
  private look: WardrobeState = { ...DEFAULT_WARDROBE };
  /** M / Tab / the globe button ('toggle'), Esc or the close button ('close'). */
  onOverview: (want: 'toggle' | 'close') => void = () => {};
  /** The planet overview's paper layer (tags, title strip). */
  readonly overview: OverviewLayer;

  private readonly layer: HTMLDivElement;
  private readonly modals: Record<ModalName, HTMLElement>;
  private readonly intro: HTMLElement;
  private readonly hud: HTMLElement;
  private readonly loadText: HTMLElement;
  private readonly startButton: HTMLButtonElement;
  private readonly startLabel: HTMLElement;
  private readonly objectiveText: HTMLElement;
  private readonly objectiveDetail: HTMLElement;
  private readonly objectiveIcon: HTMLElement;
  private readonly compass: HTMLElement;
  private readonly compassDial: HTMLElement;
  private readonly compassLabel: HTMLElement;
  private readonly interaction: HTMLElement;
  private readonly promptSubject: HTMLElement;
  private readonly promptAction: HTMLElement;
  private readonly gangStrip: HTMLElement;
  readonly bubbleLayer: HTMLElement;
  readonly minigameRoot: HTMLElement;
  private readonly flashLayer: HTMLElement;
  private readonly essayPreview: HTMLElement;
  private readonly dialogue: HTMLElement;
  private readonly dialogueName: HTMLElement;
  private readonly dialogueText: HTMLElement;
  private readonly dialogueTeo: HTMLElement;
  private readonly dialogueStep: HTMLElement;
  private readonly dialogueAction: HTMLButtonElement;
  private readonly joystick: HTMLElement;
  private readonly joystickKnob: HTMLElement;
  private readonly touchInteract: HTMLButtonElement;
  private readonly photoButton: HTMLButtonElement;
  private readonly error: HTMLElement;
  private readonly notice: HTMLElement;
  private readonly caption: HTMLElement;
  private readonly loadingProgress: HTMLElement;
  private readonly savedProgress: HTMLElement;
  private readonly newJourneyButton: HTMLButtonElement;
  private readonly journalList: HTMLElement;
  private readonly journalCount: HTMLElement;
  private readonly journalNote: HTMLElement;
  private readonly soundSwitch: HTMLButtonElement;
  private readonly guidesSwitch: HTMLButtonElement;
  private readonly postcardPreview: HTMLElement;
  private readonly postcardSave: HTMLButtonElement;
  private readonly keys = new Set<string>();
  private preferences = loadPreferences();
  private started = false;
  private ready = false;
  private handbook: Handbook | null = null;
  private bookTab: BookTab = 'notes';
  private bookPick: Partial<Record<BookTab, string>> = {};
  private bookSignature = '';
  private unseenKeys: string[] = [];
  private readonly bookTabs: HTMLElement;
  private readonly unseenBadge: HTMLElement;
  /** Entries (`food:id`, `thing:id`, `badge:id`) the player has now looked at in the book. */
  onBookSeen: (keys: string[]) => void = () => {};
  private currentDialogue: { lines: string[]; index: number; action: string; onFinish: () => void; onCancel: () => void; characters: string[]; lineStarted: number; revealed: boolean } | null = null;
  private transitioning = false;
  private hasSavedProgress = false;
  private savedCompletedCount = 0;
  private noticeUntil = 0;
  private captionUntil = 0;
  private fatalError = false;
  private persistenceAvailable = true;
  private loadingCopy: CopyResolver = () => uiCopy('waking');
  private noticeCopy: CopyResolver = '';
  private captionCopy: CopyResolver = '';
  private errorCopy: CopyResolver = '';
  private journalEntries: JournalEntry[] = [];
  private prompt: PromptState | null = null;
  private promptKey = '';
  private gangKey = '';
  private minigame: MinigameInput | null = null;
  private destinationKey = '';
  private chapterHandlers: ChapterEndHandlers | null = null;
  private resetFromChapter = false;
  private returnFocus: HTMLElement | null = null;
  private postcardCanvas: HTMLCanvasElement | null = null;
  private postcardToken = 0;
  private postcardFromChapter = false;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private joystickPointer: number | null = null;
  private joystickInput = { x: 0, y: 0 };
  private overviewOpen = false;

  constructor(root: HTMLElement) {
    this.layer = document.createElement('div');
    this.layer.className = 'game-ui';
    this.layer.innerHTML = interfaceMarkup();
    root.append(this.layer);
    const element = <T extends HTMLElement | SVGElement>(selector: string): T => this.layer.querySelector<T>(selector)!;
    this.modals = {
      help: element('.help-overlay'), journal: element('.journal-overlay'), settings: element('.settings-overlay'), reset: element('.reset-overlay'),
      credits: element('.credits-overlay'), chapter: element('.chapter-overlay'), postcard: element('.postcard-overlay'),
      wardrobe: element('.wardrobe-overlay'),
    };
    this.intro = element('.intro-screen');
    this.hud = element('.hud');
    this.loadText = element('.loading-copy');
    this.startButton = element('.begin-button');
    this.startLabel = element('.begin-label');
    this.objectiveText = element('.objective-title');
    this.objectiveDetail = element('.objective-detail');
    this.objectiveIcon = element('.objective-icon');
    this.compass = element('.compass');
    this.compassDial = element('.compass-dial');
    this.compassLabel = element('.compass-label');
    this.interaction = element('.interaction-prompt');
    this.promptSubject = element('.prompt-subject');
    this.promptAction = element('.prompt-action');
    this.gangStrip = element('.gang-strip');
    this.bubbleLayer = element('.bubbles');
    this.minigameRoot = element('.minigame');
    this.flashLayer = element('.photo-flash');
    this.essayPreview = element('.essay-preview');
    this.dialogue = element('.dialogue-overlay');
    this.dialogueName = element('.dialogue-name');
    this.dialogueText = element('.dialogue-text');
    this.dialogueTeo = element('.dialogue-teo');
    this.dialogueStep = element('.dialogue-step');
    this.dialogueAction = element('.dialogue-action');
    this.joystick = element('.joystick');
    this.joystickKnob = element('.joystick-knob');
    this.touchInteract = element('.touch-interact');
    this.photoButton = element('.photo-button');
    this.error = element('.error-paper');
    this.notice = element('.notice-paper');
    this.caption = element('.caption');
    this.loadingProgress = element('.load-progress');
    this.savedProgress = element('.saved-progress');
    this.newJourneyButton = element('.new-journey-button');
    this.journalList = element('.journal-list');
    this.journalCount = element('.journal-count');
    this.journalNote = element('.journal-note');
    this.bookTabs = element('.book-tabs');
    this.unseenBadge = element('.unseen-badge');
    this.soundSwitch = element('.sound-switch');
    this.guidesSwitch = element('.guides-switch');
    this.postcardPreview = element('.postcard-preview');
    this.postcardSave = element('.postcard-save');
    this.overview = new OverviewLayer(this.layer);
    this.overview.onClose = () => this.onOverview('close');

    this.buildLanguagePickers();
    this.refreshLanguage();
    subscribeLanguage(() => this.refreshLanguage());
    this.wireControls();
    this.wireKeyboard();
    this.wireJoystick();
  }

  get dialogueOpen(): boolean { return this.currentDialogue !== null; }
  get dialogueSpeaking(): boolean { return this.currentDialogue !== null && !this.currentDialogue.revealed; }
  get guideEnabled(): boolean { return this.preferences.guides; }
  get soundEnabled(): boolean { return this.preferences.sound; }
  /** A settings/help/notebook window is open (mini-games pause under it). */
  get menuOpen(): boolean { return this.modalOpen; }
  private get modalOpen(): boolean { return MODAL_ORDER.some(name => !this.modals[name].hidden); }

  get blocked(): boolean {
    return this.fatalError || !this.started || this.transitioning || this.dialogueOpen || this.modalOpen || this.minigame !== null || this.overviewOpen;
  }


  /** The planet overview is showing: the game below is frozen like under a window. */
  get inOverview(): boolean { return this.overviewOpen; }
  setOverview(open: boolean): void {
    if (open === this.overviewOpen) return;
    this.overviewOpen = open;
    this.layer.classList.toggle('has-overview', open);
    if (open) this.overview.show(); else this.overview.hide();
    this.clearInput();
    this.syncPrompt();
    if (!open) (document.activeElement as HTMLElement | null)?.blur?.();
  }
  /** Grey the globe button while the overview cannot open (it still explains why when pressed). */
  setOverviewAvailable(available: boolean): void {
    if (available === this.overviewAvailable) return;
    this.overviewAvailable = available;
    this.layer.querySelector('.planet-button')!.classList.toggle('unavailable', !available);
  }
  private overviewAvailable = true;

  /** Hand E / Space / taps to a mini-game (or give them back with null). */
  setMinigame(input: MinigameInput | null): void {
    this.minigame = input;
    this.minigameRoot.hidden = !input;
    this.layer.classList.toggle('has-minigame', !!input);
    this.clearInput();
    this.syncPrompt();
  }

  /** The time of day on a little paper tag: 0 = 14:30 … 1 = 19:30. */
  setClock(day: number): void {
    // parade day: 9 in the morning (day 0) … about 9 at night (day 1)
    const minutes = Math.round((9 + Math.min(1, Math.max(0, day)) * 12) * 60 / 10) * 10;
    if (minutes === this.clockMinutes) return;
    this.clockMinutes = minutes;
    const h = Math.floor(minutes / 60), m = minutes % 60;
    const text = this.layer.querySelector<HTMLElement>('.clock-text')!;
    const zh = document.documentElement.lang.startsWith('zh');
    const part = h < 12 ? (zh ? '上午' : 'am') : h < 18 ? (zh ? '下午' : 'pm') : (zh ? '晚上' : 'pm');
    const hour = h > 12 ? h - 12 : h;
    text.textContent = zh ? `${part} ${hour}:${String(m).padStart(2, '0')}` : `${hour}:${String(m).padStart(2, '0')} ${part}`;
    this.layer.querySelector<HTMLElement>('.clock-tag')!.style.setProperty('--sun', String(Math.min(1, Math.max(0, day))));
  }
  private clockMinutes = -1;

  /** White camera flash over everything. */
  flash(): void {
    this.flashLayer.hidden = false;
    this.flashLayer.classList.remove('shown'); void this.flashLayer.offsetWidth; this.flashLayer.classList.add('shown');
    setTimeout(() => { this.flashLayer.hidden = true; }, 900);
  }

  /** The friends tagging along, as little colored chips (the gang). */
  setGang(chips: GangChip[]): void {
    const key = chips.map(chip => chip.id + chip.name).join('|');
    if (key === this.gangKey) return;
    const added = chips.length > this.gangKey.split('|').filter(Boolean).length && this.gangKey !== '';
    this.gangKey = key;
    this.gangStrip.replaceChildren(...chips.map((chip, index) => {
      const item = document.createElement('span');
      item.className = 'gang-chip';
      item.style.setProperty('--friend', chip.color);
      item.title = chip.name;
      item.textContent = chip.initial;
      if (added && index === chips.length - 1) item.classList.add('new');
      return item;
    }));
    this.gangStrip.hidden = chips.length === 0;
  }

  /* ---------------------------------------------------------------- title */

  setLoading(message: CopyResolver, ready = false): void {
    this.loadingCopy = message;
    this.ready = ready;
    this.loadText.textContent = resolveCopy(message);
    const firstLoad = document.querySelector<HTMLElement>('#first-load');
    if (firstLoad) {
      firstLoad.querySelector<HTMLElement>('.load-message')!.textContent = resolveCopy(message);
      if (ready) { firstLoad.classList.add('done'); setTimeout(() => firstLoad.remove(), 900); }
    }
    this.startButton.disabled = !ready;
    this.refreshStartLabel();
    this.newJourneyButton.disabled = !ready;
    this.intro.classList.toggle('ready', ready);
  }

  setLoadingProgress(percent: number | null, detail?: CopyResolver): void {
    if (detail !== undefined) {
      this.loadingCopy = detail;
      this.loadText.textContent = resolveCopy(detail);
      const message = document.querySelector<HTMLElement>('#first-load .load-message');
      if (message) message.textContent = resolveCopy(detail);
    }
    this.loadingProgress.classList.toggle('indeterminate', percent === null);
    if (percent === null) { this.loadingProgress.removeAttribute('aria-valuenow'); return; }
    const value = Math.min(100, Math.max(0, Math.round(percent)));
    const firstLoad = document.querySelector<HTMLElement>('#first-load');
    if (firstLoad) { firstLoad.style.setProperty('--first-progress', `${value}%`); firstLoad.querySelector<HTMLElement>('.load-percent')!.textContent = `${value}%`; }
    this.loadingProgress.setAttribute('aria-valuenow', String(value));
    this.loadingProgress.style.setProperty('--progress', `${value}%`);
  }

  setSavedProgress(hasProgress: boolean, completedCount = 0): void {
    this.hasSavedProgress = hasProgress;
    this.savedCompletedCount = completedCount;
    this.savedProgress.hidden = !hasProgress;
    this.savedProgress.textContent = hasProgress
      ? `${uiCopy(this.persistenceAvailable ? 'saved' : 'pageProgress')} · ${uiCopy('friendsCalled', { count: completedCount, total: FRIENDS.length })}` : '';
    this.newJourneyButton.hidden = !hasProgress;
    this.refreshStartLabel();
  }

  setPersistenceStatus(available: boolean): void {
    this.persistenceAvailable = available;
    this.journalNote.textContent = uiCopy(available ? 'journalNote' : 'journalUnavailable');
    this.setSavedProgress(this.hasSavedProgress, this.savedCompletedCount);
  }

  setStarted(): void {
    this.started = true;
    this.intro.hidden = true;
    this.hud.hidden = false;
    for (const name of MODAL_ORDER) this.modals[name].hidden = true;
    this.layer.classList.add('is-started');
    this.clearInput();
    this.startButton.blur();
    // Re-announce the remembered preference once the game owns a GameSound.
    this.onSound(this.preferences.sound);
  }

  setTransition(active: boolean): void {
    this.transitioning = active;
    this.layer.classList.toggle('is-transition', active);
    if (active) this.clearInput();
    this.syncPrompt();
  }

  /* ------------------------------------------------------------------ HUD */

  setObjective(text: string, detail = ''): void {
    if (this.objectiveText.textContent !== text) this.objectiveText.textContent = text;
    if (this.objectiveDetail.textContent !== detail) this.objectiveDetail.textContent = detail;
    this.objectiveDetail.hidden = !detail;
  }

  setDestination(name: string | null, distance?: number, bearing = 0): void {
    const show = !!name && this.preferences.guides;
    this.compass.hidden = !show;
    if (!show) { this.destinationKey = ''; return; }
    const label = `${name}${distance === undefined ? '' : ` · ${Math.max(0, Math.round(distance))} m`}`;
    if (label !== this.destinationKey) { this.destinationKey = label; this.compassLabel.textContent = label; }
    this.compassDial.style.transform = `rotate(${bearing}rad)`;
  }

  /** Interaction prompt: the thing you are near, and what the key will do. */
  setPrompt(prompt: PromptState | null): void {
    const key = prompt ? `${prompt.subject}\u0000${prompt.action}` : '';
    if (key !== this.promptKey) {
      this.promptKey = key;
      this.prompt = prompt;
      this.promptSubject.textContent = prompt?.subject ?? '';
      this.promptAction.textContent = prompt?.action ?? '';
      this.promptAction.hidden = !prompt?.action;
      this.touchInteract.setAttribute('aria-label', prompt ? `${prompt.action} ${prompt.subject}`.trim() : uiCopy('touchInteract'));
    }
    this.syncPrompt();
  }

  /** Compatibility wrapper for the earlier single-label API. */
  setInteraction(name: string | null): void {
    if (!name) { this.setPrompt(null); return; }
    const [subject, ...rest] = name.split(' · ');
    this.setPrompt({ subject, action: rest.join(' · ') });
  }

  /** The record button turns red and counts seconds while a clip is being recorded. */
  setRecording(on: boolean, seconds = 0): void {
    const button = this.layer.querySelector<HTMLElement>('.record-button');
    if (!button) return;
    button.classList.toggle('is-recording', on);
    const time = button.querySelector<HTMLElement>('.record-time');
    if (time) time.textContent = on ? `${Math.floor(seconds)}″` : '';
  }

  showNotice(message: CopyResolver, duration = 4): void {
    this.noticeCopy = message;
    this.notice.textContent = resolveCopy(message);
    this.notice.hidden = false;
    this.notice.classList.remove('shown'); void this.notice.offsetWidth; this.notice.classList.add('shown');
    this.noticeUntil = performance.now() + duration * 1000;
  }

  /** Large cinematic line over a dimmed view; HUD cards step back while it shows. */
  showCaption(text: CopyResolver, seconds: number): void {
    this.captionCopy = text;
    this.caption.textContent = resolveCopy(text);
    this.caption.hidden = false;
    this.caption.classList.remove('shown'); void this.caption.offsetWidth; this.caption.classList.add('shown');
    this.captionUntil = performance.now() + seconds * 1000;
    this.layer.classList.add('is-captioning');
  }

  showError(message: CopyResolver, onRetry?: () => void): void {
    this.errorCopy = message;
    this.fatalError = true;
    this.closeDialogue();
    this.clearInput();
    for (const name of MODAL_ORDER) this.modals[name].hidden = true;
    this.interaction.hidden = true;
    this.touchInteract.disabled = true;
    this.ready = false;
    this.startButton.disabled = true;
    this.newJourneyButton.disabled = true;
    this.error.replaceChildren();
    const text = document.createElement('p');
    text.textContent = resolveCopy(message);
    this.error.append(text);
    if (onRetry) {
      const retry = document.createElement('button');
      retry.className = 'paper-button primary retry-button';
      retry.type = 'button';
      retry.textContent = uiCopy('retry');
      retry.addEventListener('click', () => { retry.disabled = true; onRetry(); });
      this.error.append(retry);
    }
    this.error.hidden = false;
    this.error.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    this.loadingCopy = () => uiCopy('notReady');
    this.loadText.textContent = resolveCopy(this.loadingCopy);
  }

  /* ------------------------------------------------------------- dialogue */

  showDialogue(name: string, lines: string[], actionLabel: string, onFinish: () => void, onCancel: () => void = () => {}): void {
    if (this.currentDialogue) this.closeDialogue();
    this.currentDialogue = { lines: lines.length ? [...lines] : ['…'], index: 0, action: actionLabel, onFinish, onCancel, characters: [], lineStarted: 0, revealed: false };
    this.dialogueName.textContent = name;
    this.dialogue.hidden = false;
    this.layer.classList.add('has-dialogue');
    this.syncPrompt();
    this.clearInput();
    this.renderDialogue();
    this.dialogueAction.focus({ preventScroll: true });
  }

  /** Change only the visible translation, retaining the conversation and handoff callbacks. */
  refreshDialogue(name: string, lines: string[], actionLabel: string): void {
    const dialogue = this.currentDialogue;
    if (!dialogue) return;
    dialogue.lines = lines.length ? [...lines] : ['…'];
    dialogue.index = Math.min(dialogue.index, dialogue.lines.length - 1);
    dialogue.action = actionLabel;
    dialogue.characters = Array.from(this.setTeochew(dialogue.lines[dialogue.index]));
    dialogue.revealed = true;
    this.dialogueName.textContent = name;
    this.dialogueText.textContent = dialogue.characters.join('');
    this.dialogueStep.textContent = `${dialogue.index + 1} / ${dialogue.lines.length}`;
    this.dialogueAction.textContent = dialogue.index === dialogue.lines.length - 1 ? actionLabel : uiCopy('continue');
  }

  closeDialogue(canceled = true): void {
    const current = this.currentDialogue;
    this.currentDialogue = null;
    this.dialogue.hidden = true;
    this.layer.classList.remove('has-dialogue');
    this.clearInput();
    this.dialogueAction.blur();
    if (current) {
      if (canceled) current.onCancel();
      this.onDialogueClose(canceled);
    }
  }

  /* ------------------------------------------------- journal and finale */

  /** Connections grouped by district, in the order given. */
  setJournal(entries: JournalEntry[]): void {
    this.journalEntries = entries;
    this.renderJournal();
  }

  /** The end card: the finished essay (a composed canvas) with save buttons. */
  showChapterEnd(handlers: ChapterEndHandlers, essay?: HTMLCanvasElement): void {
    this.chapterHandlers = handlers;
    if (essay) { essay.className = 'essay-canvas'; this.essayPreview.replaceChildren(essay); }
    this.openModal('chapter');
  }

  allowPostcards(handlers: ChapterEndHandlers): void { this.chapterHandlers = handlers; }

  /** 批尾添一句: pick who it is for, take a suggested line or write one; the letter
   * above is recomposed as you type and saved with the line. */
  private psWho: PsWho = 'ama';
  private setupPostscript(): void {
    const to = this.layer.querySelector<HTMLElement>('.essay-ps-to')!;
    const ideas = this.layer.querySelector<HTMLElement>('.essay-ps-ideas')!;
    const input = this.layer.querySelector<HTMLInputElement>('.essay-ps-input')!;
    let timer = 0;
    const send = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const canvas = this.chapterHandlers?.onPostscript?.(input.value.replace(/\s+/g, ' ').trim());
        if (canvas) { canvas.className = 'essay-canvas'; this.essayPreview.replaceChildren(canvas); }
      }, 160);
    };
    const render = () => {
      to.replaceChildren(...PS_WHO.map(who => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'essay-ps-chip' + (who === this.psWho ? ' is-on' : '');
        button.setAttribute('aria-pressed', String(who === this.psWho));
        button.textContent = storyText(`end.ps.to.${who}` as StoryKey);
        button.addEventListener('click', () => { this.psWho = who; render(); });
        return button;
      }));
      ideas.replaceChildren(...storyText(`end.ps.idea.${this.psWho}` as StoryKey).split('|').map(line => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'essay-ps-idea';
        button.textContent = line;
        button.addEventListener('click', () => { input.value = line.slice(0, input.maxLength); send(); });
        return button;
      }));
      input.placeholder = storyText('end.ps.placeholder');
      // a Chinese line of 28 characters says as much as about 64 letters
      input.maxLength = getLanguage() === 'en' ? 64 : 28;
    };
    input.addEventListener('input', send);
    // typing here must not walk the player or trigger shortcuts
    input.addEventListener('keydown', event => { event.stopPropagation(); if (event.key === 'Enter') input.blur(); });
    render();
    subscribeLanguage(() => render());
  }

  /** Show a postcard made from a captured game frame (a canvas copy or a Blob). */
  async showPostcard(image: HTMLCanvasElement | Blob, meta: PostcardMeta): Promise<void> {
    const token = ++this.postcardToken;
    if (!this.modals.chapter.hidden) this.postcardFromChapter = true;
    this.modals.chapter.hidden = true;
    this.postcardCanvas = null;
    this.postcardSave.disabled = true;
    const wait = document.createElement('p');
    wait.className = 'postcard-wait';
    wait.textContent = uiCopy('postcardPreparing');
    this.postcardPreview.replaceChildren(wait);
    this.openModal('postcard');
    try {
      const photo = await decodePhoto(image);
      if (token !== this.postcardToken) return;
      const card = composePrint(photo, meta);
      card.className = 'postcard-canvas';
      card.setAttribute('role', 'img');
      card.setAttribute('aria-label', `${meta.title} · ${meta.date}`);
      this.postcardCanvas = card;
      this.postcardPreview.replaceChildren(card);
      this.postcardSave.disabled = false;
      this.postcardSave.focus({ preventScroll: true });
    } catch (error) {
      console.error(error);
      if (token === this.postcardToken) { this.closeModal('postcard'); this.showNotice(() => uiCopy('postcardFailed'), 4); }
    }
  }

  update(_time?: number): void {
    this.updateDialogueText();
    const now = performance.now();
    if (!this.notice.hidden && now >= this.noticeUntil) this.notice.hidden = true;
    if (!this.caption.hidden && now >= this.captionUntil) {
      this.caption.hidden = true;
      this.layer.classList.remove('is-captioning');
    }
    this.syncPrompt();
    if (this.blocked) {
      this.input.x = 0;
      this.input.y = 0;
      this.input.sprint = false;
      this.input.jump = false;
      this.input.shout = false;
    }
  }

  /* ---------------------------------------------------------------- wiring */

  private wireControls(): void {
    const on = (selector: string, handler: () => void) => this.layer.querySelectorAll(selector).forEach(node => node.addEventListener('click', handler));
    this.startButton.addEventListener('click', () => { if (this.ready) this.onStart(); });
    this.dialogueAction.addEventListener('click', () => this.advanceDialogue());
    on('.dialogue-close', () => this.closeDialogue());
    on('.interact-chip', () => { if (!this.blocked) this.onInteract(); });
    this.touchInteract.addEventListener('click', () => { if (this.minigame) this.minigame.press(); else if (!this.blocked) this.onInteract(); });
    this.layer.querySelector('.touch-shout')!.addEventListener('pointerdown', event => {
      event.preventDefault();
      if (this.minigame) this.minigame.press();
      else if (!this.blocked) this.input.shout = true;
    });
    this.minigameRoot.addEventListener('pointerdown', event => {
      if ((event.target as Element).closest('button')) return;
      event.preventDefault();
      this.minigame?.press();
    });
    on('.help-button', () => { if (!this.blocked) this.openModal('help'); });
    on('.journal-button', () => { if (!this.blocked) this.openModal('journal'); });
    on('.settings-button', () => { if (!this.blocked) this.openModal('settings'); });
    on('.wardrobe-button', () => this.openWardrobe());
    on('.wardrobe-close, .wardrobe-done', () => this.closeWardrobe());
    on('.wardrobe-reset', () => { this.look = { ...DEFAULT_WARDROBE }; this.wardrobe?.change({ ...this.look }); this.renderWardrobe(); });
    this.bindWardrobeDrag();
    on('.help-sheet .close-button, .help-done', () => this.closeModal('help'));
    on('.journal-close', () => this.closeModal('journal'));
    on('.settings-close', () => this.closeModal('settings'));
    on('.credits-open', () => this.openModal('credits'));
    on('.credits-close', () => this.closeModal('credits'));
    on('.reset-open, .new-journey-button', () => { if (this.ready || this.started) this.openModal('reset'); });
    on('.reset-cancel', () => this.closeModal('reset'));
    on('.reset-confirm', () => {
      const fromChapter = this.resetFromChapter;
      this.closeModal('reset');
      for (const name of MODAL_ORDER) this.modals[name].hidden = true;
      this.closeDialogue();
      this.clearInput();
      this.setSavedProgress(false, 0);
      if (fromChapter && this.chapterHandlers) this.chapterHandlers.onRestart();
      else this.onRestart();
    });
    on('.essay-save', () => this.chapterHandlers?.onSaveEssay());
    this.setupPostscript();
    on('.photo-save', () => this.chapterHandlers?.onSavePhoto());
    on('.chapter-continue', () => this.finishChapter());
    on('.chapter-restart', () => { this.resetFromChapter = true; this.openModal('reset'); });
    on('.photo-button', () => { if (!this.blocked) this.onPhoto(); });
    on('.record-button', () => this.onRecord());
    on('.planet-button', () => this.onOverview('toggle'));
    on('.postcard-x', () => this.closePostcard(false));
    on('.postcard-wander', () => this.closePostcard(true));
    this.postcardSave.addEventListener('click', () => { void this.savePostcardFile(); });
    this.soundSwitch.addEventListener('click', () => {
      this.preferences.sound = !this.preferences.sound;
      savePreferences(this.preferences);
      this.refreshSwitches();
      this.onSound(this.preferences.sound);
    });
    this.guidesSwitch.addEventListener('click', () => {
      this.preferences.guides = !this.preferences.guides;
      savePreferences(this.preferences);
      this.refreshSwitches();
      if (!this.preferences.guides) this.compass.hidden = true;
    });
  }

  private wireKeyboard(): void {
    window.addEventListener('keydown', event => this.keyDown(event));
    window.addEventListener('keyup', event => { this.keys.delete(event.code); this.refreshInput(); });
    window.addEventListener('blur', () => this.clearInput());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clearInput(); });
  }

  private wireJoystick(): void {
    this.joystick.addEventListener('pointerdown', event => {
      if (this.blocked || this.joystickPointer !== null) return;
      this.joystickPointer = event.pointerId;
      try { this.joystick.setPointerCapture(event.pointerId); } catch { /* the pointer ended already */ }
      this.moveJoystick(event);
    });
    this.joystick.addEventListener('pointermove', event => { if (this.joystickPointer === event.pointerId) this.moveJoystick(event); });
    const release = (event: PointerEvent) => {
      if (event.pointerId !== this.joystickPointer) return;
      this.joystickPointer = null;
      this.joystickInput = { x: 0, y: 0 };
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
      this.refreshInput();
    };
    this.joystick.addEventListener('pointerup', release);
    this.joystick.addEventListener('pointercancel', release);
    this.joystick.addEventListener('lostpointercapture', release);
  }

  private buildLanguagePickers(): void {
    this.layer.querySelectorAll<HTMLElement>('.language-picker').forEach(picker => {
      const compact = picker.classList.contains('title-language');
      for (const option of LANGUAGE_OPTIONS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'language-pill';
        button.dataset.language = option.code;
        button.lang = option.tag;
        button.textContent = compact ? SHORT_LABELS[option.code] : option.label;
        button.title = option.label;
        button.addEventListener('click', () => setLanguage(option.code));
        picker.append(button);
      }
    });
  }

  /* ----------------------------------------------------------------- copy */

  private refreshStartLabel(): void {
    this.startLabel.textContent = uiCopy(this.ready ? this.hasSavedProgress ? 'resume' : 'start' : 'prepare');
  }

  private refreshSwitches(): void {
    const set = (button: HTMLButtonElement, value: boolean) => {
      button.setAttribute('aria-checked', String(value));
      button.classList.toggle('on', value);
      button.querySelector('.switch-label')!.textContent = uiCopy(value ? 'on' : 'off');
    };
    set(this.soundSwitch, this.preferences.sound);
    set(this.guidesSwitch, this.preferences.guides);
  }

  private refreshLanguage(): void {
    if (this.modals && !this.modals.wardrobe.hidden) this.renderWardrobe();
    this.layer.querySelectorAll<HTMLElement>('[data-copy]').forEach(node => { node.textContent = uiCopy(node.dataset.copy as UICopyKey); });
    this.layer.querySelectorAll<HTMLElement>('[data-story]').forEach(node => { node.textContent = storyText(node.dataset.story as StoryKey); });
    this.layer.querySelectorAll<HTMLElement>('[data-copy-aria]').forEach(node => node.setAttribute('aria-label', uiCopy(node.dataset.copyAria as UICopyKey)));
    this.layer.querySelectorAll<HTMLElement>('[data-copy-title]').forEach(node => { node.title = uiCopy(node.dataset.copyTitle as UICopyKey); });
    this.layer.querySelectorAll<HTMLElement>('[data-copy-inspired]').forEach(node => this.fillInspired(node, node.dataset.copyInspired as UICopyKey));
    this.layer.querySelectorAll<HTMLElement>('.language-pill').forEach(pill => pill.setAttribute('aria-pressed', String(pill.dataset.language === getLanguage())));
    this.refreshStartLabel();
    this.refreshSwitches();
    this.loadText.textContent = resolveCopy(this.loadingCopy);
    const firstMessage = document.querySelector<HTMLElement>('#first-load .load-message');
    if (firstMessage) firstMessage.textContent = resolveCopy(this.loadingCopy);
    this.setPersistenceStatus(this.persistenceAvailable);
    this.renderJournal();
    this.overview?.refreshCopy();
    if (this.prompt === null) this.touchInteract.setAttribute('aria-label', uiCopy('touchInteract'));
    if (!this.notice.hidden) this.notice.textContent = resolveCopy(this.noticeCopy);
    if (!this.caption.hidden) this.caption.textContent = resolveCopy(this.captionCopy);
    if (!this.error.hidden) {
      this.error.querySelector('p')!.textContent = resolveCopy(this.errorCopy);
      const retry = this.error.querySelector<HTMLButtonElement>('.retry-button');
      if (retry) retry.textContent = uiCopy('retry');
    }
    if (this.currentDialogue && this.currentDialogue.index < this.currentDialogue.lines.length - 1) this.dialogueAction.textContent = uiCopy('continue');
    document.documentElement.dataset.lang = languageTag(getLanguage());
  }

  /** Credits line with "Messenger" linked to the studio's page. */
  private fillInspired(node: HTMLElement, key: UICopyKey): void {
    const text = uiCopy(key), name = 'Messenger', index = text.indexOf(name);
    if (index < 0) { node.textContent = text; return; }
    const link = document.createElement('a');
    link.href = 'https://messenger.abeto.co/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = name;
    node.replaceChildren(text.slice(0, index), link, text.slice(index + name.length));
  }

  /** The collection book: foods tasted, things found, badges, and Teochew words heard. */
  setHandbook(handbook: Handbook): void {
    this.handbook = handbook;
    const keys = [
      ...handbook.foods.filter(item => item.got && item.isNew).map(item => `food:${item.id}`),
      ...handbook.things.filter(item => item.got && item.isNew).map(item => `thing:${item.id}`),
      ...handbook.badges.filter(item => item.got && item.isNew).map(item => `badge:${item.id}`),
    ];
    this.unseenKeys = keys;
    this.unseenBadge.hidden = keys.length === 0;
    this.unseenBadge.textContent = String(keys.length);
    // refreshHud calls this twice a second: only rebuild the sheet when something it shows changed
    const signature = JSON.stringify([getLanguage(), this.journalEntries, handbook, this.bookTab, this.bookPick]);
    if (signature === this.bookSignature) return;
    this.bookSignature = signature;
    this.renderJournal();
  }

  private tabKeys(tab: BookTab): string[] {
    const mine = (prefix: string) => this.unseenKeys.filter(key => key.startsWith(prefix));
    return tab === 'foods' ? mine('food:') : tab === 'things' ? mine('thing:') : tab === 'badges' ? mine('badge:') : [];
  }
  /** Looking at a tab is what makes its new entries old. */
  private flushSeen(tab: BookTab): void {
    const keys = this.tabKeys(tab);
    if (keys.length) { this.unseenKeys = this.unseenKeys.filter(key => !keys.includes(key)); this.onBookSeen(keys); }
  }
  private setBookTab(tab: BookTab): void {
    if (tab === this.bookTab) return;
    this.flushSeen(this.bookTab);
    this.bookTab = tab;
    this.bookSignature = '';
    if (this.handbook) this.setHandbook(this.handbook);
  }

  private renderJournal(): void {
    const tab = this.bookTab;
    const done = this.journalEntries.filter(entry => entry.status === 'done').length;
    const bookData = this.handbook;
    const count = (n: number, total: number, key: 'foods' | 'things' | 'badges') => book(key, { count: n, total });
    this.journalCount.textContent = tab === 'foods' && bookData ? count(bookData.foods.filter(f => f.got).length, bookData.foods.length, 'foods')
      : tab === 'things' && bookData ? count(bookData.things.filter(f => f.got).length, bookData.things.length, 'things')
      : tab === 'badges' && bookData ? count(bookData.badges.filter(f => f.got).length, bookData.badges.length, 'badges')
      : uiCopy('journalCount', { count: done, total: this.journalEntries.length || FRIENDS.length });
    this.bookTabs.replaceChildren(...BOOK_TABS.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `book-tab${item.id === tab ? ' on' : ''}`;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(item.id === tab));
      button.textContent = book(item.key);
      if (this.tabKeys(item.id).length) { const dot = document.createElement('i'); dot.className = 'tab-dot'; button.append(dot); }
      button.addEventListener('click', () => this.setBookTab(item.id));
      return button;
    }));
    const fragment = document.createDocumentFragment();
    const pickIn = (items: { id: string; got: boolean; isNew: boolean }[]) =>
      this.bookPick[tab] ?? items.find(item => item.got && item.isNew)?.id ?? items.find(item => item.got)?.id ?? null;
    const choose = (id: string) => { this.bookPick[tab] = id; this.bookSignature = ''; if (this.handbook) this.setHandbook(this.handbook); };
    if (tab === 'foods' && bookData) {
      fragment.append(renderCards(bookData.foods, pickIn(bookData.foods), id => {
        choose(id);
        const food = bookData.foods.find(item => item.id === id);
        const said = FOOD_WORDS[id];
        if (food?.got && said && hasWordRecording(said)) playWord(said);
      }, 'food'));
    } else if (tab === 'things' && bookData) {
      fragment.append(renderCards(bookData.things, pickIn(bookData.things), choose, 'thing'));
    } else if (tab === 'badges' && bookData) {
      fragment.append(renderBadges(bookData.badges, pickIn(bookData.badges), choose));
    } else {
      const groups = new Map<string, JournalEntry[]>();
      for (const entry of this.journalEntries) groups.set(entry.district, [...(groups.get(entry.district) ?? []), entry]);
      for (const [district, entries] of groups) {
        const section = document.createElement('section');
        section.className = 'journal-group';
        const heading = document.createElement('h3');
        heading.textContent = district;
        const list = document.createElement('ul');
        for (const entry of entries) {
          const item = document.createElement('li');
          item.className = `journal-entry ${entry.status}`;
          item.style.setProperty('--thread', entry.color);
          const dot = document.createElement('span');
          dot.className = 'thread-dot';
          dot.setAttribute('aria-hidden', 'true');
          const title = document.createElement('span');
          title.className = 'entry-title';
          title.textContent = entry.title;
          const status = document.createElement('span');
          status.className = 'entry-status';
          status.textContent = uiCopy(entry.status === 'done' ? 'statusDone' : entry.status === 'available' ? 'statusAvailable' : 'statusLocked');
          item.append(dot, title, status);
          list.append(item);
        }
        section.append(heading, list);
        fragment.append(section);
      }
      if (bookData) {
        const words = document.createElement('section');
        words.className = 'journal-group handbook-words';
        const wh = document.createElement('h3');
        wh.textContent = uiCopy('handbookWords', { count: bookData.words.length });
        const list = document.createElement('div');
        list.className = 'word-list';
        for (const word of bookData.words) list.append(chipElement(word, 'teo-chip teo-inline'));
        if (!bookData.words.length) { const empty = document.createElement('p'); empty.className = 'word-empty'; empty.textContent = uiCopy('handbookWordsEmpty'); list.append(empty); }
        words.append(wh, list);
        fragment.append(words);
      }
    }
    this.journalList.replaceChildren(fragment);
  }

  /* -------------------------------------------------------------- wardrobe */

  private openWardrobe(): void {
    if (!this.wardrobe || this.blocked || this.minigame) return;
    this.look = this.wardrobe.open();
    this.renderWardrobe();
    this.openModal('wardrobe');
  }

  private closeWardrobe(): void {
    if (this.modals.wardrobe.hidden) return;
    this.closeModal('wardrobe');
    this.wardrobe?.close();
  }

  private renderWardrobe(): void {
    const rows = this.layer.querySelector<HTMLElement>('.wardrobe-rows')!;
    const label: Record<WardrobeCategory, UICopyKey> = { hair: 'wardrobeHair', top: 'wardrobeTop', bottom: 'wardrobeBottom', shoes: 'wardrobeShoes' };
    const fragment = document.createDocumentFragment();
    for (const category of WARDROBE_CATEGORIES) {
      const options = WARDROBE_OPTIONS[category] as readonly string[];
      const index = options.indexOf(this.look[category]);
      const row = document.createElement('div');
      row.className = 'wardrobe-row';
      const name = WARDROBE_NAMES[this.look[category]]?.[getLanguage()] ?? this.look[category];
      row.innerHTML = `<b class="wardrobe-label"></b><div class="wardrobe-pick"><button class="wardrobe-step prev" type="button">‹</button><span class="wardrobe-value" aria-live="polite"></span><span class="wardrobe-count"></span><button class="wardrobe-step next" type="button">›</button></div>`;
      row.querySelector('.wardrobe-label')!.textContent = uiCopy(label[category]);
      row.querySelector('.wardrobe-value')!.textContent = name;
      row.querySelector('.wardrobe-count')!.textContent = `${index + 1}/${options.length}`;
      const step = (delta: number) => {
        const next = options[(index + delta + options.length) % options.length];
        this.look = { ...this.look, [category]: next } as WardrobeState;
        this.wardrobe?.change({ ...this.look });
        this.renderWardrobe();
        rows.querySelector<HTMLElement>(`.wardrobe-row[data-category="${category}"] .wardrobe-step.${delta < 0 ? 'prev' : 'next'}`)?.focus({ preventScroll: true });
      };
      row.dataset.category = category;
      const prev = row.querySelector<HTMLButtonElement>('.prev')!, next = row.querySelector<HTMLButtonElement>('.next')!;
      prev.setAttribute('aria-label', `${uiCopy(label[category])} · ${uiCopy('wardrobePrev')}`);
      next.setAttribute('aria-label', `${uiCopy(label[category])} · ${uiCopy('wardrobeNext')}`);
      prev.addEventListener('click', () => step(-1));
      next.addEventListener('click', () => step(1));
      fragment.append(row);
    }
    rows.replaceChildren(fragment);
  }

  /** Dragging anywhere outside the sheet turns the view around the player. */
  private bindWardrobeDrag(): void {
    const stage = this.modals.wardrobe;
    let last: number | null = null;
    stage.addEventListener('pointerdown', event => {
      if ((event.target as Element).closest('.wardrobe-sheet')) return;
      last = event.clientX;
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', event => {
      if (last === null) return;
      this.wardrobe?.turn((event.clientX - last) / Math.max(320, innerWidth) * Math.PI * 1.6);
      last = event.clientX;
    });
    const end = () => { last = null; };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  }

  /* ---------------------------------------------------------------- modals */

  private openModal(name: ModalName): void {
    if (name === 'reset') this.resetFromChapter = !this.modals.chapter.hidden;
    if (!this.modalOpen) this.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.modals[name].hidden = false;
    this.layer.classList.add('has-modal');
    this.clearInput();
    this.syncPrompt();
    const focus = this.modals[name].querySelector<HTMLElement>('.primary:not(:disabled), .close-button, button:not(:disabled)');
    focus?.focus({ preventScroll: true });
  }

  private closeModal(name: ModalName): void {
    if (name === 'journal' && !this.modals.journal.hidden) this.flushSeen(this.bookTab);
    this.modals[name].hidden = true;
    this.layer.classList.toggle('has-modal', this.modalOpen);
    this.clearInput();
    if (!this.modalOpen) {
      // Playing: hand the keys back to the game. Title: return to the button that opened the window.
      if (this.started) (document.activeElement as HTMLElement | null)?.blur?.();
      else this.returnFocus?.focus({ preventScroll: true });
      this.returnFocus = null;
    } else {
      const top = MODAL_ORDER.find(item => !this.modals[item].hidden)!;
      this.modals[top].querySelector<HTMLElement>('.primary:not(:disabled), .close-button, button:not(:disabled)')?.focus({ preventScroll: true });
    }
  }

  private finishChapter(): void {
    this.closeModal('chapter');
    this.chapterHandlers?.onContinue();
  }

  private requestPostcard(): void {
    this.postcardFromChapter = !this.modals.chapter.hidden;
    this.modals.chapter.hidden = true;
    this.chapterHandlers?.onPostcard();
  }

  /** `keepWandering` closes the whole finale; the corner button returns to the card it came from. */
  private closePostcard(keepWandering: boolean): void {
    this.postcardToken++;
    this.closeModal('postcard');
    if (keepWandering) { this.chapterHandlers?.onContinue(); return; }
    if (this.postcardFromChapter) this.openModal('chapter');
  }

  private async savePostcardFile(): Promise<void> {
    if (!this.postcardCanvas) return;
    this.postcardSave.disabled = true;
    try {
      const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
      const result = await savePostcard(this.postcardCanvas, `chaoshan-photo-${stamp}.png`, storyText('end.title'));
      if (result === 'downloaded') this.showNotice(() => uiCopy('postcardSaved'), 3);
      else if (result === 'shared') this.showNotice(() => uiCopy('postcardShared'), 3);
    } catch (error) {
      console.error(error);
      this.showNotice(() => uiCopy('postcardFailed'), 4);
    }
    this.postcardSave.disabled = false;
  }

  private syncPrompt(): void {
    const show = !!this.prompt && !this.blocked;
    if (this.interaction.hidden === show) this.interaction.hidden = !show;
    if (this.touchInteract.disabled === show) this.touchInteract.disabled = !show;
  }

  /* ---------------------------------------------------------------- input */

  private keyDown(event: KeyboardEvent): void {
    const overviewKey = (event.code === 'KeyM' || event.code === 'Tab') && !event.metaKey && !event.ctrlKey && !event.altKey && !event.repeat
      && this.started && !this.modalOpen && !this.dialogueOpen && !this.minigame && !(event.target instanceof HTMLInputElement);
    if (overviewKey) { event.preventDefault(); this.onOverview('toggle'); return; }
    if (event.code === 'Tab') { this.trapFocus(event); return; }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('a[href]') && event.code === 'Enter') return;
    if (!this.dialogueOpen && event.target instanceof HTMLButtonElement && (event.code === 'Enter' || (event.code === 'Space' && this.blocked))) return;
    if (!this.started && event.target instanceof HTMLInputElement) {
      if (event.code === 'Enter' && this.ready) { event.preventDefault(); this.onStart(); }
      return;
    }
    const controlled = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'KeyF', 'KeyJ', 'KeyH', 'Enter', 'Escape', 'ShiftLeft', 'ShiftRight'];
    if (controlled.includes(event.code)) event.preventDefault();
    if (this.minigame && !this.modalOpen && !this.dialogueOpen) {
      if ((event.code === 'KeyE' || event.code === 'Space' || event.code === 'Enter') && !event.repeat) this.minigame.press();
      if (event.code !== 'Escape') return;
    }

    if (event.code === 'Escape' && this.overviewOpen && !this.modalOpen) { this.onOverview('close'); return; }
    if (event.code === 'Escape') {
      const top = MODAL_ORDER.find(name => !this.modals[name].hidden);
      if (top === 'wardrobe') this.closeWardrobe();
      else if (top === 'credits' || top === 'reset' || top === 'settings' || top === 'journal' || top === 'help') this.closeModal(top);
      else if (top === 'postcard') this.closePostcard(false);
      else if (top === 'chapter') this.finishChapter();
      else if (this.dialogueOpen) this.closeDialogue();
      else if (this.started && !this.fatalError && !this.transitioning) this.openModal('settings');
      return;
    }
    if (this.modals.credits.hidden === false || this.modals.reset.hidden === false) return;
    const freeModal = (allowed: ModalName) => this.started && !this.fatalError && !this.dialogueOpen && !this.overviewOpen && !this.transitioning && !event.repeat
      && MODAL_ORDER.every(name => name === allowed || this.modals[name].hidden);
    if (event.code === 'KeyJ' && freeModal('journal')) { this.modals.journal.hidden ? this.openModal('journal') : this.closeModal('journal'); return; }
    if (event.code === 'KeyH' && freeModal('help')) { this.modals.help.hidden ? this.openModal('help') : this.closeModal('help'); return; }
    if (event.code === 'KeyC' && freeModal('wardrobe')) { this.modals.wardrobe.hidden ? this.openWardrobe() : this.closeWardrobe(); return; }
    if ((event.code === 'Enter' || event.code === 'KeyE') && !event.repeat) {
      if (this.dialogueOpen) this.advanceDialogue();
      else if (!this.started && this.ready && !this.modalOpen) this.onStart();
      else if (!this.blocked && event.code === 'KeyE') this.onInteract();
      return;
    }
    if (event.code === 'KeyF') { if (!event.repeat && !this.blocked) this.onPhoto(); return; }
    if (event.code === 'KeyR') { if (!event.repeat) this.onRecord(); return; }
    if (this.blocked) return;
    if (event.code === 'Space' && !event.repeat) this.input.shout = true;
    this.keys.add(event.code);
    this.refreshInput();
  }

  private refreshInput(): void {
    if (this.blocked) {
      this.input.x = this.input.y = 0;
      this.input.sprint = false;
      return;
    }
    const held = (...codes: string[]) => codes.some(code => this.keys.has(code)) ? 1 : 0;
    const keyboardX = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
    const keyboardY = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown');
    this.input.x = keyboardX || this.joystickInput.x;
    this.input.y = keyboardY || this.joystickInput.y;
    // Shift runs; on touch, pushing the stick to its rim does
    this.input.sprint = !!held('ShiftLeft', 'ShiftRight') || (!keyboardX && !keyboardY && Math.hypot(this.joystickInput.x, this.joystickInput.y) > 0.92);
  }

  private clearInput(): void {
    this.keys.clear();
    this.joystickInput = { x: 0, y: 0 };
    this.joystickPointer = null;
    this.joystickKnob.style.transform = 'translate(0px, 0px)';
    this.input.x = this.input.y = 0;
    this.input.jump = false;
    this.input.shout = false;
    this.input.sprint = false;
  }

  private moveJoystick(event: PointerEvent): void {
    event.preventDefault();
    const rect = this.joystick.getBoundingClientRect();
    const radius = rect.width * .3;
    let x = event.clientX - (rect.left + rect.width / 2);
    let y = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(x, y);
    if (length > radius) { x *= radius / length; y *= radius / length; }
    this.joystickInput.x = Math.abs(x) < radius * .12 ? 0 : x / radius;
    this.joystickInput.y = Math.abs(y) < radius * .12 ? 0 : -y / radius;
    this.joystickKnob.style.transform = `translate(${x}px, ${y}px)`;
    this.refreshInput();
  }

  private renderDialogue(): void {
    if (!this.currentDialogue) return;
    const { lines, index, action } = this.currentDialogue;
    this.currentDialogue.characters = Array.from(this.setTeochew(lines[index]));
    this.currentDialogue.lineStarted = performance.now();
    this.currentDialogue.revealed = this.reducedMotion;
    this.dialogueText.textContent = this.reducedMotion ? this.currentDialogue.characters.join('') : '';
    this.dialogueStep.textContent = `${index + 1} / ${lines.length}`;
    this.dialogueAction.textContent = index === lines.length - 1 ? action : uiCopy('continue');
    this.onDialogueLine(lines[index], index);
  }

  /** Show the line's Teochew chip (if any) above the text; returns the text to type out. */
  private setTeochew(line: string): string {
    const { word, rest } = splitTeochew(line);
    this.dialogueTeo.hidden = !word;
    if (word) {
      this.dialogueTeo.replaceChildren(chipElement(word));
      this.dialogueTeo.classList.remove('pop'); void this.dialogueTeo.offsetWidth; this.dialogueTeo.classList.add('pop');
    } else this.dialogueTeo.replaceChildren();
    return rest;
  }

  private updateDialogueText(): void {
    const dialogue = this.currentDialogue;
    if (!dialogue || dialogue.revealed) return;
    const count = Math.min(dialogue.characters.length, Math.floor((performance.now() - dialogue.lineStarted) / 28));
    this.dialogueText.textContent = dialogue.characters.slice(0, count).join('');
    if (count >= dialogue.characters.length) dialogue.revealed = true;
  }

  private advanceDialogue(): void {
    if (!this.currentDialogue) return;
    if (!this.currentDialogue.revealed) {
      this.currentDialogue.revealed = true;
      this.dialogueText.textContent = this.currentDialogue.characters.join('');
      return;
    }
    if (this.currentDialogue.index < this.currentDialogue.lines.length - 1) {
      this.currentDialogue.index++;
      this.renderDialogue();
      return;
    }
    const onFinish = this.currentDialogue.onFinish;
    this.closeDialogue(false);
    onFinish();
  }

  /** Keep Tab inside the topmost open window (or the dialogue) instead of the HUD behind it. */
  private trapFocus(event: KeyboardEvent): void {
    const top = MODAL_ORDER.find(name => !this.modals[name].hidden);
    const scope = top ? this.modals[top] : this.dialogueOpen ? this.dialogue : null;
    if (!scope) return;
    const focusable = [...scope.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')].filter(node => node.offsetParent !== null || node === document.activeElement);
    if (!focusable.length) return;
    const index = focusable.indexOf(document.activeElement as HTMLElement);
    const next = index < 0 ? (event.shiftKey ? focusable.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length;
    event.preventDefault();
    focusable[next].focus();
  }
}
