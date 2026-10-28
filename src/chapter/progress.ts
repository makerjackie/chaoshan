import { FRIENDS, type FriendId } from './data';
import type { StorageLike } from '../journey';

export const PROGRESS_SAVE_KEY = 'chaoshan:story:v1';

/** Everything the story needs to resume: who has come down (in order), who has been
 * found in hide and seek, one-shot beats already seen, mini-game results and the
 * names the player typed on the title screen. */
export interface StorySave {
  version: 2;
  recruited: FriendId[];
  found: FriendId[];
  flags: string[];
  scores: { cards?: number; band?: number; seekSeconds?: number; firstFound?: FriendId; lastFound?: FriendId };
  nickname: string;
  fullname: string;
}

const isFriend = (value: unknown): value is FriendId => FRIENDS.includes(value as FriendId);
const fresh = (): StorySave => ({ version: 2, recruited: [], found: [], flags: [], scores: {}, nickname: '', fullname: '' });

export function parseStorySave(raw: string | null): StorySave | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || value.version !== 2 || !Array.isArray(value.recruited) || !Array.isArray(value.flags)) return null;
    const scores = value.scores && typeof value.scores === 'object' ? value.scores : {};
    return {
      version: 2,
      recruited: [...new Set(value.recruited.filter(isFriend))] as FriendId[],
      found: Array.isArray(value.found) ? [...new Set(value.found.filter(isFriend))] as FriendId[] : [],
      flags: value.flags.filter((flag: unknown) => typeof flag === 'string'),
      scores: {
        cards: Number.isFinite(scores.cards) ? scores.cards : undefined,
        band: Number.isFinite(scores.band) ? scores.band : undefined,
        seekSeconds: Number.isFinite(scores.seekSeconds) ? scores.seekSeconds : undefined,
        firstFound: isFriend(scores.firstFound) ? scores.firstFound : undefined,
        lastFound: isFriend(scores.lastFound) ? scores.lastFound : undefined,
      },
      nickname: typeof value.nickname === 'string' ? value.nickname.slice(0, 8) : '',
      fullname: typeof value.fullname === 'string' ? value.fullname.slice(0, 8) : '',
    };
  } catch { return null; }
}

function browserStorage(): StorageLike | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

export class StoryProgress {
  private state: StorySave = fresh();
  persistenceAvailable: boolean;
  invalidSave = false;

  constructor(private readonly storage: StorageLike | null = browserStorage()) {
    this.persistenceAvailable = storage !== null;
    try {
      const raw = storage?.getItem(PROGRESS_SAVE_KEY) ?? null;
      const parsed = parseStorySave(raw);
      if (raw && !parsed) this.invalidSave = true;
      if (parsed) this.state = parsed;
    } catch { this.persistenceAvailable = false; }
  }
  get recruited(): readonly FriendId[] { return this.state.recruited; }
  get found(): readonly FriendId[] { return this.state.found; }
  get flagList(): readonly string[] { return this.state.flags; }
  get scores(): Readonly<StorySave['scores']> { return this.state.scores; }
  get nickname(): string { return this.state.nickname; }
  get fullname(): string { return this.state.fullname; }
  get hasProgress(): boolean { return this.state.flags.length > 0 || this.state.recruited.length > 0; }
  has(flag: string): boolean { return this.state.flags.includes(flag); }
  flag(flag: string): void { if (!this.has(flag)) { this.state.flags.push(flag); this.persist(); } }
  unflag(flag: string): void { const i = this.state.flags.indexOf(flag); if (i >= 0) { this.state.flags.splice(i, 1); this.persist(); } }
  recruit(id: FriendId): void { if (!this.state.recruited.includes(id)) { this.state.recruited.push(id); this.persist(); } }
  find(id: FriendId): void {
    if (this.state.found.includes(id)) return;
    this.state.found.push(id);
    if (!this.state.scores.firstFound) this.state.scores.firstFound = id;
    this.state.scores.lastFound = id;
    this.persist();
  }
  score(key: 'cards' | 'band' | 'seekSeconds', value: number): void { this.state.scores[key] = value; this.persist(); }
  setNames(nickname: string, fullname: string): void { this.state.nickname = nickname.slice(0, 8); this.state.fullname = fullname.slice(0, 8); this.persist(); }
  restart(): void {
    const { nickname, fullname } = this.state;
    this.state = { ...fresh(), nickname, fullname };
    try { this.storage?.removeItem(PROGRESS_SAVE_KEY); } catch { this.persistenceAvailable = false; }
    this.persist();
  }
  snapshot(): StorySave { return JSON.parse(JSON.stringify(this.state)); }
  private persist(): void {
    if (!this.storage) return;
    try { this.storage.setItem(PROGRESS_SAVE_KEY, JSON.stringify(this.state)); this.persistenceAvailable = true; }
    catch { this.persistenceAvailable = false; }
  }
}
