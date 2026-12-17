// ホームの焚き火シーン：焚き火と、その周りに座る最大5人、そして飾り
//
//  ・自分は焚き火の奥の真ん中。ほかの人は奥の左右・手前の左右に座る
//  ・オンライン＝座っている絵／挑戦中＝座っている絵を薄暗く／オフライン＝寝ている絵を薄暗く
//  ・頭の上に名前と状態。自分にはレベルとXPバーも出す
//  ・焚き火の大きさ＝今日がんばった時間
//  ・飾り場所が6つ。まだ何も置いていない場所は「？」で見せて、宝箱を開けたくなるようにする
import type { CSSProperties } from 'react'
import { AVATAR_IMG } from '../../config/assets'
import { ITEM_BY_ID, SLOT_LABEL, itemLevel, type DecorSlot } from '../../config/items'
import { formatDuration, useNow } from '../../lib/time'
import type { UserItem } from '../../types/collection'
import { ItemArt } from '../collection/ItemArt'
import { camperStatusText } from './camperStatus'
import { CampfireArt } from './CampfireArt'
import { fireStage } from './fireStage'
import type { Camper } from './useCampfire'
import './campfire.css'

/** 5つの席の位置（シーンの幅・高さに対する％）。flip は焚き火の方を向かせるための左右反転 */
const SEATS = [
  { left: 50, top: 20, flip: false, back: true }, // 自分：奥の真ん中
  { left: 17, top: 16, flip: false, back: true }, // 奥の左
  { left: 83, top: 16, flip: true, back: true }, // 奥の右
  { left: 21, top: 55, flip: false, back: false }, // 手前の左
  { left: 79, top: 55, flip: true, back: false }, // 手前の右
]

/** 飾り場所の位置（％）と大きさ（幅の％）。夜空はシーンの外（空）に置く */
const DECOR_SPOTS: Record<Exclude<DecorSlot, 'sky'>, { left: number; top: number; w: number; z: number }> = {
  tent: { left: 29, top: -4, w: 20, z: 0 },
  banner: { left: 86, top: -3, w: 20, z: 0 },
  lamp: { left: 36, top: 58, w: 10, z: 3 },
  fireside: { left: 64, top: 58, w: 11, z: 3 },
  pet: { left: 50, top: 82, w: 16, z: 5 },
}

type Props = {
  campers: Camper[]
  connected: boolean
  status: string
  myLevel: number
  myProgress: number // 0〜1
  decor: Record<string, string>
  items: Map<string, UserItem>
  todaySec: number
  /** 空いている飾り場所をタップしたとき（図鑑を開く） */
  onOpenCollection: () => void
}

export function Campfire({
  campers,
  connected,
  status,
  myLevel,
  myProgress,
  decor,
  items,
  todaySec,
  onOpenCollection,
}: Props) {
  // 「3時間前」などは1分ごとの更新で十分。挑戦中の秒の表示は QuestingTime だけが毎秒更新する
  const now = useNow(60_000)

  return (
    <div className="camp-scene">
      <div className="ground" aria-hidden="true" />

      {/* 飾り（夜空以外） */}
      {(Object.keys(DECOR_SPOTS) as Exclude<DecorSlot, 'sky'>[]).map((slot) => (
        <DecorSpot
          key={slot}
          slot={slot}
          itemId={decor[slot]}
          items={items}
          style={{
            left: `${DECOR_SPOTS[slot].left}%`,
            top: `${DECOR_SPOTS[slot].top}%`,
            width: `${DECOR_SPOTS[slot].w}%`,
            zIndex: DECOR_SPOTS[slot].z,
          }}
          onOpen={onOpenCollection}
        />
      ))}

      {/* 焚き火：今日がんばった時間で大きくなる */}
      <div className="fire" title={`今日の焚き火：${formatDuration(todaySec)}`}>
        <CampfireArt stage={fireStage(todaySec)} />
      </div>

      {campers.slice(0, SEATS.length).map((c, i) => {
        const seat = SEATS[i]
        const img = c.status === 'offline' ? AVATAR_IMG.sleep : AVATAR_IMG.sit
        return (
          <div
            key={c.id}
            className={`seat ${c.status}${seat.back ? ' back' : ' front'}${c.isMe ? ' me' : ''}`}
            style={{ left: `${seat.left}%`, top: `${seat.top}%` }}
          >
            <div className="nameplate">
              <span className="name">
                {c.name}
                {c.isMe && <span className="lv">Lv.{myLevel}</span>}
              </span>
              {c.isMe && (
                <span className="xpbar" aria-label={`次のレベルまで${Math.round((1 - myProgress) * 100)}%`}>
                  <span style={{ width: `${Math.round(myProgress * 100)}%` }} />
                </span>
              )}
              {c.status === 'questing' ? (
                <>
                  <span className="status">{c.questTitle ?? 'クエスト'}に挑戦中</span>
                  <QuestingTime startedAt={c.questStartedAt} />
                </>
              ) : (
                <span className="status">{camperStatusText(c, now)}</span>
              )}
            </div>
            <img className={`avatar${seat.flip ? ' flip' : ''}`} src={img} alt="" draggable={false} />
          </div>
        )
      })}

      {!connected && (
        <p className="scene-note">焚き火に接続中…{status !== 'CONNECTING' && `（${status}）`}</p>
      )}
    </div>
  )
}

/** 挑戦中の人の経過時間。ここだけ毎秒描き直す（焚き火全体を毎秒描き直さないように） */
function QuestingTime({ startedAt }: { startedAt: string | null }) {
  const now = useNow()
  return (
    <span className="status time">{formatDuration(startedAt ? (now - Date.parse(startedAt)) / 1000 : 0)}</span>
  )
}

type SpotProps = {
  slot: DecorSlot
  itemId: string | undefined
  items: Map<string, UserItem>
  style: CSSProperties
  onOpen: () => void
  className?: string
}

/** 飾り場所1つ分。飾ってあればアイテムの絵、空いていれば「？」 */
export function DecorSpot({ slot, itemId, items, style, onOpen, className = '' }: SpotProps) {
  const def = itemId ? ITEM_BY_ID.get(itemId) : undefined
  const owned = def ? items.get(def.id) : undefined
  if (def && owned) {
    return (
      <button
        className={`decor ${slot} ${className}`}
        style={style}
        onClick={onOpen}
        aria-label={`${SLOT_LABEL[slot]}：${def.name}`}
      >
        <ItemArt id={def.id} level={itemLevel(owned.count)} />
      </button>
    )
  }
  return (
    <button
      className={`decor empty ${slot} ${className}`}
      style={style}
      onClick={onOpen}
      aria-label={`${SLOT_LABEL[slot]}の飾り場所（空き）`}
    >
      <ItemArt id="" owned={false} />
    </button>
  )
}
