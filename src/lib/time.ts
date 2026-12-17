// 時間の小道具
import { useEffect, useState } from 'react'
import { serverNow } from './serverClock'

/** 秒数を「12:34」や「1:02:03」の形にする */
export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const ss = String(s).padStart(2, '0')
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`
  return `${m}:${ss}`
}

/** 秒数を「1時間5分」「25分」「40秒」の形にする（合計時間など、読む数字用） */
export function formatDurationJa(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec))
  if (sec < 60) return `${sec}秒`
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h === 0) return `${m}分`
  return m === 0 ? `${h}時間` : `${h}時間${m}分`
}

/**
 * 今の時刻（サーバーの時計に合わせたもの）を返し、一定間隔で更新するフック。
 * タイマーは「数える」のではなく、この時刻と開始時刻の差で経過時間を出す。
 * スマホで画面を伏せて更新が止まっても、戻った瞬間に正しい値になる。
 */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => serverNow())
  useEffect(() => {
    const tick = () => setNow(serverNow())
    const id = setInterval(tick, intervalMs)
    // 画面に戻ってきた瞬間にもすぐ更新する
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [intervalMs])
  return now
}

/** 経過ミリ秒を「たった今」「5分前」「3時間前」「2日前」の形にする */
export function formatAgo(ms: number): string {
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'たった今'
  if (min < 60) return `${min}分前`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}時間前`
  return `${Math.floor(h / 24)}日前`
}
