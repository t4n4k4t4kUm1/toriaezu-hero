// 左上の「フレンド／みんな」アイコンと、その一覧
// （フレンド機能ができるまでは「最近来たみんな」を表示する）
import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import { useNow } from '../../lib/time'
import { camperStatusText } from './camperStatus'
import type { Camper } from './useCampfire'

type Props = {
  onlineOthers: Camper[]
  hiddenQuestingCount: number
}

export function PeoplePanel({ onlineOthers, hiddenQuestingCount }: Props) {
  const [open, setOpen] = useState(false)
  const questingCount = onlineOthers.filter((c) => c.status === 'questing').length

  return (
    <>
      <button className="icon-tile" onClick={() => setOpen(true)} aria-label="みんなの様子">
        <Icon name="people" size={30} />
        {/* 開かなくても「誰かががんばっている」ことが分かるように、挑戦中の人数をバッジで出す */}
        {questingCount > 0 && <span className="tile-badge">{questingCount}人が挑戦中</span>}
      </button>

      {open && (
        <Modal title="みんなの様子" onClose={() => setOpen(false)}>
          <p className="small">
            挑戦中 {questingCount}人 ／ オンライン {onlineOthers.length}人
            {hiddenQuestingCount > 0 && (
              <>
                <br />
                焚き火に入りきらない人：ほか{hiddenQuestingCount}人が挑戦中
              </>
            )}
          </p>
          {onlineOthers.length === 0 ? (
            <p className="muted">今はほかに誰もいないみたい。</p>
          ) : (
            <PeopleList people={onlineOthers} />
          )}
        </Modal>
      )}
    </>
  )
}

/** 一覧（開いている間だけ、毎秒の時刻で描き直す） */
function PeopleList({ people }: { people: Camper[] }) {
  const now = useNow()
  return (
    <ul className="card-list">
      {people.map((c) => (
        <li key={c.id} className={`card camper-row ${c.status}`}>
          <span className="card-title">{c.name}</span>
          <span className="camper-status small">{camperStatusText(c, now)}</span>
        </li>
      ))}
    </ul>
  )
}
