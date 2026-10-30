import React from 'react'
import { AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame } from 'remotion'
import { CAPTIONS, f, SHOTS } from './edl'
import { Film, Gilded, GOLD_INK, HOST, PAPER } from './Film'

/** The vertical cut (1080×1920) for Douyin, Xiaohongshu and Channels: the same film in a 16:9 window
 * (1080×608, from y 560), the name above it, big subtitles under it, everything inside the
 * platforms' safe area (x 60–940, y 150–1520). */
const KAI = '"Kaiti SC", "STKaiti", "KaiTi", serif'
const SANS = '"PingFang SC", "Hiragino Sans GB", sans-serif'
const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const BACK = Easing.bezier(0.34, 1.56, 0.64, 1)
const TOP = 560, H = 608

const Caption: React.FC<{ text: string; len: number }> = ({ text, len }) => {
  const frame = useCurrentFrame()
  const inn = interpolate(frame, [0, 8], [0, 1], { ...CL, easing: BACK })
  const a = interpolate(frame, [0, 3, len - 4, len], [0, 1, 1, 0], CL)
  return (
    <div style={{ position: 'absolute', left: 60, width: 880, top: TOP + H + 70, display: 'flex', justifyContent: 'center', opacity: a,
      transform: `translateY(${(1 - inn) * 16}px) scale(${1.05 - 0.05 * inn})` }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 68, lineHeight: 1.2, letterSpacing: 2, textAlign: 'center' }}><Gilded text={text} /></div>
    </div>
  )
}

export const Vertical: React.FC = () => {
  const frame = useCurrentFrame()
  const end = SHOTS.find((s) => s.id === 'end')!
  const endA = interpolate(frame, [f(end.at + 0.4), f(end.at + 0.8)], [0, 1], CL)
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #3a2418 0%, #1a0f0a 70%)' }}>
      {/* the film */}
      <div style={{ position: 'absolute', left: 0, top: TOP, width: 1080, height: H, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
        <div style={{ width: 3840, height: 2160, transform: `scale(${1080 / 3840})`, transformOrigin: 'top left' }}>
          <Film bare />
        </div>
      </div>
      {/* the name, always on */}
      <div style={{ position: 'absolute', left: 60, width: 960, top: 200, textAlign: 'center' }}>
        <div style={{ fontFamily: KAI, fontWeight: 700, fontSize: 128, lineHeight: 1.1, color: GOLD_INK, letterSpacing: 10, WebkitTextStroke: '3px #2a1810', paintOrder: 'stroke' }}>潮汕小星球</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, color: PAPER, letterSpacing: 6, marginTop: 18, opacity: 0.9 }}>一颗可以走遍的潮汕老家</div>
      </div>
      {CAPTIONS.map((c, i) => (
        <Sequence key={i} from={f(c.from)} durationInFrames={Math.max(1, f(c.to) - f(c.from))} name={`caption ${c.text}`}>
          <Caption text={c.text} len={Math.max(1, f(c.to) - f(c.from))} />
        </Sequence>
      ))}
      {/* the address under the film at the end */}
      <div style={{ position: 'absolute', left: 60, width: 960, top: TOP + H + 60, textAlign: 'center', opacity: endA }}>
        <div style={{ display: 'inline-block', fontFamily: SANS, fontWeight: 800, fontSize: 70, color: PAPER, padding: '12px 40px', borderRadius: 999, background: 'rgba(200, 64, 47, 0.95)' }}>{HOST}</div>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 44, color: PAPER, marginTop: 30, letterSpacing: 3 }}>打开浏览器就能玩 · 手机电脑都行</div>
      </div>
    </AbsoluteFill>
  )
}
