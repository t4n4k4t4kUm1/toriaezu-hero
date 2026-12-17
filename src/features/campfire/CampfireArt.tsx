// 焚き火の絵（SVG）。今日がんばった時間で、火が大きくなる。
//   ・まだ何もしていない → 小さな火（おき火）
//   ・1分〜29分 → ふつうの火
//   ・30分〜89分 → 大きな火
//   ・90分〜 → 特大の火＋火の粉
// 「今日の自分の積み重ね」が、キャンプの真ん中に見えるようにするための仕掛け。

import type { FireStage } from './fireStage'
import './campfire-art.css'

const INK = '#1b1b1b'
const line = { stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function CampfireArt({ stage }: { stage: FireStage }) {
  // 段階ごとの火の大きさ（倍率）
  const scale = [0.45, 0.7, 0.85, 1.0][stage]
  return (
    <svg className={`campfire-art stage${stage}`} viewBox="0 0 120 120" aria-hidden="true">
      {/* 地面の照り返し */}
      <ellipse cx="60" cy="98" rx={30 + stage * 8} ry={8 + stage * 2} className="fire-glow" />

      {/* 火（下を基準に拡大縮小する） */}
      <g transform={`translate(60 96) scale(${scale}) translate(-60 -96)`}>
        <g className="flame outer">
          <path
            d="M60 8 Q72 30 82 44 Q96 66 84 86 Q74 98 60 96 Q46 98 36 86 Q24 66 38 44 Q46 32 50 22 Q54 36 58 40 Q62 26 60 8 Z"
            fill="#ff8a2a"
            {...line}
          />
        </g>
        <g className="flame mid">
          <path
            d="M60 36 Q70 50 74 60 Q80 78 70 88 Q64 94 60 92 Q52 94 48 88 Q40 76 48 62 Q52 54 54 48 Q58 58 60 58 Q62 48 60 36 Z"
            fill="#ffc24a"
          />
        </g>
        <g className="flame core">
          <path d="M60 60 Q68 72 66 82 Q64 90 60 89 Q55 90 54 82 Q53 72 60 60 Z" fill="#fff3c2" />
        </g>
      </g>

      {/* 薪（交差した丸太） */}
      <g>
        <rect x="22" y="88" width="76" height="13" rx="6.5" fill="#a7774a" {...line} transform="rotate(-12 60 94)" />
        <rect x="22" y="88" width="76" height="13" rx="6.5" fill="#8a5a33" {...line} transform="rotate(12 60 94)" />
        <circle cx="26" cy="102" r="4" fill="none" {...line} strokeWidth={2} />
        <circle cx="94" cy="102" r="4" fill="none" {...line} strokeWidth={2} />
      </g>

      {/* 火の粉（特大のときだけ） */}
      {stage === 3 && (
        <g className="sparks" fill="#ffd36b">
          <circle cx="44" cy="20" r="2.2" />
          <circle cx="78" cy="14" r="1.8" />
          <circle cx="66" cy="4" r="1.5" />
        </g>
      )}
    </svg>
  )
}
