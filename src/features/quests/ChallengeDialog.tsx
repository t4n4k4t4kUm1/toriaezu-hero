// 「クエストに挑戦」：クエスト名を入れて「挑戦！」
import { useState, type FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { CHEST_LABEL, CHEST_PREVIEW } from '../../config/rewards'
import { ChestArt } from '../session/ChestArt'
import type { Quest } from '../../types/quest'
import { RecentQuestChips } from './RecentQuestChips'
import './quests.css'

/** まだクエストがない人に出す例（最初の一歩を軽くする） */
const EXAMPLES = ['机の上を1つ片付ける', 'メールを1通返す', '教科書を開く', '服を1枚たたむ']

type Props = {
  recentQuests: Quest[]
  pinnedQuests?: Quest[]
  /** 最初から入れておくクエスト名（ピン留めから開いたとき） */
  initialTitle?: string
  onSubmit: (title: string) => Promise<void>
  onClose: () => void
  /** 図鑑でまだ見つけていないアイテムの数 */
  undiscovered?: number
}

export function ChallengeDialog({
  recentQuests,
  pinnedQuests = [],
  initialTitle = '',
  onSubmit,
  onClose,
  undiscovered,
}: Props) {
  const [title, setTitle] = useState(initialTitle)
  const [sending, setSending] = useState(false)
  const trimmed = title.trim()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!trimmed || sending) return
    setSending(true)
    await onSubmit(trimmed)
    setSending(false)
  }

  return (
    <Modal title="クエストに挑戦" onClose={onClose} closeOnBackdrop={false}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        <label htmlFor="challenge-title">何に挑戦する？</label>
        <input
          id="challenge-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={50}
          placeholder="例：レポートのファイルを開く"
          autoComplete="off"
          autoFocus
        />
        <RecentQuestChips quests={pinnedQuests} onPick={setTitle} label="ピン留め：" />
        <RecentQuestChips quests={recentQuests} onPick={setTitle} />
        {pinnedQuests.length === 0 && recentQuests.length === 0 && (
          <div className="chips">
            <span className="muted small">たとえば：</span>
            {EXAMPLES.map((t) => (
              <button type="button" key={t} className="chip" onClick={() => setTitle(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
        <p className="muted small field-note">やり切らなくていい。「1分だけ手をつける」くらいの大きさがちょうどいい。</p>
        {/* 挑戦する前に「何がもらえるか」を見せる */}
        <div className="chest-ladder" aria-label="宝箱の中身">
          {CHEST_PREVIEW.map((c) => (
            <div key={c.rank} className="ladder-step">
              <ChestArt rank={c.rank} />
              <span className="ladder-at">{c.at}</span>
              <span className="ladder-name">{CHEST_LABEL[c.rank]}</span>
              <span className="ladder-text">{c.text}</span>
            </div>
          ))}
        </div>
        {undiscovered !== undefined && undiscovered > 0 && (
          <p className="muted small center">まだ見ぬアイテムが {undiscovered}個 眠っている…</p>
        )}
        <button type="submit" className="primary big" disabled={!trimmed || sending}>
          挑戦！
        </button>
      </form>
    </Modal>
  )
}
