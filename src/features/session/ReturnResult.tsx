// 報酬受け取り（帰還したあとに出る）
//   1. 自動帰還のときだけ：実際の作業時間を自己申告
//   2. 1行冒険日誌（任意。書くと XP+5）→「宝箱を開ける！」
//   3. 宝箱がガタガタ揺れて → パカッと開いて → アイテムが1つずつ出てくる
//      （まだ飾っていないアイテムは、その場で「キャンプに飾る」）
//   4. 最後に XP・レベルアップ・ボーナスのまとめ
// 「動きを少なくする」設定なら、揺れや光の演出は省いてすぐに結果を出す。
import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { ITEM_BY_ID, itemLevel, rarityStars } from '../../config/items'
import { levelFromXp } from '../../config/level'
import { FIRST_STRIKE_SEC } from '../../config/quest'
import { CHEST_LABEL, DECLARE_OPTIONS, MEMO_BONUS_XP, MEMO_MAX, chestRankFromSec } from '../../config/rewards'
import { isReducedMotion } from '../../lib/motion'
import { formatDuration } from '../../lib/time'
import type { ClaimResult, SessionWithTitle } from '../../types/quest'
import { ItemArt } from '../collection/ItemArt'
import { ChestArt } from './ChestArt'
import './reward.css'

type Props = {
  session: SessionWithTitle
  /** 受け取る前の XP（レベルアップしたかを判定するため） */
  xpBefore: number
  onClaim: (memo: string | null, declaredSec: number | null) => Promise<ClaimResult | null>
  /** アイテムを飾る（成功したら true） */
  onDecorate: (slot: string, itemId: string) => Promise<boolean>
  /** 結果を見終わったとき（openJournal なら、そのまま冒険日誌へ） */
  onDone: (result: ClaimResult | null, openJournal?: boolean) => void
}

/** 宝箱が揺れている時間・開いてからアイテムが出るまでの時間（ミリ秒） */
const SHAKE_MS = 1100
const OPEN_MS = 700

type Phase = 'form' | 'shaking' | 'opened' | 'items' | 'summary'

export function ReturnResult({ session, xpBefore, onClaim, onDecorate, onDone }: Props) {
  const recorded = session.recorded_duration_sec ?? 0
  const struck = recorded >= FIRST_STRIKE_SEC

  const [declaredSec, setDeclaredSec] = useState<number | null>(null) // null ＝ 記録どおり
  const [memo, setMemo] = useState('')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ClaimResult | null>(null)
  const [phase, setPhase] = useState<Phase>('form')
  const [itemIndex, setItemIndex] = useState(0)
  /** その場で飾ったアイテム（飾り場所 → アイテムID） */
  const [placed, setPlaced] = useState<Record<string, string>>({})

  const effectiveSec = declaredSec ?? recorded
  const chest = result?.chest ?? chestRankFromSec(effectiveSec)
  const hasMemo = memo.trim().length > 0

  // 揺れる → 開く → アイテム、と自動で進める
  useEffect(() => {
    if (phase === 'shaking') {
      const id = setTimeout(() => setPhase('opened'), SHAKE_MS)
      return () => clearTimeout(id)
    }
    if (phase === 'opened') {
      const id = setTimeout(() => setPhase(result && result.items.length > 0 ? 'items' : 'summary'), OPEN_MS)
      return () => clearTimeout(id)
    }
  }, [phase, result])

  async function handleOpen(e: FormEvent) {
    e.preventDefault()
    if (sending) return
    setSending(true)
    const r = await onClaim(memo.trim() || null, session.is_auto_returned ? declaredSec : null)
    setSending(false)
    if (!r) return
    setResult(r)
    setPhase(isReducedMotion() ? (r.items.length > 0 ? 'items' : 'summary') : 'shaking')
  }

  // ----- 1分未満で帰還したとき -----
  if (!struck) {
    return (
      <Modal title="偵察完了！">
        <div className="reward">
          <p>
            「{session.title}」 {formatDuration(recorded)}
          </p>
          <p>クエストを開いただけでもえらい！</p>
          <p className="muted small">1分続けると先制攻撃が決まって、宝箱が手に入るよ。</p>
          <button
            className="primary big full"
            disabled={sending}
            onClick={async () => {
              setSending(true)
              const r = await onClaim(null, null)
              onDone(r)
            }}
          >
            OK
          </button>
        </div>
      </Modal>
    )
  }

  // ----- 宝箱の演出 -----
  if (result && (phase === 'shaking' || phase === 'opened')) {
    return (
      <Modal title={CHEST_LABEL[chest]}>
        <div className="reward chest-stage">
          <div className={`chest-wrap ${phase}`}>
            <ChestArt rank={chest} open={phase === 'opened'} />
          </div>
          <p className="muted">{phase === 'shaking' ? 'ガタガタ…' : 'パカッ！'}</p>
        </div>
      </Modal>
    )
  }

  // ----- アイテムを1つずつ見せる -----
  if (result && phase === 'items') {
    const drop = result.items[itemIndex]
    const def = ITEM_BY_ID.get(drop.item_id)
    const isLast = itemIndex >= result.items.length - 1
    const isBonus = result.reservation_bonus && isLast
    const slot = def?.slot
    const shownInCamp = slot ? (placed[slot] ?? result.decor[slot]) === drop.item_id : false
    const current = slot ? ITEM_BY_ID.get(placed[slot] ?? result.decor[slot] ?? '') : undefined
    return (
      <Modal title={`アイテム ${itemIndex + 1} / ${result.items.length}`}>
        <div className="reward">
          <div key={itemIndex} className={`drop-card r${def?.rarity ?? 1}`}>
            {drop.is_new && <span className="drop-tag new">NEW!</span>}
            {!drop.is_new && drop.leveled_up && <span className="drop-tag up">パワーアップ！</span>}
            <ItemArt id={drop.item_id} level={itemLevel(drop.count)} />
            <span className="stars">{def ? rarityStars(def.rarity) : ''}</span>
            <span className="drop-name">{def?.name ?? drop.item_id}</span>
            <span className="muted small">
              {drop.is_new ? def?.flavor : `Lv.${itemLevel(drop.count)}・${drop.count}個目`}
            </span>
          </div>
          {isBonus && <p className="bonus-note">予約達成ボーナス！</p>}
          {slot &&
            (shownInCamp ? (
              <p className="small placed-note">キャンプに飾ってあります</p>
            ) : (
              <button
                className="small"
                onClick={async () => {
                  if (await onDecorate(slot, drop.item_id)) setPlaced((p) => ({ ...p, [slot]: drop.item_id }))
                }}
              >
                キャンプに飾る{current ? `（いまは「${current.name}」）` : ''}
              </button>
            ))}
          <button
            className="primary big full"
            onClick={() => (isLast ? setPhase('summary') : setItemIndex((i) => i + 1))}
          >
            {isLast ? 'つぎへ' : 'つぎのアイテム'}
          </button>
        </div>
      </Modal>
    )
  }

  // ----- まとめ -----
  if (result) {
    const leveledUp = levelFromXp(result.xp) > levelFromXp(xpBefore)
    const newCount = result.items.filter((i) => i.is_new).length
    return (
      <Modal title="冒険の成果">
        <div className="reward">
          <div className="summary-chest">
            <ChestArt rank={result.chest} open />
          </div>
          <p className="reward-numbers">XP +{result.earned_xp}</p>
          {result.memo_bonus_xp > 0 && <p className="small muted">（日誌ボーナス +{result.memo_bonus_xp} をふくむ）</p>}
          {leveledUp && <p className="level-up">レベルアップ！ Lv.{levelFromXp(result.xp)}</p>}
          {newCount > 0 && <p>図鑑に {newCount}個 登録された！</p>}
          {result.reservation_bonus && <p>予約クエスト達成！</p>}
          {result.honest && (
            <p className="muted small">正直に教えてくれてありがとう。その誠実さこそ勇者の証だ。</p>
          )}
          <button className="primary big full" onClick={() => onDone(result)}>
            キャンプに戻る
          </button>
          <button className="ghost small" onClick={() => onDone(result, true)}>
            冒険日誌を見る
          </button>
        </div>
      </Modal>
    )
  }

  // ----- 宝箱を開ける前（日誌の入力） -----
  return (
    <Modal title={session.is_auto_returned ? '焚き火の薪が燃え尽きた' : 'キャンプに帰還した'}>
      <form className="reward dialog-form" onSubmit={handleOpen}>
        {session.is_auto_returned ? (
          <>
            <p>
              薪が燃え尽きるまで（2時間）集中していたようだ！
              <br />「{session.title}」の実際の作業時間はどれくらいだった？
            </p>
            <div className="choice-row">
              {DECLARE_OPTIONS.map((o) => (
                <button
                  type="button"
                  key={o.label}
                  className={declaredSec === o.sec ? 'chip selected' : 'chip'}
                  aria-pressed={declaredSec === o.sec}
                  onClick={() => setDeclaredSec(o.sec)}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <p className="muted small">寝落ちや止め忘れでも大丈夫。正直に教えてね。</p>
          </>
        ) : (
          <p>
            「{session.title}」 {formatDuration(recorded)}
          </p>
        )}

        <div className="pre-chest">
          <ChestArt rank={chestRankFromSec(effectiveSec)} />
        </div>
        <p className="chest-name">{CHEST_LABEL[chestRankFromSec(effectiveSec)]}をゲット！</p>
        {session.reservation_id && <p className="small bonus-note">予約達成ボーナスで、アイテムがもう1個！</p>}

        <label htmlFor="memo">
          1行冒険日誌<span className="memo-bonus">書くと XP+{MEMO_BONUS_XP}</span>
        </label>
        <input
          id="memo"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={MEMO_MAX}
          placeholder="いま何を触った？（例：見出しだけ書いた）"
          autoComplete="off"
        />
        <p className="muted small field-note">書かなくても宝箱は開けられます。書いたものは「冒険日誌」で読み返せます。</p>

        <button type="submit" className="primary big" disabled={sending}>
          {hasMemo ? '宝箱を開ける！' : '日誌なしで宝箱を開ける'}
        </button>
      </form>
    </Modal>
  )
}
