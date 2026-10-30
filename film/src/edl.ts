/**
 * The cut of the promo (v2, about 88 s). The music only opens and closes the film (the first bars
 * of edits/beats.json's track under the title and the first jump, its last ten seconds under the
 * end card); in between the planet is heard through the game's own field recordings: granny's
 * song and the tea, a 1956 zheng record in the house, a Shantou street and the grass-jelly calls
 * on the village road and under the arcades, the market's cries, gulls and engines at the harbor, a 1965 Teochew opera
 * at the temple, wind and birds on the tea hill, the yingge drums, gongs and firecrackers. The
 * narration is placed sentence by sentence; every bed ducks under it.
 */
import vo from '../public/voice/vo-zh-v2.json'

export const FPS = 30
export const f = (s: number) => Math.round(s * FPS)

export interface Shot { id: string; at: number; end: number; offset?: number; flash?: boolean }
export interface Caption { text: string; from: number; to: number }
export interface Sound { src: string; at: number; volume?: number; trim?: number; length?: number; loop?: boolean; fade?: number; music?: boolean }
export interface Line { from: number; to: number; at: number }

/** Shots in film order: [footage, cut in, cut out, offset into the footage, white flash at the cut in]. */
const CUTS: [string, number, number, number?, boolean?][] = [
  // the hook: four of the best moments on the music's opening beats, then the planet and its name
  ['hook', 0, 1.1, 1.7],
  ['troupe', 1.1, 1.95, 3.75],
  ['market2', 1.95, 2.75, 3.0],
  ['fireworks', 2.75, 3.6, 1.2],
  ['planet', 3.6, 8.0, 0],
  // the first jump: the place list, the globe turns, 去, and down to granny's yard
  ['jump-laocuo', 8.0, 10.2, 0.3],
  ['jump-laocuo', 10.2, 13.1, 3.4, true],
  ['tea', 13.1, 19.1, 0.4],
  // the old grass-jelly seller on his round: one call of his, no narration
  ['caoguo', 19.1, 23.4, 0.3],
  ['home', 23.4, 29.6, 0.1],
  // the second jump: to the arcade street, landing at the beef-ball shop (cut before the camera meets a pillar)
  ['jump-qilou', 29.6, 31.8, 0.3],
  ['jump-qilou', 31.8, 33.9, 3.4, true],
  ['beefball', 33.9, 38.0, 0.0],
  ['market2', 38.0, 43.5, 0.0],
  // the third jump: across the sea of fields to the harbor (the landing is short: a tree fills the end of it)
  ['jump-harbor', 43.5, 45.7, 0.3],
  ['jump-harbor', 45.7, 46.6, 3.6, true],
  ['harbor', 46.6, 51.2, 0.5],
  ['temple', 51.2, 56.0, 0.3],
  ['teahill', 56.0, 61.0, 0.3],
  ['troupe', 61.0, 63.4, 0.1],
  ['troupe', 63.4, 66.0, 3.95],
  ['book', 66.0, 71.2, 0.0],
  ['dusk', 71.2, 76.4, 0.3],
  ['fireworks', 76.4, 79.0, 0.0],
  ['end', 79.0, 87.5, 0.0],
]
export const DURATION = 87.5

/** Where each narration sentence starts on the timeline. */
const LINE_AT = [0.35, 13.6, 24.0, 29.9, 34.25, 38.75, 46.0, 51.6, 56.3, 61.3, 66.4, 71.8, 80.0]

interface Word { word: string; startTime: number; endTime: number }
// (the file also holds one whole-text entry with no word timings: left out)
const sentences = (vo as { sentences: { text: string; words: Word[] }[] }).sentences.filter((s) => s.words.length > 0)

export const LINES: Line[] = sentences.map((s, i) => ({
  from: s.words[0].startTime,
  // (the word timings end before a syllable's tail has died away: keep half a second more)
  to: s.words[s.words.length - 1].endTime + 0.5,
  at: LINE_AT[i],
}))

/** Subtitle phrases: split at Chinese punctuation, timed by the words they hold. */
const BREAK = /[，、：！。—]/
function phrases(): Caption[] {
  const out: Caption[] = []
  sentences.forEach((s, i) => {
    if (i === sentences.length - 1) return // the end card says it
    const shift = LINE_AT[i] - s.words[0].startTime
    let text = '', from = -1, to = 0
    const flush = (keep = '') => {
      const t = text + keep
      if (t.trim()) out.push({ text: t, from: from + shift, to: to + shift })
      text = ''; from = -1
    }
    for (const w of s.words) {
      // a token is a character, possibly with the punctuation after it (人，), or punctuation alone
      const chars = w.word.replace(/[，、：！。—]/g, '')
      if (chars) {
        if (from < 0) from = w.startTime
        text += chars
        to = w.endTime
      }
      if (BREAK.test(w.word)) flush(w.word.includes('！') ? '！' : '')
    }
    flush()
  })
  for (let i = 0; i < out.length; i++) {
    const next = out[i + 1]
    out[i].to = next && next.from - out[i].to < 0.6 ? next.from : out[i].to + 0.35
  }
  return out
}
export const CAPTIONS = phrases()

/** Chaoshan words are set in gold in the subtitles. */
export const GOLD = ['胶己人', '潮汕小星球', '阿嬷', '工夫茶', '来坐', '食茶', '下山虎', '八仙桌', '牛肉丸', '红头船', '下南洋', '老爷宫', '潮剧', '茶山', '田洋', '孥仔', '英歌脸', '游神', '潮汕味', '老物件', '全览']

export const SHOTS: Shot[] = CUTS.map(([id, at, end, offset, flash]) => ({ id, at, end, offset, flash }))

/** The game's own recordings (public/audio/cs; sources in docs/ASSETS.md). Beds loop and fade.
 * `music: false` = the music does not step back for it (the hook, the fireworks at the end). */
export const SOUNDS: Sound[] = [
  // the hook
  { src: 'firework', at: 0.15, volume: 0.45, music: false },
  { src: 'yingge-chant', at: 1.1, volume: 0.5, length: 0.85, fade: 0.15, music: false },
  { src: 'firework', at: 2.8, volume: 0.5, music: false },
  // the first jump: the place list and 去
  { src: 'ui-tap', at: 8.2, volume: 0.8, music: false },
  { src: 'ui-tap', at: 9.7, volume: 0.8, music: false },
  // granny's yard: her song, a rooster, the tea
  { src: 'rooster', at: 13.0, volume: 0.35, length: 3 },
  { src: 'grandma-song', at: 13.1, volume: 0.42, length: 6.1, fade: 0.6 },
  { src: 'tea-a', at: 15.3, volume: 0.7, length: 3.5 },
  // the grass-jelly seller: one 「豆花～草粿～」, 团子手's own recording (Douyin 7267978478341999884)
  { src: 'breeze-loop', at: 19.1, volume: 0.25, length: 4.3, fade: 0.6 },
  { src: 'birds-loop', at: 19.1, volume: 0.18, length: 4.3, fade: 0.6 },
  { src: 'caoguo-one', at: 19.8, volume: 1.0, length: 1.6 },
  // the house: a zheng record (Guo Ying, 1956) on the radio, quiet
  { src: 'zheng-loop', at: 23.4, volume: 0.32, length: 6.3, fade: 0.8, trim: 4 },
  // the second jump
  { src: 'ui-tap', at: 29.8, volume: 0.8, music: false },
  { src: 'ui-tap', at: 31.3, volume: 0.8, music: false },
  // the arcades: a Shantou street, the beef pounding, the grass-jelly call in Teochew
  { src: 'street-loop', at: 31.8, volume: 0.5, length: 6.2, fade: 0.5, loop: true },
  { src: 'pound', at: 34.0, volume: 0.5, length: 3.3 },
  { src: 'douhua-d', at: 36.95, volume: 1.0, length: 1.95 },
  // the market: the crowd, the loudspeaker hawker in Teochew, geese, hens
  { src: 'market-loop', at: 38.0, volume: 0.45, length: 5.5, fade: 0.5, loop: true },
  { src: 'chickens-loop', at: 38.0, volume: 0.3, length: 5.5, fade: 0.5 },
  { src: 'goose-b', at: 39.4, volume: 0.45 },
  { src: 'hawker-loop', at: 41.6, volume: 0.85, length: 1.9, fade: 0.3 },
  // the third jump and the harbor: water, gulls, a fishing boat's engine
  { src: 'ui-tap', at: 43.7, volume: 0.8, music: false },
  { src: 'ui-tap', at: 45.2, volume: 0.8, music: false },
  { src: 'harbor-loop', at: 45.7, volume: 0.5, length: 5.5, fade: 0.6, loop: true },
  { src: 'waves-loop', at: 45.7, volume: 0.35, length: 5.5, fade: 0.6 },
  { src: 'gull-a', at: 46.7, volume: 0.5 },
  { src: 'gull-b', at: 49.8, volume: 0.45 },
  { src: 'engine-loop', at: 46.7, volume: 0.22, length: 4.5, fade: 0.5 },
  // the temple: the bell, then a 1965 Teochew opera record from the stage
  { src: 'temple-bell', at: 51.25, volume: 0.45, length: 3 },
  { src: 'opera-loop', at: 51.5, volume: 0.6, length: 4.5, fade: 0.5, trim: 6 },
  // the tea hill: wind, bulbuls, magpie-robins
  { src: 'breeze-loop', at: 56.0, volume: 0.4, length: 5.0, fade: 0.6 },
  { src: 'bulbul-loop', at: 56.1, volume: 0.45, length: 4.9, fade: 0.5 },
  { src: 'birds-loop', at: 58.0, volume: 0.3, length: 3.0, fade: 0.5 },
  // the troupe: the yingge drums and the crowd's chant
  { src: 'yingge-loop', at: 61.0, volume: 0.6, length: 5.0, fade: 0.4 },
  { src: 'yingge-chant', at: 63.2, volume: 0.55, length: 2.8, fade: 0.4 },
  // the book
  { src: 'ui-tap', at: 66.35, volume: 0.8, music: false },
  { src: 'ui-tap', at: 68.05, volume: 0.8, music: false },
  { src: 'ui-tap', at: 69.5, volume: 0.8, music: false },
  // dusk: Chaozhou gongs and drums far off, firecrackers in the villages
  { src: 'daluogu-loop', at: 71.2, volume: 0.42, length: 5.2, fade: 0.5 },
  { src: 'firecrackers-far', at: 73.3, volume: 0.35, length: 3.1, fade: 0.5 },
  // night: fireworks, then a string of firecrackers as the card comes up
  { src: 'firework', at: 76.45, volume: 0.6, music: false },
  { src: 'firework', at: 77.4, volume: 0.55, music: false },
  { src: 'firework', at: 78.3, volume: 0.6, music: false },
  { src: 'firecracker-burst', at: 79.2, volume: 0.32, length: 2.8, fade: 0.6, music: false },
]

/** The music runs under the whole film: the track's first 46 s, then its last 43.5 s (crossfaded,
 * so it ends on its own ending under the end card). */
export const MUSIC = [
  { at: 0, from: 0, length: 46.0, fadeIn: 0, fadeOut: 2.0 },
  { at: 44.0, from: 16.5, length: 43.5, fadeIn: 2.0, fadeOut: 0 },
]
/** Music level: up where nothing else is heard; far under the field recordings and the voice. */
export function musicLevel(t: number): number {
  const BASE = 0.42
  let busy = 0
  for (const x of SOUNDS) {
    if (x.music === false) continue
    const len = x.length ?? 4
    const k = Math.min(1, (t - x.at + 0.4) / 0.4, (x.at + len + 0.5 - t) / 0.5)
    if (k > 0) busy = Math.max(busy, Math.min(1, k))
  }
  return BASE * (1 - 0.8 * busy) * duck(t, 0.4)
}

/** How much a bed ducks under the narration at t (1 = not at all). */
export function duck(t: number, amount = 0.55): number {
  let v = 1
  for (const l of LINES) {
    const a = l.at - 0.15, b = l.at + (l.to - l.from) + 0.2
    const k = Math.min(1, (t - (a - 0.25)) / 0.25, (b + 0.35 - t) / 0.35)
    if (k > 0) v = Math.min(v, 1 - (1 - amount) * Math.min(1, k))
  }
  return v
}
