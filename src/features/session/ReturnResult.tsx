// 報酬受け取り（帰還したあとに出る）
//   1. 自動帰還のときだけ：実際の作業時間を自己申告
//   2. 1行冒険日誌（必須）を書くと「宝箱を開ける！」が押せる
//   3. 宝箱がガタガタ揺れて → パカッと開いて → アイテムが1つずつ出てくる
//   4. 最後に XP・レベルアップ・予約達成ボーナスのまとめ
// 端末で「視差効果を減らす」設定なら、揺れや光の演出は省いてすぐに結果を出す。
import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { ITEM_BY_ID, itemLevel, rarityStars } from '../../config/items'
import { levelFromXp } from '../../config/level'
import { FIRST_STRIKE_SEC } from '../../config/quest'
import { CHEST_LABEL, DECLARE_OPTIONS, chestRankFromSec } from '../../config/rewards'
import { formatDuration } from '../../lib/time'
import type { ClaimResult, SessionWithTitle } from '../../types/quest'
import { ItemArt } from '../collection/ItemArt'
import { ChestArt } from './ChestArt'

type Props = {
  session: SessionWithTitle
  /** 受け取る前の XP（レベルアップしたかを判定するため） */
  xpBefore: number
  onClaim: (memo: string | null, declaredSec: number | null) => Promise<ClaimResult | null>
  /** 結果を見終わったとき */
  onDone: (result: ClaimResult | null) => void
}

const reduceMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** 宝箱が揺れている時間・開いてからアイテムが出るまでの時間（ミリ秒） */
const SHAKE_MS = 1100
const OPEN_MS = 700

type Phase = 'form' | 'shaking' | 'opened' | 'items' | 'summary'

export function ReturnResult({ session, xpBefore, onClaim, onDone }: Props) {
  const recorded = session.recorded_duration_sec ?? 0
  const struck = recorded >= FIRST_STRIKE_SEC

  const [declaredSec, setDeclaredSec] = useState<number | null>(null) // null ＝ 記録どおり
  const [memo, setMemo] = useState('')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ClaimResult | null>(null)
  const [phase, setPhase] = useState<Phase>('form')
  const [itemIndex, setItemIndex] = useState(0)

  const effectiveSec = declaredSec ?? recorded
  const chest = result?.chest ?? chestRankFromSec(effectiveSec)
  const memoOk = memo.trim().length >= 1 && memo.trim().length <= 50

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
    if (!memoOk || sending) return
    setSending(true)
    const r = await onClaim(memo.trim(), session.is_auto_returned ? declaredSec : null)
    setSending(false)
    if (!r) return
    setResult(r)
    setPhase(reduceMotion() ? (r.items.length > 0 ? 'items' : 'summary') : 'shaking')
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
          {leveledUp && <p className="level-up">レベルアップ！ Lv.{levelFromXp(result.xp)}</p>}
          {newCount > 0 && <p>図鑑に {newCount}個 登録された！</p>}
          {result.reservation_bonus && <p>予約クエスト達成！</p>}
          {result.honest && (
            <p className="muted small">正直に教えてくれてありがとう。その誠実さこそ勇者の証だ。</p>
          )}
          <button className="primary big full" onClick={() => onDone(result)}>
            キャンプに戻る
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

        <label htmlFor="memo">1行冒険日誌：いま何を触った？</label>
        <input
          id="memo"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={50}
          placeholder="例：テキストを開いた、1行書いた"
          autoComplete="off"
        />

        <button type="submit" className="primary big" disabled={!memoOk || sending}>
          宝箱を開ける！
        </button>
      </form>
    </Modal>
  )
}
