// 報酬・アイテム・レベルのルールのテスト。
// DB（SQL）と画面側（TypeScript）で同じルールを2か所に書いているので、ずれていないかもここで確かめる。
import { describe, expect, it } from 'vitest'
import collectionSql from '../../supabase/migrations/20261217000000_collection.sql?raw'
import v04Sql from '../../supabase/migrations/20261218000000_v04_archive_memo.sql?raw'
import { ITEMS, LEVEL_THRESHOLDS, SLOTS, itemLevel, toNextLevel } from './items'
import { levelProgress } from './level'
import {
  CHEST_ROLLS,
  CHEST_XP,
  MEMO_BONUS_XP,
  RESERVATION_BONUS_ROLL,
  chestRankFromSec,
  pickItem,
  pickRarity,
} from './rewards'

describe('宝箱のランク', () => {
  it('作業時間の境目どおりに決まる', () => {
    expect(chestRankFromSec(59)).toBe('none')
    expect(chestRankFromSec(60)).toBe('wood')
    expect(chestRankFromSec(30 * 60 - 1)).toBe('wood')
    expect(chestRankFromSec(30 * 60)).toBe('silver')
    expect(chestRankFromSec(60 * 60 - 1)).toBe('silver')
    expect(chestRankFromSec(60 * 60)).toBe('gold')
  })
})

describe('レア度の抽選', () => {
  it('重みの境目で正しいレア度になる', () => {
    const w: [number, number, number] = [70, 25, 5]
    expect(pickRarity(w, 0)).toBe(1)
    expect(pickRarity(w, 0.6999)).toBe(1)
    expect(pickRarity(w, 0.7)).toBe(2)
    expect(pickRarity(w, 0.9499)).toBe(2)
    expect(pickRarity(w, 0.95)).toBe(3)
    expect(pickRarity(w, 0.99999)).toBe(3)
  })
  it('選ばれたアイテムは必ずそのレア度', () => {
    for (const r of [1, 2, 3] as const)
      for (let i = 0; i < 20; i++) expect(pickItem(r, i / 20).rarity).toBe(r)
  })
})

describe('アイテム一覧', () => {
  it('飾り場所ごとに ★1〜★3 が1つずつ、全18種類', () => {
    expect(ITEMS).toHaveLength(18)
    for (const slot of SLOTS) {
      const rarities = ITEMS.filter((i) => i.slot === slot).map((i) => i.rarity).sort()
      expect(rarities).toEqual([1, 2, 3])
    }
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(18)
  })
  it('DB の items テーブルの中身と同じ', () => {
    const rows = [...collectionSql.matchAll(/\('([a-z-]+)', '([a-z]+)', ([123])\)/g)].map((m) => ({
      id: m[1],
      slot: m[2],
      rarity: Number(m[3]),
    }))
    expect(rows).toHaveLength(18)
    const fromTs = ITEMS.map(({ id, slot, rarity }) => ({ id, slot, rarity }))
    expect(rows.sort((a, b) => a.id.localeCompare(b.id))).toEqual(fromTs.sort((a, b) => a.id.localeCompare(b.id)))
  })
})

describe('DB の claim_reward と同じルールか', () => {
  it('宝箱ごとの抽選の重み・XP・日誌ボーナスが SQL と一致する', () => {
    expect(v04Sql).toContain(`v_chest := 'gold'; v_xp := ${CHEST_XP.gold}; v_rolls := array[${[...CHEST_ROLLS.gold[0], ...CHEST_ROLLS.gold[1]].join(', ')}]`)
    expect(v04Sql).toContain(`v_chest := 'silver'; v_xp := ${CHEST_XP.silver}; v_rolls := array[${CHEST_ROLLS.silver[0].join(', ')}]`)
    expect(v04Sql).toContain(`v_chest := 'wood'; v_xp := ${CHEST_XP.wood}; v_rolls := array[${CHEST_ROLLS.wood[0].join(', ')}]`)
    expect(v04Sql).toContain(`v_rolls := v_rolls || array[${RESERVATION_BONUS_ROLL.join(', ')}]`)
    expect(v04Sql).toContain(`then ${MEMO_BONUS_XP} else 0 end`)
  })
  it('アイテムのレベルの境目が SQL と一致する', () => {
    for (const n of LEVEL_THRESHOLDS) expect(collectionSql).toContain(`p_count >= ${n}`)
  })
})

describe('アイテムのレベル', () => {
  it('1個でLv1、3個でLv2、6個でLv3（最大）', () => {
    expect([0, 1, 2, 3, 5, 6, 99].map(itemLevel)).toEqual([0, 1, 1, 2, 2, 3, 3])
  })
  it('次のレベルまでの個数', () => {
    expect(toNextLevel(1)).toBe(2)
    expect(toNextLevel(3)).toBe(3)
    expect(toNextLevel(6)).toBeNull()
  })
})

describe('勇者のレベル', () => {
  it('100, 200, 300 … と必要XPが増える', () => {
    expect(levelProgress(0)).toEqual({ level: 1, progress: 0 })
    expect(levelProgress(99).level).toBe(1)
    expect(levelProgress(100)).toEqual({ level: 2, progress: 0 })
    expect(levelProgress(300)).toEqual({ level: 3, progress: 0 })
    expect(levelProgress(150).progress).toBeCloseTo(0.25)
  })
})
