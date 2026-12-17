// 「クエストを予約」：クエスト名・日付・（時刻 or 合図）を決める
//
// v0.4：日付は「今日／明日／あさって」をワンタップで選べるように（カレンダーも残す）。
// 「きっかけ」も丸いボタンで選ぶ形にした。
import { useState, type FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { addDays, formatDateJa, toYmd, todayLocal } from '../../lib/date'
import type { Quest, ReserveInput } from '../../types/quest'
import { RecentQuestChips } from './RecentQuestChips'
import './quests.css'

type Timing = 'none' | 'time' | 'trigger'

type Props = {
  recentQuests: Quest[]
  initialTitle?: string
  onSubmit: (input: ReserveInput) => Promise<void>
  onClose: () => void
}

/** 「今日・明日・あさって」の日付（ダイアログを開いたときに1回だけ計算する） */
function quickDays() {
  const now = new Date()
  return [
    { label: '今日', ymd: toYmd(now) },
    { label: '明日', ymd: toYmd(addDays(now, 1)) },
    { label: 'あさって', ymd: toYmd(addDays(now, 2)) },
  ]
}

/** 今の時刻 'HH:MM' */
function nowHm(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const TIMINGS: { value: Timing; label: string }[] = [
  { value: 'none', label: '決めない' },
  { value: 'time', label: '時刻' },
  { value: 'trigger', label: '合図' },
]

export function ReserveDialog({ recentQuests, initialTitle = '', onSubmit, onClose }: Props) {
  const today = todayLocal()
  const [title, setTitle] = useState(initialTitle)
  const [date, setDate] = useState(today)
  const [timing, setTiming] = useState<Timing>('none')
  const [time, setTime] = useState('21:00')
  const [trigger, setTrigger] = useState('')
  const [sending, setSending] = useState(false)
  const [days] = useState(quickDays)
  const [openedAt] = useState(nowHm)

  const trimmed = title.trim()
  const canSubmit =
    trimmed.length > 0 && date >= today && !(timing === 'trigger' && trigger.trim() === '') && !sending

  // 今日の、もう過ぎた時刻を選んでいないか（予約はできるが、気づけるように知らせる）
  const pastTime = timing === 'time' && date === today && time < openedAt

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    setSending(true)
    await onSubmit({
      title: trimmed,
      date,
      time: timing === 'time' ? time : null,
      trigger: timing === 'trigger' ? trigger.trim() : null,
    })
    setSending(false)
  }

  return (
    <Modal title="クエストを予約" onClose={onClose} closeOnBackdrop={false}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        <label htmlFor="reserve-title">何をする？</label>
        <input
          id="reserve-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={50}
          placeholder="例：英単語アプリを開く"
          autoComplete="off"
        />
        <RecentQuestChips quests={recentQuests} onPick={setTitle} />

        <label htmlFor="reserve-date">いつやる？</label>
        <div className="date-field">
          {days.map((d) => (
            <button
              type="button"
              key={d.label}
              className={date === d.ymd ? 'chip selected' : 'chip'}
              aria-pressed={date === d.ymd}
              onClick={() => setDate(d.ymd)}
            >
              {d.label}
            </button>
          ))}
          <input
            id="reserve-date"
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            aria-label={`日付（${formatDateJa(date)}）`}
          />
        </div>

        <fieldset className="timing">
          <legend>きっかけ（決めておくと、思い出しやすい）</legend>
          {TIMINGS.map((t) => (
            <button
              type="button"
              key={t.value}
              className={timing === t.value ? 'chip selected' : 'chip'}
              aria-pressed={timing === t.value}
              onClick={() => setTiming(t.value)}
            >
              {t.label}
            </button>
          ))}
        </fieldset>

        {timing === 'time' && (
          <>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="時刻" />
            {pastTime && <p className="muted small field-note">今日のその時刻は、もう過ぎています</p>}
          </>
        )}
        {timing === 'trigger' && (
          <>
            <input
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              maxLength={30}
              placeholder="例：お風呂から上がったら"
              aria-label="合図"
            />
            <p className="muted small field-note">「〇〇したら、このクエスト」と決めておくと、始めやすくなります</p>
          </>
        )}

        <button type="submit" className="primary big" disabled={!canSubmit}>
          {formatDateJa(date)}に予約する
        </button>
      </form>
    </Modal>
  )
}
