/**
 * The music-only cut (40.6 s): no narration, no captions, the planet shown off for itself on the
 * beat of an AI-made 国潮 track (public/music/cool-b.wav, 110 BPM, beats in edits/beats-cool-b.json).
 * The track jumps from its beat 60 to its beat 132 (the most self-similar join that leaves its own
 * ending; cut sample-exact into public/music/cool-b-short.wav), so it ends under the night planet.
 * Every cut is on a beat; the troupe's stick clacks are on the beat. The game's own recordings are
 * the point: the music steps well back under every one of them.
 */
import beatsFile from '../edits/beats-cool-b.json'
import type { Shot, Sound } from './edl'

export const FPS = 30
const B = beatsFile.beats
/** The music's join: film beat 60 is the track's beat 132. */
const JOIN = 60, SKIP = 72
export const CUT_AT = B[JOIN], RESUME = B[JOIN + SKIP]
/** Film time of film beat i (fractions between beats). */
export const beat = (i: number): number => {
  const k = Math.floor(i), fr = i - k
  if (fr) return beat(k) + fr * (beat(k + 1) - beat(k))
  return k < JOIN ? B[k] : B[k + SKIP] - (RESUME - CUT_AT)
}
/** public/music/cool-b-short.wav (ffmpeg: the track to beat 60 + 20 ms, 40 ms crossfade, from beat 132 − 20 ms) is 40.63 s. */
export const DURATION = 40.6

export type PureShot = Shot & { rate?: number }
/** [footage, from beat, to beat, offset into the footage, white flash at the cut in, playback rate]. The first shot starts at 0. */
const CUTS: [string, number, number, number, boolean?, number?][] = [
  // cold open: the troupe's sticks at night under the lanterns, fireworks behind (clacks land on the beats)
  ['open', -1, 4, 0.015],
  // from space down into granny's yard; the name over the planet
  ['dive', 4, 12, 0.1],
  ['granny', 12, 14, 0.6],
  // the grass-jelly seller comes up the road: one call of his
  ['caoguo', 14, 18, 0.0],
  // inside the full-size house (after the doorway's fade)
  ['home', 18, 20, 2.3],
  // the globe: 去 and the fall (cut before the camera reaches the ground), the landing at the beef-ball shop
  ['jump', 20, 23, 0.8],
  ['jump', 23, 26, 3.2, true],
  ['market', 26, 28, 0.8],
  ['harbor', 28, 30, 1.0],
  ['temple', 30, 32, 1.0],
  ['teahill', 32, 34, 1.0],
  ['pagoda', 34, 36, 1.0],
  // the afternoon turns into night, faster than it was filmed
  ['timelapse', 36, 42, 0.05, false, 1.8],
  ['bluehour', 42, 44, 1.0],
  // the dance at the station (offset 0.2: the footage's clacks fall on the beats)
  ['dance-wide', 44, 48, 0.2],
  ['dance-face', 48, 50, 1.29],
  ['dance-top', 50, 54, 0.2],
  ['fireworks', 54, 58, 0.8],
  ['end', 58, 999, 0.0],
]

export const SHOTS: PureShot[] = CUTS.map(([id, a, b, offset, flash, rate]) => ({
  id, at: a < 0 ? 0 : +beat(a).toFixed(3), end: b > 900 ? DURATION : +beat(b).toFixed(3), offset, flash, rate,
}))
const shot = (id: string, n = 0) => SHOTS.filter((s) => s.id === id)[n]
/** Film time of a moment `t` seconds into a shot's footage. */
const inShot = (id: string, t: number, n = 0) => { const s = shot(id, n); return +(s.at + (t - (s.offset ?? 0)) / (s.rate ?? 1)).toFixed(3) }

/** Place names, set small in the corner as each place comes up. */
export const PLACES: { text: string; at: number; to: number }[] = [
  ['阿嬷家', 'granny', 'home'], ['骑楼街', 'jump', 'jump', 1, 1], ['菜市场', 'market', 'market'], ['渔港', 'harbor', 'harbor'],
  ['老爷宫', 'temple', 'temple'], ['茶山', 'teahill', 'teahill'], ['塔', 'pagoda', 'pagoda'],
].map(([text, a, b, n, m]) => ({ text: text as string, at: shot(a as string, (n as number) ?? 0).at, to: shot(b as string, (m as number) ?? 0).end }))

const clacksIn = (id: string, first: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ src: 'clack', at: inShot(id, first + i * 0.5457), volume: 1.0, length: 0.45, duck: 0.45 }))
    .filter((x) => x.at >= shot(id).at - 0.01 && x.at < shot(id).end)
const span = (a: number, b: number) => ({ at: beat(a), length: beat(b) - beat(a) })

/** `duck`: the music's level while the sound plays (1 = untouched). The real sounds sit on top. */
export const SOUNDS: (Sound & { duck?: number })[] = [
  // the cold open
  ...clacksIn('open', 0.2, 8),
  { src: 'firework', at: 0.0, volume: 1.0, length: 3.5, duck: 0.45 },
  { src: 'firework', at: 1.6, volume: 1.0, length: 1.9, duck: 0.45 },
  // the dive: wind on the way down, a rooster and birds in the yard
  { src: 'breeze-loop', ...span(6, 12), volume: 1.0, fade: 1.0, duck: 0.4 },
  { src: 'rooster', at: beat(10.5), volume: 0.7, length: 2.6, duck: 0.3 },
  { src: 'birds-loop', ...span(10, 14), volume: 0.5, fade: 0.6, duck: 0.4 },
  // granny: the tea
  { src: 'tea-a', ...span(12, 14), volume: 1.0, fade: 0.2, duck: 0.3 },
  // the grass-jelly seller: 团子手's own 「豆花～草粿～」 (Douyin 7267978478341999884), once
  { src: 'caoguo-one', at: beat(14.5), volume: 1.0, length: 1.6, duck: 0.15 },
  // the house: a zheng record on the radio
  { src: 'zheng-loop', ...span(18, 20), volume: 1.0, fade: 0.15, trim: 4, duck: 0.15 },
  // the globe: 去, then the arcade street and the beef-ball man
  { src: 'ui-tap', at: inShot('jump', 1.8), volume: 1.0, duck: 0.6, length: 0.5 },
  { src: 'street-loop', ...span(23, 26), volume: 0.75, fade: 0.2, loop: true, duck: 0.3 },
  { src: 'pound', ...span(23.5, 26), volume: 0.8, duck: 0.3 },
  // the market: the loudspeaker hawker in Teochew
  { src: 'market-loop', ...span(26, 28), volume: 0.7, fade: 0.15, loop: true, duck: 0.25 },
  { src: 'hawker-loop', ...span(26.3, 28), volume: 1.0, fade: 0.15, duck: 0.2 },
  // the harbor: gulls and the junk's horn
  { src: 'waves-loop', ...span(28, 30), volume: 0.6, fade: 0.15, duck: 0.3 },
  { src: 'gull-a', at: beat(28.2), volume: 0.8, length: 1.2, duck: 0.3 },
  { src: 'junk-horn', ...span(28.8, 30), volume: 0.7, fade: 0.2, duck: 0.3 },
  // the temple: the opera from the stage
  { src: 'opera-loop', ...span(30, 32), volume: 0.9, fade: 0.15, trim: 6, duck: 0.2 },
  // the tea hill: bulbuls
  { src: 'bulbul-loop', ...span(32, 34), volume: 1.0, fade: 0.15, duck: 0.15 },
  { src: 'birds-loop', ...span(32, 34), volume: 0.8, fade: 0.15, duck: 0.15 },
  // the pagoda: the temple bell on the hill
  { src: 'temple-bell', ...span(34, 36), volume: 1.0, fade: 0.3, duck: 0.25 },
  // dusk: frogs as the light goes; the lanterns lit, firecrackers in the villages, kids laughing
  { src: 'frogs-loop', ...span(38.5, 42), volume: 1.0, fade: 0.6, duck: 0.3 },
  { src: 'firecrackers-far', ...span(42, 44), volume: 0.55, fade: 0.2, duck: 0.35 },
  { src: 'kids-laugh', at: beat(42.3), volume: 0.7, length: 1.7, fade: 0.3, duck: 0.35 },
  // the dance: the crowd's shout, clacks on every beat, fireworks
  { src: 'yingge-chant', at: beat(44), volume: 1.0, length: 1.4, fade: 0.2, duck: 0.35 },
  ...clacksIn('dance-wide', 0.2, 9), ...clacksIn('dance-face', 1.29, 4), ...clacksIn('dance-top', 0.2, 9),
  { src: 'firework', at: inShot('dance-top', 0.6), volume: 0.8, duck: 0.6 },
  // fireworks over the river, firecrackers under the title
  { src: 'firework', at: beat(54), volume: 0.9, duck: 0.5 },
  { src: 'firework', at: beat(56), volume: 0.85, duck: 0.5 },
  { src: 'firecracker-burst', at: beat(58), volume: 0.6, length: 3.4, fade: 0.8, duck: 0.6 },
]

/** Music level at t: up where nothing else is heard, down to each sound's `duck` while it plays. */
export function musicLevel(t: number): number {
  const BASE = 0.75
  let v = 1
  for (const x of SOUNDS) {
    const d = x.duck ?? 0.4
    if (d >= 1) continue
    const len = x.length ?? 4
    const k = Math.min(1, (t - x.at + 0.2) / 0.2, (x.at + len + 0.3 - t) / 0.3)
    if (k > 0) v = Math.min(v, 1 - (1 - d) * Math.min(1, k))
  }
  return BASE * v
}
