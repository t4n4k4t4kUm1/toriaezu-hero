// キャンプの看板「今日の予約」：看板そのものと、タップで開く一覧
//
// ・予約した時刻の15分前〜1時間後は、看板が光って知らせる（v0.2 の設計書にあったが未実装だった）
// ・今日の予約も、ここから取り消せる
import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { formatTime } from '../../lib/date'
import { useNow } from '../../lib/time'
import type { ReservationWithTitle } from '../../types/quest'
import { isSoon } from './reservationTiming'

type Props = {
  busy: boolean // 挑戦中は新しく挑戦できない
  reservations: ReservationWithTitle[]
  onStart: (title: string) => void
  onCancel: (id: string) => void
}

export function TodaySignboard({ busy, reservations, onStart, onCancel }: Props) {
  const [open, setOpen] = useState(false)
  const now = useNow(60_000) // 1分ごとで十分
  const remaining = reservations.filter((r) => !r.fulfilled_at).length
  const glow = reservations.some((r) => isSoon(r, now))

  return (
    <>
      <button
        className={`signboard${glow ? ' glow' : ''}`}
        onClick={() => setOpen(true)}
        aria-label={`今日の予約クエスト ${remaining}件${glow ? '（そろそろの予約があります）' : ''}`}
      >
        <span className="sign-title">今日の予約</span>
        <span className="sign-count">{remaining}件</span>
      </button>

      {open && (
        <Modal title="今日の予約クエスト" onClose={() => setOpen(false)}>
          {reservations.length === 0 ? (
            <p className="muted">今日の予約はありません。「クエストを予約」から入れられます。</p>
          ) : (
            <ul className="card-list">
              {reservations.map((r) => (
                <li key={r.id} className={`card${r.fulfilled_at ? ' done' : ''}${isSoon(r, now) ? ' soon' : ''}`}>
                  <div>
                    <span className="card-title">{r.title}</span>
                    {r.scheduled_time && <span className="muted small">{formatTime(r.scheduled_time)}</span>}
                    {r.trigger_text && <span className="muted small">{r.trigger_text}</span>}
                  </div>
                  {r.fulfilled_at ? (
                    <span className="badge done">達成</span>
                  ) : (
                    <div className="card-buttons">
                      <button className="ghost small" onClick={() => onCancel(r.id)}>
                        取り消す
                      </button>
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
                    </div>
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
