// 「みんなの様子」：焚き火に入りきらない人も含めた、オンラインの人の一覧
// （本番デザインでは画面左上のアイコンから開く「フレンド一覧」の中に入れる）
import { useState } from 'react'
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
  const now = useNow()
  const questingCount = onlineOthers.filter((c) => c.status === 'questing').length

  return (
    <>
      <button className="people-button" onClick={() => setOpen(true)}>
        👥 みんな
        {/* 開かなくても「誰かががんばっている」ことが分かるように、挑戦中の人数をバッジで出す */}
        {questingCount > 0 && <span className="badge">{questingCount}人が挑戦中</span>}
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
            <ul className="card-list">
              {onlineOthers.map((c) => (
                <li key={c.id} className={`card camper-row ${c.status}`}>
                  <span className="card-title">{c.name}</span>
                  <span className="camper-status small">{camperStatusText(c, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </>
  )
}
