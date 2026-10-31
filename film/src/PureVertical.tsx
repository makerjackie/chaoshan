import React from 'react'
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from 'remotion'
import { GOLD_INK, HOST, PAPER } from './Film'
import { PureFilm, Seal } from './Pure'
import { DURATION, PLACES, SHOTS } from './edl-pure'

/** The music-only cut for Douyin, Xiaohongshu and Channels (1080×1920): the film in a 16:9 window
 * (1080×608 from y 560), the name above, the place seals under it, the address small at the end;
 * everything inside the platforms' safe area (x 60–940, y 150–1520). */
const KAI = '"Kaiti SC", "STKaiti", "KaiTi", serif'
const SANS = '"PingFang SC", "Hiragino Sans GB", sans-serif'
const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const TOP = 560, H = 608
const f = (s: number) => Math.round(s * 30)

export const PureVertical: React.FC = () => {
  const frame = useCurrentFrame()
  const end = SHOTS.find((s) => s.id === 'end')!
  const endA = interpolate(frame, [f(end.at + 1.2), f(end.at + 1.7)], [0, 0.85], CL)
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #3a2418 0%, #1a0f0a 70%)' }}>
      <div style={{ position: 'absolute', left: 0, top: TOP, width: 1080, height: H, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
        <div style={{ width: 3840, height: 2160, transform: `scale(${1080 / 3840})`, transformOrigin: 'top left' }}>
          <PureFilm bare />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 60, width: 960, top: 200, textAlign: 'center' }}>
        <div style={{ fontFamily: KAI, fontWeight: 700, fontSize: 128, lineHeight: 1.1, color: GOLD_INK, letterSpacing: 10, WebkitTextStroke: '3px #2a1810', paintOrder: 'stroke' }}>潮汕小星球</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: PAPER, letterSpacing: 6, marginTop: 18, opacity: 0.9 }}>一颗可以走遍的潮汕老家</div>
      </div>
      {PLACES.map((p) => (
        <Sequence key={p.text} from={f(p.at + 0.1)} durationInFrames={f(p.to) - f(p.at + 0.1)} name={`seal ${p.text}`}>
          <Seal text={p.text} len={f(p.to) - f(p.at + 0.1)} k={1.25} left={432} top={(TOP + H) / 1.25 + 56} />
        </Sequence>
      ))}
      <div style={{ position: 'absolute', left: 60, width: 960, top: TOP + H + 120, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 2, color: PAPER, opacity: endA }}>{HOST}</div>
    </AbsoluteFill>
  )
}

export const PURE_V_TOTAL = f(DURATION)
