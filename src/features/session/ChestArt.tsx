// 宝箱の絵（SVG）：木・銀・金。open で ふたが開いて光が出る
import type { ChestRank } from '../../config/rewards'
import './chest-art.css'

const INK = '#1b1b1b'
const line = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const COLORS: Record<Exclude<ChestRank, 'none'>, { body: string; band: string; glow: string }> = {
  wood: { body: '#c99a63', band: '#7d5330', glow: '#ffd36b' },
  silver: { body: '#dfe4ec', band: '#8f99a8', glow: '#9fd0ff' },
  gold: { body: '#f2c94c', band: '#b8861c', glow: '#ffe14d' },
}

export function ChestArt({ rank, open = false }: { rank: ChestRank; open?: boolean }) {
  const c = COLORS[rank === 'none' ? 'wood' : rank]
  return (
    <svg className={`chest-art ${rank}${open ? ' open' : ''}`} viewBox="0 0 120 110" aria-hidden="true">
      {/* 開いたときの光 */}
      <g className="chest-rays" opacity={open ? 1 : 0}>
        {[-60, -30, 0, 30, 60].map((deg) => (
          <path
            key={deg}
            d="M60 52 L52 2 L68 2 Z"
            fill={c.glow}
            transform={`rotate(${deg} 60 52)`}
            opacity={0.8}
          />
        ))}
        <circle cx="60" cy="52" r="20" fill={c.glow} />
      </g>

      {/* 箱 */}
      <rect x="14" y="52" width="92" height="50" rx="6" fill={c.body} {...line} />
      <path d="M14 66 L106 66" {...line} />
      <rect x="28" y="52" width="10" height="50" fill={c.band} {...line} strokeWidth={3} />
      <rect x="82" y="52" width="10" height="50" fill={c.band} {...line} strokeWidth={3} />

      {/* ふた（開くと後ろに倒れる） */}
      <g className="chest-lid">
        <path d="M14 52 Q14 22 60 22 Q106 22 106 52 Z" fill={c.body} {...line} />
        <path d="M28 52 Q28 26 38 24 L38 52 Z" fill={c.band} {...line} strokeWidth={3} />
        <path d="M92 52 Q92 26 82 24 L82 52 Z" fill={c.band} {...line} strokeWidth={3} />
      </g>

      {/* 錠前 */}
      <rect x="52" y="46" width="16" height="18" rx="3" fill={c.band} {...line} strokeWidth={3} />
      <circle cx="60" cy="55" r="2.5" fill={INK} />
    </svg>
  )
}
