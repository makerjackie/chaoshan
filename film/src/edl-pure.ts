/**
 * The music-only cut (38.5 s): no narration, no captions, the planet shown off for itself on the
 * beat of an AI-made 国潮 track (public/music/cool-b.wav, 110 BPM, beats in edits/beats-cool-b.json).
 * The track jumps from its beat 44 to its beat 120 (a self-similar join that leaves its own ending;
 * cut sample-exact into public/music/cool-b-short.wav), so it ends under the night planet.
 * Every cut is on a beat; the troupe's stick clacks are on the beat. The game's own recordings are
 * the point: the music steps well back under every one of them, and in the sounds-of-home run
 * (a cut every two beats) each recording starts on its cut.
 */
import beatsFile from '../edits/beats-cool-b.json'
import type { Shot, Sound } from './edl'

export const FPS = 30
const B = beatsFile.beats
/** The music's join: film beat 44 is the track's beat 120. */
const JOIN = 44, SKIP = 76
export const CUT_AT = B[JOIN], RESUME = B[JOIN + SKIP]
/** Film time of film beat i (fractions between beats). */
export const beat = (i: number): number => {
  const k = Math.floor(i), fr = i - k
  if (fr) return beat(k) + fr * (beat(k + 1) - beat(k))
  return k < JOIN ? B[k] : B[k + SKIP] - (RESUME - CUT_AT)
}
/** public/music/cool-b-short.wav (ffmpeg: the track to beat 44 + 20 ms, 40 ms crossfade, from beat 120 − 20 ms) is 38.5 s. */
export const DURATION = 38.45

export type PureShot = Shot & { rate?: number; punch?: boolean }
/** [footage, from beat, to beat, offset into the footage, cut style ('flash' | 'punch'), playback rate]. */
const CUTS: [string, number, number, number, ('flash' | 'punch')?, number?][] = [
  // the hook: from space straight down into granny's yard, the name over the planet
  ['dive', 0, 6, 0.0],
  // the grass-jelly seller comes up the road: his whole 「豆花～草粿～」
  ['caoguo', 6, 14, 0.0],
  // sounds of home, a cut every two beats, each sound starting on its cut
  ['oyster', 14, 16, 0.3, 'punch'],
  ['market', 16, 18, 1.0, 'punch'],
  ['harbor', 18, 20, 1.0, 'punch'],
  ['junk-b', 20, 22, 0.8, 'punch'],
  ['temple', 22, 24, 1.0, 'punch'],
  ['home', 24, 26, 2.3, 'punch'],
  // a breath: two old men brewing tea under the banyan, from the middle distance
  ['banyan-a', 26, 30, 1.5],
  // the globe: 去 and the fall (cut before the camera reaches the ground), the landing at the beef-ball shop
  ['jump', 30, 33, 0.8],
  ['jump', 33, 35, 3.3, 'flash'],
  ['beefball', 35, 37, 0.5, 'punch'],
  ['teahill', 37, 39, 1.0],
  ['pagoda', 39, 41, 1.0],
  // the afternoon turns into night, faster than it was filmed
  ['timelapse', 41, 47, 0.05, undefined, 1.6],
  ['bluehour', 47, 51, 1.0],
  // the troupe at the station, a glimpse from above (offset puts the footage's clacks on the beats)
  ['dance-top', 51, 53, 1.29, 'punch'],
  ['fireworks', 53, 59, 0.8],
  ['end', 59, 999, 0.0],
]

export const SHOTS: PureShot[] = CUTS.map(([id, a, b, offset, style, rate]) => ({
  id, at: +beat(a).toFixed(3) * (a > 0 ? 1 : 0), end: b > 900 ? DURATION : +beat(b).toFixed(3), offset, flash: style === 'flash', punch: style === 'punch', rate,
}))
const shot = (id: string, n = 0) => SHOTS.filter((s) => s.id === id)[n]
/** Film time of a moment `t` seconds into a shot's footage. */
const inShot = (id: string, t: number, n = 0) => { const s = shot(id, n); return +(s.at + (t - (s.offset ?? 0)) / (s.rate ?? 1)).toFixed(3) }

/** Place names, set small in the corner as each place comes up. */
export const PLACES: { text: string; at: number; to: number }[] = [
  ['阿嬷家', 'caoguo', 'caoguo'], ['菜市场', 'market', 'market'], ['渔港', 'harbor', 'junk-b'], ['老爷宫', 'temple', 'temple'], ['大榕树', 'banyan-a', 'banyan-a'],
  ['骑楼街', 'jump', 'beefball', 1], ['茶山', 'teahill', 'teahill'], ['塔', 'pagoda', 'pagoda'],
].map(([text, a, b, n]) => ({ text: text as string, at: shot(a as string, (n as number) ?? 0).at, to: shot(b as string).end }))

const clacksIn = (id: string, first: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ src: 'clack', at: inShot(id, first + i * 0.5457), volume: 1.0, length: 0.45, duck: 0.45 }))
    .filter((x) => x.at >= shot(id).at - 0.01 && x.at < shot(id).end)
const span = (a: number, b: number) => ({ at: beat(a), length: beat(b) - beat(a) })

/** `duck`: the music's level while the sound plays (1 = untouched). The real sounds sit on top;
 * in the sounds-of-home run each one is trimmed so its first strong onset lands on its cut. */
export const SOUNDS: (Sound & { duck?: number })[] = [
  // the dive: wind on the way down, a rooster as we land
  { src: 'breeze-loop', ...span(1, 6), volume: 1.0, fade: 1.0, duck: 0.5 },
  { src: 'rooster', at: beat(4.5), volume: 0.8, length: 2.0, duck: 0.35 },
  // the grass-jelly seller: 团子手's own 「豆花～草粿～」 (Douyin 7267978478341999884), both halves, once
  { src: 'birds-loop', ...span(6, 14), volume: 0.45, fade: 0.4, duck: 0.15 },
  { src: 'caoguo-call', at: beat(6.25), volume: 1.0, length: 4.5, duck: 0.12 },
  // sounds of home
  { src: 'wok', ...span(14, 16), volume: 1.0, fade: 0.08, duck: 0.15 },
  { src: 'hawker-loop', ...span(16, 18), trim: 8.15, volume: 1.0, fade: 0.08, duck: 0.12 },
  { src: 'market-loop', ...span(16, 18), volume: 0.5, fade: 0.08, loop: true, duck: 0.12 },
  { src: 'gull-a', ...span(18, 20), volume: 1.0, fade: 0.08, duck: 0.15 },
  { src: 'waves-loop', ...span(18, 22), volume: 0.75, fade: 0.08, duck: 0.15 },
  { src: 'engine-loop', ...span(20, 22), volume: 0.6, fade: 0.08, duck: 0.15 },
  { src: 'gull-b', at: beat(20.5), volume: 0.9, length: 1.0, duck: 0.15 },
  { src: 'opera-loop', ...span(22, 24), trim: 9.55, volume: 1.0, fade: 0.08, duck: 0.12 },
  { src: 'zheng-loop', ...span(24, 26), trim: 1.65, volume: 1.0, fade: 0.08, duck: 0.12 },
  // under the banyan: the tea poured, birds in the branches
  // (tea-a from 6.75 s: the long pour into the cups)
  { src: 'tea-a', ...span(26, 30), trim: 6.75, volume: 1.0, fade: 0.15, duck: 0.1 },
  { src: 'bulbul-loop', ...span(26, 30), volume: 0.5, fade: 0.15, duck: 0.1 },
  // the globe: 去; the arcade street, the beef-ball man pounding
  { src: 'ui-tap', at: inShot('jump', 1.8), volume: 1.0, duck: 0.6, length: 0.5 },
  { src: 'street-loop', ...span(33, 37), volume: 0.8, fade: 0.1, loop: true, duck: 0.3 },
  { src: 'pound', ...span(35, 37), trim: 0.65, volume: 1.0, fade: 0.08, duck: 0.15 },
  // the tea hill, the pagoda's bell
  { src: 'birds-loop', ...span(37, 39), volume: 1.0, fade: 0.1, duck: 0.15 },
  { src: 'temple-bell', ...span(39, 41), volume: 1.0, fade: 0.2, duck: 0.2 },
  // dusk: frogs as the light goes; the lanterns lit, firecrackers, kids laughing
  { src: 'frogs-loop', ...span(43.5, 47), volume: 1.0, fade: 0.6, duck: 0.3 },
  { src: 'firecrackers-far', ...span(47, 51), volume: 0.6, fade: 0.2, duck: 0.3 },
  { src: 'kids-laugh', at: beat(47.5), volume: 0.75, length: 1.6, fade: 0.3, duck: 0.3 },
  // the troupe, a glimpse: the crowd's 「哈蟹」 and the clacks
  { src: 'yingge-chant', at: beat(51), volume: 1.0, length: 1.1, fade: 0.2, duck: 0.35 },
  ...clacksIn('dance-top', 1.29, 4),
  // fireworks over the river, firecrackers under the title
  { src: 'firework', at: beat(53), volume: 1.0, duck: 0.5 },
  { src: 'firework', at: beat(55), volume: 0.9, duck: 0.5 },
  { src: 'firework', at: beat(57), volume: 0.9, duck: 0.5 },
  { src: 'firecracker-burst', at: beat(59), volume: 0.6, length: 3.2, fade: 0.8, duck: 0.6 },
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
