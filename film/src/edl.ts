/**
 * The cut of the promo: shots on the music's bar lines (edits/beats.json: 92 BPM, a bar is
 * about 2.59 s), the narration placed sentence by sentence just after a cut, subtitles split
 * into phrases from the narration's own word timings, real field recordings from the game as
 * sound effects, and the music ducked under the voice.
 */
import vo from '../public/voice/vo-zh.json'

export const FPS = 30
export const f = (s: number) => Math.round(s * FPS)

export interface Shot { id: string; at: number; end: number; offset?: number }
export interface Caption { text: string; from: number; to: number }
export interface Sound { src: string; at: number; volume?: number; trim?: number; length?: number }
export interface Line { from: number; to: number; at: number }

/** Shots in film order: [footage id, cut in, cut out, offset into the footage]. */
const CUTS: [string, number, number, number?][] = [
  ['hook', 0, 4.85],
  ['planet', 4.85, 10.05],
  ['tea', 10.05, 15.23],
  ['qilou', 15.23, 16.9, 0.05],
  ['beefball', 16.9, 20.41, 0.2],
  ['troupe', 20.41, 23.0, 0.1],
  ['troupe', 23.0, 25.59, 3.95],
  ['home', 25.59, 33.37],
  ['market', 33.37, 34.5],
  ['dog', 34.5, 38.55],
  ['book', 38.55, 43.72],
  ['dusk', 43.72, 48.9, 0.3],
  ['fireworks', 48.9, 51.48],
  ['end', 51.48, 59.3],
]
export const DURATION = 59.3

/** Where each narration sentence starts on the timeline. */
const LINE_AT = [0.45, 5.25, 10.4, 15.45, 21.6, 25.95, 33.65, 38.85, 44.0, 52.0]

interface Word { word: string; startTime: number; endTime: number }
// (the file also holds one whole-text entry with no word timings: left out)
const sentences = (vo as { sentences: { text: string; words: Word[] }[] }).sentences.filter((s) => s.words.length > 0)

/** Each sentence's span inside the narration file, and where it plays. */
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
      const t = (text + keep).replace(/[，、：。]$/, '').replace(/^——/, '')
      if (t.replace(/[—]/g, '').trim()) out.push({ text: t, from: from + shift, to: to + shift })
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
  // each phrase stays until the next one starts (or a beat after it ends)
  for (let i = 0; i < out.length; i++) {
    const next = out[i + 1]
    out[i].to = next && next.from - out[i].to < 0.6 ? next.from : out[i].to + 0.35
  }
  return out
}
export const CAPTIONS = phrases()

/** Words in Teochew (or about Chaoshan) are set in gold in the subtitles. */
export const GOLD = ['胶己人', '营老爷', '潮汕小星球', '阿嬷', '来坐', '食茶', '牛肉丸', '豆花草粿', '孥仔', '英歌队', '下山虎', '八仙桌', '田园犬', '白鹭', '潮汕味', '老物件', '英歌脸', '游神']

export const SHOTS: Shot[] = CUTS.map(([id, at, end, offset]) => ({ id, at, end, offset }))

/** The game's own field recordings (public/audio/cs, see docs/ASSETS.md) as effects. */
export const SOUNDS: Sound[] = [
  { src: 'yingge-loop', at: 0, volume: 0.55, length: 4.9 },
  { src: 'yingge-chant', at: 1.3, volume: 0.5, length: 3.6 },
  { src: 'firework', at: 0.15, volume: 0.45 },
  { src: 'firework', at: 1.65, volume: 0.4 },
  { src: 'firework', at: 3.35, volume: 0.45 },
  { src: 'tea-a', at: 10.3, volume: 0.6 },
  { src: 'pound', at: 17.0, volume: 0.55, length: 3.2 },
  { src: 'douhua-d', at: 20.3, volume: 1.0, length: 1.6 },
  { src: 'kids-laugh', at: 21.0, volume: 0.35, length: 3.0 },
  { src: 'goose-a', at: 34.1, volume: 0.6 },
  { src: 'dog-a', at: 35.2, volume: 0.65 },
  { src: 'ui-tap', at: 40.25, volume: 0.8 },
  { src: 'ui-tap', at: 42.05, volume: 0.8 },
  { src: 'daluogu-loop', at: 43.72, volume: 0.35, length: 5.2 },
  { src: 'firework', at: 48.95, volume: 0.55 },
  { src: 'firework', at: 49.9, volume: 0.5 },
  { src: 'firework', at: 50.8, volume: 0.55 },
  { src: 'firecracker-burst', at: 51.5, volume: 0.35, length: 2.5 },
]

/** Music level at time t: full between lines, ducked under the narration, up for the ending. */
export function musicVolume(t: number): number {
  const BASE = 0.62, DUCK = 0.26
  let v = BASE
  for (const l of LINES) {
    const a = l.at - 0.2, b = l.at + (l.to - l.from) + 0.25
    if (t > a - 0.25 && t < b + 0.35) {
      const k = Math.min(1, (t - (a - 0.25)) / 0.25, (b + 0.35 - t) / 0.35)
      v = Math.min(v, BASE + (DUCK - BASE) * Math.max(0, k))
    }
  }
  // the hook opens loud; the last seconds after the voice rise to the music's own ending
  if (t < 0.45) v = BASE
  if (t > 55) v = Math.max(v, 0.7)
  return v
}
