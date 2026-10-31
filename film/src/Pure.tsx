import React from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { GOLD_INK, HOST, PAPER } from './Film'
import { beat, DURATION, musicLevel, PLACES, SHOTS, SOUNDS } from './edl-pure'

/** The music-only cut, 4K. Type sizes are given for 1080p and doubled. */
const K = 2
const FPS = 30
const f = (s: number) => Math.round(s * FPS)
const KAI = '"Kaiti SC", "STKaiti", "KaiTi", serif'
const SANS = '"PingFang SC", "Hiragino Sans GB", sans-serif'
const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const BACK = Easing.bezier(0.34, 1.56, 0.64, 1)
const SEAL = '#c8402f'

/** A white flash over a cut (the globe jump's landing). */
const Flash: React.FC = () => {
  const frame = useCurrentFrame()
  return <AbsoluteFill style={{ background: '#fffaf0', opacity: interpolate(frame, [0, 2, 9], [0.95, 0.85, 0], CL) }} />
}

/** A shot that lands with a small push-in (the sounds-of-home cuts). */
const Punch: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame()
  const k = interpolate(frame, [0, 7], [1.07, 1], { ...CL, easing: Easing.out(Easing.cubic) })
  return <AbsoluteFill style={{ transform: `scale(${k})` }}>{children}</AbsoluteFill>
}

/** The name, large, over the planet in space (and over the night planet at the end). */
export const Name: React.FC<{ len: number; k?: number; sub?: boolean; night?: boolean }> = ({ len, k = K, sub = true, night }) => {
  const frame = useCurrentFrame()
  const inn = interpolate(frame, [0, 16], [0, 1], { ...CL, easing: BACK })
  const a = interpolate(frame, [0, 6, len - 8, len], [0, 1, 1, 0], CL)
  const subA = interpolate(frame, [10, 22, len - 8, len], [0, 1, 1, 0], CL)
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 18 * k }}>
      <div style={{ fontFamily: KAI, fontWeight: 700, fontSize: 168 * k, lineHeight: 1, color: GOLD_INK, letterSpacing: 14 * k, opacity: a,
        transform: `scale(${0.8 + 0.2 * inn})`, filter: `blur(${(1 - Math.min(1, inn)) * 8 * k}px)`,
        WebkitTextStroke: `${4 * k}px #2a1810`, paintOrder: 'stroke', textShadow: `0 ${8 * k}px ${30 * k}px rgba(20, 10, 4, ${night ? 0.6 : 0.35})` }}>潮汕小星球</div>
      {sub ? <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34 * k, color: night ? PAPER : '#3a2216', letterSpacing: 10 * k, opacity: subA,
        textShadow: night ? `0 ${2 * k}px ${10 * k}px rgba(0,0,0,0.5)` : 'none' }}>一颗可以走遍的潮汕老家</div> : null}
    </AbsoluteFill>
  )
}

/** A place name as a red seal in the top-left corner. */
export const Seal: React.FC<{ text: string; len: number; k?: number; left?: number; top?: number }> = ({ text, len, k = K, left = 64, top = 56 }) => {
  const frame = useCurrentFrame()
  const inn = interpolate(frame, [0, 8], [0, 1], { ...CL, easing: BACK })
  const a = interpolate(frame, [0, 3, len - 5, len], [0, 1, 1, 0], CL)
  return (
    <div style={{ position: 'absolute', left: left * k, top: top * k, opacity: a, transform: `scale(${1.25 - 0.25 * inn}) rotate(${(1 - inn) * -6}deg)`, transformOrigin: 'top left',
      padding: `${12 * k}px ${10 * k}px`, borderRadius: 8 * k, background: SEAL, boxShadow: `0 ${6 * k}px ${18 * k}px -${6 * k}px rgba(30, 10, 5, 0.55)`,
      border: `${2 * k}px solid rgba(255, 240, 220, 0.55)`, outline: `${3 * k}px solid ${SEAL}` }}>
      <div style={{ writingMode: 'vertical-rl', fontFamily: KAI, fontWeight: 700, fontSize: 46 * k, lineHeight: 1, letterSpacing: 6 * k, color: '#fff6e2' }}>{text}</div>
    </div>
  )
}

/** The address, small, in the bottom-right corner of the end card. */
export const Corner: React.FC<{ k?: number }> = ({ k = K }) => {
  const frame = useCurrentFrame()
  const a = interpolate(frame, [0, 15], [0, 0.85], CL)
  return <div style={{ position: 'absolute', right: 48 * k, bottom: 40 * k, fontFamily: SANS, fontWeight: 600, fontSize: 24 * k, letterSpacing: 1.5 * k, color: PAPER, opacity: a }}>{HOST}</div>
}

/** Pictures and sound (the vertical cut draws its own type around `bare`; `mix` renders the music
 * or the recordings alone, to measure the balance). */
export const PureFilm: React.FC<{ bare?: boolean; mix?: 'all' | 'music' | 'fx' }> = ({ bare, mix = 'all' }) => {
  const dive = SHOTS.find((s) => s.id === 'dive')!
  const end = SHOTS.find((s) => s.id === 'end')!
  const nameLen = f(beat(3.5) - dive.at - 0.15)
  return (
    <AbsoluteFill style={{ background: '#1a120d' }}>
      {SHOTS.map((shot) => (
        <Sequence key={`${shot.id}-${shot.at}`} from={f(shot.at)} durationInFrames={f(shot.end) - f(shot.at)} name={shot.id}>
          {(() => {
            const v = <OffthreadVideo muted src={staticFile(`footage-pure/${shot.id}.mp4`)} startFrom={f(shot.offset ?? 0)} playbackRate={shot.rate ?? 1} style={{ width: '100%', height: '100%' }} />
            return shot.punch ? <Punch>{v}</Punch> : v
          })()}
        </Sequence>
      ))}
      {SHOTS.filter((s) => s.flash).map((s) => <Sequence key={`fl${s.at}`} from={f(s.at)} durationInFrames={10} name="flash"><Flash /></Sequence>)}
      {bare ? null : <>
        <Sequence from={f(dive.at + 0.15)} durationInFrames={nameLen} name="name"><Name len={nameLen} /></Sequence>
        {PLACES.map((p) => (
          <Sequence key={p.text} from={f(p.at + 0.1)} durationInFrames={f(p.to) - f(p.at + 0.1)} name={`seal ${p.text}`}><Seal text={p.text} len={f(p.to) - f(p.at + 0.1)} /></Sequence>
        ))}
        <Sequence from={f(end.at + 0.5)} durationInFrames={f(DURATION - end.at - 0.5)} name="end name"><Name len={f(DURATION - end.at - 0.5) + 30} night /></Sequence>
        <Sequence from={f(end.at + 1.4)} name="address"><Corner /></Sequence>
      </>}
      {mix === 'fx' ? null : <Audio src={staticFile('music/cool-b-short.wav')} volume={(fr) => musicLevel(fr / FPS) * Math.min(1, (DURATION - fr / FPS) / 0.3)} />}
      {mix === 'music' ? null : SOUNDS.map((x, i) => {
        const len = x.length ?? 4, fade = x.fade ?? 0.25
        return (
          <Sequence key={`s${i}`} from={f(x.at)} durationInFrames={Math.max(1, f(len))} name={x.src}>
            <Audio src={staticFile(`sfx/${x.src}.mp3`)} startFrom={x.trim ? f(x.trim) : undefined} loop={x.loop}
              volume={(fr) => {
                const t = fr / FPS
                const k = Math.min(1, x.fade ? t / fade : 1, (len - t) / fade)
                return (x.volume ?? 0.6) * Math.max(0, k)
              }} />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}

export const PURE_TOTAL = f(DURATION)
