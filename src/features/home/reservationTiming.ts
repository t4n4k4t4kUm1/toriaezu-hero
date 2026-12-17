// 予約が「そろそろ」かどうか（看板を光らせる判定）
import type { ReservationWithTitle } from '../../types/quest'

/** 予約時刻の何分前から・何分後まで看板を光らせるか */
export const GLOW_BEFORE_MIN = 15
export const GLOW_AFTER_MIN = 60

/** その予約が「そろそろ」か（時刻を決めた、まだ達成していない予約だけ） */
export function isSoon(r: Pick<ReservationWithTitle, 'fulfilled_at' | 'scheduled_time' | 'scheduled_date'>, now: number): boolean {
  if (r.fulfilled_at || !r.scheduled_time) return false
  const [y, m, d] = r.scheduled_date.split('-').map(Number)
  const [hh, mm] = r.scheduled_time.split(':').map(Number)
  const at = new Date(y, m - 1, d, hh, mm).getTime()
  return now >= at - GLOW_BEFORE_MIN * 60_000 && now <= at + GLOW_AFTER_MIN * 60_000
}
