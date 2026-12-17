// 冒険日誌の計算（画面から切り離した、ただの計算。テストしやすいように）
import { addDays, startOfLocalDay, toYmd, weekdayJa } from '../../lib/date'
import type { SessionWithTitle } from '../../types/quest'

/** その挑戦で「がんばった時間」（自己申告があればそちら） */
export function effectiveSec(s: SessionWithTitle): number {
  return s.declared_duration_sec ?? s.recorded_duration_sec ?? 0
}

/** 1分以上続いた（＝報酬が出た）挑戦か。1分未満は「偵察」 */
export function isStrike(s: SessionWithTitle): boolean {
  return (s.earned_xp ?? 0) > 0
}

export type JournalDay = {
  ymd: string
  /** 1分以上の挑戦の合計時間（秒） */
  sec: number
  /** 1分以上の挑戦の回数 */
  count: number
  /** その日の挑戦（新しい順） */
  entries: SessionWithTitle[]
}

/** 挑戦を、端末の日付ごとにまとめる（新しい日から） */
export function groupByDay(sessions: SessionWithTitle[]): JournalDay[] {
  const map = new Map<string, JournalDay>()
  const sorted = [...sessions].sort((a, b) => b.started_at.localeCompare(a.started_at))
  for (const s of sorted) {
    const ymd = toYmd(new Date(s.started_at))
    let day = map.get(ymd)
    if (!day) {
      day = { ymd, sec: 0, count: 0, entries: [] }
      map.set(ymd, day)
    }
    day.entries.push(s)
    if (isStrike(s)) {
      day.sec += effectiveSec(s)
      day.count += 1
    }
  }
  return [...map.values()].sort((a, b) => b.ymd.localeCompare(a.ymd))
}

export type WeekDay = { ymd: string; weekday: string; isToday: boolean; sec: number; count: number }

export type WeekSummary = {
  /** 古い日 → 今日 の7日分 */
  days: WeekDay[]
  totalSec: number
  totalCount: number
  /** 1分以上がんばった日の数 */
  activeDays: number
}

/** 今日までの7日間のまとめ */
export function weekSummary(sessions: SessionWithTitle[], now: Date = new Date()): WeekSummary {
  const byDay = new Map(groupByDay(sessions).map((d) => [d.ymd, d]))
  const today = startOfLocalDay(now)
  const days: WeekDay[] = []
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i)
    const ymd = toYmd(d)
    const found = byDay.get(ymd)
    days.push({ ymd, weekday: weekdayJa(d), isToday: i === 0, sec: found?.sec ?? 0, count: found?.count ?? 0 })
  }
  return {
    days,
    totalSec: days.reduce((a, d) => a + d.sec, 0),
    totalCount: days.reduce((a, d) => a + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
  }
}
