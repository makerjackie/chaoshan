import React from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { CAPTIONS, type Caption, duck, DURATION, f, FPS, GOLD, LINES, MUSIC, musicLevel, SHOTS, type Shot, SOUNDS } from './edl'

/** 4K canvas; type sizes are given for 1080p and doubled. */
const K = 2
const KAI = '"Kaiti SC", "STKaiti", "KaiTi", serif'
const SANS = '"PingFang SC", "Hiragino Sans GB", sans-serif'
const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const BACK = Easing.bezier(0.34, 1.56, 0.64, 1)
export const GOLD_INK = '#f4c95d', LACQUER = 'rgba(38, 22, 16, 0.86)', PAPER = '#fff6e2'
export const HOST = 'chaoshan.ynot.games'

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => (
  <AbsoluteFill>
    <OffthreadVideo muted src={staticFile(`footage/${shot.id}.mp4`)} startFrom={f(shot.offset ?? 0)} style={{ width: '100%', height: '100%' }} />
  </AbsoluteFill>
)

/** A short white flash over a cut (the jump's landing hides the camera's last metre through the ground). */
const Flash: React.FC = () => {
  const frame = useCurrentFrame()
  return <AbsoluteFill style={{ background: '#fffaf0', opacity: interpolate(frame, [0, 2, 9], [0.95, 0.85, 0], CL) }} />
}

/** A subtitle phrase with the Chaoshan words in gold. */
export const Gilded: React.FC<{ text: string }> = ({ text }) => {
  const parts: { s: string; gold: boolean }[] = []
  let rest = text
  while (rest) {
    let best = -1, word = ''
    for (const g of GOLD) { const i = rest.indexOf(g); if (i >= 0 && (best < 0 || i < best)) { best = i; word = g } }
    if (best < 0) { parts.push({ s: rest, gold: false }); break }
    if (best > 0) parts.push({ s: rest.slice(0, best), gold: false })
    parts.push({ s: word, gold: true })
    rest = rest.slice(best + word.length)
  }
  return <>{parts.map((p, i) => <span key={i} style={{ color: p.gold ? GOLD_INK : PAPER }}>{p.s}</span>)}</>
}

/** Subtitle: a lacquer label on the left at about 60 % height, landing like a stamp. */
const Subtitle: React.FC<{ c: Caption; left?: string }> = ({ c, left = '8.5%' }) => {
  const frame = useCurrentFrame()
  const len = f(c.to - c.from)
  const inn = interpolate(frame, [0, 9], [0, 1], { ...CL, easing: BACK })
  const a = interpolate(frame, [0, 3, len - 4, len], [0, 1, 1, 0], CL)
  return (
    <AbsoluteFill>
      <div style={{
        position: 'absolute', left, top: '60%',
        padding: `${16 * K}px ${34 * K}px ${18 * K}px`, borderRadius: 14 * K,
        background: LACQUER, border: `${2 * K}px solid rgba(244, 201, 93, 0.55)`,
        boxShadow: `0 ${14 * K}px ${34 * K}px -${16 * K}px rgba(20, 10, 4, 0.7)`,
        fontFamily: SANS, fontWeight: 700, fontSize: 64 * K, lineHeight: 1.15, letterSpacing: 2 * K,
        opacity: a, transform: `translateY(${(1 - inn) * 18 * K}px) scale(${1.06 - 0.06 * inn})`, transformOrigin: 'left center',
      }}>
        <Gilded text={c.text} />
      </div>
    </AbsoluteFill>
  )
}

/** The title over the turning planet. */
const Title: React.FC<{ len: number }> = ({ len }) => {
  const frame = useCurrentFrame()
  const inn = interpolate(frame, [0, 14], [0, 1], { ...CL, easing: BACK })
  const a = interpolate(frame, [0, 6, len - 8, len], [0, 1, 1, 0], CL)
  return (
    <AbsoluteFill>
      {/* set vertically in the empty left margin, like a calligraphy title */}
      <div style={{ position: 'absolute', left: '4.2%', top: '6%', display: 'flex', gap: 10 * K, opacity: a, transform: `scale(${0.9 + 0.1 * inn})`, transformOrigin: 'top left' }}>
        <div style={{ writingMode: 'vertical-rl', fontFamily: KAI, fontWeight: 700, fontSize: 108 * K, lineHeight: 1, color: GOLD_INK, letterSpacing: 6 * K,
          WebkitTextStroke: `${3 * K}px #3a2216`, paintOrder: 'stroke', textShadow: `0 ${6 * K}px ${18 * K}px rgba(30, 15, 5, 0.35)` }}>潮汕小星球</div>
        <div style={{ writingMode: 'vertical-rl', fontFamily: SANS, fontWeight: 700, fontSize: 22 * K, color: '#3a2216', letterSpacing: 6 * K, paddingTop: 8 * K }}>CHAOSHAN LITTLE PLANET</div>
      </div>
    </AbsoluteFill>
  )
}

/** The end card over the planet at night: name, address, how to play. */
const EndCard: React.FC = () => {
  const frame = useCurrentFrame()
  const t = (s: number) => interpolate(frame, [f(s), f(s) + 12], [0, 1], { ...CL, easing: BACK })
  const dim = interpolate(frame, [0, 18], [0, 0.42], CL)
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(10, 8, 20, ${dim})` }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 26 * K }}>
        <div style={{ fontFamily: KAI, fontWeight: 700, fontSize: 150 * K, color: GOLD_INK, letterSpacing: 12 * K, opacity: t(0.3), transform: `scale(${0.85 + 0.15 * t(0.3)})`,
          WebkitTextStroke: `${3 * K}px #2a1810`, paintOrder: 'stroke' }}>潮汕小星球</div>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 92 * K, color: PAPER, letterSpacing: 2 * K, opacity: t(0.9), transform: `translateY(${(1 - t(0.9)) * 20 * K}px)`,
          padding: `${10 * K}px ${40 * K}px`, borderRadius: 999, background: 'rgba(200, 64, 47, 0.92)', boxShadow: `0 ${10 * K}px ${30 * K}px -${10 * K}px rgba(0,0,0,0.5)` }}>{HOST}</div>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 46 * K, color: PAPER, opacity: t(1.5), letterSpacing: 4 * K }}>打开浏览器就能玩 · 手机电脑都行</div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/** `bare`: pictures, flashes and sound only (the vertical cut draws its own type around them). */
export const Film: React.FC<{ bare?: boolean }> = ({ bare }) => {
  const planet = SHOTS.find((s) => s.id === 'planet')!
  const end = SHOTS.find((s) => s.id === 'end')!
  const book = SHOTS.find((s) => s.id === 'book')!
  return (
    <AbsoluteFill style={{ background: '#1a120d' }}>
      {SHOTS.map((shot) => (
        <Sequence key={`${shot.id}-${shot.at}`} from={f(shot.at)} durationInFrames={f(shot.end) - f(shot.at)} name={shot.id}>
          <ShotView shot={shot} />
        </Sequence>
      ))}
      {bare ? null : <Sequence from={f(planet.at + 0.3)} durationInFrames={f(planet.end - planet.at - 0.3)} name="title">
        <Title len={f(planet.end - planet.at - 0.3)} />
      </Sequence>}
      {bare ? null : CAPTIONS.map((c, i) => (
        <Sequence key={`c${i}`} from={f(c.from)} durationInFrames={Math.max(1, f(c.to) - f(c.from))} name={`caption ${c.text}`}>
          <Subtitle c={c} left={c.from >= book.at && c.from < book.end ? '3.2%' : undefined} />
        </Sequence>
      ))}
      {bare ? null : <Sequence from={f(end.at + 0.4)} name="end card">
        <EndCard />
      </Sequence>}
      {SHOTS.filter((shot) => shot.flash).map((shot) => (
        <Sequence key={`flash-${shot.at}`} from={f(shot.at)} durationInFrames={10} name="flash">
          <Flash />
        </Sequence>
      ))}
      {MUSIC.map((m, i) => (
        <Sequence key={`m${i}`} from={f(m.at)} durationInFrames={f(m.length)} name={`music ${i + 1}`}>
          <Audio src={staticFile('music/festive.wav')} startFrom={f(m.from)} volume={(fr) => {
            const t = fr / FPS
            const fade = Math.min(1, m.fadeIn ? t / m.fadeIn : 1, m.fadeOut ? (m.length - t) / m.fadeOut : 1)
            return Math.max(0, fade) * musicLevel(m.at + t)
          }} />
        </Sequence>
      ))}
      {LINES.map((l, i) => (
        <Sequence key={`v${i}`} from={f(l.at)} durationInFrames={f(l.to - l.from) + 2} name={`voice ${i + 1}`}>
          <Audio src={staticFile('voice/vo-zh-v2.wav')} startFrom={f(l.from)} endAt={f(l.to)} volume={1.15} />
        </Sequence>
      ))}
      {SOUNDS.map((x, i) => {
        const len = x.length ?? 4, fade = x.fade ?? 0.25
        return (
          <Sequence key={`s${i}`} from={f(x.at)} durationInFrames={f(len)} name={x.src}>
            <Audio src={staticFile(`sfx/${x.src}.mp3`)} startFrom={x.trim ? f(x.trim) : undefined} loop={x.loop}
              volume={(fr) => {
                const t = fr / FPS
                const k = Math.min(1, x.fade ? t / fade : 1, (len - t) / fade)
                return (x.volume ?? 0.6) * Math.max(0, k) * duck(x.at + t, 0.5)
              }} />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}

export const TOTAL = f(DURATION)
