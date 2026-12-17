import { describe, expect, it } from 'vitest'
import { parseRoute, routeHash } from '../app/router'
import { isSoon } from '../features/home/reservationTiming'
import { friendlyError } from './errors'
import { formatAgo, formatDuration, formatDurationJa } from './time'

describe('時間の表示', () => {
  it('タイマーの形（12:34 / 1:02:03）', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(754)).toBe('12:34')
    expect(formatDuration(3723)).toBe('1:02:03')
  })
  it('読む数字の形（1時間5分 / 25分 / 40秒）', () => {
    expect(formatDurationJa(40)).toBe('40秒')
    expect(formatDurationJa(25 * 60)).toBe('25分')
    expect(formatDurationJa(3600)).toBe('1時間')
    expect(formatDurationJa(3900)).toBe('1時間5分')
  })
  it('〇分前', () => {
    expect(formatAgo(30_000)).toBe('たった今')
    expect(formatAgo(5 * 60_000)).toBe('5分前')
    expect(formatAgo(3 * 3600_000)).toBe('3時間前')
    expect(formatAgo(50 * 3600_000)).toBe('2日前')
  })
})

describe('ページの URL', () => {
  it('知っているページだけを読み、ほかはホーム', () => {
    expect(parseRoute('')).toBe('home')
    expect(parseRoute('#/')).toBe('home')
    expect(parseRoute('#/journal')).toBe('journal')
    expect(parseRoute('#journal')).toBe('journal')
    expect(parseRoute('#/collection?x=1')).toBe('collection')
    expect(parseRoute('#/nothing')).toBe('home')
    expect(routeHash('home')).toBe('#/')
    expect(routeHash('quests')).toBe('#/quests')
  })
})

describe('エラーの言い換え', () => {
  it('通信エラーは日本語に', () => {
    expect(friendlyError(new Error('TypeError: Failed to fetch'))).toContain('通信できませんでした')
  })
  it('DB の関数が出した日本語は、そのまま', () => {
    expect(friendlyError(new Error('すでにクエストに挑戦中です'))).toBe('すでにクエストに挑戦中です')
  })
  it('知らない英語は、中身を添えて', () => {
    expect(friendlyError('boom')).toBe('うまくいきませんでした（boom）')
  })
})

describe('予約の看板が光る時間', () => {
  const r = { fulfilled_at: null, scheduled_date: '2026-12-17', scheduled_time: '21:00:00' }
  const at = (h: number, m: number) => new Date(2026, 11, 17, h, m).getTime()
  it('15分前〜1時間後だけ光る', () => {
    expect(isSoon(r, at(20, 44))).toBe(false)
    expect(isSoon(r, at(20, 45))).toBe(true)
    expect(isSoon(r, at(22, 0))).toBe(true)
    expect(isSoon(r, at(22, 1))).toBe(false)
  })
  it('時刻のない予約・達成した予約は光らない', () => {
    expect(isSoon({ ...r, scheduled_time: null }, at(21, 0))).toBe(false)
    expect(isSoon({ ...r, fulfilled_at: '2026-12-17T12:00:00Z' }, at(21, 0))).toBe(false)
  })
})
