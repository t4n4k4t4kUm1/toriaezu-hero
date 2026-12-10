// クエスト挑戦中の画面：自分のアバターがモンスターと戦っている
//
// 見せ方のルール（docs/design.md）
//  ・作業中はモンスターは倒れない。残りHPバーも出さない
//  ・1分で「先制攻撃成功」：モンスターが押され気味の絵になる（作業中で唯一のはっきりした変化）
//  ・30分・60分：宝箱の表示がフェードで静かに変わるだけ
//  ・帰還ボタン＝とどめ。モンスターが降参してから、報酬の画面へ
//  ・動きはその場でゆっくり揺れるだけ。「静止モード」で止められる
import { useState } from 'react'
import { monsterForSession, monsterImg, AVATAR_IMG, type MonsterState } from '../../config/assets'
import { FIRST_STRIKE_SEC } from '../../config/quest'
import { CHEST_LABEL, chestRankFromSec } from '../../config/rewards'
import { formatDuration } from '../../lib/time'
import type { SessionWithTitle } from '../../types/quest'

const STILL_KEY = 'toriaezu-hero:still-mode'
/** とどめの演出を見せる時間（ミリ秒） */
const FINISH_MS = 1400

function loadStill(): boolean {
  try {
    return localStorage.getItem(STILL_KEY) === '1'
  } catch {
    return false
  }
}

type Props = {
  session: SessionWithTitle
  elapsedSec: number
  onReturn: () => void
}

export function QuestSessionPanel({ session, elapsedSec, onReturn }: Props) {
  const [still, setStill] = useState(loadStill)
  const [finishing, setFinishing] = useState(false)

  const struck = elapsedSec >= FIRST_STRIKE_SEC
  const chest = chestRankFromSec(elapsedSec)
  const monsterNo = monsterForSession(session.id)
  const monsterState: MonsterState = finishing && struck ? 'surrender' : struck ? 'pressed' : 'normal'

  function toggleStill() {
    const next = !still
    setStill(next)
    try {
      localStorage.setItem(STILL_KEY, next ? '1' : '0')
    } catch {
      // 保存できなくても、今だけ切り替われば十分
    }
  }

  function handleReturn() {
    if (finishing) return
    // 1分未満なら演出なしで帰還。1分以上なら、降参の絵を少し見せてから帰還
    if (!struck) {
      onReturn()
      return
    }
    setFinishing(true)
    setTimeout(onReturn, FINISH_MS)
  }

  return (
    <div className={`quest-scene${still ? ' still' : ''}`}>
      <div className="quest-top">
        <span className="quest-title">{session.title}</span>
        <span className="quest-timer">{formatDuration(elapsedSec)}</span>
      </div>

      <div className="battle">
        <img className="hero" src={AVATAR_IMG.sit} alt="" draggable={false} />
        {/* 状態ごとの絵を重ねておき、表示するものだけフェードで切り替える（急な出現を避ける） */}
        <div className="monster">
          {(['normal', 'pressed', 'surrender'] as const).map((s) => (
            <img
              key={s}
              src={monsterImg(monsterNo, s)}
              alt=""
              draggable={false}
              className={s === monsterState ? 'shown' : ''}
            />
          ))}
        </div>
      </div>

      <div className="quest-status">
        {finishing ? (
          <p className="strong">とどめの一撃！ モンスターは降参した！</p>
        ) : struck ? (
          <p>
            先制攻撃成功！ <span className={`chest-chip ${chest}`}>{CHEST_LABEL[chest]}</span>
          </p>
        ) : (
          <p className="muted">まずは1分、手を動かしてみよう</p>
        )}
      </div>

      <button className="primary big full" onClick={handleReturn} disabled={finishing}>
        {struck ? 'とどめを刺して帰還' : 'キャンプに帰還する'}
      </button>

      <button className="still-toggle small" onClick={toggleStill} aria-pressed={still}>
        {still ? '▶ 動きをつける' : '⏸ 静止モード'}
      </button>
    </div>
  )
}
