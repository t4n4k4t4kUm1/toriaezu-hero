// アイテムの絵（SVG）。手描きの太い線・白い塗り・ギョロ目で、キャラクターの絵柄に合わせている。
// 自分で描いた絵に差し替えるときは、public/assets/items/<アイテムID>.webp を置いて
// ITEM_IMAGE_OVERRIDES に ID を足せば、SVG の代わりにその画像が使われる。
import type { ReactNode } from 'react'
import './item-art.css'

/** 自作の画像に差し替えたアイテムの ID */
const ITEM_IMAGE_OVERRIDES = new Set<string>([])

const INK = '#1b1b1b'
const PAPER = '#f7f4ea'
const SHADE = '#d8d3c4'
const GOLD = '#f2c94c'
const FIRE = '#ff9d3b'
const FIRE_IN = '#ffe08a'

/** 共通の線のスタイル（手描き風に、角を丸める） */
const line = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** ギョロ目（キャラクターと同じ、白目が大きくて黒目が小さい目） */
function Eye({ x, y, r = 7, look = 1 }: { x: number; y: number; r?: number; look?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="#fff" {...line} strokeWidth={3} />
      <circle cx={x + look * r * 0.3} cy={y - r * 0.1} r={r * 0.32} fill={INK} />
    </>
  )
}

const ART: Record<string, ReactNode> = {
  // ---------- 夜空 ----------
  'sky-star': (
    <>
      <path
        d="M50 14 L59 38 L84 39 L64 54 L72 79 L50 64 L28 79 L36 54 L16 39 L41 38 Z"
        fill={GOLD}
        {...line}
      />
      <circle cx="44" cy="47" r="2.6" fill={INK} />
      <circle cx="56" cy="47" r="2.6" fill={INK} />
      <path d="M45 55 Q50 59 55 55" fill="none" {...line} strokeWidth={3} />
    </>
  ),
  'sky-comet': (
    <>
      <path d="M14 82 Q40 70 58 48" fill="none" {...line} strokeWidth={3} opacity={0.5} />
      <path d="M10 64 Q36 58 54 42" fill="none" {...line} strokeWidth={3} opacity={0.35} />
      <path d="M30 90 Q50 72 62 54" fill="none" {...line} strokeWidth={3} opacity={0.35} />
      <circle cx="66" cy="38" r="20" fill={FIRE_IN} {...line} />
      <Eye x={60} y={36} r={6} />
      <Eye x={74} y={36} r={6} />
      <path d="M62 47 Q67 50 72 47" fill="none" {...line} strokeWidth={3} />
    </>
  ),
  'sky-moon': (
    <>
      <circle cx="50" cy="50" r="36" fill="#fff6cf" {...line} />
      <circle cx="30" cy="38" r="5" fill={SHADE} />
      <circle cx="66" cy="70" r="7" fill={SHADE} />
      <circle cx="70" cy="30" r="3.5" fill={SHADE} />
      <Eye x={40} y={48} r={7} />
      <Eye x={60} y={48} r={7} />
      <path d="M40 62 Q50 70 60 62" fill="none" {...line} strokeWidth={3} />
    </>
  ),

  // ---------- テント ----------
  'tent-cloth': (
    <>
      <path d="M50 18 L50 86" {...line} />
      <path d="M50 22 Q30 50 14 84 Q36 80 50 84 Q66 80 86 84 Q70 52 50 22 Z" fill={PAPER} {...line} />
      <path d="M28 66 L38 62 L40 72 L30 74 Z" fill={SHADE} {...line} strokeWidth={2.5} />
      <path d="M8 86 L92 86" {...line} />
    </>
  ),
  'tent-triangle': (
    <>
      <path d="M50 14 L12 84 L88 84 Z" fill={PAPER} {...line} />
      <path d="M50 40 L36 84 L64 84 Z" fill="#3a3a52" {...line} />
      <path d="M50 40 L58 84" {...line} strokeWidth={3} />
      <path d="M50 14 L50 6" {...line} />
      <path d="M6 86 L94 86" {...line} />
    </>
  ),
  'tent-castle': (
    <>
      <path d="M50 8 L50 0" {...line} />
      <path d="M50 2 L64 6 L50 11 Z" fill="#e8584f" {...line} strokeWidth={2.5} />
      <path d="M50 10 L30 44 L70 44 Z" fill={GOLD} {...line} />
      <path d="M26 44 L74 44 L82 86 L18 86 Z" fill={PAPER} {...line} />
      <path d="M50 58 Q40 60 40 86 L60 86 Q60 60 50 58 Z" fill="#3a3a52" {...line} strokeWidth={3} />
      <path d="M26 44 L22 34 L32 40" fill={PAPER} {...line} strokeWidth={3} />
      <path d="M74 44 L78 34 L68 40" fill={PAPER} {...line} strokeWidth={3} />
      <path d="M8 88 L92 88" {...line} />
    </>
  ),

  // ---------- 旗 ----------
  'banner-stick': (
    <>
      <path d="M48 10 Q52 40 48 64 Q46 78 50 90" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M48 10 Q52 40 48 64 Q46 78 50 90" fill="none" stroke="#c99a63" strokeWidth={5} strokeLinecap="round" />
      <path d="M49 40 Q60 34 64 26" fill="none" {...line} strokeWidth={3} />
      <circle cx="65" cy="24" r="4" fill="#8fd27a" {...line} strokeWidth={2.5} />
      <path d="M36 90 L64 90" {...line} />
    </>
  ),
  'banner-flag': (
    <>
      <path d="M26 8 L26 92" {...line} strokeWidth={5} />
      <path d="M28 12 Q52 4 66 14 Q78 22 88 14 L88 52 Q76 60 64 52 Q50 42 28 50 Z" fill="#8fc6ff" {...line} />
      <text x="56" y="40" textAnchor="middle" fontSize="22" fontWeight="bold" fill={INK} fontFamily="sans-serif">
        と
      </text>
      <path d="M14 92 L40 92" {...line} />
    </>
  ),
  'banner-gold': (
    <>
      <path d="M22 4 L22 94" {...line} strokeWidth={6} />
      <circle cx="22" cy="5" r="5" fill={GOLD} {...line} strokeWidth={3} />
      <path d="M24 12 Q50 2 70 14 Q84 22 94 12 L94 64 Q82 74 68 64 Q48 52 24 62 Z" fill={GOLD} {...line} />
      <path
        d="M58 22 L62 33 L74 33 L65 40 L68 52 L58 45 L48 52 L51 40 L42 33 L54 33 Z"
        fill="#fff"
        {...line}
        strokeWidth={2.5}
      />
      <path d="M10 94 L36 94" {...line} />
    </>
  ),

  // ---------- 火のそば ----------
  'fire-kettle': (
    <>
      <path d="M40 12 Q44 6 40 2 M52 14 Q56 8 52 2" fill="none" {...line} strokeWidth={2.5} opacity={0.6} />
      <path d="M32 40 Q50 18 68 40" fill="none" {...line} />
      <path d="M22 80 Q18 44 50 40 Q82 44 78 80 Z" fill="#b9c3cc" {...line} />
      <path d="M76 58 Q90 52 94 40" fill="none" {...line} strokeWidth={6} />
      <ellipse cx="50" cy="40" rx="10" ry="4" fill="#b9c3cc" {...line} strokeWidth={3} />
      <Eye x={40} y={62} r={5} />
      <Eye x={56} y={62} r={5} />
      <path d="M16 82 L84 82" {...line} />
    </>
  ),
  'fire-marshmallow': (
    <>
      <path d="M14 90 L82 14" stroke="#c99a63" strokeWidth={6} strokeLinecap="round" />
      <path d="M14 90 L82 14" fill="none" {...line} strokeWidth={2} opacity={0.6} />
      <rect x="24" y="58" width="20" height="16" rx="6" fill={PAPER} {...line} transform="rotate(-48 34 66)" />
      <rect x="42" y="38" width="20" height="16" rx="6" fill="#e8c58e" {...line} transform="rotate(-48 52 46)" />
      <rect x="60" y="18" width="20" height="16" rx="6" fill="#8a5a33" {...line} transform="rotate(-48 70 26)" />
      <circle cx="49" cy="44" r="1.8" fill={INK} />
      <circle cx="55" cy="49" r="1.8" fill={INK} />
    </>
  ),
  'fire-pot': (
    <>
      <path d="M50 6 L18 90 M50 6 L82 90 M50 6 L50 22" fill="none" {...line} />
      <path d="M22 40 Q20 76 50 78 Q80 76 78 40 Z" fill="#5c5f6b" {...line} />
      <ellipse cx="50" cy="40" rx="28" ry="7" fill="#f2a65a" {...line} />
      <circle cx="40" cy="38" r="3.5" fill="#fff4dc" {...line} strokeWidth={2} />
      <circle cx="56" cy="36" r="2.5" fill="#fff4dc" {...line} strokeWidth={2} />
      <path d="M40 28 Q44 22 40 16 M58 28 Q62 22 58 16" fill="none" {...line} strokeWidth={2.5} opacity={0.6} />
      <path d="M36 90 Q50 80 64 90" fill={FIRE} {...line} strokeWidth={3} />
    </>
  ),

  // ---------- あかり ----------
  'lamp-candle': (
    <>
      <circle cx="50" cy="26" r="18" fill={FIRE_IN} opacity={0.35} />
      <path d="M50 12 Q60 26 50 36 Q40 26 50 12 Z" fill={FIRE} {...line} strokeWidth={3} />
      <path d="M50 22 Q54 28 50 33 Q46 28 50 22 Z" fill={FIRE_IN} />
      <rect x="38" y="38" width="24" height="44" rx="4" fill={PAPER} {...line} />
      <path d="M42 38 Q40 48 44 50" fill="none" {...line} strokeWidth={2.5} />
      <ellipse cx="50" cy="84" rx="24" ry="6" fill="#c99a63" {...line} />
    </>
  ),
  'lamp-lantern': (
    <>
      <path d="M38 18 Q50 2 62 18" fill="none" {...line} />
      <rect x="34" y="18" width="32" height="8" rx="3" fill="#5c5f6b" {...line} />
      <circle cx="50" cy="52" r="26" fill={FIRE_IN} opacity={0.35} />
      <path d="M32 26 L68 26 L64 76 L36 76 Z" fill="#fff2b8" {...line} />
      <path d="M50 26 L50 76" {...line} strokeWidth={3} />
      <path d="M50 42 Q57 52 50 60 Q43 52 50 42 Z" fill={FIRE} {...line} strokeWidth={2.5} />
      <rect x="30" y="76" width="40" height="8" rx="3" fill="#5c5f6b" {...line} />
    </>
  ),
  'lamp-garland': (
    <>
      <path d="M4 20 Q50 44 96 20" fill="none" {...line} strokeWidth={3} />
      {[
        [20, 30, '#e8584f'],
        [50, 38, '#ff9d3b'],
        [80, 30, '#e8584f'],
      ].map(([x, y, c]) => (
        <g key={String(x)}>
          <circle cx={Number(x)} cy={Number(y) + 22} r="16" fill={FIRE_IN} opacity={0.3} />
          <path d={`M${x} ${y} L${x} ${Number(y) + 4}`} {...line} strokeWidth={3} />
          <ellipse cx={Number(x)} cy={Number(y) + 22} rx="12" ry="17" fill={String(c)} {...line} />
          <path
            d={`M${Number(x) - 11} ${Number(y) + 16} Q${x} ${Number(y) + 20} ${Number(x) + 11} ${Number(y) + 16} M${Number(x) - 11} ${Number(y) + 28} Q${x} ${Number(y) + 32} ${Number(x) + 11} ${Number(y) + 28}`}
            fill="none"
            {...line}
            strokeWidth={2}
          />
        </g>
      ))}
    </>
  ),

  // ---------- おとも ----------
  'pet-pebble': (
    <>
      <path d="M14 78 Q10 46 40 38 Q70 30 84 54 Q94 76 74 82 Q44 90 14 78 Z" fill="#c9c4b6" {...line} />
      <path d="M30 70 Q36 66 40 72" fill="none" {...line} strokeWidth={2.5} opacity={0.5} />
      <Eye x={46} y={56} r={8} look={-1} />
      <Eye x={64} y={54} r={8} look={-1} />
      <path d="M50 70 Q55 73 60 70" fill="none" {...line} strokeWidth={3} />
    </>
  ),
  'pet-slime': (
    <>
      <path d="M12 84 Q10 40 50 30 Q90 40 88 84 Q70 90 50 86 Q30 90 12 84 Z" fill="#a8e6a1" {...line} />
      <path d="M30 44 Q34 38 40 40" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <path d="M34 60 Q40 64 46 60 M56 60 Q62 64 68 60" fill="none" {...line} strokeWidth={3} />
      <path d="M46 72 Q50 74 54 72" fill="none" {...line} strokeWidth={3} />
      <text x="74" y="30" fontSize="14" fontWeight="bold" fill={INK} fontFamily="sans-serif">
        z
      </text>
      <text x="84" y="18" fontSize="11" fontWeight="bold" fill={INK} fontFamily="sans-serif">
        z
      </text>
    </>
  ),
  'pet-dragon': (
    <>
      <path d="M70 46 Q92 30 94 52 Q86 48 80 56 Z" fill={PAPER} {...line} strokeWidth={3} />
      <path d="M74 76 Q96 80 92 64" fill="none" {...line} strokeWidth={5} />
      <ellipse cx="54" cy="66" rx="26" ry="22" fill={PAPER} {...line} />
      <circle cx="44" cy="38" r="22" fill={PAPER} {...line} />
      <path d="M30 22 L26 10 L36 18 M56 20 L62 8 L60 22" fill={PAPER} {...line} strokeWidth={3} />
      <Eye x={36} y={36} r={8} />
      <Eye x={54} y={36} r={8} />
      <path d="M38 50 Q45 54 52 50" fill="none" {...line} strokeWidth={3} />
      <path d="M40 86 L40 92 M62 86 L62 92" {...line} />
    </>
  ),
}

/** まだ手に入れていないときのシルエット（何かがある、ということだけ分かる） */
function Silhouette() {
  return (
    <>
      <circle cx="50" cy="50" r="34" fill="#0000" stroke="currentColor" strokeWidth={3} strokeDasharray="7 7" />
      <text
        x="50"
        y="62"
        textAnchor="middle"
        fontSize="34"
        fontWeight="bold"
        fill="currentColor"
        fontFamily="sans-serif"
      >
        ?
      </text>
    </>
  )
}

type Props = {
  id: string
  /** false なら「？」のシルエットで出す */
  owned?: boolean
  /** レベル（2以上でキラキラ、3で光る） */
  level?: number
  className?: string
}

export function ItemArt({ id, owned = true, level = 1, className = '' }: Props) {
  if (owned && ITEM_IMAGE_OVERRIDES.has(id)) {
    return <img className={`item-art ${className}`} src={`/assets/items/${id}.webp`} alt="" draggable={false} />
  }
  return (
    <svg className={`item-art lv${owned ? level : 0} ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      {owned ? ART[id] : <Silhouette />}
      {owned && level >= 2 && (
        <g className="sparkles" fill="#fff6b0" stroke={INK} strokeWidth={1.5}>
          <path d="M86 10 L89 17 L96 20 L89 23 L86 30 L83 23 L76 20 L83 17 Z" />
          {level >= 3 && <path d="M12 6 L14 11 L19 13 L14 15 L12 20 L10 15 L5 13 L10 11 Z" />}
        </g>
      )}
    </svg>
  )
}
