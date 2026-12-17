// 冒険日誌：これまでの挑戦と、帰還したときに書いた「1行日誌」を読み返すページ
//
// v0.3 までは日誌を書かせているのに、読み返す場所がなかった。
// ここで「この7日間の焚き火」と、日ごとの挑戦の記録を見られる。
import { MONSTER_NAMES } from '../../config/assets'
import { CHEST_LABEL, type ChestRank } from '../../config/rewards'
import { formatDateJa } from '../../lib/date'
import { formatDurationJa } from '../../lib/time'
import type { SessionWithTitle } from '../../types/quest'
import { FlameIcon } from '../campfire/FlameIcon'
import { fireStage } from '../campfire/fireStage'
import { ChestArt } from '../session/ChestArt'
import { effectiveSec, groupByDay, isStrike, weekSummary } from './journal'
import { JOURNAL_DAYS } from './useJournal'
import './journal.css'

type Props = {
  sessions: SessionWithTitle[]
  loading: boolean
  onChallenge: () => void
}

function timeOf(iso: string): string {
  const d = new Date(iso)
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function JournalPage({ sessions, loading, onChallenge }: Props) {
  const week = weekSummary(sessions)
  const days = groupByDay(sessions)

  return (
    <div className="journal">
      <section className="paper-card week-card" aria-label="この7日間">
        <h2>この7日間の焚き火</h2>
        <ol className="week-flames">
          {week.days.map((d) => (
            <li key={d.ymd} className={d.isToday ? 'today' : ''}>
              <FlameIcon stage={fireStage(d.sec)} />
              <span className="week-day">{d.isToday ? '今日' : d.weekday}</span>
              <span className="week-min">{d.count > 0 ? formatDurationJa(d.sec) : '・'}</span>
            </li>
          ))}
        </ol>
        <p className="week-total">
          {week.totalCount > 0 ? (
            <>
              合計 <strong>{formatDurationJa(week.totalSec)}</strong>・{week.totalCount}回（{week.activeDays}日）
            </>
          ) : (
            'この7日間は、まだ焚き火がついていません'
          )}
        </p>
      </section>

      {loading ? (
        <p className="muted center">読み込み中…</p>
      ) : days.length === 0 ? (
        <div className="paper-card empty-card">
          <p>まだ日誌がありません。</p>
          <p className="muted small">クエストから帰ってきたら、「いま何を触った？」を1行書いておくと、ここに並びます。</p>
          <button className="primary big" onClick={onChallenge}>
            クエストに挑戦！
          </button>
        </div>
      ) : (
        days.map((day) => (
          <section key={day.ymd} className="journal-day">
            <h2>
              {formatDateJa(day.ymd)}
              {day.count > 0 && <span className="day-total">{formatDurationJa(day.sec)}</span>}
            </h2>
            <ul className="journal-entries">
              {day.entries.map((s) => (
                <JournalEntry key={s.id} s={s} />
              ))}
            </ul>
          </section>
        ))
      )}
      {!loading && days.length > 0 && <p className="muted small center">ここ{JOURNAL_DAYS}日分を表示しています</p>}
    </div>
  )
}

function JournalEntry({ s }: { s: SessionWithTitle }) {
  const strike = isStrike(s)
  const chest = (s.reward_rarity ?? 'none') as ChestRank
  return (
    <li className={`paper-card journal-entry${strike ? '' : ' scout'}`}>
      <div className="entry-head">
        <span className="entry-time">{timeOf(s.started_at)}</span>
        <span className="entry-title">{s.title}</span>
        {strike && chest !== 'none' && (
          <span className="entry-chest" title={CHEST_LABEL[chest]}>
            <ChestArt rank={chest} />
          </span>
        )}
      </div>
      <div className="entry-meta muted small">
        {strike ? formatDurationJa(effectiveSec(s)) : '偵察（1分未満）'}
        {strike && s.monster_no ? `・${MONSTER_NAMES[s.monster_no] ?? ''}が降参` : ''}
      </div>
      {s.memo_log ? <p className="entry-memo">「{s.memo_log}」</p> : null}
    </li>
  )
}
