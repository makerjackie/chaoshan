/**
 * The cut of the promo (v2, about 88 s). The music only opens and closes the film (the first bars
 * of edits/beats.json's track under the title and the first jump, its last ten seconds under the
 * end card); in between the planet is heard through the game's own field recordings: granny's
 * song and the tea, a 1956 zheng record in the house, a Shantou street and the grass-jelly call
 * under the arcades, the market's cries, gulls and engines at the harbor, a 1965 Teochew opera
 * at the temple, wind and birds on the tea hill, the yingge drums, gongs and firecrackers. The
 * narration is placed sentence by sentence; every bed ducks under it.
 */
import vo from '../public/voice/vo-zh-v2.json'

export const FPS = 30
export const f = (s: number) => Math.round(s * FPS)

export interface Shot { id: string; at: number; end: number; offset?: number; flash?: boolean }
export interface Caption { text: string; from: number; to: number }
export interface Sound { src: string; at: number; volume?: number; trim?: number; length?: number; loop?: boolean; fade?: number }
export interface Line { from: number; to: number; at: number }

/** Shots in film order: [footage, cut in, cut out, offset into the footage, white flash at the cut in]. */
const CUTS: [string, number, number, number?, boolean?][] = [
  ['planet', 0, 4.85, 0],
  // the first jump: the place list, the globe turns, 去, and down to granny's yard
  ['jump-laocuo', 4.85, 7.05, 0.3],
  ['jump-laocuo', 7.05, 10, 3.4, true],
  ['tea', 10, 16, 0.4],
  // the old grass-jelly seller on his round: his own call, no narration
  ['caoguo', 16, 26, 0.1],
  ['home', 26, 34, 0.1],
  // the second jump: to the arcade street, landing at the beef-ball shop
  ['jump-qilou', 34, 36.2, 0.3],
  ['jump-qilou', 36.2, 39.8, 3.4, true],
  ['beefball', 39.8, 43.8, 0.0],
  ['market2', 43.8, 49.8, 0.0],
  // the third jump: across the sea of fields to the harbor
  ['jump-harbor', 49.8, 52, 0.3],
  ['jump-harbor', 52, 55, 3.6, true],
  ['harbor', 55, 59.5, 0.5],
  ['temple', 59.5, 65.5, 0.0],
  ['teahill', 65.5, 71, 0.3],
  ['troupe', 71, 73.6, 0.1],
  ['troupe', 73.6, 76.2, 3.95],
  ['book', 76.2, 81.4, 0.0],
  ['dusk', 81.4, 86.6, 0.3],
  ['fireworks', 86.6, 89.2, 0.0],
  ['end', 89.2, 98, 0.0],
]
export const DURATION = 98.0

/** Where each narration sentence starts on the timeline. */
const LINE_AT = [0.7, 10.5, 26.6, 34.3, 40.1, 44.85, 52.2, 59.9, 65.8, 71.3, 76.6, 82.0, 90.2]

interface Word { word: string; startTime: number; endTime: number }
// (the file also holds one whole-text entry with no word timings: left out)
const sentences = (vo as { sentences: { text: string; words: Word[] }[] }).sentences.filter((s) => s.words.length > 0)

export const LINES: Line[] = sentences.map((s, i) => ({
  from: s.words[0].startTime,
  to: s.words[s.words.length - 1].endTime + 0.12,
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

/** The game's own recordings (public/audio/cs; sources in docs/ASSETS.md). Beds loop and fade. */
export const SOUNDS: Sound[] = [
  // granny's yard: her song, a rooster, the tea
  { src: 'rooster', at: 9.9, volume: 0.35, length: 3 },
  { src: 'grandma-song', at: 10.0, volume: 0.42, length: 6.4, fade: 0.6 },
  { src: 'tea-a', at: 12.2, volume: 0.7, length: 3.5 },
  // the grass-jelly seller (Bilibili 伙猴一城一味): both takes of his call in Teochew, in full
  { src: 'caoguo-a', at: 16.3, volume: 1.0, length: 5.3 },
  { src: 'caoguo-b', at: 21.5, volume: 0.95, length: 4.7 },
  { src: 'breeze-loop', at: 16.0, volume: 0.25, length: 10.0, fade: 0.6 },
  { src: 'birds-loop', at: 16.0, volume: 0.18, length: 10.0, fade: 0.6 },
  // the house: a zheng record (Guo Ying, 1956) on the radio, quiet
  { src: 'zheng-loop', at: 26, volume: 0.32, length: 8.2, fade: 0.8, trim: 4 },
  // the jump: the place list and 去
  { src: 'ui-tap', at: 34.2, volume: 0.8 },
  { src: 'ui-tap', at: 35.7, volume: 0.8 },
  // the arcades: a Shantou street, the beef pounding, the grass-jelly call in Teochew
  { src: 'street-loop', at: 36.2, volume: 0.5, length: 7.7, fade: 0.5, loop: true },
  { src: 'pound', at: 39.9, volume: 0.5, length: 3.3 },
  { src: 'douhua-d', at: 42.75, volume: 1.0, length: 1.95 },
  // the market: the crowd, the loudspeaker hawker in Teochew, geese, hens
  { src: 'market-loop', at: 43.8, volume: 0.45, length: 6.1, fade: 0.5, loop: true },
  { src: 'chickens-loop', at: 43.8, volume: 0.3, length: 6.0, fade: 0.5 },
  { src: 'hawker-loop', at: 47.3, volume: 0.85, length: 2.6, fade: 0.4 },
  { src: 'goose-b', at: 45.2, volume: 0.45 },
  // the third jump and the harbor: water, gulls, a fishing boat's engine
  { src: 'ui-tap', at: 50, volume: 0.8 },
  { src: 'ui-tap', at: 51.5, volume: 0.8 },
  { src: 'harbor-loop', at: 52, volume: 0.5, length: 7.6, fade: 0.6, loop: true },
  { src: 'waves-loop', at: 52, volume: 0.35, length: 7.6, fade: 0.6 },
  { src: 'gull-a', at: 53, volume: 0.5 },
  { src: 'gull-b', at: 56.8, volume: 0.45 },
  { src: 'engine-loop', at: 55, volume: 0.22, length: 4.5, fade: 0.5 },
  // the temple: the bell, then a 1965 Teochew opera record from the stage
  { src: 'temple-bell', at: 59.55, volume: 0.45, length: 3 },
  { src: 'opera-loop', at: 59.8, volume: 0.6, length: 5.8, fade: 0.5, trim: 6 },
  // the tea hill: wind, bulbuls, magpie-robins
  { src: 'breeze-loop', at: 65.5, volume: 0.4, length: 5.6, fade: 0.6 },
  { src: 'bulbul-loop', at: 65.6, volume: 0.45, length: 5.4, fade: 0.5 },
  { src: 'birds-loop', at: 67.5, volume: 0.3, length: 3.6, fade: 0.5 },
  // the troupe: the yingge drums and the crowd's chant
  { src: 'yingge-loop', at: 71, volume: 0.6, length: 5.2, fade: 0.4 },
  { src: 'yingge-chant', at: 73.4, volume: 0.55, length: 2.8, fade: 0.4 },
  // the book
  { src: 'ui-tap', at: 76.55, volume: 0.8 },
  { src: 'ui-tap', at: 78.25, volume: 0.8 },
  { src: 'ui-tap', at: 79.7, volume: 0.8 },
  // dusk: Chaozhou gongs and drums far off, firecrackers in the villages
  { src: 'daluogu-loop', at: 81.4, volume: 0.42, length: 5.3, fade: 0.5 },
  { src: 'firecrackers-far', at: 83.5, volume: 0.35, length: 3.2, fade: 0.5 },
  // night: fireworks, then a string of firecrackers as the card comes up
  { src: 'firework', at: 86.65, volume: 0.6 },
  { src: 'firework', at: 87.6, volume: 0.55 },
  { src: 'firework', at: 88.5, volume: 0.6 },
  { src: 'firecracker-burst', at: 89.4, volume: 0.32, length: 2.8, fade: 0.6 },
]

/** The music track (seconds into it) under the title and the first jump, and under the ending. */
export const MUSIC = [
  { at: 0, from: 0, length: 10.2, fadeOut: 1.6, fadeIn: 0, volume: 0.5 },
  { at: 88.0, from: 50.0, length: 10.0, fadeIn: 1.2, fadeOut: 0, volume: 0.45 },
]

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
