// クエスト挑戦中の画面：自分のアバターがモンスターと戦っている
//
// 見せ方のルール（docs/design.md）
//  ・作業中はモンスターは倒れない。残りHPバーも出さない
//  ・1分で「先制攻撃成功」：ポコッと1回だけ当たる演出＋モンスターが押され気味の絵になる
//    （作業中で唯一のはっきりした変化）
//  ・その後は「与えたダメージ」が増えていくだけ（減る数字は出さない）。
//    10分ごとに、モンスターの足元に戦利品（宝石）が1つずつ増える
//  ・30分・60分：宝箱の表示がフェードで静かに変わるだけ
//  ・帰還ボタン＝とどめ。モンスターが降参してから、報酬の画面へ
//  ・動きはその場でゆっくり揺れるだけ。「静止モード」で止められる
import { useEffect, useRef, useState } from 'react'
import { AVATAR_IMG, MONSTER_NAMES, monsterForSession, monsterImg, type MonsterState } from '../../config/assets'
import { FIRST_STRIKE_SEC } from '../../config/quest'
import { CHEST_LABEL, chestRankFromSec } from '../../config/rewards'
import { formatDuration } from '../../lib/time'
import type { SessionWithTitle } from '../../types/quest'
import { ChestArt } from './ChestArt'

const STILL_KEY = 'toriaezu-hero:still-mode'
/** とどめの演出を見せる時間（ミリ秒） */
const FINISH_MS = 1400
/** 戦利品が1つ増える間隔（秒）と、足元に並べる上限 */
const LOOT_EVERY_SEC = 10 * 60
const LOOT_MAX = 12

function loadStill(): boolean {
  try {
    return localStorage.getItem(STILL_KEY) === '1'
  } catch {
    return false
  }
}

/** 与えたダメージの合計（1分の先制攻撃で 100、そのあと1秒ごとに少しずつ増える） */
function totalDamage(elapsedSec: number): number {
  if (elapsedSec < FIRST_STRIKE_SEC) return 0
  return 100 + Math.floor((elapsedSec - FIRST_STRIKE_SEC) * 1.7)
}

const GEM_COLORS = ['#8fc6ff', '#a8e6a1', '#ffb3c7', '#f2c94c']

type Props = {
  session: SessionWithTitle
  elapsedSec: number
  onReturn: () => void
  /** デモモードのときだけ：時間を早送りする */
  onAdvance?: ((sec: number) => void) | null
}

export function QuestSessionPanel({ session, elapsedSec, onReturn, onAdvance }: Props) {
  const [still, setStill] = useState(loadStill)
  const [finishing, setFinishing] = useState(false)
  const [hit, setHit] = useState(false)

  const struck = elapsedSec >= FIRST_STRIKE_SEC
  const chest = chestRankFromSec(elapsedSec)
  const monsterNo = monsterForSession(session.id, session.monster_no)
  const monsterState: MonsterState = finishing && struck ? 'surrender' : struck ? 'pressed' : 'normal'
  const loot = Math.min(LOOT_MAX, Math.floor(elapsedSec / LOOT_EVERY_SEC))

  // 先制攻撃の瞬間（この画面を見ている間に1分を超えたとき）だけ、ヒット演出を1回出す
  const wasStruck = useRef(struck)
  useEffect(() => {
    if (struck && !wasStruck.current) {
      // oxlint-disable-next-line react/set-state-in-effect
      setHit(true)
      const id = setTimeout(() => setHit(false), 1300)
      wasStruck.current = true
      return () => clearTimeout(id)
    }
    wasStruck.current = struck
  }, [struck])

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
    <div className={`quest-scene${still ? ' still' : ''}${struck ? ' struck' : ''}${finishing ? ' finishing' : ''}`}>
      <div className="quest-top">
        <span className="quest-title">{session.title}</span>
        <span className="quest-timer">{formatDuration(elapsedSec)}</span>
      </div>

      <p className="encounter">
        {finishing ? `${MONSTER_NAMES[monsterNo]}は白旗をあげた！` : `${MONSTER_NAMES[monsterNo]}があらわれた！`}
      </p>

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
          {hit && (
            <svg className="hit-burst" viewBox="0 0 100 100" aria-hidden="true">
              <path
                d="M50 4 L60 34 L92 22 L70 48 L98 64 L64 66 L70 98 L50 74 L30 98 L36 66 L2 64 L30 48 L8 22 L40 34 Z"
                fill="#fff3b0"
                stroke="#1b1b1b"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <text x="50" y="58" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#1b1b1b">
                ポコッ
              </text>
            </svg>
          )}
          {/* 足元の戦利品：増える一方 */}
          <div className="loot" aria-label={`戦利品 ${loot}個`}>
            {Array.from({ length: loot }, (_, i) => (
              <svg key={i} className="gem" viewBox="0 0 20 20" aria-hidden="true">
                <path
                  d="M4 7 L10 2 L16 7 L10 18 Z"
                  fill={GEM_COLORS[i % GEM_COLORS.length]}
                  stroke="#1b1b1b"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            ))}
          </div>
        </div>
      </div>

      <div className="quest-status">
        {finishing ? (
          <p className="strong">とどめの一撃！ モンスターは降参した！</p>
        ) : struck ? (
          <>
            <div className="battle-stats">
              <div className="stat">
                <span className="stat-label">与えたダメージ</span>
                <span className="stat-value">{totalDamage(elapsedSec).toLocaleString()}</span>
              </div>
              <div className={`stat chest-stat ${chest}`}>
                <ChestArt rank={chest} />
                <span className="stat-label">{CHEST_LABEL[chest]}</span>
              </div>
            </div>
            <p className="small muted">先制攻撃成功！ 宝箱は確定。好きなときに帰還してOK</p>
          </>
        ) : (
          <p className="muted">まずは1分、手を動かしてみよう</p>
        )}
      </div>

      <button className="primary big full" onClick={handleReturn} disabled={finishing}>
        {struck ? 'とどめを刺して帰還' : 'キャンプに帰還する'}
      </button>

      <div className="quest-bottom">
        <button className="still-toggle small" onClick={toggleStill} aria-pressed={still}>
          {still ? '▶ 動きをつける' : '⏸ 静止モード'}
        </button>
        {onAdvance && (
          <span className="demo-advance">
            <button className="still-toggle small" onClick={() => onAdvance(60)}>
              デモ：+1分
            </button>
            <button className="still-toggle small" onClick={() => onAdvance(10 * 60)}>
              +10分
            </button>
          </span>
        )}
      </div>
    </div>
  )
}
