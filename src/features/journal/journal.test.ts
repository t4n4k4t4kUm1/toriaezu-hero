import { describe, expect, it } from 'vitest'
import type { SessionWithTitle } from '../../types/quest'
import { groupByDay, weekSummary } from './journal'

function s(startLocal: [number, number, number, number], sec: number, xp = sec >= 60 ? 20 : 0): SessionWithTitle {
  const [y, mo, d, h] = startLocal
  return {
    id: `${y}${mo}${d}${h}${sec}`,
    user_id: 'u',
    quest_id: 'q',
    reservation_id: null,
    monster_no: 1,
    started_at: new Date(y, mo - 1, d, h).toISOString(),
    ended_at: null,
    recorded_duration_sec: sec,
    declared_duration_sec: sec,
    is_auto_returned: false,
    memo_log: null,
    reward_rarity: null,
    earned_xp: xp,
    claimed_at: 'x',
    title: 'テスト',
  }
}

describe('冒険日誌', () => {
  const list = [s([2026, 12, 17, 21], 1500), s([2026, 12, 17, 9], 600), s([2026, 12, 16, 22], 30), s([2026, 12, 10, 20], 3600)]

  it('端末の日付ごとに、新しい日からまとめる（1分未満は合計に入れない）', () => {
    const days = groupByDay(list)
    expect(days.map((d) => d.ymd)).toEqual(['2026-12-17', '2026-12-16', '2026-12-10'])
    expect(days[0]).toMatchObject({ sec: 2100, count: 2 })
    expect(days[0].entries.map((e) => e.recorded_duration_sec)).toEqual([1500, 600]) // 新しい順
    expect(days[1]).toMatchObject({ sec: 0, count: 0 }) // 偵察だけの日
  })

  it('この7日間：今日を入れて7日分、範囲外は数えない', () => {
    const w = weekSummary(list, new Date(2026, 11, 17, 23))
    expect(w.days).toHaveLength(7)
    expect(w.days[0].ymd).toBe('2026-12-11')
    expect(w.days[6]).toMatchObject({ ymd: '2026-12-17', isToday: true, sec: 2100 })
    expect(w.totalSec).toBe(2100) // 12/10 は7日より前
    expect(w.totalCount).toBe(2)
    expect(w.activeDays).toBe(1)
  })
})
