import React from 'react'
import { AbsoluteFill, OffthreadVideo, staticFile } from 'remotion'

const KAI = '"Kaiti SC", "STKaiti", "KaiTi", serif'
const SANS = '"PingFang SC", "Hiragino Sans GB", sans-serif'

/** Cover: a real frame of the troupe under the lanterns, the name big, one line of what it is. */
export const Cover: React.FC<{ tall?: boolean; k?: number }> = ({ tall, k: kk }) => {
  const k = kk ?? (tall ? 1.25 : 2)
  return (
    <AbsoluteFill style={{ background: '#1a120d' }}>
      <OffthreadVideo muted src={staticFile('footage/hook.mp4')} startFrom={105} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: tall ? '45% 50%' : '50% 50%', transform: `scale(${tall ? 1.55 : 1.75})`, transformOrigin: tall ? '45% 62%' : '52% 60%' }} />
      <AbsoluteFill style={{ background: tall
        ? 'linear-gradient(180deg, rgba(20,10,30,0.72) 0%, rgba(20,10,30,0.15) 38%, rgba(20,10,30,0) 60%)'
        : 'linear-gradient(90deg, rgba(20,10,30,0.7) 0%, rgba(20,10,30,0.25) 40%, rgba(20,10,30,0) 62%)' }} />
      <div style={{ position: 'absolute', left: tall ? '7%' : '6%', top: tall ? (kk ? '12%' : '5%') : '14%', display: 'flex', flexDirection: 'column', gap: 18 * k }}>
        <div style={{ fontFamily: KAI, fontWeight: 700, fontSize: 168 * k, lineHeight: 1.05, color: '#f4c95d', letterSpacing: 8 * k,
          WebkitTextStroke: `${4 * k}px #2a1810`, paintOrder: 'stroke', textShadow: `0 ${8 * k}px ${26 * k}px rgba(0,0,0,0.45)` }}>潮汕<br />小星球</div>
        <div style={{ alignSelf: 'flex-start', fontFamily: SANS, fontWeight: 800, fontSize: 64 * k, color: '#fff6e2', padding: `${10 * k}px ${30 * k}px`,
          borderRadius: 18 * k, background: 'rgba(200, 64, 47, 0.95)', letterSpacing: 3 * k }}>胶己人，营老爷啦！</div>
      </div>
    </AbsoluteFill>
  )
}
