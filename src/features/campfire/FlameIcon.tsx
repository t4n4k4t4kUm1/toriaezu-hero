// 小さな炎のアイコン（冒険日誌の「この7日間」に使う）。段階で大きさが変わる、動かない絵
import type { FireStage } from './fireStage'

const SCALE: Record<FireStage, number> = { 0: 0.42, 1: 0.66, 2: 0.84, 3: 1 }

export function FlameIcon({ stage, size = 36 }: { stage: FireStage; size?: number }) {
  const s = SCALE[stage]
  return (
    <svg className={`flame-icon stage${stage}`} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g transform={`translate(20 36) scale(${s}) translate(-20 -36)`}>
        {stage === 0 ? (
          // おき火：赤い点だけ
          <ellipse cx="20" cy="33" rx="9" ry="4" fill="#5b4a5e" stroke="#1b1b1b" strokeWidth="2.4" />
        ) : (
          <>
            <path
              d="M20 4 Q26 14 30 20 Q35 29 29 34 Q25 37 20 36 Q15 37 11 34 Q5 29 10 20 Q13 15 15 11 Q17 17 19 18 Q21 12 20 4 Z"
              fill="#ff8a2a"
              stroke="#1b1b1b"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M20 19 Q25 26 24 31 Q23 35 20 34.5 Q17 35 16 31 Q15 26 20 19 Z" fill="#ffe08a" />
          </>
        )}
      </g>
    </svg>
  )
}
