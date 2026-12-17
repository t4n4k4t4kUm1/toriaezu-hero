// デモモードの窓口（localBackend）を、本番の DB の関数と同じルールで動くか、通しで確かめる
import { beforeEach, describe, expect, it } from 'vitest'
import { ITEM_BY_ID } from '../config/items'
import { MEMO_BONUS_XP } from '../config/rewards'
import { localBackend as b, resetDemoData } from './localBackend'

const today = () => new Date().toISOString().slice(0, 10)

async function quest(title: string, minutes: number, memo: string | null = null) {
  const s = await b.startQuest(title, today())
  b.debugAdvance!(minutes * 60)
  await b.endQuest(s.id)
  return b.claimReward(s.id, memo, null)
}

describe('デモモードの窓口', () => {
  beforeEach(async () => {
    localStorage.clear()
    resetDemoData()
    await b.register('テスト勇者')
  })

  it('名前は1〜20文字', async () => {
    await expect(b.register('')).rejects.toThrow()
    await expect(b.register('あ'.repeat(21))).rejects.toThrow()
    await b.rename('新しい名前')
    expect((await b.loadMe())?.name).toBe('新しい名前')
  })

  it('1分未満は報酬なし（偵察）', async () => {
    const r = await quest('すぐ帰る', 0)
    expect(r).toMatchObject({ chest: 'none', earned_xp: 0, items: [] })
  })

  it('日誌なし・5分 → 木の宝箱・XP20・アイテム1個が空き場所に自動で飾られる', async () => {
    const r = await quest('レポート', 5)
    expect(r.chest).toBe('wood')
    expect(r.earned_xp).toBe(20)
    expect(r.memo_bonus_xp).toBe(0)
    expect(r.items).toHaveLength(1)
    const slot = ITEM_BY_ID.get(r.items[0].item_id)!.slot
    expect(r.decor[slot]).toBe(r.items[0].item_id)
  })

  it('日誌を書くと XP+5', async () => {
    const r = await quest('レポート', 5, '見出しを書いた')
    expect(r.earned_xp).toBe(20 + MEMO_BONUS_XP)
    expect(r.memo_bonus_xp).toBe(MEMO_BONUS_XP)
    const journal = await b.listJournal(new Date(0).toISOString())
    expect(journal[0].memo_log).toBe('見出しを書いた')
    expect(journal[0].title).toBe('レポート')
  })

  it('70分 → 金の宝箱・アイテム2個。早送りは2時間まで', async () => {
    const r = await quest('長いクエスト', 70)
    expect(r.chest).toBe('gold')
    expect(r.items).toHaveLength(2)
    const s = await b.startQuest('もっと長い', today())
    b.debugAdvance!(5 * 3600)
    const ended = await b.endQuest(s.id)
    expect(ended.recorded_duration_sec).toBe(2 * 3600)
    expect(ended.is_auto_returned).toBe(true)
  })

  it('予約したクエストを1分以上やると、達成になりアイテムがもう1個', async () => {
    await b.reserve({ title: '英単語', date: today(), time: '21:00', trigger: null })
    const r = await quest('英単語', 3)
    expect(r.reservation_bonus).toBe(true)
    expect(r.items).toHaveLength(2)
    const res = await b.listReservations(today())
    expect(res[0].fulfilled_at).not.toBeNull()
  })

  it('挑戦中に、もう1つは始められない', async () => {
    await b.startQuest('ひとつめ', today())
    await expect(b.startQuest('ふたつめ', today())).rejects.toThrow('すでにクエストに挑戦中です')
  })

  it('しまったクエストは、また挑戦すると一覧に戻る', async () => {
    await quest('うっかり', 2)
    const q = (await b.listQuests()).find((x) => x.title === 'うっかり')!
    await b.setArchived(q.id, true)
    expect((await b.listQuests()).find((x) => x.id === q.id)?.is_archived).toBe(true)
    await quest('うっかり', 2)
    expect((await b.listQuests()).find((x) => x.id === q.id)?.is_archived).toBe(false)
  })

  it('持っていないアイテム・違う場所には飾れない', async () => {
    await expect(b.setDecor('pet', 'pet-dragon')).rejects.toThrow()
    const r = await quest('レポート', 5)
    const id = r.items[0].item_id
    const slot = ITEM_BY_ID.get(id)!.slot
    const other = slot === 'pet' ? 'sky' : 'pet'
    await expect(b.setDecor(other, id)).rejects.toThrow()
    expect(await b.setDecor(slot, null)).not.toHaveProperty(slot)
  })

  it('早送りは、ほかの記録の時刻をずらさない（v0.3 の不具合の確認）', async () => {
    const before = Date.now()
    await quest('レポート', 30)
    const server = Date.parse((await b.fetchServerTime())!)
    expect(Math.abs(server - before)).toBeLessThan(5000)
  })
})
