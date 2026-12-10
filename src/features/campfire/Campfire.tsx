// ホームの焚き火シーン：焚き火と、その周りに座る最大5人
//
//  ・自分は焚き火の奥の真ん中。ほかの人は奥の左右・手前の左右に座る
//  ・オンライン＝座っている絵／挑戦中＝座っている絵を薄暗く／オフライン＝寝ている絵
//  ・頭の上に名前と状態。自分にはレベルとXPバーも出す
import { AVATAR_IMG } from '../../config/assets'
import { formatDuration, useNow } from '../../lib/time'
import { camperStatusText } from './camperStatus'
import type { Camper } from './useCampfire'

/** 5つの席の位置（シーンの幅・高さに対する％）。flip は焚き火の方を向かせるための左右反転 */
const SEATS = [
  { left: 50, top: 4, flip: false, back: true }, // 自分：奥の真ん中
  { left: 17, top: 0, flip: false, back: true }, // 奥の左
  { left: 83, top: 0, flip: true, back: true }, // 奥の右
  { left: 21, top: 50, flip: false, back: false }, // 手前の左
  { left: 79, top: 50, flip: true, back: false }, // 手前の右
]

type Props = {
  campers: Camper[]
  connected: boolean
  status: string
  myLevel: number
  myProgress: number // 0〜1
}

export function Campfire({ campers, connected, status, myLevel, myProgress }: Props) {
  const now = useNow()

  return (
    <div className="camp-scene">
      {/* 焚き火（仮：絵ができたら差し替え） */}
      <div className="fire" aria-hidden="true">
        🔥
      </div>

      {campers.slice(0, SEATS.length).map((c, i) => {
        const seat = SEATS[i]
        const img = c.status === 'offline' ? AVATAR_IMG.sleep : AVATAR_IMG.sit
        return (
          <div
            key={c.id}
            className={`seat ${c.status}${seat.back ? ' back' : ' front'}`}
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
                  <span className="status time">
                    {formatDuration(c.questStartedAt ? (now - Date.parse(c.questStartedAt)) / 1000 : 0)}
                  </span>
                </>
              ) : (
                <span className="status">{camperStatusText(c, now)}</span>
              )}
            </div>
            <img
              className={`avatar${seat.flip ? ' flip' : ''}`}
              src={img}
              alt=""
              draggable={false}
            />
          </div>
        )
      })}

      {!connected && (
        <p className="scene-note">
          焚き火に接続中…{status !== 'CONNECTING' && `（${status}）`}
        </p>
      )}
    </div>
  )
}
