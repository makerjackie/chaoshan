/**
 * The music-only cut (about 71 s): no narration, no captions, the planet shown off for itself on the
 * beat of an AI-made 国潮 track (public/music/cool-b.wav, 110 BPM, beats in edits/beats-cool-b.json).
 * The track loses 16 beats (its beats 100–116, the most self-similar join; cut sample-exact into
 * public/music/cool-b-cut.wav) so it ends on its own ending under the night planet. Every cut is on a beat; the troupe's stick clacks are on the beat.
 * The game's own recordings play under each place; the music steps back for the ones that matter.
 */
import beatsFile from '../edits/beats-cool-b.json'
import type { Shot, Sound } from './edl'

export const FPS = 30
const B = beatsFile.beats
/** The music's join: film beat 100 is the track's beat 116. */
const JOIN = 100, SKIP = 16
export const CUT_AT = B[JOIN], RESUME = B[JOIN + SKIP]
/** Film time of film beat i (fractions between beats). */
export const beat = (i: number): number => {
  const k = Math.floor(i), fr = i - k
  if (fr) return beat(k) + fr * (beat(k + 1) - beat(k))
  return k < JOIN ? B[k] : B[k + SKIP] - (RESUME - CUT_AT)
}
/** public/music/cool-b-cut.wav (ffmpeg: the track to beat 100 + 20 ms, 40 ms crossfade, from beat 116 − 20 ms) is 71.17 s. */
export const DURATION = 71.1

/** [footage, from beat, to beat, offset into the footage, white flash at the cut in]. The first shot starts at 0. */
const CUTS: [string, number, number, number?, boolean?][] = [
  // cold open: the troupe's sticks at night under the lanterns, fireworks behind (clacks land on the beats)
  ['open', -1, 4, 0.015],
  // from space down into granny's yard; the name over the planet
  ['dive', 4, 12, 0.1],
  ['granny', 12, 16, 0.6],
  // the grass-jelly seller comes up the road: one call of his
  ['caoguo', 16, 20, 0.0],
  // inside the full-size house (from just after the doorway's fade)
  ['home', 20, 26, 1.95],
  ['roofs', 26, 32, 0.4],
  // the globe: 骑楼街, 去, the fall (cut before the camera reaches the ground), and the landing
  ['jump', 32, 36, 0.27],
  ['jump', 36, 40, 3.2, true],
  ['beefball', 40, 44, 0.3],
  ['qilou', 44, 48, 0.9],
  ['market', 48, 52, 0.4],
  ['harbor', 52, 56, 0.3],
  ['temple', 56, 60, 0.3],
  ['teahill', 60, 64, 0.3],
  ['citang', 64, 68, 0.3],
  ['pagoda', 68, 72, 0.3],
  // the afternoon turns into night
  ['timelapse', 72, 80, 0.2],
  ['bluehour', 80, 84, 0.3],
  // the dance at the station (offset 0.2: the footage's clacks fall on the beats)
  ['dance-wide', 84, 92, 0.2],
  ['dance-face', 92, 96, 0.2],
  ['dance-top', 96, 104, 0.2],
  ['fireworks', 104, 110, 0.3],
  ['end', 110, 999, 0.0],
]

export const SHOTS: Shot[] = CUTS.map(([id, a, b, offset, flash]) => ({
  id, at: a < 0 ? 0 : +beat(a).toFixed(3), end: b > 900 ? DURATION : +beat(b).toFixed(3), offset, flash,
}))
const shot = (id: string, n = 0) => SHOTS.filter((s) => s.id === id)[n]
/** Film time of a moment `t` seconds into a shot's footage. */
const inShot = (id: string, t: number, n = 0) => { const s = shot(id, n); return +(s.at + t - (s.offset ?? 0)).toFixed(3) }

/** Place names, set small in the corner as each place comes up. */
export const PLACES: { text: string; at: number; to: number }[] = [
  ['阿嬷家', 'granny', 'home'], ['骑楼街', 'jump', 'qilou', 1], ['菜市场', 'market', 'market'], ['渔港', 'harbor', 'harbor'],
  ['老爷宫', 'temple', 'temple'], ['茶山', 'teahill', 'teahill'], ['祠堂', 'citang', 'citang'], ['塔', 'pagoda', 'pagoda'],
].map(([text, a, b, n]) => ({ text: text as string, at: shot(a as string, (n as number) ?? 0).at, to: shot(b as string).end }))

const clacksIn = (id: string, first: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ src: 'clack', at: inShot(id, first + i * 0.5457), volume: 0.85, length: 0.38, duck: 1 }))
    .filter((x) => x.at >= shot(id).at - 0.01 && x.at < shot(id).end)

/** `duck`: the music's level while the sound plays (1 = untouched). */
export const SOUNDS: (Sound & { duck?: number })[] = [
  // the cold open
  ...clacksIn('open', 0.2, 8),
  { src: 'firework', at: 0.0, volume: 0.55, duck: 1 },
  { src: 'firework', at: 1.6, volume: 0.5, duck: 1 },
  // the dive: wind on the way down, a rooster and birds in the yard
  { src: 'breeze-loop', at: beat(6), volume: 0.5, length: beat(13) - beat(6), fade: 1.2, duck: 0.8 },
  { src: 'rooster', at: beat(10.5), volume: 0.45, length: 3, duck: 0.6 },
  { src: 'birds-loop', at: beat(10), volume: 0.3, length: beat(16) - beat(10), fade: 0.8, duck: 0.8 },
  // granny: the tea
  { src: 'tea-a', at: beat(12), volume: 0.75, length: beat(16) - beat(12), fade: 0.3, duck: 0.6 },
  // the grass-jelly seller: 团子手's own 「豆花～草粿～」 (Douyin 7267978478341999884), once
  { src: 'caoguo-one', at: beat(16.5), volume: 1.0, length: 1.6, duck: 0.3 },
  // the house: a zheng record on the radio
  { src: 'zheng-loop', at: beat(20), volume: 0.45, length: beat(26) - beat(20), fade: 0.6, trim: 4, duck: 0.45 },
  { src: 'birds-loop', at: beat(26), volume: 0.35, length: beat(32) - beat(26), fade: 0.5, duck: 0.8 },
  // the globe
  { src: 'ui-tap', at: inShot('jump', 0.4), volume: 0.8, duck: 1, length: 0.5 },
  { src: 'ui-tap', at: inShot('jump', 1.8), volume: 0.8, duck: 1, length: 0.5 },
  // the arcades: the street, the pounding, the douhua call
  { src: 'street-loop', at: beat(36), volume: 0.5, length: beat(48) - beat(36), fade: 0.4, loop: true, duck: 0.65 },
  { src: 'pound', at: beat(40), volume: 0.6, length: beat(44) - beat(40), duck: 0.6 },
  { src: 'douhua-d', at: beat(45), volume: 0.9, length: 1.95, duck: 0.35 },
  // the market
  { src: 'market-loop', at: beat(48), volume: 0.5, length: beat(52) - beat(48), fade: 0.3, loop: true, duck: 0.6 },
  { src: 'hawker-loop', at: beat(49), volume: 0.8, length: beat(52) - beat(49), fade: 0.3, duck: 0.4 },
  // the harbor
  { src: 'waves-loop', at: beat(52), volume: 0.45, length: beat(56) - beat(52), fade: 0.4, duck: 0.7 },
  { src: 'gull-a', at: beat(52.5), volume: 0.55, duck: 0.6 },
  { src: 'junk-horn', at: beat(54), volume: 0.45, length: beat(56) - beat(54), fade: 0.5, duck: 0.5 },
  // the temple: bell, opera
  { src: 'temple-bell', at: beat(56), volume: 0.5, length: 2.4, fade: 0.6, duck: 0.6 },
  { src: 'opera-loop', at: beat(57), volume: 0.6, length: beat(60) - beat(57), fade: 0.4, trim: 6, duck: 0.4 },
  // the tea hill
  { src: 'bulbul-loop', at: beat(60), volume: 0.5, length: beat(64) - beat(60), fade: 0.4, duck: 0.65 },
  // the ancestral hall, the pagoda
  { src: 'muyu-knocks', at: beat(64), volume: 0.45, length: beat(68) - beat(64), fade: 0.3, duck: 0.7 },
  { src: 'breeze-loop', at: beat(68), volume: 0.45, length: beat(72) - beat(68), fade: 0.5, duck: 0.8 },
  // dusk: frogs as the light goes; the lanterns lit, firecrackers in the villages, kids laughing
  { src: 'frogs-loop', at: beat(76), volume: 0.3, length: beat(84) - beat(76), fade: 1.0, duck: 0.85 },
  { src: 'firecrackers-far', at: beat(80), volume: 0.3, length: beat(84) - beat(80), fade: 0.5, duck: 0.8 },
  { src: 'kids-laugh', at: beat(81), volume: 0.45, length: 2.2, fade: 0.4, duck: 0.7 },
  // the dance: clacks on every beat, a shout, fireworks
  ...clacksIn('dance-wide', 0.2, 9), ...clacksIn('dance-face', 0.2, 8), ...clacksIn('dance-top', 0.2, 9),
  { src: 'yingge-chant', at: beat(84), volume: 0.45, length: 1.4, fade: 0.2, duck: 0.7 },
  { src: 'firework', at: inShot('dance-wide', 0.6), volume: 0.5, duck: 1 },
  { src: 'firework', at: inShot('dance-top', 0.6), volume: 0.55, duck: 1 },
  // fireworks over the river, firecrackers under the title
  { src: 'firework', at: beat(104), volume: 0.6, duck: 1 },
  { src: 'firework', at: beat(106), volume: 0.55, duck: 1 },
  { src: 'firework', at: beat(108), volume: 0.6, duck: 1 },
  { src: 'firecracker-burst', at: beat(110), volume: 0.3, length: 3.2, fade: 0.8, duck: 1 },
]

/** Music level at t: full where nothing else is heard, down to each sound's `duck` while it plays. */
export function musicLevel(t: number): number {
  const BASE = 0.9
  let v = 1
  for (const x of SOUNDS) {
    const d = x.duck ?? 0.7
    if (d >= 1) continue
    const len = x.length ?? 4
    const k = Math.min(1, (t - x.at + 0.3) / 0.3, (x.at + len + 0.4 - t) / 0.4)
    if (k > 0) v = Math.min(v, 1 - (1 - d) * Math.min(1, k))
  }
  return BASE * v
}
