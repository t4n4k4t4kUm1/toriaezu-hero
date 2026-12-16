// 集めたもの（アイテム・モンスター図鑑）と、今日の冒険のまとめを管理する「フック」
import { useCallback, useEffect, useState } from 'react'
import { backend } from '../../backend'
import { ITEMS } from '../../config/items'
import type { BestiaryEntry, TodayStats, UserItem } from '../../types/collection'

/** 端末の時刻で「今日の0時」 */
function todayStartIso(): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

export function useCollection() {
  const [items, setItems] = useState<Map<string, UserItem>>(new Map())
  const [bestiary, setBestiary] = useState<BestiaryEntry[]>([])
  const [today, setToday] = useState<TodayStats>({ sec: 0, count: 0 })

  const refresh = useCallback(async () => {
    try {
      const [list, b, t] = await Promise.all([
        backend.listMyItems(),
        backend.bestiary(),
        backend.todayStats(todayStartIso()),
      ])
      setItems(new Map(list.map((i) => [i.item_id, i])))
      setBestiary(b)
      setToday(t)
    } catch {
      // 読めなくても、ほかの画面は動く（図鑑が空に見えるだけ）
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void refresh()
  }, [refresh])

  const ownedKinds = ITEMS.filter((i) => items.has(i.id)).length

  return { items, bestiary, today, ownedKinds, totalKinds: ITEMS.length, refresh }
}
