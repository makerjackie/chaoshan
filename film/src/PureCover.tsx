import React from 'react'
import { AbsoluteFill, OffthreadVideo, staticFile } from 'remotion'

const KAI = '"Kaiti SC", "STKaiti", "KaiTi", serif'
const SANS = '"PingFang SC", "Hiragino Sans GB", sans-serif'

/** Cover for the music-only cut: the little planet seen from space on the way down (a real frame of
 * the dive), the name big, one line: what the film is. */
export const PureCover: React.FC<{ tall?: boolean; k?: number }> = ({ tall, k: kk }) => {
  const k = kk ?? (tall ? 1.25 : 2)
  return (
    <AbsoluteFill style={{ background: '#efe6cf' }}>
      <OffthreadVideo muted src={staticFile('footage-pure/dive.mp4')} startFrom={tall ? 8 : 30}
        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: tall ? '42% 50%' : '50% 50%' }} />
      <AbsoluteFill style={{ background: tall
        ? 'linear-gradient(180deg, rgba(30,18,8,0.55) 0%, rgba(30,18,8,0.1) 34%, rgba(30,18,8,0) 55%)'
        : 'linear-gradient(90deg, rgba(30,18,8,0.55) 0%, rgba(30,18,8,0.15) 36%, rgba(30,18,8,0) 55%)' }} />
      <div style={{ position: 'absolute', left: tall ? '7%' : '5%', top: tall ? (kk ? '12%' : '6%') : '12%', display: 'flex', flexDirection: 'column', gap: 18 * k }}>
        <div style={{ fontFamily: KAI, fontWeight: 700, fontSize: 168 * k, lineHeight: 1.05, color: '#f4c95d', letterSpacing: 8 * k,
          WebkitTextStroke: `${4 * k}px #2a1810`, paintOrder: 'stroke', textShadow: `0 ${8 * k}px ${26 * k}px rgba(0,0,0,0.45)` }}>潮汕<br />小星球</div>
        <div style={{ alignSelf: 'flex-start', fontFamily: SANS, fontWeight: 800, fontSize: 64 * k, color: '#fff6e2', padding: `${10 * k}px ${30 * k}px`,
          borderRadius: 18 * k, background: 'rgba(200, 64, 47, 0.95)', letterSpacing: 3 * k }}>听，老家的声音</div>
      </div>
    </AbsoluteFill>
  )
}
