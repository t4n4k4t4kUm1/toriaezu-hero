// 「クエスト一覧」ページ：予約中・見送った・すべてのクエスト・しまったクエスト
//
// v0.4：
//  ・入力ミスや、もうやらないクエストを「しまう」（一覧から隠す。記録は消えない。また挑戦すると自動で戻る）
//  ・今日の予約もここに出して、挑戦・取り消しができるように
//  ・合計時間を「1:00:00」ではなく「1時間」のように読める形に
import { Icon } from '../../components/Icon'
import { formatDateJa, formatTime } from '../../lib/date'
import { formatDurationJa } from '../../lib/time'
import type { Quest, ReservationWithTitle } from '../../types/quest'
import './quests.css'

type Props = {
  quests: Quest[]
  archivedQuests: Quest[]
  todayReservations: ReservationWithTitle[]
  upcomingReservations: ReservationWithTitle[]
  missedReservations: ReservationWithTitle[]
  busy: boolean
  onStart: (title: string) => void
  onReserve: (title: string) => void
  onTogglePin: (quest: Quest) => void
  onArchive: (quest: Quest, archived: boolean) => void
  onCancelReservation: (id: string) => void
}

function When({ r, withDate = true }: { r: ReservationWithTitle; withDate?: boolean }) {
  const parts = [
    withDate ? formatDateJa(r.scheduled_date) : '今日',
    r.scheduled_time ? formatTime(r.scheduled_time) : null,
    r.trigger_text,
  ].filter(Boolean)
  return <span className="muted small">{parts.join(' ')}</span>
}

export function QuestListPage(props: Props) {
  const { quests, archivedQuests, busy } = props
  const todayOpen = props.todayReservations.filter((r) => !r.fulfilled_at)
  // ピン留めを先頭に
  const sorted = [...quests].sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))

  return (
    <div className="quest-list-page">
      {(todayOpen.length > 0 || props.upcomingReservations.length > 0) && (
        <section>
          <h2>予約中</h2>
          <ul className="card-list">
            {todayOpen.map((r) => (
              <li key={r.id} className="paper-card reservation-card">
                <div className="rc-main">
                  <span className="card-title">{r.title}</span>
                  <When r={r} withDate={false} />
                </div>
                <div className="card-buttons">
                  <button className="ghost small" onClick={() => props.onCancelReservation(r.id)}>
                    取り消す
                  </button>
                  <button className="primary" disabled={busy} onClick={() => props.onStart(r.title)}>
                    挑戦
                  </button>
                </div>
              </li>
            ))}
            {props.upcomingReservations.map((r) => (
              <li key={r.id} className="paper-card reservation-card">
                <div className="rc-main">
                  <span className="card-title">{r.title}</span>
                  <When r={r} />
                </div>
                <button className="ghost small" onClick={() => props.onCancelReservation(r.id)}>
                  取り消す
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {props.missedReservations.length > 0 && (
        <section>
          <h2>見送ったクエスト</h2>
          <p className="muted small section-note">予約した日に挑戦しなかったもの。罰はありません。</p>
          <ul className="card-list">
            {props.missedReservations.map((r) => (
              <li key={r.id} className="paper-card reservation-card missed">
                <div className="rc-main">
                  <span className="card-title">{r.title}</span>
                  <When r={r} />
                </div>
                <button onClick={() => props.onReserve(r.title)}>予約し直す</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>クエスト</h2>
        {sorted.length === 0 ? (
          <p className="muted">まだクエストがありません。ホームから挑戦か予約をしてみよう。</p>
        ) : (
          <ul className="card-list">
            {sorted.map((q) => (
              <li key={q.id} className={`paper-card quest-card${q.is_pinned ? ' pinned' : ''}`}>
                <div className="qc-head">
                  <span className="card-title">{q.title}</span>
                  <button
                    className={`pin-button${q.is_pinned ? ' on' : ''}`}
                    onClick={() => props.onTogglePin(q)}
                    aria-pressed={q.is_pinned}
                    aria-label={q.is_pinned ? 'ピン留めを外す' : 'ピン留めする（挑戦のときに上に出る）'}
                  >
                    <Icon name="pin" size={22} />
                  </button>
                </div>
                <span className="muted small">
                  {q.attempt_count > 0 ? `挑戦 ${q.attempt_count}回` : 'まだ挑戦していない'}
                  {q.total_duration_sec > 0 && `・合計 ${formatDurationJa(q.total_duration_sec)}`}
                </span>
                <div className="qc-actions">
                  <button className="primary" disabled={busy} onClick={() => props.onStart(q.title)}>
                    挑戦
                  </button>
                  <button onClick={() => props.onReserve(q.title)}>予約</button>
                  <button className="ghost small archive-button" onClick={() => props.onArchive(q, true)}>
                    <Icon name="box" size={18} />
                    しまう
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {archivedQuests.length > 0 && (
        <details className="archived">
          <summary>しまったクエスト（{archivedQuests.length}）</summary>
          <p className="muted small section-note">記録は残っています。また挑戦すると、自動で一覧に戻ります。</p>
          <ul className="card-list">
            {archivedQuests.map((q) => (
              <li key={q.id} className="paper-card reservation-card missed">
                <div className="rc-main">
                  <span className="card-title">{q.title}</span>
                </div>
                <button onClick={() => props.onArchive(q, false)}>戻す</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
