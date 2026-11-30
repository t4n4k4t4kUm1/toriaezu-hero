// 焚き火の人の頭の上に出す状態の文言（焚き火とみんなの様子の両方で使う）
import { formatAgo, formatDuration } from '../../lib/time'
import type { Camper } from './useCampfire'

/** 頭の上に出す状態の文言 */
export function camperStatusText(c: Camper, now: number): string {
  if (c.status === 'questing') {
    const sec = c.questStartedAt ? (now - Date.parse(c.questStartedAt)) / 1000 : 0
    return `${c.questTitle ?? 'クエスト'}に挑戦中（${formatDuration(sec)}）`
  }
  if (c.status === 'online') return 'オンライン'
  return `オフライン・${c.lastActiveAt ? formatAgo(now - Date.parse(c.lastActiveAt)) : ''}`
}
