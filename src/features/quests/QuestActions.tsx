// キャンプの看板「今日の予約」：看板そのものと、タップで開く一覧
import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { formatTime } from '../../lib/date'
import type { ReservationWithTitle } from '../../types/quest'

type Props = {
  busy: boolean // 挑戦中は新しく挑戦できない
  todayReservations: ReservationWithTitle[]
  onStart: (title: string) => void
}

export function QuestActions({ busy, todayReservations, onStart }: Props) {
  const [open, setOpen] = useState(false)
  const remaining = todayReservations.filter((r) => !r.fulfilled_at).length

  return (
    <>
      <button className="signboard" onClick={() => setOpen(true)} aria-label="今日の予約クエスト">
        <span className="sign-title">今日の予約</span>
        <span className="sign-count">{remaining}件</span>
      </button>

      {open && (
        <Modal title="今日の予約クエスト" onClose={() => setOpen(false)}>
          {todayReservations.length === 0 ? (
            <p className="muted">今日の予約はありません。「クエストを予約」から入れられます。</p>
          ) : (
            <ul className="card-list">
              {todayReservations.map((r) => (
                <li key={r.id} className={r.fulfilled_at ? 'card done' : 'card'}>
                  <div>
                    <span className="card-title">{r.title}</span>
                    {r.scheduled_time && <span className="muted small">{formatTime(r.scheduled_time)}</span>}
                    {r.trigger_text && <span className="muted small">{r.trigger_text}</span>}
                  </div>
                  {r.fulfilled_at ? (
                    <span className="badge done">達成</span>
                  ) : (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => {
                        setOpen(false)
                        onStart(r.title)
                      }}
                    >
                      挑戦！
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </>
  )
}
